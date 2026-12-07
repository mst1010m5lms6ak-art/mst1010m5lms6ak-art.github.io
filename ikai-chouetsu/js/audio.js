/* ============================================================================
   audio.js — Zero-External-Asset Web Audio API Synth (BGM & Layered SE)
   - STRICT anti-clipping architecture:
     * Master DynamicsCompressorNode + conservative 0.46 headroom ceiling
     * Strict 7-voice polyphony cap with graceful fade-steal
     * Click-free ADSR ramps (exponentialRampToValueAtTime -> 0.0001)
     * Full node disconnect() on end (zero CPU leak / heat!)
   - iOS Safari synchronous resume() unlock & visibilitychange auto-resume
   - Respects iPhone silent switch (ambient session)
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let seGain = null;
  let compressor = null;
  let noiseBuf = null;
  let unlocked = false;

  const MAX_VOICES = 7;
  const activeVoices = [];

  // Lightweight area-specific musical scales (Hz) — warm, restrained, never harsh!
  const BGM_SCALES = {
    dusk:      { tempo: 440, notes: [220, 261.63, 293.66, 329.63, 392.00, 329.63, 293.66, 261.63], bass: [110, 110, 98, 130.81] },
    aqua:      { tempo: 490, notes: [261.63, 293.66, 349.23, 392.00, 440.00, 392.00, 349.23, 293.66], bass: [130.81, 116.54, 130.81, 98.00] },
    breeze:    { tempo: 390, notes: [293.66, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63], bass: [146.83, 130.81, 110.00, 146.83] },
    sanctuary: { tempo: 470, notes: [246.94, 293.66, 369.99, 440.00, 493.88, 440.00, 369.99, 329.63], bass: [123.47, 98.00, 110.00, 123.47] },
    night:     { tempo: 430, notes: [196.00, 233.08, 261.63, 311.13, 349.23, 311.13, 261.63, 233.08], bass: [98.00, 87.31, 103.83, 98.00] },
    astral:    { tempo: 460, notes: [220.00, 246.94, 329.63, 392.00, 493.88, 392.00, 329.63, 246.94], bass: [110.00, 98.00, 130.81, 123.47] },
  };
  let curMood = 'dusk';
  let bgmTimer = 0;
  let bgmStep = 0;
  let hidden = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      // Respect iOS silent switch gently
      try {
        if (navigator.audioSession && 'type' in navigator.audioSession) {
          navigator.audioSession.type = 'ambient';
        }
      } catch {}

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(20, ctx.currentTime);
      compressor.ratio.setValueAtTime(10, ctx.currentTime);
      compressor.attack.setValueAtTime(0.002, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.46, ctx.currentTime);

      bgmGain = ctx.createGain();
      seGain = ctx.createGain();

      bgmGain.connect(compressor);
      seGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Single pre-generated soft pink-ish noise buffer reused for all SE (zero allocation!)
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + w * 0.055;
        b1 = 0.96 * b1 + w * 0.12;
        b2 = 0.85 * b2 + w * 0.25;
        ch[i] = Math.max(-0.9, Math.min(0.9, (b0 + b1 + b2 + w * 0.18) * 0.55));
      }

      applyVolumes();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  // Must be called synchronously inside a pointerdown / click handler on iOS Safari!
  function unlock() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      try { c.resume(); } catch {}
    }
    if (!unlocked) {
      unlocked = true;
      startBgmLoop();
    }
  }

  function applyVolumes() {
    if (!ctx || !bgmGain || !seGain) return;
    const s = IKAI.state && IKAI.state.get() ? IKAI.state.get().settings : { bgmVol: 35, seVol: 60, muted: false };
    const now = ctx.currentTime;
    const bgmT = s.muted || hidden ? 0.0001 : Math.max(0.0001, (s.bgmVol / 100) * 0.24);
    const seT  = s.muted || hidden ? 0.0001 : Math.max(0.0001, (s.seVol / 100) * 0.58);
    bgmGain.gain.cancelScheduledValues(now);
    seGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setTargetAtTime(bgmT, now, 0.03);
    seGain.gain.setTargetAtTime(seT, now, 0.02);
  }

  function trackVoice(stopFn) {
    while (activeVoices.length >= MAX_VOICES) {
      const oldest = activeVoices.shift();
      try { oldest(); } catch {}
    }
    activeVoices.push(stopFn);
  }

  function removeVoice(stopFn) {
    const i = activeVoices.indexOf(stopFn);
    if (i !== -1) activeVoices.splice(i, 1);
  }

  function playTone(opts) {
    if (!ctx || ctx.state !== 'running' || hidden) return;
    const s = IKAI.state && IKAI.state.get() ? IKAI.state.get().settings : null;
    if (s && s.muted) return;
    const bus = opts.bus === 'bgm' ? bgmGain : seGain;
    if (!bus) return;
    const vol = opts.bus === 'bgm' ? (s ? s.bgmVol : 35) : (s ? s.seVol : 60);
    if (vol <= 0) return;

    const now = ctx.currentTime + (opts.delay || 0);
    const dur = Math.max(0.03, opts.dur || 0.14);
    const peak = Math.min(0.45, Math.max(0.002, opts.gain || 0.18));
    const atk = Math.min(dur * 0.4, opts.atk || 0.008);

    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = opts.type || 'triangle';
    osc.frequency.setValueAtTime(Math.max(40, opts.f0 || 220), now);
    if (opts.f1 && opts.f1 !== opts.f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.f1), now + dur * (opts.pitchDecay || 0.85));
    }

    flt.type = opts.filterType || 'lowpass';
    flt.frequency.setValueAtTime(opts.cut0 || 1800, now);
    if (opts.cut1) flt.frequency.exponentialRampToValueAtTime(Math.max(120, opts.cut1), now + dur);
    flt.Q.setValueAtTime(opts.q || 0.9, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(flt);
    flt.connect(env);
    env.connect(bus);

    let done = false;
    const stopNow = () => {
      if (done) return;
      done = true;
      removeVoice(stopNow);
      try {
        const t = ctx.currentTime;
        env.gain.cancelScheduledValues(t);
        env.gain.setTargetAtTime(0.0001, t, 0.008);
        osc.stop(t + 0.03);
      } catch {}
    };
    if (opts.bus !== 'bgm') trackVoice(stopNow);

    osc.onended = () => {
      done = true;
      removeVoice(stopNow);
      try { osc.disconnect(); flt.disconnect(); env.disconnect(); } catch {}
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoise(opts) {
    if (!ctx || !noiseBuf || ctx.state !== 'running' || hidden) return;
    const s = IKAI.state && IKAI.state.get() ? IKAI.state.get().settings : null;
    if (s && (s.muted || s.seVol <= 0)) return;

    const now = ctx.currentTime + (opts.delay || 0);
    const dur = Math.min(0.45, Math.max(0.02, opts.dur || 0.09));
    const peak = Math.min(0.32, Math.max(0.002, opts.gain || 0.14));

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = opts.filterType || 'bandpass';
    flt.frequency.setValueAtTime(opts.cut0 || 1200, now);
    if (opts.cut1) flt.frequency.exponentialRampToValueAtTime(Math.max(150, opts.cut1), now + dur);
    flt.Q.setValueAtTime(opts.q || 1.2, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(env);
    env.connect(seGain);

    let done = false;
    const stopNow = () => {
      if (done) return;
      done = true;
      removeVoice(stopNow);
      try { src.stop(ctx.currentTime + 0.01); } catch {}
    };
    trackVoice(stopNow);
    src.onended = () => {
      done = true;
      removeVoice(stopNow);
      try { src.disconnect(); flt.disconnect(); env.disconnect(); } catch {}
    };
    src.start(now, Math.random() * 0.08, dur + 0.02);
  }

  /* ---------- Soft Procedural SE Palette ---------- */
  function playSe(kind) {
    if (!ctx || ctx.state !== 'running' || hidden) return;
    switch (kind) {
      case 'tap':
        playTone({ type: 'triangle', f0: 520, f1: 380, dur: 0.045, gain: 0.11, cut0: 1900 });
        break;
      case 'confirm':
        playTone({ type: 'triangle', f0: 440, f1: 587, dur: 0.08, gain: 0.13, cut0: 2100 });
        playTone({ type: 'sine', f0: 660, f1: 880, dur: 0.11, delay: 0.04, gain: 0.10, cut0: 2400 });
        break;
      case 'locked':
        playTone({ type: 'triangle', f0: 170, f1: 120, dur: 0.09, gain: 0.12, cut0: 700 });
        break;
      case 'coin':
        playTone({ type: 'sine', f0: 880, f1: 1175, dur: 0.09, gain: 0.11, cut0: 3200 });
        playTone({ type: 'sine', f0: 1318, f1: 1568, dur: 0.14, delay: 0.055, gain: 0.09, cut0: 3200 });
        break;
      case 'hit':
        playTone({ type: 'sine', f0: 165, f1: 56, dur: 0.10, gain: 0.22, atk: 0.004, cut0: 800 });
        playNoise({ dur: 0.065, gain: 0.14, cut0: 1800, cut1: 550, filterType: 'lowpass' });
        break;
      case 'crit':
        playTone({ type: 'sine', f0: 230, f1: 62, dur: 0.14, gain: 0.26, atk: 0.003, cut0: 1100 });
        playTone({ type: 'triangle', f0: 680, f1: 420, dur: 0.09, gain: 0.14, cut0: 2400 });
        playNoise({ dur: 0.09, gain: 0.18, cut0: 2600, cut1: 700, filterType: 'bandpass' });
        break;
      case 'mag':
        playTone({ type: 'sine', f0: 380, f1: 620, dur: 0.14, gain: 0.16, cut0: 2200 });
        playNoise({ dur: 0.10, gain: 0.10, cut0: 2400, cut1: 900, filterType: 'bandpass' });
        break;
      case 'heal':
        playTone({ type: 'sine', f0: 523.25, f1: 523.25, dur: 0.18, gain: 0.12, cut0: 2400 });
        playTone({ type: 'sine', f0: 659.25, f1: 659.25, dur: 0.18, delay: 0.06, gain: 0.11, cut0: 2400 });
        playTone({ type: 'sine', f0: 783.99, f1: 783.99, dur: 0.24, delay: 0.12, gain: 0.10, cut0: 2600 });
        break;
      case 'buff':
        playTone({ type: 'triangle', f0: 392, f1: 523.25, dur: 0.14, gain: 0.12, cut0: 1900 });
        break;
      case 'break':
        // Deep resonant impact + warm brass chord (no harsh distortion!)
        playTone({ type: 'sine', f0: 140, f1: 44, dur: 0.28, gain: 0.30, atk: 0.003, cut0: 600 });
        playNoise({ dur: 0.16, gain: 0.20, cut0: 2200, cut1: 380, filterType: 'lowpass' });
        playTone({ type: 'triangle', f0: 587.33, f1: 440, dur: 0.24, delay: 0.03, gain: 0.13, cut0: 1800 });
        break;
      case 'cutin':
        // Brief low pre-echo swell + crisp metallic ring
        playTone({ type: 'sine', f0: 110, f1: 220, dur: 0.22, gain: 0.18, atk: 0.02, cut0: 900 });
        playTone({ type: 'triangle', f0: 440, f1: 659.25, dur: 0.20, delay: 0.04, gain: 0.13, cut0: 2200 });
        break;
      case 'skill3':
        // Pre-echo bass drop -> authoritative heavy hit synced with hitstop!
        playTone({ type: 'sine', f0: 180, f1: 46, dur: 0.32, gain: 0.30, atk: 0.004, cut0: 750 });
        playNoise({ dur: 0.22, gain: 0.19, cut0: 2400, cut1: 320, filterType: 'lowpass' });
        playTone({ type: 'triangle', f0: 330, f1: 660, dur: 0.20, delay: 0.02, gain: 0.12, cut0: 2100 });
        break;
      case 'boss':
        playTone({ type: 'sawtooth', f0: 98, f1: 82.4, dur: 0.38, gain: 0.16, atk: 0.03, cut0: 420, cut1: 240 });
        playTone({ type: 'triangle', f0: 146.8, f1: 123.5, dur: 0.36, delay: 0.18, gain: 0.14, cut0: 520 });
        break;
      case 'win':
        [392, 493.88, 587.33, 783.99].forEach((f, i) => {
          playTone({ type: 'triangle', f0: f, f1: f, dur: 0.24, delay: i * 0.085, gain: 0.11, cut0: 2000 });
        });
        break;
      case 'lose':
        [293.66, 261.63, 220].forEach((f, i) => {
          playTone({ type: 'triangle', f0: f, f1: f * 0.96, dur: 0.28, delay: i * 0.12, gain: 0.11, cut0: 900 });
        });
        break;
    }
  }

  /* ---------- Ultra-lightweight Area Ambient BGM ---------- */
  function setBgmMood(mood) {
    if (BGM_SCALES[mood]) curMood = mood;
  }

  function tickBgm() {
    if (!unlocked || hidden) return;
    const sc = BGM_SCALES[curMood] || BGM_SCALES.dusk;
    const s = IKAI.state && IKAI.state.get() ? IKAI.state.get().settings : null;
    if (ctx && ctx.state === 'running' && s && !s.muted && s.bgmVol > 0) {
      const nIdx = bgmStep % sc.notes.length;
      const note = sc.notes[nIdx];
      // Play soft mellow triangle arpeggio note with warm low-pass envelope
      if (bgmStep % 2 === 0 || nIdx === 5) {
        playTone({
          bus: 'bgm', type: 'triangle',
          f0: note, f1: note,
          dur: (sc.tempo / 1000) * 1.45,
          atk: 0.035, gain: 0.16,
          cut0: 950, cut1: 420,
        });
      }
      // Subtle grounded warm sine bass every 4 steps
      if (bgmStep % 4 === 0) {
        const bNote = sc.bass[Math.floor(bgmStep / 4) % sc.bass.length];
        playTone({
          bus: 'bgm', type: 'sine',
          f0: bNote, f1: bNote,
          dur: (sc.tempo / 1000) * 3.4,
          atk: 0.06, gain: 0.22,
          cut0: 360,
        });
      }
      bgmStep++;
    }
    bgmTimer = setTimeout(tickBgm, sc.tempo);
  }

  function startBgmLoop() {
    clearTimeout(bgmTimer);
    bgmTimer = setTimeout(tickBgm, 240);
  }

  function setHidden(isHidden) {
    hidden = Boolean(isHidden);
    applyVolumes();
    if (hidden) {
      clearTimeout(bgmTimer);
      bgmTimer = 0;
    } else if (unlocked) {
      if (ctx && ctx.state === 'suspended') {
        try { ctx.resume(); } catch {}
      }
      startBgmLoop();
    }
  }

  IKAI.audio = Object.freeze({
    unlock,
    applyVolumes,
    playSe,
    setBgmMood,
    setHidden,
  });
})();
