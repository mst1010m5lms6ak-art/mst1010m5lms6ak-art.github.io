(function (G) {
  'use strict';

  let ctx = null;
  let bgmTimer = 0;
  let bgmTrack = 'home';
  let bgmStep = 0;
  let bgmVol = 0.45;
  let seVol = 0.65;
  let unlocked = false;
  let resuming = false;
  let lastCheckedCtxTime = -1;
  let lastCheckedWallMs = 0;
  let needsPrimer = true;

  // Pleasant JRPG pixel melodies (MIDI note numbers, 0 = rest)
  const TRACKS = {
    home: {
      tempoMs: 210,
      lead: [64, 67, 71, 74, 71, 67, 69, 0, 62, 66, 69, 74, 71, 69, 67, 0,
             64, 67, 71, 76, 74, 71, 69, 67, 66, 69, 71, 69, 67, 0, 64, 0],
      bass: [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 57, 0, 47, 0, 55, 0,
             45, 0, 52, 0, 48, 0, 55, 0, 50, 0, 54, 0, 48, 0, 48, 0]
    },
    battle: {
      tempoMs: 145,
      lead: [69, 72, 76, 72, 74, 76, 79, 0, 76, 74, 72, 71, 72, 74, 76, 0,
             69, 72, 76, 81, 79, 76, 74, 72, 71, 74, 76, 74, 72, 71, 69, 0],
      bass: [45, 45, 52, 45, 48, 48, 55, 48, 43, 43, 50, 43, 45, 45, 52, 45,
             45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43, 45, 52, 45, 0]
    },
    boss: {
      tempoMs: 128,
      lead: [64, 67, 68, 71, 76, 71, 68, 67, 64, 71, 76, 79, 78, 76, 71, 0,
             67, 71, 74, 79, 78, 74, 71, 67, 66, 69, 72, 76, 74, 71, 64, 0],
      bass: [40, 40, 47, 40, 40, 40, 47, 40, 43, 43, 50, 43, 42, 42, 49, 42,
             38, 38, 45, 38, 40, 40, 47, 40, 42, 42, 47, 42, 40, 47, 40, 0]
    }
  };

  function midiHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function hasAnyVolume() {
    return bgmVol > 0 || seVol > 0;
  }

  function setAmbientAudioSession() {
    try {
      if (navigator.audioSession && typeof navigator.audioSession === 'object') {
        navigator.audioSession.type = 'ambient';
      }
    } catch (_) {}
  }

  function bindContextListeners(ac) {
    if (!ac) return;
    ac.onstatechange = function () {
      if (!ac) return;
      if (ac.state === 'running') {
        lastCheckedCtxTime = ac.currentTime;
        lastCheckedWallMs = Date.now();
        if (bgmVol > 0 && unlocked && !document.hidden && !bgmTimer) {
          startBgmLoop();
        }
      } else if (ac.state === 'interrupted' || ac.state === 'suspended') {
        needsPrimer = true;
      }
    };
  }

  function recreateContext() {
    if (ctx) {
      try { ctx.onstatechange = null; } catch (_) {}
      try { ctx.close(); } catch (_) {}
      ctx = null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    setAmbientAudioSession();
    try {
      ctx = new AudioCtx();
      lastCheckedCtxTime = ctx.currentTime;
      lastCheckedWallMs = Date.now();
      needsPrimer = true;
      bindContextListeners(ctx);
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  function ensureContext() {
    if (ctx && ctx.state !== 'closed') {
      // Detect iOS PWA "zombie AudioContext" (reports 'running' after background return, yet currentTime stays frozen!)
      if (ctx.state === 'running') {
        const nowMs = Date.now();
        if (lastCheckedWallMs > 0 && nowMs - lastCheckedWallMs > 1200) {
          if (Math.abs(ctx.currentTime - lastCheckedCtxTime) < 0.001) {
            return recreateContext();
          }
          lastCheckedCtxTime = ctx.currentTime;
          lastCheckedWallMs = nowMs;
        }
      }
      return ctx;
    }
    return recreateContext();
  }

  // iOS WebKit silent 1-sample buffer primer (strictly skipped when both BGM & SE are 0% -> zero nodes at 0%!)
  function primeOutput(ac) {
    if (!ac || !hasAnyVolume() || !needsPrimer) return;
    try {
      const buf = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      if (typeof src.start === 'function') src.start(0);
      needsPrimer = false;
    } catch (_) {}
  }

  function tryResume(fromGesture) {
    if (document.hidden) return;
    if (!hasAnyVolume()) return; // True zero-node silence when both volumes are 0%
    setAmbientAudioSession();
    const ac = ensureContext();
    if (!ac) return;

    if (ac.state === 'running') {
      if (fromGesture && needsPrimer) primeOutput(ac);
      if (bgmVol > 0 && unlocked && !bgmTimer) startBgmLoop();
      return;
    }

    // Handle BOTH 'suspended' AND iOS-specific 'interrupted' states!
    if ((ac.state === 'suspended' || ac.state === 'interrupted') && !resuming) {
      resuming = true;
      if (fromGesture) primeOutput(ac);
      const p = ac.resume();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          resuming = false;
          if (ctx && ctx.state === 'running') {
            lastCheckedCtxTime = ctx.currentTime;
            lastCheckedWallMs = Date.now();
            if (fromGesture && needsPrimer) primeOutput(ctx);
            if (bgmVol > 0 && unlocked && !document.hidden && !bgmTimer) startBgmLoop();
          }
        }).catch(function () {
          resuming = false;
          needsPrimer = true;
        });
      } else {
        resuming = false;
      }
    }
  }

  function unlock() {
    unlocked = true;
    tryResume(true);
  }

  function playTone(freq, dur, type, gainPeak, startDelay, slideTo) {
    if (!ctx || ctx.state !== 'running' || gainPeak <= 0.0005) return;
    const now = ctx.currentTime + (startDelay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function stopBgmLoop() {
    if (bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = 0;
    }
  }

  function startBgmLoop() {
    stopBgmLoop();
    if (bgmVol <= 0 || !unlocked || document.hidden) return;
    const tr = TRACKS[bgmTrack] || TRACKS.home;
    bgmTimer = window.setInterval(function () {
      if (bgmVol <= 0 || document.hidden) return;
      if (!ctx || ctx.state !== 'running') {
        if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) tryResume(false);
        return;
      }
      const idx = bgmStep % tr.lead.length;
      const n1 = tr.lead[idx];
      const n2 = tr.bass[idx];
      const vol = bgmVol * 0.075;
      if (n1 > 0) playTone(midiHz(n1), tr.tempoMs * 0.00085, 'square', vol, 0);
      if (n2 > 0) playTone(midiHz(n2), tr.tempoMs * 0.00095, 'triangle', vol * 1.35, 0);
      bgmStep++;
    }, tr.tempoMs);
  }

  function setTrack(name) {
    const next = TRACKS[name] ? name : 'home';
    if (bgmTrack === next && bgmTimer) return;
    bgmTrack = next;
    bgmStep = 0;
    if (bgmVol > 0 && unlocked && !document.hidden) startBgmLoop();
  }

  function setVolumes(bgmPct, sePct) {
    bgmVol = Math.max(0, Math.min(1, (Number(bgmPct) || 0) / 100));
    seVol = Math.max(0, Math.min(1, (Number(sePct) || 0) / 100));
    // True silence at 0%
    if (bgmVol <= 0) {
      stopBgmLoop();
    } else if (unlocked && !document.hidden) {
      tryResume(false);
      if (!bgmTimer) startBgmLoop();
    }
  }

  function playSe(kind) {
    // True zero-node silence when SE volume is 0%
    if (seVol <= 0 || !unlocked || document.hidden) return;
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state !== 'running') {
      tryResume(true);
      return;
    }
    const v = seVol * 0.14;

    if (kind === 'tap') {
      playTone(680, 0.055, 'square', v * 0.55, 0, 880);
    } else if (kind === 'confirm') {
      playTone(587, 0.06, 'square', v * 0.7, 0);
      playTone(880, 0.09, 'square', v * 0.7, 0.055);
    } else if (kind === 'cancel') {
      playTone(440, 0.07, 'triangle', v * 0.7, 0, 290);
    } else if (kind === 'equip') {
      playTone(523, 0.05, 'triangle', v * 0.65, 0);
      playTone(784, 0.08, 'square', v * 0.65, 0.045, 988);
    } else if (kind === 'enhance') {
      playTone(587, 0.05, 'triangle', v * 0.7, 0);
      playTone(740, 0.05, 'triangle', v * 0.75, 0.045);
      playTone(1174, 0.11, 'square', v * 0.75, 0.09);
    } else if (kind === 'slash') {
      playTone(540, 0.09, 'sawtooth', v * 0.85, 0, 140);
    } else if (kind === 'magic') {
      playTone(460, 0.12, 'triangle', v * 0.85, 0, 1080);
      playTone(720, 0.12, 'sine', v * 0.65, 0.04, 1320);
    } else if (kind === 'heal') {
      playTone(523, 0.09, 'sine', v * 0.75, 0);
      playTone(659, 0.09, 'sine', v * 0.75, 0.07);
      playTone(784, 0.14, 'sine', v * 0.8, 0.14);
    } else if (kind === 'buff') {
      playTone(440, 0.08, 'triangle', v * 0.7, 0, 660);
      playTone(660, 0.10, 'triangle', v * 0.7, 0.06, 990);
    } else if (kind === 'debuff') {
      playTone(420, 0.11, 'sawtooth', v * 0.65, 0, 190);
    } else if (kind === 'break') {
      playTone(880, 0.08, 'square', v * 0.95, 0, 220);
      playTone(1174, 0.14, 'square', v * 0.9, 0.06, 587);
    } else if (kind === 'skill3') {
      playTone(523, 0.09, 'square', v * 0.9, 0);
      playTone(659, 0.09, 'square', v * 0.9, 0.07);
      playTone(784, 0.10, 'square', v * 0.95, 0.14);
      playTone(1046, 0.22, 'sawtooth', v * 0.95, 0.21, 784);
    } else if (kind === 'summon_charge') {
      playTone(261, 0.28, 'triangle', v * 0.7, 0, 523);
      playTone(392, 0.28, 'sine', v * 0.55, 0.08, 784);
    } else if (kind === 'summon_step') {
      playTone(587, 0.08, 'triangle', v * 0.8, 0, 880);
      playTone(880, 0.12, 'square', v * 0.75, 0.07, 1174);
    } else if (kind === 'summon_high') {
      playTone(523, 0.08, 'square', v * 0.85, 0);
      playTone(659, 0.08, 'square', v * 0.85, 0.07);
      playTone(784, 0.08, 'square', v * 0.9, 0.14);
      playTone(1046, 0.12, 'square', v * 0.9, 0.21);
      playTone(1318, 0.28, 'triangle', v * 0.95, 0.30);
    } else if (kind === 'summon') {
      playTone(440, 0.10, 'triangle', v * 0.8, 0);
      playTone(554, 0.10, 'triangle', v * 0.8, 0.09);
      playTone(659, 0.10, 'triangle', v * 0.85, 0.18);
      playTone(880, 0.26, 'square', v * 0.9, 0.27);
    } else if (kind === 'victory') {
      playTone(523, 0.10, 'square', v * 0.8, 0);
      playTone(659, 0.10, 'square', v * 0.8, 0.10);
      playTone(784, 0.10, 'square', v * 0.85, 0.20);
      playTone(1046, 0.26, 'square', v * 0.9, 0.30);
    } else if (kind === 'defeat') {
      playTone(392, 0.14, 'triangle', v * 0.8, 0);
      playTone(349, 0.14, 'triangle', v * 0.8, 0.14);
      playTone(311, 0.28, 'triangle', v * 0.85, 0.28);
    }
  }

  function handleForegroundReturn() {
    if (document.hidden) return;
    needsPrimer = true;
    if (unlocked && hasAnyVolume()) {
      tryResume(false);
      if (bgmVol > 0 && !bgmTimer) startBgmLoop();
    }
  }

  function init() {
    // Persistent (NON-once) gesture listeners so iOS PWA can ALWAYS recover from interrupted/suspended state!
    const onGesture = function () {
      unlocked = true;
      if (!hasAnyVolume()) return;
      if (!ctx || ctx.state !== 'running' || needsPrimer) {
        tryResume(true);
      } else if (bgmVol > 0 && !bgmTimer && !document.hidden) {
        startBgmLoop();
      }
    };
    ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, onGesture, { passive: true, capture: true });
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopBgmLoop();
        needsPrimer = true;
        if (ctx && ctx.state === 'running') {
          ctx.suspend().catch(function () {});
        }
      } else {
        handleForegroundReturn();
      }
    });
    window.addEventListener('pageshow', handleForegroundReturn, { passive: true });
    window.addEventListener('focus', handleForegroundReturn, { passive: true });
  }

  G.Audio = { init, unlock, setTrack, setVolumes, playSe };
})(window.G = window.G || {});
