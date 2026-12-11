#!/usr/bin/env bash
# Pre-render key routes to static HTML so crawlers that don't run JavaScript
# still see the H1 and page copy.
#
# How it works: loads each route in headless Chromium against the LIVE site and
# saves the fully rendered DOM to client/public/<route>/index.html. Vite copies
# client/public/* into dist/, and Vercel serves real files before the SPA
# rewrite, so these snapshots win for those paths.
#
# Re-run after changing page copy:  bash scripts/prerender-static.sh
set -euo pipefail

CHROME="${CHROME:-$HOME/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome}"
BASE="${BASE:-https://www.youneedled.com}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$REPO/client/public"

# Root ("/") is intentionally excluded: Vite owns dist/index.html and the
# server injects per-route meta there.
ROUTES=(
  /about
  /contact
  /faq
  /service-areas
  /services/video-surveillance
  /services/access-control
  /services/voip
  /services/ai-voice-agent
  /services/fire-alarm-systems
  /services/digital-signage
  /client-portal
  /blog
)

if [ ! -x "$CHROME" ]; then
  echo "Chromium not found at $CHROME (set CHROME=/path/to/chrome)" >&2
  exit 1
fi

for r in "${ROUTES[@]}"; do
  dir="$OUT${r}"
  mkdir -p "$dir"
  tmp="$(mktemp)"
  "$CHROME" --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
    --virtual-time-budget=9000 --dump-dom "${BASE}${r}" > "$tmp" 2>/dev/null || true
  bytes=$(wc -c < "$tmp")
  if [ "$bytes" -lt 20000 ]; then
    echo "SKIP $r (only ${bytes} bytes — render failed, keeping previous file)" >&2
    rm -f "$tmp"
    continue
  fi
  # Sanity check: a rendered page must contain an <h1>.
  if ! grep -q "<h1" "$tmp"; then
    echo "SKIP $r (no <h1> in render)" >&2
    rm -f "$tmp"
    continue
  fi
  # strip build-only source-location attributes (bloat + leaks file paths)
  sed -i -E 's/ data-loc="[^"]*"//g' "$tmp"
  mv "$tmp" "$dir/index.html"
  echo "ok $r (${bytes} bytes)"
done
