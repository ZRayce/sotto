/* Sotto v3.2.0 - Main UI Controller (Zero-bloat vanilla JS) */
(function () {
  const isTauri = Boolean(window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.window);
  const tauriCore = isTauri ? window.__TAURI__.core : null;
  const tauriWindow = isTauri ? window.__TAURI__.window.getCurrentWindow() : null;
  const tauriEvent = isTauri ? window.__TAURI__.event : null;

  const PILL_SIZE = { width: 236, height: 68 };
  const PANEL_SIZES = {
    compact: { label: "S", width: 356, height: 486 },
    standard: { label: "M", width: 410, height: 560 },
    wide: { label: "L", width: 472, height: 632 }
  };
  const SIZE_ORDER = ["compact", "standard", "wide"];
  const BACKDROPS = ["", "backdrop-dark", "backdrop-warm"];
  const TAB_ORDER = ["notes", "call", "ai", "settings"];

  const state = window.SottoStore.load();
  let isExpanded = false;
  let activeTab = "notes";
  let unreadAi = false;
  let currentAiRunning = 0;
  let editingSnippetId = null;
  let toastTimer = null;
  let undoCallback = null;
  let saveDebounce = null;
  let timerInterval = null;
  let timerRunning = false;
  let timerSeconds = 0;
  let clickThroughActive = false;
  let shieldStatus = {
    supported: false,
    enabled: false,
    mode: isTauri ? "UNKNOWN" : "PREVIEW",
    detail: isTauri ? "Checking OS affinity…" : "Preview mode (capture shield activates inside native Tauri app)."
  };

  const $ = (id) => document.getElementById(id);
  const pill = $("sottoPill");
  const pillLabel = $("pillLabel");
  const pillMicWave = $("pillMicWave");
  const pillAiDot = $("pillAiDot");
  const pillTimer = $("pillTimer");
  const panel = $("sottoPanel");
  const panelHeader = $("panelHeader");
  const tabThumb = $("tabThumb");
  const aiTabBadge = $("aiTabBadge");
  const dockLeft = $("dockGuideLeft");
  const dockRight = $("dockGuideRight");

  const pillStatusDot = $("pillStatusDot");
  const headerStatusDot = $("headerStatusDot");
  const headerShieldLabel = $("headerShieldLabel");
  const shieldDetailText = $("shieldDetailText");
  const headerTimerText = $("headerTimerText");
  const timerToggleBtn = $("timerToggleBtn");

  const noteSelect = $("noteSelect");
  const noteTextarea = $("noteTextarea");
  const noteStats = $("noteStats");
  const saveStateLabel = $("saveStateLabel");
  const noteMenuBtn = $("noteMenuBtn");
  const noteMenu = $("noteMenu");
  const renameRow = $("renameRow");
  const renameInput = $("renameInput");

  const listenToggleBtn = $("listenToggleBtn");
  const listenBtnText = $("listenBtnText");
  const voiceBar = $("voiceBar");
  const vadDot = $("vadDot");
  const voiceLevelBars = Array.from($("voiceLevelBars").querySelectorAll("i"));
  const voiceEngineTag = $("voiceEngineTag");
  const voiceSkipTag = $("voiceSkipTag");
  const voiceInterimText = $("voiceInterimText");

  const snippetsDrawer = $("snippetsDrawer");
  const snippetSearch = $("snippetSearch");
  const snippetEditor = $("snippetEditor");
  const snippetTitleInput = $("snippetTitleInput");
  const snippetTagInput = $("snippetTagInput");
  const snippetBodyInput = $("snippetBodyInput");
  const snippetList = $("snippetList");

  const callUrlInput = $("callUrlInput");
  const callPlatformPill = $("callPlatformPill");
  const savedRoomsList = $("savedRoomsList");

  const aiOnboardingCard = $("aiOnboardingCard");
  const aiQuickProfileSelect = $("aiQuickProfileSelect");
  const aiProfileDot = $("aiProfileDot");
  const groundToggleBtn = $("groundToggleBtn");
  const groundToggleLabel = $("groundToggleLabel");
  const aiPromptInput = $("aiPromptInput");
  const aiIncludeNote = $("aiIncludeNote");
  const aiQueuePill = $("aiQueuePill");
  const aiJobsList = $("aiJobsList");

  const settingsProfileList = $("settingsProfileList");
  const profNameInput = $("profNameInput");
  const profFormatSelect = $("profFormatSelect");
  const profUrlInput = $("profUrlInput");
  const profKeyInput = $("profKeyInput");
  const profModelInput = $("profModelInput");
  const profModelList = $("profModelList");
  const profReasonSelect = $("profReasonSelect");
  const profileTestStatus = $("profileTestStatus");

  const privacyOverlay = $("privacyOverlay");
  const privacySub = $("privacySub");
  const pinUnlockInput = $("pinUnlockInput");
  const pinUnlockErr = $("pinUnlockErr");

  const toast = $("toast");
  const toastText = $("toastText");
  const toastUndoBtn = $("toastUndoBtn");

  document.body.classList.add(isTauri ? "is-tauri" : "is-preview");

  function persist() {
    const ok = window.SottoStore.save(state);
    saveStateLabel.textContent = ok ? "Saved" : "No storage";
  }

  function showToast(msg, onUndo) {
    toastText.textContent = msg;
    undoCallback = typeof onUndo === "function" ? onUndo : null;
    toastUndoBtn.classList.toggle("hidden", !undoCallback);
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
      undoCallback = null;
    }, undoCallback ? 5000 : 2500);
  }

  toastUndoBtn.addEventListener("click", () => {
    if (undoCallback) { undoCallback(); undoCallback = null; toast.classList.add("hidden"); }
  });

  async function copyText(text, label) {
    if (!text) return showToast("Nothing to copy");
    try {
      await navigator.clipboard.writeText(text);
      window.SottoAudio.copy();
      showToast(label || "Copied");
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); window.SottoAudio.copy(); showToast(label || "Copied"); }
      catch (__) { showToast("Clipboard blocked"); }
      ta.remove();
    }
  }

  // -------------------------------------------------------------------------
  // Active AI Profile Helpers
  // -------------------------------------------------------------------------
  function getActiveProfile() {
    let p = state.aiProfiles.find((x) => x.id === state.activeProfileId);
    if (!p) {
      p = state.aiProfiles[0];
      state.activeProfileId = p.id;
    }
    return p;
  }

  function getEffectiveGroqKey() {
    const override = (state.settings.groqWhisperKey || "").trim();
    if (override) return override;
    const groqProf = state.aiProfiles.find((p) => p.preset === "groq" || /api\.groq\.com/i.test(p.baseUrl || ""));
    return groqProf ? (groqProf.apiKey || "").trim() : "";
  }

  function renderProfileUI() {
    const active = getActiveProfile();

    // Quick dropdown inside AI tab
    aiQuickProfileSelect.innerHTML = "";
    state.aiProfiles.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      const missingKey = (p.preset === "groq" || p.preset === "gemini" || p.preset === "openrouter") && !(p.apiKey || "").trim();
      opt.textContent = `${p.name}${p.model ? ` (${p.model.split("/").pop()})` : ""}${missingKey ? " • key needed" : ""}`;
      aiQuickProfileSelect.appendChild(opt);
    });
    aiQuickProfileSelect.value = active.id;

    const needsKey = (active.preset === "groq" || active.preset === "gemini" || active.preset === "openrouter") && !(active.apiKey || "").trim();
    aiProfileDot.classList.toggle("cloud", active.kind === "cloud" && !needsKey);
    aiProfileDot.classList.toggle("warn", needsKey);

    // Show onboarding card until dismissed
    aiOnboardingCard.classList.toggle("hidden", Boolean(state.aiSetupDismissed));

    // Settings profile list
    settingsProfileList.innerHTML = "";
    state.aiProfiles.forEach((p) => {
      const row = document.createElement("div");
      row.className = `prof-row ${p.id === active.id ? "active" : ""}`;
      const left = document.createElement("div");
      left.className = "prof-row-left";
      const dot = document.createElement("span");
      dot.className = `prof-row-dot ${p.kind === "cloud" ? "cloud" : ""}`;
      const nm = document.createElement("span");
      nm.className = "prof-row-name";
      nm.textContent = p.name;
      left.append(dot, nm);
      const tag = document.createElement("span");
      tag.className = "prof-row-tag";
      tag.textContent = p.kind === "cloud" ? "Cloud" : "Local";
      row.append(left, tag);
      row.addEventListener("click", () => {
        state.activeProfileId = p.id;
        profileTestStatus.classList.add("hidden");
        persist();
        renderProfileUI();
        window.SottoAudio.tab();
      });
      settingsProfileList.appendChild(row);
    });

    // Editor inputs reflect active profile
    $("editProfileHeading").textContent = `Edit: ${active.name}`;
    profNameInput.value = active.name || "";
    profFormatSelect.value = active.format || "openai";
    profUrlInput.value = active.baseUrl || "";
    profKeyInput.value = active.apiKey || "";
    profModelInput.value = active.model || "";
    profReasonSelect.value = active.reasoningEffort || "low";
    $("deleteProfileBtn").classList.toggle("hidden", state.aiProfiles.length <= 1);

    // Populate model suggestions from preset
    const preset = window.SottoAI.PRESETS[active.preset];
    if (preset && preset.suggestions) {
      profModelList.innerHTML = "";
      preset.suggestions.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m;
        profModelList.appendChild(opt);
      });
      profKeyInput.placeholder = preset.keyHint || "Optional API key";
    }
  }

  function updateGroundButton() {
    const on = Boolean(state.settings.aiGrounded);
    groundToggleBtn.classList.toggle("active", on);
    groundToggleLabel.textContent = on ? "Grounded" : "Open";
    groundToggleBtn.title = on
      ? "Strict Grounded Mode ON: low temperature + only note facts + unverified figure check"
      : "Open Mode: broader answers (still avoids fabricating specifics)";
  }

  // -------------------------------------------------------------------------
  // Appearance & Live Pill Sync
  // -------------------------------------------------------------------------
  function getPanelDim() {
    return PANEL_SIZES[state.settings.panelSize] || PANEL_SIZES.standard;
  }

  function syncPillLiveState(aiRunningCount) {
    const listening = window.SottoVoice.isActive();
    pill.classList.toggle("is-listening", listening);
    pill.classList.toggle("is-ai-busy", !listening && aiRunningCount > 0);
    pillMicWave.classList.toggle("hidden", !listening);
    pillAiDot.classList.toggle("hidden", !unreadAi);
    aiTabBadge.classList.toggle("hidden", !unreadAi);
    if (listening) pillLabel.textContent = "Listening";
    else if (aiRunningCount > 0) pillLabel.textContent = "Thinking…";
    else pillLabel.textContent = "Sotto";
  }

  function applyAppearance() {
    const s = state.settings;
    if (s.theme === "light" || s.theme === "dark") document.documentElement.setAttribute("data-theme", s.theme);
    else document.documentElement.removeAttribute("data-theme");

    document.documentElement.style.setProperty("--sotto-opacity", (s.opacity / 100).toFixed(2));
    document.documentElement.style.setProperty("--sotto-blur", `${s.blur}px`);

    document.body.classList.remove("anim-spring", "anim-glide", "anim-fade", "anim-instant");
    document.body.classList.add(`anim-${s.anim || "spring"}`);

    window.SottoAudio.configure({ enabled: s.sfxEnabled, volume: s.sfxVolume });

    BACKDROPS.forEach((cls) => cls && document.body.classList.remove(cls));
    const bIdx = (s.backdropIndex || 0) % BACKDROPS.length;
    if (!isTauri && BACKDROPS[bIdx]) document.body.classList.add(BACKDROPS[bIdx]);

    const dim = getPanelDim();
    $("panelSizeLabel").textContent = dim.label;
    if (!isTauri) {
      panel.style.width = `${dim.width}px`;
      panel.style.height = `${dim.height}px`;
    }

    $("opacitySlider").value = s.opacity;
    $("opacityVal").textContent = `${s.opacity}%`;
    $("blurSlider").value = s.blur;
    $("blurVal").textContent = `${s.blur}px`;
    $("animSelect").value = s.anim;
    $("toggleEdgeSnap").checked = s.edgeSnap;
    $("toggleSfx").checked = s.sfxEnabled;
    const pct = Math.round(s.sfxVolume * 100);
    $("sfxVolSlider").value = pct;
    $("sfxVolVal").textContent = `${pct}%`;
    $("toggleAlwaysOnTop").checked = s.alwaysOnTop;
    $("toggleSkipTaskbar").checked = s.skipTaskbar;
    $("toggleHideAltTab").checked = s.hideAltTab;
    $("toggleRunBg").checked = s.runInBackground;

    $("aiTempSelect").value = String(s.aiTemperature);
    $("aiStyleSelect").value = s.aiStyle;
    updateGroundButton();

    $("voiceEngineSelect").value = s.voiceEngine;
    $("groqWhisperModelSelect").value = s.groqWhisperModel;
    $("groqWhisperKeyInput").value = s.groqWhisperKey || "";
    $("whisperUrlInput").value = s.whisperUrl;
    $("whisperChunkSlider").value = s.whisperChunkSec;
    $("whisperChunkVal").textContent = `${s.whisperChunkSec}s`;
    $("voiceLangInput").value = s.voiceLang;
    $("voiceVocabInput").value = s.voiceVocabulary || "";
    $("toggleVoiceStrict").checked = Boolean(s.voiceFilterStrict);
    $("toggleVoiceTimestamps").checked = Boolean(s.voiceTimestamps);
    $("groqWhisperRow").classList.toggle("hidden", s.voiceEngine !== "groq_whisper");
    $("whisperUrlRow").classList.toggle("hidden", s.voiceEngine !== "whisper");
    $("whisperChunkRow").classList.toggle("hidden", s.voiceEngine === "webspeech");

    document.querySelectorAll("#themeSegmented button").forEach((b) => b.classList.toggle("active", b.dataset.theme === s.theme));
    document.querySelectorAll("#sizeSegmented button").forEach((b) => b.classList.toggle("active", b.dataset.size === s.panelSize));

    const hasPin = Boolean(state.pinHash);
    $("pinStatusLabel").textContent = hasPin ? "PIN lock enabled" : "No PIN set";
    $("pinClearBtn").classList.toggle("hidden", !hasPin);
    renderProfileUI();
  }

  function updateShieldIndicators() {
    [pillStatusDot, headerStatusDot].forEach((d) => d.classList.remove("paused", "preview", "ct"));
    if (clickThroughActive) {
      [pillStatusDot, headerStatusDot].forEach((d) => d.classList.add("ct"));
      headerShieldLabel.textContent = "Click-Through (Ctrl+Alt+X)";
      shieldDetailText.textContent = shieldStatus.detail;
      return;
    }
    if (!isTauri) {
      [pillStatusDot, headerStatusDot].forEach((d) => d.classList.add("preview"));
      headerShieldLabel.textContent = "Preview Mode";
      shieldDetailText.textContent = "Native capture exclusion activates inside Tauri desktop app.";
      return;
    }
    if (shieldStatus.enabled) {
      headerShieldLabel.textContent = shieldStatus.mode === "WDA_MONITOR" ? "Shield Fallback" : "Hidden from share";
    } else if (!shieldStatus.supported) {
      [pillStatusDot, headerStatusDot].forEach((d) => d.classList.add("paused"));
      headerShieldLabel.textContent = "OS Unsupported";
    } else {
      [pillStatusDot, headerStatusDot].forEach((d) => d.classList.add("paused"));
      headerShieldLabel.textContent = "Visible in share";
    }
    shieldDetailText.textContent = shieldStatus.detail;
    $("toggleShield").checked = Boolean(shieldStatus.enabled);
  }

  async function refreshShieldStatus() {
    if (!isTauri) return updateShieldIndicators();
    try {
      shieldStatus = await tauriCore.invoke("get_capture_protection_status");
      state.settings.shieldEnabled = Boolean(shieldStatus.enabled);
      updateShieldIndicators();
    } catch (err) {
      shieldDetailText.textContent = `Status error: ${err}`;
    }
  }

  // -------------------------------------------------------------------------
  // Expand / Collapse / Panel Sizing
  // -------------------------------------------------------------------------
  function positionPreviewPanelNearPill() {
    if (isTauri) return;
    const dim = getPanelDim();
    const pr = pill.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const pw = Math.min(dim.width, vw - 20), ph = Math.min(dim.height, vh - 20);
    const openLeft = pr.left + pr.width / 2 > vw / 2;
    const openUp = pr.top + pr.height / 2 > vh / 2;
    panel.style.left = `${Math.max(10, Math.min(vw - pw - 10, openLeft ? pr.right - pw : pr.left))}px`;
    panel.style.top = `${Math.max(10, Math.min(vh - ph - 10, openUp ? pr.bottom - ph : pr.top))}px`;
    panel.style.right = "auto";
    panel.style.transformOrigin = `${openLeft ? "right" : "left"} ${openUp ? "bottom" : "top"}`;
  }

  async function setPanelSizePreset(sizeKey) {
    state.settings.panelSize = PANEL_SIZES[sizeKey] ? sizeKey : "standard";
    persist();
    applyAppearance();
    const dim = getPanelDim();
    if (isExpanded) {
      if (isTauri) {
        await tauriCore.invoke("set_window_mode", { expanded: true, width: dim.width, height: dim.height }).catch(() => {});
      } else {
        positionPreviewPanelNearPill();
      }
    }
    window.SottoAudio.tab();
  }

  $("panelSizeBtn").addEventListener("click", () => {
    const idx = (SIZE_ORDER.indexOf(state.settings.panelSize) + 1) % SIZE_ORDER.length;
    setPanelSizePreset(SIZE_ORDER[idx]);
  });

  async function setExpanded(next, targetTab) {
    if (targetTab) switchTab(targetTab, true);
    if (next === isExpanded) return;
    isExpanded = next;
    const dim = getPanelDim();

    if (isExpanded) {
      window.SottoAudio.open();
      if (isTauri) {
        await tauriCore.invoke("set_window_mode", { expanded: true, width: dim.width, height: dim.height }).catch(() => {});
      } else {
        positionPreviewPanelNearPill();
      }
      pill.classList.add("is-hidden");
      panel.classList.add("active");
      panel.setAttribute("aria-hidden", "false");
      if (activeTab === "ai") { unreadAi = false; syncPillLiveState(currentAiRunning); }
      else if (activeTab === "notes" && privacyOverlay.classList.contains("hidden")) {
        setTimeout(() => noteTextarea.focus({ preventScroll: true }), 80);
      }
    } else {
      window.SottoAudio.close();
      noteMenu.classList.add("hidden");
      panel.classList.remove("active");
      panel.setAttribute("aria-hidden", "true");
      if (isTauri) {
        setTimeout(async () => {
          if (!isExpanded) {
            await tauriCore.invoke("set_window_mode", { expanded: false, width: PILL_SIZE.width, height: PILL_SIZE.height }).catch(() => {});
            pill.classList.remove("is-hidden");
          }
        }, state.settings.anim === "instant" ? 0 : 165);
      } else {
        pill.classList.remove("is-hidden");
      }
    }
  }

  // -------------------------------------------------------------------------
  // Dragging (Spring Lift, Velocity Tilt & Magnetic Edge Dock Guides)
  // -------------------------------------------------------------------------
  function bindPreviewPosition() {
    if (isTauri) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    if (state.position.left !== null && Number.isFinite(state.position.left)) {
      pill.style.left = `${Math.max(10, Math.min(vw - 160, state.position.left))}px`;
      pill.style.top = `${Math.max(10, Math.min(vh - 56, state.position.top || 24))}px`;
      pill.style.right = "auto";
    } else {
      pill.style.right = `${state.position.right ?? 24}px`;
      pill.style.top = `${state.position.top ?? 24}px`;
      pill.style.left = "auto";
    }
  }

  function setupPillDrag() {
    let down = false, moved = false, startX = 0, startY = 0, initLeft = 0, initTop = 0, lastX = 0, lastT = 0, tilt = 0;

    pill.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      down = true; moved = false;
      startX = lastX = e.clientX; startY = e.clientY; lastT = performance.now(); tilt = 0;
      const r = pill.getBoundingClientRect();
      initLeft = r.left; initTop = r.top;
      pill.classList.remove("snapping");
      if (!isTauri) pill.setPointerCapture(e.pointerId);
    });

    pill.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 4) {
        moved = true;
        pill.classList.add("dragging");
        if (isTauri && tauriWindow) {
          down = false; pill.classList.remove("dragging");
          tauriWindow.startDragging().catch(() => {});
          return;
        }
      }
      if (moved && !isTauri) {
        const now = performance.now(), dt = Math.max(8, now - lastT);
        const vx = (e.clientX - lastX) / dt; lastX = e.clientX; lastT = now;
        tilt += (Math.max(-7, Math.min(7, vx * 7.5)) - tilt) * 0.35;
        const r = pill.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
        const left = Math.max(8, Math.min(vw - r.width - 8, initLeft + dx));
        const top = Math.max(8, Math.min(vh - r.height - 8, initTop + dy));
        pill.style.left = `${left}px`; pill.style.top = `${top}px`; pill.style.right = "auto";
        pill.style.transform = `scale(1.06) rotate(${tilt.toFixed(2)}deg)`;
        if (state.settings.edgeSnap) {
          dockLeft.classList.toggle("visible", left < 72);
          dockRight.classList.toggle("visible", vw - (left + r.width) < 72);
        }
      }
    });

    const end = (e) => {
      if (!down) return;
      down = false;
      pill.classList.remove("dragging");
      dockLeft.classList.remove("visible"); dockRight.classList.remove("visible");
      pill.style.transform = "";
      if (!isTauri) { try { pill.releasePointerCapture(e.pointerId); } catch (_) {} }
      if (moved && !isTauri) {
        const r = pill.getBoundingClientRect();
        let finalLeft = r.left, snapped = false;
        if (state.settings.edgeSnap) {
          if (r.left < 72) { finalLeft = 14; snapped = true; }
          else if (window.innerWidth - r.right < 72) { finalLeft = window.innerWidth - r.width - 14; snapped = true; }
        }
        if (snapped) { pill.classList.add("snapping"); pill.style.left = `${finalLeft}px`; window.SottoAudio.dragSnap(); }
        state.position = { left: finalLeft, top: r.top, right: null };
        persist();
      } else if (!moved) {
        setExpanded(true, unreadAi ? "ai" : null);
      }
    };
    pill.addEventListener("pointerup", end);
    pill.addEventListener("pointercancel", end);
    pill.addEventListener("dblclick", () => {
      if (isTauri) tauriCore.invoke("reset_window_position").catch(() => {});
      else { pill.classList.add("snapping"); pill.style.left = "auto"; pill.style.right = "24px"; pill.style.top = "24px"; state.position = { left: null, top: 24, right: 24 }; persist(); }
      window.SottoAudio.dragSnap();
    });
    pill.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpanded(true); } });
  }

  function setupPanelHeaderDrag() {
    let down = false, startX = 0, startY = 0, initLeft = 0, initTop = 0, lastX = 0, lastT = 0, tilt = 0;
    panelHeader.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".no-drag") || e.button !== 0) return;
      if (isTauri && tauriWindow) { tauriWindow.startDragging().catch(() => {}); return; }
      down = true; startX = lastX = e.clientX; startY = e.clientY; lastT = performance.now(); tilt = 0;
      const r = panel.getBoundingClientRect(); initLeft = r.left; initTop = r.top;
      panel.classList.add("dragging"); panelHeader.setPointerCapture(e.pointerId);
    });
    panelHeader.addEventListener("pointermove", (e) => {
      if (!down || isTauri) return;
      const now = performance.now(), dt = Math.max(8, now - lastT);
      const vx = (e.clientX - lastX) / dt; lastX = e.clientX; lastT = now;
      tilt += (Math.max(-2.0, Math.min(2.0, vx * 2.0)) - tilt) * 0.25;
      const r = panel.getBoundingClientRect();
      panel.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, initLeft + (e.clientX - startX)))}px`;
      panel.style.top = `${Math.max(8, Math.min(window.innerHeight - r.height - 8, initTop + (e.clientY - startY)))}px`;
      panel.style.right = "auto";
      panel.style.transform = `scale(1.01) rotate(${tilt.toFixed(2)}deg)`;
    });
    const stop = (e) => {
      if (!down) return; down = false;
      panel.classList.remove("dragging"); panel.style.transform = "";
      try { panelHeader.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    panelHeader.addEventListener("pointerup", stop);
    panelHeader.addEventListener("pointercancel", stop);
  }

  // -------------------------------------------------------------------------
  // Tabs
  // -------------------------------------------------------------------------
  function switchTab(tab, silent) {
    const idx = TAB_ORDER.indexOf(tab);
    if (idx < 0) return;
    if (!silent && activeTab !== tab) window.SottoAudio.tab();
    activeTab = tab;
    tabThumb.style.transform = `translateX(${idx * 100}%)`;
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    const map = { notes: "viewNotes", call: "viewCall", ai: "viewAi", settings: "viewSettings" };
    document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
    $(map[tab]).classList.add("active");
    if (tab === "ai") { unreadAi = false; syncPillLiveState(currentAiRunning); }
    if (tab === "call") renderSavedRooms();
    if (tab === "notes" && isExpanded && privacyOverlay.classList.contains("hidden")) noteTextarea.focus({ preventScroll: true });
  }
  document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  // -------------------------------------------------------------------------
  // Timer
  // -------------------------------------------------------------------------
  function formatTime(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  function renderTimer() {
    const txt = formatTime(timerSeconds);
    headerTimerText.textContent = txt;
    pillTimer.textContent = txt;
    pillTimer.classList.toggle("hidden", !timerRunning && timerSeconds === 0);
    timerToggleBtn.classList.toggle("running", timerRunning);
  }
  function startTimer() {
    if (timerRunning) return;
    timerRunning = true;
    timerInterval = setInterval(() => { timerSeconds += 1; renderTimer(); }, 1000);
    renderTimer();
  }
  timerToggleBtn.addEventListener("click", () => {
    if (timerRunning) { timerRunning = false; clearInterval(timerInterval); renderTimer(); }
    else startTimer();
    window.SottoAudio.toggle(timerRunning);
  });

  // -------------------------------------------------------------------------
  // Notes & Voice Listening
  // -------------------------------------------------------------------------
  function getActiveNote() {
    let n = state.notes.find((x) => x.id === state.activeNoteId);
    if (!n) { n = state.notes[0]; state.activeNoteId = n.id; }
    return n;
  }
  function renderNoteStats() {
    const t = noteTextarea.value.trim();
    const w = t ? t.split(/\s+/).length : 0;
    noteStats.textContent = `${w} ${w === 1 ? "word" : "words"}`;
  }
  function renderNotesUI() {
    noteSelect.innerHTML = "";
    state.notes.forEach((n) => {
      const opt = document.createElement("option"); opt.value = n.id; opt.textContent = n.title;
      noteSelect.appendChild(opt);
    });
    const active = getActiveNote();
    noteSelect.value = active.id;
    noteTextarea.value = active.content;
    renderNoteStats();
  }
  noteSelect.addEventListener("change", () => {
    state.activeNoteId = noteSelect.value; renameRow.classList.add("hidden");
    renderNotesUI(); persist(); window.SottoAudio.tab();
  });
  noteTextarea.addEventListener("input", () => {
    const active = getActiveNote();
    active.content = noteTextarea.value; active.updatedAt = Date.now();
    renderNoteStats(); saveStateLabel.textContent = "Saving…";
    clearTimeout(saveDebounce); saveDebounce = setTimeout(persist, 260);
  });

  noteMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const closed = noteMenu.classList.toggle("hidden");
    noteMenuBtn.setAttribute("aria-expanded", String(!closed));
  });
  window.addEventListener("click", (e) => {
    if (!noteMenu.contains(e.target) && e.target !== noteMenuBtn) {
      noteMenu.classList.add("hidden"); noteMenuBtn.setAttribute("aria-expanded", "false");
    }
  });
  noteMenu.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => noteMenu.classList.add("hidden")));

  $("newNoteBtn").addEventListener("click", () => {
    const id = window.SottoStore.uid("note");
    state.notes.push({ id, title: `Note ${state.notes.length + 1}`, content: "", updatedAt: Date.now() });
    state.activeNoteId = id; renderNotesUI(); persist(); noteTextarea.focus(); showToast("New note created");
  });
  $("renameNoteBtn").addEventListener("click", () => { renameInput.value = getActiveNote().title; renameRow.classList.remove("hidden"); renameInput.focus(); renameInput.select(); });
  const commitRename = () => {
    const v = renameInput.value.trim();
    if (v) { getActiveNote().title = v; persist(); renderNotesUI(); showToast("Note renamed"); }
    renameRow.classList.add("hidden");
  };
  $("renameSaveBtn").addEventListener("click", commitRename);
  $("renameCancelBtn").addEventListener("click", () => renameRow.classList.add("hidden"));
  renameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") renameRow.classList.add("hidden"); });

  function insertAtCursor(str) {
    const s = noteTextarea.selectionStart ?? noteTextarea.value.length;
    const e = noteTextarea.selectionEnd ?? noteTextarea.value.length;
    noteTextarea.value = `${noteTextarea.value.slice(0, s)}${str}${noteTextarea.value.slice(e)}`;
    noteTextarea.selectionStart = noteTextarea.selectionEnd = s + str.length;
    noteTextarea.dispatchEvent(new Event("input")); noteTextarea.focus();
  }
  function nowStamp() {
    const d = new Date();
    return `[${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}]`;
  }
  $("timestampBtn").addEventListener("click", () => insertAtCursor(`${noteTextarea.value && !noteTextarea.value.endsWith("\n") ? "\n" : ""}${nowStamp()} `));
  $("bulletBtn").addEventListener("click", () => insertAtCursor(`${noteTextarea.value && !noteTextarea.value.endsWith("\n") ? "\n" : ""}- `));
  $("copyNoteBtn").addEventListener("click", () => copyText(getActiveNote().content, "Note copied"));
  $("exportNoteBtn").addEventListener("click", () => {
    const n = getActiveNote();
    const slug = n.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sotto-note";
    const blob = new Blob([`# ${n.title}\n\n${n.content}\n`], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); showToast("Exported Markdown");
  });
  $("clearNoteBtn").addEventListener("click", () => {
    const n = getActiveNote(); if (!n.content) return showToast("Note is empty");
    const prev = n.content; n.content = ""; noteTextarea.value = ""; renderNoteStats(); persist(); window.SottoAudio.clear();
    showToast("Note cleared", () => { n.content = prev; noteTextarea.value = prev; renderNoteStats(); persist(); });
  });
  $("deleteNoteBtn").addEventListener("click", () => {
    if (state.notes.length <= 1) return showToast("Keep at least one note");
    const idx = state.notes.findIndex((n) => n.id === state.activeNoteId);
    const rem = state.notes.splice(idx, 1)[0];
    state.activeNoteId = state.notes[Math.max(0, idx - 1)].id;
    renderNotesUI(); persist(); window.SottoAudio.clear();
    showToast(`Deleted "${rem.title}"`, () => { state.notes.splice(idx, 0, rem); state.activeNoteId = rem.id; renderNotesUI(); persist(); });
  });

  // Voice Pipeline
  let lastVoiceAppendAt = 0;
  function appendTranscript(text) {
    const active = getActiveNote();
    const now = Date.now();
    const gap = now - lastVoiceAppendAt > 25000;
    lastVoiceAppendAt = now;
    const prefix = active.content && !active.content.endsWith("\n") && !active.content.endsWith(" ") ? (gap ? "\n" : " ") : "";
    const stamp = state.settings.voiceTimestamps && (gap || !active.content) ? `${nowStamp()} ` : "";
    active.content = `${active.content}${prefix}${stamp}${text}`;
    active.updatedAt = now;
    noteTextarea.value = active.content;
    noteTextarea.scrollTop = noteTextarea.scrollHeight;
    renderNoteStats();
    persist();
  }

  function engineDisplayName(eng) {
    if (eng === "groq_whisper") return "Groq Whisper";
    if (eng === "whisper") return "Local Whisper";
    return "Live Speech";
  }

  async function toggleVoiceListening() {
    if (window.SottoVoice.isActive()) {
      window.SottoVoice.stop();
      window.SottoAudio.listenStop();
      return;
    }
    const eng = state.settings.voiceEngine;
    if (eng === "groq_whisper" && !getEffectiveGroqKey()) {
      showToast("Add Groq API key first in More → AI Providers");
      switchTab("settings");
      $("accAiProviders").open = true;
      $("accVoice").open = true;
      return;
    }
    const ok = await window.SottoVoice.start(
      {
        engine: eng,
        lang: state.settings.voiceLang,
        deviceId: state.settings.voiceDeviceId,
        vocabulary: state.settings.voiceVocabulary,
        filterStrict: state.settings.voiceFilterStrict,
        groqApiKey: getEffectiveGroqKey(),
        groqWhisperModel: state.settings.groqWhisperModel,
        whisperUrl: state.settings.whisperUrl,
        whisperChunkSec: state.settings.whisperChunkSec
      },
      {
        onState(running, used) {
          listenToggleBtn.classList.toggle("active", running);
          listenBtnText.textContent = running ? "Stop" : "Listen";
          voiceBar.classList.toggle("hidden", !running);
          voiceEngineTag.textContent = engineDisplayName(used);
          if (!running) { vadDot.classList.remove("hot"); voiceSkipTag.classList.add("hidden"); }
          syncPillLiveState(currentAiRunning);
        },
        onInterim(str) { voiceInterimText.textContent = str; },
        onFinal(str) { appendTranscript(str); },
        onStats({ skipped }) {
          voiceSkipTag.classList.toggle("hidden", skipped === 0);
          voiceSkipTag.textContent = `${skipped} noise skipped`;
        },
        onLevels(levels, isHot) {
          vadDot.classList.toggle("hot", Boolean(isHot));
          voiceLevelBars.forEach((bar, i) => {
            bar.style.height = `${Math.max(4, Math.min(16, Math.round(4 + (levels[i] || 0) * 14)))}px`;
          });
        },
        onError(msg) {
          showToast(msg.length > 56 ? `${msg.slice(0, 54)}…` : msg);
          voiceInterimText.textContent = msg;
        }
      }
    );
    if (ok) { window.SottoAudio.listenStart(); lastVoiceAppendAt = 0; }
  }
  listenToggleBtn.addEventListener("click", toggleVoiceListening);
  $("voiceStopInlineBtn").addEventListener("click", toggleVoiceListening);

  async function populateMicDevices() {
    const sel = $("voiceDeviceSelect");
    const list = await window.SottoVoice.listAudioInputs();
    const cur = state.settings.voiceDeviceId || "";
    sel.innerHTML = "";
    const def = document.createElement("option"); def.value = ""; def.textContent = "System default microphone"; sel.appendChild(def);
    list.forEach((d, i) => {
      const opt = document.createElement("option");
      opt.value = d.deviceId;
      opt.textContent = d.label || `Audio Input ${i + 1}`;
      sel.appendChild(opt);
    });
    sel.value = cur;
  }
  $("refreshMicsBtn").addEventListener("click", populateMicDevices);

  // Snippets Drawer
  $("snippetsDrawerBtn").addEventListener("click", () => {
    const closed = snippetsDrawer.classList.toggle("hidden");
    if (!closed) renderSnippets();
    window.SottoAudio.tab();
  });
  $("snippetsCloseBtn").addEventListener("click", () => snippetsDrawer.classList.add("hidden"));
  function openSnippetEditor(snip) {
    editingSnippetId = snip ? snip.id : null;
    snippetTitleInput.value = snip ? snip.title : "";
    snippetTagInput.value = snip ? snip.tag : "";
    snippetBodyInput.value = snip ? snip.body : "";
    snippetEditor.classList.remove("hidden"); snippetTitleInput.focus();
  }
  function renderSnippets() {
    const q = snippetSearch.value.trim().toLowerCase();
    const items = state.snippets.filter((s) => !q || s.title.toLowerCase().includes(q) || (s.tag || "").toLowerCase().includes(q) || s.body.toLowerCase().includes(q));
    snippetList.innerHTML = "";
    if (!items.length) {
      const e = document.createElement("div"); e.className = "muted"; e.textContent = q ? "No matching snippets." : "No snippets yet.";
      snippetList.appendChild(e); return;
    }
    items.forEach((snip) => {
      const card = document.createElement("div"); card.className = "snippet-card";
      const top = document.createElement("div"); top.className = "snippet-card-top";
      const tw = document.createElement("div"); tw.className = "snippet-title-wrap";
      const tt = document.createElement("span"); tt.className = "snippet-title"; tt.textContent = snip.title; tw.appendChild(tt);
      if (snip.tag) { const tg = document.createElement("span"); tg.className = "snippet-tag"; tg.textContent = snip.tag; tw.appendChild(tg); }
      const cp = document.createElement("button"); cp.type = "button"; cp.className = "btn-secondary btn-xs"; cp.textContent = "Copy";
      cp.addEventListener("click", () => copyText(snip.body, `Copied "${snip.title}"`));
      top.append(tw, cp);
      const body = document.createElement("div"); body.className = "snippet-body"; body.textContent = snip.body;
      const acts = document.createElement("div"); acts.className = "snippet-card-actions";
      const ins = document.createElement("button"); ins.type = "button"; ins.className = "btn-ghost btn-xs"; ins.textContent = "Insert";
      ins.addEventListener("click", () => { insertAtCursor(snip.body); snippetsDrawer.classList.add("hidden"); });
      const ed = document.createElement("button"); ed.type = "button"; ed.className = "btn-ghost btn-xs"; ed.textContent = "Edit";
      ed.addEventListener("click", () => openSnippetEditor(snip));
      const dl = document.createElement("button"); dl.type = "button"; dl.className = "btn-ghost btn-xs danger-text"; dl.textContent = "Del";
      dl.addEventListener("click", () => {
        const i = state.snippets.findIndex((x) => x.id === snip.id); const rem = state.snippets.splice(i, 1)[0];
        persist(); renderSnippets(); showToast("Snippet removed", () => { state.snippets.splice(i, 0, rem); persist(); renderSnippets(); });
      });
      acts.append(ins, ed, dl); card.append(top, body, acts); snippetList.appendChild(card);
    });
  }
  snippetSearch.addEventListener("input", renderSnippets);
  $("snippetNewBtn").addEventListener("click", () => openSnippetEditor(null));
  $("snippetCancelBtn").addEventListener("click", () => { editingSnippetId = null; snippetEditor.classList.add("hidden"); });
  $("snippetSaveBtn").addEventListener("click", () => {
    const title = snippetTitleInput.value.trim(), tag = snippetTagInput.value.trim(), body = snippetBodyInput.value.trim();
    if (!title || !body) return showToast("Add title and text");
    if (editingSnippetId) { const t = state.snippets.find((s) => s.id === editingSnippetId); if (t) { t.title = title; t.tag = tag; t.body = body; } }
    else state.snippets.unshift({ id: window.SottoStore.uid("snip"), title, tag, body });
    editingSnippetId = null; snippetEditor.classList.add("hidden"); persist(); renderSnippets(); showToast("Snippet saved");
  });

  // -------------------------------------------------------------------------
  // Call Hub
  // -------------------------------------------------------------------------
  callUrlInput.addEventListener("input", () => {
    const p = window.SottoCalls.detectPlatform(callUrlInput.value);
    callPlatformPill.textContent = p || ""; callPlatformPill.classList.toggle("hidden", !p);
  });
  async function joinCall(rawUrl) {
    try {
      const url = await window.SottoCalls.launchUrl(rawUrl, tauriCore);
      const plat = window.SottoCalls.detectPlatform(url) || "Call";
      if ($("callAutoTimer").checked) startTimer();
      if ($("callAutoListen").checked && !window.SottoVoice.isActive()) toggleVoiceListening();
      if ($("callAutoCollapse").checked && isExpanded) setTimeout(() => setExpanded(false), 260);
      showToast(`Opening ${plat}`); window.SottoAudio.open();
    } catch (err) { showToast(err.message); }
  }
  $("callJoinBtn").addEventListener("click", () => joinCall(callUrlInput.value));
  callUrlInput.addEventListener("keydown", (e) => { if (e.key === "Enter") joinCall(callUrlInput.value); });
  $("callSaveBtn").addEventListener("click", () => {
    const url = window.SottoCalls.normalizeUrl(callUrlInput.value);
    const plat = window.SottoCalls.detectPlatform(url);
    if (!url || !plat) return showToast("Paste a valid call link first");
    state.rooms.unshift({ id: window.SottoStore.uid("room"), name: `${plat} Room`, url, platform: plat });
    callUrlInput.value = ""; callPlatformPill.classList.add("hidden"); persist(); renderSavedRooms(); showToast(`Saved ${plat} room`);
  });
  document.querySelectorAll(".quick-app-btn").forEach((b) => b.addEventListener("click", () => joinCall(b.dataset.url)));
  function renderSavedRooms() {
    savedRoomsList.innerHTML = "";
    if (!state.rooms.length) {
      const e = document.createElement("div"); e.className = "muted"; e.textContent = "Paste a link above and click Save to pin frequent rooms.";
      savedRoomsList.appendChild(e); return;
    }
    state.rooms.forEach((r) => {
      const card = document.createElement("div"); card.className = "room-card";
      const info = document.createElement("div"); info.className = "room-info";
      const nm = document.createElement("div"); nm.className = "room-name"; nm.textContent = r.name;
      const meta = document.createElement("div"); meta.className = "room-meta"; meta.textContent = `${r.platform} · ${r.url}`;
      info.append(nm, meta);
      const acts = document.createElement("div"); acts.className = "room-actions";
      const j = document.createElement("button"); j.type = "button"; j.className = "btn-primary btn-xs"; j.textContent = "Join"; j.addEventListener("click", () => joinCall(r.url));
      const d = document.createElement("button"); d.type = "button"; d.className = "btn-ghost btn-xs danger-text"; d.textContent = "×";
      d.addEventListener("click", () => {
        const i = state.rooms.findIndex((x) => x.id === r.id); const rem = state.rooms.splice(i, 1)[0];
        persist(); renderSavedRooms(); showToast("Room removed", () => { state.rooms.splice(i, 0, rem); persist(); renderSavedRooms(); });
      });
      acts.append(j, d); card.append(info, acts); savedRoomsList.appendChild(card);
    });
  }

  // -------------------------------------------------------------------------
  // AI Streaming Queue + Grounding Verification + Provider Management
  // -------------------------------------------------------------------------
  function renderAiJobs(jobs, running) {
    currentAiRunning = running;
    aiQueuePill.textContent = `${running} active`;
    aiQueuePill.classList.toggle("hidden", running === 0);
    syncPillLiveState(running);

    aiJobsList.innerHTML = "";
    if (!jobs.length) {
      const empty = document.createElement("div"); empty.className = "muted";
      empty.textContent = "Grounded Mode keeps temperature low, restricts replies to your active note, and checks numbers/quotes afterward. Replies stream live even while Sotto is hidden.";
      aiJobsList.appendChild(empty); return;
    }

    jobs.forEach((job) => {
      const card = document.createElement("div"); card.className = `job-card ${job.status}`;
      const head = document.createElement("div"); head.className = "job-head";
      const pr = document.createElement("span"); pr.className = "job-prompt"; pr.textContent = job.prompt;
      const st = document.createElement("span"); st.className = `job-state ${job.status}`;
      st.textContent = job.status === "running" ? "Streaming…" : job.status === "done" ? "Ready" : "Error";
      head.append(pr, st);

      const body = document.createElement("div"); body.className = "job-body";
      body.textContent = job.status === "error" ? job.error : (job.reply || "Connecting…");

      const meta = document.createElement("div"); meta.className = "job-meta-row";
      const info = document.createElement("span");
      const sec = job.latencyMs ? ` · ${(job.latencyMs / 1000).toFixed(1)}s` : "";
      info.textContent = `${job.profileName} · ${(job.model || "").split("/").pop()} · T=${job.temperature}${sec}`;
      meta.appendChild(info);

      if (job.status === "done" && job.check) {
        const vp = document.createElement("span");
        vp.className = `verify-pill ${job.check.ok ? "ok" : "warn"}`;
        vp.textContent = job.check.ok
          ? "Verified in note"
          : `Check: ${job.check.unverified.join(", ")}`;
        meta.appendChild(vp);
      }

      const acts = document.createElement("div"); acts.className = "job-actions";
      if (job.status === "running") {
        const stopBtn = document.createElement("button"); stopBtn.type = "button"; stopBtn.className = "btn-secondary btn-xs";
        stopBtn.textContent = "Stop";
        stopBtn.addEventListener("click", () => window.SottoAI.stopJob(job.id));
        acts.appendChild(stopBtn);
      } else {
        if (job.status === "done") {
          const cp = document.createElement("button"); cp.type = "button"; cp.className = "btn-ghost btn-xs"; cp.textContent = "Copy";
          cp.addEventListener("click", () => copyText(job.reply, "Reply copied"));
          const ins = document.createElement("button"); ins.type = "button"; ins.className = "btn-secondary btn-xs"; ins.textContent = "Add to note";
          ins.addEventListener("click", () => {
            const active = getActiveNote();
            active.content = `${active.content}${active.content.trim() ? "\n\n" : ""}${job.reply}`;
            renderNotesUI(); persist(); switchTab("notes"); showToast("Added to note");
          });
          acts.append(cp, ins);
        } else {
          // Explicit safe Retry-with-another-profile button (never silently leaks local notes to cloud!)
          const alt = state.aiProfiles.find((p) => p.id !== job.profileId && (p.kind === "local" || (p.apiKey || "").trim()));
          if (alt) {
            const retryBtn = document.createElement("button"); retryBtn.type = "button"; retryBtn.className = "btn-primary btn-xs";
            retryBtn.textContent = `Retry w/ ${alt.name}`;
            retryBtn.addEventListener("click", () => {
              state.activeProfileId = alt.id; persist(); renderProfileUI();
              window.SottoAI.removeJob(job.id);
              enqueueAi(job.prompt, Boolean(job.noteSnapshot), job.temperature, false);
            });
            acts.appendChild(retryBtn);
          }
        }
        const rm = document.createElement("button"); rm.type = "button"; rm.className = "btn-ghost btn-xs danger-text"; rm.textContent = "Dismiss";
        rm.addEventListener("click", () => window.SottoAI.removeJob(job.id));
        acts.appendChild(rm);
      }

      card.append(head, body, meta, acts);
      aiJobsList.appendChild(card);
    });
  }

  window.SottoAI.subscribe(renderAiJobs);

  function enqueueAi(promptText, includeNoteFlag, tempOverride, isSuggestionTask) {
    const prompt = (promptText || "").trim();
    if (!prompt) return showToast("Enter a prompt first");
    const profile = getActiveProfile();
    if ((profile.preset === "groq" || profile.preset === "gemini" || profile.preset === "openrouter") && !(profile.apiKey || "").trim()) {
      showToast(`Add API key for ${profile.name}`);
      switchTab("settings"); $("accAiProviders").open = true; profKeyInput.focus();
      return;
    }
    const noteContext = includeNoteFlag ? getActiveNote().content : "";
    window.SottoAI.enqueue({
      profile,
      settings: state.settings,
      userPrompt: prompt,
      noteContext,
      tempOverride,
      isSuggestionTask,
      onDone(job) {
        if (!isExpanded || activeTab !== "ai") { unreadAi = true; syncPillLiveState(currentAiRunning); }
        window.SottoAudio.aiDone();
        if (job.status === "done") {
          const warn = job.check && !job.check.ok ? " (check highlighted figures)" : "";
          showToast(`AI reply ready${warn}`);
        }
      }
    });
  }

  // Onboarding shortcuts
  $("onbDismissBtn").addEventListener("click", () => { state.aiSetupDismissed = true; persist(); renderProfileUI(); });
  $("onbLocalBtn").addEventListener("click", () => {
    const local = state.aiProfiles.find((p) => p.kind === "local");
    if (local) state.activeProfileId = local.id;
    state.aiSetupDismissed = true; persist(); renderProfileUI();
    switchTab("settings"); $("accAiProviders").open = true; $("testProfileBtn").click();
  });
  $("onbGroqBtn").addEventListener("click", () => {
    const groq = state.aiProfiles.find((p) => p.preset === "groq");
    if (groq) state.activeProfileId = groq.id;
    state.aiSetupDismissed = true; persist(); renderProfileUI();
    switchTab("settings"); $("accAiProviders").open = true; profKeyInput.focus();
  });

  aiQuickProfileSelect.addEventListener("change", () => {
    state.activeProfileId = aiQuickProfileSelect.value;
    persist(); renderProfileUI(); window.SottoAudio.tab();
  });
  groundToggleBtn.addEventListener("click", () => {
    state.settings.aiGrounded = !state.settings.aiGrounded;
    persist(); updateGroundButton(); window.SottoAudio.toggle(state.settings.aiGrounded);
    showToast(state.settings.aiGrounded ? "Strict Grounded Mode ON" : "Open Mode ON");
  });
  $("aiManageProvidersBtn").addEventListener("click", () => { switchTab("settings"); $("accAiProviders").open = true; });

  document.querySelectorAll("#aiPromptChips .chip").forEach((c) => {
    c.addEventListener("click", () => {
      aiPromptInput.value = c.dataset.prompt;
      aiPromptInput.dataset.tempOverride = c.dataset.temp || "";
      aiPromptInput.dataset.suggest = c.dataset.suggest || "";
      aiPromptInput.focus(); window.SottoAudio.tab();
    });
  });

  const firePromptInput = () => {
    const tStr = aiPromptInput.dataset.tempOverride;
    const tempO = tStr !== "" && tStr !== undefined ? Number(tStr) : undefined;
    const isSug = aiPromptInput.dataset.suggest === "1";
    enqueueAi(aiPromptInput.value, aiIncludeNote.checked, tempO, isSug);
    aiPromptInput.value = "";
    aiPromptInput.dataset.tempOverride = "";
    aiPromptInput.dataset.suggest = "";
  };
  $("aiSendBtn").addEventListener("click", firePromptInput);
  aiPromptInput.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); firePromptInput(); } });

  $("quickSummarizeBtn").addEventListener("click", () => {
    if (!getActiveNote().content.trim()) return showToast("Write or listen to a note first");
    enqueueAi("Summarize these notes in 3 crisp bullets with next steps, using only facts in the notes.", true, 0, false);
    showToast("Summarizing (grounded)…");
  });
  $("fixTranscriptBtn").addEventListener("click", () => {
    if (!getActiveNote().content.trim()) return showToast("No transcript text to clean");
    enqueueAi("Fix punctuation, casing, and sentence breaks in this raw note/transcript WITHOUT adding, guessing, or removing any facts, names, or numbers. Return only the cleaned text.", true, 0, false);
    showToast("Cleaning transcript accurately…");
  });
  $("copyPromptBtn").addEventListener("click", () => {
    const p = aiPromptInput.value.trim();
    const n = aiIncludeNote.checked ? getActiveNote().content.trim() : "";
    copyText(n ? `Notes:\n${n}\n\nRequest: ${p}` : p, "Prompt copied");
  });

  // Provider CRUD + Test
  $("addProfileBtn").addEventListener("click", () => {
    const key = $("presetSelect").value;
    const preset = window.SottoAI.PRESETS[key] || window.SottoAI.PRESETS.custom;
    const p = {
      id: window.SottoStore.uid("prof"),
      name: preset.name,
      kind: preset.kind,
      preset: key,
      format: preset.format,
      baseUrl: preset.baseUrl,
      model: preset.model,
      apiKey: "",
      reasoningEffort: "low"
    };
    state.aiProfiles.push(p);
    state.activeProfileId = p.id;
    state.aiSetupDismissed = true;
    profileTestStatus.classList.add("hidden");
    persist(); renderProfileUI();
    profKeyInput.focus();
    showToast(`Added ${p.name}`);
  });

  $("deleteProfileBtn").addEventListener("click", () => {
    if (state.aiProfiles.length <= 1) return showToast("Keep at least one provider");
    const idx = state.aiProfiles.findIndex((p) => p.id === state.activeProfileId);
    const rem = state.aiProfiles.splice(idx, 1)[0];
    state.activeProfileId = state.aiProfiles[Math.max(0, idx - 1)].id;
    persist(); renderProfileUI();
    showToast(`Removed ${rem.name}`, () => { state.aiProfiles.splice(idx, 0, rem); state.activeProfileId = rem.id; persist(); renderProfileUI(); });
  });

  $("toggleProfKeyBtn").addEventListener("click", () => {
    const show = profKeyInput.type === "password";
    profKeyInput.type = show ? "text" : "password";
    $("toggleProfKeyBtn").textContent = show ? "Hide" : "Show";
  });

  const saveActiveProfileFields = () => {
    const p = getActiveProfile();
    p.name = profNameInput.value.trim() || p.name;
    p.format = profFormatSelect.value;
    p.baseUrl = profUrlInput.value.trim();
    p.apiKey = profKeyInput.value;
    p.model = profModelInput.value.trim();
    p.reasoningEffort = profReasonSelect.value;
    p.kind = /127\.0\.0\.1|localhost|0\.0\.0\.0/i.test(p.baseUrl) ? "local" : "cloud";
    persist(); renderProfileUI();
  };
  [profNameInput, profFormatSelect, profUrlInput, profKeyInput, profModelInput, profReasonSelect].forEach((el) => el.addEventListener("change", saveActiveProfileFields));

  $("testProfileBtn").addEventListener("click", async () => {
    saveActiveProfileFields();
    const p = getActiveProfile();
    profileTestStatus.className = "test-status";
    profileTestStatus.classList.remove("hidden");
    profileTestStatus.textContent = `Testing ${p.name}…`;
    const res = await window.SottoAI.detectModels(p);
    if (res.ok) {
      profModelList.innerHTML = "";
      res.models.forEach((m) => { const opt = document.createElement("option"); opt.value = m; profModelList.appendChild(opt); });
      if (res.models.length && (!p.model || !res.models.includes(p.model))) {
        p.model = res.models[0]; persist(); renderProfileUI();
      }
      profileTestStatus.classList.add("ok");
      profileTestStatus.textContent = `Connected in ${res.latencyMs}ms · ${res.models.length} model(s) ready.`;
      window.SottoAudio.copy();
    } else {
      profileTestStatus.classList.add("err");
      profileTestStatus.textContent = res.error;
    }
  });

  // -------------------------------------------------------------------------
  // Privacy Veil & PIN Lock
  // -------------------------------------------------------------------------
  function lockView() {
    window.SottoAudio.lock();
    const hasPin = Boolean(state.pinHash);
    privacySub.textContent = hasPin ? "Enter your local PIN to unlock." : "Click unlock to resume.";
    pinUnlockInput.classList.toggle("hidden", !hasPin);
    pinUnlockInput.value = ""; pinUnlockErr.classList.add("hidden");
    privacyOverlay.classList.remove("hidden");
    if (hasPin) setTimeout(() => pinUnlockInput.focus(), 40);
  }
  async function tryUnlock() {
    if (!state.pinHash) { privacyOverlay.classList.add("hidden"); return window.SottoAudio.open(); }
    const hashed = await window.SottoStore.hashPin(pinUnlockInput.value.trim(), state.pinSalt || "");
    if (hashed === state.pinHash) { privacyOverlay.classList.add("hidden"); pinUnlockErr.classList.add("hidden"); window.SottoAudio.open(); }
    else { pinUnlockErr.classList.remove("hidden"); pinUnlockInput.value = ""; pinUnlockInput.focus(); window.SottoAudio.clear(); }
  }
  $("lockBtn").addEventListener("click", lockView);
  $("unlockBtn").addEventListener("click", tryUnlock);
  pinUnlockInput.addEventListener("keydown", (e) => { if (e.key === "Enter") tryUnlock(); });
  $("pinSaveBtn").addEventListener("click", async () => {
    const raw = $("pinSetupInput").value.trim();
    if (!/^\d{4,6}$/.test(raw)) return showToast("Use 4 to 6 digits");
    const salt = window.SottoStore.generateSalt();
    state.pinSalt = salt; state.pinHash = await window.SottoStore.hashPin(raw, salt);
    $("pinSetupInput").value = ""; persist(); applyAppearance(); showToast("PIN lock enabled");
  });
  $("pinClearBtn").addEventListener("click", () => { state.pinSalt = null; state.pinHash = null; persist(); applyAppearance(); showToast("PIN removed"); });

  // -------------------------------------------------------------------------
  // Other Settings & Native IPC
  // -------------------------------------------------------------------------
  async function toggleShield(next) {
    window.SottoAudio.toggle(next); state.settings.shieldEnabled = next; persist();
    if (!isTauri) { showToast("Native shield requires Tauri app"); return updateShieldIndicators(); }
    try {
      shieldStatus = await tauriCore.invoke("set_capture_protection", { enabled: next });
      updateShieldIndicators(); showToast(shieldStatus.enabled ? "Hidden from screen share" : "Shield paused");
    } catch (err) { showToast(`Shield error: ${err}`); }
  }
  $("toggleShield").addEventListener("change", (e) => toggleShield(e.target.checked));
  $("headerShieldBtn").addEventListener("click", () => isTauri ? toggleShield(!shieldStatus.enabled) : switchTab("settings"));
  $("toggleHideAltTab").addEventListener("change", async (e) => { state.settings.hideAltTab = e.target.checked; persist(); if (isTauri) await tauriCore.invoke("set_hide_alt_tab", { enabled: e.target.checked }).catch(() => {}); });
  $("toggleSkipTaskbar").addEventListener("change", async (e) => { state.settings.skipTaskbar = e.target.checked; persist(); if (isTauri) await tauriCore.invoke("set_skip_taskbar_flag", { enabled: e.target.checked }).catch(() => {}); });
  $("toggleRunBg").addEventListener("change", async (e) => { state.settings.runInBackground = e.target.checked; persist(); if (isTauri) await tauriCore.invoke("set_run_in_background", { enabled: e.target.checked }).catch(() => {}); });
  $("toggleClickThrough").addEventListener("change", async (e) => {
    if (!isTauri) { e.target.checked = false; return showToast("Native click-through requires Tauri"); }
    await tauriCore.invoke("set_click_through", { enabled: e.target.checked }).catch(() => {});
    clickThroughActive = e.target.checked; updateShieldIndicators();
  });
  $("toggleAlwaysOnTop").addEventListener("change", async (e) => { state.settings.alwaysOnTop = e.target.checked; persist(); if (isTauri) await tauriCore.invoke("set_always_on_top_flag", { enabled: e.target.checked }).catch(() => {}); });
  $("toggleEdgeSnap").addEventListener("change", (e) => { state.settings.edgeSnap = e.target.checked; persist(); });

  $("aiTempSelect").addEventListener("change", (e) => { state.settings.aiTemperature = Number(e.target.value); persist(); });
  $("aiStyleSelect").addEventListener("change", (e) => { state.settings.aiStyle = e.target.value; persist(); });

  $("voiceEngineSelect").addEventListener("change", (e) => { state.settings.voiceEngine = e.target.value; persist(); applyAppearance(); });
  $("groqWhisperModelSelect").addEventListener("change", (e) => { state.settings.groqWhisperModel = e.target.value; persist(); });
  $("groqWhisperKeyInput").addEventListener("change", (e) => { state.settings.groqWhisperKey = e.target.value.trim(); persist(); });
  $("whisperUrlInput").addEventListener("change", (e) => { state.settings.whisperUrl = e.target.value.trim(); persist(); });
  $("whisperChunkSlider").addEventListener("input", (e) => { state.settings.whisperChunkSec = Number(e.target.value); applyAppearance(); });
  $("whisperChunkSlider").addEventListener("change", persist);
  $("voiceDeviceSelect").addEventListener("change", (e) => { state.settings.voiceDeviceId = e.target.value; persist(); });
  $("voiceLangInput").addEventListener("change", (e) => { state.settings.voiceLang = e.target.value.trim() || "en-US"; persist(); });
  $("voiceVocabInput").addEventListener("change", (e) => { state.settings.voiceVocabulary = e.target.value.trim(); persist(); });
  $("toggleVoiceStrict").addEventListener("change", (e) => { state.settings.voiceFilterStrict = e.target.checked; persist(); });
  $("toggleVoiceTimestamps").addEventListener("change", (e) => { state.settings.voiceTimestamps = e.target.checked; persist(); });

  document.querySelectorAll("#themeSegmented button").forEach((b) => b.addEventListener("click", () => { state.settings.theme = b.dataset.theme; persist(); applyAppearance(); window.SottoAudio.tab(); }));
  document.querySelectorAll("#sizeSegmented button").forEach((b) => b.addEventListener("click", () => setPanelSizePreset(b.dataset.size)));
  $("opacitySlider").addEventListener("input", (e) => { state.settings.opacity = Number(e.target.value); applyAppearance(); });
  $("opacitySlider").addEventListener("change", persist);
  $("blurSlider").addEventListener("input", (e) => { state.settings.blur = Number(e.target.value); applyAppearance(); });
  $("blurSlider").addEventListener("change", persist);
  $("animSelect").addEventListener("change", (e) => { state.settings.anim = e.target.value; persist(); applyAppearance(); });
  $("toggleSfx").addEventListener("change", (e) => { state.settings.sfxEnabled = e.target.checked; persist(); applyAppearance(); });
  $("sfxVolSlider").addEventListener("input", (e) => { state.settings.sfxVolume = Number(e.target.value) / 100; applyAppearance(); });
  $("sfxVolSlider").addEventListener("change", persist);
  $("sfxTestBtn").addEventListener("click", () => window.SottoAudio.test());

  $("resetPosBtn").addEventListener("click", () => {
    if (isTauri) tauriCore.invoke("reset_window_position").catch(() => {});
    else { state.position = { left: null, top: 24, right: 24 }; persist(); bindPreviewPosition(); positionPreviewPanelNearPill(); }
    showToast("Position reset");
  });
  $("resetDataBtn").addEventListener("click", () => $("resetConfirmBar").classList.remove("hidden"));
  $("resetConfirmNo").addEventListener("click", () => $("resetConfirmBar").classList.add("hidden"));
  $("resetConfirmYes").addEventListener("click", () => {
    Object.assign(state, window.SottoStore.defaultState());
    persist(); applyAppearance(); renderNotesUI(); renderSavedRooms();
    $("resetConfirmBar").classList.add("hidden"); showToast("All local data reset");
  });

  $("collapseBtn").addEventListener("click", () => setExpanded(false));
  if ($("backdropToggleBtn")) $("backdropToggleBtn").addEventListener("click", () => { state.settings.backdropIndex = ((state.settings.backdropIndex || 0) + 1) % BACKDROPS.length; persist(); applyAppearance(); });
  if ($("previewOpenBtn")) $("previewOpenBtn").addEventListener("click", () => setExpanded(!isExpanded));

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isExpanded && renameRow.classList.contains("hidden")) setExpanded(false);
    else if (e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.key === "1") { e.preventDefault(); switchTab("notes"); }
      if (e.key === "2") { e.preventDefault(); switchTab("call"); }
      if (e.key === "3") { e.preventDefault(); switchTab("ai"); }
      if (e.key === "4") { e.preventDefault(); switchTab("settings"); }
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      if (isExpanded) { if (privacyOverlay.classList.contains("hidden")) lockView(); else if (!state.pinHash) tryUnlock(); }
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "t") {
      e.preventDefault(); if (isExpanded && activeTab === "notes") $("timestampBtn").click();
    }
  });
  window.addEventListener("resize", () => { if (!isTauri) { bindPreviewPosition(); if (isExpanded) positionPreviewPanelNearPill(); } });

  if (tauriEvent) {
    tauriEvent.listen("sotto://shield-changed", (ev) => {
      if (ev.payload) { shieldStatus = ev.payload; state.settings.shieldEnabled = Boolean(ev.payload.enabled); updateShieldIndicators(); }
    }).catch(() => {});
    tauriEvent.listen("sotto://clickthrough-changed", (ev) => {
      clickThroughActive = Boolean(ev.payload); $("toggleClickThrough").checked = clickThroughActive; updateShieldIndicators();
    }).catch(() => {});
    tauriEvent.listen("sotto://toggle-listen", () => toggleVoiceListening()).catch(() => {});
    tauriEvent.listen("sotto://quick-ai", () => {
      if (!getActiveNote().content.trim()) return showToast("No note text to summarize");
      enqueueAi("Summarize these notes in 3 crisp bullets with next steps, using only facts in the notes.", true, 0, false);
    }).catch(() => {});
  }

  // Boot
  applyAppearance();
  renderNotesUI();
  renderSavedRooms();
  renderAiJobs([], 0);
  renderTimer();
  bindPreviewPosition();
  setupPillDrag();
  setupPanelHeaderDrag();
  refreshShieldStatus();
  populateMicDevices();
  if (isTauri) {
    tauriCore.invoke("set_hide_alt_tab", { enabled: state.settings.hideAltTab }).catch(() => {});
    tauriCore.invoke("set_run_in_background", { enabled: state.settings.runInBackground }).catch(() => {});
  }
})();
