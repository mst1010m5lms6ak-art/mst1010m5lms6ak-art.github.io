// Web Audio API プロシージャル合成SE（外部音源ゼロ・iOS PWA初回同期アンロック厳守）

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.35;
    this.unlocked = false;
    this.lastPlayTime = new Map();
  }

  /**
   * 必須：初回ユーザー操作イベントの同期先頭で呼び出す（await等を挟まない）
   */
  unlockSync() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      }
    } catch {
      // ignore audio init restrictions
    }
  }

  setConfig({ muted, volume }) {
    if (typeof muted === 'boolean') this.muted = muted;
    if (typeof volume === 'number') this.volume = Math.max(0, Math.min(1, volume));
  }

  _canPlay(key, minGapMs = 45) {
    if (this.muted || this.volume <= 0.001 || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    const prev = this.lastPlayTime.get(key) || 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayTime.set(key, now);
    return true;
  }

  _tone(freq, dur, type = 'triangle', gainScale = 0.25, freqEnd = null, delay = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    const peak = Math.max(0.0001, this.volume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playTap() {
    if (!this._canPlay('tap', 30)) return;
    this._tone(640, 0.055, 'triangle', 0.16, 480);
  }

  playSwipe() {
    if (!this._canPlay('swipe', 60)) return;
    this._tone(320, 0.08, 'sine', 0.14, 580);
  }

  playDrop() {
    if (!this._canPlay('drop', 45)) return;
    this._tone(420, 0.07, 'triangle', 0.22, 690);
    this._tone(840, 0.09, 'sine', 0.14, 920, 0.03);
  }

  playUpgrade() {
    if (!this._canPlay('upgrade', 70)) return;
    this._tone(523, 0.08, 'triangle', 0.22, 659);
    this._tone(784, 0.14, 'sine', 0.2, 1046, 0.06);
  }

  playHit(isCrit = false, element = 'none') {
    if (!this._canPlay(isCrit ? 'crit' : 'hit', 65)) return;
    const baseMap = { fire: 240, water: 360, wind: 480, light: 620, dark: 190, none: 310 };
    const f = baseMap[element] || 310;
    if (isCrit) {
      this._tone(f * 1.45, 0.11, 'sawtooth', 0.16, f * 0.65);
      this._tone(980, 0.09, 'triangle', 0.15, 1320, 0.02);
    } else {
      this._tone(f, 0.075, 'triangle', 0.12, f * 0.55);
    }
  }

  playHeal() {
    if (!this._canPlay('heal', 110)) return;
    this._tone(587, 0.12, 'sine', 0.13, 880);
  }

  playBreak() {
    if (!this._canPlay('break', 160)) return;
    this._tone(180, 0.18, 'sawtooth', 0.25, 90);
    this._tone(740, 0.16, 'triangle', 0.22, 1180, 0.03);
    this._tone(1180, 0.22, 'sine', 0.18, 1480, 0.09);
  }

  playUlt() {
    if (!this._canPlay('ult', 180)) return;
    this._tone(293, 0.18, 'triangle', 0.2, 587);
    this._tone(440, 0.22, 'sine', 0.2, 880, 0.06);
  }

  playSummon(hasFiveStar = false) {
    if (!this._canPlay('summon', 150)) return;
    const notes = hasFiveStar ? [440, 554, 659, 880, 1108] : [392, 493, 587, 784];
    notes.forEach((n, idx) => {
      this._tone(n, 0.18, 'triangle', 0.22, n * 1.03, idx * 0.07);
    });
  }

  playVictory() {
    if (!this._canPlay('victory', 300)) return;
    [523, 659, 784, 1046].forEach((n, idx) => {
      this._tone(n, 0.22, 'triangle', 0.24, n * 1.01, idx * 0.085);
    });
  }

  playDefeat() {
    if (!this._canPlay('defeat', 300)) return;
    [330, 293, 246, 196].forEach((n, idx) => {
      this._tone(n, 0.24, 'sine', 0.2, n * 0.96, idx * 0.1);
    });
  }
}

export const soundEngine = new SoundEngine();
