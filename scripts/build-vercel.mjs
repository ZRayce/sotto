// Zero-dependency static site assembler for Vercel (Node 18+)
// Copies website/ -> public/ and src/ -> public/demo/
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public");
const websiteDir = path.join(root, "website");
const demoSrcDir = path.join(root, "src");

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
copyDir(demoSrcDir, path.join(outDir, "demo"));
console.log("Sotto Vercel build complete: public/ + public/demo/");
