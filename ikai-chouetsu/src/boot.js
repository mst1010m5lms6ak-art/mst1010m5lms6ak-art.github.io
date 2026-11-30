// Pre-CSS viewport height calibrator for home-buttonless iPhone Safari & Standalone PWA
// Mitigates WebKit #254868 / #313800 where 100dvh/innerHeight omits safe-area-inset-top on cold start.
(function initViewportLock() {
  const root = document.documentElement;
  let keyboardOpen = false;

  function isStandaloneMode() {
    return (
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    );
  }

  function applyAppHeight() {
    const standalone = isStandaloneMode();
    root.dataset.displayMode = standalone ? 'standalone' : 'browser';
    if (keyboardOpen && window.visualViewport) {
      root.style.setProperty('--app-height', `${Math.round(window.visualViewport.height)}px`);
      return;
    }
    if (standalone) {
      // In iOS standalone PWA, 100vh covers physical screen edge-to-edge from cold start.
      root.style.setProperty('--app-height', '100vh');
    } else {
      root.style.setProperty('--app-height', '100dvh');
    }
  }

  function resetScrollOffset() {
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
  }

  applyAppHeight();

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      applyAppHeight();
      resetScrollOffset();
    }, 120);
  });

  window.addEventListener('pageshow', () => {
    applyAppHeight();
    resetScrollOffset();
  });

  document.addEventListener('focusin', (ev) => {
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
      keyboardOpen = true;
      setTimeout(resetScrollOffset, 60);
    }
  });

  document.addEventListener('focusout', () => {
    if (!keyboardOpen) return;
    keyboardOpen = false;
    applyAppHeight();
    [0, 32, 90, 200].forEach((ms) => setTimeout(resetScrollOffset, ms));
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      if (keyboardOpen) applyAppHeight();
      else resetScrollOffset();
    });
    window.visualViewport.addEventListener('scroll', resetScrollOffset);
  }
})();
