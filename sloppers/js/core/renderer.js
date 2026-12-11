(function (G) {
  'use strict';

  const STAGE_W = 384;
  let stageH = 384;
  const BG_TILE_H = 224;
  const HORIZON_Y = 104;

  let frameEl = null;
  let bgCanvas = null;
  let fgCanvas = null;
  let bgCtx = null;
  let fgCtx = null;
  const imgs = Object.create(null);
  let loadedCount = 0;
  let totalImgs = 0;
  let glyphMap = null;

  const BG_EXT = {
    bg_academy: { skyTop: '#1b4d96', skyBot: '#2462b8', star: null,      cloud: '#eaf6ff', bodyEnd: 206, floorA: '#d4cbb5', floorB: '#c8bea6', speck: '#e4dcc8' },
    bg_cyber:   { skyTop: '#050a14', skyBot: '#08101e', star: '#5ce8ff', cloud: null,      bodyEnd: 210, floorA: '#101826', floorB: '#0c121e', speck: '#1d324c' },
    bg_frost:   { skyTop: '#091c34', skyBot: '#0e2848', star: '#dcf8ff', cloud: '#b6e2f8', bodyEnd: 216, floorA: '#b8d8ee', floorB: '#9ec4e0', speck: '#e4f6ff' },
    bg_dock:    { skyTop: '#080e18', skyBot: '#0d1624', star: null,      cloud: '#1d3048', bodyEnd: 216, floorA: '#232e3c', floorB: '#1b2430', speck: '#36465a' },
    bg_orbital: { skyTop: '#02040a', skyBot: '#040712', star: '#c8f0ff', cloud: null,      bodyEnd: 216, floorA: '#182438', floorB: '#121b2c', speck: '#2a3e5e' },
    bg_temple:  { skyTop: '#172750', skyBot: '#22386c', star: '#ffe894', cloud: null,      bodyEnd: 208, floorA: '#dcd2c0', floorB: '#d2c7b3', speck: '#ebe2d0' },
    bg_arena:   { skyTop: '#1c4d94', skyBot: '#2662b4', star: null,      cloud: '#eaf6ff', bodyEnd: 216, floorA: '#c69e6c', floorB: '#b88e5c', speck: '#dab482' },
    bg_raid_wb: { skyTop: '#0e0812', skyBot: '#160d1c', star: '#ff8a38', cloud: null,      bodyEnd: 216, floorA: '#221822', floorB: '#1a111a', speck: '#3a2224' }
  };

  const RARITY_BEAM = {
    MR:  ['#ff58a8', '#ffe878', '#58f0ff'],
    LR:  ['#1e9eb8', '#78f4ff', '#e4ffff'],
    UR:  ['#b8243c', '#ff6478', '#ffd2d8'],
    SSR: ['#b87a1c', '#f4c842', '#fff6c4'],
    SR:  ['#1a8858', '#44e498', '#c8ffe4'],
    R:   ['#2460a8', '#52b2ff', '#d8f0ff'],
    N:   ['#485468', '#8c9eb8', '#dce6f4']
  };

  const scene = {
    mode: 'camp',
    bgKey: 'bg_academy',
    scrollX: 0,
    lastBgKey: '',
    lastScrollInt: -999,
    lastStageH: 0,
    time: 0,
    previewId: 'rev',
    summonTimer: 0,
    summonResults: []
  };

  function getLayoutMetrics() {
    const skyPad = Math.max(0, Math.round((stageH - BG_TILE_H) * 0.40));
    const gTop = skyPad + HORIZON_Y + 12;
    const gBot = stageH - 34; // Keeps all feet & HP bars cleanly above bottom Turn Order bar!
    return { skyPad: skyPad, gTop: gTop, gBot: gBot, gSpan: Math.max(92, gBot - gTop) };
  }

  function getAllySlots(count) {
    const m = getLayoutMetrics();
    if (count > 4) {
      // 8-Char World Boss: 2 cleanly staggered depth rows (Front 4 + Back 4, generous separation!)
      const out = [];
      const span = Math.max(120, m.gSpan - 24);
      for (let i = 0; i < 4; i++) {
        const y = Math.round(m.gTop + 12 + span * (i / 3.4));
        out.push({ x: 236 + i * 7, y: y });
      }
      for (let i = 0; i < 4; i++) {
        const y = Math.round(m.gTop + 26 + span * (i / 3.4));
        out.push({ x: 320 + i * 7, y: Math.min(m.gBot - 12, y) });
      }
      return out;
    }
    // 4-Char Formation: generous vertical spacing -> ZERO HP-bar / sprite overlap!
    const y0 = Math.round(m.gTop + 22);
    const y1 = Math.round(m.gTop + 22 + (m.gSpan - 38) * 0.34);
    const y2 = Math.round(m.gTop + 22 + (m.gSpan - 38) * 0.67);
    const y3 = Math.round(m.gBot - 16);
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
    if (count <= 1) return [{ x: 96, y: Math.min(m.gBot - 18, midY + 14) }];
    if (count === 2) {
      return [
        { x: 80, y: Math.round(m.gTop + 34) },
        { x: 112, y: Math.round(m.gBot - 22) }
      ];
    }
    if (count === 3) {
      return [
        { x: 72, y: Math.round(m.gTop + 24) },
        { x: 118, y: Math.round(m.gTop + m.gSpan * 0.52) },
        { x: 76, y: Math.round(m.gBot - 18) }
      ];
    }
    // 4 Enemies (Arena 4v4 / Mob Squad)
    const y0 = Math.round(m.gTop + 22);
    const y1 = Math.round(m.gTop + 22 + (m.gSpan - 38) * 0.34);
    const y2 = Math.round(m.gTop + 22 + (m.gSpan - 38) * 0.67);
    const y3 = Math.round(m.gBot - 16);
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
    // True 1:1 square pixels matching actual #stage-frame aspect ratio!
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
    const f = G.ATLAS_META && G.ATLAS_META.font;
    if (!f || !f.glyphs) return;
    for (let i = 0; i < f.glyphs.length; i++) glyphMap[f.glyphs[i].char] = f.glyphs[i];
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

  function setMode(mode, opts) {
    scene.mode = mode;
    if (opts) {
      if (opts.bgKey) scene.bgKey = opts.bgKey;
      if (opts.previewId) scene.previewId = opts.previewId;
      if (opts.summonResults) {
        scene.summonResults = opts.summonResults;
        scene.summonTimer = 0;
      }
    }
    scene.lastScrollInt = -999;
  }

  function setBgByTheme(themeId) {
    const th = G.CONST.WORLD_THEMES[themeId] || G.CONST.WORLD_THEMES.academy;
    scene.bgKey = th.bg;
    scene.lastScrollInt = -999;
  }

  function drawBackground(forcedBgKey) {
    if (!bgCtx || !imgs.bg || !G.ATLAS_META || !G.ATLAS_META.bg) return;
    const useKey = forcedBgKey || scene.bgKey;
    const scrollInt = Math.floor(scene.scrollX);
    if (scene.lastBgKey === useKey && scene.lastScrollInt === scrollInt && scene.lastStageH === stageH) return;
    scene.lastBgKey = useKey;
    scene.lastScrollInt = scrollInt;
    scene.lastStageH = stageH;

    const rect = G.ATLAS_META.bg.bgs[useKey] || G.ATLAS_META.bg.bgs.bg_academy;
    const ext = BG_EXT[useKey] || BG_EXT.bg_academy;
    const sx = rect[0];
    const sy = rect[1];
    const m = getLayoutMetrics();
    const skyPad = m.skyPad;

    bgCtx.imageSmoothingEnabled = false;

    // 1. Seamless Upper Sky Extension (matches world theme atmosphere, crisp stepped bands!)
    if (skyPad > 0) {
      const bandH = Math.ceil(skyPad / 2);
      bgCtx.fillStyle = ext.skyTop;
      bgCtx.fillRect(0, 0, STAGE_W, bandH);
      bgCtx.fillStyle = ext.skyBot;
      bgCtx.fillRect(0, bandH, STAGE_W, skyPad - bandH + 2);

      // Subtle atmospheric pixel stars or high clouds scrolling gently at 12% speed
      const drift = Math.floor(scene.scrollX * 0.12) % STAGE_W;
      if (ext.star) {
        bgCtx.fillStyle = ext.star;
        for (let i = 0; i < 18; i++) {
          const px = (((i * 47 + 19) - drift) % STAGE_W + STAGE_W) % STAGE_W;
          const py = 10 + ((i * 29) % Math.max(16, skyPad - 12));
          bgCtx.fillRect(px, py, (i % 3 === 0) ? 2 : 1, (i % 3 === 0) ? 2 : 1);
        }
      }
      if (ext.cloud) {
        bgCtx.fillStyle = ext.cloud;
        for (let i = 0; i < 4; i++) {
          const cx = (((i * 104 + 24) - drift) % STAGE_W + STAGE_W) % STAGE_W;
          const cy = Math.max(12, skyPad - 24 - (i % 2) * 18);
          bgCtx.fillRect(cx, cy, 34, 4);
          bgCtx.fillRect(cx + 6, cy - 3, 20, 3);
        }
      }
    }

    // 2. Seamless Panorama Sky (0..HORIZON_Y) scrolling at 25% speed
    const skyOff = ((Math.floor(scene.scrollX * 0.25) % STAGE_W) + STAGE_W) % STAGE_W;
    const skyRem = STAGE_W - skyOff;
    if (skyRem > 0) bgCtx.drawImage(imgs.bg, sx + skyOff, sy, skyRem, HORIZON_Y, 0, skyPad, skyRem, HORIZON_Y);
    if (skyOff > 0) bgCtx.drawImage(imgs.bg, sx, sy, skyOff, HORIZON_Y, skyRem, skyPad, skyOff, HORIZON_Y);

    // 3. Seamless Panorama Ground (HORIZON_Y..ext.bodyEnd — preserves single medallion/road line cleanly!)
    const bodyGndH = (ext.bodyEnd || 224) - HORIZON_Y;
    const gndOff = ((scrollInt % STAGE_W) + STAGE_W) % STAGE_W;
    const gndRem = STAGE_W - gndOff;
    const gndStartY = skyPad + HORIZON_Y;
    if (gndRem > 0) bgCtx.drawImage(imgs.bg, sx + gndOff, sy + HORIZON_Y, gndRem, bodyGndH, 0, gndStartY, gndRem, bodyGndH);
    if (gndOff > 0) bgCtx.drawImage(imgs.bg, sx, sy + HORIZON_Y, gndOff, bodyGndH, gndRem, gndStartY, gndOff, bodyGndH);

    // 4. Seamless Lower Ground Extension down to stageH (Zero repeating medallions, road stripes, or lava arcs!)
    const extStartY = gndStartY + bodyGndH;
    if (extStartY < stageH) {
      const remH = stageH - extStartY;
      const midH = Math.ceil(remH * 0.45);
      bgCtx.fillStyle = ext.floorA;
      bgCtx.fillRect(0, extStartY, STAGE_W, midH);
      bgCtx.fillStyle = ext.floorB;
      bgCtx.fillRect(0, extStartY + midH, STAGE_W, remH - midH);

      // Subtle 1px Bayer blend along the join + scrolling fine ground pebbles/specks (100% seamless!)
      bgCtx.fillStyle = ext.floorA;
      for (let x = 0; x < STAGE_W; x += 2) {
        bgCtx.fillRect(x, extStartY + midH, 1, 1);
      }
      bgCtx.fillStyle = ext.speck;
      for (let i = 0; i < 36; i++) {
        const px = (((i * 43 + 17) - gndOff) % STAGE_W + STAGE_W) % STAGE_W;
        const py = extStartY + 4 + ((i * 23) % Math.max(8, remH - 8));
        bgCtx.fillRect(px, py, (i % 4 === 0) ? 4 : 2, 1);
      }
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

  function drawMiniBar(ctx, x, y, w, ratio, fillColor) {
    const rx = Math.round(x - w / 2);
    const ry = Math.round(y);
    const r = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = '#090d16';
    ctx.fillRect(rx - 1, ry - 1, w + 2, 5);
    ctx.fillStyle = '#252f42';
    ctx.fillRect(rx, ry, w, 3);
    const fw = Math.round(w * r);
    if (fw > 0) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(rx, ry, fw, 3);
    }
  }

  function measureBitmapText(text, scale) {
    const sc = scale || 1;
    const s = String(text);
    let totalW = 0;
    for (let i = 0; i < s.length; i++) {
      const g = glyphMap && glyphMap[s[i]];
      totalW += (g ? g.xadvance : 6) * sc;
    }
    return totalW;
  }

  function drawBitmapText(ctx, text, cx, cy, scale) {
    if (!imgs.font || !glyphMap) return 0;
    const sc = scale || 1;
    const s = String(text);
    const totalW = measureBitmapText(s, sc);
    let penX = Math.round(cx - totalW / 2);
    const py = Math.round(cy);
    for (let i = 0; i < s.length; i++) {
      const g = glyphMap[s[i]];
      if (g) {
        ctx.drawImage(
          imgs.font,
          g.x, g.y, g.w, g.h,
          penX + g.xoffset * sc,
          py + g.yoffset * sc,
          g.w * sc,
          g.h * sc
        );
        penX += g.xadvance * sc;
      } else {
        penX += 6 * sc;
      }
    }
    return totalW;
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
    const idx = Math.max(0, Math.min(def.frames.length - 1, Math.floor(item.progress * def.frames.length)));
    const fr = def.frames[idx];
    const dx = Math.round(item.x - fr[2] / 2);
    const dy = Math.round(item.y - fr[3] / 2);
    ctx.drawImage(img, fr[0], fr[1], fr[2], fr[3], dx, dy, fr[2], fr[3]);
  }

  function renderCamp(dt) {
    scene.scrollX += dt * 12;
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
    scene.scrollX += dt * 6;
    drawBackground();
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    const m = getLayoutMetrics();
    const centerY = Math.round(m.gTop + m.gSpan * 0.48);
    const fIdx = Math.floor(scene.time * 6) % 4;
    if (scene.mode === 'preview_char') {
      const ch = G.CHAR_MAP[scene.previewId] || G.CHARACTERS[0];
      const cycle = Math.floor(scene.time / 1.4) % 4;
      const anim = cycle === 0 ? 'idle' : cycle === 1 ? 'move' : cycle === 2 ? 'attack' : 'skill3';
      drawCharSprite(fgCtx, ch.sprite, anim, fIdx, 192, centerY, false);
    } else {
      const en = G.ENEMY_MAP[scene.previewId] || G.ENEMIES[0];
      const anim = (Math.floor(scene.time / 1.5) % 2 === 0) ? 'idle' : 'attack';
      drawEnemySprite(fgCtx, en.sprite, anim, fIdx, 192, centerY + 8);
    }
  }

  function renderSummon(dt) {
    scene.scrollX += dt * 22;
    scene.summonTimer += dt;
    // Always use dramatic cosmic Star Gate backdrop for Summon!
    drawBackground('bg_orbital');
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    const m = getLayoutMetrics();
    const cx = 192;
    const cy = Math.round(m.gTop + m.gSpan * 0.56);
    const phase = scene.summonTimer;
    const res = scene.summonResults || [];

    // Determine highest rarity pulled for starlight beam color!
    let topRar = 'SSR';
    if (res.length > 0) {
      let bestOrd = 99;
      for (let i = 0; i < res.length; i++) {
        const r = res[i].def ? res[i].def.rarity : 'R';
        const ord = G.CONST.RARITY_MAP[r] ? G.CONST.RARITY_MAP[r].order : 6;
        if (ord < bestOrd) { bestOrd = ord; topRar = r; }
      }
    }
    const cols = RARITY_BEAM[topRar] || RARITY_BEAM.SSR;

    // 1. Dual Counter-Rotating Pixel Magic Circle on Ground
    for (let ring = 0; ring < 2; ring++) {
      const rx = ring === 0 ? 78 : 48;
      const ry = ring === 0 ? 26 : 16;
      const dots = ring === 0 ? 28 : 16;
      for (let i = 0; i < dots; i++) {
        const ang = (i / dots) * Math.PI * 2 + phase * (ring === 0 ? 1.5 : -2.2);
        const px = Math.round(cx + Math.cos(ang) * rx);
        const py = Math.round(cy + Math.sin(ang) * ry);
        fgCtx.fillStyle = cols[i % cols.length];
        fgCtx.fillRect(px - 1, py - 1, 3, 2);
      }
    }

    // 2. Vertical Crisp Pixel Starlight Pillar (NO full-screen flash!)
    const beamW = res.length > 0 ? 36 : 22;
    fgCtx.fillStyle = cols[0];
    fgCtx.fillRect(cx - Math.round(beamW / 2), 28, beamW, cy - 28);
    fgCtx.fillStyle = cols[1];
    fgCtx.fillRect(cx - Math.round(beamW / 4), 28, Math.round(beamW / 2), cy - 28);
    fgCtx.fillStyle = cols[2];
    fgCtx.fillRect(cx - 2, 28, 4, cy - 28);

    // Rising pixel star motes
    for (let i = 0; i < 14; i++) {
      const mx = cx - 44 + ((i * 23) % 88);
      const my = cy - (((phase * 48 + i * 27) % Math.max(80, cy - 36)));
      fgCtx.fillStyle = cols[i % cols.length];
      fgCtx.fillRect(Math.round(mx), Math.round(my), 2, 3);
    }

    // 3. Summoned Hero Formation (up to 5 showcased cleanly on the circle!)
    if (res.length > 0 && phase > 0.25) {
      const show = res.slice(0, 5);
      const fIdx = Math.floor(scene.time * 6) % 4;
      for (let i = 0; i < show.length; i++) {
        const ch = G.CHAR_MAP[show[i].charId];
        if (!ch) continue;
        const sx = show.length === 1 ? 192 : Math.round(76 + (232 / Math.max(1, show.length - 1)) * i);
        const sy = cy - 4 + (i % 2 === 0 ? 10 : -8);
        drawCharSprite(fgCtx, ch.sprite, 'skill3', (fIdx + i) % 4, sx, sy, false);
      }
    }
  }

  function renderBattle(dt) {
    const b = G.Battle && G.Battle.getView();
    if (!b) { renderCamp(dt); return; }

    const scrollRate = b.phase === 'wave_scroll' ? 115 : 10;
    scene.scrollX += dt * scrollRate * (b.speedMult || 1);
    drawBackground();
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, STAGE_W, stageH);
    fgCtx.imageSmoothingEnabled = false;

    // Depth-sort all living units by footY
    const drawList = [];
    for (let i = 0; i < b.allies.length; i++) if (b.allies[i].alive) drawList.push(b.allies[i]);
    for (let i = 0; i < b.enemies.length; i++) if (b.enemies[i].alive) drawList.push(b.enemies[i]);
    drawList.sort(function (a, bUnit) { return a.y - bUnit.y; });

    const idleTick = Math.floor(scene.time * 6);
    for (let i = 0; i < drawList.length; i++) {
      const u = drawList[i];
      const fIdx = u.anim === 'idle' || u.anim === 'move' ? (idleTick + i) % 4 : u.animFrame;
      let spH = 56;
      if (u.side === 'ally') {
        spH = drawCharSprite(fgCtx, u.sprite, u.anim, fIdx, u.x, u.y, false);
      } else if (u.useCharAtlas) {
        spH = drawCharSprite(fgCtx, u.sprite, u.anim, fIdx, u.x, u.y, true);
      } else {
        spH = drawEnemySprite(fgCtx, u.sprite, u.anim === 'skill3' ? 'attack' : u.anim, fIdx, u.x, u.y);
      }

      // Active Unit Turn Cursor (▼) right above acting unit!
      if (b.actingUid === u.uid) {
        drawTurnCursor(fgCtx, u.x, u.y - spH + 4, u.side === 'ally');
      }

      // Compact HP bar & BREAK bar firmly below shadow (zero collision with next row!)
      const barW = u.isBoss ? 56 : 30;
      const barY = u.y + 4;
      drawMiniBar(fgCtx, u.x, barY, barW, u.hp / Math.max(1, u.maxHp), u.side === 'ally' ? '#34d682' : '#e83e54');
      if (u.side === 'enemy' && u.breakMax > 0) {
        drawMiniBar(fgCtx, u.x, barY + 5, barW, u.breakVal / u.breakMax, u.broken > 0 ? '#64f4ff' : '#f4c038');
      }
    }

    // Active VFX
    if (b.vfxEnabled) {
      for (let i = 0; i < b.vfxList.length; i++) drawVfxItem(fgCtx, b.vfxList[i]);
    }

    // Crisp Direct Outlined Bitmap Damage / Heal / HIT / BREAK Popups (ZERO clunky black boxes!)
    for (let i = 0; i < b.popups.length; i++) {
      const p = b.popups[i];
      const py = p.y - Math.round(p.t * 24);
      const tw = drawBitmapText(fgCtx, p.text, p.x, py, 1);
      if (p.accent && tw > 0) {
        fgCtx.fillStyle = '#090d16';
        fgCtx.fillRect(Math.round(p.x - tw / 2) - 1, Math.round(py + 12), tw + 2, 3);
        fgCtx.fillStyle = p.accent;
        fgCtx.fillRect(Math.round(p.x - tw / 2), Math.round(py + 12), tw, 2);
      }
    }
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
    renderFrame
  };
})(window.G = window.G || {});
