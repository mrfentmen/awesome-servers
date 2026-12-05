#!/bin/bash
# Publish every server in a newline-separated list file. Used by CI.
# Usage: publish-batch-list.sh <list-file>
set -u
LIST=${1:?list file required}
PUB=${PUBLISHER_BIN:-mcp-publisher}
N=0
FAILED=0
while read -r s; do
  [ -z "$s" ] && continue
  [ -d "servers/$s" ] || { echo "SKIP:$s:no-dir"; continue; }
  # A recovered dist/ without src/ can never be rebuilt, so publishing it would
  # ship code nobody can maintain. Report it instead of publishing.
  [ -d "servers/$s/src" ] || { echo "SKIP:$s:needs-source"; continue; }
  N=$((N + 1))
  # The registry login only works with an Actions OIDC token, so skip it outside CI.
  if [ -n "${ACTIONS_ID_TOKEN_REQUEST_TOKEN:-}" ] && [ $((N % 40)) -eq 1 ]; then
    echo "--- (re)login to registry ---"
    $PUB login github-oidc || { echo "LOGIN-FAIL"; exit 1; }
  fi
  d="servers/$s"
  NAME=$(python3 -c "import json; print(json.load(open('$d/package.json'))['name'])")
  VER=$(python3 -c "import json; print(json.load(open('$d/package.json'))['version'])")
  # The registry name lives in server.json, not in the directory name. Using the
  # slug made a differently-named server (opendota-api-mcp) report already-live
  # and skip publishing while its real entry never existed.
  REGNAME=$(python3 -c "import json; print(json.load(open('$d/server.json'))['name'])")
  REGVER=$(curl -s -m 15 "https://registry.modelcontextprotocol.io/v0/servers?search=$s" | python3 -c "
import json,sys
try:
    d = json.load(sys.stdin)
    vs = [x['server']['version'] for x in d.get('servers',[]) if x['server']['name'] == '$REGNAME']
    print(max(vs) if vs else '')
except Exception:
    print('')
" 2>/dev/null)
  if [ -n "$REGVER" ] && [ "$(printf '%s\n%s' "$REGVER" "$VER" | sort -V | tail -1)" = "$REGVER" ]; then echo "OK:$s:already-live"; continue; fi
  # npm view handles scoped names; a hand-built registry URL has to encode the leading @
  # and a %40 path answers 404, which made every scoped package look unpublished.
  if ! npm view "$NAME@$VER" version >/dev/null 2>&1; then
    ( cd "$d" && npm install --no-audit --no-fund >/dev/null 2>&1; ./node_modules/.bin/tsc -p tsconfig.json >/dev/null 2>&1 ) || { echo "FAIL:$s:build"; FAILED=$((FAILED + 1)); continue; }
    if ! ( cd "$d" && npm publish --access public 2>&1 | grep -qE "^\+\s" ); then echo "FAIL:$s:npm"; FAILED=$((FAILED + 1)); continue; fi
  fi
  OUT=$( cd "$d" && $PUB publish 2>&1 ); RC=$?
  if [ "$RC" -eq 0 ]; then
    echo "OK:$s"
  elif echo "$OUT" | grep -qi "duplicate version"; then
    echo "OK:$s:already-live"
  else
    echo "FAIL:$s:registry"
    echo "$OUT" | tail -20
    FAILED=$((FAILED + 1))
  fi
done < "$LIST"
if [ "$FAILED" -ne 0 ]; then echo "FAILED:$FAILED"; exit 1; fi
