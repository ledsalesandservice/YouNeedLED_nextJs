// Runs at the end of `npm run build`.
// Vercel serves dist/public/index.html for "/" before routing reaches the
// function, so the only way to give crawlers a real homepage is to make that
// file the pre-rendered snapshot. The original shell is kept as shell.html for
// the function to use on dynamic routes.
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
  console.log("[prerender-home] no prerender/home.html — keeping the Vite shell");
  process.exit(0);
}
if (existsSync(shell) && !existsSync(shellBackup)) {
  copyFileSync(shell, shellBackup);
}
copyFileSync(prerenderedHome, shell);
console.log("[prerender-home] homepage served pre-rendered; shell kept at /shell.html");
