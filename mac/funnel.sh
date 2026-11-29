#!/bin/zsh
# Turns Paper Lens's public link (Tailscale Funnel) on or off.
#   ./funnel.sh on       publish https://<your-mac>.<your-tailnet>.ts.net  ->  Paper Lens on this Mac
#   ./funnel.sh off      take the public link down (Paper Lens keeps running on this Mac)
#   ./funnel.sh status   show what Tailscale is publishing
#   ./funnel.sh reset    clear all Serve/Funnel settings (use after renaming the Mac or tailnet), then run on
cd "$(dirname "$0")" || exit 1
set -a; [ -f ./config.env ] && source ./config.env; set +a
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
PORT="${PL_PORT:-8787}"
FPORT="${PL_FUNNEL_PORT:-443}"
NODE="${PL_NODE_BIN:-$(command -v node)}"
AUTHFILE="${PL_AUTH_FILE:-$HOME/PaperLens/auth.json}"
LABEL="com.paperlens.server"

# Find the Tailscale command: the CLI launcher if installed, else the one inside the app.
TS="$(command -v tailscale || true)"
if [ -z "$TS" ] && [ -x /Applications/Tailscale.app/Contents/MacOS/Tailscale ]; then
  TS=/Applications/Tailscale.app/Contents/MacOS/Tailscale
  export TAILSCALE_BE_CLI=1
fi
if [ -z "$TS" ]; then
  echo "Tailscale isn't installed on this Mac."
  echo "Install the Standalone app from https://pkgs.tailscale.com/stable/Tailscale-latest-macos.pkg , sign in, then run ./funnel.sh on again."
  exit 1
fi

# Writes PL_PUBLIC_URL into config.env so the server knows its own public address.
set_public_url() {
  if grep -q '^PL_PUBLIC_URL=' config.env; then sed -i '' "s|^PL_PUBLIC_URL=.*|PL_PUBLIC_URL=$1|" config.env
  else printf '\nPL_PUBLIC_URL=%s\n' "$1" >> config.env; fi
}

case "${1:-status}" in
  on)
    if ! "$TS" status >/dev/null 2>&1; then
      echo "Tailscale is installed but not connected. Open the Tailscale app from the menu bar, sign in, then run ./funnel.sh on again."
      exit 1
    fi
    if [ "${PL_AUTH:-password}" != "cloudflare" ] && ! grep -q '"hash"' "$AUTHFILE" 2>/dev/null; then
      echo "Set a Paper Lens password before going public:  ./start.sh --set-password"
      exit 1
    fi
    if ! curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
      echo "Paper Lens isn't answering on port $PORT. Run ./install.sh first (or check server.log)."
      exit 1
    fi
    WHO="$("$TS" status --json | "$NODE" -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d),u=(j.User||{})[j.Self.UserID]||{};process.stdout.write((u.LoginName||"?")+" (tailnet: "+((j.CurrentTailnet||{}).Name||"?")+")")}catch(e){}})')"
    [ -n "$WHO" ] && echo "This Mac is signed in to Tailscale as: $WHO"
    echo "Any approval link below must be opened while signed in to that same account, or Tailscale says \"node not found\"."
    echo "Turning on the public link (Tailscale Funnel)…"
    echo "If this is your first time, Tailscale prints a link: open it, approve Funnel, and this will continue."
    "$TS" funnel --bg --https="$FPORT" "$PORT" || {
      echo ""
      echo "Tailscale couldn't turn Funnel on."
      echo "If you recently renamed this Mac or your tailnet, run ./funnel.sh reset and then ./funnel.sh on."
      echo "Otherwise, turn Funnel on by hand (signed in to the account shown above):"
      echo "  1. https://login.tailscale.com/admin/dns : MagicDNS on, and HTTPS Certificates > Enable HTTPS"
      echo "  2. https://login.tailscale.com/admin/acls : Node attributes tab > Add node attribute > target autogroup:member, attribute funnel > Save"
      echo "  3. Run ./funnel.sh on again."
      exit 1; }
    DNS="$("$TS" status --json | "$NODE" -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{process.stdout.write(String(JSON.parse(d).Self.DNSName||"").replace(/\.$/,""))}catch(e){}})')"
    if [ -z "$DNS" ]; then echo "Funnel is on. Run ./funnel.sh status to see the address."; exit 0; fi
    URL="https://$DNS"; [ "$FPORT" != "443" ] && URL="$URL:$FPORT"
    set_public_url "$URL"
    launchctl kickstart -k "gui/$(id -u)/$LABEL" 2>/dev/null || true
    echo ""
    print -P "%BPaper Lens is public at:  $URL%b"
    echo "Open it on your phone or any computer and sign in with your Paper Lens password."
    echo "Brand-new links can take up to about 10 minutes before they work everywhere."
    ;;
  off)
    # Tailscale says "handler does not exist" when nothing is published under the current name
    # (for example right after renaming the Mac or the tailnet). Either way the link is off.
    "$TS" funnel --https="$FPORT" off >/dev/null 2>&1 || true
    echo "Public link is off. Paper Lens still runs on this Mac at http://localhost:$PORT"
    ;;
  reset)
    # Clears every Serve/Funnel setting on this Mac, including ones left under an old name.
    "$TS" funnel reset && echo "Cleared all Tailscale Serve/Funnel settings on this Mac. Now run: ./funnel.sh on"
    ;;
  status)
    "$TS" funnel status
    ;;
  *)
    echo "Usage: ./funnel.sh on | off | status | reset"; exit 1 ;;
esac
