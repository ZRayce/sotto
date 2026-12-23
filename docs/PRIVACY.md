# Sotto Privacy Policy (Summary & Repo Copy)

**Effective Date:** December 22, 2026

Full web version: `website/privacy.html` (served at `/privacy` on Vercel).

- **Desktop App:** Zero Sotto servers, zero accounts, zero telemetry. Notes, snippets, settings, PIN hash, and API keys reside strictly in local WebView `localStorage` on your device.
- **Local Engines (Ollama, LM Studio, `whisper.cpp`):** Traffic goes only to `127.0.0.1` / `localhost`. Never falls back silently to cloud.
- **Cloud Engines (Groq, Gemini, OpenRouter):** Requests go directly from your device to the provider you chose using your own API key.
- **Website:** Static site on Vercel (standard hosting logs apply). Visitor browser calls `api.github.com/repos/ZRayce/sotto/releases/latest` directly to list installers. No Google Analytics, ad pixels, or tracking cookies.
- **Contact:** [GitHub Security Advisories](https://github.com/ZRayce/sotto/security/advisories) or [GitHub Issues](https://github.com/ZRayce/sotto/issues).
