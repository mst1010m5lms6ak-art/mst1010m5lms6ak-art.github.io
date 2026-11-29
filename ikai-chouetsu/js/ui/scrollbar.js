'use strict';

// =========================================================================
// 極細4px・枠非重複・確実にスライド可能なカスタム連動スクロールバー
// - 枠線から内側ガターへ完全分離（枠と絶対に被らない）
// - サム＆トラックをタッチ・マウスで直接ドラッグ/タップして高速スライド可能
// - 通常の指スクロールとも60fpsで完全同期
// =========================================================================

const attachedHosts = new WeakMap();

export function bindCustomScrollbar(hostEl) {
  if (!hostEl) return null;
  if (attachedHosts.has(hostEl)) {
    const inst = attachedHosts.get(hostEl);
    inst.sync();
    return inst;
  }

  const inner = hostEl.querySelector('.scroll-inner');
  const track = hostEl.querySelector('.custom-scrollbar');
  const thumb = hostEl.querySelector('.custom-scrollbar-thumb');
  if (!inner || !track || !thumb) return null;

  let dragging = false;
  let dragStartY = 0;
  let dragStartScroll = 0;

  const sync = () => {
    const viewH = inner.clientHeight;
    const totalH = inner.scrollHeight;
    const maxScroll = Math.max(0, totalH - viewH);

    if (maxScroll <= 2 || viewH <= 0) {
      track.classList.remove('is-scrollable');
      return;
    }
    track.classList.add('is-scrollable');

    const trackH = track.clientHeight || Math.max(1, viewH - 10);
    const thumbH = Math.max(24, Math.round((viewH / totalH) * trackH));
    const maxThumbTop = Math.max(1, trackH - thumbH);
    const ratio = inner.scrollTop / maxScroll;
    const topPx = Math.round(ratio * maxThumbTop);

    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translate3d(0, ${topPx}px, 0)`;
  };

  inner.addEventListener('scroll', sync, { passive: true });

  // サム＆トラックの直接ドラッグスライド（Pointer Events）
  const onPointerDown = (e) => {
    e.stopPropagation();
    const viewH = inner.clientHeight;
    const totalH = inner.scrollHeight;
    const maxScroll = totalH - viewH;
    if (maxScroll <= 0) return;

    dragging = true;
    track.classList.add('is-dragging');
    track.setPointerCapture?.(e.pointerId);

    const rect = track.getBoundingClientRect();
    const thumbH = thumb.offsetHeight || 28;
    if (e.target !== thumb) {
      // トラックの任意位置タップで即ジャンプ＆そのままスライド可能
      const clickRatio = Math.max(0, Math.min(1, (e.clientY - rect.top - thumbH / 2) / Math.max(1, rect.height - thumbH)));
      inner.scrollTop = clickRatio * maxScroll;
      sync();
    }
    dragStartY = e.clientY;
    dragStartScroll = inner.scrollTop;
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    e.stopPropagation();
    const viewH = inner.clientHeight;
    const totalH = inner.scrollHeight;
    const maxScroll = totalH - viewH;
    const trackH = Math.max(1, track.clientHeight - (thumb.offsetHeight || 28));
    const dy = e.clientY - dragStartY;
    const nextScroll = dragStartScroll + (dy / trackH) * maxScroll;
    inner.scrollTop = Math.max(0, Math.min(maxScroll, nextScroll));
    sync();
  };

  const onPointerUp = (e) => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
    try {
      track.releasePointerCapture?.(e.pointerId);
    } catch {
      // noop
    }
  };

  track.addEventListener('pointerdown', onPointerDown);
  track.addEventListener('pointermove', onPointerMove);
  track.addEventListener('pointerup', onPointerUp);
  track.addEventListener('pointercancel', onPointerUp);

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(sync);
    ro.observe(inner);
    if (inner.firstElementChild) ro.observe(inner.firstElementChild);
  }

  const inst = { sync, inner, track, thumb, ro };
  attachedHosts.set(hostEl, inst);
  requestAnimationFrame(sync);
  return inst;
}

export function refreshAllScrollbars(root = document) {
  const hosts = root.querySelectorAll('.scroll-host');
  for (const h of hosts) bindCustomScrollbar(h);
}
