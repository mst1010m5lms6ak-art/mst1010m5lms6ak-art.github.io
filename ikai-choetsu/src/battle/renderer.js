// 低発熱・60fps維持 Canvas 2D バトル＆召喚演出レンダラー（オブジェクトプール上限40・blur不使用）
import { ELEMENT_MAP, ROLE_MAP, RARITY_MAP, STATUS_DEFS, formatNum } from '../config/constants.js';

const MAX_PARTICLES = 40;
const MAX_SLASHES = 12;
const MAX_FLOATS = 16;

export class StageCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 360;
    this.height = 240;
    this.dpr = 1;
    this.shake = 0;

    // オブジェクトプール（GC抑制→発熱防止）
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.4, size: 3, color: '#ebe6da' }));
    this.slashes = Array.from({ length: MAX_SLASHES }, () => ({ active: false, x1: 0, y1: 0, x2: 0, y2: 0, life: 0, maxLife: 0.22, color: '#d4af68', width: 3 }));
    this.floats = Array.from({ length: MAX_FLOATS }, () => ({ active: false, x: 0, y: 0, vy: -32, life: 0, maxLife: 0.72, text: '', color: '#ebe6da', big: false }));

    this.unitPos = new Map();
    this.floatSeq = new Map();
    this.summonAnim = { active: false, t: 0, dur: 1.6, topRarity: 'SR', color: '#9c78f5', onDone: null };
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    // Retina 3xは消費電力が大きいため2x上限で高精細かつ低発熱を両立
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (this.width !== w || this.height !== h || this.canvas.width !== Math.floor(w * this.dpr)) {
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
    }
  }

  startSummonAnimation(topRarity, onDone) {
    const rar = RARITY_MAP[topRarity] || RARITY_MAP.SR;
    this.summonAnim = {
      active: true,
      t: 0,
      dur: topRarity === 'UR' ? 1.8 : 1.35,
      topRarity,
      color: rar.color,
      onDone
    };
  }

  skipSummonAnimation() {
    if (!this.summonAnim.active) return;
    const cb = this.summonAnim.onDone;
    this.summonAnim.active = false;
    this.summonAnim.onDone = null;
    if (cb) cb();
  }

  _spawnParticles(x, y, color, count = 6, reduce = false) {
    const n = reduce ? Math.max(2, Math.floor(count / 2)) : count;
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < n; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const ang = (Math.PI * 2 * spawned) / n + Math.random() * 0.5;
      const spd = 40 + Math.random() * 75;
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.life = 0.28 + Math.random() * 0.20;
      p.maxLife = p.life;
      p.size = 2 + Math.random() * 2.5;
      p.color = color;
      spawned += 1;
    }
  }

  _spawnSlash(x1, y1, x2, y2, color, width = 3) {
    for (let i = 0; i < MAX_SLASHES; i++) {
      const s = this.slashes[i];
      if (s.active) continue;
      s.active = true;
      s.x1 = x1; s.y1 = y1; s.x2 = x2; s.y2 = y2;
      s.life = 0.22; s.maxLife = 0.22;
      s.color = color; s.width = width;
      return;
    }
  }

  _spawnFloat(x, y, text, color, big = false, targetKey = 'g') {
    const seq = (this.floatSeq.get(targetKey) || 0) + 1;
    this.floatSeq.set(targetKey, seq);
    const laneX = ((seq % 3) - 1) * 24;
    const laneY = (seq % 4) * 12;
    for (let i = 0; i < MAX_FLOATS; i++) {
      const f = this.floats[i];
      if (f.active) continue;
      f.active = true;
      f.x = Math.max(24, Math.min(this.width - 24, x + laneX));
      f.y = Math.max(16, y - 10 - laneY);
      f.vy = big ? -36 : -28;
      f.life = 0.72; f.maxLife = 0.72;
      f.text = text; f.color = color; f.big = big;
      return;
    }
  }

  _layoutUnits(engine) {
    this.unitPos.clear();
    const w = this.width;
    const h = this.height;
    const topPad = 14;
    const usableH = h - topPad - 12;

    // 味方3x2（左半分：前衛row0が中央寄り、後衛row1が左寄り）
    for (const u of engine.allies) {
      const col = u.slot % 3;
      const x = u.row === 0 ? w * 0.31 : w * 0.13;
      const y = topPad + usableH * (0.20 + col * 0.31);
      this.unitPos.set(u.uid, { x, y });
    }

    // 敵3x2（右半分：前衛row0が中央寄り、後衛row1が右寄り、ボスは中央強強調）
    for (const u of engine.enemies) {
      const col = u.slot % 3;
      const x = u.isBoss ? w * 0.72 : (u.row === 0 ? w * 0.69 : w * 0.87);
      const y = u.isBoss ? topPad + usableH * 0.50 : topPad + usableH * (0.20 + col * 0.31);
      this.unitPos.set(u.uid, { x, y });
    }
  }

  _consumeEvents(engine, reduceParticles) {
    const events = engine.consumeFxEvents();
    for (const ev of events) {
      const tPos = ev.targetUid ? this.unitPos.get(ev.targetUid) : null;
      const aPos = ev.attackerUid ? this.unitPos.get(ev.attackerUid) : null;
      const col = ELEMENT_MAP[ev.element]?.color || '#d4af68';

      if (ev.type === 'hit' && tPos) {
        if (aPos) this._spawnSlash(aPos.x, aPos.y, tPos.x, tPos.y, col, ev.isCrit ? 4 : 2.5);
        this._spawnParticles(tPos.x, tPos.y, ev.isCrit ? '#f5ce56' : col, ev.isCrit ? 8 : 5, reduceParticles);
        const label = `${formatNum(ev.dmg)}${ev.isCrit ? '!' : ''}${ev.isWeak ? '弱' : ''}`;
        this._spawnFloat(tPos.x, tPos.y - 8, label, ev.isCrit ? '#f5ce56' : ev.isWeak ? '#ff8b52' : '#ebe6da', ev.isCrit, ev.targetUid);
        if (ev.isCrit) this.shake = Math.min(4, this.shake + 2.5);
      } else if (ev.type === 'heal' && tPos) {
        this._spawnParticles(tPos.x, tPos.y, '#5bd47a', 4, reduceParticles);
        this._spawnFloat(tPos.x, tPos.y - 6, `+${formatNum(ev.val)}`, '#5bd47a', false, ev.targetUid);
      } else if (ev.type === 'buff' && tPos) {
        this._spawnParticles(tPos.x, tPos.y, '#d4af68', 5, reduceParticles);
      } else if (ev.type === 'break' && tPos) {
        this._spawnParticles(tPos.x, tPos.y, '#ff4f47', 12, reduceParticles);
        this._spawnFloat(tPos.x, tPos.y - 16, 'BREAK!!', '#ff4f47', true, ev.targetUid);
        this.shake = 5;
      } else if (ev.type === 'ko' && tPos) {
        this._spawnParticles(tPos.x, tPos.y, '#ebe6da', 8, reduceParticles);
      } else if (ev.type === 'phase' && tPos) {
        this._spawnParticles(tPos.x, tPos.y, '#e04f47', 10, reduceParticles);
        this._spawnFloat(tPos.x, tPos.y - 18, 'PHASE UP', '#e04f47', true, ev.targetUid);
      } else if (ev.type === 'float' && tPos) {
        this._spawnFloat(tPos.x, tPos.y, ev.text, ev.color, false, ev.targetUid);
      } else if (ev.type === 'pet') {
        this._spawnParticles(this.width * 0.45, this.height * 0.16, col, 6, reduceParticles);
      }
    }
  }

  _drawBg(ctx, w, h, time) {
    ctx.fillStyle = '#0d1017';
    ctx.fillRect(0, 0, w, h);

    // 世界観混在：建築座標グリッド＋中央境界菱形
    ctx.strokeStyle = 'rgba(212, 175, 104, 0.08)';
    ctx.lineWidth = 1;
    const step = 28;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0); ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    ctx.stroke();

    // 中央境界線（対峙ライン）
    ctx.strokeStyle = 'rgba(212, 175, 104, 0.24)';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 8);
    ctx.lineTo(w * 0.5, h - 8);
    ctx.stroke();

    // 中央装飾ダイヤ
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = 18 + Math.sin(time * 2) * 1.5;
    ctx.strokeStyle = 'rgba(212, 175, 104, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.stroke();
  }

  _drawUnit(ctx, u, pos) {
    const elColor = ELEMENT_MAP[u.element]?.color || '#b8c0cc';
    const roleShort = ROLE_MAP[u.role]?.short || '戦';
    const r = u.isBoss ? 22 : 14;
    const lunge = u.lungeTimer > 0 ? (u.side === 'ally' ? 12 : -12) * Math.min(1, u.lungeTimer / 0.14) : 0;
    const x = pos.x + lunge;
    const y = pos.y;

    ctx.save();
    if (!u.alive) ctx.globalAlpha = 0.28;

    // 幾何学紋章トークン（立ち絵なし・視認性抜群）
    ctx.fillStyle = u.flashTimer > 0 ? '#ffffff' : (u.side === 'ally' ? '#171c28' : '#22151a');
    ctx.strokeStyle = u.statuses.broken ? '#ff4f47' : (u.statuses.taunt ? '#6ea8dc' : elColor);
    ctx.lineWidth = u.isBoss ? 2.6 : 1.8;

    ctx.beginPath();
    if (u.isBoss) {
      // ボス：8角紋章
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    } else {
      // 通常ユニット：45度回転ひし形
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 内側ロール記号
    ctx.fillStyle = u.flashTimer > 0 ? '#101218' : elColor;
    ctx.font = `${u.isBoss ? 13 : 10}px DotGothic16, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.isBoss ? '王' : roleShort, x, y + 1);

    // 名前（上）
    ctx.fillStyle = '#ebe6da';
    ctx.font = '9px DotGothic16, monospace';
    ctx.fillText(u.name.length > 6 ? u.name.slice(0, 6) : u.name, x, y - r - 8);

    // HPバー＆障壁＆ATBバー（下）
    const bw = u.isBoss ? 58 : 42;
    const bx = x - bw / 2;
    const by = y + r + 3;
    ctx.fillStyle = '#252a38';
    ctx.fillRect(bx, by, bw, 4);
    const hpRatio = u.isDummy ? 1 : Math.max(0, Math.min(1, u.hp / u.maxHp));
    ctx.fillStyle = u.side === 'ally' ? '#5bd47a' : (u.isBoss ? '#e04f47' : '#e87654');
    ctx.fillRect(bx, by, bw * hpRatio, 4);
    if (u.shield > 0) {
      const shRatio = Math.min(1, u.shield / u.maxHp);
      ctx.fillStyle = '#7bd3ff';
      ctx.fillRect(bx, by, bw * shRatio, 2);
    }
    // ATBバー
    ctx.fillStyle = '#1b202b';
    ctx.fillRect(bx, by + 5, bw, 2);
    ctx.fillStyle = '#d4af68';
    ctx.fillRect(bx, by + 5, bw * Math.min(1, u.atb / 1000), 2);

    // リアルタイム状態ラベル
    const stText = u.liveState || '';
    if (stText) {
      let stColor = '#9ba3b0';
      if (stText.includes('崩壊') || stText.includes('撃破')) stColor = '#ff5a52';
      else if (stText.includes('凍結') || stText.includes('気絶') || stText.includes('沈黙')) stColor = '#66c7ff';
      else if (stText.includes('発動') || stText.includes('覚醒') || stText.includes('追撃')) stColor = '#f5ce56';
      else if (stText.includes('回復') || stText.includes('支援')) stColor = '#5bd47a';
      else if (stText.includes('挑発') || stText.includes('防御')) stColor = '#6ea8dc';
      ctx.fillStyle = stColor;
      ctx.font = '8px DotGothic16, monospace';
      ctx.fillText(stText, x, by + 14);
    }

    // バフ・デバフドット
    const stKeys = Object.keys(u.statuses).slice(0, 4);
    if (stKeys.length > 0) {
      const sx = x - (stKeys.length - 1) * 4;
      stKeys.forEach((k, idx) => {
        ctx.fillStyle = STATUS_DEFS[k]?.color || '#ebe6da';
        ctx.fillRect(sx + idx * 8 - 2, y - r - 2, 4, 4);
      });
    }

    ctx.restore();
  }

  renderBattle(engine, rawDt, reduceParticles = false) {
    this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const dt = Math.min(rawDt, 0.05);

    this._layoutUnits(engine);
    this._consumeEvents(engine, reduceParticles);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    if (this.shake > 0.1) {
      const sx = (Math.random() - 0.5) * this.shake * 2;
      const sy = (Math.random() - 0.5) * this.shake * 2;
      ctx.translate(sx, sy);
      this.shake = Math.max(0, this.shake - dt * 16);
    }

    this._drawBg(ctx, w, h, engine.elapsed);

    // ペット随伴オーブ（中央上寄り）
    if (engine.petDef) {
      const px = w * 0.43;
      const py = 18 + Math.sin(engine.elapsed * 3) * 2.5;
      const pcol = ELEMENT_MAP[engine.petDef.element]?.color || '#d4af68';
      const charge = Math.min(1, engine.petTimer / engine.petDef.skill.interval);
      ctx.strokeStyle = 'rgba(212,175,104,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = pcol;
      ctx.beginPath();
      ctx.arc(px, py, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
      ctx.stroke();
      ctx.fillStyle = pcol;
      ctx.font = '8px DotGothic16, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('寵', px, py + 0.5);
    }

    // ユニット描画
    for (const u of engine.allies) {
      const pos = this.unitPos.get(u.uid);
      if (pos) this._drawUnit(ctx, u, pos);
    }
    for (const u of engine.enemies) {
      const pos = this.unitPos.get(u.uid);
      if (pos) this._drawUnit(ctx, u, pos);
    }

    // 斬撃・光線エフェクト
    for (let i = 0; i < MAX_SLASHES; i++) {
      const s = this.slashes[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) { s.active = false; continue; }
      ctx.save();
      ctx.globalAlpha = s.life / s.maxLife;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }

    // パーティクル
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // フロート数値
    for (let i = 0; i < MAX_FLOATS; i++) {
      const f = this.floats[i];
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) { f.active = false; continue; }
      f.y += f.vy * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.font = `${f.big ? 13 : 10}px DotGothic16, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090b10';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // WAVE遷移オーバーレイ
    if (engine.waveTransition > 0) {
      ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
      ctx.fillRect(0, h * 0.36, w, h * 0.28);
      ctx.strokeStyle = '#d4af68';
      ctx.lineWidth = 1;
      ctx.strokeRect(12, h * 0.36, w - 24, h * 0.28);
      ctx.fillStyle = '#d4af68';
      ctx.font = '14px DotGothic16, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`WAVE ${engine.waveIndex + 2} / ${engine.totalWaves} 進軍`, w / 2, h / 2);
    }

    ctx.restore();
  }

  renderSummon(rawDt, timeNow) {
    this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w / 2;
    const cy = h / 2;
    const dt = Math.min(rawDt, 0.05);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    this._drawBg(ctx, w, h, timeNow);

    const anim = this.summonAnim;
    const progress = anim.active ? Math.min(1, anim.t / anim.dur) : 0;
    // 2段階昇格演出（前半は真鍮金→後半0.45以降に高レア色へ覚醒！）
    const ascended = anim.active && progress >= 0.45;
    const ringCol = !anim.active ? '#d4af68' : ascended ? anim.color : '#d4af68';
    const rot = anim.active ? timeNow * (2.6 + progress * 7.5) : timeNow * 0.45;
    const baseR = Math.min(w, h) * 0.34;

    // 昇格リング波紋
    if (ascended) {
      const waveP = Math.min(1, (progress - 0.45) / 0.45);
      ctx.strokeStyle = anim.color;
      ctx.globalAlpha = (1 - waveP) * 0.85;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * (0.5 + waveP * 1.15), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 外環・中環アストロラーベ幾何学陣
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = anim.active ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(235, 230, 218, 0.45)';
    ctx.strokeRect(-baseR * 0.66, -baseR * 0.66, baseR * 1.32, baseR * 1.32);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = ringCol;
    ctx.strokeRect(-baseR * 0.66, -baseR * 0.66, baseR * 1.32, baseR * 1.32);
    ctx.restore();

    // 収束コア
    const coreR = anim.active ? 10 + progress * 32 : 12 + Math.sin(timeNow * 2.5) * 2;
    ctx.fillStyle = ringCol;
    ctx.globalAlpha = anim.active ? (0.35 + progress * 0.65) : 0.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy - coreR); ctx.lineTo(cx + coreR, cy);
    ctx.lineTo(cx, cy + coreR); ctx.lineTo(cx - coreR, cy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    if (anim.active) {
      // 収束光線（8本）
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + rot * 0.5;
        const r1 = baseR * (1.25 - progress * 0.9);
        const r2 = baseR * (0.95 - progress * 0.8);
        ctx.strokeStyle = ringCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * Math.max(4, r2), cy + Math.sin(a) * Math.max(4, r2));
        ctx.stroke();
      }

      // 最終フラッシュ
      if (progress > 0.80) {
        ctx.fillStyle = ringCol;
        ctx.globalAlpha = (progress - 0.80) / 0.20 * 0.72;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      anim.t += dt;
      if (anim.t >= anim.dur) {
        const cb = anim.onDone;
        anim.active = false;
        anim.onDone = null;
        if (cb) cb();
      }
    } else {
      ctx.fillStyle = '#ebe6da';
      ctx.font = '12px DotGothic16, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('星環召喚陣・共鳴待機', cx, h - 14);
    }

    ctx.restore();
  }
}
