(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  const MODES = [
    { id: 'main',     label: 'メイン' },
    { id: 'training', label: '鍛錬場' },
    { id: 'arena',    label: '闘技場' },
    { id: 'event',    label: 'イベント' },
    { id: 'raid',     label: 'レイド' },
    { id: 'wb',       label: 'WB(8人)' }
  ];

  let activeMode = 'main';
  let raidLvSel = 1;
  let trainGroupIdx = 0;
  let trainTier = 1;
  let eventViewShop = false;

  function switchMode(dir) {
    const idx = MODES.findIndex(function (m) { return m.id === activeMode; });
    activeMode = MODES[(idx + dir + MODES.length) % MODES.length].id;
    G.Audio.playSe('tap');
    G.Gestures.resetScroll();
    G.UI.renderCurrent();
  }

  // Ultra-Slim 1-Row Pre-Battle Options Bar (Saves ~90px of vertical scroll!)
  function renderPreBattlePrefs(body) {
    const prefs = G.State.get().sortiePrefs;
    const bar = D.el('div', 'compact-prefs-bar');
    const left = D.el('div', 'row-inline');
    left.appendChild(D.btn('周回:' + (prefs.autoRepeat ? 'ON' : 'OFF'), 'is-sm' + (prefs.autoRepeat ? ' is-active' : ''), function () {
      prefs.autoRepeat = !prefs.autoRepeat;
      G.State.scheduleSave();
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }, 'ico_repeat'));

    left.appendChild(D.btn('自動売却:' + (prefs.autoSell ? prefs.autoSellMaxRarity + '以下' : 'OFF'), 'is-sm' + (prefs.autoSell ? ' is-active' : ''), function () {
      prefs.autoSell = !prefs.autoSell;
      G.State.scheduleSave();
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }, 'ico_coin'));
    bar.appendChild(left);

    if (prefs.autoSell) {
      const right = D.el('div', 'row-inline');
      ['N', 'R', 'SR'].forEach(function (r) {
        right.appendChild(D.btn(r, 'is-sm' + (prefs.autoSellMaxRarity === r ? ' is-active' : ''), function () {
          prefs.autoSellMaxRarity = r;
          G.State.scheduleSave();
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        }));
      });
      right.appendChild(D.btn(prefs.autoSellOnlyNormal ? '一般' : '全種', 'is-sm', function () {
        prefs.autoSellOnlyNormal = !prefs.autoSellOnlyNormal;
        G.State.scheduleSave();
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
      }));
      bar.appendChild(right);
    }
    body.appendChild(bar);
  }

  function renderMain(body, pin) {
    const st = G.State.get();
    const prefs = st.sortiePrefs;
    const areaObj = G.STAGES.MAIN_AREAS[prefs.selectedArea - 1] || G.STAGES.MAIN_AREAS[0];
    const bossDef = G.ENEMY_MAP[areaObj.bossId];
    const areaMaxLv = areaObj.recLv + 18;
    const areaCaps = G.Content.getStageGrowthCaps(areaMaxLv, 'main');

    G.State.setTheme(areaObj.theme);
    G.Renderer.setMode('camp');
    G.TopStage.renderSortieHud({
      title: areaObj.name,
      sub1: 'ドロップ：' + (areaObj.setLabel || '') + ' ／ ボス：' + (bossDef ? bossDef.name : ''),
      sub2: '全10ステージ×4WAVE（目安戦力 ' + G.Content.getRecommendedPower(areaObj.recLv, 'main') + '〜' + G.Content.getRecommendedPower(areaMaxLv, 'main') + '）',
      caps: areaCaps,
      isWb: false
    });

    // Compact 6x1 Single-Row Area Selector (Pinned cleanly above stage list!)
    const areaGrid = D.el('div', 'grid-6x1');
    for (let i = 0; i < G.STAGES.MAIN_AREAS.length; i++) {
      const a = G.STAGES.MAIN_AREAS[i];
      const unlocked = i === 0 || st.progress.mainCleared >= i * 10;
      const b = D.btn('第' + a.id, 'is-sm' + (prefs.selectedArea === a.id ? ' is-active' : ''), function () {
        prefs.selectedArea = a.id;
        G.State.scheduleSave();
        G.Gestures.resetScroll();
        G.UI.renderCurrent();
      }, unlocked ? null : 'ico_lock');
      if (!unlocked) b.disabled = true;
      areaGrid.appendChild(b);
    }
    (pin || body).appendChild(areaGrid);

    // Compact 2-Column Stage Grid (All 10 stages in just 5 rows!)
    const grid = D.el('div', 'card-grid-2');
    for (let s = 1; s <= 10; s++) {
      const globalNum = (areaObj.id - 1) * 10 + s;
      const canPlay = globalNum <= st.progress.mainCleared + 1;
      const cleared = globalNum <= st.progress.mainCleared;
      const stageLv = areaObj.recLv + (s - 1) * 2;
      const recPow = G.Content.getRecommendedPower(stageLv, 'main');
      const caps = G.Content.getStageGrowthCaps(stageLv, 'main');

      const tile = D.el('div', 'stage-tile' + (s === 10 ? ' is-boss' : ''));
      const r1 = D.el('div', 'row-between');
      r1.appendChild(D.el('span', s === 10 ? 'txt-hi' : '', areaObj.id + '-' + s + (s === 10 ? ' ボス' : '')));
      if (cleared) r1.appendChild(D.el('span', 'txt-good', '済'));
      tile.appendChild(r1);

      tile.appendChild(D.el('div', 'rpg-sub', '戦力' + recPow + ' / 上限+' + caps.atk));

      const goBtn = D.btn(canPlay ? '出撃' : '未解放', canPlay ? 'is-sm is-primary' : 'is-sm', function () {
        G.UI.startBattle({ mode: 'main', area: areaObj.id, stage: s });
      }, canPlay ? 'ico_battle' : 'ico_lock');
      if (!canPlay) goBtn.disabled = true;
      tile.appendChild(goBtn);
      grid.appendChild(tile);
    }
    body.appendChild(grid);
  }

  function renderTraining(body) {
    const lv = trainTier === 1 ? 10 : trainTier === 2 ? 34 : 62;
    const caps = G.Content.getStageGrowthCaps(lv, 'training');
    G.State.setTheme('arena');
    G.Renderer.setMode('camp');
    G.TopStage.renderSortieHud({
      title: '鍛錬場（成長率・経験値アップ）',
      sub1: '難易度：' + (trainTier === 1 ? '初級' : trainTier === 2 ? '中級' : '上級') + ' ／ 目安戦力 ' + G.Content.getRecommendedPower(lv, 'training'),
      sub2: '一致する属性・種族・クラスの仲間は成長確率と獲得経験値が大幅上昇',
      caps: caps,
      isWb: false
    });

    const gRow = D.el('div', 'filter-row');
    for (let i = 0; i < G.STAGES.TRAINING_GROUPS.length; i++) {
      const grp = G.STAGES.TRAINING_GROUPS[i];
      gRow.appendChild(D.btn(grp.label, 'is-sm' + (trainGroupIdx === i ? ' is-active' : ''), function () {
        trainGroupIdx = i;
        G.UI.renderCurrent();
      }));
    }
    [{ t: 1, n: '初級' }, { t: 2, n: '中級' }, { t: 3, n: '上級' }].forEach(function (o) {
      gRow.appendChild(D.btn(o.n, 'is-sm' + (trainTier === o.t ? ' is-active' : ''), function () {
        trainTier = o.t;
        G.UI.renderCurrent();
      }));
    });
    body.appendChild(gRow);

    const items = G.STAGES.TRAINING_GROUPS[trainGroupIdx].items;
    const grid = D.el('div', 'card-grid-2');
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const tile = D.el('div', 'stage-tile');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.icon(it.icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', it.name.replace('の鍛錬場', '')));
      tile.appendChild(l);
      tile.appendChild(D.btn('出撃', 'is-sm is-primary', function () {
        G.UI.startBattle({
          mode: 'training',
          tier: trainTier,
          trainingName: it.name,
          filterType: it.filterType,
          filterVal: it.filterVal
        });
      }, 'ico_battle'));
      grid.appendChild(tile);
    }
    body.appendChild(grid);
  }

  function renderArena(body) {
    const st = G.State.get();
    G.State.setTheme('arena');
    G.Renderer.setMode('camp');
    G.TopStage.renderSortieHud({
      title: '王都の大闘技場（ソロ模擬戦）',
      sub1: '最高到達：' + (st.progress.arenaRank <= 10 ? '第' + st.progress.arenaRank + '階級' : '未挑戦') + ' ／ 闘技覇者セット入手',
      sub2: '強豪チームに挑み速度特化装備と高い成長上限を狙え',
      caps: G.Content.getStageGrowthCaps(85, 'arena'),
      isWb: false
    });

    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.STAGES.ARENA_RANKS.length; i++) {
      const rk = G.STAGES.ARENA_RANKS[i];
      const cleared = st.progress.arenaRank <= rk.rank;
      const recPow = G.Content.getRecommendedPower(rk.lv, 'arena');
      const card = D.el('div', 'item-card compact-card');
      const r = D.el('div', 'row-between');
      const l = D.el('span', 'row-inline');
      l.appendChild(D.el('span', '', rk.name));
      l.appendChild(D.el('span', 'rpg-sub', '戦力' + recPow));
      if (cleared) l.appendChild(D.el('span', 'txt-good', '制覇'));
      r.appendChild(l);
      r.appendChild(D.btn('挑戦', 'is-sm is-primary', function () {
        G.UI.startBattle({ mode: 'arena', rank: rk.rank });
      }, 'ico_battle'));
      card.appendChild(r);
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderEvent(body) {
    const st = G.State.get();
    const prefs = st.sortiePrefs;
    const ev = G.STAGES.EVENTS.find(function (e) { return e.id === prefs.activeEventId; }) || G.STAGES.EVENTS[0];
    const maxStageLv = ev.stages[ev.stages.length - 1].lv;
    G.State.setTheme(ev.theme);
    G.Renderer.setMode('camp');
    G.TopStage.renderSortieHud({
      title: ev.name + '（' + ev.tokenName + ' ' + (st.eventTokens[ev.id] || 0) + '）',
      sub1: ev.desc,
      sub2: '専用装備「祭典祝賀セット」や星結晶・覚醒結晶を交換可能',
      caps: G.Content.getStageGrowthCaps(maxStageLv, 'event'),
      isWb: false
    });

    const swRow = D.el('div', 'filter-row');
    for (let i = 0; i < G.STAGES.EVENTS.length; i++) {
      const eItem = G.STAGES.EVENTS[i];
      swRow.appendChild(D.btn(eItem.name, 'is-sm' + (ev.id === eItem.id ? ' is-active' : ''), function () {
        prefs.activeEventId = eItem.id;
        G.State.scheduleSave();
        G.UI.renderCurrent();
      }));
    }
    swRow.appendChild(D.btn(eventViewShop ? '出撃一覧' : '交換所', 'is-sm is-primary', function () {
      eventViewShop = !eventViewShop;
      G.UI.renderCurrent();
    }));
    body.appendChild(swRow);

    const list = D.el('div', 'card-list');
    if (eventViewShop) {
      for (let i = 0; i < G.STAGES.EVENT_SHOP.length; i++) {
        const sh = G.STAGES.EVENT_SHOP[i];
        const card = D.el('div', 'item-card compact-card');
        const r = D.el('div', 'row-between');
        r.appendChild(D.el('span', '', sh.name));
        r.appendChild(D.btn('交換(' + sh.cost + ')', 'is-sm is-primary', function () {
          const curTok = st.eventTokens[ev.id] || 0;
          if (curTok < sh.cost) { D.toast(ev.tokenName + 'が不足しています'); return; }
          st.eventTokens[ev.id] = curTok - sh.cost;
          if (sh.kind === 'gems') st.gems += sh.val;
          else if (sh.kind === 'mats') st.mats += sh.val;
          else if (sh.kind === 'shards') st.shards += sh.val;
          else if (sh.kind === 'gear') G.State.addLootGear(sh.tplId, sh.rarity, false);
          G.State.scheduleSave();
          G.Audio.playSe('confirm');
          D.toast(sh.name + ' を交換しました！');
          G.UI.renderCurrent();
        }));
        card.appendChild(r);
        card.appendChild(D.el('div', 'rpg-sub', sh.desc));
        list.appendChild(card);
      }
    } else {
      for (let i = 0; i < ev.stages.length; i++) {
        const sObj = ev.stages[i];
        const recPow = G.Content.getRecommendedPower(sObj.lv, 'event');
        const caps = G.Content.getStageGrowthCaps(sObj.lv, 'event');
        const card = D.el('div', 'item-card compact-card');
        const r = D.el('div', 'row-between');
        r.appendChild(D.el('span', '', sObj.name + '（戦力' + recPow + '・上限+' + caps.atk + '）'));
        r.appendChild(D.btn('出撃', 'is-sm is-primary', function () {
          G.UI.startBattle({ mode: 'event', eventId: ev.id, stage: i + 1 });
        }, 'ico_battle'));
        card.appendChild(r);
        list.appendChild(card);
      }
    }
    body.appendChild(list);
  }

  function renderRaid(body) {
    const st = G.State.get();
    const lv = 24 + (raidLvSel - 1) * 8;
    const caps = G.Content.getStageGrowthCaps(lv, 'raid');
    G.State.setTheme('raid');
    G.Renderer.setMode('camp');
    G.TopStage.renderSortieHud({
      title: '6属性災竜レイド（段階 ' + raidLvSel + '/10）',
      sub1: 'ドロップ：災竜討伐セット ／ 目安戦力 ' + G.Content.getRecommendedPower(lv, 'raid'),
      sub2: '長押しで災竜の詳細をプレビュー可能',
      caps: caps,
      isWb: false
    });

    const lvGrid = D.el('div', 'grid-5x2');
    for (let n = 1; n <= 10; n++) {
      (function (k) {
        lvGrid.appendChild(D.btn('Lv.' + k, 'is-sm' + (raidLvSel === k ? ' is-active' : ''), function () {
          raidLvSel = k;
          G.UI.renderCurrent();
        }));
      })(n);
    }
    body.appendChild(lvGrid);

    const grid = D.el('div', 'card-grid-2');
    for (let i = 0; i < G.STAGES.RAIDS.length; i++) {
      const rd = G.STAGES.RAIDS[i];
      const maxClr = st.progress.raidCleared[rd.element] || 0;
      const tile = D.el('div', 'stage-tile');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.icon(C.ELEMENT_MAP[rd.element].icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', rd.name.split('：')[1] || rd.name));
      tile.appendChild(l);
      tile.appendChild(D.el('div', 'rpg-sub', '最高 ' + maxClr + '/10'));
      tile.appendChild(D.btn('Lv.' + raidLvSel + ' 討伐', 'is-sm is-primary', function () {
        G.UI.startBattle({ mode: 'raid', raidId: rd.id, raidLv: raidLvSel });
      }, 'ico_battle'));
      G.Gestures.bindLongPress(tile, function () {
        G.TopStage.renderEnemyPreview(rd.bossId);
      });
      grid.appendChild(tile);
    }
    body.appendChild(grid);
  }

  function renderWb(body) {
    const st = G.State.get();
    const p8 = G.State.getActiveParty(true);
    const caps = G.Content.getStageGrowthCaps(65, 'wb');
    G.State.setTheme('raid');
    G.Renderer.setMode('camp');
    G.TopStage.renderSortieHud({
      title: 'ワールドボス（8人編成決戦）',
      sub1: '出撃人数：' + p8.length + '/8人 ／ ドロップ：巨神核装セット',
      sub2: '目安戦力 ' + G.Content.getRecommendedPower(65, 'wb') + '（長押しで巨神の詳細表示）',
      caps: caps,
      isWb: true
    });

    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.STAGES.WORLD_BOSSES.length; i++) {
      const wb = G.STAGES.WORLD_BOSSES[i];
      const card = D.el('div', 'item-card compact-card');
      const r = D.el('div', 'row-between');
      const l = D.el('span', 'row-inline');
      l.appendChild(D.rarityBadge('MR'));
      l.appendChild(D.el('span', '', wb.name));
      if (st.progress.wbCleared[wb.id]) l.appendChild(D.el('span', 'txt-good', '済'));
      r.appendChild(l);
      r.appendChild(D.btn('8人出撃', 'is-sm is-primary', function () {
        G.UI.startBattle({ mode: 'wb', wbId: wb.id });
      }, 'ico_battle'));
      card.appendChild(r);
      card.appendChild(D.el('div', 'rpg-sub', wb.ruleText));
      G.Gestures.bindLongPress(card, function () {
        G.TopStage.renderEnemyPreview(wb.bossId);
      });
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function render(body, pinned) {
    const unlocks = G.Content.getUnlocks();
    const st = G.State.get();
    const pin = pinned || body;
    G.Gestures.setSwipeHandler(switchMode);

    const tabBar = D.el('div', 'grid-3x2');
    for (let i = 0; i < MODES.length; i++) {
      const m = MODES[i];
      const b = D.el('button', 'sub-tab' + (activeMode === m.id ? ' is-active' : ''), m.label);
      b.type = 'button';
      (function (mid) {
        b.addEventListener('click', function () {
          G.Audio.playSe('tap');
          activeMode = mid;
          G.Gestures.resetScroll();
          G.UI.renderCurrent();
        });
      })(m.id);
      tabBar.appendChild(b);
    }
    pin.appendChild(tabBar);

    renderPreBattlePrefs(pin);

    if (!unlocks[activeMode]) {
      G.Renderer.setMode('camp');
      G.TopStage.renderCampHud();
      const gates = {
        training: { need: 10, title: '鍛錬場（属性・種族・クラス別）', reward: '一致キャラの成長確率・経験値が大幅アップ！' },
        arena:    { need: 10, title: '王都の大闘技場（ソロ模擬戦）',   reward: '10階級の強豪に挑み、速度特化の闘技覇者セットを入手！' },
        event:    { need: 20, title: 'イベント領域＆交換所（3種常設）', reward: 'イベント証で星結晶・覚醒結晶・祭典祝賀セットと交換！' },
        raid:     { need: 30, title: '6属性災竜レイド（段階1〜10）',   reward: '6属性の災竜を討伐し、火力特化の災竜討伐セットを入手！' },
        wb:       { need: 40, title: 'ワールドボス（8人編成決戦）',     reward: '3巨神へ8人で挑み、最強の巨神核装セットを狙え！' }
      };
      const gInfo = gates[activeMode];
      const box = D.el('div', 'rpg-box anim-pop-in');
      box.appendChild(D.el('div', 'rpg-title', gInfo.title));
      const rem = Math.max(0, gInfo.need - st.progress.mainCleared);
      box.appendChild(D.el('div', '', '解放条件：メイン ' + Math.floor(gInfo.need / 10) + '-10 踏破（現在 ' + st.progress.mainCleared + '/' + gInfo.need + '・あと' + rem + '）'));
      box.appendChild(D.el('div', 'rpg-sub', gInfo.reward));
      body.appendChild(box);
      return;
    }

    if (activeMode === 'main') renderMain(body, pin);
    else if (activeMode === 'training') renderTraining(body);
    else if (activeMode === 'arena') renderArena(body);
    else if (activeMode === 'event') renderEvent(body);
    else if (activeMode === 'raid') renderRaid(body);
    else if (activeMode === 'wb') renderWb(body);
  }

  G.ScreenSortie = { render };
})(window.G = window.G || {});
