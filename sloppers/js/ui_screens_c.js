(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  var ui = {
    battleTab: 'ally', // 'ally' | 'foe' | 'log'
    summonTab: 'normal',
    summonPlaying: false,
    summonResults: null,
    codexTab: 'hero', // 'hero' | 'foe' | 'equip' | 'synergy' | 'status'
    codexSelId: null,
    codexSheetOpen: false,
    codexAnim: 'idle',
    guideIdx: 0,
    scrollCache: {}
  };

  // Persistent DOM mount for ZERO-FLICKER differential battle bottom updates!
  var bMount = {
    root: null,
    battleRef: null,
    tab: null,
    listEl: null,
    scrollSync: null,
    pauseBtn: null,
    repToggleHost: null,
    unitRows: {}, // uid -> { box, hpEl, tagsEl, lastSig }
    lastLogSig: ''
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
  // 1. BATTLE BOTTOM PANEL (ZERO-FLICKER Differential Patch + NO Skill CT + Iconized Buffs/Debuffs/Ailments!)
  // =========================================================================
  function buildStatusTags(u, container) {
    D.clear(container);
    var bKeys = Object.keys(u.buffs);
    bKeys.forEach(function (k) {
      var bd = SL.DataCore.BUFF_DEFS[k];
      if (!bd) return;
      var chip = D.el('span', 'st-chip ' + (bd.good ? 'is-good' : 'is-bad'));
      chip.appendChild(D.icon(bd.ico, bd.row !== undefined ? bd.row : 2, 'ico-md'));
      var pct = SL.Battle.getBuffPct(u, k);
      var valTxt = k === 'invuln' ? '無敵' : ((bd.good ? '+' : '-') + pct + '%');
      chip.appendChild(D.el('span', '', valTxt));
      chip.appendChild(D.el('span', 'st-dur', u.buffs[k].dur + 'T'));
      container.appendChild(chip);
    });

    var aKeys = Object.keys(u.ailments);
    aKeys.forEach(function (k) {
      var ad = SL.DataCore.STATUS_BY_ID[k];
      if (!ad) return;
      var chip = D.el('span', 'st-chip is-ail');
      chip.appendChild(D.icon(ad.ico, 2, 'ico-md'));
      chip.appendChild(D.el('span', '', ad.name));
      chip.appendChild(D.el('span', 'st-dur', u.ailments[k].dur + 'T'));
      container.appendChild(chip);
    });

    if (!container.children.length) {
      container.appendChild(D.el('span', 'txt-muted', '付与中の強化・弱体・状態異常なし'));
    }
  }

  function unitStatusSig(u) {
    var parts = [u.alive ? 1 : 0, u.hp, u.breakVal, u.broken];
    Object.keys(u.buffs).forEach(function (k) { parts.push(k, u.buffs[k].st, u.buffs[k].dur); });
    Object.keys(u.ailments).forEach(function (k) { parts.push(k, u.ailments[k].dur); });
    return parts.join('|');
  }

  function renderBattleUI(root) {
    var b = SL.Battle.get();
    var st = SL.State.get();
    if (!b) return;
    SL.UITop.renderBattle();

    // If same battle & same tab is already mounted -> differential patch ONLY (ZERO scrollbar flicker!)
    if (bMount.root === root && bMount.battleRef === b && bMount.tab === ui.battleTab && bMount.listEl && root.contains(bMount.listEl)) {
      patchBattleUI();
      return;
    }

    D.clear(root);
    bMount.root = root;
    bMount.battleRef = b;
    bMount.tab = ui.battleTab;
    bMount.unitRows = {};
    bMount.lastLogSig = '';

    // Top Control Strip: [味方状態 | 敵状態 | 行動履歴] + Pause Button
    var head = D.el('div', 'sub-strip');
    var seg = D.el('div', 'seg-bar seg-3 flex-1');
    [['ally','味方状態'],['foe','敵状態'],['log','行動履歴']].forEach(function (t) {
      var btn = D.el('button', 'seg-btn' + (ui.battleTab === t[0] ? ' is-active' : ''), t[1]);
      btn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.battleTab = t[0];
        bMount.tab = null; // Force rebuild for new tab
        renderBattleUI(root);
      });
      seg.appendChild(btn);
    });
    head.appendChild(seg);

    var pauseBtn = D.el('button', 'px-btn is-sm' + (b.paused ? ' is-gold' : ''));
    pauseBtn.appendChild(D.icon(b.paused ? 13 : 12, 4, 'ico-sm'));
    pauseBtn.appendChild(D.txt(b.paused ? '再開' : '一時停止'));
    pauseBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      SL.Battle.togglePause();
      patchBattleUI();
    });
    head.appendChild(pauseBtn);
    bMount.pauseBtn = pauseBtn;
    root.appendChild(head);

    var sc = makeScrollList('battle_' + ui.battleTab);
    bMount.listEl = sc.list;
    bMount.scrollSync = sc.sync;
    root.appendChild(sc.wrap);

    // Footer: Mechanical Auto-Repeat Toggle + Retreat (NO party/equip editing allowed!)
    var foot = D.el('div', 'action-foot');
    var repHost = D.el('div', 'row-gap');
    bMount.repToggleHost = repHost;
    foot.appendChild(repHost);

    var retBtn = D.el('button', 'px-btn is-warn', '撤退');
    retBtn.addEventListener('click', function () {
      SL.Audio.playSe('cancel');
      SL.Battle.retreat();
    });
    foot.appendChild(retBtn);
    root.appendChild(foot);

    patchBattleUI();
    sc.restore();
  }

  function rebuildRepeatToggle() {
    if (!bMount.repToggleHost) return;
    var b = SL.Battle.get();
    var st = SL.State.get();
    if (!b) return;
    D.clear(bMount.repToggleHost);
    var canRep = b.stage.mode !== 'arena';
    bMount.repToggleHost.appendChild(D.toggle('自動周回', !!(st.autoRepeat && canRep), function (next) {
      st.autoRepeat = next;
      SL.State.scheduleSave();
      SL.App.toast(next ? '自動周回をONにしました' : 'この戦闘終了後にリザルトへ移行します');
      rebuildRepeatToggle();
    }, !canRep));
  }

  // Differential patch (updates HP/BREAK/Iconized Buffs & Ailments/Logs IN-PLACE without destroying scroll container!)
  function patchBattleUI() {
    var b = SL.Battle.get();
    if (!b || !bMount.listEl) return;

    if (bMount.pauseBtn) {
      bMount.pauseBtn.className = 'px-btn is-sm' + (b.paused ? ' is-gold' : '');
      D.clear(bMount.pauseBtn);
      bMount.pauseBtn.appendChild(D.icon(b.paused ? 13 : 12, 4, 'ico-sm'));
      bMount.pauseBtn.appendChild(D.txt(b.paused ? '再開' : '一時停止'));
    }
    rebuildRepeatToggle();

    if (ui.battleTab === 'log') {
      var sig = b.logs.length + ':' + (b.logs[0] ? b.logs[0].t + b.logs[0].msg : '');
      if (sig === bMount.lastLogSig) return;
      bMount.lastLogSig = sig;
      D.clear(bMount.listEl);
      b.logs.forEach(function (entry) {
        bMount.listEl.appendChild(D.el('div', 'log-row is-' + entry.kind, entry.msg));
      });
      if (bMount.scrollSync) bMount.scrollSync();
      return;
    }

    var list = ui.battleTab === 'ally' ? b.allies : b.foes;
    // Detect WAVE change (new foe UIDs) -> rebuild only list rows cleanly without recreating scroll track!
    var needRowRebuild = (Object.keys(bMount.unitRows).length !== list.length);
    if (!needRowRebuild) {
      for (var ci = 0; ci < list.length; ci++) {
        if (!bMount.unitRows[list[ci].uid]) { needRowRebuild = true; break; }
      }
    }

    if (needRowRebuild) {
      D.clear(bMount.listEl);
      bMount.unitRows = {};
      list.forEach(function (u) {
        var box = D.el('div', 'px-box unit-insp' + (u.alive ? '' : ' is-ko'));
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.elemTag(u.element));
        l.appendChild(D.el('span', 'txt-bright', u.name));
        r1.appendChild(l);
        var hpEl = D.el('span', 'txt-sub num-tab', '');
        r1.appendChild(hpEl);
        box.appendChild(r1);

        // STRICT RULE: NO Skill CT listed here (already shown as 3 squares on top half)!
        // ONLY Iconized Buffs / Debuffs / Status Ailments with exact % and turns!
        var tags = D.el('div', 'tag-wrap');
        box.appendChild(tags);

        bMount.listEl.appendChild(box);
        bMount.unitRows[u.uid] = { box: box, hpEl: hpEl, tagsEl: tags, lastSig: '' };
      });
    }

    var anyChanged = false;
    list.forEach(function (u) {
      var rec = bMount.unitRows[u.uid];
      if (!rec) return;
      var s = unitStatusSig(u);
      if (s === rec.lastSig) return;
      rec.lastSig = s;
      anyChanged = true;
      rec.box.classList.toggle('is-ko', !u.alive);
      var rTxt = 'HP ' + F.compact(u.hp) + '/' + F.compact(u.maxHp) +
        (u.breakMax > 0 ? ('  BRK ' + (u.broken > 0 ? 'BREAK!' : u.breakVal + '/' + u.breakMax)) : '');
      rec.hpEl.textContent = rTxt;
      rec.hpEl.className = (u.broken > 0 ? 'txt-accent' : 'txt-sub') + ' num-tab';
      buildStatusTags(u, rec.tagsEl);
    });

    if ((needRowRebuild || anyChanged) && bMount.scrollSync) bMount.scrollSync();
  }

  // =========================================================================
  // 2. RESULT SCREEN (Counter Roll-Up + Myriad Format + Auto-Sell + Growth!)
  // =========================================================================
  function renderResult(root, res) {
    D.clear(root);
    bMount.battleRef = null;
    if (!res) { SL.App.setTab('quest'); return; }
    var st = SL.State.get();

    SL.Renderer.setScene({ mode: 'result', bgSheet: res.stage.bgSheet, bgIdx: res.stage.bgIdx, partyIds: SL.Battle.get() ? SL.Battle.get().partyIds : st.presets4[st.activePreset4], result: res });
    SL.UITop.renderResultTop(res);

    var sc = makeScrollList('result');
    if (res.newlyUnlocked && res.newlyUnlocked.length) {
      var uBox = D.el('div', 'px-box-lg is-gold');
      uBox.appendChild(D.el('div', 'box-ttl', '新解放！'));
      res.newlyUnlocked.forEach(function (lbl) {
        uBox.appendChild(D.el('div', 'txt-gold', '★ ' + lbl));
      });
      sc.list.appendChild(uBox);
    }

    var curBox = D.el('div', 'px-box');
    curBox.appendChild(D.el('div', 'box-ttl', '獲得通貨・素材'));
    if (res.won) {
      var curRow = D.el('div', 'tag-wrap');
      var gSpan = D.el('span', 'px-tag is-ready num-tab', '貨 +0');
      curRow.appendChild(gSpan);
      F.rollUp(gSpan, 0, res.drops.gold, function (v) { return '貨 +' + F.full(v); }, 380);
      res.drops.currencies.forEach(function (c) {
        curRow.appendChild(D.el('span', 'px-tag num-tab', c.label + ' +' + F.full(c.amt)));
      });
      curBox.appendChild(curRow);
    } else {
      curBox.appendChild(D.el('div', 'txt-muted', '敗北・撤退時は獲得なし（ペナルティなし）'));
    }
    sc.list.appendChild(curBox);

    var eqBox = D.el('div', 'px-box');
    eqBox.appendChild(D.el('div', 'box-ttl', '獲得装備 ＆ 自動売却内訳'));
    if (res.drops.equips.length) {
      res.drops.equips.forEach(function (ed) {
        var r = D.el('div', 'row-gap');
        r.appendChild(SL.UITop.rarityBadge(ed.rarity));
        r.appendChild(D.el('span', 'txt-bright', ed.name + '（' + ed.slot + '）'));
        eqBox.appendChild(r);
      });
    } else {
      eqBox.appendChild(D.el('div', 'txt-muted', '所持枠へ追加された装備なし'));
    }
    if (res.drops.autoSoldCount > 0) {
      eqBox.appendChild(D.el('div', 'txt-accent num-tab',
        '自動売却 ' + res.drops.autoSoldCount + '件 → +' + F.full(res.drops.autoSoldGold) + '貨 / 装備メダル+' + F.full(res.drops.autoSoldMedals)));
    }
    sc.list.appendChild(eqBox);

    if (res.rankUps.length) {
      var rkBox = D.el('div', 'px-box');
      rkBox.appendChild(D.el('div', 'box-ttl', '技ランク上昇'));
      res.rankUps.forEach(function (ru) {
        rkBox.appendChild(D.el('div', 'txt-gold', ru.heroName + '「' + ru.skillName + '」 Rank ' + ru.newRank));
      });
      sc.list.appendChild(rkBox);
    }

    root.appendChild(sc.wrap);
    sc.restore();

    var foot = D.el('div', 'action-foot');
    var backBtn = D.el('button', 'px-btn', '出撃一覧へ戻る');
    backBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      SL.Battle.stop();
      SL.App.setTab('quest');
    });
    foot.appendChild(backBtn);

    if (res.stage.mode !== 'arena') {
      var againBtn = D.el('button', 'px-btn is-primary', 'もう一度挑む');
      againBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        var pIds = SL.State.getPartyForStage(res.stage);
        SL.App.launchBattle(res.stage, pIds);
      });
      foot.appendChild(againBtn);
    }
    root.appendChild(foot);
  }

  // =========================================================================
  // 3. SUMMON TAB (Clean Info + 1-by-1 Cutscene + Long-Press Skill Peek!)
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
      SL.UITop.renderInfoCard(
        '召喚演出（' + (curIdx + 1) + '/' + ui.summonResults.length + '）',
        revealed && curItem ? curItem.hero.rarity : '???',
        [
          { title: revealed && curItem ? (curItem.hero.name + '（' + curItem.hero.race + '/' + curItem.hero.job + '）') : '転送ゲート展開中',
            body: revealed && curItem ? curItem.hero.lore : '光の柱から新たな仲間を呼び出しています…「スキップ」で結果一覧へ進めます。' }
        ], true
      );

      var cBox = D.el('div', 'px-box-lg txt-bright', revealed ? '「次へ」で次のキャラを開示します。' : '転送ゲート展開中…「次へ」で即時開示できます。');
      root.appendChild(cBox);

      var footS = D.el('div', 'action-foot');
      var skipBtn = D.el('button', 'px-btn', 'スキップ');
      skipBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.summonPlaying = false;
        renderSummon(root);
      });
      footS.appendChild(skipBtn);

      var nextBtn = D.el('button', 'px-btn is-primary', '次へ');
      nextBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        var finished = SL.Renderer.advanceSummonAnim();
        if (finished) ui.summonPlaying = false;
        renderSummon(root);
      });
      footS.appendChild(nextBtn);
      root.appendChild(footS);
      return;
    }

    var seg = D.el('div', 'seg-bar seg-2');
    [['normal','通常召喚'],['event','イベント召喚']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.summonTab === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.summonTab = t[0]; ui.summonResults = null; renderSummon(root); });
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
          SL.State.scheduleSave();
          renderSummon(root);
        });
        evGrid.appendChild(eb);
      });
      root.appendChild(evGrid);
    }

    var evCur = SL.World.EVENT_AREAS[st.evPickupIdx] || SL.World.EVENT_AREAS[0];
    function syncSummonTop() {
      if (!ui.summonResults) {
        SL.UITop.renderInfoCard(
          ui.summonTab === 'normal' ? '通常召喚（全40体）' : ('イベント召喚：' + evCur.name),
          '召喚石 ' + F.full(st.currencies.summonStone) + '個',
          [
            { title: '提供割合 ＆ 天井保証', body: 'MR 1.5% / LR 3.5% / UR 7% / SSR 13% / SR 22% / R 26% / N 27%（50回でUR以上確定：現在 ' + st.summonPity + '/50）' },
            { title: ui.summonTab === 'event' ? 'ピックアップ対象（確率3倍）' : '被り変換',
              body: ui.summonTab === 'event'
                ? evCur.pickupIds.map(function (id) { return SL.Units.HERO_BY_ID[id].name; }).join('・')
                : '所持済みキャラが重複した場合は「キャラの欠片」に変換されます。' }
          ], false
        );
      } else {
        SL.UITop.renderHeroDetail(ui.summonResults[0].hero.id, { page: 'stats' });
      }
    }
    syncSummonTop();

    var sc = makeScrollList('summon_res');
    if (ui.summonResults) {
      ui.summonResults.forEach(function (r) {
        var row = D.el('button', 'list-row');
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(r.hero.rarity));
        l.appendChild(SL.UITop.elemTag(r.hero.element));
        l.appendChild(D.el('span', 'txt-bright', r.hero.name));
        row.appendChild(l);
        row.appendChild(D.el('span', r.isNew ? 'txt-accent' : 'txt-sub', r.isNew ? 'NEW!' : ('欠片 +' + r.shards)));
        SL.Input.bindPeek(row,
          function () { SL.UITop.renderHeroDetail(r.hero.id, { page: 'skills', peekLabel: '技覗き見' }); },
          function () { SL.UITop.renderHeroDetail(r.hero.id, { page: 'stats' }); },
          function () { SL.Audio.playSe('tap'); SL.UITop.renderHeroDetail(r.hero.id, { page: 'stats', anim: 'ultimate' }); }
        );
        sc.list.appendChild(row);
      });
    } else {
      var pityBox = D.el('div', 'px-box');
      var pHead = D.el('div', 'row-between');
      pHead.appendChild(D.el('span', 'box-ttl', 'UR以上確定ゲージ'));
      pHead.appendChild(D.el('span', 'txt-accent num-tab', st.summonPity + ' / 50（あと' + Math.max(0, 50 - st.summonPity) + '回）'));
      pityBox.appendChild(pHead);
      var pBar = D.el('div', 'mini-bar');
      var pFill = D.el('div', 'mini-fill fill-pity');
      pFill.style.width = Math.min(100, Math.round((st.summonPity / 50) * 100)) + '%';
      pBar.appendChild(pFill);
      pityBox.appendChild(pBar);
      pityBox.appendChild(D.el('div', 'txt-sub', '召喚石は各ステージ周回で1〜3個獲得・1回5個 / 10回50個'));
      sc.list.appendChild(pityBox);

      var featIds = ui.summonTab === 'event' ? evCur.pickupIds : ['H06','H12','H18','H24','H34'];
      var featBox = D.el('div', 'px-box');
      featBox.appendChild(D.el('div', 'box-ttl', ui.summonTab === 'event' ? 'ピックアップ対象（タップで技確認）' : '注目MRキャラ（タップで技確認）'));
      featIds.forEach(function (fid) {
        var hDef = SL.Units.HERO_BY_ID[fid];
        if (!hDef) return;
        var fRow = D.el('button', 'list-row');
        var fl = D.el('div', 'row-gap');
        fl.appendChild(SL.UITop.rarityBadge(hDef.rarity));
        fl.appendChild(SL.UITop.elemTag(hDef.element));
        fl.appendChild(D.el('span', 'txt-bright', hDef.name));
        fRow.appendChild(fl);
        fRow.appendChild(D.el('span', 'txt-sub', hDef.job));
        SL.Input.bindPeek(fRow,
          function () { SL.UITop.renderHeroDetail(hDef.id, { page: 'stats', anim: 'ultimate', peekLabel: '詳細確認' }); },
          function () { syncSummonTop(); },
          function () { SL.Audio.playSe('tap'); SL.UITop.renderHeroDetail(hDef.id, { page: 'skills' }); }
        );
        featBox.appendChild(fRow);
      });
      sc.list.appendChild(featBox);
    }
    root.appendChild(sc.wrap);
    sc.restore();

    var foot = D.el('div', 'action-foot');
    var b1 = D.el('button', 'px-btn', '1回召喚（石5）', { disabled: st.currencies.summonStone < 5 });
    var b10 = D.el('button', 'px-btn is-gold', '10回召喚（石50）', { disabled: st.currencies.summonStone < 50 });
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
    b1.addEventListener('click', function () { runPull(1); });
    b10.addEventListener('click', function () { runPull(10); });
    foot.appendChild(b1);
    foot.appendChild(b10);
    root.appendChild(foot);
  }

  // =========================================================================
  // 4. CODEX TAB (Hybrid! Heroes/Foes/Equips -> Fullscreen Detail Sheet + Motion Preview + Arrow-less Swipe!)
  //    Synergy & Status -> Clean 50/50 (ZERO scrolling background everywhere!)
  // =========================================================================
  function closeCodexSheet() {
    ui.codexSheetOpen = false;
    var sheet = document.getElementById('fullscreen-sheet');
    if (sheet) {
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      D.clear(sheet);
    }
    SL.Renderer.clearShowcase();
  }

  function openCodexSheet(kind, list, idx) {
    var sheet = document.getElementById('fullscreen-sheet');
    if (!sheet || !list.length) return;
    idx = Math.max(0, Math.min(list.length - 1, idx));
    ui.codexSheetOpen = true;
    ui.codexSelId = list[idx].id;
    ui.codexAnim = 'idle';

    D.clear(sheet);
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');

    var st = SL.State.get();
    var item = list[idx];

    // Header Bar: Close button + Title + Position Badge (NO arrow buttons — pure swipe + progress!)
    var head = D.el('div', 'fs-head top-title-row');
    var closeBtn = D.el('button', 'px-btn is-sm');
    closeBtn.appendChild(D.icon(14, 4, 'ico-sm'));
    closeBtn.appendChild(D.txt('一覧へ'));
    closeBtn.addEventListener('click', function () {
      SL.Audio.playSe('cancel');
      closeCodexSheet();
      // Restore top clean preview on underlying codex list
      var bottomBody = document.getElementById('bottom-body');
      if (bottomBody && SL.App.getTab() === 'codex') renderCodex(bottomBody);
    });
    head.appendChild(closeBtn);

    var titleMid = D.el('div', 'row-gap flex-1');
    titleMid.appendChild(SL.UITop.rarityBadge(item.rarity));
    if (item.element) titleMid.appendChild(SL.UITop.elemTag(item.element));
    titleMid.appendChild(D.el('span', 'txt-title', item.name));
    head.appendChild(titleMid);

    head.appendChild(D.el('span', 'px-tag is-ready num-tab', (idx + 1) + ' / ' + list.length));
    sheet.appendChild(head);

    // Swipe Progress Indicator Bar
    var pBar = D.el('div', 'fs-pager-bar');
    var pTrk = D.el('div', 'fs-progress');
    var pFill = D.el('div', 'fs-progress-fill');
    pFill.style.width = (((idx + 1) / list.length) * 100) + '%';
    pTrk.appendChild(pFill);
    pBar.appendChild(pTrk);
    pBar.appendChild(D.el('span', 'txt-muted', '左右スワイプで前後移動'));
    sheet.appendChild(pBar);

    // Physics-Tracked Swipe Body with Subtle Edge Peek Hints!
    var swipeHost = D.el('div', 'fs-swipe-body');
    if (idx > 0) swipeHost.appendChild(D.el('div', 'fs-peek-hint is-left'));
    if (idx < list.length - 1) swipeHost.appendChild(D.el('div', 'fs-peek-hint is-right'));

    var track = D.el('div', 'swipe-track flex-1 col-stack');
    var sc = makeScrollList('codex_fs_' + kind);

    if (kind === 'hero') {
      var bd = SL.State.computeUnitBuild(item.id);
      var owned = !!st.heroes[item.id];

      // Top Grid: Large Dark Matte Pedestal + Motion Preview Pills | Full 8 Stats
      var topGrid = D.el('div', 'fs-hero-top');
      var stCol = D.el('div', 'col-stack');
      var stageWrap = D.el('div', 'stage-matte fs-stage-wrap');
      var cv = D.el('canvas', 'detail-stage-canvas');
      cv.width = 144; cv.height = 144;
      stageWrap.appendChild(cv);
      SL.Renderer.mountShowcase(cv, item, ui.codexAnim);
      stCol.appendChild(stageWrap);

      var mBar = D.el('div', 'fs-motion-bar');
      [['idle','待機'],['walk','歩行'],['attack','攻撃'],['ultimate','技3']].forEach(function (m) {
        var mb = D.el('button', 'chip-btn' + (ui.codexAnim === m[0] ? ' is-active' : ''), m[1]);
        mb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexAnim = m[0];
          SL.Renderer.setShowcaseAnim(m[0]);
          Array.prototype.forEach.call(mBar.children, function (c) { c.classList.remove('is-active'); });
          mb.classList.add('is-active');
        });
        mBar.appendChild(mb);
      });
      stCol.appendChild(mBar);
      topGrid.appendChild(stCol);

      var statBox = D.el('div', 'px-box');
      statBox.appendChild(D.el('div', 'box-ttl', item.race + ' / ' + item.job + (owned ? '（所持 ☆' + bd.hState.awaken + '）' : '（未所持）')));
      statBox.appendChild(D.el('div', 'txt-gold num-tab', '総合戦力 ' + F.full(bd.power)));
      var sg = D.el('div', 'stat-grid-2');
      SL.DataCore.STAT_KEYS.forEach(function (k) {
        var cell = D.el('div', 'stat-cell');
        cell.appendChild(D.el('span', 'stat-k', k));
        cell.appendChild(D.el('span', 'stat-v', F.full(bd.stats[k]) + (k === 'CRIT' || k === 'AVD' ? '%' : '')));
        sg.appendChild(cell);
      });
      statBox.appendChild(sg);
      topGrid.appendChild(statBox);
      sc.list.appendChild(topGrid);

      // Lore + Abilities (All 3 clearly framed)
      var abBox = D.el('div', 'px-box');
      abBox.appendChild(D.el('div', 'box-ttl', '固有アビリティ ＆ プロフィール'));
      item.abilities.forEach(function (a, ai) {
        var req = ai === 0 ? 1 : ai === 1 ? 3 : 5;
        var row = D.el('div', 'ab-row' + (owned && bd.hState.awaken < req ? ' is-locked' : ''));
        row.appendChild(D.el('span', 'px-tag is-ready', '☆' + req));
        row.appendChild(D.el('span', 'txt-bright', a.name));
        row.appendChild(D.el('span', 'txt-sub', a.desc));
        abBox.appendChild(row);
      });
      if (item.lore) abBox.appendChild(D.el('div', 'txt-mini', '紹介：' + item.lore));
      sc.list.appendChild(abBox);

      // All 3 Skills + Unique Training Tome Effects in one full scroll view!
      item.skills.forEach(function (s, si) {
        var sCard = D.el('div', 'px-box');
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        l.appendChild(D.el('span', 'px-tag is-ready', '技' + (si + 1)));
        l.appendChild(D.el('span', 'txt-bright', s.name));
        r1.appendChild(l);
        var rk = owned && bd.hState.skillRanks ? (bd.hState.skillRanks[si] || 1) : 1;
        r1.appendChild(D.el('span', 'txt-sub num-tab', 'Rk' + rk + ' / CT' + s.ct + (s.hits > 1 ? ' / ' + s.hits + '連' : '')));
        sCard.appendChild(r1);
        sCard.appendChild(D.el('div', 'txt-mini', s.desc));
        if (s.train) {
          var isT = !!(owned && bd.hState.trained && bd.hState.trained[si]);
          sCard.appendChild(D.el('div', isT ? 'train-on' : 'train-off', (isT ? '★鍛錬追加：' : '鍛錬書追加効果：') + s.train.text));
        }
        sc.list.appendChild(sCard);
      });
    } else if (kind === 'foe') {
      var seenF = !!st.seenFoes[item.id];
      var fTop = D.el('div', 'fs-hero-top');
      var fStCol = D.el('div', 'col-stack');
      var fStage = D.el('div', 'stage-matte fs-stage-wrap');
      var fCv = D.el('canvas', 'detail-stage-canvas');
      fCv.width = 160; fCv.height = 160;
      fStage.appendChild(fCv);
      SL.Renderer.mountShowcase(fCv, item, ui.codexAnim);
      fStCol.appendChild(fStage);

      var fMBar = D.el('div', 'fs-motion-bar');
      var motions = item.category === 'boss' ? [['idle','待機'],['attack','攻撃'],['ultimate','技3']] : [['idle','待機'],['attack','攻撃']];
      motions.forEach(function (m) {
        var mb = D.el('button', 'chip-btn' + (ui.codexAnim === m[0] ? ' is-active' : ''), m[1]);
        mb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexAnim = m[0];
          SL.Renderer.setShowcaseAnim(m[0]);
          Array.prototype.forEach.call(fMBar.children, function (c) { c.classList.remove('is-active'); });
          mb.classList.add('is-active');
        });
        fMBar.appendChild(mb);
      });
      fStCol.appendChild(fMBar);
      fTop.appendChild(fStCol);

      var fInfo = D.el('div', 'px-box');
      fInfo.appendChild(D.el('div', 'box-ttl', (item.category === 'boss' ? 'ボス' : '一般敵') + (seenF ? '（遭遇済）' : '（未遭遇）')));
      fInfo.appendChild(D.el('div', 'txt-bright', item.race + ' / ' + item.job));
      fInfo.appendChild(D.el('div', 'txt-gold num-tab', '耐久(BREAK) ' + (item.breakMax || 4)));
      fInfo.appendChild(D.el('div', 'txt-mini', item.lore));
      fTop.appendChild(fInfo);
      sc.list.appendChild(fTop);

      var fAb = D.el('div', 'px-box');
      fAb.appendChild(D.el('div', 'box-ttl', '固有アビリティ（' + item.abilities.length + '種）'));
      if (item.abilities.length) {
        item.abilities.forEach(function (a) {
          var row = D.el('div', 'ab-row');
          row.appendChild(D.el('span', 'txt-bright', a.name));
          row.appendChild(D.el('span', 'txt-sub', a.desc));
          fAb.appendChild(row);
        });
      } else {
        fAb.appendChild(D.el('div', 'txt-muted', '固有アビリティなし'));
      }
      sc.list.appendChild(fAb);

      item.skills.forEach(function (s, si) {
        var scard = D.el('div', 'px-box');
        var r1 = D.el('div', 'row-between');
        r1.appendChild(D.el('span', 'txt-bright', '技' + (si + 1) + ' ' + s.name));
        r1.appendChild(D.el('span', 'px-tag', 'CT' + s.ct));
        scard.appendChild(r1);
        scard.appendChild(D.el('div', 'txt-mini', s.desc));
        sc.list.appendChild(scard);
      });
    } else if (kind === 'equip') {
      var seenE = !!st.seenEquips[item.id];
      var sm = SL.World.EQUIP_SETS[item.setId];
      var eHead = D.el('div', 'px-box-lg is-gold');
      eHead.appendChild(D.el('div', 'box-ttl', item.system + ' / ' + item.slot + (seenE ? '（入手済）' : '（未入手）')));
      var sgE = D.el('div', 'stat-grid-2');
      Object.keys(item.stats).forEach(function (k) {
        var c = D.el('div', 'stat-cell');
        c.appendChild(D.el('span', 'stat-k', k));
        c.appendChild(D.el('span', 'stat-v', '+' + F.full(item.stats[k])));
        sgE.appendChild(c);
      });
      eHead.appendChild(sgE);
      sc.list.appendChild(eHead);

      var setBox = D.el('div', 'px-box');
      setBox.appendChild(D.el('div', 'box-ttl', 'セット効果：' + sm.name));
      setBox.appendChild(D.el('div', 'txt-accent', '2部位発動：' + sm.b2.text));
      setBox.appendChild(D.el('div', 'txt-gold', '4部位発動：' + sm.b4.text));
      sc.list.appendChild(setBox);

      var potBox = D.el('div', 'px-box');
      potBox.appendChild(D.el('div', 'box-ttl', '潜在オプション枠（4枠）'));
      var pot = D.el('div', 'pot-grid');
      for (var pi = 0; pi < 4; pi++) pot.appendChild(D.el('div', 'pot-slot', '◇ —'));
      potBox.appendChild(pot);
      sc.list.appendChild(potBox);
    }

    track.appendChild(sc.wrap);
    swipeHost.appendChild(track);
    sheet.appendChild(swipeHost);
    sc.restore();

    // Arrow-less Physics-Tracking Horizontal Swipe to prev/next Codex Entry!
    SL.Input.bindSwipePager(swipeHost, track, {
      canPrev: function () { return idx > 0; },
      canNext: function () { return idx < list.length - 1; },
      onPrev: function () { openCodexSheet(kind, list, idx - 1); },
      onNext: function () { openCodexSheet(kind, list, idx + 1); }
    });
  }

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
        renderCodex(root);
      });
      seg.appendChild(b);
    });
    root.appendChild(seg);

    if (ui.codexTab === 'hero') {
      var listH = SL.Units.HEROES_SORTED;
      var selH = listH.find(function (x) { return x.id === ui.codexSelId; }) || listH[0];
      ui.codexSelId = selH.id;
      SL.UITop.renderHeroDetail(selH.id, { page: 'stats' });

      var scH = makeScrollList('codex_hero', function (el) {
        var idx = Math.min(listH.length - 1, Math.floor((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * listH.length));
        return listH[idx] ? ('[' + listH[idx].rarity + '] ' + listH[idx].element + ' ' + listH[idx].name) : '';
      });
      listH.forEach(function (h, idx) {
        var owned = !!st.heroes[h.id];
        var row = D.el('button', 'list-row' + (h.id === selH.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(h.rarity));
        l.appendChild(SL.UITop.elemTag(h.element));
        l.appendChild(D.el('span', owned ? 'txt-bright' : 'txt-muted', h.name));
        row.appendChild(l);
        var r = D.el('div', 'row-gap');
        r.appendChild(D.el('span', owned ? 'txt-accent' : 'txt-muted', owned ? '所持' : '未所持'));
        r.appendChild(D.el('span', 'px-tag', '詳細'));
        row.appendChild(r);
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          openCodexSheet('hero', listH, idx);
        });
        scH.list.appendChild(row);
      });
      root.appendChild(scH.wrap);
      scH.restore();
    } else if (ui.codexTab === 'foe') {
      var listF = SL.Units.FOES_SORTED;
      var selF = listF.find(function (x) { return x.id === ui.codexSelId; }) || listF[0];
      ui.codexSelId = selF.id;
      SL.UITop.renderFoeDetail(selF);

      var scF = makeScrollList('codex_foe', function (el) {
        var idx = Math.min(listF.length - 1, Math.floor((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * listF.length));
        var f = listF[idx];
        return f ? ((f.category === 'boss' ? 'ボス' : '一般') + ' [' + f.rarity + '] ' + f.name) : '';
      });
      listF.forEach(function (f, idx) {
        var seen = !!st.seenFoes[f.id];
        var row = D.el('button', 'list-row' + (f.id === selF.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.el('span', 'px-tag', f.category === 'boss' ? 'ボス' : '一般'));
        l.appendChild(SL.UITop.rarityBadge(f.rarity));
        l.appendChild(SL.UITop.elemTag(f.element));
        l.appendChild(D.el('span', seen ? 'txt-bright' : 'txt-muted', f.name));
        row.appendChild(l);
        var r = D.el('div', 'row-gap');
        r.appendChild(D.el('span', seen ? 'txt-accent' : 'txt-muted', seen ? '遭遇済' : '未遭遇'));
        r.appendChild(D.el('span', 'px-tag', '詳細'));
        row.appendChild(r);
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          openCodexSheet('foe', listF, idx);
        });
        scF.list.appendChild(row);
      });
      root.appendChild(scF.wrap);
      scF.restore();
    } else if (ui.codexTab === 'equip') {
      var listE = SL.World.EQUIP_DEFS;
      var selE = listE.find(function (x) { return x.id === ui.codexSelId; }) || listE[0];
      ui.codexSelId = selE.id;
      SL.UITop.renderEquipCard(selE, '');

      var scE = makeScrollList('codex_equip', function (el) {
        var idx = Math.min(listE.length - 1, Math.floor((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * listE.length));
        var e = listE[idx];
        return e ? ('[' + e.rarity + '] ' + e.system) : '';
      });
      listE.forEach(function (e, idx) {
        var seen = !!st.seenEquips[e.id];
        var row = D.el('button', 'list-row' + (e.id === selE.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(e.rarity));
        l.appendChild(D.el('span', seen ? 'txt-bright' : 'txt-muted', e.name));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', e.system.replace('装備', '') + '/' + e.slot));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          openCodexSheet('equip', listE, idx);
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
        { title: '発動条件', body: selS.condText },
        { title: '常時効果', body: selS.desc, cls: 'txt-accent' }
      ], false);
      var scS = makeScrollList('codex_synergy');
      listS.forEach(function (sy) {
        var row = D.el('button', 'list-row' + (sy.id === selS.id ? ' is-selected' : ''));
        row.appendChild(D.el('span', 'txt-bright', '[' + sy.axis + '] ' + sy.name));
        row.appendChild(D.el('span', 'txt-sub', sy.condText));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = sy.id;
          Array.prototype.forEach.call(scS.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderInfoCard(sy.name, sy.axis + 'シナジー', [
            { title: '発動条件', body: sy.condText },
            { title: '常時効果', body: sy.desc, cls: 'txt-accent' }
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
      SL.UITop.renderInfoCard(selSt.name, '持続 ' + selSt.dur + '行動', [{ title: '状態異常の効果', body: selSt.desc }], false);
      var scSt = makeScrollList('codex_status');
      listSt.forEach(function (stObj) {
        var row = D.el('button', 'list-row' + (stObj.id === selSt.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.icon(stObj.ico, 2, 'ico-md'));
        l.appendChild(D.el('span', 'txt-bright', stObj.name));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', '基本' + stObj.dur + '行動'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = stObj.id;
          Array.prototype.forEach.call(scSt.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderInfoCard(stObj.name, '持続 ' + stObj.dur + '行動', [{ title: '状態異常の効果', body: stObj.desc }], false);
        });
        scSt.list.appendChild(row);
      });
      root.appendChild(scSt.wrap);
      scSt.restore();
    }
  }

  // =========================================================================
  // 5. SETTINGS TAB (Mechanical Mute Toggle + Clean Guide + Save / Restore / Reset)
  // =========================================================================
  var GUIDES = [
    { short: '戦闘・破砕', title: '戦闘とBREAK', body: '戦闘は行動ゲージ順に1体ずつ進むフルオート形式。敵の耐久ゲージを弱点属性や連撃で削り切るとBREAKが発生し、一定行動停止＆被ダメージが1.5倍になる。戦場上部の行動順枠で敵の技3予告に注意しよう。' },
    { short: '成長・鍛錬', title: '成長・覚醒・鍛錬', body: '勝利時にステージ上限までHP(+1〜5)や各能力(+1)が低確率でランダム成長する。使用した技のランク(最大99)も周回で上昇。覚醒☆3/☆5でアビリティ解放、4種の鍛錬の書で技に固有追加効果を生やせる。' },
    { short: '属性・連帯', title: '属性とシナジー', body: '炎→風→水→炎の三すくみ、光⇔闇の相互弱点、無属性は弱点なし。編成画面で属性・種族・クラス・連鎖の4軸シナジーや「あと1人予告」を活用し、全員を活躍させよう。' },
    { short: '操作ガイド', title: '便利な操作方法', body: '編成枠・図鑑詳細・闘技場候補の左右スワイプ、キャラや装備の長押し覗き見、交換所の数量スライド調整＆長押し加速、一括売却のなぞり選択＆UR以下ワンタップ選択、闘技場の引っ張り再探索が利用できる。' }
  ];
  var savedMuteVol = { bgm: 45, se: 60 };

  function renderSettings(root) {
    D.clear(root);
    var st = SL.State.get();
    SL.App.setTheme('neon');
    var g = GUIDES[ui.guideIdx] || GUIDES[0];
    SL.UITop.renderInfoCard('遊び方ガイド：' + g.title, (ui.guideIdx + 1) + '/' + GUIDES.length, [
      { title: '解説', body: g.body }
    ], false);

    var sc = makeScrollList('settings');

    // Volume Sliders + Mechanical Mute Toggle!
    var volBox = D.el('div', 'px-box');
    var volHead = D.el('div', 'row-between');
    volHead.appendChild(D.el('span', 'box-ttl', '音量設定（0%で無音）'));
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

    var gBox = D.el('div', 'px-box');
    gBox.appendChild(D.el('div', 'box-ttl', 'ルール・操作ガイド切替'));
    var gRow = D.el('div', 'seg-bar seg-4');
    GUIDES.forEach(function (gd, gi) {
      var gb = D.el('button', 'seg-btn' + (ui.guideIdx === gi ? ' is-active' : ''), gd.short);
      gb.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.guideIdx = gi; renderSettings(root); });
      gRow.appendChild(gb);
    });
    gBox.appendChild(gRow);
    sc.list.appendChild(gBox);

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
    closeCodexSheet: closeCodexSheet,
    renderSettings: renderSettings
  };
})(window.SL = window.SL || {});
