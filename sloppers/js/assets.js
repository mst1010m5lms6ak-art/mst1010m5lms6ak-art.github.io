'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  const images = new Map();
  let ready = false;

  // Reusable small offscreen scratch canvas for localized hit tint / pixel dissolve (zero per-frame alloc!)
  let scratchCanvas = null;
  let scratchCtx = null;

  function ensureScratch(w, h) {
    if (!scratchCanvas) {
      scratchCanvas = document.createElement('canvas');
      scratchCtx = scratchCanvas.getContext('2d');
    }
    if (scratchCanvas.width < w) scratchCanvas.width = w;
    if (scratchCanvas.height < h) scratchCanvas.height = h;
    scratchCtx.imageSmoothingEnabled = false;
    return { canvas: scratchCanvas, ctx: scratchCtx };
  }

  function loadImageUrl(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async function loadAll(onProgress) {
    const meta = G.CONFIG.SPRITE_META;
    const urlToKeys = new Map();
    const bind = (key, url) => {
      let arr = urlToKeys.get(url);
      if (!arr) { arr = []; urlToKeys.set(url, arr); }
      arr.push(key);
    };

    for (const [k, v] of Object.entries(meta.sprites)) {
      bind(k, `./assets/sprites/${v.file}`);
    }
    for (const [k, v] of Object.entries(meta.vfx)) {
      bind(k, `./assets/vfx/${v.file}`);
    }
    for (let i = 1; i <= 6; i++) {
      bind(`bg_area${i}`, `./assets/bg/bg_area${i}.png`);
    }
    bind('game_icons', './assets/icons/game_icons.png');

    let done = 0;
    const entries = [...urlToKeys.entries()];
    const total = entries.length;
    await Promise.all(entries.map(([url, keys]) => loadImageUrl(url).then((img) => {
      if (img) {
        for (const k of keys) images.set(k, img);
      }
      done++;
      if (onProgress) onProgress(done, total);
    })));
    ready = true;
    return true;
  }

  function get(key) {
    return images.get(key) || null;
  }

  // Draw a sprite frame cleanly with optional horizontal flip and localized tint overlay
  function drawSpriteFrame(ctx, spriteKey, frameIdx, dx, dy, scale, flipX, tintColor, tintAlpha) {
    const img = images.get(spriteKey);
    const meta = G.CONFIG.SPRITE_META.sprites[spriteKey];
    if (!img || !meta) return;
    const f = ((frameIdx % meta.frames) + meta.frames) % meta.frames;
    const fw = meta.fw;
    const fh = meta.fh;
    const sy = (meta.row || 0) * fh;
    const dw = Math.round(fw * scale);
    const dh = Math.round(fh * scale);

    if (tintAlpha && tintAlpha > 0.02 && tintColor) {
      const sc = ensureScratch(fw, fh);
      sc.ctx.clearRect(0, 0, fw, fh);
      sc.ctx.globalCompositeOperation = 'source-over';
      sc.ctx.drawImage(img, f * fw, sy, fw, fh, 0, 0, fw, fh);
      sc.ctx.globalCompositeOperation = 'source-atop';
      sc.ctx.fillStyle = tintColor;
      sc.ctx.globalAlpha = Math.min(0.85, tintAlpha);
      sc.ctx.fillRect(0, 0, fw, fh);
      sc.ctx.globalAlpha = 1;
      sc.ctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.translate(Math.round(dx), Math.round(dy));
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(sc.canvas, 0, 0, fw, fh, Math.round(-dw / 2), Math.round(-dh), dw, dh);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(Math.round(dx), Math.round(dy));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, f * fw, sy, fw, fh, Math.round(-dw / 2), Math.round(-dh), dw, dh);
    ctx.restore();
  }

  // Bayer 4x4 ordered pixel-dissolve KO (NO death sprites needed, zero screen flash!)
  const BAYER_4X4 = [
     0,  8,  2, 10,
    12,  4, 14,  6,
     3, 11,  1,  9,
    15,  7, 13,  5
  ];

  function drawDissolveFrame(ctx, spriteKey, frameIdx, dx, dy, scale, flipX, progress) {
    const img = images.get(spriteKey);
    const meta = G.CONFIG.SPRITE_META.sprites[spriteKey];
    if (!img || !meta || progress >= 1) return;
    const fw = meta.fw;
    const fh = meta.fh;
    const sy = (meta.row || 0) * fh;
    const sc = ensureScratch(fw, fh);
    sc.ctx.clearRect(0, 0, fw, fh);
    sc.ctx.globalCompositeOperation = 'source-over';
    sc.ctx.drawImage(img, frameIdx * fw, sy, fw, fh, 0, 0, fw, fh);

    // Clear 2x2 pixel cells according to Bayer threshold
    const thresh = progress * 16;
    sc.ctx.globalCompositeOperation = 'destination-out';
    sc.ctx.fillStyle = '#000';
    for (let y = 0; y < fh; y += 2) {
      const by = (y >> 1) & 3;
      for (let x = 0; x < fw; x += 2) {
        const bx = (x >> 1) & 3;
        if (BAYER_4X4[by * 4 + bx] < thresh) {
          sc.ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    sc.ctx.globalCompositeOperation = 'source-over';

    const dw = Math.round(fw * scale);
    const dh = Math.round(fh * scale);
    ctx.save();
    ctx.translate(Math.round(dx), Math.round(dy));
    if (flipX) ctx.scale(-1, 1);
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.65);
    ctx.drawImage(sc.canvas, 0, 0, fw, fh, Math.round(-dw / 2), Math.round(-dh), dw, dh);
    ctx.restore();
  }

  function drawVfxFrame(ctx, vfxKey, frameIdx, cx, cy, scale) {
    const img = images.get(vfxKey);
    const meta = G.CONFIG.SPRITE_META.vfx[vfxKey];
    if (!img || !meta) return;
    const f = Math.max(0, Math.min(meta.frames - 1, Math.floor(frameIdx)));
    const sy = (meta.row || 0) * meta.fh;
    const dw = Math.round(meta.fw * scale);
    const dh = Math.round(meta.fh * scale);
    ctx.drawImage(img, f * meta.fw, sy, meta.fw, meta.fh, Math.round(cx - dw / 2), Math.round(cy - dh / 2), dw, dh);
  }

  G.ASSETS = Object.freeze({
    loadAll,
    get,
    isReady: () => ready,
    drawSpriteFrame,
    drawDissolveFrame,
    drawVfxFrame
  });
})(window.SLOPPERS);
