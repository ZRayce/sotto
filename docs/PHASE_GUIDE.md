# Sotto v2 Engineering Phase Guide

Study notes and senior-dev challenges for each part of the v2 architecture.

## Phase 1: Native Shell, Close-to-Tray & Safe Launcher
**Files:** `src-tauri/src/lib.rs`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`
- Look at `WindowEvent::CloseRequested { api, .. }` calling `api.prevent_close()` and `window.hide()`. Why do we only truly exit from the tray's `Quit Sotto` item?
- Look at `is_allowed_call_url` + Win32 `ShellExecuteW`. Why is that safer than running `cmd /C start <url>`?
- **Challenge:** Add a new tray menu item (`Open Call Hub`) that shows the window and emits `sotto://open-tab` with `"call"`, then listen for it in `src/app.js`.

## Phase 2: Stealth Display Affinity & Alt+Tab
**Files:** `src-tauri/src/lib.rs` (`mod win_native`)
- Compare `SetWindowDisplayAffinity` (`WDA_EXCLUDEFROMCAPTURE` = `0x11`) with `WS_EX_TOOLWINDOW` (`0x80` via `SetWindowLongPtrW`). Why are they separate OS layers?
- Notice how `reapply_silent` runs on `Focused(true)`, `ScaleFactorChanged`, and `Resized` without emitting redundant JS events.
- **Challenge:** Add a toggle for `WS_EX_NOACTIVATE` (`0x0800_0000`) so glancing/dragging never steals focus from a full-screen Zoom call (careful: test how it affects typing in `<textarea>`!).

## Phase 3: Physics Drag, Sliding Tabs & Audio
**Files:** `src/styles.css`, `src/app.js`, `src/audio.js`
- Study how `setupPillDrag()` tracks pointer velocity `(vx)` to drive smooth tilt rotation, and how `dockLeft` / `dockRight` show magnetic snap previews.
- **Challenge:** Add a subtle **parallax gloss highlight** that shifts `background-position` on `.pill-gloss` as your cursor hovers across the pill.

## Phase 4: Voice Pipeline & Background AI Queue
**Files:** `src/voice.js`, `src/ai.js`, `src/store.js`
- Look at `encodeWav16kMono` in `src/voice.js`: it downsamples raw `Float32Array` mic buffers straight into a standard 44-byte RIFF/WAV PCM header so `whisper.cpp` needs zero FFmpeg!
- Notice how `SottoAI.enqueue()` decouples HTTP requests from UI tab visibility so requests finish cleanly even when hidden in the tray.
- **Challenge:** Replace `stream: false` in `src/ai.js` with `ReadableStream` chunk parsing so Ollama replies type out token by token inside each job card.
