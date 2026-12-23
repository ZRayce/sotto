<p align="center">
  <img src="docs/assets/sotto-hero.png" alt="Sotto: Your quiet aside for live calls" width="100%" />
</p>

# Sotto

A lightweight floating call companion built with **Rust**, **Tauri v2**, and a **191.8 KB raw HTML/CSS/JS UI**. Keep notes, snippets, voice transcripts, and grounded local or cloud AI beside Google Meet, Discord, Zoom, and Teams with no call bots and no bundled Chromium.

**[Download Latest Release](https://github.com/ZRayce/sotto/releases)** · **[Security](docs/SECURITY.md)** · **[Terms](docs/TERMS.md)** · **[Privacy](docs/PRIVACY.md)** · **MIT License**

## What it does
- **Capture-aware overlay:** Requests Win32 `WDA_EXCLUDEFROMCAPTURE` (`WDA_MONITOR` fallback) and `WS_EX_TOOLWINDOW` Alt+Tab hiding on Windows 10 (2004+) / 11. macOS sets `NSWindowSharingNone` (varies by client); Linux X11/Wayland has no OS exclusion flag.
- **Notes & snippets:** Multi-note switcher, call timer, timestamps (`Ctrl+Shift+T`), Markdown export, reusable snippets, privacy blur veil (`Ctrl+Shift+L`), and optional local PIN lock.
- **Filtered voice notes:** Groq Cloud Whisper, offline local `whisper.cpp`, or browser SpeechRecognition with silence trimming, confidence checks, and loop/phantom-phrase filtering.
- **Grounded AI:** Switch between local Ollama, LM Studio, Groq Cloud, Gemini, and OpenRouter. Strict Grounded Mode (`T=0.0` to `0.1`) isolates notes inside explicit boundaries and flags unsupported claims.

## Install
**Prebuilt installers (recommended):** Grab Windows (`.exe`/`.msi`), macOS (`.dmg`), or Linux (`.AppImage`/`.deb`) from [GitHub Releases](https://github.com/ZRayce/sotto/releases).

**Build on Windows (requires Node.js, Rust, MSVC Build Tools):**
```powershell
powershell -ExecutionPolicy Bypass -File scripts/easy-install.ps1
```
Pass `-Dev` to run live dev mode instead of compiling installers.

**Try in browser:** Double-click `src/index.html` locally (or open `/demo` on your deployed Vercel site).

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

## Deploy landing page on Vercel
Import `ZRayce/sotto` at [vercel.com/new](https://vercel.com/new) with Root Directory `./`. `vercel.json` automatically builds `website/` to `public/` and outputs `public/demo.html` + `public/demo-app/`. See [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md) for details.

## Limits & License
OS display affinity only affects compatible software captures, not physical cameras or HDMI capture cards. Always confirm participant consent before transcribing calls. Local data stays in plaintext WebView `localStorage`.

Released under the [MIT License](LICENSE) © 2026 ZRayce.
