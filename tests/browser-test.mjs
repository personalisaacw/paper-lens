// Browser check of the Mac-hosted app: sign-in page, app boot, storage and Claude through the
// adapter, the Sign out button and the "signed out" banner. Uses a fake `claude` and temp folders.
//   cd tests && npm install && node browser-test.mjs
// Uses the `puppeteer` package (downloads its own Chrome). To use an installed Chrome instead:
//   CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node browser-test.mjs
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE);
let puppeteer; try { puppeteer = (await import('puppeteer')).default; } catch { puppeteer = (await import('puppeteer-core')).default; }
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-browser-')), PORT = 20000 + Math.floor(Math.random() * 20000), B = `http://127.0.0.1:${PORT}`;
const PW = 'correct horse battery staple';
const env = { ...process.env, PL_CLAUDE_BIN: path.join(HERE, 'fakeclaude.mjs'), PL_DATA_DIR: T + '/data', PL_AUTH_FILE: T + '/auth.json', PL_PORT: String(PORT), FAKE_LOG_DIR: T };
execFileSync('node', [ROOT + '/mac/server.mjs', '--set-password'], { env, input: PW + '\n' });
const srv = spawn('node', [ROOT + '/mac/server.mjs'], { env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const ok = (name, cond, got) => { console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond ? '' : '  (got: ' + got + ')')); if (!cond) failed++; };

try {
  for (let i = 0; i < 50; i++) { try { await fetch(B + '/api/health'); break; } catch { await sleep(100); } }
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || undefined });
  const p = await browser.newPage(); await p.setViewport({ width: 390, height: 844 });
  const errors = []; p.on('pageerror', e => errors.push(e.message));

  await p.goto(B + '/', { waitUntil: 'networkidle0' });
  ok('opens on the sign-in page', p.url().endsWith('/login'), p.url());
  await p.type('#pw', 'wrong password here'); await p.click('#go');
  await p.waitForFunction(() => document.getElementById('err').textContent, { timeout: 5000 });
  ok('wrong password shows an error', /did not work/.test(await p.$eval('#err', e => e.textContent)));
  await p.click('#pw', { clickCount: 3 }); await p.type('#pw', PW);
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('#go')]);
  ok('right password opens the app', p.url() === B + '/', p.url());
  await sleep(2000);
  const status = await p.$eval('#status', e => e.innerText);
  ok('status says Claude is ready on the Mac', /Claude ready on your Mac/.test(status), status);
  const doc = await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('data/users/me/t').set({ hi: 1 }); return (await db.doc('data/users/me/t').get()).data(); });
  ok('storage round trip', doc && doc.hi === 1, JSON.stringify(doc));
  const ans = await p.evaluate(async () => (await (await window.claude.use('sample'))('ping', { modelTier: 'quick' })).text);
  ok('Claude answers through the adapter', /ANSWER: ping/.test(ans), ans);

  execFileSync('node', [ROOT + '/mac/server.mjs', '--sign-out-everywhere'], { env }); await sleep(2300);
  const err = await p.evaluate(async () => { try { await (await window.claude.use('db')).doc('data/users/me/t').get(); return 'no error'; } catch (e) { return e.code; } });
  ok('signed-out request reports session_expired', err === 'session_expired', err);
  ok('signed-out banner appears', !!(await p.$('#plSignedOut')));

  await p.goto(B + '/login', { waitUntil: 'networkidle0' }); await p.type('#pw', PW);
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('#go')]);
  await p.click('[data-tab=notebook]'); await sleep(300);
  await Promise.all([p.waitForNavigation(), p.click('#nbSignOut')]);
  ok('Sign out button returns to sign-in', p.url().endsWith('/login'), p.url());
  await p.goto(B + '/', { waitUntil: 'networkidle0' });
  ok('stays signed out', p.url().endsWith('/login'), p.url());
  ok('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
} finally { srv.kill(); fs.rmSync(T, { recursive: true, force: true }); }
console.log(failed ? `\n${failed} failed` : '\nall passed'); process.exit(failed ? 1 : 0);
