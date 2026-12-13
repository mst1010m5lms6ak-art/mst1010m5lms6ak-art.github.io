(function (SL) {
  'use strict';

  // =========================================================================
  // 90 COMPLETELY UNIQUE SKILL-3 VFX (H01..H60 Heroes + B01..B30 Bosses)
  // - ZERO shared fallback or duplicated choreography across any two units
  // - All 'all' / 'ally_all' ultimates lock onto the full 4-unit formation zone
  //   (regardless of how many units remain alive!)
  // - Strict thermal-friendly Canvas 2D: zero shadowBlur, zero screen shake,
  //   zero full-screen flash, minimal per-frame allocations
  // =========================================================================

  var FOE_ZONE  = { cx: 100, cy: 244, footY: 274, rx: 78, ry: 52 };
  var ALLY_ZONE = { cx: 292, cy: 244, footY: 274, rx: 78, ry: 52 };

  // Lightweight deterministic hash (0..1) for particles without Math.random churn
  function h01(seed) {
    var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function envSin(p) { return Math.sin(Math.max(0, Math.min(1, p)) * Math.PI); }
  function easeOut3(p) { var t = 1 - Math.max(0, Math.min(1, p)); return 1 - t * t * t; }

  function drawRing(ctx, x, y, rx, ry, col, lw, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawPoly(ctx, x, y, r, sides, rot, col, fillCol, lw) {
    ctx.beginPath();
    for (var i = 0; i < sides; i++) {
      var a = rot + (i * Math.PI * 2) / sides;
      var px = x + Math.cos(a) * r;
      var py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
    if (col) { ctx.strokeStyle = col; ctx.lineWidth = lw || 1.8; ctx.stroke(); }
  }

  function drawStar(ctx, x, y, rOut, rIn, pts, rot, fillCol, strokeCol) {
    ctx.beginPath();
    for (var i = 0; i < pts * 2; i++) {
      var r = (i % 2 === 0) ? rOut : rIn;
      var a = rot + (i * Math.PI) / pts;
      var px = x + Math.cos(a) * r;
      var py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
    if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.4; ctx.stroke(); }
  }

  function drawBolt(ctx, x0, y0, x1, y1, segs, jit, seed, col, lw) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (var i = 1; i < segs; i++) {
      var t = i / segs;
      var nx = x0 + (x1 - x0) * t + (h01(seed + i * 7.3) - 0.5) * 2 * jit;
      var ny = y0 + (y1 - y0) * t + (h01(seed + i * 13.1) - 0.5) * jit * 0.45;
      ctx.lineTo(nx, ny);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function drawSlash(ctx, cx, cy, rx, ry, rot, a0, a1, col, lw) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, a0, a1);
    ctx.stroke();
  }

  function drawRadialGlow(ctx, x, y, r, c0, c1, alpha) {
    var g = ctx.createRadialGradient(x, y, 1, x, y, Math.max(2, r));
    g.addColorStop(0, c0);
    g.addColorStop(0.52, c1);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, r), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPillar(ctx, cx, topY, botY, halfW, col, alpha) {
    var hw = Math.max(2, halfW);
    var g = ctx.createLinearGradient(cx - hw, 0, cx + hw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.28, col);
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.72, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(cx - hw, topY, hw * 2, Math.max(4, botY - topY));
  }

  function drawArrow(ctx, x, y, ang, len, col, headCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = headCol || '#ffffff';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-3, -3.5);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(ctx, x, y, sz, rot, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, sz, sz * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawZoneSeal(ctx, cx, fy, rx, p, col, col2) {
    var e = easeOut3(p), a = envSin(p);
    drawRing(ctx, cx, fy, rx * (0.35 + e * 0.72), rx * 0.28 * (0.35 + e * 0.72), col, 2.4, a * 0.75);
    drawRing(ctx, cx, fy, rx * (0.22 + e * 0.52), rx * 0.20 * (0.22 + e * 0.52), col2 || '#ffffff', 1.2, a * 0.65);
  }

  // =========================================================================
  // BESPOKE RENDERERS: ALL 60 HEROES (H01..H60) + ALL 30 BOSSES (B01..B30)
  // Signature: fn(ctx, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a)
  //   cx, cy : target center (locked to 4-unit formation zone for all/ally_all)
  //   fy     : ground line Y
  //   rx, ry : effect half-extents (78x52 for all/ally_all -> engulfs all 4 slots!)
  //   fx, fy0: caster visual origin (including ±9px forward lunge & boss height)
  //   dir    : -1 (right->left ally attack) or +1 (left->right foe attack)
  //   p      : 0..1 normalized progress, e = easeOut3(p), a = envSin(p)
  // =========================================================================
  var R = {
    // --- H01..H06: KNIGHTS ---
    H01: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ガルド「紅蓮盾撃」: Forged crimson heater-shield slamming forward + iron-cross flame shockwall
      var shX = fx + (cx - fx) * Math.min(1, p * 2.1);
      c.globalCompositeOperation = 'lighter';
      drawRadialGlow(c, cx, cy, 48 * e + 16, '#fff6cc', '#f05a22', a * 0.85);
      // Giant heater-shield crest
      c.save();
      c.translate(shX, cy - 2);
      var sc = 0.65 + e * 0.65;
      c.scale(sc, sc);
      c.globalAlpha = a * 0.95;
      c.fillStyle = 'rgba(220, 62, 24, 0.55)';
      c.strokeStyle = '#ffd884';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, -24); c.lineTo(20, -16); c.lineTo(17, 10); c.lineTo(0, 26); c.lineTo(-17, 10); c.lineTo(-20, -16);
      c.closePath();
      c.fill(); c.stroke();
      // Blazing iron cross emblem
      c.fillStyle = '#fff5c8';
      c.fillRect(-3, -15, 6, 30);
      c.fillRect(-13, -5, 26, 6);
      c.restore();
      // Twin expanding flame shockwalls
      for (var i = 0; i < 2; i++) {
        drawRing(c, cx, fy - 4, (24 + e * (rx + 10)) * (1 - i * 0.25), 14 + e * 14, i === 0 ? '#ff8234' : '#ffe498', 3 - i, a * 0.85);
      }
      for (var k = 0; k < 14; k++) {
        var ang = k * 0.45 + p * 2.2;
        var d = 14 + e * (rx * 0.95);
        c.globalAlpha = a;
        c.fillStyle = k % 2 === 0 ? '#fff2b0' : '#f25824';
        c.fillRect(cx + Math.cos(ang) * d - 2, cy + Math.sin(ang) * d * 0.55 - p * 22, 4, 3);
      }
    },

    H02: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ミヅチ「海竜渦衝」: Coiling serpentine azure water-dragon weaving across all 4 slots + freeze mist
      drawZoneSeal(c, cx, fy, rx, p, '#3ea8f4', '#b8f4ff');
      c.globalCompositeOperation = 'lighter';
      // Serpentine coiling dragon ribbon
      for (var pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass === 0 ? '#36a2f4' : '#d8fbff';
        c.lineWidth = pass === 0 ? 11 * a : 4 * a;
        c.lineCap = 'round';
        c.globalAlpha = a * (pass === 0 ? 0.78 : 0.95);
        c.beginPath();
        for (var s = 0; s <= 24; s++) {
          var t = s / 24;
          var x = cx + dir * (rx * 1.15 - t * rx * 2.3);
          var y = cy + Math.sin(t * Math.PI * 3.2 - p * 11) * (ry * 0.62) - (1 - Math.abs(t - 0.5) * 2) * 14;
          if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      // Dragon head crest at leading edge
      var hx = cx - dir * (rx * 0.95) * Math.sin(p * Math.PI * 0.85);
      var hy = cy - 12 + Math.cos(p * 10) * 12;
      drawStar(c, hx, hy, 18 * a, 7 * a, 6, p * 5, '#e8feff', '#48b8ff');
      // Freezing crystal droplets across full zone
      for (var i = 0; i < 16; i++) {
        var ix = cx + (h01(i + 20) - 0.5) * rx * 2.05;
        var iy = fy - 4 - ((p * 88 + i * 11) % 86);
        c.fillStyle = i % 2 === 0 ? '#ffffff' : '#6edcff';
        c.globalAlpha = a * 0.9;
        drawPoly(c, ix, iy, 3.2, 4, p * 4 + i, null, c.fillStyle);
      }
    },

    H03: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // アマネ「天輪審判陣」: Triple concentric angel halos + 6 feathered golden broadswords impaling 4 slots
      drawZoneSeal(c, cx, fy, rx, p, '#f8d658', '#ffffff');
      c.globalCompositeOperation = 'lighter';
      // 3 descending celestial halos
      for (var h = 0; h < 3; h++) {
        var hy = cy - 68 + h * 18 + e * 22;
        var hr = rx * (0.98 - h * 0.22);
        drawRing(c, cx, hy, hr, hr * 0.24, h === 1 ? '#ffffff' : '#f8d658', 2.6 - h * 0.5, a * 0.88);
      }
      // 6 vertical broadswords plunging into formation
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.055) / 0.55));
        if (sp <= 0) continue;
        var sx = cx + ((i / 5) - 0.5) * rx * 1.85;
        var dropY = (cy - 92) + easeOut3(sp) * 112;
        c.globalAlpha = envSin(sp) * 0.95;
        c.strokeStyle = '#fff9d6';
        c.lineWidth = 3.6;
        c.beginPath(); c.moveTo(sx, dropY - 46); c.lineTo(sx, dropY + 8); c.stroke();
        c.strokeStyle = '#f4c63c';
        c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(sx - 9, dropY - 34); c.lineTo(sx + 9, dropY - 34); c.stroke();
        if (sp > 0.45) drawRing(c, sx, fy - 4, (sp - 0.45) * 44, (sp - 0.45) * 14, '#ffe888', 1.6, (1 - sp) * 1.5);
      }
    },

    H04: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // バルト「大砕き戦斧」: Colossal iron battleaxe crescent cleave + tectonic ground cracks & boulders
      c.globalCompositeOperation = 'lighter';
      var swP = Math.min(1, p / 0.5);
      drawSlash(c, cx + 8, cy - 6, rx * 0.95, ry * 0.85, -0.35, -2.5, -2.5 + swP * 3.1, '#e6eef6', 11 * a);
      drawSlash(c, cx + 8, cy - 6, rx * 0.78, ry * 0.72, -0.35, -2.3, -2.3 + swP * 2.9, '#ffffff', 4.5 * a);
      c.globalCompositeOperation = 'source-over';
      if (p > 0.25) {
        var fp = (p - 0.25) / 0.75;
        // Ground fissures
        c.strokeStyle = '#d4dce6';
        c.lineWidth = 2.2;
        c.globalAlpha = (1 - fp) * 0.92;
        for (var cr = 0; cr < 5; cr++) {
          var ang = (cr - 2) * 0.55;
          drawBolt(c, cx, fy - 2, cx + Math.cos(ang) * (rx * 0.95 * easeOut3(fp)), fy - 2 + Math.sin(ang) * 20, 4, 6, 40 + cr * 9, '#f0f5fa', 2.2);
        }
        // Flying stone chunks
        for (var b = 0; b < 10; b++) {
          var ba = -Math.PI * 0.15 - (b / 9) * Math.PI * 0.7;
          var dist = fp * (42 + (b % 3) * 18);
          var bx = cx + Math.cos(ba) * dist * 1.3;
          var by = fy - 4 + Math.sin(ba) * dist - fp * (1 - fp) * 44;
          drawPoly(c, bx, by, 4 + (b % 3), 5, fp * 8 + b, '#ffffff', '#6d7b8c', 1);
        }
      }
    },

    H05: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 鋼衛ロク「疾風要塞砲」: Hexagonal emerald mech-turret grid + quad cyclone rail-shells over all 4 slots
      drawZoneSeal(c, cx, fy, rx, p, '#48d492', '#c8ffea');
      c.globalCompositeOperation = 'lighter';
      // 4 glowing hex-turret gates arranged along caster side firing across full enemy zone
      for (var i = 0; i < 4; i++) {
        var ty = cy - 36 + i * 24;
        var tx = fx + dir * 24;
        var ex = cx + dir * (rx * 0.95);
        c.globalAlpha = a * 0.85;
        drawPoly(c, tx, ty, 9, 6, p * 3 + i, '#6ef6b4', 'rgba(40,180,120,0.3)', 1.6);
        var bp = Math.max(0, Math.min(1, (p - i * 0.06) / 0.58));
        if (bp > 0) {
          var curX = tx + (ex - tx) * easeOut3(bp);
          c.strokeStyle = '#52e49c';
          c.lineWidth = 6 * envSin(bp);
          c.beginPath(); c.moveTo(tx, ty); c.lineTo(curX, ty); c.stroke();
          c.strokeStyle = '#eafff5';
          c.lineWidth = 2 * envSin(bp);
          c.beginPath(); c.moveTo(tx, ty); c.lineTo(curX, ty); c.stroke();
          // Spiral wind rings wrapping rail shell
          drawRing(c, curX, ty, 6, 15 * envSin(bp), '#9affcf', 1.6, envSin(bp));
        }
      }
      // Target hex-matrix flash over all 4 slots
      for (var h = -1; h <= 1; h++) {
        drawPoly(c, cx + h * 46, cy + (h % 2) * 10, 18 + e * 10, 6, -p * 2, '#7ef8be', null, 1.5);
      }
    },

    H06: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ヨミヤ「冥府断絶壁」: Twin obsidian underworld monolith gates slamming shut + violet chain seals across 4 slots
      var slam = easeOut3(Math.min(1, p / 0.45));
      var openW = (1 - slam) * (rx * 0.85);
      c.globalAlpha = a * 0.92;
      // Left & right obsidian fortress monolith doors
      var dw = rx * 0.96, dh = 96;
      c.fillStyle = '#140c22';
      c.strokeStyle = '#c074ff';
      c.lineWidth = 2.4;
      c.fillRect(cx - dw - openW, fy - dh, dw, dh);
      c.strokeRect(cx - dw - openW, fy - dh, dw, dh);
      c.fillRect(cx + openW, fy - dh, dw, dh);
      c.strokeRect(cx + openW, fy - dh, dw, dh);
      // Glowing violet rune chains snapping across closed gate
      c.globalCompositeOperation = 'lighter';
      if (p > 0.35) {
        var cp = (p - 0.35) / 0.65;
        c.strokeStyle = '#d490ff';
        c.lineWidth = 3;
        c.globalAlpha = envSin(cp) * 0.95;
        c.beginPath();
        c.moveTo(cx - rx, fy - dh + 14); c.lineTo(cx + rx, fy - 14);
        c.moveTo(cx + rx, fy - dh + 14); c.lineTo(cx - rx, fy - 14);
        c.stroke();
        // Central underworld seal lock
        drawStar(c, cx, fy - dh * 0.5, 22 * envSin(cp), 9 * envSin(cp), 8, cp * 3, '#f2dcff', '#b462ff');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#b86ef4', '#f2dcff');
    },

    // --- H07..H12: WARRIORS ---
    H07: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ゴウタ「大地割り」: Vertical bronze-gold shock-cleaver splitting earth + twin dust-geyser plumes
      c.globalCompositeOperation = 'lighter';
      var cleaveP = Math.min(1, p / 0.38);
      // Giant vertical cleaver blade beam
      drawPillar(c, cx, cy - 86, fy + 4, 14 * (1 - p * 0.4), '#e2c890', a);
      // Twin erupting seismic columns left & right of fault line
      if (p > 0.22) {
        var gp = (p - 0.22) / 0.78;
        for (var side = -1; side <= 1; side += 2) {
          for (var g = 0; g < 3; g++) {
            var gx = cx + side * (16 + g * 20) * easeOut3(gp);
            var gh = (62 - g * 12) * envSin(gp);
            c.fillStyle = g === 0 ? '#fff2c8' : '#c8b288';
            c.globalAlpha = envSin(gp) * 0.85;
            c.fillRect(gx - 5, fy - gh, 10, gh);
          }
        }
        drawRing(c, cx, fy, 18 + easeOut3(gp) * (rx + 12), 10 + easeOut3(gp) * 18, '#f4dba0', 2.6, (1 - gp) * 0.9);
      }
      if (cleaveP < 1) drawStar(c, cx, cy - 86 + cleaveP * 100, 18, 5, 4, 0, '#ffffff', '#e8ca84');
    },

    H08: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // カガリ「紅炎竜刃」: Blazing dragon-fang greatsword arcs crisscrossing 4-slot zone + flame tongues
      drawZoneSeal(c, cx, fy, rx, p, '#ff6228', '#ffdf78');
      c.globalCompositeOperation = 'lighter';
      for (var s = 0; s < 4; s++) {
        var sp = Math.max(0, Math.min(1, (p - s * 0.1) / 0.56));
        if (sp <= 0) continue;
        var sx = cx + (s - 1.5) * 24;
        var sy = cy + (s % 2 === 0 ? -12 : 12);
        var rot = (s % 2 === 0 ? -0.52 : 0.52) + s * 0.12;
        drawSlash(c, sx, sy, rx * 0.82, ry * 0.56, rot, -1.8 + sp * 1.1, 0.7 + sp * 1.1, '#ff561c', 11 * envSin(sp));
        drawSlash(c, sx, sy, rx * 0.82, ry * 0.56, rot, -1.7 + sp * 1.1, 0.6 + sp * 1.1, '#fff2b0', 4 * envSin(sp));
      }
      // Erupting scarlet flame tongues across whole formation
      for (var f = 0; f < 9; f++) {
        var fx2 = cx + ((f / 8) - 0.5) * rx * 1.9;
        var fh = (26 + (f % 3) * 18) * a;
        c.fillStyle = f % 2 === 0 ? '#ff7024' : '#ffe066';
        c.globalAlpha = a * 0.78;
        c.beginPath();
        c.moveTo(fx2 - 8, fy); c.lineTo(fx2 + Math.sin(p * 16 + f) * 5, fy - fh); c.lineTo(fx2 + 8, fy);
        c.closePath(); c.fill();
      }
    },

    H09: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ハヤテ「蒼狼大旋風」: Silver-white wolf-fang Z-pattern dash blitz across all 4 slots + emerald wind ribbons
      drawZoneSeal(c, cx, fy, rx, p, '#4ce09a', '#e6fff4');
      c.globalCompositeOperation = 'lighter';
      var pts = [
        [cx - rx * 0.95, cy - 34], [cx + rx * 0.92, cy - 18],
        [cx - rx * 0.88, cy + 6],  [cx + rx * 0.96, cy + 26],
        [cx - rx * 0.4,  cy - 28], [cx + rx * 0.3,  cy + 22]
      ];
      c.strokeStyle = '#56efa4';
      c.lineWidth = 7 * a;
      c.lineJoin = 'round';
      c.globalAlpha = a * 0.82;
      c.beginPath();
      var segsToDraw = Math.min(pts.length - 1, Math.floor(p * 6.5));
      c.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i <= segsToDraw; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.6 * a;
      c.stroke();
      // Wolf-fang twin claw arcs at leading vertex
      var head = pts[Math.min(pts.length - 1, segsToDraw)];
      drawStar(c, head[0], head[1], 18 * a, 6 * a, 4, p * 8, '#ffffff', '#68ffbc');
      // Sweeping gale rings
      for (var w = 0; w < 3; w++) {
        drawRing(c, cx, cy + 16 - w * 22, rx * (0.65 + e * 0.42 - w * 0.1), 16, w === 1 ? '#ffffff' : '#58e8a4', 2.2, a * 0.72);
      }
    },

    H10: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // オボロ「無明鬼閃」: Crimson-black demon-moon silhouette + 5 rapid iai-cut ink-blood slashes on single target
      c.globalAlpha = a * 0.88;
      // Crimson blood-moon disc behind target
      c.fillStyle = '#2a0618';
      c.beginPath(); c.arc(cx, cy - 8, 34 * easeOut3(Math.min(1, p * 1.8)), 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f2385a';
      c.lineWidth = 2.6;
      c.stroke();
      c.globalCompositeOperation = 'lighter';
      // 5 razor-sharp iai-cut crimson/white diagonal lines
      var angles = [-0.65, 0.58, -0.15, 1.15, -1.18];
      for (var i = 0; i < 5; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.11) / 0.42));
        if (sp <= 0) continue;
        var ang = angles[i];
        var len = 46 * easeOut3(sp);
        c.globalAlpha = envSin(sp);
        c.strokeStyle = i % 2 === 0 ? '#ff3a66' : '#c062ff';
        c.lineWidth = 5 * envSin(sp);
        c.beginPath();
        c.moveTo(cx - Math.cos(ang) * len, cy - Math.sin(ang) * len);
        c.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.8 * envSin(sp);
        c.stroke();
      }
    },

    H11: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // イサナ「海溝圧砕撃」: Giant ice-iron warhammer drop + abyssal pressure bubble implosion + tide spray
      c.globalCompositeOperation = 'lighter';
      var drop = Math.min(1, p / 0.36);
      if (drop < 1) {
        var hy = cy - 110 + drop * drop * 112;
        c.globalAlpha = 0.92;
        c.fillStyle = '#5ac8ff';
        c.strokeStyle = '#e8fbff';
        c.lineWidth = 2.2;
        c.fillRect(cx - 22, hy - 14, 44, 24);
        c.strokeRect(cx - 22, hy - 14, 44, 24);
        c.fillRect(cx - 3, hy - 44, 6, 32);
      }
      if (p >= 0.3) {
        var bp = (p - 0.3) / 0.7;
        drawRadialGlow(c, cx, cy + 6, 24 + easeOut3(bp) * (rx + 8), '#e6fcff', '#1c86e8', envSin(bp) * 0.9);
        drawRing(c, cx, fy, 18 + easeOut3(bp) * (rx + 14), 8 + easeOut3(bp) * 24, '#70dcff', 3.4, (1 - bp));
        // Rising abyssal pressure bubbles
        for (var b = 0; b < 12; b++) {
          var bx = cx + (h01(b + 110) - 0.5) * rx * 1.8;
          var by = fy - bp * (34 + (b % 4) * 20);
          drawRing(c, bx, by, 3 + (b % 4) * 2, 3 + (b % 4) * 2, '#b6f4ff', 1.4, (1 - bp) * 0.9);
        }
      }
    },

    H12: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // コハク「極光天槍破」: Aurora prism curtain overhead + 6 diagonal golden sky-spears raining across 4 slots
      c.globalCompositeOperation = 'lighter';
      // Aurora curtain wave in upper sky
      var ag = c.createLinearGradient(cx - rx, cy - 110, cx + rx, cy - 30);
      ag.addColorStop(0, 'rgba(90, 240, 220, 0)');
      ag.addColorStop(0.3, 'rgba(100, 245, 210, 0.55)');
      ag.addColorStop(0.55, 'rgba(255, 226, 108, 0.72)');
      ag.addColorStop(0.85, 'rgba(255, 250, 210, 0.45)');
      ag.addColorStop(1, 'rgba(255, 220, 100, 0)');
      c.globalAlpha = a * 0.85;
      c.fillStyle = ag;
      c.beginPath();
      c.moveTo(cx - rx * 1.1, cy - 108);
      for (var w = 0; w <= 10; w++) {
        var wx = cx - rx * 1.1 + (w / 10) * rx * 2.2;
        c.lineTo(wx, cy - 58 + Math.sin(w * 0.9 + p * 8) * 14);
      }
      c.lineTo(cx + rx * 1.1, cy - 108);
      c.closePath(); c.fill();
      // 6 diagonal golden sky-spears
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.065) / 0.52));
        if (sp <= 0) continue;
        var tx = cx + ((i / 5) - 0.5) * rx * 1.85;
        var sx = tx - dir * 68;
        var sy = cy - 116;
        var px = sx + (tx - sx) * easeOut3(sp);
        var py = sy + (fy - 6 - sy) * easeOut3(sp);
        c.globalAlpha = envSin(sp);
        drawArrow(c, px, py, Math.atan2(fy - 6 - sy, tx - sx), 44, '#ffe066', '#ffffff');
        if (sp > 0.55) drawRadialGlow(c, tx, fy - 8, 22 * (1 - sp), '#ffffff', '#f8d048', (1 - sp) * 1.8);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#f8d658', '#9cf8eb');
    },

    // --- H13..H18: ASSASSINS ---
    H13: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // シズク「水月六連閃」: Full-moon water reflection ripple underfoot + 6 mirror-star twin-dagger slashes
      c.globalCompositeOperation = 'lighter';
      // Moon-water ripples at feet
      for (var r = 0; r < 3; r++) {
        var rp = (p * 1.5 + r * 0.33) % 1;
        drawRing(c, cx, fy, 12 + rp * 38, 4 + rp * 12, '#7ce6ff', 1.8, (1 - rp) * 0.85);
      }
      // 6 crisp star-point slashes around single target
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.085) / 0.42));
        if (sp <= 0) continue;
        var ang = (i * Math.PI) / 3 + 0.25;
        var r0 = 38 * easeOut3(sp);
        c.globalAlpha = envSin(sp);
        c.strokeStyle = i % 2 === 0 ? '#5cd4ff' : '#d8f8ff';
        c.lineWidth = 3.6 * envSin(sp);
        c.beginPath();
        c.moveTo(cx - Math.cos(ang) * r0, cy - Math.sin(ang) * r0);
        c.lineTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        c.stroke();
      }
      drawPoly(c, cx, cy, 24 * a, 6, p * 4, '#ffffff', null, 1.4);
    },

    H14: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // クロハ「月影絶爪」: Crescent purple moon crest + 5 parallel panther-claw rending gouges + toxic droplets
      c.globalCompositeOperation = 'lighter';
      // Crescent moon silhouette
      c.globalAlpha = a * 0.8;
      c.fillStyle = '#c478ff';
      c.beginPath(); c.arc(cx - 12, cy - 16, 22, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#0e0a16';
      c.beginPath(); c.arc(cx - 4, cy - 20, 18, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'lighter';
      // 5 parallel curved panther claw slashes
      var clawP = easeOut3(Math.min(1, p / 0.65));
      for (var i = -2; i <= 2; i++) {
        drawSlash(c, cx + i * 7, cy + i * 4, 34, 16, -0.55, -1.7, -1.7 + clawP * 2.5, i === 0 ? '#ffffff' : '#d072ff', 3.4 * a);
      }
      // Toxic poison bubbles
      for (var b = 0; b < 8; b++) {
        var bx = cx + (h01(b + 140) - 0.5) * 56;
        var by = cy + 16 - p * (36 + (b % 3) * 14);
        drawRing(c, bx, by, 3.5, 3.5, '#c458ff', 1.6, a * 0.9);
      }
    },

    H15: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ツユリ「花嵐乱舞」: Swirling lime-emerald wind ribbons + luminous leaf-petal blades across all 4 slots
      drawZoneSeal(c, cx, fy, rx, p, '#56e89a', '#d8ffe8');
      c.globalCompositeOperation = 'lighter';
      for (var r = 0; r < 3; r++) {
        c.strokeStyle = r === 1 ? '#d8ffec' : '#4ce08c';
        c.lineWidth = 3.2 * a;
        c.globalAlpha = a * 0.82;
        c.beginPath();
        for (var s = 0; s <= 20; s++) {
          var t = s / 20;
          var ang = t * Math.PI * 2.6 + p * 9 + r * 2.1;
          var px = cx + Math.cos(ang) * (rx * (0.25 + t * 0.8));
          var py = fy - 8 - t * 76 + Math.sin(ang) * 14;
          if (s === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
      }
      for (var k = 0; k < 22; k++) {
        var ka = k * 0.6 + p * 7.5;
        var kr = 14 + (k % 5) * (rx * 0.21);
        var px2 = cx + Math.cos(ka) * kr;
        var py2 = fy - ((p * 110 + k * 17) % 92);
        c.globalAlpha = a * 0.92;
        drawPetal(c, px2, py2, 5.5, ka, k % 3 === 0 ? '#ffffff' : (k % 3 === 1 ? '#72ffa8' : '#ffe88a'));
      }
    },

    H16: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ホムラ「紅蓮双竜閃」: Intertwined twin fiery helix spirals lunging & detonating into cross-ember plumes
      c.globalCompositeOperation = 'lighter';
      var reach = easeOut3(Math.min(1, p * 1.6));
      for (var h = 0; h < 2; h++) {
        c.strokeStyle = h === 0 ? '#ff581c' : '#ffe062';
        c.lineWidth = 5.5 * a;
        c.globalAlpha = a * 0.92;
        c.beginPath();
        for (var s = 0; s <= 18; s++) {
          var t = (s / 18) * reach;
          var x = fx + (cx - fx) * t;
          var y = fy0 + (cy - fy0) * t + Math.sin(t * Math.PI * 4 + h * Math.PI + p * 14) * 18;
          if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      if (p > 0.35) {
        var bp = (p - 0.35) / 0.65;
        drawRadialGlow(c, cx, cy, 22 + easeOut3(bp) * 56, '#ffffff', '#ff5418', envSin(bp) * 0.92);
        // Cross ember burst
        c.strokeStyle = '#ffeb8c';
        c.lineWidth = 4 * envSin(bp);
        var cl = 52 * easeOut3(bp);
        c.beginPath();
        c.moveTo(cx - cl, cy - cl * 0.55); c.lineTo(cx + cl, cy + cl * 0.55);
        c.moveTo(cx + cl, cy - cl * 0.55); c.lineTo(cx - cl, cy + cl * 0.55);
        c.stroke();
      }
    },

    H17: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // サザメ「影縫万刃」: Dark floor shadow-web pinning all 4 slots + vertical violet kunai-needle rain
      c.globalAlpha = a * 0.82;
      c.fillStyle = '#120820';
      c.beginPath(); c.ellipse(cx, fy - 2, rx * 1.05 * e, 24 * e, 0, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'lighter';
      // Shadow web threads across ground
      c.strokeStyle = '#a85ef4';
      c.lineWidth = 1.4;
      for (var w = 0; w < 8; w++) {
        var wa = (w * Math.PI) / 4;
        c.beginPath(); c.moveTo(cx, fy - 2); c.lineTo(cx + Math.cos(wa) * rx * 1.02 * e, fy - 2 + Math.sin(wa) * 22 * e); c.stroke();
      }
      // 14 vertical violet kunai needles pinning the whole 4-slot shadow
      for (var i = 0; i < 14; i++) {
        var sp = Math.max(0, Math.min(1, (p - (i % 5) * 0.06) / 0.55));
        if (sp <= 0) continue;
        var kx = cx + ((i / 13) - 0.5) * rx * 1.95;
        var ky = fy - 10 + (h01(i + 170) - 0.5) * 28;
        var curY = ky - (1 - easeOut3(sp)) * 96;
        c.globalAlpha = envSin(sp) * 0.95;
        drawArrow(c, kx, curY, Math.PI * 0.5, 22, '#c87cff', '#ffffff');
      }
    },

    H18: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 影機クロ「零界七連断」: Gold-cyan cyber wireframe cube + 7 ultra-fast vector laser cuts + glitch bars
      c.globalCompositeOperation = 'lighter';
      // Wireframe target lockbox
      var bsz = 34 * (1.25 - e * 0.3);
      c.globalAlpha = a * 0.8;
      c.strokeStyle = '#52f0ff';
      c.lineWidth = 1.4;
      c.strokeRect(cx - bsz, cy - bsz * 0.85, bsz * 2, bsz * 1.7);
      // 7 crisp geometric laser cuts
      for (var i = 0; i < 7; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.08) / 0.36));
        if (sp <= 0) continue;
        var ang = i * 0.88 - 1.2;
        var ox = (h01(i + 180) - 0.5) * 22;
        var oy = (h01(i + 190) - 0.5) * 18;
        c.globalAlpha = envSin(sp);
        c.strokeStyle = i % 2 === 0 ? '#ffe066' : '#64f6ff';
        c.lineWidth = 3.4 * envSin(sp);
        c.beginPath();
        c.moveTo(cx + ox - Math.cos(ang) * 44, cy + oy - Math.sin(ang) * 44);
        c.lineTo(cx + ox + Math.cos(ang) * 44, cy + oy + Math.sin(ang) * 44);
        c.stroke();
      }
      // Digital glitch bars
      for (var g = 0; g < 6; g++) {
        c.fillStyle = g % 2 === 0 ? 'rgba(100,248,255,0.6)' : 'rgba(255,224,102,0.6)';
        c.fillRect(cx - 32 + h01(g + Math.floor(p * 18)) * 42, cy - 28 + g * 10, 18 + (g % 3) * 10, 2);
      }
    },

    // --- H19..H24: ARCHERS ---
    H19: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ハルカ「翠矢の雨」: Upward wind-draft bow flash + arched volley of 14 feathered emerald arrows across 4 slots
      c.globalCompositeOperation = 'lighter';
      if (p < 0.45) drawRing(c, fx, fy0 - 10, 22 * (p / 0.45), 10 * (p / 0.45), '#74ffa8', 2.2, envSin(p / 0.45));
      for (var i = 0; i < 14; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.032) / 0.52));
        if (sp <= 0) continue;
        var tx = cx + ((i / 13) - 0.5) * rx * 1.95;
        var ty = fy - 4 - (i % 3) * 12;
        var sx = tx - dir * 40;
        var sy = cy - 118;
        var px = sx + (tx - sx) * sp;
        var py = sy + (ty - sy) * (sp * sp);
        c.globalAlpha = envSin(sp) * 0.95;
        drawArrow(c, px, py, Math.atan2(ty - sy, tx - sx), 24, '#56e698', '#ecfff4');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#52e092', '#c8ffe2');
    },

    H20: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // スズネ「星雨聖弓陣」: Fairy-wing bow crest + 5-pointed star constellations shooting golden arrow-beams over 4 slots
      c.globalCompositeOperation = 'lighter';
      drawZoneSeal(c, cx, fy, rx, p, '#ffe066', '#ffffff');
      // 5 glowing star nodes floating above formation connected into a constellation
      var nodes = [];
      for (var i = 0; i < 5; i++) {
        var nx = cx + ((i / 4) - 0.5) * rx * 1.8;
        var ny = cy - 78 + (i % 2 === 0 ? -12 : 10);
        nodes.push([nx, ny]);
        c.globalAlpha = a * 0.92;
        drawStar(c, nx, ny, 9 * a, 4 * a, 5, p * 4 + i, '#fff8d4', '#ffd044');
        // Golden beam-arrow plunging down into each quadrant of 4-unit zone
        var sp = Math.max(0, Math.min(1, (p - i * 0.06) / 0.55));
        if (sp > 0) {
          c.strokeStyle = '#ffe066';
          c.lineWidth = 4 * envSin(sp);
          c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx, ny + (fy - ny) * easeOut3(sp)); c.stroke();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 1.5 * envSin(sp);
          c.stroke();
        }
      }
      c.strokeStyle = 'rgba(255, 232, 132, 0.55)';
      c.lineWidth = 1.2;
      c.beginPath();
      for (var n = 0; n < nodes.length; n++) {
        if (n === 0) c.moveTo(nodes[n][0], nodes[n][1]); else c.lineTo(nodes[n][0], nodes[n][1]);
      }
      c.stroke();
    },

    H21: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // アカネ「紅尾烈火雨」: Nine-tail kitsune flame fan + arcing fireballs trailing foxfire wisps across 4 slots
      c.globalCompositeOperation = 'lighter';
      // Nine-tail flame fan opening behind caster
      if (p < 0.65) {
        var fp = envSin(p / 0.65);
        for (var t = -4; t <= 4; t++) {
          var ta = (dir < 0 ? Math.PI : 0) + t * 0.24;
          c.strokeStyle = t % 2 === 0 ? '#ff6a28' : '#ffd858';
          c.lineWidth = 3.2 * fp;
          c.globalAlpha = fp * 0.8;
          c.beginPath();
          c.moveTo(fx, fy0);
          c.quadraticCurveTo(fx + Math.cos(ta) * 28, fy0 + Math.sin(ta) * 28 - 12, fx + Math.cos(ta) * 46, fy0 + Math.sin(ta) * 40);
          c.stroke();
        }
      }
      // 9 arcing foxfire flame-arrows landing across all 4 enemy slots
      for (var i = 0; i < 9; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.045) / 0.58));
        if (sp <= 0) continue;
        var tx = cx + ((i / 8) - 0.5) * rx * 1.9;
        var ty = fy - 6 - (i % 3) * 14;
        var px = fx + (tx - fx) * sp;
        var py = fy0 + (ty - fy0) * sp - Math.sin(sp * Math.PI) * (58 + (i % 3) * 18);
        drawRadialGlow(c, px, py, 12 * envSin(sp) + 4, '#fff8c8', '#ff5218', envSin(sp));
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff6824', '#ffe478');
    },

    H22: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ヤクモ「黒雲滅竜矢」: Boiling dark storm clouds + obsidian dragon-horned siege arrow plunging with black-violet lightning
      c.globalAlpha = a * 0.88;
      // Boiling dark storm cloud canopy over full 4-slot zone
      for (var cl = -2; cl <= 2; cl++) {
        c.fillStyle = cl % 2 === 0 ? '#180d2a' : '#2a1646';
        c.beginPath(); c.ellipse(cx + cl * 32, cy - 82 + (cl % 2) * 6, 36, 18, 0, 0, Math.PI * 2); c.fill();
      }
      c.globalCompositeOperation = 'lighter';
      // Giant obsidian dragon-arrow plunging from cloud center
      var dp = Math.min(1, p / 0.48);
      var ay = (cy - 86) + dp * dp * 110;
      drawPillar(c, cx, cy - 84, ay, 16 * a, '#9c48f6', a * 0.85);
      drawArrow(c, cx, ay, Math.PI * 0.5, 58, '#c87aff', '#ffffff');
      // Black-violet lightning bolts webbing across all 4 slots on impact
      if (p > 0.36) {
        var bp = (p - 0.36) / 0.64;
        for (var l = -2; l <= 2; l++) {
          var lx = cx + l * 34;
          c.globalAlpha = envSin(bp) * 0.92;
          drawBolt(c, cx, cy - 78, lx, fy - 2, 6, 12, 220 + l * 13 + Math.floor(p * 12), l === 0 ? '#ffffff' : '#c06cff', l === 0 ? 3 : 2);
        }
      }
      drawZoneSeal(c, cx, fy, rx, p, '#a856f6', '#ecd4ff');
    },

    H23: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ナギサ「銀氷大豪雨」: Frost-crystal mandala overhead + dense diagonal silver icicle hail across all 4 slots
      c.globalCompositeOperation = 'lighter';
      // Rotating hexagonal snowflake mandala overhead
      c.globalAlpha = a * 0.85;
      drawPoly(c, cx, cy - 78, 36 * e + 8, 6, p * 2.4, '#c8f8ff', 'rgba(80,200,255,0.18)', 2);
      drawPoly(c, cx, cy - 78, 22 * e + 4, 6, -p * 3.2, '#ffffff', null, 1.4);
      // 16 faceted icicles raining across full 4-slot zone
      for (var i = 0; i < 16; i++) {
        var sp = Math.max(0, Math.min(1, (p - (i % 6) * 0.05) / 0.52));
        if (sp <= 0) continue;
        var tx = cx + ((i / 15) - 0.5) * rx * 2.0;
        var ty = fy - 4 - (i % 4) * 10;
        var sx = tx - dir * 32;
        var sy = cy - 92;
        var ix = sx + (tx - sx) * sp;
        var iy = sy + (ty - sy) * sp;
        c.globalAlpha = envSin(sp) * 0.95;
        drawArrow(c, ix, iy, Math.atan2(ty - sy, tx - sx), 26, '#84e4ff', '#ffffff');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#5ec8ff', '#ffffff');
    },

    H24: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ツクヨ「天星万華弓」: Rotating kaleidoscope astrolabe rings + prismatic starlight arrows converging from 6 orbital points
      c.globalCompositeOperation = 'lighter';
      // Giant kaleidoscope ring framing whole 4-slot zone
      drawRing(c, cx, cy - 8, rx * 0.92 * e, ry * 0.88 * e, '#ffe268', 2.2, a * 0.8);
      drawPoly(c, cx, cy - 8, rx * 0.68 * e, 8, p * 2.5, '#fff4b8', null, 1.4);
      drawPoly(c, cx, cy - 8, rx * 0.68 * e, 8, -p * 2.5 + 0.39, '#88f4ff', null, 1.2);
      // 6 orbital star-nodes firing converging rainbow-gold arrows across all 4 slots
      var cols = ['#ffe468', '#86f4ff', '#ffb8e8', '#ffffff', '#94ffc4', '#ffd068'];
      for (var i = 0; i < 6; i++) {
        var ang = (i * Math.PI) / 3 + p * 1.4;
        var ox = cx + Math.cos(ang) * (rx * 0.96);
        var oy = cy - 12 + Math.sin(ang) * (ry * 0.92);
        drawStar(c, ox, oy, 10 * a, 4 * a, 4, p * 5, '#ffffff', cols[i]);
        var sp = Math.max(0, Math.min(1, (p - i * 0.05) / 0.56));
        if (sp > 0) {
          var tx = cx + Math.cos(ang + Math.PI) * (rx * 0.55);
          var ty = cy + Math.sin(ang + Math.PI) * (ry * 0.5);
          var px = ox + (tx - ox) * easeOut3(sp);
          var py = oy + (ty - oy) * easeOut3(sp);
          c.globalAlpha = envSin(sp);
          drawArrow(c, px, py, Math.atan2(ty - oy, tx - ox), 36, cols[i], '#ffffff');
        }
      }
      drawRadialGlow(c, cx, cy - 6, 44 * a, '#ffffff', '#ffe066', a * 0.72);
    },

    // --- H25..H29: MECHANICS ---
    H25: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // テツオ「蒸気連装砲」: Spinning brass gear-wheel + 4 staggered steam-cannon shells + white steam puffs
      c.globalCompositeOperation = 'lighter';
      // Spinning gear behind caster
      drawPoly(c, fx, fy0, 20, 8, p * 7, '#f2c468', 'rgba(220,170,70,0.22)', 2.4);
      drawRing(c, fx, fy0, 10, 10, '#fff2c0', 1.8, a * 0.8);
      for (var i = 0; i < 4; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.1) / 0.5));
        if (sp <= 0) continue;
        var tx = cx + (i - 1.5) * 26;
        var ty = cy + ((i % 2) * 18 - 8);
        var px = fx + (tx - fx) * Math.min(1, sp * 1.8);
        var py = fy0 + (ty - fy0) * Math.min(1, sp * 1.8);
        if (sp < 0.55) {
          drawArrow(c, px, py, Math.atan2(ty - fy0, tx - fx), 20, '#ffd074', '#ffffff');
        } else {
          var ep = (sp - 0.55) / 0.45;
          drawRadialGlow(c, tx, ty, 28 * easeOut3(ep), '#ffffff', '#e8c474', (1 - ep));
          // White steam cloud ring
          drawRing(c, tx, ty - ep * 18, 12 + ep * 18, 8 + ep * 12, '#e2eef8', 2.4, (1 - ep) * 0.85);
        }
      }
    },

    H26: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ヒバナ「紅炉プラズマ砲」: Overheated reactor core + wide horizontal crimson-white plasma beam across all 4 slots
      c.globalCompositeOperation = 'lighter';
      // Reactor core ring at caster
      drawRing(c, fx + dir * 10, fy0, 14 + a * 10, 22 + a * 12, '#ff6828', 2.6, a * 0.9);
      // Horizontal wide plasma beam sweeping entire enemy formation
      var bx0 = fx + dir * 14;
      var bx1 = cx + dir * (rx * 1.05);
      var beamH = 44 * a;
      var bg = c.createLinearGradient(0, cy - beamH, 0, cy + beamH);
      bg.addColorStop(0, 'rgba(255,60,20,0)');
      bg.addColorStop(0.25, '#ff4e1c');
      bg.addColorStop(0.5, '#fffce0');
      bg.addColorStop(0.75, '#ff4e1c');
      bg.addColorStop(1, 'rgba(255,60,20,0)');
      c.globalAlpha = a * 0.95;
      c.fillStyle = bg;
      c.fillRect(Math.min(bx0, bx1), cy - beamH, Math.abs(bx1 - bx0), beamH * 2);
      // Expanding plasma shock-rings traveling along beam
      for (var r = 0; r < 4; r++) {
        var rp = (p * 2.2 + r * 0.25) % 1;
        var rxPos = bx0 + (bx1 - bx0) * rp;
        drawRing(c, rxPos, cy, 8, 22 + rp * 26, '#ffe284', 2.2, (1 - rp) * a);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff5c22', '#fff0a8');
    },

    H27: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ウシオ「深海魚雷斉射」: Sonar radar ping ripples + 4 hydro-torpedoes + giant vertical water-plume geysers across 4 slots
      drawZoneSeal(c, cx, fy, rx, p, '#36b8ff', '#c8f8ff');
      c.globalCompositeOperation = 'lighter';
      // 4 hydro-torpedoes exploding into towering water plumes across the 4-slot width
      for (var i = 0; i < 4; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.08) / 0.62));
        if (sp <= 0) continue;
        var tx = cx + ((i / 3) - 0.5) * rx * 1.75;
        if (sp < 0.42) {
          var tp = sp / 0.42;
          var px = fx + (tx - fx) * tp;
          var py = fy - 12 - (i % 2) * 14;
          drawArrow(c, px, py, dir < 0 ? Math.PI : 0, 26, '#5cd8ff', '#ffffff');
        } else {
          var gp = (sp - 0.42) / 0.58;
          var gh = 92 * envSin(gp);
          drawPillar(c, tx, fy - gh, fy + 4, 16 * envSin(gp) + 4, '#3ab6ff', envSin(gp) * 0.92);
          drawRing(c, tx, fy - 2, 10 + easeOut3(gp) * 28, 5 + easeOut3(gp) * 10, '#c8f8ff', 2, (1 - gp));
        }
      }
    },

    H28: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 機番ナナ「衛星軌道主砲」: Golden orbital tri-reticle locking full 4-slot zone + colossal vertical gold-cyan satellite cannon
      c.globalCompositeOperation = 'lighter';
      // Tri-lock brackets clamping onto full 4-slot formation
      var lock = 1.35 - Math.min(1, p * 2.8) * 0.35;
      c.globalAlpha = a * 0.9;
      c.strokeStyle = '#ffe066';
      c.lineWidth = 2;
      c.strokeRect(cx - rx * lock, cy - ry * 0.85 * lock, rx * 2 * lock, ry * 1.7 * lock);
      // Giant vertical orbital cannon beam spanning formation
      var bf = p < 0.2 ? p / 0.2 : envSin((p - 0.1) / 0.9);
      drawPillar(c, cx, 46, fy + 6, rx * 0.72 * bf, '#52f0ff', bf * 0.88);
      drawPillar(c, cx, 46, fy + 6, rx * 0.34 * bf, '#ffe878', bf * 0.96);
      // Descending orbital compression rings
      for (var r = 0; r < 4; r++) {
        var rp = (p * 1.8 + r * 0.25) % 1;
        drawRing(c, cx, 60 + rp * (fy - 60), rx * (0.4 + rp * 0.65), 14 + rp * 12, r % 2 === 0 ? '#ffffff' : '#ffe268', 2.2, (1 - rp) * bf);
      }
    },

    H29: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // タタラ「天炉メテオ砲」: Molten forge-rift opening in sky + 4 incandescent meteor-ingot shells crashing across 4 slots
      c.globalCompositeOperation = 'lighter';
      // Molten forge rift slit in upper sky
      drawRadialGlow(c, cx - dir * 24, cy - 102, 54 * a, '#fff8cc', '#ff5418', a * 0.8);
      for (var i = 0; i < 4; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.09) / 0.6));
        if (sp <= 0) continue;
        var tx = cx + ((i / 3) - 0.5) * rx * 1.75;
        var ty = fy - 6 - (i % 2) * 16;
        if (sp < 0.48) {
          var dp = sp / 0.48;
          var mx = tx - dir * 56 * (1 - dp);
          var my = cy - 106 + (ty - (cy - 106)) * (dp * dp);
          c.strokeStyle = '#ff6a22';
          c.lineWidth = 10 * (1 - dp * 0.3);
          c.beginPath(); c.moveTo(mx - dir * 22, my - 30); c.lineTo(mx, my); c.stroke();
          drawPoly(c, mx, my, 10, 6, dp * 6 + i, '#fff6c4', '#ff5818', 2);
        } else {
          var ep = (sp - 0.48) / 0.52;
          drawRadialGlow(c, tx, ty, 18 + easeOut3(ep) * 42, '#fffce0', '#ff4c14', (1 - ep));
          drawRing(c, tx, fy, 12 + easeOut3(ep) * 38, 6 + easeOut3(ep) * 14, '#ffae44', 2.4, (1 - ep));
        }
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff6824', '#ffe27c');
    },

    // --- H30..H35: WIZARDS ---
    H30: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // アオイ「大渦蒼流陣」: Giant tilted sapphire whirlpool vortex rotating across all 4 slots + rising hydro-spouts
      c.globalCompositeOperation = 'lighter';
      for (var ring = 0; ring < 5; ring++) {
        var rr = (rx * 1.05) * (0.25 + (ring / 4) * 0.8) * (0.6 + e * 0.45);
        var ry2 = rr * 0.32;
        var a0 = p * (6 + ring) + ring * 1.1;
        c.globalAlpha = a * (0.9 - ring * 0.12);
        drawSlash(c, cx, fy - 4 - ring * 9, rr, ry2, 0, a0, a0 + Math.PI * 1.35, ring % 2 === 0 ? '#3ca8ff' : '#bdf6ff', 4 - ring * 0.4);
      }
      // Rising spiral hydro-spouts at 4 corners of formation
      for (var sp = 0; sp < 4; sp++) {
        var sa = sp * Math.PI * 0.5 + p * 4.5;
        var sx = cx + Math.cos(sa) * (rx * 0.65);
        var sy = fy - 4 + Math.sin(sa) * 16;
        drawPillar(c, sx, sy - 64 * a, sy, 8 * a, '#6cd8ff', a * 0.78);
      }
    },

    H31: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ヒノカ「紅獄星落陣」: Flaming hexagram pentacle beneath all 4 slots + 5 crimson comets + hellfire pillars
      c.globalCompositeOperation = 'lighter';
      // Rotating fiery hexagram on battlefield ground
      c.save();
      c.translate(cx, fy - 2);
      c.scale(1, 0.34);
      c.globalAlpha = a * 0.9;
      drawPoly(c, 0, 0, rx * 1.02 * e, 3, p * 2, '#ff6224', null, 3.2);
      drawPoly(c, 0, 0, rx * 1.02 * e, 3, p * 2 + Math.PI, '#ffd458', null, 3.2);
      drawRing(c, 0, 0, rx * 1.05 * e, rx * 1.05 * e, '#ff7830', 3, a * 0.85);
      c.restore();
      // 5 crimson meteors erupting into vertical fire columns across all 4 slots
      for (var i = 0; i < 5; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.07) / 0.58));
        if (sp <= 0) continue;
        var tx = cx + ((i / 4) - 0.5) * rx * 1.8;
        if (sp < 0.42) {
          var dp = sp / 0.42;
          drawRadialGlow(c, tx - dir * 34 * (1 - dp), cy - 100 + dp * 116, 14, '#ffffff', '#ff4414', 0.95);
        } else {
          var ep = (sp - 0.42) / 0.58;
          drawPillar(c, tx, cy - 82, fy + 4, 18 * envSin(ep), '#ff5218', envSin(ep) * 0.92);
        }
      }
    },

    H32: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ワカバ「翠嵐竜巻陣」: Triple dancing forest-green funnel tornadoes weaving across 4-slot zone + sleep-spores
      drawZoneSeal(c, cx, fy, rx, p, '#52e08e', '#d2ffe6');
      c.globalCompositeOperation = 'lighter';
      var offsets = [-rx * 0.62, 0, rx * 0.62];
      for (var t = 0; t < 3; t++) {
        var tx = cx + offsets[t] + Math.sin(p * 10 + t * 2) * 10;
        for (var b = 0; b < 6; b++) {
          var bh = fy - 4 - b * 15;
          var br = (10 + b * 7) * a;
          drawRing(c, tx + Math.sin(p * 14 + b + t) * 5, bh, br, br * 0.3, b % 2 === 0 ? '#58e898' : '#e0fff0', 2.4 - b * 0.2, a * 0.82);
        }
      }
      // Drifting glowing sleep-pollen spores
      for (var s = 0; s < 14; s++) {
        var sx = cx + (h01(s + 320) - 0.5) * rx * 2.1;
        var sy = fy - 12 - ((p * 74 + s * 13) % 86);
        drawRadialGlow(c, sx, sy, 6, '#ffffff', '#a2ff8c', a * 0.85);
      }
    },

    H33: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ユギリ「深淵重力崩壊」: Floating grimoire sigil + dark gravitational singularity pulling star-streaks inward then crushing 4 slots
      c.globalCompositeOperation = 'lighter';
      var impl = p < 0.58 ? (p / 0.58) : 1;
      var crush = p >= 0.58 ? (p - 0.58) / 0.42 : 0;
      var coreR = p < 0.58 ? (12 + impl * 34) : Math.max(4, 46 * (1 - crush * 0.75));
      // Outer gravity halo spanning 4-unit formation
      drawRadialGlow(c, cx, cy - 6, rx * 1.12 * a, '#e8c4ff', '#7c28e8', a * 0.75);
      // Inward-rushing gravitational light streams from all corners of 4-unit zone
      for (var i = 0; i < 12; i++) {
        var ang = (i * Math.PI) / 6 + p * 3.8;
        var rOut = rx * 1.05 * (1 - impl * 0.72);
        var rIn = Math.max(8, rOut - 24);
        c.strokeStyle = i % 2 === 0 ? '#e4c4ff' : '#9c48ff';
        c.lineWidth = 2.2;
        c.globalAlpha = a * 0.9;
        c.beginPath();
        c.moveTo(cx + Math.cos(ang) * rOut, cy - 6 + Math.sin(ang) * rOut * 0.62);
        c.lineTo(cx + Math.cos(ang + 0.25) * rIn, cy - 6 + Math.sin(ang + 0.25) * rIn * 0.62);
        c.stroke();
      }
      // Pitch-black event horizon core
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = a * 0.96;
      c.fillStyle = '#070310';
      c.beginPath(); c.arc(cx, cy - 6, coreR * 0.62, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#d490ff';
      c.lineWidth = 2.2;
      c.stroke();
      if (crush > 0) {
        c.globalCompositeOperation = 'lighter';
        drawRing(c, cx, fy - 2, rx * (0.3 + easeOut3(crush) * 0.85), ry * 0.52 * easeOut3(crush), '#d898ff', 3.4, (1 - crush));
      }
    },

    H34: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ミコト「白陽神域光」: Blazing solar disc with 12 sunburst rays at zenith + sacred radiance flooding all 4 slots
      c.globalCompositeOperation = 'lighter';
      var sy = cy - 76;
      // 12 rotating sunburst rays radiating across full formation
      c.globalAlpha = a * 0.88;
      for (var i = 0; i < 12; i++) {
        var ang = (i * Math.PI) / 6 + p * 1.6;
        var len = (i % 2 === 0 ? rx * 1.25 : rx * 0.9) * e;
        c.strokeStyle = i % 2 === 0 ? '#fff6c4' : '#f8cc44';
        c.lineWidth = i % 2 === 0 ? 4.2 : 2.2;
        c.beginPath(); c.moveTo(cx, sy); c.lineTo(cx + Math.cos(ang) * len, sy + Math.sin(ang) * len); c.stroke();
      }
      drawRadialGlow(c, cx, sy, 38 * e + 12, '#ffffff', '#ffd448', a * 0.96);
      // Wide sacred radiance canopy descending onto all 4 slots
      drawPillar(c, cx, sy, fy + 6, rx * 0.95 * a, '#ffd858', a * 0.72);
      drawZoneSeal(c, cx, fy, rx, p, '#ffe066', '#ffffff');
    },

    H35: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 算機キュウ「電脳魔方砲」: Rotating holographic matrix cube + 5 circuit-grid cyan lasers refracting across 4 slots
      c.globalCompositeOperation = 'lighter';
      // Rotating wireframe octagon-cube above zone
      drawPoly(c, cx, cy - 64, 24 * a, 4, p * 4, '#5cf6ff', 'rgba(60,230,245,0.2)', 2);
      drawPoly(c, cx, cy - 64, 24 * a, 4, p * 4 + 0.78, '#ffffff', null, 1.4);
      // Circuit-grid ground plane covering full 4 slots
      c.globalAlpha = a * 0.65;
      c.strokeStyle = '#48e6f0';
      c.lineWidth = 1.2;
      for (var gx = -2; gx <= 2; gx++) {
        c.beginPath(); c.moveTo(cx + gx * 34, fy - 20); c.lineTo(cx + gx * 38, fy + 10); c.stroke();
      }
      // 5 refracting cyber-laser beams firing from cube to all 4 slots
      for (var i = 0; i < 5; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.06) / 0.56));
        if (sp <= 0) continue;
        var tx = cx + ((i / 4) - 0.5) * rx * 1.85;
        var ty = fy - 4 - (i % 2) * 14;
        c.globalAlpha = envSin(sp) * 0.95;
        c.strokeStyle = '#48f0ff';
        c.lineWidth = 4.6 * envSin(sp);
        c.beginPath(); c.moveTo(cx, cy - 64); c.lineTo(tx, ty); c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.6 * envSin(sp);
        c.stroke();
        drawPoly(c, tx, ty, 12 * envSin(sp), 4, p * 6, '#a8ffff', null, 1.5);
      }
    },

    // --- H36..H40: PRIESTS ---
    H36: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // マルタ「白光の祝福」: Cathedral stained-glass warm light-beams descending + floating prayer-motes across 4 allies
      c.globalCompositeOperation = 'lighter';
      for (var i = -2; i <= 2; i++) {
        var bx = cx + i * 32;
        drawPillar(c, bx, cy - 96, fy + 10, 14 * a, i % 2 === 0 ? '#74f4a8' : '#ffe688', a * 0.62);
      }
      drawZoneSeal(c, cx, fy + 2, rx, p, '#74f4a8', '#fff8d4');
      // Floating glowing prayer diamonds rising across full ally formation
      for (var m = 0; m < 18; m++) {
        var mx = cx + ((m / 17) - 0.5) * rx * 1.9;
        var my = fy + 6 - ((p * 86 + m * 13) % 96);
        c.globalAlpha = a * 0.95;
        drawPoly(c, mx, my, 3.5, 4, 0, null, m % 2 === 0 ? '#ffffff' : '#84ffb8');
      }
    },

    H37: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ミナモ「蒼雫の大聖泉」: Shimmering spring-water concentric ripples underfoot of 4 allies + fountain droplets
      c.globalCompositeOperation = 'lighter';
      for (var r = 0; r < 4; r++) {
        var rp = (p * 1.6 + r * 0.25) % 1;
        drawRing(c, cx, fy + 2, rx * (0.2 + rp * 0.9), 26 * (0.2 + rp * 0.9), r % 2 === 0 ? '#5ce0ff' : '#ffffff', 2.4, (1 - rp) * 0.9);
      }
      // Ascending arched fountain streams blessing all 4 allies
      for (var f = 0; f < 10; f++) {
        var ang = ((f / 9) - 0.5) * 2.2;
        var fx2 = cx + ang * rx * 0.85 * e;
        var fy2 = fy + 2 - Math.sin(p * Math.PI) * (58 + (f % 3) * 18);
        c.strokeStyle = f % 2 === 0 ? '#84eeff' : '#96ffc8';
        c.lineWidth = 2.2 * a;
        c.globalAlpha = a * 0.82;
        c.beginPath(); c.moveTo(cx + ang * 22, fy + 2); c.quadraticCurveTo(fx2, fy2 - 18, fx2, fy2); c.stroke();
        drawRadialGlow(c, fx2, fy2, 7, '#ffffff', '#6ee8ff', a);
      }
    },

    H38: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ユズハ「白風大祓い」: Sacred white-jade shide wind ribbons + purifying breeze spiral around all 4 allies
      drawZoneSeal(c, cx, fy + 2, rx, p, '#58e8a4', '#ffffff');
      c.globalCompositeOperation = 'lighter';
      // Double ascending purifying wind helices enveloping all 4 allies
      for (var h = 0; h < 2; h++) {
        c.strokeStyle = h === 0 ? '#68f4b2' : '#f4fff8';
        c.lineWidth = 3.6 * a;
        c.globalAlpha = a * 0.88;
        c.beginPath();
        for (var s = 0; s <= 22; s++) {
          var t = s / 22;
          var ang = t * Math.PI * 3 + h * Math.PI + p * 8;
          var px = cx + Math.cos(ang) * (rx * 0.95);
          var py = fy + 4 - t * 88 + Math.sin(ang) * 14;
          if (s === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
      }
      // Sacred white paper-shide zigzags floating across formation
      for (var z = 0; z < 8; z++) {
        var zx = cx + ((z / 7) - 0.5) * rx * 1.75;
        var zy = fy - 16 - p * 44 - (z % 3) * 12;
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2;
        c.globalAlpha = a * 0.9;
        c.beginPath(); c.moveTo(zx, zy); c.lineTo(zx + 5, zy + 5); c.lineTo(zx - 3, zy + 10); c.lineTo(zx + 4, zy + 15); c.stroke();
      }
    },

    H39: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // トワネ「天界聖域展開」: Giant unfolded seraphic white wings arching behind all 4 allies + sanctuary dome & feathers
      c.globalCompositeOperation = 'lighter';
      // Sanctuary golden-white dome spanning all 4 allies
      c.globalAlpha = a * 0.55;
      c.strokeStyle = '#ffe888';
      c.lineWidth = 2.6;
      c.beginPath(); c.ellipse(cx, fy + 2, rx * 1.04 * e, 78 * e, 0, Math.PI, Math.PI * 2); c.stroke();
      // Giant symmetrical seraphic wings fanning out
      for (var side = -1; side <= 1; side += 2) {
        for (var f = 0; f < 5; f++) {
          var ang = -0.35 - f * 0.22;
          var len = (rx * 0.95 - f * 10) * e;
          c.strokeStyle = f % 2 === 0 ? '#ffffff' : '#ffe894';
          c.lineWidth = (6 - f * 0.7) * a;
          c.globalAlpha = a * 0.88;
          c.beginPath();
          c.moveTo(cx + side * 6, cy + 4);
          c.quadraticCurveTo(cx + side * len * 0.6, cy - 38 - f * 6, cx + side * len, cy - 12 + f * 9);
          c.stroke();
        }
      }
      // Drifting white-gold feathers
      for (var k = 0; k < 14; k++) {
        var kx = cx + (h01(k + 390) - 0.5) * rx * 2.0;
        var ky = cy - 68 + p * 78 + (k % 4) * 14;
        drawPetal(c, kx + Math.sin(p * 8 + k) * 8, ky, 6, Math.sin(p * 6 + k), k % 2 === 0 ? '#ffffff' : '#ffe684');
      }
    },

    H40: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // キサラ「紅闇の供犠陣」: Inverted crimson-violet eclipse across all 4 enemies + soul-siphon streams back to allies!
      drawZoneSeal(c, cx, fy, rx, p, '#d84284', '#b462ff');
      c.globalCompositeOperation = 'lighter';
      // Crimson-violet eclipse sigil hovering over enemy formation
      drawRadialGlow(c, cx, cy - 22, 42 * a, '#ff5c9c', '#7c28d8', a * 0.88);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#120418';
      c.globalAlpha = a * 0.95;
      c.beginPath(); c.arc(cx, cy - 22, 18 * e, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'lighter';
      // Soul-siphon energy arcs streaming from enemy zone back toward caster's ally formation!
      var allyX = dir < 0 ? ALLY_ZONE.cx : FOE_ZONE.cx;
      for (var s = 0; s < 5; s++) {
        var sp = (p * 1.4 + s * 0.14) % 1;
        var sx = cx + (s - 2) * 28;
        var sy = cy + (s % 2) * 14;
        var px = sx + (allyX - sx) * sp;
        var py = sy + (cy - sy) * sp - Math.sin(sp * Math.PI) * (36 + s * 8);
        c.strokeStyle = s % 2 === 0 ? '#ff64a8' : '#74f8b8';
        c.lineWidth = 2.6 * a;
        c.globalAlpha = a * 0.82;
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo((sx + allyX) * 0.5, cy - 54 - s * 6, allyX, cy);
        c.stroke();
        drawRadialGlow(c, px, py, 9, '#ffffff', '#72ffb8', a);
      }
    },

    // --- H41..H54: EXPANDED ROSTER ---
    H41: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // リュゼル「極氷竜盾陣」: Towering jagged glacial shield-wall erupting across all 4 slots + diamond-dust wave
      c.globalCompositeOperation = 'lighter';
      // 7 jagged glacial crystal spires erupting from ground across full 4-slot width
      for (var i = 0; i < 7; i++) {
        var gx = cx + ((i / 6) - 0.5) * rx * 1.9;
        var gh = (46 + (i === 3 ? 34 : (i % 2 === 0 ? 18 : 26))) * easeOut3(Math.min(1, p * 1.8));
        c.globalAlpha = a * 0.88;
        c.fillStyle = i % 2 === 0 ? 'rgba(84, 200, 255, 0.55)' : 'rgba(180, 244, 255, 0.55)';
        c.strokeStyle = '#e8fbff';
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(gx - 12, fy + 2); c.lineTo(gx - 4, fy - gh * 0.72); c.lineTo(gx, fy - gh);
        c.lineTo(gx + 5, fy - gh * 0.68); c.lineTo(gx + 12, fy + 2);
        c.closePath(); c.fill(); c.stroke();
      }
      drawZoneSeal(c, cx, fy, rx, p, '#58c8ff', '#ffffff');
    },

    H42: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // コノハ「緑風旋盾陣」: Spinning giant emerald-leaf buckler boomerang orbiting targets + refreshing gale rings
      c.globalCompositeOperation = 'lighter';
      var ang = p * Math.PI * 2.5;
      var bx = cx + Math.cos(ang) * (rx * 0.58);
      var by = cy + Math.sin(ang) * (ry * 0.45);
      // Orbiting wind trail
      drawRing(c, cx, cy, rx * 0.64, ry * 0.48, '#58e898', 3.4, a * 0.75);
      drawRing(c, cx, cy, rx * 0.46, ry * 0.34, '#d8ffe8', 1.8, a * 0.85);
      // Leaf-buckler shield spinning at orbit point
      c.save();
      c.translate(bx, by);
      c.rotate(p * 18);
      c.globalAlpha = a * 0.95;
      c.fillStyle = 'rgba(72, 224, 136, 0.65)';
      c.strokeStyle = '#e4fff0';
      c.lineWidth = 2.2;
      c.beginPath(); c.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke();
      c.restore();
    },

    H43: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ガルドン「炎獣大断砕」: Blazing lion-mane shockwave roar + 3 fiery ground-slam axe crescents plowing across 4 slots
      c.globalCompositeOperation = 'lighter';
      // Fiery lion-mane burst at caster
      if (p < 0.55) drawStar(c, fx, fy0, 26 * envSin(p / 0.55), 14 * envSin(p / 0.55), 10, p * 4, '#ff7a28', '#ffe468');
      // 3 giant vertical fiery crescent shockwaves plowing across all 4 slots
      for (var i = 0; i < 3; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.12) / 0.58));
        if (sp <= 0) continue;
        var sx = (cx - dir * rx) + dir * (rx * 2.1) * easeOut3(sp);
        var sy = cy - 10 + (i - 1) * 16;
        c.globalAlpha = envSin(sp) * 0.95;
        drawSlash(c, sx, sy, 22, 42, 0, dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dir < 0 ? Math.PI * 1.5 : Math.PI * 0.5, '#ff5c1c', 9 * envSin(sp));
        drawSlash(c, sx, sy, 22, 42, 0, dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dir < 0 ? Math.PI * 1.5 : Math.PI * 0.5, '#fff4b8', 3.2 * envSin(sp));
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff7428', '#ffe268');
    },

    H44: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // シラハ「白陽天穿陣」: Pure-white winged lance diving diagonally + blinding cross-pierce lances across 4 slots
      c.globalCompositeOperation = 'lighter';
      // Giant diagonal lance streak across entire formation
      var lp = easeOut3(Math.min(1, p / 0.45));
      var x0 = cx - dir * (rx * 1.1), y0 = cy - 94;
      var x1 = cx + dir * (rx * 1.05), y1 = fy + 2;
      c.globalAlpha = a * 0.95;
      c.strokeStyle = '#ffe884';
      c.lineWidth = 10 * a;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * lp, y0 + (y1 - y0) * lp); c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4 * a;
      c.stroke();
      // 4 perpendicular white-gold cross-pierce lances
      if (p > 0.28) {
        var cp = (p - 0.28) / 0.72;
        for (var i = 0; i < 4; i++) {
          var lx = cx + ((i / 3) - 0.5) * rx * 1.75;
          drawArrow(c, lx, cy - 42 + easeOut3(cp) * 72, Math.PI * 0.5 + dir * 0.25, 38, '#fff2b0', '#ffffff');
        }
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ffe884', '#ffffff');
    },

    H45: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // シグレ「時雨絶影閃」: Slanting indigo midnight-rain streaks + 6 violet umbrella-arc shadow slashes on single target
      c.globalCompositeOperation = 'lighter';
      // Slanting midnight rain
      c.strokeStyle = '#8e78ff';
      c.lineWidth = 1.4;
      c.globalAlpha = a * 0.75;
      for (var r = 0; r < 14; r++) {
        var rx2 = cx + (h01(r + 450) - 0.5) * 90;
        var ry2 = cy - 58 + ((p * 140 + r * 17) % 92);
        c.beginPath(); c.moveTo(rx2, ry2); c.lineTo(rx2 - 6, ry2 + 14); c.stroke();
      }
      // 6 curved umbrella-fan slashes
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.08) / 0.4));
        if (sp <= 0) continue;
        drawSlash(c, cx, cy, 34, 22, (i - 2.5) * 0.42, -2.2 + sp, -0.4 + sp, i % 2 === 0 ? '#c478ff' : '#e6dcff', 3.6 * envSin(sp));
      }
    },

    H46: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // カエン「獄炎万華斬」: Blazing pinwheel of crimson twin-scimitars whirling across all 4 slots + fiery lotus bloom
      drawZoneSeal(c, cx, fy, rx, p, '#ff4818', '#ffde68');
      c.globalCompositeOperation = 'lighter';
      // 6-blade blazing lotus pinwheel spinning over entire 4-slot zone
      for (var b = 0; b < 6; b++) {
        var rot = (b * Math.PI) / 3 + p * 7.2;
        c.globalAlpha = a * 0.9;
        drawSlash(c, cx, cy - 4, rx * 0.94 * e, ry * 0.55 * e, rot, 0, 1.35, b % 2 === 0 ? '#ff4614' : '#ffe062', 7 * a);
        drawSlash(c, cx, cy - 4, rx * 0.94 * e, ry * 0.55 * e, rot, 0.1, 1.25, '#ffffff', 2.2 * a);
      }
      drawRadialGlow(c, cx, cy - 4, 38 * a, '#fffce0', '#ff4212', a * 0.85);
    },

    H47: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ミルティ「虹雫の矢雨」: Pastel rainbow mist arc overhead + shimmering aqua-prism rain arrows across all 4 slots
      c.globalCompositeOperation = 'lighter';
      var rCols = ['#ff88b8', '#ffd878', '#84ffb8', '#70e4ff', '#b89eff'];
      // Pastel rainbow arc framing full 4-slot formation
      for (var r = 0; r < rCols.length; r++) {
        c.globalAlpha = a * 0.72;
        c.strokeStyle = rCols[r];
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(cx, cy - 12, rx * (1.04 - r * 0.06), 66 - r * 4, 0, Math.PI, Math.PI * 2);
        c.stroke();
      }
      // Prism-water arrows showering all 4 slots
      for (var i = 0; i < 12; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.035) / 0.55));
        if (sp <= 0) continue;
        var tx = cx + ((i / 11) - 0.5) * rx * 1.9;
        var py = (cy - 78) + sp * 102;
        c.globalAlpha = envSin(sp) * 0.95;
        drawArrow(c, tx, py, Math.PI * 0.5, 22, rCols[i % rCols.length], '#ffffff');
      }
    },

    H48: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // イブキ「蒼穹滅砕矢」: Silver dragon-wing crest + 5 massive steel rail-arrows shattering air with Mach cones across 4 slots
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 5; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.07) / 0.54));
        if (sp <= 0) continue;
        var ty = cy - 36 + i * 18;
        var sx = fx + dir * 10;
        var ex = cx + dir * (rx * 1.05);
        var px = sx + (ex - sx) * easeOut3(sp);
        c.globalAlpha = envSin(sp) * 0.95;
        c.strokeStyle = '#d4e2f2';
        c.lineWidth = 5 * envSin(sp);
        c.beginPath(); c.moveTo(sx, ty); c.lineTo(px, ty); c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2 * envSin(sp);
        c.stroke();
        // Sonic-boom Mach cone chevron
        c.strokeStyle = '#b4dcff';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(px - dir * 14, ty - 14); c.lineTo(px + dir * 4, ty); c.lineTo(px - dir * 14, ty + 14);
        c.stroke();
      }
      drawZoneSeal(c, cx, fy, rx, p, '#cad8e8', '#ffffff');
    },

    H49: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ソラネ「天星銀河雨」: Sweeping Milky Way star-ribbon across top + cascading golden comet-arrows & twinkling stars over 4 slots
      c.globalCompositeOperation = 'lighter';
      // Sweeping Milky Way ribbon
      c.strokeStyle = 'rgba(255, 232, 138, 0.52)';
      c.lineWidth = 18 * a;
      c.globalAlpha = a * 0.78;
      c.beginPath();
      c.moveTo(cx - rx * 1.15, cy - 92);
      c.bezierCurveTo(cx - 24, cy - 58, cx + 24, cy - 114, cx + rx * 1.15, cy - 72);
      c.stroke();
      // 12 comet-arrows & star bursts across entire 4-slot field
      for (var i = 0; i < 12; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.038) / 0.55));
        if (sp <= 0) continue;
        var tx = cx + ((i / 11) - 0.5) * rx * 1.95;
        var ty = fy - 4 - (i % 3) * 14;
        var sx = tx + 24;
        var sy = cy - 96;
        var px = sx + (tx - sx) * sp;
        var py = sy + (ty - sy) * sp;
        c.globalAlpha = envSin(sp);
        drawArrow(c, px, py, Math.atan2(ty - sy, tx - sx), 26, '#ffe678', '#ffffff');
        if (i % 2 === 0) drawStar(c, tx, ty - 10, 7 * envSin(sp), 3 * envSin(sp), 4, p * 6, '#ffffff', '#ffd858');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ffe066', '#ffffff');
    },

    H50: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ボルトロ「冥工解体砲」: Interlocking violet-iron cogwheels grinding across all 4 slots + purple arc-weld bolts
      c.globalCompositeOperation = 'lighter';
      var gears = [[cx - 46, cy - 12, 26, 1], [cx + 4, cy + 4, 34, -1], [cx + 52, cy - 10, 24, 1]];
      for (var g = 0; g < gears.length; g++) {
        var gr = gears[g];
        c.globalAlpha = a * 0.88;
        drawPoly(c, gr[0], gr[1], gr[2] * e, 8, p * 6 * gr[3], '#c074ff', 'rgba(130, 56, 200, 0.25)', 2.6);
        drawRing(c, gr[0], gr[1], gr[2] * 0.45 * e, gr[2] * 0.45 * e, '#f0d8ff', 1.8, a * 0.8);
      }
      // Arc-weld purple lightning bolts jumping between cogs
      for (var b = 0; b < 4; b++) {
        c.globalAlpha = a * 0.95;
        drawBolt(c, cx - rx * 0.85, cy - 22 + b * 14, cx + rx * 0.85, cy + 16 - b * 12, 6, 10, 500 + b * 19 + Math.floor(p * 14), b % 2 === 0 ? '#ffffff' : '#cc7eff', 2);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#b868f4', '#f2dcff');
    },

    H51: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ネリネ「翠尾大旋風陣」: Twin jade fox-tail wind plumes spiraling horizontally across 4 slots + dandelion-spores
      drawZoneSeal(c, cx, fy, rx, p, '#48dc8c', '#d8ffea');
      c.globalCompositeOperation = 'lighter';
      for (var t = 0; t < 2; t++) {
        c.strokeStyle = t === 0 ? '#50e898' : '#b8ffd8';
        c.lineWidth = (14 - t * 5) * a;
        c.lineCap = 'round';
        c.globalAlpha = a * 0.85;
        c.beginPath();
        for (var s = 0; s <= 22; s++) {
          var u = s / 22;
          var x = (cx - dir * rx * 1.1) + dir * (rx * 2.2) * u;
          var y = cy + Math.sin(u * Math.PI * 2.5 + t * Math.PI - p * 10) * (ry * 0.72);
          if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      for (var d = 0; d < 16; d++) {
        var dx = cx + (h01(d + 510) - 0.5) * rx * 2.0;
        var dy = cy + (h01(d + 520) - 0.5) * ry * 1.8 - p * 24;
        drawStar(c, dx, dy, 5 * a, 1.5 * a, 6, p * 4 + d, '#ffffff', '#74ffb8');
      }
    },

    H52: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 算機シキ「星盤軌道砲」: Rotating astrolabe compass dial projected over all 4 slots + 5 teal triangulation beams
      c.globalCompositeOperation = 'lighter';
      // Giant tilted astrolabe compass hovering over formation
      c.save();
      c.translate(cx, cy - 52);
      c.scale(1, 0.36);
      drawRing(c, 0, 0, rx * 0.96 * e, rx * 0.96 * e, '#54f0e8', 2.4, a * 0.9);
      drawRing(c, 0, 0, rx * 0.62 * e, rx * 0.62 * e, '#ffffff', 1.6, a * 0.85);
      drawPoly(c, 0, 0, rx * 0.82 * e, 12, p * 2.2, '#86fff6', null, 1.4);
      c.restore();
      // 5 synchronized teal triangulation lasers converging down into all 4 slots
      for (var i = 0; i < 5; i++) {
        var ang = (i * Math.PI * 2) / 5 + p * 2.2;
        var sx = cx + Math.cos(ang) * (rx * 0.82);
        var sy = cy - 52 + Math.sin(ang) * (rx * 0.30);
        var tx = cx + ((i / 4) - 0.5) * rx * 1.75;
        c.globalAlpha = a * 0.92;
        c.strokeStyle = '#48ece2';
        c.lineWidth = 4.2 * a;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(tx, fy - 4); c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.4 * a;
        c.stroke();
      }
      drawZoneSeal(c, cx, fy, rx, p, '#48ece2', '#ffffff');
    },

    H53: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // マシロ「白水大聖堂」: Translucent aqua gothic-arch cathedral rising behind all 4 allies + holy water curtains
      c.globalCompositeOperation = 'lighter';
      // 3 gothic cathedral arches framing entire 4-ally formation
      var arches = [[cx - 48, 36, 74], [cx, 44, 96], [cx + 48, 36, 74]];
      for (var i = 0; i < arches.length; i++) {
        var ar = arches[i];
        var ah = ar[2] * e;
        c.globalAlpha = a * 0.82;
        c.strokeStyle = i === 1 ? '#ffffff' : '#64d8ff';
        c.lineWidth = i === 1 ? 2.6 : 1.8;
        c.beginPath();
        c.moveTo(ar[0] - ar[1] * 0.5, fy + 4);
        c.lineTo(ar[0] - ar[1] * 0.5, fy - ah * 0.58);
        c.quadraticCurveTo(ar[0] - ar[1] * 0.45, fy - ah * 0.92, ar[0], fy - ah);
        c.quadraticCurveTo(ar[0] + ar[1] * 0.45, fy - ah * 0.92, ar[0] + ar[1] * 0.5, fy - ah * 0.58);
        c.lineTo(ar[0] + ar[1] * 0.5, fy + 4);
        c.stroke();
      }
      // Cascading translucent holy water veil
      drawPillar(c, cx, fy - 92, fy + 4, rx * 0.92 * a, '#5cc8ff', a * 0.46);
      drawZoneSeal(c, cx, fy + 2, rx, p, '#64d8ff', '#ffffff');
    },

    H54: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ロゼル「春嵐花吹雪」: Swirling cherry-blossom pink gale ribbons + dense sakura petals blessing all 4 allies
      drawZoneSeal(c, cx, fy + 2, rx, p, '#ff98cc', '#ffe4f2');
      c.globalCompositeOperation = 'lighter';
      // Sweeping pastel sakura wind ribbons
      for (var r = 0; r < 3; r++) {
        c.strokeStyle = r === 1 ? '#ffe6f4' : '#ff8ec6';
        c.lineWidth = 3 * a;
        c.globalAlpha = a * 0.78;
        c.beginPath();
        for (var s = 0; s <= 18; s++) {
          var t = s / 18;
          var x = cx - rx + t * rx * 2;
          var y = cy + Math.sin(t * Math.PI * 2.5 + p * 8 + r * 2) * 32 - 6;
          if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      // 26 drifting sakura petals covering all 4 allies
      for (var k = 0; k < 26; k++) {
        var kx = cx + ((h01(k + 540) - 0.5) * rx * 2.1) + Math.sin(p * 6 + k) * 14;
        var ky = fy + 4 - ((p * 92 + k * 15) % 98);
        c.globalAlpha = a * 0.95;
        drawPetal(c, kx, ky, 5 + (k % 3), p * 5 + k, k % 3 === 0 ? '#ffffff' : (k % 3 === 1 ? '#ff94c8' : '#ffc8e4'));
      }
    },

    // --- H55..H60: 6 EVENT-EXCLUSIVE BIKE-RIDING HEROES ---
    H55: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 白騎ゼノ「極光ハイパーラン」: Golden light-cycle figure-8 neon tire-tracks streaking across all 4 slots + prism boom
      c.globalCompositeOperation = 'lighter';
      // Twin luminous figure-8 light-cycle tracks across entire 4-slot battlefield
      for (var track = 0; track < 2; track++) {
        c.strokeStyle = track === 0 ? '#ffe05c' : '#7ef8ff';
        c.lineWidth = (track === 0 ? 7 : 3) * a;
        c.globalAlpha = a * 0.92;
        c.beginPath();
        var steps = Math.max(2, Math.floor(p * 34));
        for (var s = 0; s <= steps; s++) {
          var t = (s / 32) * Math.PI * 2;
          var x = cx + Math.sin(t) * (rx * 1.04);
          var y = cy + Math.sin(t * 2) * (ry * 0.56) + (track === 0 ? -3 : 3);
          if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      // Blazing light-cycle headlamp flare racing along the track
      var lt = p * Math.PI * 2.1;
      var lx = cx + Math.sin(lt) * (rx * 1.04);
      var ly = cy + Math.sin(lt * 2) * (ry * 0.56);
      drawRadialGlow(c, lx, ly, 26 * a, '#ffffff', '#ffe468', a);
      drawZoneSeal(c, cx, fy, rx, p, '#ffe066', '#86f6ff');
    },

    H56: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // カグラ「紅蓮爆走乱舞」: Blazing rubber-skid drift circle encircling all 4 slots + nitro exhaust flares + burnout sparks
      c.globalCompositeOperation = 'lighter';
      // Dual flaming drift-skid elliptical burnout rings around full 4-slot formation
      var arcEnd = -Math.PI + p * Math.PI * 3.2;
      c.globalAlpha = a * 0.95;
      drawSlash(c, cx, fy - 4, rx * 1.02, 26, 0, arcEnd - 2.6, arcEnd, '#ff4814', 9 * a);
      drawSlash(c, cx, fy - 4, rx * 0.86, 20, 0, arcEnd - 2.4, arcEnd, '#ffe058', 4 * a);
      // Sweeping horizontal nitro exhaust flame across whole zone
      var nx = cx + Math.cos(arcEnd) * (rx * 1.02);
      var ny = fy - 4 + Math.sin(arcEnd) * 26;
      drawRadialGlow(c, nx, ny - 10, 30 * a, '#ffffff', '#ff5418', a * 0.95);
      // Rooster-tail burnout sparks
      for (var s = 0; s < 16; s++) {
        var sa = arcEnd - 0.2 - (s / 15) * 1.4;
        var sx = cx + Math.cos(sa) * (rx * 0.95);
        var sy = fy - 4 + Math.sin(sa) * 24 - (s % 4) * 9;
        c.fillStyle = s % 2 === 0 ? '#fff6c4' : '#ff6420';
        c.fillRect(sx - 2, sy - 2, 4, 3);
      }
    },

    H57: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // テオ「夜市ブースト砲」: Amber-cyan cyber street-holo flashes + turbo-boosted gatling shells strafing all 4 slots
      c.globalCompositeOperation = 'lighter';
      // Cyberpunk night-market chevron boost gates
      for (var g = 0; g < 3; g++) {
        var gx = fx + dir * (22 + g * 24);
        c.globalAlpha = a * 0.82;
        c.strokeStyle = g % 2 === 0 ? '#ffb844' : '#4cf4ee';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(gx - dir * 8, cy - 26); c.lineTo(gx + dir * 8, cy); c.lineTo(gx - dir * 8, cy + 26);
        c.stroke();
      }
      // 12 rapid turbo-gatling tracer rounds strafing full 4-slot width
      for (var i = 0; i < 12; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.04) / 0.45));
        if (sp <= 0) continue;
        var tx = cx + ((i / 11) - 0.5) * rx * 1.9;
        var ty = cy + ((i % 3) - 1) * 24;
        var px = fx + (tx - fx) * sp;
        var py = fy0 + (ty - fy0) * sp;
        c.globalAlpha = envSin(sp);
        c.strokeStyle = i % 2 === 0 ? '#ffc44c' : '#64f8ff';
        c.lineWidth = 3.2;
        c.beginPath(); c.moveTo(px - dir * 20, py); c.lineTo(px, py); c.stroke();
        if (sp > 0.7) drawRadialGlow(c, tx, ty, 16 * (1 - sp) * 3, '#ffffff', '#ffb038', (1 - sp) * 2.5);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#f4b048', '#5cf4ee');
    },

    H58: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ルプカ「蒼海ターボ砲撃」: Hydro-jet wake carving twin foaming wave-walls across all 4 slots + cryo-turbine cannon
      c.globalCompositeOperation = 'lighter';
      var waveX = (cx - dir * rx) + dir * (rx * 2.15) * easeOut3(p);
      // Twin surging hydro-wake walls sweeping across full 4-slot formation
      for (var side = -1; side <= 1; side += 2) {
        c.globalAlpha = a * 0.88;
        c.strokeStyle = '#48c4ff';
        c.lineWidth = 9 * a;
        c.beginPath();
        c.moveTo(fx, fy0);
        c.quadraticCurveTo((fx + waveX) * 0.5, cy + side * 42, waveX, cy + side * 32);
        c.stroke();
        c.strokeStyle = '#e8fbff';
        c.lineWidth = 3 * a;
        c.stroke();
      }
      // Cryo-turbine vortex head freezing the wake
      drawStar(c, waveX, cy, 24 * a, 10 * a, 6, p * 12, '#e4fbff', '#38a8ff');
      drawZoneSeal(c, cx, fy, rx, p, '#46b8ff', '#d4f8ff');
    },

    H59: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // ヨルカ「夜天星輪崩壊」: Winged starlight-bike carving tilted violet planetary Saturn rings over 4 slots + star collapse
      c.globalCompositeOperation = 'lighter';
      // Twin tilted planetary rings encircling whole 4-slot zone
      for (var r = 0; r < 2; r++) {
        c.save();
        c.translate(cx, cy - 8);
        c.rotate(r === 0 ? -0.26 : 0.26);
        drawRing(c, 0, 0, rx * 1.04 * e, 24 * e, r === 0 ? '#c878ff' : '#84d4ff', 3.4, a * 0.9);
        drawRing(c, 0, 0, rx * 0.78 * e, 16 * e, '#ffffff', 1.4, a * 0.75);
        c.restore();
      }
      // Orbiting starlight-bike comet node + descending twilight stars
      var oa = p * Math.PI * 2.8;
      drawRadialGlow(c, cx + Math.cos(oa) * rx * 0.96, cy - 8 + Math.sin(oa) * 28, 20 * a, '#ffffff', '#d482ff', a);
      for (var s = 0; s < 10; s++) {
        var sx = cx + ((s / 9) - 0.5) * rx * 1.85;
        var sy = cy - 64 + p * 82 + (s % 3) * 14;
        drawStar(c, sx, sy, 8 * a, 3 * a, 5, p * 5 + s, '#f4dcff', '#a858ff');
      }
    },

    H60: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // メルヴィ「翠風特急大聖癒」: Mint-green express courier speed-ribbon zipping around all 4 allies + popping heal capsules
      c.globalCompositeOperation = 'lighter';
      // Express speed-loop racing smoothly around entire 4-ally formation
      var arc = p * Math.PI * 2.6;
      drawSlash(c, cx, fy - 4, rx * 1.02, 28, 0, arc - 2.2, arc, '#58f2a8', 6 * a);
      drawSlash(c, cx, fy - 4, rx * 1.02, 28, 0, arc - 1.8, arc, '#ffffff', 2.2 * a);
      // 4 mint-gold healing domes & sparkling capsule motes over all 4 ally slots
      for (var i = 0; i < 4; i++) {
        var hx = cx + ((i / 3) - 0.5) * rx * 1.6;
        var hy = cy + (i % 2 === 0 ? -12 : 12);
        drawRing(c, hx, hy, 18 * e, 18 * e, '#7effc4', 2, a * 0.82);
        drawStar(c, hx, hy - p * 22, 7 * a, 3 * a, 4, p * 6 + i, '#ffffff', '#62f6b2');
      }
    },

    // =========================================================================
    // ALL 30 BOSSES (B01..B30) — EVERY SINGLE ONE ENGULFS FULL 4-ALLY FORMATION
    // =========================================================================
    B01: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 黒炎古竜 ガラム「黒炎滅界息」: Pitch-black core & magma-red outer dragon breath torrent scorching all 4 allies
      var reach = easeOut3(Math.min(1, p * 2.0));
      var ex = fx + (cx + dir * (rx * 1.02) - fx) * reach;
      c.globalCompositeOperation = 'lighter';
      // Outer magma-crimson inferno cone
      var fg = c.createLinearGradient(fx, fy0, ex, cy);
      fg.addColorStop(0, '#ffe068');
      fg.addColorStop(0.45, '#ff4814');
      fg.addColorStop(1, 'rgba(180,20,0,0)');
      c.globalAlpha = a * 0.94;
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(fx, fy0); c.lineTo(ex, cy - 66 * reach); c.lineTo(ex, fy + 10);
      c.closePath(); c.fill();
      // Pitch-black abyssal flame inner lance
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = a * 0.85;
      c.fillStyle = '#18050a';
      c.beginPath();
      c.moveTo(fx, fy0); c.lineTo(ex, cy - 26 * reach); c.lineTo(ex, cy + 20 * reach);
      c.closePath(); c.fill();
      // Scorched ash & ember sparks
      c.globalCompositeOperation = 'lighter';
      for (var k = 0; k < 18; k++) {
        var kp = (p * 2.2 + k * 0.11) % 1;
        c.fillStyle = k % 2 === 0 ? '#ffe068' : '#ff4614';
        c.fillRect(fx + (ex - fx) * kp, fy0 + (cy - fy0) * kp + Math.sin(k * 5 + p * 18) * 44 * kp, 4, 3);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff4c18', '#ffe068');
    },

    B02: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 白霜天狼 ギルム「絶対零度爪」: Frozen moonlit mist + 4 colossal diagonal frost-wolf claw gashes across all 4 allies
      c.globalCompositeOperation = 'lighter';
      drawRadialGlow(c, cx, cy, rx * 1.08 * a, '#e8fbff', '#2890e8', a * 0.62);
      var clawP = easeOut3(Math.min(1, p / 0.58));
      for (var i = 0; i < 4; i++) {
        var ox = (i - 1.5) * 28;
        c.globalAlpha = a * 0.96;
        drawSlash(c, cx + ox, cy - 4, rx * 0.55, ry * 0.92, -0.52, -2.1, -2.1 + clawP * 2.7, i % 2 === 0 ? '#ffffff' : '#6edcff', 7.5 * a);
      }
      // Ice shards shattering downward
      for (var s = 0; s < 14; s++) {
        drawPoly(c, cx + (h01(s + 202) - 0.5) * rx * 2.0, cy - 30 + p * 54 + (s % 4) * 10, 4.5, 4, p * 6 + s, '#ffffff', '#7ce6ff', 1);
      }
    },

    B03: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 機神皇 ゼグラ「天蓋軌道断」: Colossal silver orbital-ring blade sweeping down from canopy + titanium shock-grid
      c.globalCompositeOperation = 'lighter';
      var sweepY = cy - 96 + easeOut3(Math.min(1, p * 1.6)) * 116;
      // Giant titanium canopy blade arc
      c.globalAlpha = a * 0.96;
      drawSlash(c, cx, sweepY, rx * 1.08, 34, 0, Math.PI * 0.08, Math.PI * 0.92, '#d8e6f4', 12 * a);
      drawSlash(c, cx, sweepY, rx * 1.08, 34, 0, Math.PI * 0.12, Math.PI * 0.88, '#ffffff', 4.5 * a);
      // Laser grid locking full 4-ally ground
      c.strokeStyle = '#9ac6f0';
      c.lineWidth = 1.4;
      c.globalAlpha = a * 0.72;
      for (var g = -2; g <= 2; g++) {
        c.beginPath(); c.moveTo(cx + g * 34, cy - 86); c.lineTo(cx + g * 34, fy + 4); c.stroke();
      }
      drawZoneSeal(c, cx, fy, rx, p, '#d0e2f4', '#ffffff');
    },

    B04: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 秋風花姫 カエデ「秋嵐夢幻舞」: Crimson-orange maple leaf whirlwind across all 4 allies + dreamy lavender sleep rings
      c.globalCompositeOperation = 'lighter';
      for (var r = 0; r < 3; r++) {
        drawRing(c, cx, cy + 16 - r * 24, rx * (0.5 + e * 0.55 - r * 0.1), 18, r === 1 ? '#d8a4ff' : '#ff7c38', 2.4, a * 0.82);
      }
      // 24 autumn maple leaves swirling across all 4 allies
      for (var k = 0; k < 24; k++) {
        var ang = k * 0.55 + p * 6.8;
        var rad = 16 + (k % 5) * (rx * 0.21);
        var lx = cx + Math.cos(ang) * rad;
        var ly = fy - 4 - ((p * 96 + k * 14) % 94);
        c.globalAlpha = a * 0.95;
        drawPetal(c, lx, ly, 6.2, ang, k % 3 === 0 ? '#ff4e22' : (k % 3 === 1 ? '#ffa230' : '#e4a8ff'));
      }
    },

    B05: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 深淵海竜 ワダツ「深淵大津波」: Towering curling tsunami wall crashing over all 4 allies + seafoam crest
      var surge = easeOut3(Math.min(1, p * 1.45));
      var wx = cx - rx * 1.15 + surge * rx * 2.2;
      c.globalAlpha = a * 0.88;
      // Deep ocean curling wave body
      var wg = c.createLinearGradient(wx - 70, cy - 60, wx + 40, fy + 8);
      wg.addColorStop(0, '#46c6ff');
      wg.addColorStop(0.55, '#1254a8');
      wg.addColorStop(1, 'rgba(8,26,72,0)');
      c.fillStyle = wg;
      c.beginPath();
      c.moveTo(cx - rx * 1.05, fy + 8);
      c.quadraticCurveTo(wx - 28, cy - 86, wx + 22, cy - 42);
      c.quadraticCurveTo(wx - 8, cy - 12, wx + 36, fy + 8);
      c.closePath(); c.fill();
      // Foaming white crest
      c.globalCompositeOperation = 'lighter';
      drawSlash(c, wx, cy - 32, 34, 24, 0.3, Math.PI * 0.8, Math.PI * 2.1, '#ffffff', 6 * a);
      drawZoneSeal(c, cx, fy, rx, p, '#3ca8ff', '#ccf6ff');
    },

    B06: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 白翼天将 オルハ「白翼極光柱」: Six-winged golden silhouette + 3 titanic cathedral light pillars over all 4 allies
      c.globalCompositeOperation = 'lighter';
      // 3 giant celestial light pillars blanketing entire 4-ally zone
      var xs = [cx - 48, cx, cx + 48];
      for (var i = 0; i < 3; i++) {
        drawPillar(c, xs[i], 44, fy + 8, (i === 1 ? 30 : 22) * a, '#ffe066', a * 0.9);
      }
      // Six radiant wing arcs radiating above pillars
      for (var side = -1; side <= 1; side += 2) {
        for (var w = 0; w < 3; w++) {
          drawSlash(c, cx + side * 14, cy - 42 + w * 14, rx * 0.82, 22, side * (-0.35 - w * 0.18), 0, Math.PI, '#fff8d4', 3.4 * a);
        }
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ffe066', '#ffffff');
    },

    B07: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 四腕鬼将 カグツ「紅獄四腕断」: Four crisscrossing crimson demon-blade X-slashes + magma rings across all 4 allies
      drawZoneSeal(c, cx, fy, rx, p, '#ff4020', '#ffb848');
      c.globalCompositeOperation = 'lighter';
      var rots = [-0.72, 0.72, -0.32, 0.32];
      for (var i = 0; i < 4; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.09) / 0.52));
        if (sp <= 0) continue;
        var len = rx * 1.05 * easeOut3(sp);
        var ox = (i - 1.5) * 14;
        c.globalAlpha = envSin(sp) * 0.96;
        c.strokeStyle = '#ff3618';
        c.lineWidth = 10 * envSin(sp);
        c.beginPath();
        c.moveTo(cx + ox - Math.cos(rots[i]) * len, cy - Math.sin(rots[i]) * len * 0.65);
        c.lineTo(cx + ox + Math.cos(rots[i]) * len, cy + Math.sin(rots[i]) * len * 0.65);
        c.stroke();
        c.strokeStyle = '#fff0b0';
        c.lineWidth = 3 * envSin(sp);
        c.stroke();
      }
    },

    B08: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 翠嵐鹿弓 ヤチヨ「翠嵐万矢陣」: Antler spirit crest + dense emerald forest-spirit arrow barrage across all 4 allies
      c.globalCompositeOperation = 'lighter';
      // Glowing spirit-antler silhouette hovering above ally zone
      c.strokeStyle = '#6cf8b0';
      c.lineWidth = 3 * a;
      c.globalAlpha = a * 0.85;
      for (var side = -1; side <= 1; side += 2) {
        c.beginPath();
        c.moveTo(cx + side * 6, cy - 64);
        c.quadraticCurveTo(cx + side * 32, cy - 82, cx + side * 46, cy - 98);
        c.moveTo(cx + side * 24, cy - 76); c.lineTo(cx + side * 20, cy - 94);
        c.moveTo(cx + side * 36, cy - 88); c.lineTo(cx + side * 48, cy - 84);
        c.stroke();
      }
      // 18 glowing emerald arrows carpeting all 4 ally slots
      for (var i = 0; i < 18; i++) {
        var sp = Math.max(0, Math.min(1, (p - (i % 6) * 0.05) / 0.54));
        if (sp <= 0) continue;
        var tx = cx + ((i / 17) - 0.5) * rx * 2.0;
        var ty = fy - 4 - (i % 3) * 14;
        var py = (cy - 90) + sp * (ty - (cy - 90));
        c.globalAlpha = envSin(sp);
        drawArrow(c, tx - (1 - sp) * 28, py, Math.atan2(ty - (cy - 90), 28), 22, '#58e89a', '#ecfff4');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#52e092', '#d2ffe8');
    },

    B09: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 蒸気要塞 ドゴス「要塞溶鉄砲」: Heavy furnace blast + arcing molten-iron shells + billowing steam clouds across 4 allies
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 5; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.08) / 0.6));
        if (sp <= 0) continue;
        var tx = cx + ((i / 4) - 0.5) * rx * 1.8;
        var ty = fy - 6 - (i % 2) * 16;
        if (sp < 0.48) {
          var tp = sp / 0.48;
          var px = fx + (tx - fx) * tp;
          var py = fy0 + (ty - fy0) * tp - Math.sin(tp * Math.PI) * 72;
          drawRadialGlow(c, px, py, 14, '#fff4be', '#ff5c18', 0.96);
        } else {
          var ep = (sp - 0.48) / 0.52;
          drawRadialGlow(c, tx, ty, 38 * easeOut3(ep), '#fff4c4', '#ff4c14', (1 - ep));
          c.globalCompositeOperation = 'source-over';
          c.fillStyle = 'rgba(220, 210, 200, ' + ((1 - ep) * 0.45) + ')';
          c.beginPath(); c.arc(tx, ty - ep * 24, 14 + ep * 14, 0, Math.PI * 2); c.fill();
          c.globalCompositeOperation = 'lighter';
        }
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff6824', '#ffd874');
    },

    B10: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 冥刃死神 ヨモツ「黄泉断罪鎌」: Colossal sweeping violet-black crescent reaper scythe bisecting all 4 allies + wisps
      var sp = easeOut3(Math.min(1, p / 0.62));
      c.globalCompositeOperation = 'lighter';
      // Giant crescent scythe blade sweeping horizontally across full 4-ally formation
      c.globalAlpha = a * 0.96;
      drawSlash(c, cx, cy - 6, rx * 1.12, ry * 0.84, 0.15, -2.5, -2.5 + sp * 3.4, '#b85cff', 14 * a);
      drawSlash(c, cx, cy - 6, rx * 1.06, ry * 0.78, 0.15, -2.4, -2.4 + sp * 3.3, '#f6e4ff', 4.5 * a);
      // Ghostly purple soul-wisps rising from all 4 slots
      for (var w = 0; w < 12; w++) {
        var wx = cx + ((w / 11) - 0.5) * rx * 1.85;
        var wy = fy - p * (48 + (w % 4) * 16);
        drawRadialGlow(c, wx + Math.sin(p * 10 + w) * 6, wy, 9 * a, '#ffffff', '#a448f4', a * 0.85);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#a84ef4', '#f0d8ff');
    },

    B11: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 紅玉炎鳥 アカホ「鳳炎天翔破」: Expanding phoenix-wing inferno silhouette diving across all 4 allies + ruby fire-feathers
      c.globalCompositeOperation = 'lighter';
      var py = cy - 48 + easeOut3(Math.min(1, p * 1.5)) * 46;
      // Colossal fiery phoenix wings spanning full 4-ally width
      for (var side = -1; side <= 1; side += 2) {
        for (var f = 0; f < 4; f++) {
          c.globalAlpha = a * 0.9;
          c.strokeStyle = f === 0 ? '#fff2b0' : (f % 2 === 0 ? '#ff4618' : '#ff9828');
          c.lineWidth = (10 - f * 1.8) * a;
          c.beginPath();
          c.moveTo(cx, py + 8);
          c.quadraticCurveTo(cx + side * rx * 0.55, py - 46 + f * 12, cx + side * rx * 1.1, py - 8 + f * 14);
          c.stroke();
        }
      }
      drawRadialGlow(c, cx, py + 6, 44 * a, '#ffffff', '#ff5418', a * 0.9);
      for (var k = 0; k < 16; k++) {
        drawPetal(c, cx + (h01(k + 211) - 0.5) * rx * 2.1, fy - ((p * 95 + k * 15) % 92), 6, p * 5 + k, k % 2 === 0 ? '#ff521c' : '#ffe268');
      }
    },

    B12: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 巨岩巨兵 ガンテツ「巨岩大崩落」: Craggy brown-gray monolith boulders plummeting onto all 4 allies + seismic rings
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.07) / 0.58));
        if (sp <= 0) continue;
        var tx = cx + ((i / 5) - 0.5) * rx * 1.85;
        var ty = fy - 4 - (i % 2) * 14;
        var curY = (cy - 108) + Math.min(1, sp * 1.75) * Math.min(1, sp * 1.75) * (ty - (cy - 108));
        c.globalAlpha = envSin(sp) * 0.96;
        drawPoly(c, tx, curY, 13 + (i % 3) * 4, 6, sp * 3 + i, '#e4d8c4', '#5c5246', 2);
        if (sp > 0.55) {
          c.globalCompositeOperation = 'lighter';
          drawRing(c, tx, fy, (sp - 0.55) * 78, (sp - 0.55) * 24, '#e6cba0', 2.4, (1 - sp) * 2);
          c.globalCompositeOperation = 'source-over';
        }
      }
    },

    B13: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 雷光聖獅 コガネ「天雷黄金牙」: Giant crackling golden lion-jaws snapping shut over all 4 allies + zenith thunderbolts
      c.globalCompositeOperation = 'lighter';
      var snap = easeOut3(Math.min(1, p / 0.45));
      var jawGap = (1 - snap) * 56;
      // Upper & lower golden lightning fang-rows clamping across all 4 slots
      c.globalAlpha = a * 0.96;
      c.fillStyle = '#ffe058';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.6;
      for (var side = -1; side <= 1; side += 2) {
        c.beginPath();
        var baseY = cy + side * (jawGap + 24);
        c.moveTo(cx - rx * 0.95, baseY);
        for (var f = 0; f < 5; f++) {
          var fx2 = cx - rx * 0.95 + ((f + 0.5) / 5) * rx * 1.9;
          var fxNext = cx - rx * 0.95 + ((f + 1) / 5) * rx * 1.9;
          c.lineTo(fx2, baseY - side * 22);
          c.lineTo(fxNext, baseY);
        }
        c.closePath(); c.fill(); c.stroke();
      }
      // 4 branching zenith thunderbolts
      for (var l = 0; l < 4; l++) {
        var lx = cx + ((l / 3) - 0.5) * rx * 1.65;
        drawBolt(c, lx, 44, lx, fy, 6, 12, 213 + l * 17 + Math.floor(p * 16), l % 2 === 0 ? '#ffffff' : '#ffe052', 2.6);
      }
    },

    B14: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 白銀騎将 レイナ「白銀聖槍陣」: Phalanx of 6 gleaming silver jousting-lances charging horizontally across all 4 allies
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.055) / 0.56));
        if (sp <= 0) continue;
        var ly = cy - 40 + i * 16;
        var sx = fx;
        var ex = cx + rx * 1.08;
        var px = sx + (ex - sx) * easeOut3(sp);
        c.globalAlpha = envSin(sp) * 0.96;
        c.strokeStyle = '#e2eef8';
        c.lineWidth = 5 * envSin(sp);
        c.beginPath(); c.moveTo(px - 66, ly); c.lineTo(px, ly); c.stroke();
        drawArrow(c, px, ly, 0, 44, '#fff2b0', '#ffffff');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#e8f4ff', '#ffe274');
    },

    B15: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 古樹番人 クスノキ「古樹大森林」: Gnarled emerald-brown roots erupting beneath all 4 allies + toxic canopy spores
      var grow = easeOut3(Math.min(1, p * 1.7));
      for (var i = 0; i < 7; i++) {
        var rx2 = cx + ((i / 6) - 0.5) * rx * 1.9;
        var rh = (54 + (i % 3) * 18) * grow;
        c.globalAlpha = a * 0.92;
        c.strokeStyle = i % 2 === 0 ? '#5c4028' : '#3ca864';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(rx2, fy + 6);
        c.quadraticCurveTo(rx2 + (i % 2 === 0 ? 16 : -16), fy - rh * 0.5, rx2 + (i % 2 === 0 ? -8 : 8), fy - rh);
        c.stroke();
      }
      c.globalCompositeOperation = 'lighter';
      // Glowing toxic-green spore clouds floating over all 4 allies
      for (var s = 0; s < 16; s++) {
        var sx = cx + (h01(s + 215) - 0.5) * rx * 2.0;
        var sy = cy - 10 + (h01(s + 235) - 0.5) * 64 - p * 18;
        drawRadialGlow(c, sx, sy, 9 * a, '#d8ff98', '#48d468', a * 0.85);
      }
    },

    B16: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 蒼海覇将 イカリ「蒼海大渦砕」: Giant iron ship-anchor crashing into center of ally zone + roaring maelstrom splashes
      var drop = Math.min(1, p / 0.36);
      var ay = cy - 102 + drop * drop * 116;
      c.globalAlpha = a * 0.95;
      // Giant forged iron ship-anchor
      c.strokeStyle = '#90d8ff';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(cx, ay - 36); c.lineTo(cx, ay + 12);
      c.moveTo(cx - 16, ay - 22); c.lineTo(cx + 16, ay - 22);
      c.stroke();
      c.beginPath(); c.arc(cx, ay - 2, 24, 0.25, Math.PI - 0.25); c.stroke();
      if (p > 0.32) {
        var bp = (p - 0.32) / 0.68;
        c.globalCompositeOperation = 'lighter';
        for (var r = 0; r < 3; r++) {
          drawRing(c, cx, fy, rx * (0.28 + easeOut3(bp) * (0.85 - r * 0.16)), 26 * easeOut3(bp), r === 0 ? '#ffffff' : '#3eb6ff', 3.4 - r * 0.8, (1 - bp));
        }
        // Symmetrical splash arcs left & right covering all 4 allies
        for (var side = -1; side <= 1; side += 2) {
          drawSlash(c, cx + side * 38, fy - 12, 48 * easeOut3(bp), 52 * envSin(bp), side * 0.4, Math.PI, Math.PI * 2, '#7ce6ff', 5 * envSin(bp));
        }
      }
    },

    B17: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 軌道天球 テンセイ「星辰軌道砲」: Rotating armillary sphere rings locking onto ally zone + synchronized cyan-gold planetary lasers
      c.globalCompositeOperation = 'lighter';
      for (var r = 0; r < 3; r++) {
        c.save();
        c.translate(cx, cy - 14);
        c.rotate(p * (r % 2 === 0 ? 2.4 : -2.8) + r * 1.04);
        drawRing(c, 0, 0, rx * 0.96 * e, 24 * e, r === 1 ? '#ffe066' : '#4cf4ec', 2.2, a * 0.88);
        c.restore();
      }
      // 6 planetary node beams blasting into all 4 allies
      for (var i = 0; i < 6; i++) {
        var ang = (i * Math.PI) / 3 + p * 2.2;
        var nx = cx + Math.cos(ang) * (rx * 0.92);
        var ny = cy - 42 + Math.sin(ang) * 24;
        var tx = cx + ((i / 5) - 0.5) * rx * 1.75;
        c.strokeStyle = i % 2 === 0 ? '#52f4ec' : '#ffe474';
        c.lineWidth = 3.8 * a;
        c.globalAlpha = a * 0.9;
        c.beginPath(); c.moveTo(nx, ny); c.lineTo(tx, fy - 4); c.stroke();
        drawRadialGlow(c, nx, ny, 9 * a, '#ffffff', '#52f4ec', a);
      }
    },

    B18: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 紫電翼竜 ヤミガ「紫電滅界嵐」: Violent dark-purple forked plasma lightning crisscrossing horizontally & vertically over 4 allies
      drawZoneSeal(c, cx, fy, rx, p, '#b85eff', '#f4dcff');
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 5; i++) {
        var lx = cx + ((i / 4) - 0.5) * rx * 1.9;
        c.globalAlpha = a * 0.95;
        drawBolt(c, lx - 16, 46, lx + 10, fy + 2, 7, 15, 218 + i * 23 + Math.floor(p * 18), i % 2 === 0 ? '#ffffff' : '#c46eff', i === 2 ? 3.4 : 2.2);
      }
      for (var h = 0; h < 3; h++) {
        var ly = cy - 28 + h * 26;
        drawBolt(c, cx - rx * 1.04, ly, cx + rx * 1.04, ly, 7, 12, 318 + h * 31 + Math.floor(p * 18), '#d48cff', 2.4);
      }
    },

    B19: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 月影狐姫 クズハ「月影狐火雨」: Eerie lavender full moon + drifting kitsune-bi lanterns descending & popping in sleep-mist
      c.globalCompositeOperation = 'lighter';
      drawRadialGlow(c, cx, cy - 76, 36 * a, '#f6e8ff', '#a862f2', a * 0.88);
      for (var i = 0; i < 10; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.045) / 0.6));
        if (sp <= 0) continue;
        var kx = cx + ((i / 9) - 0.5) * rx * 1.9 + Math.sin(sp * 8 + i) * 10;
        var ky = (cy - 76) + sp * 102;
        drawRadialGlow(c, kx, ky, 14 * envSin(sp) + 4, '#ffffff', i % 2 === 0 ? '#c878ff' : '#78d8ff', envSin(sp));
      }
      drawZoneSeal(c, cx, fy, rx, p, '#b872f8', '#f0dcff');
    },

    B20: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 機巧重将 テッコウ「大穿孔連撃」: Colossal spinning steel spiral-drill cone boring horizontally across all 4 allies + sparks
      var reach = easeOut3(Math.min(1, p * 1.55));
      var tipX = fx + (cx + rx * 1.05 - fx) * reach;
      c.globalCompositeOperation = 'lighter';
      // Giant steel drill cone body
      c.globalAlpha = a * 0.92;
      c.fillStyle = 'rgba(180, 198, 218, 0.52)';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(tipX, cy); c.lineTo(tipX - 118, cy - 42); c.lineTo(tipX - 118, cy + 42);
      c.closePath(); c.fill(); c.stroke();
      // Spinning spiral drill grooves
      c.strokeStyle = '#ffe074';
      c.lineWidth = 2.6;
      for (var g = 0; g < 6; g++) {
        var gp = ((g / 6) + p * 3.5) % 1;
        var gx = tipX - gp * 112;
        var gh = gp * 38;
        c.beginPath(); c.moveTo(gx, cy - gh); c.lineTo(gx - 10, cy + gh); c.stroke();
      }
      // Flying orange grinding sparks
      for (var s = 0; s < 16; s++) {
        var sa = (h01(s + 220) - 0.5) * 2.2;
        var d = (p * 120 + s * 11) % 74;
        c.fillStyle = s % 2 === 0 ? '#fff6c4' : '#ff8c34';
        c.fillRect(tipX - Math.cos(sa) * d, cy + Math.sin(sa) * d, 4, 2);
      }
    },

    B21: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 玄甲移動城 カメゴス「玄甲要塞斉射」: Turtle-shell hex-shield matrix + 6 heavy cannon artillery blasts across all 4 allies
      c.globalCompositeOperation = 'lighter';
      // Hexagonal carapace grid flashing over fortress side
      for (var h = 0; h < 3; h++) {
        drawPoly(c, fx + 24, cy - 28 + h * 26, 14 * a, 6, 0, '#6ce6c4', 'rgba(80,210,175,0.22)', 2);
      }
      for (var i = 0; i < 6; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.07) / 0.56));
        if (sp <= 0) continue;
        var tx = cx + ((i / 5) - 0.5) * rx * 1.85;
        var ty = cy + ((i % 2) * 26 - 10);
        if (sp < 0.45) {
          var tp = sp / 0.45;
          drawArrow(c, fx + (tx - fx) * tp, fy0 + (ty - fy0) * tp, Math.atan2(ty - fy0, tx - fx), 24, '#7af0cc', '#ffffff');
        } else {
          var ep = (sp - 0.45) / 0.55;
          drawRadialGlow(c, tx, ty, 34 * easeOut3(ep), '#ffffff', '#68dcb8', (1 - ep));
          drawRing(c, tx, fy, 10 + easeOut3(ep) * 32, 6 + easeOut3(ep) * 12, '#a4ffe2', 2, (1 - ep));
        }
      }
    },

    B22: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 朱鼓雷神 ライゴウ「天鳴朱鼓大炎雷」: Ring of 8 vermilion taiko drums in sky + simultaneous fiery red-gold lightning on all 4 allies
      c.globalCompositeOperation = 'lighter';
      // 8 glowing vermilion taiko drums arrayed in arc overhead
      for (var d = 0; d < 8; d++) {
        var ang = Math.PI + (d / 7) * Math.PI;
        var dx = cx + Math.cos(ang) * (rx * 0.92);
        var dy = cy - 42 + Math.sin(ang) * 44;
        var pulse = 8 + Math.sin(p * 24 + d) * 2.5;
        c.globalAlpha = a * 0.92;
        drawRing(c, dx, dy, pulse, pulse, '#ff4820', 2.6, a * 0.92);
        drawRing(c, dx, dy, pulse * 0.5, pulse * 0.5, '#ffe066', 1.8, a * 0.92);
        // Alternating crimson-gold lightning striking down across all 4 allies
        if (d % 2 === 0) {
          var tx = cx + (((d / 2) / 3) - 0.5) * rx * 1.75;
          drawBolt(c, dx, dy, tx, fy, 6, 12, 222 + d * 19 + Math.floor(p * 18), d % 4 === 0 ? '#ffe066' : '#ff5020', 3);
        }
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ff5020', '#ffe474');
    },

    B23: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 夜風大梟 フクロウガ「夜嵐大滑空斬」: Huge midnight-indigo owl-wings swooping across ally zone + silent silver feather-blades
      c.globalCompositeOperation = 'lighter';
      var sx = cx - rx + easeOut3(p) * rx * 2;
      // Wide nocturnal owl-wing swoop silhouette
      c.globalAlpha = a * 0.88;
      c.strokeStyle = '#82b6f0';
      c.lineWidth = 8 * a;
      c.beginPath();
      c.moveTo(sx - 68, cy - 42); c.quadraticCurveTo(sx, cy - 6, sx + 68, cy - 42);
      c.moveTo(sx - 56, cy - 22); c.quadraticCurveTo(sx, cy + 12, sx + 56, cy - 22);
      c.stroke();
      // 14 silent silver feather-blades slicing diagonally across all 4 allies
      for (var i = 0; i < 14; i++) {
        var bx = cx + ((i / 13) - 0.5) * rx * 1.9;
        var by = cy - 46 + ((p * 118 + i * 13) % 94);
        drawArrow(c, bx, by, 1.15, 18, '#a4ccff', '#ffffff');
      }
      drawZoneSeal(c, cx, fy, rx, p, '#7aa8e8', '#dceeff');
    },

    B24: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 珊瑚歌姫 サンゴ「深海珊瑚万矢陣」: Pink-aqua musical staff waves + crystalline coral-harpoon barrage across all 4 allies
      c.globalCompositeOperation = 'lighter';
      // 4 glowing undulating musical staff lines spanning full 4-ally zone
      for (var st = 0; st < 4; st++) {
        c.strokeStyle = st % 2 === 0 ? '#54e2f6' : '#ff8ec6';
        c.lineWidth = 2.2 * a;
        c.globalAlpha = a * 0.82;
        c.beginPath();
        for (var s = 0; s <= 20; s++) {
          var t = s / 20;
          var x = cx - rx * 1.05 + t * rx * 2.1;
          var y = cy - 26 + st * 16 + Math.sin(t * Math.PI * 3 - p * 12 + st) * 10;
          if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      // 12 crystalline coral harpoons plunging into all 4 allies
      for (var i = 0; i < 12; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.04) / 0.52));
        if (sp <= 0) continue;
        var tx = cx + ((i / 11) - 0.5) * rx * 1.9;
        var py = cy - 82 + sp * 106;
        c.globalAlpha = envSin(sp);
        drawArrow(c, tx, py, Math.PI * 0.5, 24, i % 2 === 0 ? '#ff8ac4' : '#58e8ff', '#ffffff');
      }
    },

    B25: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 白鶴神弓 ツルギ「千羽白光天弓陣」: Luminous white origami-crane trails swooping in V-formation + golden arrow-rain over 4 allies
      c.globalCompositeOperation = 'lighter';
      // 7 luminous white crane V-chevrons gliding across ally zone
      for (var cr = 0; cr < 7; cr++) {
        var sp = Math.max(0, Math.min(1, (p - cr * 0.05) / 0.65));
        if (sp <= 0) continue;
        var lx = fx + (cx + rx - fx) * sp;
        var ly = cy - 54 + (cr - 3) * 14 + Math.sin(sp * 10 + cr) * 8;
        c.globalAlpha = envSin(sp) * 0.95;
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(lx - 12, ly - 7); c.lineTo(lx, ly); c.lineTo(lx - 12, ly + 7); c.stroke();
        c.strokeStyle = '#ffe270';
        c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(lx - 26, ly); c.lineTo(lx, ly); c.stroke();
      }
      // Golden divine arrows piercing all 4 slots
      for (var i = 0; i < 8; i++) {
        var tx = cx + ((i / 7) - 0.5) * rx * 1.85;
        drawPillar(c, tx, cy - 88, fy + 4, 4.5 * a, '#ffe268', a * 0.78);
      }
      drawZoneSeal(c, cx, fy, rx, p, '#ffe066', '#ffffff');
    },

    B26: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 砂岩角王 オルダン「大砂岩粉砕角」: Churning desert sandstorm + colossal twin sandstone horns goring upward through 4 allies
      // Swirling ochre sandstorm veil
      c.globalAlpha = a * 0.55;
      c.fillStyle = '#c89a50';
      for (var s = 0; s < 16; s++) {
        var sx = cx - rx + ((p * 220 + s * 29) % (rx * 2));
        var sy = cy - 36 + (s % 5) * 18;
        c.fillRect(sx, sy, 18, 2.5);
      }
      c.globalCompositeOperation = 'lighter';
      // Colossal twin curved sandstone horns erupting upward from beneath ally zone
      var er = easeOut3(Math.min(1, p * 1.65));
      for (var side = -1; side <= 1; side += 2) {
        c.globalAlpha = a * 0.94;
        c.fillStyle = 'rgba(228, 180, 96, 0.72)';
        c.strokeStyle = '#fff4d4';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(cx + side * 66, fy + 6);
        c.quadraticCurveTo(cx + side * 56, fy - 76 * er, cx + side * 18, fy - 92 * er);
        c.quadraticCurveTo(cx + side * 34, fy - 42 * er, cx + side * 28, fy + 6);
        c.closePath(); c.fill(); c.stroke();
      }
      drawZoneSeal(c, cx, fy, rx, p, '#e6b868', '#fff4d4');
    },

    B27: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 夜海鰭竜 ウミガミ「深淵暗海大裂波」: Abyssal indigo-violet fin-blades slicing parallel ocean-trench rifts across all 4 allies
      drawZoneSeal(c, cx, fy, rx, p, '#7e6cff', '#b8e8ff');
      c.globalCompositeOperation = 'lighter';
      // 5 parallel abyssal trench-wave blades sweeping across all 4 slots
      for (var i = 0; i < 5; i++) {
        var sp = Math.max(0, Math.min(1, (p - i * 0.08) / 0.56));
        if (sp <= 0) continue;
        var ry2 = cy - 36 + i * 18;
        var sx = cx - rx * 1.05;
        var ex = cx - rx * 1.05 + rx * 2.15 * easeOut3(sp);
        c.globalAlpha = envSin(sp) * 0.95;
        c.strokeStyle = i % 2 === 0 ? '#7868ff' : '#40b8f0';
        c.lineWidth = 7 * envSin(sp);
        c.beginPath(); c.moveTo(sx, ry2); c.lineTo(ex, ry2 - 8); c.stroke();
        c.strokeStyle = '#f2dcff';
        c.lineWidth = 2.2 * envSin(sp);
        c.stroke();
      }
      // Bleeding dark-crimson droplets
      for (var d = 0; d < 12; d++) {
        c.fillStyle = '#e84878';
        c.fillRect(cx + (h01(d + 227) - 0.5) * rx * 1.9, cy + (h01(d + 247) - 0.5) * 64 + p * 16, 3, 5);
      }
    },

    B28: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 青竹弓姫 ササメ「青竹嵐万矢陣」: Swaying emerald bamboo silhouettes rising + razor bamboo-leaf arrows whistling horizontally
      c.globalCompositeOperation = 'lighter';
      // 6 vertical swaying emerald bamboo silhouettes framing all 4 allies
      for (var b = 0; b < 6; b++) {
        var bx = cx + ((b / 5) - 0.5) * rx * 1.85;
        var sway = Math.sin(p * 8 + b) * 6;
        c.globalAlpha = a * 0.72;
        c.strokeStyle = '#48d482';
        c.lineWidth = 4;
        c.beginPath(); c.moveTo(bx, fy + 4); c.lineTo(bx + sway, fy - 92 * e); c.stroke();
      }
      // 16 razor bamboo-leaf arrows whistling horizontally across full 4-ally zone
      for (var i = 0; i < 16; i++) {
        var sp = Math.max(0, Math.min(1, (p - (i % 5) * 0.06) / 0.5));
        if (sp <= 0) continue;
        var ay = cy - 42 + (i % 8) * 12;
        var ax = (cx - rx * 1.1) + sp * (rx * 2.25);
        c.globalAlpha = envSin(sp) * 0.95;
        drawPetal(c, ax, ay, 11, 0, i % 2 === 0 ? '#6effa8' : '#e4fff0');
      }
    },

    B29: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 琥珀機関長 ベルカ「琥珀大鐘滅砕砲」: Giant ornate amber-brass bell tolling overhead + concentric golden acoustic shockwaves
      c.globalCompositeOperation = 'lighter';
      var bx = cx, by = cy - 66;
      var swing = Math.sin(p * 14) * 0.16;
      c.save();
      c.translate(bx, by);
      c.rotate(swing);
      c.globalAlpha = a * 0.92;
      c.fillStyle = 'rgba(242, 184, 74, 0.55)';
      c.strokeStyle = '#fff2c0';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-14, -18); c.quadraticCurveTo(-18, 6, -26, 18); c.lineTo(26, 18);
      c.quadraticCurveTo(18, 6, 14, -18); c.closePath();
      c.fill(); c.stroke();
      c.restore();
      // 4 expanding amber-gold acoustic shockwave rings hammering all 4 allies
      for (var r = 0; r < 4; r++) {
        var rp = (p * 1.8 + r * 0.25) % 1;
        drawRing(c, cx, by + 16 + rp * 74, rx * (0.2 + rp * 0.92), 12 + rp * 24, r % 2 === 0 ? '#ffc850' : '#ffffff', 3.4 * (1 - rp * 0.5), (1 - rp) * a);
      }
    },

    B30: function (c, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a) {
      // 三首冥竜 ミツクビ「三冠冥界終焉陣」: Three converging abyssal dragon-head breath beams + triple crown-runes sealing 4 allies!
      c.globalCompositeOperation = 'lighter';
      // 3 converging beams (crimson, violet, obsidian-cyan) from boss's 3 heads onto full 4-ally formation
      var heads = [
        [fx - 10, fy0 - 26, '#ff4868', cx - 34, cy - 16],
        [fx + 6,  fy0 - 8,  '#c464ff', cx,      cy + 4],
        [fx - 4,  fy0 + 12, '#62a4ff', cx + 38, cy + 18]
      ];
      var reach = easeOut3(Math.min(1, p * 1.8));
      for (var h = 0; h < 3; h++) {
        var hd = heads[h];
        var ex = hd[0] + (hd[3] - hd[0]) * reach;
        var ey = hd[1] + (hd[4] - hd[1]) * reach;
        c.globalAlpha = a * 0.92;
        c.strokeStyle = hd[2];
        c.lineWidth = 14 * a;
        c.lineCap = 'round';
        c.beginPath(); c.moveTo(hd[0], hd[1]); c.lineTo(ex, ey); c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 4 * a;
        c.stroke();
      }
      // Triple glowing underworld crown sigils hovering over entire 4-ally formation
      for (var cr = -1; cr <= 1; cr++) {
        var kx = cx + cr * 44;
        var ky = cy - 58 + Math.abs(cr) * 10;
        c.globalAlpha = a * 0.94;
        c.strokeStyle = cr === 0 ? '#ffe478' : '#d286ff';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(kx - 14, ky + 8); c.lineTo(kx - 12, ky - 8); c.lineTo(kx - 4, ky);
        c.lineTo(kx, ky - 12); c.lineTo(kx + 4, ky); c.lineTo(kx + 12, ky - 8); c.lineTo(kx + 14, ky + 8);
        c.closePath(); c.stroke();
      }
      drawRadialGlow(c, cx, cy, rx * 0.95 * a, '#f6dcff', '#8424e8', a * 0.72);
      drawZoneSeal(c, cx, fy, rx, p, '#c062ff', '#ff6488');
    }
  };

  // Tailored Skill-3 audio archetype per unit (maps into SL.Audio.playSe!)
  var AUDIO_MAP = {
    H01:'ult_blast', H02:'ult_storm', H03:'ult_holy',  H04:'ult_blast', H05:'ult_beam',  H06:'ult_void',
    H07:'ult_blast', H08:'ult_slash', H09:'ult_storm', H10:'ult_slash', H11:'ult_blast', H12:'ult_holy',
    H13:'ult_slash', H14:'ult_slash', H15:'ult_storm', H16:'ult_slash', H17:'ult_void',  H18:'ult_slash',
    H19:'ult_storm', H20:'ult_holy',  H21:'ult_blast', H22:'ult_void',  H23:'ult_storm', H24:'ult_holy',
    H25:'ult_blast', H26:'ult_beam',  H27:'ult_blast', H28:'ult_beam',  H29:'ult_blast', H30:'ult_storm',
    H31:'ult_blast', H32:'ult_storm', H33:'ult_void',  H34:'ult_holy',  H35:'ult_beam',  H36:'ult_sanctuary',
    H37:'ult_sanctuary', H38:'ult_sanctuary', H39:'ult_sanctuary', H40:'ult_void',
    H41:'ult_storm', H42:'ult_storm', H43:'ult_blast', H44:'ult_holy',  H45:'ult_slash', H46:'ult_slash',
    H47:'ult_storm', H48:'ult_beam',  H49:'ult_holy',  H50:'ult_blast', H51:'ult_storm', H52:'ult_beam',
    H53:'ult_sanctuary', H54:'ult_sanctuary',
    H55:'ult_bike',  H56:'ult_bike',  H57:'ult_bike',  H58:'ult_bike',  H59:'ult_bike',  H60:'ult_sanctuary',
    B01:'ult_blast', B02:'ult_slash', B03:'ult_beam',  B04:'ult_storm', B05:'ult_storm', B06:'ult_holy',
    B07:'ult_slash', B08:'ult_storm', B09:'ult_blast', B10:'ult_void',  B11:'ult_blast', B12:'ult_blast',
    B13:'ult_holy',  B14:'ult_slash', B15:'ult_storm', B16:'ult_blast', B17:'ult_beam',  B18:'ult_void',
    B19:'ult_void',  B20:'ult_blast', B21:'ult_blast', B22:'ult_blast', B23:'ult_slash', B24:'ult_storm',
    B25:'ult_holy',  B26:'ult_blast', B27:'ult_void',  B28:'ult_storm', B29:'ult_holy',  B30:'ult_void'
  };

  function draw(ctx, v, yOff) {
    var fn = R[v.unitId];
    if (!fn) return false;
    var p = Math.min(1, v.age / Math.max(0.01, v.dur));
    var e = easeOut3(p);
    var a = envSin(p);
    var oy = yOff || 0;
    var cx = v.x;
    var cy = v.y + oy;
    var fy = (v.footY || (v.y + 30)) + oy;
    var rx = v.rx || (v.isAoe ? 78 : 42);
    var ry = v.ry || (v.isAoe ? 52 : 30);
    var fx = v.fromX !== undefined ? v.fromX : (v.side === 'ally' ? 280 : 100);
    var fy0 = (v.fromY !== undefined ? v.fromY : v.y) + oy;
    var dir = v.side === 'ally' ? -1 : 1;

    ctx.save();
    fn(ctx, cx, cy, fy, rx, ry, fx, fy0, dir, p, e, a);
    ctx.restore();
    return true;
  }

  SL.UltVfx = {
    FOE_ZONE: FOE_ZONE,
    ALLY_ZONE: ALLY_ZONE,
    draw: draw,
    getAudioKind: function (unitId) { return AUDIO_MAP[unitId] || 'ult'; },
    hasUnit: function (unitId) { return !!R[unitId]; },
    count: function () { return Object.keys(R).length; }
  };
})(window.SL = window.SL || {});
