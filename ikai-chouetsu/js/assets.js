/* ============================================================================
   assets.js — Preloader & Pixel-Perfect Sprite / Icon Helpers
   - Loads all 48 in-game PNGs created via Asset Studio v2.6 (works on file:// & https://)
   - Provides ZERO-emoji pixel icon DOM nodes & mini sprite preview canvases
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const MANIFEST = {
    // Icon sheets (16x16 horizontal tiles)
    attr_race:  './assets/icons_attr_race.png',
    class_slot: './assets/icons_class_slot.png',
    status:     './assets/icons_status.png',
    ui:         './assets/icons_ui.png',
    // UI sprites also used on Canvas
    ui_banner:      './assets/ui_banner.png',
    ui_gauge_frame: './assets/ui_gauge_frame.png',
    // Characters (10)
    char_suzune: './assets/char_suzune.png',
    char_lina:   './assets/char_lina.png',
    char_garou:  './assets/char_garou.png',
    char_baldo:  './assets/char_baldo.png',
    char_enji:   './assets/char_enji.png',
    char_marin:  './assets/char_marin.png',
    char_fio:    './assets/char_fio.png',
    char_claire: './assets/char_claire.png',
    char_nero:   './assets/char_nero.png',
    char_milly:  './assets/char_milly.png',
    // Slimes (6) & Boss (1)
    slime_fire:  './assets/slime_fire.png',
    slime_water: './assets/slime_water.png',
    slime_wind:  './assets/slime_wind.png',
    slime_light: './assets/slime_light.png',
    slime_dark:  './assets/slime_dark.png',
    slime_none:  './assets/slime_none.png',
    boss_slime:  './assets/boss_slime.png',
    // 6-Area 4-layer seamless backgrounds
    bg_area1: './assets/bg_area1.png',
    bg_area2: './assets/bg_area2.png',
    bg_area3: './assets/bg_area3.png',
    bg_area4: './assets/bg_area4.png',
    bg_area5: './assets/bg_area5.png',
    bg_area6: './assets/bg_area6.png',
    // Skill-3 dedicated VFX sheets (10)
    vfx_suzune: './assets/vfx_suzune.png',
    vfx_lina:   './assets/vfx_lina.png',
    vfx_garou:  './assets/vfx_garou.png',
    vfx_baldo:  './assets/vfx_baldo.png',
    vfx_enji:   './assets/vfx_enji.png',
    vfx_marin:  './assets/vfx_marin.png',
    vfx_fio:    './assets/vfx_fio.png',
    vfx_claire: './assets/vfx_claire.png',
    vfx_nero:   './assets/vfx_nero.png',
    vfx_milly:  './assets/vfx_milly.png',
  };

  const ICON_URLS = {
    attr_race:  './assets/icons_attr_race.png',
    class_slot: './assets/icons_class_slot.png',
    status:     './assets/icons_status.png',
    ui:         './assets/icons_ui.png',
  };

  const images = Object.create(null);
  let ready = false;

  function loadAll() {
    const keys = Object.keys(MANIFEST);
    let done = 0;
    return new Promise((resolve) => {
      if (keys.length === 0) { ready = true; resolve({ loaded: 0, failed: 0 }); return; }
      let failed = 0;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          images[k] = img;
          done++;
          if (done >= keys.length) { ready = true; resolve({ loaded: done - failed, failed }); }
        };
        img.onerror = () => {
          failed++;
          done++;
          if (done >= keys.length) { ready = true; resolve({ loaded: done - failed, failed }); }
        };
        img.src = MANIFEST[k];
      }
    });
  }

  function get(key) {
    return images[key] || null;
  }

  function isReady() {
    return ready;
  }

  // Create crisp DOM pixel icon from 16x16 sprite sheet (ZERO emoji!)
  function makeIcon(sheetKey, idx, sizePx) {
    const sz = sizePx || 16;
    const span = document.createElement('span');
    span.className = 'px-ico';
    span.setAttribute('aria-hidden', 'true');
    const url = ICON_URLS[sheetKey];
    if (url) {
      span.style.width = `${sz}px`;
      span.style.height = `${sz}px`;
      span.style.backgroundImage = `url("${url}")`;
      span.style.backgroundSize = `auto ${sz}px`;
      span.style.backgroundPosition = `${-idx * sz}px 0px`;
    }
    return span;
  }

  function drawIconCanvas(ctx, sheetKey, idx, dx, dy, sz) {
    const img = images[sheetKey];
    if (!img) return;
    ctx.drawImage(img, idx * 16, 0, 16, 16, dx | 0, dy | 0, sz | 0, sz | 0);
  }

  // Create crisp static sprite thumbnail canvas for list rows / party slots
  function makeThumb(spriteKey, fw, fh, boxW, boxH, frameIdx) {
    const wrap = document.createElement('div');
    wrap.className = 'thumb-box';
    if (boxW) { wrap.style.width = `${boxW}px`; wrap.style.flexBasis = `${boxW}px`; }
    if (boxH) wrap.style.height = `${boxH}px`;
    const c = document.createElement('canvas');
    c.className = 'thumb-canvas';
    const w = boxW || 40, h = boxH || 36;
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const img = images[spriteKey];
    if (img) {
      const fi = frameIdx || 0;
      const scale = Math.min(w / fw, h / fh);
      const dw = Math.max(1, Math.floor(fw * scale));
      const dh = Math.max(1, Math.floor(fh * scale));
      const ox = Math.floor((w - dw) / 2);
      const oy = Math.floor(h - dh);
      ctx.drawImage(img, fi * fw, 0, fw, fh, ox, oy, dw, dh);
    }
    wrap.appendChild(c);
    return wrap;
  }

  IKAI.assets = Object.freeze({
    loadAll,
    get,
    isReady,
    makeIcon,
    drawIconCanvas,
    makeThumb,
  });
})();
