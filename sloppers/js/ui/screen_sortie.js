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

  const AREA_SETS = ['蒼穹魔導セット', '電脳疾走セット', '氷晶守護セット', '鋼鉄重装セット', '星間軌道セット', '星界聖域セット'];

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

  function renderPreBattlePrefs(body) {
    const prefs = G.State.get().sortiePrefs;
    const box = D.el('div', 'rpg-box-alt');
    box.appendChild(D.el('div', 'rpg-title', '出撃前オプション（周回・自動売却）'));

    const repRow = D.el('div', 'toggle-row');
    repRow.appendChild(D.el('span', '', '自動周回（戦闘中OFFで終了後リザルト）'));
    repRow.appendChild(D.btn(prefs.autoRepeat ? 'ON' : 'OFF', 'is-sm' + (prefs.autoRepeat ? ' is-active' : ''), function () {
      prefs.autoRepeat = !prefs.autoRepeat;
      G.State.scheduleSave();
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }, 'ico_repeat'));
    box.appendChild(repRow);

    const sellRow = D.el('div', 'toggle-row');
    sellRow.appendChild(D.el('span', '', 'ドロップ装備の自動売却'));
    sellRow.appendChild(D.btn(prefs.autoSell ? 'ON' : 'OFF', 'is-sm' + (prefs.autoSell ? ' is-active' : ''), function () {
      prefs.autoSell = !prefs.autoSell;
      G.State.scheduleSave();
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }, 'ico_coin'));
    box.appendChild(sellRow);

    if (prefs.autoSell) {
      const optRow = D.el('div', 'row-inline');
      ['N', 'R', 'SR'].forEach(function (r) {
        optRow.appendChild(D.btn(r + '以下', 'is-sm' + (prefs.autoSellMaxRarity === r ? ' is-active' : ''), function () {
          prefs.autoSellMaxRarity = r;
          G.State.scheduleSave();
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        }));
      });
      optRow.appendChild(D.btn(prefs.autoSellOnlyNormal ? '一般のみ' : '全装備', 'is-sm', function () {
        prefs.autoSellOnlyNormal = !prefs.autoSellOnlyNormal;
        G.State.scheduleSave();
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
      }));
      box.appendChild(optRow);
    }
    body.appendChild(box);
  }

  function renderMain(body) {
    const st = G.State.get();
    const prefs = st.sortiePrefs;
    const areaObj = G.STAGES.MAIN_AREAS[prefs.selectedArea - 1] || G.STAGES.MAIN_AREAS[0];
    G.State.setTheme(areaObj.theme);
    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    // Symmetrical 3x2 Grid for Main Areas 1..6!
    const areaGrid = D.el('div', 'grid-3x2');
    for (let i = 0; i < G.STAGES.MAIN_AREAS.length; i++) {
      const a = G.STAGES.MAIN_AREAS[i];
      const unlocked = i === 0 || st.progress.mainCleared >= i * 10;
      const b = D.btn('第' + a.id + '領域', 'is-sm' + (prefs.selectedArea === a.id ? ' is-active' : ''), function () {
        prefs.selectedArea = a.id;
        G.State.scheduleSave();
        G.Gestures.resetScroll();
        G.UI.renderCurrent();
      }, unlocked ? null : 'ico_lock');
      if (!unlocked) b.disabled = true;
      areaGrid.appendChild(b);
    }
    body.appendChild(areaGrid);

    const headBox = D.el('div', 'rpg-box');
    const setLabel = AREA_SETS[areaObj.id - 1] || '';
    const bossDef = G.ENEMY_MAP[areaObj.bossId];
    headBox.appendChild(D.el('div', 'rpg-title', areaObj.name));
    headBox.appendChild(D.el('div', 'rpg-sub', 'ドロップ：' + setLabel));
    headBox.appendChild(D.el('div', 'rpg-sub', '領域ボス：' + (bossDef ? bossDef.name : '')));
    body.appendChild(headBox);

    const list = D.el('div', 'card-list');
    for (let s = 1; s <= 10; s++) {
      const globalNum = (areaObj.id - 1) * 10 + s;
      const canPlay = globalNum <= st.progress.mainCleared + 1;
      const cleared = globalNum <= st.progress.mainCleared;
      const stageLv = areaObj.recLv + (s - 1) * 2;
      const card = D.el('div', 'item-card');
      const row = D.el('div', 'row-between');
      const left = D.el('div', 'row-inline');
      left.appendChild(D.el('span', '', areaObj.id + '-' + s + (s === 10 ? '【領域ボス】' : ' 4WAVE')));
      left.appendChild(D.el('span', 'rpg-sub', '推奨Lv.' + stageLv));
      if (cleared) left.appendChild(D.tagChip('踏破済', null, true));
      row.appendChild(left);

      const goBtn = D.btn(canPlay ? '出撃' : '未解放', canPlay ? 'is-sm is-primary' : 'is-sm', function () {
        G.UI.startBattle({ mode: 'main', area: areaObj.id, stage: s });
      }, canPlay ? 'ico_battle' : 'ico_lock');
      if (!canPlay) goBtn.disabled = true;
      row.appendChild(goBtn);
      card.appendChild(row);
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderTraining(body) {
    G.State.setTheme('arena');
    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    const gRow = D.el('div', 'row-inline');
    for (let i = 0; i < G.STAGES.TRAINING_GROUPS.length; i++) {
      const grp = G.STAGES.TRAINING_GROUPS[i];
      gRow.appendChild(D.btn(grp.label, 'is-sm' + (trainGroupIdx === i ? ' is-active' : ''), function () {
        trainGroupIdx = i;
        G.UI.renderCurrent();
      }));
    }
    body.appendChild(gRow);

    const tierRow = D.el('div', 'row-inline');
    tierRow.appendChild(D.el('span', 'rpg-sub', '難易度：'));
    [{ t: 1, n: '初級(Lv.10)' }, { t: 2, n: '中級(Lv.34)' }, { t: 3, n: '上級(Lv.62)' }].forEach(function (o) {
      tierRow.appendChild(D.btn(o.n, 'is-sm' + (trainTier === o.t ? ' is-active' : ''), function () {
        trainTier = o.t;
        G.UI.renderCurrent();
      }));
    });
    body.appendChild(tierRow);

    const items = G.STAGES.TRAINING_GROUPS[trainGroupIdx].items;
    const list = D.el('div', 'card-list');
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const card = D.el('div', 'item-card');
      const r1 = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.icon(it.icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', it.name));
      r1.appendChild(l);
      r1.appendChild(D.btn('出撃', 'is-sm is-primary', function () {
        G.UI.startBattle({
          mode: 'training',
          tier: trainTier,
          trainingName: it.name,
          filterType: it.filterType,
          filterVal: it.filterVal
        });
      }, 'ico_battle'));
      card.appendChild(r1);
      card.appendChild(D.el('div', 'rpg-sub', it.bonusDesc));
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderArena(body) {
    const st = G.State.get();
    G.State.setTheme('arena');
    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    const head = D.el('div', 'rpg-box');
    head.appendChild(D.el('div', 'rpg-title', '大闘技場コロッセオ（ソロ模擬戦）'));
    head.appendChild(D.el('div', 'rpg-sub', '最高到達：' + (st.progress.arenaRank <= 10 ? '第' + st.progress.arenaRank + '階級' : '未挑戦') + ' ／ 闘技覇者セット入手'));
    body.appendChild(head);

    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.STAGES.ARENA_RANKS.length; i++) {
      const rk = G.STAGES.ARENA_RANKS[i];
      const cleared = st.progress.arenaRank <= rk.rank;
      const card = D.el('div', 'item-card');
      const r = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.el('span', '', rk.name + ' (Lv.' + rk.lv + ')'));
      if (cleared) l.appendChild(D.tagChip('制覇', null, true));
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
    G.State.setTheme(ev.theme);
    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    const swRow = D.el('div', 'row-inline');
    for (let i = 0; i < G.STAGES.EVENTS.length; i++) {
      const eItem = G.STAGES.EVENTS[i];
      swRow.appendChild(D.btn(eItem.name, 'is-sm' + (ev.id === eItem.id ? ' is-active' : ''), function () {
        prefs.activeEventId = eItem.id;
        G.State.scheduleSave();
        G.UI.renderCurrent();
      }));
    }
    body.appendChild(swRow);

    const head = D.el('div', 'rpg-box');
    const hRow = D.el('div', 'row-between');
    hRow.appendChild(D.el('div', 'rpg-title', ev.name));
    hRow.appendChild(D.tagChip(ev.tokenName + ' ' + (st.eventTokens[ev.id] || 0), 'ico_gem', true));
    head.appendChild(hRow);
    head.appendChild(D.el('div', 'rpg-sub', ev.desc));
    head.appendChild(D.btn(eventViewShop ? 'ステージ一覧へ' : 'イベント交換所を開く', 'is-sm', function () {
      eventViewShop = !eventViewShop;
      G.UI.renderCurrent();
    }));
    body.appendChild(head);

    const list = D.el('div', 'card-list');
    if (eventViewShop) {
      for (let i = 0; i < G.STAGES.EVENT_SHOP.length; i++) {
        const sh = G.STAGES.EVENT_SHOP[i];
        const card = D.el('div', 'item-card');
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
        const card = D.el('div', 'item-card');
        const r = D.el('div', 'row-between');
        r.appendChild(D.el('span', '', sObj.name + ' (Lv.' + sObj.lv + ')'));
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
    G.State.setTheme('raid');
    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    const lvBox = D.el('div', 'rpg-box');
    lvBox.appendChild(D.el('div', 'rpg-title', '6属性災竜レイド（Lv.1〜10）'));
    const lvGrid = D.el('div', 'grid-5x2');
    for (let lv = 1; lv <= 10; lv++) {
      (function (n) {
        lvGrid.appendChild(D.btn('Lv.' + n, 'is-sm' + (raidLvSel === n ? ' is-active' : ''), function () {
          raidLvSel = n;
          G.UI.renderCurrent();
        }));
      })(lv);
    }
    lvBox.appendChild(lvGrid);
    body.appendChild(lvBox);

    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.STAGES.RAIDS.length; i++) {
      const rd = G.STAGES.RAIDS[i];
      const maxClr = st.progress.raidCleared[rd.element] || 0;
      const card = D.el('div', 'item-card');
      const r = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.icon(C.ELEMENT_MAP[rd.element].icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', rd.name));
      r.appendChild(l);
      r.appendChild(D.btn('Lv.' + raidLvSel + ' 討伐', 'is-sm is-primary', function () {
        G.UI.startBattle({ mode: 'raid', raidId: rd.id, raidLv: raidLvSel });
      }, 'ico_battle'));
      card.appendChild(r);
      card.appendChild(D.el('div', 'rpg-sub', '最高討伐：Lv.' + maxClr + '/10 ／ 災竜討伐セットドロップ'));
      G.Gestures.bindLongPress(card, function () {
        G.TopStage.renderEnemyPreview(rd.bossId);
      });
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderWb(body) {
    const st = G.State.get();
    G.State.setTheme('raid');
    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    const p8 = G.State.getActiveParty(true);
    const head = D.el('div', 'rpg-box');
    head.appendChild(D.el('div', 'rpg-title', 'ワールドボス（8人編成決戦）'));
    head.appendChild(D.el('div', 'rpg-sub', '出撃人数：' + p8.length + '/8人 ／ 戦力 ' + G.Calc.computePartyPower(p8) + ' ／ 巨神星核セット'));
    body.appendChild(head);

    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.STAGES.WORLD_BOSSES.length; i++) {
      const wb = G.STAGES.WORLD_BOSSES[i];
      const card = D.el('div', 'item-card');
      const r = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.rarityBadge('MR'));
      l.appendChild(D.el('span', '', wb.name));
      if (st.progress.wbCleared[wb.id]) l.appendChild(D.tagChip('討伐済', null, true));
      r.appendChild(l);
      r.appendChild(D.btn('8人出撃', 'is-sm is-primary', function () {
        G.UI.startBattle({ mode: 'wb', wbId: wb.id });
      }, 'ico_battle'));
      card.appendChild(r);
      card.appendChild(D.el('div', 'rpg-sub', '特性：' + wb.ruleText));
      G.Gestures.bindLongPress(card, function () {
        G.TopStage.renderEnemyPreview(wb.bossId);
      });
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function render(body) {
    const unlocks = G.Content.getUnlocks();
    const st = G.State.get();
    G.Gestures.setSwipeHandler(switchMode);

    // Symmetrical 3x2 Mode Tabs!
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
    body.appendChild(tabBar);

    renderPreBattlePrefs(body);

    // Rich Lock Gate Notice with Live Progress & Reward Preview!
    if (!unlocks[activeMode]) {
      const gates = {
        training: { need: 10, title: '鍛錬場（属性別・種族別・クラス別）', reward: '一致キャラの経験値・能力成長2倍＆強化精鉱が大量入手！' },
        arena:    { need: 10, title: '大闘技場コロッセオ（ソロ模擬戦）',   reward: '10階級の強豪NPCに挑み、速度特化の「闘技覇者セット」を獲得！' },
        event:    { need: 20, title: 'イベント領域＆交換所（3種常設）',   reward: 'イベント証を集めて星結晶・覚醒結晶・星祭祝典セットと交換！' },
        raid:     { need: 30, title: '6属性災竜レイド（Lv.1〜10）',       reward: '強大な6属性の災竜を討伐し、火力特化の「災竜討伐セット」を入手！' },
        wb:       { need: 40, title: 'ワールドボス（8人編成決戦）',       reward: '物理・魔法・広域の3巨神へ8人で挑み、最強の「巨神星核セット」を狙え！' }
      };
      const gInfo = gates[activeMode];
      const box = D.el('div', 'rpg-box');
      box.appendChild(D.el('div', 'rpg-title', gInfo.title));
      const rem = Math.max(0, gInfo.need - st.progress.mainCleared);
      box.appendChild(D.el('div', '', '解放条件：メイン ' + Math.floor(gInfo.need / 10) + '-10 踏破（現在 ' + st.progress.mainCleared + '/' + gInfo.need + '・あと' + rem + 'ステージ）'));
      box.appendChild(D.el('div', 'rpg-sub', gInfo.reward));
      body.appendChild(box);
      return;
    }

    if (activeMode === 'main') renderMain(body);
    else if (activeMode === 'training') renderTraining(body);
    else if (activeMode === 'arena') renderArena(body);
    else if (activeMode === 'event') renderEvent(body);
    else if (activeMode === 'raid') renderRaid(body);
    else if (activeMode === 'wb') renderWb(body);
  }

  G.ScreenSortie = { render };
})(window.G = window.G || {});
