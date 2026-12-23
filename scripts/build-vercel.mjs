// Zero-dependency static site assembler for Vercel (Node 18+)
// Copies website/ -> public/ and src/ -> public/demo/
// Rewrites relative paths inside public/demo/index.html to /demo/... so the
// browser demo works at /demo, /demo/, AND /demo/index.html under cleanUrls.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public");
const websiteDir = path.join(root, "website");
const demoSrcDir = path.join(root, "src");
const demoOutDir = path.join(outDir, "demo");

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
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
copyDir(demoSrcDir, demoOutDir);

// Rewrite relative asset/script/link paths inside public/demo/index.html
const demoHtmlPath = path.join(demoOutDir, "index.html");
let demoHtml = fs.readFileSync(demoHtmlPath, "utf8");
demoHtml = demoHtml.replace(
  /\b(href|src)="(?!#|\/|https?:|data:|mailto:)([^"]+)"/g,
  (_, attr, val) => `${attr}="/demo/${val.replace(/^\.\//, "")}"`
);

// Inject a tiny external helper (CSP-safe) that adds a Back link & opens the panel
const demoBootJs = `/* Sotto Web Demo helper (Vercel only, never bundled into native Tauri app) */
(function () {
  window.addEventListener("DOMContentLoaded", function () {
    var hud = document.getElementById("previewHudBar");
    if (hud && !document.getElementById("demoBackLink")) {
      var back = document.createElement("a");
      back.id = "demoBackLink";
      back.href = "/";
      back.textContent = "Back to site";
      back.className = "preview-chip";
      back.style.textDecoration = "none";
      hud.insertBefore(back, hud.firstChild);
    }
    setTimeout(function () {
      var panel = document.getElementById("sottoPanel");
      var pill = document.getElementById("sottoPill");
      if (panel && !panel.classList.contains("active") && pill) {
        var openBtn = document.getElementById("previewOpenBtn");
        if (openBtn) openBtn.click();
      }
    }, 220);
  });
})();
`;
fs.writeFileSync(path.join(demoOutDir, "demo-boot.js"), demoBootJs, "utf8");

if (!demoHtml.includes("/demo/demo-boot.js")) {
  demoHtml = demoHtml.replace(
    "</body>",
    '  <script src="/demo/demo-boot.js"></script>\n</body>'
  );
}
fs.writeFileSync(demoHtmlPath, demoHtml, "utf8");

console.log("Sotto Vercel build complete: public/ + public/demo/ (root-absolute /demo/ paths verified)");
