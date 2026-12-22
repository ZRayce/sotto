# Sotto v3.1.0

**Your quiet, accurate, zero-bloat companion for live calls.**

## Why Rust + Tauri v2 + Zero-Bundler Vanilla JS?
Sotto intentionally stays on **Rust + Tauri v2 + zero-dependency HTML/CSS/JS** instead of Electron, Python, or React/Vite:
- **Zero bundled browser:** Tauri reuses Windows' built-in Edge WebView2 instead of shipping Chromium (Electron apps commonly eat 150-300+ MB of RAM before you even open a tab).
- **Minimal binary & dependencies:** `Cargo.toml` uses `opt-level = "z"`, `lto = "fat"`, `codegen-units = 1`, `panic = "abort"`, `strip = true`, and zero heavy HTTP/async crates (`reqwest`/`tokio` omitted—all AI/Whisper HTTP uses native WebView `fetch`).
- **No JS bundler bloat:** `src/` ships straight to `frontendDist: "../src"` with no React, Vite, Tailwind, or webpack overhead.
- *(Note: Pure C++/Win32 or Zig with raw GDI/WebView2 could trim a few extra MB, but Rust + Tauri v2 gives memory safety, native `SetWindowDisplayAffinity` + `WS_EX_TOOLWINDOW` + `ShellExecuteW`, and future macOS support with far less brittle code.)*

## What's New in v3.0.0
- **Local AI + Cloud AI Provider Profiles (`src/ai.js`, `src/store.js`):**
  - Switch mid-call with one dropdown between **Local Ollama**, **LM Studio / llama.cpp**, **Groq Cloud** (`https://api.groq.com/openai/v1`), **Google Gemini** (`https://generativelanguage.googleapis.com/v1beta/openai`), **OpenRouter**, or any custom OpenAI-compatible server.
  - Pre-configured December 2026 Groq models: `openai/gpt-oss-20b` (fast default), `openai/gpt-oss-120b` (stronger reasoning), `qwen/qwen3.8-27b` (preview). Click **Test** to verify latency in ms and pull the live `/models` list.
- **Anti-Hallucination Grounding & Real Streaming:**
  - **Strict Grounded Mode** (ON by default): low temperature (`0.0`-`0.1`), explicit `<<<NOTES>>>` boundaries, and strict instructions to answer `"Not mentioned in your notes."` instead of guessing.
  - **Live streaming** (`ReadableStream` for both Ollama NDJSON and Groq/OpenAI SSE) with a **Stop** button and automatic `<think>...</think>` tag stripping.
  - **Client-side Grounding Verifier:** Every grounded note-based reply gets an instant badge (`Verified in note` or `Check: <figure/quote>`) flagging any multi-digit number, currency, percentage, or long quote missing from your note.
  - **Safe explicit retry:** On failure, Sotto never silently sends private local notes to a cloud provider; it offers a manual **Retry w/ <other profile>** button instead.
- **Accurate Triple-Engine Voice Pipeline (`src/voice.js`):**
  - **Groq Cloud Whisper** (`whisper-large-v3-turbo` / `whisper-large-v3`, reuses your Groq API key!), **Local Whisper HTTP** (100% offline `whisper.cpp` `/inference`), and **Live Speech** (`SpeechRecognition`).
  - **Multi-layer hallucination defense:** `echoCancellation`/`noiseSuppression`/`autoGainControl`, rolling RMS **leading/trailing silence trimming**, **pause-aware chunk flushing**, `temperature: 0`, `verbose_json` segment filtering (`no_speech_prob`, `avg_logprob`, `compression_ratio`), phantom phrase rejection (`"Thank you for watching"`, etc. when low-confidence), overlap word deduplication, custom spelling glossary, and visible `noise skipped` counter.
  - **Mic / Virtual Cable selector** inside **More → Voice Listening** so you can pick a headset mic or virtual audio loopback device.
- **Polished, User-Friendly UI:**
  - Compact/Standard/Wide panel sizes (`S` / `M` / `L` button in header—great for 1366x768 laptops!).
  - First-run AI quick setup banner (**Use Local Ollama** vs **Add Groq Cloud**).
  - One-click **Fix** button next to **Summarize** to clean raw transcript punctuation at `T=0.0` without inventing facts.
  - Streamlined 4-tab layout (`Notes`, `Call`, `AI`, `More`) with sliding pill thumb, velocity-tilt drag physics, magnetic edge dock guides, and pulsing pill states.

## Quick Start
1. **Browser Preview (no Rust needed):** Open `src/index.html` in Chrome, Edge, or Brave.
2. **Native Windows App (Tauri v2):** Extract into a folder, open PowerShell in `sotto/`, and run:
   ```powershell
   $env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
   npm install
   npm run tauri dev
   ```
   Build smallest release binary:
   ```powershell
   npm run tauri build
   ```
   *(Optional Windows login auto-start after building: `powershell -ExecutionPolicy Bypass -File scripts/add-startup-shortcut.ps1`.)*

Existing notes, snippets, rooms, and PIN lock from `v1`/`v2` auto-migrate into `sotto.state.v3`.

## Shipping to Every Device & Landing Page (v3.1.0)
- **Automated multi-OS installers:** `.github/workflows/release.yml` builds native **Windows** (`.exe`/`.msi`), **macOS** (Apple Silicon & Intel `.dmg`), and **Linux** (`.AppImage`/`.deb`) installers via `tauri-apps/tauri-action@v1` whenever you push a `v*` tag.
- **Ready-to-deploy download site (`website/`):** Responsive landing page matching the Sotto brand system with OS auto-detection, live GitHub Release linking (`website/config.js`), an interactive preview mock, a direct link to the live browser demo (`/demo/`), and `.github/workflows/pages.yml` for free GitHub Pages hosting.
- **Optional Docker companion stack (`docker-compose.yml`):** Serves the landing page + `/demo/` via `nginx:alpine`, plus opt-in `--profile ai` (`ollama/ollama:latest`) and `--profile whisper` (`ghcr.io/ggml-org/whisper.cpp:main` CPU server). See `docker/README.md` and `docs/RELEASE_AND_DEPLOY.md`.
