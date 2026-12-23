(function () {
  document.documentElement.classList.add("js-ready");

  const cfg = window.SOTTO_SITE_CONFIG || { version: "3.2.0", githubRepo: "ZRayce/sotto", demoPath: "/demo" };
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

  const header = document.getElementById("siteHeader");
  window.addEventListener("scroll", () => {
    header?.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  const toastEl = document.getElementById("siteToast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  // Theme switcher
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

  // Day/Night studio wallpaper toggle
  document.querySelectorAll("[data-wp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isNight = btn.dataset.wp === "night";
      syncStageToTheme(isNight ? "dark" : "light");
    });
  });

  // Scroll reveals
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in-view"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    reveals.forEach((el) => obs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in-view"));
  }

  // Split-curtain capture preview (drag handle + 3-way buttons)
  const splitHandle = document.getElementById("splitHandle");
  const stageSurface = document.querySelector(".stage-surface");
  const stageTip = document.getElementById("stageTip");
  let interacting = false;

  function setSplitPct(pct, activeView) {
    const clamped = Math.max(0, Math.min(100, pct));
    stageFrame?.style.setProperty("--split", `${clamped.toFixed(1)}%`);
    stageFrame?.classList.toggle("split-active", clamped > 0.5 && clamped < 99.5);
    stageFrame?.classList.toggle("mobile-shared", clamped < 25);
    if (activeView) {
      document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === activeView));
    }
    if (stageTip) {
      if (clamped < 5) stageTip.textContent = "Shared screen capture: compatible Windows shares omit Sotto completely.";
      else if (clamped < 98) stageTip.textContent = "Drag the blue handle left or right to compare your view against the shared capture.";
      else stageTip.innerHTML = "Try typing a note, clicking <strong>+ Time</strong>, or switching to <strong>Split compare</strong>.";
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

  // Live interactive Sotto glass window inside hero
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
    const bullets = lines.slice(0, 3).map((l) => `- ${l}`).join("\n");
    aiOut.textContent = bullets;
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

  // Interactive 3-Tab Feature Showcase
  document.querySelectorAll(".ftab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".ftab").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll(".sc-pane").forEach((p) => p.classList.remove("active"));
      const k = btn.dataset.ft;
      document.getElementById(`ft${k.charAt(0).toUpperCase()}${k.slice(1)}`)?.classList.add("active");
    });
  });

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
      if (lbl) lbl.textContent = showRaw ? "Showing 3 filtered-out junk clips" : "4 noisy clips skipped";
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

  // Tasteful 15s corner note card (session-scoped, pauses on hidden tab or interaction)
  const AD_KEY = "sotto.site.noteDismissed";
  const cn = document.getElementById("cornerNote");
  const cnTitle = document.getElementById("cnTitle");
  const cnCopy = document.getElementById("cnCopy");
  const notes = [
    {
      title: "Still scrolling? Your laptop fan says hi.",
      copy: "While you read this, an Electron overlay quietly borrowed 1.4 GB of RAM and invited a bot to your standup. Sotto skips both."
    },
    {
      title: "Hiding a window shouldn't cost $149 a month.",
      copy: "That's a real subscription price out there for a floating sticky note. Sotto is 191.8 KB raw UI and MIT licensed."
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
  document.getElementById("replayAdBtn")?.addEventListener("click", showCornerNote);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cn?.classList.contains("show")) hideCornerNote(true);
  });

  let dismissed = false;
  try { dismissed = sessionStorage.getItem(AD_KEY) === "1"; } catch (_) {}
  if (!dismissed) {
    let dwell = 0;
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !interacting) dwell += 500;
      if (dwell >= 15000) { clearInterval(t); showCornerNote(); }
    }, 500);
  }

  // OS detection + GitHub Releases lookup
  async function detectOS() {
    const ua = navigator.userAgent.toLowerCase();
    const plat = (navigator.platform || "").toLowerCase();
    if (ua.includes("win")) return { key: "windows", label: "Download for Windows", asset: "nsis" };
    if (ua.includes("mac") || plat.includes("mac")) {
      let key = "macos-arm";
      try {
        if (navigator.userAgentData?.getHighEntropyValues) {
          const info = await navigator.userAgentData.getHighEntropyValues(["architecture"]);
          if (info.architecture === "x86") key = "macos-intel";
        }
      } catch (_) {}
      return { key, label: "Download for macOS", asset: key === "macos-intel" ? "mac-intel" : "mac-arm" };
    }
    if (ua.includes("linux")) return { key: "linux", label: "Download for Linux", asset: "appimage" };
    return { key: null, label: "Download Sotto", asset: null };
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
      const card = document.querySelector(`.dl-card[data-os="${detected.key}"]`);
      if (card) {
        card.classList.add("recommended");
        const first = card.querySelector(".dl-link");
        if (first) { first.classList.remove("btn-secondary"); first.classList.add("btn-primary"); }
      }
      const lbl = document.getElementById("primaryDownloadLabel");
      if (lbl) lbl.textContent = detected.label;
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
        const meta = document.getElementById("releaseMetaNote");
        if (meta) meta.textContent = `${rel.tag_name}${d ? " · " + d : ""} · Free & MIT · Windows, macOS, and Linux`;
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
        const btn = document.getElementById("primaryDownloadBtn");
        if (btn) btn.href = topHit.browser_download_url;
      }
    } catch (_) {
      if (pill) pill.textContent = "See GitHub Releases";
    }
  }

  init();
})();
