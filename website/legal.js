/* Shared theme toggle & clean route handling for legal pages */
(function () {
  const THEME_KEY = "sotto.site.theme";
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") {
    document.documentElement.setAttribute("data-theme", saved);
  }
  if (window.location.protocol !== "file:") {
    document.querySelectorAll('a[href="index.html"]').forEach((a) => { a.href = "/"; });
    document.querySelectorAll('a[href="terms.html"]').forEach((a) => { a.href = "/terms"; });
    document.querySelectorAll('a[href="privacy.html"]').forEach((a) => { a.href = "/privacy"; });
  }
  document.getElementById("themeToggle")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = cur ? (cur === "dark" ? "light" : "dark") : (prefersDark ? "light" : "dark");
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  });
})();
