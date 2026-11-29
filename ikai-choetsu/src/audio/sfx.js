// Web Audio API プロシージャル軽量SE合成（外部音声ファイル不要・低発熱・自動再生規制対応）

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.65;
    this.lastPlay = {};
  }

  configure({ seEnabled, seVolume }) {
    if (typeof seEnabled === 'boolean') this.enabled = seEnabled;
    if (typeof seVolume === 'number') this.volume = Math.max(0, Math.min(1, seVolume));
  }

  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch { /* noop */ }
  }

  _canPlay(key, minGapMs = 42) {
    if (!this.enabled || this.volume <= 0.01) return false;
    const now = performance.now();
    if (now - (this.lastPlay[key] || 0) < minGapMs) return false;
    this.lastPlay[key] = now;
    if (!this.ctx) this.unlock();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  _tone(freq, dur, type = 'triangle', gainPeak = 0.22, freqEnd = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
    }
    const peak = Math.max(0.001, gainPeak * this.volume);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  play(kind) {
    if (!this._canPlay(kind, kind === 'hit' ? 55 : 38)) return;
    switch (kind) {
      case 'tap':
        this._tone(680, 0.055, 'triangle', 0.14, 920);
        break;
      case 'switch':
        this._tone(480, 0.06, 'sine', 0.13, 620);
        break;
      case 'drag':
        this._tone(360, 0.05, 'sine', 0.11, 520);
        break;
      case 'drop':
        this._tone(520, 0.06, 'triangle', 0.16, 780);
        this._tone(780, 0.07, 'sine', 0.11, 980, 0.03);
        break;
      case 'hit':
        this._tone(220, 0.085, 'sawtooth', 0.13, 85);
        break;
      case 'crit':
        this._tone(340, 0.09, 'sawtooth', 0.18, 120);
        this._tone(880, 0.12, 'triangle', 0.16, 1320, 0.02);
        break;
      case 'weak':
        this._tone(520, 0.08, 'square', 0.12, 780);
        this._tone(780, 0.10, 'triangle', 0.13, 1040, 0.04);
        break;
      case 'heal':
        this._tone(523, 0.11, 'sine', 0.14, 659);
        this._tone(659, 0.14, 'sine', 0.13, 784, 0.06);
        break;
      case 'buff':
        this._tone(440, 0.09, 'triangle', 0.13, 660);
        this._tone(660, 0.12, 'triangle', 0.12, 880, 0.05);
        break;
      case 'cc':
        this._tone(740, 0.11, 'square', 0.10, 310);
        break;
      case 'break':
        this._tone(160, 0.18, 'sawtooth', 0.24, 52);
        this._tone(960, 0.20, 'triangle', 0.18, 420, 0.03);
        break;
      case 'ko':
        this._tone(280, 0.18, 'sawtooth', 0.16, 72);
        break;
      case 'upgrade':
        this._tone(523, 0.08, 'triangle', 0.16, 659);
        this._tone(659, 0.08, 'triangle', 0.16, 784, 0.06);
        this._tone(1046, 0.16, 'sine', 0.18, 1175, 0.12);
        break;
      case 'summonOrb':
        this._tone(240, 0.32, 'sine', 0.16, 640);
        this._tone(360, 0.35, 'triangle', 0.12, 960, 0.12);
        break;
      case 'summonReveal':
        this._tone(587, 0.12, 'triangle', 0.18, 880);
        this._tone(880, 0.20, 'sine', 0.16, 1175, 0.08);
        break;
      case 'summonUR':
        this._tone(523, 0.12, 'triangle', 0.20, 659);
        this._tone(659, 0.12, 'triangle', 0.20, 784, 0.08);
        this._tone(1046, 0.28, 'sine', 0.22, 1568, 0.16);
        break;
      case 'victory':
        this._tone(523, 0.11, 'triangle', 0.18);
        this._tone(659, 0.11, 'triangle', 0.18, null, 0.10);
        this._tone(784, 0.12, 'triangle', 0.18, null, 0.20);
        this._tone(1046, 0.28, 'sine', 0.20, null, 0.30);
        break;
      case 'defeat':
        this._tone(392, 0.16, 'triangle', 0.16, 330);
        this._tone(311, 0.24, 'triangle', 0.15, 220, 0.15);
        break;
      case 'error':
        this._tone(200, 0.12, 'square', 0.12, 140);
        break;
      default:
        this._tone(500, 0.05, 'sine', 0.10);
    }
  }
}

export const sfx = new SoundEngine();
