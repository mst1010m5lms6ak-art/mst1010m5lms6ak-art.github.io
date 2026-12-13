(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  var ui = {
    questMode: 'main',
    mainAreaIdx: 0,
    evAreaIdx: 0,
    raidElemIdx: 0,
    trainGroupIdx: 0,
    trainScrollLeft: 0,
    selectedStageId: 'main_1_1',
    stageDetailPage: 0,
    exchangeOpen: false,
    exchangeQty: 1,
    exchangeSelIdx: 0,
    exchangeHeroPage: 0,
    arenaCandidates: null,
    arenaSelIdx: 0,
    arenaInspectMemberIdx: -1,
    arenaInspectPage: 0,
    prepStage: null,
    prepParty: null,
    prepFocusHeroId: null,
    prepFocusPage: 0,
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

  var MODES = [
    { id:'main', label:'メイン' }, { id:'event', label:'イベント' }, { id:'arena', label:'闘技場' },
    { id:'raid', label:'レイド' }, { id:'wb', label:'WB' }, { id:'train', label:'鍛錬場' }
  ];

  // =========================================================================
  // 1. INTEGRATED SORTIE HUB (Clean 6-Mode Bar + Unified Horizontal Training Strip + Same-Row Detail Tap Cycle!)
  // =========================================================================
  function renderQuest(root) {
    D.clear(root);
    if (ui.exchangeOpen) { renderExchange(root); return; }

    var st = SL.State.get();

    // 6-Mode Uniform Segmented Deck (Quick ribbon 前回/次目標/召喚可/覚醒可 removed for spacious clean layout!)
    var seg = D.el('div', 'seg-bar seg-6');
    MODES.forEach(function (m) {
      var mOpen = SL.World.isModeUnlocked(m.id, st.cleared);
      var b = D.el('button', 'seg-btn' + (ui.questMode === m.id ? ' is-active' : '') + (mOpen ? '' : ' is-locked'), m.label);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tab');
        ui.questMode = m.id;
        ui.stageDetailPage = 0;
        ui.arenaInspectMemberIdx = -1;
        renderQuest(root);
      });
      seg.appendChild(b);
    });
    root.appendChild(seg);
    SL.Input.enhanceSlidingBar(seg, 'quest_mode');

    // Progressive Unlock Lock Screen
    if (!SL.World.isModeUnlocked(ui.questMode, st.cleared)) {
      var mMeta = MODES.find(function (m) { return m.id === ui.questMode; });
      var reqTxt = SL.World.getModeUnlockText(ui.questMode);
      SL.App.setTheme('road');
      SL.UITop.renderInfoCard(mMeta.label, reqTxt, [
        { title: '解放条件', body: reqTxt + 'されます。まずはメインエリアを進めて編成を鍛えよう！', cls: 'txt-gold', accent: 'gold' },
        { title: '戦場の特徴', body: ui.questMode === 'train' ? '4軸27種の条件限定戦で「鍛錬の書」を獲得し、キャラ技に固有効果を追加できる。' : ui.questMode === 'arena' ? '3候補の編成・装備を事前偵察して挑むソロ対戦。闘技場メダルで専用装備を交換。' : ui.questMode === 'event' ? '6種の世界観別イベントエリアで固有通貨と限定セット装備を集められる。' : ui.questMode === 'raid' ? '6属性×Lv10の単体ボス討伐戦。レイド勲章と高レア専用装備を狙える。' : '8人同時参戦の総力戦（物理有利・魔法有利・範囲全体有利の3種）。' }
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

    // Unified Single-Row Area / Category Bar + Exchange Button (Training compressed into 1 row!)
    var subRow = D.el('div', 'sub-strip');
    var subTabs = D.el('div', 'sub-tabs is-scroll-x');
    var stageList = [];
    var curLabel = '', curVal = 0;

    if (ui.questMode === 'main') {
      SL.World.MAIN_AREAS.forEach(function (a, i) {
        var b = D.el('button', 'chip-btn' + (ui.mainAreaIdx === i ? ' is-active' : ''), 'A' + a.area);
        b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.mainAreaIdx = i; ui.selectedStageId = a.stages[0].id; ui.stageDetailPage = 0; renderQuest(root); });
        subTabs.appendChild(b);
      });
      stageList = SL.World.MAIN_AREAS[ui.mainAreaIdx].stages;
      curLabel = '異界メダル'; curVal = st.currencies.riftMedal;
    } else if (ui.questMode === 'event') {
      SL.World.EVENT_AREAS.forEach(function (ev, i) {
        var b = D.el('button', 'chip-btn' + (ui.evAreaIdx === i ? ' is-active' : ''), 'E' + (i + 1));
        b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.evAreaIdx = i; ui.selectedStageId = ev.stages[0].id; ui.stageDetailPage = 0; renderQuest(root); });
        subTabs.appendChild(b);
      });
      var curEv = SL.World.EVENT_AREAS[ui.evAreaIdx];
      stageList = curEv.stages;
      curLabel = curEv.curName; curVal = st.currencies[curEv.currency] || 0;
    } else if (ui.questMode === 'raid') {
      SL.DataCore.ELEMENTS.forEach(function (el, i) {
        var b = D.el('button', 'chip-btn' + (ui.raidElemIdx === i ? ' is-active' : ''), el);
        b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.raidElemIdx = i; ui.selectedStageId = SL.World.RAID_STAGES[el][0].id; ui.stageDetailPage = 0; renderQuest(root); });
        subTabs.appendChild(b);
      });
      stageList = SL.World.RAID_STAGES[SL.DataCore.ELEMENTS[ui.raidElemIdx]];
      curLabel = 'レイド勲章'; curVal = st.currencies.raidCrest;
    } else if (ui.questMode === 'wb') {
      subTabs.appendChild(D.el('span', 'txt-accent', '8人総力戦・3種'));
      stageList = SL.World.WB_STAGES;
      curLabel = '星界核'; curVal = st.currencies.wbCore;
    } else if (ui.questMode === 'train') {
      // Unified Horizontal Scrollable List across ALL 27 Training Grounds (NO axis toggle button!)
      var allGroups = SL.World.TRAIN_FLAT_GROUPS;
      if (ui.trainGroupIdx < 0 || ui.trainGroupIdx >= allGroups.length) ui.trainGroupIdx = 0;
      allGroups.forEach(function (grp, gi) {
        if (grp.isFirstInAxis) {
          subTabs.appendChild(D.el('span', 'train-axis-sep', grp.axisShort));
        }
        var vb = D.el('button', 'chip-btn' + (ui.trainGroupIdx === gi ? ' is-active' : ''), grp.val);
        vb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.trainScrollLeft = subTabs.scrollLeft;
          ui.trainGroupIdx = gi;
          ui.selectedStageId = grp.tiers[0].id;
          ui.stageDetailPage = 0;
          renderQuest(root);
        });
        subTabs.appendChild(vb);
      });
      subTabs.addEventListener('scroll', function () { ui.trainScrollLeft = subTabs.scrollLeft; }, { passive: true });
      requestAnimationFrame(function () { subTabs.scrollLeft = ui.trainScrollLeft; });
      var selGrp = allGroups[ui.trainGroupIdx];
      stageList = selGrp.tiers;
      curLabel = selGrp.tomeName; curVal = st.currencies[selGrp.tomeKey] || 0;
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

    var selStage = stageList.find(function (s) { return s.id === ui.selectedStageId; }) || stageList[0];
    ui.selectedStageId = selStage.id;

    function syncTopStage(stg) {
      var pIds = SL.State.getPartyForStage(stg);
      var lastWave = stg.waves[stg.waves.length - 1];
      SL.App.setTheme(stg.theme);
      SL.Renderer.setScene({ mode: 'prep', bgSheet: stg.bgSheet, bgIdx: stg.bgIdx, partyIds: pIds, foeIds: lastWave.foes });
      SL.UITop.renderStage(stg, pIds, curLabel, curVal, { showCurrencies: true, page: ui.stageDetailPage });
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
      l.appendChild(D.el('span', 'px-tag col-rar' + (st.cleared[stg.id] ? ' is-clear' : (open ? '' : ' is-lock')), st.cleared[stg.id] ? '済' : (open ? '挑' : '錠')));
      l.appendChild(D.el('span', open ? 'txt-bright' : 'txt-muted', stg.name));
      row.appendChild(l);
      var hasGrowth = SL.World.isGrowthStage(stg);
      var r = D.el('div', 'row-gap');
      r.appendChild(D.el('span', 'px-tag ' + (open ? (hasGrowth ? gp.cls : 'gp-cap') : 'is-lock'), open ? (hasGrowth ? ('成長:' + gp.label) : '成長:-') : '未解放'));
      row.appendChild(r);

      SL.Input.bindRadialMenu(row, function () {
        return [
          { label: '出撃準備', cls: 'is-primary', onSelect: function () {
            if (!SL.World.isStageUnlocked(stg, st.cleared)) { SL.Audio.playSe('cancel'); SL.App.toast(SL.World.getStageUnlockText(stg)); return; }
            SL.Audio.playSe('tap'); openPrep(stg);
          }},
          { label: '出現敵', onSelect: function () {
            SL.Audio.playSe('tap'); ui.selectedStageId = stg.id; ui.stageDetailPage = 1; selStage = stg;
            Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
            row.classList.add('is-selected'); syncTopStage(stg);
          }},
          { label: '報酬', onSelect: function () {
            SL.Audio.playSe('tap'); ui.selectedStageId = stg.id; ui.stageDetailPage = 2; selStage = stg;
            Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
            row.classList.add('is-selected'); syncTopStage(stg);
          }},
          { label: '交換所', cls: 'is-gold', onSelect: function () {
            SL.Audio.playSe('tap'); ui.exchangeOpen = true; ui.exchangeSelIdx = 0; ui.exchangeQty = 1; renderExchange(root);
          }}
        ];
      }, function () {
        SL.Audio.playSe('tap');
        if (ui.selectedStageId === stg.id) {
          ui.stageDetailPage = (ui.stageDetailPage + 1) % 3;
        } else {
          ui.selectedStageId = stg.id;
          ui.stageDetailPage = 0;
        }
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
  // 2B. ARENA CONTENT (NO Pull-to-Refresh! True 3-Slide Carousel + Same-Card Detail Tap Cycle!)
  // =========================================================================
  function renderArenaContent(root) {
    var st = SL.State.get();
    SL.App.setTheme('arena');

    function triggerSearch() {
      var pow = SL.State.getPartyPower(st.presets4[st.activePreset4]);
      var cands = SL.World.generateArenaCandidates(pow);
      ui.arenaCandidates = null;
      ui.arenaInspectMemberIdx = -1;
      ui.arenaInspectPage = 0;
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
    subRow.appendChild(D.el('span', 'txt-bright num-tab', '闘技場メダル ' + F.compact(st.currencies.arenaCoin)));
    var rBtns = D.el('div', 'row-gap');
    if (ui.arenaCandidates) {
      var searchBtn = D.el('button', 'px-btn is-sm is-primary', '再探索');
      searchBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); triggerSearch(); });
      rBtns.appendChild(searchBtn);
    }
    var exBtn = D.el('button', 'px-btn is-sm is-gold');
    exBtn.appendChild(D.icon(5, 5, 'ico-sm'));
    exBtn.appendChild(D.txt('交換所'));
    exBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.exchangeOpen = true; ui.exchangeSelIdx = 0; ui.exchangeQty = 1; ui.exchangeHeroPage = 0; renderExchange(root); });
    rBtns.appendChild(exBtn);
    subRow.appendChild(rBtns);
    root.appendChild(subRow);

    if (!ui.arenaCandidates) {
      SL.Renderer.setScene({ mode: 'prep', bgSheet: 'special', bgIdx: 0, partyIds: st.presets4[st.activePreset4], foeIds: [] });
      SL.UITop.renderInfoCard('闘技場', 'ソロ対戦', [
        { title: '対戦の流れ', body: '「相手を探索」で互角・強敵・難敵の3候補を検索。全候補のキャラ詳細・技・装備・シナジーを確認してから挑める。', accent: 'gold' },
        { title: '報酬と仕様', body: '勝利で闘技場メダルと専用装備を獲得（能力成長は対象外）。メダルは交換所でLR闘技場装備と交換できる。', accent: 'accent' }
      ], false);
      var introBox = D.el('div', 'px-box-lg flex-1');
      introBox.appendChild(D.el('div', 'box-ttl', '対戦候補の探索'));
      introBox.appendChild(D.el('div', 'txt-sub', '現在の編成戦力にあわせて「互角」「強敵」「難敵」の3組を照合します。'));
      introBox.appendChild(D.el('div', 'txt-accent', '相手メンバーを選ぶと技・アビリティ・装備を事前偵察できます。'));
      root.appendChild(introBox);

      var foot0 = D.el('div', 'action-foot');
      foot0.appendChild(D.el('span', 'txt-sub num-tab', '現在戦力 ' + F.full(SL.State.getPartyPower(st.presets4[st.activePreset4]))));
      var firstSearchBtn = D.el('button', 'px-btn is-primary', '相手を探索');
      firstSearchBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); triggerSearch(); });
      foot0.appendChild(firstSearchBtn);
      root.appendChild(foot0);
      return;
    }

    var cand = ui.arenaCandidates[ui.arenaSelIdx] || ui.arenaCandidates[0];
    var cTabs = D.el('div', 'seg-bar seg-3');
    ui.arenaCandidates.forEach(function (c, i) {
      var b = D.el('button', 'seg-btn' + (ui.arenaSelIdx === i ? ' is-active' : ''), c.tierLabel + ' +' + c.arenaCoin);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tab');
        if (ui.arenaSelIdx === i) {
          // Re-tap active candidate tab: return to stage overview or cycle 3 stage pages!
          if (ui.arenaInspectMemberIdx >= 0) {
            ui.arenaInspectMemberIdx = -1;
            ui.arenaInspectPage = 0;
            ui.stageDetailPage = 0;
          } else {
            ui.stageDetailPage = (ui.stageDetailPage + 1) % 3;
          }
        } else {
          ui.arenaSelIdx = i;
          ui.arenaInspectMemberIdx = -1;
          ui.arenaInspectPage = 0;
          ui.stageDetailPage = 0;
        }
        renderQuest(root);
      });
      cTabs.appendChild(b);
    });
    root.appendChild(cTabs);
    SL.Input.enhanceSlidingBar(cTabs, 'arena_tier');

    // True Multi-Slide Carousel with .is-flex -> ALWAYS fits cleanly above pinned 出撃準備へ footer even on iPhone SE!
    var viewport = D.el('div', 'carousel-viewport is-flex');
    var track = D.el('div', 'carousel-track');

    function syncArenaTop() {
      var activeCand = ui.arenaCandidates[ui.arenaSelIdx] || ui.arenaCandidates[0];
      if (ui.arenaInspectMemberIdx >= 0) {
        var amSel = activeCand.arenaMembers[ui.arenaInspectMemberIdx];
        SL.UITop.renderHeroDetail(amSel.heroId, { arenaMember: amSel, page: ui.arenaInspectPage });
      } else {
        SL.Renderer.setScene({ mode: 'prep', bgSheet: 'special', bgIdx: 0, partyIds: st.presets4[st.activePreset4], foeIds: activeCand.waves[0].foes });
        SL.UITop.renderStage(activeCand, st.presets4[st.activePreset4], '闘技場メダル', st.currencies.arenaCoin, { showCurrencies: true, page: ui.stageDetailPage });
      }
    }

    ui.arenaCandidates.forEach(function (cItem, cIdx) {
      var slide = D.el('div', 'carousel-slide');
      var mBox = D.el('div', 'px-box arena-card');
      var rivalDefs = cItem.arenaMembers.map(function (m) { return SL.Units.HERO_BY_ID[m.heroId]; });
      var rSyn = SL.DataCore.evalSynergies(rivalDefs);
      var mHead = D.el('div', 'box-ttl is-clickable');
      mHead.appendChild(D.el('span', '', cItem.tierLabel + '：' + cItem.rivalName));
      mHead.appendChild(D.el('span', 'txt-accent num-tab', '報酬メダル +' + cItem.arenaCoin));
      mBox.appendChild(mHead);

      // Tapping arena card header or synergy area cycles the 3 stage overview pages (or exits rival hero detail)!
      mBox.addEventListener('click', function (ev) {
        if (viewport.dataset.swiping) return;
        if (ev.target && ev.target.closest && ev.target.closest('.slot-card')) return;
        SL.Audio.playSe('tap');
        ui.arenaSelIdx = cIdx;
        if (ui.arenaInspectMemberIdx >= 0) {
          ui.arenaInspectMemberIdx = -1;
          ui.arenaInspectPage = 0;
          ui.stageDetailPage = 0;
        } else {
          ui.stageDetailPage = (ui.stageDetailPage + 1) % 3;
        }
        renderQuest(root);
      });

      var mRow = D.el('div', 'arena-4-row');
      cItem.arenaMembers.forEach(function (am, mi) {
        var def = SL.Units.HERO_BY_ID[am.heroId];
        var card = D.el('button', 'slot-card' + (cIdx === ui.arenaSelIdx && ui.arenaInspectMemberIdx === mi ? ' is-selected' : ''));
        var rTop = D.el('div', 'row-gap');
        rTop.appendChild(SL.UITop.rarityBadge(def.rarity));
        rTop.appendChild(D.el('span', 'slot-sub', def.element + '☆' + am.awaken));
        card.appendChild(rTop);
        card.appendChild(D.el('div', 'slot-name', def.name));
        SL.Input.bindRadialMenu(card, function () {
          return [
            { label: 'アビリティ', onSelect: function () { SL.Audio.playSe('tap'); ui.arenaSelIdx = cIdx; ui.arenaInspectMemberIdx = mi; ui.arenaInspectPage = 0; renderQuest(root); } },
            { label: '技', cls: 'is-gold', onSelect: function () { SL.Audio.playSe('tap'); ui.arenaSelIdx = cIdx; ui.arenaInspectMemberIdx = mi; ui.arenaInspectPage = 1; renderQuest(root); } },
            { label: '装備', onSelect: function () { SL.Audio.playSe('tap'); ui.arenaSelIdx = cIdx; ui.arenaInspectMemberIdx = mi; ui.arenaInspectPage = 2; renderQuest(root); } },
            { label: '概要へ', cls: 'is-primary', onSelect: function () { SL.Audio.playSe('tap'); ui.arenaInspectMemberIdx = -1; ui.stageDetailPage = 0; renderQuest(root); } }
          ];
        }, function () {
          if (viewport.dataset.swiping) return;
          SL.Audio.playSe('tap');
          if (ui.arenaSelIdx === cIdx && ui.arenaInspectMemberIdx === mi) {
            ui.arenaInspectPage = (ui.arenaInspectPage + 1) % 4;
          } else {
            ui.arenaSelIdx = cIdx;
            ui.arenaInspectMemberIdx = mi;
            ui.arenaInspectPage = 0;
          }
          renderQuest(root);
        });
        mRow.appendChild(card);
      });
      mBox.appendChild(mRow);
      mBox.appendChild(D.el('div', 'txt-accent', '相手シナジー：' + (rSyn.active.length ? rSyn.active.slice(0, 3).map(function (s) { return s.name; }).join(' / ') : 'なし')));
      slide.appendChild(mBox);
      track.appendChild(slide);
    });

    viewport.appendChild(track);
    root.appendChild(viewport);

    var dots = D.el('div', 'swipe-dots');
    for (var di = 0; di < ui.arenaCandidates.length; di++) {
      (function (idx) {
        var dt = D.el('span', 'swipe-dot' + (idx === ui.arenaSelIdx ? ' is-active' : ''));
        dt.addEventListener('click', function () {
          if (idx === ui.arenaSelIdx) return;
          SL.Audio.playSe('swipe');
          ui.arenaSelIdx = idx;
          ui.arenaInspectMemberIdx = -1;
          ui.arenaInspectPage = 0;
          renderQuest(root);
        });
        dots.appendChild(dt);
      })(di);
    }
    root.appendChild(dots);

    SL.Input.bindCarouselPager(viewport, track, {
      count: ui.arenaCandidates.length,
      index: ui.arenaSelIdx,
      onChange: function (ni) {
        ui.arenaSelIdx = ni;
        ui.arenaInspectMemberIdx = -1;
        ui.arenaInspectPage = 0;
        renderQuest(root);
      }
    });

    syncArenaTop();

    var foot = D.el('div', 'action-foot');
    foot.appendChild(D.el('span', 'txt-bright', cand.tierLabel + '：' + cand.rivalName));
    var goBtn = D.el('button', 'px-btn is-primary', '出撃準備へ');
    goBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); openPrep(cand); });
    foot.appendChild(goBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 2C. IN-CONTENT EXCHANGE SHOP
  // =========================================================================
  function renderExchange(root) {
    D.clear(root);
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
      if (item.kind === 'hero') {
        var hOwned = !!st.heroes[item.heroId];
        SL.UITop.renderHeroDetail(item.heroId, { page: ui.exchangeHeroPage, codexMode: !hOwned });
      } else if (item.kind === 'equip') {
        var ed = SL.World.EQUIP_DEF_BY_ID[item.defId];
        SL.UITop.renderEquipCard(ed, '【交換】', balTxt);
      } else {
        var curGiveHeld = st.currencies[item.giveKey] || 0;
        SL.UITop.renderInfoCard(shop.title, shop.curName + ' ' + F.full(held), [
          { title: item.label + '（現在所持：' + F.full(curGiveHeld) + '）', body: '必要数：' + shop.curName + ' ' + F.full(item.cost) + '　／　合計：' + F.full(total), accent: 'gold' },
          { title: '交換後の残高', body: balTxt, cls: remain >= 0 ? 'txt-accent num-tab' : 'txt-bad num-tab', accent: 'accent' }
        ], false);
      }
    }
    syncShopTop(selItem, ui.exchangeQty);

    var head = D.el('div', 'sub-strip');
    head.appendChild(D.el('span', 'txt-title num-tab', shop.title + '（' + F.full(held) + '）'));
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
      if (it.kind === 'hero') {
        var hd = SL.Units.HERO_BY_ID[it.heroId];
        if (hd) {
          l.appendChild(SL.UITop.rarityBadge(hd.rarity, true));
          l.appendChild(SL.UITop.elemTag(hd.element, true));
        }
        l.appendChild(D.el('span', 'txt-gold', it.label));
        if (st.heroes[it.heroId]) l.appendChild(D.el('span', 'px-tag is-clear', '所持済'));
      } else if (it.kind === 'equip') {
        var ed = SL.World.EQUIP_DEF_BY_ID[it.defId];
        if (ed) l.appendChild(SL.UITop.rarityBadge(ed.rarity, true));
        l.appendChild(D.el('span', 'txt-bright', it.label));
      } else {
        l.appendChild(D.el('span', 'px-tag col-rar', '資材'));
        l.appendChild(D.el('span', 'txt-bright', it.label));
      }
      row.appendChild(l);
      row.appendChild(D.el('span', (held >= it.cost ? 'txt-gold' : 'txt-muted') + ' num-tab', F.full(it.cost)));
      row.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        if (ui.exchangeSelIdx === idx && it.kind === 'hero') {
          ui.exchangeHeroPage = (ui.exchangeHeroPage + 1) % (st.heroes[it.heroId] ? 4 : 3);
          syncShopTop(it, ui.exchangeQty);
          return;
        }
        ui.exchangeSelIdx = idx;
        ui.exchangeQty = 1;
        ui.exchangeHeroPage = 0;
        renderExchange(root);
      });
      sc.list.appendChild(row);
    });
    root.appendChild(sc.wrap);
    sc.restore();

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
        if (selItem.kind === 'hero') {
          var hd = SL.Units.HERO_BY_ID[selItem.heroId];
          var msg = res.recruited
            ? ((hd ? hd.name : selItem.label) + ' が仲間になりました！' + (res.shardsAdded ? ('（欠片 +' + res.shardsAdded + '）') : ''))
            : ((hd ? hd.name : selItem.label) + ' の欠片 +' + res.shardsAdded + ' を獲得！');
          SL.App.toast(msg);
        } else {
          SL.App.toast(selItem.label + ' ×' + ui.exchangeQty + ' を交換しました！');
        }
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
  // 3. PRE-BATTLE SORTIE SCREEN (True Multi-Slide Preset Carousel + Clean Auto-Sell Only Here!)
  // =========================================================================
  function openPrep(stage) {
    ui.prepStage = stage;
    ui.prepParty = SL.State.getPartyForStage(stage);
    ui.prepFocusHeroId = null;
    ui.prepFocusPage = 0;
    ui.stageDetailPage = 0;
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
      if (ui.prepFocusHeroId) {
        SL.UITop.renderHeroDetail(ui.prepFocusHeroId, { page: ui.prepFocusPage });
      } else {
        SL.Renderer.setScene({ mode: 'prep', bgSheet: stage.bgSheet, bgIdx: stage.bgIdx, partyIds: partyIds, foeIds: lastWave.foes });
        SL.UITop.renderStage(stage, partyIds, check.ok ? '適合' : '要確認', '', { page: ui.stageDetailPage });
      }
    }
    syncPrepTop();

    var sc = makeScrollList('prep_body');

    var isWB = stage.partySize === 8;
    var pBox = D.el('div', 'px-box');
    var pHead = D.el('div', 'row-between is-clickable');
    var preList = stage.mode === 'train' ? [partyIds] : (isWB ? st.presets8 : st.presets4);
    var curPre = stage.mode === 'train' ? 0 : (isWB ? st.activePreset8 : st.activePreset4);
    var preLabel = stage.mode === 'train' ? '専用編成' : (isWB ? ('WB ' + (curPre + 1) + '/3') : ('編成 ' + (curPre + 1) + '/5'));
    pHead.appendChild(D.el('span', 'txt-gold', '出撃編成（' + partyIds.length + '/' + stage.partySize + '）' + (check.ok ? '' : ' ※' + check.msg)));
    pHead.appendChild(D.el('span', 'px-tag', preLabel));
    pHead.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      if (ui.prepFocusHeroId) {
        ui.prepFocusHeroId = null;
        ui.stageDetailPage = 0;
      } else {
        ui.stageDetailPage = (ui.stageDetailPage + 1) % 3;
      }
      renderPrep(root);
    });
    pBox.appendChild(pHead);

    var viewport = D.el('div', 'carousel-viewport');
    var track = D.el('div', 'carousel-track');

    preList.forEach(function (slideParty) {
      var slide = D.el('div', 'carousel-slide');
      var dock = D.el('div', 'party-slot-dock');
      var pRow = D.el('div', isWB ? 'party-8-row' : 'party-4-row');
      var lim = isWB ? 8 : 4;
      for (var i = 0; i < lim; i++) {
        (function (hid) {
          var d = hid ? SL.Units.HERO_BY_ID[hid] : null;
          var c = D.el('button', 'slot-card' + (hid && hid === ui.prepFocusHeroId ? ' is-selected' : ''));
          if (d) {
            c.appendChild(SL.UITop.rarityBadge(d.rarity));
            c.appendChild(D.el('div', 'slot-name', d.name));
            SL.Input.bindRadialMenu(c, function () {
              return [
                { label: 'アビリティ', onSelect: function () { SL.Audio.playSe('tap'); ui.prepFocusHeroId = hid; ui.prepFocusPage = 0; renderPrep(root); } },
                { label: '技', cls: 'is-gold', onSelect: function () { SL.Audio.playSe('tap'); ui.prepFocusHeroId = hid; ui.prepFocusPage = 1; renderPrep(root); } },
                { label: '装備', onSelect: function () { SL.Audio.playSe('tap'); ui.prepFocusHeroId = hid; ui.prepFocusPage = 2; renderPrep(root); } },
                { label: '概要へ', cls: 'is-primary', onSelect: function () { SL.Audio.playSe('tap'); ui.prepFocusHeroId = null; ui.stageDetailPage = 0; renderPrep(root); } }
              ];
            }, function () {
              if (viewport.dataset.swiping) return;
              SL.Audio.playSe('tap');
              if (ui.prepFocusHeroId === hid) {
                ui.prepFocusPage = (ui.prepFocusPage + 1) % 4;
              } else {
                ui.prepFocusHeroId = hid;
                ui.prepFocusPage = 0;
              }
              renderPrep(root);
            });
          } else {
            c.appendChild(D.el('div', 'txt-muted', '空き'));
          }
          pRow.appendChild(c);
        })(slideParty[i] || null);
      }
      dock.appendChild(pRow);
      slide.appendChild(dock);
      track.appendChild(slide);
    });
    viewport.appendChild(track);
    pBox.appendChild(viewport);

    if (preList.length > 1) {
      var dots = D.el('div', 'swipe-dots');
      for (var di = 0; di < preList.length; di++) {
        (function (idx) {
          var dt = D.el('span', 'swipe-dot' + (idx === curPre ? ' is-active' : ''));
          dt.addEventListener('click', function () {
            if (idx === curPre) return;
            SL.Audio.playSe('swipe');
            if (isWB) { st.activePreset8 = idx; ui.prepParty = st.presets8[idx].slice(); }
            else { st.activePreset4 = idx; ui.prepParty = st.presets4[idx].slice(); }
            ui.prepFocusHeroId = null;
            SL.State.scheduleSave();
            renderPrep(root);
          });
          dots.appendChild(dt);
        })(di);
      }
      pBox.appendChild(dots);

      SL.Input.bindCarouselPager(viewport, track, {
        count: preList.length,
        index: curPre,
        onChange: function (ni) {
          if (isWB) { st.activePreset8 = ni; ui.prepParty = st.presets8[ni].slice(); }
          else { st.activePreset4 = ni; ui.prepParty = st.presets4[ni].slice(); }
          ui.prepFocusHeroId = null;
          SL.State.scheduleSave();
          renderPrep(root);
        }
      });
    }

    var pDefs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var pSyn = SL.DataCore.evalSynergies(pDefs);
    var synTxt = pSyn.active.length ? pSyn.active.map(function (s) { return s.name; }).join(' / ') : 'なし';
    pBox.appendChild(D.el('div', 'txt-accent', 'シナジー(' + pSyn.active.length + ')：' + synTxt));
    sc.list.appendChild(pBox);

    // Auto-Repeat Toggle
    var repBox = D.el('div', 'px-box row-between');
    repBox.appendChild(D.el('span', 'txt-bright', '自動周回'));
    repBox.appendChild(D.toggle('', st.autoRepeat && stage.mode !== 'arena', function (next) {
      st.autoRepeat = next;
      SL.State.scheduleSave();
      renderPrep(root);
    }, stage.mode === 'arena'));
    sc.list.appendChild(repBox);

    // Auto-Sell Setting (ONLY here on pre-battle sortie screen; redundant subtext removed!)
    var sellBox = D.el('div', 'px-box');
    sellBox.appendChild(D.el('div', 'box-ttl', '自動売却'));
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
    SL.Input.enhanceSlidingBar(sellBar, 'prep_autosell');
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
