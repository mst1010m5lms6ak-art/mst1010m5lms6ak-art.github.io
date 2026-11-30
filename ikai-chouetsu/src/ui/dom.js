// XSS-safe DOM helper, Japanese tabular number formatting,
// 3-layer Scroll Position Retention, Slim Slideable Scrollbar Track, Split Overlay & Toast manager.

const scrollMemory = new Map();

export function el(tag, attrs = null, children = null) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') {
        node.className = v;
      } else if (k === 'text') {
        node.textContent = String(v);
      } else if (k === 'dataset' && typeof v === 'object') {
        for (const [dk, dv] of Object.entries(v)) {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        }
      } else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v)) node.style[sk] = sv;
      } else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'disabled' || k === 'checked' || k === 'selected' || k === 'readOnly') {
        node[k] = Boolean(v);
      } else if (k === 'value') {
        node.value = String(v);
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  if (children !== null && children !== undefined) {
    appendChildren(node, children);
  }
  return node;
}

function appendChildren(parent, children) {
  if (Array.isArray(children)) {
    for (const c of children) appendChildren(parent, c);
  } else if (children instanceof Node) {
    parent.appendChild(children);
  } else if (children !== null && children !== undefined && children !== false) {
    parent.appendChild(document.createTextNode(String(children)));
  }
}

export function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function fmtNum(n) {
  const v = Math.round(Number(n) || 0);
  return v.toLocaleString('ja-JP');
}

export function fmtCompact(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 100000000) return `${sign}${(abs / 100000000).toFixed(2)}億`;
  if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(1)}万`;
  return `${sign}${Math.round(abs).toLocaleString('ja-JP')}`;
}

export function saveScrollPos(key, scrollEl) {
  if (key && scrollEl) {
    scrollMemory.set(key, scrollEl.scrollTop);
  }
}

export function resetScrollPos(key) {
  if (key) scrollMemory.set(key, 0);
}

// Create a list-only scroll container with slim, border-safe, directly slideable brass scrollbar
// AND strict scroll position preservation across re-renders!
export function createScrollList(scrollKey, contentNode) {
  const wrap = el('div', { class: 'list-scroll-wrap' });
  const scroller = el('div', { class: 'list-scroll', dataset: { scrollKey: scrollKey || '' } });
  const track = el('div', { class: 'slim-track', ariaHidden: 'true' });
  const thumb = el('div', { class: 'slim-thumb' });
  track.appendChild(thumb);

  if (contentNode) scroller.appendChild(contentNode);
  wrap.appendChild(scroller);
  wrap.appendChild(track);

  function syncThumb() {
    const ch = scroller.clientHeight;
    const sh = scroller.scrollHeight;
    if (sh <= ch + 2 || ch <= 0) {
      track.classList.add('is-disabled');
      return;
    }
    track.classList.remove('is-disabled');
    const trackH = track.clientHeight || ch;
    const thumbH = Math.max(24, Math.round((ch / sh) * trackH));
    const maxScroll = Math.max(1, sh - ch);
    const ratio = Math.max(0, Math.min(1, scroller.scrollTop / maxScroll));
    const topPx = Math.round(ratio * Math.max(0, trackH - thumbH));
    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translate3d(-50%, ${topPx}px, 0)`;
  }

  scroller.addEventListener('scroll', () => {
    if (scrollKey) scrollMemory.set(scrollKey, scroller.scrollTop);
    syncThumb();
  }, { passive: true });

  // Direct finger/mouse slide on the slim brass track (never overlaps borders)
  let dragging = false;
  function jumpToClientY(clientY) {
    const rect = track.getBoundingClientRect();
    const sh = scroller.scrollHeight;
    const ch = scroller.clientHeight;
    if (sh <= ch || rect.height <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    scroller.scrollTop = ratio * (sh - ch);
    if (scrollKey) scrollMemory.set(scrollKey, scroller.scrollTop);
    syncThumb();
  }

  track.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    dragging = true;
    track.classList.add('is-dragging');
    if (track.setPointerCapture) {
      try { track.setPointerCapture(ev.pointerId); } catch {}
    }
    jumpToClientY(ev.clientY);
  });

  track.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    ev.preventDefault();
    jumpToClientY(ev.clientY);
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  // Restore saved scrollTop immediately after insertion into DOM
  const restore = () => {
    const saved = scrollKey ? scrollMemory.get(scrollKey) : 0;
    if (saved && saved > 0) {
      scroller.scrollTop = saved;
    }
    syncThumb();
  };
  requestAnimationFrame(restore);

  return { wrap, scroller, syncThumb, restore };
}

// Horizontal List-Only Scroll Strip with Slim Slideable Bottom Gutter Track & ScrollLeft Retention
export function createHorizontalScrollStrip(scrollKey, items = []) {
  const wrap = el('div', { class: 'hstrip-wrap' });
  const scroller = el('div', { class: 'hstrip-scroll', dataset: { scrollKey: scrollKey || '' } }, items);
  const track = el('div', { class: 'slim-htrack', ariaHidden: 'true' });
  const thumb = el('div', { class: 'slim-hthumb' });
  track.appendChild(thumb);
  wrap.appendChild(scroller);
  wrap.appendChild(track);

  function syncThumb() {
    const cw = scroller.clientWidth;
    const sw = scroller.scrollWidth;
    if (sw <= cw + 2 || cw <= 0) {
      track.classList.add('is-disabled');
      wrap.classList.remove('has-scroll-left', 'has-scroll-right');
      return;
    }
    track.classList.remove('is-disabled');
    const maxScroll = Math.max(1, sw - cw);
    wrap.classList.toggle('has-scroll-left', scroller.scrollLeft > 4);
    wrap.classList.toggle('has-scroll-right', scroller.scrollLeft < maxScroll - 4);
    const trackW = track.clientWidth || cw;
    const thumbW = Math.max(24, Math.round((cw / sw) * trackW));
    const ratio = Math.max(0, Math.min(1, scroller.scrollLeft / maxScroll));
    const leftPx = Math.round(ratio * Math.max(0, trackW - thumbW));
    thumb.style.width = `${thumbW}px`;
    thumb.style.transform = `translate3d(${leftPx}px, -50%, 0)`;
  }

  scroller.addEventListener('scroll', () => {
    if (scrollKey) scrollMemory.set(scrollKey, scroller.scrollLeft);
    syncThumb();
  }, { passive: true });

  let dragging = false;
  function jumpToClientX(clientX) {
    const rect = track.getBoundingClientRect();
    const sw = scroller.scrollWidth;
    const cw = scroller.clientWidth;
    if (sw <= cw || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    scroller.scrollLeft = ratio * (sw - cw);
    if (scrollKey) scrollMemory.set(scrollKey, scroller.scrollLeft);
    syncThumb();
  }

  track.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    dragging = true;
    track.classList.add('is-dragging');
    if (track.setPointerCapture) {
      try { track.setPointerCapture(ev.pointerId); } catch {}
    }
    jumpToClientX(ev.clientX);
  });

  track.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    ev.preventDefault();
    jumpToClientX(ev.clientX);
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  const restore = () => {
    const saved = scrollKey ? scrollMemory.get(scrollKey) : 0;
    if (saved && saved > 0) {
      scroller.scrollLeft = saved;
    }
    syncThumb();
  };
  requestAnimationFrame(restore);

  return { wrap, scroller, syncThumb, restore };
}

// Toast feedback
let toastTimer = null;
export function showToast(message) {
  const host = document.getElementById('toast-host');
  if (!host) return;
  clearNode(host);
  host.appendChild(el('div', { class: 'toast-item', text: message }));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    clearNode(host);
  }, 2250);
}

// Split Overlay Controller (Upper = Non-Interactive Preview, Lower = Interactive Controls + Close)
let activeOverlayCloser = null;

export function openSplitOverlay(renderUpperFn, renderLowerFn, onClose = null) {
  const layer = document.getElementById('overlay-layer');
  const up = document.getElementById('overlay-upper');
  const low = document.getElementById('overlay-lower');
  if (!layer || !up || !low) return;

  clearNode(up);
  clearNode(low);
  activeOverlayCloser = onClose;

  if (typeof renderUpperFn === 'function') renderUpperFn(up);
  if (typeof renderLowerFn === 'function') renderLowerFn(low, closeSplitOverlay);
  layer.classList.remove('is-hidden');
}

export function closeSplitOverlay() {
  const layer = document.getElementById('overlay-layer');
  const up = document.getElementById('overlay-upper');
  const low = document.getElementById('overlay-lower');
  if (!layer) return;
  layer.classList.add('is-hidden');
  if (up) clearNode(up);
  if (low) clearNode(low);
  const cb = activeOverlayCloser;
  activeOverlayCloser = null;
  if (typeof cb === 'function') cb();
}

export function isOverlayOpen() {
  const layer = document.getElementById('overlay-layer');
  return Boolean(layer && !layer.classList.contains('is-hidden'));
}
