'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // Persistent 5-Tab Navigation (Party + Growth + Gear unified under "キャラ"!)
  const NAV_ITEMS = [
    { id: 'home',   label: 'ホーム', icon: 'ic_star' },
    { id: 'quest',  label: '出撃',   icon: 'cls_1' },
    { id: 'chara',  label: 'キャラ', icon: 'race_0' },
    { id: 'summon', label: '召喚',   icon: 'ic_gem' },
    { id: 'other',  label: 'その他', icon: 'ic_auto' }
  ];

  let route = 'home'; // 'home' | 'quest' | 'prep' | 'battle' | 'result' | 'chara' | 'summon' | 'other'
  let otherSub = 'codex'; // 'codex' | 'settings'
  let lastResult = null;
  let headerEl, contentEl, navEl;

  function renderNav() {
    G.DOM.clear(navEl);
    // STRICTLY HIDE NAV DURING BATTLE so party/gear CANNOT be altered mid-combat!
    if (route === 'battle') {
      navEl.classList.add('is-hidden');
      return;
    }
    navEl.classList.remove('is-hidden');

    const activeNav = (route === 'prep' || route === 'result') ? 'quest' : route;
    NAV_ITEMS.forEach((item) => {
      const btn = G.DOM.el('button', 'nav-btn' + (activeNav === item.id ? ' is-active' : ''));
      btn.appendChild(G.DOM.makeIcon(item.icon, 16));
      btn.appendChild(G.DOM.el('span', '', item.label));
      btn.addEventListener('click', () => {
        if (route === item.id) return;
        G.Audio.playSe('tap');
        navigate(item.id);
      });
      navEl.appendChild(btn);
    });
  }

  function renderOther() {
    G.DOM.clear(headerEl);
    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', otherSub === 'codex' ? '図鑑' : '設定'));
    headerEl.appendChild(hbar);

    const tabs = G.DOM.el('div', 'subtabs');
    [['codex', '図鑑'], ['settings', '設定']].forEach(([k, label]) => {
      const b = G.DOM.el('button', 'subtab-btn' + (otherSub === k ? ' is-active' : ''), label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        if (otherSub !== k) contentEl.scrollTop = 0;
        otherSub = k;
        renderOther();
      });
      tabs.appendChild(b);
    });
    headerEl.appendChild(tabs);

    if (otherSub === 'codex') {
      G.UICodex.renderStickyTabs(headerEl, renderOther);
    }

    G.DOM.renderPreserveScroll(contentEl, (wrap) => {
      if (otherSub === 'codex') {
        G.UICodex.render(wrap, renderOther);
      } else {
        const hud = document.getElementById('top-hud');
        const detail = document.getElementById('top-detail-overlay');
        const order = document.getElementById('top-order-bar');
        detail.classList.add('is-hidden');
        order.classList.add('is-hidden');
        G.DOM.clear(hud);
        hud.appendChild(G.DOM.el('div', 'top-hud-left', '環境設定・記録管理'));
        G.Guard.setTheme('orbital');
        G.Renderer.setMode('home');
        G.UISettings.render(wrap, renderOther);
      }
    });
    G.Audio.setBgm('home');
  }

  function refreshCurrent() {
    renderNav();
    if (route === 'home') G.UIHome.render(headerEl, contentEl);
    else if (route === 'quest') G.UIQuest.renderQuest(headerEl, contentEl);
    else if (route === 'prep') G.UIQuest.renderPrep(G.UIQuest.getPrepStage(), headerEl, contentEl);
    else if (route === 'battle') G.UIBattle.renderBattle(headerEl, contentEl);
    else if (route === 'result') G.UIBattle.renderResult(lastResult, headerEl, contentEl);
    else if (route === 'chara') G.UIChara.render(headerEl, contentEl);
    else if (route === 'summon') G.UISummon.render(headerEl, contentEl);
    else if (route === 'other') renderOther();
  }

  function navigate(nextRoute) {
    if (route === 'home' && nextRoute !== 'home') G.UIHome.resetSelection();
    if (route === 'battle' && nextRoute !== 'battle') G.Battle.clear();
    route = nextRoute;
    contentEl.scrollTop = 0;
    refreshCurrent();
  }

  function openPrep(stageInfo) {
    route = 'prep';
    contentEl.scrollTop = 0;
    renderNav();
    G.UIQuest.renderPrep(stageInfo, headerEl, contentEl);
  }

  function startBattle(stageInfo) {
    route = 'battle';
    renderNav();
    G.Battle.setCallbacks(
      () => { if (route === 'battle') G.UIBattle.syncLiveBars(); },
      (res) => {
        lastResult = res;
        route = 'result';
        renderNav();
        G.UIBattle.renderResult(res, headerEl, contentEl);
      }
    );
    G.Battle.start(stageInfo);
    G.Renderer.setMode('battle');
    G.UIBattle.renderBattle(headerEl, contentEl);
  }

  async function boot() {
    G.Guard.init();
    G.Audio.init();
    headerEl = document.getElementById('bottom-header');
    contentEl = document.getElementById('bottom-content');
    navEl = document.getElementById('bottom-nav');

    // Bind non-tap horizontal swipe shortcuts on the bottom control deck
    G.Guard.bindSwipe(contentEl,
      () => {
        if (route === 'quest') { G.Audio.playSe('tap'); G.UIQuest.swipeMode(1); }
        else if (route === 'chara') { G.Audio.playSe('tap'); G.UIChara.swipeSubTab(1); }
        else if (route === 'other') { G.Audio.playSe('tap'); otherSub = otherSub === 'codex' ? 'settings' : 'codex'; renderOther(); }
      },
      () => {
        if (route === 'quest') { G.Audio.playSe('tap'); G.UIQuest.swipeMode(-1); }
        else if (route === 'chara') { G.Audio.playSe('tap'); G.UIChara.swipeSubTab(-1); }
        else if (route === 'other') { G.Audio.playSe('tap'); otherSub = otherSub === 'codex' ? 'settings' : 'codex'; renderOther(); }
      }
    );

    await G.State.init();
    G.Renderer.init(() => {
      G.DOM.flushPendingCanvases();
    });

    // Boot directly into Home screen (NO unnecessary Title Screen!)
    navigate('home');
  }

  G.Main = {
    navigate,
    openPrep,
    startBattle,
    refreshCurrent
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.GAME);
