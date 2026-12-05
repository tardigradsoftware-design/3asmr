import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, relative } from "node:path";

// ── Builds the static Cloudflare Pages / GitHub Pages folder ─────────────────
//   dist-pages/
//     index.html            ← the whole standalone studio (WebGL + audio engine)
//     scans/…               ← real CC0 photogrammetry food/board/HDRI assets
//     assets/studio.html    ← identical copy used by the Remotion <iframe>
//     _headers _redirects 404.html _routes.json
// The single HTML is ~1 MB and streams 54 MB of scans lazily, so hosting is cheap
// and the page boots instantly.

const ROOT = process.cwd();
const OUT = join(ROOT, "dist-pages");

// 1) Rebuild the standalone HTML from source (keeps this script a one-stop publish)
const build = spawnSync("node", ["scripts/build-standalone.mjs"], { cwd: ROOT, stdio: "inherit" });
if (build.status !== 0) process.exit(build.status ?? 1);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "assets"), { recursive: true });

// 2) Copy the page + real scanned assets (node_modules is excluded by construction)
function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dst);
    else if (!existsSync(dst)) spawnSync("cp", ["-f", src, dst]);
  }
}

const html = join(ROOT, "public/index.html");
spawnSync("cp", ["-f", html, join(OUT, "index.html")]);
spawnSync("cp", ["-f", html, join(OUT, "assets/studio.html")]);
spawnSync("cp", ["-f", html, join(OUT, "404.html")]);
copyTree(join(ROOT, "public/scans"), join(OUT, "scans"));

// 2b) PWA dosyaları: manifest + ikonlar + service worker (ana ekrana ekle / çevrimdışı)
spawnSync("cp", ["-f", join(ROOT, "public/manifest.webmanifest"), join(OUT, "manifest.webmanifest")]);
spawnSync("cp", ["-f", join(ROOT, "public/sw.js"), join(OUT, "sw.js")]);
copyTree(join(ROOT, "public/icons"), join(OUT, "icons"));
copyTree(join(ROOT, "public/fonts"), join(OUT, "fonts"));

// 3) Hosting config: long cache on the heavy scans, no-cache on the HTML shell
const headers = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: microphone=(), geolocation=()

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/assets/*
  Cache-Control: public, max-age=300

/scans/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *

/icons/*
  Cache-Control: public, max-age=2592000

/fonts/*
  Cache-Control: public, max-age=2592000

/manifest.webmanifest
  Content-Type: application/manifest+json
  Cache-Control: public, max-age=3600

/sw.js
  Cache-Control: public, max-age=0, must-revalidate
`;
writeFileSync(join(OUT, "_headers"), headers, "utf-8");
writeFileSync(join(OUT, "_redirects"), "/* /index.html 200\n", "utf-8");
writeFileSync(
  join(OUT, "_routes.json"),
  JSON.stringify({ version: 1, include: ["/*"], exclude: ["/scans/*", "/assets/*"] }) + "\n",
  "utf-8",
);

// 5) Summary
function dirSize(p) {
  const out = spawnSync("du", ["-sh", p]);
  return (out.stdout?.toString() ?? "").split("\t")[0];
}
console.log(`\n✅ Static publish folder ready: ${relative(ROOT, OUT)}/  (${dirSize(OUT)})`);
console.log("   index.html + assets/studio.html + scans/ (54 MB of real CC0 photogrammetry)");
console.log("   + manifest.webmanifest, sw.js, icons/, fonts/  (kurulabilir uygulama / çevrimdışı)");
