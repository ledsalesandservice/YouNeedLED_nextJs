// Keeps the <head> of pre-rendered route snapshots in step with client/index.html.
//
// The snapshots under client/public/**/index.html (and prerender/home.html) are
// DOM captures of the live site, so they freeze whatever the <head> looked like
// on capture day — including tags injected at runtime (a captured page carried
// two copies of the dead GTM-EDHKYQ24V7 loader). Every transform here is
// idempotent and is applied:
//   * once to the committed snapshot files:  node scripts/snapshot-head.mjs client/public
//   * on every build to dist/public by scripts/apply-prerender-home.mjs, so a
//     future re-capture (scripts/prerender-static.sh) can't reintroduce them.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const GA_ID = "G-NCL85SR8HE";

// Must match the <script id="ynled-gtag"> block in client/index.html. Used when
// no built shell is available to copy it from (committed-snapshot mode).
export const GTAG_SNIPPET = `<script id="ynled-gtag">
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${GA_ID}');
      (function () {
        function inject() {
          var s = document.createElement('script');
          s.async = true;
          s.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_ID}';
          document.head.appendChild(s);
        }
        function later() {
          if ('requestIdleCallback' in window) requestIdleCallback(inject, { timeout: 3000 });
          else setTimeout(inject, 1500);
        }
        if (document.readyState === 'complete') later();
        else window.addEventListener('load', later, { once: true });
      })();
    </script>`;

const OLD_HERO_SRCSET =
  "/hero-main-400w.webp 400w, /hero-main-800w.webp 800w, /hero-main-1200w.webp 1200w, /hero-main-1920w.webp 1920w";
const NEW_HERO_SRCSET =
  "/hero-main-400w.webp 400w, /hero-main-800w.webp 800w, /hero-main-1200w.webp 1200w, /hero-main-1400w.webp 1400w, /hero-main-1920w.webp 1920w";

/** Pull the current gtag block out of a built shell, falling back to the constant. */
export function gtagSnippetFrom(shellHtml) {
  const m = shellHtml && shellHtml.match(/<script id="ynled-gtag">[\s\S]*?<\/script>/);
  return m ? m[0] : GTAG_SNIPPET;
}

export function normalizeHead(html, gtagSnippet = GTAG_SNIPPET) {
  let out = html;

  // 1. Dead Google Tag Manager container (GTM-EDHKYQ24V7 404s; nothing uses it).
  out = out.replace(/<script\b[^>]*\bsrc="https:\/\/www\.googletagmanager\.com\/gtm\.js[^"]*"[^>]*><\/script>/g, "");
  out = out.replace(/[ \t]*<!-- Google Tag Manager — deferred[^>]*-->\s*\n/g, "");
  out = out.replace(/[ \t]*<!-- GTM loads after page is interactive[^>]*-->\s*\n/g, "");
  out = out.replace(/[ \t]*<script>(?:(?!<\/script>)[\s\S])*?GTM-[A-Z0-9]+(?:(?!<\/script>)[\s\S])*?<\/script>\s*\n/g, "");
  out = out.replace(/[ \t]*<!-- Google Tag Manager \(noscript fallback\) -->\s*\n/g, "");
  out = out.replace(/[ \t]*<noscript><iframe src="https:\/\/www\.googletagmanager\.com\/ns\.html[^"]*"[\s\S]*?<\/iframe><\/noscript>\s*\n?/g, "");

  // 2. GA4: drop any captured <script src=".../gtag/js"> (render-time or injected)
  //    and swap the inline config for the deferred loader.
  out = out.replace(/<script\b[^>]*\bsrc="https:\/\/www\.googletagmanager\.com\/gtag\/js[^"]*"[^>]*><\/script>\s*/g, "");
  const oldInline = /<script>\s*window\.dataLayer = window\.dataLayer \|\| \[\];\s*function gtag\(\)\{dataLayer\.push\(arguments\);\}\s*gtag\('js', new Date\(\)\);\s*gtag\('config', 'G-[A-Z0-9]+'\);\s*<\/script>/;
  const current = /<script id="ynled-gtag">[\s\S]*?<\/script>/;
  if (current.test(out)) out = out.replace(current, () => gtagSnippet);
  else if (oldInline.test(out)) out = out.replace(oldInline, () => gtagSnippet);

  // 3. Preconnects: GTM / GA connections are no longer used early; CloudFront
  //    keeps only the cheap DNS hint.
  out = out.replace(/[ \t]*<link rel="(?:dns-prefetch|preconnect)" href="(?:https:)?\/\/www\.(?:googletagmanager|google-analytics)\.com"[^>]*>\s*\n/g, "");
  out = out.replace(/[ \t]*<link rel="preconnect" href="https:\/\/d2xsxph8kpxj0f\.cloudfront\.net"[^>]*>\s*\n/g, "");

  // 4. Hero preload / srcset gains the 1400w file (desktop slot is ~1335px).
  out = out.split(OLD_HERO_SRCSET).join(NEW_HERO_SRCSET);

  // 5. Build-only source-location attributes.
  out = out.replace(/ data-loc="[^"]*"/g, "");

  return out;
}

export function normalizeTree(dir, predicate = (name) => name === "index.html" || name === "home.html", gtagSnippet) {
  const changed = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (["assets", "images", "fonts", "blog-images"].includes(entry)) continue;
    const st = statSync(full);
    if (st.isDirectory()) changed.push(...normalizeTree(full, predicate, gtagSnippet));
    else if (predicate(entry)) {
      const before = readFileSync(full, "utf8");
      const after = normalizeHead(before, gtagSnippet);
      if (after !== before) {
        writeFileSync(full, after);
        changed.push(full);
      }
    }
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] || "client/public";
  const changed = normalizeTree(dir);
  console.log(`[snapshot-head] normalized ${changed.length} file(s) under ${dir}`);
  for (const f of changed) console.log("  " + f);
}
