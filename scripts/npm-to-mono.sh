#!/bin/bash
# One cron pass: mirror up to 50 npm MCP packages into mono/ and push the batch.
# Run by hand with: ./scripts/npm-to-mono.sh [batch] [max-batches]
# max-batches 0 keeps going until every package is mirrored.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs

LOCK=logs/.npm-to-mono.lock
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "another npm-to-mono run holds $LOCK, skipping" >&2
  exit 0
fi
trap 'rmdir "$LOCK"' EXIT

python3 scripts/npm-to-mono.py \
  --batch "${1:-50}" \
  --max-batches "${2:-1}" \
  >> "logs/npm-to-mono-$(date +%Y%m%d).log" 2>&1
