/* Sotto v2 synthesized glass SFX (zero external audio files) */
(function () {
  let ctx = null;
  let enabled = true;
  let volume = 0.6;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type = "sine", peak = 0.04, delay = 0) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.025, now + duration);
      const amp = Math.max(0.001, peak * volume);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (_) {}
  }

  window.SottoAudio = {
    configure(opts) {
      if (typeof opts.enabled === "boolean") enabled = opts.enabled;
      if (typeof opts.volume === "number") volume = Math.min(1, Math.max(0, opts.volume));
    },
    open() { tone(520, 0.085, "sine", 0.038, 0); tone(780, 0.11, "sine", 0.03, 0.032); },
    close() { tone(620, 0.075, "sine", 0.03, 0); tone(420, 0.09, "sine", 0.025, 0.028); },
    tab() { tone(690, 0.04, "triangle", 0.018, 0); },
    copy() { tone(880, 0.06, "sine", 0.024, 0); tone(1170, 0.08, "sine", 0.02, 0.038); },
    clear() { tone(340, 0.08, "triangle", 0.024, 0); },
    lock() { tone(440, 0.06, "sine", 0.024, 0); tone(330, 0.085, "sine", 0.022, 0.04); },
    listenStart() { tone(523.25, 0.08, "sine", 0.034, 0); tone(659.25, 0.11, "sine", 0.03, 0.055); },
    listenStop() { tone(587.33, 0.07, "sine", 0.026, 0); tone(440, 0.1, "sine", 0.024, 0.045); },
    aiDone() { tone(659.25, 0.09, "sine", 0.028, 0); tone(987.77, 0.12, "sine", 0.022, 0.05); },
    dragSnap() { tone(490, 0.045, "sine", 0.018, 0); },
    toggle(on) { tone(on ? 720 : 480, 0.055, "sine", 0.025, 0); },
    test() { tone(587.33, 0.09, "sine", 0.038, 0); tone(880, 0.12, "sine", 0.03, 0.055); }
  };
})();
