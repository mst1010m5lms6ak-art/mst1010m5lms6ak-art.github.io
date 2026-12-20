window.Sloppers.define("core/audio-engine", function () {
  "use strict";

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let seGain = null;
  let compressor = null;
  let noiseBuffer = null;

  let unlocked = false;
  let bgmVol = 0.45;
  let seVol = 0.65;
  let bgmMute = false;
  let seMute = false;
  let isHidden = false;

  let currentTrack = null;
  let bgmTimer = null;
  let stepIdx = 0;
  let activeSeVoices = 0;
  const MAX_SE_VOICES = 10;

  const TRACKS = {
    hub: {
      tempoMs: 240,
      leadWave: "triangle",
      bassWave: "sine",
      lead: [261.63, 0, 329.63, 392.0, 0, 349.23, 329.63, 293.66, 261.63, 0, 392.0, 440.0, 392.0, 0, 329.63, 0],
      bass: [130.81, 0, 0, 0, 146.83, 0, 0, 0, 110.0, 0, 0, 0, 130.81, 0, 146.83, 0],
      hat:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]
    },
    battle: {
      tempoMs: 145,
      leadWave: "square",
      bassWave: "sawtooth",
      lead: [329.63, 392.0, 440.0, 0, 493.88, 440.0, 392.0, 329.63, 293.66, 329.63, 392.0, 0, 523.25, 493.88, 440.0, 392.0],
      bass: [110.0, 110.0, 0, 110.0, 130.81, 0, 146.83, 146.83, 98.0, 98.0, 0, 98.0, 130.81, 146.83, 164.81, 0],
      hat:  [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1]
    },
    boss: {
      tempoMs: 128,
      leadWave: "sawtooth",
      bassWave: "sawtooth",
      lead: [220.0, 261.63, 311.13, 329.63, 311.13, 261.63, 220.0, 196.0, 220.0, 329.63, 392.0, 440.0, 392.0, 329.63, 311.13, 293.66],
      bass: [82.41, 82.41, 98.0, 82.41, 73.42, 73.42, 82.41, 0, 82.41, 82.41, 110.0, 98.0, 82.41, 73.42, 65.41, 73.42],
      hat:  [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1]
    },
    arena: {
      tempoMs: 135,
      leadWave: "square",
      bassWave: "triangle",
      lead: [392.0, 0, 466.16, 523.25, 0, 587.33, 523.25, 466.16, 392.0, 466.16, 523.25, 622.25, 587.33, 0, 523.25, 466.16],
      bass: [130.81, 0, 130.81, 155.56, 174.61, 0, 155.56, 130.81, 116.54, 0, 116.54, 130.81, 155.56, 174.61, 196.0, 0],
      hat:  [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0]
    },
    result: {
      tempoMs: 195,
      leadWave: "triangle",
      bassWave: "sine",
      lead: [392.0, 493.88, 587.33, 0, 523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 493.88, 523.25, 0, 587.33, 0],
      bass: [196.0, 0, 196.0, 0, 130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0, 196.0, 0, 196.0, 0],
      hat:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0]
    }
  };

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(6, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.14, ctx.currentTime);

    masterGain = ctx.createGain();
    bgmGain = ctx.createGain();
    seGain = ctx.createGain();

    bgmGain.connect(compressor);
    seGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // ノイズバッファ事前生成（GC回避）
    const len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }

    applyGains();
    return ctx;
  }

  function applyGains() {
    if (!ctx || !masterGain || !bgmGain || !seGain) return;
    const now = ctx.currentTime;
    const masterTarget = isHidden ? 0.0001 : 0.85;
    const bgmTarget = bgmMute ? 0.0001 : Math.max(0.0001, bgmVol * 0.34);
    const seTarget = seMute ? 0.0001 : Math.max(0.0001, seVol * 0.52);

    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(masterTarget, now, 0.03);
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setTargetAtTime(bgmTarget, now, 0.03);
    seGain.gain.cancelScheduledValues(now);
    seGain.gain.setTargetAtTime(seTarget, now, 0.02);
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === "suspended") {
      c.resume().catch(function () {});
    }
    unlocked = true;
    applyGains();
    if (currentTrack && !bgmTimer) {
      startSequencer();
    }
  }

  function playTone(dest, wave, freqStart, freqEnd, dur, peak, filterFreq) {
    if (!ctx || !dest || isHidden || !Number.isFinite(freqStart) || freqStart <= 20) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && Number.isFinite(freqEnd) && freqEnd > 20 && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
    }

    const atk = Math.min(0.012, dur * 0.25);
    const safePeak = Math.max(0.001, Math.min(0.6, peak));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(safePeak, now + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (filterFreq) {
      const flt = ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(filterFreq, now);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoise(dest, dur, peak, filterType, filterFreq) {
    if (!ctx || !dest || !noiseBuffer || isHidden) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType || "highpass";
    flt.frequency.setValueAtTime(filterFreq || 2600, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.001, peak), now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function startSequencer() {
    stopSequencer();
    if (!currentTrack || !TRACKS[currentTrack] || !unlocked || isHidden) return;
    const tr = TRACKS[currentTrack];
    stepIdx = 0;
    bgmTimer = setInterval(function () {
      if (!ctx || ctx.state !== "running" || bgmMute || isHidden) return;
      const idx = stepIdx % 16;
      const lf = tr.lead[idx];
      const bf = tr.bass[idx];
      const ht = tr.hat[idx];
      const stepSec = tr.tempoMs / 1000;
      if (lf > 0) playTone(bgmGain, tr.leadWave, lf, lf, stepSec * 0.85, 0.14, 2100);
      if (bf > 0) playTone(bgmGain, tr.bassWave, bf, bf, stepSec * 0.92, 0.18, 620);
      if (ht) playNoise(bgmGain, 0.035, 0.045, "highpass", 4200);
      stepIdx++;
    }, tr.tempoMs);
  }

  function stopSequencer() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function playBgm(trackName) {
    if (!TRACKS[trackName]) return;
    if (currentTrack === trackName && bgmTimer) return;
    currentTrack = trackName;
    if (unlocked && !isHidden) {
      startSequencer();
    }
  }

  function playSe(kind) {
    if (!unlocked || seMute || isHidden || !ctx || ctx.state !== "running") return;
    if (activeSeVoices >= MAX_SE_VOICES) return;
    activeSeVoices++;
    setTimeout(function () {
      activeSeVoices = Math.max(0, activeSeVoices - 1);
    }, 120);

    switch (kind) {
      case "tap":
        playTone(seGain, "triangle", 620, 480, 0.045, 0.18, 2800);
        break;
      case "tab":
        playTone(seGain, "triangle", 520, 680, 0.055, 0.16, 3000);
        break;
      case "confirm":
        playTone(seGain, "triangle", 540, 820, 0.09, 0.22, 3200);
        break;
      case "error":
        playTone(seGain, "sawtooth", 210, 150, 0.12, 0.16, 900);
        break;
      case "hit_phys":
        playNoise(seGain, 0.07, 0.24, "bandpass", 1400);
        playTone(seGain, "triangle", 190, 72, 0.085, 0.26, 900);
        break;
      case "hit_mag":
        playTone(seGain, "sine", 740, 320, 0.14, 0.22, 3400);
        playTone(seGain, "triangle", 980, 520, 0.12, 0.14, 3400);
        break;
      case "crit":
        playNoise(seGain, 0.09, 0.26, "highpass", 1800);
        playTone(seGain, "sawtooth", 440, 880, 0.11, 0.22, 3600);
        break;
      case "heal":
        playTone(seGain, "sine", 523.25, 659.25, 0.14, 0.18, 3000);
        setTimeout(function () { playTone(seGain, "sine", 659.25, 783.99, 0.16, 0.16, 3000); }, 55);
        break;
      case "buff":
        playTone(seGain, "triangle", 440, 660, 0.12, 0.18, 2800);
        break;
      case "debuff":
        playTone(seGain, "sawtooth", 360, 190, 0.13, 0.16, 1300);
        break;
      case "break":
        playNoise(seGain, 0.18, 0.32, "bandpass", 950);
        playTone(seGain, "sawtooth", 320, 95, 0.22, 0.28, 1600);
        setTimeout(function () { playTone(seGain, "triangle", 780, 1180, 0.15, 0.2, 3600); }, 60);
        break;
      case "ko":
        playTone(seGain, "triangle", 260, 85, 0.18, 0.22, 1100);
        break;
      case "upgrade":
        playTone(seGain, "triangle", 493.88, 659.25, 0.1, 0.2, 3200);
        setTimeout(function () { playTone(seGain, "triangle", 659.25, 987.77, 0.14, 0.22, 3600); }, 70);
        break;
      case "drop_low":
        playTone(seGain, "triangle", 660, 880, 0.09, 0.16, 3000);
        break;
      case "drop_high":
        playTone(seGain, "triangle", 587.33, 880, 0.12, 0.22, 3400);
        setTimeout(function () { playTone(seGain, "triangle", 880, 1174.66, 0.18, 0.22, 3800); }, 85);
        break;
      case "drop_mythic":
        playTone(seGain, "triangle", 523.25, 659.25, 0.12, 0.24, 3800);
        setTimeout(function () { playTone(seGain, "triangle", 659.25, 783.99, 0.14, 0.24, 3800); }, 80);
        setTimeout(function () { playTone(seGain, "triangle", 783.99, 1046.5, 0.24, 0.26, 4000); }, 160);
        break;
      case "loop_done":
        playTone(seGain, "triangle", 440, 554.37, 0.12, 0.2, 3200);
        setTimeout(function () { playTone(seGain, "triangle", 659.25, 880, 0.2, 0.22, 3600); }, 100);
        break;
      default:
        playTone(seGain, "triangle", 560, 520, 0.05, 0.14, 2400);
    }
  }

  function applySettings(settings) {
    if (!settings) return;
    bgmVol = Number(settings.bgmVol);
    seVol = Number(settings.seVol);
    if (!Number.isFinite(bgmVol)) bgmVol = 0.45;
    if (!Number.isFinite(seVol)) seVol = 0.65;
    bgmMute = Boolean(settings.bgmMute);
    seMute = Boolean(settings.seMute);
    applyGains();
  }

  function setHidden(hidden) {
    isHidden = Boolean(hidden);
    applyGains();
    if (isHidden) {
      stopSequencer();
    } else if (unlocked && currentTrack) {
      startSequencer();
    }
  }

  return {
    unlock: unlock,
    playBgm: playBgm,
    playSe: playSe,
    applySettings: applySettings,
    setHidden: setHidden
  };
});
