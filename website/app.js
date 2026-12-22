/* Sotto website interactivity
 * Zero dependencies: OS detection, GitHub Releases binding, draggable stage HUD.
 */
(function () {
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
  ["allReleasesLink", "footerReleasesLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = releasesPage;
  });
  const srcZipEl = document.getElementById("sourceZipLink");
  if (srcZipEl) srcZipEl.href = sourceZip;
  const secLink = document.getElementById("footerSecurityLink");
  if (secLink) secLink.href = `${repoUrl}/blob/main/docs/SECURITY.md`;

  const navVersion = document.getElementById("navVersion");
  const heroBuildTag = document.getElementById("heroBuildTag");
  if (navVersion) navVersion.textContent = `v${cfg.version}`;
  if (heroBuildTag) heroBuildTag.textContent = `v${cfg.version}`;

  const toastEl = document.getElementById("siteToast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  // Theme toggle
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

  // Desktop stage controls
  const desktop = document.getElementById("desktopStage");
  const sottoHud = document.getElementById("sottoHud");
  const callStateLabel = document.getElementById("callStateLabel");

  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b === btn));
      const shared = btn.dataset.view === "shared";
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

  // Authentic 4-tab Sotto mockup switcher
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
    });
  });

  // Drag Sotto overlay inside the desktop stage (pointer events)
  function makeDraggable(handle) {
    if (!handle || !sottoHud || !desktop) return;
    let dragging = false;
    let startX = 0, startY = 0, origLeft = 0, origTop = 0;

    handle.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (window.getComputedStyle(sottoHud).position !== "absolute") return;
      dragging = true;
      handle.setPointerCapture(e.pointerId);
      const hudRect = sottoHud.getBoundingClientRect();
      const stageRect = desktop.getBoundingClientRect();
      origLeft = hudRect.left - stageRect.left;
      origTop = hudRect.top - stageRect.top;
      sottoHud.style.right = "auto";
      sottoHud.style.left = `${origLeft}px`;
      sottoHud.style.top = `${origTop}px`;
      startX = e.clientX;
      startY = e.clientY;
    });

    handle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const stageRect = desktop.getBoundingClientRect();
      const hudRect = sottoHud.getBoundingClientRect();
      const maxX = Math.max(8, stageRect.width - hudRect.width - 8);
      const maxY = Math.max(8, stageRect.height - hudRect.height - 8);
      const nextX = Math.min(Math.max(8, origLeft + (e.clientX - startX)), maxX);
      const nextY = Math.min(Math.max(8, origTop + (e.clientY - startY)), maxY);
      sottoHud.style.left = `${nextX}px`;
      sottoHud.style.top = `${nextY}px`;
    });

    handle.addEventListener("pointerup", () => { dragging = false; });
    handle.addEventListener("pointercancel", () => { dragging = false; });
  }
  makeDraggable(document.getElementById("hudDragHead"));
  makeDraggable(document.getElementById("hudDragPill"));

  // Install guide OS tabs
  function selectInstallTab(key) {
    document.querySelectorAll(".ig-tab").forEach((b) => b.classList.toggle("active", b.dataset.ig === key));
    document.querySelectorAll(".ig-pane").forEach((p) => p.classList.remove("active"));
    document.getElementById(`ig${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
  }
  document.querySelectorAll(".ig-tab").forEach((btn) => {
    btn.addEventListener("click", () => selectInstallTab(btn.dataset.ig));
  });

  // Build / self-host command tabs
  document.querySelectorAll(".cmd-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cmd-tab").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".cmd-pane").forEach((p) => p.classList.remove("active"));
      const k = btn.dataset.cmd;
      document.getElementById(`cmd${k.charAt(0).toUpperCase()}${k.slice(1)}`)?.classList.add("active");
    });
  });

  // Copy buttons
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

  // OS detection (with Apple Silicon architecture hint when supported)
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
          banner.textContent = `No published GitHub Release yet for ${cfg.githubRepo}. Push tag v${cfg.version} to build installers automatically, or run the browser demo / build from source below.`;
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
