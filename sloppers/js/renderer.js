(function (SL) {
  'use strict';

  var LW = 384;
  var WORLD_STRIP_H = 420; // Sky(144) + Far(96 alpha) + Mid(76 alpha) + Ground(104 opaque)
  var curCanvasH = 168;
  var UI_FONT = '"-apple-system", "BlinkMacSystemFont", "Segoe UI", "Hiragino Sans", "Yu Gothic UI", "Meiryo", "Noto Sans JP", sans-serif';

  var canvas = null;
  var ctx = null;
  var scratch = null;
  var sctx = null;

  var imgs = {};
  var rafId = null;
  var lastTs = 0;
  var idleAccum = 0;

  // Optional showcase canvas mounted in Clean Matte Detail (Chara / Codex Fullscreen)
  var showcaseCanvas = null;
  var showcaseCtx = null;
  var showcaseDef = null;
  var showcaseAnim = 'idle';
  var showcaseAnimTime = 0;

  var scene = {
    mode: 'prep', // 'battle' | 'prep' | 'arena_search' | 'summon' | 'awaken' | 'result' | 'none'
    bgSheet: 'main',
    bgIdx: 0,
    time: 0,
    partyIds: [],
    foeIds: [],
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
    canvas.height = curCanvasH;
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

  // Clean internal sans-serif text on Canvas (ZERO pixel font, crisp dark outline!)
  function drawUiText(c, text, x, y, size, color, align, outline, weight) {
    c.font = (weight || '700') + ' ' + size + 'px ' + UI_FONT;
    c.textAlign = align || 'left';
    c.textBaseline = 'top';
    var ix = Math.round(x), iy = Math.round(y);
    if (outline !== false) {
      c.lineWidth = 2.6;
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(8, 11, 16, 0.92)';
      c.strokeText(text, ix, iy);
    }
    c.fillStyle = color || '#f0f4f8';
    c.fillText(text, ix, iy);
  }

  function setCanvasLogicalHeight(h) {
    h = Math.max(140, Math.min(440, Math.round(h)));
    if (!canvas || curCanvasH === h) return;
    curCanvasH = h;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;
  }

  // Dynamically match battle canvas logical height to actual top-zone aspect ratio (0 black bars, 0 crop across SE..16ProMax!)
  function syncBattleCanvasHeight() {
    if (!canvas || !canvas.parentElement) return 360;
    var r = canvas.parentElement.getBoundingClientRect();
    if (r.width > 40 && r.height > 40) {
      var targetH = Math.round(LW * (r.height / r.width));
      targetH = Math.max(312, Math.min(410, targetH));
      setCanvasLogicalHeight(targetH);
      return targetH;
    }
    setCanvasLogicalHeight(360);
    return 360;
  }

  // Draw Seamless 4-Layer Parallax Background using INDEPENDENT layer offsets (ZERO seam/wrap warp!)
  // When layers is null/zeros -> completely static landscape + subtle ambient biome particles only!
  function drawBackground(sheet, idx, layers, logicalH, mode) {
    var ch = logicalH || curCanvasH;
    var im = imgs[sheet === 'special' ? 'bg_special' : 'bg_main'];
    if (!ready(im)) {
      ctx.fillStyle = '#121822';
      ctx.fillRect(0, 0, LW, ch);
      return;
    }
    var baseY = (idx || 0) * WORLD_STRIP_H;
    var lOff = layers || [0, 0, 0, 0];

    function drawWrapBand(srcY, srcH, dstY, dstH, rawOff) {
      var off = ((rawOff % LW) + LW) % LW | 0;
      if (off === 0) {
        ctx.drawImage(im, 0, srcY, LW, srcH, 0, dstY, LW, dstH);
      } else {
        ctx.drawImage(im, LW - off, srcY, off, srcH, 0, dstY, off, dstH);
        ctx.drawImage(im, 0, srcY, LW - off, srcH, off, dstY, LW - off, dstH);
      }
    }

    if (mode === 'battle') {
      // Battle mode anchors ground line cleanly to ch (baseH = 360)
      var yOff = ch - 360;
      var groundTop = 198 + yOff;
      var skyDstH = Math.max(120, groundTop - 22);
      // Band 0: Sky (auto-stretches cleanly for taller phones!)
      drawWrapBand(baseY, 144, 0, skyDstH, lOff[0]);
      // Band 1: Far peaks/skyline (96px)
      drawWrapBand(baseY + 144, 96, groundTop - 92, 96, lOff[1]);
      // Band 2: Mid landmarks (76px)
      drawWrapBand(baseY + 240, 76, groundTop - 68, 76, lOff[2]);
      // Band 3: Perspective battlefield ground (104px + extended foreground docking floor)
      drawWrapBand(baseY + 316, 104, groundTop, 104, lOff[3]);
      if (groundTop + 104 < ch) {
        // Extend dark foreground mat seamlessly below 104px so taller screens never show gaps
        drawWrapBand(baseY + 412, 8, groundTop + 104, ch - (groundTop + 104), lOff[3]);
      }
    } else {
      // Compact diorama (Prep / Result / Summon / Awaken)
      var groundY = ch - 68;
      drawWrapBand(baseY, 144, 0, Math.max(76, groundY + 4), lOff[0]);
      drawWrapBand(baseY + 144, 96, groundY - 72, 76, lOff[1]);
      drawWrapBand(baseY + 240, 76, groundY - 52, 56, lOff[2]);
      drawWrapBand(baseY + 316, 104, groundY, 72, lOff[3]);
    }

    // Subtle ambient biome particles (alive even while idle without scrolling the ground!)
    drawBiomeParticles(sheet, idx || 0, scene.time, lOff[3], ch);
  }

  function drawBiomeParticles(sheet, idx, t, gOff, ch) {
    var col = 'rgba(236, 246, 178, 0.58)', vx = 10, vy = 3, w = 2, h = 2;
    if (sheet === 'main') {
      if (idx === 0)      { col = 'rgba(244, 240, 176, 0.55)'; vx = 10; vy = 3; }
      else if (idx === 1) { col = 'rgba(156, 234, 255, 0.50)'; vx = 14; vy = -2; }
      else if (idx === 2) { col = 'rgba(255, 168, 68, 0.72)';  vx = 8;  vy = -14; }
      else if (idx === 3) { col = 'rgba(104, 236, 226, 0.45)'; vx = 18; vy = 48; w = 1; h = 5; }
      else if (idx === 4) { col = 'rgba(248, 230, 142, 0.62)'; vx = 6;  vy = -5; }
      else                { col = 'rgba(246, 192, 98, 0.65)';  vx = 7;  vy = -10; }
    } else {
      if (idx === 1)              { col = 'rgba(255, 140, 68, 0.72)'; vx = 10; vy = -16; }
      else if (idx === 2 || idx === 5) { col = 'rgba(128, 244, 234, 0.62)'; vx = 7; vy = -8; }
      else                        { col = 'rgba(248, 226, 152, 0.48)'; vx = 9; vy = 3; }
    }
    ctx.fillStyle = col;
    for (var i = 0; i < 12; i++) {
      var px = ((i * 37 + t * vx + gOff * 0.4) % LW + LW) % LW;
      var py = ((i * 29 + t * vy + Math.sin(t * 1.8 + i) * 5) % (ch - 32) + (ch - 32)) % (ch - 32) + 12;
      ctx.fillRect(px | 0, py | 0, w, h);
    }
  }

  // Draw a sprite frame onto any 2D context (supports main battlefield AND clean showcase stage!)
  function drawUnitSpriteOn(c, category, spriteIdx, anim, animTime, cx, footY, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var flipX = !!opts.flipX;
    var im, sx, sy, sw, sh;

    if (category === 'hero') {
      var ha = Math.floor(spriteIdx / 10);
      var hslot = spriteIdx % 10;
      im = imgs['h' + ha];
      var hRow = anim === 'walk' ? 1 : anim === 'attack' ? 2 : anim === 'ultimate' ? 3 : 0;
      var hFps = anim === 'walk' ? 16 : anim === 'attack' ? 26 : anim === 'ultimate' ? 30 : 11;
      var hCnt = anim === 'walk' ? 12 : anim === 'attack' ? 24 : anim === 'ultimate' ? 32 : 16;
      var hf = (opts.loop || anim === 'idle' || anim === 'walk')
        ? (Math.floor(animTime * hFps) % hCnt)
        : Math.min(hCnt - 1, Math.floor(animTime * hFps));
      sx = hf * 48; sy = (hslot * 4 + hRow) * 48; sw = 48; sh = 48;
    } else if (category === 'enemy') {
      var ea = Math.floor(spriteIdx / 20);
      var eslot = spriteIdx % 20;
      im = imgs['e' + ea];
      var eRow = (anim === 'attack' || anim === 'ultimate') ? 1 : 0;
      var eFps = eRow === 1 ? 26 : 11;
      var eCnt = eRow === 1 ? 24 : 16;
      var ef = (opts.loop || eRow === 0)
        ? (Math.floor(animTime * eFps) % eCnt)
        : Math.min(eCnt - 1, Math.floor(animTime * eFps));
      sx = ef * 48; sy = (eslot * 2 + eRow) * 48; sw = 48; sh = 48;
    } else {
      var ba = Math.floor(spriteIdx / 4);
      var bslot = spriteIdx % 4;
      im = imgs['b' + ba];
      var bBase = anim === 'attack' ? 16 : anim === 'ultimate' ? 40 : 0;
      var bCnt = anim === 'attack' ? 24 : anim === 'ultimate' ? 32 : 16;
      var bFps = anim === 'attack' ? 26 : anim === 'ultimate' ? 30 : 11;
      var bf = (opts.loop || anim === 'idle')
        ? (Math.floor(animTime * bFps) % bCnt)
        : Math.min(bCnt - 1, Math.floor(animTime * bFps));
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

    // 2-tier oval ground shadow
    if (opts.shadow !== false) {
      var rx = Math.round(dw * (category === 'boss' ? 0.35 : 0.30));
      var ry = Math.round(category === 'boss' ? 9 : 5);
      var sy0 = (footY - Math.floor(ry * 0.5)) | 0;
      c.fillStyle = 'rgba(6, 9, 15, 0.34)';
      c.fillRect((cx - rx) | 0, sy0, rx * 2, ry);
      c.fillStyle = 'rgba(6, 9, 15, 0.58)';
      c.fillRect((cx - rx + 3) | 0, sy0 - 1, Math.max(4, rx * 2 - 6), ry + 2);
    }

    // Pixel dissolve on KO (ZERO death sprite!)
    if (opts.dissolve && opts.dissolve > 0) {
      var prog = opts.dissolve;
      c.save();
      c.globalAlpha = Math.max(0, 1 - prog);
      var bands = 6;
      for (var bi = 0; bi < bands; bi++) {
        var bH = Math.ceil(sh / bands);
        var lift = Math.round(prog * (16 + bi * 5));
        var spread = Math.round(((bi % 2 === 0 ? -1 : 1) * prog * 10));
        c.drawImage(im, sx, sy + bi * bH, sw, bH, (dx + spread) | 0, (dy + bi * bH * scale - lift) | 0, dw, Math.ceil(bH * scale));
      }
      c.restore();
      return;
    }

    // Hit-flash / silhouette tint
    if (opts.tintColor) {
      sctx.clearRect(0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-over';
      sctx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = opts.tintColor;
      sctx.fillRect(0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-over';
      c.save();
      if (flipX) { c.translate(cx * 2, 0); c.scale(-1, 1); }
      c.drawImage(scratch, 0, 0, sw, sh, dx | 0, dy | 0, dw, dh);
      c.restore();
      return;
    }

    c.save();
    if (flipX) { c.translate(cx * 2, 0); c.scale(-1, 1); }
    c.drawImage(im, sx, sy, sw, sh, dx | 0, dy | 0, dw, dh);
    c.restore();
  }

  function drawUnitSprite(category, spriteIdx, anim, animTime, cx, footY, opts) {
    drawUnitSpriteOn(ctx, category, spriteIdx, anim, animTime, cx, footY, opts);
  }

  // Draw 24x24 icon from ui_icons.png onto Canvas
  function drawIcon(col, row, x, y, size) {
    var im = imgs.ui_icons;
    if (!ready(im)) return;
    var s = size || 16;
    ctx.drawImage(im, col * 24, row * 24, 24, 24, x | 0, y | 0, s, s);
  }

  // Draw miniature unit portrait into ATB timeline slot on Battle Canvas!
  function drawUnitPortrait(u, x, y, sz) {
    var im, sx, sy, sw, sh;
    if (u.category === 'hero') {
      im = imgs['h' + Math.floor(u.spriteIdx / 10)];
      sx = 4; sy = ((u.spriteIdx % 10) * 4) * 48 + 2; sw = 40; sh = 40;
    } else if (u.category === 'enemy') {
      im = imgs['e' + Math.floor(u.spriteIdx / 20)];
      sx = 4; sy = ((u.spriteIdx % 20) * 2) * 48 + 2; sw = 40; sh = 40;
    } else {
      im = imgs['b' + Math.floor(u.spriteIdx / 4)];
      var bs = u.spriteIdx % 4;
      sx = (bs % 2) * 1296 + 18;
      sy = Math.floor(bs / 2) * 1152 + 8;
      sw = 108; sh = 108;
    }
    if (!ready(im)) return;
    ctx.drawImage(im, sx, sy, sw, sh, x | 0, y | 0, sz, sz);
  }

  // Forged dark translucent matte plate on Canvas (harmonizes HUD with full-bleed background!)
  function drawHudPlate(x, y, w, h, borderCol, fillCol) {
    ctx.fillStyle = fillCol || 'rgba(13, 19, 28, 0.84)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#080b10';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.strokeStyle = borderCol || 'rgba(116, 146, 180, 0.65)';
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x + 2, y + 2, w - 4, 1);
  }

  function drawVfx(v, yOff) {
    var prog = Math.min(1, v.age / Math.max(0.01, v.dur));
    var vy = v.y + (yOff || 0);
    if (v.kind === 'ground_ring') {
      var r = Math.round(6 + prog * (v.maxR || 28));
      var ry = Math.max(3, Math.round(r * 0.36));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.9);
      ctx.strokeStyle = v.color || '#f2cc52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, vy | 0, r, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, vy | 0, Math.max(2, r - 3), Math.max(1, ry - 1), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (v.kind === 'ult_cast') {
      var rad = Math.round(30 * (1 - prog * 0.5));
      ctx.save();
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
      ctx.strokeStyle = v.color || '#f2cc52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, (vy + 16) | 0, rad, Math.max(4, Math.round(rad * 0.35)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (var m = 0; m < 6; m++) {
        var ang = m * 1.047 + prog * 4.5;
        var mx = v.x + Math.cos(ang) * (10 + (1 - prog) * 14);
        var my = vy + 10 - prog * 34 + Math.sin(ang) * 4;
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
        var sy = vy + Math.sin(sa) * dist * 0.72 - prog * 5;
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
    ctx.drawImage(im, f * 48, v.row * 48, 48, 48, (v.x - sz * 0.5) | 0, (vy - sz * 0.5) | 0, sz, sz);
  }

  // Overhead smooth HP + Delayed White Damage Trail + BREAK ONLY (NO buff/ailment icons on top half!)
  function drawUnitMiniHud(u, yOff) {
    if (!u.alive) return;
    var isBoss = u.category === 'boss';
    var w = isBoss ? 92 : 40;
    var x = (u.x - w * 0.5) | 0;
    var y = ((u.y + yOff) - (isBoss ? 124 : 52)) | 0;
    if (y < 64) y = 64;

    // HP Bar with Delayed White/Gold Damage Trail!
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(x - 1, y - 1, w + 2, 7);
    ctx.fillStyle = '#1c2430';
    ctx.fillRect(x, y, w, 5);
    var trailW = Math.max(0, Math.min(w, Math.round((u.trailHp / u.maxHp) * w)));
    var hpW = Math.max(0, Math.min(w, Math.round((u.dispHp / u.maxHp) * w)));
    if (trailW > hpW) {
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(x, y, trailW, 5);
    }
    var ratio = u.dispHp / u.maxHp;
    ctx.fillStyle = u.side === 'ally' ? (ratio < 0.3 ? '#f46848' : '#4ae08c') : '#ec584c';
    ctx.fillRect(x, y, hpW, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x, y, hpW, 1);

    // Foe Smooth BREAK Bar (NO status/buff icons above head!)
    if (u.side === 'foe' && u.breakMax > 0) {
      ctx.fillStyle = '#070a0f';
      ctx.fillRect(x - 1, y + 6, w + 2, 5);
      ctx.fillStyle = '#18202c';
      ctx.fillRect(x, y + 7, w, 3);
      if (u.broken > 0) {
        ctx.fillStyle = '#62ecff';
        ctx.fillRect(x, y + 7, w, 3);
      } else {
        var bw = Math.max(0, Math.min(w, Math.round((u.dispBreak / u.breakMax) * w)));
        ctx.fillStyle = '#f4be46';
        ctx.fillRect(x, y + 7, bw, 3);
      }
    }
  }

  // Integrated Full-Bleed Battle Top HUD (Harmonized with Sky & Ground — ZERO layout jump!)
  function drawBattleOverlays(b, ch) {
    // 1. TOP BAR (y = 3..35): WAVE Badge + 7-Portrait ATB Timeline + Repeat Counter
    drawHudPlate(4, 3, LW - 8, 32, 'rgba(130, 158, 192, 0.62)', 'rgba(11, 16, 24, 0.84)');

    // WAVE badge left
    drawUiText(ctx, 'W' + (b.waveIdx + 1) + '/' + b.waveCount, 10, 12, 11, '#f6d464', 'left', false, '700');

    // ATB Timeline portraits (7 slots cleanly spaced in center)
    var tl = SL.Battle.getTimeline(7);
    var slotX0 = 48;
    var slotW = 26;
    var slotGap = 4;
    for (var i = 0; i < tl.length; i++) {
      var ent = tl[i];
      var sx = slotX0 + i * (slotW + slotGap);
      var sy = 6;
      var bCol = ent.warnUlt ? '#ff5834' : (i === 0 ? '#f8d460' : (ent.unit.side === 'ally' ? '#48cc86' : '#d4584a'));
      ctx.fillStyle = ent.warnUlt ? '#3d1410' : '#0f1622';
      ctx.fillRect(sx, sy, slotW, slotW);
      drawUnitPortrait(ent.unit, sx + 2, sy + 2, slotW - 4);
      ctx.strokeStyle = bCol;
      ctx.lineWidth = (i === 0 || ent.warnUlt) ? 2 : 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, slotW - 1, slotW - 1);
      if (ent.warnUlt) {
        ctx.fillStyle = '#d83422';
        ctx.fillRect(sx + slotW - 10, sy + slotW - 11, 10, 11);
        drawUiText(ctx, '3', sx + slotW - 5, sy + slotW - 11, 10, '#fff8d8', 'center', false, '800');
      }
    }

    // Repeat badge right (when auto-repeat active)
    var st = SL.State.get();
    if (st && st.autoRepeat && b.stage.mode !== 'arena') {
      drawUiText(ctx, '周回' + b.repeatCount, LW - 10, 12, 10.5, '#6cf2a8', 'right', false, '700');
    } else {
      drawUiText(ctx, b.paused ? '停止中' : '行動順', LW - 10, 12, 10.5, b.paused ? '#f8d868' : '#96acc4', 'right', false, '700');
    }

    // 2. FIXED-HEIGHT ACTION BANNER (y = 37..60, EXACTLY 23px ALWAYS -> 0px shift ever!)
    var isUlt = !!(b.banner && b.banner.isUlt);
    drawHudPlate(4, 37, LW - 8, 23,
      isUlt ? '#f6cc58' : 'rgba(92, 124, 160, 0.56)',
      isUlt ? 'rgba(46, 32, 14, 0.90)' : 'rgba(13, 19, 28, 0.80)');

    if (b.banner) {
      var a = b.banner.actor, s = b.banner.skill;
      var em = SL.DataCore.ELEMENT_META[a.element];
      drawIcon(em.ico, 0, 10, 41, 15);
      var typeLbl = s.type === 'mag' ? '魔法' : s.type === 'heal' ? '回復' : s.type === 'buff' ? '補助' : '物理';
      ctx.fillStyle = isUlt ? '#7a5216' : '#1e2c3e';
      ctx.fillRect(28, 41, 28, 15);
      ctx.strokeStyle = isUlt ? '#f6cc58' : '#4a6484';
      ctx.lineWidth = 1;
      ctx.strokeRect(28.5, 41.5, 27, 14);
      drawUiText(ctx, typeLbl, 42, 43, 10, '#eef4fa', 'center', false, '700');
      drawUiText(ctx, a.name + '「' + s.name + '」', 62, 42, 11.5, isUlt ? '#ffe896' : '#f2f6fa', 'left', false, '700');
    } else {
      drawUiText(ctx, b.stage.name + '  —  行動ゲージ蓄積中', LW * 0.5, 43, 11, '#9eb2c8', 'center', false, '600');
    }

    // 3. FOREGROUND-DOCKED ALLY STATUS CARDS (Bottom of Battlefield — Smooth HP+Trail, Smooth ATB, 3 CT Squares ONLY!)
    // STRICT: NO buff / debuff / ailment icons here! Only 3 square CT pips!
    var isEight = b.allies.length > 4;
    var cols = 4;
    var rows = isEight ? 2 : 1;
    var dockH = isEight ? 66 : 52;
    var dockY = ch - dockH - 3;
    var gapX = 3;
    var gapY = 2;
    var cardW = Math.floor((LW - 8 - gapX * (cols - 1)) / cols);
    var cardH = Math.floor((dockH - gapY * (rows - 1)) / rows);

    for (var ai = 0; ai < b.allies.length; ai++) {
      var u = b.allies[ai];
      var cCol = ai % cols;
      var cRow = Math.floor(ai / cols);
      var cx = 4 + cCol * (cardW + gapX);
      var cy = dockY + cRow * (cardH + gapY);
      var isActing = !!(b.action && b.action.actor === u);

      ctx.save();
      if (!u.alive) ctx.globalAlpha = 0.42;
      drawHudPlate(cx, cy, cardW, cardH,
        isActing ? '#f8d460' : 'rgba(98, 128, 162, 0.64)',
        isActing ? 'rgba(34, 30, 18, 0.88)' : 'rgba(13, 19, 28, 0.84)');

      // Name + Compact HP value
      var hpStr = SL.Fmt ? SL.Fmt.compact(Math.round(u.hp)) : String(u.hp);
      drawUiText(ctx, u.name, cx + 4, cy + 3, isEight ? 9.5 : 10.5, '#f0f5fa', 'left', false, '700');
      drawUiText(ctx, hpStr, cx + cardW - 4, cy + 3, isEight ? 9.5 : 10, '#c6d6e6', 'right', false, '700');

      // Smooth 60fps HP Bar + White/Gold Delayed Damage Trail
      var bx = cx + 4, bw = cardW - 8;
      var hpY = cy + (isEight ? 15 : 18);
      var hpH = isEight ? 5 : 7;
      ctx.fillStyle = '#080b10';
      ctx.fillRect(bx, hpY, bw, hpH);
      var tW = Math.max(0, Math.min(bw - 2, Math.round((u.trailHp / u.maxHp) * (bw - 2))));
      var hW = Math.max(0, Math.min(bw - 2, Math.round((u.dispHp / u.maxHp) * (bw - 2))));
      if (tW > hW) {
        ctx.fillStyle = '#fff0a4';
        ctx.fillRect(bx + 1, hpY + 1, tW, hpH - 2);
      }
      ctx.fillStyle = (u.dispHp / u.maxHp < 0.3) ? '#f2684a' : '#4ae08c';
      ctx.fillRect(bx + 1, hpY + 1, hW, hpH - 2);

      // Smooth 60fps ATB Gauge
      var atbY = hpY + hpH + 2;
      var atbH = isEight ? 3 : 4;
      ctx.fillStyle = '#080b10';
      ctx.fillRect(bx, atbY, bw, atbH);
      var aW = Math.max(0, Math.min(bw - 2, Math.round((Math.min(100, u.dispAtb) / 100) * (bw - 2))));
      ctx.fillStyle = '#f6cc54';
      ctx.fillRect(bx + 1, atbY + 1, aW, Math.max(1, atbH - 2));

      // 3 Square Skill CT Indicator Pips ONLY (No buff/ailment icons!)
      var pipSz = isEight ? 5 : 8;
      var pipGap = isEight ? 3 : 4;
      var pipY = atbY + atbH + (isEight ? 2 : 4);
      var pipX0 = cx + Math.floor((cardW - (pipSz * 3 + pipGap * 2)) / 2);
      for (var pi = 0; pi < 3; pi++) {
        var rdy = (u.cts[pi] || 0) === 0;
        var px = pipX0 + pi * (pipSz + pipGap);
        ctx.fillStyle = rdy ? (pi === 2 ? '#f8d254' : '#52e09c') : '#1c2634';
        ctx.fillRect(px, pipY, pipSz, pipSz);
        ctx.strokeStyle = rdy ? (pi === 2 ? '#fff6c4' : '#a4ffd0') : '#445872';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, pipY + 0.5, pipSz - 1, pipSz - 1);
      }
      ctx.restore();
    }

    if (b.paused) {
      var py = 68;
      drawHudPlate(112, py, 160, 26, '#f6cc58', 'rgba(10, 14, 22, 0.88)');
      drawUiText(ctx, '一時停止中（観察）', LW * 0.5, py + 7, 11.5, '#ffe484', 'center', false, '700');
    }

    if (b.phase === 'auto_banner' && b.result) {
      var by = Math.floor(ch * 0.30);
      drawHudPlate(26, by, LW - 52, 84, '#f6cc58', 'rgba(11, 15, 24, 0.94)');
      drawUiText(ctx, '勝利！ 次の周回へ移行中…', LW * 0.5, by + 10, 13, '#ffe484', 'center', false, '700');
      var gLine = b.result.growthLogs.length
        ? ('成長：' + b.result.growthLogs.map(function (g) { return g.name + ' ' + g.gains.map(function (x) { return x.stat + '+' + x.val; }).join(' '); }).slice(0, 2).join(' / '))
        : '成長抽選：今回上昇なし';
      drawUiText(ctx, gLine, LW * 0.5, by + 35, 11, '#8cf2b8', 'center', false, '600');
      var gGold = SL.Fmt ? SL.Fmt.compact(b.result.drops.gold) : String(b.result.drops.gold);
      drawUiText(ctx, '獲得：' + gGold + '貨  装備' + b.result.drops.equips.length + '  自動売' + b.result.drops.autoSoldCount, LW * 0.5, by + 57, 11, '#dce6f0', 'center', false, '600');
    }
  }

  // Render Active Battle Scene (Full Top 50% Battlefield!)
  function renderBattle(dt) {
    var b = SL.Battle.get();
    if (!b) return;
    var ch = syncBattleCanvasHeight();
    var yOff = ch - 360;

    drawBackground(b.stage.bgSheet, b.stage.bgIdx, b.scrollLayers, ch, 'battle');

    // Subtle dark focus behind Skill-3 activation (NO full-screen white flash, NO screen shake!)
    if (b.phase === 'action' && b.action && b.action.isUlt) {
      ctx.fillStyle = 'rgba(6, 10, 18, 0.30)';
      ctx.fillRect(0, 0, LW, ch);
    }

    // Target focus line & ground brackets during action
    if (b.phase === 'action' && b.action && b.action.targets) {
      var act = b.action;
      ctx.fillStyle = act.sk.type === 'heal' ? '#62ec9c' : (act.sk.type === 'buff' ? '#f4d468' : '#ff9c54');
      act.targets.forEach(function (t) {
        if (!t.alive) return;
        var ty = t.y + yOff;
        var ay = act.actor.y + yOff;
        var bw = t.category === 'boss' ? 38 : 18;
        ctx.fillRect((t.x - bw) | 0, (ty - 3) | 0, 7, 2);
        ctx.fillRect((t.x + bw - 7) | 0, (ty - 3) | 0, 7, 2);
        var steps = 10;
        for (var s = 1; s < steps; s++) {
          var lx = act.actor.x + (t.x - act.actor.x) * (s / steps);
          var ly = (ay - 22) + ((ty - 22) - (ay - 22)) * (s / steps);
          ctx.fillRect(lx | 0, ly | 0, 3, 2);
        }
      });
    }

    // Ground-layer VFX below sprites
    for (var vi0 = b.vfxQueue.length - 1; vi0 >= 0; vi0--) {
      var v0 = b.vfxQueue[vi0];
      if (!b.paused) v0.age += dt;
      if (v0.age >= v0.dur) { b.vfxQueue.splice(vi0, 1); continue; }
      if (v0.kind === 'ground_ring' || v0.kind === 'ult_cast') drawVfx(v0, yOff);
    }

    // Depth-sorted unit sprites (Heroes 1.15x, Bosses 0.96x -> commanding full-remake presence!)
    var all = b.allies.concat(b.foes).slice().sort(function (a, c) { return a.y - c.y; });
    for (var i = 0; i < all.length; i++) {
      var u = all[i];
      if (!u.alive && u.koDissolve >= 1) continue;
      var ux = (u.x + u.knockX) | 0;
      var scale = u.category === 'boss' ? 0.96 : ((u.side === 'ally' && b.allies.length > 4) ? 0.92 : 1.15);
      var tint = u.flashTimer > 0 ? u.flashColor : null;
      if (b.action && b.action.actor === u) ux += (u.side === 'ally' ? -9 : 9);
      drawUnitSprite(u.category, u.spriteIdx, u.anim, u.animTime, ux, u.y + yOff, {
        scale: scale,
        flipX: !!u.isArenaHero,
        tintColor: tint,
        dissolve: !u.alive ? u.koDissolve : 0
      });
    }

    // Overlay impact VFX above sprites
    for (var vi = 0; vi < b.vfxQueue.length; vi++) {
      var v = b.vfxQueue[vi];
      if (v.kind !== 'ground_ring' && v.kind !== 'ult_cast') drawVfx(v, yOff);
    }

    // Smooth HP/Trail/BREAK bars above VFX
    for (var hi = 0; hi < all.length; hi++) {
      drawUnitMiniHud(all[hi], yOff);
    }

    // Floating Combat Text with gentle pop-arc
    for (var fi = b.fctQueue.length - 1; fi >= 0; fi--) {
      var f = b.fctQueue[fi];
      if (!b.paused) f.age += dt;
      if (f.age >= f.dur) { b.fctQueue.splice(fi, 1); continue; }
      var p = f.age / f.dur;
      var lift = Math.round(Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5) * 22);
      var fSize = f.kind === 'crit' || f.kind === 'break' ? 14 : 12.5;
      drawUiText(ctx, f.text, f.x, f.y + yOff - lift, fSize, f.color, 'center', true, '800');
    }

    // Harmonized Full-Bleed Battle Overlays (ATB Timeline + Fixed Banner + Foreground 4/8-Hero Cards)
    drawBattleOverlays(b, ch);
  }

  // Static Stage Face-off Preview (Integrated Sortie Hub & Pre-Battle Prep: IDLE units -> STATIC background + ambient particles ONLY!)
  function renderPrep() {
    setCanvasLogicalHeight(168);
    drawBackground(scene.bgSheet, scene.bgIdx, null, 168, 'diorama');
    var foes = (scene.foeIds || []).map(function (id) { return SL.Units.BOSS_BY_ID[id] || SL.Units.ENEMY_BY_ID[id] || SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var hasBoss = foes.some(function (f) { return f.category === 'boss'; });
    foes.forEach(function (f, i) {
      var fx = f.category === 'boss' ? 92 : (hasBoss ? 150 : 72 + (i % 2) * 44);
      var fy = f.category === 'boss' ? 156 : 124 + i * 13;
      drawUnitSprite(f.category, f.spriteIdx, 'idle', scene.time + i * 0.2, fx, fy, { scale: f.category === 'boss' ? 0.90 : 1.0, flipX: f.category === 'hero' });
    });
    var pIds = scene.partyIds || [];
    var pos = pIds.length > 4
      ? [{x:246,y:116},{x:256,y:130},{x:246,y:144},{x:258,y:158},{x:308,y:120},{x:320,y:134},{x:310,y:148},{x:324,y:160}]
      : [{x:274,y:122},{x:318,y:134},{x:282,y:148},{x:328,y:160}];
    pIds.forEach(function (hid, i) {
      var d = SL.Units.HERO_BY_ID[hid];
      if (!d || !pos[i]) return;
      drawUnitSprite('hero', d.spriteIdx, 'idle', scene.time + i * 0.17, pos[i].x, pos[i].y, { scale: pIds.length > 4 ? 0.80 : 1.04 });
    });
  }

  // Arena Radar Search Cutscene (Static colosseum background + animated scanner)
  function renderArenaSearch(dt) {
    setCanvasLogicalHeight(200);
    var sr = scene.search;
    if (!sr) return;
    sr.elapsed += dt;
    drawBackground('special', 0, null, 200, 'diorama');

    drawHudPlate(28, 16, LW - 56, 168, '#f4c856', 'rgba(11, 15, 24, 0.90)');
    drawUiText(ctx, sr.elapsed < 1.05 ? '対戦相手を探索中…' : '対戦候補を捕捉！', LW * 0.5, 26, 13, '#ffe484', 'center', false, '700');

    var rx = 60 + Math.round(((sr.elapsed * 260) % 264));
    ctx.fillStyle = '#48e0ea';
    ctx.fillRect(rx, 52, 2, 74);

    for (var i = 0; i < 4; i++) {
      var lockT = 0.35 + i * 0.18;
      var sx = 72 + i * 68;
      ctx.fillStyle = '#182130';
      ctx.fillRect(sx - 24, 58, 48, 56);
      ctx.strokeStyle = sr.elapsed >= lockT ? '#f6cc60' : '#4a5c74';
      ctx.strokeRect(sx - 23.5, 58.5, 47, 55);
      var heroIdx = sr.elapsed >= lockT ? sr.previewIdx[i] : (Math.floor(sr.elapsed * 24 + i * 7) % 40);
      drawUnitSprite('hero', heroIdx, 'idle', scene.time, sx, 108, { scale: 1.0, shadow: false, flipX: true });
      if (sr.elapsed >= lockT && !sr.locked[i]) {
        sr.locked[i] = true;
        SL.Audio.playSe('slot_stop');
      }
    }

    drawUiText(ctx, '3候補の編成・装備を照合完了', LW * 0.5, 136, 12, '#a8c2dc', 'center', false, '600');
    if (sr.elapsed >= 1.22 && !sr.done) {
      sr.done = true;
      if (sr.onDone) sr.onDone();
    }
  }

  // Summon Cutscene (Static star sanctuary background + beam & reveal, ZERO spoiler!)
  function renderSummon(dt) {
    setCanvasLogicalHeight(210);
    var sm = scene.summon;
    if (!sm) return;
    sm.elapsed += dt;
    drawBackground('special', 5, null, 210, 'diorama');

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
      ctx.drawImage(imVfx, gateF * 48, 10 * 48, 48, 48, 128, 26, 128, 128);
    }

    var pW = t < 0.72 ? Math.round(14 + Math.sin(t * 12) * 8 + (isHigh ? 14 : 0)) : Math.max(0, Math.round(36 * (1 - (t - 0.72) * 2.4)));
    if (pW > 2) {
      ctx.fillStyle = showColor;
      ctx.fillRect((192 - pW) | 0, 8, pW * 2, 156);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect((192 - Math.floor(pW * 0.4)) | 0, 8, Math.max(2, Math.floor(pW * 0.8)), 156);
    }

    drawHudPlate(6, 6, 54, 20, '#5c7a9e', 'rgba(10, 14, 22, 0.88)');
    drawUiText(ctx, (sm.idx + 1) + '/' + sm.results.length, 33, 10, 11, '#eef4fa', 'center', false, '700');

    if (cur.promoted && t >= 0.46 && t < 0.74) {
      drawHudPlate(120, 166, 144, 26, '#ffe468', 'rgba(12, 16, 24, 0.92)');
      drawUiText(ctx, '昇格兆候!!', 192, 173, 13, '#ffe468', 'center', false, '800');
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
      var dropY = t < 0.80 ? Math.round(92 + ((t - 0.62) / 0.18) * 60) : 152;
      drawUnitSprite('hero', cur.hero.spriteIdx, isSil ? 'idle' : 'ultimate', Math.max(0, t - 0.80), 192, dropY, {
        scale: 2.0,
        tintColor: isSil ? showColor : null
      });
      if (!isSil) {
        drawHudPlate(32, 160, LW - 64, 44, rColor, 'rgba(10, 14, 22, 0.94)');
        drawUiText(ctx, '[' + rar + '] ' + cur.hero.name, 192, 166, 13, rColor, 'center', false, '700');
        var sub = cur.isNew ? 'NEW! 仲間になった！' : ('キャラの欠片 +' + cur.shards);
        drawUiText(ctx, sub, 192, 185, 11.5, cur.isNew ? '#72f0a8' : '#c8d6f0', 'center', false, '600');
      }
    }
  }

  // Awakening Cutscene (Static star hall + orbiting stars)
  function renderAwaken(dt) {
    setCanvasLogicalHeight(210);
    var aw = scene.awaken;
    if (!aw) return;
    aw.elapsed += dt;
    drawBackground('special', 5, null, 210, 'diorama');
    var t = aw.elapsed;

    var imVfx = imgs.vfx_common;
    if (ready(imVfx) && t < 1.1) {
      var f = Math.min(7, Math.floor((t / 1.1) * 8));
      ctx.drawImage(imVfx, f * 48, 11 * 48, 48, 48, 128, 30, 128, 128);
    }
    drawUnitSprite('hero', aw.hero.spriteIdx, t > 0.55 ? 'ultimate' : 'idle', Math.max(0, t - 0.55), 192, 156, { scale: 2.0 });

    var starX0 = 192 - 48;
    for (var s = 1; s <= 5; s++) {
      var lit = s < aw.newAwaken || (s === aw.newAwaken && t >= 0.52);
      drawIcon(lit ? 12 : 13, 0, starX0 + (s - 1) * 20, 12, 18);
    }
    var boxH = (aw.unlocked && t >= 0.65) ? 42 : 26;
    drawHudPlate(44, 162, LW - 88, boxH, '#f6cc60', 'rgba(10, 14, 22, 0.92)');
    drawUiText(ctx, '覚醒 ☆' + aw.newAwaken + ' 到達', 192, 168, 13, '#ffe484', 'center', false, '700');
    if (aw.unlocked && t >= 0.65) {
      drawUiText(ctx, '解放：' + aw.unlocked.name, 192, 186, 11.5, '#72f0a8', 'center', false, '600');
    }
  }

  // Result Showcase (Static background + idle heroes + MVP + spring growth pops)
  function renderResult() {
    setCanvasLogicalHeight(168);
    var r = scene.result;
    if (!r) return;
    drawBackground(r.stage.bgSheet, r.stage.bgIdx, null, 168, 'diorama');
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
        drawUiText(ctx, 'MVP', x, y - (n > 4 ? 50 : 68), 11.5, '#ffe468', 'center', true, '800');
      }
      var g = r.growthLogs.find(function (xLog) { return xLog.heroId === def.id; });
      if (g && r.won) {
        var pop = Math.sin(Math.min(1, scene.time * 3.5) * Math.PI * 0.65);
        var label = g.gains.slice(0, 2).map(function (x2) { return x2.stat + '+' + x2.val; }).join(' ');
        drawUiText(ctx, label, x, y - (n > 4 ? 36 : 52) - Math.round(pop * 5), 11, '#7cf2a8', 'center', true, '700');
      }
    }
    drawUiText(ctx, r.won ? 'VICTORY' : 'DEFEAT', 192, 8, 14, r.won ? '#f8dc7c' : '#f07468', 'center', true, '800');
  }

  // Clean Matte Showcase Renderer (NO scrolling background! Renders crisp sprite on dark stone pedestal!)
  function renderShowcase(dt) {
    if (!showcaseCanvas || !showcaseCtx || !showcaseDef) return;
    if (!document.body.contains(showcaseCanvas)) {
      showcaseCanvas = null; showcaseCtx = null; showcaseDef = null;
      return;
    }
    showcaseAnimTime += dt;
    var cw = showcaseCanvas.width, ch = showcaseCanvas.height;
    showcaseCtx.clearRect(0, 0, cw, ch);
    showcaseCtx.imageSmoothingEnabled = false;

    // Subtle stone exhibition pedestal glow (pure dark matte, zero background clutter!)
    var py = Math.round(ch * 0.84);
    showcaseCtx.fillStyle = 'rgba(200, 168, 92, 0.14)';
    showcaseCtx.fillRect(Math.round(cw * 0.16), py - 4, Math.round(cw * 0.68), 8);
    showcaseCtx.fillStyle = 'rgba(120, 224, 240, 0.16)';
    showcaseCtx.fillRect(Math.round(cw * 0.24), py - 2, Math.round(cw * 0.52), 4);

    var d = showcaseDef;
    var sc;
    if (d.category === 'boss') {
      sc = Math.min((cw * 0.92) / 144, (ch * 0.88) / 144);
    } else {
      sc = Math.min(2.6, Math.floor(Math.min(cw, ch) / 48 * 10) / 10);
      if (sc < 1.8) sc = 1.8;
    }
    drawUnitSpriteOn(showcaseCtx, d.category, d.spriteIdx, showcaseAnim, showcaseAnimTime, Math.round(cw * 0.5), py, {
      scale: sc,
      loop: true,
      shadow: true
    });
  }

  function mountShowcase(canvasEl, unitDef, anim) {
    showcaseCanvas = canvasEl || null;
    showcaseCtx = canvasEl ? canvasEl.getContext('2d') : null;
    if (showcaseCtx) showcaseCtx.imageSmoothingEnabled = false;
    showcaseDef = unitDef || null;
    showcaseAnim = anim || 'idle';
    showcaseAnimTime = 0;
    idleAccum = 1;
  }

  function setShowcaseAnim(anim) {
    showcaseAnim = anim || 'idle';
    showcaseAnimTime = 0;
  }

  function clearShowcase() {
    showcaseCanvas = null; showcaseCtx = null; showcaseDef = null;
  }

  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    scene.time += dt;

    var hasShowcase = !!(showcaseCanvas && showcaseDef);
    var highRate = (scene.mode === 'battle' || scene.mode === 'arena_search' || scene.mode === 'summon' || scene.mode === 'awaken' || (hasShowcase && showcaseAnim !== 'idle'));
    if (!highRate) {
      // Demand-throttled ~15fps on static/idle menus for low heat & long battery!
      idleAccum += dt;
      if (idleAccum < 0.065) return;
      dt = idleAccum;
      idleAccum = 0;
    }

    if (scene.mode === 'battle') {
      SL.Battle.tick(dt);
      renderBattle(dt);
    } else if (scene.mode === 'prep') {
      renderPrep();
    } else if (scene.mode === 'arena_search') {
      renderArenaSearch(dt);
    } else if (scene.mode === 'summon') {
      renderSummon(dt);
    } else if (scene.mode === 'awaken') {
      renderAwaken(dt);
    } else if (scene.mode === 'result') {
      renderResult();
    }

    if (hasShowcase) renderShowcase(dt);
  }

  function setScene(cfg) {
    Object.assign(scene, cfg);
    idleAccum = 1;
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
    return true;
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
    mountShowcase: mountShowcase,
    setShowcaseAnim: setShowcaseAnim,
    clearShowcase: clearShowcase,
    startArenaSearch: startArenaSearch,
    startSummonAnim: startSummonAnim,
    advanceSummonAnim: advanceSummonAnim,
    startAwakenAnim: startAwakenAnim,
    getScene: function () { return scene; }
  };
})(window.SL = window.SL || {});
