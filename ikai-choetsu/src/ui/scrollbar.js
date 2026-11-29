// 極細・枠内オフセット済み・ドラッグ＆スライド可能・位置記憶スクロールコンテナ（縦・横対応）
import { el } from '../security/integrity.js';

const scrollPositions = new Map();
const hScrollPositions = new Map();

export function resetScrollMemory(key) {
  scrollPositions.delete(key);
  hScrollPositions.delete(key);
}

export function saveScrollPosition(key, top) {
  scrollPositions.set(key, top);
}

export function createScrollArea(key, className = '') {
  const wrapper = el('div', { className: `custom-scroll-wrap ${className}`.trim() });
  const viewport = el('div', { className: 'custom-scroll-viewport' });
  const track = el('div', { className: 'custom-scroll-track', role: 'scrollbar', 'aria-orientation': 'vertical' });
  const thumb = el('div', { className: 'custom-scroll-thumb' });
  track.appendChild(thumb);
  wrapper.appendChild(viewport);
  wrapper.appendChild(track);

  let dragging = false;
  let dragStartY = 0;
  let dragStartScroll = 0;

  const syncThumb = () => {
    const ch = viewport.clientHeight;
    const sh = viewport.scrollHeight;
    if (sh <= ch + 2) {
      track.classList.add('is-hidden');
      return;
    }
    track.classList.remove('is-hidden');
    const trackH = track.clientHeight || Math.max(20, ch - 8);
    const thumbH = Math.max(22, Math.round((ch / sh) * trackH));
    const maxScroll = Math.max(1, sh - ch);
    const maxTop = Math.max(0, trackH - thumbH);
    const top = Math.round((viewport.scrollTop / maxScroll) * maxTop);
    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translate3d(0, ${top}px, 0)`;
  };

  viewport.addEventListener('scroll', () => {
    scrollPositions.set(key, viewport.scrollTop);
    syncThumb();
  }, { passive: true });

  // トラックタップ＆つまみドラッグで確実スライド操作
  track.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const ch = viewport.clientHeight;
    const sh = viewport.scrollHeight;
    if (sh <= ch) return;
    const rect = track.getBoundingClientRect();

    if (e.target !== thumb) {
      const clickRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      viewport.scrollTop = clickRatio * (sh - ch);
    }

    dragging = true;
    dragStartY = e.clientY;
    dragStartScroll = viewport.scrollTop;
    thumb.classList.add('is-dragging');
    try { track.setPointerCapture(e.pointerId); } catch { /* noop */ }
    syncThumb();
  });

  track.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    const ch = viewport.clientHeight;
    const sh = viewport.scrollHeight;
    const trackH = Math.max(1, track.clientHeight - thumb.clientHeight);
    const dy = e.clientY - dragStartY;
    const deltaScroll = (dy / trackH) * (sh - ch);
    viewport.scrollTop = Math.max(0, Math.min(sh - ch, dragStartScroll + deltaScroll));
    syncThumb();
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    thumb.classList.remove('is-dragging');
    try { track.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  // DOM挿入直後に記憶済みスクロール位置を完全復元（選択時に最上部へ戻らない仕様）
  const restore = () => {
    const saved = scrollPositions.get(key);
    if (typeof saved === 'number' && saved > 0) {
      viewport.scrollTop = saved;
    }
    syncThumb();
  };

  requestAnimationFrame(() => {
    restore();
    requestAnimationFrame(syncThumb);
  });

  return { wrapper, viewport, syncThumb, restore };
}

// 極細・枠内下部オフセット・スライド可能・位置記憶 横スクロールリスト（キャラ選択・領域選択用）
export function createHorizontalScrollArea(key, className = '') {
  const wrapper = el('div', { className: `custom-hscroll-wrap ${className}`.trim() });
  const viewport = el('div', { className: 'custom-hscroll-viewport' });
  const track = el('div', { className: 'custom-hscroll-track', role: 'scrollbar', 'aria-orientation': 'horizontal' });
  const thumb = el('div', { className: 'custom-hscroll-thumb' });
  track.appendChild(thumb);
  wrapper.appendChild(viewport);
  wrapper.appendChild(track);

  let dragging = false;
  let dragStartX = 0;
  let dragStartScroll = 0;

  const syncThumb = () => {
    const cw = viewport.clientWidth;
    const sw = viewport.scrollWidth;
    if (sw <= cw + 2) {
      track.classList.add('is-hidden');
      return;
    }
    track.classList.remove('is-hidden');
    const trackW = track.clientWidth || Math.max(24, cw - 8);
    const thumbW = Math.max(24, Math.round((cw / sw) * trackW));
    const maxScroll = Math.max(1, sw - cw);
    const maxLeft = Math.max(0, trackW - thumbW);
    const left = Math.round((viewport.scrollLeft / maxScroll) * maxLeft);
    thumb.style.width = `${thumbW}px`;
    thumb.style.transform = `translate3d(${left}px, 0, 0)`;
  };

  viewport.addEventListener('scroll', () => {
    hScrollPositions.set(key, viewport.scrollLeft);
    syncThumb();
  }, { passive: true });

  // ホイール横スクロール補助（PC操作も快適に）
  viewport.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const sw = viewport.scrollWidth;
      const cw = viewport.clientWidth;
      if (sw > cw + 2) {
        viewport.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }
  }, { passive: false });

  track.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const cw = viewport.clientWidth;
    const sw = viewport.scrollWidth;
    if (sw <= cw) return;
    const rect = track.getBoundingClientRect();

    if (e.target !== thumb) {
      const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      viewport.scrollLeft = clickRatio * (sw - cw);
    }

    dragging = true;
    dragStartX = e.clientX;
    dragStartScroll = viewport.scrollLeft;
    thumb.classList.add('is-dragging');
    try { track.setPointerCapture(e.pointerId); } catch { /* noop */ }
    syncThumb();
  });

  track.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    const cw = viewport.clientWidth;
    const sw = viewport.scrollWidth;
    const trackW = Math.max(1, track.clientWidth - thumb.clientWidth);
    const dx = e.clientX - dragStartX;
    const deltaScroll = (dx / trackW) * (sw - cw);
    viewport.scrollLeft = Math.max(0, Math.min(sw - cw, dragStartScroll + deltaScroll));
    syncThumb();
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    thumb.classList.remove('is-dragging');
    try { track.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  const restore = () => {
    const saved = hScrollPositions.get(key);
    if (typeof saved === 'number' && saved > 0) {
      viewport.scrollLeft = saved;
    }
    syncThumb();
  };

  requestAnimationFrame(() => {
    restore();
    requestAnimationFrame(syncThumb);
  });

  return { wrapper, viewport, syncThumb, restore };
}
