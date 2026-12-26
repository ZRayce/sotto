# Vercel Hosting & Release Deployment Guide (ZRayce/sotto v3.3.0)

This setup gives you two clean things working together automatically:
1. **GitHub Releases** builds and hosts the actual desktop installers (Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`) for free via GitHub Actions.
2. **Vercel** hosts your fast download landing page (`/`) and interactive live browser preview (`/demo/`), pulling the newest GitHub Release links and file sizes automatically.

---

## Step 1: Push Sotto v3.3.0 to GitHub
Extract the ZIP into your repo folder (`C:\Users\Acer\Desktop\sotto`), then run in PowerShell:
```powershell
git add .
git commit -m "Sotto v3.3.0: Vercel landing page, easy installer & marketing kit"
git push -u origin main
```

## Step 2: Enable GitHub Actions Write Permissions & Build Installers
1. Open **https://github.com/ZRayce/sotto/settings/actions**.
2. Under **Workflow permissions**, select **Read and write permissions** and click **Save**.
3. Push the release tag to compile installers across Windows, macOS (ARM64 + Intel), and Linux:
```powershell
git tag v3.3.0
git push origin v3.3.0
```
Wait for the 4 build jobs in the **Actions** tab to finish. Because `.github/workflows/release.yml` sets `releaseDraft: false`, the release publishes automatically at **https://github.com/ZRayce/sotto/releases**.

## Step 3: Deploy the Download Site on Vercel (2 Minutes)
### Option A: Deploy directly from `ZRayce/sotto` (Recommended)
1. Sign in at **https://vercel.com/new** with GitHub.
2. Click **Import** next to **`ZRayce/sotto`**.
3. Leave every setting as default. `vercel.json` pins `"framework": null` so Vercel runs `node scripts/build-vercel.mjs` to output flat `public/demo.html` + `public/demo-app/` (and `Dockerfile` + `docker/nginx.conf` build the exact same flat layout with `try_files $uri $uri.html` if Vercel or Docker runs the container preset).
4. Click **Deploy**. Your site goes live at `https://sotto-<id>.vercel.app` (or a custom domain you attach in Vercel Project Settings).

### Option B: Deploy the Standalone Website ZIP (`sotto-website-vercel-v3.2.0.zip`)
If you prefer a separate repository just for the website, push `sotto-website/` to its own GitHub repo and import it into Vercel (zero build step needed), or run:
```powershell
cd sotto-website
npx vercel --prod
```

## Step 4: Upload GitHub Social Preview & Update Repo About Box
1. Open **https://github.com/ZRayce/sotto/settings** → **Social preview** → **Edit** → **Upload an image** → pick `marketing/github-social-preview-1280x640.png`.
2. On the repo home page, click the gear icon next to **About**:
   - **Website:** paste your live Vercel URL (e.g., `https://sotto.vercel.app`)
   - **Description:** `Your quiet aside for live calls: lightweight Tauri v2 & Rust floating overlay with capture exclusion, voice notes, and grounded local/cloud AI.`
   - **Topics:** `tauri`, `tauri-v2`, `rust`, `desktop-app`, `productivity`, `meeting-notes`, `voice-notes`, `whisper`, `ollama`, `groq`, `local-ai`, `screen-share`
