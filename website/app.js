/* Sotto Landing Page — OS Detection, Dynamic GitHub Release Links & Preview */
(function () {
  const cfg = window.SOTTO_SITE_CONFIG || { version: "3.1.0", githubRepo: "YOUR_USERNAME/sotto", demoUrl: "./demo/" };
  const isConfigured = cfg.githubRepo && !cfg.githubRepo.includes("YOUR_USERNAME");
  const releasesPage = isConfigured ? `https://github.com/${cfg.githubRepo}/releases` : "#download";

  // Work seamlessly even if someone double-clicks website/index.html directly from the extracted ZIP
  const demoHref = window.location.protocol === "file:" ? "../src/index.html" : (cfg.demoUrl || "./demo/");
  ["liveDemoLink", "footerDemoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = demoHref;
  });

  const navVersion = document.getElementById("navVersion");
  if (navVersion) navVersion.textContent = `v${cfg.version}`;

  const allReleasesLink = document.getElementById("allReleasesLink");
  const footerRepoLink = document.getElementById("footerRepoLink");
  if (isConfigured) {
    if (allReleasesLink) allReleasesLink.href = releasesPage;
    if (footerRepoLink) footerRepoLink.href = `https://github.com/${cfg.githubRepo}`;
  } else {
    document.getElementById("repoPlaceholderNote")?.classList.remove("hidden");
    if (allReleasesLink) { allReleasesLink.href = "#setup"; allReleasesLink.removeAttribute("target"); }
    if (footerRepoLink) { footerRepoLink.href = "#setup"; footerRepoLink.removeAttribute("target"); }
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

  // Hero interactive mock preview tabs
  document.querySelectorAll(".mock-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mock-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".mock-screen").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      const key = btn.dataset.mock;
      const target = document.getElementById(`mock${key.charAt(0).toUpperCase()}${key.slice(1)}`);
      if (target) target.classList.add("active");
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
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch (_) {}
    });
  });

  // Detect visitor OS for recommended card highlight + hero CTA
  function detectOS() {
    const ua = navigator.userAgent.toLowerCase();
    const plat = (navigator.platform || "").toLowerCase();
    if (ua.includes("win")) return { key: "windows", label: "Download for Windows" };
    if (ua.includes("mac") || plat.includes("mac")) return { key: "macos-arm", label: "Download for macOS" };
    if (ua.includes("linux")) return { key: "linux", label: "Download for Linux" };
    return { key: null, label: "Download Sotto" };
  }

  const detected = detectOS();
  if (detected.key) {
    const card = document.querySelector(`.dl-card[data-os="${detected.key}"]`);
    if (card) {
      card.classList.add("recommended");
      const primaryBtnInCard = card.querySelector(".dl-link");
      if (primaryBtnInCard) {
        primaryBtnInCard.classList.remove("btn-secondary");
        primaryBtnInCard.classList.add("btn-primary");
      }
    }
    const label = document.getElementById("primaryDownloadLabel");
    if (label) label.textContent = detected.label;
  }

  // Fallback links point to Releases page when configured
  document.querySelectorAll(".dl-link").forEach((a) => {
    a.href = isConfigured ? `${releasesPage}/latest` : "#setup";
  });

  // Fetch live GitHub Release assets if `githubRepo` is configured
  async function loadLatestRelease() {
    if (!isConfigured) return;
    try {
      const res = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/releases/latest`);
      if (!res.ok) return;
      const rel = await res.json();
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      if (rel.tag_name) {
        if (navVersion) navVersion.textContent = rel.tag_name;
        const meta = document.getElementById("releaseMetaNote");
        if (meta) meta.textContent = `Latest release: ${rel.tag_name} · Built cleanly for Windows, macOS, and Linux.`;
      }

      const matchAsset = (kind) => {
        if (kind === "nsis") return assets.find((x) => /-setup\.exe$/i.test(x.name));
        if (kind === "msi") return assets.find((x) => /\.msi$/i.test(x.name));
        if (kind === "mac-arm") return assets.find((x) => /aarch64.*\.dmg$/i.test(x.name) || /arm64.*\.dmg$/i.test(x.name));
        if (kind === "mac-intel") return assets.find((x) => /(x64|x86_64).*\.dmg$/i.test(x.name));
        if (kind === "appimage") return assets.find((x) => /\.AppImage$/i.test(x.name));
        if (kind === "deb") return assets.find((x) => /\.deb$/i.test(x.name));
        return null;
      };

      document.querySelectorAll(".dl-link").forEach((a) => {
        const hit = matchAsset(a.dataset.asset);
        if (hit && hit.browser_download_url) {
          a.href = hit.browser_download_url;
          const mb = hit.size ? ` (${(hit.size / (1024 * 1024)).toFixed(1)} MB)` : "";
          a.textContent = `Download ${a.dataset.label}${mb}`;
        }
      });

      const primaryKeyMap = { windows: "nsis", "macos-arm": "mac-arm", linux: "appimage" };
      const topMatch = detected.key ? matchAsset(primaryKeyMap[detected.key]) : null;
      if (topMatch && topMatch.browser_download_url) {
        document.getElementById("primaryDownloadBtn").href = topMatch.browser_download_url;
      }
    } catch (_) {
      // Quietly keep Releases fallback link if offline or rate-limited
    }
  }

  loadLatestRelease();
})();
