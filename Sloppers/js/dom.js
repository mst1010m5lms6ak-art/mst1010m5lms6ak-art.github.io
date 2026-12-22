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

/* Solid shapes, readable at 18px */
const NAV_ICON_PATHS = Object.freeze({
  dispatch: 'M1 8h10V3l8 7-8 7v-5H1z',
  party:    'M2 3h16v2.6H2zM2 7h13v2.6H2zM2 11h10v2.6H2zM2 15h7v2.6H2z',
  roster:   'M10 1.8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM2 18c0-4.2 3-6.6 8-6.6s8 2.4 8 6.6z',
  equip:    'M3 2.5h11V8H3zM14 2.5L18.5 5 14 8zM7 8h3.6v10H7z',
  archive:  'M1 4l8-1v13l-8 1zM11 3l8 1v13l-8-1z',
  settings: 'M2 4h8v2H2zM10 2h3v6h-3zM13 4h5v2h-5zM2 14h4v2H2zM6 12h3v6H6zM9 14h9v2H9z'
});

export function createNavIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'nav-icon');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('fill', 'currentColor');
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
let boundLists = [];

/* focusRow is brought into view the first time a list opens, before the player has scrolled it */
export function bindScrollMemory(container, key, focusRow = null) {
  if (!container || !key) return;
  const saved = scrollMemory.get(key);
  if (typeof saved === 'number' && saved > 0) {
    container.scrollTop = saved;
    requestAnimationFrame(() => {
      container.scrollTop = saved;
    });
  } else if (saved === undefined && focusRow) {
    container.scrollTop = Math.max(0, focusRow.offsetTop - container.offsetTop - focusRow.offsetHeight);
    scrollMemory.set(key, container.scrollTop);
  }
  boundLists.push([container, key]);
  container.addEventListener(
    'scroll',
    () => {
      // A scroll event can arrive after the list was swapped out; a detached list always reports 0
      if (!container.isConnected) return;
      scrollMemory.set(key, container.scrollTop);
    },
    { passive: true }
  );
}

/* Call right before a view is rebuilt: a tap can land before the browser has reported the last scroll */
export function rememberScroll() {
  for (const [container, key] of boundLists) {
    if (container.isConnected && container.scrollTop > 0) scrollMemory.set(key, container.scrollTop);
  }
  boundLists = [];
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
}
