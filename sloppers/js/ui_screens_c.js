(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  var ui = {
    battleTab: 'ally',     // 'ally' | 'foe' (Action log removed!)
    inspectedStatus: null, // { unitId, kind:'buff'|'ail', key, unitName, pct, dur } — ONLY shown while paused!
    resultViewMode: 'summary', // 'summary' | 'last'
    summonTab: 'normal',
    summonPlaying: false,
    summonResults: null,
    summonSelHeroId: null,
    summonHeroPage: 0,
    codexTab: 'hero',      // 'hero' | 'foe' | 'equip' | 'synergy' | 'status'
    codexSelId: null,
    codexPage: 0,
    settingsTab: 'config', // 'config' | 'help'
    helpTopicId: 'elem',
    helpPage: 0,
    scrollCache: {}
  };

  var bMount = {
    root: null,
    battleRef: null,
    tab: null,
    gridEl: null,
    popEl: null,
    footHost: null,
    leaveArmed: false,
    unitRows: {}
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

  // =========================================================================
  // 1. BATTLE BOTTOM PANEL (Zero-Scroll 4-Unit Grid + Pause-Only Mini Detail Popover!)
  // =========================================================================
  function renderStatusPopover() {
    var pop = bMount.popEl;
    if (!pop) return;
    D.clear(pop);
    var b = SL.Battle.get();
    var sel = ui.inspectedStatus;
    if (!b || !b.paused || !sel) {
      pop.className = 'battle-mini-popover is-hidden';
      return;
    }

    var cls = 'battle-mini-popover';
    var topRow = D.el('div', 'row-between');
    var l = D.el('div', 'row-gap');
    var descTxt = '';

    if (sel.kind === 'buff') {
      var bd = SL.DataCore.BUFF_DEFS[sel.key];
      if (!bd) { pop.className = 'battle-mini-popover is-hidden'; return; }
      cls += bd.good ? ' is-good' : ' is-bad';
      l.appendChild(D.icon(bd.ico, bd.row !== undefined ? bd.row : 2, 'ico-sm'));
      var valTxt = sel.key === 'invuln' ? '無敵' : ((bd.good ? '+' : '-') + sel.pct + '%');
      l.appendChild(D.el('span', 'txt-bright num-tab', (sel.unitName ? (sel.unitName + '：') : '') + bd.name + ' ' + valTxt + '（残' + sel.dur + 'T）'));
      descTxt = bd.desc;
    } else {
      var ad = SL.DataCore.STATUS_BY_ID[sel.key];
      if (!ad) { pop.className = 'battle-mini-popover is-hidden'; return; }
      cls += ' is-ail';
      l.appendChild(D.icon(ad.ico, 2, 'ico-sm'));
      l.appendChild(D.el('span', 'txt-bright num-tab', (sel.unitName ? (sel.unitName + '：') : '') + ad.name + '（残' + sel.dur + 'T）'));
      descTxt = ad.short || ad.desc;
    }

    topRow.appendChild(l);
    var closeBtn = D.el('button', 'mini-pop-close', '閉じる');
    closeBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.inspectedStatus = null;
      renderStatusPopover();
      patchBattleUI();
    });
    topRow.appendChild(closeBtn);
    pop.className = cls;
    pop.appendChild(topRow);
    pop.appendChild(D.el('div', 'txt-sub', descTxt));
  }

  function buildStatusIcons(u, lane) {
    D.clear(lane);
    Object.keys(u.buffs).forEach(function (k) {
      var bd = SL.DataCore.BUFF_DEFS[k];
      if (!bd) return;
      var pct = SL.Battle.getBuffPct(u, k);
      var dur = u.buffs[k].dur;
      var isSel = !!(ui.inspectedStatus && ui.inspectedStatus.unitId === u.uid && ui.inspectedStatus.kind === 'buff' && ui.inspectedStatus.key === k);
      var btn = D.el('button', 'st-ico-btn ' + (bd.good ? 'is-good' : 'is-bad') + (isSel ? ' is-sel' : ''));
      btn.appendChild(D.icon(bd.ico, bd.row !== undefined ? bd.row : 2, 'ico-sm'));
      btn.appendChild(D.el('span', 'st-ico-dur', String(dur)));
      btn.addEventListener('click', function () {
        var b = SL.Battle.get();
        SL.Audio.playSe('tap');
        if (!b || !b.paused) {
          SL.App.toast('一時停止中にアイコンをタップすると詳細を確認できます');
          return;
        }
        if (ui.inspectedStatus && ui.inspectedStatus.unitId === u.uid && ui.inspectedStatus.kind === 'buff' && ui.inspectedStatus.key === k) {
          ui.inspectedStatus = null;
        } else {
          ui.inspectedStatus = { unitId: u.uid, unitName: u.name, kind: 'buff', key: k, pct: pct, dur: dur };
        }
        renderStatusPopover();
        buildStatusIcons(u, lane);
      });
      lane.appendChild(btn);
    });

    Object.keys(u.ailments).forEach(function (k) {
      var ad = SL.DataCore.STATUS_BY_ID[k];
      if (!ad) return;
      var dur = u.ailments[k].dur;
      var isSel = !!(ui.inspectedStatus && ui.inspectedStatus.unitId === u.uid && ui.inspectedStatus.kind === 'ail' && ui.inspectedStatus.key === k);
      var btn = D.el('button', 'st-ico-btn is-ail' + (isSel ? ' is-sel' : ''));
      btn.appendChild(D.icon(ad.ico, 2, 'ico-sm'));
      btn.appendChild(D.el('span', 'st-ico-dur', String(dur)));
      btn.addEventListener('click', function () {
        var b = SL.Battle.get();
        SL.Audio.playSe('tap');
        if (!b || !b.paused) {
          SL.App.toast('一時停止中にアイコンをタップすると詳細を確認できます');
          return;
        }
        if (ui.inspectedStatus && ui.inspectedStatus.unitId === u.uid && ui.inspectedStatus.kind === 'ail' && ui.inspectedStatus.key === k) {
          ui.inspectedStatus = null;
        } else {
          ui.inspectedStatus = { unitId: u.uid, unitName: u.name, kind: 'ail', key: k, dur: dur };
        }
        renderStatusPopover();
        buildStatusIcons(u, lane);
      });
      lane.appendChild(btn);
    });
  }

  function unitStatusSig(u) {
    var parts = [u.alive ? 1 : 0, u.hp, u.breakVal, u.broken];
    Object.keys(u.buffs).forEach(function (k) { parts.push(k, u.buffs[k].st, u.buffs[k].dur); });
    Object.keys(u.ailments).forEach(function (k) { parts.push(k, u.ailments[k].dur); });
    return parts.join('|');
  }

  function rebuildBattleFooter() {
    if (!bMount.footHost) return;
    var b = SL.Battle.get();
    var st = SL.State.get();
    if (!b) return;
    D.clear(bMount.footHost);

    var canRep = b.stage.mode !== 'arena';
    bMount.footHost.appendChild(D.toggle('自動周回', !!(st.autoRepeat && canRep), function (next) {
      st.autoRepeat = next;
      SL.State.scheduleSave();
      SL.App.toast(next ? '自動周回をONにしました' : 'この戦闘終了後にリザルトへ移行します');
      rebuildBattleFooter();
    }, !canRep));

    var rWrap = D.el('div', 'row-gap');
    // Only while paused: safe 2-tap return to sortie list (NO retreat button!)
    if (b.paused) {
      var lvBtn = D.el('button', 'px-btn is-sm' + (bMount.leaveArmed ? ' is-warn' : ''), bMount.leaveArmed ? 'もう一度押す' : '出撃一覧へ');
      lvBtn.addEventListener('click', function () {
        if (!bMount.leaveArmed) {
          bMount.leaveArmed = true;
          SL.Audio.playSe('tap');
          SL.App.toast('もう一度押すと出撃一覧へ戻ります');
          rebuildBattleFooter();
          return;
        }
        SL.Audio.playSe('cancel');
        bMount.leaveArmed = false;
        SL.App.leaveBattleToQuest();
      });
      rWrap.appendChild(lvBtn);
    }

    var pauseBtn = D.el('button', 'px-btn is-sm' + (b.paused ? ' is-gold' : ''));
    pauseBtn.appendChild(D.icon(b.paused ? 13 : 12, 4, 'ico-sm'));
    pauseBtn.appendChild(D.txt(b.paused ? '再開' : '一時停止'));
    pauseBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      bMount.leaveArmed = false;
      var nowPaused = SL.Battle.togglePause();
      if (!nowPaused) ui.inspectedStatus = null;
      renderStatusPopover();
      rebuildBattleFooter();
    });
    rWrap.appendChild(pauseBtn);
    bMount.footHost.appendChild(rWrap);
  }

  function renderBattleUI(root) {
    var b = SL.Battle.get();
    if (!b) return;
    SL.UITop.renderBattle();

    if (bMount.root === root && bMount.battleRef === b && bMount.tab === ui.battleTab && bMount.gridEl && root.contains(bMount.gridEl)) {
      patchBattleUI();
      return;
    }

    D.clear(root);
    bMount.root = root;
    bMount.battleRef = b;
    bMount.tab = ui.battleTab;
    bMount.unitRows = {};
    bMount.leaveArmed = false;
    ui.inspectedStatus = null;

    // 2 Spacious Tabs ONLY (Ally / Foe — Inspector bar removed so all 4 units fit with ZERO scroll!)
    var seg = D.el('div', 'seg-bar seg-2');
    [['ally','味方状態'],['foe','敵状態']].forEach(function (t) {
      var btn = D.el('button', 'seg-btn' + (ui.battleTab === t[0] ? ' is-active' : ''), t[1]);
      btn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.battleTab = t[0];
        ui.inspectedStatus = null;
        bMount.tab = null;
        renderBattleUI(root);
      });
      seg.appendChild(btn);
    });
    root.appendChild(seg);

    // Zero-Scroll 4-Row (or 2x4 WB) Grid for Allies & Foes!
    var grid = D.el('div', 'battle-unit-grid');
    bMount.gridEl = grid;
    root.appendChild(grid);

    // Pause-Only Mini Detail Popover (hidden during active battle -> ZERO shift!)
    var pop = D.el('div', 'battle-mini-popover is-hidden');
    bMount.popEl = pop;
    root.appendChild(pop);

    // Footer: Left Auto-Repeat Toggle + Right Pause/Resume (NO Retreat button!)
    var foot = D.el('div', 'action-foot');
    bMount.footHost = foot;
    root.appendChild(foot);
    rebuildBattleFooter();

    patchBattleUI();
  }

  function patchBattleUI() {
    var b = SL.Battle.get();
    if (!b || !bMount.gridEl) return;

    var list = ui.battleTab === 'ally' ? b.allies : b.foes;
    var isEight = list.length > 4;
    bMount.gridEl.classList.toggle('is-eight', isEight);

    var needRowRebuild = (Object.keys(bMount.unitRows).length !== list.length);
    if (!needRowRebuild) {
      for (var ci = 0; ci < list.length; ci++) {
        if (!bMount.unitRows[list[ci].uid]) { needRowRebuild = true; break; }
      }
    }

    if (needRowRebuild) {
      D.clear(bMount.gridEl);
      bMount.unitRows = {};
      list.forEach(function (u) {
        var box = D.el('div', 'px-box unit-insp' + (u.alive ? '' : ' is-ko'));
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        if (!isEight) l.appendChild(SL.UITop.elemTag(u.element, true));
        else l.appendChild(D.icon(SL.DataCore.ELEMENT_META[u.element].ico, 0, 'ico-sm'));
        l.appendChild(D.el('span', 'txt-bright', u.name));
        r1.appendChild(l);
        var hpEl = D.el('span', 'txt-sub num-tab', '');
        r1.appendChild(hpEl);
        box.appendChild(r1);

        var lane = D.el('div', 'status-icon-lane');
        box.appendChild(lane);

        bMount.gridEl.appendChild(box);
        bMount.unitRows[u.uid] = { box: box, hpEl: hpEl, laneEl: lane, lastSig: '' };
      });
    }

    list.forEach(function (u) {
      var rec = bMount.unitRows[u.uid];
      if (!rec) return;
      var s = unitStatusSig(u);
      if (s === rec.lastSig) return;
      rec.lastSig = s;
      rec.box.classList.toggle('is-ko', !u.alive);
      var rTxt = isEight
        ? (F.compact(u.hp) + '/' + F.compact(u.maxHp))
        : ('HP ' + F.compact(u.hp) + '/' + F.compact(u.maxHp) +
            (u.breakMax > 0 ? ('  BRK ' + (u.broken > 0 ? 'BREAK!' : u.breakVal + '/' + u.breakMax)) : ''));
      rec.hpEl.textContent = rTxt;
      rec.hpEl.className = (u.broken > 0 ? 'txt-accent' : 'txt-sub') + ' num-tab';
      buildStatusIcons(u, rec.laneEl);
    });
  }

  // =========================================================================
  // 2. RESULT SCREEN (Single-Battle + Dedicated Repeat-End Summary + Right-Edge Return!)
  // =========================================================================
  function renderResult(root, res) {
    D.clear(root);
    bMount.battleRef = null;
    if (!res) { SL.App.setTab('quest'); return; }
    var st = SL.State.get();
    var sum = res.repeatSummary;
    if (!sum) ui.resultViewMode = 'last';
    else if (ui.resultViewMode !== 'summary' && ui.resultViewMode !== 'last') ui.resultViewMode = 'summary';
    var showSum = !!(sum && ui.resultViewMode === 'summary');

    SL.Renderer.setScene({
      mode: 'result',
      bgSheet: res.stage.bgSheet,
      bgIdx: res.stage.bgIdx,
      partyIds: SL.Battle.get() ? SL.Battle.get().partyIds : st.presets4[st.activePreset4],
      result: res,
      resultViewMode: showSum ? 'summary' : 'last'
    });
    SL.UITop.renderResultTop(res, { viewMode: showSum ? 'summary' : 'last' });

    if (sum) {
      var vSeg = D.el('div', 'seg-bar seg-2');
      [['summary', '周回まとめ（' + sum.totalRuns + '戦）'], ['last', '最終戦の詳細']].forEach(function (t) {
        var b = D.el('button', 'seg-btn' + (ui.resultViewMode === t[0] ? ' is-active' : ''), t[1]);
        b.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.resultViewMode = t[0];
          renderResult(root, res);
        });
        vSeg.appendChild(b);
      });
      root.appendChild(vSeg);
    }

    var sc = makeScrollList('result');
    var unlockedList = showSum ? sum.newlyUnlocked : (res.newlyUnlocked || []);
    if (unlockedList.length) {
      var uBox = D.el('div', 'px-box is-gold');
      uBox.appendChild(D.el('div', 'box-ttl', '新解放'));
      unlockedList.forEach(function (lbl) {
        uBox.appendChild(D.el('div', 'txt-gold', '★ ' + lbl));
      });
      sc.list.appendChild(uBox);
    }

    // Currencies & Materials (Icon + Number ONLY — ZERO 貨/装 1-kanji labels!)
    var curBox = D.el('div', 'px-box');
    curBox.appendChild(D.el('div', 'box-ttl', showSum ? '周回累計 獲得通貨・素材' : '獲得通貨・素材'));
    var gotGold = showSum ? sum.gold : (res.won ? res.drops.gold : 0);
    var gotCurs = showSum ? sum.currencies : (res.won ? res.drops.currencies : []);
    if (gotGold > 0 || gotCurs.length > 0) {
      var curRow = D.el('div', 'tag-wrap');
      if (gotGold > 0) {
        var gTag = D.el('span', 'px-tag is-ready num-tab');
        gTag.appendChild(D.icon(4, 3, 'ico-sm'));
        var gNum = D.el('span', '', '+0');
        gTag.appendChild(gNum);
        curRow.appendChild(gTag);
        F.rollUp(gNum, 0, gotGold, function (v) { return '+' + F.full(v); }, 380);
      }
      gotCurs.forEach(function (c) {
        curRow.appendChild(D.el('span', 'px-tag num-tab', c.label + ' +' + F.full(c.amt)));
      });
      curBox.appendChild(curRow);
    } else {
      curBox.appendChild(D.el('div', 'txt-muted', '獲得なし'));
    }
    sc.list.appendChild(curBox);

    // Equipment Drops & Auto-Sell Summary
    var eqList = showSum ? sum.equips : (res.drops ? res.drops.equips : []);
    var autoCnt = showSum ? sum.autoSoldCount : (res.drops ? res.drops.autoSoldCount : 0);
    var autoGold = showSum ? sum.autoSoldGold : (res.drops ? res.drops.autoSoldGold : 0);
    var autoMed = showSum ? sum.autoSoldMedals : (res.drops ? res.drops.autoSoldMedals : 0);

    var eqBox = D.el('div', 'px-box');
    var eqHead = D.el('div', 'box-ttl');
    eqHead.appendChild(D.el('span', '', showSum ? ('累計獲得装備（' + eqList.length + '件）') : '獲得装備'));
    if (autoCnt > 0) eqHead.appendChild(D.el('span', 'txt-accent num-tab', '自動売却 ' + autoCnt + '件'));
    eqBox.appendChild(eqHead);

    if (eqList.length) {
      eqList.slice(0, 14).forEach(function (ed) {
        var card = D.el('div', 'info-item-card');
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(ed.rarity, true));
        l.appendChild(D.el('span', 'txt-bright', ed.name));
        r1.appendChild(l);
        r1.appendChild(D.el('span', 'txt-sub', ed.slot));
        card.appendChild(r1);
        var stParts = Object.keys(ed.stats || {}).map(function (k) {
          return k + '+' + ed.stats[k] + (k === 'CRIT' || k === 'AVD' ? '%' : '');
        });
        var sm = SL.World.EQUIP_SETS[ed.setId];
        var r2 = D.el('div', 'row-between');
        r2.appendChild(D.el('span', 'txt-accent num-tab', stParts.join(' ')));
        if (sm) r2.appendChild(D.el('span', 'txt-muted', sm.name));
        card.appendChild(r2);
        eqBox.appendChild(card);
      });
      if (eqList.length > 14) eqBox.appendChild(D.el('div', 'txt-muted', 'ほか ' + (eqList.length - 14) + '件を所持枠へ追加'));
    } else {
      eqBox.appendChild(D.el('div', 'txt-muted', '新規追加装備なし'));
    }
    if (autoCnt > 0) {
      var asRow = D.el('div', 'row-gap');
      asRow.appendChild(D.el('span', 'txt-accent', '自動売却計：'));
      asRow.appendChild(D.curSpan(4, '+' + F.full(autoGold), 'txt-gold'));
      asRow.appendChild(D.curSpan(5, '+' + F.full(autoMed), 'txt-accent'));
      eqBox.appendChild(asRow);
    }
    sc.list.appendChild(eqBox);

    root.appendChild(sc.wrap);
    sc.restore();

    // Footer: Left [もう一度挑む] + Right-Edge [出撃一覧へ戻る] cleanly coexisting!
    var foot = D.el('div', 'action-foot');
    if (res.stage.mode !== 'arena') {
      var againBtn = D.el('button', 'px-btn is-primary', 'もう一度挑む');
      againBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.resultViewMode = 'summary';
        var pIds = SL.State.getPartyForStage(res.stage);
        SL.App.launchBattle(res.stage, pIds);
      });
      foot.appendChild(againBtn);
    } else {
      foot.appendChild(D.el('span', 'txt-sub', '闘技場終了'));
    }

    var backBtn = D.el('button', 'px-btn', '出撃一覧へ戻る');
    backBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.resultViewMode = 'summary';
      SL.Battle.stop();
      SL.App.setTab('quest');
    });
    foot.appendChild(backBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 3. SUMMON TAB (Rich Full-Height Cutscene Reveal Console + NO Pull-Down Lever!)
  // =========================================================================
  function renderSummon(root) {
    D.clear(root);
    var st = SL.State.get();
    SL.App.setTheme('orbital');

    if (ui.summonPlaying && ui.summonResults) {
      var smScene = SL.Renderer.getScene().summon;
      var curIdx = smScene ? smScene.idx : 0;
      var curItem = ui.summonResults[curIdx];
      var revealed = !!(smScene && smScene.revealed);
      var totalCnt = ui.summonResults.length;

      SL.UITop.renderInfoCard(
        '召喚演出（' + (curIdx + 1) + '/' + totalCnt + '）',
        revealed && curItem ? curItem.hero.rarity : '転送中',
        [
          { title: revealed && curItem ? (curItem.hero.name + '（' + curItem.hero.race + '/' + curItem.hero.job + '）') : '転送ゲート展開中',
            body: revealed && curItem ? curItem.hero.lore : '星海の転送門から新たな仲間を呼び出しています…', accent: 'gold' }
        ], true
      );

      // 1. Visual Summon Seal Progress Strip (1 or 10 rarity-colored orbs!)
      var orbsBar = D.el('div', 'summon-orbs-bar' + (totalCnt === 1 ? ' is-single' : ''));
      for (var oi = 0; oi < totalCnt; oi++) {
        var oItem = ui.summonResults[oi];
        var isRev = (oi < curIdx) || (oi === curIdx && revealed);
        var orbCls = 'summon-orb' + (oi === curIdx ? ' is-cur' : '') + (isRev ? (' ' + SL.DataCore.RARITY_META[oItem.hero.rarity].cls) : '');
        orbsBar.appendChild(D.el('div', orbCls, isRev ? oItem.hero.rarity : '?'));
      }
      root.appendChild(orbsBar);

      // 2. Full-Height Flexible Reveal Console (Spotlight + Already-Revealed Roster!)
      var consoleBody = D.el('div', 'summon-console-body');

      var spotBox = D.el('div', 'px-box is-gold');
      if (revealed && curItem) {
        var h = curItem.hero;
        var sh = D.el('div', 'row-between');
        var sl = D.el('div', 'row-gap');
        sl.appendChild(SL.UITop.rarityBadge(h.rarity));
        sl.appendChild(SL.UITop.elemTag(h.element));
        sl.appendChild(D.el('span', 'txt-title', h.name));
        sh.appendChild(sl);
        sh.appendChild(D.el('span', curItem.isNew ? 'px-tag is-clear' : 'px-tag is-ready', curItem.isNew ? 'NEW!' : ('欠片 +' + curItem.shards)));
        spotBox.appendChild(sh);

        var ab1 = h.abilities[0];
        var sk3 = h.skills[2];
        if (ab1) spotBox.appendChild(D.el('div', 'txt-sub', '固有：' + ab1.name + '（' + ab1.desc + '）'));
        if (sk3) spotBox.appendChild(D.el('div', 'txt-accent', '奥義：' + sk3.name + ' — ' + sk3.desc));
      } else {
        var waitHead = D.el('div', 'row-between');
        waitHead.appendChild(D.el('span', 'txt-gold', '召喚結晶 共鳴中…（' + (curIdx + 1) + '体目）'));
        waitHead.appendChild(D.el('span', 'px-tag is-ready', '星門開放'));
        spotBox.appendChild(waitHead);
        spotBox.appendChild(D.el('div', 'txt-sub', '光の柱が収束しています。「即時開示」または「すべてスキップ」で進行できます。'));
      }
      consoleBody.appendChild(spotBox);

      // Revealed units log so far (fills remaining flex space cleanly -> pushes action-foot to VERY bottom!)
      var logBox = D.el('div', 'px-box flex-1');
      var revCount = curIdx + (revealed ? 1 : 0);
      var logHead = D.el('div', 'box-ttl');
      logHead.appendChild(D.el('span', '', '開示済み一覧（' + revCount + '/' + totalCnt + '）'));
      logHead.appendChild(D.el('span', 'txt-sub num-tab', '残り ' + Math.max(0, totalCnt - revCount) + '体'));
      logBox.appendChild(logHead);

      if (revCount > 0) {
        var rGrid = D.el('div', 'summon-revealed-grid');
        for (var ri = 0; ri < revCount; ri++) {
          var rIt = ui.summonResults[ri];
          var chip = D.el('div', 'summon-rev-chip' + (ri === curIdx ? ' is-cur' : ''));
          var cl = D.el('div', 'row-gap');
          cl.appendChild(SL.UITop.rarityBadge(rIt.hero.rarity));
          cl.appendChild(D.el('span', 'txt-bright', rIt.hero.name));
          chip.appendChild(cl);
          chip.appendChild(D.el('span', rIt.isNew ? 'txt-accent' : 'txt-muted', rIt.isNew ? 'NEW' : ('+' + rIt.shards)));
          rGrid.appendChild(chip);
        }
        logBox.appendChild(rGrid);
      } else {
        logBox.appendChild(D.el('div', 'txt-muted', '最初の結晶を開示しています…'));
      }
      consoleBody.appendChild(logBox);
      root.appendChild(consoleBody);

      // 3. Bottom-Pinned Action Footer (NEVER floating in the middle!)
      var footS = D.el('div', 'action-foot');
      var skipBtn = D.el('button', 'px-btn', 'すべてスキップ');
      skipBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.summonPlaying = false;
        ui.summonSelHeroId = ui.summonResults[0].hero.id;
        ui.summonHeroPage = 0;
        renderSummon(root);
      });
      footS.appendChild(skipBtn);

      var isLastRevealed = revealed && (curIdx + 1 >= totalCnt);
      var nextLbl = !revealed ? '即時開示' : (isLastRevealed ? '結果一覧へ' : '次の結晶へ');
      var nextBtn = D.el('button', 'px-btn is-primary', nextLbl);
      nextBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        var finished = SL.Renderer.advanceSummonAnim();
        if (finished) {
          ui.summonPlaying = false;
          ui.summonSelHeroId = ui.summonResults[0].hero.id;
          ui.summonHeroPage = 0;
        }
        renderSummon(root);
      });
      footS.appendChild(nextBtn);
      root.appendChild(footS);
      return;
    }

    var seg = D.el('div', 'seg-bar seg-2');
    [['normal','通常召喚'],['event','イベント召喚']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.summonTab === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.summonTab = t[0];
        ui.summonResults = null;
        ui.summonSelHeroId = null;
        renderSummon(root);
      });
      seg.appendChild(b);
    });
    root.appendChild(seg);

    if (ui.summonTab === 'event') {
      var evGrid = D.el('div', 'seg-bar seg-3');
      SL.World.EVENT_AREAS.forEach(function (ev, i) {
        var eb = D.el('button', 'seg-btn' + (st.evPickupIdx === i ? ' is-active' : ''), ev.shortLabel || ev.name);
        eb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          st.evPickupIdx = i;
          ui.summonSelHeroId = null;
          SL.State.scheduleSave();
          renderSummon(root);
        });
        evGrid.appendChild(eb);
      });
      root.appendChild(evGrid);
    }

    var evCur = SL.World.EVENT_AREAS[st.evPickupIdx] || SL.World.EVENT_AREAS[0];
    function syncSummonTop() {
      if (ui.summonSelHeroId) {
        SL.UITop.renderHeroDetail(ui.summonSelHeroId, { page: ui.summonHeroPage, codexMode: !st.heroes[ui.summonSelHeroId] });
      } else {
        SL.UITop.renderInfoCard(
          ui.summonTab === 'normal' ? '通常召喚（全54体）' : ('イベント召喚：' + evCur.name),
          '召喚石 ' + F.full(st.currencies.summonStone),
          [
            { title: '提供割合 ＆ 天井保証', body: 'MR 1.5% / LR 3.5% / UR 7% / SSR 13% / SR 22% / R 26% / N 27%（50回でUR以上確定：' + st.summonPity + '/50）', accent: 'gold' },
            { title: ui.summonTab === 'event' ? 'ピックアップ対象（確率3倍）' : '被り変換・限定キャラ案内',
              body: ui.summonTab === 'event'
                ? evCur.pickupIds.map(function (id) { return SL.Units.HERO_BY_ID[id].name; }).join('・')
                : '所持済み重複は欠片へ変換。バイク騎乗キャラ6体は各イベント交換所にて獲得できます。', accent: 'accent' }
          ], false
        );
      }
    }
    syncSummonTop();

    function runPull(cnt) {
      var res = SL.State.doSummon(ui.summonTab, cnt, st.evPickupIdx);
      if (!res.ok) { SL.Audio.playSe('cancel'); SL.App.toast(res.msg); return; }
      ui.summonResults = res.results;
      ui.summonPlaying = true;
      SL.Audio.playBgm('summon');
      SL.Renderer.startSummonAnim(res.results, function () {
        if (ui.summonPlaying && SL.App.getTab() === 'summon') renderSummon(root);
      });
      renderSummon(root);
    }

    var sc = makeScrollList('summon_res');
    if (ui.summonResults) {
      ui.summonResults.forEach(function (r) {
        var row = D.el('button', 'list-row' + (ui.summonSelHeroId === r.hero.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(r.hero.rarity, true));
        l.appendChild(SL.UITop.elemTag(r.hero.element, true));
        l.appendChild(D.el('span', 'txt-bright', r.hero.name));
        row.appendChild(l);
        row.appendChild(D.el('span', r.isNew ? 'txt-accent' : 'txt-sub', r.isNew ? 'NEW!' : ('欠片 +' + r.shards)));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (ui.summonSelHeroId === r.hero.id) ui.summonHeroPage = (ui.summonHeroPage + 1) % 4;
          else { ui.summonSelHeroId = r.hero.id; ui.summonHeroPage = 0; }
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          syncSummonTop();
        });
        sc.list.appendChild(row);
      });
    } else {
      var pityBox = D.el('div', 'px-box');
      var pHead = D.el('div', 'row-between');
      pHead.appendChild(D.el('span', 'txt-gold', 'UR以上確定ゲージ'));
      pHead.appendChild(D.el('span', 'txt-accent num-tab', st.summonPity + ' / 50（あと' + Math.max(0, 50 - st.summonPity) + '回）'));
      pityBox.appendChild(pHead);
      var pBar = D.el('div', 'mini-bar');
      var pFill = D.el('div', 'mini-fill fill-pity');
      pFill.style.width = Math.min(100, Math.round((st.summonPity / 50) * 100)) + '%';
      pBar.appendChild(pFill);
      pityBox.appendChild(pBar);
      sc.list.appendChild(pityBox);

      var featIds = ui.summonTab === 'event' ? evCur.pickupIds : ['H06','H12','H18','H24','H34','H46','H49'];
      featIds.forEach(function (fid) {
        var hDef = SL.Units.HERO_BY_ID[fid];
        if (!hDef) return;
        var fRow = D.el('button', 'list-row' + (ui.summonSelHeroId === hDef.id ? ' is-selected' : ''));
        var fl = D.el('div', 'row-gap');
        fl.appendChild(SL.UITop.rarityBadge(hDef.rarity, true));
        fl.appendChild(SL.UITop.elemTag(hDef.element, true));
        fl.appendChild(D.el('span', 'txt-bright', hDef.name));
        fRow.appendChild(fl);
        fRow.appendChild(D.el('span', 'txt-sub', hDef.job));
        fRow.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (ui.summonSelHeroId === hDef.id) ui.summonHeroPage = (ui.summonHeroPage + 1) % 3;
          else { ui.summonSelHeroId = hDef.id; ui.summonHeroPage = 0; }
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          fRow.classList.add('is-selected');
          syncSummonTop();
        });
        sc.list.appendChild(fRow);
      });
    }
    root.appendChild(sc.wrap);
    sc.restore();

    var foot = D.el('div', 'action-foot');
    var b1 = D.el('button', 'px-btn', '', { disabled: st.currencies.summonStone < 5 });
    b1.appendChild(D.txt('1回召喚 '));
    b1.appendChild(D.curSpan(7, '5'));
    var b10 = D.el('button', 'px-btn is-gold', '', { disabled: st.currencies.summonStone < 50 });
    b10.appendChild(D.txt('10回召喚 '));
    b10.appendChild(D.curSpan(7, '50'));
    b1.addEventListener('click', function () { runPull(1); });
    b10.addEventListener('click', function () { runPull(10); });
    foot.appendChild(b1);
    foot.appendChild(b10);
    root.appendChild(foot);
  }

  // =========================================================================
  // 4. CODEX TAB (NO Fullscreen Sheet! NO Motion Check! NO "詳細" Tag!
  //    Strict 50/50 + Fixed-Width Columns + Unified 84-Equip N..MR Compare + Same-Row Tap Cycle!)
  // =========================================================================
  function renderCodex(root) {
    D.clear(root);
    var st = SL.State.get();
    SL.App.setTheme('road');

    var seg = D.el('div', 'seg-bar seg-5');
    [['hero','キャラ'],['foe','敵'],['equip','装備'],['synergy','シナジー'],['status','状態異常']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.codexTab === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.codexTab = t[0];
        ui.codexSelId = null;
        ui.codexPage = 0;
        renderCodex(root);
      });
      seg.appendChild(b);
    });
    root.appendChild(seg);

    if (ui.codexTab === 'hero') {
      var listH = SL.Units.HEROES_SORTED;
      var selH = listH.find(function (x) { return x.id === ui.codexSelId; }) || listH[0];
      ui.codexSelId = selH.id;
      SL.UITop.renderHeroDetail(selH.id, { page: ui.codexPage, codexMode: true });

      var scH = makeScrollList('codex_hero', function (el) {
        var idx = Math.min(listH.length - 1, Math.floor((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * listH.length));
        return listH[idx] ? ('[' + listH[idx].rarity + '] ' + listH[idx].element + ' ' + listH[idx].name) : '';
      });
      listH.forEach(function (h) {
        var owned = !!st.heroes[h.id];
        var row = D.el('button', 'list-row' + (h.id === selH.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(h.rarity, true));
        l.appendChild(SL.UITop.elemTag(h.element, true));
        l.appendChild(D.el('span', owned ? 'txt-bright' : 'txt-muted', h.name));
        row.appendChild(l);
        row.appendChild(D.el('span', owned ? 'txt-accent' : 'txt-muted', owned ? '所持' : '未所持'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (ui.codexSelId === h.id) ui.codexPage = (ui.codexPage + 1) % 3;
          else { ui.codexSelId = h.id; ui.codexPage = 0; }
          Array.prototype.forEach.call(scH.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderHeroDetail(h.id, { page: ui.codexPage, codexMode: true });
        });
        scH.list.appendChild(row);
      });
      root.appendChild(scH.wrap);
      scH.restore();
    } else if (ui.codexTab === 'foe') {
      var listF = SL.Units.FOES_SORTED;
      var selF = listF.find(function (x) { return x.id === ui.codexSelId; }) || listF[0];
      ui.codexSelId = selF.id;
      SL.UITop.renderFoeDetail(selF, { page: ui.codexPage });

      var scF = makeScrollList('codex_foe', function (el) {
        var idx = Math.min(listF.length - 1, Math.floor((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * listF.length));
        var f = listF[idx];
        return f ? ((f.category === 'boss' ? 'ボス' : '一般') + ' [' + f.rarity + '] ' + f.name) : '';
      });
      listF.forEach(function (f) {
        var seen = !!st.seenFoes[f.id];
        var row = D.el('button', 'list-row' + (f.id === selF.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.kindTag(f.category === 'boss' ? 'ボス' : '一般', true));
        l.appendChild(SL.UITop.rarityBadge(f.rarity, true));
        l.appendChild(SL.UITop.elemTag(f.element, true));
        l.appendChild(D.el('span', seen ? 'txt-bright' : 'txt-muted', f.name));
        row.appendChild(l);
        row.appendChild(D.el('span', seen ? 'txt-accent' : 'txt-muted', seen ? '遭遇済' : '未遭遇'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (ui.codexSelId === f.id) ui.codexPage = (ui.codexPage + 1) % 3;
          else { ui.codexSelId = f.id; ui.codexPage = 0; }
          Array.prototype.forEach.call(scF.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderFoeDetail(f, { page: ui.codexPage });
        });
        scF.list.appendChild(row);
      });
      root.appendChild(scF.wrap);
      scF.restore();
    } else if (ui.codexTab === 'equip') {
      // Unified 84-entry Equipment Codex (ZERO rarity fragmentation! Same-row tap toggles N..MR table!)
      var listE = SL.World.EQUIP_CODEX_LIST;
      var selE = listE.find(function (x) { return x.id === ui.codexSelId; }) || listE[0];
      ui.codexSelId = selE.id;
      SL.UITop.renderEquipCodexCard(selE, { page: ui.codexPage });

      var scE = makeScrollList('codex_equip', function (el) {
        var idx = Math.min(listE.length - 1, Math.floor((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * listE.length));
        var e = listE[idx];
        return e ? (e.system.replace('装備', '') + ' ' + e.name) : '';
      });
      listE.forEach(function (e) {
        var anySeen = e.availableRars.some(function (rar) { return !!st.seenEquips[e.setId + '_' + rar + '_' + e.slotIdx]; });
        var row = D.el('button', 'list-row' + (e.id === selE.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.icon(e.slotIdx, 3, 'ico-sm'));
        l.appendChild(D.el('span', anySeen ? 'txt-bright' : 'txt-muted', e.name));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', e.system.replace('装備', '') + ' / ' + e.slot));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (ui.codexSelId === e.id) ui.codexPage = (ui.codexPage + 1) % 2;
          else { ui.codexSelId = e.id; ui.codexPage = 0; }
          Array.prototype.forEach.call(scE.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderEquipCodexCard(e, { page: ui.codexPage });
        });
        scE.list.appendChild(row);
      });
      root.appendChild(scE.wrap);
      scE.restore();
    } else if (ui.codexTab === 'synergy') {
      var listS = SL.DataCore.SYNERGIES;
      var selS = listS.find(function (x) { return x.id === ui.codexSelId; }) || listS[0];
      ui.codexSelId = selS.id;
      SL.UITop.renderInfoCard(selS.name, selS.axis + 'シナジー', [
        { title: '発動条件', body: selS.condText, accent: 'gold' },
        { title: '常時効果', body: selS.desc, cls: 'txt-accent', accent: 'accent' }
      ], false);
      var scS = makeScrollList('codex_synergy');
      listS.forEach(function (sy) {
        var row = D.el('button', 'list-row' + (sy.id === selS.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.kindTag(sy.axis, true));
        l.appendChild(D.el('span', 'txt-bright', sy.name));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', sy.condText));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = sy.id;
          Array.prototype.forEach.call(scS.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderInfoCard(sy.name, sy.axis + 'シナジー', [
            { title: '発動条件', body: sy.condText, accent: 'gold' },
            { title: '常時効果', body: sy.desc, cls: 'txt-accent', accent: 'accent' }
          ], false);
        });
        scS.list.appendChild(row);
      });
      root.appendChild(scS.wrap);
      scS.restore();
    } else {
      var listSt = SL.DataCore.STATUS_LIST;
      var selSt = listSt.find(function (x) { return x.id === ui.codexSelId; }) || listSt[0];
      ui.codexSelId = selSt.id;
      SL.UITop.renderStatusDetail(selSt);
      var scSt = makeScrollList('codex_status');
      listSt.forEach(function (stObj) {
        var row = D.el('button', 'list-row' + (stObj.id === selSt.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.icon(stObj.ico, 2, 'ico-md'));
        l.appendChild(D.el('span', 'txt-bright', stObj.name));
        l.appendChild(D.el('span', 'px-tag', stObj.category));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub num-tab', stObj.dur + '行動'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = stObj.id;
          Array.prototype.forEach.call(scSt.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderStatusDetail(stObj);
        });
        scSt.list.appendChild(row);
      });
      root.appendChild(scSt.wrap);
      scSt.restore();
    }
  }

  // =========================================================================
  // 5. SETTINGS & EVOLVED VISUAL HELP (2 Sub-Tabs: [設定 | ヘルプ])
  // =========================================================================
  var HELP_TOPICS = [
    { id: 'elem',   title: '属性相性とダメージ倍率',     sub: '三すくみ・光闇・無属性' },
    { id: 'battle', title: '戦闘システムとBREAK',        sub: '行動順・破砕・技3予告' },
    { id: 'status', title: 'バフ・デバフ・10状態異常',   sub: '3分類・重複と乗算' },
    { id: 'grow',   title: '成長・覚醒・鍛錬の書',       sub: '上限周回・☆5・固有追加' },
    { id: 'equip',  title: '装備・セット効果・自動売却', sub: '5系統・境界星皇装・保護' },
    { id: 'ctrl',   title: '便利な操作テクニック',       sub: '再タップ・スワイプ・長押し' },
    { id: 'tips',   title: '強敵攻略・段階解放',         sub: '詰まった時の見直し手順' }
  ];
  var savedMuteVol = { bgm: 45, se: 60 };

  function renderSettings(root) {
    D.clear(root);
    var st = SL.State.get();
    SL.App.setTheme('neon');

    var subSeg = D.el('div', 'seg-bar seg-2');
    [['config', '設定'], ['help', 'ヘルプ']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.settingsTab === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.settingsTab = t[0];
        renderSettings(root);
      });
      subSeg.appendChild(b);
    });
    root.appendChild(subSeg);

    if (ui.settingsTab === 'help') {
      SL.UITop.renderHelpVisual(ui.helpTopicId, ui.helpPage);
      var scH = makeScrollList('settings_help');
      HELP_TOPICS.forEach(function (tp, idx) {
        var row = D.el('button', 'list-row' + (ui.helpTopicId === tp.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.el('span', 'px-tag col-rar is-ready num-tab', String(idx + 1)));
        l.appendChild(D.el('span', 'txt-bright', tp.title));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', tp.sub));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (ui.helpTopicId === tp.id) ui.helpPage = (ui.helpPage + 1) % 2;
          else { ui.helpTopicId = tp.id; ui.helpPage = 0; }
          Array.prototype.forEach.call(scH.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderHelpVisual(ui.helpTopicId, ui.helpPage);
        });
        scH.list.appendChild(row);
      });
      root.appendChild(scH.wrap);
      scH.restore();
      return;
    }

    SL.UITop.renderInfoCard('設定・進行記録', '音量・記録管理', [
      { title: 'サウンド設定', body: 'BGM・SEの音量を個別に調整できます。消音スイッチで即座に無音・復帰を切り替えられます。', accent: 'gold' },
      { title: '進行記録の引き継ぎ', body: '「記録書出」で現在の進行状況をコード出力し、「復元」でいつでも元の状態へ戻せます。', accent: 'accent' }
    ], false);

    var sc = makeScrollList('settings');

    var volBox = D.el('div', 'px-box');
    var volHead = D.el('div', 'row-between');
    volHead.appendChild(D.el('span', 'txt-gold', '音量設定'));
    var isMuted = (st.settings.bgm === 0 && st.settings.se === 0);
    volHead.appendChild(D.toggle('消音', isMuted, function (nextMute) {
      if (nextMute) {
        savedMuteVol.bgm = st.settings.bgm || 45;
        savedMuteVol.se = st.settings.se || 60;
        st.settings.bgm = 0;
        st.settings.se = 0;
      } else {
        st.settings.bgm = savedMuteVol.bgm || 45;
        st.settings.se = savedMuteVol.se || 60;
      }
      SL.Audio.setVolume(st.settings.bgm, st.settings.se);
      SL.State.scheduleSave();
      if (st.settings.se > 0) SL.Audio.playSe('tap');
      renderSettings(root);
    }, false));
    volBox.appendChild(volHead);

    [['BGM', 'bgm'], ['SE', 'se']].forEach(function (pair) {
      var row = D.el('div', 'vol-row');
      var lbl = D.el('span', 'txt-bright vol-lbl', pair[0] + ' ' + st.settings[pair[1]] + '%');
      var rng = D.el('input', 'px-range', '', { type: 'range', min: 0, max: 100, step: 5, value: st.settings[pair[1]] });
      rng.addEventListener('input', function () {
        st.settings[pair[1]] = SL.Sec.clampInt(rng.value, 0, 100, 50);
        lbl.textContent = pair[0] + ' ' + st.settings[pair[1]] + '%';
        SL.Audio.setVolume(st.settings.bgm, st.settings.se);
      });
      rng.addEventListener('change', function () { SL.State.scheduleSave(); SL.Audio.playSe('tap'); });
      row.appendChild(lbl);
      row.appendChild(rng);
      volBox.appendChild(row);
    });
    sc.list.appendChild(volBox);

    var svBox = D.el('div', 'px-box');
    svBox.appendChild(D.el('div', 'box-ttl', '進行記録の管理'));
    var codeArea = D.el('textarea', 'text-area-box', '', { rows: 2, placeholder: '復元コードを入力、または「記録書出」で出力' });
    svBox.appendChild(codeArea);

    var bRow = D.el('div', 'row-between');
    var saveBtn = D.el('button', 'px-btn is-sm is-accent', '保存');
    saveBtn.addEventListener('click', function () {
      SL.Audio.playSe('buff');
      SL.State.saveNow().then(function () { SL.App.toast('進行記録を保存しました'); });
    });
    var expBtn = D.el('button', 'px-btn is-sm', '記録書出');
    expBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      codeArea.value = SL.State.exportToCode();
      SL.App.toast('復元コードを書き出しました');
    });
    var impBtn = D.el('button', 'px-btn is-sm is-primary', '復元');
    impBtn.addEventListener('click', function () {
      var res = SL.State.importFromCode(codeArea.value);
      if (res.ok) { SL.Audio.playSe('buff'); SL.App.toast('進行記録を復元しました'); renderSettings(root); }
      else { SL.Audio.playSe('cancel'); SL.App.toast('コードが無効または破損しています'); }
    });
    var rstBtn = D.el('button', 'px-btn is-sm is-warn', '初期化');
    var rstArmed = false;
    rstBtn.addEventListener('click', function () {
      if (!rstArmed) {
        rstArmed = true;
        rstBtn.textContent = '本当に初期化';
        SL.App.toast('もう一度押すと最初からやり直します');
        return;
      }
      SL.Audio.playSe('cancel');
      SL.State.reset().then(function () { SL.App.toast('進行記録を初期化しました'); SL.App.setTab('quest'); });
    });
    bRow.appendChild(saveBtn); bRow.appendChild(expBtn); bRow.appendChild(impBtn); bRow.appendChild(rstBtn);
    svBox.appendChild(bRow);
    sc.list.appendChild(svBox);

    root.appendChild(sc.wrap);
    sc.restore();
  }

  SL.ScreensC = {
    renderBattleUI: renderBattleUI,
    patchBattleUI: patchBattleUI,
    renderResult: renderResult,
    renderSummon: renderSummon,
    renderCodex: renderCodex,
    renderSettings: renderSettings
  };
})(window.SL = window.SL || {});
