#!/bin/bash
# End-to-end checks for mac/server.mjs, using a fake `claude` (tests/fakeclaude.mjs), temp folders
# and a spare port. Touches nothing in ~/PaperLens and uses none of your Claude plan.
#   bash tests/server-test.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"; PORT=$((20000 + RANDOM % 20000)); B="http://127.0.0.1:$PORT"
export PL_CLAUDE_BIN="$ROOT/tests/fakeclaude.mjs" PL_DATA_DIR="$T/data" PL_AUTH_FILE="$T/auth.json" PL_PORT=$PORT \
       PL_PUBLIC_URL="https://mymac.tail1234.ts.net" FAKE_LOG_DIR="$T"
PW='correct horse battery staple'
J='content-type: application/json'; H='host: mymac.tail1234.ts.net'; O='origin: https://mymac.tail1234.ts.net'
pass=0; fail=0
check() { # name, expected, actual
  if [[ "$3" == *"$2"* ]]; then pass=$((pass+1)); echo "  ok    $1"; else fail=$((fail+1)); echo "  FAIL  $1"; echo "        expected to contain: $2"; echo "        got: ${3:0:300}"; fi
}
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

node "$ROOT/mac/server.mjs" > "$T/server.log" 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null; rm -rf "$T"' EXIT
for i in $(seq 1 50); do curl -s "$B/api/health" >/dev/null && break; sleep 0.1; done

echo "Before a password is set"
check "app redirects to sign-in" "302" "$(code "$B/")"
check "sign-in page explains" "No password has been set yet" "$(curl -s "$B/login")"
check "login refused" "no_password" "$(curl -s -XPOST -H "$J" -d '{"password":"x"}' "$B/api/login")"

echo "Setting the password"
check "short password rejected" "at least 12" "$(echo short | node "$ROOT/mac/server.mjs" --set-password 2>&1)"
check "password saved" "Password saved" "$(echo "$PW" | node "$ROOT/mac/server.mjs" --set-password 2>&1)"
check "auth.json is private" "600" "$(stat -c %a "$PL_AUTH_FILE" 2>/dev/null || stat -f %Lp "$PL_AUTH_FILE")"
sleep 2.2   # the running server notices the new auth.json within 2 seconds

echo "Signed out"
check "API needs sign-in" "401" "$(code "$B/api/db/get?path=a/b")"
check "page redirects" "302" "$(code "$B/index.html")"
check "icons are public" "200" "$(code "$B/icon-192.png")"
check "manifest is public" "200" "$(code "$B/manifest.webmanifest")"
check "health says little" '"signedIn":false' "$(curl -s "$B/api/health")"

echo "Wrong passwords"
for i in 1 2 3 4 5; do curl -s -o /dev/null -XPOST -H "$J" -H 'x-forwarded-for: 1.2.3.4' -d '{"password":"nope"}' "$B/api/login"; done
check "6th try is locked" "429" "$(code -XPOST -H "$J" -H 'x-forwarded-for: 1.2.3.4' -d "{\"password\":\"$PW\"}" "$B/api/login")"
check "non-JSON refused" "415" "$(code -XPOST -H 'content-type: text/plain' -d "{\"password\":\"$PW\"}" "$B/api/login")"

echo "Signing in"
HDRS="$(curl -s -D - -o /dev/null -XPOST -H "$J" -H "$H" -H "$O" -H 'x-forwarded-for: 5.6.7.8' -d "{\"password\":\"$PW\"}" "$B/api/login")"
check "cookie is HttpOnly+Secure+Lax" "HttpOnly; SameSite=Lax; Max-Age=15552000; Secure" "$HDRS"
C="cookie: $(echo "$HDRS" | grep -io 'pl_session=[^;]*')"
check "health shows details" '"auth":"password"' "$(curl -s -H "$C" "$B/api/health")"
check "app loads" "200" "$(code -H "$C" "$B/")"
check "no path traversal" "404" "$(code -H "$C" --path-as-is "$B/%2e%2e/server.mjs")"
check "store a doc" '"ok":true' "$(curl -s -H "$C" -XPUT -H "$J" -H "$H" -H "$O" -d '{"data":{"a":1}}' "$B/api/db/set?path=data/users/me/t")"
check "read it back" '"a":1' "$(curl -s -H "$C" "$B/api/db/get?path=data/users/me/t")"
check "list the collection" '"id":"t"' "$(curl -s -H "$C" "$B/api/db/list?path=data/users/me")"
check "other website refused" "403" "$(code -H "$C" -XPUT -H "$J" -H "$H" -H 'origin: https://evil.example' -d '{"data":{}}' "$B/api/db/set?path=data/users/me/t")"
check "proxy that rewrites Host still works (PL_PUBLIC_URL)" "200" "$(code -H "$C" -XPUT -H "$J" -H "$O" -d '{"data":{"a":2}}' "$B/api/db/set?path=data/users/me/t")"
S="$(curl -s -N -H "$C" -XPOST -H "$J" -H "$H" -H "$O" -d '{"input":"hello","modelTier":"quick"}' "$B/api/sample")"
check "Claude streams" '{"t":"d"' "$S"
check "Claude finishes" '"t":"done","text":"ANSWER: hello"' "$S"

echo "Signing out"
node "$ROOT/mac/server.mjs" --sign-out-everywhere >/dev/null; sleep 2.2
check "sign-out-everywhere ends the session" "401" "$(code -H "$C" "$B/api/db/get?path=data/users/me/t")"
C="cookie: $(curl -s -D - -o /dev/null -XPOST -H "$J" -H "$H" -H "$O" -H 'x-forwarded-for: 5.6.7.9' -d "{\"password\":\"$PW\"}" "$B/api/login" | grep -io 'pl_session=[^;]*')"
curl -s -o /dev/null -H "$C" -XPOST -H "$J" -H "$H" -H "$O" -d '{}' "$B/api/logout"
check "logout ends the session" "401" "$(code -H "$C" "$B/api/db/get?path=data/users/me/t")"

echo; echo "$pass passed, $fail failed"
[ $fail -eq 0 ] || { echo "Server log:"; tail -20 "$T/server.log"; exit 1; }
