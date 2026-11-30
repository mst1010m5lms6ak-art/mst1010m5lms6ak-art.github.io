// Zero-dependency Web Audio API procedural SE synthesizer
// Distinct tactile sonic feedback per action type; safely unlocked on first user tap.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.75;
    this.lastPlayed = new Map();
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setConfig(volume, muted) {
    this.volume = Math.max(0, Math.min(1, Number(volume)));
    this.muted = Boolean(muted);
  }

  canPlay(key, minGapMs = 38) {
    if (this.muted || this.volume <= 0.01) return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  tone(freq, dur, type = 'triangle', gainScale = 0.25, endFreq = null, delay = 0) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    }
    const peak = Math.max(0.0005, this.volume * gainScale);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, gainScale = 0.16, filterFreq = 1200, delay = 0) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = this.ctx.createGain();
    const peak = Math.max(0.0005, this.volume * gainScale);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  play(kind, param = 0) {
    if (!this.canPlay(kind, kind === 'hit' ? 50 : 35)) return;
    switch (kind) {
      case 'tap':
        this.tone(540, 0.045, 'triangle', 0.16, 420);
        break;
      case 'tab':
        this.tone(360, 0.06, 'sine', 0.18, 490);
        break;
      case 'confirm':
        this.tone(440, 0.08, 'triangle', 0.22, 587);
        this.tone(660, 0.12, 'sine', 0.18, 880, 0.05);
        break;
      case 'error':
        this.tone(185, 0.14, 'sawtooth', 0.18, 125);
        break;
      case 'hit':
        this.noise(0.065, 0.22, 1400);
        this.tone(190, 0.08, 'triangle', 0.22, 75);
        break;
      case 'crit':
        this.noise(0.09, 0.26, 2400);
        this.tone(640, 0.12, 'sawtooth', 0.20, 960);
        this.tone(960, 0.16, 'triangle', 0.22, 1320, 0.03);
        break;
      case 'heal':
        this.tone(523, 0.12, 'sine', 0.18, 659);
        this.tone(659, 0.16, 'sine', 0.18, 784, 0.06);
        break;
      case 'buff':
        this.tone(440, 0.10, 'triangle', 0.16, 660);
        this.tone(660, 0.12, 'triangle', 0.16, 880, 0.05);
        break;
      case 'debuff':
        this.tone(330, 0.13, 'sawtooth', 0.14, 195);
        break;
      case 'cc':
        this.tone(780, 0.09, 'square', 0.12, 310);
        this.noise(0.07, 0.15, 2600);
        break;
      case 'boss':
        this.tone(110, 0.38, 'sawtooth', 0.26, 62);
        this.tone(165, 0.34, 'triangle', 0.20, 82, 0.04);
        break;
      case 'wave':
        this.tone(392, 0.09, 'triangle', 0.16, 523);
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((f, idx) => {
          this.tone(f, 0.18, 'triangle', 0.20, f * 1.01, idx * 0.075);
        });
        break;
      case 'lose':
        [330, 293, 247, 196].forEach((f, idx) => {
          this.tone(f, 0.22, 'sine', 0.18, f * 0.96, idx * 0.09);
        });
        break;
      case 'summonStep': {
        const base = 360 + Math.min(5, param) * 110;
        this.tone(base, 0.18, 'triangle', 0.22, base * 1.25);
        this.tone(base * 1.5, 0.22, 'sine', 0.16, base * 1.52, 0.05);
        break;
      }
      case 'gateOpen':
        this.tone(160, 0.28, 'triangle', 0.24, 240);
        this.tone(480, 0.24, 'sine', 0.20, 720, 0.10);
        this.tone(720, 0.30, 'sine', 0.18, 960, 0.18);
        break;
      default:
        break;
    }
  }
}

export const sound = new SoundEngine();
