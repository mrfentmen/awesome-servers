#!/bin/bash
# One workflow for an MCP server: make it, check it, ship it, then remove local copies.
#
#   workflow.sh new <slug> [anchor]   scaffold package.json, tsconfig, server.json, README
#   workflow.sh check <slug...>       install, build, test
#   workflow.sh ship <slug...>        check, commit, push, publish to npm + the MCP registry
#   workflow.sh delete <slug...>      remove ~/Desktop/<slug> once it is shipped and clean
#
# Nothing here fakes a result. `new` writes no src/, so a package cannot ship without real
# code; `ship` stops on the first failed check and publishes nothing.
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 1
ROOT=$(pwd)
SERVERS="$ROOT/mcp/servers"
PUB=${PUBLISHER_BIN:-mcp-publisher}
REGISTRY=https://registry.modelcontextprotocol.io/v0/servers

die() { echo "FAIL: $*" >&2; exit 1; }
pkg_field() { python3 -c "import json,sys; print(json.load(open('$1/package.json'))[sys.argv[1]])" "$2"; }

new() {
  local slug=${1:?usage: workflow.sh new <slug> [anchor]}
  local anchor=${2:-gbif-mcp}
  [ -d "$SERVERS/$anchor" ] || die "anchor not found: $anchor"
  [ -e "$SERVERS/$slug" ] && die "already exists: $SERVERS/$slug"

  local dest="$SERVERS/$slug"
  mkdir -p "$dest"
  cp "$SERVERS/$anchor/tsconfig.json" "$dest/tsconfig.json"
  python3 - "$SERVERS/$anchor/package.json" "$dest/package.json" "$slug" <<'PY'
import json, sys
anchor, out, slug = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(anchor))
d["name"] = f"@mrfentmen/{slug}"
d["version"] = "1.0.0"
d["description"] = f"{slug}: describe what this reads and what it answers."
d["mcpName"] = f"io.github.mrfentmen/{slug}"
d["bin"] = {slug: "./dist/index.js"}
d["keywords"] = ["mcp", slug.removesuffix("-mcp")]
d["scripts"] = {"build": "tsc -p tsconfig.json", "start": "node dist/index.js",
                "test": "npm run build && node --test tests/tools.test.mjs"}
json.dump(d, open(out, "w"), indent=2)
open(out, "a").write("\n")
PY
  python3 - "$dest/server.json" "$slug" <<'PY'
import json, sys
out, slug = sys.argv[1], sys.argv[2]
json.dump({
    "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
    "name": f"io.github.mrfentmen/{slug}",
    "description": f"{slug}: describe what this reads and what it answers.",
    # The registry rejects a repository URL with a tree/ subpath, so point at the repo root.
    "repository": {"url": "https://github.com/mrfentmen/awesome-servers", "source": "github"},
    "version": "1.0.0",
    "packages": [{"registryType": "npm", "identifier": f"@mrfentmen/{slug}",
                  "version": "1.0.0", "transport": {"type": "stdio"}}],
}, open(out, "w"), indent=2)
open(out, "a").write("\n")
PY
  printf '# %s\n\nWrite what each tool reads and what it returns here before `ship`.\n' "$slug" > "$dest/README.md"
  echo "OK:new:$slug (write src/, tests/ and README, then: workflow.sh ship $slug)"
}

check() {
  local failed=0
  for slug in "$@"; do
    local d="$SERVERS/$slug"
    [ -d "$d" ] || { echo "FAIL:$slug:no-dir"; failed=1; continue; }
    [ -d "$d/src" ] || { echo "FAIL:$slug:no-src"; failed=1; continue; }
    [ -d "$d/tests" ] || { echo "FAIL:$slug:no-tests"; failed=1; continue; }
    ( cd "$d" && npm install --no-audit --no-fund >/dev/null 2>&1 ) || { echo "FAIL:$slug:install"; failed=1; continue; }
    ( cd "$d" && npm run build >/tmp/workflow-$slug-build.log 2>&1 ) || {
      echo "FAIL:$slug:build"; tail -5 "/tmp/workflow-$slug-build.log"; failed=1; continue; }
    ( cd "$d" && npm test >/tmp/workflow-$slug-test.log 2>&1 ) || {
      echo "FAIL:$slug:test"; tail -15 "/tmp/workflow-$slug-test.log"; failed=1; continue; }
    echo "OK:$slug:build+test"
  done
  return $failed
}

shipped() {
  local slug=$1
  npm view "$(pkg_field "$SERVERS/$slug" name)@$(pkg_field "$SERVERS/$slug" version)" version >/dev/null 2>&1
}

ship() {
  [ $# -gt 0 ] || die "usage: workflow.sh ship <slug...>"
  local list=()
  for slug in "$@"; do
    [ -d "$SERVERS/$slug/src" ] || die "$slug has no src/"
    list+=("$slug")
  done
  check "${list[@]}" || die "checks failed; nothing published"

  local failed=0
  for slug in "${list[@]}"; do
    if shipped "$slug"; then echo "SKIP:$slug:npm-already-live"; continue; fi
    local ver
    ver=$(pkg_field "$SERVERS/$slug" version)
    local out
    out=$( cd "$SERVERS/$slug" && npm publish --access public --no-audit --no-fund 2>&1 )
    if shipped "$slug"; then
      echo "OK:$slug:npm@$ver"
    elif echo "$out" | grep -qiE 'previously staged|2fa|otp'; then
      # npm stages a new package when the token cannot satisfy 2FA. It is not live until
      # someone approves it on npmjs.com, so say that instead of claiming success.
      echo "STAGED:$slug:npm@$ver:needs-2fa-approval-on-npm"; failed=1
    else
      echo "FAIL:$slug:npm:$(echo "$out" | grep -iE '^npm error' | head -2 | tr '\n' ' ')"; failed=1
    fi
    # The registry only accepts an OIDC token minted inside Actions, so registration runs in
    # .github/workflows/publish.yml on the push below. A local token is always expired.
  done

  git add -- "${list[@]/#/mcp/servers/}" mcp/scripts/workflow.sh 2>/dev/null
  [ "$failed" -eq 1 ] && echo "WARN: some npm publishes failed; committing source anyway"
  if [ -n "$(git diff --cached --name-only)" ]; then
    local body
    body=$(printf -- "- %s\n" "${list[@]}")
    git commit -q -m "$(printf 'Add and ship %d MCP server(s)\n\n%s' "${#list[@]}" "$body")" || die "commit failed"
    git pull --rebase --autostash -q >/dev/null 2>&1 || echo "WARN: pull --rebase failed"
    git push -q origin main || die "push failed"
    echo "OK:pushed"
  else
    echo "SKIP:no-changes-to-commit"
  fi
}

delete() {
  [ $# -gt 0 ] || die "usage: workflow.sh delete <slug...>"
  for slug in "$@"; do
    local dir="$HOME/Desktop/$slug"
    [ -d "$dir" ] || { echo "SKIP:$slug:not-on-desktop"; continue; }
    [ -d "$SERVERS/$slug/src" ] || { echo "FAIL:$slug:no-src-in-repo"; continue; }
    shipped "$slug" || { echo "FAIL:$slug:not-published"; continue; }
    [ -n "$(git -C "$dir" status --porcelain 2>/dev/null)" ] && { echo "FAIL:$slug:dirty"; continue; }
    rm -rf "$dir" && echo "OK:$slug:deleted $dir"
  done
}

cmd=${1:-}; shift || true
case "$cmd" in
  new) new "$@" ;;
  check) [ $# -gt 0 ] || die "usage: workflow.sh check <slug...>"; check "$@" ;;
  ship) ship "$@" ;;
  delete) delete "$@" ;;
  wait) [ $# -gt 0 ] || die "usage: workflow.sh wait <slug...>";
    for slug in "$@"; do
      ok=0
      for attempt in $(seq 1 40); do
        if curl -s -m 15 "https://registry.modelcontextprotocol.io/v0/servers?search=$slug" \
          | grep -q "io.github.mrfentmen/$slug"; then ok=1; break; fi
        sleep 15
      done
      [ "$ok" -eq 1 ] && echo "OK:$slug:registry" || echo "FAIL:$slug:registry-not-yet"
    done ;;
  *) sed -n '2,10p' "$0"; exit 1 ;;
esac
