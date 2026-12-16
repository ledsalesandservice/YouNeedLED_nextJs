#!/usr/bin/env python3
"""Pre-deploy QA for the trust numbers shown across the site.

Why this exists: a snapshot once captured an in-progress counter and shipped
"20+ Years" / "289+ Satisfied Clients". A check that only greps for "0" passed
that build. These assertions demand the REAL numbers and reject known-bad ones.

Usage:
  python3 scripts/qa_numbers.py                 # check the live site
  python3 scripts/qa_numbers.py --local         # check the committed snapshots
Exit code 0 = pass, 1 = fail.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
BASE = "https://www.youneedled.com"
LOCAL_FILES = {
    "/": "client/public/prerender/home.html",
    "/about": "client/public/about/index.html",
    "/contact": "client/public/contact/index.html",
}
REQUIRED = {
    "/": ["Years Experience", "500+", "verified Google reviews", "34+"],
    "/about": ["Years Experience", "500+", "verified Google reviews"],
    "/contact": ["verified Google reviews"],
}
FORBIDDEN = [
    r">\s*0(?:\.0)?<",
    r">\s*0\+<",
    r"\b20\+",
    r"\b289\+",
    # A route wrapper baked at opacity 0 renders the whole page invisible (blank
    # white below the header). Snapshots are taken with reduced motion, so any
    # inline opacity:0 in a committed snapshot is a bug, not an animation.
    r'style="opacity:\s*0(?:\.0)?[;"]',
]


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "YNLED-QA/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def get_page(path: str, local: bool) -> tuple[str, str]:
    if local:
        f = ROOT / LOCAL_FILES[path]
        return f.read_text(encoding="utf-8", errors="replace"), str(f.relative_to(ROOT))
    return fetch(BASE + path), path


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--local", action="store_true", help="check committed snapshots instead of live")
    args = ap.parse_args()

    failures: list[str] = []

    for path, wants in REQUIRED.items():
        try:
            html, label = get_page(path, args.local)
        except Exception as exc:  # noqa: BLE001
            failures.append(f"{path}: fetch failed ({exc})")
            print(f"-- {path}: FETCH FAILED ({exc})")
            continue

        print(f"-- {label} ({len(html)} chars)")

        for pat in FORBIDDEN:
            m = re.search(pat, html)
            if m:
                failures.append(f"{path}: forbidden pattern {pat} -> {m.group(0)!r}")
                print(f"   FAIL forbidden {pat} -> {m.group(0)!r}")
        if not any("forbidden" in f for f in failures if f.startswith(path)):
            print("   ok  no zero/bogus counters, no opacity-0 route wrapper")

        for want in wants:
            if want in html:
                print(f"   ok  contains: {want}")
            else:
                failures.append(f"{path}: missing {want}")
                print(f"   FAIL missing: {want}")

    # The years figure must stay computed from the licensing year, never hardcoded.
    biz = (ROOT / "client/src/lib/business.ts").read_text(encoding="utf-8")
    if "LICENSE_YEAR = 1992" in biz and "new Date().getFullYear() - LICENSE_YEAR" in biz:
        print("-- business.ts: years computed from 1992")
    else:
        failures.append("business.ts: license year no longer computed from LICENSE_YEAR 1992")
        print("-- business.ts: FAIL years no longer computed from 1992")

    # Every snapshot must point at a bundle that exists. A stale hash = 404 = no
    # JavaScript = React never hydrates: dead nav buttons and frozen animations.
    assets_dir = ROOT / "dist/public/assets"
    if assets_dir.is_dir():
        present = {p.name for p in assets_dir.iterdir()}
        missing = []
        targets = [
            "dist/public/index.html",
            "dist/public/shell.html",
            "dist/public/prerender/home.html",
            "dist/public/about/index.html",
            "dist/public/contact/index.html",
        ]
        for rel in targets:
            f = ROOT / rel
            if not f.exists():
                continue
            refs = set(re.findall(r"/assets/([A-Za-z0-9_.-]+\.(?:js|css))", f.read_text(errors="replace")))
            for r in refs:
                if r not in present:
                    missing.append(f"{rel} -> /assets/{r}")
        if missing:
            failures.append(f"{len(missing)} snapshot asset reference(s) missing from dist/public/assets")
            print(f"-- assets: FAIL {len(missing)} stale reference(s) (snapshot bundle does not exist -> no JS, no hydration)")
            for m in missing[:5]:
                print(f"     {m}")
        else:
            print("-- assets: ok every served snapshot asset reference exists in dist")

    print()
    if failures:
        print(f"NUMBER QA FAILED ({len(failures)} issue(s)) -- do not deploy")
        for f in failures:
            print(f"  - {f}")
        return 1
    print("NUMBER QA PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
