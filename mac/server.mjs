#!/usr/bin/env node
// Paper Lens server for your Mac.
// Serves the Paper Lens web app and answers its Claude requests by running `claude -p`
// (Claude Code, signed in with your Claude plan). No npm packages needed: Node 18+ only.
//
//   node server.mjs                        start the server (settings come from config.env via start.sh)
//   node server.mjs --check                one test request to Claude through the same path, then exit
//   node server.mjs --set-password         choose (or generate) the Paper Lens password
//   node server.mjs --sign-out-everywhere  end every signed-in session on every device
//
// Safety: Claude runs with no tools (--tools ""), no MCP servers, no plugins, hooks or CLAUDE.md
// (--safe-mode), in an empty folder, so a request cannot make it read or change anything on this Mac.
// The server only listens on 127.0.0.1. Tailscale Funnel forwards your public link to it, so every
// request (even one from this Mac) needs a signed-in session from the Paper Lens password.
// (Optional: PL_AUTH=cloudflare switches to Cloudflare Access logins instead.)

import http from 'node:http';
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import nodeCrypto, { webcrypto as crypto } from 'node:crypto';
import { Readable } from 'node:stream';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const CFG = {
  port: +(env.PL_PORT || 8787),
  host: env.PL_HOST || '127.0.0.1',
  claude: env.PL_CLAUDE_BIN || 'claude',
  models: { quick: env.PL_MODEL_QUICK || 'haiku', default: env.PL_MODEL_DEFAULT || 'sonnet', complex: env.PL_MODEL_COMPLEX || 'opus' },
  dataDir: env.PL_DATA_DIR || path.join(os.homedir(), 'PaperLens', 'data'),
  publicDir: path.join(HERE, 'public'),
  maxConcurrent: Math.max(1, +(env.PL_MAX_CONCURRENT || 2)),
  timeoutMs: +(env.PL_TIMEOUT_MS || 300000),
  team: (env.PL_ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, ''),
  aud: env.PL_ACCESS_AUD || '',
  certsUrl: env.PL_ACCESS_CERTS_URL || '',
  emails: (env.PL_ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
  s2Key: env.PL_S2_API_KEY || '',
  auth: (env.PL_AUTH || 'password').toLowerCase() === 'cloudflare' ? 'cloudflare' : 'password',
  authFile: env.PL_AUTH_FILE || path.join(os.homedir(), 'PaperLens', 'auth.json'),
  sessionDays: Math.max(1, +(env.PL_SESSION_DAYS || 180)),
  publicHost: (() => { try { return env.PL_PUBLIC_URL ? new URL(env.PL_PUBLIC_URL).host : ''; } catch { return ''; } })(),
};
const EMPTY_DIR = path.join(os.tmpdir(), 'paperlens-claude-empty');
fs.mkdirSync(EMPTY_DIR, { recursive: true });
fs.mkdirSync(CFG.dataDir, { recursive: true });

const SYSTEM_PROMPT = 'You are the reasoning engine behind Paper Lens, a personal app that helps the user understand research papers. ' +
  'Follow the instructions in each message exactly, including any output format. When asked for JSON, reply with only the JSON. ' +
  'You have no tools and no files; answer from the message content and your knowledge. Never mention tools, files, coding or this setup.';

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------- Cloudflare Access ----------
let jwksCache = { at: 0, keys: [] };
async function jwks() {
  if (Date.now() - jwksCache.at < 3600e3 && jwksCache.keys.length) return jwksCache.keys;
  const url = CFG.certsUrl || `https://${CFG.team}/cdn-cgi/access/certs`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Could not load Cloudflare Access keys (' + r.status + ')');
  const j = await r.json();
  jwksCache = { at: Date.now(), keys: j.keys || [] };
  return jwksCache.keys;
}
const b64u = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
async function verifyAccess(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('no token');
  const [h, p, s] = parts;
  const hdr = JSON.parse(b64u(h).toString()), pl = JSON.parse(b64u(p).toString());
  if (hdr.alg !== 'RS256') throw new Error('bad alg');
  let keys = await jwks(), jwk = keys.find(k => k.kid === hdr.kid);
  if (!jwk) { jwksCache.at = 0; keys = await jwks(); jwk = keys.find(k => k.kid === hdr.kid); }
  if (!jwk) throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw new Error('bad signature');
  const now = Date.now() / 1000;
  if (!pl.exp || pl.exp < now - 30) throw new Error('expired');
  if (pl.nbf && pl.nbf > now + 30) throw new Error('not yet valid');
  const aud = Array.isArray(pl.aud) ? pl.aud : [pl.aud];
  if (!aud.includes(CFG.aud)) throw new Error('wrong audience');
  if (!CFG.certsUrl && pl.iss !== `https://${CFG.team}`) throw new Error('wrong issuer');
  const email = String(pl.email || '').toLowerCase();
  if (CFG.emails.length && !CFG.emails.includes(email)) throw new Error('email not allowed');
  return email;
}
// Requests from cloudflared carry Cloudflare headers; requests typed on the Mac itself don't.
const viaCloudflare = req => !!(req.headers['cf-ray'] || req.headers['cf-connecting-ip'] || req.headers['cf-access-jwt-assertion']);
async function authorizeCloudflare(req) {
  if (!viaCloudflare(req)) return { ok: true, who: 'this Mac' };
  if (!CFG.team || !CFG.aud) return { ok: false, why: 'Remote access is off until PL_ACCESS_TEAM_DOMAIN and PL_ACCESS_AUD are set in config.env.' };
  try { return { ok: true, who: await verifyAccess(req.headers['cf-access-jwt-assertion']) }; }
  catch (e) { return { ok: false, why: 'Cloudflare Access login missing or not accepted: ' + e.message }; }
}

// ---------- Password sign-in (for Tailscale Funnel) ----------
// auth.json (readable only by you) holds a scrypt hash of the password and the SHA-256 of each
// session token. The browser keeps the token in an HttpOnly cookie; the server never stores it.
const COOKIE = 'pl_session';
const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const sha256 = s => nodeCrypto.createHash('sha256').update(s).digest('hex');
function loadAuth() {
  try { const a = JSON.parse(fs.readFileSync(CFG.authFile, 'utf8')); return { password: a.password || null, sessions: Array.isArray(a.sessions) ? a.sessions : [] }; }
  catch { return { password: null, sessions: [] }; }
}
const authMtime = () => { try { return fs.statSync(CFG.authFile).mtimeMs; } catch { return 0; } };
let AUTH = loadAuth(), authSeen = authMtime(), authChecked = 0;
// Picks up a new password or "sign out everywhere" made from Terminal while the server runs.
function refreshAuth(force) {
  const now = Date.now(); if (!force && now - authChecked < 2000) return; authChecked = now;
  const m = authMtime(); if (m !== authSeen) { AUTH = loadAuth(); authSeen = m; }
}
function saveAuth() {
  fs.mkdirSync(path.dirname(CFG.authFile), { recursive: true });
  const tmp = CFG.authFile + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(AUTH, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, CFG.authFile);
  try { fs.chmodSync(CFG.authFile, 0o600); } catch {}
  authSeen = authMtime();
}
function hashPassword(pw) {
  const salt = nodeCrypto.randomBytes(16);
  const hash = nodeCrypto.scryptSync(pw.normalize('NFKC'), salt, 64, SCRYPT);
  return { alg: 'scrypt', N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, salt: salt.toString('base64'), hash: hash.toString('base64'), set: new Date().toISOString() };
}
function checkPassword(pw) {
  const rec = AUTH.password; if (!rec || typeof pw !== 'string' || pw.length > 1024) return false;
  const want = Buffer.from(rec.hash, 'base64');
  const got = nodeCrypto.scryptSync(pw.normalize('NFKC'), Buffer.from(rec.salt, 'base64'), want.length, { N: rec.N, r: rec.r, p: rec.p, maxmem: SCRYPT.maxmem });
  return nodeCrypto.timingSafeEqual(want, got);
}
function generatePassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const b = nodeCrypto.randomBytes(20); let s = '';
  for (let i = 0; i < 20; i++) { s += abc[b[i] % abc.length]; if (i % 5 === 4 && i < 19) s += '-'; }
  return s; // 4 groups of 5, about 99 bits
}
function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  return out;
}
const isHttps = req => req.headers['x-forwarded-proto'] === 'https' || /\.ts\.net(:\d+)?$/i.test(req.headers['x-forwarded-host'] || req.headers.host || '');
const sessionCookie = (req, token, maxAge) => `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
let lastSessionSave = 0;
function findSession(req) {
  const token = cookies(req)[COOKIE]; if (!token || !/^[A-Za-z0-9_-]{40,}$/.test(token)) return null;
  const id = sha256(token), now = Date.now();
  const s = AUTH.sessions.find(x => x.id === id);
  if (!s) return null;
  if (now - s.seen > CFG.sessionDays * 864e5) { AUTH.sessions = AUTH.sessions.filter(x => x !== s); saveAuth(); return null; }
  s.seen = now; // sliding expiry; written to disk at most every 10 minutes
  if (now - lastSessionSave > 600e3) { lastSessionSave = now; refreshAuth(true); const t = AUTH.sessions.find(x => x.id === id); if (t) { t.seen = now; try { saveAuth(); } catch {} } return t || null; }
  return s;
}
function newSession(req) {
  const token = nodeCrypto.randomBytes(32).toString('base64url');
  const now = Date.now(); refreshAuth(true);
  AUTH.sessions = AUTH.sessions.filter(x => now - x.seen <= CFG.sessionDays * 864e5).slice(-49);
  AUTH.sessions.push({ id: sha256(token), created: now, seen: now, device: String(req.headers['user-agent'] || '').slice(0, 160) });
  saveAuth();
  return token;
}
// Brute-force protection: 5 wrong passwords per client per 15 minutes, 20 per hour in total.
const fails = new Map(); let globalFails = [];
const clientKey = req => { const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean); return xff.length ? xff[xff.length - 1] : 'direct'; };
function lockedOut(req) {
  const now = Date.now();
  globalFails = globalFails.filter(t => now - t < 3600e3);
  const mine = (fails.get(clientKey(req)) || []).filter(t => now - t < 900e3);
  if (globalFails.length >= 20) return 'Too many wrong passwords in the last hour. Sign-in is paused; try again later, or restart Paper Lens on your Mac.';
  if (mine.length >= 5) return 'Too many wrong passwords. Wait 15 minutes and try again.';
  return '';
}
function noteFail(req) {
  const now = Date.now(), k = clientKey(req);
  fails.set(k, [...(fails.get(k) || []).filter(t => now - t < 900e3), now]); globalFails.push(now);
  if (fails.size > 5000) fails.clear();
  log('sign-in failed from', k);
}
// Pages and APIs that work without signing in.
const PUBLIC = new Set(['/login', '/api/login', '/api/health', '/manifest.webmanifest', '/icon-180.png', '/icon-192.png', '/icon-512.png', '/thumb.png', '/favicon.ico']);
function sameOrigin(req) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  const o = req.headers.origin; if (!o) return !req.headers['sec-fetch-site'] || ['same-origin', 'none'].includes(req.headers['sec-fetch-site']);
  let h; try { h = new URL(o).host.toLowerCase(); } catch { return false; }
  const ok = [req.headers.host, req.headers['x-forwarded-host'], CFG.publicHost].filter(Boolean).map(x => String(x).toLowerCase());
  if (ok.includes(h)) return true;
  log('refused a request from origin', h, '(host was', req.headers.host + ')');
  return false;
}
async function authorize(req, url) {
  const remote = req.socket.remoteAddress || '';
  const loopback = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  if (!loopback) return { ok: false, status: 403, why: 'Paper Lens only accepts connections forwarded on this Mac.' };
  if (!sameOrigin(req)) return { ok: false, status: 403, why: 'Request from another website refused.' };
  if (CFG.auth === 'cloudflare') { const a = await authorizeCloudflare(req); return a.ok ? a : { ...a, status: 403 }; }
  refreshAuth();
  const s = findSession(req);
  if (s) return { ok: true, who: 'you', session: s };
  if (PUBLIC.has(url.pathname)) return { ok: true, who: null };
  return { ok: false, status: 401, why: 'Sign in to Paper Lens first.' };
}

// ---------- helpers ----------
const send = (res, status, obj, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers }); res.end(JSON.stringify(obj)); };
function readBody(req, max) {
  return new Promise((ok, bad) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > max) { bad(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', bad);
  });
}
async function readJson(req, max) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw Object.assign(new Error('Expected JSON'), { status: 415 });
  const b = await readBody(req, max); try { return JSON.parse(b.toString() || '{}'); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); } }

// ---------- Claude (claude -p) ----------
let running = 0; const queue = [];
const acquire = () => new Promise(ok => { if (running < CFG.maxConcurrent) { running++; ok(); } else queue.push(ok); });
const release = () => { running--; const next = queue.shift(); if (next) { running++; next(); } };

function promptText(input) {
  if (typeof input === 'string') return input;
  if (Array.isArray(input)) {
    const parts = input.filter(t => t && typeof t.content === 'string').map(t => (t.role === 'assistant' ? 'ASSISTANT (your earlier reply):\n' : 'USER:\n') + t.content);
    return 'The conversation so far is below. Reply only to the last USER message, following any instructions given earlier in the conversation.\n\n' + parts.join('\n\n');
  }
  throw Object.assign(new Error('No prompt'), { status: 400 });
}
function classify(msg) {
  const m = String(msg || '');
  if (/usage limit|rate.?limit|limit reached|out of (usage|credits)|weekly limit|5-hour/i.test(m)) return { code: 'rate_limited', reason: 'usage_limit', message: 'Your Claude plan\'s usage limit was reached. Try again after it resets.' };
  if (/auth|log ?in|not logged|oauth|credential|api key|\/login/i.test(m)) return { code: 'session_expired', message: 'Claude Code on your Mac is not signed in. On the Mac, run `claude` in Terminal and sign in with /login, then try again.' };
  if (/overloaded|529|capacity/i.test(m)) return { code: 'upstream_error', message: 'Claude is busy right now. Try again in a moment.' };
  return { code: 'upstream_error', message: m.slice(0, 300) || 'Claude did not answer.' };
}
function claudeArgs(model) {
  return ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--model', model, '--tools', '', '--safe-mode', '--strict-mcp-config', '--no-session-persistence', '--disable-slash-commands',
    '--system-prompt', SYSTEM_PROMPT];
}
// Runs one request. onDelta(text) streams; resolves {text, truncated}; rejects {code, message}.
function runClaude({ text, images, tier }, onDelta, signal) {
  const model = CFG.models[tier] || CFG.models.default;
  const content = [];
  for (const im of images || []) {
    if (!im || typeof im.data !== 'string' || !/^image\/(jpeg|png|webp|gif)$/.test(im.media_type || '')) continue;
    content.push({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } });
  }
  content.push({ type: 'text', text });
  return new Promise((resolve, reject) => {
    const child = spawn(CFG.claude, claudeArgs(model), { cwd: EMPTY_DIR, env: { ...env, CLAUDE_CODE_SAFE_MODE: '1' }, stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '', full = '', sawDelta = false, done = false, stderr = '';
    const finish = (fn, v) => { if (done) return; done = true; clearTimeout(timer); try { child.kill('SIGTERM'); } catch {} fn(v); };
    const timer = setTimeout(() => finish(reject, { code: 'upstream_error', message: 'Claude took too long and was stopped.' }), CFG.timeoutMs);
    if (signal) signal.addEventListener('abort', () => finish(reject, { code: 'cancelled', message: 'Cancelled' }));
    child.on('error', e => finish(reject, e.code === 'ENOENT'
      ? { code: 'upstream_error', message: `Couldn't start Claude Code ("${CFG.claude}" not found). Set PL_CLAUDE_BIN in config.env to the output of \`which claude\`.` }
      : { code: 'upstream_error', message: e.message }));
    child.stderr.on('data', d => { stderr = (stderr + d).slice(-4000); });
    child.stdout.on('data', d => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue; let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'stream_event' && ev.event && ev.event.type === 'content_block_delta' && ev.event.delta && ev.event.delta.type === 'text_delta') {
          sawDelta = true; full += ev.event.delta.text; onDelta(ev.event.delta.text);
        } else if (ev.type === 'assistant' && !sawDelta && ev.message && Array.isArray(ev.message.content)) {
          const t = ev.message.content.filter(c => c.type === 'text').map(c => c.text).join('');
          if (t && ev.message.model !== '<synthetic>') { full += t; onDelta(t); }
        } else if (ev.type === 'result') {
          if (ev.is_error || /^error/.test(ev.subtype || '')) finish(reject, classify(ev.result || (ev.errors || []).join(' ') || stderr));
          else finish(resolve, { text: ev.result != null && String(ev.result).length >= full.length ? String(ev.result) : full, truncated: ev.stop_reason === 'max_tokens' });
        }
      }
    });
    child.on('close', code => { if (!done) finish(code === 0 && full ? resolve : reject, code === 0 && full ? { text: full, truncated: false } : classify(stderr || 'Claude Code exited (code ' + code + ')')); });
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n');
  });
}
async function handleSample(req, res) {
  const body = await readJson(req, 80 * 1024 * 1024);
  const text = promptText(body.input);
  const images = Array.isArray(body.images) ? body.images.slice(0, 20) : [];
  const tier = ['quick', 'default', 'complex'].includes(body.modelTier) ? body.modelTier : 'default';
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  const write = o => { if (!res.writableEnded) res.write(JSON.stringify(o) + '\n'); };
  write({ t: 'queued' });
  // Keep the connection busy while Claude thinks, so Cloudflare doesn't time it out.
  const ping = setInterval(() => write({ t: 'ping' }), 15000);
  const ctl = new AbortController();
  res.on('close', () => { if (!res.writableEnded) ctl.abort(); });
  await acquire();
  const started = Date.now();
  try {
    if (ctl.signal.aborted) throw { code: 'cancelled' };
    const r = await runClaude({ text, images, tier }, d => write({ t: 'd', text: d }), ctl.signal);
    write({ t: 'done', text: r.text, truncated: r.truncated });
    log('claude', tier, (Date.now() - started) + 'ms', images.length ? images.length + ' images' : '');
  } catch (e) {
    if (e.code !== 'cancelled') log('claude error', e.code, e.message);
    write({ t: 'err', code: e.code || 'upstream_error', message: e.message || 'Claude did not answer.', reason: e.reason });
  } finally { clearInterval(ping); release(); res.end(); }
}

// ---------- notebook storage (JSON files in PL_DATA_DIR) ----------
const SEG = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
function dataPath(p, wantDoc) {
  const segs = String(p || '').split('/');
  if (!segs.length || segs.some(s => !SEG.test(s) || s === '.' || s === '..')) throw Object.assign(new Error('Bad path'), { status: 400 });
  if (wantDoc !== (segs.length % 2 === 0)) throw Object.assign(new Error(wantDoc ? 'Not a document path' : 'Not a collection path'), { status: 400 });
  return path.join(CFG.dataDir, ...segs);
}
async function handleDb(req, res, url) {
  const op = url.pathname.slice('/api/db/'.length), p = url.searchParams.get('path');
  if (op === 'list') {
    const dir = dataPath(p, false); let names = [];
    try { names = (await fsp.readdir(dir)).filter(n => n.endsWith('.json')); } catch {}
    const docs = [];
    for (const n of names) { try { docs.push({ id: n.slice(0, -5), data: JSON.parse(await fsp.readFile(path.join(dir, n), 'utf8')) }); } catch {} }
    return send(res, 200, { docs });
  }
  const file = dataPath(p, true) + '.json';
  if (op === 'get') { try { return send(res, 200, { exists: true, data: JSON.parse(await fsp.readFile(file, 'utf8')) }); } catch { return send(res, 200, { exists: false }); } }
  if (op === 'set' && req.method === 'PUT') {
    const body = await readJson(req, 20 * 1024 * 1024);
    if (!body || typeof body.data !== 'object' || Array.isArray(body.data)) return send(res, 400, { error: 'Body must be an object' });
    await fsp.mkdir(path.dirname(file), { recursive: true });
    const tmp = file + '.' + process.pid + '.tmp';
    await fsp.writeFile(tmp, JSON.stringify(body.data)); await fsp.rename(tmp, file);
    return send(res, 200, { ok: true });
  }
  if (op === 'delete' && req.method === 'DELETE') { await fsp.rm(file, { force: true }); return send(res, 200, { ok: true }); }
  send(res, 404, { error: 'Unknown storage call' });
}

// ---------- arXiv and paper search ----------
const ARXIV_ID = /^(\d{4}\.\d{4,5}(v\d+)?|[a-z\-]+(\.[A-Z]{2})?\/\d{7}(v\d+)?)$/i;
async function handlePdf(req, res, url) {
  const id = decodeURIComponent(url.pathname.slice('/api/pdf/'.length));
  if (!ARXIV_ID.test(id)) return send(res, 400, { error: 'That is not an arXiv ID.' });
  let r;
  try { r = await fetch('https://arxiv.org/pdf/' + id, { headers: { 'user-agent': 'PaperLens/1.0 (personal paper reader)' }, redirect: 'follow' }); }
  catch { return send(res, 502, { error: 'Your Mac could not reach arXiv. Check its internet connection, or upload the PDF instead.' }); }
  if (!r.ok || !/pdf/i.test(r.headers.get('content-type') || '')) return send(res, 502, { error: 'arXiv did not return a PDF (' + r.status + '). Try again shortly.' });
  res.writeHead(200, { 'content-type': 'application/pdf', 'cache-control': 'private, max-age=86400' });
  Readable.fromWeb(r.body).pipe(res);
}
async function handleSearch(req, res, url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 300);
  if (!q) return send(res, 400, { error: 'Empty search' });
  const out = [];
  try {
    const h = CFG.s2Key ? { 'x-api-key': CFG.s2Key } : {};
    const r = await fetch('https://api.semanticscholar.org/graph/v1/paper/search?limit=10&fields=title,year,authors,externalIds,citationCount&query=' + encodeURIComponent(q), { headers: h });
    if (r.ok) (await r.json()).data?.forEach(p => out.push({ title: p.title, year: p.year || '', authors: (p.authors || []).slice(0, 4).map(a => a.name).join(', '), arxiv: p.externalIds?.ArXiv || '', cites: p.citationCount }));
  } catch {}
  if (out.filter(p => p.arxiv).length < 3) {
    try {
      const r = await fetch('https://export.arxiv.org/api/query?max_results=8&sortBy=relevance&search_query=' + encodeURIComponent('all:' + q));
      const xml = await r.text();
      for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
        const e = m[1], g = t => ((e.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')) || [])[1] || '').replace(/\s+/g, ' ').trim();
        const id = (g('id').match(/abs\/([^v\s]+(v\d+)?)/) || [])[1] || '';
        if (!out.some(p => p.arxiv && p.arxiv === id)) out.push({ title: g('title'), year: g('published').slice(0, 4), authors: [...e.matchAll(/<name>([^<]+)<\/name>/g)].slice(0, 4).map(x => x[1]).join(', '), arxiv: id, cites: null });
      }
    } catch {}
  }
  send(res, 200, { papers: out.filter(p => p.title) });
}

// ---------- static files ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
async function handleStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.join(CFG.publicDir, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(CFG.publicDir)) return send(res, 404, { error: 'Not found' });
  try {
    const data = await fsp.readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': rel === '/index.html' ? 'no-cache' : 'public, max-age=3600', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
    res.end(data);
  } catch { send(res, 404, { error: 'Not found' }); }
}

// ---------- sign-in page ----------
const LOGO = '<svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#f3f1ec"/><rect x="14" y="22" width="58" height="4" rx="2" fill="#cfc9bd"/><rect x="12" y="41" width="76" height="17" rx="3" fill="#ffe98a"/><rect x="14" y="75" width="46" height="4" rx="2" fill="#cfc9bd"/><circle cx="54" cy="49" r="19" fill="none" stroke="#16181c" stroke-width="5"/><line x1="68" y1="63" x2="81" y2="76" stroke="#b31b1b" stroke-width="7" stroke-linecap="round"/></svg>';
function loginPage(noPassword) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Sign in · Paper Lens</title><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="icon" type="image/png" href="/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Paper Lens"><meta name="theme-color" content="#16181c">
<style>
*{box-sizing:border-box}html,body{margin:0;min-height:100%}
body{background:#16181c;color:#16181c;font:16px/1.5 ui-serif,Georgia,'Iowan Old Style',serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
.card{background:#f3f1ec;border-radius:16px;padding:32px 28px 26px;width:100%;max-width:380px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.top{display:flex;gap:14px;align-items:center;margin-bottom:22px}
h1{font-size:26px;margin:0;letter-spacing:-.01em}.sub{font:13px/1.4 ui-sans-serif,system-ui,sans-serif;color:#6b6559;margin:2px 0 0}
label{display:block;font:600 13px ui-sans-serif,system-ui,sans-serif;margin:0 0 6px}
input[type=password]{width:100%;font:16px ui-monospace,Menlo,monospace;padding:12px 13px;border:1.5px solid #cfc9bd;border-radius:10px;background:#fff;color:#16181c}
input[type=password]:focus{outline:none;border-color:#16181c;box-shadow:0 0 0 3px #ffe98a}
button{margin-top:14px;width:100%;font:600 16px ui-sans-serif,system-ui,sans-serif;padding:12px;border:0;border-radius:10px;background:#16181c;color:#f3f1ec;cursor:pointer}
button:disabled{opacity:.6}
.err{min-height:20px;margin:10px 0 0;font:14px/1.4 ui-sans-serif,system-ui,sans-serif;color:#b31b1b}
.note{margin:14px 0 0;font:12.5px/1.45 ui-sans-serif,system-ui,sans-serif;color:#6b6559}
code{font:12.5px ui-monospace,Menlo,monospace;background:#e7e3da;padding:1px 4px;border-radius:4px}
</style></head><body><main class="card">
<div class="top">${LOGO}<div><h1>Paper Lens</h1><p class="sub">Running on your Mac</p></div></div>
${noPassword
  ? '<p class="err">No password has been set yet.</p><p class="note">On your Mac, open Terminal and run:<br><code>cd ~/PaperLens &amp;&amp; ./start.sh --set-password</code><br>then reload this page.</p>'
  : `<form id="f" autocomplete="on">
<input type="text" name="username" value="paperlens" autocomplete="username" hidden>
<label for="pw">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" autofocus required>
<button id="go" type="submit">Sign in</button>
<p class="err" id="err" role="alert"></p>
</form>
<p class="note">You'll stay signed in on this device for ${CFG.sessionDays} days.</p>`}
</main>
<script>
const f=document.getElementById('f');
if(f)f.addEventListener('submit',async e=>{e.preventDefault();const go=document.getElementById('go'),err=document.getElementById('err');go.disabled=true;err.textContent='';
 try{const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({password:document.getElementById('pw').value})});
  const j=await r.json().catch(()=>({}));
  if(r.ok){let n=new URLSearchParams(location.search).get('next')||'/';if(!/^\\/(?![\\/\\\\])/.test(n))n='/';location.replace(n);return}
  err.textContent=j.message||'That password did not work.';}
 catch(x){err.textContent='Could not reach your Mac. Check that it is awake and online.'}
 go.disabled=false;document.getElementById('pw').select();});
</script></body></html>`;
}
async function handleLogin(req, res) {
  if (req.method !== 'POST') return send(res, 405, { message: 'Use POST' });
  if (!AUTH.password) return send(res, 503, { code: 'no_password', message: 'No password is set yet. On your Mac run: cd ~/PaperLens && ./start.sh --set-password' });
  const why = lockedOut(req); if (why) return send(res, 429, { code: 'locked', message: why });
  const body = await readJson(req, 4096);
  if (!checkPassword(body.password)) { noteFail(req); await new Promise(r => setTimeout(r, 800)); return send(res, 401, { code: 'wrong_password', message: 'That password did not work.' }); }
  fails.delete(clientKey(req));
  const token = newSession(req);
  log('signed in:', String(req.headers['user-agent'] || 'unknown device').slice(0, 80));
  send(res, 200, { ok: true }, { 'set-cookie': sessionCookie(req, token, CFG.sessionDays * 86400) });
}
function handleLogout(req, res, session) {
  if (req.method !== 'POST') return send(res, 405, { message: 'Use POST' });
  if (session) { refreshAuth(true); AUTH.sessions = AUTH.sessions.filter(x => x.id !== session.id); saveAuth(); }
  send(res, 200, { ok: true }, { 'set-cookie': sessionCookie(req, '', 0) });
}

// ---------- server ----------
let claudeVersion = null;
execFile(CFG.claude, ['--version'], { timeout: 15000 }, (e, out) => { claudeVersion = e ? null : String(out).trim(); });

const SECURITY_HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  try {
    const auth = await authorize(req, url);
    const p = url.pathname;
    if (!auth.ok) {
      if (auth.status === 401 && req.method === 'GET' && !p.startsWith('/api/')) {
        res.writeHead(302, { location: '/login' + (p === '/' || p === '/index.html' ? '' : '?next=' + encodeURIComponent(p + url.search)), 'cache-control': 'no-store' });
        return res.end();
      }
      return send(res, auth.status || 403, { code: auth.status === 401 ? 'login_required' : 'forbidden', message: auth.why });
    }
    if (p === '/login') {
      if (auth.session) { res.writeHead(302, { location: '/', 'cache-control': 'no-store' }); return res.end(); }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(loginPage(!AUTH.password));
    }
    if (p === '/api/login') return await handleLogin(req, res);
    if (p === '/api/logout') return handleLogout(req, res, auth.session);
    if (p === '/api/health') return send(res, 200, auth.who
      ? { ok: true, claude: claudeVersion, models: CFG.models, auth: CFG.auth, user: auth.who }
      : { ok: true, signedIn: false, passwordSet: !!AUTH.password });
    if (p === '/api/sample' && req.method === 'POST') return await handleSample(req, res);
    if (p.startsWith('/api/db/')) return await handleDb(req, res, url);
    if (p.startsWith('/api/pdf/')) return await handlePdf(req, res, url);
    if (p === '/api/search') return await handleSearch(req, res, url);
    if (p.startsWith('/api/')) return send(res, 404, { error: 'Unknown endpoint' });
    return await handleStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.message || 'Server error' }); else res.end();
  }
});

// Reads one line from the terminal without showing it (or from a pipe, for scripts).
function readSecret(prompt) {
  return new Promise(resolve => {
    const stdin = process.stdin;
    if (!stdin.isTTY) { let d = ''; stdin.setEncoding('utf8'); stdin.on('data', c => d += c); stdin.on('end', () => resolve(d.split(/\r?\n/)[0] || '')); return; }
    process.stdout.write(prompt); let s = '';
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    const on = ch => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', on); process.stdout.write('\n'); return resolve(s); }
        if (c === '\u0003') { process.stdout.write('\n'); process.exit(130); }
        if (c === '\u007f' || c === '\b') { if (s) { s = s.slice(0, -1); } continue; }
        s += c;
      }
    };
    stdin.on('data', on);
  });
}
async function setPasswordCli() {
  console.log('Choose the password you will type on your phone and other computers to open Paper Lens.');
  console.log('Press Enter without typing anything to have a strong one generated for you.\n');
  let pw = await readSecret('New password: ');
  let generated = false;
  if (!pw) { pw = generatePassword(); generated = true; }
  else {
    if (pw.length < 12) { console.error('Use at least 12 characters (this link is on the public internet). Nothing was changed.'); process.exit(1); }
    if (process.stdin.isTTY && (await readSecret('Type it again: ')) !== pw) { console.error('The two passwords did not match. Nothing was changed.'); process.exit(1); }
  }
  AUTH = loadAuth();
  AUTH.password = hashPassword(pw);
  AUTH.sessions = []; // a new password signs out every device
  saveAuth();
  if (generated) console.log('\nYour Paper Lens password is:\n\n    ' + pw + '\n\nSave it in your password manager now. It is not shown again (run this again to make a new one).');
  console.log('\nPassword saved. Every device has been signed out and will ask for the new password.');
}

if (process.argv.includes('--set-password')) {
  setPasswordCli().then(() => process.exit(0));
} else if (process.argv.includes('--sign-out-everywhere')) {
  AUTH = loadAuth(); const n = AUTH.sessions.length; AUTH.sessions = []; saveAuth();
  console.log('Ended ' + n + ' session' + (n === 1 ? '' : 's') + '. Every device will ask for the password again.');
  process.exit(0);
} else if (process.argv.includes('--check')) {
  console.log('Checking Claude Code at "' + CFG.claude + '" with model ' + CFG.models.quick + '…');
  runClaude({ text: 'Reply with exactly: Paper Lens is connected.', images: [], tier: 'quick' }, d => process.stdout.write(d))
    .then(r => { console.log('\n\nOK. Claude answered (' + r.text.length + ' characters). Your Mac is ready to be Paper Lens\'s brain.'); process.exit(0); })
    .catch(e => { console.error('\n\nNOT WORKING: ' + e.message); process.exit(1); });
} else {
  server.listen(CFG.port, CFG.host, () => {
    log(`Paper Lens is running at http://localhost:${CFG.port}`);
    log(`Notebook data: ${CFG.dataDir}`);
    if (CFG.auth === 'cloudflare') log(CFG.team && CFG.aud ? `Sign-in: Cloudflare Access (${CFG.team})` : 'Sign-in: Cloudflare Access, but PL_ACCESS_TEAM_DOMAIN and PL_ACCESS_AUD are not set, so remote requests are refused');
    else log(AUTH.password ? `Sign-in: Paper Lens password (${AUTH.sessions.length} signed-in device${AUTH.sessions.length === 1 ? '' : 's'})` : 'Sign-in: NO PASSWORD SET. Nobody can sign in until you run ./start.sh --set-password');
    if (CFG.publicHost) log(`Public link: https://${CFG.publicHost}`);
  });
}
