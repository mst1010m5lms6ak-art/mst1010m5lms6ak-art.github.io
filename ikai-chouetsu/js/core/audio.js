/* 異界超越 — Upgraded Synthesized SE-Only Web Audio Engine (v3.0)
 * Range 0..100%, anti-clipping chain:
 * seBus -> DynamicsCompressor -> trimGain(0.92) -> WaveShaper(tanh, ±0.96, 2x oversample) -> masterGain -> destination
 * Polyphony cap (18), per-SE cooldown, harmonic layering, filter sweeps & element-typed combat acoustics. */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var ctx = null;
  var seBus = null;
  var compressor = null;
  var trimGain = null;
  var softClip = null;
  var masterGain = null;
  var noiseBuf = null;
  var volPct = 100;
  var unlocked = false;
  var lastPlay = Object.create(null);
  var activeVoices = 0;
  var MAX_VOICES = 18;

  function setAudioSessionAmbient() {
    try {
      if (navigator.audioSession && 'type' in navigator.audioSession) {
        navigator.audioSession.type = 'ambient';
      }
    } catch (e) {}
  }

  function makeTanhCurve(drive) {
    var n = 2048;
    var curve = new Float32Array(n);
    var norm = Math.tanh(drive);
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / (n - 1) - 1;
      curve[i] = (Math.tanh(x * drive) / norm) * 0.96;
    }
    return curve;
  }

  function ensureCtx() {
    if (ctx) {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        try { ctx.resume().catch(function () {}); } catch (e) {}
      }
      return ctx;
    }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try {
      setAudioSessionAmbient();
      ctx = new AC();

      seBus = ctx.createGain();
      seBus.gain.value = 0.86;

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -9;
      compressor.knee.value = 9;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.085;

      trimGain = ctx.createGain();
      trimGain.gain.value = 0.92;

      softClip = ctx.createWaveShaper();
      softClip.curve = makeTanhCurve(1.35);
      softClip.oversample = '2x';

      masterGain = ctx.createGain();

      seBus.connect(compressor);
      compressor.connect(trimGain);
      trimGain.connect(softClip);
      softClip.connect(masterGain);
      masterGain.connect(ctx.destination);
      applyVolume();

      // Pre-generate pink-ish textured white noise buffer once (0.45s, zero GC)
      var len = Math.floor(ctx.sampleRate * 0.45);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = noiseBuf.getChannelData(0);
      var prev = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        ch[i] = w * 0.78 + prev * 0.22;
        prev = w;
      }

      ctx.onstatechange = function () {
        if (ctx && ctx.state === 'interrupted') {
          try { ctx.resume().catch(function () {}); } catch (e) {}
        }
      };
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function applyVolume() {
    if (!masterGain || !ctx) return;
    var clamped = Math.max(0, Math.min(100, volPct));
    var g = clamped <= 0 ? 0 : (clamped / 100) * 0.95;
    try {
      masterGain.gain.setTargetAtTime(g, ctx.currentTime, 0.01);
    } catch (e) {
      masterGain.gain.setValueAtTime(g, ctx.currentTime);
    }
  }

  function unlock() {
    var c = ensureCtx();
    if (!c) return;
    try {
      if (c.state !== 'running') c.resume().catch(function () {});
      if (!unlocked) {
        var b = c.createBuffer(1, 1, c.sampleRate);
        var s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
        unlocked = true;
      }
    } catch (e) {}
  }

  function bindUnlockEvents() {
    var handler = function () { unlock(); };
    document.addEventListener('pointerup', handler, { passive: true });
    document.addEventListener('touchend', handler, { passive: true });
    document.addEventListener('click', handler, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        try { ctx.resume().catch(function () {}); } catch (e) {}
      }
    });
  }

  function trackVoice(node) {
    activeVoices += 1;
    node.onended = function () {
      activeVoices = Math.max(0, activeVoices - 1);
      try { node.disconnect(); } catch (e) {}
    };
  }

  function voiceScale() {
    return activeVoices > 12 ? 0.62 : (activeVoices > 8 ? 0.78 : (activeVoices > 5 ? 0.90 : 1.0));
  }

  function tone(c, type, f0, f1, dur, amp, delay, jitter, attack, lpFreq) {
    if (activeVoices >= MAX_VOICES) return;
    var j = jitter ? (1 + (Math.random() - 0.5) * jitter) : 1;
    var t = c.currentTime + (delay || 0);
    var atk = attack || 0.005;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(36, f0 * j), t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(36, f1 * j), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp * voiceScale(), t + Math.min(atk, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (lpFreq) {
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpFreq, t);
      osc.connect(lp);
      lp.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(seBus);
    trackVoice(osc);
    osc.start(t);
    osc.stop(t + dur + 0.018);
  }

  function noise(c, dur, amp, f0, f1, q, delay, fltType) {
    if (!noiseBuf || activeVoices >= MAX_VOICES) return;
    var t = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    var flt = c.createBiquadFilter();
    flt.type = fltType || 'bandpass';
    var jf = 0.95 + Math.random() * 0.10;
    flt.frequency.setValueAtTime(Math.max(80, f0 * jf), t);
    if (f1 && f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(80, f1 * jf), t + dur);
    flt.Q.setValueAtTime(q || 1.1, t);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp * voiceScale(), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(seBus);
    trackVoice(src);
    src.start(t);
    src.stop(t + dur + 0.015);
  }

  function play(name) {
    if (volPct <= 0 || document.hidden) return;
    var now = performance.now();
    var isHit = name === 'hitPhys' || name === 'hitSlash' || name === 'hitBlunt' || name === 'hitPierce' || name === 'hitMag' || name === 'crit' || name.indexOf('hit_') === 0;
    var minGap = isHit ? 48 : 38;
    if (lastPlay[name] && now - lastPlay[name] < minGap) return;
    lastPlay[name] = now;
    var c = ensureCtx();
    if (!c || c.state !== 'running') return;

    switch (name) {
      // Forged brass UI acoustics
      case 'tap':
        tone(c, 'triangle', 760, 1080, 0.044, 0.20, 0, 0.02, 0.003);
        tone(c, 'sine', 1520, 1280, 0.038, 0.08, 0.006, 0.02, 0.002);
        break;
      case 'tab':
        noise(c, 0.028, 0.10, 2600, 3400, 2.4, 0);
        tone(c, 'triangle', 520, 740, 0.048, 0.17, 0, 0.01, 0.003);
        tone(c, 'sine', 1040, 1320, 0.055, 0.12, 0.020, 0.01, 0.003);
        break;

      // Distinct physical hit layers: slash / blunt / pierce / default
      case 'hitSlash':
        noise(c, 0.095, 0.36, 3600, 920, 1.3, 0);
        tone(c, 'sawtooth', 920, 240, 0.075, 0.18, 0, 0.06, 0.002, 2600);
        tone(c, 'triangle', 220, 68, 0.095, 0.30, 0.012, 0.05, 0.003);
        break;
      case 'hitBlunt':
        noise(c, 0.085, 0.42, 680, 240, 0.75, 0, 'lowpass');
        tone(c, 'sine', 165, 44, 0.135, 0.44, 0, 0.05, 0.002);
        tone(c, 'sawtooth', 190, 58, 0.095, 0.24, 0.004, 0.05, 0.002, 820);
        break;
      case 'hitPierce':
        noise(c, 0.072, 0.32, 4200, 1800, 1.8, 0);
        tone(c, 'triangle', 1480, 420, 0.068, 0.24, 0, 0.05, 0.002);
        tone(c, 'sine', 280, 78, 0.088, 0.28, 0.010, 0.04, 0.002);
        break;
      case 'hitPhys':
        noise(c, 0.085, 0.38, 1600, 520, 0.95, 0);
        tone(c, 'sine', 195, 54, 0.115, 0.36, 0, 0.05, 0.002);
        tone(c, 'sawtooth', 320, 88, 0.09, 0.20, 0.004, 0.06, 0.002, 1400);
        break;

      // 6-Element magical impact signatures
      case 'hit_fire':
        noise(c, 0.16, 0.36, 980, 320, 0.75, 0, 'lowpass');
        tone(c, 'sawtooth', 260, 82, 0.14, 0.26, 0, 0.06, 0.004, 1500);
        tone(c, 'triangle', 640, 340, 0.10, 0.16, 0.02, 0.05);
        break;
      case 'hit_water':
        noise(c, 0.14, 0.26, 2200, 760, 2.2, 0);
        tone(c, 'sine', 780, 1320, 0.085, 0.22, 0, 0.04);
        tone(c, 'sine', 1180, 520, 0.13, 0.20, 0.032, 0.04);
        break;
      case 'hit_wind':
        noise(c, 0.14, 0.34, 1400, 3800, 1.9, 0);
        tone(c, 'triangle', 520, 1280, 0.095, 0.20, 0, 0.05);
        tone(c, 'sine', 960, 620, 0.10, 0.14, 0.03, 0.05);
        break;
      case 'hit_light':
        tone(c, 'sine', 1046, 1568, 0.11, 0.22, 0, 0.02);
        tone(c, 'triangle', 1568, 2093, 0.14, 0.18, 0.022, 0.02);
        noise(c, 0.09, 0.16, 3800, 5200, 2.8, 0.01);
        break;
      case 'hit_dark':
        tone(c, 'sawtooth', 180, 62, 0.17, 0.28, 0, 0.04, 0.006, 900);
        tone(c, 'triangle', 466, 208, 0.16, 0.20, 0.025, 0.04);
        noise(c, 0.14, 0.24, 620, 220, 1.4, 0.01);
        break;
      case 'hit_neutral':
      case 'hitMag':
        tone(c, 'sine', 640, 1240, 0.105, 0.24, 0, 0.04);
        tone(c, 'triangle', 980, 420, 0.14, 0.22, 0.028, 0.04);
        noise(c, 0.10, 0.18, 2600, 1400, 2.0, 0.015);
        break;

      case 'crit':
        noise(c, 0.125, 0.46, 2600, 640, 0.85, 0);
        tone(c, 'sine', 220, 48, 0.145, 0.42, 0, 0.04, 0.002);
        tone(c, 'sawtooth', 440, 108, 0.12, 0.28, 0, 0.04, 0.002, 2200);
        tone(c, 'triangle', 1175, 1976, 0.11, 0.22, 0.012, 0.03, 0.002);
        break;

      // 6-element bike rev & turbo boost
      case 'bike':
        tone(c, 'sawtooth', 82, 196, 0.15, 0.28, 0, 0.04, 0.008, 920);
        tone(c, 'sawtooth', 124, 294, 0.16, 0.20, 0.045, 0.04, 0.006, 1350);
        noise(c, 0.18, 0.26, 980, 2200, 1.3, 0.03);
        break;
      case 'bikeUlt':
        tone(c, 'sawtooth', 76, 285, 0.26, 0.30, 0, 0.03, 0.01, 1400);
        tone(c, 'sawtooth', 152, 420, 0.22, 0.20, 0.07, 0.03, 0.008, 1900);
        noise(c, 0.26, 0.32, 820, 3200, 1.1, 0.02);
        break;

      // Quadruped flame wolf Souga dash/howl accent
      case 'wolf':
        noise(c, 0.14, 0.28, 1800, 650, 1.4, 0);
        tone(c, 'triangle', 380, 690, 0.11, 0.22, 0, 0.03, 0.008);
        tone(c, 'sawtooth', 640, 290, 0.16, 0.16, 0.06, 0.03, 0.006, 1600);
        break;

      // Heavy crystalline BREAK shatter
      case 'break':
        noise(c, 0.24, 0.50, 2800, 480, 0.65, 0);
        tone(c, 'sine', 150, 38, 0.26, 0.46, 0, 0, 0.002);
        tone(c, 'square', 220, 56, 0.20, 0.24, 0, 0, 0.002, 1100);
        tone(c, 'triangle', 1568, 620, 0.18, 0.24, 0.018, 0.03);
        tone(c, 'sine', 2093, 1396, 0.16, 0.18, 0.048, 0.03);
        tone(c, 'triangle', 1046, 1760, 0.14, 0.19, 0.09, 0);
        break;

      // Pure crystal arpeggio heal
      case 'heal':
        tone(c, 'sine', 523, 587, 0.12, 0.22, 0, 0.01, 0.008);
        tone(c, 'sine', 659, 784, 0.13, 0.21, 0.048, 0.01, 0.008);
        tone(c, 'sine', 1046, 1175, 0.16, 0.18, 0.096, 0.01, 0.008);
        tone(c, 'triangle', 1568, 1568, 0.18, 0.11, 0.135, 0.01, 0.01);
        break;
      case 'buff':
        tone(c, 'triangle', 440, 659, 0.09, 0.20, 0, 0.015);
        tone(c, 'triangle', 659, 880, 0.11, 0.20, 0.045, 0.015);
        tone(c, 'sine', 1175, 1318, 0.13, 0.14, 0.09, 0.01);
        break;
      case 'cc':
        tone(c, 'square', 784, 294, 0.14, 0.17, 0, 0.03, 0.003, 1800);
        tone(c, 'sine', 523, 196, 0.18, 0.24, 0.032, 0.03);
        break;

      // Majestic Skill 3 Cut-in & Ultimate discharge
      case 'cutin':
        noise(c, 0.19, 0.30, 1200, 4200, 1.5, 0);
        tone(c, 'sawtooth', 262, 523, 0.16, 0.22, 0, 0, 0.006, 1900);
        tone(c, 'triangle', 523, 1046, 0.22, 0.26, 0.038, 0, 0.006);
        tone(c, 'sine', 1046, 1568, 0.24, 0.18, 0.075, 0, 0.006);
        break;
      case 'ult':
        noise(c, 0.26, 0.42, 2200, 420, 0.75, 0);
        tone(c, 'sine', 180, 42, 0.26, 0.40, 0, 0.02, 0.003);
        tone(c, 'sawtooth', 392, 784, 0.18, 0.18, 0.02, 0.02, 0.005, 2200);
        tone(c, 'triangle', 1318, 1760, 0.20, 0.16, 0.05, 0.02);
        break;

      case 'bossWarn':
        tone(c, 'sawtooth', 130, 98, 0.24, 0.30, 0, 0, 0.012, 680);
        tone(c, 'sine', 65, 55, 0.26, 0.34, 0, 0, 0.01);
        tone(c, 'sawtooth', 130, 87, 0.30, 0.32, 0.22, 0, 0.012, 680);
        break;
      case 'matchPing':
        tone(c, 'sine', 880, 1318, 0.09, 0.18, 0, 0);
        break;
      case 'matchFound':
        tone(c, 'triangle', 587, 880, 0.11, 0.24, 0, 0);
        tone(c, 'triangle', 880, 1318, 0.18, 0.26, 0.075, 0);
        tone(c, 'sine', 1760, 1760, 0.14, 0.14, 0.12, 0);
        break;
      case 'win':
        tone(c, 'triangle', 523, 523, 0.11, 0.22, 0, 0);
        tone(c, 'triangle', 659, 659, 0.11, 0.22, 0.085, 0);
        tone(c, 'triangle', 784, 784, 0.12, 0.22, 0.17, 0);
        tone(c, 'triangle', 1046, 1046, 0.30, 0.28, 0.255, 0);
        tone(c, 'sine', 1568, 1568, 0.26, 0.15, 0.27, 0);
        break;
      case 'lose':
        tone(c, 'triangle', 330, 294, 0.18, 0.24, 0, 0);
        tone(c, 'triangle', 262, 196, 0.30, 0.26, 0.16, 0);
        break;
      case 'coin':
        tone(c, 'triangle', 1046, 1396, 0.07, 0.18, 0, 0.015);
        tone(c, 'sine', 1568, 2093, 0.13, 0.20, 0.042, 0.015);
        break;
      case 'forge':
        noise(c, 0.09, 0.32, 3400, 1600, 2.2, 0);
        tone(c, 'triangle', 880, 1760, 0.16, 0.24, 0, 0, 0.002);
        tone(c, 'sine', 1318, 2093, 0.22, 0.22, 0.055, 0, 0.003);
        tone(c, 'sine', 2637, 2637, 0.16, 0.10, 0.085, 0, 0.004);
        break;
      case 'err':
        tone(c, 'square', 220, 150, 0.11, 0.17, 0, 0, 0.003, 900);
        break;
      default:
        break;
    }
  }

  function setVolume(pct) {
    volPct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    applyVolume();
  }

  bindUnlockEvents();

  IKAI.AUDIO = Object.freeze({
    unlock: unlock,
    play: play,
    setVolume: setVolume,
    getVolume: function () { return volPct; }
  });
})(window);
