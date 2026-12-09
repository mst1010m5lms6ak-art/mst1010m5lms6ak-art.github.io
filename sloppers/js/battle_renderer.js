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

  // =========================================================================
  // BUILT-IN CRISP 5x7 PIXEL BITMAP FONT (ZERO OS FONT JAGGIES FOR NUMBERS/TAGS!)
  // =========================================================================
  const PX_GLYPHS = {
    '0': ['01110','10001','10011','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00110','01000','10000','11111'],
    '3': ['11110','00001','00001','01110','00001','00001','11110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','11110','00001','00001','10001','01110'],
    '6': ['01110','10000','11110','10001','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00010','01100'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '!': ['00100','00100','00100','00100','00100','00000','00100'],
    '%': ['11001','11010','00100','00100','01011','10011','00000'],
    '/': ['00001','00010','00010','00100','01000','01000','10000'],
    '.': ['00000','00000','00000','00000','00000','01100','01100'],
    ' ': ['000','000','000','000','000','000','000'],
    'A': ['01110','10001','10001','11111','10001','10001','10001'],
    'B': ['11110','10001','10001','11110','10001','10001','11110'],
    'C': ['01110','10001','10000','10000','10000','10001','01110'],
    'D': ['11100','10010','10001','10001','10001','10010','11100'],
    'E': ['11111','10000','10000','11110','10000','10000','11111'],
    'F': ['11111','10000','10000','11110','10000','10000','10000'],
    'G': ['01110','10001','10000','10111','10001','10001','01110'],
    'H': ['10001','10001','10001','11111','10001','10001','10001'],
    'I': ['01110','00100','00100','00100','00100','00100','01110'],
    'J': ['00111','00010','00010','00010','10010','10010','01100'],
    'K': ['10001','10010','10100','11000','10100','10010','10001'],
    'L': ['10000','10000','10000','10000','10000','10000','11111'],
    'M': ['10001','11011','10101','10101','10001','10001','10001'],
    'N': ['10001','11001','10101','10011','10001','10001','10001'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'P': ['11110','10001','10001','11110','10000','10000','10000'],
    'Q': ['01110','10001','10001','10001','10101','10010','01101'],
    'R': ['11110','10001','10001','11110','10100','10010','10001'],
    'S': ['01111','10000','10000','01110','00001','00001','11110'],
    'T': ['11111','00100','00100','00100','00100','00100','00100'],
    'U': ['10001','10001','10001','10001','10001','10001','01110'],
    'V': ['10001','10001','10001','10001','01010','01010','00100'],
    'W': ['10001','10001','10001','10101','10101','11011','10001'],
    'X': ['10001','10001','01010','00100','01010','10001','10001'],
    'Y': ['10001','10001','01010','00100','00100','00100','00100'],
    'Z': ['11111','00001','00010','00100','01000','10000','11111']
  };

  function isPixelFontText(str) {
    for (let i = 0; i < str.length; i++) {
      if (!PX_GLYPHS[str[i].toUpperCase()]) return false;
    }
    return str.length > 0;
  }

  function brightenHex(hex) {
    if (!hex || hex[0] !== '#' || hex.length !== 7) return '#ffffff';
    const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + 55);
    const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + 55);
    const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + 45);
    return `rgb(${r},${g},${b})`;
  }

  function drawPixelGlyphs(ctx, str, ox, oy, cell, color) {
    const upper = str.toUpperCase();
    const hiColor = brightenHex(color);
    // 1. Crisp 1-cell dark ink outline + subtle drop shadow
    ctx.fillStyle = '#120a07';
    let cx = ox;
    for (let i = 0; i < upper.length; i++) {
      const g = PX_GLYPHS[upper[i]] || PX_GLYPHS[' '];
      const gw = g[0].length;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let c = 0; c < gw; c++) {
          if (row[c] !== '1') continue;
          const px = cx + c * cell;
          const py = oy + r * cell;
          ctx.fillRect(px - cell, py, cell * 3, cell);
          ctx.fillRect(px, py - cell, cell, cell * 3);
          ctx.fillRect(px - cell, py - cell, cell * 3, cell * 3);
          ctx.fillRect(px + cell, py + cell * 2, cell, cell);
        }
      }
      cx += (gw + 1) * cell;
    }
    // 2. Two-tone RPG pixel fill (top 3 rows highlight, bottom 4 rows rich color)
    cx = ox;
    for (let i = 0; i < upper.length; i++) {
      const g = PX_GLYPHS[upper[i]] || PX_GLYPHS[' '];
      const gw = g[0].length;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        ctx.fillStyle = r < 3 ? hiColor : color;
        for (let c = 0; c < gw; c++) {
          if (row[c] === '1') ctx.fillRect(cx + c * cell, oy + r * cell, cell, cell);
        }
      }
      cx += (gw + 1) * cell;
    }
  }

  // Pre-rendered crisp popup cache:
  // - ASCII numbers / CRIT / WEAK / BREAK / MISS -> built-in crisp pixel bitmap font!
  // - Japanese status popups -> HiDPI 2x sharp offscreen serif/gothic canvas (ZERO 1x nearest blur!)
  const textCache = new Map();
  function getCachedTextEntry(text, color, sizeKey) {
    const key = `${sizeKey}|${color}|${text}`;
    let entry = textCache.get(key);
    if (entry) return entry;
    if (textCache.size > 200) textCache.clear();

    if (isPixelFontText(text)) {
      const cell = sizeKey === 'xl' ? 2.05 : (sizeKey === 'lg' ? 1.8 : (sizeKey === 'sm' ? 1.35 : (sizeKey === 'xs' ? 1.05 : 1.6)));
      const scale = 2; // render at 2x native pixels for crisp sub-unit precision
      const uCell = Math.round(cell * scale);
      const upper = text.toUpperCase();
      let cols = 0;
      for (let i = 0; i < upper.length; i++) {
        const g = PX_GLYPHS[upper[i]] || PX_GLYPHS[' '];
        cols += g[0].length + (i < upper.length - 1 ? 1 : 0);
      }
      const pad = uCell * 2;
      const pw = cols * uCell + pad * 2;
      const ph = 7 * uCell + pad * 2 + uCell;
      const c = document.createElement('canvas');
      c.width = pw;
      c.height = ph;
      const tctx = c.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      drawPixelGlyphs(tctx, upper, pad, pad, uCell, color);
      entry = { canvas: c, logicalW: pw / scale, logicalH: ph / scale, isPixel: true };
      textCache.set(key, entry);
      return entry;
    }

    // HiDPI 2x Japanese popup (e.g. 火傷 54, スタン, 凍結)
    const dprScale = 2;
    const px = sizeKey === 'xl' ? 16 : (sizeKey === 'lg' ? 14 : (sizeKey === 'sm' ? 11 : 12.5));
    const c = document.createElement('canvas');
    const tmp = c.getContext('2d');
    const fontStr = `800 ${px}px "Hiragino Kaku Gothic ProN","Hiragino Sans","BIZ UDPGothic","Meiryo",sans-serif`;
    tmp.font = fontStr;
    const lw = Math.ceil(tmp.measureText(text).width) + 12;
    const lh = Math.ceil(px) + 10;
    c.width = Math.round(lw * dprScale);
    c.height = Math.round(lh * dprScale);
    tmp.scale(dprScale, dprScale);
    tmp.font = fontStr;
    tmp.textAlign = 'center';
    tmp.textBaseline = 'middle';
    tmp.lineWidth = 3.2;
    tmp.strokeStyle = '#120a07';
    tmp.lineJoin = 'round';
    tmp.strokeText(text, lw / 2, lh / 2 + 1);
    tmp.fillStyle = '#120a07';
    tmp.fillText(text, lw / 2 + 1, lh / 2 + 2);
    tmp.fillStyle = color;
    tmp.fillText(text, lw / 2, lh / 2 + 1);
    entry = { canvas: c, logicalW: lw, logicalH: lh, isPixel: false };
    textCache.set(key, entry);
    return entry;
  }

  // HiDPI 2x Cut-in title banner cache (crisp high-res Mincho calligraphy, ZERO pixelated jaggy!)
  const cutInBannerCache = new Map();
  function getCutInBanner(heroDef, skillName) {
    const key = `${heroDef.id}|${skillName}`;
    let entry = cutInBannerCache.get(key);
    if (entry) return entry;
    const dprScale = 2;
    const lw = 260;
    const lh = 58;
    const c = document.createElement('canvas');
    c.width = lw * dprScale;
    c.height = lh * dprScale;
    const ctx = c.getContext('2d');
    ctx.scale(dprScale, dprScale);
    ctx.textBaseline = 'top';

    // Subtle brass accent underline behind skill title
    const accent = heroDef.cutInAccent || '#ffe599';
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(6, 48, 210, 2);
    ctx.fillStyle = '#fff8e2';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(6, 46, 120, 1);
    ctx.globalAlpha = 1;

    // Hero title + name (crisp HiDPI Gothic)
    ctx.font = '700 11px "Hiragino Kaku Gothic ProN","Hiragino Sans","BIZ UDPGothic","Meiryo",sans-serif';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#140c08';
    ctx.strokeText(`${heroDef.title}  ${heroDef.name}`, 8, 4);
    ctx.fillStyle = accent;
    ctx.fillText(`${heroDef.title}  ${heroDef.name}`, 8, 4);

    // Skill 3 Name (crisp HiDPI heavy Mincho with layered depth shadow + gold-cream gradient)
    ctx.font = '900 22px "Hiragino Mincho ProN","Yu Mincho","BIZ UDPMincho",Georgia,serif';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#120a07';
    ctx.strokeText(skillName, 8, 20);
    ctx.fillStyle = '#1b0f0a';
    ctx.fillText(skillName, 10, 22);
    const grad = ctx.createLinearGradient(0, 20, 0, 44);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#fff5d9');
    grad.addColorStop(1, '#e8c26b');
    ctx.fillStyle = grad;
    ctx.fillText(skillName, 8, 20);

    entry = { canvas: c, logicalW: lw, logicalH: lh };
    cutInBannerCache.set(key, entry);
    return entry;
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
    const statUpPopups = [];
    const skillTags = [];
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
      // Wide staggered depth formation so 4-bike & 4-horse parties NEVER overlap HP bars with wheels or heads!
      const allyCoords = [
        [0.34, 0.71],
        [0.14, 0.78],
        [0.36, 0.87],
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
          e.baseX = cw * (i === 0 ? 0.65 : 0.79);
          e.baseY = ch * (i === 0 ? 0.80 : 0.92);
        } else {
          const pts = [[0.64, 0.78], [0.80, 0.85], [0.68, 0.95]];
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
        statUpPopups.length = 0;
        skillTags.length = 0;
        activeVfx.length = 0;
      }
      while (battle.events.length > 0) {
        const ev = battle.events.shift();
        if (ev.type === 'popup' && ev.unit) {
          // Natural classic RPG floating damage popup right over the target unit (overlap allowed, zero skyward scatter!)
          const entry = getCachedTextEntry(ev.text, ev.color || '#fff6e0', ev.size || 'md');
          const pw = entry.logicalW;
          const ph = entry.logicalH;
          const jitterX = ev.noJitter ? 0 : (Math.random() - 0.5) * 14;
          const px = Math.max(pw / 2 + 6, Math.min(cw - pw / 2 - 6, ev.unit.baseX + jitterX));
          const py = Math.max(ph / 2 + 12, Math.min(ch - ph / 2 - 14, ev.unit.baseY - (ev.unit.isBoss ? 58 : 38) + (ev.offsetY || 0)));

          popups.push({
            uid: ev.unit.uid,
            x: px,
            y: py,
            vy: -42,
            life: 0.72,
            maxLife: 0.72,
            text: ev.text,
            color: ev.color || '#fff6e0',
            size: ev.size || 'md'
          });
          if (popups.length > 28) popups.shift();
        } else if (ev.type === 'statUp' && ev.unit && Array.isArray(ev.gains)) {
          // Sparkling overhead stat-growth numbers rising above the hero sprite!
          const sprMeta = G.CONFIG.SPRITE_META.sprites[ev.unit.spriteKey];
          const sprScale = sprMeta && sprMeta.fw >= 72 ? 1.04 : 1.12;
          const baseTopY = ev.unit.baseY - (sprMeta ? sprMeta.fh * sprScale : 48) - 10;
          ev.gains.forEach((g, idx) => {
            const txt = `${g.label}+${g.inc}`;
            const col = g.stat === 'hp' ? '#82f7b4' : '#ffe878';
            statUpPopups.push({
              x: Math.max(36, Math.min(cw - 36, ev.unit.baseX + (idx % 2 === 0 ? -4 : 6))),
              y: Math.max(18, baseTopY - idx * 16),
              delay: idx * 0.14,
              life: 1.25,
              maxLife: 1.25,
              text: txt,
              color: col
            });
          });
          spawnEmbers(ev.unit.baseX, ev.unit.baseY - 28, '#ffe678', 10);
        } else if (ev.type === 'skillTag' && ev.unit) {
          // Replace any older skill tag for the same unit so overhead callout stays crisp!
          for (let k = skillTags.length - 1; k >= 0; k--) {
            if (skillTags[k].uid === ev.unit.uid) skillTags.splice(k, 1);
          }
          const color = ev.isSupport ? '#82f0be' : (ev.isAlly ? '#ffe9a8' : '#ffe2db');
          const border = ev.isSupport ? '#3a9c6d' : (ev.isAlly ? '#c49a45' : '#f06c5e');
          const bg = ev.isSupport ? '#10241b' : (ev.isAlly ? '#18120e' : '#2e1010');
          skillTags.push({
            uid: ev.unit.uid,
            unit: ev.unit,
            text: ev.text,
            color,
            border,
            bg,
            life: 0.82,
            maxLife: 0.82
          });
          if (skillTags.length > 2) skillTags.shift();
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
      const shadowW = u.isBoss ? (meta.fw >= 100 ? 44 : 36) : (meta.fw > 50 ? 24 : (meta.fw >= 48 ? 18 : 16));
      const shadowH = u.isBoss ? 11 : 6;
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
      const fps = u.animState === 'attack' ? 12 : (u.animState === 'move' ? 8.8 : 6);
      const fIdx = tag[0] + (Math.floor(u.animTime * fps) % span);

      // Lunge forward cleanly during attack windup/impact
      let drawX = u.x;
      let drawY = u.y;
      if (isActing && battle.activeAction && battle.activeAction.phase !== 'cutin') {
        drawX += u.isAlly ? 14 : -14;
      }

      const scale = u.isBoss
        ? (meta.fw >= 100 ? 1.12 : 1.18)
        : (meta.fw >= 72 ? 1.04 : (u.isAlly ? 1.12 : (meta.fw >= 48 ? 1.04 : 1.12)));

      if (!u.alive) {
        if (u.dissolve < 1) {
          G.ASSETS.drawDissolveFrame(ctx, u.spriteKey, tag[0], drawX, drawY, scale, false, u.dissolve);
        }
        return;
      }

      // Apply volume-preserving elastic jelly spring on slimes (solid enemies keep crisp rigid impact!)
      const isSlimeSprite = u.spriteKey.indexOf('slime') >= 0;
      if (!u.isAlly && isSlimeSprite && Math.abs(u.jellyScaleY - 1) > 0.01) {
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

        // Thin BREAK bar on general enemies / silky Action Gauge bar on allies
        if (!u.isAlly) {
          const brRat = Math.max(0, Math.min(1, (u.displayBreak ?? u.breakVal) / u.breakMax));
          ctx.fillStyle = '#120d0b';
          ctx.fillRect(bx - 1, by + 5, barW + 2, 4);
          ctx.fillStyle = u.broken ? '#fff08a' : '#d99e2b';
          ctx.fillRect(bx, by + 6, Math.round(barW * brRat), 2);
        } else {
          const gRat = Math.max(0, Math.min(1, (u.displayGauge ?? u.gauge) / 1000));
          ctx.fillStyle = '#120d0b';
          ctx.fillRect(bx - 1, by + 5, barW + 2, 3);
          ctx.fillStyle = gRat >= 0.99 ? '#ffe588' : '#75c4f0';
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

      // Pre-cached HiDPI calligraphy skill banner sliding from right
      const banner = getCutInBanner(hero, cutIn.skillName);
      const bx = Math.round(cw * 0.36 + (1 - ease) * 44);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(banner.canvas, bx, Math.round(cy - 29), banner.logicalW, banner.logicalH);
      ctx.imageSmoothingEnabled = false;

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

      // 6. Overhead acting skill-name pill (instantly shows WHO used WHICH skill without a log tab!)
      for (let i = skillTags.length - 1; i >= 0; i--) {
        const st = skillTags[i];
        st.life -= dt;
        if (st.life <= 0 || !st.unit.alive) { skillTags.splice(i, 1); continue; }
        const entry = getCachedTextEntry(st.text, st.color, 'sm');
        const tagW = Math.round(entry.logicalW + 6);
        const tagH = Math.round(entry.logicalH);
        const sprMeta = G.CONFIG.SPRITE_META.sprites[st.unit.spriteKey];
        const sprScale = st.unit.isBoss
          ? (sprMeta && sprMeta.fw >= 100 ? 1.12 : 1.18)
          : (sprMeta && sprMeta.fw >= 72 ? 1.04 : (st.unit.isAlly ? 1.12 : (sprMeta && sprMeta.fw >= 48 ? 1.04 : 1.12)));
        const anchorY = st.unit.baseY - (sprMeta ? sprMeta.fh * sprScale : 48) - 22;
        const cx = Math.max(tagW / 2 + 6, Math.min(cw - tagW / 2 - 6, Math.round(st.unit.x)));
        const cy = Math.max(tagH / 2 + 8, Math.round(anchorY));
        const alpha = st.life < 0.22 ? (st.life / 0.22) : 1;
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = st.bg || '#140f0d';
        ctx.fillRect(Math.round(cx - tagW / 2), Math.round(cy - tagH / 2), tagW, tagH);
        ctx.strokeStyle = st.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(cx - tagW / 2) + 0.5, Math.round(cy - tagH / 2) + 0.5, tagW - 1, tagH - 1);
        ctx.globalAlpha = alpha;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(entry.canvas, Math.round(cx - entry.logicalW / 2), Math.round(cy - entry.logicalH / 2), entry.logicalW, entry.logicalH);
        ctx.restore();
      }

      // 7. Cached crisp floating damage (pixel bitmap font) & HiDPI status popups
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        if (pop.life <= 0) { popups.splice(i, 1); continue; }
        pop.y += pop.vy * dt;
        pop.vy *= Math.pow(0.05, dt);
        const entry = getCachedTextEntry(pop.text, pop.color, pop.size);
        const age = pop.maxLife - pop.life;
        const popScale = age < 0.08 ? (1.16 - 0.16 * (age / 0.08)) : 1.0;
        const dw = entry.logicalW * popScale;
        const dh = entry.logicalH * popScale;
        ctx.globalAlpha = pop.life < 0.22 ? (pop.life / 0.22) : 1;
        ctx.imageSmoothingEnabled = !entry.isPixel;
        ctx.drawImage(
          entry.canvas,
          Math.round(pop.x - dw / 2),
          Math.round(pop.y - dh / 2),
          dw,
          dh
        );
      }
      // 7b. Post-victory sparkling stat-growth popups above hero sprites!
      for (let i = statUpPopups.length - 1; i >= 0; i--) {
        const sp = statUpPopups[i];
        if (sp.delay > 0) {
          sp.delay -= dt;
          continue;
        }
        sp.life -= dt;
        if (sp.life <= 0) { statUpPopups.splice(i, 1); continue; }
        sp.y -= 18 * dt;
        const entry = getCachedTextEntry(sp.text, sp.color, 'sm');
        const pillW = Math.round(entry.logicalW + 6);
        const pillH = Math.round(entry.logicalH);
        const alpha = sp.life < 0.25 ? (sp.life / 0.25) : 1;
        const age = sp.maxLife - sp.life;
        const sc = age < 0.10 ? (1.22 - 0.22 * (age / 0.10)) : 1.0;
        const px = Math.round(Math.max(pillW / 2 + 4, Math.min(cw - pillW / 2 - 4, sp.x)));
        const py = Math.round(Math.max(pillH / 2 + 4, sp.y));
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = '#1d150c';
        ctx.fillRect(Math.round(px - (pillW * sc) / 2), Math.round(py - (pillH * sc) / 2), Math.round(pillW * sc), Math.round(pillH * sc));
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(px - (pillW * sc) / 2) + 0.5, Math.round(py - (pillH * sc) / 2) + 0.5, Math.round(pillW * sc) - 1, Math.round(pillH * sc) - 1);
        ctx.globalAlpha = alpha;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(entry.canvas, Math.round(px - (entry.logicalW * sc) / 2), Math.round(py - (entry.logicalH * sc) / 2), entry.logicalW * sc, entry.logicalH * sc);
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;

      // 8. Skill-3 Cut-in overlay (non-flashing, non-shaking!)
      if (battle.cutIn) drawCutIn(battle.cutIn);

      // 9. Soft dark veil fade-in for seamless auto-repeat transitions (zero flicker!)
      if (battle.fadeInAlpha && battle.fadeInAlpha > 0.005) {
        ctx.fillStyle = '#120d0b';
        ctx.globalAlpha = Math.min(0.6, battle.fadeInAlpha);
        ctx.fillRect(0, 0, cw, ch);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    return { render, resize };
  }

  // =========================================================================
  // REAL-TIME 60FPS SMOOTH TURN-ORDER TIMELINE RENDERER (Canvas)
  // Left = Action Line (NOW), Right = 0% Gauge -> Units glide smoothly leftward!
  // =========================================================================
  function createTurnOrderRenderer(canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    let cw = 360;
    let ch = 34;
    let dpr = 1;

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

    function drawPortraitChip(u, cx, cy, sz, isActing, isBoss) {
      const half = Math.round(sz / 2);
      const x = Math.round(cx - half);
      const y = Math.round(cy - half);
      const elDef = G.CONFIG.ELEMENT_MAP.get(u.element);
      const borderCol = isActing
        ? '#ffe582'
        : (u.broken ? '#f2cb52' : (u.isAlly ? '#54b87c' : '#d95b50'));
      const bgCol = isActing ? '#4a3514' : (u.isAlly ? '#182b21' : '#301716');

      // Outer dark rim + crisp colored border
      ctx.fillStyle = '#0e0a08';
      ctx.fillRect(x - 1, y - 1, sz + 2, sz + 2);
      ctx.fillStyle = borderCol;
      ctx.fillRect(x, y, sz, sz);
      ctx.fillStyle = bgCol;
      ctx.fillRect(x + 1, y + 1, sz - 2, sz - 2);

      // Draw crisp pixel face portrait from unit spritesheet (row-aware for multi-row atlases!)
      const img = G.ASSETS.get(u.spriteKey);
      const meta = G.CONFIG.SPRITE_META.sprites[u.spriteKey];
      if (img && meta) {
        const fr = meta.faceRect || [0, 0, meta.fw, meta.fh];
        const rowY = (meta.row || 0) * meta.fh;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, fr[0], rowY + fr[1], fr[2], fr[3], x + 1, y + 1, sz - 2, sz - 2);
      }

      // Tiny element pip on top-left corner
      if (elDef) {
        ctx.fillStyle = '#0e0a08';
        ctx.fillRect(x, y, 5, 5);
        ctx.fillStyle = elDef.color;
        ctx.fillRect(x + 1, y + 1, 3, 3);
      }

      // Enemy letter suffix (A/B/C) or BOSS pip on bottom-right for instant identity
      if (!u.isAlly && !isBoss) {
        const lastCh = u.name.slice(-1);
        if (lastCh === 'A' || lastCh === 'B' || lastCh === 'C') {
          ctx.fillStyle = '#120a07';
          ctx.fillRect(x + sz - 7, y + sz - 8, 7, 8);
          drawPixelGlyphs(ctx, lastCh, x + sz - 6, y + sz - 7, 1, '#fff3d6');
        }
      } else if (isBoss) {
        ctx.fillStyle = '#c93e32';
        ctx.fillRect(x + sz - 5, y, 5, 5);
        ctx.fillStyle = '#ffe582';
        ctx.fillRect(x + sz - 4, y + 1, 3, 3);
      }
    }

    function render(battle) {
      if (!battle) return;
      resize();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      // Dark wrought-iron rail backdrop
      ctx.fillStyle = '#171210';
      ctx.fillRect(0, 0, cw, ch);

      const leftX = 36;
      const rightX = cw - 14;
      const span = Math.max(40, rightX - leftX);
      const midY = Math.round(ch / 2);

      // Subtle timeline track bar + 25%/50%/75% brass tick marks
      ctx.fillStyle = '#251d18';
      ctx.fillRect(leftX, midY - 2, span, 4);
      ctx.fillStyle = '#3f3122';
      ctx.fillRect(leftX, midY - 2, span, 1);
      for (let t = 1; t <= 3; t++) {
        const tx = Math.round(leftX + span * (t / 4));
        ctx.fillStyle = '#4f3d28';
        ctx.fillRect(tx, midY - 5, 1, 10);
      }

      // Leftmost Golden Action Gate ("NOW" pixel badge + vertical brass line)
      ctx.fillStyle = '#2b2013';
      ctx.fillRect(0, 0, leftX - 4, ch);
      ctx.fillStyle = '#d4b16a';
      ctx.fillRect(leftX - 4, 2, 2, ch - 4);
      ctx.fillStyle = '#fff0b8';
      ctx.fillRect(leftX - 4, 4, 1, ch - 8);
      drawPixelGlyphs(ctx, 'NOW', 4, Math.round(ch / 2 - 4), 1, '#f0d799');

      // Collect living units with smoothed displayGauge (0..1000) and resolve same-lane overlap cleanly!
      const actActor = battle.activeAction ? battle.activeAction.actor : null;
      const units = [...battle.allies, ...battle.enemies].filter((u) => u.alive);

      const allyNodes = [];
      const enemyNodes = [];
      let actingNode = null;

      for (const u of units) {
        const isActing = u === actActor;
        const gNorm = isActing ? 1.0 : Math.max(0, Math.min(1, (u.displayGauge ?? u.gauge) / 1000));
        const rawX = isActing ? (leftX + 12) : (rightX - gNorm * (span - 24));
        const sz = isActing ? 24 : (u.isBoss ? 21 : 18);
        const node = {
          u,
          isActing,
          sz,
          x: rawX,
          y: isActing ? midY : (u.isAlly ? (midY - 5) : (midY + 5))
        };
        if (isActing) actingNode = node;
        else if (u.isAlly) allyNodes.push(node);
        else enemyNodes.push(node);
      }

      // Enforce non-overlapping spacing within each lane (front-most units keep priority on the left!)
      function spreadLane(list, minStartX) {
        list.sort((a, b) => a.x - b.x);
        let cursor = minStartX;
        for (let i = 0; i < list.length; i++) {
          const n = list[i];
          const minX = i === 0 ? Math.max(minStartX, n.x) : Math.max(n.x, cursor);
          n.x = minX;
          cursor = n.x + n.sz + 4;
        }
        // If pushed past right edge, gently shift group left while maintaining separation
        const last = list[list.length - 1];
        if (last && last.x > rightX) {
          const over = last.x - rightX;
          for (let i = list.length - 1; i >= 0; i--) {
            list[i].x -= over;
            if (i < list.length - 1) {
              const maxAllowed = list[i + 1].x - (list[i].sz + 4);
              if (list[i].x > maxAllowed) list[i].x = maxAllowed;
            }
            if (list[i].x < minStartX) list[i].x = minStartX;
          }
        }
      }

      const laneMinX = actingNode ? (leftX + 38) : (leftX + 12);
      spreadLane(allyNodes, laneMinX);
      spreadLane(enemyNodes, laneMinX);

      // Draw back-to-front (rightmost first, active actor always crisp on top!)
      const drawOrder = [...enemyNodes, ...allyNodes].sort((a, b) => b.x - a.x);
      for (const n of drawOrder) {
        drawPortraitChip(n.u, n.x, n.y, n.sz, false, n.u.isBoss);
      }
      if (actingNode) {
        drawPortraitChip(actingNode.u, actingNode.x, actingNode.y, actingNode.sz, true, actingNode.u.isBoss);
      }

      // Bottom brass hairline
      ctx.fillStyle = '#5c4523';
      ctx.fillRect(0, ch - 1, cw, 1);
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

    drawParallaxBg(ctx, area.bgKey, 0, cw, ch);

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

    // Draw stage's signature enemy (actual area Boss on boss stage, else final-wave enemy lineup) on right
    if (stage.isBossStage) {
      const f = Math.floor(timeSec * 4) % 4;
      const bossWave = stage.waves[stage.waves.length - 1] || [];
      const bossDef = bossWave[0] ? G.UNITS.ENEMY_MAP.get(bossWave[0].enemyId) : null;
      const bKey = bossDef ? bossDef.spriteKey : 'boss_big_slime';
      const bMeta = G.CONFIG.SPRITE_META.sprites[bKey];
      const bScale = bMeta && bMeta.fw >= 100 ? 0.86 : 0.96;
      G.ASSETS.drawSpriteFrame(ctx, bKey, f, cw * 0.77, ch * 0.94, bScale, false, null, 0);
    } else {
      const wave0 = stage.waves[stage.waves.length - 1] || [];
      const exs = [0.68, 0.79, 0.89];
      wave0.slice(0, 3).forEach((sp, i) => {
        const eDef = G.UNITS.ENEMY_MAP.get(sp.enemyId);
        if (!eDef) return;
        const eMeta = G.CONFIG.SPRITE_META.sprites[eDef.spriteKey];
        const eScale = eMeta && eMeta.fw >= 48 ? 0.84 : 1.0;
        const f = Math.floor(timeSec * 5 + i) % 4;
        G.ASSETS.drawSpriteFrame(ctx, eDef.spriteKey, f, cw * exs[i], ch * (i === 1 ? 0.94 : 0.87), eScale, false, null, 0);
      });
    }
    ctx.restore();
  }

  // Single animated sprite showcase for Hero / Enemy Detail Top-Zone!
  function renderSpriteShowcase(canvas, spriteKey, timeSec) {
    const meta = G.CONFIG.SPRITE_META.sprites[spriteKey];
    if (!meta) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = 78;
    const ch = 66;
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
    ctx.ellipse(cw / 2, ch - 7, 21, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const f = Math.floor(timeSec * 5.5) % 4;
    const sc = meta.fw >= 100 ? 0.62 : (meta.fw >= 80 ? 0.78 : (meta.fw >= 72 ? 0.94 : (meta.fw <= 32 ? 1.42 : 1.18)));
    G.ASSETS.drawSpriteFrame(ctx, spriteKey, f, cw / 2, ch - 5, sc, false, null, 0);
    ctx.restore();
  }

  // Crisp synchronous pixel face portrait for Party 4-slot Deck & Hero Selector cards!
  function renderFacePortrait(canvas, spriteKey) {
    const img = G.ASSETS.get(spriteKey);
    const meta = G.CONFIG.SPRITE_META.sprites[spriteKey];
    if (!img || !meta) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = 24;
    const pw = Math.round(sz * dpr);
    if (canvas.width !== pw || canvas.height !== pw) {
      canvas.width = pw;
      canvas.height = pw;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, sz, sz);
    ctx.imageSmoothingEnabled = false;
    const fr = meta.faceRect || [0, 0, meta.fw, meta.fh];
    const rowY = (meta.row || 0) * meta.fh;
    ctx.drawImage(img, fr[0], rowY + fr[1], fr[2], fr[3], 0, 0, sz, sz);
    ctx.restore();
  }

  G.RENDERER = Object.freeze({
    createBattleRenderer,
    createTurnOrderRenderer,
    renderStagePreview,
    renderSpriteShowcase,
    renderFacePortrait
  });
})(window.SLOPPERS);
