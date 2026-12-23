// Zero-dependency static site assembler for Vercel (Node 18+)
// Outputs:
//   public/          <- website/ (index.html, terms.html, privacy.html, assets/, ...)
//   public/demo-app/ <- src/ static assets (CSS, JS, SVGs, PNGs; NO index.html)
//   public/demo.html <- rewritten src/index.html pointing to /demo-app/...
//
// Using a flat public/demo.html + sibling public/demo-app/ avoids Vercel's
// cleanUrls + trailingSlash subfolder index.html 404/redirect ambiguity.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public");
const websiteDir = path.join(root, "website");
const demoSrcDir = path.join(root, "src");
const demoAppDir = path.join(outDir, "demo-app");

function copyDir(src, dest, skipNames = new Set()) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

fs.rmSync(outDir, { recursive: true, force: true });
copyDir(websiteDir, outDir);
copyDir(demoSrcDir, demoAppDir, new Set(["index.html"]));

// Rewrite relative asset/script/link paths inside demo.html -> /demo-app/...
const demoHtmlSrc = fs.readFileSync(path.join(demoSrcDir, "index.html"), "utf8");
let demoHtml = demoHtmlSrc.replace(
  /\b(href|src)="(?!#|\/|https?:|data:|mailto:)([^"]+)"/g,
  (_, attr, val) => `${attr}="/demo-app/${val.replace(/^\.\//, "")}"`
);

// Inject small external CSP-safe boot script: adds "Back to site" + auto-opens panel
const demoBootJs = `/* Sotto Web Demo boot helper (Vercel only, never bundled in native Tauri app) */
(function () {
  function boot() {
    try {
      var hud = document.getElementById("previewHudBar");
      if (hud && !document.getElementById("demoBackLink")) {
        var back = document.createElement("a");
        back.id = "demoBackLink";
        back.href = "/";
        back.textContent = "Back to site";
        back.className = "preview-chip";
        hud.insertBefore(back, hud.firstChild);
      }
      setTimeout(function () {
        var panel = document.getElementById("sottoPanel");
        var openBtn = document.getElementById("previewOpenBtn");
        if (panel && !panel.classList.contains("active") && openBtn) {
          openBtn.click();
        }
      }, 180);
    } catch (_) {}
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
`;
fs.writeFileSync(path.join(demoAppDir, "demo-boot.js"), demoBootJs, "utf8");

if (!demoHtml.includes("/demo-app/demo-boot.js")) {
  demoHtml = demoHtml.replace(
    "</body>",
    '  <script src="/demo-app/demo-boot.js"></script>\n</body>'
  );
}
fs.writeFileSync(path.join(outDir, "demo.html"), demoHtml, "utf8");

// Post-build sanity checks so Vercel fails loudly if any required file is missing
const required = [
  "index.html",
  "terms.html",
  "privacy.html",
  "demo.html",
  "demo-app/styles.css",
  "demo-app/app.js",
  "demo-app/store.js",
  "demo-app/ai.js",
  "demo-app/voice.js",
  "demo-app/calls.js",
  "demo-app/audio.js",
  "demo-app/demo-boot.js",
  "demo-app/assets/sotto-mark.svg"
];
for (const rel of required) {
  const full = path.join(outDir, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing built artifact: public/${rel}`);
  }
}

console.log(`Sotto Vercel build complete: ${required.length} core artifacts verified (public/demo.html + public/demo-app/).`);
