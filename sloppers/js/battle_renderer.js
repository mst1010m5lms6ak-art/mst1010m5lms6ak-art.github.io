'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  // =========================================================================
  // LOCKED 60FPS LOW-HEAT BATTLE & PREVIEW RENDERER
  // - dpr capped at 2, { alpha: false } opaque context
  // - ZERO ctx.shadowBlur, ZERO ctx.filter, ZERO per-frame fillText banners
  // - ZERO screen shake, ZERO full-screen flash, ZERO hit/death sprites
  // - Pre-allocated O(1) particle & popup pools (zero GC spikes)
  // =========================================================================

  // Pre-rendered crisp pixel-font popup cache (avoids per-frame measureText/fillText!)
  const textCache = new Map();
  function getCachedTextCanvas(text, color, sizeKey) {
    const key = `${sizeKey}|${color}|${text}`;
    let c = textCache.get(key);
    if (c) return c;
    if (textCache.size > 180) textCache.clear();

    const px = sizeKey === 'xl' ? 18 : (sizeKey === 'lg' ? 15 : (sizeKey === 'sm' ? 11 : 13));
    c = document.createElement('canvas');
    const tmp = c.getContext('2d');
    tmp.font = `900 ${px}px "Hiragino Kaku Gothic ProN","Yu Gothic UI",sans-serif`;
    const w = Math.ceil(tmp.measureText(text).width) + 10;
    const h = px + 8;
    c.width = w;
    c.height = h;
    tmp.font = `900 ${px}px "Hiragino Kaku Gothic ProN","Yu Gothic UI",sans-serif`;
    tmp.textAlign = 'center';
    tmp.textBaseline = 'middle';
    tmp.lineWidth = 3;
    tmp.strokeStyle = '#140c08';
    tmp.lineJoin = 'round';
    tmp.strokeText(text, w / 2, h / 2 + 1);
    tmp.fillStyle = color;
    tmp.fillText(text, w / 2, h / 2 + 1);
    textCache.set(key, c);
    return c;
  }

  // Cut-in title banner cache (cached once per hero skill, zero per-frame fillText!)
  const cutInBannerCache = new Map();
  function getCutInBanner(heroDef, skillName) {
    const key = `${heroDef.id}|${skillName}`;
    let c = cutInBannerCache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = 280;
    c.height = 56;
    const ctx = c.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '700 11px "Hiragino Kaku Gothic ProN","Yu Gothic UI",sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#140c08';
    ctx.strokeText(`${heroDef.title}  ${heroDef.name}`, 8, 4);
    ctx.fillStyle = heroDef.cutInAccent || '#ffe599';
    ctx.fillText(`${heroDef.title}  ${heroDef.name}`, 8, 4);

    ctx.font = '900 22px "Hiragino Mincho ProN","Yu Mincho",Georgia,serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#120a07';
    ctx.strokeText(skillName, 8, 22);
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(skillName, 8, 22);
    cutInBannerCache.set(key, c);
    return c;
  }

  // =========================================================================
  // 4-LAYER SEAMLESS PARALLAX BACKGROUND DRAWER (Exact native 256x256 slices)
  // L0 far (0..80), L1 midFar (80..144), L2 midNear (144..208), L3 floor (208..256)
  // =========================================================================
  // Exact seamless 4-layer vertical overlap (ZERO sky horizon gap across all 6 Areas!)
  const AREA_HORIZON = {
    bg_area1: '#8dbcd4',
    bg_area2: '#7a3322',
    bg_area3: '#3b6478',
    bg_area4: '#c76c3a',
    bg_area5: '#2d2624',
    bg_area6: '#1e2142'
  };

  const BG_BANDS = [
    { sy: 0,   sh: 80, speed: 0.08, yFrac: 0.00, hFrac: 0.54 },
    { sy: 80,  sh: 64, speed: 0.25, yFrac: 0.25, hFrac: 0.42 },
    { sy: 144, sh: 64, speed: 0.55, yFrac: 0.36, hFrac: 0.36 },
    { sy: 208, sh: 48, speed: 1.00, yFrac: 0.67, hFrac: 0.34 }
  ];

  function drawParallaxBg(ctx, bgKey, scrollPos, w, h) {
    ctx.fillStyle = AREA_HORIZON[bgKey] || '#1d1715';
    ctx.fillRect(0, 0, w, h);
    const img = G.ASSETS.get(bgKey);
    if (!img) return;
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < BG_BANDS.length; i++) {
      const b = BG_BANDS[i];
      const dy = Math.floor(h * b.yFrac);
      const dh = Math.ceil(h * b.hFrac) + 1;
      const tileW = Math.max(128, Math.round(256 * (dh / b.sh)));
      const rawOff = Math.floor((scrollPos * b.speed) % tileW);
      const startX = -((rawOff + tileW) % tileW);
      for (let x = startX; x < w; x += tileW) {
        ctx.drawImage(img, 0, b.sy, 256, b.sh, x, dy, tileW + 1, dh);
      }
    }
  }

  // =========================================================================
  // BATTLE RENDERER INSTANCE (Pools VFX, Embers & Popups cleanly)
  // =========================================================================
  function createBattleRenderer(canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    let cw = 360;
    let ch = 220;
    let dpr = 1;

    // Pre-allocated pools (zero GC pressure!)
    const activeVfx = [];
    const popups = [];
    const embers = [];
    const MAX_EMBERS = 48;
    for (let i = 0; i < MAX_EMBERS; i++) embers.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.5, color: '#f5d07a', sz: 3 });

    function spawnEmbers(cx, cy, color, count) {
      let spawned = 0;
      for (let i = 0; i < MAX_EMBERS && spawned < count; i++) {
        const p = embers[i];
        if (p.active) continue;
        const ang = Math.random() * Math.PI * 2;
        const spd = 24 + Math.random() * 64;
        p.active = true;
        p.x = cx + (Math.random() - 0.5) * 24;
        p.y = cy + (Math.random() - 0.5) * 18;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 32;
        p.maxLife = 0.35 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.color = color;
        p.sz = 2 + Math.floor(Math.random() * 3);
        spawned++;
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.round(rect.width);
      ch = Math.round(rect.height);
      const pw = Math.round(cw * dpr);
      const ph = Math.round(ch * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
    }

    function layoutUnits(battle) {
      // Wide staggered depth formation so mounted & foot heroes NEVER overlap heads or HP bars!
      const allyCoords = [
        [0.34, 0.76],
        [0.14, 0.82],
        [0.36, 0.90],
        [0.14, 0.96]
      ];
      battle.allies.forEach((u, i) => {
        const pt = allyCoords[i] || allyCoords[0];
        u.baseX = cw * pt[0];
        u.baseY = ch * pt[1];
        u.x = u.baseX + u.recoilX;
        u.y = u.baseY;
      });

      const n = battle.enemies.length;
      battle.enemies.forEach((e, i) => {
        if (e.isBoss) {
          e.baseX = cw * 0.74;
          e.baseY = ch * 0.91;
        } else if (n === 1) {
          e.baseX = cw * 0.74;
          e.baseY = ch * 0.87;
        } else if (n === 2) {
          e.baseX = cw * (i === 0 ? 0.68 : 0.83);
          e.baseY = ch * (i === 0 ? 0.80 : 0.92);
        } else {
          const pts = [[0.67, 0.78], [0.84, 0.85], [0.70, 0.95]];
          const pt = pts[i % pts.length];
          e.baseX = cw * pt[0];
          e.baseY = ch * pt[1];
        }
        e.x = e.baseX + (e.enterOffsetX || 0) + e.recoilX;
        e.y = e.baseY;
      });
    }

    let lastWaveRendered = -1;
    function consumeEvents(battle) {
      if (battle.waveIdx !== lastWaveRendered) {
        lastWaveRendered = battle.waveIdx;
        popups.length = 0;
        activeVfx.length = 0;
      }
      while (battle.events.length > 0) {
        const ev = battle.events.shift();
        if (ev.type === 'popup' && ev.unit) {
          // Target-stacking de-overlap lane per entity so numbers NEVER clump!
          const sameUnitCount = popups.filter((p) => p.uid === ev.unit.uid && p.life > 0.25).length;
          const laneX = (sameUnitCount % 2 === 0 ? -1 : 1) * (sameUnitCount > 0 ? 10 : 0);
          const laneY = sameUnitCount * 15;
          const basePopY = ev.unit.baseY - (ev.unit.isBoss ? 72 : 46) - laneY + (ev.offsetY || 0);
          popups.push({
            uid: ev.unit.uid,
            x: Math.max(36, Math.min(cw - 36, ev.unit.baseX + laneX)),
            y: Math.max(18, basePopY),
            vy: -22,
            life: 0.78,
            maxLife: 0.78,
            text: ev.text,
            color: ev.color || '#fff6e0',
            size: ev.size || 'md'
          });
          if (popups.length > 26) popups.shift();
        } else if (ev.type === 'vfx') {
          const meta = G.CONFIG.SPRITE_META.vfx[ev.vfxKey];
          if (!meta) continue;
          let cx = cw * 0.72;
          let cy = ch * 0.80;
          if (ev.targets && ev.targets.length > 0) {
            let sx = 0, sy = 0;
            for (const t of ev.targets) {
              sx += t.baseX;
              sy += t.baseY - (t.isBoss ? 34 : 20);
            }
            cx = sx / ev.targets.length;
            cy = sy / ev.targets.length;
          }
          activeVfx.push({
            vfxKey: ev.vfxKey,
            frame: 0,
            fps: 18,
            maxFrames: meta.frames,
            x: cx,
            y: cy,
            scale: meta.fw >= 112 ? 1.55 : (meta.fw >= 80 ? 1.45 : 1.30)
          });
          spawnEmbers(cx, cy, '#ffd980', 8);
        } else if (ev.type === 'break' && ev.unit) {
          spawnEmbers(ev.unit.baseX, ev.unit.baseY - 26, '#ffe066', 18);
        } else if (ev.type === 'ko' && ev.unit) {
          const col = G.CONFIG.ELEMENT_MAP.get(ev.unit.element)?.color || '#e0c690';
          spawnEmbers(ev.unit.baseX, ev.unit.baseY - 24, col, 16);
        }
      }
    }

    function drawUnit(u, battle, isActing, isTargeted) {
      const meta = G.CONFIG.SPRITE_META.sprites[u.spriteKey];
      if (!meta) return;

      // Ground contact shadow (always anchored cleanly to ground!)
      const shadowW = u.isBoss ? 36 : (meta.fw > 50 ? 24 : 16);
      const shadowH = u.isBoss ? 10 : 6;
      if (u.alive || u.dissolve < 0.85) {
        ctx.save();
        ctx.globalAlpha = u.alive ? 0.42 : Math.max(0, 0.42 * (1 - u.dissolve));
        ctx.fillStyle = '#0c0806';
        ctx.beginPath();
        ctx.ellipse(Math.round(u.baseX + (u.enterOffsetX || 0)), Math.round(u.baseY - 2), shadowW, shadowH, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle warm BOSS floor aura ring (zero neon glow!)
      if (u.isBoss && u.alive) {
        const pulse = 0.5 + 0.5 * Math.sin(battle.elapsed * 3.4);
        ctx.save();
        ctx.strokeStyle = u.broken ? '#f2cb52' : '#c94c3e';
        ctx.globalAlpha = 0.42 + pulse * 0.25;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(Math.round(u.x), Math.round(u.y - 2), 42 + pulse * 3, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Active actor golden floor ring / target crimson reticle
      if (isActing && u.alive) {
        ctx.save();
        ctx.strokeStyle = '#f5d97e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(Math.round(u.x), Math.round(u.y - 2), shadowW + 5, shadowH + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (isTargeted && u.alive) {
        ctx.save();
        ctx.strokeStyle = '#ff8066';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.ellipse(Math.round(u.x), Math.round(u.y - 2), shadowW + 4, shadowH + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Choose frame index from tag range
      const tag = meta.tags[u.animState] || meta.tags.idle;
      const span = tag[1] - tag[0] + 1;
      const fps = u.animState === 'attack' ? 12 : (u.animState === 'move' ? 10 : 6);
      const fIdx = tag[0] + (Math.floor(u.animTime * fps) % span);

      // Lunge forward cleanly during attack windup/impact
      let drawX = u.x;
      let drawY = u.y;
      if (isActing && battle.activeAction && battle.activeAction.phase !== 'cutin') {
        drawX += u.isAlly ? 14 : -14;
      }

      const scale = u.isBoss ? 1.18 : (meta.fw >= 72 ? 1.04 : 1.12);
      const flipX = !u.isAlly; // heroes face right natively; slimes face left (flip if needed)

      if (!u.alive) {
        if (u.dissolve < 1) {
          G.ASSETS.drawDissolveFrame(ctx, u.spriteKey, tag[0], drawX, drawY, scale, false, u.dissolve);
        }
        return;
      }

      // Apply volume-preserving elastic jelly spring on slimes
      if (!u.isAlly && Math.abs(u.jellyScaleY - 1) > 0.01) {
        const sy = u.jellyScaleY;
        const sx = 1 / sy;
        ctx.save();
        ctx.translate(Math.round(drawX), Math.round(drawY));
        ctx.scale(sx, sy);
        G.ASSETS.drawSpriteFrame(ctx, u.spriteKey, fIdx, 0, 0, scale, false, u.tintColor, u.tintAlpha);
        ctx.restore();
      } else {
        G.ASSETS.drawSpriteFrame(ctx, u.spriteKey, fIdx, drawX, drawY, scale, false, u.tintColor, u.tintAlpha);
      }

      // Crisp overhead micro-HUD (HP bar + trailing ghost + Barrier + BREAK bar + Status icons)
      if (!u.isBoss) {
        const barW = 34;
        const bx = Math.round(drawX - barW / 2);
        const by = Math.round(drawY - meta.fh * scale - 6);
        const hpRatio = Math.max(0, Math.min(1, u.displayHp / u.maxHp));
        const ghRatio = Math.max(0, Math.min(1, u.ghostHp / u.maxHp));

        ctx.fillStyle = '#120d0b';
        ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
        if (ghRatio > hpRatio) {
          ctx.fillStyle = '#f0d799';
          ctx.fillRect(bx, by, Math.round(barW * ghRatio), 4);
        }
        ctx.fillStyle = u.isAlly ? '#4fd486' : '#e0584a';
        ctx.fillRect(bx, by, Math.round(barW * hpRatio), 4);
        if (u.barrier > 0) {
          const bRat = Math.min(1, u.barrier / (u.maxHp * 0.45));
          ctx.fillStyle = '#75d3ff';
          ctx.fillRect(bx, by, Math.round(barW * bRat), 2);
        }

        // Thin BREAK bar on general enemies / Action Gauge bar on allies
        if (!u.isAlly) {
          const brRat = Math.max(0, Math.min(1, (u.displayBreak ?? u.breakVal) / u.breakMax));
          ctx.fillStyle = '#120d0b';
          ctx.fillRect(bx - 1, by + 5, barW + 2, 4);
          ctx.fillStyle = u.broken ? '#fff08a' : '#d99e2b';
          ctx.fillRect(bx, by + 6, Math.round(barW * brRat), 2);
        } else {
          const gRat = Math.max(0, Math.min(1, u.gauge / 1000));
          ctx.fillStyle = '#120d0b';
          ctx.fillRect(bx - 1, by + 5, barW + 2, 3);
          ctx.fillStyle = '#75c4f0';
          ctx.fillRect(bx, by + 6, Math.round(barW * gRat), 1);
        }

        // Draw up to 3 active status icons directly above bar using game_icons.png
        const iconSheet = G.ASSETS.get('game_icons');
        if (iconSheet && u.statuses.length > 0) {
          const cnt = Math.min(3, u.statuses.length);
          const startIx = Math.round(drawX - (cnt * 11) / 2);
          for (let s = 0; s < cnt; s++) {
            const stDef = G.CONFIG.STATUS_MAP.get(u.statuses[s].id);
            if (!stDef) continue;
            ctx.drawImage(iconSheet, stDef.iconIdx * 16, 0, 16, 16, startIx + s * 11, by - 12, 10, 10);
          }
        }
      }
    }

    // Directional arc linking actor -> targets during combat so player sees WHO acts on WHOM!
    function drawActionLink(battle) {
      const act = battle.activeAction;
      if (!act || act.phase === 'cutin' || !act.actor.alive) return;
      const srcX = act.actor.x + (act.actor.isAlly ? 16 : -16);
      const srcY = act.actor.y - 24;
      ctx.save();
      ctx.strokeStyle = act.skill.dmgType === 'support' ? '#6ee8a8' : '#f5d278';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      for (const t of act.targets) {
        if (!t.alive) continue;
        const dstX = t.x;
        const dstY = t.y - (t.isBoss ? 34 : 20);
        const midX = (srcX + dstX) * 0.5;
        const midY = Math.min(srcY, dstY) - 22;
        ctx.beginPath();
        ctx.moveTo(srcX, srcY);
        ctx.quadraticCurveTo(midX, midY, dstX, dstY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // =========================================================================
    // STYLISH CANVAS SKILL-3 CUT-IN (Zero screen shake, zero full-screen flash!)
    // =========================================================================
    function drawCutIn(cutIn) {
      if (!cutIn) return;
      const p = Math.max(0, Math.min(1, cutIn.progress));
      const hero = cutIn.heroDef;

      // Smooth ease-in-out ribbon opening & closing
      const env = p < 0.16 ? (p / 0.16) : (p > 0.82 ? (1 - p) / 0.18 : 1);
      const ease = 1 - Math.pow(1 - env, 3);

      // 1. Dark translucent scrim (non-flashing!)
      ctx.save();
      ctx.fillStyle = '#0b080a';
      ctx.globalAlpha = 0.58 * ease;
      ctx.fillRect(0, 0, cw, ch);

      // 2. Skewed diagonal slit ribbon clipped via Path2D
      const cy = ch * 0.52;
      const halfH = Math.max(2, 42 * ease);
      const tilt = 14;
      ctx.beginPath();
      ctx.moveTo(0, cy - halfH + tilt);
      ctx.lineTo(cw, cy - halfH - tilt);
      ctx.lineTo(cw, cy + halfH - tilt);
      ctx.lineTo(0, cy + halfH + tilt);
      ctx.closePath();

      ctx.save();
      ctx.clip();

      // Rich themed ribbon backdrop
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = hero.cutInColor || '#7a2520';
      ctx.fillRect(0, cy - halfH - tilt - 4, cw, (halfH + tilt) * 2 + 8);

      // Darker inner diagonal accent strip
      ctx.fillStyle = 'rgba(14, 10, 12, 0.34)';
      ctx.fillRect(0, cy + 4, cw, halfH + tilt + 6);

      // Batched 2-speed diagonal speed lines (1 stroke call per speed tier!)
      ctx.strokeStyle = hero.cutInAccent || '#ffd978';
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const lx = ((i * 68 + p * 420) % (cw + 120)) - 60;
        const ly = cy - halfH + (i * 11) % (halfH * 2);
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 54, ly - 5);
      }
      ctx.stroke();

      ctx.strokeStyle = '#fff5dc';
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const lx = ((i * 84 + p * 680) % (cw + 140)) - 70;
        const ly = cy - halfH + 6 + (i * 15) % (halfH * 2 - 8);
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 72, ly - 6);
      }
      ctx.stroke();

      // Zoomed drifting pixel hero portrait inside slit (peak strike pose!)
      ctx.globalAlpha = 1;
      const slideX = cw * 0.19 + p * 18;
      const sprMeta = G.CONFIG.SPRITE_META.sprites[hero.spriteKey];
      const sprScale = sprMeta && sprMeta.fw >= 72 ? 1.85 : 2.25;
      const atkFrame = sprMeta ? Math.floor((sprMeta.tags.attack[0] + sprMeta.tags.attack[1]) / 2) : 10;
      G.ASSETS.drawSpriteFrame(ctx, hero.spriteKey, atkFrame, slideX, cy + halfH + 14, sprScale, false, null, 0);

      // Pre-cached calligraphy skill banner sliding from right
      const banner = getCutInBanner(hero, cutIn.skillName);
      const bx = Math.round(cw * 0.37 + (1 - ease) * 44);
      ctx.drawImage(banner, bx, Math.round(cy - 28));

      ctx.restore(); // release clip

      // Crisp Antique-Brass top & bottom borders on slit
      ctx.globalAlpha = 0.95 * ease;
      ctx.strokeStyle = '#e8c97b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, cy - halfH + tilt);
      ctx.lineTo(cw, cy - halfH - tilt);
      ctx.moveTo(0, cy + halfH + tilt);
      ctx.lineTo(cw, cy + halfH - tilt);
      ctx.stroke();
      ctx.restore();
    }

    function render(battle, dt) {
      resize();
      layoutUnits(battle);
      consumeEvents(battle);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      // 1. Seamless 4-layer parallax background
      drawParallaxBg(ctx, battle.area.bgKey, battle.scrollPos, cw, ch);

      // 2. Directional action arc behind units
      drawActionLink(battle);

      // 3. Depth-sorted units (painter's order by Y so closer units overlap naturally!)
      const act = battle.activeAction;
      const targetSet = new Set(act ? act.targets : []);
      const drawList = [...battle.allies, ...battle.enemies].sort((a, b) => a.baseY - b.baseY);
      for (const u of drawList) {
        drawUnit(u, battle, Boolean(act && act.actor === u), targetSet.has(u));
      }

      // 4. Active pixel VFX spritesheets
      for (let i = activeVfx.length - 1; i >= 0; i--) {
        const v = activeVfx[i];
        G.ASSETS.drawVfxFrame(ctx, v.vfxKey, v.frame, v.x, v.y, v.scale);
        v.frame += dt * v.fps * (battle.speed > 1 ? 1.25 : 1.0);
        if (v.frame >= v.maxFrames) activeVfx.splice(i, 1);
      }

      // 5. Pooled ember sparks
      for (let i = 0; i < MAX_EMBERS; i++) {
        const p = embers[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) { p.active = false; continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 95 * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      }
      ctx.globalAlpha = 1;

      // 6. Cached crisp floating damage / status / BREAK popups
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        if (pop.life <= 0) { popups.splice(i, 1); continue; }
        pop.y += pop.vy * dt;
        pop.vy *= Math.pow(0.08, dt);
        const c = getCachedTextCanvas(pop.text, pop.color, pop.size);
        ctx.globalAlpha = pop.life < 0.25 ? (pop.life / 0.25) : 1;
        ctx.drawImage(c, Math.round(pop.x - c.width / 2), Math.round(pop.y - c.height / 2));
      }
      ctx.globalAlpha = 1;

      // 7. Skill-3 Cut-in overlay (non-flashing, non-shaking!)
      if (battle.cutIn) drawCutIn(battle.cutIn);

      ctx.restore();
    }

    return { render, resize };
  }

  // Lightweight scenic preview renderer for Home Top-Zone (shows area + party + enemy preview!)
  function renderStagePreview(canvas, area, stage, partyIds, timeSec) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(rect.width);
    const ch = Math.round(rect.height);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    drawParallaxBg(ctx, area.bgKey, timeSec * 16, cw, ch);

    // Draw 4 party heroes idling on left
    const heroXs = [0.16, 0.25, 0.34, 0.43];
    partyIds.forEach((hid, i) => {
      const hDef = G.UNITS.HERO_MAP.get(hid);
      if (!hDef) return;
      const meta = G.CONFIG.SPRITE_META.sprites[hDef.spriteKey];
      const f = Math.floor(timeSec * 5 + i) % 4;
      const sc = meta && meta.fw >= 72 ? 0.78 : 0.88;
      G.ASSETS.drawSpriteFrame(ctx, hDef.spriteKey, f, cw * heroXs[i], ch * (i % 2 === 0 ? 0.88 : 0.94), sc, false, null, 0);
    });

    // Draw stage's signature enemy (Boss if boss stage, else area slime lineup) on right
    if (stage.isBossStage) {
      const f = Math.floor(timeSec * 4) % 4;
      G.ASSETS.drawSpriteFrame(ctx, 'boss_big_slime', f, cw * 0.78, ch * 0.93, 0.96, false, null, 0);
    } else {
      const wave0 = stage.waves[stage.waves.length - 1] || [];
      const exs = [0.68, 0.79, 0.89];
      wave0.slice(0, 3).forEach((sp, i) => {
        const eDef = G.UNITS.ENEMY_MAP.get(sp.enemyId);
        if (!eDef) return;
        const f = Math.floor(timeSec * 5 + i) % 4;
        G.ASSETS.drawSpriteFrame(ctx, eDef.spriteKey, f, cw * exs[i], ch * (i === 1 ? 0.94 : 0.87), 1.0, false, null, 0);
      });
    }
    ctx.restore();
  }

  // Single animated sprite showcase for Hero / Enemy Detail Top-Zone!
  function renderSpriteShowcase(canvas, spriteKey, timeSec) {
    const meta = G.CONFIG.SPRITE_META.sprites[spriteKey];
    if (!meta) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = 92;
    const ch = 80;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = 'rgba(10, 7, 5, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cw / 2, ch - 9, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const f = Math.floor(timeSec * 5.5) % 4;
    const sc = meta.fw >= 80 ? 0.92 : (meta.fw >= 72 ? 1.10 : (meta.fw <= 32 ? 1.65 : 1.38));
    G.ASSETS.drawSpriteFrame(ctx, spriteKey, f, cw / 2, ch - 7, sc, false, null, 0);
    ctx.restore();
  }

  G.RENDERER = Object.freeze({
    createBattleRenderer,
    renderStagePreview,
    renderSpriteShowcase
  });
})(window.SLOPPERS);
