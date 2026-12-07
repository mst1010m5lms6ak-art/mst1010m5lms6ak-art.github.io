/* ============================================================================
   main.js — Application Entrypoint, iOS SafeArea Hardening & 60fps Loop
   - NO title screen: boots straight into the live moving stage + bottom deck!
   - iOS Safari & PWA standalone cold-start SafeArea fix (viewport-fit toggle +
     delayed reflow checks at 100 / 500 / 1000ms + visualViewport resize sync)
   - Strict 60fps frame throttle (never doubles heat on 120Hz ProMotion iPhones!)
   - Complete rAF cancellation & audio pause when document.hidden is true
   - Safe offline Service Worker registration (skipped cleanly under file://)
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const STEP_MS = 1000 / 60;
  let rafId = 0;
  let lastFrameTime = 0;
  let liveUiAccum = 0;
  let resizeTimer = 0;

  /* ---------- iOS Safari / Standalone SafeArea & Viewport Hardening ---------- */
  function isStandaloneMode() {
    try {
      return Boolean(window.navigator.standalone) ||
        (window.matchMedia && (
          window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches
        ));
    } catch {
      return false;
    }
  }

  function applyStandaloneViewportFix() {
    const standalone = isStandaloneMode();
    document.documentElement.classList.toggle('is-standalone', standalone);
    if (!standalone) return;

    // Cold-start iOS PWA workaround: briefly toggle viewport-fit auto -> cover
    // to force WebKit to recompute bottom safe-area inset cleanly with zero gap!
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const orig = meta.getAttribute('content') || '';
    if (orig.includes('viewport-fit=cover')) {
      meta.setAttribute('content', orig.replace('viewport-fit=cover', 'viewport-fit=auto'));
      requestAnimationFrame(() => {
        meta.setAttribute('content', orig);
        requestAnimationFrame(refreshLayout);
      });
    }
  }

  function refreshLayout() {
    window.scrollTo(0, 0);
    if (IKAI.renderer) IKAI.renderer.resize();
  }

  function scheduleLayoutRefresh() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(refreshLayout, 80);
  }

  /* ---------- Global Touch Guards (Edge Swipe & Background Bounce) ---------- */
  function installTouchGuards() {
    // Prevent accidental iOS Safari edge-swipe back navigation
    document.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1) return;
      const x = ev.touches[0].clientX;
      const w = window.innerWidth || 375;
      if ((x < 18 || x > w - 18) && ev.cancelable) {
        const tag = ev.target && ev.target.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          ev.preventDefault();
        }
      }
    }, { passive: false });

    // Prevent vertical rubber-band bounce outside explicit .scroll-viewport / range inputs
    document.addEventListener('touchmove', (ev) => {
      if (ev.touches.length !== 1) return;
      const t = ev.target;
      if (t && t.closest && (t.closest('.scroll-viewport') || t.closest('.px-range') || t.closest('.px-textarea') || t.closest('.px-input'))) {
        return;
      }
      if (ev.cancelable) ev.preventDefault();
    }, { passive: false });

    // Synchronous Web Audio unlock on very first user gesture (iOS Safari requirement)
    const unlockOnce = () => {
      IKAI.audio.unlock();
    };
    document.addEventListener('pointerdown', unlockOnce, { passive: true });
    document.addEventListener('click', unlockOnce, { passive: true });
  }

  /* ---------- Safe Service Worker Registration (HTTPS / localhost only) ---------- */
  function registerOfflineWorker() {
    const proto = window.location.protocol;
    const host = window.location.hostname;
    const okOrigin = proto === 'https:' || (proto === 'http:' && (host === 'localhost' || host === '127.0.0.1'));
    if (!okOrigin || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Silently ignore if restricted in preview environment
    });
  }

  /* ---------- Strict 60fps Low-Heat Main Loop ---------- */
  function tick(now) {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);

    if (!lastFrameTime) {
      lastFrameTime = now;
      return;
    }
    const elapsed = now - lastFrameTime;
    // Throttle cleanly on 120Hz ProMotion displays (slight 1.2ms jitter tolerance)
    if (elapsed < STEP_MS - 1.2) return;
    lastFrameTime = now;

    const dt = Math.min(0.05, Math.max(0.001, elapsed / 1000));
    const sz = IKAI.renderer.getSize();
    IKAI.battle.update(dt, sz.w, sz.h);
    IKAI.renderer.render();

    // Lightweight ~10Hz in-place DOM gauge sync while viewing battle tab
    liveUiAccum += dt;
    if (liveUiAccum >= 0.10) {
      liveUiAccum = 0;
      if (IKAI.state.ui.tab === 'battle' && IKAI.uiBattle) {
        IKAI.uiBattle.tickLive();
      }
    }
  }

  function startLoop() {
    if (rafId || document.hidden) return;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameTime = 0;
  }

  /* ---------- Boot Sequence (No Title Screen!) ---------- */
  async function boot() {
    applyStandaloneViewportFix();
    installTouchGuards();

    const notice = IKAI.state.init();

    const canvas = document.getElementById('stage-canvas');
    IKAI.renderer.init(canvas);

    // Preload all 48 Asset-Studio PNGs
    await IKAI.assets.loadAll();

    const banner = document.getElementById('boot-banner');
    if (banner) banner.classList.add('is-hidden');

    // Hook battle engine notifications cleanly to UI without unnecessary rebuilds
    IKAI.battle.state.onUiChange = (kind) => {
      if (kind === 'state') {
        IKAI.ui.renderHeader();
        IKAI.ui.renderNav();
        if (IKAI.state.ui.tab === 'battle') IKAI.ui.renderBody();
      } else if (kind === 'wave') {
        if (IKAI.state.ui.tab === 'battle' && IKAI.uiBattle) IKAI.uiBattle.tickLive();
      } else if (kind === 'log') {
        if (IKAI.state.ui.tab === 'battle' && IKAI.state.ui.subTab.battle === 'log' && IKAI.uiBattle) {
          IKAI.uiBattle.tickLive();
        }
      }
    };

    // Launch immediately into live moving field preview!
    IKAI.battle.startPreviewIdle();
    IKAI.renderer.resize();
    IKAI.ui.renderAll();

    if (notice) IKAI.ui.toast(notice, 4200);

    // Delayed SafeArea settle checks for iOS Safari / PWA cold launch
    setTimeout(refreshLayout, 100);
    setTimeout(refreshLayout, 500);
    setTimeout(refreshLayout, 1000);

    window.addEventListener('resize', scheduleLayoutRefresh, { passive: true });
    window.addEventListener('orientationchange', () => {
      setTimeout(refreshLayout, 120);
      setTimeout(refreshLayout, 420);
    }, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleLayoutRefresh, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLoop();
        IKAI.audio.setHidden(true);
        IKAI.state.scheduleSave(true);
      } else {
        IKAI.audio.setHidden(false);
        refreshLayout();
        startLoop();
      }
    });

    window.addEventListener('pagehide', () => {
      IKAI.state.scheduleSave(true);
    });

    registerOfflineWorker();
    startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
