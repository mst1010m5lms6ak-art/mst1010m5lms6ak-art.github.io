'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let ctx = null;
  let bgmVol = 0.35;
  let seVol = 0.55;
  let activeBgm = 'none';
  let bgmTimer = null;
  let bgmStep = 0;
  let activeVoices = 0;
  const MAX_VOICES = 14;
  let unlocked = false;

  // Respect hardware silent switch (default ambient behavior on iOS) while guaranteeing
  // reliable playback whenever NOT in silent mode AND volume > 0% (recovers from suspended AND interrupted!)
  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      ctx.addEventListener('statechange', () => {
        if (ctx && ctx.state === 'running' && activeBgm !== 'none' && bgmVol > 0 && !bgmTimer && !document.hidden) {
          startBgmLoop();
        }
      });
    }
    if (ctx.state !== 'running') {
      // Must be invoked synchronously inside user gesture stack (covers both 'suspended' and iOS 'interrupted')
      try {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }
    if (!unlocked && ctx) {
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        unlocked = true;
      } catch (_) {}
    }
    return ctx;
  }

  function bindUnlockEvents() {
    const kick = () => {
      ensureContext();
      if (activeBgm !== 'none' && bgmVol > 0 && !bgmTimer && !document.hidden) {
        startBgmLoop();
      }
    };
    ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((ev) => {
      document.addEventListener(ev, kick, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopBgmLoop();
        if (ctx && ctx.state === 'running') {
          try { ctx.suspend().catch(() => {}); } catch (_) {}
        }
      } else {
        if (ctx && ctx.state !== 'running') {
          try { ctx.resume().catch(() => {}); } catch (_) {}
        }
        if (activeBgm !== 'none' && bgmVol > 0) startBgmLoop();
      }
    });
  }

  function tone(freq, dur, type, vol, freqEnd, delay) {
    if (vol <= 0 || document.hidden || activeVoices >= MAX_VOICES) return;
    const ac = ensureContext();
    if (!ac || ac.state !== 'running') return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(Math.min(0.45, vol), t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    activeVoices++;
    osc.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, hpFreq, delay) {
    if (vol <= 0 || document.hidden || activeVoices >= MAX_VOICES) return;
    const ac = ensureContext();
    if (!ac || ac.state !== 'running') return;
    const t0 = ac.currentTime + (delay || 0);
    const len = Math.max(128, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(hpFreq || 600, t0);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(Math.min(0.35, vol), t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    activeVoices++;
    src.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
    src.start(t0);
  }

  function playSe(kind, extra) {
    if (seVol <= 0) return;
    const v = seVol * 0.36;
    const stepShift = extra ? Math.pow(1.06, Math.min(8, extra)) : 1;

    switch (kind) {
      case 'tap':
        tone(680, 0.045, 'triangle', v * 0.7, 920);
        break;
      case 'confirm':
        tone(520, 0.06, 'square', v * 0.6, 780);
        tone(780, 0.09, 'triangle', v * 0.75, 1040, 0.04);
        break;
      case 'cancel':
        tone(420, 0.07, 'triangle', v * 0.65, 260);
        break;
      case 'hit_0': // Fire
        noiseBurst(0.11, v * 0.9, 320);
        tone(220 * stepShift, 0.12, 'sawtooth', v * 0.8, 95);
        break;
      case 'hit_1': // Water
        tone(560 * stepShift, 0.08, 'sine', v * 0.85, 920);
        tone(340 * stepShift, 0.12, 'triangle', v * 0.7, 210, 0.03);
        break;
      case 'hit_2': // Wind
        noiseBurst(0.09, v * 0.75, 1800);
        tone(760 * stepShift, 0.08, 'triangle', v * 0.7, 420);
        break;
      case 'hit_3': // Light
        tone(880 * stepShift, 0.08, 'triangle', v * 0.8, 1320);
        tone(1320 * stepShift, 0.10, 'sine', v * 0.65, 1760, 0.03);
        break;
      case 'hit_4': // Dark
        tone(190 * stepShift, 0.14, 'sawtooth', v * 0.85, 82);
        tone(310 * stepShift, 0.11, 'square', v * 0.45, 140, 0.02);
        break;
      case 'hit_5': // Null
      default:
        noiseBurst(0.06, v * 0.7, 900);
        tone(320 * stepShift, 0.08, 'square', v * 0.75, 140);
        break;
      case 'buff':
        tone(523, 0.07, 'triangle', v * 0.75, 659);
        tone(659, 0.09, 'triangle', v * 0.8, 784, 0.05);
        tone(1046, 0.12, 'sine', v * 0.65, 1175, 0.10);
        break;
      case 'debuff':
        tone(360, 0.09, 'sawtooth', v * 0.65, 220);
        tone(240, 0.12, 'square', v * 0.55, 140, 0.06);
        break;
      case 'heal':
        tone(587, 0.08, 'sine', v * 0.75, 740);
        tone(880, 0.12, 'triangle', v * 0.75, 1175, 0.05);
        break;
      case 'break':
        noiseBurst(0.16, v * 1.0, 1200);
        tone(960, 0.08, 'square', v * 0.9, 480);
        tone(1440, 0.16, 'triangle', v * 0.85, 720, 0.05);
        break;
      case 'skill3':
        tone(440, 0.09, 'sawtooth', v * 0.7, 660);
        tone(660, 0.12, 'triangle', v * 0.85, 990, 0.06);
        tone(990, 0.18, 'square', v * 0.7, 1320, 0.12);
        break;
      case 'summon_pull':
        tone(330, 0.12, 'triangle', v * 0.7, 440);
        tone(440, 0.14, 'triangle', v * 0.75, 660, 0.10);
        tone(660, 0.18, 'sine', v * 0.85, 990, 0.22);
        break;
      case 'summon_high':
        [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.14, 'triangle', v * 0.85, f * 1.02, i * 0.06));
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', v * 0.8, f, i * 0.08));
        break;
    }
  }

  // Lightweight Procedural Chiptune BGM Patterns (low CPU, zero audio assets)
  const BGM_PATTERNS = {
    home: {
      tempo: 260,
      mel: [523, 0, 659, 587, 523, 0, 440, 494, 523, 659, 784, 0, 659, 587, 523, 0],
      bas: [262, 0, 262, 0, 220, 0, 220, 0, 175, 0, 196, 0, 262, 0, 196, 0]
    },
    battle: {
      tempo: 175,
      mel: [440, 523, 587, 659, 587, 523, 494, 440, 523, 587, 659, 784, 659, 587, 523, 494],
      bas: [220, 220, 175, 175, 196, 196, 165, 165, 220, 220, 196, 196, 175, 175, 165, 196]
    },
    boss: {
      tempo: 155,
      mel: [330, 392, 440, 466, 440, 392, 330, 311, 330, 440, 523, 587, 523, 466, 440, 392],
      bas: [165, 165, 147, 165, 131, 131, 147, 165, 165, 165, 175, 165, 147, 131, 123, 147]
    },
    summon: {
      tempo: 220,
      mel: [523, 659, 784, 988, 1046, 988, 784, 659, 587, 740, 880, 1175, 1046, 880, 784, 659],
      bas: [262, 0, 330, 0, 392, 0, 330, 0, 294, 0, 370, 0, 392, 0, 330, 0]
    }
  };

  function stopBgmLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function startBgmLoop() {
    stopBgmLoop();
    if (bgmVol <= 0 || activeBgm === 'none' || document.hidden) return;
    const pat = BGM_PATTERNS[activeBgm];
    if (!pat) return;
    bgmTimer = setInterval(() => {
      if (bgmVol <= 0 || document.hidden || !ctx || ctx.state !== 'running') return;
      const idx = bgmStep++ % pat.mel.length;
      const m = pat.mel[idx];
      const b = pat.bas[idx];
      if (m) tone(m, pat.tempo * 0.00085, 'triangle', bgmVol * 0.14);
      if (b) tone(b, pat.tempo * 0.0009, 'sine', bgmVol * 0.11);
    }, pat.tempo);
  }

  function setBgm(mode) {
    if (activeBgm === mode && bgmTimer) return;
    activeBgm = mode || 'none';
    bgmStep = 0;
    if (activeBgm === 'none' || bgmVol <= 0) stopBgmLoop();
    else startBgmLoop();
  }

  function setVolumes(bgm, se) {
    bgmVol = G.CryptoSave.clampNum(bgm, 0, 1, 0.35);
    seVol = G.CryptoSave.clampNum(se, 0, 1, 0.55);
    if (bgmVol <= 0) stopBgmLoop();
    else if (activeBgm !== 'none') {
      ensureContext();
      startBgmLoop();
    }
  }

  function getVolumes() {
    return { bgm: bgmVol, se: seVol };
  }

  G.Audio = {
    init: bindUnlockEvents,
    ensureContext,
    playSe,
    setBgm,
    setVolumes,
    getVolumes
  };
})(window.GAME);
