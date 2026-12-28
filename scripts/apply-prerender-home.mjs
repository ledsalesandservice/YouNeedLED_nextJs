// Runs at the end of `npm run build`, AFTER generate-static-meta.ts.
//
// Three jobs:
//  1. Restore the pre-rendered route snapshots into dist/public. The meta
//     generator writes its own per-route HTML and runs after Vite copies
//     client/public -> dist, so without this step the snapshots get replaced by
//     meta-only shells (this silently reverted /about and /contact once).
//  2. Relink every snapshot to the asset filenames of THIS build. The snapshots
//     were captured during an earlier build, so their <script src="/assets/
//     index-<oldhash>.js"> points at a file that no longer exists -> 404 -> no
//     JavaScript -> React never hydrates (dead menus, no client routing) and any
//     markup that shipped at opacity:0 stays invisible. That was the blank-page
//     + dead-Services-button incident on 2026-12-15.
//  3. Make dist/public/index.html the pre-rendered homepage, because Vercel
//     serves that file for "/" before routing ever reaches the function. The
//     original shell is preserved as shell.html for dynamic routes.
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import Beasties from "beasties";
import { gtagSnippetFrom, normalizeHead } from "./snapshot-head.mjs";

const srcPublic = join("client", "public");
const distPublic = join("dist", "public");

if (!existsSync(distPublic)) {
  console.log("[prerender] dist/public missing - skipping");
  process.exit(0);
}

const restored = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full);
    } else if (entry === "index.html") {
      const rel = relative(srcPublic, full);
      const dest = join(distPublic, rel);
      copyFileSync(full, dest);
      restored.push(rel);
    }
  }
}

if (existsSync(srcPublic)) walk(srcPublic);
console.log(`[prerender] restored ${restored.length} snapshot file(s) into dist/public`);

// ── 1b. Make sure every served HTML carries the stale-bundle reload guard ------
// The guard lives in client/index.html, but the committed route snapshots are
// captured HTML from an older build, so they never inherit it on their own.
// Injecting here (idempotently) means every page served to a browser has it,
// whatever generated that page.
const RELOAD_GUARD = `<script>window.addEventListener('error',function(e){var t=e.target;if(!t||t.tagName!=='SCRIPT'||!/\\/assets\\//.test(t.src||''))return;try{var k='ynled-asset-reload',last=Number(sessionStorage.getItem(k)||0);if(Date.now()-last<60000)return;sessionStorage.setItem(k,String(Date.now()));}catch(_){return;}location.reload();},true);</script>`;

function injectGuard(file) {
  let html = readFileSync(file, "utf8");
  if (html.includes("ynled-asset-reload")) return false;
  if (!html.includes("<head>")) return false;
  html = html.replace("<head>", `<head>\n    ${RELOAD_GUARD}`);
  writeFileSync(file, html);
  return true;
}

let guarded = 0;
function guardWalk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (["assets", "images", "fonts"].includes(entry)) continue;
    const st = statSync(full);
    if (st.isDirectory()) guardWalk(full);
    else if (entry.endsWith(".html") && injectGuard(full)) guarded++;
  }
}
guardWalk(distPublic);
console.log(`[prerender] stale-bundle guard injected into ${guarded} HTML file(s)`);

// ── 1c. Bring snapshot <head>s in line with this build's shell -------------
// Snapshots freeze the <head> of capture day. normalizeHead() removes the dead
// GTM container, swaps in the deferred GA4 loader, drops unused preconnects
// and data-loc attributes (see scripts/snapshot-head.mjs). Then the entry
// bundle tags (module script, modulepreloads, stylesheet) are replaced by
// exactly the ones Vite wrote into this build's shell, so a renamed or
// added/removed entry chunk can never leave a snapshot half-linked.
const shellNow = join(distPublic, "index.html"); // still the Vite shell here
const shellHtml = existsSync(shellNow) ? readFileSync(shellNow, "utf8") : "";
const gtagSnippet = gtagSnippetFrom(shellHtml);
const ENTRY_TAG = /<script type="module"[^>]*src="\/assets\/[^"]+"[^>]*><\/script>|<link rel="modulepreload"[^>]*href="\/assets\/[^"]+"[^>]*>|<link rel="stylesheet"[^>]*href="\/assets\/[^"]+\.css"[^>]*>/g;
const shellEntryTags = shellHtml.match(ENTRY_TAG) || [];
const entryBase = (tag) => {
  const m = tag.match(/\/assets\/([A-Za-z0-9_.-]+?)-[A-Za-z0-9_-]{6,}\.(js|css)/);
  return m ? `${m[1]}.${m[2]}` : null;
};
const shellBases = new Set(shellEntryTags.map(entryBase).filter(Boolean));
const snapshotFiles = restored.map((rel) => join(distPublic, rel));
const homeSnapshot = join(distPublic, "prerender", "home.html");
if (existsSync(homeSnapshot)) snapshotFiles.push(homeSnapshot);
let headFixed = 0;
for (const file of snapshotFiles) {
  const before = readFileSync(file, "utf8");
  let html = normalizeHead(before, gtagSnippet);
  // Only pages that already boot the app get their entry tags swapped;
  // standalone landing pages (no module script) are left as they are.
  const bootsApp = /<script type="module"[^>]*src="\/assets\/index-/.test(html);
  if (bootsApp && shellEntryTags.length && html.includes("</head>")) {
    const head = html.slice(0, html.indexOf("</head>"));
    const rest = html.slice(html.indexOf("</head>"));
    // Keep page-chunk modulepreloads (e.g. About-*.js) — only entry tags are swapped.
    const cleaned = head.replace(ENTRY_TAG, (tag) =>
      tag.startsWith("<link rel=\"modulepreload\"") && !shellBases.has(entryBase(tag)) ? tag : "",
    );
    html = `${cleaned}    ${shellEntryTags.join("\n    ")}\n  ${rest}`;
  }
  if (html !== before) {
    writeFileSync(file, html);
    headFixed++;
  }
}
console.log(`[prerender] snapshot <head> synced with the shell in ${headFixed} file(s)`);

// ── 2. Relink snapshot asset references to this build's real files ------------
const assetsDir = join(distPublic, "assets");
const assets = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
if (assets.length === 0) {
  console.log("[prerender] WARNING: dist/public/assets is empty - cannot relink");
}

// index-DNCz2rm_.js  ->  base "index", ext ".js"
function baseKey(file) {
  const m = file.match(/^(.*?)-[A-Za-z0-9_-]{6,}\.(js|css|woff2?|png|jpe?g|webp|svg)$/);
  return m ? { base: m[1], ext: m[2] } : null;
}

const byBaseExt = new Map();
for (const f of assets) {
  const k = baseKey(f);
  if (k) byBaseExt.set(`${k.base}.${k.ext}`, f);
}

const htmlFiles = [];
function collectHtml(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === "assets" || entry === "images" || entry === "fonts") continue;
    const st = statSync(full);
    if (st.isDirectory()) collectHtml(full);
    else if (entry.endsWith(".html")) htmlFiles.push(full);
  }
}
collectHtml(distPublic);

let rewrites = 0;
const unresolved = new Set();

for (const file of htmlFiles) {
  let html = readFileSync(file, "utf8");
  const next = html.replace(/\/assets\/([A-Za-z0-9_.-]+\.(?:js|css))/g, (match, name) => {
    if (assets.includes(name)) return match; // already current
    const k = baseKey(name);
    if (k) {
      const current = byBaseExt.get(`${k.base}.${k.ext}`);
      if (current && current !== name) {
        rewrites++;
        return `/assets/${current}`;
      }
    }
    unresolved.add(name);
    return match;
  });
  if (next !== html) writeFileSync(file, next);
}

console.log(`[prerender] relinked ${rewrites} stale asset reference(s) across ${htmlFiles.length} HTML file(s)`);
if (unresolved.size) {
  console.log(`[prerender] ERROR: ${unresolved.size} asset reference(s) do not exist in this build:`);
  for (const u of [...unresolved].slice(0, 10)) console.log(`   /assets/${u}`);
  console.log("[prerender] failing the build: a snapshot pointing at a missing bundle means no JS at all.");
  process.exit(1);
}

// ── 2b. Inline critical CSS on the fully rendered snapshots ----------------
// The snapshots contain the complete page markup, so Beasties can compute the
// CSS those elements actually use, inline it, and load the full stylesheet
// without blocking first paint (media="print" swap + <noscript> fallback).
// Shell pages (empty #root) are deliberately skipped: their critical CSS would
// be empty, so the full stylesheet must stay render-blocking there to avoid a
// flash of unstyled content.
const beasties = new Beasties({
  path: distPublic,
  publicPath: "/",
  preload: "media",
  noscriptFallback: true,
  inlineFonts: false,
  preloadFonts: false,
  pruneSource: false,
  reduceInlineStyles: false,
  mergeStylesheets: true,
  compress: true,
  logLevel: "warn",
});
let criticalDone = 0;
for (const file of snapshotFiles) {
  const html = readFileSync(file, "utf8");
  if (!/<link rel="stylesheet"[^>]*href="\/assets\//.test(html)) continue;
  if (html.includes("data-beasties-container") || /media="print" onload=/.test(html)) continue;
  writeFileSync(file, await beasties.process(html));
  criticalDone++;
}
console.log(`[prerender] critical CSS inlined in ${criticalDone} snapshot(s)`);

// ── 3. Serve the pre-rendered homepage at / ---------------------------------
const shell = join(distPublic, "index.html");
const shellBackup = join(distPublic, "shell.html");
const prerenderedHome = join(distPublic, "prerender", "home.html");

if (!existsSync(prerenderedHome)) {
  console.log("[prerender] no prerender/home.html - keeping the Vite shell at /");
  process.exit(0);
}
if (existsSync(shell) && !existsSync(shellBackup)) {
  copyFileSync(shell, shellBackup);
}
copyFileSync(prerenderedHome, shell);
console.log("[prerender] homepage served pre-rendered; shell kept at /shell.html");
