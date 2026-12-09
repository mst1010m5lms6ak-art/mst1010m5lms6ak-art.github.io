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

  function makeGenderTag(genderId, compact) {
    const g = G.CONFIG.GENDER_MAP.get(genderId) || G.CONFIG.GENDER_MAP.get('unknown');
    return el('span', { className: `gender-tag${compact ? ' is-compact' : ''}`, title: `性別：${g.name}` }, [
      makeIcon(g.iconIdx, 'g-icon-xs'),
      el('span', { style: { color: g.color }, text: g.name })
    ]);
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

      const lw = Math.max(10, lane.clientWidth || 10);
      const lh = Math.max(24, lane.clientHeight || ch);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(lw * dpr);
      const ph = Math.round(lh * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      const pad = 3;
      const usableH = Math.max(20, lh - pad * 2);
      thumbH = Math.max(28, Math.round(usableH * (ch / sh)));
      maxThumbTravel = Math.max(1, usableH - thumbH);
      const ratio = Math.max(0, Math.min(1, viewport.scrollTop / Math.max(1, sh - ch)));
      thumbY = pad + Math.round(ratio * maxThumbTravel);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, lw, lh);

      // Right-hugging recessed rail & slim 4px (6px dragging) brass thumb
      const railW = 2;
      const railX = lw - 4;
      ctx.fillStyle = dragging ? 'rgba(42, 32, 22, 0.92)' : 'rgba(12, 9, 7, 0.72)';
      ctx.fillRect(railX, pad, railW, usableH);

      const alpha = dragging ? 1.0 : activeAlpha;
      const thumbW = dragging ? 6 : 4;
      const bx = lw - thumbW - 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#2a1d0f';
      ctx.fillRect(bx, thumbY, thumbW, thumbH);
      ctx.fillStyle = dragging ? '#f7df96' : '#cfa758';
      ctx.fillRect(bx + 1, thumbY + 1, Math.max(2, thumbW - 2), Math.max(4, thumbH - 2));
      ctx.fillStyle = '#fff2c4';
      ctx.fillRect(bx + 1, thumbY + 1, Math.max(2, thumbW - 2), 2);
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
      if (localY < thumbY - 12 || localY > thumbY + thumbH + 12) {
        const targetRatio = Math.max(0, Math.min(1, (localY - 4 - thumbH / 2) / Math.max(1, maxThumbTravel)));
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

    function isTextField(node) {
      return Boolean(node && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA'));
    }

    function syncSafeVars() {
      const cs = getComputedStyle(probe);
      let pt = parseFloat(cs.paddingTop) || 0;
      let pb = parseFloat(cs.paddingBottom) || 0;
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;

      const standalone = isIOSStandalone();
      if (standalone && window.screen) {
        const isLand = window.matchMedia && window.matchMedia('(orientation: landscape)').matches;
        const scrLong = Math.max(window.screen.width || 0, window.screen.height || 0);
        const scrShort = Math.min(window.screen.width || 0, window.screen.height || 0);
        const scrH = isLand ? scrShort : scrLong;
        const curH = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
        const typing = isTextField(document.activeElement);

        // Distinguish `status-bar-style="black"` (webview starts below status bar -> pt=0, curH=scrH-topBar)
        // vs `black-translucent` (webview covers full screen -> pt>0, but WebKit can shrink viewport by pt!)
        if (pt === 0 && curH >= scrH - 12 && scrLong >= 812) {
          pt = scrLong >= 852 ? 54 : 47;
        }
        if (pb === 0 && scrLong >= 812) {
          pb = 34;
        }

        // Fix iOS PWA legacy translucent 47pt/59pt bottom-chin shrink bug cleanly without overshooting!
        if (!typing && scrH > 0) {
          if (pt > 0 && curH > 0 && scrH > curH + 8 && (scrH - curH) <= pt + 24) {
            root.style.setProperty('--app-h', `${scrH}px`);
          } else if (curH > 0) {
            root.style.setProperty('--app-h', `${curH}px`);
          }
        }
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
    setTimeout(syncSafeVars, 360);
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
      if (isTextField(e.target)) {
        setTimeout(() => {
          window.scrollTo(0, 0);
          syncSafeVars();
        }, 60);
      }
    });

    // Block pinch-zoom & double-tap zoom cleanly WITHOUT calling preventDefault on single-finger touchend!
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener('dblclick', (e) => {
      if (!isTextField(e.target)) e.preventDefault();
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
    makeGenderTag,
    showToast,
    clearToasts,
    createScrollBox,
    patchSelectionInPlace,
    initSafeAreaAndTouchGuards,
    formatDelta
  });
})(window.SLOPPERS);
