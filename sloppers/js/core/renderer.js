(function (G) {
  'use strict';

  const STAGE_W = 384;
  let stageH = 384;
  const SYSTEM_FONT = '"Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Noto Sans JP", sans-serif';

  const ELEM_FX_COLORS = {
    fire:    ['#fff4b8', '#ff9e2c', '#d83a1c'],
    water:   ['#e6feff', '#58e8ff', '#1e78d4'],
    wind:    ['#e6ffef', '#5cf8a8', '#1c9e58'],
    light:   ['#fffce0', '#ffe066', '#d8921c'],
    dark:    ['#ffd2ea', '#ff4c8c', '#8e1c5a'],
    neutral: ['#f4fbff', '#a8d8ff', '#4c74a8']
  };

  let frameEl = null;
  let bgCanvas = null;
  let fgCanvas = null;
  let bgCtx = null;
  let fgCtx = null;
  const imgs = Object.create(null);
  let loadedCount = 0;
  let totalImgs = 0;
  let glyphMap = null;
  let battleGlyphs = null;

  const RARITY_BEAM = {
    MR:  ['#ff58a8', '#ffe878', '#58f0ff'],
    LR:  ['#1e9eb8', '#78f4ff', '#ffffff'],
    UR:  ['#b8243c', '#ff6478', '#ffd8de'],
    SSR: ['#b87a1c', '#f4c842', '#fff6c4'],
    SR:  ['#1a8858', '#44e498', '#c8ffe4'],
    R:   ['#2460a8', '#52b2ff', '#d8f0ff'],
    N:   ['#485468', '#8c9eb8', '#dce6f4']
  };

  const RARITY_LADDER = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'];

  const scene = {
    mode: 'camp',
    bgKey: 'bg_academy',
    scrollX: 0,
    lastBgKey: '',
    lastScrollInt: -999,
    lastStageH: 0,
    time: 0,
    previewId: 'rev',
    // Cinematic multi-phase Summon sequence state
    summon: {
      active: false,
      timer: 0,
      results: [],
      topRar: 'SSR',
      ladder: [],
      lastStepIdx: -1,
      revealIdx: -1,
      revealTimer: 0,
      lastRevealedIdx: -1,
      done: true,
      burstVfx: null
    }
  };

  function getLayoutMetrics() {
    const horizonY = Math.round(stageH * 0.43);
    const gTop = horizonY + 12;
    const gBot = stageH - 38; // Clean room above 30px portrait Turn Order bar!
    return { horizonY: horizonY, gTop: gTop, gBot: gBot, gSpan: Math.max(96, gBot - gTop) };
  }

  function getAllySlots(count) {
    const m = getLayoutMetrics();
    if (count > 4) {
      const out = [];
      const span = Math.max(116, m.gSpan - 22);
      for (let i = 0; i < 4; i++) {
        const y = Math.round(m.gTop + 10 + span * (i / 3.4));
        out.push({ x: 236 + i * 7, y: y });
      }
      for (let i = 0; i < 4; i++) {
        const y = Math.round(m.gTop + 24 + span * (i / 3.4));
        out.push({ x: 320 + i * 7, y: Math.min(m.gBot - 10, y) });
      }
      return out;
    }
    const y0 = Math.round(m.gTop + 20);
    const y1 = Math.round(m.gTop + 20 + (m.gSpan - 34) * 0.34);
    const y2 = Math.round(m.gTop + 20 + (m.gSpan - 34) * 0.67);
    const y3 = Math.round(m.gBot - 14);
    return [
      { x: 254, y: y0 },
      { x: 326, y: y1 },
      { x: 262, y: y2 },
      { x: 332, y: y3 }
    ];
  }

  function getEnemySlots(count) {
    const m = getLayoutMetrics();
    const midY = Math.round(m.gTop + m.gSpan * 0.56);
    if (count <= 1) return [{ x: 96, y: Math.min(m.gBot - 16, midY + 12) }];
    if (count === 2) {
      return [
        { x: 80, y: Math.round(m.gTop + 32) },
        { x: 112, y: Math.round(m.gBot - 20) }
      ];
    }
    if (count === 3) {
      return [
        { x: 72, y: Math.round(m.gTop + 22) },
        { x: 118, y: Math.round(m.gTop + m.gSpan * 0.52) },
        { x: 76, y: Math.round(m.gBot - 16) }
      ];
    }
    const y0 = Math.round(m.gTop + 20);
    const y1 = Math.round(m.gTop + 20 + (m.gSpan - 34) * 0.34);
    const y2 = Math.round(m.gTop + 20 + (m.gSpan - 34) * 0.67);
    const y3 = Math.round(m.gBot - 14);
    return [
      { x: 122, y: y0 },
      { x: 58,  y: y1 },
      { x: 114, y: y2 },
      { x: 54,  y: y3 }
    ];
  }

  function getFieldCenter(side) {
    const m = getLayoutMetrics();
    const cy = Math.round(m.gTop + m.gSpan * 0.44);
    return side === 'ally' ? { x: 294, y: cy } : { x: 96, y: cy };
  }

  function syncCanvasResolution() {
    if (!frameEl || !bgCanvas || !fgCanvas) return;
    const w = frameEl.clientWidth || 384;
    const h = frameEl.clientHeight || 384;
    const nextH = Math.max(256, Math.min(432, Math.round(STAGE_W * (h / Math.max(1, w)))));
    if (nextH === stageH && bgCanvas.height === nextH) return;
    stageH = nextH;
    bgCanvas.width = STAGE_W;
    bgCanvas.height = stageH;
    fgCanvas.width = STAGE_W;
    fgCanvas.height = stageH;
    if (bgCtx) bgCtx.imageSmoothingEnabled = false;
    if (fgCtx) fgCtx.imageSmoothingEnabled = false;
    scene.lastScrollInt = -999;
    scene.lastStageH = 0;
    if (G.Battle && G.Battle.resyncUnitPositions) G.Battle.resyncUnitPositions();
  }

  function buildGlyphMap() {
    glyphMap = Object.create(null);
    battleGlyphs = null;
    const f = G.ATLAS_META && G.ATLAS_META.font;
    if (!f) return;
    if (f.glyphs) {
      for (let i = 0; i < f.glyphs.length; i++) glyphMap[f.glyphs[i].char] = f.glyphs[i];
    }
    if (f.battleGlyphs) battleGlyphs = f.battleGlyphs;
  }

  function preloadAtlases(onReady) {
    const manifest = {
      chars: 'assets/atlas_chars.png',
      enemies: 'assets/atlas_enemies.png',
      vfx: 'assets/atlas_vfx.png',
      s3_chars: 'assets/atlas_s3_chars.png',
      s3_bosses: 'assets/atlas_s3_bosses.png',
      bg: 'assets/atlas_bg.png',
      ui: 'assets/atlas_ui.png',
      font: 'assets/atlas_font.png'
    };
    const keys = Object.keys(manifest);
    totalImgs = keys.length;
    loadedCount = 0;

    for (let i = 0; i < keys.length; i++) {
      (function (k) {
        const img = new Image();
        img.onload = function () {
          imgs[k] = img;
          loadedCount++;
          scene.lastScrollInt = -999;
          if (loadedCount >= totalImgs && onReady) onReady();
        };
        img.onerror = function () {
          loadedCount++;
          if (loadedCount >= totalImgs && onReady) onReady();
        };
        img.src = manifest[k];
      })(keys[i]);
    }
  }

  function init(onReady) {
    frameEl = document.getElementById('stage-frame');
    bgCanvas = document.getElementById('stage-bg-canvas');
    fgCanvas = document.getElementById('stage-fg-canvas');
    if (bgCanvas) bgCtx = bgCanvas.getContext('2d', { alpha: false });
    if (fgCanvas) fgCtx = fgCanvas.getContext('2d');
    syncCanvasResolution();
    window.addEventListener('resize', syncCanvasResolution, { passive: true });
    window.addEventListener('orientationchange', function () {
      window.setTimeout(syncCanvasResolution, 120);
    }, { passive: true });
    buildGlyphMap();
    preloadAtlases(onReady);
  }

  function startSummonSequence(results) {
    const sm = scene.summon;
    const list = Array.isArray(results) ? results.slice() : [];
    sm.results = list;
    sm.timer = 0;
    sm.lastStepIdx = -1;
    sm.revealIdx = -1;
    sm.revealTimer = 0;
    sm.lastRevealedIdx = -1;
    sm.burstVfx = null;

    if (list.length === 0) {
      sm.active = false;
      sm.done = true;
      sm.topRar = 'SSR';
      sm.ladder = [];
      return;
    }

    let bestRank = 0;
    for (let i = 0; i < list.length; i++) {
      const r = list[i].def ? list[i].def.rarity : 'N';
      const idx = RARITY_LADDER.indexOf(r);
      if (idx > bestRank) bestRank = idx;
    }
    sm.topRar = RARITY_LADDER[bestRank] || 'SR';
    // Build dramatic step-up rarity anticipation ladder (e.g., R -> SR -> SSR -> UR -> MR)
    const ladder = [];
    const startIdx = Math.min(1, bestRank);
    for (let r = startIdx; r <= bestRank; r++) ladder.push(RARITY_LADDER[r]);
    if (ladder.length === 0) ladder.push(sm.topRar);
    sm.ladder = ladder;
    sm.active = true;
    sm.done = false;
  }

  function skipSummonSequence() {
    const sm = scene.summon;
    if (!sm.active || sm.done) return;
    sm.done = true;
    sm.revealIdx = sm.results.length - 1;
    sm.timer = 99;
    sm.burstVfx = null;
  }

  function getSummonState() {
    const sm = scene.summon;
    let phase = 'idle';
    if (sm.active) {
      if (sm.done) phase = 'complete';
      else if (sm.timer < 0.72) phase = 'converge';
      else if (sm.timer < 1.52) phase = 'escalate';
      else phase = 'reveal';
    }
    const curItem = (sm.revealIdx >= 0 && sm.revealIdx < sm.results.length) ? sm.results[sm.revealIdx] : null;
    return {
      active: sm.active,
      phase: phase,
      done: sm.done,
      topRar: sm.topRar,
      revealIdx: sm.revealIdx,
      total: sm.results.length,
      currentItem: curItem
    };
  }

  function setMode(mode, opts) {
    scene.mode = mode;
    if (opts) {
      if (opts.bgKey) scene.bgKey = opts.bgKey;
      if (opts.previewId) scene.previewId = opts.previewId;
      if (opts.summonResults) {
        if (opts.restartSummon) {
          startSummonSequence(opts.summonResults);
        } else if (scene.summon.results.length === 0 && opts.summonResults.length > 0) {
          startSummonSequence(opts.summonResults);
          skipSummonSequence();
        }
      }
    }
    scene.lastScrollInt = -999;
  }

  function setBgByTheme(themeId) {
    const th = G.CONST.WORLD_THEMES[themeId] || G.CONST.WORLD_THEMES.academy;
    scene.bgKey = th.bg;
    scene.lastScrollInt = -999;
  }

  // Draws horizontal wrapping slice moving LEFT -> RIGHT as scroll increases
  // (Matches left-facing heroes running left: scenery enters from left and exits right!)
  function drawWrappedBandRight(sx, sy, srcH, dstY, offsetPx) {
    const off = ((Math.floor(offsetPx) % STAGE_W) + STAGE_W) % STAGE_W;
    if (off === 0) {
      bgCtx.drawImage(imgs.bg, sx, sy, STAGE_W, srcH, 0, dstY, STAGE_W, srcH);
      return;
    }
    const rem = STAGE_W - off;
    bgCtx.drawImage(imgs.bg, sx + rem, sy, off, srcH, 0, dstY, off, srcH);
    bgCtx.drawImage(imgs.bg, sx, sy, rem, srcH, off, dstY, rem, srcH);
  }

  // 100% Full-Height (384x432) Native Pixel Art Background — ZERO solid-band extension hacks!
  function drawBackground(forcedBgKey) {
    if (!bgCtx || !imgs.bg || !G.ATLAS_META || !G.ATLAS_META.bg) return;
    const useKey = forcedBgKey || scene.bgKey;
    const scrollInt = Math.floor(scene.scrollX);
    if (scene.lastBgKey === useKey && scene.lastScrollInt === scrollInt && scene.lastStageH === stageH) return;
    scene.lastBgKey = useKey;
    scene.lastScrollInt = scrollInt;
    scene.lastStageH = stageH;

    const bgMeta = G.ATLAS_META.bg;
    const rect = bgMeta.bgs[useKey] || bgMeta.bgs.bg_academy;
    const sx = rect[0];
    const sy = rect[1];
    const tileH = bgMeta.tileH || rect[3] || 432;
    const srcHorizon = bgMeta.horizonY || 196;

    const m = getLayoutMetrics();
    const dstHorizon = Math.min(srcHorizon, m.horizonY);
    const skySrcY = sy + Math.max(0, srcHorizon - dstHorizon);
    const gndDrawH = Math.min(tileH - srcHorizon, stageH - dstHorizon);

    bgCtx.imageSmoothingEnabled = false;

    // 1. Panorama Sky (scrolls gently at 25% speed, LEFT -> RIGHT)
    if (dstHorizon > 0) {
      drawWrappedBandRight(sx, skySrcY, dstHorizon, 0, scene.scrollX * 0.25);
    }

    // 2. Panorama Full-Depth Ground (scrolls at 100% speed, LEFT -> RIGHT)
    if (gndDrawH > 0) {
      drawWrappedBandRight(sx, sy + srcHorizon, gndDrawH, dstHorizon, scrollInt);
    }
  }

  function drawShadow(ctx, cx, footY, rx) {
    const x = Math.round(cx);
    const y = Math.round(footY);
    ctx.fillStyle = 'rgba(6, 10, 18, 0.50)';
    ctx.fillRect(x - rx + 3, y - 3, (rx - 3) * 2, 1);
    ctx.fillRect(x - rx + 1, y - 2, (rx - 1) * 2, 2);
    ctx.fillRect(x - rx + 3, y, (rx - 3) * 2, 1);
  }

  function drawTurnCursor(ctx, cx, headY, isAlly) {
    const bob = Math.round(Math.sin(scene.time * 9) * 2);
    const x = Math.round(cx);
    const y = Math.round(headY - 8 + bob);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x - 5, y - 1, 10, 3);
    ctx.fillRect(x - 3, y + 2, 6, 2);
    ctx.fillRect(x - 1, y + 4, 2, 2);
    ctx.fillStyle = isAlly ? '#64f4ff' : '#ff6e82';
    ctx.fillRect(x - 4, y, 8, 2);
    ctx.fillRect(x - 2, y + 2, 4, 1);
    ctx.fillRect(x - 1, y + 3, 2, 1);
  }

  function drawCharSprite(ctx, spriteKey, animName, frameIdx, footX, footY, flipX) {
    if (!imgs.chars || !G.ATLAS_META) return 56;
    const sp = G.ATLAS_META.chars.sprites[spriteKey] || G.ATLAS_META.chars.sprites.rev;
    const frames = sp.anims[animName] || sp.anims.idle;
    const fr = frames[frameIdx % frames.length];
    const dw = fr[2];
    const dh = fr[3];
    const dx = Math.round(footX - dw / 2);
    const dy = Math.round(footY - dh + 3);

    drawShadow(ctx, footX, footY, Math.min(22, Math.floor(dw * 0.34)));

    if (flipX) {
      ctx.save();
      ctx.translate(Math.round(footX), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(imgs.chars, fr[0], fr[1], dw, dh, Math.round(-dw / 2), dy, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(imgs.chars, fr[0], fr[1], dw, dh, dx, dy, dw, dh);
    }
    return dh;
  }

  function drawEnemySprite(ctx, spriteKey, animName, frameIdx, footX, footY) {
    if (!imgs.enemies || !G.ATLAS_META) return 56;
    const sp = G.ATLAS_META.enemies.sprites[spriteKey] || G.ATLAS_META.enemies.sprites.en_golem_arc;
    const frames = sp.anims[animName] || sp.anims.idle;
    const fr = frames[frameIdx % frames.length];
    const dw = fr[2];
    const dh = fr[3];
    const dx = Math.round(footX - dw / 2);
    const dy = Math.round(footY - dh + 4);

    drawShadow(ctx, footX, footY, Math.min(44, Math.floor(dw * 0.36)));
    ctx.drawImage(imgs.enemies, fr[0], fr[1], dw, dh, dx, dy, dw, dh);
    return dh;
  }

  function drawMiniBar(ctx, x, y, w, ratio, fillColor, delayRatio) {
    const rx = Math.round(x - w / 2);
    const ry = Math.round(y);
    const r = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = '#090d16';
    ctx.fillRect(rx - 1, ry - 1, w + 2, 5);
    ctx.fillStyle = '#222b3d';
    ctx.fillRect(rx, ry, w, 3);
    if (typeof delayRatio === 'number' && delayRatio > r) {
      const dw = Math.round(w * Math.min(1, delayRatio));
      if (dw > 0) {
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(rx, ry, dw, 3);
      }
    }
    const fw = Math.round(w * r);
    if (fw > 0) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(rx, ry, fw, 3);
    }
  }

  function measureSystemText(ctx, text, size) {
    ctx.save();
    ctx.font = '500 ' + (size || 11) + 'px ' + SYSTEM_FONT;
    const w = Math.ceil(ctx.measureText(String(text)).width);
    ctx.restore();
    return w;
  }

  function drawSystemText(ctx, text, cx, cy, size, fill, stroke, align) {
    ctx.save();
    ctx.font = '500 ' + (size || 11) + 'px ' + SYSTEM_FONT;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    const x = Math.round(cx);
    const y = Math.round(cy);
    if (stroke) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = stroke;
      ctx.strokeText(String(text), x, y);
    }
    ctx.fillStyle = fill || '#f4f7fc';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  // High-Visibility Thick-Outlined Glossy Battle Damage / Heal / BREAK Font
  function canDrawBattleBold(text, style) {
    if (!battleGlyphs || !battleGlyphs[style]) return false;
    const map = battleGlyphs[style];
    for (let i = 0; i < text.length; i++) {
      if (!map[text[i]]) return false;
    }
    return true;
  }

  function drawBattleBoldText(ctx, text, cx, cy, style, scale) {
    const pal = battleGlyphs && (battleGlyphs[style] || battleGlyphs.dmg);
    if (!imgs.font || !pal) {
      drawSystemText(ctx, text, cx, cy + 6, Math.round(12 * (scale || 1)), '#ffffff', '#090d16');
      return 0;
    }
    const sc = scale || 1;
    let totalW = 0;
    for (let i = 0; i < text.length; i++) {
      const rec = pal[text[i]];
      totalW += (rec ? rec[4] : 7) * sc;
    }
    let penX = Math.round(cx - totalW / 2);
    const py = Math.round(cy);
    for (let i = 0; i < text.length; i++) {
      const rec = pal[text[i]];
      if (rec) {
        ctx.drawImage(imgs.font, rec[0], rec[1], rec[2], rec[3], penX - Math.round(2 * sc), py, Math.round(rec[2] * sc), Math.round(rec[3] * sc));
        penX += Math.round(rec[4] * sc);
      } else {
        penX += Math.round(7 * sc);
      }
    }
    return totalW;
  }

  function drawBattlePopup(ctx, p) {
    const progress = Math.min(1, p.t / Math.max(0.1, p.maxT));
    // Crisp RPG spring-pop motion: quick bounce up -> brief crisp hold -> gentle rise
    let dy = 0;
    if (progress < 0.22) {
      const u = progress / 0.22;
      dy = -Math.round((1 - Math.pow(1 - u, 3)) * 18);
    } else if (progress < 0.72) {
      dy = -18 - Math.round(((progress - 0.22) / 0.50) * 5);
    } else {
      dy = -23 - Math.round(((progress - 0.72) / 0.28) * 12);
    }
    const px = Math.max(30, Math.min(STAGE_W - 30, Math.round(p.x)));
    const py = Math.max(40, Math.round(p.y + dy));

    const prevAlpha = ctx.globalAlpha;
    if (progress > 0.76) {
      ctx.globalAlpha = Math.max(0, 1 - (progress - 0.76) / 0.24);
    }

    if (canDrawBattleBold(p.text, p.style)) {
      if (p.subTag && canDrawBattleBold(p.subTag, p.style)) {
        drawBattleBoldText(ctx, p.subTag, px, py - 11, p.style, 0.75);
      } else if (p.subTag) {
        drawSystemText(ctx, p.subTag, px, py - 7, 10, '#fff2b0', '#090d16');
      }
      const sc = (p.style === 'crit' || p.style === 'brk') ? 1.15 : 1.0;
      drawBattleBoldText(ctx, p.text, px, py, p.style, sc);
    } else {
      // Japanese status tag (毒 / 火傷 / 凍結 / 気絶) rendered cleanly in single built-in UI font
      const tw = measureSystemText(ctx, p.text, 11);
      const bx = Math.round(px - tw / 2 - 5);
      const by = Math.round(py - 2);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(bx - 1, by - 1, tw + 12, 17);
      ctx.fillStyle = p.style === 'status' ? '#4a1842' : '#182438';
      ctx.fillRect(bx, by, tw + 10, 15);
      ctx.fillStyle = p.style === 'status' ? '#f478d8' : '#64f4ff';
      ctx.fillRect(bx, by, tw + 10, 1);
      ctx.fillRect(bx, by + 14, tw + 10, 1);
      drawSystemText(ctx, p.text, px, by + 8, 11, '#ffffff', null);
    }
    ctx.globalAlpha = prevAlpha;
  }

  // Balanced Full-Width Pixel Sprite Portrait Turn Order Strip (ZERO awkward right-edge gap!)
  function drawTurnOrderBar(ctx, b) {
    if (!b || !b.turnOrder || b.turnOrder.length === 0) return;
    const barH = 30;
    const barY = stageH - barH;

    // Crisp dark translucent strip with top theme border
    ctx.fillStyle = 'rgba(8, 13, 24, 0.92)';
    ctx.fillRect(0, barY, STAGE_W, barH);
    ctx.fillStyle = '#3c4e6e';
    ctx.fillRect(0, barY, STAGE_W, 1);

    // Left "順" header in single clean built-in font
    drawSystemText(ctx, '順', 11, barY + 15, 11, '#f4d268', '#090d16');

    const maxSlots = Math.min(9, b.turnOrder.length);
    const firstW = 38;
    const restW = 36;
    const arrowGap = 8;
    const slotGap = 3;
    const totalW = firstW + (maxSlots > 1 ? arrowGap + (maxSlots - 1) * restW + Math.max(0, maxSlots - 2) * slotGap : 0);
    // Clean balanced horizontal alignment across the 362px track (x = 21..383)
    let penX = 22 + Math.max(0, Math.floor((358 - totalW) / 2));

    for (let i = 0; i < maxSlots; i++) {
      const u = b.turnOrder[i];
      const isNow = (i === 0 && b.actingUid === u.uid);
      const boxW = i === 0 ? firstW : restW;
      const boxH = isNow ? 26 : 24;
      const bx = penX;
      const by = barY + Math.floor((barH - boxH) / 2);
      if (bx + boxW > STAGE_W - 2) break;

      const isAlly = u.side === 'ally';
      // Slot background & frame
      ctx.fillStyle = '#090d16';
      ctx.fillRect(bx - 1, by - 1, boxW + 2, boxH + 2);
      ctx.fillStyle = isAlly ? '#162c4a' : '#401824';
      ctx.fillRect(bx, by, boxW, boxH);

      // Draw actual character / enemy pixel sprite face/upper-body clipped neatly inside box!
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 1, by + 1, boxW - 2, boxH - 2);
      ctx.clip();

      const useChar = isAlly || u.useCharAtlas;
      const atlasImg = useChar ? imgs.chars : imgs.enemies;
      const spMeta = useChar
        ? (G.ATLAS_META && G.ATLAS_META.chars.sprites[u.sprite])
        : (G.ATLAS_META && G.ATLAS_META.enemies.sprites[u.sprite]);

      if (atlasImg && spMeta && spMeta.anims && spMeta.anims.idle) {
        const fr = spMeta.anims.idle[0];
        const fw = fr[2];
        const fh = fr[3];
        if (fw <= 72 && fh <= 72) {
          // 1:1 native pixel bust crop (head & upper torso centered!)
          const sx = fr[0] + Math.max(0, Math.floor((fw - (boxW - 2)) * 0.5));
          const sy = fr[1] + Math.max(0, Math.min(8, Math.floor(fh * 0.08)));
          const sw = Math.min(fw, boxW - 2);
          const sh = Math.min(fh, boxH - 2);
          if (!isAlly && u.useCharAtlas) {
            ctx.translate(bx + Math.floor(boxW / 2), 0);
            ctx.scale(-1, 1);
            ctx.drawImage(atlasImg, sx, sy, sw, sh, -Math.floor(sw / 2), by + 1, sw, sh);
          } else {
            ctx.drawImage(atlasImg, sx, sy, sw, sh, bx + Math.floor((boxW - sw) / 2), by + 1, sw, sh);
          }
        } else {
          // Large Boss / Dragon / World Boss: square-pixel aspect fit centered on upper body
          const cropW = Math.round(fw * 0.72);
          const cropH = Math.round(fh * 0.65);
          const sx = fr[0] + Math.floor((fw - cropW) * 0.5);
          const sy = fr[1] + Math.floor(fh * 0.08);
          const scale = Math.min((boxW - 2) / cropW, (boxH - 2) / cropH);
          const dw = Math.max(12, Math.round(cropW * scale));
          const dh = Math.max(12, Math.round(cropH * scale));
          ctx.drawImage(atlasImg, sx, sy, cropW, cropH, bx + Math.floor((boxW - dw) / 2), by + Math.floor((boxH - dh) / 2), dw, dh);
        }
      }
      ctx.restore();

      // Colored 1px inner border (Gold for active unit, Cyan for Ally, Crimson for Enemy)
      const borderCol = isNow ? '#ffe458' : (isAlly ? '#5ce8ff' : '#ff687c');
      ctx.fillStyle = borderCol;
      ctx.fillRect(bx, by, boxW, 1);
      ctx.fillRect(bx, by + boxH - 1, boxW, 1);
      ctx.fillRect(bx, by, 1, boxH);
      ctx.fillRect(bx + boxW - 1, by, 1, boxH);

      // Element color pip in bottom-right corner
      const elDef = G.CONST.ELEMENT_MAP[u.element];
      if (elDef) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(bx + boxW - 6, by + boxH - 6, 5, 5);
        ctx.fillStyle = elDef.color;
        ctx.fillRect(bx + boxW - 5, by + boxH - 5, 3, 3);
      }

      // Active indicator triangle on top of slot 0
      if (isNow) {
        const mx = bx + Math.floor(boxW / 2);
        ctx.fillStyle = '#ffe458';
        ctx.fillRect(mx - 3, by - 3, 6, 2);
        ctx.fillRect(mx - 1, by - 1, 2, 1);
      }

      penX += boxW + (i === 0 ? arrowGap : slotGap);
      // Clean crisp separator arrow centered in the 8px gap after slot 0
      if (i === 0 && maxSlots > 1 && penX < STAGE_W - 8) {
        const ax = bx + boxW + 2;
        ctx.fillStyle = '#f4d268';
        ctx.fillRect(ax, barY + 12, 2, 6);
        ctx.fillRect(ax + 2, barY + 13, 1, 4);
        ctx.fillRect(ax + 3, barY + 14, 1, 2);
      }
    }
  }

  function drawVfxItem(ctx, item) {
    const metaRoot = G.ATLAS_META;
    if (!metaRoot) return;
    let img = null;
    let def = null;
    if (metaRoot.vfx.effects[item.key]) {
      img = imgs.vfx;
      def = metaRoot.vfx.effects[item.key];
    } else if (metaRoot.s3_chars.effects[item.key]) {
      img = imgs.s3_chars;
      def = metaRoot.s3_chars.effects[item.key];
    } else if (metaRoot.s3_bosses.effects[item.key]) {
      img = imgs.s3_bosses;
      def = metaRoot.s3_bosses.effects[item.key];
    }
    if (!img || !def) return;

    // Extra multi-layer spectacle backdrop & shockwaves for Skill 3 VFX!
    if (item.isS3) {
      const cols = ELEM_FX_COLORS[item.elem] || ELEM_FX_COLORS.fire;
      const u = item.progress;
      const rad = (item.scope === 'all' ? 116 : 68) * Math.pow(Math.min(1, u * 1.15), 0.72);
      drawMagicRing(ctx, item.x, item.y + 18, rad, rad * 0.34, 30, u * 5.2, cols, 3, 2);
      if (u < 0.85) {
        const pRad = (item.scope === 'all' ? 92 : 56) * u;
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + u * 2.2;
          const px = Math.round(item.x + Math.cos(ang) * (16 + pRad));
          const py = Math.round(item.y + Math.sin(ang) * (12 + pRad * 0.68));
          ctx.fillStyle = cols[i % 2];
          ctx.fillRect(px - 1, py - 1, 3, 3);
        }
      }
    }

    const idx = Math.max(0, Math.min(def.frames.length - 1, Math.floor(item.progress * def.frames.length)));
    const fr = def.frames[idx];
    const dx = Math.round(item.x - fr[2] / 2);
    const dy = Math.round(item.y - fr[3] / 2);
    ctx.drawImage(img, fr[0], fr[1], fr[2], fr[3], dx, dy, fr[2], fr[3]);
  }

  // Dramatic Skill 3 Stage Dimming Veil + Speed Lines + Actor Aura (NO screen shake, NO full-screen flash!)
  function drawS3Backdrop(ctx, s3) {
    const cols = ELEM_FX_COLORS[s3.elem] || ELEM_FX_COLORS.fire;
    const isCharge = s3.stage === 's3_charge';
    const veilAlpha = isCharge
      ? Math.min(0.56, s3.progress * 1.4)
      : Math.max(0, 0.50 * (1 - Math.max(0, s3.progress - 0.55) / 0.45));

    // 1. Calm cinematic dark dimming veil so Skill 3 colors & actor explode off the screen
    ctx.fillStyle = 'rgba(4, 8, 18, ' + veilAlpha.toFixed(3) + ')';
    ctx.fillRect(0, 0, STAGE_W, stageH - 30);

    // 2. Crisp animated elemental speed-lines streaming horizontally across the darkened stage
    const lineCount = isCharge ? 18 : 12;
    for (let i = 0; i < lineCount; i++) {
      const ly = 36 + ((i * 29 + Math.floor(scene.time * 40)) % Math.max(80, stageH - 80));
      const len = 34 + (i % 4) * 24;
      const dir = s3.side === 'ally' ? -1 : 1;
      const rawX = ((scene.time * 460 * dir + i * 73) % (STAGE_W + len) + (STAGE_W + len)) % (STAGE_W + len) - len;
      ctx.fillStyle = i % 3 === 0 ? cols[0] : cols[1];
      ctx.fillRect(Math.round(rawX), ly, len, i % 4 === 0 ? 2 : 1);
    }

    // 3. Actor Charge Magic Rings & Rising Elemental Pillar underneath casting hero/boss
    if (s3.actor && s3.actor.alive) {
      const ax = Math.round(s3.actor.x);
      const ay = Math.round(s3.actor.y);
      const rScale = isCharge ? (0.65 + s3.progress * 0.55) : (1.15 - s3.progress * 0.35);
      drawMagicRing(ctx, ax, ay - 2, Math.round(42 * rScale), Math.round(14 * rScale), 24, scene.time * 4.5, cols, 3, 2);
      drawMagicRing(ctx, ax, ay - 2, Math.round(26 * rScale), Math.round(9 * rScale), 16, -scene.time * 6.0, cols, 2, 2);
      if (isCharge) {
        const bw = Math.round(12 + s3.progress * 18);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(ax - Math.floor(bw / 2), 26, bw, ay - 26);
        ctx.fillStyle = cols[1];
        ctx.fillRect(ax - 2, 26, 4, ay - 26);
        for (let k = 0; k < 14; k++) {
          const ang = (k / 14) * Math.PI * 2 + s3.progress * 5.0;
          const dist = (1 - s3.progress) * 58 + 8;
          ctx.fillStyle = k % 2 === 0 ? cols[0] : cols[1];
          ctx.fillRect(Math.round(ax + Math.cos(ang) * dist), Math.round(ay - 24 + Math.sin(ang) * dist * 0.65), 3, 3);
        }
      }
    }
  }

  // Sleek Skill 3 Cut-In Strip during s3_charge (Slides smoothly with actor portrait & bold skill title!)
  function drawS3CutIn(ctx, s3) {
    if (s3.stage !== 's3_charge' || !s3.actor) return;
    const cols = ELEM_FX_COLORS[s3.elem] || ELEM_FX_COLORS.fire;
    const u = s3.progress;
    const slide = u < 0.22 ? (1 - Math.pow(1 - u / 0.22, 3)) : (u > 0.84 ? Math.max(0, (1 - u) / 0.16) : 1);
    const bandH = 40;
    const bandY = Math.round(stageH * 0.34);
    const offsetX = Math.round((1 - slide) * (s3.side === 'ally' ? 140 : -140));

    ctx.save();
    ctx.translate(offsetX, 0);
    // Dark bordered elemental banner strip
    ctx.fillStyle = 'rgba(8, 12, 24, 0.92)';
    ctx.fillRect(0, bandY, STAGE_W, bandH);
    ctx.fillStyle = cols[2];
    ctx.fillRect(0, bandY + 3, STAGE_W, bandH - 6);
    ctx.fillStyle = 'rgba(10, 14, 28, 0.68)';
    ctx.fillRect(0, bandY + 6, STAGE_W, bandH - 12);
    // Gold & elemental edge trim lines
    ctx.fillStyle = '#ffe878';
    ctx.fillRect(0, bandY, STAGE_W, 2);
    ctx.fillRect(0, bandY + bandH - 2, STAGE_W, 2);
    ctx.fillStyle = cols[0];
    ctx.fillRect(0, bandY + 2, STAGE_W, 1);
    ctx.fillRect(0, bandY + bandH - 3, STAGE_W, 1);

    // Enlarged pixel portrait bust of the Skill 3 caster inside cut-in frame!
    const actor = s3.actor;
    const pBoxX = s3.side === 'ally' ? 24 : STAGE_W - 76;
    const pBoxY = bandY + 3;
    const pBoxW = 52;
    const pBoxH = bandH - 6;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(pBoxX - 1, pBoxY - 1, pBoxW + 2, pBoxH + 2);
    ctx.fillStyle = s3.side === 'ally' ? '#163052' : '#4a1828';
    ctx.fillRect(pBoxX, pBoxY, pBoxW, pBoxH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(pBoxX, pBoxY, pBoxW, pBoxH);
    ctx.clip();
    const useChar = actor.side === 'ally' || actor.useCharAtlas;
    const aImg = useChar ? imgs.chars : imgs.enemies;
    const spMeta = useChar
      ? (G.ATLAS_META && G.ATLAS_META.chars.sprites[actor.sprite])
      : (G.ATLAS_META && G.ATLAS_META.enemies.sprites[actor.sprite]);
    if (aImg && spMeta && spMeta.anims) {
      const arr = spMeta.anims.skill3 || spMeta.anims.attack || spMeta.anims.idle;
      const fr = arr[Math.min(arr.length - 1, 1)];
      if (fr[2] <= 72 && fr[3] <= 72) {
        const cropW = Math.min(fr[2], 38);
        const cropH = Math.min(fr[3], 28);
        const sx = fr[0] + Math.floor((fr[2] - cropW) * 0.5);
        const sy = fr[1] + Math.max(0, Math.floor(fr[3] * 0.06));
        ctx.drawImage(aImg, sx, sy, cropW, cropH, pBoxX + Math.floor((pBoxW - cropW * 1.3) * 0.5), pBoxY, Math.round(cropW * 1.3), Math.round(cropH * 1.3));
      } else {
        const cropW = Math.round(fr[2] * 0.72);
        const cropH = Math.round(fr[3] * 0.62);
        const sc = Math.min(pBoxW / cropW, pBoxH / cropH);
        const dw = Math.round(cropW * sc);
        const dh = Math.round(cropH * sc);
        ctx.drawImage(aImg, fr[0] + Math.floor((fr[2] - cropW) * 0.5), fr[1] + Math.floor(fr[3] * 0.08), cropW, cropH, pBoxX + Math.floor((pBoxW - dw) * 0.5), pBoxY + Math.floor((pBoxH - dh) * 0.5), dw, dh);
      }
    }
    ctx.restore();
    ctx.strokeStyle = '#ffe878';
    ctx.lineWidth = 1;
    ctx.strokeRect(pBoxX + 0.5, pBoxY + 0.5, pBoxW - 1, pBoxH - 1);

    const textX = s3.side === 'ally' ? 88 : STAGE_W - 88;
    const align = s3.side === 'ally' ? 'left' : 'right';
    drawSystemText(ctx, '【必殺】' + actor.name, textX, bandY + 12, 10, '#ffe888', '#090d16', align);
    drawSystemText(ctx, s3.skillName, textX, bandY + 27, 14, '#ffffff', '#090d16', align);
    ctx.restore();
  }

  function renderCamp(dt) {
    // Party marches left -> scenery glides naturally left -> right!
    scene.scrollX += dt * 16;
    drawBackground();
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    const party = G.State ? G.State.getActiveParty(false) : ['rev', 'aegis7', 'zephyra', 'sera'];
    const slots = getAllySlots(4);
    const fIdx = Math.floor(scene.time * 5.5) % 4;
    const list = [];
    for (let i = 0; i < party.length && i < 4; i++) {
      const ch = G.CHAR_MAP[party[i]];
      if (!ch) continue;
      list.push({ ch: ch, slot: slots[i] });
    }
    list.sort(function (a, b) { return a.slot.y - b.slot.y; });
    for (let i = 0; i < list.length; i++) {
      drawCharSprite(fgCtx, list[i].ch.sprite, 'move', (fIdx + i) % 4, list[i].slot.x, list[i].slot.y, false);
    }
  }

  function renderPreview(dt) {
    // Preview character/enemy stands still on scenic background (scroll only when char plays 'move' cycle!)
    const cycle = Math.floor(scene.time / 1.4) % 4;
    if (scene.mode === 'preview_char' && cycle === 1) {
      scene.scrollX += dt * 20;
    }
    drawBackground();
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    const m = getLayoutMetrics();
    const centerY = Math.round(m.gTop + m.gSpan * 0.48);
    const fIdx = Math.floor(scene.time * 6) % 4;
    // Shift character slightly left when rich detail card overlays right side on Party/Equip screens!
    const previewX = 112;
    if (scene.mode === 'preview_char') {
      const ch = G.CHAR_MAP[scene.previewId] || G.CHARACTERS[0];
      const anim = cycle === 0 ? 'idle' : cycle === 1 ? 'move' : cycle === 2 ? 'attack' : 'skill3';
      drawCharSprite(fgCtx, ch.sprite, anim, fIdx, previewX, centerY + 12, false);
    } else {
      const en = G.ENEMY_MAP[scene.previewId] || G.ENEMIES[0];
      const anim = (Math.floor(scene.time / 2.2) % 2 === 0) ? 'idle' : 'attack';
      const spMeta = G.ATLAS_META && G.ATLAS_META.enemies.sprites[en.sprite];
      const fLen = spMeta && spMeta.anims[anim] ? spMeta.anims[anim].length : 4;
      const eFps = fLen >= 8 ? 12 : 6;
      const eIdx = Math.floor(scene.time * eFps) % fLen;
      drawEnemySprite(fgCtx, en.sprite, anim, eIdx, previewX + 10, centerY + 18);
    }
  }

  function drawMagicRing(ctx, cx, cy, rx, ry, dots, rot, cols, dotW, dotH) {
    for (let i = 0; i < dots; i++) {
      const ang = (i / dots) * Math.PI * 2 + rot;
      const px = Math.round(cx + Math.cos(ang) * rx);
      const py = Math.round(cy + Math.sin(ang) * ry);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(px - Math.floor(dotW / 2), py - Math.floor(dotH / 2), dotW, dotH);
    }
  }

  function renderSummon(dt) {
    const sm = scene.summon;
    // Dedicated Static Summon Sanctuary Background — ZERO horizontal scroll!
    scene.scrollX = 0;
    drawBackground('bg_summon_gate');
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    const m = getLayoutMetrics();
    const bgMeta = G.ATLAS_META && G.ATLAS_META.bg;
    const dstHorizon = Math.min((bgMeta && bgMeta.horizonY) || 196, m.horizonY);
    const cx = 192;
    // Align summon pillar & magic rings directly onto the circular sanctuary altar center!
    const cy = Math.min(stageH - 36, Math.max(m.gTop + 56, dstHorizon + 104));

    // Idle Gate State (before pulling)
    if (!sm.active || sm.results.length === 0) {
      const cols = RARITY_BEAM.LR;
      drawMagicRing(fgCtx, cx, cy, 86, 26, 32, scene.time * 0.9, cols, 3, 2);
      drawMagicRing(fgCtx, cx, cy, 52, 16, 18, -scene.time * 1.4, cols, 2, 2);
      // Gentle pulsing energy spire
      const w = 16 + Math.round(Math.sin(scene.time * 3.5) * 3);
      fgCtx.fillStyle = 'rgba(40, 150, 210, 0.45)';
      fgCtx.fillRect(cx - Math.floor(w / 2), 34, w, cy - 34);
      fgCtx.fillStyle = '#9cf8ff';
      fgCtx.fillRect(cx - 2, 34, 4, cy - 34);
      for (let i = 0; i < 16; i++) {
        const mx = cx - 54 + ((i * 29) % 108);
        const my = cy - (((scene.time * 32 + i * 23) % Math.max(80, cy - 38)));
        fgCtx.fillStyle = cols[i % cols.length];
        fgCtx.fillRect(Math.round(mx), Math.round(my), 2, 3);
      }
      return;
    }

    // Advance active multi-phase summon cinema
    if (!sm.done) sm.timer += dt;
    if (sm.burstVfx) {
      sm.burstVfx.t += dt;
      sm.burstVfx.progress = Math.min(1, sm.burstVfx.t / sm.burstVfx.dur);
      if (sm.burstVfx.t >= sm.burstVfx.dur) sm.burstVfx = null;
    }

    // Determine active beam rarity color (escalates step-by-step in Phase 2!)
    let activeRar = sm.topRar;
    if (!sm.done && sm.timer < 0.72) {
      activeRar = sm.ladder[0] || 'R';
    } else if (!sm.done && sm.timer < 1.52) {
      const u = (sm.timer - 0.72) / 0.80;
      const stepIdx = Math.min(sm.ladder.length - 1, Math.floor(u * sm.ladder.length));
      activeRar = sm.ladder[stepIdx] || sm.topRar;
      if (stepIdx !== sm.lastStepIdx) {
        sm.lastStepIdx = stepIdx;
        const isHigh = activeRar === 'SSR' || activeRar === 'UR' || activeRar === 'LR' || activeRar === 'MR';
        G.Audio.playSe(stepIdx === sm.ladder.length - 1 && isHigh ? 'summon_high' : 'summon_step');
      }
    } else if (!sm.done) {
      // Phase 3: Sequential hero spotlight reveals!
      if (sm.revealIdx < 0) {
        sm.revealIdx = 0;
        sm.revealTimer = 0;
      } else {
        const curItem = sm.results[sm.revealIdx];
        const isHigh = curItem && curItem.def && (curItem.def.rarity === 'SSR' || curItem.def.rarity === 'UR' || curItem.def.rarity === 'LR' || curItem.def.rarity === 'MR');
        const holdDur = sm.results.length === 1 ? 1.1 : (isHigh ? 0.82 : 0.46);
        sm.revealTimer += dt;
        if (sm.revealTimer >= holdDur) {
          sm.revealTimer = 0;
          if (sm.revealIdx + 1 < sm.results.length) {
            sm.revealIdx++;
          } else {
            sm.done = true;
          }
        }
      }
      if (sm.revealIdx >= 0 && sm.revealIdx < sm.results.length && sm.revealIdx !== sm.lastRevealedIdx) {
        sm.lastRevealedIdx = sm.revealIdx;
        const item = sm.results[sm.revealIdx];
        const ch = item && G.CHAR_MAP[item.charId];
        const r = ch ? ch.rarity : 'R';
        const isHigh = r === 'SSR' || r === 'UR' || r === 'LR' || r === 'MR';
        G.Audio.playSe(isHigh ? 'summon_high' : 'summon');
        if (ch && ch.skills && ch.skills[2] && ch.skills[2].vfx) {
          sm.burstVfx = { key: ch.skills[2].vfx, x: cx, y: cy - 30, t: 0, dur: 0.72, progress: 0, isS3: true, elem: ch.element, scope: 'single' };
        }
      }
      const spot = sm.results[Math.max(0, Math.min(sm.results.length - 1, sm.revealIdx))];
      if (spot && spot.def) activeRar = spot.def.rarity;
    }

    const cols = RARITY_BEAM[activeRar] || RARITY_BEAM.SSR;

    // 1. Triple Counter-Rotating Pixel Gate Rings
    const speedMul = !sm.done && sm.timer < 1.52 ? 3.2 : 1.4;
    drawMagicRing(fgCtx, cx, cy, 102, 30, 36, scene.time * 1.1 * speedMul, cols, 3, 2);
    drawMagicRing(fgCtx, cx, cy, 68, 21, 24, -scene.time * 1.7 * speedMul, cols, 3, 2);
    drawMagicRing(fgCtx, cx, cy, 36, 11, 14, scene.time * 2.4 * speedMul, cols, 2, 2);

    // 2. Phase-specific Light Pillar & Star Particles (STRICTLY NO full-screen flash!)
    if (!sm.done && sm.timer < 0.72) {
      // Phase 1: Spiral Converging Particles into Center Core!
      const u = sm.timer / 0.72;
      const coreR = Math.round(6 + u * 16);
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + u * 5.2;
        const dist = (1 - u) * (110 + (i % 4) * 18);
        const px = Math.round(cx + Math.cos(ang) * dist);
        const py = Math.round(cy - 34 + Math.sin(ang) * dist * 0.55);
        fgCtx.fillStyle = cols[i % cols.length];
        fgCtx.fillRect(px, py, 3, 3);
      }
      fgCtx.fillStyle = cols[0];
      fgCtx.fillRect(cx - coreR, cy - 34 - coreR, coreR * 2, coreR * 2);
      fgCtx.fillStyle = cols[2];
      fgCtx.fillRect(cx - Math.floor(coreR / 2), cy - 34 - Math.floor(coreR / 2), coreR, coreR);
    } else if (!sm.done && sm.timer < 1.52) {
      // Phase 2: Escalating Pillar Width + Radiant Ring Waves
      const u = (sm.timer - 0.72) / 0.80;
      const beamW = Math.round(24 + u * 44);
      fgCtx.fillStyle = cols[0];
      fgCtx.fillRect(cx - Math.floor(beamW / 2), 26, beamW, cy - 26);
      fgCtx.fillStyle = cols[1];
      fgCtx.fillRect(cx - Math.floor(beamW / 3), 26, Math.floor(beamW * 2 / 3), cy - 26);
      fgCtx.fillStyle = cols[2];
      fgCtx.fillRect(cx - 4, 26, 8, cy - 26);

      // Expanding ring shockwaves around beam
      const ringR = Math.round(((u * 3) % 1) * 95);
      drawMagicRing(fgCtx, cx, cy - 28, ringR, Math.round(ringR * 0.34), 24, u * 4, cols, 3, 2);
      for (let i = 0; i < 24; i++) {
        const mx = cx - 64 + ((i * 29) % 128);
        const my = cy - (((scene.time * 120 + i * 21) % Math.max(80, cy - 30)));
        fgCtx.fillStyle = cols[i % cols.length];
        fgCtx.fillRect(Math.round(mx), Math.round(my), 2, 5);
      }
    } else if (!sm.done) {
      // Phase 3: Individual Hero Spotlight Arrival + Unique Skill 3 VFX!
      const beamW = 38;
      fgCtx.fillStyle = cols[0];
      fgCtx.fillRect(cx - Math.floor(beamW / 2), 28, beamW, cy - 28);
      fgCtx.fillStyle = cols[1];
      fgCtx.fillRect(cx - Math.floor(beamW / 4), 28, Math.floor(beamW / 2), cy - 28);
      fgCtx.fillStyle = cols[2];
      fgCtx.fillRect(cx - 2, 28, 4, cy - 28);

      if (sm.burstVfx) drawVfxItem(fgCtx, sm.burstVfx);

      const item = sm.results[Math.max(0, Math.min(sm.results.length - 1, sm.revealIdx))];
      const ch = item && G.CHAR_MAP[item.charId];
      if (ch) {
        const dropOff = Math.round(Math.max(0, 1 - sm.revealTimer * 6) * 28);
        const fIdx = Math.floor(scene.time * 7) % 4;
        drawCharSprite(fgCtx, ch.sprite, 'skill3', fIdx, cx, cy - 2 - dropOff, false);
        // Rarity badge & Name right below character
        drawBattleBoldText(fgCtx, ch.rarity, cx, cy - 78, ch.rarity === 'MR' || ch.rarity === 'LR' ? 'brk' : ch.rarity === 'SSR' || ch.rarity === 'UR' ? 'crit' : 'dmg', 1);
      }
    } else {
      // Phase 4 (Complete): Top 5 Showcase Formation (sorted highest rarity in center!)
      const beamW = 30;
      fgCtx.fillStyle = cols[0];
      fgCtx.fillRect(cx - Math.floor(beamW / 2), 28, beamW, cy - 28);
      fgCtx.fillStyle = cols[1];
      fgCtx.fillRect(cx - Math.floor(beamW / 4), 28, Math.floor(beamW / 2), cy - 28);
      fgCtx.fillStyle = cols[2];
      fgCtx.fillRect(cx - 2, 28, 4, cy - 28);

      for (let i = 0; i < 16; i++) {
        const mx = cx - 72 + ((i * 27) % 144);
        const my = cy - (((scene.time * 42 + i * 25) % Math.max(80, cy - 36)));
        fgCtx.fillStyle = cols[i % cols.length];
        fgCtx.fillRect(Math.round(mx), Math.round(my), 2, 3);
      }

      const ranked = sm.results.slice().sort(function (a, b) {
        const oa = G.CONST.RARITY_MAP[a.def.rarity] ? G.CONST.RARITY_MAP[a.def.rarity].order : 9;
        const ob = G.CONST.RARITY_MAP[b.def.rarity] ? G.CONST.RARITY_MAP[b.def.rarity].order : 9;
        return oa - ob;
      });
      const show = ranked.slice(0, 5);
      // Arrange highest rarity in the center!
      const orderPos = show.length === 1 ? [192]
        : show.length === 2 ? [150, 234]
        : show.length === 3 ? [192, 114, 270]
        : show.length === 4 ? [158, 226, 92, 292]
        : [192, 126, 258, 66, 318];
      const fIdx = Math.floor(scene.time * 6) % 4;
      for (let i = show.length - 1; i >= 0; i--) {
        const ch = G.CHAR_MAP[show[i].charId];
        if (!ch) continue;
        const sx = orderPos[i];
        const sy = cy - 2 + (i === 0 ? 12 : (i <= 2 ? 2 : -10));
        drawCharSprite(fgCtx, ch.sprite, i === 0 ? 'skill3' : 'idle', (fIdx + i) % 4, sx, sy, false);
      }
    }
  }

  function renderBattle(dt) {
    const b = G.Battle && G.Battle.getView();
    if (!b) { renderCamp(dt); return; }

    // STRICTLY scroll ONLY during wave movement (wave_scroll)! During active combat, units aren't traveling so scroll = 0!
    if (b.phase === 'wave_scroll') {
      scene.scrollX += dt * 132;
    }
    drawBackground();
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    // Dramatic Skill 3 Stage Dimming, Speed Lines & Actor Charge Aura!
    if (b.vfxEnabled && b.s3Showcase) {
      drawS3Backdrop(fgCtx, b.s3Showcase);
    }

    const drawList = [];
    for (let i = 0; i < b.allies.length; i++) if (b.allies[i].alive) drawList.push(b.allies[i]);
    for (let i = 0; i < b.enemies.length; i++) if (b.enemies[i].alive) drawList.push(b.enemies[i]);
    drawList.sort(function (a, bUnit) { return a.y - bUnit.y; });

    const idleTick = Math.floor(scene.time * 6);
    const smoothBossTick = Math.floor(scene.time * 12);
    for (let i = 0; i < drawList.length; i++) {
      const u = drawList[i];
      let spH = 56;
      if (u.side === 'ally') {
        const fIdx = u.anim === 'idle' || u.anim === 'move' ? (idleTick + i) % 4 : u.animFrame;
        spH = drawCharSprite(fgCtx, u.sprite, u.anim, fIdx, u.x, u.y, false);
      } else if (u.useCharAtlas) {
        const fIdx = u.anim === 'idle' || u.anim === 'move' ? (idleTick + i) % 4 : u.animFrame;
        spH = drawCharSprite(fgCtx, u.sprite, u.anim, fIdx, u.x, u.y, true);
      } else {
        const eAnim = u.anim === 'skill3' ? 'attack' : u.anim;
        const spMeta = G.ATLAS_META && G.ATLAS_META.enemies.sprites[u.sprite];
        const fLen = spMeta && spMeta.anims[eAnim] ? spMeta.anims[eAnim].length : 4;
        const fIdx = (eAnim === 'idle' || eAnim === 'move')
          ? ((fLen >= 8 ? smoothBossTick : idleTick) + i * 2) % fLen
          : Math.min(fLen - 1, u.animFrame);
        spH = drawEnemySprite(fgCtx, u.sprite, eAnim, fIdx, u.x, u.y);
      }

      if (b.actingUid === u.uid) {
        drawTurnCursor(fgCtx, u.x, u.y - spH + 4, u.side === 'ally');
      }

      const barW = u.isBoss ? 56 : 30;
      const barY = u.y + 4;
      drawMiniBar(
        fgCtx, u.x, barY, barW,
        u.dispHp / Math.max(1, u.maxHp),
        u.side === 'ally' ? '#34d682' : '#e83e54',
        u.delayHp / Math.max(1, u.maxHp)
      );
      if (u.side === 'enemy' && u.breakMax > 0) {
        drawMiniBar(fgCtx, u.x, barY + 5, barW, u.dispBreak / u.breakMax, u.broken > 0 ? '#64f4ff' : '#f4c038');
      }
    }

    if (b.vfxEnabled) {
      for (let i = 0; i < b.vfxList.length; i++) drawVfxItem(fgCtx, b.vfxList[i]);
      if (b.s3Showcase && b.s3Showcase.stage === 's3_charge') {
        drawS3CutIn(fgCtx, b.s3Showcase);
      }
    }

    // High-Visibility Bold Battle Damage / Heal / CRIT / WEAK / BREAK Popups
    for (let i = 0; i < b.popups.length; i++) {
      drawBattlePopup(fgCtx, b.popups[i]);
    }

    // Pixel Sprite Portrait Turn Order Strip along bottom edge
    drawTurnOrderBar(fgCtx, b);
  }

  function renderFrame(dt) {
    scene.time += dt;
    if (scene.mode === 'battle') {
      renderBattle(dt);
    } else if (scene.mode === 'preview_char' || scene.mode === 'preview_enemy') {
      renderPreview(dt);
    } else if (scene.mode === 'summon') {
      renderSummon(dt);
    } else {
      renderCamp(dt);
    }
  }

  G.Renderer = {
    STAGE_W,
    getStageH: function () { return stageH; },
    getAllySlots,
    getEnemySlots,
    getFieldCenter,
    syncCanvasResolution,
    init,
    setMode,
    setBgByTheme,
    startSummonSequence,
    skipSummonSequence,
    getSummonState,
    renderFrame
  };
})(window.G = window.G || {});
