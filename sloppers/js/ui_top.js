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

  var prevCurrencies = null;
  var radarRaf = null;

  function buildPageBar(pageIdx, labels) {
    var total = labels.length;
    var idx = ((pageIdx || 0) % total + total) % total;
    var bar = D.el('div', 'page-pill-bar');
    var left = D.el('div', 'row-gap');
    left.appendChild(D.el('span', 'px-tag is-ready num-tab', (idx + 1) + '/' + total));
    left.appendChild(D.el('span', 'txt-gold', labels[idx]));
    bar.appendChild(left);

    var dots = D.el('span', 'page-dots');
    for (var i = 0; i < total; i++) {
      dots.appendChild(D.el('span', 'page-dot' + (i === idx ? ' is-on' : '')));
    }
    bar.appendChild(dots);
    return bar;
  }

  // Morphing 6-Axis Radar Chart on HiDPI Canvas (Thermal-friendly: animates 260ms then stops!)
  function mountRadarChart(canvasEl, valsObj, maxMap, accentCol, compareObj) {
    if (!canvasEl) return;
    if (radarRaf) { cancelAnimationFrame(radarRaf); radarRaf = null; }
    var dpr = 2;
    var W = canvasEl.width / dpr;
    var H = canvasEl.height / dpr;
    var c = canvasEl.getContext('2d');
    var keys = ['HP', 'ATK', 'DEF', 'INT', 'RES', 'SPD'];
    var cx = W * 0.5, cy = H * 0.52, R = Math.min(W, H) * 0.34;
    var ratios = keys.map(function (k) {
      var v = (valsObj && valsObj[k]) || 0;
      var m = (maxMap && maxMap[k]) || 100;
      return Math.max(0.14, Math.min(1, v / Math.max(1, m)));
    });
    var compRatios = compareObj ? keys.map(function (k) {
      var v = (compareObj && compareObj[k]) || 0;
      var m = (maxMap && maxMap[k]) || 100;
      return Math.max(0.14, Math.min(1, v / Math.max(1, m)));
    }) : null;
    var t0 = performance.now();
    var dur = 260;

    function drawFrame(now) {
      if (!document.body.contains(canvasEl)) { radarRaf = null; return; }
      var raw = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - raw, 3);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);

      // Concentric inlaid hex rings (33%, 66%, 100%)
      for (var lv = 1; lv <= 3; lv++) {
        var rLv = R * (lv / 3);
        c.beginPath();
        for (var i = 0; i < 6; i++) {
          var a = -Math.PI * 0.5 + (i * Math.PI) / 3;
          var x = cx + Math.cos(a) * rLv;
          var y = cy + Math.sin(a) * rLv;
          if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.closePath();
        c.strokeStyle = lv === 3 ? 'rgba(136, 168, 204, 0.52)' : 'rgba(92, 118, 150, 0.30)';
        c.lineWidth = lv === 3 ? 1.2 : 0.9;
        c.stroke();
      }
      // Spokes & crisp axis labels
      c.font = '700 8.5px -apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Segoe UI", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (var s = 0; s < 6; s++) {
        var sa = -Math.PI * 0.5 + (s * Math.PI) / 3;
        c.strokeStyle = 'rgba(104, 132, 166, 0.28)';
        c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(sa) * R, cy + Math.sin(sa) * R); c.stroke();
        c.fillStyle = '#a8bed6';
        c.fillText(keys[s], cx + Math.cos(sa) * (R + 12), cy + Math.sin(sa) * (R + 10));
      }

      // Optional comparison outline
      if (compRatios) {
        c.beginPath();
        for (var j = 0; j < 6; j++) {
          var aj = -Math.PI * 0.5 + (j * Math.PI) / 3;
          var rj = R * compRatios[j];
          var xj = cx + Math.cos(aj) * rj, yj = cy + Math.sin(aj) * rj;
          if (j === 0) c.moveTo(xj, yj); else c.lineTo(xj, yj);
        }
        c.closePath();
        c.strokeStyle = 'rgba(200, 214, 230, 0.45)';
        c.lineWidth = 1.2;
        c.stroke();
      }

      // Animated morphing polygon
      c.beginPath();
      for (var k = 0; k < 6; k++) {
        var ak = -Math.PI * 0.5 + (k * Math.PI) / 3;
        var rk = R * (0.1 + (ratios[k] - 0.1) * ease);
        var xk = cx + Math.cos(ak) * rk;
        var yk = cy + Math.sin(ak) * rk;
        if (k === 0) c.moveTo(xk, yk); else c.lineTo(xk, yk);
      }
      c.closePath();
      c.fillStyle = accentCol || 'rgba(72, 218, 178, 0.28)';
      c.fill();
      c.strokeStyle = '#68f2c8';
      c.lineWidth = 1.8;
      c.stroke();

      // Vertex pins
      for (var v = 0; v < 6; v++) {
        var av = -Math.PI * 0.5 + (v * Math.PI) / 3;
        var rv = R * (0.1 + (ratios[v] - 0.1) * ease);
        c.fillStyle = '#fff4c4';
        c.beginPath(); c.arc(cx + Math.cos(av) * rv, cy + Math.sin(av) * rv, 2.2, 0, Math.PI * 2); c.fill();
      }

      if (raw < 1) radarRaf = requestAnimationFrame(drawFrame);
      else radarRaf = null;
    }
    radarRaf = requestAnimationFrame(drawFrame);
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
    if (topCard) topCard.classList.remove('is-skills-view');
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

  // 5-Currency Strip: Icon + Compact Number ONLY + Smooth Roll-Up when value changes!
  function buildCurrencyStrip() {
    var c = SL.State.get().currencies;
    var curBar = D.el('div', 'cur-strip');
    var items = [
      ['gold', 4, c.gold],
      ['equipMedal', 5, c.equipMedal],
      ['riftMedal', 6, c.riftMedal],
      ['summonStone', 7, c.summonStone],
      ['awakenCrystal', 12, c.awakenCrystal]
    ];
    items.forEach(function (it) {
      var pill = D.el('div', 'cur-pill');
      pill.appendChild(D.icon(it[1], 3, 'ico-sm'));
      var valEl = D.el('span', 'cur-val', F.compact(it[2]));
      pill.appendChild(valEl);
      if (prevCurrencies && prevCurrencies[it[0]] !== undefined && prevCurrencies[it[0]] !== it[2]) {
        pill.classList.add('is-pulse');
        F.rollUp(valEl, prevCurrencies[it[0]], it[2], F.compact, 320);
      }
      curBar.appendChild(pill);
    });
    prevCurrencies = {
      gold: c.gold, equipMedal: c.equipMedal, riftMedal: c.riftMedal,
      summonStone: c.summonStone, awakenCrystal: c.awakenCrystal
    };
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

  // Helper: 8-Stat Grid (All 8 stats always shown; animated delta bar during equipment compare!)
  function buildAll8StatsGrid(statsObj, baseStatsObj, isEquip) {
    var grid = D.el('div', isEquip ? 'stat-grid-4' : 'stat-grid-2');
    SL.DataCore.STAT_KEYS.forEach(function (k) {
      var val = statsObj && statsObj[k] !== undefined ? statsObj[k] : 0;
      var isZero = isEquip && (!val || val === 0);
      var diff = (baseStatsObj && baseStatsObj[k] !== undefined) ? (val - baseStatsObj[k]) : 0;
      var cell = D.el('div', 'stat-cell' + (isZero ? ' is-zero' : '') + (diff > 0 ? ' has-up' : (diff < 0 ? ' has-dn' : '')));
      var topLine = D.el('div', 'stat-cell-row');
      topLine.appendChild(D.el('span', 'stat-k', k));
      if (isZero) {
        topLine.appendChild(D.el('span', 'stat-v', '—'));
      } else {
        var vWrap = D.el('span', 'row-gap');
        var suf = (k === 'CRIT' || k === 'AVD') ? '%' : '';
        var txtVal = (isEquip ? '+' : '') + F.compact(val) + suf;
        vWrap.appendChild(D.el('span', 'stat-v', txtVal));
        if (diff !== 0) {
          vWrap.appendChild(D.el('span', diff > 0 ? 'diff-up' : 'diff-dn', (diff > 0 ? '+' : '') + diff));
        }
        topLine.appendChild(vWrap);
      }
      cell.appendChild(topLine);
      if (diff !== 0) {
        var baseV = Math.max(1, Math.abs(baseStatsObj[k] || 1));
        var pct = Math.max(16, Math.min(100, Math.round((Math.abs(diff) / Math.max(baseV * 0.25, 1)) * 100)));
        var dTrack = D.el('div', 'stat-delta-track');
        var dFill = D.el('div', 'stat-delta-fill ' + (diff > 0 ? 'is-up' : 'is-dn'));
        dFill.style.width = '0%';
        dTrack.appendChild(dFill);
        cell.appendChild(dTrack);
        requestAnimationFrame(function () { dFill.style.width = pct + '%'; });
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

    var box = D.el('div', 'px-box flex-1 page-anim-body');
    if (page === 0) {
      var r1 = D.el('div', 'row-between');
      r1.appendChild(D.el('span', 'txt-gold', stage.name));
      r1.appendChild(D.el('span', 'txt-sub', stage.recText || (stage.waves.length + 'WAVE')));
      box.appendChild(r1);

      if (!unlocked) {
        box.appendChild(D.el('div', 'txt-bad', '解放条件：' + SL.World.getStageUnlockText(stage)));
      }

      var r2 = D.el('div', 'row-between');
      var hasGrowth = SL.World.isGrowthStage(stage);
      r2.appendChild(D.el('span', 'txt-bright num-tab', hasGrowth ? ('上限 HP' + F.compact(stage.capHP) + ' / 能力' + F.compact(stage.capStat)) : '上限 HP- / 能力-'));
      var r2r = D.el('div', 'row-gap');
      r2r.appendChild(D.el('span', 'px-tag ' + (hasGrowth ? gp.cls : 'gp-cap'), hasGrowth ? ('成長:' + gp.label) : '成長:-'));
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
    var pageLabels = opts.codexMode ? ['アビリティ', '技', 'プロフィール'] : ['アビリティ', '技', '装備・セット', 'プロフィール'];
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

    // Upper Band: Strictly IDENTICAL pixel size across ALL pages (Abilities, Skills, Equips, Profile)!
    if (curPage === 'skills') topCard.classList.add('is-skills-view');
    var topBand = D.el('div', 'unit-top-band');
    topBand.appendChild(createUnitSpriteBox(bd.def));
    var statBox = D.el('div', 'px-box unit-stat-box');
    statBox.appendChild(buildAll8StatsGrid(bd.stats, baseBd ? baseBd.stats : null, false));
    topBand.appendChild(statBox);
    topCard.appendChild(topBand);

    if (!opts.hidePageBar) {
      topCard.appendChild(buildPageBar(pageIdx, pageLabels));
    }

    var body = D.el('div', 'info-card-stack page-anim-body');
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
        h.appendChild(D.el('span', 'txt-sub num-tab', 'Rk' + rk + '/CT' + s.ct + (s.hits > 1 ? '/' + s.hits + '連' : '')));
        card.appendChild(h);
        card.appendChild(D.el('div', 'info-item-desc', s.desc));
        if (s.train) {
          var isT = !!(bd.hState.trained && bd.hState.trained[i]);
          card.appendChild(D.el('div', isT ? 'train-on' : 'train-off', (isT ? '★鍛錬：' : '鍛錬：') + s.train.text));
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
      // Independent Profile / Lore + Morphing 6-Axis Radar Chart!
      var profGrid = D.el('div', 'radar-split');
      var leftCol = D.el('div', 'col-stack flex-1');
      leftCol.appendChild(D.el('div', 'lore-card flex-1', bd.def.lore || '記録なし'));
      var metaCard = D.el('div', 'info-item-card');
      var mRow = D.el('div', 'row-between');
      mRow.appendChild(D.el('span', 'txt-sub', bd.def.race + '／' + bd.def.job));
      mRow.appendChild(D.el('span', 'txt-gold num-tab', '戦力 ' + F.full(bd.power)));
      metaCard.appendChild(mRow);
      leftCol.appendChild(metaCard);
      profGrid.appendChild(leftCol);

      var rWrap = D.el('div', 'px-box radar-box');
      var rCv = D.el('canvas', 'radar-canvas');
      rCv.width = 200;
      rCv.height = 176;
      rWrap.appendChild(rCv);
      profGrid.appendChild(rWrap);
      body.appendChild(profGrid);

      var maxRef = {
        HP: Math.max(240, Math.round(bd.stats.HP * 1.25)),
        ATK: Math.max(42, Math.round(Math.max(bd.stats.ATK, bd.stats.INT) * 1.25)),
        DEF: Math.max(42, Math.round(Math.max(bd.stats.DEF, bd.stats.RES) * 1.25)),
        INT: Math.max(42, Math.round(Math.max(bd.stats.ATK, bd.stats.INT) * 1.25)),
        RES: Math.max(42, Math.round(Math.max(bd.stats.DEF, bd.stats.RES) * 1.25)),
        SPD: Math.max(34, Math.round(bd.stats.SPD * 1.3))
      };
      mountRadarChart(rCv, bd.stats, maxRef, 'rgba(72, 218, 178, 0.28)', baseBd ? baseBd.stats : null);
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

    if (page === 1) topCard.classList.add('is-skills-view');
    var topBand = D.el('div', 'unit-top-band');
    topBand.appendChild(createUnitSpriteBox(foeDef));
    var statBox = D.el('div', 'px-box unit-stat-box');
    statBox.appendChild(buildAll8StatsGrid(foeDef.base, null, false));
    topBand.appendChild(statBox);
    topCard.appendChild(topBand);

    topCard.appendChild(buildPageBar(page, ['アビリティ', '技', 'プロフィール']));

    var body = D.el('div', 'info-card-stack page-anim-body');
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

    topCard.appendChild(buildPageBar(page, ['発動シナジー (' + syn.active.length + ')', 'メンバー戦力', '能力バランス・構成']));

    var body = D.el('div', 'info-card-stack page-anim-body');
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
      // Team 6-Axis Morphing Radar Chart + Element / Synergy Summary!
      var eCnt = {}, rCnt = {};
      var avg = { HP: 0, ATK: 0, DEF: 0, INT: 0, RES: 0, SPD: 0 };
      pDefs.forEach(function (d) {
        eCnt[d.element] = (eCnt[d.element] || 0) + 1;
        rCnt[d.race] = (rCnt[d.race] || 0) + 1;
        var bd = SL.State.computeUnitBuild(d.id, { synergyTotals: syn.totals });
        Object.keys(avg).forEach(function (k) { avg[k] += bd.stats[k] || 0; });
      });
      var nMem = Math.max(1, pDefs.length);
      Object.keys(avg).forEach(function (k) { avg[k] = Math.round(avg[k] / nMem); });

      var split = D.el('div', 'radar-split');
      var rBox = D.el('div', 'px-box radar-box is-party');
      var rCv = D.el('canvas', 'radar-canvas');
      rCv.width = 216;
      rCv.height = 192;
      rBox.appendChild(rCv);
      split.appendChild(rBox);

      var rightCol = D.el('div', 'col-stack flex-1');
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
      rightCol.appendChild(b1);

      var b2 = D.el('div', 'info-item-card');
      b2.appendChild(D.el('div', 'txt-sub', '種族：' + Object.keys(rCnt).map(function (k) { return k + '×' + rCnt[k]; }).join(' / ')));
      rightCol.appendChild(b2);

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
      b3.appendChild(D.el('div', 'txt-accent', 'シナジー補正'));
      b3.appendChild(D.el('div', 'txt-mini num-tab', parts.length ? parts.join(' / ') : '補正なし'));
      rightCol.appendChild(b3);
      split.appendChild(rightCol);
      body.appendChild(split);

      var peakOff = Math.max(40, avg.ATK, avg.INT);
      var peakDef = Math.max(40, avg.DEF, avg.RES);
      mountRadarChart(rCv, avg, {
        HP: Math.max(220, Math.round(avg.HP * 1.25)),
        ATK: Math.round(peakOff * 1.25),
        DEF: Math.round(peakDef * 1.25),
        INT: Math.round(peakOff * 1.25),
        RES: Math.round(peakDef * 1.25),
        SPD: Math.max(32, Math.round(avg.SPD * 1.28))
      }, 'rgba(240, 200, 88, 0.28)');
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
    b1.appendChild(D.el('div', 'box-ttl', '基礎能力'));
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
      var tl = D.el('div', 'row-gap');
      tl.appendChild(rarityBadge(repRar));
      tl.appendChild(D.el('span', '', '基礎能力'));
      ttl.appendChild(tl);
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
    var body = D.el('div', 'info-card-stack page-anim-body');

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
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', '戦闘中の一時停止中に味方・敵の状態印を選ぶと、バフ％や残りターンを落ち着いて確認できる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '戦場の行動順で大技予告「3」が付いた敵は、次の行動で強力な技3を放つ合図。'));
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '味方欄の3つの四角ランプは技1・技2・技3の準備完了状態を示す。'));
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
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', 'メイン・イベント勝利時にステージ上限までHP(+1〜5)と各能力(+1)が確率で上昇（闘技場・レイド・WB・鍛錬場では能力成長なし）。'));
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
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '出撃準備の「自動売却」で指定レア以下を自動変換。装備の「絞込」からLR/MR自動保護も設定できる。'));
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '装備行を右へ滑らせると保護切替、左へ滑らせると即装着・解除が可能。一括売では連続なぞり選択にも対応。'));
      }
    } else if (topicId === 'ctrl') {
      head.appendChild(D.el('span', 'txt-title', '便利な操作ガイド'));
      head.appendChild(D.el('span', 'px-tag is-ready', '快適操作'));
      topHead.appendChild(head);
      topCard.appendChild(buildPageBar(page, ['切替・ラジアル・スワイプ', '並べ替え・高速移動']));
      if (page === 0) {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '選択中の項目（キャラ・敵・装備・ステージ・編成・闘技場候補）をもう一度選ぶと詳細内容が順送りされる。'));
        body.appendChild(D.el('div', 'info-item-card is-accent info-item-desc', 'キャラ・装備・ステージを長押しすると指元に円形クイックメニューが開き、方向へ離すだけで即操作できる。'));
      } else {
        body.appendChild(D.el('div', 'info-item-card is-gold info-item-desc', '編成は左右スワイプでプリセット切替、スロット長押しドラッグで配置を入れ替え可能。覚醒は下へ引いて解放。'));
        body.appendChild(D.el('div', 'info-item-card info-item-desc', '装備一覧は左右スワイプで保護／即装着。長い一覧を下げると右下に「▲先頭」が出て一気に戻れる。'));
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

  // 10. RESULT TOP VIEW (NO 今回の活躍 / NO MVP! Parameter growths shown above sprites; Skill Rank Ups & detailed info in top card!)
  function renderResultTop(res, opts) {
    opts = opts || {};
    setTopMode('result');
    D.clear(topHead);
    D.clear(topCard);

    var sum = res.repeatSummary;
    var showSum = !!(sum && opts.viewMode !== 'last');
    var anyWin = !!(res.won || (sum && sum.wins > 0));
    var head = D.el('div', 'top-title-row');
    if (showSum) {
      head.appendChild(D.el('span', 'txt-gold', '周回完了：' + res.stage.name));
      head.appendChild(D.el('span', 'px-tag is-ready num-tab', sum.wins + '勝 ' + (sum.losses > 0 ? (sum.losses + '敗 / ') : '') + '計' + sum.totalRuns + '戦'));
    } else {
      head.appendChild(D.el('span', res.won ? 'txt-gold' : 'txt-bad', (res.won ? '勝利：' : '敗北：') + res.stage.name));
      head.appendChild(D.el('span', 'px-tag num-tab', res.repeatCount > 1 ? ('最終' + res.repeatCount + '戦目') : '戦闘終了'));
    }
    topHead.appendChild(head);

    var rankUps = showSum ? sum.rankUps : (res.rankUps || []);
    var unlockedList = showSum ? sum.newlyUnlocked : (res.newlyUnlocked || []);
    var growLogs = showSum ? sum.growthLogs : (res.growthLogs || []);

    // Skill Rank Ups brought cleanly into Top Half!
    var rkBox = D.el('div', 'px-box flex-1');
    var rkHead = D.el('div', 'box-ttl');
    rkHead.appendChild(D.el('span', '', showSum ? '累計 技ランク上昇' : '技ランク上昇'));
    if (SL.World.isGrowthStage(res.stage)) {
      var growCnt = growLogs.reduce(function (acc, g) { return acc + g.gains.length; }, 0);
      rkHead.appendChild(D.el('span', growCnt > 0 ? 'txt-accent num-tab' : 'txt-muted num-tab', growCnt > 0 ? ('能力成長 ' + growCnt + '件') : '能力成長なし'));
    } else {
      rkHead.appendChild(D.el('span', 'txt-muted', '能力成長：対象外'));
    }
    rkBox.appendChild(rkHead);

    if (rankUps.length) {
      var rkGrid = D.el('div', 'result-rk-grid');
      rankUps.slice(0, 6).forEach(function (ru) {
        var row = D.el('div', 'result-rk-row');
        row.appendChild(D.el('span', 'txt-bright', ru.heroName + '「' + ru.skillName + '」'));
        var rkStr = ru.oldRank ? ('Rk' + ru.oldRank + '→' + ru.newRank) : ('Rk' + ru.newRank);
        row.appendChild(D.el('span', 'txt-gold num-tab', rkStr));
        rkGrid.appendChild(row);
      });
      rkBox.appendChild(rkGrid);
      if (rankUps.length > 6) {
        rkBox.appendChild(D.el('div', 'txt-sub num-tab', 'ほか ' + (rankUps.length - 6) + '件の技ランクが上昇'));
      }
    } else if (!anyWin && res.defeatTip) {
      rkBox.appendChild(D.el('div', 'txt-gold', res.defeatTip));
    } else {
      rkBox.appendChild(D.el('div', 'txt-muted', anyWin ? '今回 技ランク上昇なし（使用した技は勝利時に低確率で上昇）' : '敗北時は技ランク上昇なし'));
    }

    if (unlockedList.length) {
      rkBox.appendChild(D.el('div', 'txt-gold', '★新解放：' + unlockedList.join(' ／ ')));
    }
    topCard.appendChild(rkBox);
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
