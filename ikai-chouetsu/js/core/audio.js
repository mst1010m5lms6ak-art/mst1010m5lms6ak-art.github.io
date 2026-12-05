/* 異界超越 — Synthesized SE-only Web Audio engine
 * Range 0..100% (previous 100% gain = new MAX), anti-clipping chain:
 * seBus -> DynamicsCompressor -> makeupTrim -> WaveShaper(tanh soft-clipper) -> masterGain -> destination
 * Plus polyphony cap, per-SE cooldown, and subtle pitch jitter to avoid phase-sum clipping on multi-hits. */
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
  var volPct = 100; // 0..100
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
      seBus.gain.value = 0.88;

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -8;
      compressor.knee.value = 8;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.09;

      // Compensate Web Audio DynamicsCompressor built-in makeup gain so peaks never exceed 0 dBFS
      trimGain = ctx.createGain();
      trimGain.gain.value = 0.92;

      // Final soft-clipper guarantees absolute [-0.96, +0.96] ceiling with zero harsh digital clipping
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

      // Pre-generate short white-noise buffer once (zero GC during battle)
      var len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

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
    // Current 100% level (0.95) is the new MAX at 100%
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

  function tone(c, type, f0, f1, dur, amp, delay, jitter) {
    if (activeVoices >= MAX_VOICES) return;
    var j = jitter ? (1 + (Math.random() - 0.5) * jitter) : 1;
    var t = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    var scale = activeVoices > 10 ? 0.72 : (activeVoices > 6 ? 0.86 : 1.0);
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, f0 * j), t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * j), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp * scale, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(seBus);
    trackVoice(osc);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  function noise(c, dur, amp, freq, q, delay) {
    if (!noiseBuf || activeVoices >= MAX_VOICES) return;
    var t = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    var flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq * (0.96 + Math.random() * 0.08), t);
    flt.Q.setValueAtTime(q || 1.2, t);
    var g = c.createGain();
    var scale = activeVoices > 10 ? 0.70 : (activeVoices > 6 ? 0.85 : 1.0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp * scale, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(seBus);
    trackVoice(src);
    src.start(t);
    src.stop(t + dur + 0.012);
  }

  function play(name) {
    if (volPct <= 0 || document.hidden) return;
    var now = performance.now();
    var minGap = (name === 'hitPhys' || name === 'hitMag' || name === 'crit') ? 52 : 42;
    if (lastPlay[name] && now - lastPlay[name] < minGap) return;
    lastPlay[name] = now;
    var c = ensureCtx();
    if (!c || c.state !== 'running') return;

    switch (name) {
      case 'tap':
        tone(c, 'triangle', 680, 920, 0.055, 0.25, 0, 0.02);
        break;
      case 'tab':
        tone(c, 'square', 440, 620, 0.048, 0.14, 0, 0);
        tone(c, 'triangle', 660, 820, 0.058, 0.18, 0.024, 0);
        break;
      case 'hitPhys':
        noise(c, 0.085, 0.40, 950, 0.9, 0);
        tone(c, 'sawtooth', 240, 72, 0.105, 0.34, 0, 0.06);
        break;
      case 'hitMag':
        tone(c, 'sine', 620, 1180, 0.115, 0.26, 0, 0.05);
        tone(c, 'triangle', 920, 380, 0.15, 0.24, 0.035, 0.05);
        noise(c, 0.11, 0.19, 2400, 2.0, 0.018);
        break;
      case 'crit':
        noise(c, 0.115, 0.48, 1650, 0.85, 0);
        tone(c, 'sawtooth', 360, 86, 0.135, 0.38, 0, 0.05);
        tone(c, 'square', 980, 1480, 0.095, 0.19, 0.014, 0.04);
        break;
      case 'bike':
        tone(c, 'sawtooth', 95, 220, 0.16, 0.34, 0, 0.04);
        tone(c, 'sawtooth', 142, 310, 0.14, 0.23, 0.06, 0.04);
        noise(c, 0.17, 0.30, 1300, 1.4, 0.04);
        break;
      case 'break':
        noise(c, 0.19, 0.52, 1800, 0.65, 0);
        tone(c, 'square', 180, 55, 0.23, 0.40, 0, 0);
        tone(c, 'triangle', 1200, 320, 0.20, 0.30, 0.02, 0);
        tone(c, 'square', 840, 1320, 0.13, 0.21, 0.08, 0);
        break;
      case 'heal':
        tone(c, 'sine', 523, 659, 0.12, 0.25, 0, 0.02);
        tone(c, 'sine', 659, 784, 0.12, 0.23, 0.055, 0.02);
        tone(c, 'triangle', 1046, 1175, 0.15, 0.19, 0.11, 0.02);
        break;
      case 'buff':
        tone(c, 'triangle', 440, 660, 0.085, 0.22, 0, 0.02);
        tone(c, 'triangle', 660, 880, 0.115, 0.22, 0.05, 0.02);
        break;
      case 'cc':
        tone(c, 'square', 720, 290, 0.15, 0.21, 0, 0.03);
        tone(c, 'sine', 540, 220, 0.17, 0.25, 0.038, 0.03);
        break;
      case 'cutin':
        noise(c, 0.15, 0.32, 2200, 1.6, 0);
        tone(c, 'sawtooth', 330, 660, 0.15, 0.28, 0, 0);
        tone(c, 'triangle', 660, 1320, 0.21, 0.30, 0.048, 0);
        break;
      case 'bossWarn':
        tone(c, 'sawtooth', 140, 110, 0.22, 0.34, 0, 0);
        tone(c, 'sawtooth', 140, 96, 0.28, 0.36, 0.24, 0);
        break;
      case 'matchPing':
        tone(c, 'sine', 880, 1175, 0.09, 0.20, 0, 0);
        break;
      case 'matchFound':
        tone(c, 'triangle', 587, 880, 0.11, 0.28, 0, 0);
        tone(c, 'triangle', 880, 1318, 0.18, 0.30, 0.08, 0);
        break;
      case 'win':
        tone(c, 'triangle', 523, 523, 0.11, 0.26, 0, 0);
        tone(c, 'triangle', 659, 659, 0.11, 0.26, 0.09, 0);
        tone(c, 'triangle', 784, 784, 0.12, 0.26, 0.18, 0);
        tone(c, 'triangle', 1046, 1046, 0.28, 0.32, 0.27, 0);
        break;
      case 'lose':
        tone(c, 'triangle', 330, 294, 0.18, 0.26, 0, 0);
        tone(c, 'triangle', 262, 196, 0.28, 0.28, 0.16, 0);
        break;
      case 'coin':
        tone(c, 'square', 988, 1318, 0.08, 0.18, 0, 0.02);
        tone(c, 'triangle', 1318, 1568, 0.12, 0.22, 0.045, 0.02);
        break;
      case 'forge':
        noise(c, 0.10, 0.38, 2800, 2.2, 0);
        tone(c, 'triangle', 880, 1760, 0.17, 0.28, 0, 0);
        tone(c, 'sine', 1320, 1976, 0.21, 0.24, 0.06, 0);
        break;
      case 'err':
        tone(c, 'square', 220, 160, 0.12, 0.20, 0, 0);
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
