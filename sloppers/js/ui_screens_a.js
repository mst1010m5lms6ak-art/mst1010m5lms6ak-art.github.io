(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  // Persistent UI state for Integrated Sortie Hub / Arena / Exchange / Pre-Battle Prep
  var ui = {
    questMode: 'main', // 'main' | 'event' | 'arena' | 'raid' | 'wb' | 'train'
    mainAreaIdx: 0,
    evAreaIdx: 0,
    raidElemIdx: 0,
    trainAxisIdx: 0,
    trainValIdx: 0,
    selectedStageId: 'main_1_1',
    exchangeOpen: false,
    exchangeQty: 1,
    exchangeSelIdx: 0,
    arenaCandidates: null,
    arenaSelIdx: 0,
    arenaInspectMemberIdx: -1,
    arenaInspectPage: 'stats',
    prepStage: null,
    prepParty: null,
    scrollCache: {}
  };

  function makeScrollList(key, idxFn) {
    var wrap = D.el('div', 'scroll-wrap');
    var list = D.el('div', 'scroll-list');
    wrap.appendChild(list);
    var helper = SL.Input.enhanceScrollBox(wrap, list, idxFn ? { getIndexLabel: idxFn } : null);
    return {
      wrap: wrap,
      list: list,
      sync: helper.sync,
      restore: function () {
        if (ui.scrollCache[key]) list.scrollTop = ui.scrollCache[key];
        list.addEventListener('scroll', function () { ui.scrollCache[key] = list.scrollTop; }, { passive: true });
        requestAnimationFrame(helper.sync);
      }
    };
  }

  function resetSubOverlays() {
    ui.exchangeOpen = false;
  }

  // =========================================================================
  // 1. INTEGRATED SORTIE HUB (Merged Home + Sortie! Quick Resume Ribbon + 6 Modes + Exchange)
  // =========================================================================
  var MODES = [
    { id:'main', label:'メイン' }, { id:'event', label:'イベント' }, { id:'arena', label:'闘技場' },
    { id:'raid', label:'レイド' }, { id:'wb', label:'WB' }, { id:'train', label:'鍛錬場' }
  ];

  function renderQuest(root) {
    D.clear(root);
    if (ui.exchangeOpen) { renderExchange(root); return; }

    var st = SL.State.get();

    // Compact 1-Row Quick Resume & Goal Ribbon (Integrated from former Home!)
    var lastStage = SL.World.STAGES_BY_ID[st.lastStageId] || SL.World.MAIN_STAGES[0];
    var nextMain = SL.World.MAIN_STAGES.find(function (s) { return !st.cleared[s.id]; }) || SL.World.MAIN_STAGES[SL.World.MAIN_STAGES.length - 1];
    var hints = SL.State.getHomeHints();

    var qBar = D.el('div', 'quick-ribbon');
    var qPrev = D.el('button', 'quick-btn is-primary');
    qPrev.appendChild(D.el('span', 'px-tag is-clear', '前回'));
    qPrev.appendChild(D.el('span', 'quick-btn-lbl', lastStage.shortName || lastStage.name));
    qPrev.addEventListener('click', function () { SL.Audio.playSe('tap'); openPrep(lastStage); });
    qBar.appendChild(qPrev);

    var qNext = D.el('button', 'quick-btn');
    qNext.appendChild(D.el('span', 'px-tag is-ready', '次目標'));
    qNext.appendChild(D.el('span', 'quick-btn-lbl', nextMain.shortName || nextMain.name));
    qNext.addEventListener('click', function () { SL.Audio.playSe('tap'); openPrep(nextMain); });
    qBar.appendChild(qNext);

    if (hints.canSummon || hints.canAwaken) {
      qBar.appendChild(D.el('span', 'px-tag is-ready', hints.canSummon ? '召喚可' : '覚醒可'));
    }
    root.appendChild(qBar);

    // 6-Mode Tactile Segmented Deck (Tap-only! No forced whole-screen swipe!)
    var seg = D.el('div', 'seg-bar seg-6');
    MODES.forEach(function (m) {
      var mOpen = SL.World.isModeUnlocked(m.id, st.cleared);
      var b = D.el('button', 'seg-btn' + (ui.questMode === m.id ? ' is-active' : '') + (mOpen ? '' : ' is-locked'), m.label);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.questMode = m.id;
        ui.arenaInspectMemberIdx = -1;
        renderQuest(root);
      });
      seg.appendChild(b);
    });
    root.appendChild(seg);

    // Progressive Unlock Lock Screen
    if (!SL.World.isModeUnlocked(ui.questMode, st.cleared)) {
      var mMeta = MODES.find(function (m) { return m.id === ui.questMode; });
      var reqTxt = SL.World.getModeUnlockText(ui.questMode);
      SL.App.setTheme('road');
      SL.UITop.renderInfoCard(mMeta.label + '（未解放）', reqTxt, [
        { title: '解放条件', body: reqTxt + 'されます。まずはメインエリアを進めて編成を鍛えよう！', cls: 'txt-gold' },
        { title: 'この戦場の特徴', body: ui.questMode === 'train' ? '4軸27種の条件限定戦で「鍛錬の書」を獲得し、キャラ技に固有効果を追加できる。' : ui.questMode === 'arena' ? '3候補の編成・装備を事前偵察して挑む階級なしソロ対戦。闘技場メダルで専用装備を交換。' : ui.questMode === 'event' ? '6種の世界観別イベントエリアで固有通貨と限定セット装備を集められる。' : ui.questMode === 'raid' ? '6属性×Lv10の単体ボス討伐戦。レイド勲章と高レア専用装備を狙える。' : '8人同時参戦の総力戦（物理有利・魔法有利・範囲全体有利の3種）。' }
      ], false);
      var lockBox = D.el('div', 'px-box-lg is-gold');
      lockBox.appendChild(D.el('div', 'box-ttl', '解放条件：' + reqTxt));
      lockBox.appendChild(D.el('div', 'txt-sub', 'メインエリアの進行にあわせて新たな戦場と交換所が順次開放されます。'));
      var toMainBtn = D.el('button', 'px-btn is-primary', 'メインへ戻る');
      toMainBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.questMode = 'main'; renderQuest(root); });
      lockBox.appendChild(toMainBtn);
      root.appendChild(lockBox);
      return;
    }

    if (ui.questMode === 'arena') { renderArenaContent(root); return; }

    // Area / Category Selector + In-Content Exchange Shop Button
    var subRow = D.el('div', 'sub-strip');
    var subTabs = D.el('div', 'sub-tabs');
    var stageList = [];
    var curLabel = '', curVal = 0;

    if (ui.questMode === 'main') {
      SL.World.MAIN_AREAS.forEach(function (a, i) {
        var b = D.el('button', 'chip-btn' + (ui.mainAreaIdx === i ? ' is-active' : ''), 'A' + a.area);
        b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.mainAreaIdx = i; ui.selectedStageId = a.stages[0].id; renderQuest(root); });
        subTabs.appendChild(b);
      });
      stageList = SL.World.MAIN_AREAS[ui.mainAreaIdx].stages;
      curLabel = '異界メダル'; curVal = st.currencies.riftMedal;
    } else if (ui.questMode === 'event') {
      SL.World.EVENT_AREAS.forEach(function (ev, i) {
        var b = D.el('button', 'chip-btn' + (ui.evAreaIdx === i ? ' is-active' : ''), 'E' + (i + 1));
        b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.evAreaIdx = i; ui.selectedStageId = ev.stages[0].id; renderQuest(root); });
        subTabs.appendChild(b);
      });
      var curEv = SL.World.EVENT_AREAS[ui.evAreaIdx];
      stageList = curEv.stages;
      curLabel = curEv.curName; curVal = st.currencies[curEv.currency] || 0;
    } else if (ui.questMode === 'raid') {
      SL.DataCore.ELEMENTS.forEach(function (el, i) {
        var b = D.el('button', 'chip-btn' + (ui.raidElemIdx === i ? ' is-active' : ''), el);
        b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.raidElemIdx = i; ui.selectedStageId = SL.World.RAID_STAGES[el][0].id; renderQuest(root); });
        subTabs.appendChild(b);
      });
      stageList = SL.World.RAID_STAGES[SL.DataCore.ELEMENTS[ui.raidElemIdx]];
      curLabel = 'レイド勲章'; curVal = st.currencies.raidCrest;
    } else if (ui.questMode === 'wb') {
      subTabs.appendChild(D.el('span', 'txt-accent', '8人同時参戦・3種総力戦'));
      stageList = SL.World.WB_STAGES;
      curLabel = '星界核'; curVal = st.currencies.wbCore;
    } else if (ui.questMode === 'train') {
      SL.World.TRAIN_AXES.forEach(function (ax, i) {
        var b = D.el('button', 'chip-btn' + (ui.trainAxisIdx === i ? ' is-active' : ''), ax.label.replace('別', ''));
        b.addEventListener('click', function () {
          SL.Audio.playSe('tap'); ui.trainAxisIdx = i; ui.trainValIdx = 0;
          var g = SL.World.TRAIN_STAGES[ax.key][0];
          ui.selectedStageId = g.tiers[0].id;
          renderQuest(root);
        });
        subTabs.appendChild(b);
      });
      var axObj = SL.World.TRAIN_AXES[ui.trainAxisIdx];
      var groups = SL.World.TRAIN_STAGES[axObj.key];
      stageList = groups[ui.trainValIdx].tiers;
      curLabel = axObj.tomeName; curVal = st.currencies[axObj.tomeKey] || 0;
    }

    subRow.appendChild(subTabs);
    var exBtn = D.el('button', 'px-btn is-sm is-gold');
    exBtn.appendChild(D.icon(5, 5, 'ico-sm'));
    exBtn.appendChild(D.txt('交換所'));
    exBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.exchangeOpen = true;
      ui.exchangeSelIdx = 0;
      ui.exchangeQty = 1;
      renderExchange(root);
    });
    subRow.appendChild(exBtn);
    root.appendChild(subRow);

    if (ui.questMode === 'train') {
      var ax2 = SL.World.TRAIN_AXES[ui.trainAxisIdx];
      var valRow = D.el('div', 'sub-tabs is-wrap');
      ax2.vals.forEach(function (v, vi) {
        var vb = D.el('button', 'chip-btn' + (ui.trainValIdx === vi ? ' is-active' : ''), v);
        vb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.trainValIdx = vi;
          ui.selectedStageId = SL.World.TRAIN_STAGES[ax2.key][vi].tiers[0].id;
          renderQuest(root);
        });
        valRow.appendChild(vb);
      });
      root.appendChild(valRow);
    }

    var selStage = stageList.find(function (s) { return s.id === ui.selectedStageId; }) || stageList[0];
    ui.selectedStageId = selStage.id;

    function syncTopStage(stg) {
      var pIds = SL.State.getPartyForStage(stg);
      var lastWave = stg.waves[stg.waves.length - 1];
      SL.App.setTheme(stg.theme);
      SL.Renderer.setScene({ mode: 'prep', bgSheet: stg.bgSheet, bgIdx: stg.bgIdx, partyIds: pIds, foeIds: lastWave.foes });
      SL.UITop.renderStage(stg, pIds, curLabel, curVal, { showCurrencies: true });
    }
    syncTopStage(selStage);

    var sc = makeScrollList('quest_' + ui.questMode + '_' + ui.mainAreaIdx + '_' + ui.evAreaIdx, function (listEl) {
      var idx = Math.min(stageList.length - 1, Math.floor((listEl.scrollTop / Math.max(1, listEl.scrollHeight - listEl.clientHeight)) * stageList.length));
      return stageList[idx] ? stageList[idx].name : '';
    });
    stageList.forEach(function (stg) {
      var pIds = SL.State.getPartyForStage(stg);
      var gp = SL.State.calcGrowthPotential(pIds, stg);
      var open = SL.World.isStageUnlocked(stg, st.cleared);
      var row = D.el('button', 'list-row' + (stg.id === selStage.id ? ' is-selected' : '') + (open ? '' : ' is-locked'));
      var l = D.el('div', 'row-gap');
      l.appendChild(D.el('span', 'px-tag' + (st.cleared[stg.id] ? ' is-clear' : (open ? '' : ' is-lock')), st.cleared[stg.id] ? '済' : (open ? '挑' : '錠')));
      l.appendChild(D.el('span', open ? 'txt-bright' : 'txt-muted', stg.name));
      row.appendChild(l);
      var r = D.el('div', 'row-gap');
      r.appendChild(D.el('span', 'px-tag ' + (open ? gp.cls : 'is-lock'), open ? ('成長:' + gp.label) : '未解放'));
      row.appendChild(r);

      row.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.selectedStageId = stg.id;
        selStage = stg;
        Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
        row.classList.add('is-selected');
        syncTopStage(stg);
        var nowOpen = SL.World.isStageUnlocked(stg, st.cleared);
        footName.textContent = stg.name;
        goBtn.disabled = !nowOpen;
        goBtn.textContent = nowOpen ? '出撃準備へ' : '未解放';
      });
      sc.list.appendChild(row);
    });
    root.appendChild(sc.wrap);
    sc.restore();

    var foot = D.el('div', 'action-foot');
    var footName = D.el('span', 'txt-bright', selStage.name);
    foot.appendChild(footName);
    var selOpen = SL.World.isStageUnlocked(selStage, st.cleared);
    var goBtn = D.el('button', 'px-btn is-primary', selOpen ? '出撃準備へ' : '未解放', { disabled: !selOpen });
    goBtn.addEventListener('click', function () {
      if (!SL.World.isStageUnlocked(selStage, st.cleared)) { SL.Audio.playSe('cancel'); SL.App.toast(SL.World.getStageUnlockText(selStage)); return; }
      SL.Audio.playSe('tap');
      openPrep(selStage);
    });
    foot.appendChild(goBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 2B. ARENA CONTENT (Pull-to-Refresh + Arrow-less Physics Swipe 3 Candidates + Long-Press Peek!)
  // =========================================================================
  function renderArenaContent(root) {
    var st = SL.State.get();
    SL.App.setTheme('arena');

    function triggerSearch() {
      var pow = SL.State.getPartyPower(st.presets4[st.activePreset4]);
      var cands = SL.World.generateArenaCandidates(pow);
      ui.arenaCandidates = null;
      ui.arenaInspectMemberIdx = -1;
      SL.UITop.renderInfoCard('闘技場マッチング', '探索中', [
        { title: '相手候補を検索', body: '編成と戦力バランスが釣り合う3組の対戦相手を照合しています…' }
      ], true);
      SL.Renderer.startArenaSearch(cands, function () {
        ui.arenaCandidates = cands;
        ui.arenaSelIdx = 0;
        if (SL.App.getTab() === 'quest' && ui.questMode === 'arena') renderQuest(root);
      });
    }

    var subRow = D.el('div', 'sub-strip');
    subRow.appendChild(D.el('span', 'txt-bright num-tab', '闘技場（メダル ' + F.compact(st.currencies.arenaCoin) + '）'));
    var rBtns = D.el('div', 'row-gap');
    var searchBtn = D.el('button', 'px-btn is-sm is-primary', ui.arenaCandidates ? '再探索' : '対戦相手を探索');
    searchBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); triggerSearch(); });
    var exBtn = D.el('button', 'px-btn is-sm is-gold');
    exBtn.appendChild(D.icon(5, 5, 'ico-sm'));
    exBtn.appendChild(D.txt('交換所'));
    exBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.exchangeOpen = true; ui.exchangeSelIdx = 0; ui.exchangeQty = 1; renderExchange(root); });
    rBtns.appendChild(searchBtn);
    rBtns.appendChild(exBtn);
    subRow.appendChild(rBtns);
    root.appendChild(subRow);

    if (!ui.arenaCandidates) {
      SL.Renderer.setScene({ mode: 'prep', bgSheet: 'special', bgIdx: 0, partyIds: st.presets4[st.activePreset4], foeIds: [] });
      SL.UITop.renderInfoCard('闘技場（階級なし）', 'ソロ対戦', [
        { title: 'ルール', body: '「対戦相手を探索」で互角・強敵・難敵の3候補を検索。全候補のキャラ詳細・技・アビリティ・装備・シナジーを確認してから挑める。' }
      ], false);
      var hint = D.el('div', 'px-box-lg txt-sub', '上の「対戦相手を探索」を押すと3候補の対戦相手を検索します（候補表示中は下に引っ張って再探索も可能）。');
      root.appendChild(hint);
      return;
    }

    var cand = ui.arenaCandidates[ui.arenaSelIdx] || ui.arenaCandidates[0];
    var cTabs = D.el('div', 'seg-bar seg-3');
    ui.arenaCandidates.forEach(function (c, i) {
      var b = D.el('button', 'seg-btn' + (ui.arenaSelIdx === i ? ' is-active' : ''), c.tierLabel + '：' + c.rivalName);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.arenaSelIdx = i;
        ui.arenaInspectMemberIdx = -1;
        renderQuest(root);
      });
      cTabs.appendChild(b);
    });
    root.appendChild(cTabs);

    // Scrollable Arena Candidate Area with Pull-to-Refresh + Arrow-less Physics Swipe!
    var sc = makeScrollList('arena_body');
    var pullHint = D.el('div', 'pull-hint', '下に引っ張って再探索…');
    sc.list.appendChild(pullHint);
    SL.Input.bindPullRefresh(sc.list, pullHint, triggerSearch);

    var pager = D.el('div', 'swipe-pager');
    var track = D.el('div', 'swipe-track col-stack');

    var mBox = D.el('div', 'px-box');
    var rivalDefs = cand.arenaMembers.map(function (m) { return SL.Units.HERO_BY_ID[m.heroId]; });
    var rSyn = SL.DataCore.evalSynergies(rivalDefs);
    mBox.appendChild(D.el('div', 'box-ttl', '相手編成（タップ詳細・長押し技確認） 報酬メダル+' + cand.arenaCoin));
    var mRow = D.el('div', 'party-4-row');
    cand.arenaMembers.forEach(function (am, mi) {
      var def = SL.Units.HERO_BY_ID[am.heroId];
      var card = D.el('button', 'slot-card' + (ui.arenaInspectMemberIdx === mi ? ' is-selected' : ''));
      card.appendChild(SL.UITop.rarityBadge(def.rarity));
      card.appendChild(D.el('div', 'slot-name', def.name));
      card.appendChild(D.el('div', 'slot-sub', def.element + ' ☆' + am.awaken));
      SL.Input.bindPeek(card,
        function () { SL.UITop.renderHeroDetail(am.heroId, { arenaMember: am, page: 'skills', peekLabel: '覗き見' }); },
        function () { syncArenaTop(); },
        function () { SL.Audio.playSe('tap'); ui.arenaInspectMemberIdx = mi; renderQuest(root); }
      );
      mRow.appendChild(card);
    });
    mBox.appendChild(mRow);
    mBox.appendChild(D.el('div', 'txt-accent', '相手シナジー：' + (rSyn.active.length ? rSyn.active.map(function (s) { return s.name; }).join(' / ') : 'なし')));
    track.appendChild(mBox);

    if (ui.arenaInspectMemberIdx >= 0) {
      var pBar = D.el('div', 'seg-bar seg-3');
      [['stats','能力・アビ'],['skills','技3種'],['equips','装備4部位']].forEach(function (pg) {
        var pb = D.el('button', 'seg-btn' + (ui.arenaInspectPage === pg[0] ? ' is-active' : ''), pg[1]);
        pb.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.arenaInspectPage = pg[0]; renderQuest(root); });
        pBar.appendChild(pb);
      });
      track.appendChild(pBar);
    }

    // Dynamic Capsule Pagination Dots (Arrow-less swipe affordance!)
    var dots = D.el('div', 'swipe-dots');
    for (var di = 0; di < ui.arenaCandidates.length; di++) {
      dots.appendChild(D.el('span', 'swipe-dot' + (di === ui.arenaSelIdx ? ' is-active' : '')));
    }
    track.appendChild(dots);
    pager.appendChild(track);
    sc.list.appendChild(pager);

    SL.Input.bindSwipePager(pager, track, {
      canPrev: function () { return ui.arenaSelIdx > 0; },
      canNext: function () { return ui.arenaSelIdx < ui.arenaCandidates.length - 1; },
      onPrev: function () { ui.arenaSelIdx--; ui.arenaInspectMemberIdx = -1; renderQuest(root); },
      onNext: function () { ui.arenaSelIdx++; ui.arenaInspectMemberIdx = -1; renderQuest(root); }
    });

    root.appendChild(sc.wrap);
    sc.restore();

    function syncArenaTop() {
      if (ui.arenaInspectMemberIdx >= 0) {
        var amSel = cand.arenaMembers[ui.arenaInspectMemberIdx];
        SL.UITop.renderHeroDetail(amSel.heroId, { arenaMember: amSel, page: ui.arenaInspectPage });
      } else {
        SL.Renderer.setScene({ mode: 'prep', bgSheet: 'special', bgIdx: 0, partyIds: st.presets4[st.activePreset4], foeIds: cand.waves[0].foes });
        SL.UITop.renderStage(cand, st.presets4[st.activePreset4], '闘技場メダル', st.currencies.arenaCoin, { showCurrencies: true });
      }
    }
    syncArenaTop();

    var foot = D.el('div', 'action-foot');
    foot.appendChild(D.el('span', 'txt-bright', cand.tierLabel + '：' + cand.rivalName));
    var goBtn = D.el('button', 'px-btn is-primary', '出撃準備へ');
    goBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); openPrep(cand); });
    foot.appendChild(goBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 2C. IN-CONTENT EXCHANGE SHOP (BUG FIXED! Clean D.clear + Scrubber + Accel Hold + MAX + Full Digits!)
  // =========================================================================
  function renderExchange(root) {
    D.clear(root); // CRITICAL FIX: Prevents infinite DOM duplication on item select / buy!
    var st = SL.State.get();
    var shop = SL.World.getExchangeShop(ui.questMode, ui.evAreaIdx);
    if (ui.exchangeSelIdx >= shop.items.length || ui.exchangeSelIdx < 0) ui.exchangeSelIdx = 0;
    var selItem = shop.items[ui.exchangeSelIdx] || shop.items[0];
    var held = st.currencies[shop.curKey] || 0;
    var maxAffordable = Math.max(1, Math.min(99, Math.floor(held / Math.max(1, selItem.cost))));
    if (selItem.kind === 'equip') {
      maxAffordable = Math.max(1, Math.min(maxAffordable, Math.max(1, SL.State.MAX_EQUIPS - st.equips.length)));
    }
    if (ui.exchangeQty > maxAffordable) ui.exchangeQty = maxAffordable;
    if (ui.exchangeQty < 1) ui.exchangeQty = 1;

    function syncShopTop(item, qty) {
      var total = item.cost * qty;
      var remain = held - total;
      var balTxt = '所持 ' + F.full(held) + ' → 交換後 ' + (remain >= 0 ? F.full(remain) : '不足(' + F.full(remain) + ')');
      if (item.kind === 'equip') {
        var ed = SL.World.EQUIP_DEF_BY_ID[item.defId];
        SL.UITop.renderEquipCard(ed, '【交換】', balTxt);
      } else {
        var curGiveHeld = st.currencies[item.giveKey] || 0;
        SL.UITop.renderInfoCard(shop.title, shop.curName + ' ' + F.full(held), [
          { title: item.label + '（現在所持：' + F.full(curGiveHeld) + '）', body: '1回あたり必要数：' + shop.curName + ' ' + F.full(item.cost) + '　／　合計：' + F.full(total) },
          { title: '交換後の残高', body: balTxt, cls: remain >= 0 ? 'txt-accent num-tab' : 'txt-bad num-tab' }
        ], false);
      }
    }
    syncShopTop(selItem, ui.exchangeQty);

    var head = D.el('div', 'sub-strip');
    head.appendChild(D.el('span', 'txt-title num-tab', shop.title + '（所持 ' + F.full(held) + '）'));
    var backBtn = D.el('button', 'px-btn is-sm');
    backBtn.appendChild(D.icon(14, 4, 'ico-sm'));
    backBtn.appendChild(D.txt('戻る'));
    backBtn.addEventListener('click', function () { SL.Audio.playSe('cancel'); ui.exchangeOpen = false; renderQuest(root); });
    head.appendChild(backBtn);
    root.appendChild(head);

    var sc = makeScrollList('exchange_' + ui.questMode);
    shop.items.forEach(function (it, idx) {
      var row = D.el('button', 'list-row' + (idx === ui.exchangeSelIdx ? ' is-selected' : ''));
      var l = D.el('div', 'row-gap');
      if (it.kind === 'equip') {
        var ed = SL.World.EQUIP_DEF_BY_ID[it.defId];
        if (ed) l.appendChild(SL.UITop.rarityBadge(ed.rarity));
      } else {
        l.appendChild(D.el('span', 'px-tag', '資材'));
      }
      l.appendChild(D.el('span', 'txt-bright', it.label));
      row.appendChild(l);
      row.appendChild(D.el('span', (held >= it.cost ? 'txt-gold' : 'txt-muted') + ' num-tab', shop.curName + ' ' + F.full(it.cost)));
      row.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.exchangeSelIdx = idx;
        ui.exchangeQty = 1;
        renderExchange(root);
      });
      sc.list.appendChild(row);
    });
    root.appendChild(sc.wrap);
    sc.restore();

    // Variable-Speed Scrubber + Accelerating Hold Stepper + MAX!
    var qtyBox = D.el('div', 'px-box');
    var scrubRow = D.el('div', 'scrub-wrap');
    var minus = D.el('button', 'px-btn is-sm', '−');
    var scrubTrack = D.el('div', 'scrub-track');
    var scrubFill = D.el('div', 'scrub-fill');
    var scrubKnob = D.el('div', 'scrub-knob');
    scrubTrack.appendChild(scrubFill);
    scrubTrack.appendChild(scrubKnob);
    var plus = D.el('button', 'px-btn is-sm', '＋');
    var maxBtn = D.el('button', 'px-btn is-sm is-gold', 'MAX');
    scrubRow.appendChild(minus);
    scrubRow.appendChild(scrubTrack);
    scrubRow.appendChild(plus);
    scrubRow.appendChild(maxBtn);
    qtyBox.appendChild(scrubRow);
    root.appendChild(qtyBox);

    var foot = D.el('div', 'action-foot');
    var qTxt = D.el('span', 'txt-bright num-tab', '');
    var buyBtn = D.el('button', 'px-btn is-gold', '交換する');

    var scrubCtrl = null;
    function refreshQtyUI() {
      var total = selItem.cost * ui.exchangeQty;
      qTxt.textContent = '×' + ui.exchangeQty + '  計 ' + F.full(total);
      buyBtn.disabled = held < total;
      if (scrubCtrl) scrubCtrl.sync(ui.exchangeQty);
      syncShopTop(selItem, ui.exchangeQty);
    }

    scrubCtrl = SL.Input.bindScrubBar(scrubTrack, scrubFill, scrubKnob, 1, Math.max(1, maxAffordable),
      function () { return ui.exchangeQty; },
      function (v) { ui.exchangeQty = v; refreshQtyUI(); }
    );
    SL.Input.bindHoldRepeat(minus, function (step) {
      var nv = Math.max(1, ui.exchangeQty - step);
      if (nv !== ui.exchangeQty) { ui.exchangeQty = nv; SL.Audio.playSe('tap'); refreshQtyUI(); }
    });
    SL.Input.bindHoldRepeat(plus, function (step) {
      var cap = Math.max(maxAffordable, 50);
      var nv = Math.min(cap, ui.exchangeQty + step);
      if (nv !== ui.exchangeQty) { ui.exchangeQty = nv; SL.Audio.playSe('tap'); refreshQtyUI(); }
    });
    maxBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.exchangeQty = Math.max(1, maxAffordable);
      refreshQtyUI();
    });

    buyBtn.addEventListener('click', function () {
      var res = SL.State.buyExchangeItem(selItem, shop.curKey, ui.exchangeQty);
      if (res.ok) {
        SL.Audio.playSe('buff');
        SL.App.toast(selItem.label + ' ×' + ui.exchangeQty + ' を交換しました！');
        ui.exchangeQty = 1;
        renderExchange(root);
      } else {
        SL.Audio.playSe('cancel');
        SL.App.toast(res.msg);
      }
    });

    foot.appendChild(qTxt);
    foot.appendChild(buyBtn);
    root.appendChild(foot);
    refreshQtyUI();
  }

  // =========================================================================
  // 3. PRE-BATTLE SORTIE SCREEN (ONLY location of Auto-Sell + Mechanical Toggle Auto-Repeat!)
  // =========================================================================
  function openPrep(stage) {
    ui.prepStage = stage;
    ui.prepParty = SL.State.getPartyForStage(stage);
    SL.App.showSubScreen('prep');
  }

  function renderPrep(root) {
    D.clear(root);
    var st = SL.State.get();
    var stage = ui.prepStage;
    if (!stage) { SL.App.setTab('quest'); return; }
    var partyIds = ui.prepParty || SL.State.getPartyForStage(stage);
    var check = SL.State.validatePartyForStage(stage, partyIds);
    var lastWave = stage.waves[stage.waves.length - 1];

    function syncPrepTop() {
      SL.App.setTheme(stage.theme);
      SL.Renderer.setScene({ mode: 'prep', bgSheet: stage.bgSheet, bgIdx: stage.bgIdx, partyIds: partyIds, foeIds: lastWave.foes });
      SL.UITop.renderStage(stage, partyIds, stage.partySize === 8 ? '8人編成' : '4人編成', check.ok ? '適合' : '要確認');
    }
    syncPrepTop();

    var sc = makeScrollList('prep_body');

    // Party Preview Strip with Arrow-less Physics Swipe Preset Switcher + Long-Press Peek!
    var isWB = stage.partySize === 8;
    var pBox = D.el('div', 'px-box');
    var pHead = D.el('div', 'row-between');
    var preLabel = stage.mode === 'train' ? '専用編成' : (isWB ? ('WB枠' + (st.activePreset8 + 1) + '/3') : ('編成枠' + (st.activePreset4 + 1) + '/5'));
    pHead.appendChild(D.el('span', 'box-ttl', '出撃編成（' + partyIds.length + '/' + stage.partySize + '体） ' + (check.ok ? '' : '※' + check.msg)));
    pHead.appendChild(D.el('span', 'px-tag', preLabel));
    pBox.appendChild(pHead);

    var pager = D.el('div', 'swipe-pager');
    var track = D.el('div', 'swipe-track col-stack');
    var pRow = D.el('div', partyIds.length > 4 ? 'party-8-row' : 'party-4-row');
    partyIds.forEach(function (hid) {
      var d = SL.Units.HERO_BY_ID[hid];
      if (!d) return;
      var c = D.el('button', 'slot-card');
      c.appendChild(SL.UITop.rarityBadge(d.rarity));
      c.appendChild(D.el('div', 'slot-name', d.name));
      SL.Input.bindPeek(c,
        function () { SL.UITop.renderHeroDetail(hid, { page: 'skills', peekLabel: '技確認' }); },
        function () { syncPrepTop(); },
        function () { SL.Audio.playSe('tap'); SL.UITop.renderHeroDetail(hid, { page: 'stats' }); }
      );
      pRow.appendChild(c);
    });
    track.appendChild(pRow);

    if (stage.mode !== 'train') {
      var preCnt = isWB ? 3 : 5;
      var curPre = isWB ? st.activePreset8 : st.activePreset4;
      var dots = D.el('div', 'swipe-dots');
      for (var di = 0; di < preCnt; di++) dots.appendChild(D.el('span', 'swipe-dot' + (di === curPre ? ' is-active' : '')));
      track.appendChild(dots);

      SL.Input.bindSwipePager(pager, track, {
        canPrev: function () { return curPre > 0; },
        canNext: function () { return curPre < preCnt - 1; },
        onPrev: function () {
          if (isWB) { st.activePreset8--; ui.prepParty = st.presets8[st.activePreset8].slice(); }
          else { st.activePreset4--; ui.prepParty = st.presets4[st.activePreset4].slice(); }
          SL.State.scheduleSave();
          renderPrep(root);
        },
        onNext: function () {
          if (isWB) { st.activePreset8++; ui.prepParty = st.presets8[st.activePreset8].slice(); }
          else { st.activePreset4++; ui.prepParty = st.presets4[st.activePreset4].slice(); }
          SL.State.scheduleSave();
          renderPrep(root);
        }
      });
    }
    pager.appendChild(track);
    pBox.appendChild(pager);

    var pDefs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var pSyn = SL.DataCore.evalSynergies(pDefs);
    var synTxt = pSyn.active.length ? pSyn.active.map(function (s) { return s.name; }).join(' / ') : 'なし';
    pBox.appendChild(D.el('div', 'txt-accent', '発動シナジー(' + pSyn.active.length + ')：' + synTxt));
    if (pSyn.near.length) pBox.appendChild(D.el('div', 'txt-gold', 'あと1人：' + pSyn.near[0].syn.name + '（' + pSyn.near[0].hint + '）'));
    sc.list.appendChild(pBox);

    // Mechanical Toggle Switch for Auto-Repeat!
    var repBox = D.el('div', 'px-box row-between');
    var repInfo = D.el('div', 'col-stack');
    repInfo.appendChild(D.el('div', 'txt-bright', '自動周回'));
    repInfo.appendChild(D.el('div', 'txt-sub', '戦闘中OFFで終了後にリザルトへ移行'));
    repBox.appendChild(repInfo);
    repBox.appendChild(D.toggle('', st.autoRepeat && stage.mode !== 'arena', function (next) {
      st.autoRepeat = next;
      SL.State.scheduleSave();
      renderPrep(root);
    }, stage.mode === 'arena'));
    sc.list.appendChild(repBox);

    // Auto-Sell Setting (STRICTLY ONLY HERE ON PRE-BATTLE SORTIE SCREEN!)
    var sellBox = D.el('div', 'px-box');
    sellBox.appendChild(D.el('div', 'box-ttl', '自動売却（獲得時に貨＋装備メダルへ自動変換）'));
    var sellBar = D.el('div', 'seg-bar seg-5');
    [['off','OFF'],['N','N以下'],['R','R以下'],['SR','SR以下'],['SSR','SSR以下']].forEach(function (opt) {
      var sb = D.el('button', 'seg-btn' + (st.autoSell === opt[0] ? ' is-active' : ''), opt[1]);
      sb.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        st.autoSell = opt[0];
        SL.State.scheduleSave();
        renderPrep(root);
      });
      sellBar.appendChild(sb);
    });
    sellBox.appendChild(sellBar);
    sc.list.appendChild(sellBox);

    root.appendChild(sc.wrap);
    sc.restore();

    var foot = D.el('div', 'action-foot');
    var backBtn = D.el('button', 'px-btn');
    backBtn.appendChild(D.icon(14, 4, 'ico-sm'));
    backBtn.appendChild(D.txt('戻る'));
    backBtn.addEventListener('click', function () { SL.Audio.playSe('cancel'); SL.App.setTab('quest'); });
    foot.appendChild(backBtn);

    var startBtn = D.el('button', 'px-btn is-primary', '出撃開始', { disabled: !check.ok });
    startBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      if (stage.mode !== 'arena') st.lastStageId = stage.id;
      SL.State.rememberPartyForStage(stage, partyIds);
      SL.App.launchBattle(stage, partyIds);
    });
    foot.appendChild(startBtn);
    root.appendChild(foot);
  }

  SL.ScreensA = {
    renderQuest: renderQuest,
    renderPrep: renderPrep,
    openPrep: openPrep,
    resetSubOverlays: resetSubOverlays,
    getState: function () { return ui; }
  };
})(window.SL = window.SL || {});
