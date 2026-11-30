// Pre-CSS viewport height & SafeArea calibrator for home-buttonless iPhone Safari & Standalone PWA
// Mitigates WebKit #254868 / #313800 and iOS 26+ standalone status-bar blur / safe-area collapse.
(function initViewportLock() {
  const root = document.documentElement;
  let keyboardOpen = false;
  let probeEl = null;

  function isStandaloneMode() {
    return (
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    );
  }

  function isModernIOSDevice() {
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const maxDim = Math.max(window.screen ? window.screen.height : 0, window.screen ? window.screen.width : 0);
    return isIOS && maxDim >= 812;
  }

  function ensureProbe() {
    if (probeEl || !document.body) return probeEl;
    probeEl = document.createElement('div');
    probeEl.className = 'safe-area-probe';
    probeEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probeEl);
    return probeEl;
  }

  function calibrateSafeAreas(standalone) {
    if (!standalone) {
      root.style.setProperty('--safe-top-fallback', '0px');
      root.style.setProperty('--safe-top-extra', '0px');
      root.style.setProperty('--safe-bottom-fallback', '0px');
      return;
    }

    const modernIOS = isModernIOSDevice();
    let measuredTop = 0;
    let measuredBottom = 0;
    const p = ensureProbe();
    if (p) {
      const cs = window.getComputedStyle(p);
      measuredTop = parseFloat(cs.paddingTop) || 0;
      measuredBottom = parseFloat(cs.paddingBottom) || 0;
    }

    if (modernIOS) {
      const maxDim = Math.max(window.screen.height || 0, window.screen.width || 0);
      // Dynamic Island models (>=852pt: 14 Pro / 15 / 16 / 17 series) vs Notch models (812-844pt)
      const expectedTop = maxDim >= 852 ? 59 : 47;
      const topFallback = measuredTop < 20 ? expectedTop : 0;
      const bottomFallback = measuredBottom < 10 ? 21 : 0;
      root.style.setProperty('--safe-top-fallback', `${topFallback}px`);
      // Extra 6px clearance keeps top brass border & header strictly below iOS 26+ edge blur falloff
      root.style.setProperty('--safe-top-extra', '6px');
      root.style.setProperty('--safe-bottom-fallback', `${bottomFallback}px`);
    } else {
      root.style.setProperty('--safe-top-fallback', '0px');
      root.style.setProperty('--safe-top-extra', '0px');
      root.style.setProperty('--safe-bottom-fallback', '0px');
    }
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
    calibrateSafeAreas(standalone);
  }

  function resetScrollOffset() {
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
  }

  applyAppHeight();

  document.addEventListener('DOMContentLoaded', () => {
    applyAppHeight();
    resetScrollOffset();
    requestAnimationFrame(() => {
      applyAppHeight();
      resetScrollOffset();
    });
    setTimeout(applyAppHeight, 80);
    setTimeout(applyAppHeight, 260);
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      applyAppHeight();
      resetScrollOffset();
    }, 120);
  });

  window.addEventListener('pageshow', () => {
    applyAppHeight();
    resetScrollOffset();
    setTimeout(applyAppHeight, 100);
  });

  window.addEventListener('resize', () => {
    if (!keyboardOpen) {
      applyAppHeight();
      resetScrollOffset();
    }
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
      else {
        applyAppHeight();
        resetScrollOffset();
      }
    });
    window.visualViewport.addEventListener('scroll', resetScrollOffset);
  }
})();
