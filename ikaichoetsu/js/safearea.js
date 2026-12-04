/* 異界超越 — iPhone Safari / iOS PWA SafeArea 同期計測・ズレ防止・境界線制御 */
'use strict';

window.IC = window.IC || {};

window.IC.SafeArea = (function () {
  const listeners = [];
  let lastState = { top: 0, right: 0, bottom: 0, left: 0, appH: 0, standalone: false };
  let orientTimer = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }

  // WebKit Bug #274773 回避：:root CSS変数経由ではなく使い捨てDOMプローブで同期計測
  function measureEnvInsets() {
    const probe = document.createElement('div');
    probe.style.position = 'fixed';
    probe.style.top = '0';
    probe.style.left = '0';
    probe.style.width = '0';
    probe.style.height = '0';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    probe.style.paddingTop = 'env(safe-area-inset-top, 0px)';
    probe.style.paddingRight = 'env(safe-area-inset-right, 0px)';
    probe.style.paddingBottom = 'env(safe-area-inset-bottom, 0px)';
    probe.style.paddingLeft = 'env(safe-area-inset-left, 0px)';
    document.body.appendChild(probe);
    const cs = window.getComputedStyle(probe);
    const top = Math.max(0, Math.round(parseFloat(cs.paddingTop) || 0));
    const right = Math.max(0, Math.round(parseFloat(cs.paddingRight) || 0));
    const bottom = Math.max(0, Math.round(parseFloat(cs.paddingBottom) || 0));
    const left = Math.max(0, Math.round(parseFloat(cs.paddingLeft) || 0));
    document.body.removeChild(probe);
    return { top, right, bottom, left };
  }

  function apply() {
    const standalone = isStandalone();
    const insets = measureEnvInsets();

    // Safariタブ(非standalone)では innerHeight / visualViewport を使用、
    // standalone コールドスタート時の 100dvh 下部ギャップバグを完全回避
    const ih = window.innerHeight || document.documentElement.clientHeight || 667;
    const vh = (window.visualViewport && window.visualViewport.height) ? Math.round(window.visualViewport.height) : ih;
    const appH = standalone ? Math.max(ih, vh) : Math.min(ih, vh);

    // WebKit二重インセット回帰対策：上下インセット合計が画面高の30%を超える異常値は制限
    const maxInset = Math.floor(appH * 0.14);
    const top = Math.min(insets.top, maxInset);
    const bottom = Math.min(insets.bottom, maxInset);
    const left = Math.min(insets.left, 64);
    const right = Math.min(insets.right, 64);

    // 非ノッチ端末でも境界線が美しく浮き出るよう最小0px（境界線3pxが端で機能）
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--sa-top', top + 'px');
    rootStyle.setProperty('--sa-bottom', bottom + 'px');
    rootStyle.setProperty('--sa-left', left + 'px');
    rootStyle.setProperty('--sa-right', right + 'px');
    rootStyle.setProperty('--app-h', appH + 'px');

    const changed = (
      top !== lastState.top ||
      bottom !== lastState.bottom ||
      left !== lastState.left ||
      right !== lastState.right ||
      appH !== lastState.appH
    );
    lastState = { top, right, bottom, left, appH, standalone };

    if (changed) {
      for (let i = 0; i < listeners.length; i++) {
        try { listeners[i](lastState); } catch {}
      }
    }
    return lastState;
  }

  // iOS PWA コールドスタートで env() が 0 のまま固まるケース向け 1F リフレッシュ
  function nudgeViewportCoverOnce() {
    if (!isStandalone()) return;
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isIOS) return;
    const ins = measureEnvInsets();
    if (ins.top > 0 || ins.bottom > 0) return;
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const orig = meta.getAttribute('content') || '';
    if (!orig.includes('viewport-fit=cover')) return;
    meta.setAttribute('content', orig.replace('viewport-fit=cover', 'viewport-fit=auto'));
    window.requestAnimationFrame(function () {
      meta.setAttribute('content', orig);
      window.setTimeout(apply, 60);
    });
  }

  function init() {
    apply();
    window.setTimeout(function () {
      nudgeViewportCoverOnce();
      apply();
    }, 100);
    window.setTimeout(apply, 500);
    window.setTimeout(apply, 1000);

    window.addEventListener('resize', apply, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', apply, { passive: true });
      window.visualViewport.addEventListener('scroll', function () {
        if (window.scrollY !== 0) window.scrollTo(0, 0);
      }, { passive: true });
    }
    window.addEventListener('orientationchange', function () {
      if (orientTimer) window.clearTimeout(orientTimer);
      apply();
      window.setTimeout(apply, 220);
      orientTimer = window.setTimeout(apply, 600);
    }, { passive: true });
    window.addEventListener('pageshow', apply, { passive: true });
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function get() {
    return Object.assign({}, lastState);
  }

  return Object.freeze({ init, apply, onChange, get });
})();
