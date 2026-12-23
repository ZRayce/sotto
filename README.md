<p align="center">
  <img src="docs/assets/sotto-hero.png" alt="Sotto: Your quiet aside for live calls" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/ZRayce/sotto/releases"><img src="https://img.shields.io/github/v/release/ZRayce/sotto?style=flat-square&color=2F6DF6&label=release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/built%20with-Tauri%20v2%20%26%20Rust-111318?style=flat-square" alt="Tauri v2 and Rust" />
  <img src="https://img.shields.io/badge/frontend-191.7%20KB%20raw-2F6DF6?style=flat-square" alt="Frontend size" />
  <img src="https://img.shields.io/badge/hosting-Vercel%20ready-111318?style=flat-square" alt="Vercel ready" />
  <img src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-5B6578?style=flat-square" alt="Platforms" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-5B6578?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <strong><a href="https://github.com/ZRayce/sotto/releases">Download Installers</a></strong> ·
  <strong><a href="docs/DEPLOY_VERCEL.md">Host Download Site on Vercel</a></strong> ·
  <strong><a href="marketing/MARKETING_KIT.md">Marketing Kit</a></strong> ·
  <strong><a href="docs/SECURITY.md">Security</a></strong> · <strong><a href="docs/TERMS.md">Terms</a></strong> · <strong><a href="docs/PRIVACY.md">Privacy</a></strong>
</p>

**Sotto** *(from sotto voce: spoken quietly as an aside)* is a lightweight, frosted-glass floating call companion built with **Rust**, **Tauri v2**, and zero-bundler vanilla HTML/CSS/JS. Keep your notes, reusable snippets, voice transcripts, and grounded local or cloud AI beside Google Meet, Discord, Zoom, and Teams without dragging Electron or heavy RAM overhead onto your call.

---

## Why Sotto?

<p align="center">
  <img src="docs/assets/sotto-compare.png" alt="Sotto compared against Electron overlays and cloud call bots" width="68%" />
</p>

* **191.7 KB raw frontend, zero bundler:** Reuses the OS webview (Edge WebView2 on Windows) with no React, Vite, webpack, or bundled Chromium.
* **Size-tuned Rust binary:** Built with `opt-level = "z"`, `lto = "fat"`, `codegen-units = 1`, `panic = "abort"`, and `strip = true`. HTTP calls use native webview `fetch` instead of heavy Rust networking crates (`reqwest`/`tokio`).
* **Capture-aware by design:** Excludes Sotto from compatible DWM screen shares on Windows (`WDA_EXCLUDEFROMCAPTURE` with `WDA_MONITOR` fallback) and hides from Alt+Tab via `WS_EX_TOOLWINDOW`.
* **No call bots required:** Launches Google Meet, Discord, Zoom, Teams, or any link directly via a strict OS protocol allowlist as your private companion overlay.

<p align="center">
  <img src="docs/assets/sotto-architecture.png" alt="Sotto capture exclusion flags, Rust core, grounded AI, and filtered voice pipeline" width="100%" />
</p>

---

## Features at a Glance

<p align="center">
  <img src="docs/assets/sotto-features.png" alt="Sotto v3.2 feature grid: Local and Cloud AI, Strict Grounded Mode, Triple-engine Voice Notes, and Tray-first Companion" width="76%" />
</p>

| Area | What you get |
| :--- | :--- |
| **4-Tab Glass UI** | Streamlined **Notes**, **Call**, **AI**, and **More** (`Alt+1` to `Alt+4`), S/M/L panel sizes (`356x486`, `410x560`, `472x632`), Auto/Light/Dark themes, opacity/blur sliders, magnetic edge snapping, and velocity-tilt dragging. |
| **Notes & Snippets** | Multi-note switcher with inline rename and undoable delete/clear, live word counts, call timer on the collapsed pill, timestamp (`Ctrl+Shift+T`) and bullet insertion, Markdown (`.md`) export, and a searchable snippet drawer. |
| **Voice Notes** | **3 engines:** Groq Cloud Whisper (`whisper-large-v3-turbo` / `whisper-large-v3`), offline local `whisper.cpp` HTTP, and live browser `SpeechRecognition`. Includes microphone/audio-cable selection. |
| **Anti-Hallucination Voice Pipeline** | Rolling RMS silence trimming, pause-aware chunk flushing, `temperature: 0`, `verbose_json` segment filtering (`no_speech_prob`, `avg_logprob`, `compression_ratio`), repetition-loop rejection, phantom-phrase filtering, overlap deduplication, and custom Glossary support. |
| **Local & Cloud AI** | Switch mid-call between **Ollama**, **LM Studio / llama.cpp**, **Groq Cloud** (`openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`), **Google Gemini**, **OpenRouter**, or any OpenAI-compatible server with live streaming, Stop control, latency testing, and `/models` auto-detection. |
| **Strict Grounded Mode** | On by default. Caps temperature (`0.0` cleanup/extraction, `0.1` grounded chat), isolates notes inside `<<<NOTES>>>` boundaries, instructs the model to reply *"Not mentioned in your notes."* when uncertain, strips `<think>` blocks, and displays a client-side **Grounding Check** badge (`Verified in note` or `Check: ...`). |
| **Background Queue & Tray** | Closing hides Sotto to the system tray so voice notes and async AI jobs keep running silently. The collapsed pill pulses emerald when listening, breathes sapphire while thinking, and lights an unread dot when replies finish. |
| **Call Hub & Privacy** | Paste a URL (or a bare Google Meet code like `abc-defg-hij`) to launch and start your companion timer. Includes Click-Through mode, instant blur veil (`Ctrl+Shift+L`), and optional salted SHA-256 local PIN lock. |

---

## Global Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Alt + S` | Show / hide Sotto window |
| `Ctrl + Alt + M` | Start / stop voice listening |
| `Ctrl + Alt + A` | Queue background AI summary of active note |
| `Ctrl + Alt + P` | Toggle OS capture shield |
| `Ctrl + Alt + X` | Toggle click-through mode *(always recoverable from the system tray)* |
| `Ctrl + Shift + T` | Insert timestamp in active note |
| `Ctrl + Shift + L` | Toggle instant privacy blur veil |
| `Alt + 1` to `4` | Switch tabs (**Notes**, **Call**, **AI**, **More**) |

---

## Easy Installation & Quick Start

### Option 1: Download Prebuilt Installer *(Recommended for Users)*
Visit your deployed **Vercel download site** or **[GitHub Releases](https://github.com/ZRayce/sotto/releases)** to grab the native installer for your OS:
* **Windows (x64):** `-setup.exe` or `.msi`
* **macOS (Apple Silicon & Intel):** `.dmg`
* **Linux (x64):** `.AppImage` or `.deb`

> **First launch note:** Unsigned indie builds trigger a Windows SmartScreen or macOS Gatekeeper warning until code-signing certificates are added. On Windows, click *More info -> Run anyway* after confirming the download came from `github.com/ZRayce/sotto`.

### Option 2: Easy Windows Build from Source *(1 Command)*
Requires **Node.js**, **Rust 1.90+** (`rustup`), MSVC C++ Build Tools, and Edge WebView2 Runtime:

```powershell
git clone https://github.com/ZRayce/sotto.git
cd sotto
powershell -ExecutionPolicy Bypass -File scripts/easy-install.ps1
```
Add `-Dev` to run Sotto immediately in dev mode instead of building the release installer.

### Option 3: Zero-Install Browser Preview
Double-click `src/index.html` locally (or open `/demo/` on your deployed Vercel site) to try the glass UI, dragging physics, notes, snippets, and AI setup in Chrome, Edge, or Brave. *(OS-level capture exclusion and global shortcuts require the native Tauri desktop app.)*

---

## Hosting the Download Landing Page on Vercel

This repo includes a root **`vercel.json`** and **`scripts/build-vercel.mjs`** so Vercel deploys both the landing page (`/`) and the live interactive demo (`/demo/`) automatically:

1. Push this repo to `https://github.com/ZRayce/sotto` and push tag `v3.2.0` (`git tag v3.2.0 && git push origin v3.2.0`) so GitHub Actions builds and publishes the Windows, macOS, and Linux installers automatically.
2. Go to [vercel.com/new](https://vercel.com/new), import **`ZRayce/sotto`**, leave all build settings at their defaults (Vercel reads `vercel.json` automatically), and click **Deploy**.
3. Your live download site automatically queries `ZRayce/sotto` Releases, detects each visitor's OS, and serves direct installer downloads with file sizes.

See [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md) for custom domain tips, standalone website deployment, and optional local Ollama/Whisper setup.

---

## Honest Limitations & Responsibility

* **Capture exclusion scope:** On Windows 10 2004+ and Windows 11, `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` hides Sotto from compatible DWM screen shares (Meet, Teams, Zoom, Discord, OBS Display Capture). It does **not** hide Sotto from physical cameras, HDMI capture cards, or Windows builds older than 2004. See [`docs/SECURITY.md`](docs/SECURITY.md).
* **Consent first:** Always confirm consent with call participants before recording or transcribing conversations, and review local laws and workplace policies before using cloud AI endpoints with sensitive notes.

---

## Project Layout

```text
sotto/
├── vercel.json           # One-click Vercel config (builds website/ + /demo/)
├── src/                  # Zero-bundler frontend (191.7 KB raw: HTML, CSS, JS)
├── src-tauri/            # Rust / Tauri v2 backend, Win32 FFI, tray & shortcuts
├── website/              # Vercel-ready download landing page & OG preview card
├── marketing/            # LinkedIn carousel, Stories, Social Preview & copy kit
├── brand/                # Sotto SVG/PNG logos and brand guidelines
├── scripts/              # easy-install.ps1, dev.ps1, build-vercel.mjs, setup-check.ps1
├── docker/               # Optional local Ollama & CPU Whisper backend guide
└── docs/                 # Security notes, Vercel deploy guide & README assets
```

---

## License

Released under the **[MIT License](LICENSE)** © 2026 ZRayce.
