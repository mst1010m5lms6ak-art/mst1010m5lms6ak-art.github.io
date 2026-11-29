'use strict';

import { ASPECTS } from '../data/aspects.js';

// =========================================================================
// 省電力60fps 2D戦場エフェクト（光弾・斬撃・連係線・撃破粒子）
// - パーティクル上限42個で発熱防止
// - エフェクトが無いフレームは再描画スキップ（ゼロGPU浪費）
// =========================================================================

const MAX_PARTICLES = 42;

export class VfxCanvas {
  constructor(canvasEl, containerEl) {
    this.canvas = canvasEl;
    this.container = containerEl;
    this.ctx = canvasEl.getContext('2d', { alpha: true });
    this.particles = [];
    this.beams = [];
    this.rings = [];
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.dirty = false;
    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    this.w = Math.max(1, Math.floor(rect.width));
    this.h = Math.max(1, Math.floor(rect.height));
    // 発熱防止のためDPRは最大2に制限
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  getUnitCenter(side, slot, totalInSide = 4) {
    const x = side === 'ally' ? this.w * 0.44 : this.w * 0.56;
    const denom = Math.max(1, totalInSide);
    const y = ((slot + 0.5) / denom) * this.h;
    return { x, y };
  }

  spawnEvent(ev, allyCount = 4, enemyCount = 3) {
    const color = ASPECTS[ev.aspect]?.color || '#22e5ff';

    if (ev.type === 'overdrive') {
      this.rings.push({ x: this.w * 0.5, y: this.h * 0.5, r: 8, maxR: Math.max(this.w, this.h) * 0.6, color: '#f5c451', life: 0.42, maxLife: 0.42 });
      this.dirty = true;
      return;
    }

    const toPos = ev.to
      ? this.getUnitCenter(ev.to.side, ev.to.slot, ev.to.side === 'ally' ? allyCount : enemyCount)
      : { x: this.w * 0.5, y: this.h * 0.5 };
    const fromPos = ev.from
      ? this.getUnitCenter(ev.from.side, ev.from.slot, ev.from.side === 'ally' ? allyCount : enemyCount)
      : { x: this.w * 0.5, y: this.h * 0.5 };

    if (ev.type === 'hit' || ev.type === 'chain' || ev.type === 'ult') {
      this.beams.push({
        x1: fromPos.x,
        y1: fromPos.y,
        x2: toPos.x,
        y2: toPos.y,
        color: ev.type === 'ult' ? '#f5c451' : color,
        width: ev.type === 'ult' ? 3 : ev.type === 'chain' ? 1.8 : 1.3,
        life: ev.type === 'ult' ? 0.34 : 0.22,
        maxLife: ev.type === 'ult' ? 0.34 : 0.22
      });
    }

    const pCount = ev.type === 'burst' ? 10 : ev.type === 'ult' ? 8 : 4;
    for (let i = 0; i < pCount; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 88;
      this.particles.push({
        x: toPos.x,
        y: toPos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: ev.type === 'ult' ? 3 : 2,
        color: ev.type === 'ult' ? '#f5c451' : color,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48
      });
    }

    if (ev.type === 'burst' || ev.type === 'ult') {
      this.rings.push({
        x: toPos.x,
        y: toPos.y,
        r: 4,
        maxR: ev.type === 'ult' ? 46 : 32,
        color: ev.type === 'ult' ? '#f5c451' : color,
        life: 0.32,
        maxLife: 0.32
      });
    }
    this.dirty = true;
  }

  render(dt) {
    const active = this.particles.length > 0 || this.beams.length > 0 || this.rings.length > 0;
    if (!active) {
      if (this.dirty) {
        this.ctx.clearRect(0, 0, this.w, this.h);
        this.dirty = false;
      }
      return;
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // 軌跡ライン
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
        continue;
      }
      const alpha = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 衝撃リング
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      const rad = r.r + (r.maxR - r.r) * p;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 幾何学スパーク粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }
}
