(function (G) {
  'use strict';

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = window.location && window.location.protocol;
    // Register ONLY on http: / https: (skip file:// and Capacitor/WKWebView!)
    if (proto !== 'http:' && proto !== 'https:') return;
    if (window.Capacitor) return;

    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
      if (reg && typeof reg.update === 'function') reg.update().catch(function () {});
    }).catch(function () {});
  }

  function boot() {
    G.SafeArea.init();
    G.Audio.init();
    G.Gestures.init();
    G.TopStage.init();

    G.State.init().then(function (info) {
      // Boot straight to Home (NO title screen!)
      G.Renderer.init(function () {
        G.Renderer.renderFrame(0.016);
      });
      G.UI.go('home');
      G.Loop.init();
      registerServiceWorker();
      if (info && info.tamperedDetected) {
        G.Dom.toast('破損した記録を検知したため初期状態から開始しました');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.G = window.G || {});
