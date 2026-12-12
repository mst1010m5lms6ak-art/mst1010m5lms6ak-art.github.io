'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let probeEl = null;
  let lastTouchEndTime = 0;
  let lastTouchX = 0;
  let lastTouchY = 0;
  let suppressedSecondTouch = false;
  let suppressedTarget = null;
  let swReloaded = false;

  function isEditable(el) {
    if (!el || !el.classList) return false;
    return el.classList.contains('text-input-box') || el.classList.contains('text-area-box');
  }

  function isIOSDevice() {
    const ua = navigator.userAgent || '';
    return /iP(hone|ad|od)/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isStandaloneMode() {
    return (
      window.matchMedia &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches)
    ) || window.navigator.standalone === true;
  }

  // Dynamic SafeArea & viewport height synchronization (strict CSP: zero inline styles on probe!)
  function syncSafeVars() {
    if (!probeEl) {
      probeEl = document.createElement('div');
      probeEl.className = 'safe-probe';
      document.body.appendChild(probeEl);
    }
    const cs = window.getComputedStyle(probeEl);
    const topPx = parseFloat(cs.paddingTop) || 0;
    const botPx = parseFloat(cs.paddingBottom) || 0;
    const root = document.documentElement;
    root.style.setProperty('--safe-top', topPx + 'px');
    root.style.setProperty('--safe-bottom', botPx + 'px');

    const vvH = window.visualViewport ? window.visualViewport.height : 0;
    const innerH = window.innerHeight || document.documentElement.clientHeight || 667;
    const standalone = isStandaloneMode();
    const targetH = standalone ? Math.max(innerH, vvH) : (vvH || innerH);
    root.style.setProperty('--app-h', Math.round(targetH) + 'px');

    // Dual protection against cached black-translucent status bar blur/offset on iOS PWA
    if (isIOSDevice() && standalone && topPx >= 20) {
      root.classList.add('ios-statusbar-fix');
    } else {
      root.classList.remove('ios-statusbar-fix');
    }
  }

  // 5-Layer iOS PWA Double-Tap Zoom & Loupe Defense + Rapid-Tap Click Compensation
  function initTouchDefense() {
    // Layer 3: Block gesture*, dblclick, selectstart, contextmenu globally (except text inputs)
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => {
      document.addEventListener(ev, (e) => {
        e.preventDefault();
      }, { passive: false });
    });

    document.addEventListener('dblclick', (e) => {
      if (!isEditable(e.target)) e.preventDefault();
    }, { passive: false });

    document.addEventListener('selectstart', (e) => {
      if (!isEditable(e.target)) e.preventDefault();
    });

    document.addEventListener('contextmenu', (e) => {
      if (!isEditable(e.target)) e.preventDefault();
    });

    // Layer 4: Capture-phase touchstart blocks 2nd touch within 440ms & 40px, compensates with click() on touchend
    document.addEventListener('touchstart', (e) => {
      if (isEditable(e.target)) return;
      if (e.touches.length > 1) {
        e.preventDefault();
        return;
      }
      const touch = e.touches[0];
      const now = Date.now();
      const dx = touch.clientX - lastTouchX;
      const dy = touch.clientY - lastTouchY;
      const dist = Math.hypot(dx, dy);

      if (now - lastTouchEndTime <= 440 && dist <= 40) {
        e.preventDefault();
        suppressedSecondTouch = true;
        suppressedTarget = e.target;
      } else {
        suppressedSecondTouch = false;
        suppressedTarget = null;
      }
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;
    }, { capture: true, passive: false });

    document.addEventListener('touchend', (e) => {
      if (isEditable(e.target)) return;
      const now = Date.now();
      lastTouchEndTime = now;
      if (suppressedSecondTouch && suppressedTarget) {
        const target = suppressedTarget;
        suppressedSecondTouch = false;
        suppressedTarget = null;
        // Compensate click so rapid tapping never drops responsiveness!
        const clickable = target.closest ? target.closest('button, [data-tap], .px-card, .slot-tile, .home-member-card') : target;
        if (clickable && typeof clickable.click === 'function') {
          clickable.click();
        }
      }
    }, { capture: true, passive: true });

    // Layer 5: Reset viewport scroll offset after software keyboard dismissal
    document.addEventListener('focusout', () => {
      setTimeout(() => {
        window.scrollTo(0, 0);
        syncSafeVars();
      }, 80);
    });
  }

  // Service Worker registration (strictly http:/https: only; skipped on file: and Capacitor/WKWebView)
  function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = window.location.protocol;
    if (proto !== 'http:' && proto !== 'https:') return;
    if (window.Capacitor || window.webkit && window.webkit.messageHandlers) return;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (swReloaded) return;
      swReloaded = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
        if (reg && typeof reg.update === 'function') {
          reg.update().catch(() => {});
        }
      }).catch(() => {});
    });
  }

  // Dynamic UI Theme Switcher (zero inline styles!)
  function setTheme(themeName) {
    const valid = ['fantasy', 'shrine', 'sea', 'cyber', 'orbital', 'sky', 'event', 'arena', 'raid', 'wb', 'train', 'fire', 'water', 'wind', 'light', 'dark', 'null'];
    const t = valid.includes(themeName) ? themeName : 'fantasy';
    if (document.documentElement.dataset.theme !== t) {
      document.documentElement.dataset.theme = t;
    }
  }

  // Non-tap Gesture: Horizontal Swipe on Bottom Deck containers
  function bindSwipe(el, onLeft, onRight) {
    if (!el) return;
    let sx = 0, sy = 0, tracking = false;
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (!tracking || !e.changedTouches.length) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx < 0 && onLeft) onLeft();
        else if (dx > 0 && onRight) onRight();
      }
    }, { passive: true });
  }

  // Non-tap Gesture: Long-press (400ms) for quick gear lock / skill peek
  function bindLongPress(el, onLongPress, onShortTap) {
    let timer = null;
    let fired = false;
    let sx = 0, sy = 0;

    function start(x, y) {
      fired = false;
      sx = x; sy = y;
      clearTimeout(timer);
      timer = setTimeout(() => {
        fired = true;
        if (onLongPress) onLongPress();
      }, 400);
    }

    function move(x, y) {
      if (timer && Math.hypot(x - sx, y - sy) > 14) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function end() {
      clearTimeout(timer);
      timer = null;
    }

    el.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      start(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('click', (e) => {
      if (fired) {
        e.preventDefault();
        e.stopPropagation();
        fired = false;
        return;
      }
      if (onShortTap) onShortTap(e);
    });
  }

  function init() {
    syncSafeVars();
    window.addEventListener('resize', syncSafeVars, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(syncSafeVars, 120), { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncSafeVars, { passive: true });
    }
    initTouchDefense();
    initServiceWorker();
  }

  G.Guard = {
    init,
    syncSafeVars,
    setTheme,
    bindSwipe,
    bindLongPress
  };
})(window.GAME);
