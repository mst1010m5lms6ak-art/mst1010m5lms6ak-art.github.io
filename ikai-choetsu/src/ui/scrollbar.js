// 極細・枠内オフセット済み・ドラッグ＆スライド可能・位置記憶スクロールコンテナ
import { el } from '../security/integrity.js';

const scrollPositions = new Map();

export function resetScrollMemory(key) {
  scrollPositions.delete(key);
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
    const thumbRect = thumb.getBoundingClientRect();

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
    void thumbRect;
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
