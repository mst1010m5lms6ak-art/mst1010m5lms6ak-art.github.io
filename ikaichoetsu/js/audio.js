/* 異界超越 — Web Audio API 自作軽量シンセ（iOS Safari interrupted復帰 / Compressor / Voice上限 / 発熱防止） */
'use strict';

window.IC = window.IC || {};

window.IC.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let seGain = null;
  let bgmGain = null;
  let compressor = null;

  let seVol = 0.65;
  let bgmVol = 0.35;
  let muted = false;
  let bgmMode = 'none'; // 'none' | 'title' | 'base' | 'battle' | 'boss'
  let bgmTimer = null;
  let bgmStep = 0;

  const MAX_VOICES = 6;
  const activeVoices = [];
  const lastSeTime = new Map();

  function setupAudioSession() {
    if ('audioSession' in navigator) {
      try { navigator.audioSession.type = 'ambient'; } catch {}
    }
  }

  function ensureContextSync() {
    if (ctx && ctx.state !== 'closed') return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      setupAudioSession();
      ctx = new AC();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.15, ctx.currentTime);

      masterGain = ctx.createGain();
      seGain = ctx.createGain();
      bgmGain = ctx.createGain();

      seGain.connect(masterGain);
      bgmGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
      applyGains();

      ctx.addEventListener('statechange', function () {
        if (!ctx) return;
        if (document.visibilityState === 'visible' && !muted && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
          ctx.resume().catch(function () {});
        }
      });
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function unlock() {
    const ac = ensureContextSync();
    if (!ac) return;
    if (ac.state === 'suspended' || ac.state === 'interrupted') {
      ac.resume().catch(function () {});
    }
    if (bgmMode !== 'none' && !bgmTimer && !muted && bgmVol > 0) {
      startBgmLoop();
    }
  }

  function applyGains() {
    if (!ctx || !masterGain || !seGain || !bgmGain) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.02);
    seGain.gain.setTargetAtTime(seVol, now, 0.02);
    bgmGain.gain.setTargetAtTime(bgmVol * 0.28, now, 0.05);
  }

  function configure(opts) {
    if (typeof opts.seVol === 'number') seVol = Math.max(0, Math.min(1, opts.seVol));
    if (typeof opts.bgmVol === 'number') bgmVol = Math.max(0, Math.min(1, opts.bgmVol));
    if (typeof opts.muted === 'boolean') muted = opts.muted;
    applyGains();
    if (muted || bgmVol <= 0.001) {
      stopBgmTimer();
    } else if (bgmMode !== 'none' && ctx && ctx.state === 'running' && !bgmTimer) {
      startBgmLoop();
    }
  }

  function stealVoiceIfNeeded() {
    while (activeVoices.length >= MAX_VOICES) {
      const oldest = activeVoices.shift();
      try {
        const now = ctx.currentTime;
        oldest.gain.gain.cancelScheduledValues(now);
        oldest.gain.gain.setTargetAtTime(0.0001, now, 0.005);
        oldest.osc.stop(now + 0.018);
      } catch {}
    }
  }

  function tone(freq, endFreq, dur, type, vol, dest, delay) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    stealVoiceIfNeeded();
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest || seGain);
    const rec = { osc, gain: g };
    activeVoices.push(rec);
    osc.onended = function () {
      const idx = activeVoices.indexOf(rec);
      if (idx >= 0) activeVoices.splice(idx, 1);
      try { osc.disconnect(); g.disconnect(); } catch {}
    };
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playSe(name) {
    if (muted || seVol <= 0.001) return;
    if (!ctx) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(function () {});
      return;
    }
    const nowMs = performance.now();
    const prev = lastSeTime.get(name) || 0;
    if (nowMs - prev < 48) return; // 連続ヒット間引き
    lastSeTime.set(name, nowMs);

    switch (name) {
      case 'tap':
        tone(520, 640, 0.045, 'triangle', 0.14);
        break;
      case 'select':
        tone(440, 587, 0.055, 'triangle', 0.16);
        break;
      case 'cancel':
        tone(340, 240, 0.06, 'sine', 0.14);
        break;
      case 'hit':
        tone(220, 95, 0.075, 'square', 0.11);
        break;
      case 'crit':
        tone(660, 280, 0.11, 'sawtooth', 0.14);
        tone(880, 1175, 0.08, 'triangle', 0.12, seGain, 0.02);
        break;
      case 'magic':
        tone(392, 784, 0.14, 'sine', 0.13);
        tone(587, 880, 0.12, 'triangle', 0.09, seGain, 0.03);
        break;
      case 'heal':
        tone(523, 659, 0.12, 'sine', 0.12);
        tone(659, 784, 0.14, 'sine', 0.11, seGain, 0.06);
        break;
      case 'cc':
        tone(466, 311, 0.13, 'triangle', 0.12);
        break;
      case 'break':
        tone(190, 68, 0.18, 'sawtooth', 0.18);
        tone(740, 520, 0.16, 'triangle', 0.14, seGain, 0.03);
        break;
      case 'coin':
        tone(988, 1319, 0.09, 'sine', 0.14);
        tone(1319, 1568, 0.11, 'sine', 0.11, seGain, 0.05);
        break;
      case 'win':
        tone(440, 440, 0.11, 'triangle', 0.14, seGain, 0.00);
        tone(554, 554, 0.11, 'triangle', 0.14, seGain, 0.09);
        tone(659, 659, 0.14, 'triangle', 0.15, seGain, 0.18);
        tone(880, 880, 0.28, 'sine', 0.16, seGain, 0.27);
        break;
      case 'lose':
        tone(330, 311, 0.18, 'triangle', 0.13, seGain, 0.00);
        tone(277, 247, 0.26, 'sine', 0.12, seGain, 0.16);
        break;
      case 'kiwami':
        tone(587, 587, 0.12, 'triangle', 0.16, seGain, 0.00);
        tone(740, 740, 0.12, 'triangle', 0.16, seGain, 0.07);
        tone(880, 880, 0.14, 'sine', 0.18, seGain, 0.14);
        tone(1175, 1175, 0.34, 'sine', 0.20, seGain, 0.21);
        break;
      default:
        tone(480, 520, 0.04, 'sine', 0.10);
    }
  }

  // 穏やかで重厚な自作異界モチーフ（和洋中立のドリアン／ペンタトニック旋法）
  const BGM_PATTERNS = {
    title:  { tempo: 540, notes: [293.7, 0, 349.2, 440, 392, 0, 329.6, 293.7, 220, 0, 261.6, 329.6, 293.7, 0, 0, 0], bass: [146.8, 0, 0, 0, 130.8, 0, 0, 0, 110, 0, 0, 0, 146.8, 0, 0, 0] },
    base:   { tempo: 460, notes: [329.6, 0, 392, 440, 493.9, 0, 440, 392, 329.6, 293.7, 329.6, 0, 392, 0, 293.7, 0], bass: [164.8, 0, 0, 0, 146.8, 0, 0, 0, 130.8, 0, 0, 0, 146.8, 0, 0, 0] },
    battle: { tempo: 245, notes: [293.7, 349.2, 440, 392, 440, 523.3, 440, 349.2, 329.6, 392, 440, 329.6, 293.7, 0, 261.6, 329.6], bass: [146.8, 0, 146.8, 0, 174.6, 0, 164.8, 0, 130.8, 0, 130.8, 0, 110, 0, 130.8, 0] },
    boss:   { tempo: 205, notes: [220, 261.6, 329.6, 311.1, 329.6, 440, 392, 329.6, 293.7, 349.2, 440, 415.3, 440, 523.3, 392, 329.6], bass: [110, 110, 0, 110, 130.8, 0, 123.5, 0, 146.8, 146.8, 0, 146.8, 164.8, 0, 130.8, 0] }
  };

  function stopBgmTimer() {
    if (bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function startBgmLoop() {
    stopBgmTimer();
    const pat = BGM_PATTERNS[bgmMode];
    if (!pat || muted || bgmVol <= 0.001) return;
    bgmTimer = window.setInterval(function () {
      if (!ctx || ctx.state !== 'running' || muted || document.visibilityState !== 'visible') return;
      const i = bgmStep % pat.notes.length;
      const n = pat.notes[i];
      const b = pat.bass[i];
      const d = (pat.tempo / 1000) * 0.88;
      if (n > 0) tone(n, n, d, bgmMode === 'boss' ? 'triangle' : 'sine', 0.24, bgmGain, 0);
      if (b > 0) tone(b, b, d * 1.4, 'triangle', 0.22, bgmGain, 0);
      bgmStep++;
    }, pat.tempo);
  }

  function setBgm(mode) {
    if (bgmMode === mode) return;
    bgmMode = mode;
    bgmStep = 0;
    if (mode === 'none' || muted || bgmVol <= 0.001) {
      stopBgmTimer();
    } else if (ctx && ctx.state === 'running') {
      startBgmLoop();
    }
  }

  function init() {
    const onFirstGesture = function () { unlock(); };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!ctx || ctx.state === 'closed') return;
      if (document.visibilityState === 'hidden') {
        stopBgmTimer();
        if (ctx.state === 'running') ctx.suspend().catch(function () {});
      } else if (document.visibilityState === 'visible' && !muted) {
        if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
          ctx.resume().then(function () {
            if (bgmMode !== 'none' && bgmVol > 0.001) startBgmLoop();
          }).catch(function () {});
        } else if (ctx.state === 'running' && bgmMode !== 'none' && bgmVol > 0.001) {
          startBgmLoop();
        }
      }
    });
    window.addEventListener('pagehide', function () {
      stopBgmTimer();
      if (ctx && ctx.state === 'running') ctx.suspend().catch(function () {});
    });
  }

  function getState() {
    return { seVol, bgmVol, muted, bgmMode };
  }

  return Object.freeze({ init, unlock, configure, playSe, setBgm, getState });
})();
