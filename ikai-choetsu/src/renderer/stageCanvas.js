// 上半分専用60fps省電力Canvas描画（shadowBlur不使用・3段階召喚儀式光柱・6角レーダーチャート・図鑑エンブレム・タイムライン凡例・6属性VFX）
import { ELEMENT_MAP, ROLE_MAP } from '../config/constants.js';
import { CHARACTER_MAP } from '../config/characters.js';
import { ENEMIES } from '../config/enemies.js';
import { CREST_SET_MAP, PET_MAP } from '../config/items.js';
import { computeCharacterStats } from '../engine/progression.js';

export class StageCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 375;
    this.height = 300;
    this.dpr = 1.5;
    this.time = 0;
    this.powerSave = false;
    this.effects = [];
    this.floats = [];
    this.shake = 0;
    this.ringCache = new Map();
    this.unitCoords = new Map();
    this.summonRitual = null; // { t, dur, count, hasFive, nodes[] }
    this.forgeBurst = 0;
  }

  setPowerSave(flag) {
    this.powerSave = Boolean(flag);
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.width = rect.width;
    this.height = rect.height;
    const maxDpr = this.powerSave ? 1.25 : 2.0;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  triggerSummonRitual(results) {
    const count = results.length;
    const hasFive = results.some((r) => r.grade === 5);
    const nodes = results.map((r, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(1, count);
      const dist = count === 1 ? 0 : 0.28 + (i % 2) * 0.08;
      return {
        ang,
        dist,
        grade: r.grade,
        color: ELEMENT_MAP[r.element]?.color || '#C8A86B',
        name: r.name,
      };
    });
    this.summonRitual = { t: 0, dur: 2.8, count, hasFive, nodes };
    this.shake = hasFive ? 5.5 : 3.0;
  }

  triggerForgeSpark() {
    this.forgeBurst = 0.85;
  }

  _getBakedRing(elementId, raceId) {
    const key = `${elementId}_${raceId}`;
    if (this.ringCache.has(key)) return this.ringCache.get(key);

    const size = 96;
    const half = size / 2;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const g = off.getContext('2d');
    const el = ELEMENT_MAP[elementId] || ELEMENT_MAP.none;

    g.translate(half, half);
    g.strokeStyle = 'rgba(200, 168, 107, 0.72)';
    g.lineWidth = 1.4;
    g.setLineDash([16, 6, 4, 6]);
    g.beginPath();
    g.arc(0, 0, 40, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    g.strokeStyle = 'rgba(200, 168, 107, 0.45)';
    g.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      g.beginPath();
      g.moveTo(Math.cos(ang) * 35, Math.sin(ang) * 35);
      g.lineTo(Math.cos(ang) * 41, Math.sin(ang) * 41);
      g.stroke();
    }

    g.strokeStyle = el.color;
    g.lineWidth = 1.8;
    g.beginPath();
    if (raceId === 'human') this._tracePolygon(g, 8, 31);
    else if (raceId === 'dragon') this._traceStar(g, 6, 33, 19);
    else if (raceId === 'god') { g.arc(0, 0, 31, 0, Math.PI * 2); g.moveTo(25, 0); g.arc(0, 0, 25, 0, Math.PI * 2); }
    else if (raceId === 'monster') this._traceStar(g, 5, 33, 16);
    else if (raceId === 'fairy') {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        g.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
        g.arc(Math.cos(a) * 14, Math.sin(a) * 14, 15, a - 1.1, a + 1.1);
      }
    } else if (raceId === 'beast') {
      this._tracePolygon(g, 3, 33, -Math.PI / 2);
      this._tracePolygon(g, 3, 27, Math.PI / 2);
    } else {
      this._tracePolygon(g, 6, 32);
    }
    g.stroke();

    this.ringCache.set(key, off);
    return off;
  }

  _tracePolygon(g, sides, radius, rot = 0) {
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }

  _traceStar(g, spikes, outerR, innerR) {
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / spikes;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }

  ingestCombatEvents(events) {
    for (const ev of events) {
      if (ev.type === 'attack') {
        const from = this.unitCoords.get(ev.from);
        const to = this.unitCoords.get(ev.to);
        if (from && to && this.effects.length < 40) {
          this.effects.push({
            kind: 'attack',
            element: ev.element || 'none',
            x1: from.x, y1: from.y,
            x2: to.x, y2: to.y,
            t: 0, dur: 0.36,
            isCrit: Boolean(ev.isCrit),
          });
        }
        if (to && this.floats.length < 22) {
          const el = ELEMENT_MAP[ev.element] || ELEMENT_MAP.none;
          // 敵頭上の名前・詠唱バーに被らないよう右斜め下オフセットで浮遊
          this.floats.push({
            x: to.x + 18 + (Math.random() - 0.5) * 14,
            y: to.y + 8 + (Math.random() - 0.5) * 10,
            text: ev.isCrit ? `${ev.damage}!` : `${ev.damage}`,
            color: ev.isCrit ? '#F2C96B' : el.core,
            scale: ev.isCrit ? 1.2 : 0.96,
            t: 0, dur: 0.72,
          });
        }
        if (ev.isCrit) this.shake = Math.min(5, this.shake + 2.2);
      } else if (ev.type === 'ult') {
        const from = this.unitCoords.get(ev.from);
        const el = ELEMENT_MAP[ev.element] || ELEMENT_MAP.none;
        this.effects.push({
          kind: 'ult',
          x: from ? from.x : this.width * 0.35,
          y: from ? from.y : this.height * 0.5,
          color: el.color,
          core: el.core,
          label: ev.label,
          t: 0, dur: 0.65,
        });
        this.shake = Math.min(6, this.shake + 3.5);
      } else if (ev.type === 'pet') {
        const from = this.unitCoords.get(ev.from);
        const to = this.unitCoords.get(ev.to);
        if (from && to) {
          this.effects.push({
            kind: 'pet',
            x1: from.x, y1: from.y - 14,
            x2: to.x, y2: to.y,
            color: ELEMENT_MAP[ev.element]?.color || '#4DD0E1',
            t: 0, dur: 0.42,
          });
        }
        if (from && this.floats.length < 22) {
          this.floats.push({ x: from.x, y: from.y - 24, text: `✦${ev.text}`, color: '#4DD0E1', scale: 0.9, t: 0, dur: 0.75 });
        }
      } else if (ev.type === 'break') {
        const to = this.unitCoords.get(ev.target);
        if (to) {
          this.effects.push({ kind: 'break', x: to.x, y: to.y, t: 0, dur: 0.6 });
          this.floats.push({ x: to.x, y: to.y + 18, text: 'BREAK!', color: '#D93829', scale: 1.38, t: 0, dur: 0.95 });
          this.shake = 5.5;
        }
      } else if (ev.type === 'float') {
        const to = this.unitCoords.get(ev.target);
        if (to && this.floats.length < 22) {
          this.floats.push({
            x: to.x + 14 + (Math.random() - 0.5) * 10,
            y: to.y + 6,
            text: ev.text,
            color: ev.color || '#EFECE4',
            scale: 0.92,
            t: 0, dur: 0.66,
          });
        }
      } else if (ev.type === 'phase') {
        this.effects.push({ kind: 'phase', color: ev.color || '#D93829', t: 0, dur: 0.7 });
        this.shake = 6;
      }
    }
  }

  render(dt, modeState) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 18);
    if (this.forgeBurst > 0) this.forgeBurst = Math.max(0, this.forgeBurst - dt * 1.4);

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    if (this.shake > 0.1 && !this.powerSave) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    ctx.fillStyle = '#121110';
    ctx.fillRect(0, 0, w, h);
    this._drawAstrolabeBackdrop(ctx, w, h);

    if (modeState.tab === 'battle' && modeState.combat?.active) {
      this._renderBattleScene(ctx, w, h, modeState.combat, dt);
    } else if (modeState.tab === 'char') {
      this._renderCharPreview(ctx, w, h, modeState.state, modeState.selectedCharId);
    } else if (modeState.tab === 'summon') {
      this._renderSummonScene(ctx, w, h, modeState.pickupElement, dt);
    } else if (modeState.tab === 'codex') {
      this._renderCodexPreview(ctx, w, h, modeState.codexFocus);
    } else if (modeState.tab === 'forge') {
      this._renderForgeCircle(ctx, w, h);
    } else {
      this._renderIdleBattlePreview(ctx, w, h, modeState.state);
    }

    ctx.restore();
  }

  _drawAstrolabeBackdrop(ctx, w, h) {
    const cx = w * 0.5;
    const cy = h * 0.46;
    const baseR = Math.min(w, h) * 0.44;

    ctx.save();
    // 細密測量グリッド
    ctx.strokeStyle = 'rgba(200, 168, 107, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, cy); ctx.lineTo(w - 12, cy);
    ctx.moveTo(cx, 12); ctx.lineTo(cx, h - 12);
    ctx.stroke();

    const rot = this.powerSave ? 0 : this.time * 0.09;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(200, 168, 107, 0.16)';
    ctx.setLineDash([36, 14, 8, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-rot * 1.65);
    ctx.strokeStyle = 'rgba(58, 125, 124, 0.22)';
    ctx.setLineDash([18, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _renderBattleScene(ctx, w, h, combat, dt) {
    this.unitCoords.clear();

    // A. 二相アストロラーベ・タイムライン＋常設凡例
    const tlY = 40;
    const tlLeft = 18;
    const tlRight = w - 20;
    const tlW = tlRight - tlLeft;
    const castSplitX = tlLeft + tlW * 0.7;

    ctx.save();
    // タイムライン微小凡例（被りゼロ）
    ctx.font = '700 8.5px sans-serif';
    ctx.fillStyle = 'rgba(200, 168, 107, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText('敵●上 / 味◇下', tlLeft, 29);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F08B7D';
    ctx.fillText('朱帯:詠唱(CCでBREAK) ◆発火', tlRight, 29);

    ctx.strokeStyle = 'rgba(200, 168, 107, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tlLeft, tlY);
    ctx.lineTo(castSplitX, tlY);
    ctx.stroke();

    ctx.strokeStyle = '#D93829';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(castSplitX, tlY);
    ctx.lineTo(tlRight, tlY);
    ctx.stroke();

    ctx.strokeStyle = '#EFECE4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(castSplitX, tlY - 4);
    ctx.lineTo(castSplitX, tlY + 4);
    ctx.stroke();

    ctx.fillStyle = '#EFECE4';
    ctx.beginPath();
    ctx.moveTo(tlRight, tlY - 5.5);
    ctx.lineTo(tlRight + 5, tlY);
    ctx.lineTo(tlRight, tlY + 5.5);
    ctx.lineTo(tlRight - 5, tlY);
    ctx.closePath();
    ctx.fill();

    for (const a of combat.allies) {
      if (!a.alive) continue;
      const mx = tlLeft + (Math.min(100, Math.max(0, a.atb)) / 100) * tlW;
      const el = ELEMENT_MAP[a.element] || ELEMENT_MAP.none;
      ctx.fillStyle = '#121110';
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx, tlY + 2.5);
      ctx.lineTo(mx + 4.5, tlY + 7);
      ctx.lineTo(mx, tlY + 11.5);
      ctx.lineTo(mx - 4.5, tlY + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    for (const e of combat.enemies) {
      if (!e.alive) continue;
      const mx = tlLeft + (Math.min(100, Math.max(0, e.atb)) / 100) * tlW;
      const el = ELEMENT_MAP[e.element] || ELEMENT_MAP.none;
      if (e.cast) {
        ctx.strokeStyle = '#D93829';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(mx, tlY - 7);
        ctx.lineTo(tlRight, tlY - 7);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = e.cast ? '#D93829' : el.color;
      ctx.beginPath();
      ctx.arc(mx, tlY - 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // B. 戦場ユニット配置（トップのスリムバナーとボトムの味方プレートに絶対被らない安全帯）
    const stageTop = 82;
    const stageBot = h - 88;
    const stageMidY = (stageTop + stageBot) * 0.52;
    const spanY = Math.max(48, (stageBot - stageTop) * 0.36);

    const allyLayout = [
      { x: w * 0.31, y: stageMidY - spanY * 0.52 },
      { x: w * 0.34, y: stageMidY + spanY * 0.52 },
      { x: w * 0.14, y: stageMidY - spanY * 0.42 },
      { x: w * 0.17, y: stageMidY + spanY * 0.6 },
    ];

    for (const a of combat.allies) {
      const pos = allyLayout[a.slotIdx] || allyLayout[0];
      const bob = this.powerSave || !a.alive ? 0 : Math.sin(this.time * 2.4 + a.slotIdx) * 2.2;
      this.unitCoords.set(a.uid, { x: pos.x, y: pos.y + bob });
      this._drawGeometricUnit(ctx, pos.x, pos.y + bob, 20, a, false);
    }

    const eCount = combat.enemies.length;
    for (let i = 0; i < eCount; i++) {
      const e = combat.enemies[i];
      let x, y, radius;
      if (eCount === 1) {
        x = w * 0.74; y = stageMidY; radius = e.isBoss ? 32 : 24;
      } else if (eCount === 2) {
        x = i === 0 ? w * 0.7 : w * 0.82;
        y = i === 0 ? stageMidY - spanY * 0.46 : stageMidY + spanY * 0.5;
        radius = e.isBoss ? 27 : 20;
      } else {
        const col = i < 2 ? 0 : 1;
        const row = i % 2;
        x = col === 0 ? w * 0.66 : w * 0.84;
        y = row === 0 ? stageMidY - spanY * 0.5 : stageMidY + spanY * 0.52;
        radius = e.isBoss ? 25 : 18;
      }
      const bob = this.powerSave || !e.alive ? 0 : Math.cos(this.time * 2.1 + i) * 2.2;
      this.unitCoords.set(e.uid, { x, y: y + bob });
      this._drawGeometricUnit(ctx, x, y + bob, radius, e, true);
    }

    this._renderEffects(ctx, dt);
  }

  _drawGeometricUnit(ctx, x, y, r, u, isEnemy) {
    const el = ELEMENT_MAP[u.element] || ELEMENT_MAP.none;
    const role = ROLE_MAP[u.role] || ROLE_MAP.dealer;

    ctx.save();
    ctx.translate(x, y);
    if (!u.alive) ctx.globalAlpha = 0.2;

    const ring = this._getBakedRing(u.element, u.race);
    const ringScale = (r * 2.35) / 96;
    ctx.save();
    ctx.rotate(this.powerSave ? 0 : this.time * (isEnemy ? -0.45 : 0.45));
    ctx.drawImage(ring, -48 * ringScale, -48 * ringScale, 96 * ringScale, 96 * ringScale);
    ctx.restore();

    ctx.save();
    ctx.rotate(this.powerSave ? 0 : -this.time * 0.75);
    ctx.strokeStyle = role.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    this._tracePolygon(ctx, isEnemy ? 6 : 4, r * 0.66, Math.PI / 4);
    ctx.stroke();
    ctx.restore();

    const hpRatio = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
    const pulse = this.powerSave ? 1 : 0.94 + Math.sin(this.time * 4 + (u.slotIdx || 0)) * 0.06;
    const coreR = r * 0.36 * pulse;
    ctx.fillStyle = '#181614';
    ctx.beginPath();
    this._tracePolygon(ctx, 4, coreR);
    ctx.fill();
    ctx.fillStyle = el.color;
    ctx.beginPath();
    this._tracePolygon(ctx, 4, coreR * Math.max(0.35, hpRatio));
    ctx.fill();
    ctx.strokeStyle = el.core;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 装着ペットの衛星オーブ（味方のみ）
    if (!isEnemy && u.mods?.petDef && u.alive) {
      const pAng = this.time * 1.9 + (u.slotIdx || 0);
      const px = Math.cos(pAng) * (r * 1.15);
      const py = Math.sin(pAng) * (r * 0.75);
      ctx.fillStyle = ELEMENT_MAP[u.mods.petDef.element]?.color || '#4DD0E1';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (u.shield > 0 && u.alive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(77, 208, 225, 0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#4DD0E1';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    if (isEnemy && u.alive) {
      if (u.cast) {
        const p = Math.min(1, u.cast.elapsed / Math.max(0.1, u.cast.duration));
        ctx.strokeStyle = '#D93829';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        ctx.stroke();
      }
      const bw = Math.max(58, r * 2.1);
      const bx = -bw / 2;
      const by = -r - 16;
      ctx.fillStyle = 'rgba(18, 17, 16, 0.88)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = '#D93829';
      ctx.fillRect(bx, by, bw * Math.max(0, u.ghostHp / Math.max(1, u.maxHp)), 5);
      ctx.fillStyle = u.statuses?.broken ? '#F2C96B' : '#EFECE4';
      ctx.fillRect(bx, by, bw * hpRatio, 5);

      ctx.font = '700 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = u.cast ? '#FF8A7A' : '#EFECE4';
      const label = u.cast ? `詠唱中` : u.statuses?.broken ? `BREAK` : u.name;
      ctx.fillText(label, 0, by - 3);
    }

    if (!isEnemy && u.alive && u.name) {
      ctx.font = '700 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#EFECE4';
      ctx.fillText(u.name, 0, r + 11);
    }
    ctx.restore();
  }

  _renderEffects(ctx, dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.t += dt;
      const p = fx.t / fx.dur;
      if (p >= 1) { this.effects.splice(i, 1); continue; }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (fx.kind === 'attack') {
        const el = ELEMENT_MAP[fx.element] || ELEMENT_MAP.none;
        const alpha = 1 - p;
        const curX = fx.x1 + (fx.x2 - fx.x1) * Math.min(1, p * 1.8);
        const curY = fx.y1 + (fx.y2 - fx.y1) * Math.min(1, p * 1.8);
        for (const [lw, aScale, col] of [[7, 0.14, el.color], [3.5, 0.34, el.color], [1.4, 0.92, el.core]]) {
          ctx.strokeStyle = col;
          ctx.globalAlpha = alpha * aScale;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(fx.x1, fx.y1);
          ctx.lineTo(curX, curY);
          ctx.stroke();
        }
        if (p > 0.28) {
          const hp = (p - 0.28) / 0.72;
          ctx.translate(fx.x2, fx.y2);
          ctx.strokeStyle = el.color;
          ctx.globalAlpha = (1 - hp) * 0.95;
          ctx.lineWidth = fx.isCrit ? 2.8 : 1.7;
          if (fx.element === 'fire') {
            this._traceStar(ctx, 4, 15 + hp * 28, 5 + hp * 7); ctx.stroke();
          } else if (fx.element === 'water') {
            ctx.beginPath(); ctx.ellipse(0, 0, 10 + hp * 28, 6 + hp * 16, 0, 0, Math.PI * 2); ctx.stroke();
          } else if (fx.element === 'wind') {
            ctx.rotate(hp * 5); ctx.beginPath(); ctx.arc(0, 0, 10 + hp * 24, 0, Math.PI * 1.4); ctx.stroke();
          } else if (fx.element === 'light') {
            const len = 16 + hp * 32;
            ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.moveTo(0, -len); ctx.lineTo(0, len); ctx.stroke();
          } else if (fx.element === 'dark') {
            ctx.beginPath(); ctx.arc(0, 0, 28 * (1 - hp) + 5, 0, Math.PI * 2); ctx.stroke();
          } else {
            ctx.beginPath(); this._tracePolygon(ctx, 4, 10 + hp * 26); ctx.stroke();
          }
        }
      } else if (fx.kind === 'ult') {
        const rad = 16 + p * 78;
        ctx.strokeStyle = fx.color;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.lineWidth = 3.5 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = fx.core;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fx.x - rad, fx.y); ctx.lineTo(fx.x + rad, fx.y);
        ctx.moveTo(fx.x, fx.y - rad); ctx.lineTo(fx.x, fx.y + rad);
        ctx.stroke();
      } else if (fx.kind === 'pet') {
        const px = fx.x1 + (fx.x2 - fx.x1) * p;
        const py = fx.y1 + (fx.y2 - fx.y1) * p - Math.sin(p * Math.PI) * 24;
        ctx.fillStyle = fx.color;
        ctx.globalAlpha = 1 - p * 0.4;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'break') {
        const r = 14 + p * 50;
        ctx.strokeStyle = '#D93829';
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 3.4 * (1 - p) + 1;
        ctx.beginPath();
        this._traceStar(ctx, 8, r, r * 0.55);
        ctx.stroke();
      } else if (fx.kind === 'phase') {
        ctx.fillStyle = fx.color;
        ctx.globalAlpha = (1 - p) * 0.28;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.restore();
    }

    ctx.save();
    ctx.textAlign = 'center';
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.t += dt;
      const p = f.t / f.dur;
      if (p >= 1) { this.floats.splice(i, 1); continue; }
      ctx.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3;
      const sz = Math.round(10.5 * f.scale);
      ctx.font = `800 ${sz}px monospace`;
      ctx.fillStyle = '#121110';
      ctx.fillText(f.text, f.x + 1, f.y - p * 18 + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - p * 18);
    }
    ctx.restore();
  }

  // 非戦闘・キャラ画面：左に大型3重回転ユニット＋ペット衛星、右に6角ステータスレーダーチャート！
  _renderCharPreview(ctx, w, h, state, charId) {
    const def = CHARACTER_MAP[charId] || CHARACTER_MAP.cain;
    const calc = state ? computeCharacterStats(state, charId) : null;
    const leftX = w * 0.3;
    const midY = h * 0.38;

    const fakeUnit = {
      name: '', element: def.element, race: def.race, role: def.role,
      hp: 100, maxHp: 100, ghostHp: 100, shield: 1, alive: true, slotIdx: 0,
      mods: calc ? calc.combatMods : null,
    };
    this._drawGeometricUnit(ctx, leftX, midY, Math.min(w, h) * 0.14, fakeUnit, false);

    // 右側：6角天体儀ステータスレーダーチャート（HP・攻・防・速・会・貫）
    const rx = w * 0.72;
    const ry = midY;
    const rad = Math.min(w, h) * 0.175;
    const labels = ['HP', '攻', '防', '速', '会', '貫'];
    const vals = calc
      ? [
        Math.min(1, calc.total.hp / 3600),
        Math.min(1, calc.total.atk / 620),
        Math.min(1, calc.total.def / 420),
        Math.min(1, calc.total.spd / 190),
        Math.min(1, calc.total.crit / 0.65),
        Math.min(1, calc.total.pen / 0.55),
      ]
      : [0.4, 0.4, 0.4, 0.4, 0.3, 0.3];

    ctx.save();
    ctx.translate(rx, ry);
    // 同心6角目盛り
    for (const s of [0.35, 0.7, 1.0]) {
      ctx.strokeStyle = s === 1 ? 'rgba(200, 168, 107, 0.48)' : 'rgba(200, 168, 107, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      this._tracePolygon(ctx, 6, rad * s, -Math.PI / 2);
      ctx.stroke();
    }
    // 軸線とラベル
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      ctx.strokeStyle = 'rgba(200, 168, 107, 0.2)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); ctx.stroke();
      ctx.fillStyle = '#EFECE4';
      ctx.fillText(labels[i], Math.cos(a) * (rad + 11), Math.sin(a) * (rad + 11));
    }
    // データ多角形
    const elCol = ELEMENT_MAP[def.element]?.color || '#C8A86B';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const vr = rad * Math.max(0.18, vals[i]);
      const px = Math.cos(a) * vr;
      const py = Math.sin(a) * vr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(200, 168, 107, 0.26)';
    ctx.fill();
    ctx.strokeStyle = elCol;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 召喚画面：通常天体儀 ＋ 召喚ボタン押下時の3段階儀式演出（楕円魔法陣・光柱・10星宿星座線＆★5朱金ゴッドレイ）
  _renderSummonScene(ctx, w, h, pickupElement, dt) {
    const cx = w * 0.5;
    const cy = h * 0.48;
    const el = ELEMENT_MAP[pickupElement] || { color: '#C8A86B', core: '#EFECE4' };

    if (this.summonRitual) {
      this.summonRitual.t += dt;
      const r = this.summonRitual;
      const p = r.t / r.dur;
      if (p >= 1) {
        this.summonRitual = null;
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const mainCol = r.hasFive ? '#F2C96B' : el.color;
        const accentCol = r.hasFive ? '#D93829' : '#4DD0E1';

        // 1. 底面扁平楕円魔法陣
        ctx.save();
        ctx.translate(cx, cy + 36);
        ctx.scale(1, 0.34);
        ctx.rotate(this.time * (p < 0.35 ? 3.5 : 1.1));
        ctx.strokeStyle = mainCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); this._traceStar(ctx, 6, 74, 42); ctx.stroke();
        ctx.restore();

        // 2. 光柱＋衝撃波（0.25〜0.75）
        if (p > 0.2) {
          const beamAlpha = p < 0.55 ? (p - 0.2) / 0.35 : Math.max(0, 1 - (p - 0.55) / 0.45);
          const beamW = r.hasFive ? 64 : 38;
          const grad = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(0.5, r.hasFive ? `rgba(242, 201, 107, ${beamAlpha * 0.65})` : `rgba(77, 208, 225, ${beamAlpha * 0.5})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(cx - beamW, 0, beamW * 2, cy + 40);

          const waveR = (p - 0.2) * Math.min(w, h) * 0.9;
          ctx.strokeStyle = accentCol;
          ctx.globalAlpha = beamAlpha * 0.9;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx, cy, waveR, 0, Math.PI * 2); ctx.stroke();
        }

        // 3. 星宿星座ノード展開（0.45〜1.0）
        if (p > 0.42) {
          const np = Math.min(1, (p - 0.42) / 0.35);
          const baseR = Math.min(w, h) * 0.32;
          ctx.strokeStyle = 'rgba(200, 168, 107, 0.55)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          r.nodes.forEach((n, idx) => {
            const nx = cx + Math.cos(n.ang) * baseR * n.dist * 2.4 * np;
            const ny = cy + Math.sin(n.ang) * baseR * n.dist * 1.9 * np;
            if (idx === 0) ctx.moveTo(nx, ny); else ctx.lineTo(nx, ny);
          });
          if (r.nodes.length > 2) ctx.closePath();
          ctx.stroke();

          for (const n of r.nodes) {
            const nx = cx + Math.cos(n.ang) * baseR * n.dist * 2.4 * np;
            const ny = cy + Math.sin(n.ang) * baseR * n.dist * 1.9 * np;
            ctx.fillStyle = n.grade === 5 ? '#FFE58A' : n.color;
            ctx.beginPath(); ctx.arc(nx, ny, n.grade === 5 ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
            if (n.grade === 5) {
              ctx.strokeStyle = '#D93829';
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.arc(nx, ny, 11, 0, Math.PI * 2); ctx.stroke();
            }
          }
        }
        ctx.restore();
        return;
      }
    }

    // 待機中の立体交差真鍮アストロラーベ＋底面魔法陣
    const r = Math.min(w, h) * 0.26;
    ctx.save();
    ctx.translate(cx, cy + 22);
    ctx.scale(1, 0.36);
    ctx.rotate(this.powerSave ? 0 : this.time * 0.35);
    ctx.strokeStyle = 'rgba(200, 168, 107, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy - 4);
    ctx.rotate(this.powerSave ? 0 : this.time * 0.38);
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 2;
    ctx.beginPath(); this._traceStar(ctx, 6, r, r * 0.52); ctx.stroke();
    ctx.rotate(this.powerSave ? 0 : -this.time * 0.85);
    ctx.strokeStyle = '#EFECE4';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); this._tracePolygon(ctx, 8, r * 0.72); ctx.stroke();
    ctx.fillStyle = el.color;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  _renderForgeCircle(ctx, w, h) {
    const cx = w * 0.5;
    const cy = h * 0.44;
    const r = Math.min(w, h) * 0.25;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.powerSave ? 0 : this.time * 0.35);
    ctx.strokeStyle = '#C8A86B';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 6]);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(this.powerSave ? 0 : -this.time * 0.7);
    ctx.strokeStyle = '#3A7D7C';
    ctx.beginPath(); this._tracePolygon(ctx, 6, r * 0.68); ctx.stroke();
    ctx.strokeStyle = '#D93829';
    ctx.beginPath(); this._tracePolygon(ctx, 3, r * 0.42); ctx.stroke();

    if (this.forgeBurst > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const p = 1 - this.forgeBurst / 0.85;
      ctx.strokeStyle = '#F2C96B';
      ctx.globalAlpha = 1 - p;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * (0.6 + p * 1.1), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  _renderIdleBattlePreview(ctx, w, h, state) {
    // 待機中の戦場にも味方4体を美しく配置し、上半分を「生きた戦術盤」にする
    const slots = state?.party?.slots || [];
    const cy = h * 0.46;
    const xs = [w * 0.2, w * 0.4, w * 0.6, w * 0.8];
    slots.forEach((cid, i) => {
      if (!cid || !CHARACTER_MAP[cid]) return;
      const def = CHARACTER_MAP[cid];
      const fake = {
        name: def.name, element: def.element, race: def.race, role: def.role,
        hp: 100, maxHp: 100, ghostHp: 100, shield: 0, alive: true, slotIdx: i,
      };
      const bob = this.powerSave ? 0 : Math.sin(this.time * 2 + i) * 3;
      this._drawGeometricUnit(ctx, xs[i], cy + bob, 21, fake, false);
    });
  }

  _renderCodexPreview(ctx, w, h, focus) {
    const cx = w * 0.5;
    const cy = h * 0.42;
    const r = Math.min(w, h) * 0.17;
    if (focus?.kind === 'char' && CHARACTER_MAP[focus.id]) {
      const def = CHARACTER_MAP[focus.id];
      this._drawGeometricUnit(ctx, cx, cy, r, {
        name: def.name, element: def.element, race: def.race, role: def.role,
        hp: 100, maxHp: 100, ghostHp: 100, shield: 1, alive: true, slotIdx: 0,
      }, false);
      return;
    }
    if (focus?.kind === 'enemy' && ENEMIES[focus.id]) {
      const def = ENEMIES[focus.id];
      this._drawGeometricUnit(ctx, cx, cy, r * 1.1, {
        name: def.name, element: def.element, race: def.race, role: def.role,
        hp: 100, maxHp: 100, ghostHp: 100, shield: 0, alive: true,
      }, true);
      return;
    }
    if (focus?.kind === 'pet' && PET_MAP[focus.id]) {
      const p = PET_MAP[focus.id];
      const el = ELEMENT_MAP[p.element] || ELEMENT_MAP.none;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.powerSave ? 0 : this.time * 0.6);
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); this._traceStar(ctx, 5, r * 1.15, r * 0.52); ctx.stroke();
      ctx.fillStyle = el.core;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (focus?.kind === 'crest' && CREST_SET_MAP[focus.id]) {
      const cr = CREST_SET_MAP[focus.id];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.powerSave ? 0 : this.time * 0.45);
      ctx.strokeStyle = cr.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); this._tracePolygon(ctx, 6, r * 1.2); ctx.stroke();
      ctx.beginPath(); this._traceStar(ctx, 6, r * 0.9, r * 0.45); ctx.stroke();
      ctx.restore();
      return;
    }
    // その他（愛用品・ユニーク・宿縁・刺青・汎用アビ）：専用朱金エンブレム
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.powerSave ? 0 : this.time * 0.4);
    ctx.strokeStyle = focus?.kind === 'tattoo' || focus?.kind === 'bond' ? '#D93829' : '#F2C96B';
    ctx.lineWidth = 2;
    ctx.beginPath(); this._traceStar(ctx, 8, r * 1.2, r * 0.6); ctx.stroke();
    ctx.rotate(this.powerSave ? 0 : -this.time * 0.8);
    ctx.strokeStyle = '#EFECE4';
    ctx.beginPath(); this._tracePolygon(ctx, 4, r * 0.72); ctx.stroke();
    ctx.restore();
  }
}
