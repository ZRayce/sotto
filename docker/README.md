# Docker Companion Setup

## Why Sotto's Desktop Overlay Runs Natively (Not in Docker)
Docker excels for web servers and AI backends, **not** for stealth desktop overlays:
- Containers cannot call Win32 `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` or `WS_EX_TOOLWINDOW` on your host windows, nor provide clean system tray icons, global hotkeys, or direct low-latency microphone access.
- Docker Desktop itself typically consumes gigabytes of RAM, defeating Sotto's lightweight Tauri v2 goal.

## What Docker *Is* Great For Here
1. **Landing page + browser preview demo (`web`, default):**
   ```bash
   docker compose up --build -d web
   ```
   Open `http://localhost:8080` (live interactive demo at `http://localhost:8080/demo/`).

2. **One-command Local AI (`ollama`, opt-in):**
   ```bash
   docker compose --profile ai up -d
   docker exec -it sotto-ollama ollama pull qwen2.5:3b
   ```
   In Sotto: **More → AI Providers → Local Ollama** (`http://127.0.0.1:11434`).
   *Note for macOS:* Run Ollama natively outside Docker Desktop so it can use Apple Silicon GPU acceleration.

3. **One-command Offline Whisper (`whisper`, opt-in, CPU-only):**
   Download a GGML Whisper model (e.g., `ggml-base.en.bin` from `whisper.cpp` releases) into `./models/`, then run:
   ```bash
   docker compose --profile whisper up -d
   ```
   In Sotto: **More → Voice Listening → Local Whisper HTTP** (`http://127.0.0.1:8081/inference`).
   *(We intentionally use the CPU-only `ghcr.io/ggml-org/whisper.cpp:main` image rather than `main-cuda` to avoid AVX-512/AMX crashes reported on non-AVX-512 CPUs.)*
