(function (SL) {
  'use strict';

  var LW = 384;
  var LH = 232;
  var WORLD_STRIP_H = 280; // 4-band parallax strip: Sky(104) + Far(72) + Mid(48) + Ground(56)
  var curCanvasH = 232;

  var canvas = null;
  var ctx = null;
  var scratch = null;
  var sctx = null;

  var imgs = {};
  var rafId = null;
  var lastTs = 0;
  var idleAccum = 0;

  var scene = {
    mode: 'home', // 'home' | 'battle' | 'prep' | 'unit' | 'arena_search' | 'summon' | 'awaken' | 'result'
    bgSheet: 'main',
    bgIdx: 0,
    scrollX: 0,
    time: 0,
    partyIds: [],
    foeIds: [],
    unitDef: null,
    unitAnim: 'idle',
    // Cutscene states
    search: null,
    summon: null,
    awaken: null,
    result: null
  };

  function loadImage(key, src) {
    if (imgs[key]) return imgs[key];
    var im = new Image();
    im.decoding = 'async';
    im.src = src;
    imgs[key] = im;
    return im;
  }

  function preloadAll() {
    for (var h = 0; h < 4; h++) loadImage('h' + h, './assets/atlas_h' + h + '.png');
    for (var e = 0; e < 2; e++) loadImage('e' + e, './assets/atlas_e' + e + '.png');
    for (var b = 0; b < 5; b++) loadImage('b' + b, './assets/atlas_b' + b + '.png');
    loadImage('vfx_common', './assets/vfx_common.png');
    loadImage('vfx_ult', './assets/vfx_ult_parts.png');
    loadImage('ui_icons', './assets/ui_icons.png');
    loadImage('bg_main', './assets/bg_main.png');
    loadImage('bg_special', './assets/bg_special.png');
  }

  function ready(im) { return !!(im && im.complete && im.naturalWidth > 0); }

  function init(canvasEl) {
    canvas = canvasEl;
    canvas.width = LW;
    canvas.height = LH;
    ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = false;

    scratch = document.createElement('canvas');
    scratch.width = 144;
    scratch.height = 144;
    sctx = scratch.getContext('2d');
    sctx.imageSmoothingEnabled = false;

    preloadAll();
    startLoop();
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') stopLoop();
    else { lastTs = performance.now(); startLoop(); }
  });

  // Draw crisp outlined pixel text on Canvas (using our custom pixel font CSS family!)
  function drawPxText(text, x, y, size, color, align, outline) {
    ctx.font = size + 'px "SloppersPx", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    var ix = x | 0, iy = y | 0;
    if (outline !== false) {
      ctx.fillStyle = '#0c0e14';
      ctx.fillText(text, ix - 1, iy);
      ctx.fillText(text, ix + 1, iy);
      ctx.fillText(text, ix, iy - 1);
      ctx.fillText(text, ix, iy + 1);
    }
    ctx.fillStyle = color || '#eef2f6';
    ctx.fillText(text, ix, iy);
  }

  function setCanvasLogicalHeight(h) {
    if (!canvas || curCanvasH === h) return;
    curCanvasH = h;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;
  }

  // Draw Seamless 4-Layer Rightward-Scrolling Parallax Background + Lightweight Biome Particles
  function drawBackground(sheet, idx, scrollX, logicalH) {
    var ch = logicalH || curCanvasH;
    var im = imgs[sheet === 'special' ? 'bg_special' : 'bg_main'];
    if (!ready(im)) {
      ctx.fillStyle = '#181e28';
      ctx.fillRect(0, 0, LW, ch);
      return;
    }
    var baseY = (idx || 0) * WORLD_STRIP_H;
    var dy = ch - 232; // Shifts horizon smoothly when logicalH = 168 (diorama) vs 232 (battle)

    function drawWrapBand(srcY, srcH, dstY, dstH, spd) {
      var off = ((scrollX * spd) % LW + LW) % LW | 0;
      if (off === 0) {
        ctx.drawImage(im, 0, srcY, LW, srcH, 0, dstY, LW, dstH);
      } else {
        ctx.drawImage(im, LW - off, srcY, off, srcH, 0, dstY, off, dstH);
        ctx.drawImage(im, 0, srcY, LW - off, srcH, off, dstY, LW - off, dstH);
      }
    }

    // Band 0: Sky + Celestial + High Clouds (0.06x drift)
    drawWrapBand(baseY, 104, 0, Math.max(88, 128 + dy), 0.06);
    // Band 1: Far Mountains / Skyline / Harbor / Foundry / Orbital / Rift (0.28x parallax)
    drawWrapBand(baseY + 104, 72, 66 + dy, 72, 0.28);
    // Band 2: Midground Landmarks & Props (0.58x parallax)
    drawWrapBand(baseY + 176, 48, 128 + dy, 48, 0.58);
    // Band 3: Foreground Perspective Road & Curb (1.00x parallax)
    drawWrapBand(baseY + 224, 56, 176 + dy, 56, 1.00);

    // Lightweight 10-particle biome atmosphere (zero GPU/thermal cost, 60fps alive world!)
    drawBiomeParticles(sheet, idx || 0, scene.time, scrollX, ch);
  }

  function drawBiomeParticles(sheet, idx, t, scrollX, ch) {
    var col = '#e8f0c8', vx = 14, vy = 4, w = 2, h = 2;
    if (sheet === 'main') {
      if (idx === 0) { col = 'rgba(236, 246, 178, 0.65)'; vx = 18; vy = 5; }        // road: sunlit pollen
      else if (idx === 1) { col = 'rgba(148, 232, 252, 0.55)'; vx = 22; vy = -3; }  // harbor: sea mist
      else if (idx === 2) { col = 'rgba(255, 166, 68, 0.72)'; vx = 12; vy = -16; }  // foundry: embers
      else if (idx === 3) { col = 'rgba(104, 234, 224, 0.45)'; vx = 26; vy = 58; w = 1; h = 5; } // neon: rain
      else if (idx === 4) { col = 'rgba(248, 228, 132, 0.65)'; vx = 8; vy = -6; }   // orbital: stardust
      else { col = 'rgba(244, 190, 96, 0.68)'; vx = 10; vy = -12; }                 // rift: runic dust
    } else {
      if (idx === 1) { col = 'rgba(255, 138, 66, 0.72)'; vx = 14; vy = -18; }
      else if (idx === 2 || idx === 5) { col = 'rgba(128, 242, 232, 0.62)'; vx = 9; vy = -9; }
      else { col = 'rgba(248, 224, 146, 0.52)'; vx = 14; vy = 4; }
    }
    ctx.fillStyle = col;
    for (var i = 0; i < 10; i++) {
      var px = ((i * 41 + t * vx + scrollX * 0.45) % LW + LW) % LW;
      var py = ((i * 23 + t * vy + Math.sin(t * 2 + i) * 6) % (ch - 26) + (ch - 26)) % (ch - 26) + 8;
      ctx.fillRect(px | 0, py | 0, w, h);
    }
  }

  // Draw a unit frame from packed atlases (supports flipX, hit-flash via scratch source-atop, silhouette reveal, scale)
  function drawUnitSprite(category, spriteIdx, anim, animTime, cx, footY, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var flipX = !!opts.flipX;
    var im, sx, sy, sw, sh;

    if (category === 'hero') {
      var ha = Math.floor(spriteIdx / 10);
      var hslot = spriteIdx % 10;
      im = imgs['h' + ha];
      var hRow = anim === 'walk' ? 1 : anim === 'attack' ? 2 : anim === 'ultimate' ? 3 : 0;
      var hFps = anim === 'walk' ? 16 : anim === 'attack' ? 32 : anim === 'ultimate' ? 36 : 11;
      var hCnt = anim === 'walk' ? 12 : anim === 'attack' ? 24 : anim === 'ultimate' ? 32 : 16;
      var hf = (anim === 'attack' || anim === 'ultimate') ? Math.min(hCnt - 1, Math.floor(animTime * hFps)) : (Math.floor(animTime * hFps) % hCnt);
      sx = hf * 48; sy = (hslot * 4 + hRow) * 48; sw = 48; sh = 48;
    } else if (category === 'enemy') {
      var ea = Math.floor(spriteIdx / 20);
      var eslot = spriteIdx % 20;
      im = imgs['e' + ea];
      var eRow = anim === 'attack' || anim === 'ultimate' ? 1 : 0;
      var eFps = eRow === 1 ? 30 : 11;
      var eCnt = eRow === 1 ? 24 : 16;
      var ef = eRow === 1 ? Math.min(eCnt - 1, Math.floor(animTime * eFps)) : (Math.floor(animTime * eFps) % eCnt);
      sx = ef * 48; sy = (eslot * 2 + eRow) * 48; sw = 48; sh = 48;
    } else {
      var ba = Math.floor(spriteIdx / 4);
      var bslot = spriteIdx % 4;
      im = imgs['b' + ba];
      var bBase = anim === 'attack' ? 16 : anim === 'ultimate' ? 40 : 0;
      var bCnt = anim === 'attack' ? 24 : anim === 'ultimate' ? 32 : 16;
      var bFps = anim === 'attack' ? 28 : anim === 'ultimate' ? 34 : 11;
      var bf = (anim === 'attack' || anim === 'ultimate') ? Math.min(bCnt - 1, Math.floor(animTime * bFps)) : (Math.floor(animTime * bFps) % bCnt);
      var lin = bBase + bf;
      var bx = (bslot % 2) * 1296;
      var by = Math.floor(bslot / 2) * 1152;
      sx = bx + (lin % 9) * 144;
      sy = by + Math.floor(lin / 9) * 144;
      sw = 144; sh = 144;
    }

    if (!ready(im)) return;

    var dw = Math.round(sw * scale);
    var dh = Math.round(sh * scale);
    var dx = Math.round(cx - dw * 0.5);
    var dy = Math.round(footY - dh + (category === 'boss' ? 8 : 2) * scale);

    // Crisp 2-tier pixel oval ground shadow (grounds every character & boss on the road!)
    if (opts.shadow !== false) {
      var rx = Math.round(dw * (category === 'boss' ? 0.36 : 0.30));
      var ry = Math.round(category === 'boss' ? 9 : 5);
      var sy0 = (footY - Math.floor(ry * 0.5)) | 0;
      ctx.fillStyle = 'rgba(6, 9, 15, 0.34)';
      ctx.fillRect((cx - rx) | 0, sy0, rx * 2, ry);
      ctx.fillStyle = 'rgba(6, 9, 15, 0.56)';
      ctx.fillRect((cx - rx + 3) | 0, sy0 - 1, Math.max(4, rx * 2 - 6), ry + 2);
    }

    // Pixel dissolve on KO (ZERO death sprite!)
    if (opts.dissolve && opts.dissolve > 0) {
      var prog = opts.dissolve;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      var bands = 6;
      for (var bi = 0; bi < bands; bi++) {
        var bH = Math.ceil(sh / bands);
        var lift = Math.round(prog * (16 + bi * 5));
        var spread = Math.round(((bi % 2 === 0 ? -1 : 1) * prog * 10));
        ctx.drawImage(im, sx, sy + bi * bH, sw, bH, (dx + spread) | 0, (dy + bi * bH * scale - lift) | 0, dw, Math.ceil(bH * scale));
      }
      ctx.restore();
      return;
    }

    // Hit-flash or silhouette reveal using scratch canvas source-atop (100% file:// safe, zero getImageData!)
    if (opts.tintColor) {
      sctx.clearRect(0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-over';
      sctx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = opts.tintColor;
      sctx.fillRect(0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-over';

      ctx.save();
      if (flipX) {
        ctx.translate(cx * 2, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(scratch, 0, 0, sw, sh, dx | 0, dy | 0, dw, dh);
      ctx.restore();
      return;
    }

    ctx.save();
    if (flipX) {
      ctx.translate(cx * 2, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(im, sx, sy, sw, sh, dx | 0, dy | 0, dw, dh);
    ctx.restore();
  }

  function drawIcon(col, row, x, y, size) {
    var im = imgs.ui_icons;
    if (!ready(im)) return;
    var s = size || 16;
    ctx.drawImage(im, col * 16, row * 16, 16, 16, x | 0, y | 0, s, s);
  }

  function drawVfx(v) {
    var prog = Math.min(1, v.age / Math.max(0.01, v.dur));
    if (v.kind === 'ground_ring') {
      var r = Math.round(6 + prog * (v.maxR || 28));
      var ry = Math.max(3, Math.round(r * 0.36));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.9);
      ctx.strokeStyle = v.color || '#f2cc52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, v.y | 0, r, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, v.y | 0, Math.max(2, r - 3), Math.max(1, ry - 1), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (v.kind === 'ult_cast') {
      var rad = Math.round(28 * (1 - prog * 0.5));
      ctx.save();
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
      ctx.strokeStyle = v.color || '#f2cc52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, (v.y + 16) | 0, rad, Math.max(4, Math.round(rad * 0.35)), 0, 0, Math.PI * 2);
      ctx.stroke();
      // Rising energy motes around caster
      ctx.fillStyle = '#ffffff';
      for (var m = 0; m < 6; m++) {
        var ang = m * 1.047 + prog * 4.5;
        var mx = v.x + Math.cos(ang) * (10 + (1 - prog) * 14);
        var my = v.y + 10 - prog * 34 + Math.sin(ang) * 4;
        ctx.fillRect(mx | 0, my | 0, 2, 3);
      }
      ctx.restore();
      return;
    }
    if (v.kind === 'sparks') {
      var cnt = v.count || 5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      for (var si = 0; si < cnt; si++) {
        var sa = ((v.seed || 1) + si * 2.399);
        var dist = 5 + prog * (22 + (si % 3) * 7);
        var sx = v.x + Math.cos(sa) * dist;
        var sy = v.y + Math.sin(sa) * dist * 0.72 - prog * 5;
        ctx.fillStyle = si % 2 === 0 ? '#ffffff' : (v.color || '#ffe468');
        ctx.fillRect(sx | 0, sy | 0, 3, 2);
      }
      ctx.restore();
      return;
    }
    var im = imgs[v.sheet === 'ult' ? 'vfx_ult' : 'vfx_common'];
    if (!ready(im)) return;
    var f = Math.min(7, Math.floor(prog * 8));
    var sz = Math.round(48 * (v.scale || 1));
    ctx.drawImage(im, f * 48, v.row * 48, 48, 48, (v.x - sz * 0.5) | 0, (v.y - sz * 0.5) | 0, sz, sz);
  }

  // Draw compact overhead HP/BREAK/Status bar on battle field
  function drawUnitMiniHud(u) {
    if (!u.alive) return;
    var isBoss = u.category === 'boss';
    var w = isBoss ? 86 : 36;
    var x = (u.x - w * 0.5) | 0;
    var y = (u.y - (isBoss ? 118 : 44)) | 0;

    // HP Bar
    ctx.fillStyle = '#0c0e14';
    ctx.fillRect(x - 1, y - 1, w + 2, 6);
    ctx.fillStyle = '#242a34';
    ctx.fillRect(x, y, w, 4);
    var hpW = Math.max(0, Math.round((u.hp / u.maxHp) * w));
    ctx.fillStyle = u.side === 'ally' ? (u.hp / u.maxHp < 0.3 ? '#f06848' : '#4ad684') : '#e6584c';
    ctx.fillRect(x, y, hpW, 4);

    // Foe BREAK Bar
    if (u.side === 'foe' && u.breakMax > 0) {
      ctx.fillStyle = '#0c0e14';
      ctx.fillRect(x - 1, y + 5, w + 2, 4);
      ctx.fillStyle = '#1c222c';
      ctx.fillRect(x, y + 6, w, 2);
      if (u.broken > 0) {
        ctx.fillStyle = '#62e6ff';
        ctx.fillRect(x, y + 6, w, 2);
      } else {
        var bw = Math.round((u.breakVal / u.breakMax) * w);
        ctx.fillStyle = '#f2b846';
        ctx.fillRect(x, y + 6, bw, 2);
      }
    }

    // Status Ailment & Buff Micro-icons (fixed max 4 to prevent clutter)
    var ix = x;
    var iy = y - 12;
    var shown = 0;
    var aKeys = Object.keys(u.ailments);
    for (var i = 0; i < aKeys.length && shown < 4; i++, shown++) {
      var st = SL.DataCore.STATUS_BY_ID[aKeys[i]];
      if (st) drawIcon(st.ico, 2, ix + shown * 10, iy, 10);
    }
    var bKeys = Object.keys(u.buffs);
    var hasGood = false, hasBad = false;
    for (var j = 0; j < bKeys.length; j++) {
      var bd = SL.DataCore.BUFF_DEFS[bKeys[j]];
      if (bd && bd.good) hasGood = true; else hasBad = true;
    }
    if (hasGood && shown < 4) { drawIcon(10, 2, ix + shown * 10, iy, 10); shown++; }
    if (hasBad && shown < 4) { drawIcon(11, 2, ix + shown * 10, iy, 10); shown++; }
  }

  // Render Active Battle Scene (Strict Layer Order: BG -> Dim -> Ground VFX -> Sprites -> Impact VFX -> HP/BREAK HUD -> FCT!)
  function renderBattle(dt) {
    var b = SL.Battle.get();
    if (!b) return;
    setCanvasLogicalHeight(232);
    drawBackground(b.stage.bgSheet, b.stage.bgIdx, b.scrollX, 232);

    // Subtle theatrical dark focus behind Skill-3 activation (NO full-screen white flash, NO screen shake!)
    if (b.phase === 'action' && b.action && b.action.isUlt) {
      ctx.fillStyle = 'rgba(6, 10, 18, 0.28)';
      ctx.fillRect(0, 0, LW, 232);
    }

    // Draw target focus dotted line & target ground brackets when an action is executing
    if (b.phase === 'action' && b.action && b.action.targets) {
      var act = b.action;
      ctx.fillStyle = act.sk.type === 'heal' ? '#62ec9c' : (act.sk.type === 'buff' ? '#f4d468' : '#ff9c54');
      act.targets.forEach(function (t) {
        if (!t.alive) return;
        var bw = t.category === 'boss' ? 36 : 16;
        ctx.fillRect((t.x - bw) | 0, (t.y - 3) | 0, 6, 2);
        ctx.fillRect((t.x + bw - 6) | 0, (t.y - 3) | 0, 6, 2);
        var steps = 10;
        for (var s = 1; s < steps; s++) {
          var lx = act.actor.x + (t.x - act.actor.x) * (s / steps);
          var ly = (act.actor.y - 20) + ((t.y - 20) - (act.actor.y - 20)) * (s / steps);
          ctx.fillRect(lx | 0, ly | 0, 3, 2);
        }
      });
    }

    // Advance VFX timers & draw GROUND-LAYER VFX (ground_ring / ult_cast) BELOW sprites
    for (var vi0 = b.vfxQueue.length - 1; vi0 >= 0; vi0--) {
      var v0 = b.vfxQueue[vi0];
      if (!b.paused) v0.age += dt;
      if (v0.age >= v0.dur) { b.vfxQueue.splice(vi0, 1); continue; }
      if (v0.kind === 'ground_ring' || v0.kind === 'ult_cast') drawVfx(v0);
    }

    // Sort all units by Y for clean 2.5D depth overlapping
    var all = b.allies.concat(b.foes).slice().sort(function (a, c) { return a.y - c.y; });
    for (var i = 0; i < all.length; i++) {
      var u = all[i];
      if (!u.alive && u.koDissolve >= 1) continue;
      var ux = (u.x + u.knockX) | 0;
      var scale = (u.side === 'ally' && b.allies.length > 4) ? 0.85 : 1.0;
      var tint = u.flashTimer > 0 ? u.flashColor : null;
      if (b.action && b.action.actor === u) ux += (u.side === 'ally' ? -8 : 8);
      drawUnitSprite(u.category, u.spriteIdx, u.anim, u.animTime, ux, u.y, {
        scale: scale,
        flipX: !!u.isArenaHero,
        tintColor: tint,
        dissolve: !u.alive ? u.koDissolve : 0
      });
    }

    // Draw OVERLAY VFX (impact bursts, Skill-3 pixel art, directional sparks) ABOVE sprites
    for (var vi = 0; vi < b.vfxQueue.length; vi++) {
      var v = b.vfxQueue[vi];
      if (v.kind !== 'ground_ring' && v.kind !== 'ult_cast') drawVfx(v);
    }

    // Draw ALL HP/BREAK/Ailment Mini-HUDs ABOVE VFX so health & BREAK bars are NEVER obscured!
    for (var hi = 0; hi < all.length; hi++) {
      drawUnitMiniHud(all[hi]);
    }

    // Update & render FCT (Floating Combat Text & Multi-hit cumulative ticker — strict crisp 12px!)
    for (var fi = b.fctQueue.length - 1; fi >= 0; fi--) {
      var f = b.fctQueue[fi];
      if (!b.paused) f.age += dt;
      if (f.age >= f.dur) { b.fctQueue.splice(fi, 1); continue; }
      var lift = Math.round((f.age / f.dur) * 18);
      drawPxText(f.text, f.x, f.y - lift, 12, f.color, 'center', true);
    }

    // WAVE / Auto-Repeat status badge inside top corners of battle canvas (crisp 12px!)
    ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
    ctx.fillRect(4, 4, 96, 18);
    ctx.strokeStyle = '#5c7a9e';
    ctx.strokeRect(4.5, 4.5, 95, 17);
    drawPxText('WAVE ' + (b.waveIdx + 1) + '/' + b.waveCount, 10, 7, 12, '#eef2f6', 'left', false);

    if (SL.State.get().autoRepeat && b.stage.mode !== 'arena') {
      ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
      ctx.fillRect(LW - 116, 4, 112, 18);
      ctx.strokeStyle = '#56cca8';
      ctx.strokeRect(LW - 115.5, 4.5, 111, 17);
      drawPxText('周回中 ' + b.repeatCount + '戦目', LW - 110, 7, 12, '#6ce6a4', 'left', false);
    }

    if (b.paused) {
      ctx.fillStyle = 'rgba(10, 14, 22, 0.84)';
      ctx.fillRect(114, 96, 156, 32);
      ctx.strokeStyle = '#f6cc60';
      ctx.strokeRect(114.5, 96.5, 155, 31);
      drawPxText('一時停止中（観察）', 192, 106, 12, '#f8dc7c', 'center', false);
    }

    if (b.phase === 'auto_banner' && b.result) {
      ctx.fillStyle = 'rgba(12, 16, 24, 0.92)';
      ctx.fillRect(32, 68, 320, 82);
      ctx.strokeStyle = '#f6cc60';
      ctx.strokeRect(32.5, 68.5, 319, 81);
      drawPxText('勝利！ 次の周回へ移行中…', 192, 78, 12, '#f8dc7c', 'center', false);
      var gLine = b.result.growthLogs.length
        ? ('成長：' + b.result.growthLogs.map(function (g) { return g.name + ' ' + g.gains.map(function (x) { return x.stat + '+' + x.val; }).join(' '); }).slice(0, 2).join(' / '))
        : '成長抽選：今回上昇なし';
      drawPxText(gLine.slice(0, 25), 192, 102, 12, '#8cf0b4', 'center', false);
      var dLine = '獲得：' + b.result.drops.gold + '貨 装備' + b.result.drops.equips.length + ' 自動売' + b.result.drops.autoSoldCount;
      drawPxText(dLine, 192, 124, 12, '#dce6f0', 'center', false);
    }
  }

  // Home Marching Diorama (Wide 384x168 ZERO-pillarbox canvas! Party walks left, 4-layer parallax flows RIGHT!)
  function renderHome(dt) {
    setCanvasLogicalHeight(168);
    scene.scrollX = (scene.scrollX + dt * 56) % LW;
    drawBackground(scene.bgSheet, scene.bgIdx, scene.scrollX, 168);
    var pIds = scene.partyIds || [];
    var st = SL.State.get();
    var ordered = pIds.slice().sort(function (a, b) {
      var fa = (st && st.heroes[a] && st.heroes[a].fav) ? 0 : 1;
      var fb = (st && st.heroes[b] && st.heroes[b].fav) ? 0 : 1;
      return fa - fb;
    });
    var xs = [106, 172, 238, 304];
    var ys = [142, 152, 145, 155];
    for (var i = 0; i < Math.min(4, ordered.length); i++) {
      var def = SL.Units.HERO_BY_ID[ordered[i]];
      if (!def) continue;
      var isFav = !!(st && st.heroes[ordered[i]] && st.heroes[ordered[i]].fav);
      if (isFav && i === 0) {
        // Subtle golden starlight aura beneath favorite party leader
        ctx.fillStyle = 'rgba(246, 204, 96, 0.55)';
        var spX = (xs[i] + 16 + ((scene.time * 28) % 18)) | 0;
        var spY = (ys[i] - 6 - ((scene.time * 12) % 10)) | 0;
        ctx.fillRect(spX, spY, 2, 2);
        ctx.fillRect(spX + 8, spY + 4, 2, 2);
      }
      drawUnitSprite('hero', def.spriteIdx, 'walk', scene.time + i * 0.14, xs[i], ys[i], { scale: 1.25 });
    }
  }

  // Pre-battle Face-off (Wide 384x168 ZERO-pillarbox canvas!)
  function renderPrep() {
    setCanvasLogicalHeight(168);
    scene.scrollX = (scene.scrollX + 0.3) % LW;
    drawBackground(scene.bgSheet, scene.bgIdx, scene.scrollX, 168);
    var foes = (scene.foeIds || []).map(function (id) { return SL.Units.BOSS_BY_ID[id] || SL.Units.ENEMY_BY_ID[id] || SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var hasBoss = foes.some(function (f) { return f.category === 'boss'; });
    foes.forEach(function (f, i) {
      var fx = f.category === 'boss' ? 92 : (hasBoss ? 150 : 72 + (i % 2) * 44);
      var fy = f.category === 'boss' ? 156 : 124 + i * 14;
      drawUnitSprite(f.category, f.spriteIdx, 'idle', scene.time + i * 0.2, fx, fy, { scale: f.category === 'boss' ? 0.92 : 1.0, flipX: f.category === 'hero' });
    });
    var pIds = scene.partyIds || [];
    var pos = pIds.length > 4
      ? [{x:246,y:116},{x:256,y:130},{x:246,y:144},{x:258,y:158},{x:308,y:120},{x:320,y:134},{x:310,y:148},{x:324,y:160}]
      : [{x:274,y:122},{x:318,y:134},{x:282,y:148},{x:328,y:160}];
    pIds.forEach(function (hid, i) {
      var d = SL.Units.HERO_BY_ID[hid];
      if (!d || !pos[i]) return;
      drawUnitSprite('hero', d.spriteIdx, 'idle', scene.time + i * 0.17, pos[i].x, pos[i].y, { scale: pIds.length > 4 ? 0.80 : 1.0 });
    });
  }

  // Unit Showcase (Wide 384x168 ZERO-pillarbox canvas for Chara / Codex / Arena Candidate!)
  function renderUnit() {
    setCanvasLogicalHeight(168);
    drawBackground(scene.bgSheet, scene.bgIdx, scene.time * 10, 168);
    var d = scene.unitDef;
    if (!d) return;
    // Crisp pedestal highlight ellipse beneath showcase unit
    ctx.fillStyle = 'rgba(246, 204, 96, 0.22)';
    ctx.fillRect(148, 149, 88, 7);
    ctx.fillStyle = 'rgba(104, 224, 240, 0.28)';
    ctx.fillRect(156, 151, 72, 3);
    var sc = d.category === 'boss' ? 0.96 : 2.0;
    var fy = d.category === 'boss' ? 158 : 154;
    drawUnitSprite(d.category, d.spriteIdx, scene.unitAnim || 'idle', scene.time, 192, fy, { scale: sc });
  }

  // Arena Online-Style Radar & Slot Search Animation (~1.2s, NO screen shake / NO full-screen flash)
  function renderArenaSearch(dt) {
    setCanvasLogicalHeight(216);
    var sr = scene.search;
    if (!sr) return;
    sr.elapsed += dt;
    drawBackground('special', 0, sr.elapsed * 30, 216);

    ctx.fillStyle = 'rgba(12, 16, 24, 0.88)';
    ctx.fillRect(32, 20, 320, 176);
    ctx.strokeStyle = '#f0c456';
    ctx.strokeRect(32.5, 20.5, 319, 175);

    drawPxText(sr.elapsed < 1.05 ? '対戦相手を探索中…' : '対戦候補を捕捉！', 192, 32, 12, '#f8dc7c', 'center', false);

    var rx = 64 + Math.round(((sr.elapsed * 260) % 256));
    ctx.fillStyle = '#48dce6';
    ctx.fillRect(rx, 58, 2, 74);

    for (var i = 0; i < 4; i++) {
      var lockT = 0.35 + i * 0.18;
      var sx = 72 + i * 68;
      ctx.fillStyle = '#1b2230';
      ctx.fillRect(sx - 24, 64, 48, 56);
      ctx.strokeStyle = sr.elapsed >= lockT ? '#f6cc60' : '#4a5870';
      ctx.strokeRect(sx - 23.5, 64.5, 47, 55);
      var heroIdx = sr.elapsed >= lockT ? sr.previewIdx[i] : (Math.floor(sr.elapsed * 24 + i * 7) % 40);
      drawUnitSprite('hero', heroIdx, 'idle', scene.time, sx, 114, { scale: 1.0, shadow: false, flipX: true });
      if (sr.elapsed >= lockT && !sr.locked[i]) {
        sr.locked[i] = true;
        SL.Audio.playSe('slot_stop');
      }
    }

    drawPxText('3候補の編成・装備を照合完了', 192, 144, 12, '#a8c2dc', 'center', false);
    if (sr.elapsed >= 1.22 && !sr.done) {
      sr.done = true;
      if (sr.onDone) sr.onDone();
    }
  }

  // Elaborate Pixel Summon Cutscene (ZERO spoiler, crisp bottom nameplate ribbon clear of moon/beam!)
  function renderSummon(dt) {
    setCanvasLogicalHeight(216);
    var sm = scene.summon;
    if (!sm) return;
    sm.elapsed += dt;
    drawBackground('special', 5, sm.elapsed * 18, 216);

    var cur = sm.results[sm.idx];
    if (!cur) return;
    var rar = cur.hero.rarity;
    var rColor = SL.DataCore.RARITY_META[rar].color;
    var isHigh = SL.DataCore.RARITY_IDX[rar] <= 3;

    var t = sm.elapsed;
    var showColor = (cur.promoted && t < 0.48) ? '#88b4d8' : rColor;

    var gateF = Math.floor(t * 14) % 8;
    var imVfx = imgs.vfx_common;
    if (ready(imVfx)) {
      ctx.drawImage(imVfx, gateF * 48, 10 * 48, 48, 48, 128, 30, 128, 128);
    }

    var pW = t < 0.72 ? Math.round(14 + Math.sin(t * 12) * 8 + (isHigh ? 14 : 0)) : Math.max(0, Math.round(36 * (1 - (t - 0.72) * 2.4)));
    if (pW > 2) {
      ctx.fillStyle = showColor;
      ctx.fillRect((192 - pW) | 0, 8, pW * 2, 162);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect((192 - Math.floor(pW * 0.4)) | 0, 8, Math.max(2, Math.floor(pW * 0.8)), 162);
    }

    // Counter badge top-left (never overlaps moon!)
    ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
    ctx.fillRect(6, 6, 56, 18);
    ctx.strokeStyle = '#5c7a9e';
    ctx.strokeRect(6.5, 6.5, 55, 17);
    drawPxText((sm.idx + 1) + '/' + sm.results.length, 34, 9, 12, '#eef2f6', 'center', false);

    if (cur.promoted && t >= 0.46 && t < 0.74) {
      ctx.fillStyle = 'rgba(12, 16, 24, 0.88)';
      ctx.fillRect(124, 172, 136, 24);
      ctx.strokeStyle = '#ffe468';
      ctx.strokeRect(124.5, 172.5, 135, 23);
      drawPxText('昇格兆候!!', 192, 178, 12, '#ffe468', 'center', false);
      if (!sm.promoSfx) { sm.promoSfx = true; SL.Audio.playSe('summon_high'); }
    }

    if (t >= 0.62) {
      var isSil = t < 0.80;
      if (!sm.revealSfx && !isSil) {
        sm.revealSfx = true;
        sm.revealed = true;
        SL.Audio.playSe(isHigh ? 'summon_high' : 'summon_open');
        if (sm.onReveal) sm.onReveal();
      }
      var dropY = t < 0.80 ? Math.round(96 + ((t - 0.62) / 0.18) * 62) : 158;
      drawUnitSprite('hero', cur.hero.spriteIdx, isSil ? 'idle' : 'ultimate', Math.max(0, t - 0.80), 192, dropY, {
        scale: 2.0,
        tintColor: isSil ? showColor : null
      });
      if (!isSil) {
        // Crisp dark framed nameplate ribbon at bottom (100% legible, ZERO overlap with moon or beam!)
        ctx.fillStyle = 'rgba(10, 14, 22, 0.92)';
        ctx.fillRect(36, 168, 312, 42);
        ctx.strokeStyle = rColor;
        ctx.strokeRect(36.5, 168.5, 311, 41);
        drawPxText('[' + rar + '] ' + cur.hero.name, 192, 173, 12, rColor, 'center', false);
        var sub = cur.isNew ? 'NEW! 仲間になった！' : ('キャラの欠片 +' + cur.shards);
        drawPxText(sub, 192, 192, 12, cur.isNew ? '#72f0a8' : '#c8d6f0', 'center', false);
      }
    }
  }

  // Serene Awakening Star-Orbit Cutscene (understated sound, rich pixel motion!)
  function renderAwaken(dt) {
    setCanvasLogicalHeight(216);
    var aw = scene.awaken;
    if (!aw) return;
    aw.elapsed += dt;
    drawBackground('special', 5, aw.elapsed * 8, 216);
    var t = aw.elapsed;

    var imVfx = imgs.vfx_common;
    if (ready(imVfx) && t < 1.1) {
      var f = Math.min(7, Math.floor((t / 1.1) * 8));
      ctx.drawImage(imVfx, f * 48, 11 * 48, 48, 48, 128, 34, 128, 128);
    }
    drawUnitSprite('hero', aw.hero.spriteIdx, t > 0.55 ? 'ultimate' : 'idle', Math.max(0, t - 0.55), 192, 162, { scale: 2.0 });

    var starX0 = 192 - 46;
    for (var s = 1; s <= 5; s++) {
      var lit = s < aw.newAwaken || (s === aw.newAwaken && t >= 0.52);
      drawIcon(lit ? 12 : 13, 0, starX0 + (s - 1) * 20, 14, 16);
    }
    ctx.fillStyle = 'rgba(10, 14, 22, 0.90)';
    ctx.fillRect(52, 170, 280, aw.unlocked && t >= 0.65 ? 40 : 24);
    ctx.strokeStyle = '#f6cc60';
    ctx.strokeRect(52.5, 170.5, 279, (aw.unlocked && t >= 0.65 ? 39 : 23));
    drawPxText('覚醒 ☆' + aw.newAwaken + ' 到達', 192, 176, 12, '#f8dc7c', 'center', false);
    if (aw.unlocked && t >= 0.65) {
      drawPxText('解放：' + aw.unlocked.name, 192, 194, 12, '#72f0a8', 'center', false);
    }
  }

  // Result Showcase with Spring-Overshoot Growth Pops & Single-Battle MVP Crown!
  function renderResult() {
    setCanvasLogicalHeight(168);
    var r = scene.result;
    if (!r) return;
    drawBackground(r.stage.bgSheet, r.stage.bgIdx, 0, 168);
    var pIds = scene.partyIds || [];
    var n = Math.min(8, pIds.length);
    for (var i = 0; i < n; i++) {
      var def = SL.Units.HERO_BY_ID[pIds[i]];
      if (!def) continue;
      var cols = n > 4 ? 4 : n;
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = Math.round(68 + col * (248 / Math.max(1, cols - 1)));
      var y = n > 4 ? (row === 0 ? 118 : 158) : 150;
      drawUnitSprite('hero', def.spriteIdx, 'idle', scene.time + i * 0.18, x, y, { scale: n > 4 ? 0.82 : 1.15 });

      if (r.won && r.mvpId === def.id) {
        drawPxText('MVP', x, y - (n > 4 ? 48 : 66), 12, '#ffe468', 'center', true);
      }
      var g = r.growthLogs.find(function (xLog) { return xLog.heroId === def.id; });
      if (g && r.won) {
        var pop = Math.sin(Math.min(1, scene.time * 3.5) * Math.PI * 0.65);
        var label = g.gains.slice(0, 2).map(function (x2) { return x2.stat + '+' + x2.val; }).join(' ');
        drawPxText(label, x, y - (n > 4 ? 36 : 52) - Math.round(pop * 5), 12, '#7cf2a8', 'center', true);
      }
    }
    drawPxText(r.won ? 'VICTORY' : 'DEFEAT', 192, 10, 12, r.won ? '#f8dc7c' : '#e66c62', 'center', true);
  }

  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    scene.time += dt;

    var highRate = (scene.mode === 'battle' || scene.mode === 'home' || scene.mode === 'arena_search' || scene.mode === 'summon' || scene.mode === 'awaken');
    if (!highRate) {
      // Demand-throttled ~12fps on static/menu preview screens -> HUGE thermal & battery savings!
      idleAccum += dt;
      if (idleAccum < 0.08) return;
      dt = idleAccum;
      idleAccum = 0;
    }

    if (scene.mode === 'battle') {
      SL.Battle.tick(dt);
      renderBattle(dt);
    } else if (scene.mode === 'home') {
      renderHome(dt);
    } else if (scene.mode === 'prep') {
      renderPrep();
    } else if (scene.mode === 'unit') {
      renderUnit();
    } else if (scene.mode === 'arena_search') {
      renderArenaSearch(dt);
    } else if (scene.mode === 'summon') {
      renderSummon(dt);
    } else if (scene.mode === 'awaken') {
      renderAwaken(dt);
    } else if (scene.mode === 'result') {
      renderResult();
    }
  }

  function setScene(cfg) {
    Object.assign(scene, cfg);
    idleAccum = 1; // Immediate redraw on scene switch
  }

  function startArenaSearch(candidates, onDone) {
    var previewIdx = candidates[0].arenaMembers.map(function (m) {
      var d = SL.Units.HERO_BY_ID[m.heroId];
      return d ? d.spriteIdx : 0;
    });
    SL.Audio.playSe('radar');
    setScene({
      mode: 'arena_search',
      search: { elapsed: 0, previewIdx: previewIdx, locked: [false,false,false,false], done: false, onDone: onDone }
    });
  }

  function startSummonAnim(results, onReveal) {
    setScene({
      mode: 'summon',
      summon: { results: results, idx: 0, elapsed: 0, promoSfx: false, revealSfx: false, revealed: false, onReveal: onReveal || null }
    });
  }

  function advanceSummonAnim() {
    if (!scene.summon) return true;
    if (scene.summon.elapsed < 0.82) {
      scene.summon.elapsed = 0.85;
      scene.summon.revealed = true;
      if (scene.summon.onReveal) scene.summon.onReveal();
      return false;
    }
    if (scene.summon.idx + 1 < scene.summon.results.length) {
      scene.summon.idx += 1;
      scene.summon.elapsed = 0;
      scene.summon.promoSfx = false;
      scene.summon.revealSfx = false;
      scene.summon.revealed = false;
      return false;
    }
    return true; // All revealed
  }

  function startAwakenAnim(heroDef, newAwaken, unlocked) {
    SL.Audio.playSe('awaken');
    setScene({
      mode: 'awaken',
      awaken: { hero: heroDef, newAwaken: newAwaken, unlocked: unlocked, elapsed: 0 }
    });
  }

  SL.Renderer = {
    init: init,
    setScene: setScene,
    startArenaSearch: startArenaSearch,
    startSummonAnim: startSummonAnim,
    advanceSummonAnim: advanceSummonAnim,
    startAwakenAnim: startAwakenAnim,
    getScene: function () { return scene; }
  };
})(window.SL = window.SL || {});
