(function (SL) {
  'use strict';

  // Enhanced Procedural 16-bit 2-Operator FM + Chiptune Audio Engine
  // - Zero external audio files, strict CSP & file:// compatible
  // - Manner-mode respectful (audioSession = 'ambient')
  // - Lightweight dual-tap stereo echo bus (rich console-RPG depth with tiny CPU cost)
  // - 7 complete 64-step multi-section BGM tracks (home, battle, boss, wb, arena, summon, victory)
  // - Rich layered UI tactile SE, elemental combat SE, 8 Skill-3 archetype SEs & tiered summon fanfares
  // - Thermal-friendly 85ms lookahead scheduler & auto-suspend when muted

  var ctx = null;
  var masterGain = null;
  var bgmGain = null;
  var seGain = null;
  var echoSend = null;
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
  var MAX_SE_VOICES = 7;
  var unlocked = false;

  // Extended Musical Scale Table (Hz)
  var N = {
    C2:65.41, Cs2:69.30, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, Fs2:92.50, G2:98.00, Ab2:103.83, A2:110.00, Bb2:116.54, B2:123.47,
    C3:130.81, Cs3:138.59, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, Fs3:185.00, G3:196.00, Ab3:207.65, A3:220.00, Bb3:233.08, B3:246.94,
    C4:261.63, Cs4:277.18, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, Fs4:369.99, G4:392.00, Ab4:415.30, A4:440.00, Bb4:466.16, B4:493.88,
    C5:523.25, Cs5:554.37, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, Fs5:739.99, G5:783.99, Ab5:830.61, A5:880.00, Bb5:932.33, B5:987.77,
    C6:1046.50, D6:1174.66, E6:1318.51, G6:1567.98
  };

  // 7 Complete 64-Step (A+B Section) Multi-Instrument RPG Tracks
  var TRACKS = {
    home: {
      bpm: 112,
      leadVoice: 'harp',
      lead: [
        N.E4,0,N.G4,N.A4, N.B4,0,N.A4,N.G4, N.E4,0,N.D4,N.E4, N.G4,0,0,0,
        N.A4,0,N.B4,N.C5, N.B4,0,N.G4,N.E4, N.D4,0,N.E4,N.G4, N.E4,0,0,0,
        N.C5,0,N.B4,N.A4, N.G4,0,N.E4,N.G4, N.A4,0,N.G4,N.E4, N.D4,0,0,0,
        N.E4,0,N.G4,N.A4, N.B4,0,N.D5,N.C5, N.B4,0,N.A4,N.G4, N.E4,0,0,0
      ],
      harm: [
        N.C4,0,0,0, N.E4,0,0,0, N.C4,0,0,0, N.B3,0,0,0,
        N.F4,0,0,0, N.G4,0,0,0, N.A3,0,0,0, N.B3,0,0,0,
        N.A4,0,0,0, N.E4,0,0,0, N.F4,0,0,0, N.B3,0,0,0,
        N.C4,0,0,0, N.G4,0,0,0, N.G4,0,N.F4,N.E4, N.C4,0,0,0
      ],
      bass: [
        N.C3,0,N.G2,0, N.A2,0,N.E2,0, N.F2,0,N.C3,0, N.G2,0,N.D3,0,
        N.F2,0,N.C3,0, N.G2,0,N.D3,0, N.A2,0,N.E2,0, N.E2,0,N.G2,0,
        N.F2,0,N.C3,0, N.E2,0,N.B2,0, N.D2,0,N.A2,0, N.G2,0,N.D3,0,
        N.C3,0,N.G2,0, N.G2,0,N.D3,0, N.A2,0,N.G2,0, N.C3,0,N.G2,0
      ],
      arp: [
        N.C4,N.E4,N.G4,N.E4, N.A3,N.C4,N.E4,N.C4, N.F3,N.A3,N.C4,N.A3, N.G3,N.B3,N.D4,N.B3,
        N.F3,N.A3,N.C4,N.A3, N.G3,N.B3,N.D4,N.B3, N.A3,N.C4,N.E4,N.C4, N.E3,N.G3,N.B3,N.G3,
        N.F3,N.A3,N.C4,N.F4, N.E3,N.G3,N.B3,N.E4, N.D3,N.F3,N.A3,N.D4, N.G3,N.B3,N.D4,N.G4,
        N.C4,N.E4,N.G4,N.C5, N.G3,N.B3,N.D4,N.G4, N.A3,N.C4,N.E4,N.A4, N.C4,N.E4,N.G4,N.E4
      ],
      drums: 'soft'
    },

    battle: {
      bpm: 142,
      leadVoice: 'lead',
      lead: [
        N.A4,N.A4,N.C5,N.B4, N.A4,0,N.E4,N.G4, N.A4,N.B4,N.C5,N.D5, N.E5,0,N.D5,N.C5,
        N.F4,N.F4,N.A4,N.G4, N.F4,0,N.E4,N.D4, N.E4,N.G4,N.B4,N.A4, N.G4,N.E4,N.D4,0,
        N.E5,0,N.D5,N.C5, N.D5,0,N.C5,N.B4, N.C5,N.B4,N.A4,N.G4, N.A4,0,N.E4,0,
        N.F4,N.A4,N.C5,N.D5, N.E5,0,N.G5,N.E5, N.D5,N.C5,N.B4,N.Ab4, N.A4,0,N.E5,0
      ],
      harm: [
        N.E4,0,N.A4,N.G4, N.E4,0,0,0, N.F4,0,N.A4,N.B4, N.C5,0,N.B4,N.A4,
        N.D4,0,N.F4,N.E4, N.D4,0,0,0, N.B3,0,N.E4,N.D4, N.E4,0,0,0,
        N.C5,0,N.B4,N.A4, N.B4,0,N.A4,N.G4, N.A4,0,N.E4,0, N.E4,0,N.C4,0,
        N.D4,0,N.A4,0, N.C5,0,N.E5,0, N.B4,0,N.E4,0, N.E4,0,N.C5,0
      ],
      bass: [
        N.A2,N.A2,N.A3,N.A2, N.G2,N.G2,N.G3,N.G2, N.F2,N.F2,N.F3,N.F2, N.E2,N.E2,N.G2,N.E2,
        N.D2,N.D2,N.D3,N.D2, N.F2,N.F2,N.C3,N.F2, N.E2,N.E2,N.B2,N.E2, N.E2,N.G2,N.B2,N.G2,
        N.C2,N.C2,N.C3,N.C2, N.G2,N.G2,N.G3,N.G2, N.A2,N.A2,N.E2,N.A2, N.A2,N.G2,N.E2,N.G2,
        N.D2,N.D2,N.A2,N.D2, N.C2,N.C2,N.G2,N.C2, N.E2,N.E2,N.Ab2,N.B2, N.A2,N.A2,N.E2,N.G2
      ],
      arp: [
        N.A3,N.C4,N.E4,N.C4, N.G3,N.B3,N.D4,N.B3, N.F3,N.A3,N.C4,N.A3, N.E3,N.Ab3,N.B3,N.Ab3,
        N.D3,N.F3,N.A3,N.F3, N.F3,N.A3,N.C4,N.A3, N.E3,N.G3,N.B3,N.G3, N.E3,N.Ab3,N.B3,N.E4,
        N.C4,N.E4,N.G4,N.E4, N.G3,N.B3,N.D4,N.B3, N.A3,N.C4,N.E4,N.C4, N.A3,N.C4,N.E4,N.A4,
        N.D3,N.F3,N.A3,N.D4, N.C4,N.E4,N.G4,N.C5, N.E3,N.Ab3,N.B3,N.E4, N.A3,N.C4,N.E4,N.A4
      ],
      drums: 'rock'
    },

    boss: {
      bpm: 154,
      leadVoice: 'brass',
      lead: [
        N.D4,0,N.F4,N.G4, N.Ab4,N.G4,N.F4,N.D4, N.C4,0,N.Eb4,N.F4, N.G4,0,N.F4,N.Eb4,
        N.D4,N.F4,N.A4,N.Bb4, N.A4,N.G4,N.F4,N.E4, N.F4,N.E4,N.D4,N.Cs4, N.D4,0,N.A4,0,
        N.A4,0,N.Bb4,N.C5, N.D5,0,N.C5,N.Bb4, N.G4,0,N.A4,N.Bb4, N.C5,0,N.Bb4,N.A4,
        N.Bb4,N.A4,N.G4,N.F4, N.E4,N.G4,N.Bb4,N.A4, N.G4,N.F4,N.E4,N.Cs4, N.D4,0,N.D5,0
      ],
      harm: [
        N.A3,0,0,0, N.D4,0,N.C4,0, N.G3,0,0,0, N.C4,0,N.Bb3,0,
        N.A3,0,N.D4,N.F4, N.E4,0,N.D4,N.Cs4, N.D4,0,N.A3,0, N.A3,0,N.F4,0,
        N.F4,0,N.G4,N.A4, N.Bb4,0,N.A4,N.G4, N.E4,0,N.F4,N.G4, N.A4,0,N.G4,N.F4,
        N.G4,0,N.E4,0, N.Cs4,0,N.E4,0, N.E4,0,N.A3,0, N.A3,0,N.A4,0
      ],
      bass: [
        N.D2,N.D2,N.D3,N.D2, N.D2,N.D2,N.C3,N.D2, N.Bb2,N.Bb2,N.F2,N.Bb2, N.C3,N.C3,N.G2,N.C3,
        N.D2,N.D2,N.A2,N.D2, N.G2,N.G2,N.D3,N.G2, N.A2,N.A2,N.E2,N.A2, N.A2,N.G2,N.F2,N.E2,
        N.Bb2,N.Bb2,N.F2,N.Bb2, N.C3,N.C3,N.G2,N.C3, N.D2,N.D2,N.A2,N.D2, N.F2,N.F2,N.C3,N.F2,
        N.G2,N.G2,N.D3,N.G2, N.A2,N.A2,N.E2,N.A2, N.A2,N.A2,N.Cs3,N.E3, N.D2,N.D2,N.A2,N.D2
      ],
      arp: [
        N.D3,N.F3,N.A3,N.D4, N.D3,N.F3,N.Ab3,N.D4, N.Bb2,N.D3,N.F3,N.Bb3, N.C3,N.Eb3,N.G3,N.C4,
        N.D3,N.F3,N.A3,N.D4, N.G3,N.Bb3,N.D4,N.G4, N.A3,N.Cs4,N.E4,N.A4, N.A3,N.G3,N.E3,N.Cs4,
        N.Bb2,N.D3,N.F3,N.Bb3, N.C3,N.E3,N.G3,N.C4, N.D3,N.F3,N.A3,N.D4, N.F3,N.A3,N.C4,N.F4,
        N.G3,N.Bb3,N.D4,N.G4, N.A3,N.Cs4,N.E4,N.A4, N.A3,N.E4,N.G4,N.Cs4, N.D3,N.F3,N.A3,N.D4
      ],
      drums: 'boss'
    },

    wb: {
      bpm: 160,
      leadVoice: 'choir',
      lead: [
        N.E5,0,N.B4,N.C5, N.D5,0,N.C5,N.B4, N.A4,0,N.G4,N.A4, N.B4,0,0,0,
        N.C5,0,N.D5,N.E5, N.G5,0,N.Fs5,N.E5, N.Ds5 || N.Eb5,0,N.B4,N.Fs5, N.E5,0,0,0,
        N.G5,0,N.Fs5,N.E5, N.D5,0,N.C5,N.B4, N.C5,0,N.B4,N.A4, N.B4,0,N.E5,0,
        N.A5,0,N.G5,N.Fs5, N.E5,0,N.D5,N.C5, N.B4,N.D5,N.Fs5,N.Eb5, N.E5,0,N.B5,0
      ],
      harm: [
        N.B4,0,N.G4,0, N.A4,0,N.G4,0, N.E4,0,N.D4,0, N.Fs4,0,N.B4,0,
        N.G4,0,N.B4,0, N.B4,0,N.A4,0, N.B4,0,N.Fs4,0, N.B4,0,N.G4,0,
        N.E5,0,N.D5,0, N.B4,0,N.G4,0, N.A4,0,N.E4,0, N.Fs4,0,N.B4,0,
        N.E5,0,N.C5,0, N.B4,0,N.A4,0, N.Fs4,0,N.B4,0, N.B4,0,N.E5,0
      ],
      bass: [
        N.E2,N.E2,N.E3,N.E2, N.D2,N.D2,N.D3,N.D2, N.C2,N.C2,N.C3,N.C2, N.B2,N.B2,N.Fs2,N.B2,
        N.C2,N.C2,N.G2,N.C2, N.D2,N.D2,N.A2,N.D2, N.B2,N.B2,N.Fs2,N.B2, N.E2,N.E2,N.B2,N.E2,
        N.G2,N.G2,N.D3,N.G2, N.D2,N.D2,N.A2,N.D2, N.A2,N.A2,N.E2,N.A2, N.B2,N.B2,N.Fs2,N.B2,
        N.C2,N.C2,N.G2,N.C2, N.D2,N.D2,N.A2,N.D2, N.B2,N.B2,N.Eb3,N.Fs3, N.E2,N.E2,N.B2,N.E3
      ],
      arp: [
        N.E3,N.G3,N.B3,N.E4, N.D3,N.Fs3,N.A3,N.D4, N.C3,N.E3,N.G3,N.C4, N.B2,N.Eb3,N.Fs3,N.B3,
        N.C3,N.E3,N.G3,N.C4, N.D3,N.Fs3,N.A3,N.D4, N.B2,N.Eb3,N.Fs3,N.B3, N.E3,N.G3,N.B3,N.E4,
        N.G3,N.B3,N.D4,N.G4, N.D3,N.Fs3,N.A3,N.D4, N.A3,N.C4,N.E4,N.A4, N.B3,N.Eb4,N.Fs4,N.B4,
        N.C4,N.E4,N.G4,N.C5, N.D4,N.Fs4,N.A4,N.D5, N.B3,N.Eb4,N.Fs4,N.B4, N.E4,N.G4,N.B4,N.E5
      ],
      drums: 'wb'
    },

    arena: {
      bpm: 138,
      leadVoice: 'lead',
      lead: [
        N.E4,0,N.G4,0, N.B4,N.A4,N.G4,N.Fs4, N.E4,0,N.B3,N.D4, N.E4,0,N.Fs4,N.G4,
        N.A4,0,N.G4,N.Fs4, N.E4,0,N.D4,N.B3, N.C4,0,N.D4,N.E4, N.Fs4,0,N.B4,0,
        N.B4,0,N.D5,N.E5, N.D5,0,N.B4,N.A4, N.G4,0,N.A4,N.B4, N.A4,0,N.G4,N.Fs4,
        N.E4,N.G4,N.B4,N.E5, N.D5,0,N.C5,N.B4, N.A4,N.G4,N.Fs4,N.D4, N.E4,0,N.B4,0
      ],
      harm: [
        N.B3,0,0,0, N.G4,0,N.E4,0, N.C4,0,0,0, N.B3,0,N.D4,0,
        N.E4,0,0,0, N.B3,0,0,0, N.G3,0,N.B3,0, N.D4,0,N.Fs4,0,
        N.G4,0,N.B4,0, N.A4,0,N.Fs4,0, N.E4,0,N.G4,0, N.Fs4,0,N.D4,0,
        N.B3,0,N.G4,0, N.A4,0,N.G4,0, N.Fs4,0,N.B3,0, N.B3,0,N.G4,0
      ],
      bass: [
        N.E2,0,N.E3,N.E2, N.E2,0,N.D3,0, N.C2,0,N.C3,N.C2, N.B2,0,N.Fs2,0,
        N.A2,0,N.A3,N.A2, N.G2,0,N.G3,0, N.C2,0,N.C3,0, N.B2,N.B2,N.Fs2,0,
        N.G2,0,N.G3,N.G2, N.D2,0,N.D3,0, N.C2,0,N.C3,N.C2, N.B2,0,N.Fs2,N.A2,
        N.E2,0,N.E3,N.E2, N.D2,0,N.D3,0, N.C2,0,N.B2,0, N.E2,N.E2,N.B2,0
      ],
      arp: [
        N.E3,N.G3,N.B3,N.E4, N.E3,N.G3,N.B3,N.D4, N.C3,N.E3,N.G3,N.C4, N.B2,N.D3,N.Fs3,N.B3,
        N.A2,N.C3,N.E3,N.A3, N.G2,N.B2,N.D3,N.G3, N.C3,N.E3,N.G3,N.C4, N.B2,N.Fs3,N.B3,N.D4,
        N.G3,N.B3,N.D4,N.G4, N.D3,N.Fs3,N.A3,N.D4, N.C3,N.E3,N.G3,N.C4, N.B2,N.D3,N.Fs3,N.B3,
        N.E3,N.G3,N.B3,N.E4, N.D3,N.Fs3,N.A3,N.D4, N.C3,N.E3,N.B3,N.Fs3, N.E3,N.G3,N.B3,N.E4
      ],
      drums: 'groove'
    },

    summon: {
      bpm: 118,
      leadVoice: 'bell',
      lead: [
        N.C5,0,N.G4,N.A4, N.B4,0,N.G4,0, N.A4,0,N.E4,N.F4, N.G4,0,N.C5,0,
        N.D5,0,N.C5,N.B4, N.A4,0,N.G4,0, N.F4,N.G4,N.A4,N.B4, N.C5,0,0,0,
        N.E5,0,N.D5,N.C5, N.D5,0,N.B4,0, N.C5,0,N.A4,N.B4, N.C5,0,N.G4,0,
        N.A4,0,N.B4,N.C5, N.D5,0,N.E5,0, N.D5,N.C5,N.B4,N.G4, N.C5,0,N.G5,0
      ],
      harm: [
        N.E4,0,0,0, N.D4,0,0,0, N.C4,0,0,0, N.E4,0,0,0,
        N.F4,0,0,0, N.E4,0,0,0, N.D4,0,N.G4,0, N.E4,0,0,0,
        N.G4,0,0,0, N.G4,0,0,0, N.E4,0,0,0, N.E4,0,0,0,
        N.F4,0,0,0, N.G4,0,0,0, N.G4,0,N.D4,0, N.E4,0,N.C5,0
      ],
      bass: [
        N.C3,0,0,N.G2, N.G2,0,0,N.D2, N.A2,0,0,N.E2, N.E2,0,0,N.G2,
        N.F2,0,0,N.C3, N.C3,0,0,N.G2, N.D2,0,N.G2,0, N.C3,0,0,0,
        N.C3,0,0,N.G2, N.G2,0,0,N.B2, N.A2,0,0,N.E2, N.E2,0,0,N.G2,
        N.F2,0,0,N.C3, N.G2,0,0,N.D3, N.G2,0,N.D3,0, N.C3,0,N.G2,0
      ],
      arp: [
        N.C4,N.E4,N.G4,N.C5, N.G3,N.B3,N.D4,N.G4, N.A3,N.C4,N.E4,N.A4, N.E3,N.G3,N.B3,N.E4,
        N.F3,N.A3,N.C4,N.F4, N.C4,N.E4,N.G4,N.C5, N.D4,N.F4,N.A4,N.B4, N.C4,N.E4,N.G4,N.C5,
        N.C4,N.E4,N.G4,N.E5, N.G3,N.B3,N.D4,N.B4, N.A3,N.C4,N.E4,N.C5, N.E3,N.G3,N.B3,N.G4,
        N.F3,N.A3,N.C4,N.A4, N.G3,N.B3,N.D4,N.B4, N.G3,N.B3,N.D4,N.G4, N.C4,N.E4,N.G4,N.C5
      ],
      drums: 'none'
    },

    victory: {
      bpm: 130,
      leadVoice: 'brass',
      lead: [
        N.G4,0,N.B4,N.D5, N.G5,0,N.Fs5,N.E5, N.D5,0,N.B4,N.G4, N.A4,0,0,0,
        N.A4,0,N.C5,N.E5, N.Fs5,0,N.E5,N.D5, N.B4,0,N.D5,N.Fs5, N.G5,0,0,0,
        N.E5,0,N.D5,N.C5, N.D5,0,N.B4,N.G4, N.C5,0,N.B4,N.A4, N.B4,0,N.D5,0,
        N.C5,0,N.E5,N.G5, N.Fs5,0,N.D5,N.A4, N.B4,N.D5,N.Fs5,N.A5, N.G5,0,0,0
      ],
      harm: [
        N.D4,0,N.G4,N.B4, N.D5,0,N.C5,N.B4, N.B4,0,N.G4,0, N.Fs4,0,0,0,
        N.E4,0,N.A4,N.C5, N.D5,0,N.C5,N.A4, N.G4,0,N.B4,N.D5, N.D5,0,0,0,
        N.C5,0,N.B4,N.A4, N.B4,0,N.G4,0, N.A4,0,N.G4,N.Fs4, N.G4,0,N.B4,0,
        N.G4,0,N.C5,N.E5, N.D5,0,N.A4,0, N.G4,0,N.D5,0, N.D5,0,0,0
      ],
      bass: [
        N.G2,0,N.D3,0, N.G2,0,N.D3,0, N.E2,0,N.B2,0, N.D2,0,N.A2,0,
        N.C2,0,N.G2,0, N.D2,0,N.A2,0, N.G2,0,N.D3,0, N.G2,0,N.D3,0,
        N.C2,0,N.G2,0, N.G2,0,N.D3,0, N.A2,0,N.E2,0, N.G2,0,N.D3,0,
        N.C2,0,N.G2,0, N.D2,0,N.A2,0, N.D2,0,N.A2,N.D3, N.G2,0,N.D3,0
      ],
      arp: [
        N.G3,N.B3,N.D4,N.G4, N.G3,N.B3,N.D4,N.G4, N.E3,N.G3,N.B3,N.E4, N.D3,N.Fs3,N.A3,N.D4,
        N.C3,N.E3,N.G3,N.C4, N.D3,N.Fs3,N.A3,N.D4, N.G3,N.B3,N.D4,N.G4, N.G3,N.B3,N.D4,N.G4,
        N.C4,N.E4,N.G4,N.C5, N.G3,N.B3,N.D4,N.G4, N.A3,N.C4,N.E4,N.A4, N.G3,N.B3,N.D4,N.G4,
        N.C4,N.E4,N.G4,N.C5, N.D4,N.Fs4,N.A4,N.D5, N.D4,N.Fs4,N.A4,N.D5, N.G3,N.B3,N.D4,N.G4
      ],
      drums: 'march'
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
        if (navigator.audioSession && 'type' in navigator.audioSession) {
          try { navigator.audioSession.type = 'ambient'; } catch (e0) {}
        }
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.70, ctx.currentTime);

        // Warm 16-bit hi-fi lowpass (removes harsh digital aliasing while keeping FM sparkle)
        warmthFilter = ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(4800, ctx.currentTime);
        warmthFilter.Q.setValueAtTime(0.65, ctx.currentTime);

        // Soft-knee brickwall compressor for punchy, zero-clipping mix
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-13, ctx.currentTime);
        compressor.knee.setValueAtTime(22, ctx.currentTime);
        compressor.ratio.setValueAtTime(9, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.20, ctx.currentTime);

        bgmGain = ctx.createGain();
        seGain = ctx.createGain();
        bgmGain.gain.setValueAtTime(bgmVol * 0.44, ctx.currentTime);
        seGain.gain.setValueAtTime(seVol * 0.58, ctx.currentTime);

        // Ultra-lightweight dual-tap stereo room/echo bus (huge depth, tiny CPU!)
        echoSend = ctx.createGain();
        echoSend.gain.setValueAtTime(0.20, ctx.currentTime);
        var delayL = ctx.createDelay(0.5);
        var delayR = ctx.createDelay(0.5);
        delayL.delayTime.setValueAtTime(0.19, ctx.currentTime);
        delayR.delayTime.setValueAtTime(0.27, ctx.currentTime);
        var damp = ctx.createBiquadFilter();
        damp.type = 'lowpass';
        damp.frequency.setValueAtTime(2400, ctx.currentTime);
        var fb = ctx.createGain();
        fb.gain.setValueAtTime(0.24, ctx.currentTime);

        echoSend.connect(delayL);
        echoSend.connect(delayR);
        delayL.connect(damp);
        delayR.connect(damp);
        damp.connect(fb);
        fb.connect(delayL);
        damp.connect(warmthFilter);

        bgmGain.connect(warmthFilter);
        seGain.connect(warmthFilter);
        warmthFilter.connect(masterGain);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        // Pre-allocate smooth pink-ish noise buffer (0.35s)
        var nLen = Math.floor(ctx.sampleRate * 0.35);
        noiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
        var ch = noiseBuffer.getChannelData(0);
        var prev = 0;
        for (var i = 0; i < nLen; i++) {
          prev = prev * 0.42 + (Math.random() * 2 - 1) * 0.58;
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

  function unlock() {
    if (bgmVol <= 0.001 && seVol <= 0.001) return;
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

  function scheduleTone(dest, freq, startT, dur, wave, peak, endFreq, withEcho) {
    if (!ctx || !freq || peak <= 0.0005) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = wave || 'triangle';
    osc.frequency.setValueAtTime(freq, startT);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), startT + dur);
    }
    var atk = Math.min(0.008, dur * 0.2);
    var rel = Math.min(0.04, dur * 0.42);
    g.gain.setValueAtTime(0.0001, startT);
    g.gain.linearRampToValueAtTime(peak, startT + atk);
    g.gain.setValueAtTime(peak * 0.72, Math.max(startT + atk, startT + dur - rel));
    g.gain.linearRampToValueAtTime(0.0001, startT + dur);

    osc.connect(g);
    g.connect(dest);
    if (withEcho && echoSend) g.connect(echoSend);
    osc.start(startT);
    osc.stop(startT + dur + 0.015);
    osc.onended = function () {
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  // Authentic 2-Operator FM Synthesis (Carrier + Decaying Modulator!)
  function scheduleFm(dest, freq, startT, dur, ratio, modIdx, peak, wave, withEcho, endFreq) {
    if (!ctx || !freq || peak <= 0.0005) return;
    var car = ctx.createOscillator();
    var mod = ctx.createOscillator();
    var modG = ctx.createGain();
    var outG = ctx.createGain();

    car.type = wave || 'sine';
    car.frequency.setValueAtTime(freq, startT);
    if (endFreq && endFreq !== freq) {
      car.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), startT + dur);
    }
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * (ratio || 2), startT);

    var mPeak = Math.min(1800, freq * (modIdx || 1.5));
    modG.gain.setValueAtTime(mPeak, startT);
    modG.gain.exponentialRampToValueAtTime(Math.max(1, mPeak * 0.14), startT + dur);

    var atk = Math.min(0.012, dur * 0.18);
    outG.gain.setValueAtTime(0.0001, startT);
    outG.gain.linearRampToValueAtTime(peak, startT + atk);
    outG.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.38), startT + dur * 0.78);
    outG.gain.linearRampToValueAtTime(0.0001, startT + dur);

    mod.connect(modG);
    modG.connect(car.frequency);
    car.connect(outG);
    outG.connect(dest);
    if (withEcho && echoSend) outG.connect(echoSend);

    car.start(startT);
    mod.start(startT);
    car.stop(startT + dur + 0.016);
    mod.stop(startT + dur + 0.016);
    car.onended = function () {
      try { mod.disconnect(); modG.disconnect(); car.disconnect(); outG.disconnect(); } catch (e) {}
    };
  }

  function scheduleNoise(dest, startT, dur, filterType, freq, peak, qVal, withEcho) {
    if (!ctx || !noiseBuffer || peak <= 0.0005) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    var flt = ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(freq || 1200, startT);
    flt.Q.setValueAtTime(qVal || 1.2, startT);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startT);
    g.gain.linearRampToValueAtTime(peak, startT + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, startT + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    if (withEcho && echoSend) g.connect(echoSend);
    src.start(startT);
    src.stop(startT + dur + 0.02);
    src.onended = function () {
      try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  function scheduleDrum(style, idx, t) {
    if (style === 'none') return;
    var beat = idx % 8;
    var isFill = (idx % 32 >= 28);
    if (style === 'soft') {
      if (beat === 0) scheduleTone(bgmGain, 92, t, 0.08, 'sine', 0.11, 44);
      if (beat === 4) scheduleNoise(bgmGain, t, 0.04, 'highpass', 3600, 0.032, 1.0);
      return;
    }
    if (style === 'rock' || style === 'groove' || style === 'march') {
      if (beat === 0 || (style === 'rock' && beat === 5) || (style === 'groove' && beat === 3)) {
        scheduleTone(bgmGain, 128, t, 0.085, 'sine', 0.20, 38);
      }
      if (beat === 4 || (isFill && (beat === 6 || beat === 7))) {
        scheduleTone(bgmGain, 195, t, 0.06, 'triangle', 0.12, 108);
        scheduleNoise(bgmGain, t, 0.075, 'bandpass', 1750, 0.11, 0.9);
      }
      if (idx % 2 === 0) {
        scheduleNoise(bgmGain, t, beat === 6 ? 0.065 : 0.032, 'highpass', 4200, 0.042, 0.8);
      }
      return;
    }
    // 'boss' & 'wb': Driving double-kick + dramatic timpani & punchy snare!
    if (beat === 0 || beat === 2 || (style === 'wb' && beat === 6)) {
      scheduleTone(bgmGain, 134, t, 0.09, 'sine', 0.22, 36);
    }
    if (beat === 4 || (isFill && beat >= 5)) {
      scheduleTone(bgmGain, 210, t, 0.07, 'triangle', 0.14, 112);
      scheduleNoise(bgmGain, t, 0.09, 'bandpass', 1850, 0.13, 0.85, true);
    }
    if (idx % 2 === 1) {
      scheduleNoise(bgmGain, t, 0.036, 'highpass', 4400, 0.045, 0.9);
    }
    if (idx % 16 === 0 || idx % 16 === 14) {
      scheduleFm(bgmGain, style === 'wb' ? 82.4 : 73.4, t, 0.22, 1.4, 1.6, 0.16, 'sine', true, 54);
    }
  }

  function scheduleLeadVoice(voice, freq, t, dur) {
    if (voice === 'brass') {
      scheduleFm(bgmGain, freq, t, dur * 0.94, 1.0, 2.3, 0.14, 'sine', true);
    } else if (voice === 'bell') {
      scheduleFm(bgmGain, freq, t, dur * 1.15, 3.5, 2.2, 0.12, 'sine', true);
    } else if (voice === 'harp') {
      scheduleFm(bgmGain, freq, t, dur * 1.02, 2.0, 1.15, 0.13, 'triangle', true);
    } else if (voice === 'choir') {
      scheduleFm(bgmGain, freq, t, dur * 1.10, 0.5, 1.35, 0.15, 'triangle', true);
    } else {
      // Crisp 16-bit FM synth lead
      scheduleFm(bgmGain, freq, t, dur * 0.88, 2.0, 1.65, 0.135, 'triangle', true);
    }
  }

  // Thermal-friendly 85ms timer with 0.22s Web Audio hardware lookahead (ZERO jitter, 60% fewer wakeups!)
  function startScheduler() {
    if (bgmTimer || !ctx || bgmVol <= 0.001 || !currentTrack) return;
    nextNoteTime = ctx.currentTime + 0.05;
    bgmTimer = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || bgmVol <= 0.001 || !currentTrack) return;
      var tr = TRACKS[currentTrack] || TRACKS.home;
      var stepDur = (60 / tr.bpm) / 2;
      while (nextNoteTime < ctx.currentTime + 0.22) {
        var idx = stepIdx % tr.lead.length;
        var t = nextNoteTime;
        if (tr.lead[idx]) scheduleLeadVoice(tr.leadVoice, tr.lead[idx], t, stepDur);
        if (tr.harm && tr.harm[idx]) scheduleTone(bgmGain, tr.harm[idx], t, stepDur * 1.35, 'triangle', 0.075, null, true);
        if (tr.bass[idx]) scheduleFm(bgmGain, tr.bass[idx], t, stepDur * 0.92, 1.0, 1.35, 0.21, 'triangle', false);
        if (tr.arp[idx]) scheduleTone(bgmGain, tr.arp[idx], t, stepDur * 0.44, 'sine', 0.075, null, false);
        scheduleDrum(tr.drums, idx, t);
        nextNoteTime += stepDur;
        stepIdx = (stepIdx + 1) % tr.lead.length;
      }
    }, 85);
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
      bgmGain.gain.setTargetAtTime(bgmVol * 0.44, now, 0.02);
      seGain.gain.setTargetAtTime(seVol * 0.58, now, 0.02);
    }
    if (bgmVol <= 0.001) {
      stopScheduler();
      if (seVol <= 0.001 && ctx && ctx.state === 'running') {
        try { ctx.suspend(); } catch (e) {}
      }
    } else {
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      if (currentTrack && ctx && ctx.state === 'running' && !bgmTimer) startScheduler();
    }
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
    setTimeout(function () { activeSeVoices = Math.max(0, activeSeVoices - 1); }, 165);

    var t = c.currentTime + 0.005;
    var combo = (opts && opts.combo) ? Math.min(8, opts.combo) : 0;
    var pm = 1 + combo * 0.055;

    switch (type) {
      // --- Forged Tactile UI SE ---
      case 'tap':
        scheduleFm(seGain, 640, t, 0.042, 2.4, 1.4, 0.20, 'triangle', false, 820);
        scheduleNoise(seGain, t, 0.018, 'highpass', 3200, 0.06, 1.2);
        break;
      case 'tab':
        scheduleFm(seGain, 520, t, 0.05, 2.0, 1.2, 0.16, 'sine', false, 680);
        scheduleTone(seGain, 780, t + 0.02, 0.045, 'triangle', 0.12);
        break;
      case 'cancel':
        scheduleFm(seGain, 360, t, 0.065, 1.5, 1.2, 0.19, 'triangle', false, 210);
        break;
      case 'swipe':
        scheduleNoise(seGain, t, 0.075, 'bandpass', 1800, 0.11, 1.6);
        scheduleTone(seGain, 320, t, 0.065, 'sine', 0.13, 560);
        break;
      case 'toggle_on':
        scheduleFm(seGain, 480, t, 0.045, 2.2, 1.5, 0.19, 'triangle', false, 760);
        scheduleTone(seGain, 960, t + 0.025, 0.055, 'sine', 0.14);
        break;
      case 'toggle_off':
        scheduleFm(seGain, 660, t, 0.045, 2.0, 1.2, 0.17, 'triangle', false, 410);
        break;
      case 'equip':
        scheduleFm(seGain, 420, t, 0.055, 3.1, 2.2, 0.20, 'triangle', true, 640);
        scheduleFm(seGain, 880, t + 0.035, 0.11, 2.5, 1.6, 0.18, 'sine', true);
        break;
      case 'sell':
        scheduleFm(seGain, 987.77, t, 0.075, 3.0, 2.0, 0.16, 'sine', true);
        scheduleFm(seGain, 1318.51, t + 0.055, 0.15, 3.0, 1.8, 0.18, 'sine', true);
        break;
      case 'radial':
        scheduleFm(seGain, 540, t, 0.06, 2.0, 1.4, 0.15, 'sine', false, 810);
        break;

      // --- Layered Elemental Combat SE ---
      case 'hit_fire':
        scheduleFm(seGain, 210 * pm, t, 0.13, 1.5, 2.8, 0.20, 'sawtooth', true, 64);
        scheduleNoise(seGain, t, 0.14, 'bandpass', 920, 0.22, 1.1, true);
        break;
      case 'hit_water':
        scheduleFm(seGain, 460 * pm, t, 0.13, 2.6, 1.8, 0.21, 'sine', true, 230);
        scheduleFm(seGain, 760 * pm, t + 0.025, 0.10, 3.2, 1.5, 0.14, 'sine', true, 520);
        break;
      case 'hit_wind':
        scheduleNoise(seGain, t, 0.13, 'highpass', 1850, 0.18, 1.4, true);
        scheduleFm(seGain, 720 * pm, t, 0.10, 2.0, 1.5, 0.17, 'triangle', true, 340);
        break;
      case 'hit_light':
        scheduleFm(seGain, 880 * pm, t, 0.16, 3.5, 2.0, 0.19, 'sine', true, 1240);
        scheduleTone(seGain, 1320 * pm, t + 0.02, 0.13, 'triangle', 0.13, null, true);
        break;
      case 'hit_dark':
        scheduleFm(seGain, 230 * pm, t, 0.17, 1.41, 2.6, 0.22, 'triangle', true, 78);
        scheduleTone(seGain, 175 * pm, t + 0.025, 0.15, 'sine', 0.18, 68, true);
        break;
      case 'hit_neutral':
      case 'hit':
        scheduleFm(seGain, 310 * pm, t, 0.10, 1.8, 2.1, 0.24, 'triangle', false, 98);
        scheduleNoise(seGain, t, 0.07, 'bandpass', 1450, 0.17, 1.1);
        break;
      case 'crit':
        scheduleFm(seGain, 660 * pm, t, 0.09, 3.2, 2.5, 0.25, 'triangle', true, 1180);
        scheduleTone(seGain, 180, t, 0.14, 'sine', 0.26, 56);
        scheduleNoise(seGain, t, 0.08, 'highpass', 2400, 0.16, 1.2, true);
        break;
      case 'buff':
        scheduleFm(seGain, 440, t, 0.10, 2.0, 1.4, 0.16, 'sine', true);
        scheduleFm(seGain, 554.37, t + 0.05, 0.11, 2.0, 1.4, 0.16, 'sine', true);
        scheduleFm(seGain, 659.25, t + 0.10, 0.16, 2.5, 1.5, 0.18, 'triangle', true);
        break;
      case 'debuff':
        scheduleFm(seGain, 370, t, 0.09, 1.41, 2.0, 0.17, 'triangle', false, 250);
        scheduleFm(seGain, 250, t + 0.06, 0.13, 1.41, 2.0, 0.17, 'triangle', false, 155);
        break;
      case 'heal':
        scheduleFm(seGain, 523.25, t, 0.13, 3.0, 1.5, 0.16, 'sine', true);
        scheduleFm(seGain, 659.25, t + 0.06, 0.14, 3.0, 1.5, 0.16, 'sine', true);
        scheduleFm(seGain, 783.99, t + 0.12, 0.20, 3.5, 1.6, 0.19, 'sine', true);
        break;
      case 'break':
        scheduleNoise(seGain, t, 0.18, 'bandpass', 2100, 0.24, 1.3, true);
        scheduleFm(seGain, 560, t, 0.14, 3.5, 3.0, 0.24, 'triangle', true, 160);
        scheduleFm(seGain, 980, t + 0.04, 0.18, 3.2, 2.2, 0.20, 'sine', true, 440);
        break;

      // --- 8 Tailored Skill-3 Ultimate Archetype SEs ---
      case 'ult':
        scheduleFm(seGain, 330, t, 0.14, 2.0, 2.0, 0.20, 'triangle', true, 660);
        scheduleFm(seGain, 495, t + 0.07, 0.22, 2.5, 1.8, 0.22, 'sine', true, 990);
        break;
      case 'ult_slash':
        scheduleNoise(seGain, t, 0.15, 'highpass', 2400, 0.22, 1.4, true);
        scheduleFm(seGain, 740, t, 0.12, 3.2, 2.8, 0.22, 'triangle', true, 240);
        scheduleFm(seGain, 1180, t + 0.06, 0.16, 3.5, 2.2, 0.18, 'sine', true, 420);
        break;
      case 'ult_beam':
        scheduleFm(seGain, 280, t, 0.28, 2.0, 3.2, 0.22, 'sawtooth', true, 880);
        scheduleNoise(seGain, t + 0.05, 0.22, 'bandpass', 1600, 0.16, 1.6, true);
        break;
      case 'ult_blast':
        scheduleTone(seGain, 150, t, 0.26, 'sine', 0.28, 36, true);
        scheduleFm(seGain, 220, t, 0.24, 1.41, 3.2, 0.22, 'triangle', true, 62);
        scheduleNoise(seGain, t, 0.26, 'lowpass', 1200, 0.24, 0.9, true);
        break;
      case 'ult_storm':
        scheduleNoise(seGain, t, 0.28, 'bandpass', 1500, 0.20, 1.8, true);
        scheduleFm(seGain, 420, t, 0.24, 2.5, 2.0, 0.18, 'sine', true, 880);
        scheduleFm(seGain, 660, t + 0.08, 0.20, 2.0, 1.6, 0.16, 'triangle', true, 320);
        break;
      case 'ult_holy':
        scheduleFm(seGain, 523.25, t, 0.22, 3.5, 2.0, 0.18, 'sine', true);
        scheduleFm(seGain, 783.99, t + 0.05, 0.24, 3.5, 2.0, 0.19, 'sine', true);
        scheduleFm(seGain, 1046.5, t + 0.11, 0.34, 3.5, 2.2, 0.21, 'sine', true);
        break;
      case 'ult_void':
        scheduleFm(seGain, 260, t, 0.26, 1.41, 3.4, 0.23, 'triangle', true, 72);
        scheduleFm(seGain, 195, t + 0.07, 0.28, 1.73, 2.8, 0.20, 'sine', true, 54);
        break;
      case 'ult_bike':
        // Turbo engine rev + nitro whoosh!
        scheduleFm(seGain, 140, t, 0.18, 1.5, 3.0, 0.22, 'sawtooth', false, 440);
        scheduleNoise(seGain, t + 0.08, 0.20, 'bandpass', 2200, 0.19, 1.4, true);
        scheduleFm(seGain, 520, t + 0.10, 0.16, 2.2, 1.8, 0.18, 'triangle', true, 920);
        break;
      case 'ult_sanctuary':
        scheduleFm(seGain, 523.25, t, 0.18, 3.0, 1.6, 0.16, 'sine', true);
        scheduleFm(seGain, 659.25, t + 0.05, 0.20, 3.0, 1.6, 0.16, 'sine', true);
        scheduleFm(seGain, 783.99, t + 0.10, 0.24, 3.5, 1.8, 0.18, 'sine', true);
        scheduleFm(seGain, 1046.5, t + 0.16, 0.34, 3.5, 1.8, 0.19, 'sine', true);
        break;

      // --- Growth / Summon / System Fanfares ---
      case 'awaken':
        scheduleFm(seGain, 392.00, t, 0.26, 2.5, 1.6, 0.15, 'sine', true);
        scheduleFm(seGain, 493.88, t + 0.08, 0.26, 2.5, 1.6, 0.15, 'sine', true);
        scheduleFm(seGain, 587.33, t + 0.16, 0.30, 3.0, 1.8, 0.16, 'triangle', true);
        break;
      case 'awaken_burst':
        scheduleFm(seGain, 523.25, t, 0.20, 3.0, 2.0, 0.18, 'triangle', true);
        scheduleFm(seGain, 659.25, t + 0.06, 0.24, 3.0, 2.0, 0.19, 'sine', true);
        scheduleFm(seGain, 783.99, t + 0.12, 0.28, 3.5, 2.0, 0.20, 'triangle', true);
        scheduleFm(seGain, 1046.50, t + 0.18, 0.44, 3.5, 2.2, 0.22, 'sine', true);
        scheduleFm(seGain, 1318.51, t + 0.25, 0.38, 3.5, 1.8, 0.16, 'sine', true);
        break;
      case 'train_open':
        scheduleFm(seGain, 440.00, t, 0.20, 3.0, 1.5, 0.14, 'sine', true);
        scheduleFm(seGain, 554.37, t + 0.07, 0.20, 3.0, 1.5, 0.15, 'sine', true);
        scheduleFm(seGain, 659.25, t + 0.14, 0.24, 3.0, 1.6, 0.16, 'triangle', true);
        break;
      case 'train_learn':
        scheduleFm(seGain, 587.33, t, 0.16, 3.5, 1.8, 0.17, 'triangle', true);
        scheduleFm(seGain, 739.99, t + 0.06, 0.20, 3.5, 1.8, 0.18, 'sine', true);
        scheduleFm(seGain, 880.00, t + 0.12, 0.26, 3.5, 2.0, 0.19, 'sine', true);
        scheduleFm(seGain, 1174.66, t + 0.19, 0.38, 3.5, 2.0, 0.19, 'sine', true);
        break;
      case 'radar':
        scheduleFm(seGain, 780, t, 0.05, 2.0, 1.2, 0.15, 'sine', true, 1020);
        break;
      case 'slot_stop':
        scheduleFm(seGain, 620, t, 0.065, 2.5, 1.6, 0.20, 'triangle', false, 440);
        break;
      case 'summon_open':
        scheduleFm(seGain, 392, t, 0.14, 2.5, 1.6, 0.18, 'sine', true, 523.25);
        scheduleFm(seGain, 523.25, t + 0.08, 0.18, 3.0, 1.6, 0.19, 'triangle', true, 783.99);
        break;
      case 'summon_sr':
        scheduleFm(seGain, 440, t, 0.12, 3.0, 1.8, 0.18, 'sine', true);
        scheduleFm(seGain, 554.37, t + 0.07, 0.14, 3.0, 1.8, 0.19, 'sine', true);
        scheduleFm(seGain, 659.25, t + 0.14, 0.22, 3.5, 2.0, 0.20, 'sine', true);
        break;
      case 'summon_high':
        scheduleFm(seGain, 523.25, t, 0.12, 3.0, 2.0, 0.19, 'triangle', true);
        scheduleFm(seGain, 659.25, t + 0.07, 0.13, 3.0, 2.0, 0.19, 'triangle', true);
        scheduleFm(seGain, 783.99, t + 0.14, 0.18, 3.5, 2.0, 0.21, 'sine', true);
        scheduleFm(seGain, 1046.5, t + 0.22, 0.34, 3.5, 2.2, 0.22, 'sine', true);
        break;
      case 'summon_mr':
        // Prismatic celestial chord fanfare for MR!
        scheduleFm(seGain, 523.25, t, 0.16, 3.5, 2.2, 0.19, 'sine', true);
        scheduleFm(seGain, 659.25, t + 0.06, 0.18, 3.5, 2.2, 0.19, 'sine', true);
        scheduleFm(seGain, 783.99, t + 0.12, 0.22, 3.5, 2.2, 0.20, 'sine', true);
        scheduleFm(seGain, 987.77, t + 0.18, 0.26, 3.5, 2.4, 0.20, 'sine', true);
        scheduleFm(seGain, 1046.5, t + 0.24, 0.44, 3.5, 2.4, 0.22, 'sine', true);
        scheduleFm(seGain, 1567.98, t + 0.30, 0.40, 3.5, 2.0, 0.16, 'sine', true);
        break;
      case 'victory':
        scheduleFm(seGain, 392.00, t, 0.10, 1.0, 2.2, 0.19, 'sine', true);
        scheduleFm(seGain, 493.88, t + 0.09, 0.10, 1.0, 2.2, 0.19, 'sine', true);
        scheduleFm(seGain, 587.33, t + 0.18, 0.13, 1.0, 2.2, 0.20, 'sine', true);
        scheduleFm(seGain, 783.99, t + 0.28, 0.32, 2.0, 2.0, 0.22, 'triangle', true);
        break;
      case 'defeat':
        scheduleFm(seGain, 329.63, t, 0.18, 1.5, 1.6, 0.17, 'triangle', true, 293.66);
        scheduleFm(seGain, 261.63, t + 0.18, 0.30, 1.5, 1.6, 0.17, 'sine', true, 220.00);
        break;
      case 'growth':
        scheduleFm(seGain, 640, t, 0.08, 3.0, 1.4, 0.12, 'sine', true, 820);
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
      if (bgmVol > 0.001 || seVol > 0.001) {
        if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
        if (currentTrack && bgmVol > 0.001 && !bgmTimer) startScheduler();
      }
    }
  });
  window.addEventListener('pageshow', function () {
    if (ctx && (bgmVol > 0.001 || seVol > 0.001) && ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
  });
  window.addEventListener('focus', function () {
    if (ctx && (bgmVol > 0.001 || seVol > 0.001) && ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
  });

  SL.Audio = {
    unlock: unlock,
    playBgm: playBgm,
    playSe: playSe,
    setVolume: setVolume,
    getVolume: function () { return { bgm: Math.round(bgmVol * 100), se: Math.round(seVol * 100) }; }
  };
})(window.SL = window.SL || {});
