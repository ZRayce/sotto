(function () {
  document.documentElement.classList.add("js-ready");

  const cfg = window.SOTTO_SITE_CONFIG || { version: "3.3.0", githubRepo: "ZRayce/sotto", demoPath: "/demo" };
  const repoUrl = `https://github.com/${cfg.githubRepo}`;
  const releasesPage = `${repoUrl}/releases`;
  const sourceZip = `${repoUrl}/archive/refs/heads/main.zip`;
  const isFile = window.location.protocol === "file:";
  const demoHref = isFile ? "../src/index.html" : (cfg.demoPath || "/demo");
  if (!isFile) {
    document.querySelectorAll('a[href="terms.html"]').forEach((a) => { a.href = "/terms"; });
    document.querySelectorAll('a[href="privacy.html"]').forEach((a) => { a.href = "/privacy"; });
  }

  ["navDemoLink", "liveDemoLink", "secondaryDemoLink", "bottomDemoLink", "footerDemoLink", "cnDemoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = demoHref;
  });
  ["navGitHub", "footerRepoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = repoUrl;
  });
  const allRel = document.getElementById("allReleasesLink");
  if (allRel) allRel.href = releasesPage;
  const srcZipEl = document.getElementById("sourceZipLink");
  if (srcZipEl) srcZipEl.href = sourceZip;
  const secLink = document.getElementById("footerSecurityLink");
  if (secLink) secLink.href = `${repoUrl}/blob/main/docs/SECURITY.md`;

  /* =================================================================
     Bespoke Sotto Loading Screen Choreography
     ================================================================= */
  const loader = document.getElementById("sottoLoader");
  const loaderBar = document.getElementById("loaderBar");
  const loaderStatus = document.getElementById("loaderStatus");
  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let loaderDone = false;

  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    document.body.classList.remove("is-loading");
    document.body.classList.add("site-ready");
    if (loader) {
      loader.classList.add("is-leaving");
      setTimeout(() => { loader.remove(); }, 620);
    }
    requestAnimationFrame(() => updateFeatureThumb());
  }

  if (loader) {
    document.body.classList.add("is-loading");
    if (prefersReducedMotion) {
      setTimeout(finishLoader, 160);
    } else {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => loaderBar?.classList.add("is-running"));
      });
      const statusTimer = setTimeout(() => {
        if (loaderStatus && !loaderDone) loaderStatus.textContent = "Ready in quiet mode";
      }, 480);
      const dismissTimer = setTimeout(finishLoader, 960);
      const safetyTimer = setTimeout(finishLoader, 1750);

      const skipLoader = () => {
        clearTimeout(statusTimer);
        clearTimeout(dismissTimer);
        clearTimeout(safetyTimer);
        finishLoader();
      };
      loader.addEventListener("click", skipLoader, { once: true });
      document.addEventListener("keydown", skipLoader, { once: true });
    }
  } else {
    document.body.classList.add("site-ready");
  }

  /* =================================================================
     Header scroll state & active nav tracking
     ================================================================= */
  const header = document.getElementById("siteHeader");
  window.addEventListener("scroll", () => {
    header?.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  const navLinks = Array.from(document.querySelectorAll(".nav a[data-nav]"));
  if ("IntersectionObserver" in window && navLinks.length) {
    const sections = navLinks.map((a) => document.getElementById(a.dataset.nav)).filter(Boolean);
    const navObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((a) => a.classList.toggle("active", a.dataset.nav === entry.target.id));
        }
      });
    }, { rootMargin: "-38% 0px -52% 0px", threshold: 0 });
    sections.forEach((sec) => navObs.observe(sec));
  }

  /* =================================================================
     Cursor Spotlight on Bento Cards (GPU/CSS var only, fine pointers)
     ================================================================= */
  if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".spotlight").forEach((card) => {
      let raf = null;
      card.addEventListener("pointermove", (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
          card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
          raf = null;
        });
      });
    });
  }

  /* =================================================================
     Toast Notification
     ================================================================= */
  const toastEl = document.getElementById("siteToast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* =================================================================
     Theme Switcher
     ================================================================= */
  const THEME_KEY = "sotto.site.theme";
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }
  const stageFrame = document.getElementById("stageFrame");
  function syncStageToTheme(mode) {
    if (!stageFrame) return;
    stageFrame.classList.toggle("wp-night", mode === "dark");
    stageFrame.classList.toggle("wp-day", mode !== "dark");
    document.querySelectorAll("[data-wp]").forEach((b) => b.classList.toggle("active", b.dataset.wp === (mode === "dark" ? "night" : "day")));
  }
  const initialDark = savedTheme ? savedTheme === "dark" : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  syncStageToTheme(initialDark ? "dark" : "light");

  document.getElementById("themeToggle")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = cur ? (cur === "dark" ? "light" : "dark") : (prefersDark ? "light" : "dark");
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    syncStageToTheme(next);
  });

  document.querySelectorAll("[data-wp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      syncStageToTheme(btn.dataset.wp === "night" ? "dark" : "light");
    });
  });

  /* =================================================================
     Scroll Reveals
     ================================================================= */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in-view"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    reveals.forEach((el) => obs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in-view"));
  }

  /* =================================================================
     Split-Curtain Capture Preview
     ================================================================= */
  const splitHandle = document.getElementById("splitHandle");
  const stageSurface = document.querySelector(".stage-surface");
  const stageTip = document.getElementById("stageTip");
  const splitBtnHint = document.querySelector(".seg-btn-hint");
  let interacting = false;

  function setSplitPct(pct, activeView) {
    const clamped = Math.max(0, Math.min(100, pct));
    stageFrame?.style.setProperty("--split", `${clamped.toFixed(1)}%`);
    stageFrame?.classList.toggle("split-active", clamped > 0.5 && clamped < 99.5);
    stageFrame?.classList.toggle("mobile-shared", clamped < 25);
    if (activeView) {
      document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === activeView));
      if (activeView !== "local") splitBtnHint?.classList.add("explored");
    }
    if (stageTip) {
      if (clamped < 5) stageTip.textContent = "Shared screen capture: compatible Windows shares omit Sotto completely.";
      else if (clamped < 98) stageTip.textContent = "Drag the blue handle left or right to compare your view against the shared capture.";
      else stageTip.innerHTML = "Try typing a note, clicking <strong>+ Time</strong>, or switching to <strong>Split compare</strong> to see capture exclusion.";
    }
  }

  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.dataset.view;
      if (v === "local") setSplitPct(100, "local");
      else if (v === "split") setSplitPct(58, "split");
      else setSplitPct(0, "shared");
    });
  });

  if (splitHandle && stageSurface && stageFrame) {
    let dragging = false;
    splitHandle.addEventListener("pointerdown", (e) => {
      dragging = true;
      interacting = true;
      stageFrame.classList.add("is-dragging");
      splitHandle.setPointerCapture(e.pointerId);
    });
    splitHandle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const rect = stageSurface.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      setSplitPct(pct, "split");
    });
    function stopSplit() {
      dragging = false;
      interacting = false;
      stageFrame.classList.remove("is-dragging");
    }
    splitHandle.addEventListener("pointerup", stopSplit);
    splitHandle.addEventListener("pointercancel", stopSplit);
  }

  /* =================================================================
     Live Interactive Sotto Glass Window inside Hero
     ================================================================= */
  const hudWindow = document.getElementById("hudWindow");
  document.getElementById("hudMinBtn")?.addEventListener("click", () => {
    hudWindow?.classList.remove("mode-panel");
    hudWindow?.classList.add("mode-pill");
  });
  document.getElementById("hudOpenBtn")?.addEventListener("click", () => {
    hudWindow?.classList.remove("mode-pill");
    hudWindow?.classList.add("mode-panel");
  });

  const noteInput = document.getElementById("liveNoteInput");
  const wordCountEl = document.getElementById("hpWordCount");
  const aiOut = document.getElementById("hpAiOut");
  const aiBadge = document.getElementById("hpAiBadge");

  function updateWords() {
    if (!noteInput || !wordCountEl) return;
    const words = noteInput.value.trim() ? noteInput.value.trim().split(/\s+/).length : 0;
    wordCountEl.textContent = `${words} ${words === 1 ? "word" : "words"}`;
  }
  noteInput?.addEventListener("input", () => { interacting = true; updateWords(); });
  noteInput?.addEventListener("blur", () => { interacting = false; });

  let secs = 14 * 60 + 8;
  const hudTimer = document.getElementById("hudTimer");
  function fmtTimer(s) {
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  if (hudTimer) {
    setInterval(() => { secs += 1; hudTimer.textContent = fmtTimer(secs); }, 1000);
  }

  document.getElementById("insertTimeBtn")?.addEventListener("click", () => {
    if (!noteInput) return;
    const stamp = `[${fmtTimer(secs)}] `;
    const cur = noteInput.value;
    noteInput.value = cur + (cur.endsWith("\n") || !cur ? "" : "\n") + stamp;
    noteInput.focus();
    updateWords();
  });

  function switchHpTab(key) {
    document.querySelectorAll(".hp-tab").forEach((b) => {
      const on = b.dataset.hp === key;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".hp-pane").forEach((p) => p.classList.remove("active"));
    document.getElementById(`hp${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
    if (key === "ai") runGroundedSummary();
  }
  document.querySelectorAll(".hp-tab").forEach((b) => b.addEventListener("click", () => switchHpTab(b.dataset.hp)));

  function runGroundedSummary() {
    if (!aiOut || !noteInput) return;
    const lines = noteInput.value.split("\n").map((l) => l.replace(/^\[\d{2}:\d{2}\]\s*/, "").trim()).filter(Boolean);
    if (!lines.length) {
      aiOut.textContent = "Not mentioned in your notes. Add a line in Notes first.";
      if (aiBadge) aiBadge.textContent = "Empty note";
      return;
    }
    aiOut.textContent = lines.slice(0, 3).map((l) => `- ${l}`).join("\n");
    if (aiBadge) aiBadge.textContent = "Verified in note";
  }
  document.getElementById("quickSumBtn")?.addEventListener("click", () => switchHpTab("ai"));
  document.getElementById("runGroundBtn")?.addEventListener("click", runGroundedSummary);
  document.getElementById("askBudgetBtn")?.addEventListener("click", () => {
    if (!aiOut || !noteInput) return;
    const hasMoney = /\$|budget|usd|cost|price/i.test(noteInput.value);
    if (hasMoney) {
      const matchLine = noteInput.value.split("\n").find((l) => /\$|budget|usd|cost|price/i.test(l)) || "";
      aiOut.textContent = `From your note: "${matchLine.trim()}"`;
      if (aiBadge) aiBadge.textContent = "Found in note";
    } else {
      aiOut.textContent = "Not mentioned in your notes.";
      if (aiBadge) aiBadge.textContent = "Grounded refusal";
    }
  });

  /* =================================================================
     Interactive Compatible App Logo Dock -> syncs with Hero Call tab!
     ================================================================= */
  const appTiles = document.querySelectorAll(".app-tile");
  appTiles.forEach((tile) => {
    tile.addEventListener("click", () => {
      const key = tile.dataset.appKey;
      const name = tile.dataset.appName;
      const scheme = tile.dataset.appScheme;
      appTiles.forEach((t) => t.classList.toggle("is-active", t === tile));

      // Open the hero Call panel & highlight that exact native launcher row
      if (hudWindow) {
        hudWindow.classList.remove("mode-pill");
        hudWindow.classList.add("mode-panel");
      }
      setSplitPct(100, "local");
      switchHpTab("call");
      document.querySelectorAll("[data-hp-app]").forEach((row) => {
        row.classList.toggle("is-highlighted", row.dataset.hpApp === key);
      });
      showToast(`${name} · Native launcher ${scheme} (no call bot)`);
    });
  });

  /* =================================================================
     Interactive 3-Tab Feature Showcase (with sliding pill thumb)
     ================================================================= */
  const ftabButtons = Array.from(document.querySelectorAll(".ftab"));
  const ftabThumb = document.getElementById("ftabThumb");
  function updateFeatureThumb() {
    const active = ftabButtons.find((b) => b.classList.contains("active"));
    if (!active || !ftabThumb) return;
    ftabThumb.style.width = `${active.offsetWidth}px`;
    ftabThumb.style.transform = `translateX(${active.offsetLeft - 4}px)`;
  }
  ftabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      ftabButtons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      updateFeatureThumb();
      document.querySelectorAll(".sc-pane").forEach((p) => p.classList.remove("active"));
      const k = btn.dataset.ft;
      document.getElementById(`ft${k.charAt(0).toUpperCase()}${k.slice(1)}`)?.classList.add("active");
    });
  });
  window.addEventListener("resize", updateFeatureThumb, { passive: true });
  requestAnimationFrame(updateFeatureThumb);

  const snipBox = document.getElementById("snippetPreview");
  const toggleMdBtn = document.getElementById("toggleMdBtn");
  let mdRawMode = false;
  let notePlain = "[10:12] Reviewed rollout timeline with Maya.\n[10:15] Confirmed installers build via GitHub Actions.";
  function renderSnipBox() {
    if (!snipBox) return;
    if (mdRawMode) {
      snipBox.classList.add("raw-md");
      snipBox.textContent = `# Weekly Sync\n\n${notePlain.split("\n").map((l) => "- " + l).join("\n")}`;
    } else {
      snipBox.classList.remove("raw-md");
      snipBox.textContent = notePlain;
    }
  }
  document.querySelectorAll("[data-snip]").forEach((btn) => {
    btn.addEventListener("click", () => {
      notePlain = `${notePlain}\n[${fmtTimer(secs)}] ${btn.dataset.snip}`;
      renderSnipBox();
      showToast("Snippet added");
    });
  });
  toggleMdBtn?.addEventListener("click", () => {
    mdRawMode = !mdRawMode;
    toggleMdBtn.textContent = mdRawMode ? "View formatted" : "View raw .md";
    renderSnipBox();
  });

  // Voice filtering toggle
  document.querySelectorAll("[data-vf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-vf]").forEach((b) => b.classList.toggle("active", b === btn));
      const showRaw = btn.dataset.vf === "raw";
      document.querySelectorAll("#vfList .vf-drop").forEach((li) => { li.hidden = !showRaw; });
      const lbl = document.getElementById("vfBarLabel");
      if (lbl) lbl.textContent = showRaw ? "Showing 3 filtered-out junk clips" : "3 noisy clips skipped";
    });
  });

  // Grounded AI comparison toggle
  document.querySelectorAll("[data-gf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-gf]").forEach((b) => b.classList.toggle("active", b === btn));
      const out = document.getElementById("gfOut");
      const badge = document.getElementById("gfBadge");
      if (!out || !badge) return;
      if (btn.dataset.gf === "grounded") {
        badge.textContent = "Verified";
        badge.classList.remove("is-warn");
        out.innerHTML = "<p><strong>Sotto:</strong> Not mentioned in your notes.</p><p class=\"gf-sub\">Your note covers release timing and Whisper testing, with no dollar figure listed.</p>";
      } else {
        badge.textContent = "Unverified";
        badge.classList.add("is-warn");
        out.innerHTML = "<p><strong class=\"gf-warn\">Model guess:</strong> You approved a $45,000 Q4 launch budget during Tuesday's review.</p><p class=\"gf-sub\">No budget exists in the note. Without Grounded Mode, small models fill gaps confidently.</p>";
      }
    });
  });

  // Setup OS tabs
  function selectInstallTab(key) {
    document.querySelectorAll(".ig-tab").forEach((b) => b.classList.toggle("active", b.dataset.ig === key));
    document.querySelectorAll(".ig-pane").forEach((p) => p.classList.remove("active"));
    document.getElementById(`ig${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
  }
  document.querySelectorAll(".ig-tab").forEach((btn) => btn.addEventListener("click", () => selectInstallTab(btn.dataset.ig)));

  // Copy buttons
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const el = document.getElementById(btn.dataset.copyTarget);
      if (!el) return;
      try {
        await navigator.clipboard.writeText(el.textContent);
        const orig = btn.textContent;
        btn.textContent = "Copied";
        showToast("Copied to clipboard");
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch (_) {
        showToast("Select and copy manually");
      }
    });
  });

  /* =================================================================
     15s Corner Note Card
     ================================================================= */
  const AD_KEY = "sotto.site.noteDismissed";
  const cn = document.getElementById("cornerNote");
  const cnTitle = document.getElementById("cnTitle");
  const cnCopy = document.getElementById("cnCopy");
  const notes = [
    {
      title: "Still scrolling? Your laptop fan says hi.",
      copy: "While you read this, a typical Electron call overlay borrowed 1.4 GB of RAM and invited a bot to your standup. Sotto skips both."
    },
    {
      title: "Hiding a window shouldn't cost $149 a month.",
      copy: "That's a real subscription price out there for a floating sticky note. Sotto is 191.8 KB raw UI and MIT licensed."
    },
    {
      title: "No bot is typing \"joining call…\" right now.",
      copy: "Try the live frosted-glass interface straight in your browser. Zero account, zero install needed."
    }
  ];
  function showCornerNote() {
    if (!cn) return;
    const pick = notes[Math.floor(Math.random() * notes.length)];
    if (cnTitle) cnTitle.textContent = pick.title;
    if (cnCopy) cnCopy.textContent = pick.copy;
    cn.classList.add("show");
    cn.setAttribute("aria-hidden", "false");
  }
  function hideCornerNote(remember) {
    if (!cn) return;
    cn.classList.remove("show");
    cn.setAttribute("aria-hidden", "true");
    if (remember) { try { sessionStorage.setItem(AD_KEY, "1"); } catch (_) {} }
  }
  document.getElementById("cnCloseBtn")?.addEventListener("click", () => hideCornerNote(true));
  document.getElementById("cnDismissBtn")?.addEventListener("click", () => hideCornerNote(true));
  document.getElementById("cnDownloadLink")?.addEventListener("click", () => hideCornerNote(false));
  document.getElementById("replayAdBtn")?.addEventListener("click", showCornerNote);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cn?.classList.contains("show")) hideCornerNote(true);
  });

  let dismissed = false;
  try { dismissed = sessionStorage.getItem(AD_KEY) === "1"; } catch (_) {}
  if (!dismissed) {
    let dwell = 0;
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !interacting && loaderDone) dwell += 500;
      if (dwell >= 15000) { clearInterval(t); showCornerNote(); }
    }, 500);
  }

  /* =================================================================
     OS Detection (with real OS icons) + GitHub Releases Lookup
     ================================================================= */
  const OS_ICONS = {
    windows: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M2 3.5L10.5 2.3v8.9H2V3.5zm9.7-1.4L22 .6v10.6H11.7V2.1zM2 12.6h8.5v8.9L2 20.3v-7.7zm9.7 0H22v10.6l-10.3-1.5v-9.1z"/></svg>',
    mac: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>',
    linux: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>'
  };

  async function detectOS() {
    const ua = navigator.userAgent.toLowerCase();
    const plat = (navigator.platform || "").toLowerCase();
    if (ua.includes("win")) return { key: "windows", label: "Download for Windows", asset: "nsis", icon: OS_ICONS.windows };
    if (ua.includes("mac") || plat.includes("mac")) {
      let key = "macos-arm";
      try {
        if (navigator.userAgentData?.getHighEntropyValues) {
          const info = await navigator.userAgentData.getHighEntropyValues(["architecture"]);
          if (info.architecture === "x86") key = "macos-intel";
        }
      } catch (_) {}
      return { key, label: "Download for macOS", asset: key === "macos-intel" ? "mac-intel" : "mac-arm", icon: OS_ICONS.mac };
    }
    if (ua.includes("linux")) return { key: "linux", label: "Download for Linux", asset: "appimage", icon: OS_ICONS.linux };
    return { key: null, label: "Download Sotto", asset: null, icon: null };
  }

  document.querySelectorAll(".dl-link").forEach((a) => {
    a.href = releasesPage;
    a.addEventListener("click", () => {
      if (a.href.includes("/releases/download/")) showToast(`Downloading ${a.dataset.label}`);
    });
  });

  async function init() {
    const detected = await detectOS();
    if (detected.key) {
      document.querySelectorAll(".dl-card .dl-link.btn-primary").forEach((el) => {
        el.classList.remove("btn-primary", "btn-sheen");
        el.classList.add("btn-secondary");
      });
      const card = document.querySelector(`.dl-card[data-os="${detected.key}"]`);
      if (card) {
        card.classList.add("recommended");
        const recTag = card.querySelector(".rec-tag");
        if (recTag) recTag.hidden = false;
        const first = card.querySelector(".dl-link");
        if (first) {
          first.classList.remove("btn-secondary");
          first.classList.add("btn-primary", "btn-sheen");
        }
      }
      ["primaryDownloadLabel", "bottomDownloadLabel"].forEach((id) => {
        const lbl = document.getElementById(id);
        if (lbl) lbl.textContent = detected.label;
      });
      if (detected.icon) {
        ["primaryOsIcon", "bottomOsIcon"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.innerHTML = detected.icon;
        });
      }
      if (detected.key === "windows") selectInstallTab("win");
      else if (detected.key.startsWith("macos")) selectInstallTab("mac");
      else if (detected.key === "linux") selectInstallTab("linux");
    }

    const pill = document.getElementById("releaseStatusPill");
    const banner = document.getElementById("releaseBanner");
    try {
      const res = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/releases/latest`);
      if (!res.ok) {
        if (pill) pill.textContent = "Source & demo ready";
        if (banner) {
          banner.classList.remove("hidden");
          banner.textContent = `No published GitHub Release yet for ${cfg.githubRepo}. Push tag v${cfg.version} to build installers automatically, or open the Browser Demo.`;
        }
        return;
      }
      const rel = await res.json();
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      if (rel.tag_name) {
        if (pill) { pill.textContent = `${rel.tag_name} live`; pill.classList.add("is-live"); }
        const d = rel.published_at ? new Date(rel.published_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
        const eyebrowText = document.getElementById("heroEyebrowText");
        if (eyebrowText) eyebrowText.textContent = `${rel.tag_name} live · Open source MIT · Zero meeting bots`;
        const meta = document.getElementById("releaseMetaNote");
        if (meta && d) meta.textContent = `Released ${d} (MIT)`;
      }
      const matchAsset = (k) => {
        if (k === "nsis") return assets.find((x) => /-setup\.exe$/i.test(x.name));
        if (k === "msi") return assets.find((x) => /\.msi$/i.test(x.name));
        if (k === "mac-arm") return assets.find((x) => /(aarch64|arm64).*\.dmg$/i.test(x.name));
        if (k === "mac-intel") return assets.find((x) => /(x64|x86_64).*\.dmg$/i.test(x.name));
        if (k === "appimage") return assets.find((x) => /\.AppImage$/i.test(x.name));
        if (k === "deb") return assets.find((x) => /\.deb$/i.test(x.name));
        return null;
      };
      document.querySelectorAll(".dl-link").forEach((a) => {
        const hit = matchAsset(a.dataset.asset);
        if (hit?.browser_download_url) {
          a.href = hit.browser_download_url;
          const mb = hit.size ? ` (${(hit.size / (1024 * 1024)).toFixed(1)} MB)` : "";
          a.textContent = `Download ${a.dataset.label}${mb}`;
        }
      });
      const topHit = detected.asset ? matchAsset(detected.asset) : null;
      if (topHit?.browser_download_url) {
        ["primaryDownloadBtn", "bottomDownloadBtn"].forEach((id) => {
          const btn = document.getElementById(id);
          if (btn) btn.href = topHit.browser_download_url;
        });
      }
    } catch (_) {
      if (pill) pill.textContent = "See GitHub Releases";
    }
  }

  init();
})();
