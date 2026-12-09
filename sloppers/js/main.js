'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  let save = null;
  let rafId = null;
  let lastFrameMs = 0;
  let clockSec = 0;

  async function boot() {
    G.UI.initSafeAreaAndTouchGuards();

    // Unlock Web Audio on first user interaction
    const unlockOnce = () => {
      G.AUDIO.unlock();
      window.removeEventListener('pointerup', unlockOnce);
      window.removeEventListener('touchend', unlockOnce);
      window.removeEventListener('click', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerup', unlockOnce, { passive: true });
    window.addEventListener('touchend', unlockOnce, { passive: true });
    window.addEventListener('click', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    // Load validated save + preload all 63 assets in parallel
    const [loadedSave] = await Promise.all([
      G.SECURITY.loadGame(),
      G.ASSETS.loadAll()
    ]);

    save = loadedSave;
    G.AUDIO.setSettings(save.settings);
    G.AUDIO.playBgm('hub');

    // Initialize UI screens directly into Home (出撃) — NO title screen!
    G.SCREENS.init(save);

    // Guarded Service Worker registration (HTTP/HTTPS PWA only — skips file:// & native Capacitor!)
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1') &&
      !(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())
    ) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let swReloaded = false;
      if (hadController) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (swReloaded) return;
          swReloaded = true;
          location.reload();
        });
      }
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => { if (reg && reg.update) reg.update().catch(() => {}); })
        .catch(() => {});
    }

    // Locked 60fps low-heat rAF loop (caps delta at 50ms & paces frames cleanly)
    lastFrameMs = performance.now();
    function frame(now) {
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        lastFrameMs = now;
        return;
      }
      const elapsedMs = now - lastFrameMs;
      if (elapsedMs < 15.2) return; // gentle 60fps pacing on 120Hz ProMotion iPhones (prevents heat!)
      lastFrameMs = now;
      const dt = Math.min(elapsedMs / 1000, 0.05);
      clockSec += dt;
      G.SCREENS.tick(dt, clockSec);
    }
    rafId = requestAnimationFrame(frame);
  }

  G.APP = Object.freeze({
    getSave: () => save,
    replaceSave: (next) => {
      save = next;
      G.AUDIO.setSettings(save.settings);
      G.SCREENS.setSave(save);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.SLOPPERS);
