// Runs after the Vite build. Vercel serves dist/public/index.html for "/" before
// the request ever reaches the serverless function, so the only way to give
// crawlers a homepage with a real H1 is to make that file the pre-rendered
// snapshot. The original Vite shell is preserved as shell.html, which the API
// route uses for 404 pages and per-route meta injection.
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const distPublic = join("dist", "public");
const shell = join(distPublic, "index.html");
const shellBackup = join(distPublic, "shell.html");
const prerenderedHome = join(distPublic, "prerender", "home.html");

if (!existsSync(distPublic)) {
  console.log("[prerender-home] dist/public missing — skipping");
  process.exit(0);
}

if (!existsSync(prerenderedHome)) {
  console.log("[prerender-home] no prerender/home.html — leaving the Vite shell in place");
  process.exit(0);
}

if (existsSync(shell) && !existsSync(shellBackup)) {
  copyFileSync(shell, shellBackup);
}

copyFileSync(prerenderedHome, shell);
console.log("[prerender-home] served prerendered homepage for /");
