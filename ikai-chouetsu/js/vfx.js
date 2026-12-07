/* ============================================================================
   vfx.js — Pooled Lightweight VFX, Dedicated Skill-3 Pixel FX & Kinetic Cut-Ins
   - STRICTLY ZERO screen shake, ZERO full-screen flash, ZERO vibration!
   - Uses all 10 Asset-Studio vfx_*.png (8-frame sheets) for Skill 3:
     * Single (1 target): focused high-density sprite VFX
     * Area (1 / 2 / 3+ targets): DISTINCT multi-pattern choreography per target count!
       - 1 target: concentrated oversized single strike + converging lines
       - 2 targets: staggered 0.07s twin strikes + linking energy arc ribbon between them!
       - 3+ targets: reduced per-target particle load + sweeping panoramic arc across all targets!
     * All: wide 96x64 panoramic sprite sheet across the full formation
   - Cut-in uses NO portrait PNG — instead delivers 10 distinct kinetic presentation styles
     with crisp integer-scaled character sprites, afterimages, geometry & 3-stage easing!
   - Environmental ambient particles strictly ZERO insects!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  // Fixed-size pools to avoid GC churn / thermal spikes
  const MAX_PARTICLES = 64;
  const MAX_ENV = 28;
  const MAX_POPUPS = 32;
  const MAX_SPRITE_FX = 16;
  const MAX_LINKS = 8;

  const particles = Array.from({ length: MAX_PARTICLES }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, sz: 2, col: '#fff', shape: 'sq' }));
  const envParts  = Array.from({ length: MAX_ENV }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, sz: 2, phase: 0, col: '#fff', kind: 'petal' }));
  const popups    = Array.from({ length: MAX_POPUPS }, () => ({ active: false, x: 0, y: 0, vy: 0, life: 0, max: 0.9, text: '', col: '#fff', size: 12, sub: '' }));
  const spriteFx  = Array.from({ length: MAX_SPRITE_FX }, () => ({ active: false, key: '', fw: 64, fh: 64, x: 0, y: 0, scale: 1, delay: 0, t: 0, dur: 0.56, flip: false, additive: false }));
  const linkFx    = Array.from({ length: MAX_LINKS }, () => ({ active: false, x0: 0, y0: 0, x1: 0, y1: 0, col: '#fff', core: '#fff', t: 0, dur: 0.38, kind: 'arc', width: 3 }));

  let cutin = null; // Active Skill-3 kinetic cut-in state
  let curEnvKind = 'petal';
  let stageW = 375, stageH = 300;
  let hitstopFrames = 0;

  // Easing functions (explicitly differentiated per research!)
  const easeOutCubic = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const easeInCubic  = (t) => Math.pow(Math.max(0, Math.min(1, t)), 3);

  function setStageSize(w, h) {
    stageW = Math.max(200, w);
    stageH = Math.max(140, h);
  }

  function triggerHitstop(frames60) {
    hitstopFrames = Math.max(hitstopFrames, Math.trunc(frames60));
  }

  function consumeHitstop() {
    if (hitstopFrames > 0) {
      hitstopFrames--;
      return true;
    }
    return false;
  }

  function isLightMode() {
    return Boolean(IKAI.state && IKAI.state.get() && IKAI.state.get().settings.lightMode);
  }

  function spawnParticle(x, y, vx, vy, life, sz, col, shape) {
    const cap = isLightMode() ? 24 : MAX_PARTICLES;
    for (let i = 0; i < cap; i++) {
      const p = particles[i];
      if (!p.active) {
        p.active = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
        p.life = 0; p.max = life; p.sz = sz; p.col = col; p.shape = shape || 'sq';
        return;
      }
    }
  }

  let popupSeq = 0;
  const LANE_OFFSETS = [0, -18, 18, -32, 32, -10, 10];

  function spawnPopup(x, y, text, col, size, sub) {
    const s = IKAI.state && IKAI.state.get() ? IKAI.state.get().settings : null;
    if (s && !s.showDamage && /^[0-9+!]/.test(text)) return;

    // Pick lowest-collision slot via deterministic lane staggering + vertical pushout
    const baseSz = size || 13;
    const minYGap = sub ? 24 : 16;
    const minXGap = 38;
    let px = x + LANE_OFFSETS[popupSeq++ % LANE_OFFSETS.length];
    let py = y;
    for (let tries = 0; tries < 6; tries++) {
      let overlap = false;
      for (let j = 0; j < MAX_POPUPS; j++) {
        const o = popups[j];
        if (!o.active || o.life > o.max * 0.65) continue;
        if (Math.abs(o.x - px) < minXGap && Math.abs(o.y - py) < minYGap) {
          overlap = true;
          break;
        }
      }
      if (!overlap) break;
      py -= 16;
      px += (tries % 2 === 0 ? 14 : -14);
    }
    px = Math.max(28, Math.min(stageW - 28, px));
    py = Math.max(38, py);

    // Reuse free slot (or steal oldest low-priority slot when full)
    let pick = null;
    let oldest = null;
    for (let i = 0; i < MAX_POPUPS; i++) {
      const p = popups[i];
      if (!p.active) { pick = p; break; }
      if (!oldest || p.life > oldest.life) oldest = p;
    }
    const slot = pick || oldest;
    if (!slot) return;
    slot.active = true;
    slot.x = px;
    slot.y = py;
    slot.vy = -30;
    slot.life = 0;
    slot.max = 0.88;
    slot.text = String(text);
    slot.col = col || '#ede8dc';
    slot.size = baseSz;
    slot.sub = sub || '';
  }

  // Lightweight pooled wheel dust / foot dust / speed streak while moving (ZERO insects / flash!)
  function spawnTravelDust(x, y, isBike) {
    if (isLightMode()) return;
    if (isBike) {
      spawnParticle(x - 20, y - 1, -78 - Math.random() * 42, -6 - Math.random() * 14, 0.28, 2, '#d4cbb8', 'sq');
      if (Math.random() < 0.28) {
        spawnParticle(x - 14, y - 14 - Math.random() * 16, -150, 0, 0.16, 2, '#ede8dc', 'streak');
      }
    } else if (Math.random() < 0.45) {
      spawnParticle(x - 8, y, -34 - Math.random() * 18, -5 - Math.random() * 8, 0.24, 2, '#b8b2a6', 'sq');
    }
  }

  function spawnSpriteSheetFx(key, fw, fh, x, y, scale, dur, delay, flip) {
    for (let i = 0; i < MAX_SPRITE_FX; i++) {
      const fx = spriteFx[i];
      if (!fx.active) {
        fx.active = true; fx.key = key; fx.fw = fw; fx.fh = fh;
        fx.x = x; fx.y = y; fx.scale = scale; fx.dur = dur || 0.54;
        fx.delay = delay || 0; fx.t = 0; fx.flip = Boolean(flip);
        return;
      }
    }
  }

  function spawnLink(x0, y0, x1, y1, col, core, dur, kind, width) {
    for (let i = 0; i < MAX_LINKS; i++) {
      const l = linkFx[i];
      if (!l.active) {
        l.active = true; l.x0 = x0; l.y0 = y0; l.x1 = x1; l.y1 = y1;
        l.col = col; l.core = core || '#fffef5'; l.t = 0; l.dur = dur || 0.36;
        l.kind = kind || 'arc'; l.width = width || 3;
        return;
      }
    }
  }

  // Standard Skill 1 / Skill 2 hit burst (compact, crisp, zero flash!)
  function playNormalHit(x, y, attr, tier, isHeal) {
    const aInfo = IKAI.CONST.ATTR_MAP[attr] || IKAI.CONST.ATTR_MAP.none;
    const col = isHeal ? '#7ef0b4' : aInfo.color;
    const count = isLightMode() ? 4 : (tier >= 2 ? 10 : 6);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = isHeal ? 18 + Math.random() * 24 : 38 + Math.random() * 58;
      spawnParticle(
        x, y,
        isHeal ? (Math.random() - 0.5) * 26 : Math.cos(ang) * spd,
        isHeal ? -26 - Math.random() * 28 : Math.sin(ang) * spd - 10,
        0.28 + Math.random() * 0.16,
        tier >= 2 ? 3 : 2,
        i % 3 === 0 ? '#fffdf5' : col,
        isHeal ? 'dia' : 'sq'
      );
    }
    if (!isHeal && tier >= 2) {
      spawnLink(x - 16, y + 10, x + 16, y - 12, col, '#fffdf5', 0.20, 'slash', 4);
    }
  }

  // BREAK shattering rings (gold + warm orange shards — ZERO screen shake/flash!)
  function playBreakBurst(x, y) {
    const count = isLightMode() ? 8 : 16;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const spd = 55 + Math.random() * 55;
      spawnParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - 14, 0.48, (i % 2 === 0) ? 4 : 3, i % 3 === 0 ? '#fff7db' : (i % 2 === 0 ? '#f0c859' : '#e06a38'), 'dia');
    }
    spawnLink(x, y, x + 36, y, '#f0c859', '#fff7db', 0.36, 'ring', 3);
  }

  // =========================================================================
  // DEDICATED SKILL-3 PIXEL VFX (uses Asset-Studio vfx_*.png sheets!)
  // Enforces target-count distinct choreography for AREA skills (1 vs 2 vs 3+!)
  // =========================================================================
  function playSkill3Vfx(charDef, targets, casterPos, fieldCenter) {
    const sk = charDef.skills[2];
    const key = charDef.vfx;
    const fw = charDef.vfxW || 64;
    const fh = charDef.vfxH || 64;
    const aCol = (IKAI.CONST.ATTR_MAP[charDef.attr] || IKAI.CONST.ATTR_MAP.none).color;

    if (sk.target === 'single') {
      // Dedicated SINGLE-target full-focus VFX (1 body!)
      const t = targets[0];
      if (!t) return;
      const sc = t.isBoss ? 2.1 : 1.55;
      spawnSpriteSheetFx(key, fw, fh, t.x, t.y - (t.isBoss ? 32 : 16), sc, 0.62, 0, false);
      const pCnt = isLightMode() ? 6 : 14;
      for (let i = 0; i < pCnt; i++) {
        const ang = (Math.PI * 2 * i) / pCnt;
        const spd = 45 + Math.random() * 75;
        spawnParticle(t.x, t.y - 16, Math.cos(ang) * spd, Math.sin(ang) * spd, 0.45, 3, i % 3 === 0 ? '#fffdf5' : aCol, 'dia');
      }
      return;
    }

    if (sk.target === 'area') {
      const n = targets.length;
      if (n === 1) {
        // PATTERN A (1 target): Concentrated oversized pillar/impact + converging lock lines!
        const t = targets[0];
        const sc = t.isBoss ? 2.2 : 1.75;
        spawnSpriteSheetFx(key, fw, fh, t.x, t.y - (t.isBoss ? 30 : 18), sc, 0.66, 0, false);
        spawnLink(t.x, t.y - 16, t.x + 42, t.y - 16, aCol, '#fffdf5', 0.34, 'ring', 3);
        if (charDef.id === 'milly') {
          spawnLink(casterPos.x + 18, casterPos.y - 18, t.x, t.y - 18, '#4cbcf5', '#fffef5', 0.40, 'beam', 10);
        }
        const pCnt = isLightMode() ? 6 : 14;
        for (let i = 0; i < pCnt; i++) {
          const a = (Math.PI * 2 * i) / pCnt;
          spawnParticle(t.x, t.y - 16, Math.cos(a) * 78, Math.sin(a) * 60 - 10, 0.42, 3, i % 2 === 0 ? aCol : '#fffdf5', 'dia');
        }
      } else if (n === 2) {
        // PATTERN B (2 targets): Staggered 0.075s twin strikes + linking energy arc between both targets!
        const t0 = targets[0], t1 = targets[1];
        spawnSpriteSheetFx(key, fw, fh, t0.x, t0.y - 16, 1.38, 0.60, 0, false);
        spawnSpriteSheetFx(key, fw, fh, t1.x, t1.y - 16, 1.38, 0.60, 0.075, true);
        spawnLink(t0.x, t0.y - 18, t1.x, t1.y - 18, aCol, '#fffdf5', 0.42, charDef.id === 'milly' ? 'beam' : 'arc', 6);
        if (charDef.id === 'milly') {
          spawnLink(casterPos.x + 18, casterPos.y - 18, t1.x + 18, t1.y - 18, '#4cbcf5', '#fffef5', 0.38, 'beam', 8);
        }
        const perT = isLightMode() ? 3 : 6;
        for (const t of targets) {
          for (let i = 0; i < perT; i++) {
            const a = Math.random() * Math.PI * 2;
            spawnParticle(t.x, t.y - 14, Math.cos(a) * 58, Math.sin(a) * 48 - 12, 0.38, 3, aCol, 'sq');
          }
        }
      } else {
        // PATTERN C (3+ targets): 50% reduced per-target particles + cascading wave + wide primary sweep band!
        const minX = Math.min(...targets.map((t) => t.x));
        const maxX = Math.max(...targets.map((t) => t.x));
        const midY = targets.reduce((s, t) => s + t.y, 0) / Math.max(1, n);
        spawnLink(minX - 24, midY - 16, maxX + 24, midY - 16, aCol, '#fffdf5', 0.48, charDef.id === 'milly' ? 'beam' : 'sweep', 11);
        for (let i = 0; i < n; i++) {
          const t = targets[i];
          spawnSpriteSheetFx(key, fw, fh, t.x, t.y - 16, 1.15, 0.56, i * 0.055, i % 2 === 1);
          const perT = isLightMode() ? 2 : 3;
          for (let k = 0; k < perT; k++) {
            spawnParticle(t.x, t.y - 16, (Math.random() - 0.5) * 60, -35 - Math.random() * 35, 0.36, 2, k === 0 ? '#fffdf5' : aCol, 'dia');
          }
        }
      }
      return;
    }

    // ALL / ALLY_ALL: Wide 96x64 panoramic VFX covering entire side or formation!
    const sc = Math.max(1.85, Math.min(2.6, (stageW * 0.62) / fw));
    spawnSpriteSheetFx(key, fw, fh, fieldCenter.x, fieldCenter.y - 26, sc, 0.72, 0, false);
    const cnt = isLightMode() ? 6 : 12;
    for (let i = 0; i < cnt; i++) {
      const rx = fieldCenter.x + (Math.random() - 0.5) * (stageW * 0.48);
      const ry = fieldCenter.y - 6 - Math.random() * 36;
      spawnParticle(rx, ry, (Math.random() - 0.5) * 24, sk.target === 'allyAll' ? -40 : 18, 0.52, 3, i % 3 === 0 ? '#fffdf5' : aCol, 'dia');
    }
  }

  // =========================================================================
  // KINETIC SKILL-3 CUT-IN (NO portrait PNG — 10 unique staging styles!)
  // 3-stage easing: Slide-in (0.18s Ease-out) -> Hold (0.52s) -> Slide-out (0.15s Ease-in)
  // =========================================================================
  function startCutin(charDef, skillName, speedMult, onDone) {
    const sp = speedMult === 3 ? 0.46 : speedMult === 2 ? 0.66 : 1.0;
    cutin = {
      charDef,
      skillName,
      style: charDef.cutin.style,
      band: charDef.cutin.band,
      accent: charDef.cutin.accent,
      motto: charDef.cutin.motto,
      t: 0,
      tIn: 0.18 * sp,
      tHold: 0.50 * sp,
      tOut: 0.15 * sp,
      onDone,
    };
  }

  function clearCutin() {
    cutin = null;
  }

  function hasCutin() {
    return Boolean(cutin);
  }

  /* ---------- Environment Ambient Particles (STRICTLY ZERO INSECTS!) ---------- */
  function setEnvKind(kind) {
    if (curEnvKind === kind) return;
    curEnvKind = kind || 'petal';
    for (let i = 0; i < MAX_ENV; i++) envParts[i].active = false;
  }

  function initEnvSlot(p, randomX) {
    p.active = true;
    p.kind = curEnvKind;
    p.phase = Math.random() * Math.PI * 2;
    p.x = randomX ? Math.random() * stageW : stageW + 6 + Math.random() * 20;
    if (curEnvKind === 'petal') {
      p.y = Math.random() * stageH * 0.8;
      p.vx = -22 - Math.random() * 18; p.vy = 10 + Math.random() * 12;
      p.sz = 3; p.col = Math.random() < 0.72 ? '#cfa6b0' : '#f09454';
    } else if (curEnvKind === 'bubble') {
      p.x = Math.random() * stageW;
      p.y = randomX ? Math.random() * stageH : stageH * 0.85;
      p.vx = -6 - Math.random() * 8; p.vy = -16 - Math.random() * 16;
      p.sz = 2 + (Math.random() < 0.3 ? 1 : 0); p.col = '#8ecbe0';
    } else if (curEnvKind === 'leaf') {
      p.y = Math.random() * stageH * 0.72;
      p.vx = -30 - Math.random() * 20; p.vy = 8 + Math.random() * 10;
      p.sz = 3; p.col = Math.random() < 0.7 ? '#7ec99b' : '#cde8b5';
    } else if (curEnvKind === 'golddust') {
      p.x = Math.random() * stageW;
      p.y = Math.random() * stageH * 0.82;
      p.vx = -5 - Math.random() * 7; p.vy = -6 + Math.random() * 12;
      p.sz = 2; p.col = '#e8cf8a';
    } else if (curEnvKind === 'mist') {
      p.y = Math.random() * stageH * 0.8;
      p.vx = -16 - Math.random() * 14; p.vy = 32 + Math.random() * 24;
      p.sz = 2; p.col = '#8ba0bf';
    } else {
      // star dust
      p.x = Math.random() * stageW;
      p.y = Math.random() * stageH * 0.75;
      p.vx = -8 - Math.random() * 6; p.vy = 2 + Math.random() * 4;
      p.sz = 2; p.col = Math.random() < 0.5 ? '#c8d6f0' : '#dbbd7e';
    }
  }

  function update(dt, scrolling) {
    // Cut-in advances smoothly independent of hitstop
    if (cutin) {
      cutin.t += dt;
      const total = cutin.tIn + cutin.tHold + cutin.tOut;
      if (cutin.t >= total) {
        const cb = cutin.onDone;
        cutin = null;
        if (cb) cb();
      }
    }

    // Particles & sprite FX keep playing EVEN during hitstop (research best practice for impact weight!)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.max) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (let i = 0; i < MAX_SPRITE_FX; i++) {
      const fx = spriteFx[i];
      if (!fx.active) continue;
      if (fx.delay > 0) { fx.delay -= dt; continue; }
      fx.t += dt;
      if (fx.t >= fx.dur) fx.active = false;
    }

    for (let i = 0; i < MAX_LINKS; i++) {
      const l = linkFx[i];
      if (!l.active) continue;
      l.t += dt;
      if (l.t >= l.dur) l.active = false;
    }

    for (let i = 0; i < MAX_POPUPS; i++) {
      const p = popups[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.max) { p.active = false; continue; }
      p.y += p.vy * dt;
      p.vy *= 0.90;
    }

    const envCap = isLightMode() ? 10 : 20;
    const scrollBoost = scrolling ? -46 : 0;
    for (let i = 0; i < envCap; i++) {
      const e = envParts[i];
      if (!e.active) { initEnvSlot(e, true); continue; }
      e.phase += dt * 2.4;
      e.x += (e.vx + scrollBoost * 0.45) * dt;
      e.y += (e.vy + Math.sin(e.phase) * 6) * dt;
      if (e.x < -12 || e.y < -12 || e.y > stageH + 10) initEnvSlot(e, false);
    }
  }

  function drawEnv(ctx) {
    const envCap = isLightMode() ? 10 : 20;
    ctx.save();
    for (let i = 0; i < envCap; i++) {
      const e = envParts[i];
      if (!e.active) continue;
      ctx.globalAlpha = e.kind === 'mist' ? 0.28 : 0.48;
      ctx.fillStyle = e.col;
      const x = e.x | 0, y = e.y | 0;
      if (e.kind === 'petal' || e.kind === 'leaf') {
        ctx.fillRect(x, y, e.sz, 2);
      } else if (e.kind === 'mist') {
        ctx.fillRect(x, y, 1, 5);
      } else {
        ctx.fillRect(x, y, e.sz, e.sz);
      }
    }
    ctx.restore();
  }

  function drawForeground(ctx) {
    // 1) Connecting arcs / sweeps / beams (for Area Skill-3 2-target & 3+ target patterns!)
    for (let i = 0; i < MAX_LINKS; i++) {
      const l = linkFx[i];
      if (!l.active) continue;
      const p = l.t / l.dur;
      const alpha = p < 0.3 ? 1 : Math.max(0, 1 - (p - 0.3) / 0.7);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (l.kind === 'ring') {
        const r = 10 + easeOutCubic(p) * Math.max(26, Math.abs(l.x1 - l.x0));
        ctx.strokeStyle = l.col;
        ctx.lineWidth = Math.max(1, (1 - p) * l.width * 1.4);
        ctx.beginPath();
        ctx.ellipse(l.x0, l.y0, r, r * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (l.kind === 'arc') {
        // Jagged chain arc linking 2 targets
        ctx.strokeStyle = l.col;
        ctx.lineWidth = Math.max(2, l.width * (1 - p * 0.6));
        ctx.beginPath();
        ctx.moveTo(l.x0, l.y0);
        const segs = 6;
        for (let k = 1; k < segs; k++) {
          const u = k / segs;
          const j = Math.sin(k * 5.2 + l.t * 32) * 10 * (1 - p);
          ctx.lineTo(l.x0 + (l.x1 - l.x0) * u, l.y0 + (l.y1 - l.y0) * u + j);
        }
        ctx.lineTo(l.x1, l.y1);
        ctx.stroke();
        ctx.strokeStyle = l.core;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        // Beam / sweep / slash
        ctx.strokeStyle = l.col;
        ctx.lineWidth = Math.max(1.5, l.width * (1 - p * 0.72));
        ctx.beginPath();
        ctx.moveTo(l.x0, l.y0);
        ctx.lineTo(l.x1, l.y1);
        ctx.stroke();
        ctx.strokeStyle = l.core;
        ctx.lineWidth = Math.max(1, l.width * 0.36 * (1 - p));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2) Asset-Studio dedicated Skill-3 pixel VFX sprite sheets (8 frames!)
    for (let i = 0; i < MAX_SPRITE_FX; i++) {
      const fx = spriteFx[i];
      if (!fx.active || fx.delay > 0) continue;
      const img = IKAI.assets.get(fx.key);
      if (!img) continue;
      const fi = Math.min(7, Math.floor((fx.t / fx.dur) * 8));
      const dw = (fx.fw * fx.scale) | 0;
      const dh = (fx.fh * fx.scale) | 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(fx.x | 0, fx.y | 0);
      if (fx.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, fi * fx.fw, 0, fx.fw, fx.fh, (-dw / 2) | 0, (-dh / 2) | 0, dw, dh);
      ctx.restore();
    }

    // 3) Crisp square / diamond particles
    ctx.save();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      const a = 1 - p.life / p.max;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      const s = Math.max(1, Math.round(p.sz * (0.4 + 0.6 * a)));
      const x = p.x | 0, y = p.y | 0;
      if (p.shape === 'dia') {
        ctx.fillRect(x - s, y, s * 2 + 1, 1);
        ctx.fillRect(x, y - s, 1, s * 2 + 1);
        if (s >= 2) ctx.fillRect(x - 1, y - 1, 3, 3);
      } else if (p.shape === 'streak') {
        ctx.globalAlpha = a * 0.42;
        ctx.fillRect(x - 8, y, 14, 1);
      } else {
        ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s);
      }
    }
    ctx.restore();

    // 4) Damage / Heal / Status Popups
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < MAX_POPUPS; i++) {
      const p = popups[i];
      if (!p.active) continue;
      const prog = p.life / p.max;
      const alpha = prog < 0.72 ? 1 : Math.max(0, 1 - (prog - 0.72) / 0.28);
      const popScale = prog < 0.12 ? 0.8 + (prog / 0.12) * 0.35 : (prog < 0.22 ? 1.15 - ((prog - 0.12) / 0.10) * 0.15 : 1.0);
      ctx.globalAlpha = alpha;
      const fz = Math.round(p.size * popScale);
      ctx.font = `600 ${fz}px ui-monospace, system-ui, sans-serif`;
      const x = p.x | 0, y = p.y | 0;
      ctx.fillStyle = '#07080c';
      ctx.fillText(p.text, x + 1, y + 1);
      ctx.fillText(p.text, x - 1, y);
      ctx.fillText(p.text, x, y - 1);
      ctx.fillStyle = p.col;
      ctx.fillText(p.text, x, y);
      if (p.sub) {
        const subY = Math.round(y - fz * 0.88 - 2);
        ctx.font = '600 9px system-ui, sans-serif';
        ctx.fillStyle = '#07080c';
        ctx.fillText(p.sub, x + 1, subY + 1);
        ctx.fillText(p.sub, x - 1, subY);
        ctx.fillStyle = '#f5e6bc';
        ctx.fillText(p.sub, x, subY);
      }
    }
    ctx.restore();
  }

  // Draw kinetic Skill-3 Cut-In band (10 distinct staging choreographies — ZERO portrait PNG, ZERO full-screen flash!)
  function drawCutin(ctx, w, h) {
    if (!cutin) return;
    const c = cutin;
    const { t, tIn, tHold, tOut, style, band, accent, charDef, skillName, motto } = c;
    let openP = 1;
    let slideX = 0;
    let exiting = false;

    if (t < tIn) {
      openP = easeOutCubic(t / tIn);
      slideX = (1 - openP) * w * 0.55;
    } else if (t < tIn + tHold) {
      openP = 1;
      const hp = (t - tIn) / tHold;
      slideX = (hp - 0.5) * -14; // gentle kinetic drift while holding!
    } else {
      exiting = true;
      const ep = easeInCubic((t - tIn - tHold) / tOut);
      openP = 1 - ep;
      slideX = -ep * w * 0.85;
    }

    const cy = Math.floor(h * 0.50);
    const bandH = Math.max(66, Math.floor(h * 0.34));

    ctx.save();
    // Subtle dark cinematic letterbox bars (NOT a white flash!)
    ctx.fillStyle = `rgba(7, 8, 12, ${(0.58 * openP).toFixed(3)})`;
    ctx.fillRect(0, 0, w, Math.floor(h * 0.14 * openP));
    ctx.fillRect(0, h - Math.floor(h * 0.14 * openP), w, Math.ceil(h * 0.14 * openP));

    // Clip / Shape band according to character's unique staging style!
    ctx.beginPath();
    if (style === 'diag_slash' || style === 'tire_drift') {
      const skew = style === 'diag_slash' ? 20 : 12;
      const hh = (bandH * 0.5) * openP;
      ctx.moveTo(0, cy - hh + skew);
      ctx.lineTo(w, cy - hh - skew);
      ctx.lineTo(w, cy + hh - skew);
      ctx.lineTo(0, cy + hh + skew);
      ctx.closePath();
    } else if (style === 'eclipse_gate') {
      const hw = w * 0.5 * openP;
      ctx.rect(w * 0.5 - hw, cy - bandH * 0.5, hw * 2, bandH);
    } else {
      const hh = (bandH * 0.5) * openP;
      ctx.rect(0, cy - hh, w, hh * 2);
    }
    ctx.fillStyle = band;
    ctx.fill();
    ctx.save();
    ctx.clip();

    // Style-specific animated geometric backdrop motifs
    ctx.fillStyle = accent;
    if (style === 'speed_blind' || style === 'twin_stream') {
      // Staggered kinetic speed stripes
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 0.14 + (i % 2) * 0.12;
        const sy = cy - bandH * 0.5 + i * (bandH / 6);
        const sx = ((t * 520 + i * 73) % (w + 160)) - 120;
        ctx.fillRect(sx, sy, 90 + (i % 3) * 40, i % 2 === 0 ? 3 : 2);
      }
    } else if (style === 'ripple_curtain' || style === 'halo_crown') {
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      const rBase = 24 + (t / (tIn + tHold + tOut)) * 42;
      ctx.beginPath(); ctx.arc(w * 0.28, cy, rBase, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.28, cy, rBase * 0.65, 0, Math.PI * 2); ctx.stroke();
      if (style === 'halo_crown') {
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8 + t * 1.4;
          ctx.beginPath();
          ctx.moveTo(w * 0.28 + Math.cos(a) * 18, cy + Math.sin(a) * 18);
          ctx.lineTo(w * 0.28 + Math.cos(a) * (rBase + 16), cy + Math.sin(a) * (rBase + 16));
          ctx.stroke();
        }
      }
    } else if (style === 'heavy_shutter' || style === 'rail_lock') {
      // Precision brass reticle / mechanical gear ticks
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      const rx = w * 0.28;
      ctx.beginPath(); ctx.arc(rx, cy, 32, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.moveTo(rx, cy - bandH); ctx.lineTo(rx, cy + bandH);
      ctx.stroke();
      for (let gx = 0; gx < w; gx += 20) ctx.fillRect(gx, cy - bandH * 0.5 + 4, 8, 2);
    } else if (style === 'frost_split') {
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < 6; i++) {
        const dx = (i * 78 - t * 90) % (w + 60);
        ctx.beginPath();
        ctx.moveTo(dx, cy - 22); ctx.lineTo(dx + 16, cy); ctx.lineTo(dx, cy + 22); ctx.lineTo(dx - 16, cy);
        ctx.closePath(); ctx.fill();
      }
    } else if (style === 'eclipse_gate') {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#09060f';
      ctx.beginPath(); ctx.arc(w * 0.28, cy, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
    } else {
      // diag_slash / tire_drift bold parallel diagonal bands
      ctx.globalAlpha = 0.22;
      for (let i = -1; i < 5; i++) {
        const bx = ((i * 96 + t * 300) % (w + 140)) - 60;
        ctx.beginPath();
        ctx.moveTo(bx, cy + bandH); ctx.lineTo(bx + 26, cy + bandH);
        ctx.lineTo(bx + 54, cy - bandH); ctx.lineTo(bx + 28, cy - bandH);
        ctx.closePath(); ctx.fill();
      }
    }
    // Subtle horizontal kinetic rush hairlines across all styles for crisp polish
    if (!isLightMode()) {
      ctx.fillStyle = '#faf5e8';
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = 0.09 + (i % 2) * 0.06;
        const ly = cy - bandH * 0.42 + i * (bandH * 0.21);
        const lx = ((t * (420 + i * 70) + i * 91) % (w + 140)) - 100;
        ctx.fillRect(lx | 0, ly | 0, 56 + (i % 3) * 24, 1);
      }
    }
    ctx.globalAlpha = 1;

    // Crisp integer-scaled character pixel sprite (Skill-3 pose frame 10!) + kinetic afterimages!
    const img = IKAI.assets.get(charDef.sprite);
    if (img) {
      const fw = charDef.frameW, fh = charDef.frameH;
      const sc = 2; // crisp 2x integer pixel scale!
      const dw = fw * sc, dh = fh * sc;
      const sxPos = Math.floor(w * 0.24 - dw * 0.5 - slideX * 0.45);
      const syPos = Math.floor(cy - dh * 0.52);
      ctx.imageSmoothingEnabled = false;
      // 2 staggered ghost afterimages for exhilarating motion feel
      ctx.globalAlpha = 0.22 * openP;
      ctx.drawImage(img, 9 * fw, 0, fw, fh, sxPos - 28, syPos + 2, dw, dh);
      ctx.globalAlpha = 0.42 * openP;
      ctx.drawImage(img, 10 * fw, 0, fw, fh, sxPos - 14, syPos + 1, dw, dh);
      ctx.globalAlpha = 1;
      ctx.drawImage(img, 10 * fw, 0, fw, fh, sxPos, syPos, dw, dh);
    }

    // Skill-name slam typography (0.12s Ease-in slam -> subtle rebound -> steady hold!)
    const slamT = Math.min(1, t / Math.max(0.05, tIn * 0.85));
    const txtScale = exiting ? 1 : (slamT < 0.7 ? 1.55 - easeInCubic(slamT / 0.7) * 0.62 : 0.93 + easeOutCubic((slamT - 0.7) / 0.3) * 0.07);
    const tx = Math.floor(w * 0.63 + slideX * 0.55);
    ctx.save();
    ctx.translate(tx, cy);
    ctx.scale(txtScale, txtScale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Character name + attribute label + crisp [技3] tag
    const aName = (IKAI.CONST.ATTR_MAP[charDef.attr] || IKAI.CONST.ATTR_MAP.none).name;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = '#07080c';
    ctx.fillText(`技3  ${charDef.name} ／ ${aName}`, 1, -17);
    ctx.fillStyle = accent;
    ctx.fillText(`技3  ${charDef.name} ／ ${aName}`, 0, -18);
    // Main Skill-3 title (crisp dark outline + warm ivory fill — ZERO rainbow gradient!)
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = '#07080c';
    ctx.fillText(skillName, 2, 2);
    ctx.fillText(skillName, -1, 0);
    ctx.fillStyle = '#faf5e8';
    ctx.fillText(skillName, 0, 0);
    // Short character motto
    ctx.font = '400 10px system-ui, sans-serif';
    ctx.fillStyle = '#d4d0c4';
    ctx.fillText(motto, 0, 19);
    ctx.restore();

    ctx.restore(); // end clip

    // Crisp dual outer trim framing the cut-in band (ink shadow + accent + ivory highlight)
    ctx.strokeStyle = '#07080c';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 230, 188, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function clearAll() {
    particles.forEach((p) => (p.active = false));
    popups.forEach((p) => (p.active = false));
    spriteFx.forEach((f) => (f.active = false));
    linkFx.forEach((l) => (l.active = false));
    cutin = null;
    hitstopFrames = 0;
  }

  IKAI.vfx = Object.freeze({
    setStageSize,
    triggerHitstop,
    consumeHitstop,
    spawnParticle,
    spawnPopup,
    spawnTravelDust,
    spawnSpriteSheetFx,
    spawnLink,
    playNormalHit,
    playBreakBurst,
    playSkill3Vfx,
    startCutin,
    clearCutin,
    hasCutin,
    setEnvKind,
    update,
    drawEnv,
    drawForeground,
    drawCutin,
    clearAll,
  });
})();
