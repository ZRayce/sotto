# Sotto v3 Security, Accuracy & Privacy Model

## 1. Local vs Cloud Transparency
- Notes, snippets, saved call rooms, settings, and API keys are stored strictly in local WebView `localStorage` on your device (zero Sotto servers, zero telemetry).
- **Local profiles** (Ollama, LM Studio, `llama.cpp`, Local Whisper HTTP) send traffic only to `127.0.0.1`/`localhost`.
- **Cloud profiles** (Groq Cloud, Gemini, OpenRouter, Groq Whisper) send only the prompt/note context (or trimmed audio chunk) you explicitly submit, using your own API key. Sotto **never** silently falls back from a local provider to a cloud provider.
- Because `localStorage` is plaintext inside your OS user profile, avoid storing sensitive production keys on shared computers.

## 2. Anti-Hallucination Controls (Honest Limits)
- **Grounded prompts + `T=0.0`/`0.1`**, **Grounding Verifier**, and **Whisper `verbose_json` segment filtering** sharply reduce fabricated facts and silent-clip hallucinations, but no LLM or speech model is mathematically infallible. Always double-check critical numbers, legal commitments, or medical/financial details before repeating them on a live call.

## 3. Capture Exclusion & Background Mode
- Windows 10 (2004+) / Windows 11: `SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)` (`0x11`), `WS_EX_TOOLWINDOW` (Alt+Tab hiding), `skipTaskbar`, and re-application on focus/DPI/resize/show.
- Does not block physical cameras, HDMI capture cards, older Windows builds (<2004 fall back to `WDA_MONITOR`), or Task Manager.
- Microphone listening starts only on explicit click, `Ctrl+Alt+M`, or opting in inside Call Hub, and always displays pulsing emerald bars. Always confirm participant consent before transcribing live calls.

## 4. Safe URL Launcher & CSP
- `open_call_url` validates strict URL schemes (`https://`, `http://`, `discord://`, `zoommtg://`, `zoomus://`, `msteams://`, `slack://`) and launches directly via Win32 `ShellExecuteW` (never `cmd.exe`).
- `script-src 'self'` blocks inline scripts; all user text and AI output render through `textContent`.
