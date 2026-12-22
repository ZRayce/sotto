/* Sotto v2 Call Companion Hub (Google Meet, Discord, Zoom, Teams, Slack, Jitsi, any URL) */
(function () {
  function normalizeUrl(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) return "";
    if (/^(https?|discord|zoommtg|zoomus|msteams|slack):\/\//i.test(trimmed)) {
      return trimmed;
    }
    if (/^[a-z0-9-]+\.[a-z]{2,}/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    // Google Meet bare room code (e.g. abc-defg-hij)
    if (/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(trimmed)) {
      return `https://meet.google.com/${trimmed.toLowerCase()}`;
    }
    return trimmed;
  }

  function detectPlatform(raw) {
    const url = normalizeUrl(raw).toLowerCase();
    if (!url) return null;
    if (url.includes("meet.google.com")) return "Google Meet";
    if (url.startsWith("discord://") || url.includes("discord.com") || url.includes("discord.gg")) return "Discord";
    if (url.startsWith("zoommtg://") || url.startsWith("zoomus://") || url.includes("zoom.us")) return "Zoom";
    if (url.startsWith("msteams://") || url.includes("teams.microsoft.com") || url.includes("teams.live.com")) return "Microsoft Teams";
    if (url.startsWith("slack://") || url.includes("slack.com")) return "Slack";
    if (url.includes("webex.com")) return "Webex";
    if (url.includes("jit.si")) return "Jitsi Meet";
    if (url.includes("whereby.com")) return "Whereby";
    return "Web Call";
  }

  async function launchUrl(raw, tauriCore) {
    const url = normalizeUrl(raw);
    if (!url) throw new Error("Paste a meeting link or room code first.");
    if (!/^(https?|discord|zoommtg|zoomus|msteams|slack):\/\//i.test(url)) {
      throw new Error("Unsupported link format. Use https://, discord://, zoommtg://, msteams://, or a Meet code.");
    }
    if (tauriCore) {
      await tauriCore.invoke("open_call_url", { url });
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    return url;
  }

  window.SottoCalls = { normalizeUrl, detectPlatform, launchUrl };
})();
