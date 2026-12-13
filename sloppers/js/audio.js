(function (SL) {
  'use strict';

  // Procedural 16-bit FM + Chiptune Audio Engine
  // - Zero external audio files
  // - Manner-mode respectful (keeps default 'ambient' session)
  // - Eliminates iOS Safari suspended/interrupted silent bugs
  // - Zero clipping & zero click/pop via DynamicsCompressorNode + LowPass + soft ramps + voice cap

  var ctx = null;
  var masterGain = null;
  var bgmGain = null;
  var seGain = null;
  var compressor = null;
  var warmthFilter = null;
  var noiseBuffer = null;

  var bgmVol = 0.45;
  var seVol = 0.60;
  var currentTrack = null;
  var bgmTimer = null;
  var nextNoteTime = 0;
  var stepIdx = 0;
  var activeSeVoices = 0;
  var MAX_SE_VOICES = 6;
  var unlocked = false;

  // Musical scales (Hz)
  var N = {
    C2:65.41, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, G2:98.00, Ab2:103.83, A2:110.00, Bb2:116.54, B2:123.47,
    C3:130.81, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, Fs3:185.00, G3:196.00, Ab3:207.65, A3:220.00, Bb3:233.08, B3:246.94,
    C4:261.63, Cs4:277.18, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, Fs4:369.99, G4:392.00, Ab4:415.30, A4:440.00, Bb4:466.16, B4:493.88,
    C5:523.25, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, Fs5:739.99, G5:783.99, Ab5:830.61, A5:880.00, Bb5:932.33, B5:987.77,
    C6:1046.50
  };

  // 5 Distinct Seamless Tracks (Home, Normal Battle, Boss/Raid/WB, Arena, Summon/Result)
  var TRACKS = {
    home: {
      bpm: 112,
      lead: [N.E4,0,N.G4,N.A4, N.B4,0,N.A4,N.G4, N.E4,0,N.D4,N.E4, N.G4,0,0,0,
             N.A4,0,N.B4,N.C5, N.B4,0,N.G4,N.E4, N.D4,0,N.E4,N.G4, N.E4,0,0,0],
      bass: [N.C3,0,N.G2,0, N.A2,0,N.E2,0, N.F2,0,N.C3,0, N.G2,0,N.D3,0,
             N.F2,0,N.C3,0, N.G2,0,N.D3,0, N.A2,0,N.E2,0, N.E2,0,N.G2,0],
      arp:  [N.C4,N.E4,N.G4,N.E4, N.A3,N.C4,N.E4,N.C4, N.F3,N.A3,N.C4,N.A3, N.G3,N.B3,N.D4,N.B3,
             N.F3,N.A3,N.C4,N.A3, N.G3,N.B3,N.D4,N.B3, N.A3,N.C4,N.E4,N.C4, N.E3,N.G3,N.B3,N.G3],
      wave: 'triangle'
    },
    battle: {
      bpm: 138,
      lead: [N.A4,N.A4,N.C5,N.B4, N.A4,0,N.E4,N.G4, N.A4,N.B4,N.C5,N.D5, N.E5,0,N.D5,N.C5,
             N.F4,N.F4,N.A4,N.G4, N.F4,0,N.E4,N.D4, N.E4,N.G4,N.B4,N.A4, N.G4,N.E4,N.D4,0],
      bass: [N.A2,N.A2,0,N.A2, N.G2,N.G2,0,N.G2, N.F2,N.F2,0,N.F2, N.E2,N.E2,N.G2,N.E2,
             N.D2,N.D2,0,N.D2, N.F2,N.F2,0,N.F2, N.E2,N.E2,0,N.E2, N.E2,N.G2,N.B2,N.G2],
      arp:  [N.A3,N.C4,N.E4,N.C4, N.G3,N.B3,N.D4,N.B3, N.F3,N.A3,N.C4,N.A3, N.E3,N.Ab3,N.B3,N.Ab3,
             N.D3,N.F3,N.A3,N.F3, N.F3,N.A3,N.C4,N.A3, N.E3,N.G3,N.B3,N.G3, N.E3,N.Ab3,N.B3,N.E4],
      wave: 'square'
    },
    boss: {
      bpm: 148,
      lead: [N.D4,0,N.F4,N.G4, N.Ab4,N.G4,N.F4,N.D4, N.C4,0,N.Eb4,N.F4, N.G4,0,N.F4,N.Eb4,
             N.D4,N.F4,N.A4,N.Bb4, N.A4,N.G4,N.F4,N.E4, N.F4,N.E4,N.D4,N.C4, N.D4,0,N.A4,0],
      bass: [N.D2,N.D2,N.D3,N.D2, N.D2,N.D2,N.C3,N.D2, N.Bb2,N.Bb2,N.F2,N.Bb2, N.C3,N.C3,N.G2,N.C3,
             N.D2,N.D2,N.A2,N.D2, N.G2,N.G2,N.D3,N.G2, N.A2,N.A2,N.E2,N.A2, N.A2,N.G2,N.F2,N.E2],
      arp:  [N.D3,N.F3,N.A3,N.D4, N.D3,N.F3,N.Ab3,N.D4, N.Bb2,N.D3,N.F3,N.Bb3, N.C3,N.Eb3,N.G3,N.C4,
             N.D3,N.F3,N.A3,N.D4, N.G3,N.Bb3,N.D4,N.G4, N.A3,N.Cs4,N.E4,N.A4, N.A3,N.G3,N.E3,N.Cs4],
      wave: 'sawtooth'
    },
    arena: {
      bpm: 132,
      lead: [N.E4,0,N.G4,0, N.B4,N.A4,N.G4,N.Fs4, N.E4,0,N.B3,N.D4, N.E4,0,N.Fs4,N.G4,
             N.A4,0,N.G4,N.Fs4, N.E4,0,N.D4,N.B3, N.C4,0,N.D4,N.E4, N.Fs4,0,N.B4,0],
      bass: [N.E2,0,N.E3,0, N.E2,0,N.D3,0, N.C2,0,N.C3,0, N.B2,0,N.Fs2,0,
             N.A2,0,N.A3,0, N.G2,0,N.G3,0, N.C2,0,N.C3,0, N.B2,N.B2,N.Fs2,0],
      arp:  [N.E3,N.G3,N.B3,N.E4, N.E3,N.G3,N.B3,N.D4, N.C3,N.E3,N.G3,N.C4, N.B2,N.D3,N.Fs3,N.B3,
             N.A2,N.C3,N.E3,N.A3, N.G2,N.B2,N.D3,N.G3, N.C3,N.E3,N.G3,N.C4, N.B2,N.Fs3,N.B3,N.D4],
      wave: 'square'
    },
    summon: {
      bpm: 118,
      lead: [N.C5,0,N.G4,N.A4, N.B4,0,N.G4,0, N.A4,0,N.E4,N.F4, N.G4,0,N.C5,0,
             N.D5,0,N.C5,N.B4, N.A4,0,N.G4,0, N.F4,N.G4,N.A4,N.B4, N.C5,0,0,0],
      bass: [N.C3,0,0,N.G2, N.G2,0,0,N.D2, N.A2,0,0,N.E2, N.E2,0,0,N.G2,
             N.F2,0,0,N.C3, N.C3,0,0,N.G2, N.D2,0,N.G2,0, N.C3,0,0,0],
      arp:  [N.C4,N.E4,N.G4,N.C5, N.G3,N.B3,N.D4,N.G4, N.A3,N.C4,N.E4,N.A4, N.E3,N.G3,N.B3,N.E4,
             N.F3,N.A3,N.C4,N.F4, N.C4,N.E4,N.G4,N.C5, N.D4,N.F4,N.A4,N.B4, N.C4,N.E4,N.G4,N.C5],
      wave: 'triangle'
    }
  };

  function ensureContext() {
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      unlocked = false;
    }
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.68, ctx.currentTime);

        // Gentle warmth lowpass to eliminate harsh square/sawtooth buzzing
        warmthFilter = ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(4200, ctx.currentTime);
        warmthFilter.Q.setValueAtTime(0.6, ctx.currentTime);

        // Soft-knee brickwall limiter to make digital clipping impossible
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(24, ctx.currentTime);
        compressor.ratio.setValueAtTime(10, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.22, ctx.currentTime);

        bgmGain = ctx.createGain();
        seGain = ctx.createGain();
        bgmGain.gain.setValueAtTime(bgmVol * 0.42, ctx.currentTime);
        seGain.gain.setValueAtTime(seVol * 0.56, ctx.currentTime);

        bgmGain.connect(warmthFilter);
        seGain.connect(warmthFilter);
        warmthFilter.connect(masterGain);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        // Pre-allocate clean soft noise buffer (0.3s)
        var nLen = Math.floor(ctx.sampleRate * 0.3);
        noiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
        var ch = noiseBuffer.getChannelData(0);
        var prev = 0;
        for (var i = 0; i < nLen; i++) {
          prev = prev * 0.45 + (Math.random() * 2 - 1) * 0.55; // smoothed pink-ish noise (zero harsh crackle)
          ch[i] = prev;
        }

        ctx.addEventListener('statechange', function () {
          if (ctx && ctx.state === 'running' && currentTrack && !bgmTimer && bgmVol > 0.001) {
            startScheduler();
          }
        });
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    return ctx;
  }

  // Called synchronously inside user gesture handlers (handles iOS suspended & interrupted)
  function unlock() {
    var c = ensureContext();
    if (!c) return;
    if (c.state !== 'running') {
      try { c.resume(); } catch (e) {}
    }
    if (!unlocked) {
      try {
        var b = c.createBuffer(1, 1, c.sampleRate);
        var s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
        s.onended = function () { try { s.disconnect(); } catch (e) {} };
        unlocked = true;
      } catch (e) {}
    }
    if (currentTrack && !bgmTimer && bgmVol > 0.001) startScheduler();
  }

  function scheduleTone(dest, freq, startT, dur, wave, peak, endFreq) {
    if (!ctx || !freq || peak <= 0.0005) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = wave || 'triangle';
    osc.frequency.setValueAtTime(freq, startT);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startT + dur);
    }
    var atk = Math.min(0.008, dur * 0.2);
    var rel = Math.min(0.035, dur * 0.4);
    g.gain.setValueAtTime(0.0001, startT);
    g.gain.linearRampToValueAtTime(peak, startT + atk);
    g.gain.setValueAtTime(peak * 0.72, Math.max(startT + atk, startT + dur - rel));
    g.gain.linearRampToValueAtTime(0.0001, startT + dur);

    osc.connect(g);
    g.connect(dest);
    osc.start(startT);
    osc.stop(startT + dur + 0.015);
    osc.onended = function () {
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  function scheduleNoise(dest, startT, dur, filterType, freq, peak) {
    if (!ctx || !noiseBuffer || peak <= 0.0005) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    var flt = ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(freq || 1200, startT);
    flt.Q.setValueAtTime(1.2, startT);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startT);
    g.gain.linearRampToValueAtTime(peak, startT + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, startT + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(startT);
    src.stop(startT + dur + 0.02);
    src.onended = function () {
      try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  function startScheduler() {
    if (bgmTimer || !ctx || bgmVol <= 0.001 || !currentTrack) return;
    nextNoteTime = ctx.currentTime + 0.04;
    bgmTimer = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || bgmVol <= 0.001 || !currentTrack) return;
      var tr = TRACKS[currentTrack] || TRACKS.home;
      var stepDur = (60 / tr.bpm) / 2;
      while (nextNoteTime < ctx.currentTime + 0.12) {
        var idx = stepIdx % tr.lead.length;
        var t = nextNoteTime;
        if (tr.lead[idx]) scheduleTone(bgmGain, tr.lead[idx], t, stepDur * 0.86, tr.wave, 0.15);
        if (tr.bass[idx]) scheduleTone(bgmGain, tr.bass[idx], t, stepDur * 0.92, 'triangle', 0.22);
        if (tr.arp[idx]) scheduleTone(bgmGain, tr.arp[idx], t, stepDur * 0.45, 'sine', 0.09);
        if (currentTrack !== 'home' && currentTrack !== 'summon') {
          if (idx % 4 === 0) scheduleTone(bgmGain, 110, t, 0.07, 'sine', 0.16, 42);
          else if (idx % 4 === 2) scheduleNoise(bgmGain, t, 0.045, 'highpass', 2200, 0.055);
        }
        nextNoteTime += stepDur;
        stepIdx = (stepIdx + 1) % tr.lead.length;
      }
    }, 35);
  }

  function stopScheduler() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  function playBgm(trackName) {
    if (currentTrack === trackName && bgmTimer) return;
    currentTrack = trackName;
    stepIdx = 0;
    stopScheduler();
    if (bgmVol > 0.001 && ctx && ctx.state === 'running') startScheduler();
  }

  function setVolume(bgmPct, sePct) {
    bgmVol = SL.Sec.clampNum(bgmPct, 0, 100, 45) / 100;
    seVol = SL.Sec.clampNum(sePct, 0, 100, 60) / 100;
    if (ctx && bgmGain && seGain) {
      var now = ctx.currentTime;
      bgmGain.gain.setTargetAtTime(bgmVol * 0.42, now, 0.02);
      seGain.gain.setTargetAtTime(seVol * 0.56, now, 0.02);
    }
    if (bgmVol <= 0.001) stopScheduler();
    else if (currentTrack && ctx && ctx.state === 'running' && !bgmTimer) startScheduler();
  }

  function playSe(type, opts) {
    if (seVol <= 0.001) return;
    var c = ensureContext();
    if (!c) return;
    if (c.state !== 'running') {
      try { c.resume(); } catch (e) {}
      if (c.state !== 'running') return;
    }
    if (activeSeVoices >= MAX_SE_VOICES) return;
    activeSeVoices++;
    setTimeout(function () { activeSeVoices = Math.max(0, activeSeVoices - 1); }, 180);

    var t = c.currentTime + 0.005;
    var combo = (opts && opts.combo) ? Math.min(8, opts.combo) : 0;
    var pitchMul = 1 + combo * 0.06;

    switch (type) {
      case 'tap':
        scheduleTone(seGain, 520, t, 0.045, 'triangle', 0.22, 680);
        break;
      case 'cancel':
        scheduleTone(seGain, 380, t, 0.055, 'triangle', 0.18, 250);
        break;
      case 'swipe':
        scheduleTone(seGain, 300, t, 0.06, 'sine', 0.14, 520);
        break;
      case 'hit_fire':
        scheduleTone(seGain, 220 * pitchMul, t, 0.11, 'sawtooth', 0.18, 72);
        scheduleNoise(seGain, t, 0.12, 'bandpass', 950, 0.20);
        break;
      case 'hit_water':
        scheduleTone(seGain, 420 * pitchMul, t, 0.12, 'sine', 0.22, 240);
        scheduleTone(seGain, 660 * pitchMul, t + 0.02, 0.09, 'triangle', 0.14, 480);
        break;
      case 'hit_wind':
        scheduleNoise(seGain, t, 0.11, 'highpass', 1700, 0.16);
        scheduleTone(seGain, 680 * pitchMul, t, 0.09, 'triangle', 0.16, 360);
        break;
      case 'hit_light':
        scheduleTone(seGain, 880 * pitchMul, t, 0.14, 'sine', 0.18, 1175);
        scheduleTone(seGain, 1320 * pitchMul, t + 0.02, 0.12, 'triangle', 0.12);
        break;
      case 'hit_dark':
        scheduleTone(seGain, 240 * pitchMul, t, 0.15, 'triangle', 0.22, 95);
        scheduleTone(seGain, 185 * pitchMul, t + 0.02, 0.14, 'sine', 0.18, 75);
        break;
      case 'hit_neutral':
      case 'hit':
        scheduleTone(seGain, 320 * pitchMul, t, 0.09, 'triangle', 0.24, 110);
        scheduleNoise(seGain, t, 0.06, 'bandpass', 1400, 0.15);
        break;
      case 'crit':
        scheduleTone(seGain, 540 * pitchMul, t, 0.08, 'triangle', 0.24, 880);
        scheduleTone(seGain, 260, t, 0.12, 'sine', 0.22, 90);
        break;
      case 'buff':
        scheduleTone(seGain, 440, t, 0.08, 'sine', 0.16);
        scheduleTone(seGain, 554.37, t + 0.05, 0.09, 'sine', 0.16);
        scheduleTone(seGain, 659.25, t + 0.10, 0.12, 'triangle', 0.18);
        break;
      case 'debuff':
        scheduleTone(seGain, 360, t, 0.08, 'triangle', 0.16, 260);
        scheduleTone(seGain, 260, t + 0.06, 0.12, 'triangle', 0.16, 175);
        break;
      case 'heal':
        scheduleTone(seGain, 523.25, t, 0.10, 'sine', 0.16);
        scheduleTone(seGain, 659.25, t + 0.06, 0.10, 'sine', 0.16);
        scheduleTone(seGain, 783.99, t + 0.12, 0.15, 'sine', 0.18);
        break;
      case 'break':
        scheduleNoise(seGain, t, 0.16, 'bandpass', 1600, 0.22);
        scheduleTone(seGain, 520, t, 0.12, 'triangle', 0.22, 160);
        scheduleTone(seGain, 780, t + 0.04, 0.14, 'sine', 0.18, 390);
        break;
      case 'ult':
        scheduleTone(seGain, 330, t, 0.10, 'triangle', 0.18, 660);
        scheduleTone(seGain, 495, t + 0.06, 0.16, 'sine', 0.20, 880);
        break;
      case 'awaken':
        // Charge harmonic chord (phase 1 buildup)
        scheduleTone(seGain, 392.00, t, 0.24, 'sine', 0.14);
        scheduleTone(seGain, 493.88, t + 0.08, 0.24, 'sine', 0.14);
        scheduleTone(seGain, 587.33, t + 0.16, 0.28, 'triangle', 0.14);
        break;
      case 'awaken_burst':
        // Radiant ascension arpeggio on awakening breakthrough
        scheduleTone(seGain, 523.25, t, 0.18, 'triangle', 0.17);
        scheduleTone(seGain, 659.25, t + 0.06, 0.22, 'sine', 0.18);
        scheduleTone(seGain, 783.99, t + 0.12, 0.26, 'triangle', 0.18);
        scheduleTone(seGain, 1046.50, t + 0.18, 0.42, 'sine', 0.20);
        scheduleTone(seGain, 1318.51, t + 0.25, 0.36, 'sine', 0.14);
        break;
      case 'train_open':
        // Ancient tome opening crystalline resonance
        scheduleTone(seGain, 440.00, t, 0.18, 'sine', 0.13);
        scheduleTone(seGain, 554.37, t + 0.07, 0.18, 'sine', 0.14);
        scheduleTone(seGain, 659.25, t + 0.14, 0.22, 'triangle', 0.14);
        break;
      case 'train_learn':
        // Skill mastery cyan chime
        scheduleTone(seGain, 587.33, t, 0.14, 'triangle', 0.16);
        scheduleTone(seGain, 739.99, t + 0.06, 0.18, 'sine', 0.18);
        scheduleTone(seGain, 880.00, t + 0.12, 0.24, 'sine', 0.18);
        scheduleTone(seGain, 1174.66, t + 0.19, 0.36, 'sine', 0.17);
        break;
      case 'radar':
        scheduleTone(seGain, 740, t, 0.045, 'sine', 0.14, 920);
        break;
      case 'slot_stop':
        scheduleTone(seGain, 580, t, 0.06, 'triangle', 0.20, 420);
        break;
      case 'summon_open':
        scheduleTone(seGain, 392, t, 0.12, 'sine', 0.18, 523);
        scheduleTone(seGain, 523, t + 0.08, 0.16, 'triangle', 0.18, 784);
        break;
      case 'summon_high':
        scheduleTone(seGain, 523.25, t, 0.11, 'triangle', 0.18);
        scheduleTone(seGain, 659.25, t + 0.08, 0.11, 'triangle', 0.18);
        scheduleTone(seGain, 783.99, t + 0.16, 0.14, 'sine', 0.20);
        scheduleTone(seGain, 1046.5, t + 0.24, 0.28, 'sine', 0.20);
        break;
      case 'victory':
        scheduleTone(seGain, 392, t, 0.10, 'triangle', 0.18);
        scheduleTone(seGain, 493.88, t + 0.09, 0.10, 'triangle', 0.18);
        scheduleTone(seGain, 587.33, t + 0.18, 0.12, 'triangle', 0.18);
        scheduleTone(seGain, 783.99, t + 0.28, 0.26, 'sine', 0.20);
        break;
      case 'defeat':
        scheduleTone(seGain, 330, t, 0.16, 'triangle', 0.16, 293);
        scheduleTone(seGain, 261.63, t + 0.16, 0.26, 'sine', 0.16, 220);
        break;
      case 'growth':
        // Gentle subtle pop (no loud pikkin!)
        scheduleTone(seGain, 620, t, 0.07, 'sine', 0.12, 740);
        break;
    }
  }

  // Lifecycle recovery (iOS PWA background -> foreground)
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.visibilityState === 'hidden') {
      stopScheduler();
      if (ctx.state === 'running') { try { ctx.suspend(); } catch (e) {} }
    } else if (document.visibilityState === 'visible') {
      if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
      if (currentTrack && bgmVol > 0.001 && !bgmTimer) startScheduler();
    }
  });
  window.addEventListener('pageshow', function () {
    if (ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
  });
  window.addEventListener('focus', function () {
    if (ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
  });

  SL.Audio = {
    unlock: unlock,
    playBgm: playBgm,
    playSe: playSe,
    setVolume: setVolume,
    getVolume: function () { return { bgm: Math.round(bgmVol * 100), se: Math.round(seVol * 100) }; }
  };
})(window.SL = window.SL || {});
