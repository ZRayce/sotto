<p align="center">
  <img src="docs/assets/sotto-hero.png" alt="Sotto v3.3: Your quiet aside for live calls" width="100%" />
</p>

<h1 align="center">Sotto</h1>

<p align="center">
  <strong>Your quiet aside for live calls.</strong><br />
  A lightweight floating call companion built with <strong>Rust</strong>, <strong>Tauri v2</strong>, and a <strong>191.8 KB raw HTML/CSS/JS UI</strong>.<br />
  Notes, filtered voice transcripts, and grounded local or cloud AI beside Google Meet, Zoom, Discord, Microsoft Teams, and Slack with no call bots and no bundled Chromium.
</p>

<p align="center">
  <a href="https://github.com/ZRayce/sotto/releases"><strong>Download Latest Release</strong></a>
  ·
  <a href="https://sotto-livid.vercel.app"><strong>Landing Page</strong></a>
  ·
  <a href="https://sotto-livid.vercel.app/demo"><strong>Browser Demo</strong></a>
  ·
  <a href="marketing/sotto-promo-16x9.mp4"><strong>Watch Promo (MP4)</strong></a>
</p>

<p align="center">
  <a href="docs/SECURITY.md">Security</a> ·
  <a href="docs/TERMS.md">Terms</a> ·
  <a href="docs/PRIVACY.md">Privacy</a> ·
  <a href="marketing/MARKETING_KIT.md">Marketing Kit</a> ·
  <a href="LICENSE">MIT License</a>
</p>

## See it in action

<p align="center">
  <a href="marketing/sotto-promo-16x9.mp4">
    <img src="docs/assets/sotto-demo-preview.gif" alt="Sotto v3.3 promotional animation showing capture-aware screen share hiding, compatible call apps, filtered voice notes, grounded AI, and 191.8 KB footprint comparison" width="100%" />
  </a>
  <br />
  <sub>Click for the 15-second HD promo (<a href="marketing/sotto-promo-16x9.mp4">16:9 landscape</a> · <a href="marketing/sotto-promo-9x16.mp4">9:16 vertical</a>) or test it live at <a href="https://sotto-livid.vercel.app/demo">sotto-livid.vercel.app/demo</a>.</sub>
</p>

## What it does
- **Capture-aware overlay:** Requests Win32 `WDA_EXCLUDEFROMCAPTURE` (`WDA_MONITOR` fallback) and `WS_EX_TOOLWINDOW` Alt+Tab hiding on Windows 10 (2004+) and 11. macOS sets `NSWindowSharingNone` (varies by ScreenCaptureKit client); Linux X11 and Wayland expose no OS exclusion flag.
- **Notes & snippets:** Multi-note switcher, call timer, timestamps (`Ctrl+Shift+T`), Markdown export, reusable snippets, privacy blur veil (`Ctrl+Shift+L`), and optional local SHA-256 PIN lock.
- **Filtered voice notes:** Groq Cloud Whisper, offline local `whisper.cpp`, or browser SpeechRecognition with RMS silence trimming, `verbose_json` confidence checks, and loop or phantom-phrase filtering.
- **Grounded AI:** Switch mid-call between local Ollama, LM Studio, Groq Cloud, Gemini, and OpenRouter. Strict Grounded Mode (`T=0.0` to `0.1`) isolates notes inside `<<<NOTES>>>` boundaries and flags unsupported claims.
- **Works quietly beside:** Google Meet (`meet.google.com`), Zoom (`zoommtg://`), Discord (`discord://app`), Microsoft Teams (`msteams://`), and Slack (`slack://`) using a strict native scheme allowlist with zero call bots.

## Architecture & Highlights

<p align="center">
  <img src="docs/assets/sotto-architecture.png" alt="Sotto architecture: Capture Shield, Zero-Bloat Core (191.8 KB), Grounded AI, and Filtered Voice Pipeline" width="100%" />
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/sotto-features.png" alt="Sotto feature overview: Switch mid-call, Strict Grounded Mode, Triple-engine voice, Tray and keyboard first" width="100%" />
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/sotto-compare.png" alt="Comparison: Sotto 191.8 KB vs Electron overlays (~150 MB+) vs cloud call bots" width="100%" />
    </td>
  </tr>
</table>

## Install

**Prebuilt installers (recommended):** Grab Windows (`.exe` / `.msi`), macOS (`.dmg`), or Linux (`.AppImage` / `.deb`) from [GitHub Releases](https://github.com/ZRayce/sotto/releases) or [sotto-livid.vercel.app](https://sotto-livid.vercel.app).

**Build on Windows (requires Node.js, Rust, MSVC Build Tools):**
```powershell
powershell -ExecutionPolicy Bypass -File scripts/easy-install.ps1
```
Pass `-Dev` to run live dev mode instead of compiling installers.

**Try in browser:** Double-click `src/index.html` locally, or open [sotto-livid.vercel.app/demo](https://sotto-livid.vercel.app/demo).

## Shortcuts

| Key | Action |
| :--- | :--- |
| `Ctrl+Alt+S` | Show / hide Sotto |
| `Ctrl+Alt+M` | Start / stop voice notes |
| `Ctrl+Alt+A` | Summarize active note |
| `Ctrl+Alt+P` | Toggle capture shield |
| `Ctrl+Alt+X` | Toggle click-through (recover from tray) |
| `Ctrl+Shift+T` | Insert timestamp |
| `Ctrl+Shift+L` | Privacy blur veil |
| `Alt+1 .. 4` | Switch Notes, Call, AI, More |

## Deploy landing page on Vercel

Import `ZRayce/sotto` at [vercel.com/new](https://vercel.com/new) with Root Directory `./`. `vercel.json` pins `"framework": null` and builds `website/` + flat `public/demo.html` + `public/demo-app/` via `scripts/build-vercel.mjs`. The multi-stage `Dockerfile` and `docker/nginx.conf` mirror the exact same flat layout so `/demo`, `/terms`, and `/privacy` work cleanly with zero redirect loops even under Docker or Vercel's container preset. See [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md) for details.

## Limits & License

OS display affinity only affects compatible software captures, not physical cameras or HDMI capture cards. Always confirm participant consent before transcribing calls. Local data stays in plaintext WebView `localStorage`.

Released under the [MIT License](LICENSE) © 2026 ZRayce.
