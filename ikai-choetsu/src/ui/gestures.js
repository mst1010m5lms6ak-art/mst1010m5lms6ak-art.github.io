// 高感度タップ・無競合横スワイプ（マウス＆タッチ両対応）・ドラッグ＆ドロップ・枠外細身ドラッグスクロールバー・スクロール位置完全保持
import { el } from '../security/sanitize.js';
import { soundEngine } from '../engine/audio.js';

const scrollPositions = new Map();

export function getSavedScrollTop(scrollKey) {
  return scrollPositions.get(scrollKey) || 0;
}

export function saveScrollTop(scrollKey, val) {
  scrollPositions.set(scrollKey, Math.max(0, val || 0));
}

/**
 * 枠と絶対に被らない細身(5px視覚・16px実タッチ)ドラッグスクロールバー付きリストコンテナを生成
 */
export function createScrollableArea(scrollKey, contentChildren = [], options = {}) {
  const viewport = el('div', { className: `scroll-viewport ${options.viewportClass || ''}` }, contentChildren);
  const thumb = el('div', { className: 'custom-scrollbar-thumb' });
  const track = el('div', { className: 'custom-scrollbar-track' }, thumb);
  const rail = el('div', { className: 'custom-scrollbar-rail is-hidden' }, track);
  const shell = el('div', { className: `scroll-shell ${options.shellClass || ''}` }, [viewport, rail]);

  let dragging = false;
  let dragStartY = 0;
  let startScrollTop = 0;

  const syncBar = () => {
    const sh = viewport.scrollHeight;
    const ch = viewport.clientHeight;
    if (ch <= 0 || sh <= ch + 2) {
      rail.classList.add('is-hidden');
      return;
    }
    rail.classList.remove('is-hidden');
    const trackH = track.clientHeight || ch;
    const thumbH = Math.max(24, Math.round((ch / sh) * trackH));
    const maxScroll = sh - ch;
    const maxThumbTop = Math.max(1, trackH - thumbH);
    const ratio = maxScroll > 0 ? viewport.scrollTop / maxScroll : 0;
    thumb.style.height = `${thumbH}px`;
    thumb.style.top = `${Math.round(ratio * maxThumbTop)}px`;
  };

  viewport.addEventListener('scroll', () => {
    if (scrollKey) saveScrollTop(scrollKey, viewport.scrollTop);
    syncBar();
  }, { passive: true });

  rail.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const sh = viewport.scrollHeight;
    const ch = viewport.clientHeight;
    if (sh <= ch) return;

    rail.setPointerCapture(e.pointerId);
    rail.classList.add('is-dragging');
    dragging = true;

    const trackRect = track.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    const hitThumb = e.clientY >= thumbRect.top - 8 && e.clientY <= thumbRect.bottom + 8;

    if (!hitThumb) {
      const clickRatio = Math.max(0, Math.min(1, (e.clientY - trackRect.top) / Math.max(1, trackRect.height)));
      viewport.scrollTop = clickRatio * (sh - ch);
      if (scrollKey) saveScrollTop(scrollKey, viewport.scrollTop);
      syncBar();
    }
    dragStartY = e.clientY;
    startScrollTop = viewport.scrollTop;
  });

  rail.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    const sh = viewport.scrollHeight;
    const ch = viewport.clientHeight;
    const trackH = track.clientHeight || ch;
    const thumbH = thumb.clientHeight || 24;
    const scrollableTrack = Math.max(1, trackH - thumbH);
    const dy = e.clientY - dragStartY;
    const nextTop = startScrollTop + (dy / scrollableTrack) * (sh - ch);
    viewport.scrollTop = Math.max(0, Math.min(sh - ch, nextTop));
    if (scrollKey) saveScrollTop(scrollKey, viewport.scrollTop);
    syncBar();
  });

  const endRailDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    rail.classList.remove('is-dragging');
    try { rail.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  rail.addEventListener('pointerup', endRailDrag);
  rail.addEventListener('pointercancel', endRailDrag);

  requestAnimationFrame(() => {
    if (options.stickBottom && !options.pausedScroll) {
      viewport.scrollTop = viewport.scrollHeight;
    } else if (scrollKey) {
      viewport.scrollTop = getSavedScrollTop(scrollKey);
    }
    syncBar();
  });

  return { shell, viewport, syncBar };
}

/**
 * 縦スクロールと絶対競合しない高感度横スワイプ（タッチ・マウスドラッグ両方で100%発火）
 */
export function attachHorizontalSwipe(element, { onSwipeLeft, onSwipeRight, minDistance = 34 }) {
  let sx = 0;
  let sy = 0;
  let locked = null; // 'h' | 'v' | null
  let activeId = null;

  const onMove = (e) => {
    if (activeId === null || e.pointerId !== activeId) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!locked && Math.hypot(dx, dy) >= 6) {
      locked = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'h' : 'v';
    }
    if (locked === 'h') {
      e.preventDefault();
    }
  };

  const cleanup = () => {
    activeId = null;
    locked = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };

  const onUp = (e) => {
    if (activeId === null || e.pointerId !== activeId) return;
    const dx = e.clientX - sx;
    const wasH = locked === 'h';
    cleanup();
    if (!wasH) return;
    if (dx <= -minDistance && onSwipeLeft) {
      soundEngine.playSwipe();
      onSwipeLeft();
    } else if (dx >= minDistance && onSwipeRight) {
      soundEngine.playSwipe();
      onSwipeRight();
    }
  };

  const onCancel = () => cleanup();

  element.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    if (e.target.closest('.drag-handle, .custom-scrollbar-rail, .chip-strip, textarea, input')) return;
    sx = e.clientX;
    sy = e.clientY;
    locked = null;
    activeId = e.pointerId;
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onCancel, { passive: true });
  }, { passive: true });
}

/**
 * 高感度ドラッグ＆ドロップ制御（即応グリップ・rAF追従ゴースト・ドロップ先発光）
 */
export function attachDragSource(handleEl, { payload, label, subLabel, dropSelector, onDrop, immediate = true }) {
  const ghost = document.getElementById('drag-ghost');
  let active = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let curX = 0;
  let curY = 0;
  let rafId = 0;
  let hoveredDrop = null;

  const clearHover = () => {
    if (hoveredDrop) {
      hoveredDrop.classList.remove('is-drop-hover');
      hoveredDrop = null;
    }
  };

  const updateGhostPos = () => {
    rafId = 0;
    if (!active || !ghost) return;
    ghost.style.left = `${curX}px`;
    ghost.style.top = `${curY}px`;
    const hit = document.elementFromPoint(curX, curY)?.closest(dropSelector) || null;
    if (hit !== hoveredDrop) {
      clearHover();
      if (hit) {
        hoveredDrop = hit;
        hoveredDrop.classList.add('is-drop-hover');
      }
    }
  };

  handleEl.addEventListener('pointerdown', (e) => {
    if (!immediate) return;
    e.preventDefault();
    e.stopPropagation();
    pointerId = e.pointerId;
    startX = curX = e.clientX;
    startY = curY = e.clientY;
    active = true;
    try { handleEl.setPointerCapture(pointerId); } catch { /* ignore */ }

    if (ghost) {
      ghost.textContent = '';
      ghost.appendChild(
        el('div', { className: 'frame-brass-strong selected-ivory', style: { padding: '5px 10px', fontSize: '11px', fontWeight: '800' } }, [
          el('div', { text: label }),
          subLabel ? el('div', { style: { fontSize: '9px' }, text: subLabel }) : null,
        ])
      );
      ghost.style.left = `${curX}px`;
      ghost.style.top = `${curY}px`;
      ghost.hidden = false;
    }
    soundEngine.playTap();
  });

  handleEl.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== pointerId) return;
    e.preventDefault();
    curX = e.clientX;
    curY = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(updateGhostPos);
  });

  const endDrag = (e) => {
    if (!active || e.pointerId !== pointerId) return;
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (ghost) ghost.hidden = true;
    const dropEl = document.elementFromPoint(e.clientX, e.clientY)?.closest(dropSelector) || hoveredDrop;
    clearHover();
    try { handleEl.releasePointerCapture(pointerId); } catch { /* ignore */ }

    const moved = Math.hypot(e.clientX - startX, e.clientY - startY);
    if (dropEl && moved >= 6 && onDrop) {
      soundEngine.playDrop();
      onDrop(payload, dropEl);
    }
  };

  handleEl.addEventListener('pointerup', endDrag);
  handleEl.addEventListener('pointercancel', endDrag);
}
