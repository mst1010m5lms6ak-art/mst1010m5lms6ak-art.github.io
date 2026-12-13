(function (SL) {
  'use strict';

  // 1. SafeArea & iOS PWA Viewport Sync (Strict CSP: uses .safe-probe CSS class, zero inline style attr)
  var probeEl = null;

  function ensureProbe() {
    if (probeEl) return probeEl;
    probeEl = document.createElement('div');
    probeEl.className = 'safe-probe';
    probeEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probeEl);
    return probeEl;
  }

  function syncSafeVars() {
    var root = document.documentElement;
    var p = ensureProbe();
    var cs = window.getComputedStyle(p);
    var safeTop = parseFloat(cs.paddingTop) || 0;
    var safeBot = parseFloat(cs.paddingBottom) || 0;

    var isStandalone = (window.navigator.standalone === true) ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    var vvH = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : window.innerHeight;
    var appH = Math.max(320, Math.round(vvH));
    root.style.setProperty('--app-h', appH + 'px');
    root.style.setProperty('--safe-top', Math.max(2, Math.round(safeTop)) + 'px');
    root.style.setProperty('--safe-bottom', Math.max(2, Math.round(safeBot)) + 'px');

    var shell = document.getElementById('app-shell');
    if (shell) {
      if (isIOS && isStandalone && safeTop > 20) shell.classList.add('ios-statusbar-fix');
      else shell.classList.remove('ios-statusbar-fix');
    }
  }

  // 2. 5-Layer iOS Double-Tap Zoom & Loupe Defense + High Tap Responsiveness
  function installTouchGuards() {
    var lastTapTime = 0;
    var lastTapX = 0;
    var lastTapY = 0;
    var blockedSecondTap = false;
    var blockedTarget = null;

    function isEditable(el) {
      if (!el || !el.classList) return false;
      return el.classList.contains('text-input-box') || el.classList.contains('text-area-box');
    }

    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
    });
    document.addEventListener('dblclick', function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    }, { passive: false });
    document.addEventListener('selectstart', function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    });
    document.addEventListener('contextmenu', function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    });

    // Capture-phase 440ms / 40px double-tap touchstart blocker with touchend click compensation
    document.addEventListener('touchstart', function (e) {
      SL.Audio.unlock();
      if (e.touches.length > 1) { e.preventDefault(); return; }
      var t = e.touches[0];
      if (!t || isEditable(e.target)) { blockedSecondTap = false; return; }
      var now = Date.now();
      var dx = t.clientX - lastTapX;
      var dy = t.clientY - lastTapY;
      var dist = Math.hypot(dx, dy);
      if ((now - lastTapTime) < 440 && dist < 40) {
        e.preventDefault();
        blockedSecondTap = true;
        blockedTarget = e.target;
      } else {
        blockedSecondTap = false;
        blockedTarget = null;
      }
      lastTapTime = now;
      lastTapX = t.clientX;
      lastTapY = t.clientY;
    }, { capture: true, passive: false });

    document.addEventListener('touchend', function (e) {
      if (blockedSecondTap && blockedTarget) {
        var tgt = blockedTarget;
        blockedSecondTap = false;
        blockedTarget = null;
        var clickable = tgt.closest ? tgt.closest('button, [data-tap], .is-tap') : tgt;
        if (clickable && typeof clickable.click === 'function') {
          clickable.click();
        }
      }
    }, { capture: true, passive: true });

    // Unlock audio on pointer/click too
    document.addEventListener('pointerdown', function () { SL.Audio.unlock(); }, { capture: true, passive: true });
    document.addEventListener('click', function () { SL.Audio.unlock(); }, { capture: true, passive: true });

    // Reset viewport shift after software keyboard dismissal
    document.addEventListener('focusout', function () {
      setTimeout(function () {
        window.scrollTo(0, 0);
        syncSafeVars();
      }, 60);
    });
  }

  // 3. Non-Tap Gesture Helpers: Long Press, Horizontal Swipe, Hold-to-Repeat, Custom Thin Draggable Scrollbar
  function bindLongPress(el, onLongPress, onQuickTap) {
    var timer = null;
    var sx = 0, sy = 0, fired = false, moved = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY; fired = false; moved = false;
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!moved) {
          fired = true;
          onLongPress(e);
        }
      }, 330);
    });
    el.addEventListener('pointermove', function (e) {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) {
        moved = true;
        clearTimeout(timer);
      }
    });
    function cancel() { clearTimeout(timer); }
    el.addEventListener('pointerup', function (e) {
      cancel();
      if (!fired && !moved && onQuickTap) onQuickTap(e);
    });
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('pointerleave', cancel);
  }

  function bindSwipeX(el, onSwipeLeft, onSwipeRight) {
    var sx = 0, sy = 0, st = 0, active = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('.px-scroll-thumb, input[type="range"], [data-drag-slot]')) return;
      sx = e.clientX; sy = e.clientY; st = Date.now(); active = true;
    }, { passive: true });
    el.addEventListener('pointerup', function (e) {
      if (!active) return;
      active = false;
      var dx = e.clientX - sx;
      var dy = e.clientY - sy;
      var dt = Date.now() - st;
      if (dt < 480 && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        SL.Audio.playSe('swipe');
        if (dx < 0 && onSwipeLeft) onSwipeLeft();
        else if (dx > 0 && onSwipeRight) onSwipeRight();
      }
    }, { passive: true });
    el.addEventListener('pointercancel', function () { active = false; }, { passive: true });
  }

  function bindHoldRepeat(btn, onStep) {
    var timer = null;
    var interval = null;
    function stop() { clearTimeout(timer); clearInterval(interval); timer = null; interval = null; }
    btn.addEventListener('pointerdown', function (e) {
      if (btn.disabled) return;
      e.preventDefault();
      onStep();
      stop();
      timer = setTimeout(function () {
        interval = setInterval(function () {
          if (btn.disabled) { stop(); return; }
          onStep();
        }, 75);
      }, 360);
    });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('pointerleave', stop);
  }

  // Thin Draggable Custom Scrollbar (never overlaps 9-slice frame, preserves scrollTop across updates)
  function enhanceScrollBox(wrapEl, scrollEl) {
    var track = SL.DOM.el('div', 'px-scroll-track');
    var thumb = SL.DOM.el('div', 'px-scroll-thumb');
    track.appendChild(thumb);
    wrapEl.appendChild(track);

    var dragging = false;
    var dragStartY = 0;
    var dragStartScroll = 0;
    var rafPending = false;

    function syncThumb() {
      rafPending = false;
      var sh = scrollEl.scrollHeight;
      var ch = scrollEl.clientHeight;
      if (sh <= ch + 2) {
        track.classList.add('is-hidden');
        return;
      }
      track.classList.remove('is-hidden');
      var ratio = ch / sh;
      var th = Math.max(22, Math.floor(ch * ratio));
      var maxScroll = Math.max(1, sh - ch);
      var maxTop = Math.max(1, ch - th);
      var top = Math.round((scrollEl.scrollTop / maxScroll) * maxTop);
      thumb.style.height = th + 'px';
      thumb.style.transform = 'translateY(' + top + 'px)';
    }

    scrollEl.addEventListener('scroll', function () {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(syncThumb);
      }
    }, { passive: true });

    thumb.addEventListener('pointerdown', function (e) {
      dragging = true;
      dragStartY = e.clientY;
      dragStartScroll = scrollEl.scrollTop;
      thumb.classList.add('is-dragging');
      if (thumb.setPointerCapture) thumb.setPointerCapture(e.pointerId);
      e.preventDefault();
      e.stopPropagation();
    });
    thumb.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var sh = scrollEl.scrollHeight;
      var ch = scrollEl.clientHeight;
      var th = thumb.offsetHeight || 24;
      var maxScroll = Math.max(1, sh - ch);
      var maxTop = Math.max(1, ch - th);
      scrollEl.scrollTop = dragStartScroll + ((e.clientY - dragStartY) / maxTop) * maxScroll;
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      thumb.classList.remove('is-dragging');
      if (e && thumb.releasePointerCapture) {
        try { thumb.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);

    requestAnimationFrame(syncThumb);
    return { sync: syncThumb };
  }

  function init() {
    syncSafeVars();
    installTouchGuards();
    window.addEventListener('resize', syncSafeVars);
    window.addEventListener('orientationchange', function () { setTimeout(syncSafeVars, 80); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', syncSafeVars);
  }

  SL.Input = {
    init: init,
    syncSafeVars: syncSafeVars,
    bindLongPress: bindLongPress,
    bindSwipeX: bindSwipeX,
    bindHoldRepeat: bindHoldRepeat,
    enhanceScrollBox: enhanceScrollBox
  };
})(window.SL = window.SL || {});
