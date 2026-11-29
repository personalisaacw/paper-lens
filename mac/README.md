# Paper Lens on your Mac

Your Mac becomes Paper Lens's brain. The app runs in any browser, on your phone or any computer. Every Claude request goes through a free Tailscale Funnel link to a small server on your Mac, which answers it with Claude Code (`claude -p`) signed in with your Claude plan. No API key, no domain, no monthly cost.

```
Phone / laptop browser ──https──▶ https://your-mac.your-tailnet.ts.net   (Tailscale Funnel, free)
                                     │  end-to-end encrypted to your Mac
                                     ▼
                         Paper Lens server (localhost:8787)
                           ├─ asks for your Paper Lens password (once per device)
                           ├─ runs `claude -p` (no tools, safe mode)
                           ├─ stores your notebook in ~/PaperLens/data
                           └─ fetches arXiv PDFs and paper search
```

## What you need

- **Your Mac** with Claude Code installed and signed in to your Claude plan.
- **Node.js 18 or newer.** Check with `node -v`, or install with `brew install node`.
- **A free Tailscale account** (Personal plan). Only the Mac needs Tailscale. Your phone and other computers just open a link.

Total setup time: about 15 minutes.

---

## Part A: Install Tailscale on the Mac (about 5 minutes)

1. **Download the Standalone app** from https://pkgs.tailscale.com/stable/Tailscale-latest-macos.pkg and install it. Tailscale recommends this version. If you already have the Mac App Store version, that works for Funnel too, so keep it.
2. **Sign in.** Click the Tailscale icon in the menu bar, then **Log in**, and sign in with Google, Apple, GitHub or Microsoft. This creates your free tailnet.
3. **Optional but handy:** in Tailscale's **Settings**, find **CLI integration** and choose **Install Now**. You can then type `tailscale` in Terminal. Paper Lens's scripts find Tailscale either way.
4. **Set Tailscale to open at login:** Tailscale **Settings → Launch at login**.

You don't need to enable MagicDNS, HTTPS certificates or Funnel by hand. The first `./funnel.sh on` asks you to approve them with one click.

---

## Part B: Install Paper Lens (about 5 minutes)

1. **Check Claude Code is signed in.** In Terminal, run `claude`. If it asks you to sign in, type `/login` and sign in with your Claude account, then quit with `/exit`.
2. **Run the installer** from this folder:
   ```bash
   cd path/to/this/folder
   ./install.sh
   ```
   The installer:
   - checks Node and Claude Code
   - copies Paper Lens to `~/PaperLens`
   - sends one tiny test request to Claude
   - **asks you to choose a Paper Lens password.** Press Enter to get a strong generated one, and save it in your password manager.
   - installs a background service that starts at login and restarts itself if it stops
   - **offers to turn on your public link.** Say yes.
3. **First time only:** Tailscale prints a link such as `https://login.tailscale.com/f/funnel?node=…`. Open it, click to approve Funnel for this Mac, and the script continues.
4. At the end you'll see your address, something like:
   ```
   Paper Lens is public at:  https://my-macbook.tail1a2b3c.ts.net
   ```
   A brand-new address can take up to about 10 minutes to work everywhere.

If macOS asks whether `node` may accept incoming connections, choose **Allow**.

**Keep the Mac reachable.** The server stops the Mac from idle-sleeping while it runs, but you also need:
- **Power:** keep it plugged in.
- **Battery settings:** turn on **System Settings → Battery → Options → Prevent automatic sleeping on power adapter when the display is off**. On a desktop Mac this is under **Energy**.
- **Lid:** keep the lid open. A closed MacBook sleeps unless it's connected to an external display.
- **Login:** stay logged in. The Tailscale app and the Paper Lens service run in your user session, so after a restart, log in once.

---

## Part C: Your phone and other computers

Open your `https://…ts.net` address, enter your Paper Lens password, and you're in for 180 days on that device. Nothing needs installing on these devices: no Claude Code, no Tailscale.

**Make it an app icon:**
- **iPhone or iPad (Safari):** tap Share, then **Add to Home Screen**. The icon keeps its own sign-in, so you'll enter the password once more the first time you open it.
- **Android (Chrome):** tap the ⋮ menu, then **Add to Home screen** or **Install app**.
- **Mac or PC (Chrome or Edge):** click the install icon in the address bar, or use the menu's **Install Paper Lens**. In Safari on a Mac, use **File → Add to Dock**.

**Moving your notebook from the claude.ai version:** in the claude.ai Paper Lens, go to **Notebook → Back up**. Then in your Mac-hosted Paper Lens, go to **Notebook → Restore** and pick that file. Papers, chats, saved explanations, terms and paper text all come across.

---

## Everyday use

| To… | Do this on the Mac |
|---|---|
| Turn the public link on / off | `cd ~/PaperLens && ./funnel.sh on` / `./funnel.sh off` |
| See what's published | `./funnel.sh status` |
| After renaming the Mac or tailnet | `./funnel.sh reset && ./funnel.sh on` (then sign in again at the new address on each device) |
| Change the password | `cd ~/PaperLens && ./start.sh --set-password` (signs out every device) |
| Sign out every device | `cd ~/PaperLens && ./start.sh --sign-out-everywhere` |
| Sign out one device | on that device: **Notebook → Sign out** |
| Restart the server | `launchctl kickstart -k gui/$(id -u)/com.paperlens.server` |
| See what it's doing | `tail -f ~/PaperLens/server.log` |
| Test Claude directly | `cd ~/PaperLens && ./start.sh --check` |
| Change models | edit `PL_MODEL_*` in `~/PaperLens/config.env`, then restart |
| Stop and remove everything | `~/PaperLens/uninstall.sh` (turns the link off; your notebook stays in `~/PaperLens/data`) |
| Back up your notebook | copy `~/PaperLens/data`, or use **Notebook → Back up** in the app |
| Update Paper Lens | in the repo: `git pull`, then `./mac/install.sh --update`. It keeps `config.env`, your password and your data. |

**Usage:** every request runs `claude -p` on your Claude plan, so it counts toward your plan's usage like Claude Code does. Reading one paper takes one large request (the full breakdown, on the `complex` model) plus one or two for figures. Margin notes use the light `quick` model. If you run into limits, set `PL_MODEL_COMPLEX=sonnet` in `config.env`.

## Troubleshooting

| You see | Fix |
|---|---|
| The `ts.net` address doesn't load at all | Wait 10 minutes if it's new. Check the Mac is awake and the Tailscale menu-bar icon says connected. Run `./funnel.sh status`: it should show your address with Funnel on, proxying to `http://127.0.0.1:8787`. |
| `./funnel.sh on` says "Funnel is not enabled on your tailnet", or the approval link says **node not found** | The link must be opened while signed in to the **same Tailscale account as the Mac**. `./funnel.sh on` prints that account; the Tailscale menu-bar icon shows it too. "Node not found" almost always means the browser is signed in to a different account, or the same email through a different sign-in provider (Google vs Apple vs GitHub). Or skip the link and turn Funnel on by hand, signed in to that account: (1) [admin/dns](https://login.tailscale.com/admin/dns): turn on MagicDNS and **Enable HTTPS** under HTTPS Certificates; (2) [admin/acls](https://login.tailscale.com/admin/acls): open the **Node attributes** tab → **Add node attribute** → target `autogroup:member`, attribute `funnel` → save. In the **JSON editor** tab you can instead add `"nodeAttrs": [{"target": ["autogroup:member"], "attr": ["funnel"]}],`; (3) run `./funnel.sh on` again. |
| `./funnel.sh on` fails on the Mac App Store version | Tailscale's docs say Funnel can share ports from the App Store and Standalone apps. If yours refuses, delete the app, empty the Trash, restart, and install the Standalone app (Part A). |
| Something else on this Mac already uses Funnel on port 443 | Set `PL_FUNNEL_PORT=8443` in `config.env` and run `./funnel.sh on`. Your address becomes `https://…ts.net:8443`. |
| "Too many wrong passwords" | New sign-ins pause for 15 minutes; devices already signed in keep working. To clear it now, restart the server. |
| "You're signed out of Paper Lens" | Tap **Sign in**. This happens after a password change, **sign out everywhere**, or 180 days unused. |
| "No password has been set yet" | On the Mac: `cd ~/PaperLens && ./start.sh --set-password` |
| "Request from another website refused" | You opened Paper Lens at an address the server doesn't know. Run `./funnel.sh on` again so it records the current address. |
| "Claude Code on your Mac is not signed in" | On the Mac run `claude`, then `/login`. |
| "Could not reach your Mac" | The Mac is asleep, off or offline, or Tailscale is disconnected. |
| Your plan's usage limit was reached | Wait for it to reset, or switch to lighter models in `config.env`. |

## Security, in short

- **Your address is public, so the password is what keeps people out.** Anyone who learns the `ts.net` address sees only the sign-in page. Use a long password (the installer requires 12+ characters; the generated ones are about 99 bits).
- **Wrong guesses are throttled:** 5 per client per 15 minutes, and 20 per hour in total. Passwords are stored only as a scrypt hash in `~/PaperLens/auth.json`, readable only by your account.
- **Sessions** are random 256-bit tokens in an HttpOnly, Secure, SameSite cookie. The server keeps only their SHA-256 hash. Changing the password or running `--sign-out-everywhere` ends them all.
- **Requests from other websites are refused** (an origin check plus SameSite cookies), so a page you visit can't make your browser use Paper Lens behind your back.
- **Traffic is encrypted end to end.** Tailscale's relay passes the encrypted connection through without decrypting it; your Mac holds the certificate.
- **The server only listens on your Mac** (`127.0.0.1`). Tailscale forwards the public link to it locally.
- **Claude runs with no tools, no MCP servers and no plugins, hooks or CLAUDE.md files**, using `--tools ""`, `--safe-mode` and `--strict-mcp-config`, in an empty folder. A request can't make it read files, run commands or change anything on your Mac. It only answers with text.
- **Your notebook stays on your Mac**, in `~/PaperLens/data`.

### Prefer no public link at all?

If every device you use can install the free Tailscale app, you can keep Paper Lens entirely private: install Tailscale on those devices, sign in with the same account, then on the Mac run `./funnel.sh off` and `tailscale serve --bg 8787`, and put your address in `config.env` as `PL_PUBLIC_URL=https://…ts.net` (then restart). The address is the same, but only your own devices can reach it. You'll still sign in with the Paper Lens password.
