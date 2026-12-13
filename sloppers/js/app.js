(function (SL) {
  'use strict';

  var D = SL.DOM;
  var currentTab = 'quest'; // Integrated 5 Tabs: 'quest' | 'chara' | 'summon' | 'codex' | 'settings'
  var subScreen = null;     // null | 'prep' | 'battle' | 'result'
  var lastResult = null;
  var currentTheme = 'road';
  var battleRefreshPending = false;

  var bottomBody = null;
  var navBar = null;
  var toastEl = null;
  var toastTimer = null;

  // Integrated 5-Tab Bottom Navigation (Home + Sortie merged into '出撃'!)
  var TABS = [
    { id: 'quest',    label: '出撃',   ic: 0 },
    { id: 'chara',    label: 'キャラ', ic: 1 },
    { id: 'summon',   label: '召喚',   ic: 2 },
    { id: 'codex',    label: '図鑑',   ic: 3 },
    { id: 'settings', label: '設定',   ic: 4 }
  ];

  function setTheme(themeKey) {
    var t = SL.DataCore.THEMES[themeKey] || SL.DataCore.THEMES.road;
    if (currentTheme === themeKey) return;
    currentTheme = themeKey;
    var shell = document.getElementById('app-shell');
    if (!shell) return;
    Object.keys(SL.DataCore.THEMES).forEach(function (k) {
      shell.classList.remove(SL.DataCore.THEMES[k].cls);
    });
    shell.classList.add(t.cls);
  }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = String(msg);
    toastEl.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 2200);
  }

  function renderNav() {
    D.clear(navBar);
    var inBattle = (subScreen === 'battle');
    TABS.forEach(function (t) {
      var isAct = !subScreen && currentTab === t.id;
      var btn = D.el('button', 'nav-btn' + (isAct ? ' is-active' : '') + (inBattle ? ' is-locked' : ''), '', { disabled: inBattle });
      btn.appendChild(D.icon(t.ic, 5, 'ico-lg'));
      btn.appendChild(D.el('span', '', t.label));
      btn.addEventListener('click', function () {
        if (inBattle) return;
        SL.Audio.playSe('tap');
        setTab(t.id);
      });
      navBar.appendChild(btn);
    });
  }

  function renderActiveScreen() {
    SL.ScreensC.closeCodexSheet();
    renderNav();
    if (subScreen === 'prep') { SL.ScreensA.renderPrep(bottomBody); return; }
    if (subScreen === 'battle') { SL.ScreensC.renderBattleUI(bottomBody); return; }
    if (subScreen === 'result') { SL.ScreensC.renderResult(bottomBody, lastResult); return; }

    if (currentTab === 'quest') { SL.Audio.playBgm('home'); SL.ScreensA.renderQuest(bottomBody); }
    else if (currentTab === 'chara') { SL.Audio.playBgm('home'); SL.ScreensB.renderChara(bottomBody); }
    else if (currentTab === 'summon') { SL.Audio.playBgm('summon'); SL.ScreensC.renderSummon(bottomBody); }
    else if (currentTab === 'codex') { SL.Audio.playBgm('home'); SL.ScreensC.renderCodex(bottomBody); }
    else if (currentTab === 'settings') { SL.Audio.playBgm('home'); SL.ScreensC.renderSettings(bottomBody); }
  }

  function setTab(tabId) {
    if (subScreen === 'battle') return;
    if (tabId === 'home') tabId = 'quest'; // Legacy safety fallback
    SL.ScreensA.resetSubOverlays();
    subScreen = null;
    currentTab = tabId;
    renderActiveScreen();
  }

  function showSubScreen(name) {
    subScreen = name;
    renderActiveScreen();
  }

  function launchBattle(stage, partyIds) {
    SL.ScreensA.resetSubOverlays();
    SL.ScreensC.closeCodexSheet();
    setTheme(stage.theme);
    subScreen = 'battle';
    SL.Battle.start(stage, partyIds, {
      repeatCount: 1,
      onUpdate: function () {
        if (subScreen !== 'battle' || battleRefreshPending) return;
        battleRefreshPending = true;
        requestAnimationFrame(function () {
          battleRefreshPending = false;
          // ZERO-FLICKER differential patch instead of full DOM tear-down!
          if (subScreen === 'battle') SL.ScreensC.patchBattleUI();
        });
      },
      onAutoRestart: function () {
        if (subScreen === 'battle') SL.ScreensC.renderBattleUI(bottomBody);
      },
      onEnd: function (res) {
        lastResult = res;
        subScreen = 'result';
        renderActiveScreen();
      }
    });
    SL.Renderer.setScene({ mode: 'battle', bgSheet: stage.bgSheet, bgIdx: stage.bgIdx });
    renderActiveScreen();
  }

  // Service Worker Registration (STRICTLY http:/https: only — skipped on file:// & Capacitor/WKWebView!)
  function registerServiceWorker() {
    var proto = window.location.protocol;
    var isCapacitor = !!(window.Capacitor || proto === 'capacitor:' || proto === 'ionic:');
    if (isCapacitor || (proto !== 'http:' && proto !== 'https:')) return;
    if (!('serviceWorker' in navigator)) return;

    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(function (reg) {
        try { reg.update(); } catch (e) {}
      })
      .catch(function () {});
  }

  function boot() {
    bottomBody = document.getElementById('bottom-body');
    navBar = document.getElementById('nav-bar');
    toastEl = document.getElementById('toast-box');

    SL.Input.init();
    SL.UITop.init();
    SL.Renderer.init(document.getElementById('stage-canvas'));
    registerServiceWorker();

    SL.State.init().then(function (status) {
      setTheme('road');
      // Straight to Integrated Sortie Hub (NO title screen!)
      setTab('quest');
      if (status === 'recovered') toast('破損を検知したため予備記録から復旧しました');
      else if (status === 'tampered') toast('記録の整合性異常を検知し初期化しました');
    });
  }

  SL.App = {
    setTab: setTab,
    getTab: function () { return currentTab; },
    showSubScreen: showSubScreen,
    launchBattle: launchBattle,
    setTheme: setTheme,
    toast: toast
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.SL = window.SL || {});
