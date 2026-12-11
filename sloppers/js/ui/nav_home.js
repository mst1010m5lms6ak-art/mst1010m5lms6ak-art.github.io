(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  const NAV_ITEMS = [
    { id: 'home',   label: 'ホーム', icon: 'ico_home' },
    { id: 'party',  label: '編成',   icon: 'ico_party' },
    { id: 'equip',  label: '装備',   icon: 'ico_slot_weapon' },
    { id: 'sortie', label: '出撃',   icon: 'ico_battle' },
    { id: 'summon', label: '召喚',   icon: 'ico_summon' }
  ];

  let currentScreen = 'home';
  let homePreviewCharId = null;

  function renderNav() {
    const nav = document.getElementById('bottom-nav');
    if (!nav) return;
    D.clear(nav);
    const locked = G.State.isBattleLocked();

    for (let i = 0; i < NAV_ITEMS.length; i++) {
      const item = NAV_ITEMS[i];
      const active = currentScreen === item.id;
      const b = D.el('button', 'nav-btn' + (active ? ' is-active' : '') + (locked ? ' is-locked' : ''));
      b.type = 'button';
      b.appendChild(D.icon(item.icon));
      b.appendChild(D.el('span', '', item.label));
      if (!locked) {
        (function (sid) {
          b.addEventListener('click', function () {
            G.Audio.playSe('tap');
            go(sid);
          });
        })(item.id);
      }
      nav.appendChild(b);
    }
  }

  function renderHeader(titleText) {
    const hdr = document.getElementById('screen-header');
    if (!hdr) return;
    D.clear(hdr);
    const locked = G.State.isBattleLocked();

    hdr.appendChild(D.el('div', 'rpg-title', titleText));

    const right = D.el('div', 'row-inline');
    if (!locked) {
      // ZERO duplicate-purpose buttons: when already on Codex or Settings, show as active indicator (disabled), never duplicate Home!
      const codexBtn = D.btn('図鑑', 'is-sm' + (currentScreen === 'codex' ? ' is-active' : ''), function () {
        if (currentScreen !== 'codex') go('codex');
      }, 'ico_codex');
      if (currentScreen === 'codex') codexBtn.disabled = true;

      const setBtn = D.btn('設定', 'is-sm' + (currentScreen === 'settings' ? ' is-active' : ''), function () {
        if (currentScreen !== 'settings') go('settings');
      }, 'ico_settings');
      if (currentScreen === 'settings') setBtn.disabled = true;

      right.appendChild(codexBtn);
      right.appendChild(setBtn);
    } else {
      right.appendChild(D.el('span', 'tag-chip is-hi', '戦闘進行中'));
    }
    hdr.appendChild(right);
  }

  function renderHome(body) {
    const st = G.State.get();
    const p4 = G.State.getActiveParty(false);
    const syns = G.Calc.getActiveSynergies(p4);
    const unlocks = G.Content.getUnlocks();

    if (homePreviewCharId) {
      G.TopStage.renderCharPreview(homePreviewCharId);
    } else {
      G.Renderer.setMode('camp');
      G.TopStage.renderCampHud();
    }

    // 1. Currencies Bar (Clear labels for all 4 currencies!)
    const curBox = D.el('div', 'rpg-box');
    curBox.appendChild(D.currencyBar(true));
    body.appendChild(curBox);

    // 2. Active 4-Hero Party Showcase + Compact Synergy Chips + Instant Next-Stage Sortie (All visible ABOVE FOLD on 390x844!)
    const partyBox = D.el('div', 'rpg-box');
    const pHead = D.el('div', 'row-between');
    pHead.appendChild(D.el('div', 'rpg-title', '出撃編成（タップで詳細）'));
    pHead.appendChild(D.el('span', 'tag-chip is-hi', '戦力 ' + G.Calc.computePartyPower(p4)));
    partyBox.appendChild(pHead);

    const grid = D.el('div', 'party-slots-4');
    for (let i = 0; i < 4; i++) {
      const cid = p4[i];
      const def = cid ? G.CHAR_MAP[cid] : null;
      const owned = cid ? st.ownedChars[cid] : null;
      const slot = D.el('button', 'party-slot' + (def ? ' is-filled' : '') + (homePreviewCharId === cid ? ' is-active' : ''));
      slot.type = 'button';
      if (def && owned) {
        const badgeRow = D.el('div', 'row-inline');
        badgeRow.appendChild(D.icon(C.ELEMENT_MAP[def.element].icon, 'px-icon-sm'));
        badgeRow.appendChild(D.el('span', 'rpg-sub', def.rarity));
        slot.appendChild(badgeRow);
        slot.appendChild(D.el('div', '', def.name));
        slot.appendChild(D.el('div', 'rpg-sub', 'Lv.' + owned.lv));
        (function (id) {
          slot.addEventListener('click', function () {
            G.Audio.playSe('tap');
            homePreviewCharId = homePreviewCharId === id ? null : id;
            G.Gestures.preserveScroll(function () { renderCurrent(); });
          });
        })(cid);
      } else {
        slot.appendChild(D.el('div', 'rpg-sub', '空き'));
      }
      grid.appendChild(slot);
    }
    partyBox.appendChild(grid);

    // Compact single-row Synergy badges
    const synRow = D.el('div', 'row-inline');
    if (syns.length > 0) {
      for (let i = 0; i < syns.length; i++) {
        synRow.appendChild(D.tagChip(syns[i].name, null, true));
      }
    } else {
      synRow.appendChild(D.el('span', 'rpg-sub', 'シナジー未発動'));
    }
    partyBox.appendChild(synRow);

    // Direct 1-tap Sortie into next un-cleared Main Stage (cleanly above the fold!)
    const nextArea = Math.min(6, Math.floor(st.progress.mainCleared / 10) + 1);
    const nextStage = Math.min(10, (st.progress.mainCleared % 10) + 1);
    const clearedAll = st.progress.mainCleared >= 60;
    if (!clearedAll) {
      partyBox.appendChild(D.el('div', 'divider-line'));
      const actRow = D.el('div', 'row-between');
      actRow.appendChild(D.el('span', 'rpg-sub', '次の未踏破：第' + nextArea + '領域 ' + nextArea + '-' + nextStage));
      actRow.appendChild(D.btn(nextArea + '-' + nextStage + ' へ即出撃', 'is-sm is-primary', function () {
        G.UI.startBattle({ mode: 'main', area: nextArea, stage: nextStage });
      }, 'ico_battle'));
      partyBox.appendChild(actRow);
    }
    body.appendChild(partyBox);

    // 3. Progression & Unlock Milestones
    const progBox = D.el('div', 'rpg-box');
    const prHead = D.el('div', 'row-between');
    prHead.appendChild(D.el('div', 'rpg-title', '領域踏破と解放状況'));
    prHead.appendChild(D.el('span', 'rpg-sub', st.progress.mainCleared + '/60 踏破'));
    progBox.appendChild(prHead);

    const milestones = [
      { label: '鍛錬場＆大闘技場', ok: unlocks.training, cond: '1-10踏破' },
      { label: 'イベント領域＆交換所', ok: unlocks.event, cond: '2-10踏破' },
      { label: '6属性災竜レイド', ok: unlocks.raid, cond: '3-10踏破' },
      { label: '8人編成ワールドボス', ok: unlocks.wb, cond: '4-10踏破' }
    ];
    for (let i = 0; i < milestones.length; i++) {
      const m = milestones[i];
      const row = D.el('div', 'row-between');
      row.appendChild(D.el('span', '', m.label));
      row.appendChild(D.tagChip(m.ok ? '解放済み' : m.cond, m.ok ? null : 'ico_lock', m.ok));
      progBox.appendChild(row);
    }
    body.appendChild(progBox);
  }

  function renderCurrent() {
    const body = document.getElementById('screen-body');
    if (!body) return;
    D.clear(body);
    G.Gestures.setSwipeHandler(null);
    G.Loop.setHighFps((currentScreen === 'battle' && G.Battle.isRunning()) || currentScreen === 'summon');

    const isResult = currentScreen === 'battle' && G.ScreenBattle && G.ScreenBattle.isShowingResult();
    const titles = {
      home: '拠点ホーム',
      party: '編成・育成',
      equip: '装備管理',
      sortie: '出撃・領域選択',
      battle: isResult ? '戦闘結果（リザルト）' : '戦闘中',
      summon: '星界召喚',
      codex: '冒険図鑑',
      settings: '環境設定'
    };
    renderHeader(titles[currentScreen] || '拠点ホーム');
    renderNav();

    if (currentScreen === 'home') renderHome(body);
    else if (currentScreen === 'party') G.ScreenParty.render(body);
    else if (currentScreen === 'equip') G.ScreenEquip.render(body);
    else if (currentScreen === 'sortie') G.ScreenSortie.render(body);
    else if (currentScreen === 'battle') G.ScreenBattle.render(body);
    else if (currentScreen === 'summon') G.ScreenSummon.render(body);
    else if (currentScreen === 'codex') G.ScreenCodex.render(body);
    else if (currentScreen === 'settings') G.ScreenSettings.render(body);

    window.requestAnimationFrame(G.Gestures.syncScrollbar);
  }

  function go(screenId) {
    if (G.State.isBattleLocked() && screenId !== 'battle') {
      D.toast('戦闘中は他の画面へ移動できません');
      return;
    }
    if (currentScreen !== screenId) {
      D.clearToast();
      homePreviewCharId = null;
      currentScreen = screenId;
      G.Gestures.resetScroll();
    }
    renderCurrent();
  }

  function startBattle(req) {
    currentScreen = 'battle';
    G.Gestures.resetScroll();
    G.ScreenBattle.launch(req);
    renderCurrent();
  }

  G.UI = {
    go,
    renderCurrent,
    startBattle,
    getCurrentScreen: function () { return currentScreen; }
  };
})(window.G = window.G || {});
