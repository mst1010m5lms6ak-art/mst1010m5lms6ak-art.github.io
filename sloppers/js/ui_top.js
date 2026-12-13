(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  function rarityBadge(rar) {
    return D.el('span', 'px-tag ' + SL.DataCore.RARITY_META[rar].cls, rar);
  }

  function elemTag(elem) {
    var em = SL.DataCore.ELEMENT_META[elem];
    var wrap = D.el('span', 'px-tag elem-' + em.id);
    wrap.appendChild(D.icon(em.ico, 0, 'ico-sm'));
    wrap.appendChild(D.txt(elem));
    return wrap;
  }

  var topZone = null;
  var topHead = null;
  var topCard = null;
  var topCanvasWrap = null;

  function init() {
    topZone = document.getElementById('top-zone');
    topHead = document.getElementById('top-head');
    topCanvasWrap = document.getElementById('top-canvas-wrap');
    topCard = document.getElementById('top-card');
  }

  function setTopMode(mode) {
    if (!topZone || !topCanvasWrap) return;
    topZone.classList.remove('is-battle', 'is-clean');
    topCanvasWrap.classList.remove('cv-tall', 'cv-mid', 'cv-compact', 'cv-hidden');
    if (mode !== 'clean') SL.Renderer.clearShowcase();

    if (mode === 'battle') {
      topZone.classList.add('is-battle');
      topCanvasWrap.classList.add('cv-tall');
    } else if (mode === 'cutscene') {
      topCanvasWrap.classList.add('cv-tall');
    } else if (mode === 'stage' || mode === 'result') {
      topCanvasWrap.classList.add('cv-mid');
    } else {
      // 'clean': ZERO noisy scrolling field! Full read-only top pane for matte showcase & rich info!
      topZone.classList.add('is-clean');
      topCanvasWrap.classList.add('cv-hidden');
      SL.Renderer.setScene({ mode: 'none' });
    }
  }

  // Build 5-Currency Strip with Japanese Myriad Inflation Formatting
  function buildCurrencyStrip() {
    var c = SL.State.get().currencies;
    var curBar = D.el('div', 'cur-strip');
    [
      [4, '貨', c.gold],
      [5, '装', c.equipMedal],
      [6, '異', c.riftMedal],
      [7, '石', c.summonStone],
      [12, '覚', c.awakenCrystal]
    ].forEach(function (it) {
      var pill = D.el('div', 'cur-pill');
      pill.appendChild(D.icon(it[0], 3, 'ico-sm'));
      pill.appendChild(D.el('span', 'cur-lbl', it[1]));
      pill.appendChild(D.el('span', 'cur-val', F.compact(it[2])));
      curBar.appendChild(pill);
    });
    return curBar;
  }

  // 1. BATTLE TOP VIEW (100% Full-Bleed Canvas inside Top 50% — HUD drawn seamlessly in 60fps Renderer!)
  function renderBattle() {
    setTopMode('battle');
    D.clear(topHead);
    D.clear(topCard);
  }

  // 2. STAGE / INTEGRATED SORTIE / PREP TOP VIEW
  function renderStage(stage, partyIds, curLabel, curVal, opts) {
    opts = opts || {};
    setTopMode('stage');
    D.clear(topHead);
    D.clear(topCard);

    if (opts.showCurrencies) {
      topHead.appendChild(buildCurrencyStrip());
    } else {
      var head = D.el('div', 'top-title-row');
      head.appendChild(D.el('span', 'txt-title', stage ? stage.name : '出撃先を選択'));
      if (curLabel) head.appendChild(D.el('span', 'px-tag is-ready', curLabel + ' ' + (typeof curVal === 'number' ? F.compact(curVal) : curVal)));
      topHead.appendChild(head);
    }

    if (!stage) return;
    var st = SL.State.get();
    var gp = SL.State.calcGrowthPotential(partyIds, stage);
    var unlocked = SL.World.isStageUnlocked(stage, st.cleared);
    var myPow = SL.State.getPartyPower(partyIds);
    var recPow = stage.recPower || 0;
    var grid = D.el('div', 'top-grid-2');

    var box1 = D.el('div', 'px-box');
    box1.appendChild(D.el('div', 'box-ttl', (opts.showCurrencies ? stage.name : '成長上限・推奨戦力')));
    box1.appendChild(D.el('div', 'txt-bright num-tab', '上限 HP' + F.compact(stage.capHP) + ' / 能力' + F.compact(stage.capStat)));
    var gpRow = D.el('div', 'row-gap');
    gpRow.appendChild(D.el('span', 'txt-sub', '成長余地:'));
    gpRow.appendChild(D.el('span', 'px-tag ' + gp.cls, gp.label));
    if (recPow > 0) {
      var pCls = myPow >= recPow * 1.15 ? 'txt-accent' : (myPow >= recPow * 0.85 ? 'txt-gold' : 'txt-bad');
      var pJudge = myPow >= recPow * 1.15 ? '余裕' : (myPow >= recPow * 0.85 ? '適正' : '強敵');
      gpRow.appendChild(D.el('span', pCls + ' num-tab', '推奨' + F.compact(recPow) + '(' + pJudge + ')'));
    }
    box1.appendChild(gpRow);
    // Compact Active Party & Power Summary (completes Home+Sortie integration with zero wasted space!)
    var pDefs = (partyIds || []).map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var pSyn = SL.DataCore.evalSynergies(pDefs);
    box1.appendChild(D.el('div', 'txt-sub num-tab', '自軍戦力 ' + F.full(myPow) + '（' + pDefs.length + '体）'));
    var pTags = D.el('div', 'tag-wrap');
    pDefs.slice(0, 4).forEach(function (d) { pTags.appendChild(D.el('span', 'px-tag', d.name)); });
    if (pDefs.length > 4) pTags.appendChild(D.el('span', 'px-tag', '他' + (pDefs.length - 4) + '体'));
    box1.appendChild(pTags);
    grid.appendChild(box1);

    var box2 = D.el('div', 'px-box');
    var ttl2 = D.el('div', 'box-ttl row-between');
    ttl2.appendChild(D.el('span', '', unlocked ? '攻略目安・報酬' : '解放条件'));
    if (opts.showCurrencies && curLabel) {
      ttl2.appendChild(D.el('span', 'txt-gold num-tab', curLabel + ' ' + (typeof curVal === 'number' ? F.compact(curVal) : curVal)));
    }
    box2.appendChild(ttl2);
    if (!unlocked) {
      box2.appendChild(D.el('div', 'txt-gold', SL.World.getStageUnlockText(stage)));
    }
    box2.appendChild(D.el('div', 'txt-sub', stage.recText || '4人編成'));
    var rText = '装備:' + (stage.dropSetId ? SL.World.EQUIP_SETS[stage.dropSetId].name : 'なし');
    if (stage.riftMedal) rText += ' / 異界メダル';
    if (stage.tomeKey) rText += ' / 鍛錬の書';
    if (stage.arenaCoin) rText += ' / 闘技場メダル';
    box2.appendChild(D.el('div', 'txt-accent', rText));
    if (pSyn.active.length) {
      box2.appendChild(D.el('div', 'txt-gold', 'シナジー(' + pSyn.active.length + ')：' + pSyn.active.slice(0, 2).map(function (s) { return s.name; }).join(' / ')));
    }
    grid.appendChild(box2);

    topCard.appendChild(grid);
  }

  // Helper: Clean Dark Matte Pedestal Canvas (ZERO infinite scrolling background!)
  function createMatteStage(unitDef, anim, w, h) {
    var box = D.el('div', 'stage-matte detail-stage-box');
    var cv = D.el('canvas', 'detail-stage-canvas');
    cv.width = w || 120;
    cv.height = h || 120;
    box.appendChild(cv);
    SL.Renderer.mountShowcase(cv, unitDef, anim || 'idle');
    return box;
  }

  // 3. HERO DETAIL CARD (Clean Matte Showcase + Maximized Info — ZERO scrolling field!)
  function renderHeroDetail(heroId, opts) {
    opts = opts || {};
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var bd = SL.State.computeUnitBuild(heroId, {
      arenaMember: opts.arenaMember,
      overrideSlot: opts.compareDef ? opts.compareDef.slot : null,
      overrideDef: opts.compareDef || null
    });
    var baseBd = opts.compareDef ? SL.State.computeUnitBuild(heroId, { arenaMember: opts.arenaMember }) : bd;
    var page = opts.page || 'stats'; // 'stats' | 'skills' | 'equips'

    var head = D.el('div', 'top-title-row');
    var left = D.el('div', 'row-gap');
    if (opts.peekLabel) left.appendChild(D.el('span', 'px-tag is-ready', opts.peekLabel));
    left.appendChild(rarityBadge(bd.def.rarity));
    left.appendChild(elemTag(bd.def.element));
    left.appendChild(D.el('span', 'txt-title', bd.def.name));
    left.appendChild(D.el('span', 'txt-gold', '★'.repeat(bd.hState.awaken)));
    head.appendChild(left);
    head.appendChild(D.el('span', 'txt-sub num-tab', bd.def.race + '/' + bd.def.job + ' 戦力' + F.compact(bd.power)));
    topHead.appendChild(head);

    if (page === 'stats') {
      var split = D.el('div', 'detail-split');
      var stageCol = D.el('div', 'detail-stage-col');
      stageCol.appendChild(createMatteStage(bd.def, opts.anim || 'idle', 120, 120));
      var metaRow = D.el('div', 'px-box');
      metaRow.appendChild(D.el('div', 'txt-sub', bd.def.race + '・' + bd.def.job));
      metaRow.appendChild(D.el('div', 'txt-gold num-tab', '戦力 ' + F.full(bd.power)));
      stageCol.appendChild(metaRow);
      split.appendChild(stageCol);

      var infoCol = D.el('div', 'detail-info-col');
      var stBox = D.el('div', 'px-box');
      var stGrid = D.el('div', 'stat-grid-2');
      SL.DataCore.STAT_KEYS.forEach(function (k) {
        var cell = D.el('div', 'stat-cell');
        cell.appendChild(D.el('span', 'stat-k', k));
        var val = bd.stats[k];
        var diff = val - baseBd.stats[k];
        var vWrap = D.el('span', 'row-gap');
        vWrap.appendChild(D.el('span', 'stat-v', F.compact(val) + (k === 'CRIT' || k === 'AVD' ? '%' : '')));
        if (diff !== 0) vWrap.appendChild(D.el('span', diff > 0 ? 'diff-up' : 'diff-dn', (diff > 0 ? '+' : '') + diff));
        cell.appendChild(vWrap);
        stGrid.appendChild(cell);
      });
      stBox.appendChild(stGrid);
      infoCol.appendChild(stBox);

      var abBox = D.el('div', 'px-box flex-1');
      var abGrid = D.el('div', 'ab-list');
      bd.def.abilities.forEach(function (a, i) {
        var req = i === 0 ? 1 : i === 1 ? 3 : 5;
        var open = bd.hState.awaken >= req;
        var row = D.el('div', 'ab-row' + (open ? '' : ' is-locked'));
        row.appendChild(D.el('span', 'px-tag', '☆' + req));
        row.appendChild(D.el('span', 'txt-bright', a.name));
        row.appendChild(D.el('span', 'txt-sub', a.desc));
        abGrid.appendChild(row);
      });
      abBox.appendChild(abGrid);
      if (bd.def.lore) abBox.appendChild(D.el('div', 'txt-muted', bd.def.lore));
      infoCol.appendChild(abBox);

      split.appendChild(infoCol);
      topCard.appendChild(split);
    } else if (page === 'skills') {
      // Full-width spacious 3 Skill Cards (Zero cramping, clear Training Tome highlight!)
      var skWrap = D.el('div', 'sk-stack flex-1');
      bd.def.skills.forEach(function (s, i) {
        var card = D.el('div', 'px-box sk-card');
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        l.appendChild(D.el('span', 'px-tag is-ready', '技' + (i + 1)));
        l.appendChild(D.el('span', 'txt-bright', s.name));
        r1.appendChild(l);
        var rk = bd.hState.skillRanks ? (bd.hState.skillRanks[i] || 1) : 1;
        r1.appendChild(D.el('span', 'txt-sub num-tab', 'Rk' + rk + ' / CT' + s.ct + (s.hits > 1 ? ' / ' + s.hits + '連' : '')));
        card.appendChild(r1);
        card.appendChild(D.el('div', 'txt-mini', s.desc));
        if (s.train) {
          var isT = !!(bd.hState.trained && bd.hState.trained[i]);
          card.appendChild(D.el('div', isT ? 'train-on' : 'train-off', (isT ? '★鍛錬追加：' : '鍛錬追加（未解放）：') + s.train.text));
        }
        skWrap.appendChild(card);
      });
      topCard.appendChild(skWrap);
    } else if (page === 'equips') {
      var splitE = D.el('div', 'detail-split');
      var stColE = D.el('div', 'detail-stage-col');
      stColE.appendChild(createMatteStage(bd.def, 'idle', 112, 112));
      var setMini = D.el('div', 'px-box');
      setMini.appendChild(D.el('div', 'box-ttl', '発動セット'));
      if (bd.activeSets.length) {
        bd.activeSets.slice(0, 2).forEach(function (as) {
          setMini.appendChild(D.el('div', 'txt-accent', as.name + '(' + as.tier + ')'));
        });
      } else {
        setMini.appendChild(D.el('div', 'txt-muted', '同系統2/4部位'));
      }
      stColE.appendChild(setMini);
      splitE.appendChild(stColE);

      var infoE = D.el('div', 'detail-info-col');
      var slotBox = D.el('div', 'px-box');
      slotBox.appendChild(D.el('div', 'box-ttl', '装着装備（4部位）'));
      SL.DataCore.EQUIP_SLOTS.forEach(function (sl, idx) {
        var ed = bd.eqDefs[sl];
        var row = D.el('div', 'eq-mini-row');
        row.appendChild(D.icon(idx, 3, 'ico-sm'));
        row.appendChild(D.el('span', ed ? 'txt-bright' : 'txt-muted', ed ? ('[' + ed.rarity + '] ' + ed.name) : '未装備'));
        slotBox.appendChild(row);
      });
      infoE.appendChild(slotBox);

      var cmpBox = D.el('div', 'px-box flex-1');
      if (opts.compareDef) {
        var cSet = SL.World.EQUIP_SETS[opts.compareDef.setId];
        cmpBox.appendChild(D.el('div', 'box-ttl', '比較：' + opts.compareDef.name));
        var diffWrap = D.el('div', 'tag-wrap');
        SL.DataCore.STAT_KEYS.forEach(function (sk) {
          var df = bd.stats[sk] - baseBd.stats[sk];
          if (df !== 0) diffWrap.appendChild(D.el('span', df > 0 ? 'diff-up' : 'diff-dn', sk + (df > 0 ? '+' : '') + df));
        });
        if (diffWrap.children.length) cmpBox.appendChild(diffWrap);
        else cmpBox.appendChild(D.el('div', 'txt-muted', '能力変化なし'));
        cmpBox.appendChild(D.el('div', 'txt-accent', '2部位：' + cSet.b2.text));
        cmpBox.appendChild(D.el('div', 'txt-gold', '4部位：' + cSet.b4.text));
      } else {
        cmpBox.appendChild(D.el('div', 'box-ttl', 'セット効果 ＆ 潜在枠'));
        if (bd.activeSets.length) {
          bd.activeSets.slice(0, 2).forEach(function (as) {
            cmpBox.appendChild(D.el('div', 'txt-accent', as.name + '(' + as.tier + ')：' + as.text));
          });
        }
        var pot = D.el('div', 'pot-grid');
        for (var pi = 0; pi < 4; pi++) pot.appendChild(D.el('div', 'pot-slot', '◇ —'));
        cmpBox.appendChild(pot);
      }
      infoE.appendChild(cmpBox);

      splitE.appendChild(infoE);
      topCard.appendChild(splitE);
    }
  }

  // 4. FOE DETAIL CARD (Clean Matte Showcase — NO scrolling background!)
  function renderFoeDetail(foeDef) {
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(D.el('span', 'px-tag', foeDef.category === 'boss' ? 'ボス' : '一般敵'));
    l.appendChild(rarityBadge(foeDef.rarity));
    l.appendChild(elemTag(foeDef.element));
    l.appendChild(D.el('span', 'txt-title', foeDef.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'txt-sub', foeDef.race + '/' + foeDef.job));
    topHead.appendChild(head);

    var split = D.el('div', 'detail-split');
    var stCol = D.el('div', 'detail-stage-col');
    stCol.appendChild(createMatteStage(foeDef, 'idle', 132, 132));
    split.appendChild(stCol);

    var info = D.el('div', 'detail-info-col');
    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', '使用技（' + foeDef.skills.length + '種）'));
    foeDef.skills.forEach(function (s, i) {
      b1.appendChild(D.el('div', 'txt-mini', '技' + (i + 1) + ' ' + s.name + '（CT' + s.ct + '）：' + s.desc));
    });
    info.appendChild(b1);

    var b2 = D.el('div', 'px-box flex-1');
    b2.appendChild(D.el('div', 'box-ttl', 'アビリティ（' + foeDef.abilities.length + '種）'));
    if (foeDef.abilities.length) {
      foeDef.abilities.forEach(function (a) { b2.appendChild(D.el('div', 'txt-mini', a.name + '：' + a.desc)); });
    } else {
      b2.appendChild(D.el('div', 'txt-muted', '固有アビリティなし'));
    }
    b2.appendChild(D.el('div', 'txt-muted', foeDef.lore));
    info.appendChild(b2);

    split.appendChild(info);
    topCard.appendChild(split);
  }

  // 5. CLEAN EQUIP CARD (NO scrolling background!)
  function renderEquipCard(eqDef, titlePrefix, extraInfo) {
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(rarityBadge(eqDef.rarity));
    l.appendChild(D.el('span', 'px-tag', eqDef.system));
    l.appendChild(D.el('span', 'txt-title', (titlePrefix || '') + eqDef.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'px-tag', eqDef.slot));
    topHead.appendChild(head);

    var sm = SL.World.EQUIP_SETS[eqDef.setId];
    var grid = D.el('div', 'top-grid-2');

    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', '基礎能力 ＆ 潜在枠'));
    var statGrid = D.el('div', 'stat-grid-2');
    Object.keys(eqDef.stats).forEach(function (k) {
      var cell = D.el('div', 'stat-cell');
      cell.appendChild(D.el('span', 'stat-k', k));
      cell.appendChild(D.el('span', 'stat-v', '+' + F.full(eqDef.stats[k])));
      statGrid.appendChild(cell);
    });
    b1.appendChild(statGrid);
    var pot = D.el('div', 'pot-grid');
    for (var i = 0; i < 4; i++) pot.appendChild(D.el('div', 'pot-slot', '◇ —'));
    b1.appendChild(pot);
    grid.appendChild(b1);

    var b2 = D.el('div', 'px-box');
    b2.appendChild(D.el('div', 'box-ttl', 'セット：' + sm.name));
    b2.appendChild(D.el('div', 'txt-accent', '2部位：' + sm.b2.text));
    b2.appendChild(D.el('div', 'txt-gold', '4部位：' + sm.b4.text));
    if (extraInfo) b2.appendChild(D.el('div', 'txt-bright num-tab', extraInfo));
    grid.appendChild(b2);
    topCard.appendChild(grid);
  }

  // 6. INFO CARD (Clean by default; pass showCutscene=true for Summon / Arena Search / Awaken)
  function renderInfoCard(title, sub, sections, showCutscene) {
    setTopMode(showCutscene ? 'cutscene' : 'clean');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    head.appendChild(D.el('span', 'txt-title', title));
    if (sub) head.appendChild(D.el('span', 'px-tag is-ready num-tab', sub));
    topHead.appendChild(head);

    var stack = D.el('div', 'sk-stack flex-1');
    sections.forEach(function (sec) {
      var box = D.el('div', 'px-box');
      if (sec.title) box.appendChild(D.el('div', 'box-ttl', sec.title));
      box.appendChild(D.el('div', sec.cls || 'txt-mini', sec.body));
      stack.appendChild(box);
    });
    topCard.appendChild(stack);
  }

  // 7. RESULT TOP VIEW
  function renderResultTop(res) {
    setTopMode('result');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    head.appendChild(D.el('span', res.won ? 'txt-gold' : 'txt-bad', (res.won ? '勝利：' : '敗北：') + res.stage.name));
    head.appendChild(D.el('span', 'px-tag', res.repeatCount > 1 ? ('周回' + res.repeatCount + '戦目') : '戦闘終了'));
    topHead.appendChild(head);

    var grid = D.el('div', 'top-grid-2');
    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', '今回の成長結果'));
    if (res.growthLogs.length) {
      res.growthLogs.slice(0, 3).forEach(function (g) {
        b1.appendChild(D.el('div', 'txt-accent', g.name + '：' + g.gains.map(function (x) { return x.stat + '+' + x.val; }).join(' ')));
      });
    } else {
      b1.appendChild(D.el('div', 'txt-muted', res.won ? '今回ステータス上昇なし' : '敗北時は成長・獲得なし'));
    }
    if (res.rankUps.length) {
      var ru = res.rankUps[0];
      var more = res.rankUps.length > 1 ? (' 他' + (res.rankUps.length - 1) + '件') : '';
      b1.appendChild(D.el('div', 'txt-gold', '技RkUP：' + ru.heroName + ' ' + ru.skillName + '→' + ru.newRank + more));
    }
    grid.appendChild(b1);

    var b2 = D.el('div', 'px-box');
    b2.appendChild(D.el('div', 'box-ttl', '今回1戦の活躍（全' + res.contrib.length + '体）'));
    var maxDmg = Math.max(1, Math.max.apply(null, res.contrib.map(function (c) { return c.dmg; })));
    var listHost = res.contrib.length > 4 ? D.el('div', 'contrib-grid-2') : D.el('div', 'col-stack');
    res.contrib.forEach(function (c) {
      var r = D.el('div', 'contrib-row');
      var isMvp = res.won && res.mvpId === c.id;
      r.appendChild(D.el('span', 'cb-name', (isMvp ? '★' : '') + c.name));
      var bar = D.el('div', 'mini-bar cb-bar');
      var fill = D.el('div', 'mini-fill fill-dmg');
      fill.style.width = Math.round((c.dmg / maxDmg) * 100) + '%';
      bar.appendChild(fill);
      r.appendChild(bar);
      var numStr = res.contrib.length > 4
        ? F.compact(c.dmg)
        : (F.compact(c.dmg) + (c.heal > 0 ? '/癒' + F.compact(c.heal) : '') + (c.brk > 0 ? '/B' + c.brk : ''));
      r.appendChild(D.el('span', 'cb-num', numStr));
      listHost.appendChild(r);
    });
    b2.appendChild(listHost);
    if (!res.won && res.defeatTip) b2.appendChild(D.el('div', 'txt-gold', res.defeatTip));
    grid.appendChild(b2);
    topCard.appendChild(grid);
  }

  SL.UITop = {
    init: init,
    setTopMode: setTopMode,
    rarityBadge: rarityBadge,
    elemTag: elemTag,
    createMatteStage: createMatteStage,
    renderBattle: renderBattle,
    renderStage: renderStage,
    renderHeroDetail: renderHeroDetail,
    renderFoeDetail: renderFoeDetail,
    renderEquipCard: renderEquipCard,
    renderInfoCard: renderInfoCard,
    renderResultTop: renderResultTop
  };
})(window.SL = window.SL || {});
