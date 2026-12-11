#!/usr/bin/env bash
# Thin wrapper: the real checks live in qa_numbers.py (deterministic, no shell grep).
#   bash scripts/qa-numbers.sh           -> check the LIVE site
#   LOCAL=1 bash scripts/qa-numbers.sh   -> check the committed snapshots (pre-push)
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
if [ "${LOCAL:-0}" = "1" ]; then
  exec python3 "$HERE/qa_numbers.py" --local
fi
exec python3 "$HERE/qa_numbers.py"
