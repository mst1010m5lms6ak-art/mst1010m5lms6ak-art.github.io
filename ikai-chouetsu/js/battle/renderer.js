/* 異界超越 — 60fps Pixel-Art Canvas 2D Battle Renderer (ZERO shadowBlur, ZERO ctx.filter, ZERO full-screen flash!)
 * Shows at a glance: Turn order strip, Actor->Target skill banner, Targeting arc & reticle,
 * Silky delayed-trail HP/Shield/BREAK gauges, Skill CT dots, Status badges (max 4 +N), Boss header bar */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var C = IKAI.CONST;
  var U = IKAI.UTIL;

  var LOG_W = 380;
  var LOG_H = 240;

  var bgCanvas, fgCanvas, bgCtx, fgCtx;
  var viewW = 380, viewH = 240, dpr = 1;
  var rafId = 0, lastTs = 0, ecoAcc = 0;

  function init() {
    bgCanvas = document.getElementById('canvas-bg');
    fgCanvas = document.getElementById('canvas-fg');
    if (!bgCanvas || !fgCanvas) return;
    // Separate opaque background layer for maximum GPU bandwidth efficiency on iPhone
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
    bgCanvas.width = Math.round(viewW * dpr);
    bgCanvas.height = Math.round(viewH * dpr);
    fgCanvas.width = Math.round(viewW * dpr);
    fgCanvas.height = Math.round(viewH * dpr);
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
      if (ecoAcc < 0.032) return; // Smooth ~30fps power-saving cadence
      dt = ecoAcc;
      ecoAcc = 0;
    }
    IKAI.ENGINE.step(dt);
    drawFrame(ts);
  }

  function drawFrame(ts) {
    if (!bgCtx || !fgCtx) return;
    var b = IKAI.ENGINE.battle;
    if (!b.stage) return;

    var sx = viewW / LOG_W;
    var sy = viewH / LOG_H;
    var shakeX = 0, shakeY = 0;
    if (b.shakeTimer > 0) {
      shakeX = Math.round((Math.random() - 0.5) * b.shakeAmp * 2);
      shakeY = Math.round((Math.random() - 0.5) * b.shakeAmp * 2);
    }

    // 1. Background parallax canvas (integer scale, crisp pixels + lightweight ambient particles)
    var stCfg = IKAI.STATE.get();
    var isEcoMode = Boolean(stCfg && stCfg.settings && stCfg.settings.smoothMode === 'eco');
    bgCtx.save();
    bgCtx.setTransform(dpr * sx, 0, 0, dpr * sy, shakeX * dpr, shakeY * dpr);
    IKAI.BG.render(bgCtx, LOG_W, LOG_H, b.stage.theme, b.scrollX);
    if (IKAI.BG.renderAmbient) IKAI.BG.renderAmbient(bgCtx, LOG_W, LOG_H, b.stage.theme, ts, isEcoMode);
    bgCtx.restore();

    // 2. Foreground battle & HUD canvas
    fgCtx.setTransform(1, 0, 0, 1, 0, 0);
    fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
    fgCtx.save();
    fgCtx.setTransform(dpr * sx, 0, 0, dpr * sy, shakeX * dpr, shakeY * dpr);
    fgCtx.imageSmoothingEnabled = false;

    // Grounded aiming arc / targeting lines behind sprites when an action is underway
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawTargetingLines(fgCtx, b.activeUnit, b.activeSkill, b.activeTargets, ts);
    }

    // Depth-sorted unit sprites (by Y position for clean 2.5D HD-2D overlap)
    var units = b.allies.concat(b.foes).slice().sort(function (a, b2) { return a.y - b2.y; });
    for (var i = 0; i < units.length; i++) {
      if (units[i].alive) drawUnit(fgCtx, units[i], b.activeUnit === units[i], ts);
    }

    // Active target reticles over sprites
    if (b.phase === 'action' && b.activeUnit && b.activeTargets.length) {
      drawReticles(fgCtx, b.activeSkill, b.activeTargets, ts);
    }

    // Particles (bike exhaust sparks & dust)
    for (var p = 0; p < b.particles.length; p++) {
      var pr = b.particles[p];
      fgCtx.globalAlpha = Math.max(0, pr.life / pr.maxLife);
      fgCtx.fillStyle = pr.color;
      fgCtx.fillRect(Math.round(pr.x), Math.round(pr.y), pr.size, pr.size);
    }
    fgCtx.globalAlpha = 1;

    // Unit foot HUDs (non-overlapping HP + delayed trail + Shield + BREAK + CT dots + status badges max 4/+N)
    for (var j = 0; j < units.length; j++) {
      if (units[j].alive) drawUnitHud(fgCtx, units[j]);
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

    // Floating pixel bitmap numbers (CRIT / WEAK / RESIST / BREAK / +HEAL)
    for (var k = 0; k < b.popups.length; k++) {
      var pp = b.popups[k];
      fgCtx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 2.2);
      U.drawPixelText(fgCtx, pp.text, pp.x, pp.y, pp.scale, pp.color, '#0a0c14', 'center');
    }
    fgCtx.globalAlpha = 1;

    // Reset shake before drawing crisp HUD overlays
    fgCtx.restore();
    fgCtx.save();
    fgCtx.setTransform(dpr * sx, 0, 0, dpr * sy, 0, 0);
    fgCtx.imageSmoothingEnabled = false;

    drawTurnOrderBar(fgCtx, b);
    drawWaveAndScore(fgCtx, b);

    // Boss dedicated grand bar (clearly identifies solo boss!)
    if (b.foes.length === 1 && b.foes[0].isBoss && b.foes[0].alive) {
      drawBossBar(fgCtx, b.foes[0], b);
    }

    // Clear "Actor -> Target : Skill Name" mid-top ribbon during action
    if (b.actionBanner) {
      drawActionBanner(fgCtx, b.actionBanner);
    }

    // Marching badge while scrolling between waves (drops cleanly below boss HP bar when boss is present!)
    if (b.moving) {
      var hasBossRow = b.foes.length === 1 && b.foes[0].isBoss && b.foes[0].alive;
      var my = hasBossRow ? 58 : 30;
      fgCtx.fillStyle = 'rgba(12, 17, 28, 0.82)';
      fgCtx.fillRect(LOG_W / 2 - 48, my, 96, 15);
      fgCtx.strokeStyle = '#d6aa52';
      fgCtx.lineWidth = 1;
      fgCtx.strokeRect(LOG_W / 2 - 48.5, my + 0.5, 97, 14);
      fgCtx.fillStyle = '#ffe89e';
      fgCtx.font = 'bold 9px "BIZ UDGothic", monospace';
      fgCtx.textAlign = 'center';
      fgCtx.textBaseline = 'middle';
      fgCtx.fillText(hasBossRow ? '▶ 頭目と接敵中' : '▶ 街道を移動中', LOG_W / 2, my + 8);
    }

    fgCtx.restore();
  }

  function drawUnit(ctx, u, isActive, ts) {
    var x = Math.round(u.x + u.lunge);
    var y = Math.round(u.y);
    var hurtOff = u.hurtT > 0 ? ((Math.floor(ts / 35) % 2) ? -3 : 3) : 0;

    // Ground contact shadow + active-turn golden halo ring!
    var shRx = u.isBoss ? 34 : (u.isBike ? 22 : 13);
    ctx.fillStyle = 'rgba(8, 10, 18, 0.52)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, shRx, u.isBoss ? 7 : 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isActive) {
      var pulse = 1 + Math.sin(ts * 0.015) * 0.08;
      ctx.strokeStyle = u.side === 'ally' ? '#ffe078' : '#ff7b6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, (shRx + 4) * pulse, (u.isBoss ? 9 : 6) * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Select sprite frame by animation state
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
    var scale = u.kind === 'boss' ? (rect.sw >= 96 ? 1.18 : 1.15) : (u.isBike ? 1.05 : 1.0);
    var dw = Math.round(rect.sw * scale);
    var dh = Math.round(rect.sh * scale);
    var flip = (u.kind === 'hero' && u.side === 'foe'); // Arena rival heroes face left!

    ctx.save();
    ctx.translate(x + hurtOff, y + 2);
    if (flip) ctx.scale(-1, 1);
    if (u.broken) ctx.globalAlpha = 0.82 + Math.sin(ts * 0.02) * 0.14;
    ctx.drawImage(rect.img, rect.sx, rect.sy, rect.sw, rect.sh, Math.round(-dw / 2), -dh + 4, dw, dh);
    ctx.restore();

    // Soft barrier ring indicator
    if (u.shieldBar > 0) {
      ctx.strokeStyle = 'rgba(110, 232, 255, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y - Math.round(dh * 0.42), Math.round(dw * 0.46), Math.round(dh * 0.46), 0, 0, Math.PI * 2);
      ctx.stroke();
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
    ctx.lineDashOffset = -(ts * 0.04);
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t.alive || t === actor) continue;
      ctx.beginPath();
      ctx.moveTo(Math.round(actor.x), Math.round(actor.y - 16));
      var mx = (actor.x + t.x) * 0.5;
      var my = Math.min(actor.y, t.y) - 42;
      ctx.quadraticCurveTo(mx, my, Math.round(t.x), Math.round(t.y - (t.isBoss ? 24 : 16)));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawReticles(ctx, skill, targets, ts) {
    var col = skill.dmgType === 'heal' ? '#7ef5ad' : skill.dmgType === 'buff' ? '#ffe57f' : '#ff6b57';
    var r = 10 + Math.sin(ts * 0.025) * 2;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t.alive) continue;
      var cx = Math.round(t.x);
      var cy = Math.round(t.y - (t.isBoss ? 30 : 18));
      var rr = t.isBoss ? r + 8 : r;
      ctx.beginPath();
      ctx.moveTo(cx - rr, cy - 3); ctx.lineTo(cx - rr, cy - rr); ctx.lineTo(cx - 3, cy - rr);
      ctx.moveTo(cx + 3, cy - rr); ctx.lineTo(cx + rr, cy - rr); ctx.lineTo(cx + rr, cy - 3);
      ctx.moveTo(cx - rr, cy + 3); ctx.lineTo(cx - rr, cy + rr); ctx.lineTo(cx - 3, cy + rr);
      ctx.moveTo(cx + 3, cy + rr); ctx.lineTo(cx + rr, cy + rr); ctx.lineTo(cx + rr, cy + 3);
      ctx.stroke();
    }
  }

  function drawUnitHud(ctx, u) {
    if (u.isBoss) {
      // Boss has the grand top bar; keep only clean status badges underneath feet
      drawStatusBadges(ctx, u, Math.round(u.x), Math.round(u.y + 8));
      return;
    }
    var w = 36, h = 4;
    var x = Math.round(u.x - w / 2);
    var y = Math.round(u.y + 5);
    var hpR = Math.max(0, Math.min(1, u.dispHp / u.maxHp));
    var trR = Math.max(hpR, Math.min(1, u.trailHp / u.maxHp));

    // HP bar frame + delayed white trail + vivid fill
    ctx.fillStyle = '#090c14';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#202636';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(x, y, Math.round(w * trR), h);
    ctx.fillStyle = u.side === 'ally' ? (hpR > 0.35 ? '#42cc7a' : '#f29a38') : '#e05348';
    ctx.fillRect(x, y, Math.round(w * hpR), h);

    // Shield overlay stripe
    if (u.shieldBar > 0) {
      var shR = Math.min(1, u.shieldBar / u.maxHp);
      ctx.fillStyle = '#6ce6ff';
      ctx.fillRect(x, y, Math.max(2, Math.round(w * shR)), 2);
    }

    var nextY = y + h + 2;
    // Foe BREAK bar
    if (u.side === 'foe' && u.maxBreak > 0) {
      var brR = Math.max(0, Math.min(1, u.dispBreak / u.maxBreak));
      ctx.fillStyle = '#090c14';
      ctx.fillRect(x - 1, nextY - 1, w + 2, 4);
      ctx.fillStyle = u.broken ? '#ffd447' : '#d6993a';
      ctx.fillRect(x, nextY, u.broken ? w : Math.round(w * brR), 2);
      nextY += 4;
    }

    // Ally Skill II / III CT indicator dots (golden = READY, dim = cooling)
    if (u.side === 'ally') {
      var elCol = C.EL_MAP[u.el].color;
      ctx.fillStyle = elCol;
      ctx.fillRect(x, nextY, 4, 3);
      ctx.fillStyle = u.cds[1] <= 0 ? '#78d8ff' : '#3a4660';
      ctx.fillRect(x + 8, nextY, 8, 3);
      ctx.fillStyle = u.cds[2] <= 0 ? '#ffe066' : '#3a4660';
      ctx.fillRect(x + 19, nextY, 10, 3);
      nextY += 5;
    }

    drawStatusBadges(ctx, u, Math.round(u.x), nextY);
  }

  function drawStatusBadges(ctx, u, cx, y) {
    if (!u.statuses.length) return;
    var show = Math.min(4, u.statuses.length);
    var extra = u.statuses.length - show;
    var itemW = 11;
    var totalW = show * itemW + (extra > 0 ? 12 : 0);
    var sx = Math.round(cx - totalW / 2);
    var slotImg = IKAI.ASSETS.images.ui_slots;
    ctx.font = 'bold 6.5px "BIZ UDGothic", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < show; i++) {
      var st = u.statuses[i];
      var def = C.STATUSES[st.id];
      if (!def) continue;
      var bx = sx + i * itemW;
      if (slotImg) {
        // Distinct asset-studio silhouette per kind: Buff=Round Shield(0), Debuff/DoT=Inverted Triangle(1), CC=Hexagon(2)
        var colIdx = def.kind === 'buff' ? 0 : (def.kind === 'cc' ? 2 : 1);
        ctx.drawImage(slotImg, colIdx * 32 + 8, 40, 16, 16, bx, y, 10, 10);
      } else {
        ctx.fillStyle = def.kind === 'buff' ? '#1f6e49' : (def.kind === 'cc' ? '#5e2a85' : '#85282e');
        ctx.fillRect(bx, y, 10, 10);
      }
      ctx.fillStyle = '#fffaf0';
      ctx.fillText(def.short, bx + 5, y + 4.8);
    }
    if (extra > 0) {
      ctx.fillStyle = '#141a28';
      ctx.fillRect(sx + show * itemW, y, 12, 10);
      ctx.strokeStyle = '#d6aa52';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(sx + show * itemW + 0.4, y + 0.4, 11.2, 9.2);
      ctx.fillStyle = '#ffe082';
      ctx.fillText('+' + extra, sx + show * itemW + 6, y + 5.2);
    }
  }

  function drawTurnOrderBar(ctx, b) {
    var order = IKAI.ENGINE.getTurnOrder(7);
    if (!order.length) return;
    ctx.fillStyle = 'rgba(11, 15, 24, 0.86)';
    ctx.fillRect(6, 4, 210, 22);
    ctx.strokeStyle = '#c99d44';
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 4.5, 209, 21);

    ctx.fillStyle = '#e8c670';
    ctx.font = 'bold 7px "BIZ UDGothic", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('行動順', 10, 15);

    for (var i = 0; i < order.length; i++) {
      var u = order[i];
      var bx = 38 + i * 25;
      var isFirst = (i === 0);
      ctx.fillStyle = u.side === 'ally' ? (isFirst ? '#2d589c' : '#1b2b4a') : (isFirst ? '#8c2c2c' : '#3d1c24');
      ctx.fillRect(bx, 6, 22, 18);
      ctx.strokeStyle = isFirst ? '#ffe588' : (u.side === 'ally' ? '#6ca2e6' : '#d9665b');
      ctx.lineWidth = isFirst ? 1.5 : 1;
      ctx.strokeRect(bx + 0.5, 6.5, 21, 17);
      var rect = IKAI.ASSETS.getSpriteRect(u.kind, u.id, 0);
      if (rect && rect.img) {
        var cw = Math.min(rect.sw, u.isBike ? 40 : rect.sw);
        var ch = Math.min(rect.sh, Math.round(rect.sh * 0.7));
        ctx.drawImage(rect.img, rect.sx + Math.round((rect.sw - cw) * 0.4), rect.sy, cw, ch, bx + 2, 7, 18, 16);
      }
      // Tiny element corner pip
      ctx.fillStyle = C.EL_MAP[u.el].color;
      ctx.fillRect(bx + 1, 7, 3, 3);
    }
  }

  function drawWaveAndScore(ctx, b) {
    var rx = LOG_W - 6;
    ctx.fillStyle = 'rgba(11, 15, 24, 0.86)';
    if (b.mode === 'assault') {
      ctx.fillRect(rx - 122, 4, 122, 22);
      ctx.strokeStyle = '#d6aa52';
      ctx.strokeRect(rx - 121.5, 4.5, 121, 21);
      U.drawPixelText(ctx, 'PT ' + b.assaultScore, rx - 6, 11, 1, '#ffe066', '#090c12', 'right');
    } else {
      ctx.fillRect(rx - 86, 4, 86, 22);
      ctx.strokeStyle = b.stage.isBossStage && b.waveIdx === b.totalWaves - 1 ? '#e85d4a' : '#7c8da8';
      ctx.strokeRect(rx - 85.5, 4.5, 85, 21);
      var label = b.mode === 'arena' ? 'ARENA' : ('WAVE ' + (b.waveIdx + 1) + '/' + b.totalWaves);
      U.drawPixelText(ctx, label, rx - 43, 11, 1, '#fff0c2', '#090c12', 'center');
    }
  }

  function drawBossBar(ctx, boss, b) {
    var x = 16, y = 30, w = LOG_W - 32, h = 24;
    ctx.fillStyle = 'rgba(26, 12, 18, 0.90)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#e05d4d';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // Boss Name + Element + Phase pips + CC DR badge
    ctx.font = 'bold 9px "BIZ UDGothic", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffe5c4';
    var drLabels = ['CC:100%', 'CC:50%', 'CC:25%', 'CC:耐性'];
    var phStr = boss.bossPhases > 1 ? (' [段階' + boss.curPhase + '/' + boss.bossPhases + ']') : '';
    ctx.fillText('【頭目】' + boss.name + phStr, x + 5, y + 2);

    ctx.textAlign = 'right';
    var ultReady = boss.skills.length >= 3 && boss.cds[2] <= 0 && !boss.hasStatus('silence') && !boss.broken;
    if (ultReady) {
      ctx.fillStyle = '#ffd666';
      ctx.font = 'bold 7.5px "BIZ UDGothic", monospace';
      ctx.fillText('▲強撃予兆  ' + drLabels[Math.min(3, boss.ccDrStage)], x + w - 5, y + 3);
    } else {
      ctx.fillStyle = boss.ccDrStage >= 3 ? '#ff9480' : '#9be8ff';
      ctx.font = 'bold 7.5px "BIZ UDGothic", monospace';
      ctx.fillText(drLabels[Math.min(3, boss.ccDrStage)], x + w - 5, y + 3);
    }

    // HP bar (or endless gauge for Total Assault)
    var bx = x + 5, by = y + 13, bw = w - 68, bh = 6;
    ctx.fillStyle = '#090c12';
    ctx.fillRect(bx, by, bw, bh);
    if (b.mode === 'assault') {
      ctx.fillStyle = '#c45be6';
      ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    } else {
      var r = Math.max(0, Math.min(1, boss.dispHp / boss.maxHp));
      var tr = Math.max(r, Math.min(1, boss.trailHp / boss.maxHp));
      ctx.fillStyle = '#f5e6d0';
      ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * tr), bh - 2);
      ctx.fillStyle = '#e04238';
      ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * r), bh - 2);
    }

    // BREAK shield indicator on right of boss bar
    var sx = bx + bw + 5, sw = 53;
    ctx.fillStyle = '#090c12';
    ctx.fillRect(sx, by, sw, bh);
    if (boss.broken) {
      ctx.fillStyle = '#ffd942';
      ctx.fillRect(sx + 1, by + 1, sw - 2, bh - 2);
      ctx.fillStyle = '#1f1404';
      ctx.textAlign = 'center';
      ctx.fillText('BREAK', sx + sw / 2, by - 0.5);
    } else {
      var br = boss.maxBreak > 0 ? (boss.dispBreak / boss.maxBreak) : 0;
      ctx.fillStyle = '#e6a036';
      ctx.fillRect(sx + 1, by + 1, Math.round((sw - 2) * br), bh - 2);
      ctx.fillStyle = '#fff5d6';
      ctx.textAlign = 'center';
      ctx.fillText('盾 ' + boss.curBreak + '/' + boss.maxBreak, sx + sw / 2, by - 0.5);
    }
  }

  function drawActionBanner(ctx, ab) {
    // Auto-hide while slim cut-in strip is visible to prevent double-banner clutter!
    if (IKAI.ENGINE.battle.cutinActive) return;
    var hasBoss = IKAI.ENGINE.battle.foes.length === 1 && IKAI.ENGINE.battle.foes[0].isBoss && IKAI.ENGINE.battle.foes[0].alive;
    var y = hasBoss ? 56 : 29;
    var w = 264, h = 19, x = Math.round((LOG_W - w) / 2);
    ctx.fillStyle = ab.actorSide === 'ally' ? 'rgba(16, 28, 52, 0.92)' : 'rgba(54, 16, 24, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ab.isUlt ? '#ffe278' : (ab.actorSide === 'ally' ? '#6ca8eb' : '#e86f5e');
    ctx.lineWidth = ab.isUlt ? 1.6 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // Draw crisp asset-studio skill-type icon inside banner left
    var icoImg = IKAI.ASSETS.images.ui_icons;
    if (icoImg) {
      var ic = ab.dmgType === 'mag' ? [11, 0] : ab.dmgType === 'heal' ? [11, 4] : ab.dmgType === 'buff' ? [4, 4] : [10, 0];
      ctx.drawImage(icoImg, ic[0] * 16, ic[1] * 16, 16, 16, x + 5, y + 3, 13, 13);
    }
    ctx.font = 'bold 9.5px "BIZ UDGothic", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e8';
    ctx.fillText(ab.actorName + ' → ' + ab.targetText + ' ｜ ' + ab.skillName, LOG_W / 2 + 6, y + h / 2 + 0.5);
  }

  IKAI.RENDERER = Object.freeze({
    init: init,
    resize: resize,
    startLoop: startLoop,
    stopLoop: stopLoop
  });
})(window);
