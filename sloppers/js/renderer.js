(function (SL) {
  'use strict';

  var LW = 384;
  var DPR = Math.max(2, Math.min(3, Math.ceil(window.devicePixelRatio || 2)));
  var WORLD_STRIP_H = 420; // Sky(144) + Far(96 alpha) + Mid(76 alpha) + Ground(104 opaque)
  var curCanvasH = 168;
  var UI_FONT = '-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Segoe UI", "Yu Gothic UI", "Meiryo", "Noto Sans JP", sans-serif';

  var canvas = null;
  var ctx = null;
  var scratch = null;
  var sctx = null;
  var bgCache = null;
  var bgCtx = null;
  var bgCacheKey = '';
  var cachedBattleH = 0;
  var lastFont = '';

  var imgs = {};
  var rafId = null;
  var idleTimerId = null;
  var lastTs = 0;
  var pauseFrameDrawn = false;

  // Optional showcase canvas mounted in Clean Matte Detail (Chara / Codex Fullscreen)
  var showcaseCanvas = null;
  var showcaseCtx = null;
  var showcaseDef = null;
  var showcaseAnim = 'idle';
  var showcaseAnimTime = 0;

  var scene = {
    mode: 'prep', // 'battle' | 'prep' | 'arena_search' | 'summon' | 'awaken' | 'train' | 'result' | 'none'
    bgSheet: 'main',
    bgIdx: 0,
    time: 0,
    partyIds: [],
    foeIds: [],
    search: null,
    summon: null,
    awaken: null,
    train: null,
    result: null,
    resultViewMode: 'summary'
  };

  function loadImage(key, src) {
    if (imgs[key]) return imgs[key];
    var im = new Image();
    im.decoding = 'async';
    im.onload = function () {
      if (key === 'bg_main' || key === 'bg_special') bgCacheKey = '';
      requestFrame();
    };
    im.src = src;
    imgs[key] = im;
    return im;
  }

  function preloadAll() {
    for (var h = 0; h < 6; h++) loadImage('h' + h, './assets/atlas_h' + h + '.png');
    for (var e = 0; e < 3; e++) loadImage('e' + e, './assets/atlas_e' + e + '.png');
    for (var b = 0; b < 8; b++) loadImage('b' + b, './assets/atlas_b' + b + '.png');
    loadImage('vfx_common', './assets/vfx_common.png');
    loadImage('vfx_ult', './assets/vfx_ult_parts.png');
    loadImage('ui_icons', './assets/ui_icons.png');
    loadImage('bg_main', './assets/bg_main.png');
    loadImage('bg_special', './assets/bg_special.png');
  }

  function ready(im) { return !!(im && im.complete && im.naturalWidth > 0); }

  function init(canvasEl) {
    canvas = canvasEl;
    canvas.width = LW * DPR;
    canvas.height = curCanvasH * DPR;
    ctx = canvas.getContext('2d', { alpha: false });
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = false;

    scratch = document.createElement('canvas');
    scratch.width = 144;
    scratch.height = 144;
    sctx = scratch.getContext('2d');
    sctx.imageSmoothingEnabled = false;

    bgCache = document.createElement('canvas');
    bgCache.width = LW;
    bgCache.height = 440;
    bgCtx = bgCache.getContext('2d', { alpha: false });
    bgCtx.imageSmoothingEnabled = false;

    window.addEventListener('resize', invalidateBattleHeight);
    window.addEventListener('orientationchange', function () { setTimeout(invalidateBattleHeight, 120); });

    preloadAll();
    requestFrame();
  }

  function invalidateBattleHeight() {
    cachedBattleH = 0;
    bgCacheKey = '';
    requestFrame();
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (idleTimerId) { clearTimeout(idleTimerId); idleTimerId = null; }
  }

  function needsHighRate() {
    var hasShowcase = !!(showcaseCanvas && showcaseDef);
    if (scene.mode === 'battle') {
      var b = SL.Battle.get();
      return !!(b && !b.paused);
    }
    return (scene.mode === 'arena_search' || scene.mode === 'summon' || scene.mode === 'awaken' || scene.mode === 'train' || (hasShowcase && showcaseAnim !== 'idle'));
  }

  function needsAnyRender() {
    var hasShowcase = !!(showcaseCanvas && showcaseDef);
    return (scene.mode !== 'none' || hasShowcase);
  }

  function scheduleNext() {
    if (document.visibilityState === 'hidden') return;
    if (!needsAnyRender()) return;
    if (scene.mode === 'battle') {
      var b = SL.Battle.get();
      if (b && b.paused && pauseFrameDrawn) return; // Zero CPU/GPU spin while paused!
    }
    if (needsHighRate()) {
      if (!rafId) rafId = requestAnimationFrame(loop);
    } else {
      // Exact idle-cadence timer (~11.6fps matching 11fps idle sprites) — ZERO 60Hz wakeups!
      if (!idleTimerId && !rafId) {
        idleTimerId = setTimeout(function () {
          idleTimerId = null;
          if (document.visibilityState !== 'hidden' && needsAnyRender()) {
            rafId = requestAnimationFrame(loop);
          }
        }, 86);
      }
    }
  }

  function requestFrame() {
    pauseFrameDrawn = false;
    if (document.visibilityState === 'hidden') return;
    if (!needsAnyRender()) { stopLoop(); return; }
    if (idleTimerId) { clearTimeout(idleTimerId); idleTimerId = null; }
    if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') stopLoop();
    else { lastTs = performance.now(); requestFrame(); }
  });

  // Native HiDPI smooth OS sans-serif text on Canvas (Cached font string to prevent WebKit re-parse overhead!)
  function drawUiText(c, text, x, y, size, color, align, outline, weight) {
    var fStr = (weight || '700') + ' ' + size + 'px ' + UI_FONT;
    if (c === ctx) {
      if (lastFont !== fStr) { c.font = fStr; lastFont = fStr; }
    } else {
      c.font = fStr;
    }
    c.textAlign = align || 'left';
    c.textBaseline = 'top';
    var ix = Math.round(x * 2) * 0.5;
    var iy = Math.round(y * 2) * 0.5;
    if (outline !== false) {
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(7, 10, 15, 0.92)';
      c.strokeText(text, ix, iy);
    }
    c.fillStyle = color || '#f2f6fa';
    c.fillText(text, ix, iy);
  }

  function setCanvasLogicalHeight(h) {
    h = Math.max(140, Math.min(440, Math.round(h)));
    if (!canvas) return;
    if (curCanvasH !== h || canvas.width !== LW * DPR || canvas.height !== h * DPR) {
      curCanvasH = h;
      canvas.width = LW * DPR;
      canvas.height = h * DPR;
      lastFont = '';
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  // Cached battle container height (ZERO 60Hz getBoundingClientRect reflow!)
  function syncBattleCanvasHeight() {
    if (cachedBattleH > 0) {
      if (curCanvasH !== cachedBattleH) setCanvasLogicalHeight(cachedBattleH);
      return cachedBattleH;
    }
    if (!canvas || !canvas.parentElement) return 360;
    var r = canvas.parentElement.getBoundingClientRect();
    if (r.width > 40 && r.height > 40) {
      var targetH = Math.round(LW * (r.height / r.width));
      targetH = Math.max(312, Math.min(410, targetH));
      cachedBattleH = targetH;
      setCanvasLogicalHeight(targetH);
      return targetH;
    }
    cachedBattleH = 360;
    setCanvasLogicalHeight(360);
    return 360;
  }

  function renderBgBandsTo(targetCtx, im, baseY, lOff, ch, mode) {
    function drawWrapBand(srcY, srcH, dstY, dstH, rawOff) {
      var off = ((rawOff % LW) + LW) % LW | 0;
      if (off === 0) {
        targetCtx.drawImage(im, 0, srcY, LW, srcH, 0, dstY, LW, dstH);
      } else {
        targetCtx.drawImage(im, LW - off, srcY, off, srcH, 0, dstY, off, dstH);
        targetCtx.drawImage(im, 0, srcY, LW - off, srcH, off, dstY, LW - off, dstH);
      }
    }
    if (mode === 'battle') {
      var yOff = ch - 360;
      var groundTop = 198 + yOff;
      var skyDstH = Math.max(120, groundTop - 22);
      drawWrapBand(baseY, 144, 0, skyDstH, lOff[0]);
      drawWrapBand(baseY + 144, 96, groundTop - 92, 96, lOff[1]);
      drawWrapBand(baseY + 240, 76, groundTop - 68, 76, lOff[2]);
      drawWrapBand(baseY + 316, 104, groundTop, 104, lOff[3]);
      if (groundTop + 104 < ch) {
        drawWrapBand(baseY + 412, 8, groundTop + 104, ch - (groundTop + 104), lOff[3]);
      }
    } else {
      var groundY = ch - 68;
      drawWrapBand(baseY, 144, 0, Math.max(76, groundY + 4), lOff[0]);
      drawWrapBand(baseY + 144, 96, groundY - 72, 76, lOff[1]);
      drawWrapBand(baseY + 240, 76, groundY - 52, 56, lOff[2]);
      drawWrapBand(baseY + 316, 104, groundY, 72, lOff[3]);
    }
  }

  // Draw Seamless 4-Layer Parallax Background with Offscreen Static Composite Cache (ZERO visual loss, massive GPU/thermal savings!)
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
    var key = sheet + ':' + (idx || 0) + ':' + ch + ':' + (mode || '') + ':' + (lOff[0] | 0) + ',' + (lOff[1] | 0) + ',' + (lOff[2] | 0) + ',' + (lOff[3] | 0);
    if (bgCache && bgCtx) {
      if (bgCacheKey !== key) {
        if (bgCache.height < ch) bgCache.height = ch;
        bgCtx.imageSmoothingEnabled = false;
        renderBgBandsTo(bgCtx, im, baseY, lOff, ch, mode);
        bgCacheKey = key;
      }
      ctx.drawImage(bgCache, 0, 0, LW, ch, 0, 0, LW, ch);
    } else {
      renderBgBandsTo(ctx, im, baseY, lOff, ch, mode);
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

    // Smooth 3-tier soft elliptical ground shadow (ZERO crude boxy rectangles!)
    if (opts.shadow !== false) {
      var rx = dw * (category === 'boss' ? 0.34 : 0.28);
      var ry = Math.max(2.6, rx * (category === 'boss' ? 0.24 : 0.29));
      var sy0 = footY - (category === 'boss' ? 1 : 0.5);
      c.save();
      c.fillStyle = 'rgba(5, 8, 14, 0.22)';
      c.beginPath();
      c.ellipse(cx, sy0, rx * 1.18, ry * 1.24, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(5, 8, 14, 0.38)';
      c.beginPath();
      c.ellipse(cx, sy0, rx * 0.92, ry * 0.94, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(4, 7, 12, 0.56)';
      c.beginPath();
      c.ellipse(cx, sy0, rx * 0.60, ry * 0.62, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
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

  // High-Craft Layered VFX Engine (Grand single AOE Skill-3 effects + upgraded directional & elemental impacts!)
  function drawGrandAoeVfx(v, yOff) {
    var p = Math.min(1, v.age / Math.max(0.01, v.dur));
    var cx = v.x;
    var cy = v.y + (yOff || 0);
    var fx = v.fromX || (v.side === 'ally' ? 280 : 100);
    var fy = (v.fromY || v.y) + (yOff || 0);
    var col = v.color || '#f6d260';
    var env = Math.sin(Math.min(1, p * 1.08) * Math.PI);
    var ease = 1 - Math.pow(1 - p, 3);
    var imUlt = imgs.vfx_ult;
    var fIdx = Math.min(7, Math.floor(p * 8));

    ctx.save();
    // 1. Ground battlefield formation shock-circle
    ctx.globalAlpha = env * 0.72;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 28, 36 + ease * 88, 12 + ease * 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 28, 22 + ease * 64, 7 + ease * 18, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';

    if (v.style === 'meteor') {
      // Blazing giant meteor / orbital artillery detonation across the entire formation!
      var dropP = Math.min(1, p / 0.42);
      var mx = cx + (1 - dropP) * 90;
      var my = cy - (1 - dropP) * 145;
      if (p < 0.55) {
        var grad = ctx.createLinearGradient(mx + 42, my - 64, mx, my);
        grad.addColorStop(0, 'rgba(255, 220, 120, 0)');
        grad.addColorStop(0.6, col);
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 18 * (1 - p * 0.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + 46, my - 72);
        ctx.lineTo(mx, my);
        ctx.stroke();
      }
      if (p >= 0.34) {
        var bp = Math.min(1, (p - 0.34) / 0.66);
        var bFade = Math.max(0, 1 - bp);
        var domeR = 24 + Math.sin(bp * Math.PI * 0.65) * 92;
        var rg = ctx.createRadialGradient(cx, cy + 8, 4, cx, cy + 8, domeR);
        rg.addColorStop(0, 'rgba(255, 255, 232, ' + (bFade * 0.92) + ')');
        rg.addColorStop(0.45, col);
        rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = bFade;
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy + 8, domeR, 0, Math.PI * 2);
        ctx.fill();
        // Rising magma pillars & embers
        for (var k = 0; k < 14; k++) {
          var ka = k * 0.45 + 0.2;
          var dist = 16 + bp * (55 + (k % 3) * 26);
          ctx.fillStyle = k % 2 === 0 ? '#fff6c4' : col;
          ctx.fillRect(cx + Math.cos(ka) * dist - 2, cy + Math.sin(ka) * dist * 0.55 - bp * 32, 4, 3);
        }
      }
    } else if (v.style === 'tidal') {
      // Giant surging azure tidal crest + crystalline frost vortex!
      var surge = Math.sin(p * Math.PI);
      var waveW = 148 * (0.4 + ease * 0.72);
      var waveH = 74 * surge + 14;
      var wg = ctx.createRadialGradient(cx, cy + 6, 8, cx, cy + 6, waveW * 0.7);
      wg.addColorStop(0, 'rgba(220, 252, 255, ' + (surge * 0.85) + ')');
      wg.addColorStop(0.5, col);
      wg.addColorStop(1, 'rgba(10, 40, 100, 0)');
      ctx.globalAlpha = surge * 0.85;
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, waveW * 0.65, waveH * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      for (var w = 0; w < 3; w++) {
        ctx.strokeStyle = w === 0 ? '#ffffff' : col;
        ctx.lineWidth = 3.2 - w * 0.7;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12 - w * 14, 34 + ease * (76 - w * 14), 14 + ease * 18, (w - 1) * 0.16, Math.PI * 0.95, Math.PI * 2.05);
        ctx.stroke();
      }
      for (var ic = 0; ic < 12; ic++) {
        var ia = ic * 0.52 + p * 4.5;
        ctx.fillStyle = ic % 2 === 0 ? '#ffffff' : '#8ceeff';
        ctx.fillRect(cx + Math.cos(ia) * (24 + ease * 68), cy - 8 + Math.sin(ia) * 28 - p * 18, 3, 6);
      }
    } else if (v.style === 'tempest') {
      // Towering emerald cyclone funnel + sweeping gale ribbons across the whole zone!
      var cycFade = Math.sin(p * Math.PI);
      ctx.globalAlpha = cycFade * 0.88;
      for (var b = 0; b < 7; b++) {
        var bh = cy + 32 - b * 16;
        var br = (22 + b * 12) * (0.55 + cycFade * 0.5);
        var sway = Math.sin(p * 14 + b * 0.9) * 10;
        ctx.strokeStyle = b % 2 === 0 ? '#d8ffec' : col;
        ctx.lineWidth = 3.2 - b * 0.25;
        ctx.beginPath();
        ctx.ellipse(cx + sway, bh, br, br * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (var lf = 0; lf < 16; lf++) {
        var la = lf * 0.4 + p * 7.2;
        var lr = 18 + (lf % 5) * 18;
        ctx.fillStyle = lf % 3 === 0 ? '#ffffff' : (v.part === 15 ? '#ffb4d8' : col);
        ctx.fillRect(cx + Math.cos(la) * lr, cy + 20 - ((p * 95 + lf * 9) % 108), 4, 2);
      }
    } else if (v.style === 'orbital') {
      // Massive orbital plasma beam cannon + expanding geometric tech shockwaves!
      var lockP = Math.min(1, p / 0.26);
      var beamFade = p < 0.22 ? (p / 0.22) : Math.sin(Math.min(1, (p - 0.12) / 0.88) * Math.PI);
      var beamW = (18 + Math.sin(p * 18) * 6) * beamFade + 26 * beamFade;
      ctx.globalAlpha = beamFade * 0.92;
      var bg = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(0.28, col);
      bg.addColorStop(0.5, '#ffffff');
      bg.addColorStop(0.72, col);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(cx - beamW, 56, beamW * 2, (cy + 30) - 56);
      // Expanding orbital rings along column
      for (var r = 0; r < 3; r++) {
        var rp = (p * 1.4 + r * 0.33) % 1;
        ctx.strokeStyle = r === 0 ? '#ffffff' : col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 28 - r * 28, 22 + rp * 82, 7 + rp * 24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Lock-on diamond
      var dr = 42 * (1.2 - lockP * 0.5);
      ctx.strokeStyle = '#ffe888';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - dr, cy - dr * 0.5, dr * 2, dr);
    } else if (v.style === 'breath') {
      // Sweeping grand dragonfire / inferno torrent cone from caster across the whole enemy field!
      var coneFade = Math.sin(p * Math.PI);
      var dir = cx < fx ? -1 : 1;
      var reach = Math.min(1, p * 2.2);
      var ex = fx + (cx - fx + dir * 52) * reach;
      var ey = cy + 4;
      ctx.globalAlpha = coneFade * 0.9;
      ctx.beginPath();
      ctx.moveTo(fx, fy - 4);
      ctx.lineTo(ex, ey - 58 * reach);
      ctx.lineTo(ex, ey + 42 * reach);
      ctx.closePath();
      var fg = ctx.createLinearGradient(fx, fy, ex, ey);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, '#ffe268');
      fg.addColorStop(0.75, col);
      fg.addColorStop(1, 'rgba(200, 30, 10, 0)');
      ctx.fillStyle = fg;
      ctx.fill();
      // White-hot inner lance
      ctx.beginPath();
      ctx.moveTo(fx, fy - 4);
      ctx.lineTo(ex, ey - 20 * reach);
      ctx.lineTo(ex, ey + 14 * reach);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 232, 0.72)';
      ctx.fill();
      for (var em = 0; em < 16; em++) {
        var ep = ((p * 2.2 + em * 0.13) % 1);
        var px = fx + (ex - fx) * ep;
        var py = fy + (ey - fy) * ep + Math.sin(em * 4.1 + p * 18) * (36 * ep);
        ctx.fillStyle = em % 2 === 0 ? '#fff6c4' : col;
        ctx.fillRect(px, py, 4, 3);
      }
    } else if (v.style === 'judgment') {
      // Divine celestial judgment pillar + giant rotating hexagram + multi-branch lightning!
      var jf = Math.sin(p * Math.PI);
      ctx.globalAlpha = jf * 0.92;
      // Sacred pillar
      var pg = ctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
      pg.addColorStop(0, 'rgba(0,0,0,0)');
      pg.addColorStop(0.3, col);
      pg.addColorStop(0.5, '#ffffff');
      pg.addColorStop(0.7, col);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.fillRect(cx - 56 * jf, 52, 112 * jf, (cy + 34) - 52);
      // 3 dramatic jagged lightning bolts across formation
      for (var lb = -1; lb <= 1; lb++) {
        ctx.strokeStyle = lb === 0 ? '#ffffff' : col;
        ctx.lineWidth = lb === 0 ? 3.2 : 2.0;
        ctx.beginPath();
        var bx = cx + lb * 44;
        ctx.moveTo(bx, 54);
        for (var seg = 1; seg <= 6; seg++) {
          var jit = Math.sin(p * 32 + seg * 5.3 + lb * 7) * 14;
          ctx.lineTo(bx + jit, 54 + ((cy + 22 - 54) * seg) / 6);
        }
        ctx.stroke();
      }
    } else if (v.style === 'singularity') {
      // Abyssal gravity collapse: imploding dark-violet void sphere -> massive shock-ring & rift!
      var sf = Math.sin(p * Math.PI);
      var coreR = p < 0.55 ? (16 + (p / 0.55) * 44) : Math.max(4, 60 * (1 - (p - 0.55) / 0.45));
      ctx.globalAlpha = sf * 0.92;
      var sg = ctx.createRadialGradient(cx, cy - 2, coreR * 0.35, cx, cy - 2, coreR * 2.1);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.35, col);
      sg.addColorStop(1, 'rgba(20, 0, 40, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, coreR * 2.1, 0, Math.PI * 2);
      ctx.fill();
      // Inward swirling energy arcs
      for (var a = 0; a < 8; a++) {
        var ang = a * (Math.PI / 4) + p * 6.5;
        var rOut = 92 * (1 - p * 0.65);
        ctx.strokeStyle = a % 2 === 0 ? '#f0d8ff' : col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, Math.max(8, rOut), ang, ang + 0.9);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#090412';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, coreR * 0.52, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Omnislash / Grand Cross-Slash / Spear Barrage spanning the entire formation!
      var of = Math.sin(p * Math.PI);
      ctx.globalAlpha = of * 0.94;
      for (var sl = 0; sl < 4; sl++) {
        var sp = Math.max(0, Math.min(1, (p - sl * 0.11) / 0.55));
        if (sp <= 0 || sp >= 1) continue;
        var aStart = -2.3 + sl * 0.72 + sp * 1.4;
        var radX = 52 + sl * 18;
        var radY = 24 + sl * 10;
        ctx.strokeStyle = sl % 2 === 0 ? '#ffffff' : col;
        ctx.lineWidth = (7 - sl) * Math.sin(sp * Math.PI);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(cx + (sl - 1.5) * 14, cy - 2 + (sl % 2 === 0 ? -10 : 10), radX, radY, (sl - 1.5) * 0.45, aStart, aStart + 2.1);
        ctx.stroke();
      }
    }

    // Center enlarged hero-specific pixel VFX crest (scaled up 2.6x cleanly at formation center!)
    ctx.globalCompositeOperation = 'source-over';
    if (ready(imUlt)) {
      ctx.globalAlpha = Math.min(1, env * 1.15);
      var bigSz = 128;
      ctx.drawImage(imUlt, fIdx * 48, (v.part || 0) * 48, 48, 48, (cx - bigSz * 0.5) | 0, (cy - bigSz * 0.5 - 6) | 0, bigSz, bigSz);
    }
    ctx.restore();
  }

  function drawVfx(v, yOff) {
    var prog = Math.min(1, v.age / Math.max(0.01, v.dur));
    var vy = v.y + (yOff || 0);

    if (v.kind === 'unique_ult') {
      if (SL.UltVfx) SL.UltVfx.draw(ctx, v, yOff);
      return;
    }

    if (v.kind === 'grand_aoe') {
      drawGrandAoeVfx(v, yOff);
      return;
    }

    if (v.kind === 'grand_sanctuary') {
      var env = Math.sin(prog * Math.PI);
      var col = v.color || '#62f2a8';
      var fyS = (v.footY !== undefined ? v.footY : (v.y + 24)) + (yOff || 0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = env * 0.78;
      // Giant magic circle beneath whole 4-unit formation
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(v.x, fyS, 38 + prog * 76, 13 + prog * 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff6c8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(v.x, fyS, 24 + prog * 56, 8 + prog * 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Rising light curtains & motes spanning full 4-unit zone
      var cg = ctx.createLinearGradient(v.x, fyS + 6, v.x, fyS - 102);
      cg.addColorStop(0, col);
      cg.addColorStop(0.55, 'rgba(255, 250, 210, 0.35)');
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(v.x - 80, fyS - 102, 160, 110);
      for (var m = 0; m < 16; m++) {
        var ma = m * 0.4 + prog * 3.8;
        ctx.fillStyle = m % 2 === 0 ? '#ffffff' : col;
        ctx.fillRect(v.x + Math.cos(ma) * (18 + (m % 4) * 20), fyS - prog * (72 + (m % 3) * 16), 3, 5);
      }
      ctx.restore();
      return;
    }

    if (v.kind === 'ground_ring') {
      var r = Math.round(8 + prog * (v.maxR || 32));
      var ry = Math.max(3, Math.round(r * 0.35));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, (1 - prog) * 0.92);
      ctx.strokeStyle = v.color || '#f2cc52';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, vy | 0, r, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, vy | 0, Math.max(2, r - 4), Math.max(1, ry - 1.5), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (v.kind === 'ult_cast') {
      // Strictly anchored to exact caster footY (v.y) for BOTH heroes & 144px bosses!
      var rad = Math.round((v.isBoss ? 58 : 36) * (1 - prog * 0.32));
      var pilW = v.isBoss ? 36 : 22;
      var pilH = v.isBoss ? 128 : 74;
      var env2 = Math.sin(prog * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = env2 * 0.92;
      // Ascending focus pillar behind caster
      var cg2 = ctx.createLinearGradient(v.x - pilW, 0, v.x + pilW, 0);
      cg2.addColorStop(0, 'rgba(0,0,0,0)');
      cg2.addColorStop(0.5, v.color || '#f6d260');
      cg2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg2;
      ctx.fillRect(v.x - pilW, vy - pilH, pilW * 2, pilH + 4);
      // Rotating dual rune rings at exact feet
      ctx.strokeStyle = v.color || '#f2cc52';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, vy | 0, rad, Math.max(4, Math.round(rad * 0.32)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(v.x | 0, vy | 0, rad * 0.68, Math.max(2, Math.round(rad * 0.22)), 0, 0, Math.PI * 2);
      ctx.stroke();
      for (var mc = 0; mc < 10; mc++) {
        var ang = mc * 0.628 + prog * 5.2;
        var mx = v.x + Math.cos(ang) * ((v.isBoss ? 18 : 10) + (1 - prog) * (v.isBoss ? 32 : 20));
        var my = vy - 4 - prog * (v.isBoss ? 92 : 52) + Math.sin(ang) * 5;
        ctx.fillStyle = mc % 2 === 0 ? '#ffffff' : (v.color || '#ffe468');
        ctx.fillRect(mx | 0, my | 0, 2.5, 4);
      }
      ctx.restore();
      return;
    }

    if (v.kind === 'beam_trail') {
      var fx0 = v.fromX, fy0 = v.fromY + (yOff || 0);
      var tf = Math.sin(prog * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = tf * 0.85;
      var lg = ctx.createLinearGradient(fx0, fy0, v.x, vy);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.65, v.color || '#ffe468');
      lg.addColorStop(1, '#ffffff');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 4.5 * tf;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx0 + (v.x - fx0) * Math.max(0, prog - 0.45), fy0 + (vy - fy0) * Math.max(0, prog - 0.45));
      ctx.lineTo(fx0 + (v.x - fx0) * Math.min(1, prog * 1.45), fy0 + (vy - fy0) * Math.min(1, prog * 1.45));
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (v.kind === 'impact_burst') {
      var ir = 6 + prog * (v.maxR || 24);
      var iFade = Math.max(0, 1 - prog);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = iFade * 0.88;
      var rg2 = ctx.createRadialGradient(v.x, vy, 1, v.x, vy, ir);
      rg2.addColorStop(0, '#ffffff');
      rg2.addColorStop(0.45, v.color || '#ffe468');
      rg2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg2;
      ctx.beginPath();
      ctx.arc(v.x, vy, ir, 0, Math.PI * 2);
      ctx.fill();
      // Crisp 4-point star cross flash on early frames
      if (prog < 0.55) {
        var sf2 = 1 - prog / 0.55;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2 * sf2;
        ctx.beginPath();
        ctx.moveTo(v.x - ir * 1.15, vy); ctx.lineTo(v.x + ir * 1.15, vy);
        ctx.moveTo(v.x, vy - ir * 0.9); ctx.lineTo(v.x, vy + ir * 0.9);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (v.kind === 'break_shatter') {
      var bf = Math.max(0, 1 - prog);
      var sc = v.scale || 1;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = bf;
      // Expanding cyan-gold shatter ring
      ctx.strokeStyle = '#62f4ff';
      ctx.lineWidth = 3.2 * bf;
      ctx.beginPath();
      ctx.arc(v.x, vy, (12 + prog * 52) * sc, 0, Math.PI * 2);
      ctx.stroke();
      // Flying crystal shards
      for (var sh = 0; sh < 10; sh++) {
        var a = sh * 0.628 + 0.3;
        var d = (8 + prog * 48) * sc;
        var sx = v.x + Math.cos(a) * d;
        var sy = vy + Math.sin(a) * d * 0.78;
        ctx.fillStyle = sh % 2 === 0 ? '#ffffff' : (sh % 3 === 0 ? '#ffe878' : '#5cf0ff');
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + prog * 4);
        ctx.fillRect(-3.5, -1.5, 7, 3);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (v.kind === 'heal_aura' || v.kind === 'buff_aura' || v.kind === 'debuff_aura') {
      var af = Math.sin(prog * Math.PI);
      var acol = v.kind === 'heal_aura' ? '#62f4a2' : (v.kind === 'buff_aura' ? '#f8d660' : '#b87cf6');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = af * 0.8;
      var dyDir = v.kind === 'debuff_aura' ? 1 : -1;
      for (var k = 0; k < 4; k++) {
        var kx = v.x + (k - 1.5) * 9;
        var ky = vy + 12 * (-dyDir) + prog * 28 * dyDir;
        ctx.fillStyle = k % 2 === 0 ? '#ffffff' : acol;
        ctx.fillRect(kx, ky, 2, 9);
      }
      ctx.restore();
      return;
    }

    if (v.kind === 'sparks') {
      var cnt = v.count || 7;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - prog);
      for (var si = 0; si < cnt; si++) {
        var sa = ((v.seed || 1) + si * 2.399);
        var d0 = 4 + prog * (22 + (si % 3) * 9);
        var d1 = Math.max(2, d0 - 8 * (1 - prog));
        ctx.strokeStyle = si % 2 === 0 ? '#ffffff' : (v.color || '#ffe468');
        ctx.lineWidth = si % 3 === 0 ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(v.x + Math.cos(sa) * d1, vy + Math.sin(sa) * d1 * 0.72 - prog * 4);
        ctx.lineTo(v.x + Math.cos(sa) * d0, vy + Math.sin(sa) * d0 * 0.72 - prog * 6);
        ctx.stroke();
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

  // High-Contrast Arcade Damage Number Renderer (Crisp pop-scale, metallic gradient, heavy outline, zero clutter!)
  function drawDamageFct(f, yOff) {
    var p = Math.min(1, f.age / Math.max(0.01, f.dur));
    var isCrit = f.kind === 'crit';
    var isWeak = f.kind === 'weak';
    var isRes = f.kind === 'resist';
    var isHeal = f.kind === 'heal';
    var isBreak = f.kind === 'break';
    var isNum = (isCrit || isWeak || isRes || isHeal || f.kind === 'dmg');

    // Crisp spring pop-in then gentle float & clean fade-out
    var popScale = p < 0.14 ? (1.52 - (p / 0.14) * 0.52) : (p < 0.24 ? (1.0 + Math.sin(((p - 0.14) / 0.10) * Math.PI) * 0.08) : 1.0);
    if (isCrit) popScale *= 1.12;
    else if (isBreak) popScale *= 1.10;
    else if (!isNum) popScale = p < 0.12 ? (1.22 - (p / 0.12) * 0.22) : 1.0;

    var lift = Math.round(Math.sin(Math.min(1, p * 1.35) * Math.PI * 0.5) * (isNum ? 24 : 18));
    var alpha = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
    var size = isCrit ? 16.5 : isWeak ? 15.5 : isBreak ? 15.5 : isHeal ? 14.5 : isRes ? 12.0 : isNum ? 14.5 : 11.5;

    var fx = Math.round(f.x);
    var fy = Math.round(f.y + yOff - lift);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(fx, fy);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Optional crisp micro-tag directly above CRIT / WEAK numbers
    if (f.subLabel) {
      ctx.font = '800 8.5px ' + UI_FONT;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(8, 10, 16, 0.96)';
      ctx.strokeText(f.subLabel, 0, -size * 0.74);
      ctx.fillStyle = isCrit ? '#ffe868' : '#ffad54';
      ctx.fillText(f.subLabel, 0, -size * 0.74);
    }

    ctx.font = (isNum || isBreak ? '900 ' : '800 ') + size + 'px ' + UI_FONT;
    ctx.lineJoin = 'round';
    // Solid depth shadow + thick high-contrast dark rim
    ctx.fillStyle = 'rgba(5, 7, 12, 0.92)';
    ctx.fillText(f.text, 0, 2);
    ctx.lineWidth = isCrit ? 3.8 : isNum ? 3.4 : 2.8;
    ctx.strokeStyle = isCrit ? '#1e0b04' : isHeal ? '#072214' : isBreak ? '#061d2b' : '#070a0f';
    ctx.strokeText(f.text, 0, 0);

    // Metallic vertical gradient fill for instant readability!
    var grad = ctx.createLinearGradient(0, -size * 0.55, 0, size * 0.55);
    if (isCrit) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.42, '#fff07c');
      grad.addColorStop(1, '#f49c24');
    } else if (isWeak) {
      grad.addColorStop(0, '#fff8dc');
      grad.addColorStop(0.45, '#ffaa4a');
      grad.addColorStop(1, '#e85626');
    } else if (isHeal) {
      grad.addColorStop(0, '#eafff4');
      grad.addColorStop(0.5, '#64f4a2');
      grad.addColorStop(1, '#26b868');
    } else if (isBreak) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#72f4ff');
      grad.addColorStop(1, '#20a8e0');
    } else if (isRes) {
      grad.addColorStop(0, '#d2e0ee');
      grad.addColorStop(1, '#829ab4');
    } else if (isNum) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, '#eef5fc');
      grad.addColorStop(1, '#c6d8ec');
    } else {
      grad.addColorStop(0, f.color || '#f2f6fa');
      grad.addColorStop(1, f.color || '#d0dce8');
    }
    ctx.fillStyle = grad;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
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

  // Integrated Full-Bleed Battle Top HUD (Harmonized with Sky & Ground — 8-Portrait Evenly Spaced ATB!)
  function drawBattleOverlays(b, ch) {
    // 1. TOP BAR (y = 3..35): WAVE Badge + 8-Portrait Evenly Spaced ATB Timeline + Status Badge
    drawHudPlate(4, 3, LW - 8, 32, 'rgba(130, 158, 192, 0.62)', 'rgba(11, 16, 24, 0.84)');

    // WAVE badge left
    drawUiText(ctx, 'W' + (b.waveIdx + 1) + '/' + b.waveCount, 10, 12, 11, '#f6d464', 'left', false, '700');

    // ATB Timeline portraits: 8 slots centered symmetrically between WAVE (left) & Status (right) -> ZERO awkward gap!
    var tl = SL.Battle.getTimeline(8);
    var slotW = 26;
    var slotGap = 8;
    var totalTlW = 8 * slotW + 7 * slotGap; // 264px -> x = 58..322 (balanced 14px left/right margins!)
    var slotX0 = Math.round((LW - totalTlW) * 0.5) - 2;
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
      if (i > 0) {
        // Subtle separator chevron between turns
        ctx.fillStyle = 'rgba(148, 174, 204, 0.45)';
        ctx.fillRect(sx - 5, sy + 12, 2, 2);
      }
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
      drawHudPlate(124, py, 136, 26, '#f6cc58', 'rgba(10, 14, 22, 0.88)');
      drawUiText(ctx, '一時停止中', LW * 0.5, py + 7, 11.5, '#ffe484', 'center', false, '700');
    }

    if (b.phase === 'auto_banner' && b.result) {
      var by = Math.floor(ch * 0.30);
      drawHudPlate(26, by, LW - 52, 84, '#f6cc58', 'rgba(11, 15, 24, 0.94)');
      drawUiText(ctx, '勝利！ 次の周回へ移行中…', LW * 0.5, by + 10, 13, '#ffe484', 'center', false, '700');
      var gLine = !SL.World.isGrowthStage(b.stage)
        ? '周回報酬を獲得しました'
        : b.result.growthLogs.length
          ? ('成長：' + b.result.growthLogs.map(function (g) { return g.name + ' ' + g.gains.map(function (x) { return x.stat + '+' + x.val; }).join(' '); }).slice(0, 2).join(' / '))
          : '成長抽選：今回上昇なし';
      drawUiText(ctx, gLine, LW * 0.5, by + 35, 11, '#8cf2b8', 'center', false, '600');
      var gGold = SL.Fmt ? SL.Fmt.compact(b.result.drops.gold) : String(b.result.drops.gold);
      drawIcon(4, 3, 98, by + 55, 14);
      drawUiText(ctx, '+' + gGold + '   装備 ' + b.result.drops.equips.length + '   自動売 ' + b.result.drops.autoSoldCount, 116, by + 56, 11, '#dce6f0', 'left', false, '600');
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

    // Target focus line & ground brackets during action (exact visual sprite centers!)
    if (b.phase === 'action' && b.action && b.action.targets) {
      var act = b.action;
      var aOrig = SL.Battle.unitAnchor(act.actor, true);
      ctx.fillStyle = act.sk.type === 'heal' ? '#62ec9c' : (act.sk.type === 'buff' ? '#f4d468' : '#ff9c54');
      for (var ti = 0; ti < act.targets.length; ti++) {
        var t = act.targets[ti];
        if (!t.alive) continue;
        var tOrig = SL.Battle.unitAnchor(t, false);
        var ty = t.y + yOff;
        var bw = t.category === 'boss' ? 38 : 18;
        ctx.fillRect((t.x - bw) | 0, (ty - 3) | 0, 7, 2);
        ctx.fillRect((t.x + bw - 7) | 0, (ty - 3) | 0, 7, 2);
        var steps = 10;
        var ayC = aOrig.centerY + yOff;
        var tyC = tOrig.centerY + yOff;
        for (var s = 1; s < steps; s++) {
          var lx = aOrig.x + (tOrig.x - aOrig.x) * (s / steps);
          var ly = ayC + (tyC - ayC) * (s / steps);
          ctx.fillRect(lx | 0, ly | 0, 3, 2);
        }
      }
    }

    // Ground-layer VFX below sprites
    for (var vi0 = b.vfxQueue.length - 1; vi0 >= 0; vi0--) {
      var v0 = b.vfxQueue[vi0];
      if (!b.paused) v0.age += dt;
      if (v0.age >= v0.dur) { b.vfxQueue.splice(vi0, 1); continue; }
      if (v0.kind === 'ground_ring' || v0.kind === 'ult_cast') drawVfx(v0, yOff);
    }

    // Depth-sorted unit sprites (Uses cached b.sortedUnits — ZERO per-frame sort/concat allocation!)
    var all = (b.sortedUnits && b.sortedUnits.length) ? b.sortedUnits : b.allies.concat(b.foes);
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

    // Floating Combat Text with high-contrast forged arcade damage numbers!
    for (var fi = b.fctQueue.length - 1; fi >= 0; fi--) {
      var f = b.fctQueue[fi];
      if (!b.paused) f.age += dt;
      if (f.age >= f.dur) { b.fctQueue.splice(fi, 1); continue; }
      drawDamageFct(f, yOff);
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

  // Arena Tactical Radar Matchmaking Cutscene (Strictly centered at LW*0.5=192 + Enhanced Lock-On Visuals!)
  function renderArenaSearch(dt) {
    setCanvasLogicalHeight(200);
    var sr = scene.search;
    if (!sr) return;
    sr.elapsed += dt;
    var t = sr.elapsed;
    var cx = LW * 0.5; // 192
    drawBackground('special', 0, null, 200, 'diorama');

    // Subtle dark tactical backdrop + rotating radar rings behind plate
    ctx.fillStyle = 'rgba(7, 10, 18, 0.54)';
    ctx.fillRect(0, 0, LW, 200);
    ctx.save();
    ctx.strokeStyle = 'rgba(76, 224, 236, 0.22)';
    ctx.lineWidth = 1;
    for (var rr = 1; rr <= 3; rr++) {
      ctx.beginPath();
      ctx.arc(cx, 100, rr * 48, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rotating radar sweep sector
    var radA = t * 4.2;
    ctx.fillStyle = 'rgba(76, 224, 236, 0.12)';
    ctx.beginPath();
    ctx.moveTo(cx, 100);
    ctx.arc(cx, 100, 150, radA - 0.55, radA);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Perfectly symmetrical main HUD frame (18px left, 18px right -> width 348)
    var allLocked = t >= 1.05;
    drawHudPlate(18, 12, LW - 36, 176, allLocked ? '#ffe468' : '#58c8e6', 'rgba(10, 15, 24, 0.92)');
    drawUiText(ctx, allLocked ? '★ 対戦候補3組を捕捉！' : '対戦相手を照合・探索中…', cx, 22, 13, allLocked ? '#ffe878' : '#8ceeff', 'center', false, '800');

    // 4 strictly centered opponent slots: width 58, gap 16 -> total 280 -> x0 = 52 -> centers 81, 155, 229, 303 (avg = 192.0!)
    var slotW = 58, slotH = 68, slotGap = 16;
    var railW = 4 * slotW + 3 * slotGap; // 280
    var railX0 = Math.round((LW - railW) * 0.5); // 52
    var slotY = 50;
    var heroCount = SL.Units.HEROES.length || 60;

    // Glowing horizontal scanner beam sweeping cleanly across railX0..railX0+railW
    if (!allLocked) {
      var scanP = (t * 1.65) % 1;
      var scanX = railX0 + Math.round(scanP * railW);
      ctx.save();
      var sg = ctx.createLinearGradient(scanX - 28, 0, scanX + 4, 0);
      sg.addColorStop(0, 'rgba(72, 224, 234, 0)');
      sg.addColorStop(0.85, 'rgba(72, 224, 234, 0.42)');
      sg.addColorStop(1, '#e0ffff');
      ctx.fillStyle = sg;
      ctx.fillRect(Math.max(railX0, scanX - 28), slotY - 4, Math.min(32, scanX - railX0 + 4), slotH + 8);
      ctx.restore();
    }

    for (var i = 0; i < 4; i++) {
      var lockT = 0.28 + i * 0.20;
      var bx = railX0 + i * (slotW + slotGap);
      var sx = bx + slotW * 0.5;
      var isLocked = t >= lockT;
      var heroIdx = isLocked ? sr.previewIdx[i] : (Math.floor(t * 28 + i * 11) % heroCount);
      var hDef = SL.Units.HEROES[heroIdx];
      var rarCol = hDef ? SL.DataCore.RARITY_META[hDef.rarity].color : '#f6cc60';

      ctx.fillStyle = isLocked ? '#172234' : '#101724';
      ctx.fillRect(bx, slotY, slotW, slotH);
      ctx.strokeStyle = isLocked ? rarCol : '#384c66';
      ctx.lineWidth = isLocked ? 2 : 1;
      ctx.strokeRect(bx + 0.5, slotY + 0.5, slotW - 1, slotH - 1);

      // Clip & draw spinning/locked sprite cleanly inside box
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 2, slotY + 2, slotW - 4, slotH - 4);
      ctx.clip();
      var reelY = isLocked ? 0 : Math.round(Math.sin(t * 48 + i * 2) * 5);
      drawUnitSprite('hero', heroIdx, isLocked ? 'idle' : 'walk', scene.time, sx, slotY + 56 + reelY, { scale: 1.04, shadow: false, flipX: true });
      ctx.restore();

      if (isLocked) {
        if (!sr.locked[i]) {
          sr.locked[i] = true;
          SL.Audio.playSe('slot_stop');
        }
        // Corner target lock-on brackets snapping inward + brief pulse ring
        var dtLock = t - lockT;
        var snap = Math.max(0, 1 - dtLock / 0.14) * 7;
        ctx.strokeStyle = '#ffe878';
        ctx.lineWidth = 2;
        var cLen = 8;
        ctx.beginPath();
        ctx.moveTo(bx - snap, slotY - snap + cLen); ctx.lineTo(bx - snap, slotY - snap); ctx.lineTo(bx - snap + cLen, slotY - snap);
        ctx.moveTo(bx + slotW + snap - cLen, slotY - snap); ctx.lineTo(bx + slotW + snap, slotY - snap); ctx.lineTo(bx + slotW + snap, slotY - snap + cLen);
        ctx.moveTo(bx - snap, slotY + slotH + snap - cLen); ctx.lineTo(bx - snap, slotY + slotH + snap); ctx.lineTo(bx - snap + cLen, slotY + slotH + snap);
        ctx.moveTo(bx + slotW + snap - cLen, slotY + slotH + snap); ctx.lineTo(bx + slotW + snap, slotY + slotH + snap); ctx.lineTo(bx + slotW + snap, slotY + slotH + snap - cLen);
        ctx.stroke();

        if (dtLock < 0.28) {
          var rp = dtLock / 0.28;
          ctx.save();
          ctx.globalAlpha = 1 - rp;
          ctx.strokeStyle = rarCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, slotY + slotH * 0.5, 16 + rp * 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        // Bottom rarity strip
        ctx.fillStyle = 'rgba(8, 12, 20, 0.86)';
        ctx.fillRect(bx + 1, slotY + slotH - 14, slotW - 2, 13);
        drawUiText(ctx, hDef ? hDef.rarity : 'LOCK', sx, slotY + slotH - 13, 9.5, rarCol, 'center', false, '800');
      } else {
        drawUiText(ctx, 'SCAN', sx, slotY + slotH - 13, 9, '#62b8d4', 'center', false, '700');
      }
    }

    // Symmetrical bottom progress gauge
    var barX = railX0, barY = 132, barW = railW, barH = 8;
    var progP = Math.min(1, t / 1.15);
    ctx.fillStyle = '#090d14';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = '#364d68';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);
    var bg2 = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    bg2.addColorStop(0, '#46d8ee');
    bg2.addColorStop(1, '#ffe468');
    ctx.fillStyle = bg2;
    ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * progP), barH - 2);

    drawUiText(ctx, allLocked ? '互角・強敵・難敵の編成・装備を照合完了' : '戦力バランス・シナジー・装備構成を解析中…', cx, 150, 11.5, allLocked ? '#7ef6b4' : '#a8c2dc', 'center', false, '700');

    if (t >= 1.38 && !sr.done) {
      sr.done = true;
      if (sr.onDone) sr.onDone();
    }
  }

  // Grand Summon Cutscene (Multi-ring astral gate + orbiting ribbons + crystal promotion shatter + ult pose!)
  function renderSummon(dt) {
    setCanvasLogicalHeight(210);
    var sm = scene.summon;
    if (!sm) return;
    sm.elapsed += dt;
    var t = sm.elapsed;
    var cx = 192, cy = 96;
    drawBackground('special', 5, null, 210, 'diorama');
    ctx.fillStyle = 'rgba(6, 9, 18, 0.56)';
    ctx.fillRect(0, 0, LW, 210);

    var cur = sm.results[sm.idx];
    if (!cur) return;
    var rar = cur.hero.rarity;
    var rIdx = SL.DataCore.RARITY_IDX[rar];
    var rColor = SL.DataCore.RARITY_META[rar].color;
    var isHigh = rIdx <= 3; // SSR+
    var isUltra = rIdx <= 1; // LR / MR
    var showColor = (cur.promoted && t < 0.48) ? '#82b6e6' : rColor;

    // 1. Ambient rising starlight field
    ctx.save();
    for (var stI = 0; stI < 20; stI++) {
      var sx = ((stI * 47 + Math.sin(t + stI) * 8) % LW + LW) % LW;
      var sy = ((210 - ((t * (22 + (stI % 4) * 10) + stI * 23) % 210)) % 210);
      ctx.fillStyle = stI % 3 === 0 ? showColor : '#e8f2ff';
      ctx.globalAlpha = 0.25 + (stI % 3) * 0.2;
      ctx.fillRect(sx, sy, stI % 4 === 0 ? 2.5 : 1.5, stI % 4 === 0 ? 2.5 : 1.5);
    }
    ctx.restore();

    // 2. Rotating Dual Astral Magic Circle + Hexagram behind gate
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(cx, cy);
    var ringR = 54 + Math.sin(t * 4) * 3;
    ctx.strokeStyle = showColor;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 0.72, t * 2.2, t * 2.2 + Math.PI * 1.45);
    ctx.stroke();
    // Rotating hex vertices
    ctx.strokeStyle = showColor;
    ctx.globalAlpha = 0.45;
    for (var hv = 0; hv < 6; hv++) {
      var a1 = t * 1.8 + hv * (Math.PI / 3);
      var a2 = a1 + (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a1) * ringR * 0.72, Math.sin(a1) * ringR * 0.72);
      ctx.lineTo(Math.cos(a2) * ringR * 0.72, Math.sin(a2) * ringR * 0.72);
      ctx.stroke();
    }
    ctx.restore();

    var gateF = Math.floor(t * 14) % 8;
    var imVfx = imgs.vfx_common;
    if (ready(imVfx)) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(imVfx, gateF * 48, 10 * 48, 48, 48, cx - 68, 22, 136, 136);
      ctx.restore();
    }

    // 3. Layered Astral Beam Column + Orbiting Light Ribbons
    var pW = t < 0.74 ? Math.round(16 + Math.sin(t * 14) * 8 + (isHigh ? 16 : 0)) : Math.max(0, Math.round(42 * (1 - (t - 0.74) * 2.2)));
    if (pW > 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var bg = ctx.createLinearGradient(cx - pW * 1.6, 0, cx + pW * 1.6, 0);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(0.32, showColor);
      bg.addColorStop(0.5, '#ffffff');
      bg.addColorStop(0.68, showColor);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(cx - pW * 1.6, 0, pW * 3.2, 162);
      // Spiral orbiting sparks rising up beam
      for (var sp = 0; sp < 10; sp++) {
        var sa = t * 6.5 + sp * 0.628;
        var sx2 = cx + Math.cos(sa) * (pW * 0.9 + 12);
        var sy2 = 152 - ((t * 140 + sp * 18) % 150);
        ctx.fillStyle = sp % 2 === 0 ? '#ffffff' : showColor;
        ctx.fillRect(sx2 - 1.5, sy2, 3, 5);
      }
      ctx.restore();
    }

    // Top-left counter badge + top-right rarity aura indicator after reveal
    drawHudPlate(6, 6, 56, 20, '#6284aa', 'rgba(10, 14, 22, 0.88)');
    drawUiText(ctx, (sm.idx + 1) + '/' + sm.results.length, 34, 10, 11, '#eef4fa', 'center', false, '700');

    // Promotion shatter shockwave!
    if (cur.promoted && t >= 0.46 && t < 0.78) {
      var pp = (t - 0.46) / 0.32;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - pp);
      ctx.strokeStyle = '#ffe878';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 + pp * 120, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawHudPlate(114, 166, 156, 26, '#ffe468', 'rgba(18, 16, 26, 0.94)');
      drawUiText(ctx, '★ 昇格兆候!! ★', cx, 173, 13, '#ffe468', 'center', false, '800');
      if (!sm.promoSfx) { sm.promoSfx = true; SL.Audio.playSe('summon_high'); }
    }

    if (t >= 0.62) {
      var isSil = t < 0.80;
      if (!sm.revealSfx && !isSil) {
        sm.revealSfx = true;
        sm.revealed = true;
        SL.Audio.playSe(rIdx === 0 ? 'summon_mr' : (rIdx <= 2 ? 'summon_high' : (rIdx <= 4 ? 'summon_sr' : 'summon_open')));
        if (sm.onReveal) sm.onReveal();
      }
      // Expanding reveal shockwave rings + high-rarity halo!
      if (!isSil) {
        var rt = t - 0.80;
        if (rt < 0.65) {
          var rp2 = rt / 0.65;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.max(0, 1 - rp2);
          ctx.strokeStyle = rColor;
          ctx.lineWidth = isUltra ? 3.2 : 2.2;
          ctx.beginPath();
          ctx.ellipse(cx, 148, 22 + rp2 * 130, 7 + rp2 * 36, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (isHigh) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, 108, 18 + rp2 * 86, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
        // Persistent orbiting stars for SSR+
        if (isHigh) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (var oh = 0; oh < (isUltra ? 10 : 6); oh++) {
            var oa = rt * 2.5 + oh * (Math.PI * 2 / (isUltra ? 10 : 6));
            ctx.fillStyle = oh % 2 === 0 ? '#ffffff' : rColor;
            ctx.fillRect(cx + Math.cos(oa) * 58, 104 + Math.sin(oa) * 18, 3, 3);
          }
          ctx.restore();
        }
      }

      var dropY = isSil ? Math.round(86 + ((t - 0.62) / 0.18) * 64) : 150;
      drawUnitSprite('hero', cur.hero.spriteIdx, isSil ? 'idle' : 'ultimate', Math.max(0, t - 0.80), cx, dropY, {
        scale: 2.05,
        tintColor: isSil ? showColor : null
      });
      if (!isSil) {
        drawHudPlate(26, 158, LW - 52, 46, rColor, 'rgba(10, 14, 22, 0.94)');
        drawUiText(ctx, '[' + rar + ']  ' + cur.hero.name, cx, 164, 13.5, rColor, 'center', false, '800');
        var sub = cur.isNew
          ? ('NEW! ' + cur.hero.element + ' / ' + cur.hero.race + ' / ' + cur.hero.job)
          : ('キャラの欠片 +' + cur.shards + '（' + cur.hero.element + '・' + cur.hero.job + '）');
        drawUiText(ctx, sub, cx, 184, 11, cur.isNew ? '#72f4ac' : '#c8d6f0', 'center', false, '700');
      }
    }
  }

  // Grand Awakening Cutscene (Rotating magic circle -> converging starlight -> shockwave rings + ult pose + orbiting stars!)
  function renderAwaken(dt) {
    setCanvasLogicalHeight(210);
    var aw = scene.awaken;
    if (!aw) return;
    aw.elapsed += dt;
    var t = aw.elapsed;
    var elemCol = (SL.DataCore.ELEMENT_META[aw.hero.element] && SL.DataCore.ELEMENT_META[aw.hero.element].color) || '#f6d260';

    drawBackground('special', 5, null, 210, 'diorama');
    // Dramatic localized darkening (NO white full-screen flash, NO screen shake!)
    ctx.fillStyle = 'rgba(6, 9, 16, 0.58)';
    ctx.fillRect(0, 0, LW, 210);

    var cx = 192, cy = 112, footY = 148;

    // 1. Rotating Dual Magic Circle under hero
    ctx.save();
    ctx.translate(cx, footY - 4);
    var circleP = Math.min(1, t / 0.45);
    var rOuter = (36 + circleP * 44) * (t > 0.55 ? 1 + Math.sin(t * 4) * 0.03 : 1);
    ctx.strokeStyle = t >= 0.55 ? 'rgba(248, 214, 96, 0.78)' : 'rgba(120, 218, 255, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, rOuter, rOuter * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = elemCol;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 0, rOuter * 0.72, rOuter * 0.20, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating geometric hex points on the ellipse
    for (var mi = 0; mi < 6; mi++) {
      var a1 = t * 2.2 + (mi * Math.PI) / 3;
      var a2 = a1 + (Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a1) * rOuter * 0.72, Math.sin(a1) * rOuter * 0.20);
      ctx.lineTo(Math.cos(a2) * rOuter * 0.72, Math.sin(a2) * rOuter * 0.20);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Phase 1 (0..0.55s): Converging Spiral Starlight Particles
    if (t < 0.62) {
      var conv = Math.min(1, t / 0.55);
      ctx.save();
      for (var pi = 0; pi < 18; pi++) {
        var ang = pi * 0.349 + conv * 4.2;
        var dist = (1 - conv) * (95 + (pi % 3) * 28);
        var px = cx + Math.cos(ang) * dist;
        var py = cy + Math.sin(ang) * dist * 0.55 - (1 - conv) * 18;
        ctx.fillStyle = pi % 2 === 0 ? '#ffe888' : elemCol;
        ctx.globalAlpha = 0.35 + conv * 0.65;
        ctx.beginPath();
        ctx.arc(px, py, pi % 3 === 0 ? 2.4 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Phase 2 (0.55s): Breakthrough Light Pillar + Dual Shockwave Rings + Burst SE
    if (t >= 0.55) {
      if (!aw.burstSfx) {
        aw.burstSfx = true;
        if (SL.Audio) SL.Audio.playSe('awaken_burst');
      }
      var bt = t - 0.55;
      // Localized golden ascension column behind hero
      var colAlpha = Math.max(0.14, 0.68 - bt * 0.55);
      var colW = Math.max(24, 52 - bt * 24);
      ctx.save();
      ctx.fillStyle = elemCol;
      ctx.globalAlpha = colAlpha * 0.45;
      ctx.fillRect(cx - colW, 0, colW * 2, footY + 6);
      ctx.fillStyle = '#fff2b0';
      ctx.globalAlpha = colAlpha * 0.55;
      ctx.fillRect(cx - colW * 0.42, 0, colW * 0.84, footY + 4);
      ctx.restore();

      // Expanding dual shockwave rings
      if (bt < 0.75) {
        var rp = bt / 0.75;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - rp);
        ctx.strokeStyle = '#ffe888';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx, footY - 8, 18 + rp * 115, 6 + rp * 34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = elemCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 4, 12 + rp * 82, 12 + rp * 54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Rising starlight motes & orbiting halo
      ctx.save();
      for (var oi = 0; oi < 10; oi++) {
        var oa = bt * 2.6 + oi * (Math.PI * 2 / 10);
        var ox = cx + Math.cos(oa) * (46 + Math.sin(bt * 3 + oi) * 6);
        var oy = cy - 6 + Math.sin(oa) * 16 - ((bt * 24 + oi * 14) % 42);
        ctx.fillStyle = oi % 2 === 0 ? '#fff6c4' : elemCol;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(ox, oy, 2.5, 2.5);
      }
      ctx.restore();
    }

    var imVfx = imgs.vfx_common;
    if (ready(imVfx) && t >= 0.48 && t < 1.35) {
      var f = Math.min(7, Math.floor(((t - 0.48) / 0.87) * 8));
      ctx.drawImage(imVfx, f * 48, 11 * 48, 48, 48, 128, 22, 128, 128);
    }

    // Hero sprite (idle during charge -> dramatic Skill-3 pose on breakthrough!)
    drawUnitSprite('hero', aw.hero.spriteIdx, t >= 0.55 ? 'ultimate' : 'idle', t >= 0.55 ? (t - 0.55) : t, cx, footY, { scale: 2.05 });

    // Top 5-Star Socket Bar (newly unlocked star flies in & locks into place at 0.55s!)
    var starX0 = cx - 49;
    drawHudPlate(starX0 - 10, 8, 118, 26, '#d6ac48', 'rgba(10, 14, 22, 0.86)');
    for (var s = 1; s <= 5; s++) {
      var sx = starX0 + (s - 1) * 20;
      var sy = 12;
      if (s < aw.newAwaken) {
        drawIcon(12, 0, sx, sy, 18);
      } else if (s === aw.newAwaken) {
        if (t < 0.55) {
          drawIcon(13, 0, sx, sy, 18);
          var sp = Math.min(1, t / 0.55);
          var fx = cx + (sx + 9 - cx) * sp;
          var fy = cy - (cy - (sy + 9)) * (sp * sp);
          drawIcon(12, 0, fx - 9, fy - 9, 18);
        } else {
          var pop = Math.max(0, 1 - (t - 0.55) * 4.5);
          var ssz = Math.round(18 + pop * 8);
          drawIcon(12, 0, sx - Math.floor((ssz - 18) / 2), sy - Math.floor((ssz - 18) / 2), ssz);
        }
      } else {
        drawIcon(13, 0, sx, sy, 18);
      }
    }

    // Bottom Result Banner (springs in cleanly after breakthrough)
    if (t >= 0.62) {
      var bp = Math.min(1, (t - 0.62) / 0.22);
      var ease = 1 - Math.pow(1 - bp, 3);
      var by = Math.round(176 - ease * 18);
      var boxH = aw.unlocked ? 46 : 30;
      drawHudPlate(30, by, LW - 60, boxH, '#f6cc58', 'rgba(10, 15, 24, 0.94)');
      drawUiText(ctx, '覚醒 ☆' + aw.newAwaken + ' 到達！', cx, by + 6, 13, '#ffe888', 'center', false, '800');
      if (aw.unlocked) {
        drawUiText(ctx, '新アビリティ解放：' + aw.unlocked.name, cx, by + 25, 11.5, '#72f4b0', 'center', false, '700');
      }
    }
  }

  // NEW: Grand Skill Training Tome Cutscene (Tome open -> 4-axis rune convergence -> cyan halo + ult pose!)
  function renderTrain(dt) {
    setCanvasLogicalHeight(210);
    var tr = scene.train;
    if (!tr) return;
    tr.elapsed += dt;
    var t = tr.elapsed;

    drawBackground('special', 4, null, 210, 'diorama');
    ctx.fillStyle = 'rgba(7, 13, 22, 0.66)';
    ctx.fillRect(0, 0, LW, 210);

    var cx = 192, cy = 108, footY = 148;

    // 1. Open Tome Arcana Emblem behind hero
    ctx.save();
    var ringP = Math.min(1, t / 0.45);
    var r = 26 + ringP * 38;
    ctx.strokeStyle = 'rgba(92, 236, 224, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 204, 88, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, r * 0.74, t * 2, t * 2 + Math.PI * 1.45);
    ctx.stroke();
    // Stylized open tome book icon in upper backdrop
    drawIcon(13, 3, cx - 12, 12, 24);
    ctx.restore();

    // 2. Phase 1 (0..0.55s): 4-Axis Colored Rune Particles Converging into Hero
    var runeCols = ['#f6d060', '#58c8f4', '#64e29c', '#c682f4'];
    if (t < 0.60) {
      var conv = Math.min(1, t / 0.55);
      ctx.save();
      for (var ri = 0; ri < 16; ri++) {
        var ang = ri * 0.392 + conv * 3.8;
        var dist = (1 - conv) * (88 + (ri % 4) * 18);
        var rx = cx + Math.cos(ang) * dist;
        var ry = cy - 6 + Math.sin(ang) * dist * 0.62;
        ctx.fillStyle = runeCols[ri % 4];
        ctx.globalAlpha = 0.4 + conv * 0.6;
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
      ctx.restore();
    }

    // 3. Phase 2 (0.55s+): Cyan Mastery Shockwave + Slash Arc + SE
    if (t >= 0.55) {
      if (!tr.learnSfx) {
        tr.learnSfx = true;
        if (SL.Audio) SL.Audio.playSe('train_learn');
      }
      var bt = t - 0.55;
      if (bt < 0.72) {
        var rp = bt / 0.72;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - rp);
        ctx.strokeStyle = '#6cf4e2';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, footY - 10, 18 + rp * 112, 6 + rp * 30, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Horizontal arcane flash ribbon (localized, NOT full screen!)
        ctx.fillStyle = 'rgba(108, 244, 226, 0.55)';
        ctx.fillRect(cx - 24 - rp * 140, cy - 10, (24 + rp * 140) * 2, Math.max(1, 5 * (1 - rp)));
        ctx.restore();
      }
      // Floating cyan runes
      ctx.save();
      for (var oi = 0; oi < 8; oi++) {
        var oa = bt * 2.4 + oi * (Math.PI * 2 / 8);
        ctx.fillStyle = oi % 2 === 0 ? '#7ef8ea' : '#ffe688';
        ctx.globalAlpha = 0.78;
        ctx.fillRect(cx + Math.cos(oa) * 50, cy - 8 + Math.sin(oa) * 18, 3, 3);
      }
      ctx.restore();
    }

    var imVfx = imgs.vfx_common;
    if (ready(imVfx) && t >= 0.50 && t < 1.32) {
      var f = Math.min(7, Math.floor(((t - 0.50) / 0.82) * 8));
      ctx.drawImage(imVfx, f * 48, 8 * 48, 48, 48, 128, 24, 128, 128);
    }

    drawUnitSprite('hero', tr.hero.spriteIdx, t >= 0.55 ? 'ultimate' : 'idle', t >= 0.55 ? (t - 0.55) : t, cx, footY, { scale: 2.05 });

    if (t >= 0.62) {
      var bp = Math.min(1, (t - 0.62) / 0.22);
      var ease = 1 - Math.pow(1 - bp, 3);
      var by = Math.round(176 - ease * 18);
      drawHudPlate(22, by, LW - 44, 46, '#64ecdc', 'rgba(9, 20, 28, 0.95)');
      drawUiText(ctx, '鍛錬習得：技' + (tr.skillIdx + 1) + '「' + tr.skill.name + '」', cx, by + 6, 12.5, '#7af8ea', 'center', false, '800');
      drawUiText(ctx, '★' + (tr.skill.train ? tr.skill.train.text : ''), cx, by + 25, 11, '#ffe894', 'center', false, '700');
    }
  }

  // Result Showcase (NO MVP! Displays ALL parameter growths cleanly stacked right above each hero sprite!)
  function renderResult() {
    setCanvasLogicalHeight(164);
    var r = scene.result;
    if (!r) return;
    drawBackground(r.stage.bgSheet, r.stage.bgIdx, null, 164, 'diorama');
    var pIds = scene.partyIds || [];
    var n = Math.min(8, pIds.length);
    var sum = r.repeatSummary;
    var showSum = !!(sum && scene.resultViewMode !== 'last');
    var growSrc = showSum ? sum.growthLogs : r.growthLogs;
    var anyWin = !!(r.won || (sum && sum.wins > 0));

    for (var i = 0; i < n; i++) {
      var def = SL.Units.HERO_BY_ID[pIds[i]];
      if (!def) continue;
      var cols = n > 4 ? 4 : n;
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = cols === 1 ? 192 : Math.round(52 + col * (280 / Math.max(1, cols - 1)));
      var y = n > 4 ? (row === 0 ? 114 : 152) : 148;
      drawUnitSprite('hero', def.spriteIdx, 'idle', scene.time + i * 0.18, x, y, { scale: n > 4 ? 0.80 : 1.14 });

      // Hero name subtle label right below feet for instant identification
      if (n <= 4) {
        drawUiText(ctx, def.name, x, y + 2, 9.5, '#dce8f6', 'center', true, '700');
      }

      // Display ALL parameter gains cleanly stacked above sprite (2 stats/line, up to 3 lines = all 6 stats!)
      var g = growSrc ? growSrc.find(function (xLog) { return xLog.heroId === def.id; }) : null;
      if (g && g.gains && g.gains.length && anyWin) {
        var pop = Math.sin(Math.min(1, scene.time * 3.5) * Math.PI * 0.65);
        var lines = [];
        for (var gi = 0; gi < g.gains.length; gi += 2) {
          var pair = g.gains.slice(gi, gi + 2).map(function (x2) { return x2.stat + '+' + x2.val; }).join(' ');
          lines.push({ text: pair, isHp: g.gains[gi].stat === 'HP' });
        }
        var baseTopY = y - (n > 4 ? 44 : 58) - Math.round(pop * 3);
        var lineH = 12;
        for (var li = 0; li < lines.length; li++) {
          var ly = baseTopY - (lines.length - 1 - li) * lineH;
          if (ly < 24) ly = 24 + li * 11;
          drawUiText(ctx, lines[li].text, x, ly, 10, lines[li].isHp ? '#ffe474' : '#7cf6b0', 'center', true, '800');
        }
      }
    }
    var bannerTxt = showSum
      ? (r.won ? ('REPEAT COMPLETE (' + sum.totalRuns + '戦)') : ('REPEAT STOP (' + sum.wins + '/' + sum.totalRuns + '勝)'))
      : (r.won ? 'VICTORY' : 'DEFEAT');
    drawUiText(ctx, bannerTxt, 192, 8, 13.5, anyWin ? '#f8dc7c' : '#f07468', 'center', true, '800');
  }

  // Clean Matte Showcase Renderer (Elliptical pedestal glow + smooth grounded oval shadow!)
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

    var py = Math.round(ch * 0.84);
    showcaseCtx.save();
    showcaseCtx.fillStyle = 'rgba(204, 168, 86, 0.14)';
    showcaseCtx.beginPath();
    showcaseCtx.ellipse(cw * 0.5, py, cw * 0.34, Math.max(4, ch * 0.065), 0, 0, Math.PI * 2);
    showcaseCtx.fill();
    showcaseCtx.fillStyle = 'rgba(110, 214, 236, 0.14)';
    showcaseCtx.beginPath();
    showcaseCtx.ellipse(cw * 0.5, py, cw * 0.22, Math.max(2.5, ch * 0.04), 0, 0, Math.PI * 2);
    showcaseCtx.fill();
    showcaseCtx.restore();

    var d = showcaseDef;
    var sc;
    if (d.category === 'boss') {
      sc = Math.min((cw * 0.92) / 144, (ch * 0.88) / 144);
    } else {
      sc = Math.min(2.4, Math.floor(Math.min(cw, ch) / 48 * 10) / 10);
      if (sc < 1.6) sc = 1.6;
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
    requestFrame();
  }

  function setShowcaseAnim(anim) {
    showcaseAnim = anim || 'idle';
    showcaseAnimTime = 0;
    requestFrame();
  }

  function clearShowcase() {
    showcaseCanvas = null; showcaseCtx = null; showcaseDef = null;
    if (!needsAnyRender()) stopLoop();
  }

  function loop(ts) {
    rafId = null;
    var dt = Math.min(0.12, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    scene.time += dt;

    var hasShowcase = !!(showcaseCanvas && showcaseDef);
    if (!needsAnyRender()) {
      stopLoop();
      return;
    }

    if (scene.mode === 'battle') {
      var b = SL.Battle.get();
      if (b) {
        if (!b.paused) {
          SL.Battle.tick(Math.min(0.05, dt));
          renderBattle(Math.min(0.05, dt));
          pauseFrameDrawn = false;
        } else if (!pauseFrameDrawn) {
          renderBattle(0);
          pauseFrameDrawn = true;
        }
      }
    } else if (scene.mode === 'prep') {
      renderPrep();
    } else if (scene.mode === 'arena_search') {
      renderArenaSearch(Math.min(0.05, dt));
    } else if (scene.mode === 'summon') {
      renderSummon(Math.min(0.05, dt));
    } else if (scene.mode === 'awaken') {
      renderAwaken(Math.min(0.05, dt));
    } else if (scene.mode === 'train') {
      renderTrain(Math.min(0.05, dt));
    } else if (scene.mode === 'result') {
      renderResult();
    }

    if (hasShowcase) renderShowcase(dt);
    scheduleNext();
  }

  function setScene(cfg) {
    if (cfg && cfg.mode === 'battle') cachedBattleH = 0;
    Object.assign(scene, cfg);
    pauseFrameDrawn = false;
    if (!needsAnyRender()) { stopLoop(); return; }
    requestFrame();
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
      awaken: { hero: heroDef, newAwaken: newAwaken, unlocked: unlocked, elapsed: 0, burstSfx: false }
    });
  }

  function startTrainAnim(heroDef, skillIdx, skillObj) {
    SL.Audio.playSe('train_open');
    setScene({
      mode: 'train',
      train: { hero: heroDef, skillIdx: skillIdx, skill: skillObj, elapsed: 0, learnSfx: false }
    });
  }

  function skipCutsceneAnim() {
    if (scene.mode === 'awaken' && scene.awaken && scene.awaken.elapsed < 1.2) {
      scene.awaken.elapsed = 1.25;
      return true;
    }
    if (scene.mode === 'train' && scene.train && scene.train.elapsed < 1.2) {
      scene.train.elapsed = 1.25;
      return true;
    }
    return false;
  }

  SL.Renderer = {
    init: init,
    setScene: setScene,
    requestFrame: requestFrame,
    invalidateBattleHeight: invalidateBattleHeight,
    mountShowcase: mountShowcase,
    setShowcaseAnim: setShowcaseAnim,
    clearShowcase: clearShowcase,
    startArenaSearch: startArenaSearch,
    startSummonAnim: startSummonAnim,
    advanceSummonAnim: advanceSummonAnim,
    startAwakenAnim: startAwakenAnim,
    startTrainAnim: startTrainAnim,
    skipCutsceneAnim: skipCutsceneAnim,
    getScene: function () { return scene; }
  };
})(window.SL = window.SL || {});
