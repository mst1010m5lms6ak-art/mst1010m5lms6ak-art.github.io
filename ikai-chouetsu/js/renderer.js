/* ============================================================================
   renderer.js — 60fps Low-Heat Canvas 2D Stage Renderer (Display-Only Top Half)
   - DPR capped at 2.0 (prevents 3x thermal bloat & WebKit 256MB canvas limit)
   - alpha: false + imageSmoothingEnabled = false + integer draw coordinates
   - Seamless multi-layer parallax + 4-band pseudo-3D foreshortened ground scroll!
   - Full visual clarity: CTB 8-step timeline, target arc lines, active ring,
     silky HP + white trailing bar, BREAK toughness bar, status icons + remaining turns,
     max CC buildup mini-bar, prominent BOSS bar, Asset-Studio banner frame!
   - Live specimen preview mode when browsing Party / Equip / Codex (zero controls!)
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  let canvas = null;
  let ctx = null;
  let logicalW = 375;
  let logicalH = 300;
  let dpr = 1;

  // Offscreen tinted silhouette helper (reused — ZERO per-frame allocation!)
  const flashCan = document.createElement('canvas');
  flashCan.width = 96; flashCan.height = 96;
  const flashCtx = flashCan.getContext('2d');

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d', { alpha: false });
    resize();
  }

  function resize() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(120, Math.floor(rect.height));
    // Cap DPR at 2 (or 1.5 in lightMode) to stay cool at 60fps on iPhone Pro
    const light = Boolean(IKAI.state && IKAI.state.get() && IKAI.state.get().settings.lightMode);
    dpr = Math.min(window.devicePixelRatio || 1, light ? 1.5 : 2);
    const tw = Math.floor(w * dpr);
    const th = Math.floor(h * dpr);
    logicalW = w;
    logicalH = h;
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    IKAI.vfx.setStageSize(w, h);
  }

  function getSize() {
    return { w: logicalW, h: logicalH };
  }

  // Draw seamless tiled horizontal strip anchored to a single integer x0 (ZERO 1px seam!)
  function drawSeamlessLayer(img, sy, sh, dy, dh, scrollPx, scaleX) {
    const tileW = Math.round(256 * scaleX);
    const raw = Math.floor(scrollPx * scaleX);
    const off = ((raw % tileW) + tileW) % tileW;
    let x = -off;
    while (x < logicalW + 2) {
      ctx.drawImage(img, 0, sy, 256, sh, x | 0, dy | 0, tileW, dh | 0);
      x += tileW;
    }
  }

  // Exact top-row sky zenith hex per area (avoids stretching 1px stars & works 100% under file://!)
  const SKY_ZENITH = {
    bg_area1: '#1f1d2e',
    bg_area2: '#447894',
    bg_area3: '#213a45',
    bg_area4: '#252936',
    bg_area5: '#101420',
    bg_area6: '#0f131c',
  };

  function drawBackground(bgKey, scrollX) {
    const img = IKAI.assets.get(bgKey);
    const w = logicalW, h = logicalH;
    if (!img) {
      ctx.fillStyle = '#12151f';
      ctx.fillRect(0, 0, w, h);
      return;
    }
    ctx.imageSmoothingEnabled = false;
    const groundY = Math.floor(h * 0.60);
    const groundH = h - groundY;

    // Uniform 1:1 pixel aspect ratio for sky, far & mid layers (ZERO stretched moons, clouds, or torii!)
    const uniScale = groundY >= 200 ? 2 : 1.5;
    const bandH = Math.round(64 * uniScale);

    // Fill zenith sky with exact seamless solid color (ZERO vertical stretched star streaks!)
    ctx.fillStyle = SKY_ZENITH[bgKey] || '#12151f';
    ctx.fillRect(0, 0, w, groundY + 4);

    // L0 Sky: gently lifted so moon & clouds sit cleanly above midground silhouettes
    const skyY = Math.max(12, groundY - bandH - Math.round(14 * uniScale));
    drawSeamlessLayer(img, 0, 64, skyY, bandH, scrollX * 0.04, uniScale);
    const skyBot = skyY + bandH;
    if (skyBot < groundY + 4) {
      ctx.drawImage(img, 0, 62, 256, 2, 0, skyBot - 1, w, groundY - skyBot + 6);
    }

    // L1: Far hazy silhouette anchored cleanly to horizon at uniform pixel ratio
    drawSeamlessLayer(img, 64, 64, groundY - bandH + 6, bandH, scrollX * 0.16, uniScale);

    // L2: Midground landmarks anchored cleanly to horizon at uniform pixel ratio
    drawSeamlessLayer(img, 128, 64, groundY - bandH + 8, bandH, scrollX * 0.44, uniScale);

    // L3: 4-band pseudo-3D foreshortened ground scroll (far moves slower, near faster!)
    // Creates completely natural HD-2D road depth while scrolling, zero seam when stopped!
    const bands = [
      { sy: 0,  sh: 10, spd: 0.64 },
      { sy: 10, sh: 12, spd: 0.82 },
      { sy: 22, sh: 26, spd: 1.00 }, // Main character/bike lane (1:1 velocity!)
      { sy: 48, sh: 16, spd: 1.24 }, // Foreground verge rush!
    ];
    let curY = groundY;
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const bh = i === bands.length - 1 ? (h - curY) : Math.max(1, Math.round((b.sh / 64) * groundH));
      drawSeamlessLayer(img, 192 + b.sy, b.sh, curY, bh, scrollX * b.spd, uniScale);
      curY += bh;
    }
  }

  function pickSpriteFrame(u, clock) {
    if (u.side === 'ally') {
      // 11F: 0..3 idle, 4..7 walk/ride, 8 windup, 9 attack, 10 skill3
      if (u.pose === 'walk') return 4 + (Math.floor(clock * (u.isBike ? 11 : 7.5) + u.slotIdx) % 4);
      if (u.pose === 'windup') return 8;
      if (u.pose === 'attack') return 9;
      if (u.pose === 'skill3') return 10;
      return Math.floor(clock * 4.5 + u.slotIdx * 0.9) % 4;
    }
    // Enemy & BOSS 6F: 0..3 idle, 4 windup, 5 attack
    if (u.pose === 'windup' || u.charging) return 4;
    if (u.pose === 'attack') return 5;
    return Math.floor(clock * (u.isBoss ? 3.8 : 5.0) + u.slotIdx * 0.7) % 4;
  }

  function drawUnit(u, isActing, isTargeted, clock) {
    if (u.deathAlpha <= 0) return;
    const img = IKAI.assets.get(u.def.sprite);
    if (!img) return;

    const fw = u.def.frameW, fh = u.def.frameH;
    // Scale proportionally for crisp phone & desktop visibility (near-integer pixel clarity!)
    const baseScale = logicalW >= 420 ? (u.isBoss ? 1.55 : 1.5) : (u.isBoss ? 1.25 : 1.25);
    const dw = Math.round(fw * baseScale);
    const dh = Math.round(fh * baseScale);
    const dx = Math.round(u.x - dw / 2);
    const dy = Math.round(u.y - dh + 4);

    ctx.save();
    ctx.globalAlpha = u.deathAlpha;

    // 1) Grounded contact ellipse shadow
    const shRx = u.isBoss ? dw * 0.40 : (u.isBike ? dw * 0.38 : dw * 0.28);
    ctx.fillStyle = 'rgba(7, 8, 12, 0.48)';
    ctx.beginPath();
    ctx.ellipse(u.x | 0, (u.y + 1) | 0, shRx, u.isBoss ? 8 : 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) Active / Targeted clear foot ring (instantly shows WHO acts & WHO is targeted!)
    if (isActing) {
      ctx.strokeStyle = '#f5e6bc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(u.x | 0, (u.y + 1) | 0, shRx + 6, u.isBoss ? 11 : 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isTargeted) {
      const bt = IKAI.battle.state;
      const isHeal = bt.activeSkill && bt.activeSkill.dmgType === 'heal';
      ctx.strokeStyle = isHeal ? '#7ef0b4' : '#ff8c59';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(u.x | 0, (u.y + 1) | 0, shRx + 5, u.isBoss ? 10 : 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3) Subtle grounded squash when enemy is BREAK (no extra sprite frame needed!)
    const squashY = (u.side === 'enemy' && u.broken) ? 0.84 : 1.0;
    const drawH = Math.round(dh * squashY);
    const drawY = Math.round(u.y - drawH + 4);

    // Per-unit BOSS Phase-2 ("高密度化") aura ring (subtle, ZERO flash/shake!)
    if (u.isBoss && u.phase2Triggered && u.alive) {
      const pulse2 = 5 + Math.sin(clock * 6) * 2;
      ctx.strokeStyle = 'rgba(224, 90, 51, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(u.x | 0, (u.y + 1) | 0, shRx + pulse2 + 3, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Charging aura ring beneath telegraphing enemy
    if (u.charging && u.alive) {
      ctx.strokeStyle = '#ffbf59';
      ctx.lineWidth = 2;
      const pulse = 3 + Math.sin(clock * 8) * 2;
      ctx.beginPath();
      ctx.ellipse(u.x | 0, (u.y + 1) | 0, shRx + pulse, u.isBoss ? 10 : 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4) Draw crisp pixel sprite (or single-sprite 2f white contrast tint on hit — NO full-screen flash!)
    const fi = pickSpriteFrame(u, clock);
    ctx.imageSmoothingEnabled = false;
    if (u.hitFlash > 0) {
      flashCtx.clearRect(0, 0, fw, fh);
      flashCtx.imageSmoothingEnabled = false;
      flashCtx.globalCompositeOperation = 'source-over';
      flashCtx.drawImage(img, fi * fw, 0, fw, fh, 0, 0, fw, fh);
      flashCtx.globalCompositeOperation = 'source-atop';
      flashCtx.fillStyle = 'rgba(255, 250, 232, 0.72)';
      flashCtx.fillRect(0, 0, fw, fh);
      ctx.drawImage(flashCan, 0, 0, fw, fh, dx, drawY, dw, drawH);
    } else {
      ctx.drawImage(img, fi * fw, 0, fw, fh, dx, drawY, dw, drawH);
    }

    // Fire slime translucent heat-shell visual cue (badge pips)
    if (u.alive && u.hitShield > 0) {
      ctx.strokeStyle = '#ff9c4a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(u.x | 0, (drawY + drawH * 0.56) | 0, dw * 0.42, drawH * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5) Barrier subtle cyan shimmer arc
    if (u.alive && u.barrier > 0) {
      ctx.strokeStyle = '#7ad5fa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(u.x | 0, (drawY + drawH * 0.52) | 0, Math.min(dw, drawH) * 0.46, -0.9, 0.9);
      ctx.stroke();
    }

    // 6) Overhead compact status HUD (skip full bar on BOSS since BOSS has large dedicated top bar!)
    if (u.alive && IKAI.battle.isEngaged() && !u.isBoss) {
      const barW = u.isBike ? 46 : 40;
      const bx = Math.round(u.x - barW / 2);
      const by = drawY - 10;

      // Tiny attribute dot + HP bar with smooth trailing damage gauge
      const aCol = (IKAI.CONST.ATTR_MAP[u.attr] || IKAI.CONST.ATTR_MAP.none).color;
      ctx.fillStyle = '#07080c';
      ctx.fillRect(bx - 6, by - 1, barW + 7, 7);
      ctx.fillStyle = aCol;
      ctx.fillRect(bx - 5, by, 4, 5);

      const hpR = Math.max(0, Math.min(1, u.dispHp / u.maxHp));
      const trR = Math.max(0, Math.min(1, u.trailHp / u.maxHp));
      ctx.fillStyle = '#1b1f29';
      ctx.fillRect(bx, by, barW, 5);
      ctx.fillStyle = '#e8e2d2';
      ctx.fillRect(bx, by, Math.round(barW * trR), 5);
      ctx.fillStyle = u.side === 'ally'
        ? (hpR > 0.5 ? '#3eb87a' : hpR > 0.25 ? '#d9a43b' : '#d44848')
        : '#d45348';
      ctx.fillRect(bx, by, Math.round(barW * hpR), 5);

      // Barrier overlay sliver on top of HP bar
      if (u.barrier > 0) {
        const brR = Math.min(1, u.barrier / u.maxHp);
        ctx.fillStyle = '#7ad5fa';
        ctx.fillRect(bx, by, Math.round(barW * brR), 2);
      }

      // Enemy BREAK toughness bar (silky gold -> vivid orange badge when BREAK!)
      if (u.side === 'enemy') {
        ctx.fillStyle = '#07080c';
        ctx.fillRect(bx, by + 6, barW, 4);
        if (u.broken) {
          ctx.fillStyle = '#e06a38';
          ctx.fillRect(bx, by + 6, barW, 3);
          ctx.font = '600 8px ui-monospace, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#07080c';
          ctx.fillText('BREAK', (u.x | 0) + 1, by - 4);
          ctx.fillStyle = '#ffe070';
          ctx.fillText('BREAK', u.x | 0, by - 5);
        } else {
          const tR = Math.max(0, Math.min(1, u.dispTough / u.toughMax));
          ctx.fillStyle = '#24201a';
          ctx.fillRect(bx, by + 6, barW, 3);
          ctx.fillStyle = '#e5c355';
          ctx.fillRect(bx, by + 6, Math.round(barW * tR), 3);
        }
      }

      // Highest un-triggered CC/status buildup thin gauge (shows deterministic progress!)
      let topBuildId = null, topBuildRatio = 0;
      for (const bid of Object.keys(u.buildup)) {
        const r = u.buildup[bid] / IKAI.battle.getBuildupThreshold(u, bid);
        if (r > topBuildRatio) { topBuildRatio = r; topBuildId = bid; }
      }
      if (topBuildId && topBuildRatio > 0.05) {
        const sd = IKAI.CONST.STATUS_MAP[topBuildId];
        ctx.fillStyle = '#07080c';
        ctx.fillRect(bx, by - 3, barW, 2);
        ctx.fillStyle = sd ? sd.color : '#c8a2ed';
        ctx.fillRect(bx, by - 3, Math.round(barW * Math.min(1, topBuildRatio)), 2);
      }

      // Active status / CC icons (up to 4 compact 11px pixel icons + remaining turn digit)
      const sIds = Object.keys(u.statuses);
      if (sIds.length > 0) {
        const show = sIds.slice(0, 4);
        const startX = Math.round(u.x - (show.length * 12) / 2);
        const iy = by - (u.broken ? 22 : 16);
        for (let k = 0; k < show.length; k++) {
          const sd = IKAI.CONST.STATUS_MAP[show[k]];
          if (!sd) continue;
          const ix = startX + k * 12;
          ctx.fillStyle = 'rgba(7,8,12,0.75)';
          ctx.fillRect(ix, iy, 11, 11);
          IKAI.assets.drawIconCanvas(ctx, 'status', sd.iconIdx, ix, iy, 11);
          ctx.font = '600 7px ui-monospace, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#07080c';
          ctx.fillText(String(u.statuses[show[k]].turns), ix + 11, iy + 11);
          ctx.fillStyle = '#fffdf5';
          ctx.fillText(String(u.statuses[show[k]].turns), ix + 10, iy + 10);
        }
      }

      // Hit-shield pip count
      if (u.hitShield > 0) {
        ctx.font = '600 8px ui-monospace, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffbe70';
        ctx.fillText(`膜${u.hitShield}`, bx + barW + 2, by + 5);
      }
      // Telegraph icon on charging wind slime
      if (u.charging) {
        ctx.font = '600 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#07080c';
        ctx.fillText('構え!', (u.x | 0) + 1, by - 16);
        ctx.fillStyle = '#ffd666';
        ctx.fillText('構え!', u.x | 0, by - 17);
      }
    }

    // Active turn tiny downward pointer arrow
    if (isActing && u.alive) {
      const py = drawY - (u.isBoss ? 14 : 26);
      ctx.fillStyle = '#f5e6bc';
      ctx.beginPath();
      ctx.moveTo(u.x, py + 6);
      ctx.lineTo(u.x - 4, py);
      ctx.lineTo(u.x + 4, py);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // Smooth targeting arc connecting actor -> each target (WHO does WHAT to WHOM!)
  function drawTargetLines(bt) {
    if (!bt.activeUnit || !bt.activeSkill || bt.activeTargets.length === 0) return;
    if (bt.phase !== 'windup' && bt.phase !== 'strike') return;
    const isHeal = bt.activeSkill.dmgType === 'heal';
    const col = isHeal ? '#7ef0b4' : (IKAI.CONST.ATTR_MAP[bt.activeUnit.attr] || IKAI.CONST.ATTR_MAP.none).color;

    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = col;
    ctx.globalAlpha = bt.phase === 'windup' ? 0.85 : 0.40;
    const sx = bt.activeUnit.x;
    const sy = bt.activeUnit.y - 24;
    for (let i = 0; i < bt.activeTargets.length; i++) {
      const t = bt.activeTargets[i];
      if (!t.alive || t === bt.activeUnit) continue;
      const ex = t.x;
      const ey = t.y - (t.isBoss ? 34 : 18);
      const midX = (sx + ex) * 0.5;
      const lift = Math.min(48, Math.abs(ex - sx) * 0.22 + 16);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(midX, Math.min(sy, ey) - lift, ex, ey);
      ctx.stroke();

      // Target reticle diamond
      ctx.setLineDash([]);
      ctx.fillStyle = '#fffdf5';
      ctx.fillRect((ex - 2) | 0, (ey - 2) | 0, 5, 5);
      ctx.strokeRect((ex - 4) | 0, (ey - 4) | 0, 9, 9);
      ctx.setLineDash([4, 3]);
    }
    ctx.restore();
  }

  // Top-of-stage HUD: Stage/WAVE tag + CTB 8-step Action Timeline + Prominent BOSS bar + Skill Banner
  function drawTopHud(bt) {
    const w = logicalW;
    ctx.save();

    // 1) Compact dark obsidian header bar
    ctx.fillStyle = 'rgba(11, 12, 17, 0.84)';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#4b381e';
    ctx.fillRect(0, 27, w, 1);

    // Stage & WAVE text (left)
    const st = bt.stage;
    if (st) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = '#f5e6bc';
      ctx.fillText(st.label, 8, 9);
      ctx.font = '500 9px ui-monospace, system-ui, sans-serif';
      ctx.fillStyle = bt.phase === 'idle' ? '#9aa5ba' : (IKAI.state.ui.autoLoop ? '#7ef0b4' : '#dbbd7e');
      const waveTxt = bt.phase === 'idle'
        ? st.area.shortName
        : `WAVE ${bt.waveIdx + 1}/${st.totalWaves}${IKAI.state.ui.autoLoop ? ' 周回' : ''}`;
      ctx.fillText(waveTxt, 8, 20);
    }

    // 2) CTB Action Order Timeline (next 8 turns, right side)
    if (IKAI.battle.isEngaged()) {
      const tl = IKAI.battle.getTimeline(8);
      const cell = 22;
      const gap = 2;
      const maxShow = Math.min(tl.length, Math.max(4, Math.floor((w - 110) / (cell + gap))));
      const totalW = maxShow * (cell + gap);
      const sx = w - totalW - 6;

      ctx.font = '500 8px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9aa5ba';
      ctx.fillText('行動順', sx - 4, 14);

      for (let i = 0; i < maxShow; i++) {
        const u = tl[i].unit;
        const cx = sx + i * (cell + gap);
        const cy = 3;
        const isFirst = i === 0;
        ctx.fillStyle = u.side === 'ally' ? '#1c2b36' : (u.isBoss ? '#3b1c20' : '#2e1d20');
        ctx.fillRect(cx, cy, cell, cell);
        ctx.strokeStyle = isFirst ? '#f5e6bc' : (u.side === 'ally' ? '#4f8db8' : '#b85058');
        ctx.lineWidth = isFirst ? 1.5 : 1;
        ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);

        const img = IKAI.assets.get(u.def.sprite);
        if (img) {
          ctx.imageSmoothingEnabled = false;
          const fw = u.def.frameW, fh = u.def.frameH;
          if (u.side === 'ally') {
            // Centered head-crop coordinates tuned for 48x48 foot & 64x48 bike silhouettes
            const crop = u.isBike ? { x: 18, y: 2, s: 24 } : { x: 12, y: 3, s: 24 };
            ctx.drawImage(img, crop.x, crop.y, crop.s, crop.s, cx + 2, cy + 2, cell - 4, cell - 4);
          } else {
            ctx.drawImage(img, 0, 0, fw, fh, cx + 2, cy + 2, cell - 4, cell - 4);
          }
        }
        // Bottom attribute accent pixel stripe
        ctx.fillStyle = (IKAI.CONST.ATTR_MAP[u.attr] || IKAI.CONST.ATTR_MAP.none).color;
        ctx.fillRect(cx + 1, cy + cell - 2, cell - 2, 2);
      }
    } else {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = '400 10px system-ui, sans-serif';
      ctx.fillStyle = '#b5b9c4';
      ctx.fillText('下の操作盤から出撃してください', w - 8, 14);
    }

    // 3) Dedicated Prominent BOSS Bar (always immediately unmistakable!)
    const boss = bt.enemies.find((e) => e.isBoss && e.alive);
    if (boss && IKAI.battle.isEngaged()) {
      const bw = Math.min(w - 24, 340);
      const bx = Math.floor((w - bw) / 2);
      const by = 32;
      ctx.fillStyle = 'rgba(15, 12, 18, 0.90)';
      ctx.fillRect(bx, by, bw, 32);
      ctx.strokeStyle = boss.broken ? '#e06a38' : '#b39052';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 31);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillStyle = '#ff9c7a';
      ctx.fillText('BOSS', bx + 6, by + 8);
      ctx.fillStyle = '#faf5e8';
      ctx.fillText(boss.name, bx + 40, by + 8);
      const bossTag = boss.charging
        ? `【${boss.charging.name} 構え中】`
        : (boss.broken ? '【BREAK ×1.60】' : (boss.phase2Triggered ? '【高密度】' : ''));
      if (bossTag) {
        ctx.fillStyle = boss.broken ? '#ffe070' : (boss.charging ? '#ffd666' : '#ff9978');
        ctx.fillText(bossTag, bx + 108, by + 8);
      }
      ctx.textAlign = 'right';
      ctx.font = '500 10px ui-monospace, sans-serif';
      ctx.fillStyle = '#ede8dc';
      ctx.fillText(`${boss.hp} / ${boss.maxHp}`, bx + bw - 6, by + 8);

      // Silky HP bar with trailing damage bar
      const gx = bx + 6, gw = bw - 12;
      ctx.fillStyle = '#07080c';
      ctx.fillRect(gx, by + 15, gw, 8);
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(gx + 1, by + 16, Math.round((gw - 2) * Math.max(0, boss.trailHp / boss.maxHp)), 6);
      ctx.fillStyle = '#c94048';
      ctx.fillRect(gx + 1, by + 16, Math.round((gw - 2) * Math.max(0, boss.dispHp / boss.maxHp)), 6);

      // BREAK toughness bar right below HP
      ctx.fillStyle = '#07080c';
      ctx.fillRect(gx, by + 24, gw, 5);
      if (boss.broken) {
        ctx.fillStyle = '#e06a38';
        ctx.fillRect(gx + 1, by + 25, gw - 2, 3);
      } else {
        ctx.fillStyle = '#e5c355';
        ctx.fillRect(gx + 1, by + 25, Math.round((gw - 2) * Math.max(0, boss.dispTough / boss.toughMax)), 3);
      }

      // Boss active status icons tucked neatly below bar
      const sIds = Object.keys(boss.statuses);
      if (sIds.length > 0) {
        for (let k = 0; k < Math.min(8, sIds.length); k++) {
          const sd = IKAI.CONST.STATUS_MAP[sIds[k]];
          if (!sd) continue;
          const ix = bx + k * 16;
          const iy = by + 35;
          ctx.fillStyle = 'rgba(11,12,17,0.86)';
          ctx.fillRect(ix, iy, 14, 14);
          IKAI.assets.drawIconCanvas(ctx, 'status', sd.iconIdx, ix + 1, iy + 1, 12);
          ctx.font = '600 8px ui-monospace, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#fffdf5';
          ctx.fillText(String(boss.statuses[sIds[k]].turns), ix + 14, iy + 13);
        }
      }
    }

    // 4) Action Skill Name Banner (drawn with Asset-Studio ui_banner.png!)
    if (bt.skillBanner && bt.phase !== 'cutin') {
      const bImg = IKAI.assets.get('ui_banner');
      const bw = Math.min(w - 20, 310);
      const bh = 28;
      const bx = Math.floor((w - bw) / 2);
      const by = boss ? 68 : 34;
      if (bImg) {
        ctx.imageSmoothingEnabled = false;
        // Crisp 3-slice render (left 10px, center stretched, right 10px)
        ctx.drawImage(bImg, 0, 0, 10, 20, bx, by, 12, bh);
        ctx.drawImage(bImg, 10, 0, 108, 20, bx + 12, by, bw - 24, bh);
        ctx.drawImage(bImg, 118, 0, 10, 20, bx + bw - 12, by, 12, bh);
      } else {
        ctx.fillStyle = 'rgba(20,22,30,0.92)';
        ctx.fillRect(bx, by, bw, bh);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = bt.skillBanner.tier === 3 ? '#ffe082' : '#f5e6bc';
      ctx.fillText(`${bt.skillBanner.actor}「${bt.skillBanner.skillName}」`, w * 0.5, by + 10);
      ctx.font = '400 9px system-ui, sans-serif';
      ctx.fillStyle = '#cfd4e0';
      ctx.fillText(bt.skillBanner.multLabel || '', w * 0.5, by + 21);
    }

    // 5) Moving-between-WAVEs subtle status ribbon
    if (bt.phase === 'moving') {
      ctx.fillStyle = 'rgba(11, 12, 17, 0.72)';
      ctx.fillRect(w * 0.5 - 64, 34, 128, 20);
      ctx.strokeStyle = '#7c6035';
      ctx.strokeRect(w * 0.5 - 63.5, 34.5, 127, 19);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '500 10px system-ui, sans-serif';
      ctx.fillStyle = '#dbbd7e';
      ctx.fillText(`WAVE ${bt.waveIdx + 1}/${bt.stage.totalWaves} へ移動中`, w * 0.5, 44);
    }

    // 6) BOSS Arrival Warning Band (unmistakable, ZERO flash/shake!)
    if (bt.bossBanner) {
      const cy = Math.floor(logicalH * 0.44);
      ctx.fillStyle = 'rgba(34, 14, 18, 0.90)';
      ctx.fillRect(0, cy - 26, w, 52);
      ctx.fillStyle = '#e06a38';
      ctx.fillRect(0, cy - 26, w, 2);
      ctx.fillRect(0, cy + 24, w, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px ui-monospace, system-ui, sans-serif';
      ctx.fillStyle = '#ff9c7a';
      ctx.fillText('WARNING — BOSS APPEARANCE', w * 0.5, cy - 11);
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillStyle = '#faf5e8';
      ctx.fillText(bt.bossBanner.name, w * 0.5, cy + 8);
    }

    // 7) Stage Clear / Defeat Banner
    if (bt.resultBanner) {
      const cy = Math.floor(logicalH * 0.44);
      ctx.fillStyle = bt.resultBanner.win ? 'rgba(20, 24, 30, 0.90)' : 'rgba(32, 15, 18, 0.90)';
      ctx.fillRect(0, cy - 26, w, 52);
      ctx.fillStyle = bt.resultBanner.win ? '#dbbd7e' : '#c9444c';
      ctx.fillRect(0, cy - 26, w, 2);
      ctx.fillRect(0, cy + 24, w, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 16px ui-monospace, system-ui, sans-serif';
      ctx.fillStyle = bt.resultBanner.win ? '#f5e6bc' : '#ffb0b5';
      ctx.fillText(bt.resultBanner.text, w * 0.5, cy - 8);
      ctx.font = '400 10px system-ui, sans-serif';
      ctx.fillStyle = '#ede8dc';
      ctx.fillText(bt.resultBanner.sub, w * 0.5, cy + 11);
    }

    ctx.restore();
  }

  // Non-interactive Showcase Preview when viewing Party / Equip / Codex while idle!
  function drawShowcasePreview(pv, clock) {
    const w = logicalW, h = logicalH;
    const bt = IKAI.battle.state;
    const areaBg = (bt.stage && bt.stage.area) ? bt.stage.area.bg : 'bg_area1';
    drawBackground(areaBg, bt.scrollX);
    // Subtle dark veil for crisp specimen inspection
    ctx.fillStyle = 'rgba(11, 12, 17, 0.52)';
    ctx.fillRect(0, 0, w, h);

    const cx = Math.floor(w * 0.5);
    const groundY = Math.floor(h * 0.66);

    if (pv.kind === 'char') {
      const def = IKAI.CHAR_MAP[pv.id];
      if (!def) return;
      const img = IKAI.assets.get(def.sprite);
      // Pedestal ring
      ctx.fillStyle = 'rgba(7,8,12,0.55)';
      ctx.beginPath(); ctx.ellipse(cx, groundY + 4, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = (IKAI.CONST.ATTR_MAP[def.attr] || IKAI.CONST.ATTR_MAP.none).color;
      ctx.lineWidth = 2; ctx.stroke();
      if (img) {
        const fi = Math.floor(clock * 4.5) % 4;
        const sc = 2;
        const dw = def.frameW * sc, dh = def.frameH * sc;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, fi * def.frameW, 0, def.frameW, def.frameH, (cx - dw / 2) | 0, (groundY - dh + 6) | 0, dw, dh);
      }
      ctx.textAlign = 'center';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillStyle = '#f5e6bc';
      ctx.fillText(def.name, cx, 24);
      ctx.font = '400 10px system-ui, sans-serif';
      ctx.fillStyle = '#cfd4e0';
      const a = IKAI.CONST.ATTR_MAP[def.attr].name;
      const r = IKAI.CONST.RACE_MAP[def.race].name;
      const c = IKAI.CONST.CLASS_MAP[def.cls].name;
      ctx.fillText(`${a}属性 ／ ${r} ／ ${c}${def.isBike ? ' ／ バイク騎乗' : ''}`, cx, 40);
    } else if (pv.kind === 'enemy') {
      const def = IKAI.ENEMY_MAP[pv.id];
      if (!def) return;
      const img = IKAI.assets.get(def.sprite);
      const isBoss = def.tier === 'boss';
      ctx.fillStyle = 'rgba(7,8,12,0.55)';
      ctx.beginPath(); ctx.ellipse(cx, groundY + 6, isBoss ? 68 : 34, isBoss ? 12 : 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isBoss ? '#e06a38' : IKAI.CONST.ATTR_MAP[def.attr].color;
      ctx.lineWidth = 2; ctx.stroke();
      if (img) {
        const fi = Math.floor(clock * (isBoss ? 4 : 5)) % 4;
        const sc = isBoss ? 1.6 : 2;
        const dw = Math.round(def.frameW * sc), dh = Math.round(def.frameH * sc);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, fi * def.frameW, 0, def.frameW, def.frameH, (cx - dw / 2) | 0, (groundY - dh + 8) | 0, dw, dh);
      }
      ctx.textAlign = 'center';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillStyle = isBoss ? '#ffae8c' : '#f5e6bc';
      ctx.fillText(`${isBoss ? 'BOSS ' : ''}${def.name}`, cx, 24);
      ctx.font = '400 10px system-ui, sans-serif';
      ctx.fillStyle = '#cfd4e0';
      ctx.fillText(`${IKAI.CONST.ATTR_MAP[def.attr].name}属性 ／ ${IKAI.CONST.RACE_MAP[def.race].name} ／ ${IKAI.CONST.CLASS_MAP[def.cls].name}`, cx, 40);
    } else if (pv.kind === 'equip') {
      const def = IKAI.EQUIP_MAP[pv.id];
      if (!def) return;
      const sl = IKAI.CONST.SLOT_MAP[def.slot];
      const set = IKAI.SET_MAP[def.setId];
      ctx.fillStyle = 'rgba(20,22,30,0.88)';
      ctx.fillRect(cx - 32, Math.floor(h * 0.24), 64, 64);
      ctx.strokeStyle = '#dbbd7e'; ctx.lineWidth = 2;
      ctx.strokeRect(cx - 32, Math.floor(h * 0.24), 64, 64);
      IKAI.assets.drawIconCanvas(ctx, sl.iconSheet, sl.iconIdx, cx - 24, Math.floor(h * 0.24) + 8, 48);
      ctx.textAlign = 'center';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillStyle = '#f5e6bc';
      ctx.fillText(def.name, cx, 24);
      ctx.font = '400 10px system-ui, sans-serif';
      ctx.fillStyle = '#cfd4e0';
      ctx.fillText(`${set ? set.name : ''}シリーズ ／ ${sl.name} ／ 入手：${def.dropArea}`, cx, Math.floor(h * 0.24) + 82);
    }
  }

  function render() {
    if (!ctx) return;
    const bt = IKAI.battle.state;
    const ui = IKAI.state.ui;

    // Show specimen showcase on top half ONLY when idle, NOT playing a Codex Skill-3 preview!
    if (!IKAI.battle.isEngaged() && !bt.previewAnim && ui.tab !== 'battle' && ui.preview) {
      drawShowcasePreview(ui.preview, bt.animClock);
      return;
    }

    const bgKey = (bt.stage && bt.stage.area) ? bt.stage.area.bg : 'bg_area1';
    drawBackground(bgKey, bt.scrollX);
    IKAI.vfx.drawEnv(ctx);

    // Depth-sort units by ground Y so overlapping characters look completely natural!
    const all = bt.previewAnim
      ? [...bt.previewAnim.allies, ...bt.previewAnim.enemies].sort((a, b) => a.y - b.y)
      : [...bt.allies, ...bt.enemies].sort((a, b) => a.y - b.y);
    const targetSet = new Set(bt.activeTargets);
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      drawUnit(u, bt.activeUnit === u && IKAI.battle.isEngaged(), targetSet.has(u) && (bt.phase === 'windup' || bt.phase === 'strike'), bt.animClock);
    }

    drawTargetLines(bt);
    IKAI.vfx.drawForeground(ctx);
    if (!bt.previewAnim) {
      drawTopHud(bt);
    } else {
      ctx.save();
      ctx.fillStyle = 'rgba(11, 12, 17, 0.82)';
      ctx.fillRect(0, 0, logicalW, 24);
      ctx.fillStyle = '#7c6035';
      ctx.fillRect(0, 23, logicalW, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '500 10px system-ui, sans-serif';
      ctx.fillStyle = '#f5e6bc';
      ctx.fillText(bt.previewAnim.label, logicalW * 0.5, 12);
      ctx.restore();
    }
    IKAI.vfx.drawCutin(ctx, logicalW, logicalH);
  }

  IKAI.renderer = Object.freeze({
    init,
    resize,
    getSize,
    render,
  });
})();
