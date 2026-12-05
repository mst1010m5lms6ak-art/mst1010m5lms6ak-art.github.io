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

    // Grounded aiming arc behind sprites during action
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawTargetingLines(fgCtx, b.activeUnit, b.activeSkill, b.activeTargets, ts);
    }

    // Depth-sorted unit sprites (by Y position)
    var units = b.allies.concat(b.foes).slice().sort(function (a, b2) { return a.y - b2.y; });
    for (var i = 0; i < units.length; i++) {
      if (units[i].alive) drawUnit(fgCtx, units[i], b.activeUnit === units[i], ts);
    }

    // Active target reticles over sprites
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawReticles(fgCtx, b.activeSkill, b.activeTargets, ts);
    }

    // Bespoke per-hero Skill 3 (奥義) signature Canvas2D effect (zero shadowBlur/full-screen flash!)
    if (b.ultFx) {
      drawUltEffect(fgCtx, b.ultFx);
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
      frame = u.anim === 'atk' ? 2 : (Math.floor(u.animT * 0.65) % 4);
    } else {
      frame = u.anim === 'atk' ? 5 : (Math.floor(u.animT * 0.8) % 4);
    }

    var rect = IKAI.ASSETS.getSpriteRect(u.kind, u.id, frame);
    if (!rect || !rect.img) return;
    var bnd = IKAI.ASSETS.getSpriteBounds(u.kind, u.id, 0);

    // Upgraded v3 resolution ratios: hero 48x56(1.0), bike 72x56(1.0), enemy 48x48(1.0), boss 96x96(1.08) / 112x112(1.12)
    var baseScale = u.kind === 'boss' ? (rect.sw >= 112 ? 1.12 : 1.08) : 1.0;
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

  // Unified compact foot HUD for allies, regular enemies AND BOSS (top grand BOSS bar abolished!)
  function drawUnitHud(ctx, u, b) {
    var isBoss = Boolean(u.isBoss);
    var w = isBoss ? 66 : (u.isBike ? 46 : 36);
    var hpH = isBoss ? 6 : 5;
    var subH = isBoss ? 3 : 3;
    var x = Math.round(Math.max(4, Math.min(LOG_W - w - 4, u.x - w / 2)));
    var y = Math.round(Math.min(logH - (hpH + subH + 5), u.y + (isBoss ? 5 : 4)));

    // Subtle compact BOSS phase pips & ult warning tucked just below foot bar
    ctx.fillStyle = '#080b12';
    ctx.fillRect(x - 1, y - 1, w + 2, hpH + subH + 3);
    if (isBoss) {
      ctx.strokeStyle = '#c94e42';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x - 1.4, y - 1.4, w + 2.8, hpH + subH + 3.8);
    }
    ctx.fillStyle = '#1b2233';
    ctx.fillRect(x, y, w, hpH);

    if (isBoss && b && b.mode === 'assault') {
      ctx.fillStyle = '#9a44c4';
      ctx.fillRect(x, y, w, hpH);
    } else {
      var hpR = Math.max(0, Math.min(1, u.dispHp / Math.max(1, u.maxHp)));
      var trR = Math.max(hpR, Math.min(1, u.trailHp / Math.max(1, u.maxHp)));
      if (trR > hpR) {
        drawGaugeFill(ctx, 56, x, y, Math.round(w * trR), hpH, '#f5ebd6');
      }
      var hpRow = u.side === 'ally' ? (hpR > 0.35 ? 16 : 36) : 26;
      drawGaugeFill(ctx, hpRow, x, y, Math.round(w * hpR), hpH, u.side === 'ally' ? '#42cc7a' : '#e05348');
    }

    if (u.shieldBar > 0) {
      var shR = Math.min(1, u.shieldBar / Math.max(1, u.maxHp));
      ctx.fillStyle = '#7cecff';
      ctx.fillRect(x, y, Math.max(2, Math.round(w * shR)), 2);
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

    // Minimalist BOSS phase diamonds + ult triangle pip (only for BOSS, right next to foot bar!)
    if (isBoss) {
      var py = y + hpH + subH + 3;
      if (u.bossPhases > 1) {
        for (var ph = 0; ph < u.bossPhases; ph++) {
          var remPh = (u.bossPhases - ph) >= u.curPhase;
          ctx.fillStyle = remPh ? '#ff8b6b' : '#3a2d36';
          ctx.fillRect(x + ph * 6, py, 4, 3);
        }
      }
      var ultReady = u.skills.length >= 3 && u.cds[2] <= 0 && !u.hasStatus('silence') && !u.broken;
      if (ultReady) {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.moveTo(x + w - 4, py);
        ctx.lineTo(x + w, py + 4);
        ctx.lineTo(x + w - 8, py + 4);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Silky Full-Width Interpolated Turn Order Timeline (WAVE box removed!)
  function drawTurnOrderBar(ctx, b, dt, ts) {
    var list = [];
    var getEnt = IKAI.ENGINE.getTurnOrderEntries;
    if (b.activeUnit && b.activeUnit.alive) {
      list.push({ u: b.activeUnit, av: 0, isNow: true });
      var nextOrd = getEnt ? getEnt(7) : IKAI.ENGINE.getTurnOrder(7).map(function (x) { return { u: x, av: Math.max(0, x.av) }; });
      for (var n = 0; n < nextOrd.length; n++) list.push({ u: nextOrd[n].u, av: nextOrd[n].av, isNow: false });
    } else {
      var ord = getEnt ? getEnt(8) : IKAI.ENGINE.getTurnOrder(8).map(function (x) { return { u: x, av: Math.max(0, x.av) }; });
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

    // Assign stable keys per unit occurrence so duplicate upcoming turns slide independently
    var occMap = Object.create(null);
    var activeKeys = Object.create(null);
    var targets = [];
    var curX = barX + 30;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var u = item.u;
      var oc = occMap[u.uid] || 0;
      occMap[u.uid] = oc + 1;
      var key = u.uid + '#' + oc;
      var isFirst = (i === 0);
      var cw = isFirst ? 39 : 34;
      var ch = isFirst ? 24 : 21;
      var by = barY + Math.round((barH - ch) / 2);
      if (curX + cw > barX + barW - 6) break;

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
      curX += cw + (isFirst ? 6 : 4);
    }

    // Prune stale slot keys
    var allKeys = Object.keys(turnSlotVis);
    for (var pk = 0; pk < allKeys.length; pk++) {
      if (!activeKeys[allKeys[pk]]) delete turnSlotVis[allKeys[pk]];
    }

    var icoImg = IKAI.ASSETS.images.ui_icons;
    ctx.save();
    ctx.beginPath();
    ctx.rect(barX + 27, barY + 1, barW - 33, barH - 2);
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
        var srcH = (tu.kind === 'hero' && !tu.isBike && tu.id !== 'souga') ? Math.min(bnd.h, Math.round(bnd.h * 0.68)) : bnd.h;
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

  // === Bespoke Skill 3 (奥義) Signature Effect for ALL 34 Playable Heroes! ===
  // Strictly ZERO shadowBlur, ZERO ctx.filter, ZERO full-screen solid flash!
  function hexPoly(ctx, cx, cy, r, rot) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = (rot || 0) + (Math.PI / 3) * i;
      var px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function starBurst(ctx, cx, cy, rOut, rIn, pts, rot) {
    ctx.beginPath();
    for (var i = 0; i < pts * 2; i++) {
      var r = (i % 2 === 0) ? rOut : rIn;
      var a = (rot || 0) + (Math.PI * i) / pts;
      var px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawGear(ctx, cx, cy, r, teeth, rot, col) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = col;
    for (var i = 0; i < teeth; i++) {
      var a = (Math.PI * 2 * i) / teeth;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(r * 0.72, -2.5, r * 0.28, 5);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawSlashLine(ctx, x1, y1, x2, y2, w, colOut, colIn) {
    var mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.max(1, Math.hypot(dx, dy));
    var nx = -dy / len, ny = dx / len;
    ctx.fillStyle = colOut;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx + nx * w, my + ny * w);
    ctx.lineTo(x2, y2);
    ctx.lineTo(mx - nx * w, my - ny * w);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colIn;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx + nx * w * 0.42, my + ny * w * 0.42);
    ctx.lineTo(x2, y2);
    ctx.lineTo(mx - nx * w * 0.42, my - ny * w * 0.42);
    ctx.closePath();
    ctx.fill();
  }

  function drawUltEffect(ctx, fx) {
    var p = Math.max(0, Math.min(1, fx.t / Math.max(0.01, fx.dur)));
    var fade = p < 0.15 ? (p / 0.15) : (p > 0.72 ? (1 - p) / 0.28 : 1);
    var ease = 1 - Math.pow(1 - p, 3);
    var dir = fx.side === 'ally' ? 1 : -1;
    var tx = fx.tx, ty = fx.ty - (fx.targets[0] && fx.targets[0].isBoss ? 44 : 22);
    var ax = fx.ax, ay = fx.ay - 22;
    var cx = fx.side === 'ally' ? 278 : 102;
    var cy = logH * 0.72;
    var i, a, r, px, py;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));

    switch (fx.id) {
      case 'baldo': // 聖壁の一閃 — Golden hexagonal brass shield + cross flash
        ctx.strokeStyle = '#ffe278'; ctx.lineWidth = 3;
        hexPoly(ctx, tx, ty, 12 + ease * 34, p * 0.5); ctx.stroke();
        ctx.fillStyle = 'rgba(255,226,120,0.20)'; ctx.fill();
        drawSlashLine(ctx, tx - 56 * ease, ty, tx + 56 * ease, ty, 6 * (1 - p * 0.6), '#ffd24d', '#fffdf0');
        drawSlashLine(ctx, tx, ty - 48 * ease, tx, ty + 48 * ease, 5 * (1 - p * 0.6), '#ffd24d', '#fffdf0');
        break;

      case 'renji': // 紅蓮ウィリー突進 — Dual flaming tire ribbons + crimson flame pillars
        for (i = 0; i < 2; i++) {
          var ry = cy - 10 + i * 24;
          ctx.fillStyle = '#ff5a1f';
          ctx.fillRect(Math.round(ax - 10), ry - 4, Math.round((LOG_W - ax) * ease), 7);
          ctx.fillStyle = '#ffe878';
          ctx.fillRect(Math.round(ax - 10), ry - 2, Math.round((LOG_W - ax) * ease), 3);
        }
        for (i = 0; i < 5; i++) {
          var fxX = ax + 35 + i * 52;
          if (fxX > ax + (LOG_W - ax) * ease + 20) continue;
          var fh = 26 + Math.sin(p * 14 + i) * 14 + (1 - p) * 24;
          ctx.fillStyle = i % 2 ? '#ff7029' : '#ff3d24';
          ctx.fillRect(Math.round(fxX - 8), Math.round(cy + 20 - fh), 16, Math.round(fh));
          ctx.fillStyle = '#fff08a';
          ctx.fillRect(Math.round(fxX - 4), Math.round(cy + 20 - fh * 0.65), 8, Math.round(fh * 0.65));
        }
        break;

      case 'minato': // 蒼氷海流 — Swirling ocean ribbons + hex ice crystals
        for (i = 0; i < 3; i++) {
          ctx.strokeStyle = i === 1 ? '#d0f8ff' : '#32b8ff';
          ctx.lineWidth = 4 - i;
          ctx.beginPath();
          for (var wx = 0; wx <= 12; wx++) {
            var ux = cx - 76 + wx * 13;
            var uy = cy + Math.sin(wx * 0.85 - p * 10 + i * 1.4) * (18 + i * 6) - ease * 12;
            if (wx === 0) ctx.moveTo(ux, uy); else ctx.lineTo(ux, uy);
          }
          ctx.stroke();
        }
        for (i = 0; i < 6; i++) {
          px = cx - 55 + i * 22; py = cy + 16 - ease * (24 + (i % 3) * 14);
          ctx.fillStyle = '#8ef0ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
          hexPoly(ctx, px, py, 8, Math.PI / 6); ctx.fill(); ctx.stroke();
        }
        break;

      case 'koharu': // 神楽・翠風癒宴 — Triple bell ripples + jade petals + white foxfire ring
        var hcx = fx.side === 'ally' ? 98 : 282;
        for (i = 0; i < 3; i++) {
          r = ((p * 1.8 + i * 0.33) % 1) * 68;
          ctx.strokeStyle = i % 2 ? '#ffe680' : '#6ef2a8';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(hcx, cy, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        }
        for (i = 0; i < 10; i++) {
          a = p * 5 + (Math.PI * 2 * i) / 10;
          px = hcx + Math.cos(a) * (46 * ease); py = cy - 12 + Math.sin(a) * 20 - p * 26;
          ctx.fillStyle = i % 2 ? '#a8ffcf' : '#fff7c2';
          ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 5, 5);
        }
        break;

      case 'kaede': // 秘剣・炎竜断 — Razor crimson iai line + rising flame dragon arc
        drawSlashLine(ctx, tx - 86, ty + 4, tx + 86, ty - 4, 9 * (1 - p * 0.55), '#ff3b1f', '#fff7d6');
        ctx.strokeStyle = '#ff7b29'; ctx.lineWidth = 6 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(tx - 40, ty + 32);
        ctx.bezierCurveTo(tx - 10, ty - 10, tx + 35, ty + 6, tx + 16, ty - 62 * ease);
        ctx.stroke();
        ctx.fillStyle = '#ffe566';
        starBurst(ctx, tx + 16, ty - 62 * ease, 12 * (1 - p * 0.4), 5, 5, p * 6); ctx.fill();
        break;

      case 'shizuku': // 零度穿星矢 — 4 falling frost star arrows + 6-point ice seal
        ctx.strokeStyle = '#7ce8ff'; ctx.lineWidth = 1.8;
        starBurst(ctx, tx, ty + 8, 34 * ease, 16 * ease, 6, p * 2); ctx.stroke();
        for (i = 0; i < 4; i++) {
          var ap = Math.max(0, Math.min(1, p * 2.2 - i * 0.22));
          var sx = tx - 48 * dir + i * 10 * dir, sy = ty - 95;
          var ex = sx + (tx - sx) * ap, ey = sy + (ty - sy) * ap;
          drawSlashLine(ctx, ex - (tx - sx) * 0.26, ey - (ty - sy) * 0.26, ex, ey, 3.5, '#46c8ff', '#ffffff');
        }
        break;

      case 'hayate': // 黒狼・絶影連舞 — 5-angle shadow & emerald Z-slashes
        var ptsH = [[-46, -24, 44, 18], [40, -30, -42, 22], [-50, 4, 52, -8], [-22, -44, 24, 38], [32, -38, -28, 36]];
        for (i = 0; i < 5; i++) {
          if (p < i * 0.11) continue;
          var q = ptsH[i];
          drawSlashLine(ctx, tx + q[0], ty + q[1], tx + q[2], ty + q[3], 5 * (1 - p * 0.45), i % 2 ? '#1a2030' : '#40f29c', '#d8ffec');
        }
        break;

      case 'tamamo': // 百鬼灯篭・幽世 — Orbiting crimson/violet ghost lanterns erupting
        for (i = 0; i < 8; i++) {
          a = p * 3.5 + (Math.PI * 2 * i) / 8;
          r = 18 + (p < 0.55 ? p * 64 : (0.55 * 64 + (p - 0.55) * 90));
          px = cx + Math.cos(a) * r; py = cy - 14 + Math.sin(a) * r * 0.55;
          ctx.fillStyle = i % 2 ? '#ff5436' : '#b25cff';
          ctx.fillRect(Math.round(px - 5), Math.round(py - 6), 10, 12);
          ctx.fillStyle = '#ffe89c';
          ctx.fillRect(Math.round(px - 2), Math.round(py - 3), 4, 6);
        }
        break;

      case 'tetsujin': // 重錨・大地砕き — Falling heavy iron anchor + steam & fissures
        var dropY = ty - 95 * Math.pow(Math.max(0, 1 - p * 2.2), 2);
        ctx.strokeStyle = '#9aa8be'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx, 34); ctx.lineTo(tx, dropY); ctx.stroke();
        ctx.fillStyle = '#60708a';
        ctx.fillRect(Math.round(tx - 6), Math.round(dropY - 22), 12, 28);
        ctx.beginPath(); ctx.arc(tx, dropY + 4, 20, 0.1 * Math.PI, 0.9 * Math.PI); ctx.lineWidth = 5; ctx.strokeStyle = '#c8d4e6'; ctx.stroke();
        if (p > 0.42) {
          var sp = (p - 0.42) / 0.58;
          for (i = -2; i <= 2; i++) {
            ctx.fillStyle = 'rgba(225,235,248,' + (1 - sp) + ')';
            ctx.beginPath(); ctx.arc(tx + i * 20 * sp, ty + 18 - sp * 18, 9 + sp * 7, 0, Math.PI * 2); ctx.fill();
          }
        }
        break;

      case 'subaru': // 星界浄化・黎明 — Golden dawn light pillars + rotating star halo
        var scx = fx.side === 'ally' ? 98 : 282;
        for (i = -2; i <= 2; i++) {
          var pw = (12 - Math.abs(i) * 2) * (1 - p * 0.35);
          ctx.fillStyle = i === 0 ? 'rgba(255,246,196,0.62)' : 'rgba(255,214,96,0.34)';
          ctx.fillRect(Math.round(scx + i * 28 - pw / 2), 36, Math.round(pw), logH - 42);
        }
        ctx.strokeStyle = '#fff099'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(scx, cy - 36, 52 * ease, 14 * ease, 0, 0, Math.PI * 2); ctx.stroke();
        starBurst(ctx, scx, cy - 36, 16, 6, 8, p * 4); ctx.fillStyle = '#ffffff'; ctx.fill();
        break;

      case 'sakura': // 満開・夢見の桜嵐 — Swirling sakura petals & dream rings
        for (i = 0; i < 18; i++) {
          a = p * 5.2 + i * 0.72;
          px = cx - 80 + ((i * 23 + p * 180) % 165);
          py = cy - 46 + Math.sin(a) * 34 + (i % 4) * 11;
          ctx.fillStyle = i % 3 === 0 ? '#fff0f6' : (i % 2 ? '#ffa6c9' : '#ff7eb3');
          ctx.fillRect(Math.round(px), Math.round(py), 5, 3);
        }
        ctx.strokeStyle = '#ffd0e6'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx, cy - 10, 14 + ease * 46, 0, Math.PI * 2); ctx.stroke();
        break;

      case 'nagisa': // 海竜大錨・怒濤 — Twin sea-splitting wave arcs + spray burst
        for (i = 0; i < 2; i++) {
          ctx.strokeStyle = i === 0 ? '#1ea8ff' : '#aaf2ff';
          ctx.lineWidth = 8 - i * 4;
          ctx.beginPath();
          ctx.arc(tx - 16 * dir, ty + 16, 22 + ease * (36 + i * 10), -Math.PI * 0.85, Math.PI * 0.15);
          ctx.stroke();
        }
        for (i = 0; i < 10; i++) {
          a = -Math.PI + (Math.PI * i) / 9;
          px = tx + Math.cos(a) * (16 + ease * 46); py = ty + 12 + Math.sin(a) * (14 + ease * 38);
          ctx.fillStyle = i % 2 ? '#ffffff' : '#64dcff';
          ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4);
        }
        break;

      case 'rou': // 収穫祭・大南瓜花火 — Pumpkin silhouette burst + colorful fireworks
        var colsR = ['#ff9632', '#c864ff', '#ffe252', '#ff5468', '#5cf2b4'];
        for (i = 0; i < 16; i++) {
          a = (Math.PI * 2 * i) / 16 + p * 0.4;
          r = ease * 58;
          ctx.fillStyle = colsR[i % colsR.length];
          ctx.fillRect(Math.round(cx + Math.cos(a) * r - 3), Math.round(cy - 22 + Math.sin(a) * r - 3), 6, 6);
        }
        ctx.fillStyle = 'rgba(255,142,36,0.8)';
        ctx.beginPath(); ctx.ellipse(cx, cy - 22, 16 * (1 - p * 0.25), 13 * (1 - p * 0.25), 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#241036';
        ctx.fillRect(cx - 7, cy - 26, 4, 4); ctx.fillRect(cx + 3, cy - 26, 4, 4);
        ctx.fillRect(cx - 6, cy - 18, 12, 3);
        break;

      case 'noel': // 白銀聖歌・キャロル — Giant rotating snowflake + golden chimes
        var ncx = fx.side === 'ally' ? 98 : 282;
        ctx.save(); ctx.translate(ncx, cy - 22); ctx.rotate(p * 2.5);
        ctx.strokeStyle = '#e4f4ff'; ctx.lineWidth = 2.4;
        for (i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40 * ease); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-7, -24 * ease); ctx.lineTo(0, -30 * ease); ctx.lineTo(7, -24 * ease); ctx.stroke();
        }
        ctx.restore();
        for (i = 0; i < 6; i++) {
          ctx.fillStyle = '#ffe478';
          ctx.fillRect(Math.round(ncx - 52 + i * 20), Math.round(cy - 54 + ((p * 80 + i * 17) % 66)), 4, 6);
        }
        break;

      case 'akari': // 異界学園奥義・烈火三段 — Men (vert) / Do (horiz) / Tsuki (star thrust)
        drawSlashLine(ctx, tx, ty - 56, tx, ty + 48, 7 * (1 - p * 0.5), '#ff5424', '#fff5c2');
        if (p > 0.25) drawSlashLine(ctx, tx - 58, ty, tx + 58, ty, 7 * (1 - p * 0.45), '#ff7824', '#fff8d6');
        if (p > 0.5) {
          ctx.fillStyle = '#ffe252';
          starBurst(ctx, tx, ty, 32 * ((p - 0.5) * 2), 9, 8, p * 4); ctx.fill();
        }
        break;

      case 'gouki': // 奥義・蒼天崩拳 — Triple compressed shockwaves + white tiger aura
        for (i = 0; i < 3; i++) {
          var gp = Math.max(0, Math.min(1, p * 1.6 - i * 0.22));
          ctx.strokeStyle = i === 0 ? '#ffffff' : (i === 1 ? '#ffe278' : '#7ec8ff');
          ctx.lineWidth = 4.5 * (1 - gp * 0.6);
          ctx.beginPath();
          ctx.ellipse(tx - 16 * dir + gp * 34 * dir, ty, 10 + gp * 12, 20 + gp * 38, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,248,220,0.85)';
        ctx.fillRect(Math.round(tx - 14), Math.round(ty - 10), 28, 20);
        break;

      case 'yuno': // 極楽・大湯煙の恵み — Rising milky hot-spring steam clouds + golden drops
        var ycx = fx.side === 'ally' ? 98 : 282;
        for (i = 0; i < 7; i++) {
          px = ycx - 54 + i * 18; py = cy + 20 - ease * (32 + (i % 3) * 18);
          ctx.fillStyle = 'rgba(240,248,255,' + (0.48 * fade) + ')';
          ctx.beginPath(); ctx.arc(px, py, 14 + (i % 2) * 5, 0, Math.PI * 2); ctx.fill();
        }
        for (i = 0; i < 8; i++) {
          ctx.fillStyle = '#7ef5c0';
          ctx.fillRect(Math.round(ycx - 48 + i * 14), Math.round(cy + 14 - ((p * 75 + i * 13) % 58)), 3, 5);
        }
        break;

      case 'shion': // 夜曲・ファントムダンス — Flying silver cards + 4 violet/silver X-slashes
        for (i = 0; i < 8; i++) {
          a = p * 6 + i * 0.9;
          px = tx + Math.cos(a) * (20 + ease * 42); py = ty + Math.sin(a) * (14 + ease * 26);
          ctx.save(); ctx.translate(px, py); ctx.rotate(a);
          ctx.fillStyle = '#f4f8ff'; ctx.fillRect(-4, -6, 8, 12);
          ctx.fillStyle = '#a855f7'; ctx.fillRect(-2, -2, 4, 4);
          ctx.restore();
        }
        drawSlashLine(ctx, tx - 48, ty - 34, tx + 48, ty + 34, 5, '#b668ff', '#ffffff');
        drawSlashLine(ctx, tx + 48, ty - 34, tx - 48, ty + 34, 5, '#b668ff', '#ffffff');
        break;

      case 'garou': // 炎王・紅蓮噛砕 — Clamping crimson lion flame jaws + 4 claw scars
        var gap = Math.max(0, 34 * (1 - Math.sin(p * Math.PI)));
        ctx.fillStyle = '#ff4424';
        for (i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(tx + i * 14 - 5, ty - gap - 18); ctx.lineTo(tx + i * 14, ty - gap + 4); ctx.lineTo(tx + i * 14 + 5, ty - gap - 18); ctx.fill();
          ctx.beginPath(); ctx.moveTo(tx + i * 14 - 5, ty + gap + 18); ctx.lineTo(tx + i * 14, ty + gap - 4); ctx.lineTo(tx + i * 14 + 5, ty + gap + 18); ctx.fill();
        }
        for (i = -1; i <= 2; i++) {
          drawSlashLine(ctx, tx - 38 + i * 10, ty - 30, tx + 24 + i * 10, ty + 30, 2.8, '#ff7b24', '#fff08a');
        }
        break;

      case 'arte': // 星輝砲・アルティマ — 5 orbiting prism diamonds + broad platinum beam
        var bh = 28 * Math.sin(p * Math.PI);
        ctx.fillStyle = 'rgba(255,226,110,0.82)';
        ctx.fillRect(Math.min(ax, cx + 80), Math.round(ay - bh * 0.5), Math.abs(cx + 80 - ax), Math.round(bh));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.min(ax, cx + 80), Math.round(ay - bh * 0.24), Math.abs(cx + 80 - ax), Math.round(bh * 0.48));
        for (i = 0; i < 5; i++) {
          a = -0.9 + i * 0.45;
          px = ax + Math.cos(a) * 28 * dir; py = ay + Math.sin(a) * 32;
          ctx.fillStyle = '#fff5b0'; starBurst(ctx, px, py, 9, 4, 4, p * 4); ctx.fill();
        }
        break;

      case 'ryuuga': // 常闇の竜砦 — Black-scale hex dome on allies + dark claw on foes
        var rcx = fx.side === 'ally' ? 98 : 282;
        ctx.strokeStyle = '#9c62ff'; ctx.lineWidth = 2.6;
        hexPoly(ctx, rcx, cy - 6, 48 * ease, 0); ctx.stroke();
        ctx.fillStyle = 'rgba(92,42,148,0.22)'; ctx.fill();
        for (i = -1; i <= 1; i++) {
          drawSlashLine(ctx, tx - 44, ty - 28 + i * 14, tx + 44, ty + 18 + i * 14, 5, '#6824a8', '#e6b8ff');
        }
        break;

      case 'volt': // 暴風エアキャノン — Compressed emerald tornado spiral + rivets
        for (i = 0; i < 6; i++) {
          var vy = cy + 28 - i * 14;
          var vr = (16 + i * 8) * ease;
          ctx.strokeStyle = i % 2 ? '#d8fff0' : '#3ee69a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(cx + Math.sin(p * 16 + i) * 8, vy, vr, vr * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
        }
        break;

      case 'tsubaki': // 天照・紅鳥一箭 — Solar ring + crimson phoenix winged mega-arrow
        ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ax, ay - 6, 26 * (1 - p * 0.3), 0, Math.PI * 2); ctx.stroke();
        var bx = ax + (tx - ax) * ease;
        drawSlashLine(ctx, ax, ay - 6, bx + 28 * dir, ty, 8 * (1 - p * 0.4), '#ff3e1f', '#fff6b0');
        ctx.fillStyle = 'rgba(255,112,38,0.82)';
        ctx.beginPath();
        ctx.moveTo(bx + 18 * dir, ty);
        ctx.lineTo(bx - 22 * dir, ty - 34);
        ctx.lineTo(bx - 6 * dir, ty);
        ctx.lineTo(bx - 22 * dir, ty + 34);
        ctx.closePath(); ctx.fill();
        break;

      case 'doran': // 震岩・大崩落 — Erupting basalt stone pillars + debris blocks
        for (i = 0; i < 5; i++) {
          var rx = cx - 56 + i * 28;
          var rh = (28 + (i % 2) * 20) * Math.sin(Math.min(1, p * 1.25) * Math.PI);
          ctx.fillStyle = i % 2 ? '#596170' : '#737c8e';
          ctx.fillRect(Math.round(rx - 9), Math.round(cy + 24 - rh), 18, Math.round(rh));
          ctx.fillStyle = '#c89b54';
          ctx.fillRect(Math.round(rx - 9), Math.round(cy + 24 - rh), 18, 4);
        }
        break;

      case 'mizuchi': // 龍宮秘術・海嘯五連 — 5 undulating abyssal water pearls
        for (i = 0; i < 5; i++) {
          var mp = Math.max(0, Math.min(1, p * 1.5 - i * 0.12));
          px = ax + (tx - ax) * mp;
          py = ay + (ty - ay) * mp + Math.sin(mp * Math.PI * 3 + i) * 24;
          ctx.fillStyle = '#1fa4ff';
          ctx.beginPath(); ctx.arc(px, py, 10 - i, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d4f8ff';
          ctx.beginPath(); ctx.arc(px - 2, py - 2, 4, 0, Math.PI * 2); ctx.fill();
        }
        break;

      case 'yakumo': // 天狗秘剣・八雲嵐 — Crimson feather vortex + 6 storm blades
        for (i = 0; i < 6; i++) {
          a = (Math.PI * i) / 3 + p * 0.8;
          drawSlashLine(ctx, tx + Math.cos(a) * 52, ty + Math.sin(a) * 40, tx - Math.cos(a) * 52, ty - Math.sin(a) * 40, 3.6, '#38e89e', '#ffffff');
        }
        for (i = 0; i < 8; i++) {
          a = p * 6 + i * 0.8;
          ctx.fillStyle = '#ff5242';
          ctx.fillRect(Math.round(tx + Math.cos(a) * 38 * ease), Math.round(ty + Math.sin(a) * 28 * ease), 6, 3);
        }
        break;

      case 'kaname': // 電磁穿甲弾・零式 — Lock-on sight + coil rings + hyper-railgun
        ctx.strokeStyle = '#6ce2ff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(tx, ty, 30 * (1.2 - ease * 0.5), 0, Math.PI * 2); ctx.stroke();
        for (i = 0; i < 4; i++) {
          var kx = ax + ((tx - ax) * (i + 1)) / 5;
          ctx.strokeStyle = '#8ef0ff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(kx, ty, 4, 16 * (1 - p * 0.5), 0, 0, Math.PI * 2); ctx.stroke();
        }
        drawSlashLine(ctx, ax, ty, LOG_W * (dir > 0 ? 1 : 0), ty, 9 * (1 - p * 0.55), '#2cb8ff', '#ffffff');
        break;

      case 'ibara': // 交界調律・金灯大車輪 — Interlocking giant golden clock gears + thorn vines
        drawGear(ctx, cx - 22, cy - 12, 34 * ease, 10, p * 4, '#ffd45c');
        drawGear(ctx, cx + 26, cy + 4, 24 * ease, 8, -p * 5.2, '#ffeaa0');
        ctx.strokeStyle = '#fff5c8'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(cx - 64, cy + 16); ctx.quadraticCurveTo(cx, cy - 48, cx + 64, cy + 14); ctx.stroke();
        break;

      case 'kaito': // 蒼波フルスロットル — Giant rotating water tire + tidal drift arch
        ctx.strokeStyle = '#36c8ff'; ctx.lineWidth = 7 * (1 - p * 0.4);
        ctx.beginPath(); ctx.arc(cx, cy - 8, 18 + ease * 36, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#d4faff'; ctx.lineWidth = 2.5;
        for (i = 0; i < 8; i++) {
          a = p * 9 + (Math.PI * 2 * i) / 8;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 18, cy - 8 + Math.sin(a) * 18); ctx.lineTo(cx + Math.cos(a) * (18 + ease * 40), cy - 8 + Math.sin(a) * (18 + ease * 40)); ctx.stroke();
        }
        break;

      case 'sorato': // 翠嵐ドリフト・音速閃舞 — Mach cone shock + 5 emerald sonic trails
        ctx.strokeStyle = '#d4ffea'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(tx + 34 * dir, ty); ctx.lineTo(tx - 42 * dir, ty - 38 * ease); ctx.moveTo(tx + 34 * dir, ty); ctx.lineTo(tx - 42 * dir, ty + 38 * ease); ctx.stroke();
        for (i = 0; i < 5; i++) {
          var oy = (i - 2) * 14;
          drawSlashLine(ctx, tx - 66, ty + oy - 8, tx + 66, ty + oy + 8, 4 * (1 - p * 0.5), '#2cf096', '#e8fff4');
        }
        break;

      case 'lumina': // 星輪オーバードライブ — Double platinum halo + fan of holy light arrows
        for (i = 0; i < 2; i++) {
          ctx.strokeStyle = i === 0 ? '#ffe46a' : '#ffffff'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.ellipse(ax + 12 * dir, ay - 6, 18 + i * 10, 32 + i * 10, 0, 0, Math.PI * 2); ctx.stroke();
        }
        for (i = -2; i <= 2; i++) {
          drawSlashLine(ctx, ax + 12 * dir, ay - 6, cx + 40 * dir, cy - 8 + i * 22, 4 * (1 - p * 0.5), '#ffd84d', '#ffffff');
        }
        break;

      case 'chloe': // 冥炎バーンアウト — Violet-black burnout donut ring + dark flame columns
        ctx.strokeStyle = '#9a3cff'; ctx.lineWidth = 9 * (1 - p * 0.45);
        ctx.beginPath(); ctx.ellipse(cx, cy + 12, 56 * ease, 20 * ease, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f0c8ff'; ctx.lineWidth = 2.5; ctx.stroke();
        for (i = 0; i < 6; i++) {
          a = p * 5 + (Math.PI * 2 * i) / 6;
          px = cx + Math.cos(a) * 46 * ease; py = cy + 12 + Math.sin(a) * 16 * ease;
          ctx.fillStyle = i % 2 ? '#b85eff' : '#4a126e';
          ctx.fillRect(Math.round(px - 6), Math.round(py - 32 * (1 - p * 0.3)), 12, Math.round(32 * (1 - p * 0.3)));
        }
        break;

      case 'gears': // 真鍮ターボクラッシュ — High-pressure steam clouds + brass gear sparks
        drawGear(ctx, tx, ty, 30 * ease, 9, p * 8, '#d9aa4e');
        for (i = 0; i < 6; i++) {
          a = (Math.PI * 2 * i) / 6 + p * 2;
          ctx.fillStyle = 'rgba(232,238,248,' + (0.72 * fade) + ')';
          ctx.beginPath(); ctx.arc(tx + Math.cos(a) * 32 * ease, ty + Math.sin(a) * 24 * ease, 10, 0, Math.PI * 2); ctx.fill();
        }
        drawSlashLine(ctx, ax, ay, tx + 24 * dir, ty, 7 * (1 - p * 0.5), '#e6ba5c', '#ffffff');
        break;

      case 'souga': // 蒼炎神狼・零距離疾風牙 — 4 zigzag azure-flame meteor trails + twin wolf fangs
        var zPts = [[ax, ay], [tx - 44, ty - 38], [tx + 38, ty - 14], [tx - 32, ty + 24], [tx + 46, ty - 28]];
        for (i = 0; i < 4; i++) {
          if (p < i * 0.14) continue;
          drawSlashLine(ctx, zPts[i][0], zPts[i][1], zPts[i + 1][0], zPts[i + 1][1], 6.5 * (1 - p * 0.45), '#1ca8ff', '#dcfaff');
        }
        ctx.fillStyle = '#3ad8ff';
        starBurst(ctx, tx, ty, 28 * Math.sin(p * Math.PI), 10, 6, p * 5); ctx.fill();
        ctx.fillStyle = '#ffffff';
        starBurst(ctx, tx, ty, 15 * Math.sin(p * Math.PI), 5, 6, -p * 5); ctx.fill();
        break;

      default: // BOSS / Enemy heavy skill signature cross-burst
        var ecol = (C.EL_MAP[fx.el] && C.EL_MAP[fx.el].color) || '#ff6e54';
        ctx.strokeStyle = ecol; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(cx, cy - 8, 58 * ease, 28 * ease, 0, 0, Math.PI * 2); ctx.stroke();
        drawSlashLine(ctx, cx - 58, cy - 42, cx + 58, cy + 28, 7 * (1 - p * 0.5), ecol, '#fff8e6');
        drawSlashLine(ctx, cx + 58, cy - 42, cx - 58, cy + 28, 7 * (1 - p * 0.5), ecol, '#fff8e6');
        break;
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
