> **Archived.** This is the earlier Cloudflare Workers version, which used a Claude API key. Paper Lens now runs on your Mac (see `../../mac`). Kept for reference, for example if you later move the front end to a free `workers.dev` Worker with a Workers VPC binding to your Mac.

# Paper Lens

Paste an arXiv link (or upload a PDF) and get a newcomer-friendly breakdown: the question, why the experiments were designed that way, exactly what was done, the key equations, figures and tables (with crops of the originals), results and limits. Tap any term for a plain explanation and its source paper, then dive in, as deep as you like.

Runs as one Cloudflare Worker on the free plan. The Claude API key lives in Cloudflare as a secret and never reaches the browser.

## What's in here

| File | What it is |
|---|---|
| `worker.js` | **The whole app in one file.** Deploy this, or paste it into the Cloudflare dashboard. |
| `wrangler.jsonc` | Settings for deploying from the command line. |
| `src/` | Source: `index.html` (page), `app.js` (front end), `sample.js` (demo paper), `worker.src.js` (server). |
| `build.mjs` | Rebuilds `worker.js` from `src/` after you edit it: `node build.mjs`. |

## Settings

Every setting has a default. Change them in `wrangler.jsonc` → `vars`, or in the dashboard under the Worker's **Settings → Variables and Secrets**.

| Name | Type | Default | What it does |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | **Secret** (required) | none | Your Claude API key from the Claude Console. |
| `LIMITS` | KV binding | none | Storage for the daily caps. Without it there is no cap. |
| `DAILY_CAP` | Variable | 200 | Claude requests per day for the whole site. |
| `PER_IP_DAILY_CAP` | Variable | 60 | Claude requests per day per visitor. |
| `MAX_TOKENS` | Variable | 16000 | Longest answer any single request can get. |
| `MODELS` | Variable | Sonnet, Opus, Haiku 5.5 | JSON list of models visitors can pick, e.g. `[{"id":"claude-sonnet-5-5","label":"Sonnet"}]` |
| `DEFAULT_READ_MODEL` | Variable | first in `MODELS` | Model for paper breakdowns. |
| `DEFAULT_QUICK_MODEL` | Variable | the Haiku model | Model for quick margin notes. |
| `S2_API_KEY` | Secret (optional) | none | Free Semantic Scholar key for steadier search. |

Reading one paper uses about 2 requests (upload + breakdown). Each margin note, search or question uses 1. Caps reset at midnight UTC.

## Deploy option A: command line

```bash
npx wrangler login
npx wrangler kv namespace create LIMITS     # paste the printed id into wrangler.jsonc
npx wrangler secret put ANTHROPIC_API_KEY   # paste your key when asked
npx wrangler deploy
```

Your site is at `https://paperlens.<your-subdomain>.workers.dev`.

## Deploy option B: dashboard only (no installs)

1. **Workers & Pages → Create → Worker**. Name it `paperlens` and deploy the starter.
2. **Edit code**: replace everything with the contents of `worker.js`, then **Deploy**.
3. **Settings → Variables and Secrets → Add**: Type *Secret*, name `ANTHROPIC_API_KEY`, value = your key.
4. **Storage & Databases → KV → Create** a namespace called `LIMITS`. Then in the Worker: **Settings → Bindings → Add → KV namespace**, variable name `LIMITS`, select that namespace.

## Switching to a different Claude account

Create a key in the new account's Console and replace the `ANTHROPIC_API_KEY` secret, either in the dashboard or with `npx wrangler secret put ANTHROPIC_API_KEY`. Nothing else changes.

## Notes

- Notebooks and trails are saved in each visitor's browser. Use **Notebook → Export / Import** to move yours between devices.
- Uploaded PDFs are stored in your Claude account's Files storage so follow-up questions are cheaper. You can delete them from the Console at any time.
- To make the site private later, put it behind Cloudflare Access (free for up to 50 users) with an email one-time PIN. No code changes needed.
