(function (SL) {
  'use strict';

  var D = SL.DOM;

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

  // Mini pixel portrait badge (uses CSS sprite sheet coords for crisp pixel headshots on ATB bar!)
  function miniPortrait(unit) {
    var box = D.el('div', 'atb-slot ' + (unit.side === 'ally' ? 'is-ally' : 'is-foe'));
    var spr = D.el('span', 'atb-face');
    if (unit.category === 'hero') {
      var ha = Math.floor(unit.spriteIdx / 10);
      var hs = unit.spriteIdx % 10;
      spr.className = 'atb-face spr-h' + ha;
      spr.style.backgroundPosition = '0px ' + (-(hs * 4 * 24)) + 'px';
    } else if (unit.category === 'enemy') {
      var ea = Math.floor(unit.spriteIdx / 20);
      var es = unit.spriteIdx % 20;
      spr.className = 'atb-face spr-e' + ea;
      spr.style.backgroundPosition = '0px ' + (-(es * 2 * 24)) + 'px';
    } else {
      var ba = Math.floor(unit.spriteIdx / 4);
      var bs = unit.spriteIdx % 4;
      var bx = (bs % 2) * 1296;
      var by = Math.floor(bs / 2) * 1152;
      spr.className = 'atb-face spr-b' + ba;
      spr.style.backgroundPosition = (-Math.round(bx / 6)) + 'px ' + (-Math.round(by / 6)) + 'px';
    }
    box.appendChild(spr);
    return box;
  }

  // Render #top-zone header strip + read-only detail dock below the Canvas
  var topHead = null;
  var topCard = null;
  var topCanvasWrap = null;

  function init() {
    topHead = document.getElementById('top-head');
    topCanvasWrap = document.getElementById('top-canvas-wrap');
    topCard = document.getElementById('top-card');
  }

  function setCanvasSize(mode) {
    if (!topCanvasWrap) return;
    topCanvasWrap.classList.remove('cv-tall', 'cv-mid', 'cv-compact');
    if (mode === 'battle' || mode === 'summon' || mode === 'awaken' || mode === 'arena_search') {
      topCanvasWrap.classList.add('cv-tall');
    } else if (mode === 'home' || mode === 'prep' || mode === 'result') {
      topCanvasWrap.classList.add('cv-mid');
    } else {
      topCanvasWrap.classList.add('cv-compact');
    }
  }

  // 1. HOME TOP VIEW
  function renderHome(focusHeroId) {
    setCanvasSize('home');
    D.clear(topHead);
    D.clear(topCard);
    var st = SL.State.get();
    var c = st.currencies;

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
      pill.appendChild(D.el('span', 'cur-val', String(it[2])));
      curBar.appendChild(pill);
    });
    topHead.appendChild(curBar);

    var partyIds = st.presets4[st.activePreset4];
    var hid = focusHeroId && st.heroes[focusHeroId] ? focusHeroId : partyIds[0];
    var bd = SL.State.computeUnitBuild(hid);
    var defs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var syn = SL.DataCore.evalSynergies(defs);

    var grid = D.el('div', 'top-grid-2');
    var boxA = D.el('div', 'px-box');
    var hRow = D.el('div', 'row-gap');
    hRow.appendChild(rarityBadge(bd.def.rarity));
    hRow.appendChild(elemTag(bd.def.element));
    hRow.appendChild(D.el('span', 'txt-bright', bd.def.name + '☆' + bd.hState.awaken));
    boxA.appendChild(hRow);
    boxA.appendChild(D.el('div', 'txt-sub', bd.def.race + '/' + bd.def.job + ' 戦力' + bd.power));
    boxA.appendChild(D.el('div', 'txt-mini', 'HP' + bd.stats.HP + ' ATK' + bd.stats.ATK + ' DEF' + bd.stats.DEF));
    boxA.appendChild(D.el('div', 'txt-mini', 'INT' + bd.stats.INT + ' RES' + bd.stats.RES + ' SPD' + bd.stats.SPD));
    if (bd.def.abilities[0]) {
      boxA.appendChild(D.el('div', 'txt-gold', '☆1 ' + bd.def.abilities[0].name));
    }
    grid.appendChild(boxA);

    var boxB = D.el('div', 'px-box');
    boxB.appendChild(D.el('div', 'box-ttl', '発動シナジー（' + syn.active.length + '件）'));
    if (syn.active.length) {
      var sWrap = D.el('div', 'tag-wrap');
      syn.active.forEach(function (s) {
        sWrap.appendChild(D.el('span', 'px-tag is-clear', s.name));
      });
      boxB.appendChild(sWrap);
      boxB.appendChild(D.el('div', 'txt-sub', syn.active[0].name + '：' + syn.active[0].desc));
    } else {
      boxB.appendChild(D.el('div', 'txt-muted', '属性・種族・職を揃えて発動'));
    }
    grid.appendChild(boxB);
    topCard.appendChild(grid);
  }

  // 2. BATTLE TOP VIEW (ATB Pixel Portrait Timeline + Skill Banner + Compact Fixed Ally Strip!)
  function renderBattle() {
    setCanvasSize('battle');
    D.clear(topHead);
    D.clear(topCard);
    var b = SL.Battle.get();
    if (!b) return;

    // Top Header: ATB Timeline (8 pixel portraits, Enemy Skill-3 warning border!) + Skill Nameplate
    var tl = SL.Battle.getTimeline(8);
    var tlBar = D.el('div', 'atb-bar');
    tlBar.appendChild(D.el('span', 'atb-lbl', '行動順'));
    tl.forEach(function (entry, idx) {
      var p = miniPortrait(entry.unit);
      if (idx === 0) p.classList.add('is-next');
      if (entry.warnUlt) {
        p.classList.add('is-warn-ult');
        p.appendChild(D.el('span', 'ult-warn-dot', '3'));
      }
      tlBar.appendChild(p);
    });
    topHead.appendChild(tlBar);

    var ban = D.el('div', 'skill-banner' + (b.banner && b.banner.isUlt ? ' is-ult' : ''));
    if (b.banner) {
      var a = b.banner.actor, s = b.banner.skill;
      ban.appendChild(elemTag(a.element));
      ban.appendChild(D.el('span', 'px-tag', s.type === 'mag' ? '魔法' : s.type === 'heal' ? '回復' : s.type === 'buff' ? '補助' : '物理'));
      ban.appendChild(D.el('span', 'txt-bright', a.name + '「' + s.name + '」'));
    } else {
      ban.appendChild(D.el('span', 'txt-muted', b.stage.name + '  行動ゲージ蓄積中'));
    }
    topHead.appendChild(ban);

    // Bottom Read-only Ally Status Strip (4-hero or compact 8-hero fixed slots + live buff/ailment icons & CT pips!)
    var strip = D.el('div', 'ally-strip' + (b.allies.length > 4 ? ' is-eight' : ''));
    b.allies.forEach(function (u) {
      var cell = D.el('div', 'ally-mini' + (u.alive ? '' : ' is-ko'));
      var r1 = D.el('div', 'am-top');
      r1.appendChild(D.el('span', 'am-name', u.name));
      r1.appendChild(D.el('span', 'am-hp', String(u.hp)));
      cell.appendChild(r1);

      var hpBg = D.el('div', 'mini-bar');
      var hpFill = D.el('div', 'mini-fill fill-hp');
      hpFill.style.width = Math.round((u.hp / u.maxHp) * 100) + '%';
      hpBg.appendChild(hpFill);
      cell.appendChild(hpBg);

      var atbBg = D.el('div', 'mini-bar is-thin');
      var atbFill = D.el('div', 'mini-fill fill-atb');
      atbFill.style.width = Math.min(100, Math.round(u.atb)) + '%';
      atbBg.appendChild(atbFill);
      cell.appendChild(atbBg);

      if (b.allies.length <= 4) {
        var foot = D.el('div', 'am-foot');
        var stRow = D.el('div', 'am-sts');
        var shown = 0;
        Object.keys(u.ailments).forEach(function (k) {
          if (shown >= 3) return;
          var sd = SL.DataCore.STATUS_BY_ID[k];
          if (sd) { stRow.appendChild(D.icon(sd.ico, 2)); shown++; }
        });
        var hasGood = false, hasBad = false;
        Object.keys(u.buffs).forEach(function (k) {
          var bd = SL.DataCore.BUFF_DEFS[k];
          if (bd && bd.good) hasGood = true; else hasBad = true;
        });
        if (hasGood && shown < 4) { stRow.appendChild(D.icon(10, 2)); shown++; }
        if (hasBad && shown < 4) { stRow.appendChild(D.icon(11, 2)); shown++; }
        foot.appendChild(stRow);

        var pips = D.el('div', 'ct-pips');
        for (var ci = 0; ci < 3; ci++) {
          var rdy = (u.cts[ci] || 0) === 0;
          pips.appendChild(D.el('span', 'ct-pip' + (rdy ? (ci === 2 ? ' is-ult' : ' is-on') : '')));
        }
        foot.appendChild(pips);
        cell.appendChild(foot);
      }
      strip.appendChild(cell);
    });
    topCard.appendChild(strip);
  }

  // 3. STAGE / PREP TOP VIEW
  function renderStage(stage, partyIds, curLabel, curVal) {
    setCanvasSize('prep');
    D.clear(topHead);
    D.clear(topCard);

    var head = D.el('div', 'top-title-row');
    head.appendChild(D.el('span', 'txt-bright', stage ? stage.name : '出撃先を選択'));
    if (curLabel) head.appendChild(D.el('span', 'px-tag', curLabel + ' ' + curVal));
    topHead.appendChild(head);

    if (!stage) return;
    var st = SL.State.get();
    var gp = SL.State.calcGrowthPotential(partyIds, stage);
    var unlocked = SL.World.isStageUnlocked(stage, st.cleared);
    var myPow = SL.State.getPartyPower(partyIds);
    var recPow = stage.recPower || 0;
    var grid = D.el('div', 'top-grid-2');

    var box1 = D.el('div', 'px-box');
    box1.appendChild(D.el('div', 'box-ttl', '成長上限 ＆ 推奨戦力'));
    box1.appendChild(D.el('div', 'txt-bright', 'HP' + stage.capHP + ' / ステ' + stage.capStat));
    var gpRow = D.el('div', 'row-gap');
    gpRow.appendChild(D.el('span', 'txt-sub', '成長余地:'));
    gpRow.appendChild(D.el('span', 'px-tag ' + gp.cls, gp.label));
    box1.appendChild(gpRow);
    if (recPow > 0) {
      var pCls = myPow >= recPow * 1.15 ? 'txt-accent' : (myPow >= recPow * 0.85 ? 'txt-gold' : 'txt-bad');
      var pJudge = myPow >= recPow * 1.15 ? '余裕' : (myPow >= recPow * 0.85 ? '適正' : '強敵');
      box1.appendChild(D.el('div', pCls, '推奨' + recPow + ' (' + pJudge + ')'));
    }
    grid.appendChild(box1);

    var box2 = D.el('div', 'px-box');
    box2.appendChild(D.el('div', 'box-ttl', unlocked ? '攻略目安 ＆ 主な報酬' : '解放条件'));
    if (!unlocked) {
      box2.appendChild(D.el('div', 'txt-gold', SL.World.getStageUnlockText(stage)));
    }
    box2.appendChild(D.el('div', 'txt-sub', stage.recText || '4人編成'));
    var rText = '装備:' + (stage.dropSetId ? SL.World.EQUIP_SETS[stage.dropSetId].name : 'なし');
    if (stage.riftMedal) rText += ' / 異界メダル';
    if (stage.tomeKey) rText += ' / 鍛錬の書';
    if (stage.arenaCoin) rText += ' / 闘技場メダル';
    box2.appendChild(D.el('div', 'txt-accent', rText));
    grid.appendChild(box2);

    topCard.appendChild(grid);
  }

  // 4. HERO DETAIL CARD (Used identically in キャラ tab, 図鑑, AND 闘技場 3-Candidate Inspector!)
  function renderHeroDetail(heroId, opts) {
    opts = opts || {};
    setCanvasSize('unit');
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
    left.appendChild(rarityBadge(bd.def.rarity));
    left.appendChild(elemTag(bd.def.element));
    left.appendChild(D.el('span', 'txt-bright', bd.def.name));
    left.appendChild(D.el('span', 'txt-gold', '☆'.repeat(bd.hState.awaken)));
    head.appendChild(left);
    head.appendChild(D.el('span', 'txt-sub', bd.def.race + '/' + bd.def.job + ' 戦力' + bd.power));
    topHead.appendChild(head);

    if (page === 'stats') {
      // Framed 8-stat block (with real-time Green↑ / Orange↓ Equip Diff when comparing!)
      var stBox = D.el('div', 'px-box');
      var stGrid = D.el('div', 'stat-grid-4');
      SL.DataCore.STAT_KEYS.forEach(function (k) {
        var cell = D.el('div', 'stat-cell');
        cell.appendChild(D.el('span', 'stat-k', k));
        var val = bd.stats[k];
        var diff = val - baseBd.stats[k];
        var vEl = D.el('span', 'stat-v', String(val) + (k === 'CRIT' || k === 'AVD' ? '%' : ''));
        cell.appendChild(vEl);
        if (diff !== 0) {
          cell.appendChild(D.el('span', diff > 0 ? 'diff-up' : 'diff-dn', (diff > 0 ? '+' : '') + diff));
        }
        stGrid.appendChild(cell);
      });
      stBox.appendChild(stGrid);
      topCard.appendChild(stBox);

      // Framed Ability 3-slot block (showing ☆1 / ☆3 / ☆5 unlock state cleanly)
      var abBox = D.el('div', 'px-box');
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
      if (bd.def.lore) {
        abBox.appendChild(D.el('div', 'txt-sub', '紹介：' + bd.def.lore));
      }
      topCard.appendChild(abBox);
    } else if (page === 'skills') {
      // 3 Separate Framed Skill Cards (NEVER cramped! Training bonus highlighted in distinct color!)
      var skWrap = D.el('div', 'sk-stack');
      bd.def.skills.forEach(function (s, i) {
        var card = D.el('div', 'px-box sk-card');
        var r1 = D.el('div', 'row-between');
        var l = D.el('div', 'row-gap');
        l.appendChild(D.el('span', 'px-tag', '技' + (i + 1)));
        l.appendChild(D.el('span', 'txt-bright', s.name));
        r1.appendChild(l);
        var rk = bd.hState.skillRanks ? (bd.hState.skillRanks[i] || 1) : 1;
        r1.appendChild(D.el('span', 'txt-sub', 'Rk' + rk + ' CT' + s.ct + (s.hits > 1 ? ' ' + s.hits + '連' : '')));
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
      // 4 Equipped Slots + Active Set Bonuses + 4 Fixed Potential Sockets (◇ —)
      var eqGrid = D.el('div', 'top-grid-2');
      var slotBox = D.el('div', 'px-box');
      slotBox.appendChild(D.el('div', 'box-ttl', '装着装備（4部位）'));
      SL.DataCore.EQUIP_SLOTS.forEach(function (sl) {
        var ed = bd.eqDefs[sl];
        var row = D.el('div', 'eq-mini-row');
        row.appendChild(D.el('span', 'px-tag', sl.slice(0, 1)));
        row.appendChild(D.el('span', ed ? 'txt-bright' : 'txt-muted', ed ? ('[' + ed.rarity + '] ' + ed.name) : '未装備'));
        slotBox.appendChild(row);
      });
      eqGrid.appendChild(slotBox);

      var setBox = D.el('div', 'px-box');
      if (opts.compareDef) {
        var cSet = SL.World.EQUIP_SETS[opts.compareDef.setId];
        setBox.appendChild(D.el('div', 'box-ttl', '比較：' + opts.compareDef.name));
        // Real-time Green↑ / Orange↓ stat diff right inside Equip view!
        var diffWrap = D.el('div', 'tag-wrap');
        SL.DataCore.STAT_KEYS.forEach(function (sk) {
          var df = bd.stats[sk] - baseBd.stats[sk];
          if (df !== 0) {
            diffWrap.appendChild(D.el('span', df > 0 ? 'diff-up' : 'diff-dn', sk + (df > 0 ? '+' : '') + df));
          }
        });
        if (diffWrap.children.length) setBox.appendChild(diffWrap);
        else setBox.appendChild(D.el('div', 'txt-muted', '能力変化なし'));
        setBox.appendChild(D.el('div', 'txt-accent', '2:' + cSet.b2.text));
        setBox.appendChild(D.el('div', 'txt-gold', '4:' + cSet.b4.text));
        var pot = D.el('div', 'pot-grid');
        for (var pi = 0; pi < 4; pi++) pot.appendChild(D.el('div', 'pot-slot', '◇ —'));
        setBox.appendChild(pot);
      } else {
        setBox.appendChild(D.el('div', 'box-ttl', '発動中セット効果'));
        if (bd.activeSets.length) {
          bd.activeSets.slice(0, 3).forEach(function (as) {
            setBox.appendChild(D.el('div', 'txt-accent', as.name + '(' + as.tier + ')：' + as.text));
          });
        } else {
          setBox.appendChild(D.el('div', 'txt-muted', '同系統2部位/4部位で発動'));
        }
        var pot2 = D.el('div', 'pot-grid');
        for (var pj = 0; pj < 4; pj++) pot2.appendChild(D.el('div', 'pot-slot', '◇ —'));
        setBox.appendChild(pot2);
      }
      eqGrid.appendChild(setBox);
      topCard.appendChild(eqGrid);
    }
  }

  // 5. FOE / EQUIP / SYNERGY / STATUS / RULE GUIDE READ-ONLY CARDS
  function renderFoeDetail(foeDef) {
    setCanvasSize('unit');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(D.el('span', 'px-tag', foeDef.category === 'boss' ? 'ボス' : '一般敵'));
    l.appendChild(rarityBadge(foeDef.rarity));
    l.appendChild(elemTag(foeDef.element));
    l.appendChild(D.el('span', 'txt-bright', foeDef.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'txt-sub', foeDef.race + '/' + foeDef.job));
    topHead.appendChild(head);

    var grid = D.el('div', 'top-grid-2');
    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', '使用技（' + foeDef.skills.length + '種）'));
    foeDef.skills.forEach(function (s, i) {
      b1.appendChild(D.el('div', 'txt-mini', '技' + (i + 1) + ' ' + s.name + '（CT' + s.ct + '）：' + s.desc));
    });
    grid.appendChild(b1);

    var b2 = D.el('div', 'px-box');
    b2.appendChild(D.el('div', 'box-ttl', 'アビリティ（' + foeDef.abilities.length + '種）'));
    if (foeDef.abilities.length) {
      foeDef.abilities.forEach(function (a) { b2.appendChild(D.el('div', 'txt-mini', a.name + '：' + a.desc)); });
    } else {
      b2.appendChild(D.el('div', 'txt-muted', '固有アビリティなし'));
    }
    b2.appendChild(D.el('div', 'txt-sub', foeDef.lore));
    grid.appendChild(b2);
    topCard.appendChild(grid);
  }

  function renderEquipCard(eqDef, titlePrefix) {
    setCanvasSize('unit');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    var l = D.el('div', 'row-gap');
    l.appendChild(rarityBadge(eqDef.rarity));
    l.appendChild(D.el('span', 'px-tag', eqDef.system));
    l.appendChild(D.el('span', 'txt-bright', (titlePrefix || '') + eqDef.name));
    head.appendChild(l);
    head.appendChild(D.el('span', 'txt-sub', eqDef.slot));
    topHead.appendChild(head);

    var sm = SL.World.EQUIP_SETS[eqDef.setId];
    var grid = D.el('div', 'top-grid-2');

    var b1 = D.el('div', 'px-box');
    b1.appendChild(D.el('div', 'box-ttl', '基礎能力 ＆ 潜在枠'));
    var statTxt = Object.keys(eqDef.stats).map(function (k) { return k + '+' + eqDef.stats[k]; }).join('  ');
    b1.appendChild(D.el('div', 'txt-bright', statTxt));
    var pot = D.el('div', 'pot-grid');
    for (var i = 0; i < 4; i++) pot.appendChild(D.el('div', 'pot-slot', '◇ —'));
    b1.appendChild(pot);
    grid.appendChild(b1);

    var b2 = D.el('div', 'px-box');
    b2.appendChild(D.el('div', 'box-ttl', 'セット：' + sm.name));
    b2.appendChild(D.el('div', 'txt-accent', '2部位：' + sm.b2.text));
    b2.appendChild(D.el('div', 'txt-gold', '4部位：' + sm.b4.text));
    grid.appendChild(b2);
    topCard.appendChild(grid);
  }

  function renderInfoCard(title, sub, sections) {
    setCanvasSize('unit');
    D.clear(topHead);
    D.clear(topCard);
    var head = D.el('div', 'top-title-row');
    head.appendChild(D.el('span', 'txt-bright', title));
    if (sub) head.appendChild(D.el('span', 'px-tag', sub));
    topHead.appendChild(head);

    var stack = D.el('div', 'sk-stack');
    sections.forEach(function (sec) {
      var box = D.el('div', 'px-box');
      if (sec.title) box.appendChild(D.el('div', 'box-ttl', sec.title));
      box.appendChild(D.el('div', sec.cls || 'txt-mini', sec.body));
      stack.appendChild(box);
    });
    topCard.appendChild(stack);
  }

  function renderResultTop(res) {
    setCanvasSize('result');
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

    // Non-persistent 1-battle Contribution Bars (Supports ALL 4 or ALL 8 WB Heroes + MVP!)
    var b2 = D.el('div', 'px-box');
    b2.appendChild(D.el('div', 'box-ttl', '今回1戦の活躍内訳（全' + res.contrib.length + '体）'));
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
      r.appendChild(D.el('span', 'cb-num', res.contrib.length > 4 ? String(c.dmg) : (c.dmg + (c.heal > 0 ? '/癒' + c.heal : '') + (c.brk > 0 ? '/B' + c.brk : ''))));
      listHost.appendChild(r);
    });
    b2.appendChild(listHost);
    if (!res.won && res.defeatTip) {
      b2.appendChild(D.el('div', 'txt-gold', res.defeatTip));
    }
    grid.appendChild(b2);
    topCard.appendChild(grid);
  }

  SL.UITop = {
    init: init,
    rarityBadge: rarityBadge,
    elemTag: elemTag,
    renderHome: renderHome,
    renderBattle: renderBattle,
    renderStage: renderStage,
    renderHeroDetail: renderHeroDetail,
    renderFoeDetail: renderFoeDetail,
    renderEquipCard: renderEquipCard,
    renderInfoCard: renderInfoCard,
    renderResultTop: renderResultTop
  };
})(window.SL = window.SL || {});
