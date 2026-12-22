/* Sotto v3.2.0 Landing Page — OS Detection, Safe Release Links & Interactive Showcase */
(function () {
  const cfg = window.SOTTO_SITE_CONFIG || { version: "3.2.0", githubRepo: "ZRayce/sotto", demoUrl: "./demo/" };
  const repoUrl = `https://github.com/${cfg.githubRepo}`;
  const releasesPage = `${repoUrl}/releases`;
  const sourceZip = `${repoUrl}/archive/refs/heads/main.zip`;
  const demoHref = window.location.protocol === "file:" ? "../src/index.html" : (cfg.demoUrl || "./demo/");

  ["liveDemoLink", "secondaryDemoLink", "footerDemoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = demoHref;
  });
  ["navGitHub", "bottomGitHubBtn", "footerRepoLink"].forEach((id) => {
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
  if (navVersion) navVersion.textContent = `v${cfg.version}`;

  const toastEl = document.getElementById("siteToast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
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

  // Hero stage: Your Screen vs Shared Screen + Wallpaper switcher
  const stage = document.getElementById("previewStage");
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      stage?.classList.toggle("is-shared", btn.dataset.view === "shared");
    });
  });
  document.querySelectorAll(".wp-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      document.querySelectorAll(".wp-dot").forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
      if (!stage) return;
      stage.classList.remove("wp-frost", "wp-breeze", "wp-dark", "wp-code");
      stage.classList.add(dot.dataset.wp);
    });
  });

  // Hero mock tabs
  document.querySelectorAll(".mock-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mock-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".mock-screen").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      const key = btn.dataset.mock;
      document.getElementById(`mock${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
    });
  });


  // Easy install guide OS tabs
  function selectInstallTab(key) {
    document.querySelectorAll(".ig-tab").forEach((b) => b.classList.toggle("active", b.dataset.ig === key));
    document.querySelectorAll(".ig-pane").forEach((p) => p.classList.remove("active"));
    document.getElementById(`ig${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
  }
  document.querySelectorAll(".ig-tab").forEach((btn) => {
    btn.addEventListener("click", () => selectInstallTab(btn.dataset.ig));
  });

  // Setup command tabs
  document.querySelectorAll(".cmd-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cmd-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".cmd-pane").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const key = btn.dataset.cmd;
      document.getElementById(`cmd${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.classList.add("active");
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
        showToast("Command copied to clipboard");
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch (_) {
        showToast("Select and copy manually");
      }
    });
  });

  // OS detection (uses userAgentData when available for Apple Silicon hints)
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

  // Safe default points to /releases (never /releases/latest which 404s before first publish)
  document.querySelectorAll(".dl-link").forEach((a) => {
    a.href = releasesPage;
    a.addEventListener("click", () => {
      if (a.href.includes("/releases/download/")) {
        showToast(`Starting ${a.dataset.label} download — see Step 2 below to set up AI.`);
      }
    });
  });

  async function init() {
    const detected = await detectOS();
    if (detected.key) {
      const card = document.querySelector(`.dl-card[data-os="${detected.key}"]`);
      if (card) {
        card.classList.add("recommended");
        const firstBtn = card.querySelector(".dl-link");
        if (firstBtn) {
          firstBtn.classList.remove("btn-secondary");
          firstBtn.classList.add("btn-primary");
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
          banner.textContent = `Prebuilt installers appear automatically once tag v${cfg.version} finishes building on GitHub Releases. Until then, try the Live Browser Demo or run scripts/easy-install.ps1 from source.`;
        }
        return;
      }
      const rel = await res.json();
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      if (rel.tag_name) {
        if (navVersion) navVersion.textContent = rel.tag_name;
        if (statusPill) {
          statusPill.textContent = `${rel.tag_name} Live`;
          statusPill.classList.add("is-live");
        }
        const dateStr = rel.published_at ? new Date(rel.published_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
        const meta = document.getElementById("releaseMetaNote");
        if (meta) meta.textContent = `Latest release: ${rel.tag_name}${dateStr ? " · Published " + dateStr : ""} · Native installers for Windows, macOS, and Linux.`;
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
        const bottomBtn = document.getElementById("bottomDownloadBtn");
        if (btn) btn.href = topMatch.browser_download_url;
        if (bottomBtn) bottomBtn.href = topMatch.browser_download_url;
      }
    } catch (_) {
      if (statusPill) statusPill.textContent = "See GitHub Releases";
    }
  }

  init();
})();
