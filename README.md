<p align="center"><img src="artifact/thumb.png" alt="Paper Lens: read papers like a researcher. Tap any word you don't know." width="760"></p>

# Paper Lens

**Paste any arXiv paper and get it explained like a researcher would. Tap any word you don't know.**

<p>
<img alt="Demo: coming soon" src="https://img.shields.io/badge/demo-coming_soon-lightgrey">
<img alt="Runs on claude.ai or your own Mac" src="https://img.shields.io/badge/runs_on-claude.ai_%7C_your_Mac-0969da">
<img alt="Tests: server and browser" src="https://img.shields.io/badge/tests-server_%2B_browser-2ea043">
</p>

<!-- DEMO: replace this comment with ![Paper Lens demo](docs/demo.gif) once recorded (keep it under 5 MB) -->

## Why it exists

Research papers are written for experts, so most people stall on the second paragraph. Paper Lens turns a paper into the parts a researcher looks for, explains every term down to the basics, and keeps what you learn in a notebook.

## What you get

Read arXiv papers like a researcher, fast. Paste a link or drop in a PDF and get the question, hypothesis, background, exactly what was done, why the experiment was designed that way, the key equations, figures and tables (with crops of the originals), results and limits. Tap any term for an explain-like-I'm-5 answer and the paper that introduced it, then keep going as deep as you like. Everything you read, ask and learn is saved in your notebook.

## How it works

```
arXiv link or PDF -> pdf.js text + figure/table/equation regions
                  -> pass 1: Claude writes the breakdown (question, method, results, limits)
                  -> pass 2: Claude checks the cropped figures and equations
                  -> tap any term: plain-language explanation + the paper that introduced it
                  -> everything saved to your notebook
```

## Benchmarks

| Metric | Result |
|---|---|
| Time from arXiv link to full breakdown (typical 10-page paper) | coming soon |
| Figures and tables cropped and described per paper | coming soon |

---

## Run it

**Two ways to run it:**

| | Where | Claude comes from |
|---|---|---|
| Artifact | claude.ai | the claude.ai artifact runtime (publish `artifact/index.html` from a claude.ai chat) |
| Self-hosted | your Mac, used from any device through a free Tailscale Funnel link | `claude -p` (Claude Code) on your Claude plan: no API key, no domain |

---

## Set up on your Mac (about 15 minutes, once)

You need Claude Code installed and signed in, and Node.js 18+ (`brew install node`).

1. **Install Tailscale.** Download the Standalone app from https://pkgs.tailscale.com/stable/Tailscale-latest-macos.pkg, open it from the menu bar, and **Log in** (Google, Apple, GitHub or Microsoft; the Personal plan is free). In Tailscale **Settings**, turn on **Launch at login**.
2. **Get the code:**
   ```bash
   cd ~/Developer        # or wherever you keep projects
   gh repo clone personalisaacw/paper-lens     # or: git clone https://github.com/personalisaacw/paper-lens.git
   cd paper-lens
   ```
3. **Make sure Claude Code is signed in:** run `claude`. If it asks, type `/login` and sign in, then `/exit`.
4. **Install:**
   ```bash
   ./mac/install.sh
   ```
   It checks Node and Claude, copies Paper Lens to `~/PaperLens`, sends one tiny test request, and **asks for a Paper Lens password**. Press Enter to get a strong generated one, and save it in your password manager. Then it installs a background service and **offers to turn on your public link**. Say **Y**.
5. **Approve Funnel (first time only).** Tailscale prints a `https://login.tailscale.com/f/funnel?...` link. Open it, click approve, and the script finishes with your address:
   ```
   Paper Lens is public at:  https://your-mac.tailXXXX.ts.net
   ```
   A new address can take up to about 10 minutes to start working.
6. **Keep the Mac reachable:** plugged in, lid open, logged in, and **System Settings → Battery → Options → Prevent automatic sleeping on power adapter when the display is off** turned on.

On the Mac itself you can also use http://localhost:8787.

## Connect from your phone and other computers

Nothing to install on them.

1. Open your `https://….ts.net` address in Safari or Chrome.
2. Enter your Paper Lens password. That device stays signed in for 180 days.
3. **Make it an app icon:**
   - **iPhone or iPad:** in Safari, Share → **Add to Home Screen**. Then open the icon and sign in once more, because the icon keeps its own sign-in.
   - **Android:** in Chrome, ⋮ → **Install app** (or **Add to Home screen**).
   - **Another Mac or a PC:** in Chrome or Edge, use the install icon in the address bar. In Safari, **File → Add to Dock**.
4. **Bring your notebook over from the claude.ai version (optional):** in the claude.ai Paper Lens, **Notebook → Back up**. Then in this one, **Notebook → Restore**.

To sign a device out, use **Notebook → Sign out**. To sign out everything, run `cd ~/PaperLens && ./start.sh --sign-out-everywhere` on the Mac.

The full guide, with everyday commands, troubleshooting and security details, is in [mac/README.md](mac/README.md).

---

## Improving it

Open this folder in Claude Code on your Mac and describe the change. [CLAUDE.md](CLAUDE.md) explains how the pieces fit together, the rules that keep it safe, and this loop:

```bash
python3 build/build.py          # after changing artifact/index.html or build/adapter.js
bash tests/server-test.sh       # fast server checks (no Claude usage)
(cd tests && npm install && npm run browser)   # sign-in and app checks in a headless browser
./mac/install.sh --update       # put the new version live on your Mac
git commit -am "…" && git push
```
