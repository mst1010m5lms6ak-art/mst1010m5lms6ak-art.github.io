'use strict';

window.GAME = window.GAME || {};

(function (G) {
  const iconDataCache = {};
  const thumbDataCache = {};

  // Strictly safe DOM helper (ZERO innerHTML / outerHTML!)
  function el(tag, className, text, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === 'style') continue; // Enforce strict CSP: never allow inline style attribute!
        const v = attrs[k];
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  // Preserves scrollTop across updates so selecting items NEVER resets list scroll!
  function renderPreserveScroll(container, buildFn) {
    if (!container) return;
    const prevTop = container.scrollTop;
    clear(container);
    buildFn(container);
    container.scrollTop = prevTop;
  }

  // Draw crisp pixel icon from loaded atlas_ui_icons.png onto a tiny canvas (zero CORS taint on file://!)
  function makeIcon(iconKey, size) {
    const px = size || 16;
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    c.className = 'px-icon';
    const meta = G.ICON_META && G.ICON_META[iconKey];
    const img = G.Renderer && G.Renderer.getAtlas ? G.Renderer.getAtlas('uiIcons') : null;
    if (meta && img && img.complete && img.naturalWidth > 0) {
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, meta.x, meta.y, meta.w, meta.h, 0, 0, px, px);
    } else {
      // Queue lazy paint once atlas finishes loading
      c.dataset.pendingIcon = iconKey;
      c.dataset.pendingSize = String(px);
    }
    return c;
  }

  // Draw crisp pixel unit thumbnail (idle frame 0) onto tiny canvas
  function makeUnitThumb(unitId, size) {
    const px = size || 32;
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    c.className = 'px-icon';
    const uMeta = G.UNITS_META && G.UNITS_META[unitId];
    const clip = uMeta && uMeta.clips && uMeta.clips.idle;
    const img = clip && G.Renderer && G.Renderer.getAtlas ? G.Renderer.getAtlas(clip.atlas) : null;
    if (clip && img && img.complete && img.naturalWidth > 0) {
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const scale = Math.min(px / clip.w, px / clip.h);
      const dw = Math.max(1, Math.floor(clip.w * scale));
      const dh = Math.max(1, Math.floor(clip.h * scale));
      const dx = Math.floor((px - dw) / 2);
      const dy = Math.floor(px - dh);
      ctx.drawImage(img, clip.ox, clip.oy, clip.w, clip.h, dx, dy, dw, dh);
    } else {
      c.dataset.pendingUnit = unitId;
      c.dataset.pendingSize = String(px);
    }
    return c;
  }

  // Repaint any icons/thumbs created before atlases finished decoding
  function flushPendingCanvases() {
    const icons = document.querySelectorAll('canvas[data-pending-icon]');
    for (let i = 0; i < icons.length; i++) {
      const c = icons[i];
      const key = c.dataset.pendingIcon;
      const px = parseInt(c.dataset.pendingSize, 10) || 16;
      const meta = G.ICON_META && G.ICON_META[key];
      const img = G.Renderer && G.Renderer.getAtlas('uiIcons');
      if (meta && img && img.complete && img.naturalWidth > 0) {
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, px, px);
        ctx.drawImage(img, meta.x, meta.y, meta.w, meta.h, 0, 0, px, px);
        delete c.dataset.pendingIcon;
      }
    }
    const thumbs = document.querySelectorAll('canvas[data-pending-unit]');
    for (let i = 0; i < thumbs.length; i++) {
      const c = thumbs[i];
      const id = c.dataset.pendingUnit;
      const px = parseInt(c.dataset.pendingSize, 10) || 32;
      const uMeta = G.UNITS_META && G.UNITS_META[id];
      const clip = uMeta && uMeta.clips && uMeta.clips.idle;
      const img = clip && G.Renderer && G.Renderer.getAtlas(clip.atlas);
      if (clip && img && img.complete && img.naturalWidth > 0) {
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, px, px);
        const scale = Math.min(px / clip.w, px / clip.h);
        const dw = Math.max(1, Math.floor(clip.w * scale));
        const dh = Math.max(1, Math.floor(clip.h * scale));
        const dx = Math.floor((px - dw) / 2);
        const dy = Math.floor(px - dh);
        ctx.drawImage(img, clip.ox, clip.oy, clip.w, clip.h, dx, dy, dw, dh);
        delete c.dataset.pendingUnit;
      }
    }
  }

  function makeRarityBadge(rarity) {
    return el('span', 'rar-badge rar-' + rarity, rarity);
  }

  function makeMeter(pct, fillClass) {
    const track = el('div', 'meter-track');
    const fill = el('div', 'meter-fill ' + fillClass);
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    fill.style.setProperty('--pct', clamped + '%');
    track.appendChild(fill);
    return track;
  }

  function showToast(msg) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    while (layer.children.length >= 2) layer.removeChild(layer.firstChild);
    const item = el('div', 'toast-item', msg);
    layer.appendChild(item);
    setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 1800);
  }

  function showModal(buildFn) {
    const layer = document.getElementById('modal-layer');
    if (!layer) return;
    clear(layer);
    const box = el('div', 'modal-box');
    buildFn(box, closeModal);
    layer.appendChild(box);
    layer.classList.remove('is-hidden');
  }

  function closeModal() {
    const layer = document.getElementById('modal-layer');
    if (!layer) return;
    layer.classList.add('is-hidden');
    clear(layer);
  }

  G.DOM = {
    el,
    clear,
    renderPreserveScroll,
    makeIcon,
    makeUnitThumb,
    flushPendingCanvases,
    makeRarityBadge,
    makeMeter,
    showToast,
    showModal,
    closeModal,
    _cache: { iconDataCache, thumbDataCache }
  };
})(window.GAME);
