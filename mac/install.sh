#!/bin/zsh
# Installs Paper Lens as a background service on this Mac.
# Run from this folder:  ./install.sh            (first install, or to repeat every check)
#                        ./install.sh --update   (deploy new code quickly: skips the Claude test and the Funnel question)
# Re-running keeps ~/PaperLens/config.env, your password (auth.json) and your notebook (data/).
set -e
UPDATE=0; [ "${1:-}" = "--update" ] && UPDATE=1
SRC="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/PaperLens"
LABEL="com.paperlens.server"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
export PATH="$HOME/.local/bin:$HOME/.claude/local:/opt/homebrew/bin:/usr/local/bin:$PATH"

step() { print -P "%B$1%b"; }

step "1/7  Checking Node.js and Claude Code…"
NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then echo "Node.js is not installed. Install it with:  brew install node   (or from nodejs.org), then run ./install.sh again."; exit 1; fi
NODE_MAJOR="$("$NODE" -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 18 ]; then echo "Node.js $NODE_MAJOR is too old. Paper Lens needs Node 18 or newer (brew upgrade node)."; exit 1; fi
CLAUDE="$(command -v claude || true)"
if [ -z "$CLAUDE" ]; then echo "Claude Code ('claude') was not found. Install it from https://claude.com/claude-code, sign in, then run ./install.sh again."; exit 1; fi
echo "   node:   $NODE (v$("$NODE" -v | tr -d v))"
echo "   claude: $CLAUDE ($("$CLAUDE" --version 2>/dev/null | head -1))"

step "2/7  Copying Paper Lens to $DEST…"
mkdir -p "$DEST"
if [ "$SRC" != "$DEST" ]; then
  rsync -a --exclude data --exclude server.log --exclude config.env --exclude auth.json --exclude .DS_Store "$SRC/" "$DEST/"
  [ -f "$DEST/config.env" ] || cp "$SRC/config.env" "$DEST/config.env"
fi
chmod +x "$DEST/start.sh" "$DEST/install.sh" "$DEST/uninstall.sh" "$DEST/funnel.sh" 2>/dev/null || true
# Older config.env files (from the Cloudflare version) get the new settings added.
if ! grep -q '^PL_AUTH=' "$DEST/config.env"; then
  printf '\n# Added by install.sh: sign-in with the Paper Lens password, public link through Tailscale Funnel.\nPL_AUTH=password\nPL_SESSION_DAYS=180\nPL_FUNNEL_PORT=443\nPL_PUBLIC_URL=\n' >> "$DEST/config.env"
fi
mkdir -p "$DEST/data"
# Fill in the paths to node and claude if they're empty.
sed -i '' "s|^PL_CLAUDE_BIN=\$|PL_CLAUDE_BIN=$CLAUDE|" "$DEST/config.env"
sed -i '' "s|^PL_NODE_BIN=\$|PL_NODE_BIN=$NODE|" "$DEST/config.env"

step "3/7  Testing Claude Code with your plan (one tiny request)…"
if [ $UPDATE = 1 ]; then echo "   skipped (--update)"; else
( cd "$DEST" && set -a && source ./config.env && set +a && "$NODE" ./server.mjs --check ) || {
  echo ""
  echo "Claude Code didn't answer. Open Terminal, run:  claude   then type /login and sign in with your Claude account."
  echo "Then run ./install.sh again."
  exit 1
}
fi

step "4/7  Paper Lens password…"
AUTHFILE="$HOME/PaperLens/auth.json"
if grep -q '"hash"' "$AUTHFILE" 2>/dev/null; then
  echo "   A password is already set. (To change it later: cd ~/PaperLens && ./start.sh --set-password)"
else
  ( cd "$DEST" && set -a && source ./config.env && set +a && "$NODE" ./server.mjs --set-password ) || { echo "No password was set. Run ./install.sh again."; exit 1; }
fi

step "5/7  Installing the background service (starts at login, restarts if it stops)…"
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/zsh</string><string>$DEST/start.sh</string></array>
  <key>WorkingDirectory</key><string>$DEST</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$DEST/server.log</string>
  <key>StandardErrorPath</key><string>$DEST/server.log</string>
</dict>
</plist>
EOF
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
launchctl kickstart -k "gui/$(id -u)/$LABEL"

step "6/7  Checking the server…"
sleep 2
PORT="$(grep '^PL_PORT=' "$DEST/config.env" | cut -d= -f2)"; PORT="${PORT:-8787}"
if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null; then
  echo "   Paper Lens is running. On this Mac: http://localhost:$PORT"
else
  echo "The service didn't answer yet. See $DEST/server.log"; exit 1
fi

step "7/7  Public link for your phone and other computers (Tailscale Funnel)…"
if [ $UPDATE = 1 ]; then echo "   unchanged (--update). Paper Lens has been updated and restarted."; exit 0; fi
TS="$(command -v tailscale || true)"
[ -z "$TS" ] && [ -x /Applications/Tailscale.app/Contents/MacOS/Tailscale ] && TS=/Applications/Tailscale.app/Contents/MacOS/Tailscale
if [ -z "$TS" ]; then
  echo "   Tailscale isn't installed yet. Follow README part B, then run:  cd ~/PaperLens && ./funnel.sh on"
elif ! TAILSCALE_BE_CLI=1 "$TS" status >/dev/null 2>&1; then
  echo "   Tailscale is installed but not signed in. Open it from the menu bar, sign in, then run:  cd ~/PaperLens && ./funnel.sh on"
else
  read "ans?   Turn on the public link now? [Y/n] "
  if [[ "$ans" != [nN]* ]]; then "$DEST/funnel.sh" on; else echo "   Later, run:  cd ~/PaperLens && ./funnel.sh on"; fi
fi
