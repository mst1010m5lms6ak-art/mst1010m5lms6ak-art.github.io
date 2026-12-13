(function (SL) {
  'use strict';

  var D = SL.DOM;

  // Persistent UI state for Quest / Prep / Exchange / Arena
  var ui = {
    homeFocusId: null,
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
    // Arena solo candidates + full character inspector state
    arenaCandidates: null,
    arenaSelIdx: 0,
    arenaInspectMemberIdx: -1,
    arenaInspectPage: 'stats',
    // Prep screen stage
    prepStage: null,
    prepParty: null,
    scrollCache: {}
  };

  function makeScrollList(key) {
    var wrap = D.el('div', 'scroll-wrap');
    var list = D.el('div', 'scroll-list');
    wrap.appendChild(list);
    var helper = SL.Input.enhanceScrollBox(wrap, list);
    return {
      wrap: wrap,
      list: list,
      restore: function () {
        if (ui.scrollCache[key]) list.scrollTop = ui.scrollCache[key];
        list.addEventListener('scroll', function () { ui.scrollCache[key] = list.scrollTop; }, { passive: true });
        requestAnimationFrame(helper.sync);
      }
    };
  }

  // =========================================================================
  // 1. HOME SCREEN (NO duplicate tab buttons! Unique resume + party focus + 2 next targets!)
  // =========================================================================
  function renderHome(root) {
    D.clear(root);
    var st = SL.State.get();
    var partyIds = st.presets4[st.activePreset4];
    var lastStage = SL.World.STAGES_BY_ID[st.lastStageId] || SL.World.MAIN_STAGES[0];

    // Pick background from highest unlocked Main Area
    var maxArea = 0;
    SL.World.MAIN_STAGES.forEach(function (s) { if (st.cleared[s.id] && s.areaIdx > maxArea) maxArea = s.areaIdx; });
    var aDef = SL.World.MAIN_AREAS[maxArea];
    SL.App.setTheme(aDef.theme);
    SL.Renderer.setScene({ mode: 'home', bgSheet: 'main', bgIdx: aDef.bgIdx, partyIds: partyIds });
    SL.UITop.renderHome(ui.homeFocusId || partyIds[0]);

    // Section A: Resume Last Stage (unique 1-tap farming jump)
    var resumeBox = D.el('div', 'px-box row-between');
    var rInfo = D.el('div', 'col-stack');
    rInfo.appendChild(D.el('div', 'box-ttl', '前回の出撃先へ直行'));
    rInfo.appendChild(D.el('div', 'txt-bright', lastStage.name));
    resumeBox.appendChild(rInfo);
    var resumeBtn = D.el('button', 'px-btn is-primary', '出撃準備へ');
    resumeBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      openPrep(lastStage);
    });
    resumeBox.appendChild(resumeBtn);
    root.appendChild(resumeBox);

    // Section B: Active 4-Hero Party Strip (Tap / Long Press updates top preview; NO duplicate キャラ tab button!)
    var pBox = D.el('div', 'px-box');
    pBox.appendChild(D.el('div', 'box-ttl', '編成中パーティ（タップで詳細切替）'));
    var pRow = D.el('div', 'party-4-row');
    partyIds.forEach(function (hid) {
      var def = SL.Units.HERO_BY_ID[hid];
      var hs = st.heroes[hid];
      if (!def || !hs) return;
      var card = D.el('button', 'slot-card' + ((ui.homeFocusId || partyIds[0]) === hid ? ' is-selected' : ''));
      card.appendChild(SL.UITop.rarityBadge(def.rarity));
      card.appendChild(D.el('div', 'slot-name', (hs.fav ? '★' : '') + def.name));
      card.appendChild(D.el('div', 'slot-sub', def.element + ' ☆' + hs.awaken));
      card.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.homeFocusId = hid;
        Array.prototype.forEach.call(pRow.children, function (c) { c.classList.remove('is-selected'); });
        card.classList.add('is-selected');
        SL.UITop.renderHome(hid);
      });
      pRow.appendChild(card);
    });
    pBox.appendChild(pRow);
    // Live Party Synergy Preview right on Pre-Battle Sortie Screen!
    var pDefs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var pSyn = SL.DataCore.evalSynergies(pDefs);
    var synTxt = pSyn.active.length ? pSyn.active.map(function (s) { return s.name; }).join(' / ') : 'なし';
    pBox.appendChild(D.el('div', 'txt-accent', '発動シナジー(' + pSyn.active.length + ')：' + synTxt));
    if (pSyn.near.length) {
      pBox.appendChild(D.el('div', 'txt-gold', 'あと1人：' + pSyn.near[0].syn.name + '（' + pSyn.near[0].hint + '）'));
    }
    root.appendChild(pBox);

    // Section C: 2 Fixed Recommended Targets + Subtle Hint Indicator (Zero layout shift!)
    var nextMain = SL.World.MAIN_STAGES.find(function (s) { return !st.cleared[s.id]; }) || SL.World.MAIN_STAGES[SL.World.MAIN_STAGES.length - 1];
    var hints = SL.State.getHomeHints();
    var recBox = D.el('div', 'px-box');
    var recHead = D.el('div', 'row-between');
    recHead.appendChild(D.el('span', 'box-ttl', '次の攻略・育成目標'));
    if (hints.canAwaken || hints.canSummon) {
      recHead.appendChild(D.el('span', 'px-tag is-ready', hints.canSummon ? '召喚可能' : '覚醒可能'));
    }
    recBox.appendChild(recHead);
    var trainOpen = SL.World.isModeUnlocked('train', st.cleared);
    var secondTarget = trainOpen
      ? { tag: '鍛錬', stage: SL.World.TRAIN_STAGES.element[0].tiers[0], locked: false }
      : { tag: '解放', stage: SL.World.STAGES_BY_ID.main_1_3, locked: !SL.World.isStageUnlocked(SL.World.STAGES_BY_ID.main_1_3, st.cleared), note: '1-3突破で鍛錬・闘技解放' };
    var targets = [
      { tag: '未攻略', stage: nextMain, locked: false },
      secondTarget
    ];
    targets.forEach(function (t) {
      var row = D.el('div', 'target-row');
      var l = D.el('div', 'row-gap');
      l.appendChild(D.el('span', 'px-tag', t.tag));
      l.appendChild(D.el('span', 'txt-bright', t.note || t.stage.name));
      row.appendChild(l);
      var btn = D.el('button', 'px-btn is-sm', t.locked ? '未解放' : '挑む', { disabled: !!t.locked });
      btn.addEventListener('click', function () { SL.Audio.playSe('tap'); openPrep(t.stage); });
      row.appendChild(btn);
      recBox.appendChild(row);
    });
    root.appendChild(recBox);
  }

  // =========================================================================
  // 2. QUEST HUB (Main / Event / Arena / Raid / WB / Training + In-Content Exchange Shops!)
  // =========================================================================
  var MODES = [
    { id:'main', label:'メイン' }, { id:'event', label:'イベント' }, { id:'arena', label:'闘技場' },
    { id:'raid', label:'レイド' }, { id:'wb', label:'WB' }, { id:'train', label:'鍛錬場' }
  ];

  function renderQuest(root) {
    D.clear(root);
    if (ui.exchangeOpen) { renderExchange(root); return; }

    var st = SL.State.get();

    // Top Segmented Control (with Horizontal Swipe + Progressive Unlock Indicators!)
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

    SL.Input.bindSwipeX(root,
      function () {
        var idx = MODES.findIndex(function (m) { return m.id === ui.questMode; });
        if (idx < MODES.length - 1) { ui.questMode = MODES[idx + 1].id; ui.arenaInspectMemberIdx = -1; renderQuest(root); }
      },
      function () {
        var idx = MODES.findIndex(function (m) { return m.id === ui.questMode; });
        if (idx > 0) { ui.questMode = MODES[idx - 1].id; ui.arenaInspectMemberIdx = -1; renderQuest(root); }
      }
    );

    // Progressive Unlock Lock Screen (Clear unlock milestone, ZERO "準備中"!)
    if (!SL.World.isModeUnlocked(ui.questMode, st.cleared)) {
      var mMeta = MODES.find(function (m) { return m.id === ui.questMode; });
      var reqTxt = SL.World.getModeUnlockText(ui.questMode);
      SL.App.setTheme('road');
      SL.Renderer.setScene({ mode: 'home', bgSheet: 'special', bgIdx: ui.questMode === 'arena' ? 0 : ui.questMode === 'raid' ? 1 : ui.questMode === 'wb' ? 2 : ui.questMode === 'train' ? 3 : 4, partyIds: st.presets4[st.activePreset4] });
      SL.UITop.renderInfoCard(mMeta.label + '（未解放）', reqTxt, [
        { title: '解放条件', body: reqTxt + 'されます。まずはメインエリアを進めて編成を鍛えよう！', cls: 'txt-gold' },
        { title: 'このコンテンツの特徴', body: ui.questMode === 'train' ? '4軸27種の条件限定戦で「鍛錬の書」を獲得し、キャラ技に固有効果を追加できる。' : ui.questMode === 'arena' ? '3候補の編成・装備を事前偵察して挑む階級なしソロ対戦。闘技場メダルで専用装備を交換。' : ui.questMode === 'event' ? '6種の世界観別イベントエリアで固有通貨と限定セット装備を集められる。' : ui.questMode === 'raid' ? '6属性×Lv10の単体ボス討伐戦。レイド勲章と高レア専用装備を狙える。' : '8人同時参戦の総力戦（物理有利・魔法有利・範囲全体有利の3種）。' }
      ]);
      var lockBox = D.el('div', 'px-box is-gold');
      lockBox.appendChild(D.el('div', 'box-ttl', '解放条件：' + reqTxt));
      lockBox.appendChild(D.el('div', 'txt-sub', 'メインの進行にあわせて新たな戦場と交換所が順次開放されます。'));
      var toMainBtn = D.el('button', 'px-btn is-primary', 'メインへ戻る');
      toMainBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.questMode = 'main'; renderQuest(root); });
      lockBox.appendChild(toMainBtn);
      root.appendChild(lockBox);
      return;
    }

    if (ui.questMode === 'arena') { renderArenaContent(root); return; }

    // Sub-selector strip + In-Content Exchange Shop button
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
    var exBtn = D.el('button', 'px-btn is-sm is-gold', '交換所');
    exBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.exchangeOpen = true;
      ui.exchangeSelIdx = 0;
      ui.exchangeQty = 1;
      renderQuest(root);
    });
    subRow.appendChild(exBtn);
    root.appendChild(subRow);

    // Extra category row for 27 Training Grounds (Rarity 7 / Elem 6 / Race 7 / Class 7)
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
      SL.UITop.renderStage(stg, pIds, curLabel, curVal);
    }
    syncTopStage(selStage);

    // Stage Scroll List (Progressive Lock States + Zero scrollTop reset on item click!)
    var sc = makeScrollList('quest_' + ui.questMode + '_' + ui.mainAreaIdx + '_' + ui.evAreaIdx);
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

    // Fixed Action Footer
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
  // 2B. ARENA CONTENT (Online-Style Search Cutscene + 3 Full-Inspectable Candidates!)
  // =========================================================================
  function renderArenaContent(root) {
    var st = SL.State.get();
    SL.App.setTheme('arena');

    var subRow = D.el('div', 'sub-strip');
    subRow.appendChild(D.el('span', 'txt-bright', '闘技場（メダル ' + st.currencies.arenaCoin + '）'));
    var rBtns = D.el('div', 'row-gap');
    var searchBtn = D.el('button', 'px-btn is-sm is-primary', ui.arenaCandidates ? '別の相手を探索' : '対戦相手を探索');
    searchBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      var pow = SL.State.getPartyPower(st.presets4[st.activePreset4]);
      var cands = SL.World.generateArenaCandidates(pow);
      ui.arenaCandidates = null;
      ui.arenaInspectMemberIdx = -1;
      SL.UITop.renderInfoCard('闘技場マッチング', '探索中', [{ title: '相手候補を検索', body: '編成と戦力バランスが釣り合う3組の対戦相手を照合しています…' }]);
      SL.Renderer.startArenaSearch(cands, function () {
        ui.arenaCandidates = cands;
        ui.arenaSelIdx = 0;
        if (SL.App.getTab() === 'quest' && ui.questMode === 'arena') renderQuest(root);
      });
    });
    var exBtn = D.el('button', 'px-btn is-sm is-gold', '交換所');
    exBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.exchangeOpen = true; ui.exchangeSelIdx = 0; renderQuest(root); });
    rBtns.appendChild(searchBtn);
    rBtns.appendChild(exBtn);
    subRow.appendChild(rBtns);
    root.appendChild(subRow);

    if (!ui.arenaCandidates) {
      SL.Renderer.setScene({ mode: 'prep', bgSheet: 'special', bgIdx: 0, partyIds: st.presets4[st.activePreset4], foeIds: [] });
      SL.UITop.renderInfoCard('闘技場（階級なし）', 'ソロ対戦', [
        { title: 'ルール', body: '「対戦相手を探索」で互角・強敵・難敵の3候補を検索。全候補のキャラ詳細・技・アビリティ・装備・シナジーを確認してから挑める。' }
      ]);
      var hint = D.el('div', 'px-box txt-sub', '上の「対戦相手を探索」を押すと3候補の対戦相手を検索します。');
      root.appendChild(hint);
      return;
    }

    var cand = ui.arenaCandidates[ui.arenaSelIdx] || ui.arenaCandidates[0];
    // Candidate Tabs (互角 / 強敵 / 難敵)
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

    // Opponent 4-Hero Cards (Tap ANY opponent hero to inspect full Chara-Tab-grade detail in #top-zone!)
    var mBox = D.el('div', 'px-box');
    var rivalDefs = cand.arenaMembers.map(function (m) { return SL.Units.HERO_BY_ID[m.heroId]; });
    var rSyn = SL.DataCore.evalSynergies(rivalDefs);
    mBox.appendChild(D.el('div', 'box-ttl', '相手編成（タップで能力・技・装備を詳細確認） 報酬メダル+' + cand.arenaCoin));
    var mRow = D.el('div', 'party-4-row');
    cand.arenaMembers.forEach(function (am, mi) {
      var def = SL.Units.HERO_BY_ID[am.heroId];
      var card = D.el('button', 'slot-card' + (ui.arenaInspectMemberIdx === mi ? ' is-selected' : ''));
      card.appendChild(SL.UITop.rarityBadge(def.rarity));
      card.appendChild(D.el('div', 'slot-name', def.name));
      card.appendChild(D.el('div', 'slot-sub', def.element + ' ☆' + am.awaken));
      card.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.arenaInspectMemberIdx = mi;
        renderQuest(root);
      });
      mRow.appendChild(card);
    });
    mBox.appendChild(mRow);
    mBox.appendChild(D.el('div', 'txt-accent', '相手シナジー：' + (rSyn.active.length ? rSyn.active.map(function (s) { return s.name; }).join(' / ') : 'なし')));
    root.appendChild(mBox);

    // Detail page switch when inspecting a rival character (能力 / 技 / 装備 — identical to キャラ tab!)
    if (ui.arenaInspectMemberIdx >= 0) {
      var amSel = cand.arenaMembers[ui.arenaInspectMemberIdx];
      var amDef = SL.Units.HERO_BY_ID[amSel.heroId];
      SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 0, unitDef: amDef, unitAnim: 'idle' });
      SL.UITop.renderHeroDetail(amSel.heroId, { arenaMember: amSel, page: ui.arenaInspectPage });

      var pBar = D.el('div', 'seg-bar seg-3');
      [['stats','能力・アビ'],['skills','技3種'],['equips','装備4部位']].forEach(function (pg) {
        var pb = D.el('button', 'seg-btn' + (ui.arenaInspectPage === pg[0] ? ' is-active' : ''), pg[1]);
        pb.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.arenaInspectPage = pg[0]; renderQuest(root); });
        pBar.appendChild(pb);
      });
      root.appendChild(pBar);
    } else {
      SL.Renderer.setScene({ mode: 'prep', bgSheet: 'special', bgIdx: 0, partyIds: st.presets4[st.activePreset4], foeIds: cand.waves[0].foes });
      SL.UITop.renderStage(cand, st.presets4[st.activePreset4], '闘技場メダル', st.currencies.arenaCoin);
    }

    var foot = D.el('div', 'action-foot');
    foot.appendChild(D.el('span', 'txt-bright', cand.tierLabel + '：' + cand.rivalName));
    var goBtn = D.el('button', 'px-btn is-primary', '出撃準備へ');
    goBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); openPrep(cand); });
    foot.appendChild(goBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 2C. IN-CONTENT EXCHANGE SHOP (Hold-to-Repeat Qty + Top Preview!)
  // =========================================================================
  function renderExchange(root) {
    var st = SL.State.get();
    var shop = SL.World.getExchangeShop(ui.questMode, ui.evAreaIdx);
    var selItem = shop.items[ui.exchangeSelIdx] || shop.items[0];
    var held = st.currencies[shop.curKey] || 0;

    function syncShopTop(item) {
      if (item.kind === 'equip') {
        var ed = SL.World.EQUIP_DEF_BY_ID[item.defId];
        SL.Renderer.setScene({ mode: 'home', bgSheet: 'special', bgIdx: 5, partyIds: st.presets4[st.activePreset4] });
        SL.UITop.renderEquipCard(ed, '【交換】');
      } else {
        SL.UITop.renderInfoCard(shop.title, shop.curName + ' ' + held, [
          { title: item.label, body: '必要数：' + shop.curName + ' ' + item.cost + '（1回あたり）' }
        ]);
      }
    }
    syncShopTop(selItem);

    var head = D.el('div', 'sub-strip');
    head.appendChild(D.el('span', 'txt-bright', shop.title + '（所持 ' + held + '）'));
    var backBtn = D.el('button', 'px-btn is-sm', '戻る');
    backBtn.addEventListener('click', function () { SL.Audio.playSe('cancel'); ui.exchangeOpen = false; renderQuest(root); });
    head.appendChild(backBtn);
    root.appendChild(head);

    var sc = makeScrollList('exchange_' + ui.questMode);
    shop.items.forEach(function (it, idx) {
      var row = D.el('button', 'list-row' + (idx === ui.exchangeSelIdx ? ' is-selected' : ''));
      row.appendChild(D.el('span', 'txt-bright', it.label));
      row.appendChild(D.el('span', held >= it.cost ? 'txt-gold' : 'txt-muted', shop.curName + ' ' + it.cost));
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

    var foot = D.el('div', 'action-foot');
    var qWrap = D.el('div', 'row-gap');
    var minus = D.el('button', 'px-btn is-sm', '−');
    var qTxt = D.el('span', 'txt-bright', '×' + ui.exchangeQty + ' (計' + (selItem.cost * ui.exchangeQty) + ')');
    var plus = D.el('button', 'px-btn is-sm', '＋');
    SL.Input.bindHoldRepeat(minus, function () { if (ui.exchangeQty > 1) { ui.exchangeQty--; qTxt.textContent = '×' + ui.exchangeQty + ' (計' + (selItem.cost * ui.exchangeQty) + ')'; buyBtn.disabled = held < selItem.cost * ui.exchangeQty; } });
    SL.Input.bindHoldRepeat(plus, function () { if (ui.exchangeQty < 50) { ui.exchangeQty++; qTxt.textContent = '×' + ui.exchangeQty + ' (計' + (selItem.cost * ui.exchangeQty) + ')'; buyBtn.disabled = held < selItem.cost * ui.exchangeQty; } });
    qWrap.appendChild(minus); qWrap.appendChild(qTxt); qWrap.appendChild(plus);
    foot.appendChild(qWrap);

    var buyBtn = D.el('button', 'px-btn is-primary', '交換する', { disabled: held < selItem.cost * ui.exchangeQty });
    buyBtn.addEventListener('click', function () {
      var res = SL.State.buyExchangeItem(selItem, shop.curKey, ui.exchangeQty);
      if (res.ok) { SL.Audio.playSe('buff'); SL.App.toast(selItem.label + ' ×' + ui.exchangeQty + ' を交換！'); renderExchange(root); }
      else { SL.Audio.playSe('cancel'); SL.App.toast(res.msg); }
    });
    foot.appendChild(buyBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 3. PRE-BATTLE SORTIE SCREEN (ONLY location of Auto-Sell + Auto-Repeat!)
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

    SL.App.setTheme(stage.theme);
    SL.Renderer.setScene({ mode: 'prep', bgSheet: stage.bgSheet, bgIdx: stage.bgIdx, partyIds: partyIds, foeIds: lastWave.foes });
    SL.UITop.renderStage(stage, partyIds, stage.partySize === 8 ? '8人編成' : '4人編成', check.ok ? '適合' : '要確認');

    // Party preview strip (Long-press or tap shows hero detail; preset quick switch!)
    var pBox = D.el('div', 'px-box');
    var pHead = D.el('div', 'row-between');
    pHead.appendChild(D.el('span', 'box-ttl', '出撃編成（' + partyIds.length + '/' + stage.partySize + '体） ' + (check.ok ? '' : '※' + check.msg)));
    if (stage.mode !== 'train') {
      var pSwitch = D.el('button', 'chip-btn', stage.partySize === 8 ? ('WB枠' + (st.activePreset8 + 1) + ' 切替') : ('枠' + (st.activePreset4 + 1) + ' 切替'));
      pSwitch.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        if (stage.partySize === 8) {
          st.activePreset8 = (st.activePreset8 + 1) % 3;
          ui.prepParty = st.presets8[st.activePreset8].slice();
        } else {
          st.activePreset4 = (st.activePreset4 + 1) % 5;
          ui.prepParty = st.presets4[st.activePreset4].slice();
        }
        SL.State.scheduleSave();
        renderPrep(root);
      });
      pHead.appendChild(pSwitch);
    }
    pBox.appendChild(pHead);

    var pRow = D.el('div', partyIds.length > 4 ? 'party-8-row' : 'party-4-row');
    partyIds.forEach(function (hid) {
      var d = SL.Units.HERO_BY_ID[hid];
      if (!d) return;
      var c = D.el('button', 'slot-card');
      c.appendChild(SL.UITop.rarityBadge(d.rarity));
      c.appendChild(D.el('div', 'slot-name', d.name));
      c.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        SL.UITop.renderHeroDetail(hid, { page: 'stats' });
      });
      pRow.appendChild(c);
    });
    pBox.appendChild(pRow);
    // Live Party Synergy Preview right on Pre-Battle Sortie Screen!
    var pDefs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var pSyn = SL.DataCore.evalSynergies(pDefs);
    var synTxt = pSyn.active.length ? pSyn.active.map(function (s) { return s.name; }).join(' / ') : 'なし';
    pBox.appendChild(D.el('div', 'txt-accent', '発動シナジー(' + pSyn.active.length + ')：' + synTxt));
    if (pSyn.near.length) {
      pBox.appendChild(D.el('div', 'txt-gold', 'あと1人：' + pSyn.near[0].syn.name + '（' + pSyn.near[0].hint + '）'));
    }
    root.appendChild(pBox);

    // Auto-Repeat Setting (disabled for Arena)
    var repBox = D.el('div', 'px-box row-between');
    repBox.appendChild(D.el('span', 'txt-bright', '自動周回（戦闘中OFFで終了後リザルトへ）'));
    var repBtn = D.el('button', 'px-btn is-sm' + (st.autoRepeat && stage.mode !== 'arena' ? ' is-accent' : ''),
      stage.mode === 'arena' ? '対象外' : (st.autoRepeat ? 'ON' : 'OFF'), { disabled: stage.mode === 'arena' });
    repBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      st.autoRepeat = !st.autoRepeat;
      SL.State.scheduleSave();
      renderPrep(root);
    });
    repBox.appendChild(repBtn);
    root.appendChild(repBox);

    // Auto-Sell Setting (STRICTLY ONLY HERE ON PRE-BATTLE SORTIE SCREEN!)
    var sellBox = D.el('div', 'px-box');
    sellBox.appendChild(D.el('div', 'box-ttl', '自動売却（装備獲得時に貨＋装備メダルへ自動変換）'));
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
    root.appendChild(sellBox);

    // Footer: Back + Start Battle (ONE purpose each!)
    var foot = D.el('div', 'action-foot');
    var backBtn = D.el('button', 'px-btn', '戻る');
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
    renderHome: renderHome,
    renderQuest: renderQuest,
    renderPrep: renderPrep,
    openPrep: openPrep,
    getState: function () { return ui; }
  };
})(window.SL = window.SL || {});
