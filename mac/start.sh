#!/bin/zsh
# Starts the Paper Lens server and keeps the Mac from idle-sleeping while it runs.
# The background service (installed by install.sh) runs this automatically at login.
cd "$(dirname "$0")" || exit 1
set -a
[ -f ./config.env ] && source ./config.env
set +a
export PATH="$HOME/.local/bin:$HOME/.claude/local:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
NODE="${PL_NODE_BIN:-$(command -v node)}"
if [ -z "$NODE" ]; then echo "Node.js not found. Install it with: brew install node"; exit 1; fi
# -i: no idle sleep, -s: no system sleep while on power. The display can still turn off.
exec /usr/bin/caffeinate -is "$NODE" ./server.mjs "$@"
