/* Sotto v3 Voice Pipeline:
 * - Groq Cloud Whisper (verbose_json segment filtering + zero temp)
 * - Local Whisper HTTP (100% offline 16kHz PCM WAV + whisper.cpp / OpenAI format)
 * - Live Web Speech API (confidence check + duplicate guard)
 * Includes echoCancellation, VAD energy gate, leading/trailing silence trim,
 * pause-aware chunk flush, overlap dedup & Whisper hallucination rejection.
 */
(function () {
  const PHANTOM_PATTERNS = [
    /^(thank you|thanks) for watching[.!]*$/i,
    /^please subscribe[.!]*$/i,
    /^like and subscribe[.!]*$/i,
    /^subtitles? by\b/i,
    /^translated by\b/i,
    /\bamara\.org\b/i,
    /^mbc news\b/i,
    /^you$/i,
    /^\.+$/,
    /^\[.*(music|applause|laughter|silence|blank).*\]$/i,
    /^\(.*(music|applause|laughter|silence).*\)$/i
  ];

  let active = false;
  let engineUsed = "webspeech";
  let recognition = null;
  let restartTimer = null;
  let mediaStream = null;
  let audioCtx = null;
  let analyser = null;
  let levelRaf = null;
  let whisperProcessor = null;
  let whisperBuffer = [];
  let whisperSampleRate = 48000;
  let chunkStartAt = 0;
  let lastLoudAt = 0;
  let checkTimer = null;
  let whisperBusy = false;
  let skippedNoiseCount = 0;
  let prevTailWords = [];
  let lastFinalText = "";
  let callbacks = {};
  let config = {
    engine: "webspeech",
    lang: "en-US",
    deviceId: "",
    vocabulary: "",
    filterStrict: true,
    groqApiKey: "",
    groqWhisperModel: "whisper-large-v3-turbo",
    whisperUrl: "http://127.0.0.1:8080/inference",
    whisperChunkSec: 6
  };

  function resampleAndTrim(samples, inputRate) {
    const targetRate = 16000;
    const ratio = inputRate / targetRate;
    const outLen = Math.max(1, Math.floor(samples.length / ratio));
    const resampled = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(samples.length - 1, Math.floor(i * ratio));
      resampled[i] = Math.max(-1, Math.min(1, samples[idx]));
    }

    // Compute rolling 20ms frame RMS to trim leading/trailing silence (huge hallucination win!)
    const win = Math.floor(targetRate * 0.02); // 320 samples
    const frames = Math.floor(outLen / win);
    if (frames < 5) return { pcm: null, rms: 0, leadSilenceSec: 0, activeRatio: 0 };

    const thresh = 0.012;
    let firstSpeech = -1;
    let lastSpeech = -1;
    let activeFrames = 0;
    let totalEnergy = 0;
    let peak = 0;

    for (let f = 0; f < frames; f++) {
      let sum = 0;
      const start = f * win;
      for (let j = 0; j < win; j++) {
        const s = resampled[start + j];
        const a = Math.abs(s);
        if (a > peak) peak = a;
        sum += s * s;
      }
      const fRms = Math.sqrt(sum / win);
      totalEnergy += sum;
      if (fRms >= thresh) {
        activeFrames++;
        if (firstSpeech === -1) firstSpeech = f;
        lastSpeech = f;
      }
    }

    const overallRms = Math.sqrt(totalEnergy / (frames * win));
    const activeRatio = activeFrames / frames;
    if (firstSpeech === -1 || activeFrames < 4 || peak < 0.035) {
      return { pcm: null, rms: overallRms, leadSilenceSec: frames * 0.02, activeRatio };
    }

    const pad = 8; // 160ms gentle cushion around speech
    const trimStart = Math.max(0, (firstSpeech - pad) * win);
    const trimEnd = Math.min(outLen, (lastSpeech + pad + 1) * win);
    const slice = resampled.subarray(trimStart, trimEnd);
    const leadSilenceSec = firstSpeech * 0.02;

    const int16 = new Int16Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      int16[i] = slice[i] < 0 ? slice[i] * 0x8000 : slice[i] * 0x7fff;
    }
    return { pcm: int16, rms: overallRms, leadSilenceSec, activeRatio };
  }

  function encodeWavFromInt16(pcm, sampleRate = 16000) {
    const buffer = new ArrayBuffer(44 + pcm.length * 2);
    const view = new DataView(buffer);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + pcm.length * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, pcm.length * 2, true);
    let off = 44;
    for (let i = 0; i < pcm.length; i++, off += 2) view.setInt16(off, pcm[i], true);
    return new Blob([buffer], { type: "audio/wav" });
  }

  function isRepetitiveLoop(text) {
    // Detects "yes yes yes yes" or repeated 3+ word n-gram hallucinations
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length >= 6) {
      const uniq = new Set(words).size;
      if (uniq / words.length < 0.32) return true;
    }
    return /\b(\w+(?:\s+\w+){0,2})\b(?:\s+\1){3,}/i.test(text);
  }

  function filterWhisperText(payload, strict) {
    // Handle verbose_json with segment confidence metadata (Groq Whisper + compatible servers)
    if (Array.isArray(payload.segments) && payload.segments.length) {
      const kept = [];
      let rejected = 0;
      for (const seg of payload.segments) {
        const text = (seg.text || "").trim();
        if (!text) continue;
        const dur = Math.max(0, (Number(seg.end) || 0) - (Number(seg.start) || 0));
        const noSpeech = typeof seg.no_speech_prob === "number" ? seg.no_speech_prob : null;
        const avgLogp = typeof seg.avg_logprob === "number" ? seg.avg_logprob : null;
        const comp = typeof seg.compression_ratio === "number" ? seg.compression_ratio : null;

        if (comp !== null && comp > 2.4) { rejected++; continue; }
        if (isRepetitiveLoop(text)) { rejected++; continue; }

        if (strict) {
          if (noSpeech !== null && noSpeech >= 0.6 && dur < 3.0) { rejected++; continue; }
          if (noSpeech !== null && noSpeech >= 0.78) { rejected++; continue; }
          if (avgLogp !== null && avgLogp < -1.05 && text.length < 40) { rejected++; continue; }
        }

        const isPhantom = PHANTOM_PATTERNS.some((re) => re.test(text));
        if (isPhantom) {
          const uncertain = noSpeech === null ? dur < 2.2 : (noSpeech >= 0.32 || (avgLogp !== null && avgLogp < -0.55));
          if (uncertain || text.length < 18) { rejected++; continue; }
        }
        kept.push(text);
      }
      return { text: kept.join(" ").trim(), rejected };
    }

    // Plain JSON fallback (e.g., older whisper.cpp responses without segment arrays)
    const raw = (payload.text || "").trim();
    if (!raw) return { text: "", rejected: 0 };
    if (isRepetitiveLoop(raw)) return { text: "", rejected: 1 };
    if (strict && PHANTOM_PATTERNS.some((re) => re.test(raw))) return { text: "", rejected: 1 };
    return { text: raw, rejected: 0 };
  }

  function dedupeOverlap(text) {
    const words = text.split(/\s+/).filter(Boolean);
    if (!words.length) return "";
    // Remove up to 4 leading words matching tail of previous chunk
    const maxCheck = Math.min(4, prevTailWords.length, words.length);
    let drop = 0;
    for (let k = maxCheck; k >= 1; k--) {
      const tail = prevTailWords.slice(-k).join(" ").toLowerCase();
      const head = words.slice(0, k).join(" ").toLowerCase().replace(/[.,!?]+$/g, "");
      if (tail.replace(/[.,!?]+$/g, "") === head) {
        drop = k;
        break;
      }
    }
    const clean = drop ? words.slice(drop) : words;
    prevTailWords = words.slice(-5);
    return clean.join(" ").trim();
  }

  function emitStats() {
    if (callbacks.onStats) callbacks.onStats({ skipped: skippedNoiseCount });
  }

  function startLevelMeter(stream) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const source = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!active || !analyser) return;
        analyser.getByteFrequencyData(data);
        const avg = (data[1] + data[2] + data[3] + data[5] + data[8]) / (5 * 255);
        if (avg > 0.14) lastLoudAt = performance.now();
        if (callbacks.onLevels) {
          callbacks.onLevels([data[1] / 255, data[3] / 255, data[5] / 255, data[8] / 255, data[11] / 255], avg > 0.12);
        }
        levelRaf = requestAnimationFrame(tick);
      };
      tick();
    } catch (_) {}
  }

  function stopTracks() {
    cancelAnimationFrame(levelRaf);
    levelRaf = null;
    if (checkTimer) { clearInterval(checkTimer); checkTimer = null; }
    if (whisperProcessor) {
      try { whisperProcessor.disconnect(); } catch (_) {}
      whisperProcessor.onaudioprocess = null;
      whisperProcessor = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (audioCtx) {
      try { audioCtx.close(); } catch (_) {}
      audioCtx = null;
    }
    analyser = null;
    whisperBuffer = [];
  }

  async function flushWhisperChunk() {
    if (whisperBusy || !whisperBuffer.length) return;
    const chunks = whisperBuffer;
    whisperBuffer = [];
    chunkStartAt = performance.now();

    const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
    if (totalLen < whisperSampleRate * 0.6) return;

    const merged = new Float32Array(totalLen);
    let pos = 0;
    for (const c of chunks) { merged.set(c, pos); pos += c.length; }

    const { pcm, leadSilenceSec } = resampleAndTrim(merged, whisperSampleRate);
    if (!pcm || pcm.length < 4000) {
      skippedNoiseCount++;
      emitStats();
      if (callbacks.onInterim) callbacks.onInterim("Quiet — waiting for speech…");
      return;
    }

    const wavBlob = encodeWavFromInt16(pcm, 16000);
    const isGroq = engineUsed === "groq_whisper";
    const endpoint = isGroq
      ? "https://api.groq.com/openai/v1/audio/transcriptions"
      : (config.whisperUrl || "http://127.0.0.1:8080/inference").trim();

    if (isGroq && !config.groqApiKey.trim()) {
      stop();
      if (callbacks.onError) callbacks.onError("Add your Groq API key in More -> AI Providers to use Groq Whisper.");
      return;
    }

    whisperBusy = true;
    if (callbacks.onInterim) callbacks.onInterim(isGroq ? "Transcribing (Groq Whisper)…" : "Transcribing locally…");

    try {
      const form = new FormData();
      form.append("file", wavBlob, "chunk.wav");
      form.append("response_format", "verbose_json");
      form.append("temperature", "0");

      const langIso = (config.lang || "en").split("-")[0].trim().toLowerCase();
      if (langIso && langIso.length === 2) form.append("language", langIso);

      // Only pass custom glossary when speech isn't preceded by long silence (prevents prompt echo!)
      const vocab = (config.vocabulary || "").trim();
      if (vocab && leadSilenceSec < 1.5) {
        form.append("prompt", vocab.slice(0, 220));
      }

      const headers = {};
      if (isGroq) {
        form.append("model", config.groqWhisperModel || "whisper-large-v3-turbo");
        form.append("timestamp_granularities[]", "segment");
        headers["Authorization"] = `Bearer ${config.groqApiKey.trim()}`;
      }

      const res = await fetch(endpoint, { method: "POST", headers, body: form });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status}${body ? `: ${body.slice(0, 100)}` : ""}`);
      }
      const payload = await res.json();
      const { text, rejected } = filterWhisperText(payload, Boolean(config.filterStrict));
      if (rejected > 0) {
        skippedNoiseCount += rejected;
        emitStats();
      }
      if (text) {
        const deduped = dedupeOverlap(text);
        if (deduped && deduped !== lastFinalText) {
          lastFinalText = deduped;
          if (callbacks.onFinal) callbacks.onFinal(deduped);
        }
      }
      if (callbacks.onInterim) {
        callbacks.onInterim(isGroq ? "Listening (Groq Whisper)…" : "Listening (Local Whisper)…");
      }
    } catch (err) {
      if (callbacks.onError) {
        callbacks.onError(
          isGroq
            ? `Groq Whisper failed: ${err.message}`
            : `Local Whisper unreachable (${endpoint}): ${err.message}`
        );
      }
    } finally {
      whisperBusy = false;
    }
  }

  function audioConstraints() {
    const base = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    };
    if (config.deviceId) base.deviceId = { exact: config.deviceId };
    return { audio: base };
  }

  async function startWhisperEngine() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Microphone capture is unavailable here.");
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia(audioConstraints());
    } catch (_) {
      // Retry without exact deviceId if previous mic was unplugged
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
    }

    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    whisperSampleRate = audioCtx.sampleRate || 48000;
    const source = audioCtx.createMediaStreamSource(mediaStream);

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      if (!active || !analyser) return;
      analyser.getByteFrequencyData(data);
      const avg = (data[1] + data[2] + data[3] + data[5] + data[8]) / (5 * 255);
      if (avg > 0.14) lastLoudAt = performance.now();
      if (callbacks.onLevels) {
        callbacks.onLevels([data[1] / 255, data[3] / 255, data[5] / 255, data[8] / 255, data[11] / 255], avg > 0.12);
      }
      levelRaf = requestAnimationFrame(tick);
    };
    tick();

    whisperProcessor = audioCtx.createScriptProcessor(4096, 1, 1);
    whisperProcessor.onaudioprocess = (ev) => {
      if (!active) return;
      whisperBuffer.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
    };
    source.connect(whisperProcessor);
    whisperProcessor.connect(audioCtx.destination);

    chunkStartAt = performance.now();
    const targetMs = Math.max(4000, Math.min(15000, (config.whisperChunkSec || 6) * 1000));
    // Pause-aware flush: waits briefly (+1.6s) if user is mid-sentence so words aren't sliced in half
    checkTimer = setInterval(() => {
      const elapsed = performance.now() - chunkStartAt;
      const silenceGap = performance.now() - lastLoudAt;
      if (elapsed >= targetMs && (silenceGap > 420 || elapsed >= targetMs + 1600)) {
        flushWhisperChunk();
      }
    }, 350);

    if (callbacks.onInterim) {
      callbacks.onInterim(
        engineUsed === "groq_whisper" ? "Listening (Groq Whisper)…" : "Listening (Local Whisper)…"
      );
    }
  }

  async function startWebSpeech() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      throw new Error("Live Speech API unavailable. Choose Groq Whisper or Local Whisper in More -> Voice.");
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia(audioConstraints());
      startLevelMeter(mediaStream);
    } catch (_) {}

    recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = config.lang || "en-US";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const alt = event.results[i][0];
        const chunk = (alt.transcript || "").trim();
        const conf = typeof alt.confidence === "number" ? alt.confidence : 1;
        if (event.results[i].isFinal) {
          if (config.filterStrict && conf > 0 && conf < 0.35) {
            skippedNoiseCount++;
            emitStats();
            continue;
          }
          if (chunk && chunk !== lastFinalText) {
            lastFinalText = chunk;
            if (callbacks.onFinal) callbacks.onFinal(chunk);
          }
        } else {
          interim += (interim ? " " : "") + chunk;
        }
      }
      if (callbacks.onInterim) callbacks.onInterim(interim.trim() || "Listening… speak naturally");
    };

    recognition.onerror = (event) => {
      const code = event.error || "unknown";
      if (code === "no-speech" || code === "aborted") return;
      if (code === "network") {
        stop();
        if (callbacks.onError) {
          callbacks.onError("Edge Speech returned a network error. Switch Voice Engine to Groq Whisper (fast) or Local Whisper (offline).");
        }
        return;
      }
      if (code === "not-allowed" || code === "service-not-allowed") {
        stop();
        if (callbacks.onError) callbacks.onError("Microphone permission denied.");
        return;
      }
      if (callbacks.onError) callbacks.onError(`Voice notice: ${code}`);
    };

    recognition.onend = () => {
      if (active && recognition) {
        clearTimeout(restartTimer);
        restartTimer = setTimeout(() => {
          if (!active || !recognition) return;
          try { recognition.start(); } catch (_) {}
        }, 280);
      }
    };

    recognition.start();
    if (callbacks.onInterim) callbacks.onInterim("Listening… speak naturally");
  }

  async function listAudioInputs() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === "audioinput");
    } catch (_) {
      return [];
    }
  }

  async function start(nextConfig, cbs) {
    if (active) stop();
    config = { ...config, ...(nextConfig || {}) };
    callbacks = cbs || {};
    skippedNoiseCount = 0;
    prevTailWords = [];
    lastFinalText = "";
    lastLoudAt = 0;
    active = true;
    engineUsed = config.engine || "webspeech";
    emitStats();

    try {
      if (engineUsed === "groq_whisper" || engineUsed === "whisper") {
        await startWhisperEngine();
      } else {
        await startWebSpeech();
      }
      if (callbacks.onState) callbacks.onState(true, engineUsed);
      return true;
    } catch (err) {
      stop();
      if (callbacks.onError) callbacks.onError(err.message);
      return false;
    }
  }

  function stop() {
    const wasActive = active;
    active = false;
    clearTimeout(restartTimer);
    if ((engineUsed === "whisper" || engineUsed === "groq_whisper") && whisperBuffer.length) {
      flushWhisperChunk();
    }
    if (recognition) {
      try {
        recognition.onend = null;
        recognition.stop();
      } catch (_) {}
      recognition = null;
    }
    stopTracks();
    if (wasActive && callbacks.onState) callbacks.onState(false, engineUsed);
  }

  window.SottoVoice = { isActive: () => active, listAudioInputs, start, stop };
})();
