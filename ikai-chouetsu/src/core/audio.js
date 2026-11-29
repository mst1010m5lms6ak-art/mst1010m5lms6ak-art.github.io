(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  let ctx = null;
  let enabled = true;
  let unlocked = false;
  let lastPlayAt = 0;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (_) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  // iOS Safari 初回ユーザー操作による完全オーディオ解除
  function unlock() {
    if (unlocked) return;
    const c = ensureContext();
    if (!c) return;
    try {
      const buf = c.createBuffer(1, 1, 22050);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start(0);
      unlocked = true;
    } catch (_) {}
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    const nowMs = performance.now();
    if (nowMs - lastPlayAt < 18) return; // 連続再生スパイク抑止（省電力）
    lastPlayAt = nowMs;

    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol || 0.08, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch (_) {}
  }

  function chord(freqs, dur, type, vol) {
    if (!enabled) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime;
    for (let i = 0; i < freqs.length; i++) {
      try {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freqs[i], t + i * 0.025);
        gain.gain.setValueAtTime(0.0001, t + i * 0.025);
        gain.gain.linearRampToValueAtTime((vol || 0.05) / freqs.length, t + i * 0.025 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.025 + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t + i * 0.025);
        osc.stop(t + i * 0.025 + dur + 0.02);
      } catch (_) {}
    }
  }

  const Audio = {
    unlock,
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (enabled) unlock();
    },
    isEnabled() {
      return enabled;
    },
    tap() { tone(660, 0.055, 'triangle', 0.06, 880); },
    swipe() { tone(420, 0.075, 'sine', 0.045, 590); },
    drop() { chord([523.25, 783.99], 0.12, 'triangle', 0.08); },
    upgrade() { chord([587.33, 880, 1174.66], 0.16, 'triangle', 0.09); },
    hit(realm) {
      if (realm === 'tech') tone(740, 0.045, 'square', 0.025, 320);
      else if (realm === 'arcana') tone(520, 0.06, 'sine', 0.03, 760);
      else if (realm === 'yugen') tone(440, 0.055, 'triangle', 0.032, 220);
      else tone(260, 0.065, 'sawtooth', 0.022, 140);
    },
    ult() { chord([392, 587.33, 783.99, 1046.5], 0.28, 'triangle', 0.11); },
    summon(highRare) {
      if (highRare) chord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.42, 'sine', 0.14);
      else chord([440, 554.37, 659.25], 0.22, 'triangle', 0.09);
    },
    rebirth() { chord([261.63, 392, 523.25, 659.25, 783.99], 0.55, 'sine', 0.13); },
    error() { tone(210, 0.11, 'sawtooth', 0.05, 140); }
  };

  NS.Audio = Object.freeze(Audio);
})(window);
