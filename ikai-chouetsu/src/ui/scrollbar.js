(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 専用ガター付き極細カスタム連動スクロールバー
  // ・枠と絶対に被らない独立ガター配置（見た目極細・透明ヒット幅20pxで掴みやすい）
  // ・リスト再描画直前にも scrollTop を即座に捕捉・復元し、絶対に最上部へ戻らない
  const savedPositions = Object.create(null);

  function captureVisibleScroll(containerEl) {
    if (!containerEl) return;
    const vps = containerEl.querySelectorAll('.custom-scroll-viewport[data-scroll-key]');
    for (let i = 0; i < vps.length; i++) {
      const k = vps[i].dataset.scrollKey;
      if (k) savedPositions[k] = vps[i].scrollTop;
    }
  }

  function createScrollContainer(scrollKey, contentNode) {
    const el = NS.Security.el;
    const viewport = el('div', {
      className: 'custom-scroll-viewport',
      dataset: scrollKey ? { scrollKey: scrollKey } : null
    }, contentNode || null);
    const rail = el('div', { className: 'custom-scroll-rail' });
    const thumb = el('div', { className: 'custom-scroll-thumb' });
    const gutter = el('div', { className: 'custom-scroll-gutter', 'aria-hidden': 'true' }, [rail, thumb]);
    const wrap = el('div', { className: 'custom-scroll-wrap' }, [viewport, gutter]);

    let rafId = 0;
    let dragging = false;
    let dragStartY = 0;
    let dragStartScrollTop = 0;

    function syncThumb() {
      rafId = 0;
      const sh = viewport.scrollHeight;
      const ch = viewport.clientHeight;
      const maxScroll = sh - ch;
      if (maxScroll <= 2 || ch <= 0) {
        gutter.classList.add('is-disabled');
        thumb.style.height = '100%';
        thumb.style.top = '0px';
        return;
      }
      gutter.classList.remove('is-disabled');
      const trackH = Math.max(20, gutter.clientHeight - 8);
      const thumbH = Math.max(28, Math.round((ch / sh) * trackH));
      const ratio = viewport.scrollTop / maxScroll;
      const topPx = 4 + Math.round(ratio * (trackH - thumbH));
      thumb.style.height = thumbH + 'px';
      thumb.style.top = topPx + 'px';
      if (scrollKey) savedPositions[scrollKey] = viewport.scrollTop;
    }

    function scheduleSync() {
      if (!rafId) rafId = requestAnimationFrame(syncThumb);
    }

    viewport.addEventListener('scroll', function () {
      if (scrollKey) savedPositions[scrollKey] = viewport.scrollTop;
      scheduleSync();
    }, { passive: true });

    gutter.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      const sh = viewport.scrollHeight;
      const ch = viewport.clientHeight;
      const maxScroll = sh - ch;
      if (maxScroll <= 2) return;

      gutter.setPointerCapture(ev.pointerId);
      gutter.classList.add('is-dragging');
      dragging = true;

      const rect = gutter.getBoundingClientRect();
      const thumbRect = thumb.getBoundingClientRect();
      const onThumb = ev.clientY >= thumbRect.top - 10 && ev.clientY <= thumbRect.bottom + 10;

      if (!onThumb) {
        const ratio = Math.max(0, Math.min(1, (ev.clientY - rect.top - 4) / Math.max(1, rect.height - 8)));
        viewport.scrollTop = ratio * maxScroll;
        if (scrollKey) savedPositions[scrollKey] = viewport.scrollTop;
        scheduleSync();
      }
      dragStartY = ev.clientY;
      dragStartScrollTop = viewport.scrollTop;
    });

    gutter.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      ev.preventDefault();
      const sh = viewport.scrollHeight;
      const ch = viewport.clientHeight;
      const maxScroll = sh - ch;
      if (maxScroll <= 2) return;
      const trackH = Math.max(20, gutter.clientHeight - 8);
      const thumbH = Math.max(28, Math.round((ch / sh) * trackH));
      const usable = Math.max(1, trackH - thumbH);
      const dy = ev.clientY - dragStartY;
      viewport.scrollTop = Math.max(0, Math.min(maxScroll, dragStartScrollTop + (dy / usable) * maxScroll));
      if (scrollKey) savedPositions[scrollKey] = viewport.scrollTop;
      scheduleSync();
    });

    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      gutter.classList.remove('is-dragging');
      try { gutter.releasePointerCapture(ev.pointerId); } catch (_) {}
    }

    gutter.addEventListener('pointerup', endDrag);
    gutter.addEventListener('pointercancel', endDrag);

    function restoreAndSync() {
      requestAnimationFrame(function () {
        if (scrollKey && savedPositions[scrollKey] > 0) {
          viewport.scrollTop = savedPositions[scrollKey];
        }
        syncThumb();
      });
    }
    restoreAndSync();

    return {
      wrap: wrap,
      viewport: viewport,
      sync: scheduleSync,
      restore: restoreAndSync
    };
  }

  function getSavedTop(scrollKey) {
    return savedPositions[scrollKey] || 0;
  }

  function setSavedTop(scrollKey, val) {
    savedPositions[scrollKey] = Math.max(0, val || 0);
  }

  NS.Scrollbar = Object.freeze({
    captureVisibleScroll,
    createScrollContainer,
    getSavedTop,
    setSavedTop
  });
})(window);
