/* 異界超越 — 極細4px・枠非干渉・ドラッグスライド式カスタムスクロールバー ＆ scrollTop厳密保持 */
'use strict';

window.IC = window.IC || {};

window.IC.Scroll = (function () {
  const savedPositions = new Map();
  const activeHandles = new Set();

  function create(scrollKey, contentBuilder) {
    const S = window.IC.Security;
    const wrap = S.el('div', { class: 'ic-scroll-wrap', dataset: { scrollKey: scrollKey || '' } });
    const viewport = S.el('div', { class: 'ic-scroll-viewport' });
    const rail = S.el('div', { class: 'ic-scroll-rail', 'aria-hidden': 'true' });
    const track = S.el('div', { class: 'ic-scroll-track' });
    const thumb = S.el('div', { class: 'ic-scroll-thumb' });

    track.appendChild(thumb);
    rail.appendChild(track);
    wrap.appendChild(viewport);
    wrap.appendChild(rail);

    if (typeof contentBuilder === 'function') {
      contentBuilder(viewport);
    }

    function syncThumb() {
      const sh = viewport.scrollHeight;
      const ch = viewport.clientHeight;
      const maxScroll = Math.max(0, sh - ch);
      if (maxScroll <= 1 || ch <= 0) {
        wrap.classList.add('is-no-overflow');
        return;
      }
      wrap.classList.remove('is-no-overflow');
      const trackH = track.clientHeight || ch;
      const thumbH = Math.max(22, Math.min(trackH, Math.round((ch / sh) * trackH)));
      const maxTop = Math.max(0, trackH - thumbH);
      const ratio = Math.min(1, Math.max(0, viewport.scrollTop / maxScroll));
      thumb.style.height = thumbH + 'px';
      thumb.style.top = Math.round(ratio * maxTop) + 'px';
    }

    viewport.addEventListener('scroll', function () {
      if (scrollKey) savedPositions.set(scrollKey, viewport.scrollTop);
      syncThumb();
    }, { passive: true });

    // Pointer Events による確実なドラッグスライド＆レールタップ移動
    let dragging = false;
    let grabOffset = 0;

    function scrollFromClientY(clientY, useGrabOffset) {
      const rect = track.getBoundingClientRect();
      const trackH = rect.height;
      const thumbH = thumb.offsetHeight || 22;
      const maxTop = Math.max(1, trackH - thumbH);
      const localY = clientY - rect.top - (useGrabOffset ? grabOffset : thumbH * 0.5);
      const ratio = Math.min(1, Math.max(0, localY / maxTop));
      const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      viewport.scrollTop = Math.round(ratio * maxScroll);
      if (scrollKey) savedPositions.set(scrollKey, viewport.scrollTop);
      syncThumb();
    }

    rail.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      const thumbRect = thumb.getBoundingClientRect();
      if (ev.clientY >= thumbRect.top && ev.clientY <= thumbRect.bottom) {
        grabOffset = ev.clientY - thumbRect.top;
      } else {
        grabOffset = (thumbRect.height || 22) * 0.5;
        scrollFromClientY(ev.clientY, false);
      }
      dragging = true;
      rail.classList.add('is-dragging');
      try { rail.setPointerCapture(ev.pointerId); } catch {}
    });

    rail.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      ev.preventDefault();
      scrollFromClientY(ev.clientY, true);
    });

    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove('is-dragging');
      try { rail.releasePointerCapture(ev.pointerId); } catch {}
    }
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);

    // レイアウト確定後に記憶済み scrollTop を厳密復元（選択時の最上部戻りを完全撲滅！）
    function restore() {
      if (!document.body.contains(wrap)) {
        activeHandles.delete(handle);
        return;
      }
      if (scrollKey && savedPositions.has(scrollKey)) {
        const want = savedPositions.get(scrollKey);
        const maxS = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        viewport.scrollTop = Math.min(want, maxS);
      }
      syncThumb();
    }

    const handle = { wrap, viewport, sync: syncThumb, restore, key: scrollKey };
    activeHandles.add(handle);
    window.requestAnimationFrame(restore);
    return handle;
  }

  function snapshotVisible() {
    activeHandles.forEach(function (h) {
      if (!document.body.contains(h.wrap)) {
        activeHandles.delete(h);
        return;
      }
      if (h.key) savedPositions.set(h.key, h.viewport.scrollTop);
    });
  }

  function syncAll() {
    activeHandles.forEach(function (h) {
      if (!document.body.contains(h.wrap)) {
        activeHandles.delete(h);
        return;
      }
      h.sync();
    });
  }

  function resetKey(scrollKey) {
    if (scrollKey) savedPositions.delete(scrollKey);
  }

  function getSaved(scrollKey) {
    return savedPositions.get(scrollKey) || 0;
  }

  return Object.freeze({ create, snapshotVisible, syncAll, resetKey, getSaved });
})();
