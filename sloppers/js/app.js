(function (SL) {
  'use strict';

  var D = SL.DOM;
  var currentTab = 'home'; // 'home' | 'quest' | 'chara' | 'summon' | 'codex' | 'settings'
  var subScreen = null;    // null | 'prep' | 'battle' | 'result'
  var lastResult = null;
  var currentTheme = 'road';
  var battleRefreshPending = false;

  var bottomBody = null;
  var navBar = null;
  var toastEl = null;
  var toastTimer = null;

  var TABS = [
    { id: 'home',     label: 'ホーム' },
    { id: 'quest',    label: '出撃' },
    { id: 'chara',    label: 'キャラ' },
    { id: 'summon',   label: '召喚' },
    { id: 'codex',    label: '図鑑' },
    { id: 'settings', label: '設定' }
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
      var btn = D.el('button', 'nav-btn' + (isAct ? ' is-active' : '') + (inBattle ? ' is-locked' : ''), t.label, { disabled: inBattle });
      btn.addEventListener('click', function () {
        if (inBattle) return; // Strict combat lock: no switching to Chara/Party/Equip during battle!
        SL.Audio.playSe('tap');
        setTab(t.id);
      });
      navBar.appendChild(btn);
    });
  }

  function renderActiveScreen() {
    renderNav();
    if (subScreen === 'prep') { SL.ScreensA.renderPrep(bottomBody); return; }
    if (subScreen === 'battle') { SL.ScreensC.renderBattleUI(bottomBody); return; }
    if (subScreen === 'result') { SL.ScreensC.renderResult(bottomBody, lastResult); return; }

    if (currentTab === 'home') { SL.Audio.playBgm('home'); SL.ScreensA.renderHome(bottomBody); }
    else if (currentTab === 'quest') { SL.Audio.playBgm('home'); SL.ScreensA.renderQuest(bottomBody); }
    else if (currentTab === 'chara') { SL.Audio.playBgm('home'); SL.ScreensB.renderChara(bottomBody); }
    else if (currentTab === 'summon') { SL.Audio.playBgm('summon'); SL.ScreensC.renderSummon(bottomBody); }
    else if (currentTab === 'codex') { SL.Audio.playBgm('home'); SL.ScreensC.renderCodex(bottomBody); }
    else if (currentTab === 'settings') { SL.Audio.playBgm('home'); SL.ScreensC.renderSettings(bottomBody); }
  }

  function setTab(tabId) {
    if (subScreen === 'battle') return;
    subScreen = null;
    currentTab = tabId;
    renderActiveScreen();
  }

  function showSubScreen(name) {
    subScreen = name;
    renderActiveScreen();
  }

  function launchBattle(stage, partyIds) {
    setTheme(stage.theme);
    subScreen = 'battle';
    SL.Battle.start(stage, partyIds, {
      repeatCount: 1,
      onUpdate: function () {
        if (subScreen !== 'battle' || battleRefreshPending) return;
        battleRefreshPending = true;
        requestAnimationFrame(function () {
          battleRefreshPending = false;
          if (subScreen === 'battle') SL.ScreensC.renderBattleUI(bottomBody);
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
      // Straight to Home screen (NO unnecessary title screen!)
      setTab('home');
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
