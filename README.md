# Paper Lens

Read arXiv papers like a researcher, fast. Paste a link or drop in a PDF and get the question, hypothesis, background, exactly what was done, why the experiment was designed that way, the key equations, figures and tables (with crops of the originals), results and limits. Tap any term for an explain-like-I'm-5 answer and the paper that introduced it, then keep going as deep as you like. Everything you read, ask and learn is saved in your notebook.

**Two ways to run it:**

| | Where | Claude comes from | Guide |
|---|---|---|---|
| Artifact | claude.ai | the claude.ai artifact runtime | publish `artifact/index.html` from a claude.ai chat |
| Self-hosted | your Mac, used from any device via a free Tailscale Funnel link | `claude -p` (Claude Code) on your Claude plan | [mac/README.md](mac/README.md) |

## Quick start (Mac)

```bash
git clone <this repo> paper-lens && cd paper-lens
./mac/install.sh
```

## Improving it

Open this folder in Claude Code and describe the change. [CLAUDE.md](CLAUDE.md) explains how the pieces fit together, the rules that keep it safe, and the loop:

```bash
python3 build/build.py          # after changing artifact/index.html or build/adapter.js
bash tests/server-test.sh       # fast server checks (no Claude usage)
(cd tests && npm install && npm run browser)   # sign-in and app checks in a headless browser
./mac/install.sh --update       # deploy to your running Paper Lens
```

Then commit and push.
