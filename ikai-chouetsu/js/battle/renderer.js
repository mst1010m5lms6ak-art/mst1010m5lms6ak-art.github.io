/* 異界超越 — 60fps Uniform-Scale Pixel-Art Canvas 2D Battle Renderer (v3.0)
 * STRICT 1:1 aspect ratio, ZERO screen shake, ZERO full-screen flash, ZERO shadowBlur, ZERO ctx.filter!
 * - Upper BOSS grand bar & WAVE indicator REMOVED: BOSS uses unified foot HP/BREAK bar!
 * - Turn order timeline spans top with silky exponential lerp slot sliding & RDY/NOW badges!
 * - All 34 playable heroes feature a bespoke Skill 3 (奥義) signature Canvas2D visual effect! */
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

  // Smooth interpolated state for silky turn-order bar slots
  var turnSlotVis = Object.create(null);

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
    drawFrame(ts, dt);
  }

  // 9-slice crisp panel directly from ui_panels.png (192x48 = 4 forged panels of 48x48)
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

  // Glossy bar fill strip from ui_gauges.png (160x64: green y=16, red y=26, gold y=36, blue y=46, white y=56)
  function drawGaugeFill(ctx, rowY, x, y, w, h, fallbackColor) {
    if (w <= 0) return;
    var gImg = IKAI.ASSETS.images.ui_gauges;
    if (gImg) {
      var sw = Math.max(1, Math.min(152, Math.round(w)));
      ctx.drawImage(gImg, 4, rowY, sw, 8, x, y, w, h);
    } else {
      ctx.fillStyle = fallbackColor;
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawFrame(ts, dt) {
    if (!bgCtx || !fgCtx) return;
    var b = IKAI.ENGINE.battle;
    if (!b.stage) return;
    if (b.phase === 'march_idle' && document.body && document.body.classList.contains('is-upper-info')) {
      return;
    }

    var scale = viewW / LOG_W;
    var stCfg = IKAI.STATE.get();
    var isEcoMode = Boolean(stCfg && stCfg.settings && stCfg.settings.smoothMode === 'eco');

    // 1. Background parallax canvas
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
    if (isIdle) turnSlotVis = Object.create(null);

    // Grounded aiming arc & Skill 3 ground AoE/sanctuary layer rendered physically BEHIND unit sprites!
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawTargetingLines(fgCtx, b.activeUnit, b.activeSkill, b.activeTargets, ts);
    }
    if (b.ultFxList && b.ultFxList.length) {
      for (var ug = 0; ug < b.ultFxList.length; ug++) {
        drawUltGroundLayer(fgCtx, b.ultFxList[ug]);
      }
    }

    // Depth-sorted unit sprites (by Y position)
    var units = b.allies.concat(b.foes).slice().sort(function (a, b2) {
      if (b.mode === 'assault' && b.activeUnit) {
        if (a === b.activeUnit) return 1;
        if (b2 === b.activeUnit) return -1;
      }
      return a.y - b2.y;
    });
    for (var i = 0; i < units.length; i++) {
      if (units[i].alive) drawUnit(fgCtx, units[i], b.activeUnit === units[i], ts);
    }

    // Active target reticles over sprites
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawReticles(fgCtx, b.activeSkill, b.activeTargets, ts);
    }

    // Bespoke per-hero Skill 3 (奥義) signature Canvas2D effects (multi-hit + target-count scaled, zero clipping!)
    if (b.ultFxList && b.ultFxList.length) {
      for (var ue = 0; ue < b.ultFxList.length; ue++) {
        drawUltEffect(fgCtx, b.ultFxList[ue]);
      }
    }

    // Directional 2-tone slash smears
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

    // Expanding impact rings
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

    // Particles
    for (var p = 0; p < b.particles.length; p++) {
      var pr = b.particles[p];
      fgCtx.globalAlpha = Math.max(0, pr.life / pr.maxLife);
      fgCtx.fillStyle = pr.color;
      fgCtx.fillRect(Math.round(pr.x), Math.round(pr.y), pr.size, pr.size);
    }
    fgCtx.globalAlpha = 1;

    // Unified foot HUDs for ALL units including BOSS (no top BOSS grand bar!)
    if (!isIdle) {
      for (var j = 0; j < units.length; j++) {
        if (units[j].alive) drawUnitHud(fgCtx, units[j], b);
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

    // Floating pixel bitmap damage / status numbers
    for (var k = 0; k < b.popups.length; k++) {
      var pp = b.popups[k];
      fgCtx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 2.2);
      U.drawPixelText(fgCtx, pp.text, pp.x, pp.y, pp.scale, pp.color, '#0a0c14', 'center');
    }
    fgCtx.globalAlpha = 1;

    // Clean top overlay: idle ribbon OR silky full-width turn-order bar (WAVE & BOSS bar removed!)
    if (isIdle) {
      drawIdleMarchRibbon(fgCtx);
    } else {
      drawTurnOrderBar(fgCtx, b, dt || 0.016, ts);
      var hasBoss = Boolean(b.foes.length === 1 && b.foes[0].isBoss && b.foes[0].alive);
      if (b.actionBanner) {
        drawActionBanner(fgCtx, b.actionBanner);
      } else if (b.moving && (b.phase === 'walk' || b.phase === 'wave_clear')) {
        drawMarchPill(fgCtx, hasBoss ? '▶ BOSS と接敵中' : '▶ 次の戦場へ移動中', 39);
      }
    }

    fgCtx.restore();
  }

  function drawIdleMarchRibbon(ctx) {
    var w = 186, h = 22, x = Math.round((LOG_W - w) / 2), y = 10;
    drawNinePanel(ctx, 1, x, y, w, h, 0.88);
    ctx.fillStyle = '#f5dc8f';
    ctx.font = 'bold 10px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ 街道を行軍中  |  出撃先を選択', LOG_W / 2, y + h / 2 + 0.5);
  }

  function drawMarchPill(ctx, text, y) {
    var w = 128, h = 18, x = Math.round((LOG_W - w) / 2);
    ctx.fillStyle = 'rgba(11, 16, 28, 0.86)';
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

    var frame = 0;
    if (u.kind === 'hero') {
      if (u.anim === 'walk') frame = 4 + (Math.floor(u.animT) % 4);
      else if (u.anim === 'atk') frame = (Math.floor(u.animT * 1.4) % 2 === 0) ? 8 : 9;
      else frame = Math.floor(u.animT * 0.8) % 4;
    } else if (u.kind === 'boss') {
      var bIdleSeq = [0, 1, 3, 1];
      frame = u.anim === 'atk' ? 2 : bIdleSeq[Math.floor(u.animT * 0.65) % 4];
    } else {
      frame = u.anim === 'atk' ? 5 : (Math.floor(u.animT * 0.8) % 4);
    }

    var rect = IKAI.ASSETS.getSpriteRect(u.kind, u.id, frame);
    if (!rect || !rect.img) return;
    var bnd = IKAI.ASSETS.getSpriteBounds(u.kind, u.id, 0);

    // Upgraded v3 resolution ratios + Total Assault 2.5D depth scaling (0.88 / 0.94 / 1.00)
    var ds = u.depthScale || 1.0;
    var baseScale = (u.kind === 'boss' ? (rect.sw >= 112 ? 1.12 : 1.08) : 1.0) * ds;
    var sc = baseScale * (1 + u.scalePop);
    var dw = Math.round(rect.sw * sc);
    var dh = Math.round(rect.sh * sc);
    var flip = (u.kind === 'hero' && u.side === 'foe');

    var contentCenterX = bnd.x + bnd.w * 0.5;
    var contentBottomY = bnd.y + bnd.h;
    var drawOffX = -Math.round(contentCenterX * sc);
    var drawOffY = -Math.round(contentBottomY * sc);
    var visW = Math.round(bnd.w * baseScale);
    var visH = Math.round(bnd.h * baseScale);

    var shRx = Math.max(11, Math.round(visW * (u.isBoss ? 0.42 : 0.44)));
    var shRy = u.isBoss ? 7.5 : 4.5;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.54)';
    ctx.beginPath();
    ctx.ellipse(x, y, shRx, shRy, 0, 0, Math.PI * 2);
    ctx.fill();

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
      ctx.moveTo(Math.round(actor.x), Math.round(actor.y - (actor.isBoss ? 40 : 20)));
      var mx = (actor.x + t.x) * 0.5;
      var my = Math.min(actor.y, t.y) - (t.isBoss ? 68 : 46);
      ctx.quadraticCurveTo(mx, my, Math.round(t.x), Math.round(t.y - (t.isBoss ? 42 : 20)));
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
      var cy = Math.round(t.y - (t.isBoss ? 44 : 20));
      var rr = t.isBoss ? r + 14 : r;
      ctx.beginPath();
      ctx.moveTo(cx - rr, cy - 4); ctx.lineTo(cx - rr, cy - rr); ctx.lineTo(cx - 4, cy - rr);
      ctx.moveTo(cx + 4, cy - rr); ctx.lineTo(cx + rr, cy - rr); ctx.lineTo(cx + rr, cy - 4);
      ctx.moveTo(cx - rr, cy + 4); ctx.lineTo(cx - rr, cy + rr); ctx.lineTo(cx - 4, cy + rr);
      ctx.moveTo(cx + 4, cy + rr); ctx.lineTo(cx + rr, cy + rr); ctx.lineTo(cx + rr, cy + 4);
      ctx.stroke();
    }
  }

  // v3.4 Slim unified foot HUD for allies, regular enemies AND BOSS (keeps ALL units running squarely on the paved road with ZERO overlap!)
  function drawUnitHud(ctx, u, b) {
    // Total Assault: hide ALL upper-stage foot HP/AV/BREAK bars (all details are clearly shown in the live lower panel!)
    if (b && b.mode === 'assault') return;
    var isBoss = Boolean(u.isBoss);
    var isBig = !isBoss && IKAI.ASSETS.isBigEnemy && IKAI.ASSETS.isBigEnemy(u.id);
    var w = isBoss ? 58 : (u.isCar ? 46 : (u.isBike ? 42 : (isBig ? 40 : 32)));
    var hpH = isBoss ? 4 : 3;
    var subH = 2;
    var x = Math.round(Math.max(4, Math.min(LOG_W - w - 4, u.x - w / 2)));
    var y = Math.round(Math.min(logH - (hpH + subH + (isBoss ? 7 : 3)), u.y + (isBoss ? 3 : 2)));

    ctx.fillStyle = '#080b12';
    ctx.fillRect(x - 1, y - 1, w + 2, hpH + subH + 3);
    if (isBoss) {
      ctx.strokeStyle = '#c94e42';
      ctx.lineWidth = 0.75;
      ctx.strokeRect(x - 1.35, y - 1.35, w + 2.7, hpH + subH + 3.7);
    }
    ctx.fillStyle = '#1b2233';
    ctx.fillRect(x, y, w, hpH);

    var hpR = Math.max(0, Math.min(1, u.dispHp / Math.max(1, u.maxHp)));
    var trR = Math.max(hpR, Math.min(1, u.trailHp / Math.max(1, u.maxHp)));
    if (trR > hpR) {
      drawGaugeFill(ctx, 56, x, y, Math.round(w * trR), hpH, '#f5ebd6');
    }
    var hpRow = u.side === 'ally' ? (hpR > 0.35 ? 16 : 36) : 26;
    drawGaugeFill(ctx, hpRow, x, y, Math.round(w * hpR), hpH, u.side === 'ally' ? '#42cc7a' : '#e05348');

    if (u.shieldBar > 0) {
      var shR = Math.min(1, u.shieldBar / Math.max(1, u.maxHp));
      ctx.fillStyle = '#7cecff';
      ctx.fillRect(x, y, Math.max(2, Math.round(w * shR)), isBoss ? 2 : 1);
    }

    var sy = y + hpH + 1;
    ctx.fillStyle = '#141a29';
    ctx.fillRect(x, sy, w, subH);
    if (u.side === 'ally') {
      var avR = Math.max(0, Math.min(1, u.dispAvRatio || 0));
      drawGaugeFill(ctx, avR >= 0.98 ? 36 : 46, x, sy, Math.round(w * avR), subH, avR >= 0.98 ? '#ffe066' : '#4db4f0');
    } else if (u.maxBreak > 0) {
      var brR = u.broken ? 1 : Math.max(0, Math.min(1, u.dispBreak / u.maxBreak));
      drawGaugeFill(ctx, 36, x, sy, Math.round(w * brR), subH, u.broken ? '#ffe04d' : '#d6993a');
    }

    // Minimalist BOSS phase diamonds + ult triangle pip tucked tightly beneath slim foot bar
    if (isBoss) {
      var py = y + hpH + subH + 2;
      if (u.bossPhases > 1) {
        for (var ph = 0; ph < u.bossPhases; ph++) {
          var remPh = (u.bossPhases - ph) >= u.curPhase;
          ctx.fillStyle = remPh ? '#ff8b6b' : '#3a2d36';
          ctx.fillRect(x + ph * 5, py, 3, 2);
        }
      }
      var ultReady = u.skills.length >= 3 && u.cds[2] <= 0 && !u.hasStatus('silence') && !u.broken;
      if (ultReady) {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.moveTo(x + w - 3, py);
        ctx.lineTo(x + w, py + 3);
        ctx.lineTo(x + w - 6, py + 3);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Silky Full-Width Interpolated Turn Order Timeline (WAVE box removed!)
  function drawTurnOrderBar(ctx, b, dt, ts) {
    var list = [];
    if (b.activeUnit && b.activeUnit.alive) {
      list.push({ u: b.activeUnit, av: 0, isNow: true });
      var nextOrd = IKAI.ENGINE.getTurnOrderEntries(7);
      for (var n = 0; n < nextOrd.length; n++) list.push({ u: nextOrd[n].u, av: nextOrd[n].av, isNow: false });
    } else {
      var ord = IKAI.ENGINE.getTurnOrderEntries(8);
      for (var o = 0; o < ord.length; o++) list.push({ u: ord[o].u, av: ord[o].av, isNow: o === 0 && ord[o].av <= 0.5 });
    }
    if (!list.length) return;

    var barX = 6, barY = 5, barW = LOG_W - 12, barH = 30;
    drawNinePanel(ctx, 1, barX, barY, barW, barH, 0.90);

    ctx.fillStyle = '#f2d37e';
    ctx.font = 'bold 8px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('行動', barX + 16, barY + 11);
    ctx.fillText('順', barX + 16, barY + 21);

    // Assign stable keys per unit occurrence & dynamically fill full bar width (ZERO right-edge gap!)
    var maxSlots = Math.min(8, list.length);
    var areaX = barX + 30;
    var areaW = barW - 36; // flush symmetric right margin (6px) matching panel bevel
    var firstGap = 5;
    var restGap = 4;
    var totalGaps = maxSlots > 1 ? (firstGap + Math.max(0, maxSlots - 2) * restGap) : 0;
    var firstBonus = maxSlots > 1 ? 7 : 0;
    var baseSlotW = Math.floor((areaW - totalGaps - firstBonus) / Math.max(1, maxSlots));
    var remPx = areaW - totalGaps - firstBonus - baseSlotW * maxSlots;
    var slotWidths = [];
    for (var swi = 0; swi < maxSlots; swi++) {
      var sw = baseSlotW + (swi === 0 ? firstBonus : 0) + (swi < remPx ? 1 : 0);
      slotWidths.push(sw);
    }

    var occMap = Object.create(null);
    var activeKeys = Object.create(null);
    var targets = [];
    var curX = areaX;
    for (var i = 0; i < maxSlots; i++) {
      var item = list[i];
      var u = item.u;
      var oc = occMap[u.uid] || 0;
      occMap[u.uid] = oc + 1;
      var key = u.uid + '#' + oc;
      var isFirst = (i === 0);
      var cw = slotWidths[i];
      var ch = isFirst ? 24 : 21;
      var by = barY + Math.round((barH - ch) / 2);

      var vis = turnSlotVis[key];
      if (!vis) {
        vis = { x: curX + 26, y: by, w: cw, h: ch, alpha: 0.05 };
        turnSlotVis[key] = vis;
      }
      var lerpK = Math.min(1, dt * 15);
      vis.x += (curX - vis.x) * lerpK;
      vis.y += (by - vis.y) * lerpK;
      vis.w += (cw - vis.w) * lerpK;
      vis.h += (ch - vis.h) * lerpK;
      vis.alpha += (1 - vis.alpha) * Math.min(1, dt * 14);
      activeKeys[key] = true;
      targets.push({ u: u, av: item.av, vis: vis, isFirst: isFirst, isNow: item.isNow, oc: oc });
      curX += cw + (isFirst ? firstGap : restGap);
    }

    // Prune stale slot keys
    var allKeys = Object.keys(turnSlotVis);
    for (var pk = 0; pk < allKeys.length; pk++) {
      if (!activeKeys[allKeys[pk]]) delete turnSlotVis[allKeys[pk]];
    }

    var icoImg = IKAI.ASSETS.images.ui_icons;
    ctx.save();
    ctx.beginPath();
    ctx.rect(barX + 27, barY + 1, barW - 31, barH - 2);
    ctx.clip();

    // Draw back-to-front so active first card stays crisp on top when sliding past others
    for (var d = targets.length - 1; d >= 0; d--) {
      var tg = targets[d];
      var tu = tg.u;
      var vx = tg.vis.x, vy = tg.vis.y, vw = tg.vis.w, vh = tg.vis.h;
      var isF = tg.isFirst;
      var isRdy = !tg.isNow && tg.av <= 0.5;
      ctx.globalAlpha = Math.max(0, Math.min(1, tg.vis.alpha));

      ctx.fillStyle = tu.side === 'ally'
        ? (isF ? '#264f94' : '#182742')
        : (isF ? '#7a252a' : '#361922');
      ctx.fillRect(vx, vy, vw, vh);
      ctx.strokeStyle = isF ? '#ffe680' : (isRdy ? '#f2cc66' : (tu.side === 'ally' ? '#669ee3' : '#db6358'));
      ctx.lineWidth = isF ? (1.5 + Math.sin(ts * 0.014) * 0.3) : 1;
      ctx.strokeRect(vx + 0.5, vy + 0.5, vw - 1, vh - 1);

      var rect = IKAI.ASSETS.getSpriteRect(tu.kind, tu.id, 0);
      if (rect && rect.img) {
        var bnd = IKAI.ASSETS.getSpriteBounds(tu.kind, tu.id, 0);
        var srcX = rect.sx + bnd.x;
        var srcY = rect.sy + bnd.y;
        var srcW = bnd.w;
        var fullHero = tu.isBike || tu.isCar || (tu.def && (tu.def.quadruped || tu.def.isCar || tu.def.isBike));
        var srcH = (tu.kind === 'hero' && !fullHero) ? Math.min(bnd.h, Math.round(bnd.h * 0.68)) : bnd.h;
        var psc = Math.min((vw - 4) / Math.max(1, srcW), (vh - 4) / Math.max(1, srcH));
        var pdw = Math.max(1, Math.round(srcW * psc));
        var pdh = Math.max(1, Math.round(srcH * psc));
        ctx.drawImage(rect.img, srcX, srcY, srcW, srcH, Math.round(vx + (vw - pdw) / 2), Math.round(vy + (vh - pdh) / 2), pdw, pdh);
      }

      var elDef = C.EL_MAP[tu.el];
      if (icoImg && elDef) {
        ctx.drawImage(icoImg, elDef.ico[0] * 16, elDef.ico[1] * 16, 16, 16, Math.round(vx + 1), Math.round(vy + 1), 8, 8);
      }

      var avNum = tg.isNow ? 'NOW' : (isRdy ? 'RDY' : String(Math.max(1, Math.round(tg.av))));
      var pillW = (tg.isNow || isRdy) ? 20 : (avNum.length >= 3 ? 17 : 13);
      var pillX = vx + vw - pillW - 1;
      var pillY = vy + vh - 8.5;
      ctx.fillStyle = (tg.isNow || isRdy) ? 'rgba(34, 24, 6, 0.94)' : 'rgba(6, 10, 18, 0.92)';
      ctx.fillRect(pillX, pillY, pillW, 7.5);
      ctx.font = 'bold 6.2px ' + UI_FONT;
      ctx.fillStyle = tg.isNow ? '#ffe97d' : (isRdy ? '#8cffbf' : '#eef4ff');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(avNum, pillX + pillW / 2, pillY + 4);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawActionBanner(ctx, ab) {
    if (IKAI.ENGINE.battle.cutinActive) return;
    var y = 38;
    var w = 278, h = 20, x = Math.round((LOG_W - w) / 2);
    ctx.fillStyle = ab.actorSide === 'ally' ? 'rgba(15, 29, 54, 0.92)' : 'rgba(54, 15, 24, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ab.isUlt ? '#ffe278' : (ab.actorSide === 'ally' ? '#6ca8eb' : '#e86f5e');
    ctx.lineWidth = ab.isUlt ? 1.5 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    var icoImg = IKAI.ASSETS.images.ui_icons;
    var stImg = IKAI.ASSETS.images.status_icons;
    if (ab.dmgType === 'heal' && stImg) {
      ctx.drawImage(stImg, 8 * 16, 1 * 16, 16, 16, x + 5, y + 2, 16, 16);
    } else if (ab.dmgType === 'buff' && stImg) {
      ctx.drawImage(stImg, 0, 2 * 16, 16, 16, x + 5, y + 2, 16, 16);
    } else if (icoImg) {
      var ic = ab.dmgType === 'mag' ? [11, 0] : [10, 0];
      ctx.drawImage(icoImg, ic[0] * 16, ic[1] * 16, 16, 16, x + 5, y + 2, 16, 16);
    }
    ctx.font = 'bold 9.8px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e8';
    ctx.fillText(ab.actorName + ' → ' + ab.targetText + ' ｜ ' + ab.skillName, LOG_W / 2 + 8, y + h / 2 + 0.5);
  }

  // === v3.6: Bespoke Skill 3 (奥義) Effects — Strictly Scaled by Scope, Live Target Count, Simultaneous Range & Multi-Hit ===
  // Strictly ZERO shadowBlur, ZERO ctx.filter, ZERO full-screen solid flash, ZERO screen shake, ZERO clipped sprites!
  var BOSS_ULT_FALLBACK = {
    fire: 'guren', water: 'murasame', wind: 'valkia_mech', light: 'seraphina', dark: 'sumire', neutral: 'odette'
  };
  var ULT_PAL = {
    fire:    { main: '#ff6e38', hi: '#ffe285', dark: '#8c1e14' },
    water:   { main: '#42ccff', hi: '#d6faff', dark: '#144c7a' },
    wind:    { main: '#4ce896', hi: '#dcffea', dark: '#135c3e' },
    light:   { main: '#ffd954', hi: '#fffbe0', dark: '#8c6414' },
    dark:    { main: '#c466ff', hi: '#f5dcff', dark: '#48186e' },
    neutral: { main: '#b8cbe6', hi: '#f4f8ff', dark: '#3c4c68' },
    heal:    { main: '#5ef2a4', hi: '#e8fff2', dark: '#186b42' },
    buff:    { main: '#ffe066', hi: '#fffbe0', dark: '#8c6a18' }
  };

  function getUltTargets(fx) {
    var list = [];
    if (fx.targets && fx.targets.length) {
      for (var i = 0; i < fx.targets.length; i++) {
        var t = fx.targets[i];
        if (t && t.alive !== false) list.push(t);
      }
      if (!list.length) list = fx.targets.slice();
    }
    if (!list.length) list.push({ x: fx.tx, y: fx.ty, isBoss: false, alive: true, depthScale: 1 });
    return list;
  }

  function getUltBounds(tgs) {
    var minX = 9999, maxX = -9999, minY = 9999, maxY = -9999, sx = 0, sy = 0;
    for (var i = 0; i < tgs.length; i++) {
      var t = tgs[i];
      if (t.x < minX) minX = t.x;
      if (t.x > maxX) maxX = t.x;
      if (t.y < minY) minY = t.y;
      if (t.y > maxY) maxY = t.y;
      sx += t.x;
      sy += t.y;
    }
    var cnt = Math.max(1, tgs.length);
    return {
      minX: minX, maxX: maxX, minY: minY, maxY: maxY,
      cx: sx / cnt, cy: sy / cnt,
      spanX: Math.max(24, maxX - minX),
      spanY: Math.max(16, maxY - minY)
    };
  }

  function classifyUlt(fx, tgs) {
    if (fx.dmgType === 'heal' || fx.dmgType === 'buff' || fx.scope === 'allyAll' || fx.scope === 'allySingle' || fx.scope === 'self') {
      return 'support';
    }
    if (fx.scope === 'all') return 'all';
    if (fx.scope === 'range' || tgs.length > 1) return 'range';
    return 'single';
  }

  // Layer 1 (BEHIND unit sprites): foreshortened 2.5D ground rings, AoE zones & sweeping wave bands
  function drawUltGroundLayer(ctx, fx) {
    if ((fx.hitTotal || 1) > 1 && fx.isFirstHit === false && fx.isLastHit === false) return;
    var p = Math.max(0, Math.min(1, fx.t / Math.max(0.01, fx.dur)));
    var tgs = getUltTargets(fx);
    var kind = classifyUlt(fx, tgs);
    var pal = kind === 'support'
      ? (fx.dmgType === 'heal' ? ULT_PAL.heal : ULT_PAL.buff)
      : (ULT_PAL[fx.el] || ULT_PAL.neutral);
    var gb = getUltBounds(tgs);
    var fade = p < 0.10 ? (p / 0.10) : (p > 0.78 ? (1 - p) / 0.22 : 1);
    if ((fx.hitTotal || 1) > 1 && fx.isLastHit && !fx.isFirstHit) fade *= 0.72;
    var ease = 1 - Math.pow(1 - p, 2.2);

    ctx.save();
    if (kind === 'single') {
      var st = tgs[0];
      var sRx = (st.isBoss ? 44 : 22) * (0.45 + ease * 0.85);
      var sRy = sRx * 0.36;
      ctx.globalAlpha = fade * 0.28;
      ctx.fillStyle = pal.main;
      ctx.beginPath(); ctx.ellipse(st.x, st.y, sRx, sRy, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = fade * 0.78;
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(st.x, st.y, sRx, sRy, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (kind === 'range') {
      var rRx = Math.min(148, gb.spanX * 0.56 + 34) * (0.65 + ease * 0.42);
      var rRy = Math.min(62, Math.max(22, gb.spanY * 0.54 + 14)) * (0.65 + ease * 0.42);
      ctx.globalAlpha = fade * 0.24;
      ctx.fillStyle = pal.dark;
      ctx.beginPath(); ctx.ellipse(gb.cx, gb.cy, rRx, rRy, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = fade * 0.72;
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(gb.cx, gb.cy, rRx, rRy, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = fade * 0.55;
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(gb.cx, gb.cy, rRx * 0.68, rRy * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
      for (var ri = 0; ri < tgs.length; ri++) {
        var rt = tgs[ri];
        var tr = (rt.isBoss ? 32 : 16) * (0.7 + ease * 0.4);
        ctx.globalAlpha = fade * 0.62;
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(rt.x, rt.y, tr, tr * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (kind === 'all') {
      // Wide battlefield zone engulfing EVERY enemy (or ALL 12 allies during BOSS assault AoE!)
      var isMany = tgs.length > 4;
      var aCx = isMany ? gb.cx : (tgs.length === 1 && tgs[0].isBoss ? tgs[0].x : Math.max(66, Math.min(LOG_W - 66, gb.cx)));
      var aCy = gb.cy;
      var aRx = isMany ? Math.min(138, gb.spanX * 0.54 + 34) : Math.min(126, Math.max(64, gb.spanX * 0.62 + 42));
      var aRy = isMany ? Math.min(92, gb.spanY * 0.54 + 24) : Math.min(58, Math.max(28, gb.spanY * 0.60 + 20));
      ctx.globalAlpha = fade * 0.24;
      ctx.fillStyle = pal.dark;
      ctx.beginPath(); ctx.ellipse(aCx, aCy, aRx * (0.55 + ease * 0.5), aRy * (0.55 + ease * 0.5), 0, 0, Math.PI * 2); ctx.fill();
      // Dual expanding shockwave rings
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = fade * 0.78;
      ctx.beginPath(); ctx.ellipse(aCx, aCy, aRx * (0.35 + ease * 0.72), aRy * (0.35 + ease * 0.72), 0, 0, Math.PI * 2); ctx.stroke();
      var p2 = Math.max(0, Math.min(1, (p - 0.18) / 0.82));
      if (p2 > 0) {
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = (1 - p2) * 0.72;
        ctx.beginPath(); ctx.ellipse(aCx, aCy, aRx * (0.25 + p2 * 0.88), aRy * (0.25 + p2 * 0.88), 0, 0, Math.PI * 2); ctx.stroke();
      }
      // Per-target individual ground lock ring so every single victim feels hit
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1;
      for (var ai = 0; ai < tgs.length; ai++) {
        var at = tgs[ai];
        var ar = (at.isBoss ? 36 : (isMany ? 13 : 16)) * (0.65 + ease * 0.45);
        ctx.globalAlpha = fade * (isMany ? 0.42 : 0.62);
        ctx.beginPath(); ctx.ellipse(at.x, at.y, ar, ar * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else {
      // Support (heal / buff): single-target blessing ring vs warm full-party sanctuary circle!
      var sSingle = (fx.scope === 'self' || fx.scope === 'allySingle' || tgs.length === 1);
      var sMany = tgs.length > 4;
      var hRx = sSingle ? 26 : Math.min(144, Math.max(58, gb.spanX * 0.58 + 36));
      var hRy = sSingle ? 10 : Math.min(92, Math.max(26, gb.spanY * 0.56 + 22));
      ctx.globalAlpha = fade * 0.22;
      ctx.fillStyle = pal.main;
      ctx.beginPath(); ctx.ellipse(gb.cx, gb.cy, hRx * (0.7 + ease * 0.32), hRy * (0.7 + ease * 0.32), 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = fade * 0.76;
      ctx.beginPath(); ctx.ellipse(gb.cx, gb.cy, hRx * (0.65 + ease * 0.38), hRy * (0.65 + ease * 0.38), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
      for (var si = 0; si < tgs.length; si++) {
        var su = tgs[si];
        var sr = (sMany ? 12 : 16) * (0.75 + Math.sin(p * Math.PI) * 0.3);
        ctx.globalAlpha = fade * (sMany ? 0.50 : 0.72);
        ctx.strokeStyle = pal.hi;
        ctx.beginPath(); ctx.ellipse(su.x, su.y, sr, sr * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawClampedUltSprite(ctx, img, rect, cx, cy, sz, alpha, topSafe, flipX) {
    var dsz = Math.max(16, Math.min(Math.round(sz), logH - topSafe - 6, LOG_W - 8));
    var dx = Math.round(Math.max(4, Math.min(LOG_W - dsz - 4, cx - dsz * 0.5)));
    var dy = Math.round(Math.max(topSafe, Math.min(logH - dsz - 4, cy - dsz * 0.5)));
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (flipX) {
      ctx.save();
      ctx.translate(dx + dsz, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, dsz, dsz);
      ctx.restore();
    } else {
      ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dsz, dsz);
    }
  }

  // Layer 2 (ABOVE unit sprites): bespoke per-hero 96x96x6F sprite sheets
  // - single: tight single-target strike (1 burst on target)
  // - range: EXACT live target count (1..N) bursting SIMULTANEOUSLY (zero stagger!)
  // - all: 1 grand battlefield-scaled AoE centerpiece matched to target formation span & count
  // - support: single blessing if 1 target (self/allySingle), full-party sanctuary if allyAll
  // - multi-hit (hits >= 2): every hit spawns a layered wave with subtle offset/flipX & stronger finisher!
  function drawUltEffect(ctx, fx) {
    var p = Math.max(0, Math.min(1, fx.t / Math.max(0.01, fx.dur)));
    var heroKey = (IKAI.ASSETS.ULT_VFX && IKAI.ASSETS.ULT_VFX[fx.id]) ? fx.id : (BOSS_ULT_FALLBACK[fx.el] || 'odette');
    var fi = Math.max(0, Math.min(5, Math.floor(p * 6)));
    var rect = IKAI.ASSETS.getUltVfxRect && IKAI.ASSETS.getUltVfxRect(heroKey, fi);
    if (!rect || !rect.img) return;

    var tgs = getUltTargets(fx);
    var kind = classifyUlt(fx, tgs);
    var pal = kind === 'support'
      ? (fx.dmgType === 'heal' ? ULT_PAL.heal : ULT_PAL.buff)
      : (ULT_PAL[fx.el] || ULT_PAL.neutral);
    var gb = getUltBounds(tgs);
    var fade = p < 0.08 ? (p / 0.08) : (p > 0.80 ? (1 - p) / 0.20 : 1);
    var topSafe = 35; // strictly below top turn-order bar -> ZERO clipping!

    var hTotal = Math.max(1, fx.hitTotal || 1);
    var hIdx = fx.hitIdx || 0;
    var isMulti = hTotal > 1;
    var isFirst = fx.isFirstHit !== false;
    var isLast = fx.isLastHit !== false;
    // Slight deterministic offset & alternating flip for multi-hit clarity without obscuring targets
    var hitScale = isMulti ? (isLast ? 1.12 : (0.84 + (hIdx % 2) * 0.08)) : 1.0;
    var hitAlpha = isMulti ? (isLast ? 0.96 : (isFirst ? 0.86 : 0.72)) : 1.0;
    var flipX = isMulti && (hIdx % 2 === 1) && !isLast;
    var jitterAngle = hIdx * 2.094;
    var jx = (isMulti && !isLast) ? Math.round(Math.cos(jitterAngle) * 6) : 0;
    var jy = (isMulti && !isLast) ? Math.round(Math.sin(jitterAngle) * 4) : 0;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (kind === 'single') {
      // Single-target: focused 1-target burst scaled to unit class (normal / big / boss)
      var t0 = tgs[0];
      var scx = t0.x + jx;
      var scy = t0.y - (t0.isBoss ? 48 : (t0.isBig ? 32 : 26)) + jy;
      if (isFirst && p < 0.32) {
        var bp = p / 0.32;
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = Math.max(1, (1 - bp) * 3.5);
        ctx.globalAlpha = (1 - bp) * 0.78;
        ctx.beginPath();
        ctx.moveTo(Math.round(fx.ax), Math.round(fx.ay - 24));
        ctx.lineTo(Math.round(fx.ax + (t0.x - fx.ax) * Math.min(1, bp * 1.25)), Math.round((fx.ay - 24) + ((t0.y - (t0.isBoss ? 48 : 26)) - (fx.ay - 24)) * Math.min(1, bp * 1.25)));
        ctx.stroke();
      }
      var baseSingle = t0.isBoss ? 122 : (t0.isBig ? 106 : 92);
      var sSz = baseSingle * hitScale * (0.92 + Math.sin(p * Math.PI) * 0.12);
      drawClampedUltSprite(ctx, rect.img, rect, scx, scy, sSz, fade * hitAlpha, topSafe, flipX);
      if (fi >= 2 && fi <= 3) {
        ctx.globalAlpha = fade * hitAlpha * 0.54;
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = isLast ? 1.8 : 1.2;
        var cr = (t0.isBoss ? 28 : 17) * hitScale + (p - 0.33) * 34;
        ctx.beginPath();
        ctx.moveTo(scx - cr, scy); ctx.lineTo(scx + cr, scy);
        ctx.moveTo(scx, scy - cr * 0.7); ctx.lineTo(scx, scy + cr * 0.7);
        ctx.stroke();
      }
    } else if (kind === 'range') {
      // Range: spawns EXACTLY tgs.length simultaneous bespoke bursts (1 for 1 target, 2 for 2, 3 for 3, etc. — ZERO stagger!)
      var rCnt = tgs.length;
      if (rCnt > 1 && p >= 0.06 && p <= 0.72) {
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = isLast ? 2 : 1.4;
        ctx.globalAlpha = fade * hitAlpha * 0.56;
        ctx.beginPath();
        for (var li = 0; li < rCnt; li++) {
          var ltu = tgs[li];
          var ly = ltu.y - (ltu.isBoss ? 44 : 24);
          if (li === 0) ctx.moveTo(ltu.x, ly);
          else ctx.lineTo(ltu.x, ly);
        }
        ctx.stroke();
      }
      var perBase = rCnt === 1 ? 94 : (rCnt === 2 ? 82 : (rCnt === 3 ? 74 : 62));
      var rAlpha = fade * hitAlpha * (rCnt >= 4 ? 0.84 : 0.94);
      for (var rj = 0; rj < rCnt; rj++) {
        var rtu = tgs[rj];
        var rUnitSz = (rtu.isBoss ? 114 : Math.round(perBase * (rtu.depthScale || 1))) * hitScale * (0.94 + Math.sin(p * Math.PI) * 0.10);
        var rtx = rtu.x + jx * (rj % 2 === 0 ? 1 : -1);
        var rty = rtu.y - (rtu.isBoss ? 46 : (rtu.isBig ? 30 : 24)) + jy;
        drawClampedUltSprite(ctx, rect.img, rect, rtx, rty, rUnitSz, rAlpha, topSafe, flipX);
      }
    } else if (kind === 'all') {
      // All-target: ONE grand full-formation AoE effect scaled by live target count & formation span!
      var aCnt = tgs.length;
      var isCrowdAll = aCnt > 4;
      var hasBossT = Boolean(aCnt === 1 && tgs[0].isBoss);
      var dir = fx.side === 'ally' ? 1 : -1;
      // Sleek horizontal energy wave cutting across the entire target side (NO full-screen flash!)
      if (p < 0.72 && (isFirst || isLast || hIdx % 2 === 0)) {
        var sweepX = fx.side === 'ally'
          ? Math.round((gb.minX - 42) + (gb.spanX + 84) * Math.min(1, p * 1.48))
          : Math.round((gb.maxX + 42) - (gb.spanX + 84) * Math.min(1, p * 1.48));
        var wFade = (1 - p / 0.72) * hitAlpha * 0.62;
        var streakCnt = isCrowdAll ? 8 : 6;
        for (var sk2 = 0; sk2 < streakCnt; sk2++) {
          var sy2 = Math.max(topSafe + 6, Math.min(logH - 12, (gb.minY - 40) + ((gb.spanY + 46) * (sk2 / Math.max(1, streakCnt - 1)))));
          var slen = (isCrowdAll ? 28 : 22) + (sk2 % 3) * 16;
          ctx.fillStyle = sk2 % 2 === 0 ? pal.hi : pal.main;
          ctx.globalAlpha = wFade;
          ctx.fillRect(Math.round(Math.max(4, Math.min(LOG_W - slen - 4, sweepX - (dir > 0 ? slen : 0)))), Math.round(sy2), slen, sk2 % 2 === 0 ? 2 : 1);
        }
      }
      // Scale centerpiece to cover entire target zone cleanly (clamped strictly inside viewport)
      var spanScale = Math.max(gb.spanX * 0.92 + 74, gb.spanY * 1.12 + 78);
      var countBase = hasBossT ? 142 : (isCrowdAll ? 196 : (aCnt >= 3 ? 164 : (aCnt === 2 ? 148 : 132)));
      var mSz = Math.max(countBase, Math.min(208, spanScale)) * (isMulti ? (isLast ? 1.08 : 0.90) : 1.0) * (0.94 + Math.sin(p * Math.PI) * 0.08);
      var mCx = gb.cx + Math.round(jx * 1.4);
      var mCy = gb.cy - (hasBossT ? 48 : (isCrowdAll ? 20 : 28)) + jy;
      drawClampedUltSprite(ctx, rect.img, rect, mCx, mCy, mSz, fade * hitAlpha * (isMulti && !isLast ? 0.74 : 0.92), topSafe, flipX);
      // Simultaneous crisp target impact sparks (no duplicate cluttered sprites!)
      if (fi >= 1 && fi <= 4) {
        var spFade = fade * hitAlpha * (isCrowdAll ? 0.56 : 0.72);
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = isLast ? 1.5 : 1.1;
        for (var aj = 0; aj < aCnt; aj++) {
          var atu = tgs[aj];
          var acy = atu.y - (atu.isBoss ? 44 : 22);
          var sr2 = (atu.isBoss ? 22 : (isCrowdAll ? 9 : 13)) * (0.7 + p * 0.6);
          ctx.globalAlpha = spFade;
          ctx.beginPath();
          ctx.moveTo(atu.x - sr2, acy); ctx.lineTo(atu.x + sr2, acy);
          ctx.moveTo(atu.x, acy - sr2 * 0.75); ctx.lineTo(atu.x, acy + sr2 * 0.75);
          ctx.stroke();
        }
      }
    } else {
      // Support (heal / buff): single-target blessing vs full-party simultaneous sanctuary!
      var sCnt = tgs.length;
      var isSingleSup = (fx.scope === 'self' || fx.scope === 'allySingle' || sCnt === 1);
      var isCrowdSup = sCnt > 4;
      for (var sj = 0; sj < sCnt; sj++) {
        var stu = tgs[sj];
        var ds2 = stu.depthScale || 1;
        var colW = Math.round((isSingleSup ? 26 : (isCrowdSup ? 14 : 20)) * ds2);
        var colH = Math.round((isSingleSup ? 58 : (isCrowdSup ? 42 : 52)) * ds2 * Math.sin(Math.min(1, p * 1.15) * Math.PI));
        var px = Math.round(stu.x - colW * 0.5);
        var py = Math.round(Math.max(topSafe, stu.y - colH));
        if (colH > 4) {
          ctx.fillStyle = pal.main;
          ctx.globalAlpha = fade * hitAlpha * (isCrowdSup ? 0.16 : 0.24);
          ctx.fillRect(px, py, colW, Math.max(1, stu.y - py));
          ctx.fillStyle = pal.hi;
          ctx.globalAlpha = fade * hitAlpha * (isCrowdSup ? 0.28 : 0.38);
          ctx.fillRect(Math.round(stu.x - 2), py, 4, Math.max(1, stu.y - py));
        }
        for (var spk = 0; spk < 3; spk++) {
          var rise = ((p * 1.4 + sj * 0.17 + spk * 0.33) % 1);
          var sx3 = Math.round(stu.x + (spk - 1) * (isCrowdSup ? 7 : 10) + Math.sin(rise * 6.28 + sj) * 2);
          var sy3 = Math.round(Math.max(topSafe + 2, stu.y - 4 - rise * 48 * ds2));
          ctx.fillStyle = spk === 1 ? '#ffffff' : pal.hi;
          ctx.globalAlpha = fade * hitAlpha * (1 - rise) * 0.9;
          ctx.fillRect(sx3, sy3, spk === 1 ? 3 : 2, spk === 1 ? 3 : 2);
        }
      }
      var hMainSz = isSingleSup ? 92 : (isCrowdSup ? 172 : Math.max(124, Math.min(156, gb.spanX * 0.85 + 64)));
      drawClampedUltSprite(ctx, rect.img, rect, gb.cx, gb.cy - 26 - p * 8, hMainSz * hitScale, fade * hitAlpha * 0.88, topSafe, flipX);
    }

    ctx.restore();
  }

  IKAI.RENDERER = Object.freeze({
    init: init,
    resize: resize,
    startLoop: startLoop,
    stopLoop: stopLoop,
    getLogHeight: function () { return logH; }
  });
})(window);
