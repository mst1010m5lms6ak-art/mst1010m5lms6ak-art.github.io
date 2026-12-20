window.Sloppers.define("core/audio-engine", function () {
  "use strict";

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let seGain = null;
  let compressor = null;
  let noiseBuffer = null;
  let silentBuffer = null;

  let unlocked = false;
  let bgmVol = 0.45;
  let seVol = 0.65;
  let bgmMute = false;
  let seMute = false;
  let isHidden = false;

  let currentTrack = null;
  let schedRaf = null;
  let nextNoteTime = 0;
  let stepIdx = 0;
  let activeSeVoices = 0;
  const MAX_SE_VOICES = 10;

  // 幻想×SF×近未来混在の温かみある5曲（和音パッド＋アルペジオ＋ベース＋パーカッション）
  const TRACKS = {
    hub: {
      stepSec: 0.22,
      leadWave: "triangle",
      padWave: "sine",
      bassWave: "triangle",
      lead: [261.63, 0, 329.63, 392.0, 493.88, 0, 392.0, 329.63, 293.66, 0, 349.23, 440.0, 392.0, 0, 329.63, 293.66],
      pad:  [196.0, 0, 0, 0, 246.94, 0, 0, 0, 220.0, 0, 0, 0, 196.0, 0, 0, 0],
      bass: [130.81, 0, 0, 130.81, 146.83, 0, 0, 0, 110.0, 0, 0, 110.0, 130.81, 0, 146.83, 0],
      hat:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1]
    },
    battle: {
      stepSec: 0.135,
      leadWave: "triangle",
      padWave: "sawtooth",
      bassWave: "sawtooth",
      lead: [329.63, 392.0, 440.0, 0, 493.88, 440.0, 392.0, 329.63, 293.66, 329.63, 392.0, 440.0, 523.25, 493.88, 440.0, 392.0],
      pad:  [220.0, 0, 261.63, 0, 246.94, 0, 220.0, 0, 196.0, 0, 246.94, 0, 261.63, 0, 246.94, 0],
      bass: [110.0, 110.0, 0, 110.0, 130.81, 0, 146.83, 146.83, 98.0, 98.0, 0, 98.0, 130.81, 146.83, 164.81, 0],
      hat:  [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1]
    },
    boss: {
      stepSec: 0.12,
      leadWave: "sawtooth",
      padWave: "triangle",
      bassWave: "sawtooth",
      lead: [220.0, 261.63, 311.13, 329.63, 311.13, 261.63, 220.0, 196.0, 220.0, 329.63, 392.0, 440.0, 392.0, 329.63, 311.13, 293.66],
      pad:  [164.81, 0, 196.0, 0, 155.56, 0, 164.81, 0, 164.81, 0, 220.0, 0, 196.0, 0, 185.0, 0],
      bass: [82.41, 82.41, 98.0, 82.41, 73.42, 73.42, 82.41, 0, 82.41, 82.41, 110.0, 98.0, 82.41, 73.42, 65.41, 73.42],
      hat:  [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1]
    },
    arena: {
      stepSec: 0.128,
      leadWave: "triangle",
      padWave: "sine",
      bassWave: "triangle",
      lead: [392.0, 0, 466.16, 523.25, 0, 587.33, 523.25, 466.16, 392.0, 466.16, 523.25, 622.25, 587.33, 0, 523.25, 466.16],
      pad:  [261.63, 0, 0, 311.13, 0, 0, 293.66, 0, 233.08, 0, 0, 261.63, 0, 0, 293.66, 0],
      bass: [130.81, 0, 130.81, 155.56, 174.61, 0, 155.56, 130.81, 116.54, 0, 116.54, 130.81, 155.56, 174.61, 196.0, 0],
      hat:  [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0]
    },
    result: {
      stepSec: 0.185,
      leadWave: "triangle",
      padWave: "sine",
      bassWave: "sine",
      lead: [392.0, 493.88, 587.33, 0, 523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 493.88, 523.25, 0, 587.33, 0],
      pad:  [293.66, 0, 0, 0, 329.63, 0, 0, 0, 392.0, 0, 0, 0, 293.66, 0, 0, 0],
      bass: [196.0, 0, 196.0, 0, 130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0, 196.0, 0, 196.0, 0],
      hat:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0]
    }
  };

  function configureAudioSessionAmbient() {
    // 本体マナーモード厳守（消音スイッチON時は鳴らさない：ambient）
    if (typeof navigator !== "undefined" && navigator.audioSession) {
      try {
        navigator.audioSession.type = "ambient";
      } catch (e) {}
    }
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    configureAudioSessionAmbient();

    ctx = new AudioCtx();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(5.5, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.14, ctx.currentTime);

    masterGain = ctx.createGain();
    bgmGain = ctx.createGain();
    seGain = ctx.createGain();

    bgmGain.connect(compressor);
    seGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // ノイズ＆iOSプライミング無音バッファ事前生成（GC回避）
    const len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    silentBuffer = ctx.createBuffer(1, 1, Math.min(22050, ctx.sampleRate));

    // iOS interrupted / suspended からの自動復帰ハンドラ
    ctx.onstatechange = function () {
      if (!ctx || isHidden) return;
      if (ctx.state === "running") {
        unlocked = true;
        applyGains();
        if (currentTrack && !schedRaf) startSequencer();
      } else if (unlocked && (ctx.state === "suspended" || ctx.state === "interrupted")) {
        ctx.resume().catch(function () {});
      }
    };

    applyGains();
    return ctx;
  }

  function primeSilentBuffer() {
    if (!ctx || !silentBuffer) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = silentBuffer;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) {}
  }

  function applyGains() {
    if (!ctx || !masterGain || !bgmGain || !seGain) return;
    const now = ctx.currentTime;
    const masterTarget = isHidden ? 0.0001 : 0.88;
    const bgmTarget = bgmMute ? 0.0001 : Math.max(0.0001, bgmVol * 0.36);
    const seTarget = seMute ? 0.0001 : Math.max(0.0001, seVol * 0.54);

    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(masterTarget, now, 0.025);
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setTargetAtTime(bgmTarget, now, 0.025);
    seGain.gain.cancelScheduledValues(now);
    seGain.gain.setTargetAtTime(seTarget, now, 0.02);
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return;
    configureAudioSessionAmbient();
    if (c.state !== "running") {
      try {
        const p = c.resume();
        if (p && typeof p.then === "function") {
          p.then(function () {
            unlocked = true;
            applyGains();
            if (currentTrack && !schedRaf && !isHidden) startSequencer();
          }).catch(function () {});
        }
      } catch (e) {}
    }
    primeSilentBuffer();
    if (c.state === "running") {
      unlocked = true;
      applyGains();
      if (currentTrack && !schedRaf && !isHidden) startSequencer();
    }
  }

  function isReady() {
    return Boolean(ctx && ctx.state === "running" && !isHidden);
  }

  function scheduleTone(dest, startTime, wave, freqStart, freqEnd, dur, peak, filterFreq, detuneCents) {
    if (!ctx || !dest || isHidden || !Number.isFinite(freqStart) || freqStart <= 20) return;
    const t0 = Math.max(ctx.currentTime, startTime);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (detuneCents) osc.detune.setValueAtTime(detuneCents, t0);
    if (freqEnd && Number.isFinite(freqEnd) && freqEnd > 20 && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    }

    const atk = Math.min(0.014, dur * 0.22);
    const safePeak = Math.max(0.001, Math.min(0.55, peak));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(safePeak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (filterFreq) {
      const flt = ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  function scheduleNoise(dest, startTime, dur, peak, filterType, filterFreq) {
    if (!ctx || !dest || !noiseBuffer || isHidden) return;
    const t0 = Math.max(ctx.currentTime, startTime);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType || "highpass";
    flt.frequency.setValueAtTime(filterFreq || 3200, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.001, peak), t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // requestAnimationFrame 先読みスケジューラ（iOS Safari の setInterval ジッタ根絶）
  function schedulerLoop() {
    schedRaf = null;
    if (!currentTrack || !TRACKS[currentTrack] || isHidden) return;
    if (!ctx || ctx.state !== "running") return;

    const tr = TRACKS[currentTrack];
    const now = ctx.currentTime;
    if (nextNoteTime < now - 0.15) nextNoteTime = now + 0.03;

    const lookahead = 0.095;
    while (nextNoteTime < now + lookahead) {
      if (!bgmMute) {
        const idx = stepIdx % 16;
        const lf = tr.lead[idx];
        const pf = tr.pad[idx];
        const bf = tr.bass[idx];
        const ht = tr.hat[idx];
        const s = tr.stepSec;

        if (lf > 0) {
          scheduleTone(bgmGain, nextNoteTime, tr.leadWave, lf, lf, s * 0.88, 0.125, 1900, 0);
          scheduleTone(bgmGain, nextNoteTime, "sine", lf * 2, lf * 2, s * 0.55, 0.032, 2400, 4);
        }
        if (pf > 0) {
          scheduleTone(bgmGain, nextNoteTime, tr.padWave, pf, pf, s * 2.4, 0.055, 1100, -5);
        }
        if (bf > 0) {
          scheduleTone(bgmGain, nextNoteTime, tr.bassWave, bf, bf, s * 0.92, 0.16, 480, 0);
        }
        if (ht) {
          scheduleNoise(bgmGain, nextNoteTime, 0.03, 0.036, "highpass", 4600);
        }
      }
      nextNoteTime += tr.stepSec;
      stepIdx++;
    }

    schedRaf = requestAnimationFrame(schedulerLoop);
  }

  function startSequencer() {
    stopSequencer();
    if (!currentTrack || !TRACKS[currentTrack] || isHidden || !ctx || ctx.state !== "running") return;
    stepIdx = 0;
    nextNoteTime = ctx.currentTime + 0.03;
    schedRaf = requestAnimationFrame(schedulerLoop);
  }

  function stopSequencer() {
    if (schedRaf) {
      cancelAnimationFrame(schedRaf);
      schedRaf = null;
    }
  }

  function playBgm(trackName) {
    if (!TRACKS[trackName]) return;
    if (currentTrack === trackName && schedRaf) return;
    currentTrack = trackName;
    if (isReady()) {
      startSequencer();
    }
  }

  function playSe(kind) {
    if (seMute || isHidden) return;
    if (!ctx) return;
    if (ctx.state !== "running") {
      ctx.resume().catch(function () {});
      return;
    }
    if (activeSeVoices >= MAX_SE_VOICES) return;
    activeSeVoices++;
    setTimeout(function () {
      activeSeVoices = Math.max(0, activeSeVoices - 1);
    }, 105);

    const now = ctx.currentTime;
    switch (kind) {
      case "tap":
        scheduleTone(seGain, now, "triangle", 640, 480, 0.042, 0.15, 2400, 0);
        break;
      case "tab":
        scheduleTone(seGain, now, "triangle", 520, 700, 0.05, 0.14, 2600, 0);
        break;
      case "confirm":
        scheduleTone(seGain, now, "triangle", 540, 810, 0.075, 0.19, 2800, 0);
        scheduleTone(seGain, now + 0.04, "sine", 810, 1080, 0.08, 0.11, 3200, 0);
        break;
      case "error":
        scheduleTone(seGain, now, "sawtooth", 210, 148, 0.11, 0.14, 820, 0);
        break;
      case "hit_phys":
        scheduleNoise(seGain, now, 0.065, 0.22, "bandpass", 1300);
        scheduleTone(seGain, now, "triangle", 185, 68, 0.08, 0.24, 860, 0);
        break;
      case "hit_mag":
        scheduleTone(seGain, now, "sine", 740, 340, 0.12, 0.2, 3000, 0);
        scheduleTone(seGain, now, "triangle", 988, 520, 0.11, 0.13, 3000, 6);
        break;
      case "crit":
        scheduleNoise(seGain, now, 0.08, 0.23, "highpass", 1900);
        scheduleTone(seGain, now, "triangle", 480, 960, 0.1, 0.21, 3400, 0);
        scheduleTone(seGain, now + 0.03, "sine", 960, 1320, 0.09, 0.14, 3600, 0);
        break;
      case "heal":
        scheduleTone(seGain, now, "sine", 523.25, 659.25, 0.13, 0.17, 2600, 0);
        scheduleTone(seGain, now + 0.05, "sine", 659.25, 783.99, 0.15, 0.15, 2800, 0);
        break;
      case "buff":
        scheduleTone(seGain, now, "triangle", 440, 660, 0.11, 0.16, 2600, 0);
        break;
      case "debuff":
        scheduleTone(seGain, now, "sawtooth", 340, 185, 0.12, 0.14, 1150, 0);
        break;
      case "break":
        scheduleNoise(seGain, now, 0.16, 0.29, "bandpass", 920);
        scheduleTone(seGain, now, "sawtooth", 310, 92, 0.2, 0.24, 1450, 0);
        scheduleTone(seGain, now + 0.05, "triangle", 784, 1175, 0.14, 0.18, 3400, 0);
        break;
      case "ko":
        scheduleTone(seGain, now, "triangle", 250, 82, 0.16, 0.2, 1000, 0);
        break;
      case "upgrade":
        scheduleTone(seGain, now, "triangle", 493.88, 659.25, 0.09, 0.18, 3000, 0);
        scheduleTone(seGain, now + 0.065, "triangle", 659.25, 987.77, 0.13, 0.2, 3400, 0);
        break;
      case "drop_low":
        scheduleTone(seGain, now, "triangle", 660, 880, 0.085, 0.15, 2800, 0);
        break;
      case "drop_high":
        scheduleTone(seGain, now, "triangle", 587.33, 880, 0.11, 0.2, 3200, 0);
        scheduleTone(seGain, now + 0.08, "triangle", 880, 1174.66, 0.16, 0.2, 3600, 0);
        break;
      case "drop_mythic":
        scheduleTone(seGain, now, "triangle", 523.25, 659.25, 0.11, 0.21, 3400, 0);
        scheduleTone(seGain, now + 0.075, "triangle", 659.25, 783.99, 0.13, 0.21, 3600, 0);
        scheduleTone(seGain, now + 0.15, "triangle", 783.99, 1046.5, 0.22, 0.23, 3800, 5);
        break;
      case "loop_done":
        scheduleTone(seGain, now, "triangle", 440, 554.37, 0.11, 0.18, 3000, 0);
        scheduleTone(seGain, now + 0.09, "triangle", 659.25, 880, 0.18, 0.2, 3400, 0);
        break;
      default:
        scheduleTone(seGain, now, "triangle", 560, 520, 0.048, 0.13, 2200, 0);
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
    } else if (ctx) {
      if (ctx.state !== "running") {
        ctx.resume().then(function () {
          if (currentTrack && !schedRaf) startSequencer();
        }).catch(function () {});
      } else if (currentTrack && !schedRaf) {
        startSequencer();
      }
    }
  }

  return {
    unlock: unlock,
    isReady: isReady,
    playBgm: playBgm,
    playSe: playSe,
    applySettings: applySettings,
    setHidden: setHidden
  };
});
