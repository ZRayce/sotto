# Sotto v3.2.0 Launch & Marketing Kit

Replace `[YOUR-VERCEL-URL]` below with your live Vercel link once deployed (for example, `https://sotto.vercel.app`).

## Asset Inventory

| File | Dimensions | Best Channel |
| :--- | :--- | :--- |
| `docs/assets/sotto-hero.png` | 1600x900 (16:9) | README top banner, blog header, LinkedIn link post |
| `docs/assets/sotto-architecture.png` | 1600x900 (16:9) | README architecture section, LinkedIn deep-dive, X thread |
| `docs/assets/sotto-features.png` | 1080x1080 (1:1) | README feature overview, LinkedIn / X / Instagram feed |
| `docs/assets/sotto-compare.png` | 1080x1080 (1:1) | Comparison post (Sotto vs Electron vs Call Bots) |
| `marketing/github-social-preview-1280x640.png` | 1280x640 (2:1) | GitHub **Settings -> Social preview** |
| `website/assets/og-preview.png` | 1200x630 | Vercel Open Graph / Twitter share card (auto-served at `/assets/og-preview.png`) |
| `marketing/carousel-01-hook.png` | 1080x1080 (1:1) | LinkedIn / Instagram 4-slide carousel, Slide 1 |
| `marketing/carousel-02-privacy.png` | 1080x1080 (1:1) | LinkedIn / Instagram 4-slide carousel, Slide 2 |
| `marketing/carousel-03-ai-voice.png` | 1080x1080 (1:1) | LinkedIn / Instagram 4-slide carousel, Slide 3 |
| `marketing/carousel-04-cta.png` | 1080x1080 (1:1) | LinkedIn / Instagram 4-slide carousel, Slide 4 |
| `marketing/story-light-1080x1920.png` | 1080x1920 (9:16) | Instagram Story / LinkedIn mobile / Reels cover (Light) |
| `marketing/story-dark-1080x1920.png` | 1080x1920 (9:16) | Instagram Story / LinkedIn mobile / Reels cover (Dark) |

---

## 1. LinkedIn Launch Post
*(Attach `carousel-01..04.png` as a swipeable PDF/carousel, or attach `docs/assets/sotto-hero.png` + `docs/assets/sotto-compare.png`)*

> Most meeting assistants force an annoying trade-off: run a bloated Electron overlay during video calls, or invite a visible bot into your meeting room.
>
> So I built **Sotto v3.2**, a free, MIT-licensed floating call companion written with **Rust**, **Tauri v2**, and a **191.7 KB raw vanilla JS UI** (zero bundler, no bundled Chromium).
>
> What it does beside Google Meet, Discord, Zoom, and Teams:
> * **Capture-aware overlay:** Uses Win32 `WDA_EXCLUDEFROMCAPTURE` (with `WDA_MONITOR` fallback) and `WS_EX_TOOLWINDOW` so it stays out of compatible screen shares and Alt+Tab.
> * **Filtered voice notes:** Groq Cloud Whisper, offline `whisper.cpp`, or live Speech with rolling RMS silence trimming, pause-aware chunking, `verbose_json` confidence filtering, and phantom-phrase rejection.
> * **Grounded Local & Cloud AI:** Switch mid-call between Ollama, LM Studio, Groq, Gemini, and OpenRouter. Strict Grounded Mode caps temperature at `0.0 to 0.1`, isolates notes inside boundaries, and flags unverified numbers or quotes.
> * **Background-first UX:** Closing hides Sotto quietly to the system tray while voice notes and streaming AI summaries keep running, controlled globally with `Ctrl+Alt+S`, `Ctrl+Alt+M`, and `Ctrl+Alt+A`.
>
> Download installers & try the browser demo: [YOUR-VERCEL-URL]
> Source code (MIT): https://github.com/ZRayce/sotto
>
> *(Quick note: always confirm participant consent before transcribing calls, and remember OS display affinity covers compatible software captures only, not physical cameras or capture cards.)*
>
> What is the one feature you wish your current call-notes setup had?
>
> #RustLang #Tauri #OpenSource #LocalAI #Ollama #Groq #Productivity #SoftwareEngineering #DesktopApps

---

## 2. Short X / Threads / Bluesky Launch Post
*(Pair with `docs/assets/sotto-compare.png` or `docs/assets/sotto-features.png`)*

> Just shipped **Sotto v3.2**, an open-source floating call companion built with Rust, Tauri v2, and a 191.7 KB zero-bundler frontend.
>
> * Win32 capture exclusion (`WDA_EXCLUDEFROMCAPTURE`)
> * Filtered voice notes (Groq Whisper, offline `whisper.cpp`, Live Speech)
> * Grounded Local + Cloud AI (Ollama, Groq, Gemini, OpenRouter)
> * Zero call bots. MIT licensed.
>
> Download & live demo: [YOUR-VERCEL-URL]
> Repo: https://github.com/ZRayce/sotto

---

## 3. Instagram / LinkedIn 4-Slide Carousel Caption
*(Upload `marketing/carousel-01-hook.png` through `carousel-04-cta.png` in order)*

> Meet **Sotto v3.2**, a quiet, frosted-glass floating overlay built for live calls on Google Meet, Discord, Zoom, and Teams.
>
> Swipe through to see how it stays out of compatible screen shares, cuts out Whisper hallucinations, and runs grounded Local or Cloud AI without inviting a bot into your room.
>
> Free downloads & live browser demo: [YOUR-VERCEL-URL]
> Open source (MIT): github.com/ZRayce/sotto
>
> #Sotto #Tauri #RustLang #OpenSource #LocalAI #Ollama #Groq #RemoteWork #UIUX

---

## 4. Vertical Story / Reel Cover Copy
*(Upload `story-light-1080x1920.png` or `story-dark-1080x1920.png`)*

* **Link sticker text:** `Download Sotto v3.2`
* **Link URL:** `[YOUR-VERCEL-URL]`

---

## 5. Hacker News (`Show HN`) Draft

* **Title:** `Show HN: Sotto - Lightweight Rust/Tauri v2 call overlay (~192 KB UI, no bots)`
* **Body:**

> Built a small frosted-glass call overlay because I wanted notes, voice transcription, and grounded local/cloud AI beside calls on an 8 GB laptop without Electron or meeting bots. Frontend is raw HTML/CSS/JS (191.7 KB across `src/`, zero bundler), HTTP calls use native WebView `fetch` instead of `reqwest`/`tokio`, and Windows uses `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` + `WS_EX_TOOLWINDOW`.
>
> Download site & browser demo: [YOUR-VERCEL-URL]
> Source (MIT): https://github.com/ZRayce/sotto
>
> Happy to share tradeoffs: macOS `NSWindowSharingNone` inconsistency, why the overlay runs natively instead of in Docker, and how we filter Whisper silent-clip hallucinations.

---

## 6. Product Hunt Listing Copy

* **Tagline (<=60 chars):** `Lightweight, capture-aware call notes & grounded AI. No bots.`
* **Description:** `Sotto is a free, open-source floating glass companion built with Rust and Tauri v2 (191.7 KB raw UI). Jot timestamped notes, run filtered Whisper or live speech transcription, and switch mid-call between local Ollama and fast Groq Cloud AI without inviting a bot into your call or eating RAM with bundled Chromium.`
