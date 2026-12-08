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
  // SLIM CANVAS-DRAWN DRAGGABLE SCROLLBAR (NON-OVERLAPPING 6PX LANE, 0PX WHEN UNNEEDED!)
  // =========================================================================
  function createScrollBox(panelClass) {
    const outer = el('div', { className: `sbox-outer ${panelClass || ''}`.trim() });
    const grid = el('div', { className: 'sbox-grid' });
    const viewport = el('div', { className: 'sbox-viewport' });
    const lane = el('div', { className: 'sbox-lane is-hidden', role: 'scrollbar', 'aria-orientation': 'vertical' });
    const canvas = el('canvas', { className: 'sbox-canvas' });
    lane.appendChild(canvas);
    grid.appendChild(viewport);
    grid.appendChild(lane);
    outer.appendChild(grid);

    const ctx = canvas.getContext('2d');
    let dragging = false;
    let dragStartY = 0;
    let dragStartScroll = 0;
    let thumbH = 32;
    let thumbY = 3;
    let maxThumbTravel = 0;
    let activeAlpha = 0.36;
    let fadeTimer = null;
    let rafDraw = 0;

    function drawBar() {
      rafDraw = 0;
      const ch = viewport.clientHeight;
      const sh = viewport.scrollHeight;
      const needScroll = sh > ch + 2;
      lane.classList.toggle('is-hidden', !needScroll);
      if (!needScroll) return;

      const lw = Math.max(6, lane.clientWidth || 6);
      const lh = Math.max(24, lane.clientHeight || ch);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(lw * dpr);
      const ph = Math.round(lh * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      const pad = 3;
      const usableH = Math.max(18, lh - pad * 2);
      thumbH = Math.max(24, Math.round(usableH * (ch / sh)));
      maxThumbTravel = Math.max(1, usableH - thumbH);
      const ratio = Math.max(0, Math.min(1, viewport.scrollTop / Math.max(1, sh - ch)));
      thumbY = pad + Math.round(ratio * maxThumbTravel);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, lw, lh);

      // Subtle recessed dark rail (2px centered inside 6px lane)
      ctx.fillStyle = 'rgba(12, 9, 7, 0.72)';
      ctx.fillRect(Math.floor(lw / 2) - 1, pad, 2, usableH);

      // Crisp 4px antique-brass thumb (dims gently at rest, brightens on scroll/drag)
      const alpha = dragging ? 1.0 : activeAlpha;
      const bx = Math.floor((lw - 4) / 2);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#302212';
      ctx.fillRect(bx, thumbY, 4, thumbH);
      ctx.fillStyle = dragging ? '#f5dc93' : '#c9a359';
      ctx.fillRect(bx + 1, thumbY + 1, 2, Math.max(2, thumbH - 2));
      ctx.fillStyle = '#fff0bc';
      ctx.fillRect(bx + 1, thumbY + 1, 2, 2);
      ctx.restore();
    }

    function scheduleDraw() {
      if (!rafDraw) rafDraw = requestAnimationFrame(drawBar);
    }

    function wakeBar() {
      activeAlpha = 0.92;
      scheduleDraw();
      if (fadeTimer) clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => {
        if (!dragging) {
          activeAlpha = 0.36;
          scheduleDraw();
        }
      }, 900);
    }

    viewport.addEventListener('scroll', wakeBar, { passive: true });

    lane.addEventListener('pointerdown', (e) => {
      const ch = viewport.clientHeight;
      const sh = viewport.scrollHeight;
      if (sh <= ch + 2) return;
      e.preventDefault();

      const rect = lane.getBoundingClientRect();
      const localY = e.clientY - rect.top;
      if (localY < thumbY - 6 || localY > thumbY + thumbH + 6) {
        const targetRatio = Math.max(0, Math.min(1, (localY - 3 - thumbH / 2) / Math.max(1, maxThumbTravel)));
        viewport.scrollTop = targetRatio * (sh - ch);
      }

      dragging = true;
      dragStartY = e.clientY;
      dragStartScroll = viewport.scrollTop;
      lane.classList.add('is-dragging');
      if (lane.setPointerCapture) {
        try { lane.setPointerCapture(e.pointerId); } catch (_) {}
      }
      drawBar();
    });

    lane.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      e.preventDefault();
      const ch = viewport.clientHeight;
      const sh = viewport.scrollHeight;
      const maxScroll = Math.max(1, sh - ch);
      const dy = e.clientY - dragStartY;
      const scrollDelta = (dy / Math.max(1, maxThumbTravel)) * maxScroll;
      viewport.scrollTop = Math.max(0, Math.min(maxScroll, dragStartScroll + scrollDelta));
      drawBar();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      lane.classList.remove('is-dragging');
      if (lane.releasePointerCapture) {
        try { lane.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      wakeBar();
    }
    lane.addEventListener('pointerup', endDrag);
    lane.addEventListener('pointercancel', endDrag);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(scheduleDraw);
      ro.observe(viewport);
      ro.observe(lane);
    }

    return {
      el: outer,
      viewport,
      sync: () => scheduleDraw(),
      syncNow: drawBar,
      getScrollTop: () => viewport.scrollTop,
      setScrollTop: (y) => {
        viewport.scrollTop = y;
        requestAnimationFrame(() => {
          viewport.scrollTop = y;
          drawBar();
        });
      },
      scrollToBottom: () => {
        viewport.scrollTop = viewport.scrollHeight;
        scheduleDraw();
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
  // iOS SAFE AREA PROBE & VIEWPORT RECOVERY (ZERO TOUCH-DELAY / ZERO COORD DRIFT!)
  // =========================================================================
  function initSafeAreaAndTouchGuards() {
    const root = document.documentElement;
    // Use CSS class (.safe-probe) instead of inline cssText so strict CSP style-src 'self' NEVER blocks it!
    const probe = document.createElement('div');
    probe.className = 'safe-probe';
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);

    function isIOSStandalone() {
      return Boolean(
        (window.navigator && window.navigator.standalone) ||
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches && /iPhone|iPad|iPod/i.test(navigator.userAgent))
      );
    }

    function syncSafeVars() {
      const cs = getComputedStyle(probe);
      let pt = parseFloat(cs.paddingTop) || 0;
      let pb = parseFloat(cs.paddingBottom) || 0;
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;

      // Safeguard: on notched / Dynamic Island iPhones in standalone PWA mode, if iOS reports 0px
      // during cold start, fall back to a safe bezel so status bar NEVER overlaps & blurs the top header!
      if (isIOSStandalone() && pt === 0 && window.screen && Math.max(window.screen.width, window.screen.height) >= 812) {
        pt = Math.max(window.screen.width, window.screen.height) >= 852 ? 54 : 47;
      }
      if (isIOSStandalone() && pb === 0 && window.screen && Math.max(window.screen.width, window.screen.height) >= 812) {
        pb = 24;
      }

      root.style.setProperty('--js-safe-top', `${pt}px`);
      root.style.setProperty('--js-safe-bottom', `${pb}px`);
      root.style.setProperty('--js-safe-left', `${pl}px`);
      root.style.setProperty('--js-safe-right', `${pr}px`);

      // Reset any stray iOS layout viewport scroll offset after software keyboard or rotation
      if (window.scrollX !== 0 || window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    }

    syncSafeVars();
    setTimeout(syncSafeVars, 120);
    window.addEventListener('resize', syncSafeVars);
    window.addEventListener('orientationchange', () => setTimeout(syncSafeVars, 150));
    window.addEventListener('pageshow', () => setTimeout(syncSafeVars, 60));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncSafeVars);
      window.visualViewport.addEventListener('scroll', () => {
        if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0);
      });
    }

    // Recover iOS visualViewport offset cleanly whenever an input/textarea loses focus
    document.addEventListener('focusout', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        setTimeout(() => {
          window.scrollTo(0, 0);
          syncSafeVars();
        }, 60);
      }
    });

    // Block pinch-zoom only; NEVER call preventDefault on touchend (which kills rapid taps!)
    // Double-tap zoom is already prevented cleanly via CSS `touch-action: manipulation`.
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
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
