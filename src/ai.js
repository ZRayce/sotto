/* Sotto v3 AI Engine: Local + Cloud (Groq, Gemini, OpenRouter, Ollama, LM Studio)
 * Real streaming, AbortController stop, strict grounding prompts & hallucination verifier.
 */
(function () {
  // Verified presets (late 2026 endpoints)
  const PRESETS = {
    ollama: {
      name: "Local Ollama",
      kind: "local",
      format: "ollama",
      baseUrl: "http://127.0.0.1:11434",
      model: "qwen2.5:3b",
      suggestions: ["qwen2.5:3b", "llama3.2:3b", "gemma3:4b", "qwen3:4b"],
      needsKey: false,
      keyHint: "No key needed (local)"
    },
    lmstudio: {
      name: "LM Studio / llama.cpp",
      kind: "local",
      format: "openai",
      baseUrl: "http://127.0.0.1:1234/v1",
      model: "local-model",
      suggestions: ["local-model"],
      needsKey: false,
      keyHint: "Leave blank for local server"
    },
    groq: {
      name: "Groq Cloud",
      kind: "cloud",
      format: "openai",
      baseUrl: "https://api.groq.com/openai/v1",
      model: "openai/gpt-oss-20b",
      suggestions: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"],
      needsKey: true,
      keyHint: "gsk_... from console.groq.com/keys"
    },
    gemini: {
      name: "Google Gemini",
      kind: "cloud",
      format: "openai",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "",
      suggestions: [],
      needsKey: true,
      keyHint: "AIza... from Google AI Studio (click Test to list models)"
    },
    openrouter: {
      name: "OpenRouter",
      kind: "cloud",
      format: "openai",
      baseUrl: "https://openrouter.ai/api/v1",
      model: "openai/gpt-oss-20b",
      suggestions: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"],
      needsKey: true,
      keyHint: "sk-or-... from openrouter.ai"
    },
    custom: {
      name: "Custom OpenAI-Compatible",
      kind: "cloud",
      format: "openai",
      baseUrl: "https://",
      model: "",
      suggestions: [],
      needsKey: false,
      keyHint: "Optional Bearer token"
    }
  };

  const STYLE_PROMPTS = {
    concise: "Keep answers crisp, direct, and easy to scan during a live call. Plain text, no filler.",
    coach: "Act as a calm meeting coach. Suggest brief, natural wording the user can say out loud right now.",
    technical: "Act as a careful technical aide. Give direct diagnostic steps or verified code notes without padding."
  };

  function buildSystemPrompt(style, grounded, hasNotes) {
    const base = STYLE_PROMPTS[style] || STYLE_PROMPTS.concise;
    if (!grounded) {
      return `You are Sotto, a calm call companion. ${base} If unsure about a specific fact, say so honestly instead of guessing.`;
    }
    if (hasNotes) {
      return [
        "You are Sotto, a strictly accurate call companion.",
        base,
        "ACCURACY RULES (follow strictly):",
        "1. For any question about the call, notes, facts, decisions, names, dates, numbers, or action items, rely ONLY on text explicitly inside <<<NOTES>>> ... <<<END_NOTES>>>.",
        "2. Do NOT invent names, dates, deadlines, dollar amounts, URLs, quotes, or commitments not present in the notes.",
        '3. If a requested detail is absent from the notes, reply plainly: "Not mentioned in your notes."',
        "4. When asked to draft a reply or suggest questions, clearly keep suggestions distinct from quoted note facts.",
        "5. Do not output <think> tags or meta-commentary."
      ].join("\n");
    }
    return [
      "You are Sotto, a strictly accurate call companion.",
      base,
      "ACCURACY RULES:",
      "1. State only facts you are confident about. If a detail is uncertain, time-sensitive, or unverifiable, explicitly say you are not sure.",
      "2. Never fabricate citations, URLs, statistics, quotes, version numbers, or API names.",
      "3. Do not output <think> tags or filler."
    ].join("\n");
  }

  function cleanBaseUrl(url, format) {
    const fallback = format === "ollama" ? "http://127.0.0.1:11434" : "https://api.groq.com/openai/v1";
    const trimmed = (url || "").trim().replace(/\/+$/, "");
    if (!trimmed) return fallback;
    if (!/^https?:\/\//i.test(trimmed)) return `http://${trimmed}`;
    return trimmed;
  }

  function openaiEndpoint(base, suffix) {
    // Handles /v1, /openai/v1, /v1beta/openai cleanly without doubling /v1
    if (/\/(v1|v1beta\/openai|openai\/v1)$/i.test(base)) {
      return `${base}${suffix}`;
    }
    return `${base}/v1${suffix}`;
  }

  function stripThinking(text) {
    if (!text) return "";
    return text.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/^<think>[\s\S]*$/gi, "").trim();
  }

  function explainHttpError(status, bodyText, profile) {
    const snippet = (bodyText || "").slice(0, 140).replace(/\s+/g, " ").trim();
    if (status === 401 || status === 403) {
      return `Authentication failed (HTTP ${status}). Check the API key for ${profile.name}.`;
    }
    if (status === 404) {
      return `Endpoint or model not found (HTTP 404). Verify Base URL and Model ID ("${profile.model}").`;
    }
    if (status === 429) {
      return `Rate limit reached (HTTP 429) on ${profile.name}. Wait a few seconds or switch models.`;
    }
    return `HTTP ${status}${snippet ? `: ${snippet}` : ""}`;
  }

  async function detectModels(profile) {
    const base = cleanBaseUrl(profile.baseUrl, profile.format);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const t0 = performance.now();
    try {
      if (profile.format === "ollama") {
        const res = await fetch(`${base}/api/tags`, { signal: controller.signal });
        if (!res.ok) throw new Error(explainHttpError(res.status, await res.text().catch(() => ""), profile));
        const json = await res.json();
        const models = (json.models || []).map((m) => m.name).filter(Boolean);
        return { ok: true, models, latencyMs: Math.round(performance.now() - t0) };
      }
      const headers = {};
      if (profile.apiKey) headers["Authorization"] = `Bearer ${profile.apiKey.trim()}`;
      const res = await fetch(openaiEndpoint(base, "/models"), { headers, signal: controller.signal });
      if (!res.ok) throw new Error(explainHttpError(res.status, await res.text().catch(() => ""), profile));
      const json = await res.json();
      const models = (json.data || [])
        .map((m) => m.id)
        .filter((id) => id && !/whisper|orpheus|guard/i.test(id))
        .sort();
      return { ok: true, models, latencyMs: Math.round(performance.now() - t0) };
    } catch (err) {
      const msg = err.name === "AbortError"
        ? `Timed out contacting ${base}`
        : profile.format === "ollama"
        ? `Could not reach Ollama at ${base}. Is Ollama running?`
        : err.message;
      return { ok: false, models: [], error: msg, latencyMs: Math.round(performance.now() - t0) };
    } finally {
      clearTimeout(timer);
    }
  }

  function isGroqReasoningModel(base, model) {
    return /api\.groq\.com/i.test(base) && /(gpt-oss|qwen3\.8|muse-spark)/i.test(model || "");
  }

  async function streamRequest({ profile, settings, userPrompt, noteContext, tempOverride, signal, onToken }) {
    const base = cleanBaseUrl(profile.baseUrl, profile.format);
    const model = (profile.model || "").trim();
    if (!model) throw new Error(`Set a model ID for ${profile.name} in More -> AI Providers.`);
    if (profile.preset === "groq" && !profile.apiKey.trim()) {
      throw new Error("Add your Groq API key in More -> AI Providers (free at console.groq.com/keys).");
    }

    const hasNotes = Boolean(noteContext && noteContext.trim());
    const grounded = Boolean(settings.aiGrounded);
    const temperature = typeof tempOverride === "number"
      ? tempOverride
      : grounded
      ? Math.min(0.2, Number(settings.aiTemperature ?? 0.1))
      : Number(settings.aiTemperature ?? 0.4);

    const sysPrompt = buildSystemPrompt(settings.aiStyle, grounded, hasNotes);
    const userMsg = hasNotes
      ? `<<<NOTES>>>\n${noteContext.trim()}\n<<<END_NOTES>>>\n\nRequest: ${userPrompt.trim()}`
      : userPrompt.trim();

    const t0 = performance.now();

    if (profile.format === "ollama") {
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          model,
          stream: true,
          options: { temperature, repeat_penalty: 1.1 },
          messages: [
            { role: "system", content: sysPrompt },
            { role: "user", content: userMsg }
          ]
        })
      });
      if (!res.ok) throw new Error(explainHttpError(res.status, await res.text().catch(() => ""), profile));

      const reader = res.body && res.body.getReader ? res.body.getReader() : null;
      if (!reader) {
        const json = await res.json();
        const text = stripThinking(json?.message?.content || "");
        return { text, latencyMs: Math.round(performance.now() - t0) };
      }

      const decoder = new TextDecoder();
      let buf = "";
      let full = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const obj = JSON.parse(trimmed);
            const delta = obj?.message?.content || "";
            if (delta) {
              full += delta;
              if (onToken) onToken(stripThinking(full));
            }
          } catch (_) {}
        }
      }
      const text = stripThinking(full);
      if (!text) throw new Error("Empty reply from Ollama.");
      return { text, latencyMs: Math.round(performance.now() - t0) };
    }

    // OpenAI-compatible SSE streaming (Groq, Gemini, OpenRouter, LM Studio, llama.cpp)
    const headers = { "Content-Type": "application/json" };
    if (profile.apiKey && profile.apiKey.trim()) {
      headers["Authorization"] = `Bearer ${profile.apiKey.trim()}`;
    }

    const buildBody = (includeGroqExtras) => {
      const body = {
        model,
        stream: true,
        temperature,
        messages: [
          { role: "system", content: sysPrompt },
          { role: "user", content: userMsg }
        ]
      };
      if (includeGroqExtras) {
        body.reasoning_effort = profile.reasoningEffort || "low";
        body.reasoning_format = "hidden";
      }
      return body;
    };

    const url = openaiEndpoint(base, "/chat/completions");
    const wantExtras = isGroqReasoningModel(base, model);
    let res = await fetch(url, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify(buildBody(wantExtras))
    });

    // If an endpoint rejects optional reasoning params, retry cleanly without them.
    if (res.status === 400 && wantExtras) {
      res = await fetch(url, {
        method: "POST",
        headers,
        signal,
        body: JSON.stringify(buildBody(false))
      });
    }

    if (!res.ok) throw new Error(explainHttpError(res.status, await res.text().catch(() => ""), profile));

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    const reader = res.body && res.body.getReader ? res.body.getReader() : null;
    if (!reader || !contentType.includes("event-stream")) {
      const json = await res.json();
      const raw = json?.choices?.[0]?.message?.content || "";
      const text = stripThinking(raw);
      if (!text) throw new Error("Empty reply from endpoint.");
      if (onToken) onToken(text);
      return { text, latencyMs: Math.round(performance.now() - t0) };
    }

    const decoder = new TextDecoder();
    let buf = "";
    let full = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const obj = JSON.parse(payload);
          const delta = obj?.choices?.[0]?.delta?.content || "";
          if (delta) {
            full += delta;
            if (onToken) onToken(stripThinking(full));
          }
        } catch (_) {}
      }
    }
    const text = stripThinking(full);
    if (!text) throw new Error("Empty reply from endpoint.");
    return { text, latencyMs: Math.round(performance.now() - t0) };
  }

  // Zero-API client-side Grounding Verifier: flags numbers or long quotes absent from source notes
  function verifyGrounding(reply, noteContext) {
    if (!noteContext || !noteContext.trim() || !reply) return null;
    const norm = (s) => s.toLowerCase().replace(/,/g, "").replace(/\s+/g, " ");
    const hay = norm(noteContext);
    const warnings = [];

    // 1. Check multi-digit numbers / decimals / percentages / currencies (skip tiny list indices like 1, 2, 3)
    const numMatches = reply.match(/[$€£₹]?\d[\d,.]*%?/g) || [];
    const seen = new Set();
    for (const raw of numMatches) {
      const clean = raw.replace(/^[$€£₹]/, "").replace(/%$/, "").replace(/\.$/, "");
      if (seen.has(clean)) continue;
      seen.add(clean);
      // Skip bare single-digit numbers (bullet numbers) unless attached to currency or %
      const isShortBullet = /^\d$/.test(clean) && !/[$€£₹%]/.test(raw);
      if (isShortBullet) continue;
      if (!hay.includes(clean.replace(/,/g, ""))) {
        warnings.push(raw);
      }
      if (warnings.length >= 4) break;
    }

    // 2. Check quoted phrases >= 14 chars
    const quotes = reply.match(/"([^"]{14,80})"/g) || [];
    for (const q of quotes) {
      const inner = norm(q.slice(1, -1));
      if (!hay.includes(inner) && !inner.includes("not mentioned in your notes")) {
        warnings.push(`"${q.slice(1, 24)}…"`);
      }
      if (warnings.length >= 5) break;
    }

    return {
      ok: warnings.length === 0,
      unverified: warnings
    };
  }

  // Background queue (capped at 10 entries to prevent memory bloat)
  const jobs = [];
  const controllers = new Map();
  const listeners = new Set();

  function emit() {
    const running = jobs.filter((j) => j.status === "running").length;
    listeners.forEach((fn) => fn(jobs.slice(), running));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function enqueue({ profile, settings, userPrompt, noteContext, tempOverride, isSuggestionTask, onDone }) {
    const ctrl = new AbortController();
    const job = {
      id: `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      profileId: profile.id,
      profileName: profile.name,
      profileKind: profile.kind,
      model: profile.model,
      grounded: Boolean(settings.aiGrounded),
      temperature: typeof tempOverride === "number" ? tempOverride : (settings.aiGrounded ? Math.min(0.2, Number(settings.aiTemperature ?? 0.1)) : Number(settings.aiTemperature ?? 0.4)),
      prompt: userPrompt.trim(),
      noteSnapshot: noteContext || "",
      reply: "",
      error: "",
      latencyMs: 0,
      check: null,
      status: "running",
      createdAt: Date.now()
    };

    jobs.unshift(job);
    controllers.set(job.id, ctrl);
    if (jobs.length > 10) {
      const dropped = jobs.pop();
      if (dropped && controllers.has(dropped.id)) {
        try { controllers.get(dropped.id).abort(); } catch (_) {}
        controllers.delete(dropped.id);
      }
    }
    emit();

    let lastTokenPaint = 0;
    streamRequest({
      profile,
      settings,
      userPrompt,
      noteContext,
      tempOverride,
      signal: ctrl.signal,
      onToken(partial) {
        job.reply = partial;
        const now = performance.now();
        if (now - lastTokenPaint > 55) {
          lastTokenPaint = now;
          emit();
        }
      }
    })
      .then(({ text, latencyMs }) => {
        job.status = "done";
        job.reply = text;
        job.latencyMs = latencyMs;
        if (job.grounded && job.noteSnapshot && !isSuggestionTask) {
          job.check = verifyGrounding(text, job.noteSnapshot);
        }
        controllers.delete(job.id);
        emit();
        if (onDone) onDone(job);
      })
      .catch((err) => {
        controllers.delete(job.id);
        if (err.name === "AbortError") {
          job.status = job.reply ? "done" : "error";
          if (!job.reply) job.error = "Stopped.";
        } else {
          job.status = "error";
          job.error = err.message || "Request failed";
        }
        emit();
        if (onDone) onDone(job);
      });

    return job;
  }

  function stopJob(id) {
    const ctrl = controllers.get(id);
    if (ctrl) ctrl.abort();
  }

  function removeJob(id) {
    stopJob(id);
    const idx = jobs.findIndex((j) => j.id === id);
    if (idx >= 0) {
      jobs.splice(idx, 1);
      emit();
    }
  }

  window.SottoAI = {
    PRESETS,
    cleanBaseUrl,
    openaiEndpoint,
    detectModels,
    verifyGrounding,
    enqueue,
    stopJob,
    removeJob,
    subscribe
  };
})();
