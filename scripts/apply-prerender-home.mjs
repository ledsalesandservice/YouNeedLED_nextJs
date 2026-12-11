// Runs at the end of `npm run build`, AFTER generate-static-meta.ts.
//
// Two jobs:
//  1. Restore the pre-rendered route snapshots into dist/public. The meta
//     generator writes its own per-route HTML and runs after Vite copies
//     client/public -> dist, so without this step the snapshots get replaced by
//     meta-only shells (this silently reverted /about and /contact once).
//  2. Make dist/public/index.html the pre-rendered homepage, because Vercel
//     serves that file for "/" before routing ever reaches the function. The
//     original shell is preserved as shell.html for dynamic routes.
import { copyFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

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
