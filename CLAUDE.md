# Paper Lens: notes for Claude Code

Paper Lens is a personal app for learning from arXiv papers fast. You paste a link or upload a PDF and get a newcomer-friendly breakdown: question, hypothesis, background, protocol, design rationale, equations, figures and tables (with crops), results, conclusion (the authors' take and how it fits other research) and limits. Tap any term for a plain-language explanation and the paper that introduced it, recursively. A notebook keeps the papers, terms, highlight chats and explanations.

It runs in two places from **one source file**:

1. **claude.ai artifact**: `artifact/index.html`, published from a claude.ai chat. It uses the artifact runtime (`window.claude.use('sample' | 'db' | 'mcp' | 'user' | 'downloads')`).
2. **The owner's Mac**: `mac/`, a zero-dependency Node server that serves a built copy of the app. It answers Claude requests with `claude -p` on the owner's Claude plan and is reached from other devices through Tailscale Funnel with a password sign-in.

## Layout

```
artifact/index.html     THE app: HTML + CSS + JS in one file (pdf.js and MathJax from CDNs). Edit UI and logic here.
artifact/thumb.png      artifact cover image
build/adapter.js        Mac-only shim: implements window.claude.use(...) on top of the Mac server's /api/*
build/build.py          artifact/index.html + adapter.js + small text patches  ->  mac/public/index.html
mac/server.mjs          the server (Node 18+, no npm packages)
mac/public/             what the server serves; index.html here is GENERATED, never edit it by hand
mac/install.sh          installs or updates ~/PaperLens and its LaunchAgent (com.paperlens.server)
mac/funnel.sh           Tailscale Funnel on / off / status
mac/start.sh            runs the server with config.env (also: --check, --set-password, --sign-out-everywhere)
mac/config.env          TEMPLATE settings. The live copy is ~/PaperLens/config.env and is never overwritten.
mac/README.md           the owner's setup guide (keep it accurate when behavior changes)
tests/server-test.sh    curl tests of the server with a fake claude (fast, no Claude usage)
tests/browser-test.mjs  headless-browser tests of sign-in and the app on the Mac build
tests/fakeclaude.mjs    stand-in for `claude -p` stream-json output
archive/cloudflare-worker/  superseded API-key version on Cloudflare Workers; reference only
```

## Everyday workflow

1. Change `artifact/index.html` (app), `build/adapter.js` (Mac runtime shim), or `mac/server.mjs` (server).
2. If you touched the artifact or the adapter, rebuild: `python3 build/build.py`. Each `rep()` patch in build.py must match the artifact text exactly once. If the build stops with `MISSING`, update that patch to match the new artifact code; don't loosen it.
3. Test: `bash tests/server-test.sh`. For UI or adapter changes, also run `cd tests && npm install && npm run browser`. Set `CHROME_PATH` to use the installed Chrome.
4. Deploy to the running Mac install: `./mac/install.sh --update`. It copies to `~/PaperLens`, keeps `config.env`, `auth.json` and `data/`, and restarts the service. Then check `tail -20 ~/PaperLens/server.log`.
5. The claude.ai artifact doesn't update by itself. The owner republishes `artifact/index.html` from a claude.ai chat when they want the artifact version updated too.

## Things that must stay true

**Claude can never act on the Mac.**
- `claudeArgs()` in server.mjs passes `--tools ""`, `--safe-mode`, `--strict-mcp-config`, `--no-session-persistence` and `--disable-slash-commands`, and runs in an empty temp folder.
- Never add tools, MCP servers, `--dangerously-*` flags, a working directory with files, or `--bare`. (`--bare` needs an API key; the owner uses their plan through OAuth.)

**Everything needs a sign-in.**
- Every route except those in `PUBLIC` (sign-in page, `/api/login`, `/api/health`, icons, manifest) requires a session.
- Tailscale forwards from 127.0.0.1, so loopback is **not** proof that a request is local. Don't add "local requests skip sign-in" shortcuts.
- Keep the server bound to `127.0.0.1`.

**Secrets.**
- `auth.json` holds only a scrypt hash and SHA-256 hashes of session tokens, with mode 0600. Never log passwords, tokens or cookies.
- Don't commit `config.env` values, `auth.json`, `data/` or `server.log` (see `.gitignore`). The repo's `mac/config.env` stays a blank template.

**Request checks.**
- Mutating requests must pass the origin check (`sameOrigin`: Host, X-Forwarded-Host or `PL_PUBLIC_URL`) and send JSON (415 otherwise). Cookies stay `HttpOnly; SameSite=Lax`, plus `Secure` over https.
- Brute-force limits: 5 per client per 15 minutes, 20 per hour in total. They are in memory, so a restart clears them.

**Compatibility.**
- The adapter mirrors the artifact runtime, so the same app code runs in both places. When the app starts using a new capability or option, implement it in `build/adapter.js` and the server too.
- The artifact must also keep working on claude.ai. The artifact runtime caps are 4 images per request (`sample.limits().images.maxCount`), about 256 KB per prompt (`maxPromptBytes`) and 256 KiB per db document. The app reads these limits at runtime, so don't hard-code the Mac's larger ones (8 images, 700 KB) in the artifact.

## Server API (mac/server.mjs)

| Endpoint | What it does |
|---|---|
| `POST /api/sample` | `{input, images[{media_type,data}], modelTier}` streams NDJSON: `{t:'queued'}`, `{t:'ping'}` (every 15 s), `{t:'d',text}`, `{t:'done',text,truncated}` or `{t:'err',code,message}` |
| `/api/db/get` · `set` (PUT) · `list` · `delete` (DELETE) | `?path=` Firestore-style paths stored as JSON files in `PL_DATA_DIR`. Documents have even segment counts. |
| `GET /api/pdf/:arxivId` | proxies the arXiv PDF |
| `GET /api/search?q=` | Semantic Scholar plus arXiv results: `{papers:[{title,year,authors,arxiv,cites}]}` |
| `POST /api/login` · `POST /api/logout` · `GET /login` | password sign-in |
| `GET /api/health` | minimal when signed out; details when signed in |

Models come from `PL_MODEL_QUICK` / `DEFAULT` / `COMPLEX` (haiku / sonnet / opus by default). `classify()` maps CLI errors (not signed in, usage limit, overload) to friendly messages.

## App internals worth knowing (artifact/index.html)

**Reading a PDF.** pdf.js extracts text segments (handling two columns) and finds figure, table and equation regions from the operator list. Pass 1 sends the text plus a region catalogue and gets the breakdown JSON with region ids. Pass 2 sends crops (up to `LIM.images` per call) to describe figures and verify equations. Long papers are budgeted by bytes and the overflow is condensed.

**Rendering.** MathJax 3 (tex-svg) renders the maths. Highlight-to-ask keeps maths via `texText` / `selectionTex`.

**Storage.** Each record has a `_saved` timestamp and the newer copy wins. Failed saves are queued (`SYNC.pending`) and retried. Paper text is chunked into the `texts` collection. Notebook → Back up / Restore exports and imports everything as JSON.

**Learning how the owner reads** (`design/research/learning.md`).
- Every assistant and highlight-chat answer starts with a hidden `[[topic: T; follows: F]]` line (`TAG_RULE`). `splitTag` strips it, also while streaming, and saves `t`/`r` on the question.
- 👍/👎 (`f`, `why`) and copy/share (`k`) are saved on the question too, so all the evidence lives on the papers and syncs and backs up with them.
- `computeLearning()` derives everything from those papers: chains, topics, examples and the measured effect.
- `learnPlan()` decides at read time whether a paper is adapted or held out (1 in 5) and records `bd.adapt`. `adaptOrder()` moves the learned sections up.
- Settings live in the `prefs/learn` record.

**Gotchas.**
- Docs loaded from the artifact db are frozen, so clone them before mutating.
- Use function replacers in `String.replace` when inserting code (`$'` patterns corrupt otherwise).

## Conventions

- **Commits:** write them as the owner's own. Do **not** add `Co-Authored-By: Claude`, "Generated with Claude Code" or any other Claude attribution to commits, PR descriptions or files.
- **UI:** keep it minimal and "researchy": paper colours (`#f3f1ec`, ink `#16181c`, highlight `#ffe98a`, arXiv red `#b31b1b`), serif headings, few clicks.
- **Copy:** plain language for user-facing text. Error messages say what to do next.
