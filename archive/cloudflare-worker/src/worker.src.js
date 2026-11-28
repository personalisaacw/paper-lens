// Paper Lens — Cloudflare Worker
// Serves the app and proxies Claude, arXiv and Semantic Scholar so the API key never reaches the browser.
// Settings live in Cloudflare (wrangler.jsonc "vars" or the dashboard), not in this file:
//   ANTHROPIC_API_KEY   secret, required
//   LIMITS              KV namespace binding, used for the daily caps
//   DAILY_CAP           Claude requests per day for the whole site   (default 200)
//   PER_IP_DAILY_CAP    Claude requests per day per visitor IP        (default 60)
//   MAX_TOKENS          ceiling on any single answer                  (default 16000)
//   MODELS              JSON list of {id,label} the app may switch between
//   DEFAULT_READ_MODEL  model for paper breakdowns
//   DEFAULT_QUICK_MODEL model for quick margin notes
//   S2_API_KEY          optional Semantic Scholar key for steadier search

const HTML = "__HTML__";

const DEFAULT_MODELS = [
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5 · balanced" },
  { id: "claude-opus-5-5", label: "Opus 5.5 · strongest, pricier" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5 · fastest, cheapest" },
];
const ANTHROPIC = "https://api.anthropic.com/v1";
const AHEADERS = (env) => ({
  "x-api-key": env.ANTHROPIC_API_KEY,
  "anthropic-version": "2023-06-01",
  "anthropic-beta": "files-api-2025-04-14",
});
const ARXIV_ID = /^(\d{4}\.\d{4,5}(v\d+)?|[a-z\-]+(\.[A-Z]{2})?\/\d{7}(v\d+)?)$/i;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      const p = url.pathname;
      if (p === "/api/config") return await config(env);
      if (p === "/api/claude" && req.method === "POST") return await claudeProxy(req, env, ctx, url);
      if (p === "/api/files" && req.method === "POST") return await filesProxy(req, env, ctx, url);
      if (p.startsWith("/api/pdf/")) return await pdfProxy(url);
      if (p === "/api/search") return await search(url, env);
      if (p.startsWith("/api/")) return err(404, "not_found", "Unknown endpoint.");
      return new Response(HTML, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-cache",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
        },
      });
    } catch (e) {
      return err(500, "server_error", String((e && e.message) || e));
    }
  },
};

const json = (o, status = 200, extra = {}) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...extra } });
const err = (status, type, message) => json({ error: { type, message } }, status);
const num = (v, d) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};
const today = () => new Date().toISOString().slice(0, 10);

function models(env) {
  try {
    const m = env.MODELS ? JSON.parse(env.MODELS) : null;
    if (Array.isArray(m) && m.length && m.every((x) => x && typeof x.id === "string")) return m;
  } catch (e) {}
  return DEFAULT_MODELS;
}
const caps = (env) => ({ daily: num(env.DAILY_CAP, 200), perIp: num(env.PER_IP_DAILY_CAP, 60) });

async function config(env) {
  const m = models(env);
  let used = null;
  if (env.LIMITS) used = parseInt((await env.LIMITS.get("d:" + today())) || "0", 10);
  return json({
    models: m,
    defaults: {
      read: m.some((x) => x.id === env.DEFAULT_READ_MODEL) ? env.DEFAULT_READ_MODEL : m[0].id,
      quick: m.some((x) => x.id === env.DEFAULT_QUICK_MODEL)
        ? env.DEFAULT_QUICK_MODEL
        : (m.find((x) => /haiku/i.test(x.id)) || m[0]).id,
    },
    caps: caps(env),
    usage: { today: used },
    limitsOn: !!env.LIMITS,
    hasKey: !!env.ANTHROPIC_API_KEY,
  });
}

function sameOrigin(req, url) {
  const o = req.headers.get("origin");
  if (!o) return true;
  try {
    return new URL(o).host === url.host;
  } catch (e) {
    return false;
  }
}

// Counts one Claude request against the daily caps. Returns a Response when over the cap.
async function gate(req, env, ctx) {
  if (!env.LIMITS) return { n: null };
  const c = caps(env);
  const d = today();
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const [g, p] = await Promise.all([env.LIMITS.get("d:" + d), env.LIMITS.get("ip:" + d + ":" + ip)]);
  const gn = parseInt(g || "0", 10),
    pn = parseInt(p || "0", 10);
  if (gn >= c.daily)
    return err(429, "daily_cap", `Paper Lens has used its ${c.daily} Claude requests for today. It resets at midnight UTC.`);
  if (pn >= c.perIp)
    return err(429, "daily_cap", `You have used today's ${c.perIp} requests from your connection. It resets at midnight UTC.`);
  ctx.waitUntil(
    Promise.all([
      env.LIMITS.put("d:" + d, String(gn + 1), { expirationTtl: 172800 }),
      env.LIMITS.put("ip:" + d + ":" + ip, String(pn + 1), { expirationTtl: 172800 }),
    ])
  );
  return { n: gn + 1 };
}

function guard(req, env, url) {
  if (!sameOrigin(req, url)) return err(403, "forbidden", "Cross-site requests are not allowed.");
  if (!env.ANTHROPIC_API_KEY)
    return err(500, "no_key", "This site has no Claude API key yet. Add the ANTHROPIC_API_KEY secret in Cloudflare.");
  return null;
}

async function claudeProxy(req, env, ctx, url) {
  const bad = guard(req, env, url);
  if (bad) return bad;
  if (num(req.headers.get("content-length"), 0) > 300000) return err(413, "too_large", "Request too large.");
  const text = await req.text();
  if (text.length > 300000) return err(413, "too_large", "Request too large.");
  let b;
  try {
    b = JSON.parse(text);
  } catch (e) {
    return err(400, "bad_json", "Invalid request.");
  }
  if (!models(env).some((m) => m.id === b.model)) return err(400, "bad_model", "That model is not enabled on this site.");
  if (!Array.isArray(b.messages) || !b.messages.length) return err(400, "bad_request", "No messages.");
  const body = {
    model: b.model,
    max_tokens: Math.min(num(b.max_tokens, 4000), num(env.MAX_TOKENS, 16000)),
    messages: b.messages,
    stream: true,
  };
  if (typeof b.system === "string" && b.system) body.system = b.system;
  const g = await gate(req, env, ctx);
  if (g instanceof Response) return g;
  const r = await fetch(ANTHROPIC + "/messages", {
    method: "POST",
    headers: { ...AHEADERS(env), "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const h = { "content-type": r.headers.get("content-type") || "text/event-stream", "cache-control": "no-cache" };
  if (g.n != null) h["x-usage-today"] = String(g.n);
  return new Response(r.body, { status: r.status, headers: h });
}

async function filesProxy(req, env, ctx, url) {
  const bad = guard(req, env, url);
  if (bad) return bad;
  const ct = req.headers.get("content-type") || "";
  if (!ct.startsWith("multipart/form-data")) return err(400, "bad_request", "Expected a file upload.");
  if (num(req.headers.get("content-length"), 0) > 33 * 1024 * 1024)
    return err(413, "too_large", "PDFs must be under 32 MB.");
  const g = await gate(req, env, ctx);
  if (g instanceof Response) return g;
  const buf = await req.arrayBuffer();
  if (buf.byteLength > 33 * 1024 * 1024) return err(413, "too_large", "PDFs must be under 32 MB.");
  const r = await fetch(ANTHROPIC + "/files", { method: "POST", headers: { ...AHEADERS(env), "content-type": ct }, body: buf });
  const h = { "content-type": "application/json" };
  if (g.n != null) h["x-usage-today"] = String(g.n);
  return new Response(r.body, { status: r.status, headers: h });
}

async function pdfProxy(url) {
  const id = decodeURIComponent(url.pathname.slice("/api/pdf/".length));
  if (!ARXIV_ID.test(id)) return err(400, "bad_id", "That is not an arXiv ID.");
  const r = await fetch("https://arxiv.org/pdf/" + id, {
    headers: { "user-agent": "PaperLens/1.0 (personal paper reader)" },
    cf: { cacheTtl: 86400, cacheEverything: true },
  });
  if (!r.ok) return err(r.status === 404 ? 404 : 502, "arxiv", "arXiv returned an error (" + r.status + ").");
  if (!/pdf/i.test(r.headers.get("content-type") || ""))
    return err(502, "arxiv", "arXiv did not return a PDF. It may be rate-limiting; try again shortly.");
  return new Response(r.body, { headers: { "content-type": "application/pdf", "cache-control": "public, max-age=86400" } });
}

async function search(url, env) {
  const q = (url.searchParams.get("q") || "").trim().slice(0, 300);
  if (!q) return err(400, "bad_request", "Empty search.");
  if (url.searchParams.get("src") === "arxiv") {
    const r = await fetch(
      "https://export.arxiv.org/api/query?search_query=" + encodeURIComponent("all:" + q) + "&start=0&max_results=8&sortBy=relevance",
      { cf: { cacheTtl: 3600, cacheEverything: true } }
    );
    return new Response(r.body, { status: r.status, headers: { "content-type": "application/xml" } });
  }
  const headers = {};
  if (env.S2_API_KEY) headers["x-api-key"] = env.S2_API_KEY;
  const r = await fetch(
    "https://api.semanticscholar.org/graph/v1/paper/search?query=" +
      encodeURIComponent(q) +
      "&limit=10&fields=title,year,authors,externalIds,citationCount",
    { headers, cf: { cacheTtl: 3600, cacheEverything: true } }
  );
  return new Response(r.body, { status: r.status, headers: { "content-type": "application/json" } });
}
