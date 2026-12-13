(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  function rarityBadge(rar, fixedCol) {
    var meta = SL.DataCore.RARITY_META[rar] || SL.DataCore.RARITY_META.N;
    return D.el('span', 'px-tag ' + meta.cls + (fixedCol ? ' col-rar' : ''), rar);
  }

  function elemTag(elem, fixedCol) {
    var em = SL.DataCore.ELEMENT_META[elem] || SL.DataCore.ELEMENT_META['無'];
    var wrap = D.el('span', 'px-tag elem-' + em.id + (fixedCol ? ' col-elem' : ''));
    wrap.appendChild(D.icon(em.ico, 0, 'ico-sm'));
    wrap.appendChild(D.txt(elem));
    return wrap;
  }

  function kindTag(text, fixedCol) {
    return D.el('span', 'px-tag' + (fixedCol ? ' col-kind' : ''), text);
  }

  function buildPageBar(pageIdx, labels) {
    var total = labels.length;
    var idx = ((pageIdx || 0) % total + total) % total;
    var bar = D.el('div', 'page-pill-bar');
    var left = D.el('div', 'row-gap');
    left.appendChild(D.el('span', 'px-tag is-ready num-tab', (idx + 1) + '/' + total));
    left.appendChild(D.el('span', 'txt-gold', labels[idx]));
    bar.appendChild(left);

    var right = D.el('div', 'row-gap');
    right.appendChild(D.el('span', 'txt-muted', '同枠タップで切替'));
    var dots = D.el('span', 'page-dots');
    for (var i = 0; i < total; i++) {
      dots.appendChild(D.el('span', 'page-dot' + (i === idx ? ' is-on' : '')));
    }
    right.appendChild(dots);
    bar.appendChild(right);
    return bar;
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
    } else if (mode === 'stage') {
      topCanvasWrap.classList.add('cv-compact');
    } else if (mode === 'result') {
      topCanvasWrap.classList.add('cv-mid');
    } else {
      topZone.classList.add('is-clean');
      topCanvasWrap.classList.add('cv-hidden');
      SL.Renderer.setScene({ mode: 'none' });
    }
  }

  // 5-Currency Strip: Icon + Compact Number ONLY (ZERO 1-kanji labels like 貨/装/異/石/覚!)
  function buildCurrencyStrip() {
    var c = SL.State.get().currencies;
    var curBar = D.el('div', 'cur-strip');
    [
      [4, c.gold],
      [5, c.equipMedal],
      [6, c.riftMedal],
      [7, c.summonStone],
      [12, c.awakenCrystal]
    ].forEach(function (it) {
      var pill = D.el('div', 'cur-pill');
      pill.appendChild(D.icon(it[0], 3, 'ico-sm'));
      pill.appendChild(D.el('span', 'cur-val', F.compact(it[1])));
      curBar.appendChild(pill);
    });
    return curBar;
  }

  // Helper: Clean Dark Matte Pedestal Canvas matching 8-stat vertical height
  function createUnitSpriteBox(unitDef) {
    var box = D.el('div', 'stage-matte unit-sprite-box');
    var cv = D.el('canvas', 'detail-stage-canvas');
    cv.width = 112;
    cv.height = 112;
    box.appendChild(cv);
    SL.Renderer.mountShowcase(cv, unitDef, 'idle');
    return box;
  }

  // Helper: 8-Stat Grid (All 8 stats always shown; missing/0 equipment stats shown clearly as muted "—")
  function buildAll8StatsGrid(statsObj, baseStatsObj, isEquip) {
    var grid = D.el('div', isEquip ? 'stat-grid-4' : 'stat-grid-2');
    SL.DataCore.STAT_KEYS.forEach(function (k) {
      var val = statsObj && statsObj[k] !== undefined ? statsObj[k] : 0;
      var isZero = isEquip && (!val || val === 0);
      var cell = D.el('div', 'stat-cell' + (isZero ? ' is-zero' : ''));
      cell.appendChild(D.el('span', 'stat-k', k));
      if (isZero) {
        cell.appendChild(D.el('span', 'stat-v', '—'));
      } else {
        var vWrap = D.el('span', 'row-gap');
        var suf = (k === 'CRIT' || k === 'AVD') ? '%' : '';
        var txtVal = (isEquip ? '+' : '') + F.compact(val) + suf;
        vWrap.appendChild(D.el('span', 'stat-v', txtVal));
        if (baseStatsObj && baseStatsObj[k] !== undefined) {
          var diff = val - baseStatsObj[k];
          if (diff !== 0) {
            vWrap.appendChild(D.el('span', diff > 0 ? 'diff-up' : 'diff-dn', (diff > 0 ? '+' : '') + diff));
          }
        }
        cell.appendChild(vWrap);
      }
      grid.appendChild(cell);
    });
    return grid;
  }

  // 1. BATTLE TOP VIEW (100% Full-Bleed HiDPI Canvas inside Top 50%)
  function renderBattle() {
    setTopMode('battle');
    D.clear(topHead);
    D.clear(topCard);
  }

  // 2. INTEGRATED SORTIE / PREP TOP VIEW (Single-Column Full-Width 3-Page Tap-Cycle -> ZERO 2-line wrap mess!)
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
      if (curLabel) head.appendChild(D.el('span', 'px-tag is-ready', curLabel + (curVal !== '' && curVal !== undefined ? (' ' + (typeof curVal === 'number' ? F.compact(curVal) : curVal)) : '')));
      topHead.appendChild(head);
    }

    if (!stage) return;
    var st = SL.State.get();
    var gp = SL.State.calcGrowthPotential(partyIds, stage);
    var unlocked = SL.World.isStageUnlocked(stage, st.cleared);
    var myPow = SL.State.getPartyPower(partyIds);
    var recPow = stage.recPower || 0;
    var pDefs = (partyIds || []).map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var pSyn = SL.DataCore.evalSynergies(pDefs);
    var page = ((opts.page || 0) % 3 + 3) % 3;

    topCard.appendChild(buildPageBar(page, ['ステージ概要', '出現敵・WAVE', 'ドロップ・報酬']));

    var box = D.el('div', 'px-box flex-1');
    if (page === 0) {
      var r1 = D.el('div', 'row-between');
      r1.appendChild(D.el('span', 'txt-gold', stage.name));
      r1.appendChild(D.el('span', 'txt-sub', stage.recText || (stage.waves.length + 'WAVE')));
      box.appendChild(r1);

      if (!unlocked) {
        box.appendChild(D.el('div', 'txt-bad', '解放条件：' + SL.World.getStageUnlockText(stage)));
      }

      var r2 = D.el('div', 'row-between');
      r2.appendChild(D.el('span', 'txt-bright num-tab', '上限 HP' + F.compact(stage.capHP) + ' / 能力' + F.compact(stage.capStat)));
      var r2r = D.el('div', 'row-gap');
      r2r.appendChild(D.el('span', 'px-tag ' + gp.cls, '成長:' + gp.label));
      if (recPow > 0) {
        var pCls = myPow >= recPow * 1.15 ? 'txt-accent' : (myPow >= recPow * 0.85 ? 'txt-gold' : 'txt-bad');
        var pJudge = myPow >= recPow * 1.15 ? '余裕' : (myPow >= recPow * 0.85 ? '適正' : '強敵');
        r2r.appendChild(D.el('span', pCls + ' num-tab', '推奨' + F.compact(recPow) + '(' + pJudge + ')'));
      }
      r2.appendChild(r2r);
      box.appendChild(r2);

      var r3 = D.el('div', 'row-between');
      r3.appendChild(D.el('span', 'txt-sub num-tab', '自軍戦力 ' + F.full(myPow) + '（' + pDefs.length + '体）'));
      if (curLabel && opts.showCurrencies) {
        r3.appendChild(D.el('span', 'txt-gold num-tab', curLabel + ' ' + (typeof curVal === 'number' ? F.compact(curVal) : curVal)));
      }
      box.appendChild(r3);

      var r4 = D.el('div', 'row-between');
      var mTags = D.el('div', 'row-gap');
      pDefs.slice(0, 4).forEach(function (d) { mTags.appendChild(D.el('span', 'px-tag', d.name)); });
      if (pDefs.length > 4) mTags.appendChild(D.el('span', 'px-tag', '+' + (pDefs.length - 4)));
      r4.appendChild(mTags);
      if (pSyn.active.length) {
        r4.appendChild(D.el('span', 'txt-accent', 'シナジー' + pSyn.active.length + '件'));
      }
      box.appendChild(r4);
    } else if (page === 1) {
      // Unique enemies & bosses across all WAVEs
      var seenIds = {};
      var foes = [];
      (stage.waves || []).forEach(function (w) {
        if (w.isArenaWave && stage.arenaMembers) {
          stage.arenaMembers.forEach(function (am) {
            var hd = SL.Units.HERO_BY_ID[am.heroId];
            if (hd && !seenIds[hd.id]) { seenIds[hd.id] = 1; foes.push(hd); }
          });
        } else {
          (w.foes || []).forEach(function (fid) {
            var fd = SL.Units.BOSS_BY_ID[fid] || SL.Units.ENEMY_BY_ID[fid];
            if (fd && !seenIds[fd.id]) { seenIds[fd.id] = 1; foes.push(fd); }
          });
        }
      });
      foes.sort(function (a, b) {
        if (a.category === 'boss' && b.category !== 'boss') return -1;
        if (b.category === 'boss' && a.category !== 'boss') return 1;
        return 0;
      });

      var fHead = D.el('div', 'row-between');
      fHead.appendChild(D.el('span', 'txt-gold', '全' + stage.waves.length + 'WAVE・出現敵一覧'));
      fHead.appendChild(D.el('span', 'txt-sub', stage.recText || ''));
      box.appendChild(fHead);

      var fGrid = D.el('div', 'grid-2-gap');
      foes.slice(0, 6).forEach(function (fd) {
        var item = D.el('div', 'row-gap');
        if (fd.category === 'boss') item.appendChild(D.el('span', 'px-tag is-ready', 'BOSS'));
        item.appendChild(elemTag(fd.element));
        item.appendChild(D.el('span', 'txt-bright', fd.name));
        fGrid.appendChild(item);
      });
      box.appendChild(fGrid);
    } else {
      // Drop Equipment Set (2pc/4pc formatted!) + Currency drops
      if (stage.dropSetId && SL.World.EQUIP_SETS[stage.dropSetId]) {
        var sm = SL.World.EQUIP_SETS[stage.dropSetId];
        var rarTxt = stage.dropRars ? stage.dropRars.join(' / ') : '';
        var card = D.el('div', 'info-item-card is-gold');
        var ch = D.el('div', 'info-item-head');
        ch.appendChild(D.el('span', 'txt-gold', 'ドロップ装備：' + sm.name));
        if (rarTxt) ch.appendChild(D.el('span', 'px-tag', rarTxt));
        card.appendChild(ch);
        card.appendChild(D.el('div', 'txt-accent', '2部位：' + sm.b2.text));
        card.appendChild(D.el('div', 'txt-gold', '4部位：' + sm.b4.text));
        box.appendChild(card);
      } else {
        box.appendChild(D.el('div', 'txt-sub', '装備ドロップなし（専用メダル・書を獲得）'));
      }

      var curRow = D.el('div', 'tag-wrap');
      if (stage.goldMin) curRow.appendChild(D.curSpan(4, F.compact(stage.goldMin) + '〜', 'txt-gold'));
      if (stage.riftMedal) curRow.appendChild(D.el('span', 'px-tag', '異界メダル +' + stage.riftMedal));
      if (stage.evCurrencyName) curRow.appendChild(D.el('span', 'px-tag', stage.evCurrencyName));
      if (stage.raidCrest) curRow.appendChild(D.el('span', 'px-tag', 'レイド勲章 +' + stage.raidCrest));
      if (stage.wbCore) curRow.appendChild(D.el('span', 'px-tag', '星界核 +' + stage.wbCore));
      if (stage.tomeKey) curRow.appendChild(D.el('span', 'px-tag is-ready', '鍛錬の書'));
      if (stage.arenaCoin) curRow.appendChild(D.el('span', 'px-tag is-ready', '闘技場メダル +' + stage.arenaCoin));
      if (stage.awakenDrop) curRow.appendChild(D.curSpan(12, '+' + stage.awakenDrop, 'txt-gold'));
      if (stage.stoneChance) curRow.appendChild(D.curSpan(7, '1〜3', 'txt-accent'));
      box.appendChild(curRow);
    }
    topCard.appendChild(box);
  }

  // 3. HERO DETAIL CARD (Sprite strictly matches 8-Stat height + Full-width structured cycle cards + Independent Lore!)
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
    var baseBd = opts.compareDef ? SL.State.computeUnitBuild(heroId, { arenaMember: opts.arenaMember }) : null;
    var pages = opts.codexMode ? ['abilities', 'skills', 'lore'] : ['abilities', 'skills', 'equips', 'lore'];
    var pageLabels = opts.codexMode ? ['アビリティ', '技3種', 'プロフィール'] : ['アビリティ', '技3種', '装備・セット', 'プロフィール'];
    var pageIdx = 0;
    if (typeof opts.page === 'number') pageIdx = ((opts.page % pages.length) + pages.length) % pages.length;
    else if (typeof opts.page === 'string') {
      var found = pages.indexOf(opts.page);
      pageIdx = found >= 0 ? found : (opts.page === 'stats' ? 0 : 0);
    }
    var curPage = pages[pageIdx];
    var st = SL.State.get();
    var owned = !!st.heroes[heroId];

    // Header Row
    var head = D.el('div', 'top-title-row');
    var left = D.el('div', 'row-gap');
    if (opts.peekLabel) left.appendChild(D.el('span', 'px-tag is-ready', opts.peekLabel));
    left.appendChild(rarityBadge(bd.def.rarity));
    left.appendChild(elemTag(bd.def.element));
    left.appendChild(D.el('span', 'txt-title', bd.def.name));
    if (owned || opts.arenaMember) left.appendChild(D.el('span', 'txt-gold', '★'.repeat(bd.hState.awaken)));
    head.appendChild(left);
    head.appendChild(D.el('span', 'txt-sub num-tab', bd.def.race + '/' + bd.def.job + ' 戦力' + F.compact(bd.power)));
    topHead.appendChild(head);

    // Upper Band: Left Sprite Pedestal == EXACT vertical height of Right 8-Stat Box! (Only shown on non-skills pages so skills get generous breathing room, or always shown on abilities/equips/lore!)
    if (curPage !== 'skills') {
      var topBand = D.el('div', 'unit-top-band');
      topBand.appendChild(createUnitSpriteBox(bd.def));
      var statBox = D.el('div', 'px-box unit-stat-box');
      statBox.appendChild(buildAll8StatsGrid(bd.stats, baseBd ? baseBd.stats : null, false));
      topBand.appendChild(statBox);
      topCard.appendChild(topBand);
    }

    if (!opts.hidePageBar) {
      topCard.appendChild(buildPageBar(pageIdx, pageLabels));
    }

    var body = D.el('div', 'info-card-stack');
    if (curPage === 'abilities') {
      bd.def.abilities.forEach(function (a, i) {
        var req = i === 0 ? 1 : i === 1 ? 3 : 5;
        var open = opts.codexMode ? true : (bd.hState.awaken >= req);
        var card = D.el('div', 'info-item-card' + (open ? ' is-gold' : ' is-locked'));
        var h = D.el('div', 'info-item-head');
        var hl = D.el('div', 'row-gap');
        hl.appendChild(D.el('span', 'px-tag' + (open ? ' is-ready' : ''), '☆' + req));
        hl.appendChild(D.el('span', 'txt-bright', a.name));
        h.appendChild(hl);
        if (!opts.codexMode) h.appendChild(D.el('span', open ? 'txt-accent' : 'txt-muted', open ? '発動中' : '未解放'));
        card.appendChild(h);
        card.appendChild(D.el('div', 'info-item-desc', a.desc));
        body.appendChild(card);
      });
    } else if (curPage === 'skills') {
      bd.def.skills.forEach(function (s, i) {
        var card = D.el('div', 'info-item-card is-gold');
        var h = D.el('div', 'info-item-head');
        var hl = D.el('div', 'row-gap');
        hl.appendChild(D.el('span', 'px-tag is-ready', '技' + (i + 1)));
        hl.appendChild(D.el('span', 'txt-bright', s.name));
        h.appendChild(hl);
        var rk = bd.hState.skillRanks ? (bd.hState.skillRanks[i] || 1) : 1;
        h.appendChild(D.el('span', 'txt-sub num-tab', 'Rk' + rk + ' / CT' + s.ct + (s.hits > 1 ? ' / ' + s.hits + '連' : '')));
        card.appendChild(h);
        card.appendChild(D.el('div', 'info-item-desc', s.desc));
        if (s.train) {
          var isT = !!(bd.hState.trained && bd.hState.trained[i]);
          card.appendChild(D.el('div', isT ? 'train-on' : 'train-off', (isT ? '★鍛錬効果：' : '鍛錬効果（未習得）：') + s.train.text));
        }
        body.appendChild(card);
      });
    } else if (curPage === 'equips') {
      var eqGrid = D.el('div', 'grid-2-gap');
      SL.DataCore.EQUIP_SLOTS.forEach(function (sl, idx) {
        var ed = bd.eqDefs[sl];
        var cell = D.el('div', 'info-item-card');
        var r = D.el('div', 'eq-mini-row');
        r.appendChild(D.icon(idx, 3, 'ico-sm'));
        r.appendChild(D.el('span', ed ? 'txt-bright' : 'txt-muted', ed ? ('[' + ed.rarity + '] ' + ed.name) : (sl + '：未装備')));
        cell.appendChild(r);
        eqGrid.appendChild(cell);
      });
      body.appendChild(eqGrid);

      if (opts.compareDef) {
        var cSet = SL.World.EQUIP_SETS[opts.compareDef.setId];
        var cCard = D.el('div', 'info-item-card is-accent');
        var ch = D.el('div', 'info-item-head');
        ch.appendChild(D.el('span', 'txt-gold', '比較：' + opts.compareDef.name));
        ch.appendChild(D.el('span', 'px-tag', cSet.name));
        cCard.appendChild(ch);
        cCard.appendChild(D.el('div', 'txt-accent', '2部位：' + cSet.b2.text));
        cCard.appendChild(D.el('div', 'txt-gold', '4部位：' + cSet.b4.text));
        body.appendChild(cCard);
      } else if (bd.activeSets.length) {
        bd.activeSets.slice(0, 2).forEach(function (as) {
          var sCard = D.el('div', 'info-item-card is-accent');
          var sh = D.el('div', 'info-item-head');
          sh.appendChild(D.el('span', 'txt-gold', as.name));
          sh.appendChild(D.el('span', 'px-tag is-clear', as.tier));
          sCard.appendChild(sh);
          sCard.appendChild(D.el('div', 'info-item-desc', as.text));
          body.appendChild(sCard);
        });
      } else {
        body.appendChild(D.el('div', 'info-item-card txt-muted', '同系統の装備を2部位・4部位揃えるとセット効果が発動'));
      }
    } else {
      // Independent Profile / Lore Box!
      var lCard = D.el('div', 'lore-card', bd.def.lore || '記録なし');
      body.appendChild(lCard);
      var metaCard = D.el('div', 'info-item-card');
      metaCard.appendChild(D.el('div', 'row-between', ''));
      var mRow = metaCard.firstChild;
      mRow.appendChild(D.el('span', 'txt-sub', '種族：' + bd.def.race + '　クラス：' + bd.def.job));
      mRow.appendChild(D.el('span', 'txt-gold num-tab', '総合戦力 ' + F.full(bd.power)));
      if (owned) {
        var g = bd.hState.grow;
        metaCard.appendChild(D.el('div', 'txt-accent num-tab',
          '成長累計：HP+' + g.HP + ' ATK+' + g.ATK + ' DEF+' + g.DEF + ' INT+' + g.INT + ' RES+' + g.RES + ' SPD+' + g.SPD));
      }
      body.appendChild(metaCard);
    }
    topCard.appendChild(body);
  }

  // 4. FOE DETAIL CARD (Now shows ALL 8 Base Stats + BREAK + Sprite matches 8-Stat vertical height + 3-Page Tap Cycle!)
  function renderFoeDetail(foeDef, opts) {
    opts = opts || {};
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var st = SL.State.get();
    var seen = !!st.seenFoes[foeDef.id];
    var page = ((opts.page || 0) % 3 + 3) % 3;

    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(kindTag(foeDef.category === 'boss' ? 'ボス' : '一般'));
    l.appendChild(rarityBadge(foeDef.rarity));
    l.appendChild(elemTag(foeDef.element));
    l.appendChild(D.el('span', 'txt-title', foeDef.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'px-tag is-ready num-tab', 'BREAK ' + (foeDef.breakMax || 4)));
    topHead.appendChild(head);

    if (page !== 1) {
      var topBand = D.el('div', 'unit-top-band');
      topBand.appendChild(createUnitSpriteBox(foeDef));
      var statBox = D.el('div', 'px-box unit-stat-box');
      statBox.appendChild(buildAll8StatsGrid(foeDef.base, null, false));
      topBand.appendChild(statBox);
      topCard.appendChild(topBand);
    }

    topCard.appendChild(buildPageBar(page, ['アビリティ', '使用技', 'プロフィール']));

    var body = D.el('div', 'info-card-stack');
    if (page === 0) {
      if (foeDef.abilities && foeDef.abilities.length) {
        foeDef.abilities.forEach(function (a) {
          var card = D.el('div', 'info-item-card is-gold');
          var h = D.el('div', 'info-item-head');
          h.appendChild(D.el('span', 'txt-bright', a.name));
          h.appendChild(D.el('span', 'px-tag', '固有'));
          card.appendChild(h);
          card.appendChild(D.el('div', 'info-item-desc', a.desc));
          body.appendChild(card);
        });
      } else {
        body.appendChild(D.el('div', 'info-item-card txt-muted', '固有アビリティなし（基礎能力と使用技で行動）'));
      }
    } else if (page === 1) {
      foeDef.skills.forEach(function (s, i) {
        var card = D.el('div', 'info-item-card is-gold');
        var h = D.el('div', 'info-item-head');
        var hl = D.el('div', 'row-gap');
        hl.appendChild(D.el('span', 'px-tag is-ready', '技' + (i + 1)));
        hl.appendChild(D.el('span', 'txt-bright', s.name));
        h.appendChild(hl);
        h.appendChild(D.el('span', 'txt-sub num-tab', 'CT' + s.ct + (s.hits > 1 ? ' / ' + s.hits + '連' : '')));
        card.appendChild(h);
        card.appendChild(D.el('div', 'info-item-desc', s.desc));
        body.appendChild(card);
      });
    } else {
      body.appendChild(D.el('div', 'lore-card', foeDef.lore || '記録なし'));
      var mCard = D.el('div', 'info-item-card');
      var mRow = D.el('div', 'row-between');
      mRow.appendChild(D.el('span', 'txt-sub', '種族：' + foeDef.race + '　クラス：' + foeDef.job));
      mRow.appendChild(D.el('span', seen ? 'txt-accent' : 'txt-muted', seen ? '遭遇済' : '未遭遇'));
      mCard.appendChild(mRow);
      body.appendChild(mCard);
    }
    topCard.appendChild(body);
  }

  // 5. NEW PARTY DETAIL VIEW (Dedicated Top Half for Formation Tab — moves Synergy cleanly out of bottom pane!)
  function renderPartyDetail(partyIds, opts) {
    opts = opts || {};
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var pDefs = (partyIds || []).map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var syn = SL.DataCore.evalSynergies(pDefs);
    var myPow = SL.State.getPartyPower(partyIds);
    var page = ((opts.page || 0) % 3 + 3) % 3;

    var head = D.el('div', 'top-title-row');
    var hl = D.el('div', 'row-gap');
    hl.appendChild(D.el('span', 'px-tag is-ready', opts.presetLabel || '編成'));
    hl.appendChild(D.el('span', 'txt-title', 'パーティー詳細（' + pDefs.length + '体）'));
    head.appendChild(hl);
    head.appendChild(D.el('span', 'txt-gold num-tab', '総戦力 ' + F.full(myPow)));
    topHead.appendChild(head);

    topCard.appendChild(buildPageBar(page, ['発動シナジー (' + syn.active.length + ')', 'メンバー戦力', '属性・構成バランス']));

    var body = D.el('div', 'info-card-stack');
    if (page === 0) {
      if (syn.active.length) {
        syn.active.slice(0, 3).forEach(function (s) {
          var card = D.el('div', 'info-item-card is-accent');
          var sh = D.el('div', 'info-item-head');
          var sl = D.el('div', 'row-gap');
          sl.appendChild(D.el('span', 'px-tag is-clear', s.axis));
          sl.appendChild(D.el('span', 'txt-bright', s.name));
          sh.appendChild(sl);
          sh.appendChild(D.el('span', 'txt-sub', s.condText));
          card.appendChild(sh);
          card.appendChild(D.el('div', 'info-item-desc', s.desc));
          body.appendChild(card);
        });
        if (syn.active.length > 3) {
          body.appendChild(D.el('div', 'txt-accent', '他 ' + (syn.active.length - 3) + '件発動中：' + syn.active.slice(3).map(function (s) { return s.name; }).join(' / ')));
        }
      } else {
        body.appendChild(D.el('div', 'info-item-card txt-muted', '現在発動中のシナジーはありません（属性・種族・クラスを揃えると強化）'));
      }
      if (syn.near.length) {
        var n1 = syn.near[0];
        var nCard = D.el('div', 'info-item-card is-gold');
        var nh = D.el('div', 'info-item-head');
        nh.appendChild(D.el('span', 'txt-gold', 'あと1人で発動：' + n1.syn.name));
        nh.appendChild(D.el('span', 'px-tag is-ready', n1.hint));
        nCard.appendChild(nh);
        nCard.appendChild(D.el('div', 'txt-sub', n1.syn.desc));
        body.appendChild(nCard);
      }
    } else if (page === 1) {
      var mGrid = D.el('div', 'grid-2-gap');
      pDefs.forEach(function (d) {
        var bd = SL.State.computeUnitBuild(d.id, { synergyTotals: syn.totals });
        var card = D.el('div', 'info-item-card');
        var r1 = D.el('div', 'row-between');
        var rl = D.el('div', 'row-gap');
        rl.appendChild(rarityBadge(d.rarity));
        rl.appendChild(D.el('span', 'txt-bright', d.name));
        r1.appendChild(rl);
        r1.appendChild(D.el('span', 'txt-gold num-tab', F.compact(bd.power)));
        card.appendChild(r1);
        card.appendChild(D.el('div', 'txt-sub', d.element + ' / ' + d.race + ' / ' + d.job + ' ☆' + bd.hState.awaken));
        mGrid.appendChild(card);
      });
      body.appendChild(mGrid);
    } else {
      // Element / Race / Class distribution
      var eCnt = {}, rCnt = {}, jCnt = {};
      pDefs.forEach(function (d) {
        eCnt[d.element] = (eCnt[d.element] || 0) + 1;
        rCnt[d.race] = (rCnt[d.race] || 0) + 1;
        jCnt[d.job] = (jCnt[d.job] || 0) + 1;
      });
      var b1 = D.el('div', 'info-item-card is-gold');
      b1.appendChild(D.el('div', 'txt-gold', '属性構成'));
      var eWrap = D.el('div', 'tag-wrap');
      SL.DataCore.ELEMENTS.forEach(function (el) {
        if (eCnt[el]) {
          var t = elemTag(el);
          t.appendChild(D.txt('×' + eCnt[el]));
          eWrap.appendChild(t);
        }
      });
      b1.appendChild(eWrap);
      body.appendChild(b1);

      var b2 = D.el('div', 'info-item-card');
      b2.appendChild(D.el('div', 'txt-sub', '種族：' + Object.keys(rCnt).map(function (k) { return k + '×' + rCnt[k]; }).join(' / ')));
      b2.appendChild(D.el('div', 'txt-sub', 'クラス：' + Object.keys(jCnt).map(function (k) { return k + '×' + jCnt[k]; }).join(' / ')));
      body.appendChild(b2);

      var b3 = D.el('div', 'info-item-card is-accent');
      var tot = syn.totals;
      var parts = [];
      if (tot.hpPct) parts.push('HP+' + tot.hpPct + '%');
      if (tot.atkPct) parts.push('ATK+' + tot.atkPct + '%');
      if (tot.defPct) parts.push('DEF+' + tot.defPct + '%');
      if (tot.intPct) parts.push('INT+' + tot.intPct + '%');
      if (tot.resPct) parts.push('RES+' + tot.resPct + '%');
      if (tot.spdPct) parts.push('SPD+' + tot.spdPct + '%');
      if (tot.critAdd) parts.push('CRIT+' + tot.critAdd + '%');
      if (tot.breakPct) parts.push('BREAK+' + tot.breakPct + '%');
      b3.appendChild(D.el('div', 'txt-accent', 'シナジー合計補正'));
      b3.appendChild(D.el('div', 'txt-mini num-tab', parts.length ? parts.join(' / ') : '補正なし'));
      body.appendChild(b3);
    }
    topCard.appendChild(body);
  }

  // 6A. OWNED / EXCHANGE EQUIPMENT CARD (ALL 8 Stats always shown, non-raised stats as "—", structured set card!)
  function renderEquipCard(eqDef, titlePrefix, extraInfo, opts) {
    opts = opts || {};
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(rarityBadge(eqDef.rarity));
    l.appendChild(D.el('span', 'px-tag', eqDef.system.replace('装備', '')));
    l.appendChild(D.el('span', 'txt-title', (titlePrefix || '') + eqDef.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'px-tag is-ready', eqDef.slot));
    topHead.appendChild(head);

    var sm = SL.World.EQUIP_SETS[eqDef.setId];
    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', '基礎パラメータ（全8項目）'));
    b1.appendChild(buildAll8StatsGrid(eqDef.stats, null, true));
    topCard.appendChild(b1);

    var b2 = D.el('div', 'info-card-stack');
    var s2 = D.el('div', 'info-item-card is-accent');
    var s2h = D.el('div', 'info-item-head');
    s2h.appendChild(D.el('span', 'txt-bright', sm.name));
    s2h.appendChild(D.el('span', 'px-tag is-clear', '2部位'));
    s2.appendChild(s2h);
    s2.appendChild(D.el('div', 'info-item-desc', sm.b2.text));
    b2.appendChild(s2);

    var s4 = D.el('div', 'info-item-card is-gold');
    var s4h = D.el('div', 'info-item-head');
    s4h.appendChild(D.el('span', 'txt-bright', sm.name));
    s4h.appendChild(D.el('span', 'px-tag is-ready', '4部位'));
    s4.appendChild(s4h);
    s4.appendChild(D.el('div', 'info-item-desc', sm.b4.text));
    b2.appendChild(s4);

    if (extraInfo) {
      b2.appendChild(D.el('div', 'info-item-card txt-gold num-tab', extraInfo));
    }
    topCard.appendChild(b2);
  }

  // 6B. UNIFIED EQUIPMENT CODEX CARD (NO option sockets! Tap-cycle between Base+Set & Full N..MR 7-Rarity Table!)
  function renderEquipCodexCard(entry, opts) {
    opts = opts || {};
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var page = ((opts.page || 0) % 2 + 2) % 2;
    var sm = SL.World.EQUIP_SETS[entry.setId];

    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(D.el('span', 'px-tag', entry.system.replace('装備', '')));
    l.appendChild(D.el('span', 'txt-title', entry.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'px-tag is-ready', entry.slot));
    topHead.appendChild(head);

    topCard.appendChild(buildPageBar(page, ['基礎能力・セット効果', 'N〜MR レアリティ比較']));

    if (page === 0) {
      var repRar = entry.rarity;
      var b1 = D.el('div', 'px-box');
      var ttl = D.el('div', 'box-ttl');
      ttl.appendChild(D.el('span', '', '代表値 [' + repRar + ']（全8パラメータ）'));
      ttl.appendChild(D.el('span', 'txt-sub', '入手：' + entry.sourceText));
      b1.appendChild(ttl);
      b1.appendChild(buildAll8StatsGrid(entry.statsByRarity[repRar], null, true));
      topCard.appendChild(b1);

      var b2 = D.el('div', 'info-card-stack');
      var s2 = D.el('div', 'info-item-card is-accent');
      var s2h = D.el('div', 'info-item-head');
      s2h.appendChild(D.el('span', 'txt-bright', sm.name));
      s2h.appendChild(D.el('span', 'px-tag is-clear', '2部位効果'));
      s2.appendChild(s2h);
      s2.appendChild(D.el('div', 'info-item-desc', sm.b2.text));
      b2.appendChild(s2);

      var s4 = D.el('div', 'info-item-card is-gold');
      var s4h = D.el('div', 'info-item-head');
      s4h.appendChild(D.el('span', 'txt-bright', sm.name));
      s4h.appendChild(D.el('span', 'px-tag is-ready', '4部位効果'));
      s4.appendChild(s4h);
      s4.appendChild(D.el('div', 'info-item-desc', sm.b4.text));
      b2.appendChild(s4);
      topCard.appendChild(b2);
    } else {
      var tbl = D.el('div', 'cmp-table flex-1');
      var hRow = D.el('div', 'cmp-row is-head');
      hRow.appendChild(D.el('span', '', 'レア'));
      SL.DataCore.STAT_KEYS.forEach(function (k) { hRow.appendChild(D.el('span', '', k === 'CRIT' ? 'CRT' : k)); });
      tbl.appendChild(hRow);

      SL.DataCore.RARITIES.forEach(function (rar) {
        var rStats = entry.statsByRarity[rar] || {};
        var row = D.el('div', 'cmp-row');
        row.appendChild(rarityBadge(rar, true));
        SL.DataCore.STAT_KEYS.forEach(function (k) {
          var v = rStats[k] || 0;
          row.appendChild(D.el('span', v > 0 ? 'cmp-cell-val' : 'cmp-cell-zero', v > 0 ? String(v) : '—'));
        });
        tbl.appendChild(row);
      });
      topCard.appendChild(tbl);
    }
  }

  // 7. STRUCTURED STATUS AILMENT CODEX CARD (Clear multi-card layout!)
  function renderStatusDetail(stObj) {
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(D.icon(stObj.ico, 2, 'ico-md'));
    l.appendChild(D.el('span', 'txt-title', stObj.name));
    l.appendChild(D.el('span', 'px-tag is-ready', stObj.category));
    head.appendChild(l);
    head.appendChild(D.el('span', 'px-tag num-tab', '基本持続 ' + stObj.dur + '行動'));
    topHead.appendChild(head);

    var stack = D.el('div', 'info-card-stack');
    var c1 = D.el('div', 'info-item-card is-gold');
    c1.appendChild(D.el('div', 'txt-gold', '基本効果'));
    c1.appendChild(D.el('div', 'info-item-desc', stObj.desc));
    stack.appendChild(c1);

    var c2 = D.el('div', 'info-item-card is-accent');
    c2.appendChild(D.el('div', 'txt-accent', '連携・解除ギミック'));
    c2.appendChild(D.el('div', 'info-item-desc', stObj.gimmick));
    stack.appendChild(c2);

    var c3 = D.el('div', 'info-item-card');
    c3.appendChild(D.el('div', 'txt-sub', '実戦のコツ'));
    c3.appendChild(D.el('div', 'info-item-desc', stObj.tip));
    stack.appendChild(c3);

    topCard.appendChild(stack);
  }

  // 8. INFO CARD (Clean by default; pass showCutscene=true for Summon / Arena Search / Awaken / Train)
  function renderInfoCard(title, sub, sections, showCutscene) {
    setTopMode(showCutscene ? 'cutscene' : 'clean');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    head.appendChild(D.el('span', 'txt-title', title));
    if (sub) head.appendChild(D.el('span', 'px-tag is-ready num-tab', sub));
    topHead.appendChild(head);

    var stack = D.el('div', 'info-card-stack');
    sections.forEach(function (sec) {
      var card = D.el('div', 'info-item-card' + (sec.accent ? ' is-' + sec.accent : ''));
      if (sec.title) card.appendChild(D.el('div', 'txt-gold', sec.title));
      card.appendChild(D.el('div', sec.cls || 'info-item-desc', sec.body));
      stack.appendChild(card);
    });
    topCard.appendChild(stack);
  }

  // 9. EVOLVED VISUAL HELP CARD (Icons & Diagrams in Top Half — ZERO meta words!)
  function renderHelpVisual(topicId, pageIdx) {
    setTopMode('clean');
    D.clear(topHead);
    D.clear(topCard);

    var page = ((pageIdx || 0) % 2 + 2) % 2;
    var head = D.el('div', 'top-title-row');
    var body = D.el('div', 'info-card-stack');

    if (topicId === 'elem') {
      head.appendChild(D.el('span', 'txt-title', '属性相性とダメージ倍率'));
      head.appendChild(D.el('span', 'px-tag is-ready', '6属性'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['三すくみ＆光闇図解', '編成・弱点のコツ']));

      if (page === 0) {
        var diag = D.el('div', 'help-diagram');
        diag.appendChild(D.el('div', 'txt-gold', '基本三すくみ（有利 1.35倍 / 不利 0.78倍）'));
        var r1 = D.el('div', 'elem-cycle-row');
        r1.appendChild(elemTag('炎')); r1.appendChild(D.el('span', 'txt-accent', '▶ 強 ▶'));
        r1.appendChild(elemTag('風')); r1.appendChild(D.el('span', 'txt-accent', '▶ 強 ▶'));
        r1.appendChild(elemTag('水')); r1.appendChild(D.el('span', 'txt-accent', '▶ 強 ▶'));
        r1.appendChild(elemTag('炎'));
        diag.appendChild(r1);
        var r2 = D.el('div', 'elem-cycle-row');
        r2.appendChild(elemTag('光')); r2.appendChild(D.el('span', 'txt-gold', '◀ 相互1.30倍 ▶'));
        r2.appendChild(elemTag('闇')); r2.appendChild(D.el('span', 'txt-sub', '｜'));
        r2.appendChild(elemTag('無')); r2.appendChild(D.el('span', 'txt-sub', '全等倍 1.00倍'));
        diag.appendChild(r2);
        body.appendChild(diag);
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '弱点属性の攻撃はダメージ1.35倍（光闇1.30倍）に加え、敵のBREAK耐久を大幅に削れる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '同属性を2体・4体揃えると属性シナジーが発動。4属性バラバラでも「四色混成陣」が発動する。'));
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '無属性は弱点を突かれない安定枠。「無垢の鋼」でHPとBREAK削りを底上げできる。'));
      }
    } else if (topicId === 'battle') {
      head.appendChild(D.el('span', 'txt-title', '戦闘システムとBREAK'));
      head.appendChild(D.el('span', 'px-tag is-ready', 'フルオート'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['BREAK 3ステップ図解', '行動順と技3警戒']));
      if (page === 0) {
        var grid = D.el('div', 'help-step-grid');
        [
          ['1. 削る', '弱点属性や多段連撃で敵の黄ゲージを削る'],
          ['2. 破砕', '0になるとBREAK！ATB後退＆2行動停止'],
          ['3. 追撃', '被ダメ1.5倍中、味方が自動で技3を集中投入']
        ].forEach(function (stItem) {
          var sb = D.el('div', 'help-step-box');
          sb.appendChild(D.el('div', 'txt-gold', stItem[0]));
          sb.appendChild(D.el('div', 'txt-sub', stItem[1]));
          grid.appendChild(sb);
        });
        body.appendChild(grid);
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '戦闘中の一時停止で、味方・敵の状態アイコンをタップしてバフ％や残りターンを落ち着いて確認できる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '戦場上部の行動順で赤金枠「3」が付いた敵は次の行動で大技（技3）を放つ合図。'));
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '味方カード下部の3つの四角ランプは技1・技2・技3の準備完了状態を示す。'));
      }
    } else if (topicId === 'status') {
      head.appendChild(D.el('span', 'txt-title', 'バフ・デバフ・10状態異常'));
      head.appendChild(D.el('span', 'px-tag is-ready', '重ね掛け'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['状態異常3分類', 'バフ重複ルール']));
      if (page === 0) {
        [
          ['継続ダメージ', '毒（HP7%固定）・火傷（炎＋被ダメ+12%）・出血（継続＋回復-35%）'],
          ['行動阻害', '凍結（炎で即解除追撃）・睡眠（被弾起床＋被ダメ+25%）・気絶（1行動停止）・麻痺（遅＆不発）'],
          ['弱体・誘導', '沈黙（技1のみ）・暗闇（命中-28%）・挑発（単体攻撃を集中）']
        ].forEach(function (g) {
          var c = D.el('div', 'info-item-card is-gold');
          c.appendChild(D.el('div', 'txt-gold', g[0]));
          c.appendChild(D.el('div', 'info-item-desc', g[1]));
          body.appendChild(c);
        });
      } else {
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '同種のバフ・デバフは最大3段階まで加算重複（例：ATK上昇は +15%→+30%→+45%）。'));
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '異種の効果（ATK上昇＋DEF低下＋火傷＋BREAK等）はすべて乗算で重なり大ダメージを生む。'));
      }
    } else if (topicId === 'grow') {
      head.appendChild(D.el('span', 'txt-title', '成長・覚醒・鍛錬の書'));
      head.appendChild(D.el('span', 'px-tag is-ready', '育成4軸'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['ランダム成長と上限', '覚醒☆5＆鍛錬の書']));
      if (page === 0) {
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '勝利時にステージ上限までHP(+1〜5)と各能力(+1)が確率で上昇。成長余地が「高・中」の戦場を周回しよう。'));
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '戦闘で使った技は勝利時に低確率で技ランク（最大99）が上がり威力が伸びる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '覚醒は全レア一律の結晶消費。☆3でアビリティ2、☆5でアビリティ3が解放される。'));
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '鍛錬場で得る4種の書（レア・属性・種族・職）を使うと、技1〜3へキャラ固有の追加効果を生やせる。'));
      }
    } else if (topicId === 'equip') {
      head.appendChild(D.el('span', 'txt-title', '装備・セット効果・売却'));
      head.appendChild(D.el('span', 'px-tag is-ready', '最大1,000'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['5系統＆セット効果', '自動売却と保護']));
      if (page === 0) {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '武器・主防具・副防具・装飾品の4部位。同セット2部位・4部位の装着で強力な専用効果が発動する。'));
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '通常ドロップはN〜LR。最上位MR「境界星皇装」はメイン周回の異界メダル交換で入手できる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '出撃準備画面の「自動売却」で指定レア以下を自動変換。装備画面の「絞り込み」からLR/MR自動保護も設定可能。'));
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '一括売却中は左端を縦になぞって連続マークできるほか、N〜UR以下ワンタップ選択も便利。'));
      }
    } else if (topicId === 'ctrl') {
      head.appendChild(D.el('span', 'txt-title', '便利な操作テクニック'));
      head.appendChild(D.el('span', 'px-tag is-ready', '片手完結'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['タップ切替＆スワイプ', '長押し＆スライド操作']));
      if (page === 0) {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '選択中の項目（キャラ・敵・装備・ステージ・パーティ枠）をもう一度タップするたび詳細表示が切り替わる。'));
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '編成プリセットや闘技場の3候補は左右スワイプで隣を見ながら滑らかに切り替えられる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '召喚のゲートレバーを下へ引っ張って召喚可能。キャラや装備を長押しすると一時的に技や能力を覗き見できる。'));
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '交換所の数量バーは横スライド＆長押し加速に対応。スクロールバーを掴むと現在位置ラベルが出る。'));
      }
    } else {
      head.appendChild(D.el('span', 'txt-title', '強敵攻略・周回のコツ'));
      head.appendChild(D.el('span', 'px-tag is-ready', 'ステップアップ'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['勝てない時のチェック', '段階解放マイルストーン']));
      if (page === 0) {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '①成長余地が高い前ステージを自動周回 → ②属性・種族シナジーを2つ以上発動 → ③覚醒☆3でアビ2解放 → ④装備4部位セット装着。'));
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '低レアキャラも成長上限・覚醒・鍛錬書・装備で高難度まで第一線で活躍できる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', 'メイン1-3クリア：鍛錬場・闘技場解放 ／ 1-10クリア：イベント・レイド解放 ／ 2-5クリア：ワールドボス（8人戦）解放。'));
      }
    }
    topCard.appendChild(body);
  }

  // 10. RESULT TOP VIEW (Refined Single-Battle & Multi-Run Repeat Summary!)
  function renderResultTop(res, opts) {
    opts = opts || {};
    setTopMode('result');
    D.clear(topHead);
    D.clear(topCard);

    var sum = res.repeatSummary;
    var showSum = !!(sum && opts.viewMode !== 'last');
    var head = D.el('div', 'top-title-row');
    if (showSum) {
      head.appendChild(D.el('span', 'txt-gold', '周回完了：' + res.stage.name));
      head.appendChild(D.el('span', 'px-tag is-ready num-tab', sum.wins + '勝 ' + (sum.losses > 0 ? (sum.losses + '敗 / ') : '') + '計' + sum.totalRuns + '戦'));
    } else {
      head.appendChild(D.el('span', res.won ? 'txt-gold' : 'txt-bad', (res.won ? '勝利：' : '敗北：') + res.stage.name));
      head.appendChild(D.el('span', 'px-tag num-tab', res.repeatCount > 1 ? ('最終' + res.repeatCount + '戦目') : '戦闘終了'));
    }
    topHead.appendChild(head);

    var grid = D.el('div', 'top-grid-2');
    var growLogs = showSum ? sum.growthLogs : res.growthLogs;
    var rankUps = showSum ? sum.rankUps : res.rankUps;
    var contrib = showSum ? sum.contrib : res.contrib;
    var mvpId = showSum ? sum.mvpId : res.mvpId;

    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', showSum ? '累計成長結果' : '今回の成長結果'));
    if (growLogs.length) {
      growLogs.slice(0, 4).forEach(function (g) {
        b1.appendChild(D.el('div', 'txt-accent num-tab', g.name + '：' + g.gains.map(function (x) { return x.stat + '+' + x.val; }).join(' ')));
      });
    } else {
      b1.appendChild(D.el('div', 'txt-muted', res.won || (sum && sum.wins > 0) ? '能力上昇なし' : '敗北時は成長なし'));
    }
    if (rankUps.length) {
      var ru = rankUps[0];
      var more = rankUps.length > 1 ? (' 他' + (rankUps.length - 1) + '件') : '';
      b1.appendChild(D.el('div', 'txt-gold', '技Rk：' + ru.heroName + ' ' + ru.skillName + '→' + ru.newRank + more));
    }
    grid.appendChild(b1);

    var b2 = D.el('div', 'px-box');
    b2.appendChild(D.el('div', 'box-ttl', (showSum ? '周回累計の活躍' : '今回の活躍') + '（' + contrib.length + '体）'));
    var maxDmg = Math.max(1, Math.max.apply(null, contrib.map(function (c) { return c.dmg; })));
    var listHost = contrib.length > 4 ? D.el('div', 'contrib-grid-2') : D.el('div', 'col-stack');
    contrib.forEach(function (c) {
      var r = D.el('div', 'contrib-row');
      var isMvp = (res.won || (sum && sum.wins > 0)) && mvpId === c.id;
      r.appendChild(D.el('span', 'cb-name', (isMvp ? '★' : '') + c.name));
      var bar = D.el('div', 'mini-bar cb-bar');
      var fill = D.el('div', 'mini-fill fill-dmg');
      fill.style.width = Math.round((c.dmg / maxDmg) * 100) + '%';
      bar.appendChild(fill);
      r.appendChild(bar);
      var numStr = contrib.length > 4
        ? F.compact(c.dmg)
        : (F.compact(c.dmg) + (c.heal > 0 ? '/癒' + F.compact(c.heal) : '') + (c.brk > 0 ? '/B' + c.brk : ''));
      r.appendChild(D.el('span', 'cb-num', numStr));
      listHost.appendChild(r);
    });
    b2.appendChild(listHost);
    if (!showSum && !res.won && res.defeatTip) b2.appendChild(D.el('div', 'txt-gold', res.defeatTip));
    grid.appendChild(b2);
    topCard.appendChild(grid);
  }

  SL.UITop = {
    init: init,
    setTopMode: setTopMode,
    rarityBadge: rarityBadge,
    elemTag: elemTag,
    kindTag: kindTag,
    renderBattle: renderBattle,
    renderStage: renderStage,
    renderHeroDetail: renderHeroDetail,
    renderFoeDetail: renderFoeDetail,
    renderPartyDetail: renderPartyDetail,
    renderEquipCard: renderEquipCard,
    renderEquipCodexCard: renderEquipCodexCard,
    renderStatusDetail: renderStatusDetail,
    renderInfoCard: renderInfoCard,
    renderHelpVisual: renderHelpVisual,
    renderResultTop: renderResultTop
  };
})(window.SL = window.SL || {});
