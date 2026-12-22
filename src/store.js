/* Sotto v3 local persistence (auto-migrates v1/v2 notes, snippets, rooms & PIN) */
(function () {
  const V3_KEY = "sotto.state.v3";
  const V2_KEY = "sotto.state.v2";
  const V1_KEY = "sotto.state.v1";

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function defaultProfiles() {
    return [
      {
        id: "prof_ollama",
        name: "Local Ollama",
        kind: "local",
        preset: "ollama",
        format: "ollama",
        baseUrl: "http://127.0.0.1:11434",
        model: "qwen2.5:3b",
        apiKey: "",
        reasoningEffort: "low"
      },
      {
        id: "prof_groq",
        name: "Groq Cloud",
        kind: "cloud",
        preset: "groq",
        format: "openai",
        baseUrl: "https://api.groq.com/openai/v1",
        model: "openai/gpt-oss-20b",
        apiKey: "",
        reasoningEffort: "low"
      }
    ];
  }

  function defaultState() {
    const firstNoteId = "note_default";
    return {
      notes: [
        {
          id: firstNoteId,
          title: "Meeting Notes",
          content: "",
          updatedAt: Date.now()
        },
        {
          id: "note_prep",
          title: "Call Prep",
          content: "- Goal for this call:\n- Key question to ask:\n- Follow-up owner:",
          updatedAt: Date.now()
        }
      ],
      activeNoteId: firstNoteId,
      snippets: [
        {
          id: "snip_intro",
          title: "Quick standup",
          tag: "Standup",
          body: "Yesterday I wrapped up the core fix. Today I am testing edge cases. No blockers."
        },
        {
          id: "snip_hold",
          title: "Buy thinking time",
          tag: "Call",
          body: "Good question. Let me double-check that detail after the call so I give you an exact answer."
        },
        {
          id: "snip_wrap",
          title: "Meeting wrap-up",
          tag: "Follow-up",
          body: "Thanks for your time. I will send a quick summary with next steps shortly after we wrap."
        }
      ],
      rooms: [
        { id: "room_meet", name: "Instant Google Meet", url: "https://meet.google.com/new", platform: "Google Meet" },
        { id: "room_discord", name: "Discord App", url: "discord://app", platform: "Discord" }
      ],
      aiProfiles: defaultProfiles(),
      activeProfileId: "prof_ollama",
      aiSetupDismissed: false,
      settings: {
        theme: "auto",
        opacity: 74,
        blur: 24,
        anim: "spring",
        panelSize: "standard",
        edgeSnap: true,
        sfxEnabled: true,
        sfxVolume: 0.55,
        shieldEnabled: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        hideAltTab: true,
        runInBackground: true,
        // Grounding & accuracy defaults
        aiGrounded: true,
        aiTemperature: 0.1,
        aiStyle: "concise",
        // Voice listening & anti-hallucination defaults
        voiceEngine: "webspeech",
        voiceLang: "en-US",
        voiceDeviceId: "",
        voiceVocabulary: "",
        voiceFilterStrict: true,
        voiceTimestamps: true,
        groqWhisperModel: "whisper-large-v3-turbo",
        groqWhisperKey: "",
        whisperUrl: "http://127.0.0.1:8080/inference",
        whisperChunkSec: 6,
        backdropIndex: 0
      },
      position: { left: null, top: 24, right: 24 },
      pinHash: null,
      pinSalt: null
    };
  }

  function migrateFromLegacy(parsed, base) {
    const profiles = defaultProfiles();
    if (parsed.settings) {
      if (parsed.settings.aiProvider === "ollama") {
        profiles[0].baseUrl = parsed.settings.aiBaseUrl || profiles[0].baseUrl;
        profiles[0].model = parsed.settings.aiModel || profiles[0].model;
      } else if (parsed.settings.aiProvider === "openai" && parsed.settings.aiBaseUrl) {
        const isGroq = parsed.settings.aiBaseUrl.includes("groq.com");
        if (isGroq) {
          profiles[1].baseUrl = parsed.settings.aiBaseUrl;
          profiles[1].model = parsed.settings.aiModel || profiles[1].model;
          profiles[1].apiKey = parsed.settings.aiApiKey || "";
        } else {
          profiles.push({
            id: uid("prof"),
            name: "Custom Endpoint",
            kind: parsed.settings.aiBaseUrl.includes("127.0.0.1") || parsed.settings.aiBaseUrl.includes("localhost") ? "local" : "cloud",
            preset: "custom",
            format: "openai",
            baseUrl: parsed.settings.aiBaseUrl,
            model: parsed.settings.aiModel || "default",
            apiKey: parsed.settings.aiApiKey || "",
            reasoningEffort: "low"
          });
        }
      }
    }
    return {
      ...base,
      ...parsed,
      aiProfiles: profiles,
      activeProfileId: profiles[0].id,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      position: { ...base.position, ...(parsed.position || {}) },
      notes: Array.isArray(parsed.notes) && parsed.notes.length ? parsed.notes : base.notes,
      snippets: Array.isArray(parsed.snippets) ? parsed.snippets : base.snippets,
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length ? parsed.rooms : base.rooms
    };
  }

  function load() {
    const base = defaultState();
    try {
      const rawV3 = localStorage.getItem(V3_KEY);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        const profiles = Array.isArray(parsed.aiProfiles) && parsed.aiProfiles.length
          ? parsed.aiProfiles
          : defaultProfiles();
        const activeId = profiles.some((p) => p.id === parsed.activeProfileId)
          ? parsed.activeProfileId
          : profiles[0].id;
        return {
          ...base,
          ...parsed,
          aiProfiles: profiles,
          activeProfileId: activeId,
          settings: { ...base.settings, ...(parsed.settings || {}) },
          position: { ...base.position, ...(parsed.position || {}) },
          notes: Array.isArray(parsed.notes) && parsed.notes.length ? parsed.notes : base.notes,
          snippets: Array.isArray(parsed.snippets) ? parsed.snippets : base.snippets,
          rooms: Array.isArray(parsed.rooms) && parsed.rooms.length ? parsed.rooms : base.rooms
        };
      }
      const legacyRaw = localStorage.getItem(V2_KEY) || localStorage.getItem(V1_KEY);
      if (!legacyRaw) return base;
      const migrated = migrateFromLegacy(JSON.parse(legacyRaw), base);
      save(migrated);
      return migrated;
    } catch (_) {
      return base;
    }
  }

  function save(state) {
    try {
      localStorage.setItem(V3_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  async function hashPin(pin, saltHex) {
    const data = new TextEncoder().encode(`${saltHex}:${pin}`);
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (const byte of data) {
      h ^= byte;
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function generateSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return Math.random().toString(16).slice(2) + Date.now().toString(16);
  }

  window.SottoStore = { uid, defaultProfiles, defaultState, load, save, hashPin, generateSalt };
})();
