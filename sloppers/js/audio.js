'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  let ctx = null;
  let masterComp = null;
  let bgmGain = null;
  let seGain = null;
  let noiseBuf = null;
  let unlocked = false;

  let settings = { bgmVol: 0.55, seVol: 0.72, bgmMute: false, seMute: false };
  let currentTrack = null;
  let schedulerTimer = null;
  let nextNoteTime = 0;
  let stepIndex = 0;
  let hiddenPaused = false;

  // MIDI note number -> frequency Hz
  function midiFreq(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      // Respect iOS hardware silent switch (manner mode) & allow mixing cleanly!
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    } catch (_) { /* unsupported browser */ }

    ctx = new AudioCtx();
    masterComp = ctx.createDynamicsCompressor();
    masterComp.threshold.value = -14;
    masterComp.knee.value = 18;
    masterComp.ratio.value = 4;
    masterComp.attack.value = 0.005;
    masterComp.release.value = 0.14;
    masterComp.connect(ctx.destination);

    bgmGain = ctx.createGain();
    seGain = ctx.createGain();
    bgmGain.connect(masterComp);
    seGain.connect(masterComp);
    applyVolumes();

    // Pre-allocate shared 1.2s white noise buffer (zero runtime buffer allocs!)
    const len = Math.floor(ctx.sampleRate * 1.2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    ctx.onstatechange = () => {
      if (ctx && ctx.state === 'interrupted' && !hiddenPaused) {
        ctx.resume().catch(() => {});
      }
    };
    return ctx;
  }

  function applyVolumes() {
    if (!ctx || !bgmGain || !seGain) return;
    const now = ctx.currentTime;
    const bv = (settings.bgmMute || settings.bgmVol <= 0.001) ? 0 : Math.min(1, settings.bgmVol) * 0.28;
    const sv = (settings.seMute || settings.seVol <= 0.001) ? 0 : Math.min(1, settings.seVol) * 0.42;
    bgmGain.gain.setTargetAtTime(bv, now, 0.02);
    seGain.gain.setTargetAtTime(sv, now, 0.015);
  }

  function setSettings(next) {
    settings = { ...settings, ...next };
    applyVolumes();
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended' || c.state === 'interrupted') {
      c.resume().catch(() => {});
    }
    if (!unlocked) {
      unlocked = true;
      // Silent 1-sample unlock pulse for iOS Safari / WKWebView
      try {
        const b = c.createBuffer(1, 1, c.sampleRate);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch (_) { /* ignore */ }
      if (currentTrack && !schedulerTimer && !hiddenPaused) startScheduler();
    }
  }

  // =========================================================================
  // 3 LOOPABLE PROCEDURAL BGM TRACKS (Hub / Battle / Boss) — Warm & Non-Fatiguing
  // =========================================================================
  const TRACKS = {
    hub: {
      bpm: 104,
      leadWave: 'triangle',
      bassWave: 'sine',
      lead: [62, 0, 69, 65, 67, 0, 69, 72, 74, 0, 72, 69, 67, 65, 62, 0,
             64, 0, 67, 69, 72, 0, 69, 67, 65, 0, 62, 64, 62, 0, 57, 0],
      bass: [50, 0, 50, 0, 48, 0, 48, 0, 46, 0, 46, 0, 48, 0, 50, 0,
             45, 0, 45, 0, 48, 0, 48, 0, 46, 0, 45, 0, 50, 0, 45, 0],
      arp:  [57, 62, 65, 62, 55, 60, 64, 60, 53, 58, 62, 58, 55, 60, 62, 60,
             57, 60, 64, 60, 55, 60, 64, 60, 53, 57, 62, 57, 50, 57, 62, 57],
      hat:  false
    },
    battle: {
      bpm: 138,
      leadWave: 'square',
      bassWave: 'triangle',
      lead: [69, 0, 72, 74, 76, 0, 74, 72, 71, 0, 67, 71, 69, 0, 64, 0,
             69, 72, 76, 0, 79, 0, 76, 74, 72, 74, 71, 67, 69, 0, 0, 0],
      bass: [45, 45, 57, 45, 48, 48, 60, 48, 43, 43, 55, 43, 45, 45, 52, 45,
             41, 41, 53, 41, 43, 43, 55, 43, 40, 40, 52, 40, 45, 45, 57, 45],
      arp:  [64, 69, 72, 69, 64, 67, 72, 67, 62, 67, 71, 67, 64, 69, 72, 69,
             60, 65, 69, 65, 62, 67, 71, 67, 64, 68, 71, 68, 64, 69, 72, 69],
      hat:  true
    },
    boss: {
      bpm: 152,
      leadWave: 'sawtooth',
      bassWave: 'sawtooth',
      lead: [64, 65, 64, 0, 71, 0, 70, 69, 67, 64, 65, 64, 62, 0, 64, 0,
             76, 0, 75, 76, 79, 76, 74, 71, 72, 71, 69, 67, 64, 0, 0, 0],
      bass: [40, 40, 47, 40, 41, 41, 48, 41, 43, 43, 50, 43, 38, 38, 45, 38,
             40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 52, 45, 47, 47, 52, 47],
      arp:  [59, 64, 67, 64, 60, 65, 69, 65, 62, 67, 71, 67, 57, 62, 65, 62,
             64, 67, 71, 67, 62, 67, 71, 67, 60, 64, 69, 64, 59, 63, 67, 63],
      hat:  true
    }
  };

  function scheduleTone(dest, wave, freq, start, dur, peakGain, cutoff) {
    if (!ctx || freq <= 0) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);

    let last = osc;
    let filt = null;
    if (cutoff) {
      filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(cutoff, start);
      last.connect(filt);
      last = filt;
    }
    last.connect(g);
    g.connect(dest);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peakGain, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.04, dur));

    osc.start(start);
    osc.stop(start + dur + 0.02);
    osc.onended = () => {
      try { osc.disconnect(); if (filt) filt.disconnect(); g.disconnect(); } catch (_) {}
    };
  }

  function scheduleHat(dest, start, vol) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6500, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.035);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(start, Math.random() * 0.5, 0.04);
    src.onended = () => {
      try { src.disconnect(); hp.disconnect(); g.disconnect(); } catch (_) {}
    };
  }

  function scheduleStep(track, idx, t) {
    const stepDur = (60 / track.bpm) / 2; // eighth note
    const i = idx % track.lead.length;
    if (settings.bgmMute || settings.bgmVol <= 0.001) return;
    const leadNote = track.lead[i];
    const bassNote = track.bass[i];
    const arpNote = track.arp[i];

    if (leadNote) {
      const cut = track.leadWave === 'triangle' ? 2800 : 1900;
      const gain = track.leadWave === 'triangle' ? 0.34 : 0.16;
      scheduleTone(bgmGain, track.leadWave, midiFreq(leadNote), t, stepDur * 1.45, gain, cut);
    }
    if (bassNote) {
      scheduleTone(bgmGain, track.bassWave, midiFreq(bassNote), t, stepDur * 0.9, 0.24, 900);
    }
    if (arpNote) {
      scheduleTone(bgmGain, 'triangle', midiFreq(arpNote), t, stepDur * 0.65, 0.10, 2200);
    }
    if (track.hat && (i % 2 === 1)) {
      scheduleHat(bgmGain, t, 0.06);
    }
  }

  function startScheduler() {
    if (!ctx || !currentTrack || !TRACKS[currentTrack]) return;
    if (schedulerTimer) clearInterval(schedulerTimer);
    nextNoteTime = ctx.currentTime + 0.05;
    schedulerTimer = setInterval(() => {
      if (!ctx || hiddenPaused || !currentTrack) return;
      if (ctx.state !== 'running') return;
      const track = TRACKS[currentTrack];
      const stepDur = (60 / track.bpm) / 2;
      while (nextNoteTime < ctx.currentTime + 0.12) {
        scheduleStep(track, stepIndex++, nextNoteTime);
        nextNoteTime += stepDur;
      }
    }, 25);
  }

  function playBgm(trackName) {
    if (currentTrack === trackName) return;
    currentTrack = trackName;
    stepIndex = 0;
    if (!trackName) {
      if (schedulerTimer) { clearInterval(schedulerTimer); schedulerTimer = null; }
      return;
    }
    if (unlocked && !hiddenPaused) {
      ensureContext();
      startScheduler();
    }
  }

  // =========================================================================
  // CRISP PROCEDURAL SE LIBRARY
  // =========================================================================
  function playSe(type) {
    if (settings.seMute || settings.seVol <= 0.001 || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime + 0.005;

    switch (type) {
      case 'tap':
        scheduleTone(seGain, 'triangle', 680, t, 0.045, 0.24, 3000);
        break;
      case 'confirm':
        scheduleTone(seGain, 'triangle', 587, t, 0.06, 0.26, 3200);
        scheduleTone(seGain, 'triangle', 880, t + 0.045, 0.09, 0.26, 3400);
        break;
      case 'cancel':
        scheduleTone(seGain, 'triangle', 440, t, 0.06, 0.22, 2200);
        scheduleTone(seGain, 'triangle', 310, t + 0.04, 0.08, 0.20, 1800);
        break;
      case 'equip':
        scheduleTone(seGain, 'square', 520, t, 0.04, 0.16, 2200);
        scheduleTone(seGain, 'triangle', 1040, t + 0.03, 0.10, 0.26, 3600);
        break;
      case 'sell':
        scheduleTone(seGain, 'sine', 988, t, 0.06, 0.24);
        scheduleTone(seGain, 'sine', 1318, t + 0.05, 0.12, 0.26);
        break;
      case 'hitPhys':
        scheduleTone(seGain, 'sawtooth', 190, t, 0.075, 0.28, 950);
        scheduleHat(seGain, t, 0.22);
        break;
      case 'hitMag':
        scheduleTone(seGain, 'sine', 760, t, 0.09, 0.24);
        scheduleTone(seGain, 'triangle', 510, t + 0.03, 0.11, 0.24, 2400);
        break;
      case 'hitCrit':
        scheduleTone(seGain, 'square', 320, t, 0.06, 0.22, 1600);
        scheduleTone(seGain, 'triangle', 960, t + 0.025, 0.12, 0.30, 3600);
        scheduleHat(seGain, t, 0.28);
        break;
      case 'heal':
        scheduleTone(seGain, 'sine', 659, t, 0.08, 0.22);
        scheduleTone(seGain, 'sine', 784, t + 0.055, 0.09, 0.22);
        scheduleTone(seGain, 'sine', 1046, t + 0.11, 0.14, 0.24);
        break;
      case 'buff':
        scheduleTone(seGain, 'triangle', 523, t, 0.07, 0.22);
        scheduleTone(seGain, 'triangle', 698, t + 0.05, 0.10, 0.24);
        break;
      case 'status':
        scheduleTone(seGain, 'sawtooth', 260, t, 0.11, 0.18, 1100);
        scheduleTone(seGain, 'sawtooth', 220, t + 0.05, 0.12, 0.16, 900);
        break;
      case 'break':
        scheduleTone(seGain, 'sawtooth', 140, t, 0.18, 0.34, 800);
        scheduleTone(seGain, 'square', 620, t + 0.02, 0.14, 0.24, 2400);
        scheduleTone(seGain, 'triangle', 940, t + 0.07, 0.20, 0.28, 3600);
        scheduleHat(seGain, t, 0.34);
        break;
      case 'cutIn':
        scheduleTone(seGain, 'triangle', 440, t, 0.07, 0.26, 2800);
        scheduleTone(seGain, 'triangle', 660, t + 0.05, 0.09, 0.28, 3200);
        scheduleTone(seGain, 'sine', 1174, t + 0.11, 0.22, 0.30);
        break;
      case 'statUp':
        scheduleTone(seGain, 'triangle', 659, t, 0.07, 0.24);
        scheduleTone(seGain, 'triangle', 880, t + 0.06, 0.08, 0.24);
        scheduleTone(seGain, 'triangle', 1175, t + 0.12, 0.16, 0.28);
        break;
      case 'victory': {
        const notes = [587, 740, 880, 1175];
        notes.forEach((f, idx) => scheduleTone(seGain, 'triangle', f, t + idx * 0.09, idx === 3 ? 0.34 : 0.11, 0.28, 3600));
        break;
      }
      case 'defeat':
        scheduleTone(seGain, 'triangle', 392, t, 0.16, 0.26, 1400);
        scheduleTone(seGain, 'triangle', 330, t + 0.15, 0.18, 0.24, 1200);
        scheduleTone(seGain, 'triangle', 262, t + 0.32, 0.32, 0.24, 1000);
        break;
    }
  }

  // Lifecycle suspension & iOS resume recovery
  function handleVisibility() {
    if (document.hidden) {
      hiddenPaused = true;
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else {
      hiddenPaused = false;
      if (ctx && unlocked) {
        ctx.resume().then(() => {
          if (currentTrack && !schedulerTimer) startScheduler();
        }).catch(() => {});
      }
    }
  }

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', () => {
    hiddenPaused = true;
    if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
  });
  window.addEventListener('pageshow', () => {
    hiddenPaused = false;
    if (ctx && unlocked) ctx.resume().catch(() => {});
  });

  G.AUDIO = Object.freeze({
    unlock,
    setSettings,
    playBgm,
    playSe
  });
})(window.SLOPPERS);
