(function (G) {
  'use strict';

  function isTextInput(el) {
    if (!el || !el.classList) return false;
    return el.classList.contains('text-input-box') || el.classList.contains('text-area-box');
  }

  function syncSafeVars() {
    const root = document.documentElement;
    const probe = document.getElementById('safe-probe');
    let topPx = 0;
    let botPx = 0;
    if (probe && window.getComputedStyle) {
      const cs = window.getComputedStyle(probe);
      topPx = Math.max(0, Math.round(parseFloat(cs.paddingTop) || 0));
      botPx = Math.max(0, Math.round(parseFloat(cs.paddingBottom) || 0));
    }
    const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 0;
    if (vh > 0) {
      root.style.setProperty('--app-h', Math.round(vh) + 'px');
    }
    if (topPx > 0) root.style.setProperty('--safe-top', topPx + 'px');
    if (botPx > 0) root.style.setProperty('--safe-bottom', botPx + 'px');

    const isStandalone = (window.navigator && window.navigator.standalone === true) ||
      (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
    if (isStandalone && topPx >= 20) {
      root.classList.add('ios-statusbar-fix');
    } else {
      root.classList.remove('ios-statusbar-fix');
    }
  }

  function initTouchDefense() {
    // Layer 3: Block pinch-gesture, dblclick, contextmenu, selectstart (outside text inputs)
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (evName) {
      document.addEventListener(evName, function (e) { e.preventDefault(); }, { passive: false });
    });
    document.addEventListener('dblclick', function (e) {
      if (!isTextInput(e.target)) e.preventDefault();
    }, { passive: false });
    document.addEventListener('selectstart', function (e) {
      if (!isTextInput(e.target)) e.preventDefault();
    });
    document.addEventListener('contextmenu', function (e) {
      if (!isTextInput(e.target)) e.preventDefault();
    });

    // Layer 4: 440ms & 40px capture-phase rapid-tap guard + click() compensation on touchend
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    let suppressedTap = null;

    document.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      const target = e.target;
      if (isTextInput(target)) return;
      if (target && target.closest && target.closest('#custom-scrollbar')) return;

      const t = e.touches[0];
      const now = Date.now();
      const dx = t.clientX - lastTapX;
      const dy = t.clientY - lastTapY;
      const dist = Math.hypot(dx, dy);

      if (now - lastTapTime <= 440 && dist <= 40) {
        e.preventDefault();
        suppressedTap = { target: target, x: t.clientX, y: t.clientY, time: now };
      } else {
        suppressedTap = null;
      }
      lastTapTime = now;
      lastTapX = t.clientX;
      lastTapY = t.clientY;
    }, { capture: true, passive: false });

    document.addEventListener('touchend', function (e) {
      if (!suppressedTap) return;
      const info = suppressedTap;
      suppressedTap = null;
      const ch = e.changedTouches && e.changedTouches[0];
      if (!ch) return;
      const move = Math.hypot(ch.clientX - info.x, ch.clientY - info.y);
      if (move <= 16 && info.target) {
        const clickable = info.target.closest ? info.target.closest('button, [role="button"], .item-card, .party-slot, .sub-tab') : info.target;
        if (clickable && typeof clickable.click === 'function') {
          clickable.click();
        }
      }
    }, { capture: true, passive: true });

    // Layer 5: Reset viewport offset after keyboard closes
    document.addEventListener('focusout', function () {
      window.setTimeout(function () {
        window.scrollTo(0, 0);
        syncSafeVars();
      }, 60);
    });
  }

  function init() {
    syncSafeVars();
    initTouchDefense();
    window.addEventListener('resize', syncSafeVars, { passive: true });
    window.addEventListener('orientationchange', function () {
      window.setTimeout(syncSafeVars, 120);
    }, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncSafeVars, { passive: true });
    }
  }

  G.SafeArea = { init, syncSafeVars };
})(window.G = window.G || {});
