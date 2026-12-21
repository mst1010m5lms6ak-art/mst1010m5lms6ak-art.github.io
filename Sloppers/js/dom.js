'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '' && text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  return node;
}

export function btn(className, text, onClick, opts = {}) {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  if (text !== '' && text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  if (opts.disabled) node.disabled = true;
  if (opts.ariaLabel) node.setAttribute('aria-label', opts.ariaLabel);
  if (onClick) {
    node.addEventListener('click', (e) => {
      if (opts.stopPropagation) e.stopPropagation();
      onClick(e);
    });
  }
  return node;
}

const NAV_ICON_PATHS = Object.freeze({
  dispatch: 'M3 10h13M11 5l5 5-5 5',
  party:    'M4 5h12M4 10h12M4 15h8',
  roster:   'M10 9.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM4.2 16.5c.8-2.6 3-4 5.8-4s5 1.4 5.8 4',
  equip:    'M13.5 3.5l3 3-9.5 9.5H4v-3l9.5-9.5z',
  archive:  'M4 4h12v12H4zM7 8h6M7 11.5h4',
  settings: 'M10 6.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4'
});

export function createNavIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'nav-icon');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', NAV_ICON_PATHS[name] || NAV_ICON_PATHS.dispatch);
  svg.appendChild(path);
  return svg;
}

export function setBarScale(node, ratio) {
  if (!node) return;
  const clamped = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
  node.style.transform = `scaleX(${clamped.toFixed(4)})`;
}

/* Scroll position memory per view/list key so tapping items NEVER jumps to top */
const scrollMemory = new Map();

export function bindScrollMemory(container, key) {
  if (!container || !key) return;
  const saved = scrollMemory.get(key);
  if (typeof saved === 'number' && saved > 0) {
    container.scrollTop = saved;
    requestAnimationFrame(() => {
      container.scrollTop = saved;
    });
  }
  container.addEventListener(
    'scroll',
    () => {
      scrollMemory.set(key, container.scrollTop);
    },
    { passive: true }
  );
}

export function clearScrollMemory(key) {
  if (key) scrollMemory.delete(key);
}

/* Confirmation Sheet anchored strictly in Lower 50% */
let activeConfirmCleanup = null;

export function showConfirm(title, body, okLabel, onConfirm) {
  const overlay = document.getElementById('confirmOverlay');
  const titleEl = document.getElementById('confirmTitle');
  const bodyEl = document.getElementById('confirmBody');
  const okBtn = document.getElementById('confirmOk');
  const cancelBtn = document.getElementById('confirmCancel');
  if (!overlay) return;

  if (activeConfirmCleanup) activeConfirmCleanup();

  titleEl.textContent = title;
  bodyEl.textContent = body;
  okBtn.textContent = okLabel || '実行する';
  overlay.hidden = false;

  const close = () => {
    overlay.hidden = true;
    okBtn.removeEventListener('click', handleOk);
    cancelBtn.removeEventListener('click', handleCancel);
    overlay.removeEventListener('click', handleBackdrop);
    activeConfirmCleanup = null;
  };

  const handleOk = () => {
    close();
    if (onConfirm) onConfirm();
  };

  const handleCancel = () => close();
  const handleBackdrop = (e) => {
    if (e.target === overlay) close();
  };

  okBtn.addEventListener('click', handleOk);
  cancelBtn.addEventListener('click', handleCancel);
  overlay.addEventListener('click', handleBackdrop);
  activeConfirmCleanup = close;
}

/* =========================================================
   iOS Safari / PWA Gesture, Double-Tap Zoom, Long-Press
   Selection & Rubber-Band Prevention
   ========================================================= */
export function installMobileGuards() {
  // Block context menu / long-press callout
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // Block iOS Safari pinch gestures
  const blockGesture = (e) => e.preventDefault();
  document.addEventListener('gesturestart', blockGesture, { passive: false });
  document.addEventListener('gesturechange', blockGesture, { passive: false });
  document.addEventListener('gestureend', blockGesture, { passive: false });

  // Block double-tap zoom across non-interactive taps
  let lastTouchEnd = 0;
  document.addEventListener(
    'touchend',
    (e) => {
      const now = Date.now();
      if (now - lastTouchEnd <= 280) {
        const target = e.target;
        if (!(target instanceof HTMLButtonElement) && !target.closest('button')) {
          e.preventDefault();
        }
      }
      lastTouchEnd = now;
    },
    { passive: false }
  );

  // Prevent rubber-band scrolling outside .list-scroll containers
  document.addEventListener(
    'touchmove',
    (e) => {
      const scroller = e.target instanceof Element ? e.target.closest('.list-scroll') : null;
      if (!scroller) {
        e.preventDefault();
        return;
      }
      if (scroller.scrollHeight <= scroller.clientHeight + 1) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  // SafeArea initial-0px probe refresh on orientation/pageshow/resize
  const refreshSafeArea = () => {
    const probe = document.getElementById('safeProbe');
    if (!probe) return;
    const cs = getComputedStyle(probe);
    const root = document.documentElement;
    if (cs.paddingTop && cs.paddingTop !== '0px') root.style.setProperty('--safe-top', cs.paddingTop);
    if (cs.paddingBottom && cs.paddingBottom !== '0px') root.style.setProperty('--safe-bottom', cs.paddingBottom);
    if (cs.paddingLeft && cs.paddingLeft !== '0px') root.style.setProperty('--safe-left', cs.paddingLeft);
    if (cs.paddingRight && cs.paddingRight !== '0px') root.style.setProperty('--safe-right', cs.paddingRight);
  };

  requestAnimationFrame(() => requestAnimationFrame(refreshSafeArea));
  window.addEventListener('resize', refreshSafeArea, { passive: true });
  window.addEventListener('orientationchange', refreshSafeArea, { passive: true });
  window.addEventListener('pageshow', refreshSafeArea, { passive: true });
}
