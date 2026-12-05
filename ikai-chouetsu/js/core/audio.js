/* 異界超越 — Synthesized SE-only Web Audio engine (NO BGM, crisp loud gain + limiter, iOS unlock & interrupted recovery) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var ctx = null;
  var masterGain = null;
  var limiter = null;
  var noiseBuf = null;
  var volPct = 100; // 0..150
  var unlocked = false;
  var lastPlay = Object.create(null);

  function setAudioSessionAmbient() {
    try {
      if (navigator.audioSession && 'type' in navigator.audioSession) {
        navigator.audioSession.type = 'ambient';
      }
    } catch (e) {}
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
      masterGain = ctx.createGain();
      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -4;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;
      masterGain.connect(limiter);
      limiter.connect(ctx.destination);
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
    // Generous baseline gain (0.95 at 100%, up to 1.42 at 150%) protected by compressor limiter
    var g = volPct <= 0 ? 0 : (volPct / 100) * 0.95;
    masterGain.gain.setValueAtTime(g, ctx.currentTime);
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

  function tone(c, type, f0, f1, dur, amp, delay) {
    var t = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, f0), t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  function noise(c, dur, amp, freq, q, delay) {
    if (!noiseBuf) return;
    var t = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    var flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.setValueAtTime(q || 1.2, t);
    var g = c.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(masterGain);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  function play(name) {
    if (volPct <= 0 || document.hidden) return;
    var now = performance.now();
    if (lastPlay[name] && now - lastPlay[name] < 42) return;
    lastPlay[name] = now;
    var c = ensureCtx();
    if (!c || c.state !== 'running') return;

    switch (name) {
      case 'tap':
        tone(c, 'triangle', 680, 920, 0.055, 0.28, 0);
        break;
      case 'tab':
        tone(c, 'square', 440, 620, 0.05, 0.16, 0);
        tone(c, 'triangle', 660, 820, 0.06, 0.2, 0.025);
        break;
      case 'hitPhys':
        noise(c, 0.09, 0.45, 950, 0.9, 0);
        tone(c, 'sawtooth', 240, 72, 0.11, 0.38, 0);
        break;
      case 'hitMag':
        tone(c, 'sine', 620, 1180, 0.12, 0.28, 0);
        tone(c, 'triangle', 920, 380, 0.16, 0.26, 0.04);
        noise(c, 0.12, 0.22, 2400, 2.0, 0.02);
        break;
      case 'crit':
        noise(c, 0.12, 0.55, 1600, 0.8, 0);
        tone(c, 'sawtooth', 360, 88, 0.14, 0.45, 0);
        tone(c, 'square', 980, 1480, 0.1, 0.22, 0.015);
        break;
      case 'bike':
        // Distinct revving twin-cylinder engine roar + drift tire hiss!
        tone(c, 'sawtooth', 95, 220, 0.16, 0.38, 0);
        tone(c, 'sawtooth', 142, 310, 0.14, 0.26, 0.06);
        noise(c, 0.18, 0.35, 1300, 1.4, 0.04);
        break;
      case 'break':
        noise(c, 0.2, 0.65, 1800, 0.6, 0);
        tone(c, 'square', 180, 55, 0.24, 0.48, 0);
        tone(c, 'triangle', 1200, 320, 0.22, 0.36, 0.02);
        tone(c, 'square', 840, 1320, 0.14, 0.25, 0.08);
        break;
      case 'heal':
        tone(c, 'sine', 523, 659, 0.12, 0.28, 0);
        tone(c, 'sine', 659, 784, 0.12, 0.26, 0.06);
        tone(c, 'triangle', 1046, 1175, 0.16, 0.22, 0.12);
        break;
      case 'buff':
        tone(c, 'triangle', 440, 660, 0.09, 0.24, 0);
        tone(c, 'triangle', 660, 880, 0.12, 0.24, 0.055);
        break;
      case 'cc':
        tone(c, 'square', 720, 290, 0.16, 0.24, 0);
        tone(c, 'sine', 540, 220, 0.18, 0.28, 0.04);
        break;
      case 'cutin':
        noise(c, 0.16, 0.38, 2200, 1.6, 0);
        tone(c, 'sawtooth', 330, 660, 0.16, 0.32, 0);
        tone(c, 'triangle', 660, 1320, 0.22, 0.34, 0.05);
        break;
      case 'bossWarn':
        tone(c, 'sawtooth', 140, 110, 0.22, 0.38, 0);
        tone(c, 'sawtooth', 140, 96, 0.28, 0.42, 0.24);
        break;
      case 'win':
        tone(c, 'triangle', 523, 523, 0.11, 0.3, 0);
        tone(c, 'triangle', 659, 659, 0.11, 0.3, 0.09);
        tone(c, 'triangle', 784, 784, 0.12, 0.3, 0.18);
        tone(c, 'triangle', 1046, 1046, 0.28, 0.36, 0.27);
        break;
      case 'lose':
        tone(c, 'triangle', 330, 294, 0.18, 0.3, 0);
        tone(c, 'triangle', 262, 196, 0.28, 0.32, 0.16);
        break;
      case 'coin':
        tone(c, 'square', 988, 1318, 0.08, 0.2, 0);
        tone(c, 'triangle', 1318, 1568, 0.12, 0.24, 0.045);
        break;
      case 'forge':
        noise(c, 0.1, 0.45, 2800, 2.2, 0);
        tone(c, 'triangle', 880, 1760, 0.18, 0.32, 0);
        tone(c, 'sine', 1320, 1976, 0.22, 0.28, 0.06);
        break;
      case 'err':
        tone(c, 'square', 220, 160, 0.12, 0.24, 0);
        break;
      default:
        break;
    }
  }

  function setVolume(pct) {
    volPct = Math.max(0, Math.min(150, Math.round(Number(pct) || 0)));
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
