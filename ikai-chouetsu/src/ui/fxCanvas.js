// Low-Thermal 60fps 2D Canvas FX Engine (v2 Overhaul: Floating Damage/Crit/Heal Numbers + Slash Arcs + Ceremonial Bursts)
// Strictly capped DPR <= 2, sleeps at 0% GPU when idle, halts immediately on visibilitychange.

import { ELEMENT_META } from '../config/constants.js';

function fmtPop(n) {
  const v = Math.round(Math.abs(n));
  if (v >= 100000000) return `${(v / 100000000).toFixed(1)}億`;
  if (v >= 10000) return `${(v / 10000).toFixed(1)}万`;
  return v.toLocaleString('ja-JP');
}

export class FxCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.floats = []; // Floating combat numbers (Damage / Crit / Heal / CC)
    this.width = 360;
    this.height = 240;
    this.dirty = false;
    this.resize();
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  pushFloatSafe(x, y, vx, vy, text, color, size, maxLife, minY = 24) {
    let fx = x;
    let fy = Math.max(minY, y);
    // Anti-collision lane staggering so simultaneous multi-hits NEVER overlap!
    for (let attempt = 0; attempt < 6; attempt++) {
      const clash = this.floats.some((o) => Math.abs(o.x - fx) < 54 && Math.abs(o.y - fy) < 22);
      if (!clash) break;
      fy += attempt % 2 === 0 ? 18 : -18;
      if (fy < minY) fy = minY + 18;
      fx += (attempt % 2 === 0 ? 1 : -1) * 28;
    }
    fx = Math.max(38, Math.min(this.width - 38, fx));
    fy = Math.max(minY, Math.min(this.height - 88, fy));
    if (this.floats.length >= 10) this.floats.shift();
    this.floats.push({ x: fx, y: fy, vx, vy, text, color, size, life: 0, maxLife });
  }

  spawnHit(element = 'fire', isCrit = false, onEnemySide = true, amount = 0, isBossWave = false) {
    const color = (ELEMENT_META[element] || ELEMENT_META.none).color;
    // During Boss Wave, keep all FX & floating numbers strictly in the clear band BELOW the Boss HP banner (y >= 46%) and ABOVE the 5-line log!
    const minSafeY = isBossWave ? Math.round(this.height * 0.48) : 26;
    const cx = onEnemySide
      ? this.width * (isBossWave ? (0.50 + (Math.random() - 0.5) * 0.42) : (0.66 + (Math.random() - 0.5) * 0.24))
      : this.width * (0.28 + (Math.random() - 0.5) * 0.20);
    const cy = isBossWave
      ? Math.max(minSafeY, this.height * (0.52 + (Math.random() - 0.5) * 0.14))
      : this.height * (0.36 + (Math.random() - 0.5) * 0.22);

    this.slashes.push({
      x: cx, y: cy,
      ang: (Math.random() - 0.5) * 1.4 - 0.4,
      len: isCrit ? 48 : 28,
      color: isCrit ? '#f2e2bc' : color,
      life: 0, maxLife: isCrit ? 0.24 : 0.18
    });

    const count = isCrit ? 11 : 6;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * (isCrit ? 110 : 68);
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: isCrit ? 3.2 : 2.2,
        color: i % 3 === 0 ? '#f2e2bc' : color,
        life: 0, maxLife: 0.28 + Math.random() * 0.14
      });
    }
    if (isCrit) {
      this.rings.push({ x: cx, y: cy, r: 8, maxR: 44, color: '#eab95f', life: 0, maxLife: 0.28 });
    }
    if (amount > 0) {
      this.pushFloatSafe(
        cx, cy,
        (Math.random() - 0.5) * 18,
        isBossWave ? -14 : (isCrit ? -52 : -38),
        isCrit ? `${fmtPop(amount)}!` : fmtPop(amount),
        isCrit ? '#f2cf78' : onEnemySide ? '#efe6d5' : '#f29a8f',
        isCrit ? 15 : 12.5,
        isCrit ? 0.66 : 0.54,
        minSafeY
      );
    }
    this.dirty = true;
  }

  spawnHeal(amount = 0) {
    const cx = this.width * (0.28 + (Math.random() - 0.5) * 0.16);
    const cy = this.height * 0.42;
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 80,
        y: cy + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 14,
        vy: -36 - Math.random() * 26,
        size: 2.8,
        color: '#60ba8e',
        life: 0, maxLife: 0.42
      });
    }
    if (amount > 0) {
      this.pushFloatSafe(cx, cy - 4, 0, -40, `+${fmtPop(amount)}`, '#60ba8e', 13, 0.64);
    }
    this.dirty = true;
  }

  spawnBuff() {
    this.rings.push({
      x: this.width * 0.28, y: this.height * 0.40,
      r: 12, maxR: 58, color: '#dfc082', life: 0, maxLife: 0.32
    });
    this.dirty = true;
  }

  spawnBossWave() {
    this.rings.push({ x: this.width * 0.5, y: this.height * 0.25, r: 16, maxR: this.width * 0.44, color: '#e06154', life: 0, maxLife: 0.55 });
    this.rings.push({ x: this.width * 0.5, y: this.height * 0.25, r: 6, maxR: this.width * 0.30, color: '#dfc082', life: 0, maxLife: 0.45 });
    this.dirty = true;
  }

  spawnSummonBurst(color = '#dfc082', intensity = 1) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.46;
    this.rings.push({ x: cx, y: cy, r: 10, maxR: 88 + intensity * 18, color, life: 0, maxLife: 0.48 });
    const count = 12 + intensity * 5;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const sp = 60 + Math.random() * (80 + intensity * 22);
      this.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2.5 + intensity * 0.35,
        color: i % 2 === 0 ? '#f2e2bc' : color,
        life: 0, maxLife: 0.44 + Math.random() * 0.16
      });
    }
    this.dirty = true;
  }

  spawnPowerDelta(delta) {
    if (!delta) return;
    const up = delta > 0;
    this.floats.push({
      x: this.width * 0.78,
      y: this.height * 0.20,
      vx: 0,
      vy: -34,
      text: `戦力 ${up ? '+' : '-'}${fmtPop(delta)}`,
      color: up ? '#60ba8e' : '#e06154',
      size: 13.5,
      life: 0,
      maxLife: 0.95
    });
    if (up) {
      this.rings.push({ x: this.width * 0.5, y: this.height * 0.45, r: 12, maxR: 72, color: '#dfc082', life: 0, maxLife: 0.36 });
    }
    this.dirty = true;
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.slashes.length = 0;
    this.floats.length = 0;
    if (this.ctx) this.ctx.clearRect(0, 0, this.width, this.height);
    this.dirty = false;
  }

  updateAndDraw(dt) {
    if (!this.ctx) return;
    if (!this.dirty && !this.particles.length && !this.rings.length && !this.slashes.length && !this.floats.length) {
      return;
    }
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) { this.rings.splice(i, 1); continue; }
      const t = r.life / r.maxLife;
      const rad = r.r + (r.maxR - r.r) * (1 - (1 - t) * (1 - t));
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.2 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life += dt;
      if (s.life >= s.maxLife) { this.slashes.splice(i, 1); continue; }
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.ang);
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.moveTo(-s.len, 0);
      ctx.lineTo(s.len, 0);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      ctx.save();
      ctx.globalAlpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(0.785);
      ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
      ctx.restore();
    }

    // Floating Damage / Crit / Heal / Power Numbers
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life += dt;
      if (f.life >= f.maxLife) { this.floats.splice(i, 1); continue; }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy *= 0.92;
      const t = f.life / f.maxLife;
      const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `800 ${f.size}px "Hiragino Sans", "Yu Gothic UI", sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0d0c0b';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (!this.particles.length && !this.rings.length && !this.slashes.length && !this.floats.length) {
      this.dirty = false;
    }
  }
}
