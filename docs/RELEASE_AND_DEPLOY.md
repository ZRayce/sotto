# Release & Landing Page Deployment Guide

This guide turns your Sotto folder into a public download page that builds installers for **Windows, macOS, and Linux** automatically—no Docker or Rust needed by your users.

## 1. Push Sotto to GitHub
Create a GitHub repository (e.g., `yourname/sotto`), then inside your local `sotto/` folder run:
```powershell
git init
git add .
git commit -m "Sotto v3.1.0"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/sotto.git
git push -u origin main
```

## 2. Enable Permissions & GitHub Pages
1. Go to **Settings → Actions → General → Workflow permissions** → select **Read and write permissions** → **Save**.
2. Go to **Settings → Pages → Build and deployment → Source** → select **GitHub Actions**.

## 3. Connect the Landing Page to Your Releases
Edit `website/config.js` and replace `YOUR_USERNAME/sotto` with your real GitHub repo path:
```js
window.SOTTO_SITE_CONFIG = {
  version: "3.1.0",
  githubRepo: "yourname/sotto",
  demoUrl: "./demo/"
};
```
Commit and push that change to `main`. The `.github/workflows/pages.yml` workflow will deploy your landing page plus the live browser demo (`/demo/`) to `https://YOUR_USERNAME.github.io/sotto/`.

## 4. Build & Publish Native Installers Automatically
Create and push a version tag:
```powershell
git tag v3.1.0
git push origin v3.1.0
```
The `.github/workflows/release.yml` workflow compiles native installers on GitHub's cloud runners:
- **Windows:** `.msi` and NSIS `-setup.exe` (`windows-latest`)
- **macOS Apple Silicon:** `.dmg` (`aarch64-apple-darwin`)
- **macOS Intel:** `.dmg` (`x86_64-apple-darwin`)
- **Linux:** `.AppImage` and `.deb` (`ubuntu-22.04`)

Once finished, open **Releases** on GitHub, review the draft release created by `tauri-action`, and click **Publish release**. Your landing page automatically detects the newest release assets and displays file sizes.

## 5. Optional: Host the Landing Page + Local AI via Docker
See `docker/README.md`:
```powershell
docker compose up --build -d web          # Landing page + /demo/ on :8080
docker compose --profile ai up -d         # Local Ollama on :11434
docker compose --profile whisper up -d    # Offline CPU whisper.cpp on :8081
```
*(Remember to place a GGML Whisper model like `ggml-base.en.bin` inside `./models/` before starting `--profile whisper`.)*

## 6. Code Signing (Later Milestone)
Unsigned installers show SmartScreen (Windows) or Gatekeeper (macOS) warnings on first launch. Once you have users, you can add a Windows Authenticode certificate or Apple Developer ID signing keys as GitHub Secrets in `.github/workflows/release.yml`.
