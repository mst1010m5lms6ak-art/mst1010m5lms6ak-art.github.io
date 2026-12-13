(function (SL) {
  'use strict';

  var D = SL.DOM;

  var ui = {
    battleTab: 'ally', // 'ally' | 'foe' | 'log'
    battleSelUid: null,
    // Summon state
    summonTab: 'normal', // 'normal' | 'event'
    summonPlaying: false,
    summonResults: null,
    // Codex state
    codexTab: 'hero', // 'hero' | 'foe' | 'equip' | 'synergy' | 'status'
    codexHeroPage: 'stats',
    codexSelId: 'H01',
    // Settings state
    guideIdx: 0,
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
  // 1. BATTLE BOTTOM CONTROL PANEL (Pause, Live Buff-%/Ailment/CT/BREAK Inspector, Log, Auto-Repeat OFF, Retreat)
  // =========================================================================
  function renderBattleUI(root) {
    D.clear(root);
    var b = SL.Battle.get();
    var st = SL.State.get();
    if (!b) return;

    SL.UITop.renderBattle();

    // Top Control Strip: [味方状態 | 敵状態 | 行動履歴] + Pause Button
    var head = D.el('div', 'sub-strip');
    var seg = D.el('div', 'seg-bar seg-3 flex-1');
    [['ally','味方状態'],['foe','敵状態'],['log','行動履歴']].forEach(function (t) {
      var btn = D.el('button', 'seg-btn' + (ui.battleTab === t[0] ? ' is-active' : ''), t[1]);
      btn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.battleTab = t[0]; renderBattleUI(root); });
      seg.appendChild(btn);
    });
    head.appendChild(seg);

    var pauseBtn = D.el('button', 'px-btn is-sm' + (b.paused ? ' is-gold' : ''), b.paused ? '再開' : '一時停止');
    pauseBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      SL.Battle.togglePause();
      renderBattleUI(root);
    });
    head.appendChild(pauseBtn);
    root.appendChild(head);

    // Body: Unit Inspector (Exact % Buffs/Debuffs, Ailments, CTs, BREAK) OR Action Log
    var sc = makeScrollList('battle_' + ui.battleTab);
    if (ui.battleTab === 'log') {
      b.logs.forEach(function (entry) {
        var r = D.el('div', 'log-row is-' + entry.kind, entry.msg);
        sc.list.appendChild(r);
      });
    } else {
      var list = ui.battleTab === 'ally' ? b.allies : b.foes;
      list.forEach(function (u) {
        var box = D.el('div', 'px-box unit-insp' + (u.alive ? '' : ' is-ko'));
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.elemTag(u.element));
        l.appendChild(D.el('span', 'txt-bright', u.name));
        r1.appendChild(l);
        var rTxt = 'HP ' + u.hp + '/' + u.maxHp + (u.breakMax > 0 ? ('  BRK ' + (u.broken > 0 ? 'BREAK!' : u.breakVal + '/' + u.breakMax)) : '');
        r1.appendChild(D.el('span', u.broken > 0 ? 'txt-accent' : 'txt-sub', rTxt));
        box.appendChild(r1);

        // CT readiness row
        var ctRow = D.el('div', 'row-gap');
        u.skills.forEach(function (s, si) {
          var ct = u.cts[si];
          ctRow.appendChild(D.el('span', 'px-tag' + (ct === 0 ? ' is-ready' : ''), '技' + (si + 1) + (ct === 0 ? ':可' : ':CT' + ct)));
        });
        box.appendChild(ctRow);

        // Exact % Buff/Debuff + Status Ailment Chips!
        var tags = D.el('div', 'tag-wrap');
        Object.keys(u.buffs).forEach(function (k) {
          var bd = SL.DataCore.BUFF_DEFS[k];
          var pct = SL.Battle.getBuffPct(u, k);
          var txt = k === 'invuln' ? ('無敵(残' + u.buffs[k].dur + ')') : (bd.label + pct + '%(残' + u.buffs[k].dur + ')');
          tags.appendChild(D.el('span', 'st-chip ' + (bd.good ? 'is-good' : 'is-bad'), txt));
        });
        Object.keys(u.ailments).forEach(function (k) {
          var ad = SL.DataCore.STATUS_BY_ID[k];
          if (ad) tags.appendChild(D.el('span', 'st-chip is-ail', ad.name + '(残' + u.ailments[k].dur + ')'));
        });
        if (!tags.children.length) tags.appendChild(D.el('span', 'txt-muted', '付与中の強化・弱体・状態異常なし'));
        box.appendChild(tags);
        sc.list.appendChild(box);
      });
    }
    root.appendChild(sc.wrap);
    sc.restore();

    // Footer: Mid-Battle Auto-Repeat OFF Toggle + Retreat (NO party/equip editing allowed!)
    var foot = D.el('div', 'action-foot');
    var canRep = b.stage.mode !== 'arena';
    var repBtn = D.el('button', 'px-btn is-sm' + (st.autoRepeat && canRep ? ' is-accent' : ''),
      !canRep ? '周回対象外' : (st.autoRepeat ? '自動周回:ON(押して終了)' : '自動周回:OFF(今回で終了)'),
      { disabled: !canRep });
    repBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      st.autoRepeat = !st.autoRepeat;
      SL.State.scheduleSave();
      SL.App.toast(st.autoRepeat ? '自動周回をONにしました' : 'この戦闘終了後にリザルトへ移行します');
      renderBattleUI(root);
    });
    foot.appendChild(repBtn);

    var retBtn = D.el('button', 'px-btn is-warn', '撤退');
    retBtn.addEventListener('click', function () {
      SL.Audio.playSe('cancel');
      SL.Battle.retreat();
    });
    foot.appendChild(retBtn);
    root.appendChild(foot);
  }

  // =========================================================================
  // 2. RESULT SCREEN (Drops + Auto-Sell Breakdown + Growth + 1-Battle Contribution!)
  // =========================================================================
  function renderResult(root, res) {
    D.clear(root);
    if (!res) { SL.App.setTab('quest'); return; }
    var st = SL.State.get();

    SL.Renderer.setScene({ mode: 'result', bgSheet: res.stage.bgSheet, bgIdx: res.stage.bgIdx, partyIds: SL.Battle.get() ? SL.Battle.get().partyIds : st.presets4[st.activePreset4], result: res });
    SL.UITop.renderResultTop(res);

    var sc = makeScrollList('result');
    // Newly Unlocked Stages / Contents Celebration Banner!
    if (res.newlyUnlocked && res.newlyUnlocked.length) {
      var uBox = D.el('div', 'px-box is-gold');
      uBox.appendChild(D.el('div', 'box-ttl', '新解放！'));
      res.newlyUnlocked.forEach(function (lbl) {
        uBox.appendChild(D.el('div', 'txt-gold', '★ ' + lbl));
      });
      sc.list.appendChild(uBox);
    }

    // Currencies Box
    var curBox = D.el('div', 'px-box');
    curBox.appendChild(D.el('div', 'box-ttl', '獲得通貨・素材'));
    if (res.won) {
      var listTxt = ['貨 +' + res.drops.gold];
      res.drops.currencies.forEach(function (c) { listTxt.push(c.label + ' +' + c.amt); });
      curBox.appendChild(D.el('div', 'txt-gold', listTxt.join(' / ')));
    } else {
      curBox.appendChild(D.el('div', 'txt-muted', '敗北・撤退時は獲得なし（ペナルティなし）'));
    }
    sc.list.appendChild(curBox);

    // Equipment & Auto-Sell Box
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
      eqBox.appendChild(D.el('div', 'txt-accent',
        '自動売却 ' + res.drops.autoSoldCount + '件 → +' + res.drops.autoSoldGold + '貨 / 装備メダル+' + res.drops.autoSoldMedals));
    }
    sc.list.appendChild(eqBox);

    // Skill Rank Ups Box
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
  // 3. SUMMON TAB (Normal + Event [6 switchable themes], 1x=5 / 10x=50, 1-by-1 Cutscene + Skip!)
  // =========================================================================
  function renderSummon(root) {
    D.clear(root);
    var st = SL.State.get();
    SL.App.setTheme('orbital');

    if (ui.summonPlaying && ui.summonResults) {
      // Cutscene active: Next (1-by-1 reveal) + Skip to full list — ZERO spoiler before reveal!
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
        ]
      );

      var cBox = D.el('div', 'px-box txt-bright', revealed ? '「次へ」で次のキャラを開示します。' : '転送ゲート展開中…「次へ」で即時開示できます。');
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

    // Normal vs Event Summon Selector
    var seg = D.el('div', 'seg-bar seg-2');
    [['normal','通常召喚'],['event','イベント召喚']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.summonTab === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.summonTab = t[0]; ui.summonResults = null; renderSummon(root); });
      seg.appendChild(b);
    });
    root.appendChild(seg);

    // Event Summon 6-Theme Switcher (Full complete titles in clean 3x2 grid — ZERO truncation!)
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
    if (!ui.summonResults) {
      SL.Renderer.setScene({ mode: 'home', bgSheet: 'special', bgIdx: 5, partyIds: ui.summonTab === 'event' ? evCur.pickupIds.slice(0, 4) : ['H06','H12','H18','H34'] });
      SL.UITop.renderInfoCard(
        ui.summonTab === 'normal' ? '通常召喚（全40体）' : ('イベント召喚：' + evCur.name),
        '召喚石 ' + st.currencies.summonStone + '個',
        [
          { title: '提供割合 ＆ 天井保証', body: 'MR 1.5% / LR 3.5% / UR 7% / SSR 13% / SR 22% / R 26% / N 27%（50回でUR以上確定：現在 ' + st.summonPity + '/50）' },
          { title: ui.summonTab === 'event' ? 'ピックアップ対象（確率3倍）' : '被り変換',
            body: ui.summonTab === 'event'
              ? evCur.pickupIds.map(function (id) { return SL.Units.HERO_BY_ID[id].name; }).join('・')
              : '所持済みキャラが重複した場合は「キャラの欠片」に変換されます。' }
        ]
      );
    } else {
      // Show complete summon results list in bottom scroll box
      var topPick = ui.summonResults[0].hero;
      SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 5, unitDef: topPick, unitAnim: 'idle' });
      SL.UITop.renderHeroDetail(topPick.id, { page: 'stats' });
    }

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
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 5, unitDef: r.hero, unitAnim: 'ultimate' });
          SL.UITop.renderHeroDetail(r.hero.id, { page: 'stats' });
        });
        sc.list.appendChild(row);
      });
    } else {
      // Rich Pity Progress Bar + Interactive Featured / Pickup Hero Showcase (ZERO dead vertical void!)
      var pityBox = D.el('div', 'px-box');
      var pHead = D.el('div', 'row-between');
      pHead.appendChild(D.el('span', 'box-ttl', 'UR以上確定ゲージ'));
      pHead.appendChild(D.el('span', 'txt-accent', st.summonPity + ' / 50（あと' + Math.max(0, 50 - st.summonPity) + '回）'));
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
        fRow.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 5, unitDef: hDef, unitAnim: 'ultimate' });
          SL.UITop.renderHeroDetail(hDef.id, { page: 'skills' });
        });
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
  // 4. CODEX TAB (キャラ / 敵 / 装備 / シナジー / 状態異常 — Strict Sort Order!)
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
        renderCodex(root);
      });
      seg.appendChild(b);
    });
    root.appendChild(seg);

    var sc = makeScrollList('codex_' + ui.codexTab);

    if (ui.codexTab === 'hero') {
      var pBar = D.el('div', 'seg-bar seg-3');
      [['stats','能力・アビ'],['skills','技3種'],['equips','装備枠']].forEach(function (pg) {
        var pb = D.el('button', 'seg-btn' + (ui.codexHeroPage === pg[0] ? ' is-active' : ''), pg[1]);
        pb.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.codexHeroPage = pg[0]; renderCodex(root); });
        pBar.appendChild(pb);
      });
      root.appendChild(pBar);

      var listH = SL.Units.HEROES_SORTED;
      var selH = listH.find(function (x) { return x.id === ui.codexSelId; }) || listH[0];
      ui.codexSelId = selH.id;
      SL.Renderer.setScene({ mode: 'unit', bgSheet: 'main', bgIdx: 0, unitDef: selH, unitAnim: 'idle' });
      SL.UITop.renderHeroDetail(selH.id, { page: ui.codexHeroPage });

      listH.forEach(function (h) {
        var owned = !!st.heroes[h.id];
        var row = D.el('button', 'list-row' + (h.id === selH.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(h.rarity));
        l.appendChild(SL.UITop.elemTag(h.element));
        l.appendChild(D.el('span', owned ? 'txt-bright' : 'txt-muted', h.name));
        row.appendChild(l);
        row.appendChild(D.el('span', owned ? 'txt-accent' : 'txt-muted', owned ? '所持' : '未所持'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = h.id;
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.Renderer.setScene({ mode: 'unit', bgSheet: 'main', bgIdx: 0, unitDef: h, unitAnim: 'idle' });
          SL.UITop.renderHeroDetail(h.id, { page: ui.codexHeroPage });
        });
        sc.list.appendChild(row);
      });
    } else if (ui.codexTab === 'foe') {
      var listF = SL.Units.FOES_SORTED;
      var selF = listF.find(function (x) { return x.id === ui.codexSelId; }) || listF[0];
      ui.codexSelId = selF.id;
      SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 1, unitDef: selF, unitAnim: 'idle' });
      SL.UITop.renderFoeDetail(selF);

      listF.forEach(function (f) {
        var seen = !!st.seenFoes[f.id];
        var row = D.el('button', 'list-row' + (f.id === selF.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.el('span', 'px-tag', f.category === 'boss' ? 'ボス' : '一般'));
        l.appendChild(SL.UITop.rarityBadge(f.rarity));
        l.appendChild(SL.UITop.elemTag(f.element));
        l.appendChild(D.el('span', seen ? 'txt-bright' : 'txt-muted', f.name));
        row.appendChild(l);
        row.appendChild(D.el('span', seen ? 'txt-accent' : 'txt-muted', seen ? '遭遇済' : '未遭遇'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = f.id;
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 1, unitDef: f, unitAnim: 'idle' });
          SL.UITop.renderFoeDetail(f);
        });
        sc.list.appendChild(row);
      });
    } else if (ui.codexTab === 'equip') {
      var listE = SL.World.EQUIP_DEFS;
      var selE = listE.find(function (x) { return x.id === ui.codexSelId; }) || listE[0];
      ui.codexSelId = selE.id;
      SL.Renderer.setScene({ mode: 'home', bgSheet: 'special', bgIdx: 5, partyIds: st.presets4[st.activePreset4] });
      SL.UITop.renderEquipCard(selE, '');

      listE.forEach(function (e) {
        var seen = !!st.seenEquips[e.id];
        var row = D.el('button', 'list-row' + (e.id === selE.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(SL.UITop.rarityBadge(e.rarity));
        l.appendChild(D.el('span', seen ? 'txt-bright' : 'txt-muted', e.name));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', e.system.replace('装備', '') + '/' + e.slot));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = e.id;
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderEquipCard(e, '');
        });
        sc.list.appendChild(row);
      });
    } else if (ui.codexTab === 'synergy') {
      var listS = SL.DataCore.SYNERGIES;
      var selS = listS.find(function (x) { return x.id === ui.codexSelId; }) || listS[0];
      ui.codexSelId = selS.id;
      SL.UITop.renderInfoCard(selS.name, selS.axis + 'シナジー', [
        { title: '発動条件', body: selS.condText },
        { title: '常時効果', body: selS.desc, cls: 'txt-accent' }
      ]);
      listS.forEach(function (sy) {
        var row = D.el('button', 'list-row' + (sy.id === selS.id ? ' is-selected' : ''));
        row.appendChild(D.el('span', 'txt-bright', '[' + sy.axis + '] ' + sy.name));
        row.appendChild(D.el('span', 'txt-sub', sy.condText));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = sy.id;
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderInfoCard(sy.name, sy.axis + 'シナジー', [
            { title: '発動条件', body: sy.condText },
            { title: '常時効果', body: sy.desc, cls: 'txt-accent' }
          ]);
        });
        sc.list.appendChild(row);
      });
    } else {
      var listSt = SL.DataCore.STATUS_LIST;
      var selSt = listSt.find(function (x) { return x.id === ui.codexSelId; }) || listSt[0];
      ui.codexSelId = selSt.id;
      SL.UITop.renderInfoCard(selSt.name, '持続 ' + selSt.dur + '行動', [{ title: '状態異常の効果', body: selSt.desc }]);
      listSt.forEach(function (stObj) {
        var row = D.el('button', 'list-row' + (stObj.id === selSt.id ? ' is-selected' : ''));
        var l = D.el('div', 'row-gap');
        l.appendChild(D.icon(stObj.ico, 2, 'ico-sm'));
        l.appendChild(D.el('span', 'txt-bright', stObj.name));
        row.appendChild(l);
        row.appendChild(D.el('span', 'txt-sub', '基本' + stObj.dur + '行動'));
        row.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          ui.codexSelId = stObj.id;
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          SL.UITop.renderInfoCard(stObj.name, '持続 ' + stObj.dur + '行動', [{ title: '状態異常の効果', body: stObj.desc }]);
        });
        sc.list.appendChild(row);
      });
    }

    root.appendChild(sc.wrap);
    sc.restore();
  }

  // =========================================================================
  // 5. SETTINGS TAB (BGM/SE Sliders + Zero-Meta Rules Guide + Save / Restore / Reset)
  // =========================================================================
  var GUIDES = [
    { short: '戦闘・破砕', title: '戦闘とBREAK', body: '戦闘は行動ゲージ順に1体ずつ進むフルオート形式。敵の耐久ゲージを弱点属性や連撃で削り切るとBREAKが発生し、一定行動停止＆被ダメージが1.5倍になる。敵の技3予告枠に注意しよう。' },
    { short: '成長・鍛錬', title: '成長・覚醒・鍛錬', body: '勝利時にステージ上限までHP(+1〜5)や各能力(+1)が低確率でランダム成長する。使用した技のランク(最大99)も周回で上昇。覚醒☆3/☆5でアビリティ解放、4種の鍛錬の書で技に固有追加効果を生やせる。' },
    { short: '属性・連帯', title: '属性とシナジー', body: '炎→風→水→炎の三すくみ、光⇔闇の相互弱点、無属性は弱点なし。編成画面で属性・種族・クラス・連鎖の4軸シナジーや「あと1人予告」を活用し、全員を活躍させよう。' },
    { short: '操作ガイド', title: '便利な操作方法', body: '編成スロットのドラッグ入替、タブ内での左右スワイプ切替、交換数量の長押し連続増減、戦闘中の一時停止による詳細確認、出撃準備での自動周回＆自動売却設定が利用できる。' }
  ];
  var savedMuteVol = { bgm: 45, se: 60 };

  function renderSettings(root) {
    D.clear(root);
    var st = SL.State.get();
    SL.App.setTheme('neon');
    SL.Renderer.setScene({ mode: 'home', bgSheet: 'main', bgIdx: 3, partyIds: st.presets4[st.activePreset4] });
    var g = GUIDES[ui.guideIdx] || GUIDES[0];
    SL.UITop.renderInfoCard('遊び方ガイド：' + g.title, (ui.guideIdx + 1) + '/' + GUIDES.length, [
      { title: '解説', body: g.body }
    ]);

    var sc = makeScrollList('settings');

    // Volume Sliders (0%..100%) + One-Tap Mute Toggle!
    var volBox = D.el('div', 'px-box');
    var volHead = D.el('div', 'row-between');
    volHead.appendChild(D.el('span', 'box-ttl', '音量設定（0%で無音）'));
    var isMuted = (st.settings.bgm === 0 && st.settings.se === 0);
    var muteBtn = D.el('button', 'chip-btn' + (isMuted ? ' is-active' : ''), isMuted ? '音復帰' : '消音');
    muteBtn.addEventListener('click', function () {
      if (st.settings.bgm > 0 || st.settings.se > 0) {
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
    });
    volHead.appendChild(muteBtn);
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

    // Rules Guide Switcher (Complete non-truncated labels!)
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

    // Save / Restore / Reset Box (Standard allowed labels: 保存 / 復元 / 初期化)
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
      SL.State.reset().then(function () { SL.App.toast('進行記録を初期化しました'); SL.App.setTab('home'); });
    });
    bRow.appendChild(saveBtn); bRow.appendChild(expBtn); bRow.appendChild(impBtn); bRow.appendChild(rstBtn);
    svBox.appendChild(bRow);
    sc.list.appendChild(svBox);

    root.appendChild(sc.wrap);
    sc.restore();
  }

  SL.ScreensC = {
    renderBattleUI: renderBattleUI,
    renderResult: renderResult,
    renderSummon: renderSummon,
    renderCodex: renderCodex,
    renderSettings: renderSettings
  };
})(window.SL = window.SL || {});
