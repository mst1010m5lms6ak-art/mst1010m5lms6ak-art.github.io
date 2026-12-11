(function (G) {
  'use strict';

  let bodyEl = null;
  let barEl = null;
  let thumbEl = null;
  let swipeCb = null;
  let dragging = false;
  let dragStartY = 0;
  let dragStartScroll = 0;
  let hideTimer = 0;

  function syncScrollbar() {
    if (!bodyEl || !barEl || !thumbEl) return;
    const ch = bodyEl.clientHeight;
    const sh = bodyEl.scrollHeight;
    if (sh <= ch + 2) {
      barEl.classList.remove('is-visible');
      return;
    }
    barEl.classList.add('is-visible');
    const trackH = Math.max(20, barEl.clientHeight);
    const thumbH = Math.max(26, Math.round((ch / sh) * trackH));
    const maxScroll = Math.max(1, sh - ch);
    const ratio = Math.max(0, Math.min(1, bodyEl.scrollTop / maxScroll));
    const topY = Math.round(ratio * (trackH - thumbH));
    thumbEl.style.height = thumbH + 'px';
    thumbEl.style.transform = 'translateY(' + topY + 'px)';
  }

  function preserveScroll(renderFn) {
    const prevTop = bodyEl ? bodyEl.scrollTop : 0;
    renderFn();
    if (bodyEl) {
      bodyEl.scrollTop = prevTop;
      window.requestAnimationFrame(syncScrollbar);
    }
  }

  function resetScroll() {
    if (bodyEl) bodyEl.scrollTop = 0;
    window.requestAnimationFrame(syncScrollbar);
  }

  function setSwipeHandler(cb) {
    swipeCb = typeof cb === 'function' ? cb : null;
  }

  // 300ms Long-Press Preview Helper (cancels cleanly on scroll/drag!)
  function bindLongPress(el, onHold) {
    if (!el || typeof onHold !== 'function') return;
    let timer = 0;
    let startX = 0;
    let startY = 0;
    let fired = false;

    function clear() {
      if (timer) { window.clearTimeout(timer); timer = 0; }
    }

    el.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      fired = false;
      startX = e.clientX;
      startY = e.clientY;
      clear();
      timer = window.setTimeout(function () {
        timer = 0;
        fired = true;
        onHold();
      }, 300);
    }, { passive: true });

    el.addEventListener('pointermove', function (e) {
      if (!timer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) clear();
    }, { passive: true });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      el.addEventListener(ev, clear, { passive: true });
    });

    el.addEventListener('click', function (e) {
      if (fired) {
        fired = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  }

  // Rapid Hold-to-Enhance Helper (Tap once or hold for smooth repeat!)
  function bindHoldRepeat(btn, onTick) {
    if (!btn || typeof onTick !== 'function') return;
    let delayId = 0;
    let repId = 0;
    let repeated = false;

    function stop() {
      if (delayId) { window.clearTimeout(delayId); delayId = 0; }
      if (repId) { window.clearInterval(repId); repId = 0; }
    }

    btn.addEventListener('pointerdown', function (e) {
      if (btn.disabled || (e.button && e.button !== 0)) return;
      repeated = false;
      stop();
      delayId = window.setTimeout(function () {
        delayId = 0;
        repeated = true;
        if (onTick() === false) { stop(); return; }
        repId = window.setInterval(function () {
          if (btn.disabled || onTick() === false) stop();
        }, 115);
      }, 320);
    }, { passive: true });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      btn.addEventListener(ev, stop, { passive: true });
    });

    btn.addEventListener('click', function (e) {
      if (repeated) {
        repeated = false;
        e.preventDefault();
        return;
      }
      onTick();
    });
  }

  function init() {
    bodyEl = document.getElementById('screen-body');
    barEl = document.getElementById('custom-scrollbar');
    thumbEl = document.getElementById('custom-scroll-thumb');
    if (!bodyEl || !barEl || !thumbEl) return;

    bodyEl.addEventListener('scroll', syncScrollbar, { passive: true });
    window.addEventListener('resize', syncScrollbar, { passive: true });

    // Draggable slim scrollbar thumb
    thumbEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      dragStartY = e.clientY;
      dragStartScroll = bodyEl.scrollTop;
      thumbEl.classList.add('is-dragging');
      if (thumbEl.setPointerCapture) {
        try { thumbEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const ch = bodyEl.clientHeight;
      const sh = bodyEl.scrollHeight;
      const trackH = Math.max(20, barEl.clientHeight);
      const thumbH = Math.max(26, thumbEl.clientHeight || 26);
      const avail = Math.max(1, trackH - thumbH);
      const dy = e.clientY - dragStartY;
      bodyEl.scrollTop = dragStartScroll + (dy / avail) * Math.max(0, sh - ch);
      syncScrollbar();
    }, { passive: true });

    window.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      thumbEl.classList.remove('is-dragging');
    }, { passive: true });

    // Track tap jumps scroll smoothly
    barEl.addEventListener('pointerdown', function (e) {
      if (e.target === thumbEl) return;
      const rect = barEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      bodyEl.scrollTop = ratio * Math.max(0, bodyEl.scrollHeight - bodyEl.clientHeight);
      syncScrollbar();
    });

    // Horizontal swipe across entire #screen-viewport (pinned + list) switches sub-tabs cleanly
    const swipeTarget = document.getElementById('screen-viewport') || bodyEl;
    let swX = 0;
    let swY = 0;
    let swActive = false;

    swipeTarget.addEventListener('touchstart', function (e) {
      if (!swipeCb || !e.touches || e.touches.length !== 1) return;
      swX = e.touches[0].clientX;
      swY = e.touches[0].clientY;
      swActive = true;
    }, { passive: true });

    swipeTarget.addEventListener('touchend', function (e) {
      if (!swActive || !swipeCb) return;
      swActive = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - swX;
      const dy = t.clientY - swY;
      if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.55) {
        swipeCb(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncScrollbar);
      ro.observe(bodyEl);
    }
    if (hideTimer) window.clearTimeout(hideTimer);
    window.requestAnimationFrame(syncScrollbar);
  }

  G.Gestures = {
    init,
    syncScrollbar,
    preserveScroll,
    resetScroll,
    setSwipeHandler,
    bindLongPress,
    bindHoldRepeat
  };
})(window.G = window.G || {});
