/* 異界超越 — 60fps Uniform-Scale Pixel-Art Canvas 2D Battle Renderer
 * STRICT 1:1 aspect ratio (ZERO vertical stretch!), ZERO screen shake, ZERO shadowBlur, ZERO ctx.filter!
 * Unit foot HUD shows ONLY silky HP bar (+shield/white trail) & silky gauge (AV for allies, BREAK for foes).
 * Status icons are rendered strictly text-free (status_icons.png 16x16) and integrated into live status console.
 * Pixel bitmap font (drawPixelText) reserved strictly for damage / CRIT / BREAK / HEAL numbers! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var C = IKAI.CONST;
  var U = IKAI.UTIL;

  var LOG_W = 380;
  var logH = 268;

  var bgCanvas, fgCanvas, bgCtx, fgCtx;
  var viewW = 380, viewH = 268, dpr = 1;
  var rafId = 0, lastTs = 0, ecoAcc = 0;
  var UI_FONT = '"BIZ UDGothic", "Hiragino Sans", "Meiryo UI", sans-serif';

  // Offscreen tiny buffer for crisp solid-color hit-flash mask (zero ctx.filter!)
  var flashCvs = null, flashCtx = null;
  function getFlashBuf(w, h) {
    if (!flashCvs) {
      flashCvs = document.createElement('canvas');
      flashCtx = flashCvs.getContext('2d');
    }
    if (flashCvs.width < w) flashCvs.width = w;
    if (flashCvs.height < h) flashCvs.height = h;
    return flashCtx;
  }

  function init() {
    bgCanvas = document.getElementById('canvas-bg');
    fgCanvas = document.getElementById('canvas-fg');
    if (!bgCanvas || !fgCanvas) return;
    bgCtx = bgCanvas.getContext('2d', { alpha: false });
    fgCtx = fgCanvas.getContext('2d', { alpha: true });
    resize();
    root.addEventListener('resize', resize, { passive: true });
    if (root.visualViewport) root.visualViewport.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop();
      else startLoop();
    });
    startLoop();
  }

  function resize() {
    if (!bgCanvas || !fgCanvas) return;
    var rect = bgCanvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    dpr = Math.min(IKAI.CONFIG.DPR_CAP, root.devicePixelRatio || 1);
    viewW = Math.round(rect.width);
    viewH = Math.round(rect.height);
    // Strict uniform scale: derive logical height from actual aspect ratio -> ZERO vertical stretching!
    logH = Math.max(220, Math.round(LOG_W * (viewH / Math.max(1, viewW))));
    bgCanvas.width = Math.round(viewW * dpr);
    bgCanvas.height = Math.round(viewH * dpr);
    fgCanvas.width = Math.round(viewW * dpr);
    fgCanvas.height = Math.round(viewH * dpr);
    if (IKAI.ENGINE && IKAI.ENGINE.setStageHeight) IKAI.ENGINE.setStageHeight(logH);
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    rafId = root.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      root.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function tick(ts) {
    rafId = root.requestAnimationFrame(tick);
    var dt = Math.min(0.08, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    var st = IKAI.STATE.get();
    var isEco = st && st.settings && st.settings.smoothMode === 'eco';
    if (isEco) {
      ecoAcc += dt;
      if (ecoAcc < 0.032) return;
      dt = ecoAcc;
      ecoAcc = 0;
    }
    IKAI.ENGINE.step(dt);
    drawFrame(ts);
  }

  // Helper: draw 9-slice crisp panel directly from ui_panels.png (192x48 = 4 panels of 48x48)
  function drawNinePanel(ctx, colIdx, x, y, w, h, alpha) {
    var img = IKAI.ASSETS.images.ui_panels;
    if (!img) {
      ctx.fillStyle = 'rgba(13, 18, 30, 0.90)';
      ctx.fillRect(x, y, w, h);
      return;
    }
    var sx = colIdx * 48, sy = 0, c = 8;
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
    var ix = x + c, iy = y + c, iw = Math.max(0, w - c * 2), ih = Math.max(0, h - c * 2);
    ctx.drawImage(img, sx, sy, c, c, x, y, c, c);
    ctx.drawImage(img, sx + 48 - c, sy, c, c, x + w - c, y, c, c);
    ctx.drawImage(img, sx, sy + 48 - c, c, c, x, y + h - c, c, c);
    ctx.drawImage(img, sx + 48 - c, sy + 48 - c, c, c, x + w - c, y + h - c, c, c);
    if (iw > 0) {
      ctx.drawImage(img, sx + c, sy, 48 - c * 2, c, ix, y, iw, c);
      ctx.drawImage(img, sx + c, sy + 48 - c, 48 - c * 2, c, ix, y + h - c, iw, c);
    }
    if (ih > 0) {
      ctx.drawImage(img, sx, sy + c, c, 48 - c * 2, x, iy, c, ih);
      ctx.drawImage(img, sx + 48 - c, sy + c, c, 48 - c * 2, x + w - c, iy, c, ih);
    }
    if (iw > 0 && ih > 0) {
      ctx.drawImage(img, sx + c, sy + c, 48 - c * 2, 48 - c * 2, ix, iy, iw, ih);
    }
    ctx.restore();
  }

  // Helper: draw glossy bar fill strip from ui_gauges.png (160x64: green y=16, red y=26, gold y=36, blue y=46, white y=56)
  function drawGaugeFill(ctx, rowY, x, y, w, h, fallbackColor) {
    if (w <= 0) return;
    var gImg = IKAI.ASSETS.images.ui_gauges;
    if (gImg) {
      ctx.drawImage(gImg, 4, rowY, 152, 8, x, y, w, h);
    } else {
      ctx.fillStyle = fallbackColor;
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawFrame(ts) {
    if (!bgCtx || !fgCtx) return;
    var b = IKAI.ENGINE.battle;
    if (!b.stage) return;

    var scale = viewW / LOG_W; // Uniform X and Y scale!
    var stCfg = IKAI.STATE.get();
    var isEcoMode = Boolean(stCfg && stCfg.settings && stCfg.settings.smoothMode === 'eco');

    // 1. Background parallax canvas (opaque, crisp pixels, uniform scale)
    bgCtx.save();
    bgCtx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    bgCtx.imageSmoothingEnabled = false;
    IKAI.BG.render(bgCtx, LOG_W, logH, b.stage.theme, b.scrollX);
    if (IKAI.BG.renderAmbient) IKAI.BG.renderAmbient(bgCtx, LOG_W, logH, b.stage.theme, ts, isEcoMode);
    bgCtx.restore();

    // 2. Foreground battle & HUD canvas
    fgCtx.setTransform(1, 0, 0, 1, 0, 0);
    fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
    fgCtx.save();
    fgCtx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    fgCtx.imageSmoothingEnabled = false;

    var isIdle = (b.phase === 'march_idle');

    // Grounded aiming arc behind sprites during action
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawTargetingLines(fgCtx, b.activeUnit, b.activeSkill, b.activeTargets, ts);
    }

    // Depth-sorted unit sprites (by Y position for clean 2.5D overlap)
    var units = b.allies.concat(b.foes).slice().sort(function (a, b2) { return a.y - b2.y; });
    for (var i = 0; i < units.length; i++) {
      if (units[i].alive) drawUnit(fgCtx, units[i], b.activeUnit === units[i], ts);
    }

    // Active target reticles over sprites
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawReticles(fgCtx, b.activeSkill, b.activeTargets, ts);
    }

    // Directional 2-tone slash smears (no screen shake impact polish!)
    for (var sm = 0; sm < b.smears.length; sm++) {
      var s = b.smears[sm];
      var sr = s.t / s.dur;
      fgCtx.save();
      fgCtx.translate(s.x, s.y);
      fgCtx.rotate(s.angle);
      fgCtx.globalAlpha = Math.max(0, 1 - sr);
      var hl = s.len * (0.65 + sr * 0.55);
      var th = Math.max(1, (1 - sr) * 5.5);
      fgCtx.fillStyle = s.colB;
      fgCtx.beginPath();
      fgCtx.moveTo(-hl, 0);
      fgCtx.quadraticCurveTo(0, -th * 1.4, hl, 0);
      fgCtx.quadraticCurveTo(0, th * 0.5, -hl, 0);
      fgCtx.fill();
      fgCtx.fillStyle = s.colA;
      fgCtx.beginPath();
      fgCtx.moveTo(-hl * 0.82, 0);
      fgCtx.quadraticCurveTo(0, -th * 0.65, hl * 0.82, 0);
      fgCtx.quadraticCurveTo(0, th * 0.2, -hl * 0.82, 0);
      fgCtx.fill();
      fgCtx.restore();
    }

    // Expanding impact rings (CRIT / Ult / BREAK / Phase shift)
    for (var rg = 0; rg < b.rings.length; rg++) {
      var rObj = b.rings[rg];
      var rr = rObj.t / rObj.dur;
      var rad = rObj.r0 + (rObj.r1 - rObj.r0) * (1 - Math.pow(1 - rr, 2));
      fgCtx.save();
      fgCtx.globalAlpha = Math.max(0, (1 - rr) * 0.85);
      fgCtx.strokeStyle = rObj.color;
      fgCtx.lineWidth = Math.max(0.8, rObj.width * (1 - rr * 0.65));
      fgCtx.beginPath();
      fgCtx.ellipse(rObj.x, rObj.y, rad, rad * 0.72, 0, 0, Math.PI * 2);
      fgCtx.stroke();
      fgCtx.restore();
    }

    // Particles (bike exhaust sparks, hit sparks, BREAK shards)
    for (var p = 0; p < b.particles.length; p++) {
      var pr = b.particles[p];
      fgCtx.globalAlpha = Math.max(0, pr.life / pr.maxLife);
      fgCtx.fillStyle = pr.color;
      fgCtx.fillRect(Math.round(pr.x), Math.round(pr.y), pr.size, pr.size);
    }
    fgCtx.globalAlpha = 1;

    // Minimalist non-overlapping foot HUDs during active battle: ONLY silky HP bar + silky gauge!
    if (!isIdle) {
      for (var j = 0; j < units.length; j++) {
        if (units[j].alive) drawUnitHud(fgCtx, units[j]);
      }
    }

    // Combat VFX sprites (vfx_combat.png 40x40 x 5F)
    var vfxImg = IKAI.ASSETS.images.vfx_combat;
    if (vfxImg) {
      for (var v = 0; v < b.vfx.length; v++) {
        var vf = b.vfx[v];
        var fi = Math.min(4, Math.floor((vf.t / vf.dur) * 5));
        var dsz = Math.round(40 * vf.scale);
        fgCtx.drawImage(vfxImg, fi * 40, vf.row * 40, 40, 40, Math.round(vf.x - dsz / 2), Math.round(vf.y - dsz / 2), dsz, dsz);
      }
    }

    // Floating pixel bitmap numbers (ONLY damage / CRIT / WEAK / RESIST / BREAK / HEAL use drawPixelText!)
    for (var k = 0; k < b.popups.length; k++) {
      var pp = b.popups[k];
      fgCtx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 2.2);
      U.drawPixelText(fgCtx, pp.text, pp.x, pp.y, pp.scale, pp.color, '#0a0c14', 'center');
    }
    fgCtx.globalAlpha = 1;

    // Top HUD overlays
    if (isIdle) {
      drawIdleMarchRibbon(fgCtx);
    } else {
      drawTurnOrderBar(fgCtx, b);
      drawWaveAndScore(fgCtx, b);

      // Show BOSS grand bar only once BOSS starts entering visible stage (avoids abrupt 1-frame pop-in!)
      var boss = (b.foes.length === 1 && b.foes[0].isBoss && b.foes[0].alive) ? b.foes[0] : null;
      if (boss && boss.x < LOG_W + 45) {
        var fadeA = Math.max(0, Math.min(1, (LOG_W + 45 - boss.x) / 60));
        drawBossBar(fgCtx, boss, b, fadeA);
      }

      if (b.actionBanner) {
        drawActionBanner(fgCtx, b.actionBanner, Boolean(boss));
      } else if (b.moving && (b.phase === 'walk' || b.phase === 'wave_clear')) {
        var my = (boss && boss.x < LOG_W + 45) ? 72 : 38;
        drawMarchPill(fgCtx, boss ? '▶ BOSS と接敵中' : '▶ 次の戦場へ移動中', my);
      }
    }

    fgCtx.restore();
  }

  function drawIdleMarchRibbon(ctx) {
    var w = 186, h = 22, x = Math.round((LOG_W - w) / 2), y = 10;
    drawNinePanel(ctx, 1, x, y, w, h, 0.86);
    ctx.strokeStyle = '#c99d44';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = '#f5dc8f';
    ctx.font = 'bold 10px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ 街道を行軍中  |  出撃先を選択', LOG_W / 2, y + h / 2 + 0.5);
  }

  function drawMarchPill(ctx, text, y) {
    var w = 128, h = 18, x = Math.round((LOG_W - w) / 2);
    ctx.fillStyle = 'rgba(11, 16, 28, 0.84)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d6aa52';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = '#ffe89e';
    ctx.font = 'bold 9.5px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, LOG_W / 2, y + h / 2 + 0.5);
  }

  function drawUnit(ctx, u, isActive, ts) {
    var x = Math.round(u.x + u.lunge + u.knockX);
    var y = Math.round(u.y);

    // Select sprite frame
    var frame = 0;
    if (u.kind === 'hero') {
      if (u.anim === 'walk') frame = 4 + (Math.floor(u.animT) % 4);
      else if (u.anim === 'atk') frame = (Math.floor(u.animT * 1.4) % 2 === 0) ? 8 : 9;
      else frame = Math.floor(u.animT * 0.8) % 4;
    } else if (u.kind === 'boss') {
      frame = u.anim === 'atk' ? 2 : (Math.floor(u.animT * 0.65) % 4);
    } else {
      frame = u.anim === 'atk' ? 5 : (Math.floor(u.animT * 0.8) % 4);
    }

    var rect = IKAI.ASSETS.getSpriteRect(u.kind, u.id, frame);
    if (!rect || !rect.img) return;
    // Use exact opaque pixel bounds of base pose so shadows, bars, barriers & reticles align dead-center!
    var bnd = IKAI.ASSETS.getSpriteBounds(u.kind, u.id, 0);

    // True dignified scale ratios: heroes 1.0, bike 1.0, regular foes 1.0, normal/event BOSS 1.28, major BOSS 1.35!
    var baseScale = u.kind === 'boss' ? (rect.sw >= 96 ? 1.35 : 1.28) : 1.0;
    var sc = baseScale * (1 + u.scalePop);
    var dw = Math.round(rect.sw * sc);
    var dh = Math.round(rect.sh * sc);
    var flip = (u.kind === 'hero' && u.side === 'foe');

    // Horizontal & vertical centering offset derived from exact opaque content box
    var contentCenterX = bnd.x + bnd.w * 0.5;
    var contentBottomY = bnd.y + bnd.h;
    var drawOffX = -Math.round(contentCenterX * sc);
    var drawOffY = -Math.round(contentBottomY * sc);
    var visW = Math.round(bnd.w * baseScale);
    var visH = Math.round(bnd.h * baseScale);

    // Ground contact shadow centered right under opaque feet
    var shRx = Math.max(11, Math.round(visW * (u.isBoss ? 0.44 : 0.46)));
    var shRy = u.isBoss ? 8 : 4.5;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.54)';
    ctx.beginPath();
    ctx.ellipse(x, y, shRx, shRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active-turn halo ring
    if (isActive) {
      var pulse = 1 + Math.sin(ts * 0.014) * 0.07;
      ctx.strokeStyle = u.side === 'ally' ? '#ffe078' : '#ff7b6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, (shRx + 4) * pulse, (shRy + 2) * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(x, y);
    if (u.tilt) ctx.rotate(u.tilt);
    if (flip) ctx.scale(-1, 1);
    if (u.broken) ctx.globalAlpha = 0.84 + Math.sin(ts * 0.018) * 0.12;
    ctx.drawImage(rect.img, rect.sx, rect.sy, rect.sw, rect.sh, drawOffX, drawOffY, dw, dh);

    // Crisp solid hit-flash silhouette overlay (zero ctx.filter, zero full-screen flash!)
    if (u.flashT > 0) {
      try {
        var fc = getFlashBuf(rect.sw, rect.sh);
        fc.globalCompositeOperation = 'source-over';
        fc.clearRect(0, 0, rect.sw, rect.sh);
        fc.imageSmoothingEnabled = false;
        fc.drawImage(rect.img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, rect.sw, rect.sh);
        fc.globalCompositeOperation = 'source-in';
        fc.fillStyle = u.flashCol || '#fff8e0';
        fc.fillRect(0, 0, rect.sw, rect.sh);
        ctx.globalAlpha = Math.min(0.82, u.flashT * 11);
        ctx.drawImage(flashCvs, 0, 0, rect.sw, rect.sh, drawOffX, drawOffY, dw, dh);
      } catch (e) {}
    }
    ctx.restore();

    // Soft barrier ring tightly fitted around actual content dimensions (no giant oversized oval on bike!)
    if (u.shieldBar > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 232, 255, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, y - Math.round(visH * 0.5), Math.round(visW * 0.54) + 2, Math.round(visH * 0.52) + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTargetingLines(ctx, actor, skill, targets, ts) {
    var col = skill.dmgType === 'heal' ? '#6ef2a8'
      : skill.dmgType === 'buff' ? '#ffe078'
      : (C.EL_MAP[actor.el] ? C.EL_MAP[actor.el].color : '#ffe078');
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -(ts * 0.045);
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t.alive || t === actor) continue;
      ctx.beginPath();
      ctx.moveTo(Math.round(actor.x), Math.round(actor.y - (actor.isBoss ? 36 : 18)));
      var mx = (actor.x + t.x) * 0.5;
      var my = Math.min(actor.y, t.y) - (t.isBoss ? 64 : 44);
      ctx.quadraticCurveTo(mx, my, Math.round(t.x), Math.round(t.y - (t.isBoss ? 38 : 18)));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawReticles(ctx, skill, targets, ts) {
    var col = skill.dmgType === 'heal' ? '#7ef5ad' : skill.dmgType === 'buff' ? '#ffe57f' : '#ff6b57';
    var r = 10 + Math.sin(ts * 0.024) * 2;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t.alive) continue;
      var cx = Math.round(t.x);
      var cy = Math.round(t.y - (t.isBoss ? 40 : 18));
      var rr = t.isBoss ? r + 12 : r;
      ctx.beginPath();
      ctx.moveTo(cx - rr, cy - 4); ctx.lineTo(cx - rr, cy - rr); ctx.lineTo(cx - 4, cy - rr);
      ctx.moveTo(cx + 4, cy - rr); ctx.lineTo(cx + rr, cy - rr); ctx.lineTo(cx + rr, cy - 4);
      ctx.moveTo(cx - rr, cy + 4); ctx.lineTo(cx - rr, cy + rr); ctx.lineTo(cx - 4, cy + rr);
      ctx.moveTo(cx + 4, cy + rr); ctx.lineTo(cx + rr, cy + rr); ctx.lineTo(cx + rr, cy + 4);
      ctx.stroke();
    }
  }

  // Strictly ONLY silky HP bar (+shield/trail) and silky secondary gauge (AV for allies, BREAK for foes)!
  // Zero overlapping status text or CT dots on upper-stage sprites — all details live in real-time status view!
  function drawUnitHud(ctx, u) {
    if (u.isBoss) return; // BOSS uses the crisp dedicated top grand bar (plus silky AV + BREAK)
    var w = u.isBike ? 44 : 36;
    var hpH = 5;
    var subH = 3;
    var x = Math.round(u.x - w / 2);
    var y = Math.round(u.y + 4);
    var hpR = Math.max(0, Math.min(1, u.dispHp / Math.max(1, u.maxHp)));
    var trR = Math.max(hpR, Math.min(1, u.trailHp / Math.max(1, u.maxHp)));

    // Outer unified crisp dark frame containing HP bar + 1px divider + silky gauge
    ctx.fillStyle = '#080b12';
    ctx.fillRect(x - 1, y - 1, w + 2, hpH + subH + 3);
    ctx.fillStyle = '#1b2233';
    ctx.fillRect(x, y, w, hpH);

    // Delayed white damage trail
    if (trR > hpR) {
      drawGaugeFill(ctx, 56, x, y, Math.round(w * trR), hpH, '#f5ebd6');
    }
    // Silky HP fill using ui_gauges.png!
    var hpRow = u.side === 'ally' ? (hpR > 0.35 ? 16 : 36) : 26;
    drawGaugeFill(ctx, hpRow, x, y, Math.round(w * hpR), hpH, u.side === 'ally' ? '#42cc7a' : '#e05348');

    // Shield stripe along top edge of HP bar
    if (u.shieldBar > 0) {
      var shR = Math.min(1, u.shieldBar / Math.max(1, u.maxHp));
      ctx.fillStyle = '#7cecff';
      ctx.fillRect(x, y, Math.max(2, Math.round(w * shR)), 2);
    }

    // Secondary silky gauge right beneath 1px divider
    var sy = y + hpH + 1;
    ctx.fillStyle = '#141a29';
    ctx.fillRect(x, sy, w, subH);
    if (u.side === 'ally') {
      // Silky Action Value (AV) turn-charge gauge (fills left->right to gold when ready!)
      var avR = Math.max(0, Math.min(1, u.dispAvRatio || 0));
      drawGaugeFill(ctx, avR >= 0.98 ? 36 : 46, x, sy, Math.round(w * avR), subH, avR >= 0.98 ? '#ffe066' : '#4db4f0');
    } else if (u.maxBreak > 0) {
      // Silky BREAK shield gauge for enemies
      var brR = u.broken ? 1 : Math.max(0, Math.min(1, u.dispBreak / u.maxBreak));
      drawGaugeFill(ctx, 36, x, sy, Math.round(w * brR), subH, u.broken ? '#ffe04d' : '#d6993a');
    }
  }

  // Redesigned AV Turn Order Timeline: active actor emphasized, exact bbox aspect-true portraits, element icon, clean AV num!
  function drawTurnOrderBar(ctx, b) {
    var order = IKAI.ENGINE.getTurnOrder(6);
    if (!order.length) return;
    var barX = 6, barY = 5, barW = 248, barH = 28;
    drawNinePanel(ctx, 1, barX, barY, barW, barH, 0.90);
    ctx.strokeStyle = '#c99d44';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);

    ctx.fillStyle = '#f2d37e';
    ctx.font = 'bold 8.5px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('行動', barX + 14, barY + 10);
    ctx.fillText('順', barX + 14, barY + 20);

    var curX = barX + 27;
    var icoImg = IKAI.ASSETS.images.ui_icons;
    for (var i = 0; i < order.length; i++) {
      var u = order[i];
      var isFirst = (i === 0);
      var cw = isFirst ? 36 : 31;
      var ch = isFirst ? 24 : 21;
      var by = barY + Math.round((barH - ch) / 2);

      // Slot background & crisp faction border
      ctx.fillStyle = u.side === 'ally'
        ? (isFirst ? '#264f94' : '#182742')
        : (isFirst ? '#7a252a' : '#361922');
      ctx.fillRect(curX, by, cw, ch);
      ctx.strokeStyle = isFirst ? '#ffe680' : (u.side === 'ally' ? '#669ee3' : '#db6358');
      ctx.lineWidth = isFirst ? 1.5 : 1;
      ctx.strokeRect(curX + 0.5, by + 0.5, cw - 1, ch - 1);

      // Exact opaque bbox portrait cropped upper-body/full cleanly with 1:1 aspect ratio!
      var rect = IKAI.ASSETS.getSpriteRect(u.kind, u.id, 0);
      if (rect && rect.img) {
        var bnd = IKAI.ASSETS.getSpriteBounds(u.kind, u.id, 0);
        // Frame upper 75% for tall humanoids, full silhouette for wide bike/boss/slime
        var srcX = rect.sx + bnd.x;
        var srcY = rect.sy + bnd.y;
        var srcW = bnd.w;
        var srcH = (u.kind === 'hero' && !u.isBike) ? Math.min(bnd.h, Math.round(bnd.h * 0.72)) : bnd.h;
        var pad = 2;
        var availW = cw - pad * 2;
        var availH = ch - pad * 2;
        var psc = Math.min(availW / srcW, availH / srcH);
        var pdw = Math.max(1, Math.round(srcW * psc));
        var pdh = Math.max(1, Math.round(srcH * psc));
        var pdx = curX + Math.round((cw - pdw) / 2);
        var pdy = by + Math.round((ch - pdh) / 2);
        ctx.drawImage(rect.img, srcX, srcY, srcW, srcH, pdx, pdy, pdw, pdh);
      }

      // Crisp tiny attribute icon top-left from ui_icons.png
      var elDef = C.EL_MAP[u.el];
      if (icoImg && elDef) {
        ctx.drawImage(icoImg, elDef.ico[0] * 16, elDef.ico[1] * 16, 16, 16, curX + 1, by + 1, 8, 8);
      }

      // High-contrast remaining AV pill on bottom-right with dark solid backing
      var avNum = isFirst ? 'NOW' : String(Math.max(1, Math.round(u.av)));
      var pillW = isFirst ? 21 : (avNum.length >= 3 ? 17 : 13);
      var pillX = curX + cw - pillW - 1;
      var pillY = by + ch - 9;
      ctx.fillStyle = isFirst ? 'rgba(32, 22, 6, 0.94)' : 'rgba(6, 10, 18, 0.92)';
      ctx.fillRect(pillX, pillY, pillW, 8);
      ctx.strokeStyle = isFirst ? 'rgba(255, 224, 102, 0.65)' : 'rgba(124, 141, 168, 0.45)';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(pillX + 0.3, pillY + 0.3, pillW - 0.6, 7.4);
      ctx.font = 'bold 6.5px ' + UI_FONT;
      ctx.fillStyle = isFirst ? '#ffe97d' : '#eef4ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(avNum, pillX + pillW / 2, pillY + 4.3);

      curX += cw + (isFirst ? 5 : 4);
    }
  }

  // Clean readable WAVE / SCORE / TEAM indicator (NO forced dot-font!)
  function drawWaveAndScore(ctx, b) {
    var rx = LOG_W - 6, y = 5, h = 28;
    if (b.mode === 'assault') {
      var w = 114, x = rx - w;
      drawNinePanel(ctx, 0, x, y, w, h, 0.92);
      ctx.font = 'bold 8px ' + UI_FONT;
      ctx.fillStyle = '#c6d2e6';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('部隊 ' + (b.assaultTeamIdx + 1) + '/' + Math.max(1, b.assaultTeams.length), x + 7, y + 4);
      ctx.font = 'bold 10.5px ' + UI_FONT;
      ctx.fillStyle = '#ffe066';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(U.fmtNum(b.assaultScore) + ' pt', rx - 7, y + h - 4);
    } else {
      var w2 = 96, x2 = rx - w2;
      var isBossWave = Boolean(b.foes.length === 1 && b.foes[0].isBoss && b.foes[0].alive);
      drawNinePanel(ctx, isBossWave ? 3 : 1, x2, y, w2, h, 0.92);
      ctx.font = 'bold 11px ' + UI_FONT;
      ctx.fillStyle = isBossWave ? '#ffd8a8' : '#fff0c2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var lbl = b.mode === 'arena' ? '闘技場' : (b.mode === 'tower' ? (b.stage.floor + 'F') : ('WAVE ' + (b.waveIdx + 1) + ' / ' + b.totalWaves));
      ctx.fillText(lbl, x2 + w2 / 2, y + h / 2 + 0.5);
    }
  }

  // Upgraded BOSS Grand Bar: generous inner padding inside 9-slice frame, crisp HP + independent BREAK bar + silky AV + text-free status icons!
  function drawBossBar(ctx, boss, b, alpha) {
    var x = 10, y = 37, w = LOG_W - 20, h = 34;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    drawNinePanel(ctx, 3, x, y, w, h, 0.94);

    // Element icon (well clear of left frame corners)
    var icoImg = IKAI.ASSETS.images.ui_icons;
    var elDef = C.EL_MAP[boss.el];
    var padX = 11;
    var tx = x + padX;
    if (icoImg && elDef) {
      ctx.drawImage(icoImg, elDef.ico[0] * 16, elDef.ico[1] * 16, 16, 16, tx, y + 5, 11, 11);
      tx += 14;
    }

    // BOSS label + Name + Phase
    var phStr = boss.bossPhases > 1 ? (' [' + boss.curPhase + '/' + boss.bossPhases + ']') : '';
    ctx.font = 'bold 9.2px ' + UI_FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9cc';
    ctx.fillText('BOSS ' + boss.name + phStr, tx, y + 10.5);

    // Right side: Ult warning + CC DR (well clear of right frame corners!)
    var drLabels = ['妨害100%', '妨害50%', '妨害25%', '妨害耐性'];
    var ultReady = boss.skills.length >= 3 && boss.cds[2] <= 0 && !boss.hasStatus('silence') && !boss.broken;
    ctx.font = 'bold 7.6px ' + UI_FONT;
    ctx.textAlign = 'right';
    ctx.fillStyle = ultReady ? '#ffd959' : (boss.ccDrStage >= 3 ? '#ff9885' : '#9ee8ff');
    ctx.fillText((ultReady ? '▲強撃 ' : '') + drLabels[Math.min(3, boss.ccDrStage)], x + w - padX, y + 10.5);

    // HP Bar (8px) + silky AV strip (2px) underneath, nicely inset from right BREAK bar
    var bx = x + padX, by = y + 18, sw = 70, gap = 8, bw = w - padX * 2 - sw - gap, bh = 8;
    ctx.fillStyle = '#080b12';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 5);
    ctx.fillStyle = '#1f1621';
    ctx.fillRect(bx, by, bw, bh);
    if (b.mode === 'assault') {
      ctx.fillStyle = '#9a44c4';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#f5ddff';
      ctx.font = 'bold 7px ' + UI_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('総力試練', bx + bw / 2, by + bh / 2 + 0.5);
    } else {
      var r = Math.max(0, Math.min(1, boss.dispHp / Math.max(1, boss.maxHp)));
      var tr = Math.max(r, Math.min(1, boss.trailHp / Math.max(1, boss.maxHp)));
      if (tr > r) drawGaugeFill(ctx, 56, bx, by, Math.round(bw * tr), bh, '#f5e6d0');
      drawGaugeFill(ctx, 26, bx, by, Math.round(bw * r), bh, '#e04238');
      if (boss.shieldBar > 0) {
        var shr = Math.min(1, boss.shieldBar / Math.max(1, boss.maxHp));
        ctx.fillStyle = '#7cecff';
        ctx.fillRect(bx, by, Math.max(2, Math.round(bw * shr)), 2);
      }
      ctx.fillStyle = '#fff9f0';
      ctx.font = 'bold 7.2px ' + UI_FONT;
      ctx.textAlign = 'right';
      ctx.fillText(Math.ceil(r * 100) + '%', bx + bw - 5, by + bh / 2 + 0.5);
    }
    // BOSS silky AV bar (2px right below HP)
    var avY = by + bh + 1;
    ctx.fillStyle = '#121724';
    ctx.fillRect(bx, avY, bw, 2);
    drawGaugeFill(ctx, 46, bx, avY, Math.round(bw * Math.max(0, Math.min(1, boss.dispAvRatio || 0))), 2, '#4db4f0');

    // Independent crisp BREAK / Shield bar on right
    var sx = bx + bw + gap;
    ctx.fillStyle = '#080b12';
    ctx.fillRect(sx - 1, by - 1, sw + 2, bh + 5);
    ctx.fillStyle = '#241c14';
    ctx.fillRect(sx, by, sw, bh + 3);
    if (boss.broken) {
      drawGaugeFill(ctx, 36, sx, by, sw, bh + 3, '#ffd942');
      ctx.fillStyle = '#1f1204';
      ctx.font = 'bold 8px ' + UI_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('BREAK', sx + sw / 2, by + (bh + 3) / 2 + 0.5);
    } else {
      var br = boss.maxBreak > 0 ? Math.max(0, Math.min(1, boss.dispBreak / boss.maxBreak)) : 0;
      drawGaugeFill(ctx, 36, sx, by, Math.round(sw * br), bh + 3, '#e09b32');
      ctx.fillStyle = '#fff8e0';
      ctx.font = 'bold 8px ' + UI_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('盾 ' + boss.curBreak + '/' + boss.maxBreak, sx + sw / 2, by + (bh + 3) / 2 + 0.5);
    }

    // Text-free unique 16x16 status icons row tucked cleanly under BOSS bar left
    var stImg = IKAI.ASSETS.images.status_icons;
    if (stImg && (boss.broken || boss.statuses.length > 0)) {
      var ix = x + 10, iy = y + h + 2, drawn = 0;
      if (boss.broken) {
        ctx.drawImage(stImg, 5 * 16, 1 * 16, 16, 16, ix, iy, 12, 12);
        ix += 14; drawn++;
      }
      for (var si = 0; si < boss.statuses.length && drawn < 10; si++) {
        var sd = C.STATUSES[boss.statuses[si].id];
        if (!sd || !sd.sico) continue;
        ctx.drawImage(stImg, sd.sico[0] * 16, sd.sico[1] * 16, 16, 16, ix, iy, 12, 12);
        ix += 14; drawn++;
      }
    }
    ctx.restore();
  }

  function drawActionBanner(ctx, ab, hasBoss) {
    if (IKAI.ENGINE.battle.cutinActive) return;
    var boss = hasBoss ? IKAI.ENGINE.battle.foes[0] : null;
    var hasBossIcons = Boolean(boss && (boss.broken || boss.statuses.length > 0));
    var y = hasBoss ? (hasBossIcons ? 89 : 76) : 37;
    var w = 278, h = 21, x = Math.round((LOG_W - w) / 2);
    ctx.fillStyle = ab.actorSide === 'ally' ? 'rgba(15, 29, 54, 0.92)' : 'rgba(54, 15, 24, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ab.isUlt ? '#ffe278' : (ab.actorSide === 'ally' ? '#6ca8eb' : '#e86f5e');
    ctx.lineWidth = ab.isUlt ? 1.6 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    var icoImg = IKAI.ASSETS.images.ui_icons;
    var stImg = IKAI.ASSETS.images.status_icons;
    if (ab.dmgType === 'heal' && stImg) {
      ctx.drawImage(stImg, 8 * 16, 1 * 16, 16, 16, x + 5, y + 3, 14, 14);
    } else if (ab.dmgType === 'buff' && stImg) {
      ctx.drawImage(stImg, 0, 2 * 16, 16, 16, x + 5, y + 3, 14, 14);
    } else if (icoImg) {
      var ic = ab.dmgType === 'mag' ? [11, 0] : [10, 0];
      ctx.drawImage(icoImg, ic[0] * 16, ic[1] * 16, 16, 16, x + 5, y + 3, 14, 14);
    }
    ctx.font = 'bold 10px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e8';
    ctx.fillText(ab.actorName + ' → ' + ab.targetText + ' ｜ ' + ab.skillName, LOG_W / 2 + 7, y + h / 2 + 0.5);
  }

  IKAI.RENDERER = Object.freeze({
    init: init,
    resize: resize,
    startLoop: startLoop,
    stopLoop: stopLoop,
    getLogHeight: function () { return logH; }
  });
})(window);
