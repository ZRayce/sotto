/* Sotto website interactivity
 * Zero dependencies: scroll progress, IntersectionObserver reveals, draggable
 * snap overlay, live AI stream preview, 12s satirical ad, and GitHub Releases.
 */
(function () {
  document.documentElement.classList.add("js-ready");

  const cfg = window.SOTTO_SITE_CONFIG || { version: "3.2.0", githubRepo: "ZRayce/sotto", demoUrl: "./demo/" };
  const repoUrl = `https://github.com/${cfg.githubRepo}`;
  const releasesPage = `${repoUrl}/releases`;
  const sourceZip = `${repoUrl}/archive/refs/heads/main.zip`;
  const demoHref = window.location.protocol === "file:" ? "../src/index.html" : (cfg.demoUrl || "./demo/");

  ["liveDemoLink", "stageDemoLink", "secondaryDemoLink", "footerDemoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = demoHref;
  });
  ["navGitHub", "heroGitHubLink", "footerRepoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = repoUrl;
  });
  const allRel = document.getElementById("allReleasesLink");
  if (allRel) allRel.href = releasesPage;
  const srcZipEl = document.getElementById("sourceZipLink");
  if (srcZipEl) srcZipEl.href = sourceZip;
  const secLink = document.getElementById("footerSecurityLink");
  if (secLink) secLink.href = `${repoUrl}/blob/main/docs/SECURITY.md`;

  const navVersion = document.getElementById("navVersion");
  const heroBuildTag = document.getElementById("heroBuildTag");
  if (navVersion) navVersion.textContent = `v${cfg.version}`;
  if (heroBuildTag) heroBuildTag.textContent = `v${cfg.version}`;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const toastEl = document.getElementById("siteToast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  const THEME_KEY = "sotto.site.theme";
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }
  document.getElementById("themeToggle")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = cur ? (cur === "dark" ? "light" : "dark") : (prefersDark ? "light" : "dark");
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  });

  const scrollFill = document.getElementById("scrollFill");
  let scrollTicking = false;
  function updateScrollBar() {
    scrollTicking = false;
    if (!scrollFill) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / max));
    scrollFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }
  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollBar);
    }
  }, { passive: true });
  updateScrollBar();

  const revealNodes = document.querySelectorAll(".reveal, #byteCard");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -32px 0px" });
    revealNodes.forEach((n) => obs.observe(n));
  } else {
    revealNodes.forEach((n) => n.classList.add("in-view"));
  }

  const desktop = document.getElementById("desktopStage");
  const sottoHud = document.getElementById("sottoHud");
  const callStateLabel = document.getElementById("callStateLabel");

  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b === btn));
      const shared = btn.dataset.view === "shared";
      if (desktop && !reducedMotion) {
        desktop.classList.remove("scanning");
        void desktop.offsetWidth;
        desktop.classList.add("scanning");
      }
      desktop?.classList.toggle("is-shared", shared);
      if (callStateLabel) {
        callStateLabel.textContent = shared ? "Shared output: Sotto omitted" : "Window visible locally";
      }
    });
  });

  function setHudMode(mode) {
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    if (!sottoHud) return;
    sottoHud.classList.toggle("mode-panel", mode === "panel");
    sottoHud.classList.toggle("mode-pill", mode === "pill");
  }
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setHudMode(btn.dataset.mode));
  });
  document.getElementById("panelMinBtn")?.addEventListener("click", () => setHudMode("pill"));
  document.getElementById("pillExpandBtn")?.addEventListener("click", () => setHudMode("panel"));

  document.querySelectorAll("[data-bg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-bg]").forEach((b) => b.classList.toggle("active", b === btn));
      if (!desktop) return;
      desktop.classList.remove("bg-slide", "bg-term", "bg-paper");
      desktop.classList.add(`bg-${btn.dataset.bg}`);
    });
  });

  const streamEl = document.getElementById("aiStreamText");
  const verifyBadge = document.getElementById("aiVerifyBadge");
  const sampleReply = "- Confirm Windows WebView2 fallback before tagging.\n- Check macOS ScreenCaptureKit note in docs.\n- Post updated installer link after CI finishes.";
  let streamTimer = null;
  let streamDoneOnce = false;
  function runAiStream() {
    if (!streamEl) return;
    clearInterval(streamTimer);
    if (reducedMotion) {
      streamEl.textContent = sampleReply;
      streamEl.classList.remove("is-typing");
      if (verifyBadge) verifyBadge.textContent = "Verified in note";
      streamDoneOnce = true;
      return;
    }
    let idx = 0;
    streamEl.textContent = "";
    streamEl.classList.add("is-typing");
    if (verifyBadge) verifyBadge.textContent = "Streaming...";
    streamTimer = setInterval(() => {
      idx += 2;
      streamEl.textContent = sampleReply.slice(0, idx);
      if (idx >= sampleReply.length) {
        clearInterval(streamTimer);
        streamEl.classList.remove("is-typing");
        if (verifyBadge) verifyBadge.textContent = "Verified in note";
        streamDoneOnce = true;
      }
    }, 22);
  }
  document.getElementById("replayAiBtn")?.addEventListener("click", runAiStream);

  document.querySelectorAll(".sp-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sp-tab").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll(".sp-pane").forEach((p) => p.classList.remove("active"));
      const k = btn.dataset.sp;
      document.getElementById(`sp${k.charAt(0).toUpperCase()}${k.slice(1)}`)?.classList.add("active");
      if (k === "ai" && !streamDoneOnce) runAiStream();
    });
  });

  let userInteractingWithStage = false;
  function makeDraggable(handle) {
    if (!handle || !sottoHud || !desktop) return;
    let dragging = false;
    let startX = 0, startY = 0, origLeft = 0, origTop = 0, lastX = 0;

    handle.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (window.getComputedStyle(sottoHud).position !== "absolute") return;
      dragging = true;
      userInteractingWithStage = true;
      handle.setPointerCapture(e.pointerId);
      const hudRect = sottoHud.getBoundingClientRect();
      const stageRect = desktop.getBoundingClientRect();
      origLeft = hudRect.left - stageRect.left;
      origTop = hudRect.top - stageRect.top;
      sottoHud.classList.add("is-dragging");
      sottoHud.style.right = "auto";
      sottoHud.style.left = `${origLeft}px`;
      sottoHud.style.top = `${origTop}px`;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
    });

    handle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const stageRect = desktop.getBoundingClientRect();
      const hudRect = sottoHud.getBoundingClientRect();
      const maxX = Math.max(10, stageRect.width - hudRect.width - 10);
      const maxY = Math.max(10, stageRect.height - hudRect.height - 10);
      const nextX = Math.min(Math.max(10, origLeft + (e.clientX - startX)), maxX);
      const nextY = Math.min(Math.max(10, origTop + (e.clientY - startY)), maxY);
      const vx = e.clientX - lastX;
      lastX = e.clientX;
      const tilt = reducedMotion ? 0 : Math.max(-2.5, Math.min(2.5, vx * 0.14));
      sottoHud.style.left = `${nextX}px`;
      sottoHud.style.top = `${nextY}px`;
      sottoHud.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      userInteractingWithStage = false;
      sottoHud.classList.remove("is-dragging");
      sottoHud.style.transform = "rotate(0deg)";
      const stageRect = desktop.getBoundingClientRect();
      const hudRect = sottoHud.getBoundingClientRect();
      let left = parseFloat(sottoHud.style.left) || 20;
      let top = parseFloat(sottoHud.style.top) || 20;
      const maxX = Math.max(16, stageRect.width - hudRect.width - 16);
      const maxY = Math.max(16, stageRect.height - hudRect.height - 16);
      if (left < 38) left = 16;
      else if (maxX - left < 38) left = maxX;
      if (top < 38) top = 16;
      else if (maxY - top < 38) top = maxY;
      sottoHud.style.left = `${left}px`;
      sottoHud.style.top = `${top}px`;
    }
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
  }
  makeDraggable(document.getElementById("hudDragHead"));
  makeDraggable(document.getElementById("hudDragPill"));

  let callSec = 12 * 60 + 48;
  const pillTimer = document.getElementById("pillTimer");
  if (pillTimer && !reducedMotion) {
    setInterval(() => {
      callSec += 1;
      const m = String(Math.floor(callSec / 60)).padStart(2, "0");
      const s = String(callSec % 60).padStart(2, "0");
      pillTimer.textContent = `${m}:${s}`;
    }, 1000);
  }

  function selectInstallTab(key) {
    document.querySelectorAll(".ig-tab").forEach((b) => b.classList.toggle("active", b.dataset.ig === key));
    document.querySelectorAll(".ig-pane").forEach((p) => p.classList.remove("active"));
    document.getElementById(`ig${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
  }
  document.querySelectorAll(".ig-tab").forEach((btn) => {
    btn.addEventListener("click", () => selectInstallTab(btn.dataset.ig));
  });

  document.querySelectorAll(".cmd-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cmd-tab").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".cmd-pane").forEach((p) => p.classList.remove("active"));
      const k = btn.dataset.cmd;
      document.getElementById(`cmd${k.charAt(0).toUpperCase()}${k.slice(1)}`)?.classList.add("active");
    });
  });

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        const orig = btn.textContent;
        btn.textContent = "Copied";
        showToast("Copied to clipboard");
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch (_) {
        showToast("Select and copy manually");
      }
    });
  });

  const AD_DISMISS_KEY = "sotto.site.adDismissed";
  const adCard = document.getElementById("funnyAdCard");
  const adTitle = document.getElementById("adTitle");
  const adCopy = document.getElementById("adCopy");
  const adVariants = [
    {
      title: "Still here? Your laptop fan sends its regards.",
      copy: "In the last 12 seconds, an Electron overlay just ate 1.4 GB of RAM and invited 'Notetaker Bot #4' to your family group chat. Sotto stays out of both."
    },
    {
      title: "Plot twist: hiding a window shouldn't cost $149/mo.",
      copy: "Someone out there is paying a car-insurance bill every month for a sticky note that hides from Zoom. Sotto is 191.7 KB raw UI and MIT licensed."
    },
    {
      title: "Unpaid PSA: stop reading and test the damn thing.",
      copy: "No sign-up form. No credit card. No creepy cloud upload of your screen. Just a tiny Rust overlay that quietly minds its business on your monitor."
    }
  ];

  function openFunnyAd(forceVariant) {
    if (!adCard) return;
    const pick = adVariants[typeof forceVariant === "number" ? forceVariant % adVariants.length : Math.floor(Math.random() * adVariants.length)];
    if (adTitle) adTitle.textContent = pick.title;
    if (adCopy) adCopy.textContent = pick.copy;
    adCard.classList.add("show");
    adCard.setAttribute("aria-hidden", "false");
  }
  function closeFunnyAd(remember) {
    if (!adCard) return;
    adCard.classList.remove("show");
    adCard.setAttribute("aria-hidden", "true");
    if (remember) {
      try { sessionStorage.setItem(AD_DISMISS_KEY, "1"); } catch (_) {}
    }
  }
  document.getElementById("adCloseX")?.addEventListener("click", () => closeFunnyAd(true));
  document.getElementById("adDismissBtn")?.addEventListener("click", () => {
    closeFunnyAd(true);
    showToast("Respect. May your fans stay quiet.");
  });
  document.getElementById("adCtaBtn")?.addEventListener("click", () => closeFunnyAd(true));
  document.getElementById("replayAdBtn")?.addEventListener("click", () => openFunnyAd());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && adCard?.classList.contains("show")) closeFunnyAd(true);
  });

  let adDismissed = false;
  try { adDismissed = sessionStorage.getItem(AD_DISMISS_KEY) === "1"; } catch (_) {}
  if (!adDismissed) {
    let dwellMs = 0;
    const adTicker = setInterval(() => {
      if (document.visibilityState === "visible" && !userInteractingWithStage) {
        dwellMs += 500;
      }
      if (dwellMs >= 12000) {
        clearInterval(adTicker);
        openFunnyAd();
      }
    }, 500);
  }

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
      if (a.href.includes("/releases/download/")) {
        showToast(`Downloading ${a.dataset.label}`);
      }
    });
  });

  async function init() {
    const detected = await detectOS();
    if (detected.key) {
      const card = document.querySelector(`.dl-cell[data-os="${detected.key}"]`);
      if (card) {
        card.classList.add("recommended");
        const firstBtn = card.querySelector(".dl-link");
        if (firstBtn) {
          firstBtn.classList.remove("btn-outline");
          firstBtn.classList.add("btn-solid");
        }
      }
      const lbl = document.getElementById("primaryDownloadLabel");
      if (lbl) lbl.textContent = detected.label;
      if (detected.key === "windows") selectInstallTab("win");
      else if (detected.key.startsWith("macos")) selectInstallTab("mac");
      else if (detected.key === "linux") selectInstallTab("linux");
    }

    const statusPill = document.getElementById("releaseStatusPill");
    const banner = document.getElementById("releaseBanner");
    try {
      const res = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/releases/latest`);
      if (!res.ok) {
        if (statusPill) statusPill.textContent = "Source & demo ready";
        if (banner) {
          banner.classList.remove("hidden");
          banner.textContent = `No published GitHub Release yet for ${cfg.githubRepo}. Push tag v${cfg.version} to build installers automatically, or open the browser demo / build from source below.`;
        }
        return;
      }
      const rel = await res.json();
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      if (rel.tag_name) {
        if (navVersion) navVersion.textContent = rel.tag_name;
        if (heroBuildTag) heroBuildTag.textContent = rel.tag_name;
        if (statusPill) {
          statusPill.textContent = `${rel.tag_name} live`;
          statusPill.classList.add("is-live");
        }
        const dateStr = rel.published_at ? new Date(rel.published_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
        const meta = document.getElementById("releaseMetaNote");
        if (meta) meta.textContent = `Latest release: ${rel.tag_name}${dateStr ? " · " + dateStr : ""} · Native installers for Windows, macOS, and Linux.`;
      }

      const matchAsset = (kind) => {
        if (kind === "nsis") return assets.find((x) => /-setup\.exe$/i.test(x.name));
        if (kind === "msi") return assets.find((x) => /\.msi$/i.test(x.name));
        if (kind === "mac-arm") return assets.find((x) => /(aarch64|arm64).*\.dmg$/i.test(x.name));
        if (kind === "mac-intel") return assets.find((x) => /(x64|x86_64).*\.dmg$/i.test(x.name));
        if (kind === "appimage") return assets.find((x) => /\.AppImage$/i.test(x.name));
        if (kind === "deb") return assets.find((x) => /\.deb$/i.test(x.name));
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

      const topMatch = detected.asset ? matchAsset(detected.asset) : null;
      if (topMatch?.browser_download_url) {
        const btn = document.getElementById("primaryDownloadBtn");
        if (btn) btn.href = topMatch.browser_download_url;
      }
    } catch (_) {
      if (statusPill) statusPill.textContent = "See GitHub Releases";
    }
  }

  init();
})();
