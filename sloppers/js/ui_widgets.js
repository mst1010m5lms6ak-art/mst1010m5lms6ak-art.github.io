'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  // =========================================================================
  // SAFE DOM FACTORY (ZERO innerHTML ANYWHERE — XSS & CSP SAFE!)
  // =========================================================================
  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'className') node.className = v;
        else if (k === 'text') node.textContent = String(v);
        else if (k === 'style' && typeof v === 'object') {
          for (const [sk, sv] of Object.entries(v)) {
            if (sk.startsWith('--')) node.style.setProperty(sk, String(sv));
            else node.style[sk] = String(sv);
          }
        } else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'dataset' && typeof v === 'object') {
          for (const [dk, dv] of Object.entries(v)) node.dataset[dk] = String(dv);
        } else if (k === 'disabled' || k === 'checked' || k === 'readOnly') {
          node[k] = Boolean(v);
        } else if (k === 'value') {
          node.value = String(v);
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      const list = Array.isArray(children) ? children : [children];
      for (const ch of list) {
        if (ch === undefined || ch === null || ch === false) continue;
        node.appendChild(typeof ch === 'string' || typeof ch === 'number'
          ? document.createTextNode(String(ch))
          : ch);
      }
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function makeIcon(iconIdx, sizeClass) {
    return el('span', {
      className: `g-icon${sizeClass ? ' ' + sizeClass : ''}`,
      style: { '--icon-idx': iconIdx },
      'aria-hidden': 'true'
    });
  }

  function makeElemBadge(elemId) {
    const e = G.CONFIG.ELEMENT_MAP.get(elemId) || G.CONFIG.ELEMENTS[5];
    return el('span', {
      className: 'badge-var',
      style: { '--badge-idx': e.badgeIdx },
      text: e.name
    });
  }

  function makeQualityBadge(qualityId) {
    const q = G.CONFIG.QUALITY_MAP.get(qualityId) || G.CONFIG.QUALITIES[0];
    return el('span', {
      className: 'badge-var',
      style: { '--badge-idx': q.badgeIdx },
      text: q.name
    });
  }

  function makeStdBadge(text, stateIdx) {
    return el('span', {
      className: 'badge-std',
      style: { '--badge-state': stateIdx || 0 },
      text
    });
  }

  // =========================================================================
  // TOAST NOTIFICATIONS
  // =========================================================================
  function showToast(msg) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    while (layer.childNodes.length >= 1) layer.removeChild(layer.firstChild);
    const toast = el('div', { className: 'toast-msg', text: msg });
    layer.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 1600);
  }

  function clearToasts() {
    const layer = document.getElementById('toast-layer');
    if (layer) clearNode(layer);
  }

  // =========================================================================
  // CUSTOM THIN DRAGGABLE BORDER-SAFE SCROLLBAR (NEVER OVERLAPS FRAME!)
  // =========================================================================
  function createScrollBox(panelClass) {
    const outer = el('div', { className: `sbox-outer ${panelClass || ''}`.trim() });
    const grid = el('div', { className: 'sbox-grid' });
    const viewport = el('div', { className: 'sbox-viewport' });
    const track = el('div', { className: 'sbox-track', role: 'scrollbar', 'aria-orientation': 'vertical' });
    const rail = el('div', { className: 'sbox-rail' });
    const thumb = el('div', { className: 'sbox-thumb' });

    track.appendChild(rail);
    track.appendChild(thumb);
    grid.appendChild(viewport);
    grid.appendChild(track);
    outer.appendChild(grid);

    let dragging = false;
    let dragStartY = 0;
    let dragStartScroll = 0;
    let thumbH = 36;
    let maxThumbTravel = 0;

    function syncThumb() {
      const ch = viewport.clientHeight;
      const sh = viewport.scrollHeight;
      const trackPad = 6;
      const usableH = Math.max(24, track.clientHeight - trackPad);
      if (sh <= ch + 1) {
        track.classList.add('is-hidden');
        thumb.style.height = `${usableH}px`;
        thumb.style.transform = 'translateY(0px)';
        maxThumbTravel = 0;
        return;
      }
      track.classList.remove('is-hidden');
      thumbH = Math.max(26, Math.round(usableH * (ch / sh)));
      maxThumbTravel = Math.max(1, usableH - thumbH);
      const ratio = viewport.scrollTop / Math.max(1, sh - ch);
      const ty = Math.round(Math.max(0, Math.min(1, ratio)) * maxThumbTravel);
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translateY(${ty}px)`;
    }

    viewport.addEventListener('scroll', syncThumb, { passive: true });

    track.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const ch = viewport.clientHeight;
      const sh = viewport.scrollHeight;
      if (sh <= ch + 1) return;

      const rect = track.getBoundingClientRect();
      const localY = e.clientY - rect.top - 3;
      const curRatio = viewport.scrollTop / Math.max(1, sh - ch);
      const curThumbTop = curRatio * maxThumbTravel;

      // Tap outside thumb jumps cleanly to tapped ratio
      if (localY < curThumbTop - 8 || localY > curThumbTop + thumbH + 8) {
        const targetRatio = Math.max(0, Math.min(1, (localY - thumbH / 2) / Math.max(1, maxThumbTravel)));
        viewport.scrollTop = targetRatio * (sh - ch);
        syncThumb();
      }

      dragging = true;
      dragStartY = e.clientY;
      dragStartScroll = viewport.scrollTop;
      track.classList.add('is-dragging');
      if (track.setPointerCapture) {
        try { track.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    track.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      e.preventDefault();
      const ch = viewport.clientHeight;
      const sh = viewport.scrollHeight;
      const maxScroll = Math.max(1, sh - ch);
      const dy = e.clientY - dragStartY;
      const scrollDelta = (dy / Math.max(1, maxThumbTravel)) * maxScroll;
      viewport.scrollTop = Math.max(0, Math.min(maxScroll, dragStartScroll + scrollDelta));
      syncThumb();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      if (track.releasePointerCapture) {
        try { track.releasePointerCapture(e.pointerId); } catch (_) {}
      }
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncThumb);
      ro.observe(viewport);
      ro.observe(track);
    }

    return {
      el: outer,
      viewport,
      sync: () => requestAnimationFrame(syncThumb),
      syncNow: syncThumb,
      getScrollTop: () => viewport.scrollTop,
      setScrollTop: (y) => { viewport.scrollTop = y; syncThumb(); },
      scrollToBottom: () => {
        viewport.scrollTop = viewport.scrollHeight;
        syncThumb();
      }
    };
  }

  // Mutate selection state in-place inside a keyed list so scrollTop NEVER jumps to top!
  function patchSelectionInPlace(viewport, selectedKey) {
    const items = viewport.querySelectorAll('[data-item-key]');
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.dataset.itemKey === String(selectedKey)) item.classList.add('is-selected');
      else item.classList.remove('is-selected');
    }
  }

  // =========================================================================
  // iOS SAFE AREA PROBE, COLD-START PWA FIX & TOUCH GUARDS
  // =========================================================================
  function initSafeAreaAndTouchGuards() {
    const root = document.documentElement;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;' +
      'padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);' +
      'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);';
    document.body.appendChild(probe);

    function syncSafeVars() {
      const cs = getComputedStyle(probe);
      const pt = parseFloat(cs.paddingTop) || 0;
      const pb = parseFloat(cs.paddingBottom) || 0;
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;
      root.style.setProperty('--js-safe-top', `${pt}px`);
      root.style.setProperty('--js-safe-bottom', `${pb}px`);
      root.style.setProperty('--js-safe-left', `${pl}px`);
      root.style.setProperty('--js-safe-right', `${pr}px`);

      // Prevent bottom white gap on iOS standalone PWA or visualViewport resize
      if (window.visualViewport) {
        const vh = Math.round(window.visualViewport.height);
        const shell = document.getElementById('app-shell');
        if (shell && vh > 300) shell.style.height = `${vh}px`;
      }
    }

    // iOS standalone cold-start viewport-fit toggle fix (prevents bottom gap & upward shift!)
    if (window.navigator && window.navigator.standalone) {
      const meta = document.querySelector('meta[name="viewport"]');
      if (meta) {
        const orig = meta.getAttribute('content');
        meta.setAttribute('content', orig.replace('viewport-fit=cover', 'viewport-fit=auto'));
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            meta.setAttribute('content', orig);
            syncSafeVars();
          });
        });
      }
    }

    syncSafeVars();
    window.addEventListener('resize', syncSafeVars);
    window.addEventListener('orientationchange', () => setTimeout(syncSafeVars, 120));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncSafeVars);
    }

    // Prevent pinch zoom & double-tap zoom on iOS Safari without breaking scrollable lists
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTouchEnd <= 280 && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    }, { passive: false });
  }

  // Format stat delta cleanly (+12 / -4)
  function formatDelta(diff) {
    if (diff > 0) return `+${diff}`;
    if (diff < 0) return `${diff}`;
    return '±0';
  }

  G.UI = Object.freeze({
    el,
    clearNode,
    makeIcon,
    makeElemBadge,
    makeQualityBadge,
    makeStdBadge,
    showToast,
    clearToasts,
    createScrollBox,
    patchSelectionInPlace,
    initSafeAreaAndTouchGuards,
    formatDelta
  });
})(window.SLOPPERS);
