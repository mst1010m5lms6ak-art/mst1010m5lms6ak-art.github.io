/* 異界超越 — Watch-Only Upper Info Stage (v3.6)
 * STRICT: pointer-events: none (zero interactive controls in the upper half!)
 * Two-layer stack: base tab upper view + active sheet upper view (auto-restores on closeSheet).
 * March animation is reserved for Normal / Event sortie screens and active combat! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var baseSpec = null;   // { title, buildFn, accent } | null (null => show march/battle canvas)
  var sheetSpec = null;  // { title, buildFn, accent } | null

  function getEl() { return document.getElementById('upper-info-stage'); }

  function isCombatActive() {
    return Boolean(IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked());
  }

  function applyStage() {
    var el = getEl();
    if (!el) return;
    var active = isCombatActive() ? null : (sheetSpec || baseSpec);
    var hdr = document.getElementById('hdr-stage-title');

    U.stopThumbLoops(el);
    U.clearEl(el);

    if (!active || !active.buildFn) {
      el.classList.add('is-hidden');
      el.setAttribute('aria-hidden', 'true');
      el.style.removeProperty('--up-accent');
      document.body.classList.remove('is-upper-info');
      if (hdr && IKAI.ENGINE && IKAI.ENGINE.battle && IKAI.ENGINE.battle.stage) {
        var b = IKAI.ENGINE.battle;
        hdr.textContent = (b.phase === 'march_idle')
          ? ('行軍中 — ' + (b.stage.shortName || '異界の街道'))
          : (b.stage.name || '異界超越');
      }
      if (IKAI.RENDERER && IKAI.RENDERER.resize) {
        root.requestAnimationFrame(function () { IKAI.RENDERER.resize(); });
      }
      return;
    }

    document.body.classList.add('is-upper-info');
    el.classList.remove('is-hidden');
    el.setAttribute('aria-hidden', 'false');
    if (active.accent) el.style.setProperty('--up-accent', active.accent);
    else el.style.removeProperty('--up-accent');

    var shell = U.h('div', { cls: 'up-shell' });
    try { active.buildFn(shell); } catch (e) {}
    el.appendChild(shell);

    if (hdr && active.title) hdr.textContent = active.title;
  }

  function show(title, buildFn, opts) {
    opts = opts || {};
    baseSpec = buildFn ? { title: title || '異界超越', buildFn: buildFn, accent: opts.accent || '' } : null;
    applyStage();
  }

  function clearBase() {
    baseSpec = null;
    applyStage();
  }

  function showSheet(title, buildFn, opts) {
    opts = opts || {};
    sheetSpec = buildFn ? { title: title || '詳細', buildFn: buildFn, accent: opts.accent || '' } : null;
    applyStage();
  }

  function clearSheet() {
    if (!sheetSpec) return;
    sheetSpec = null;
    applyStage();
  }

  function clearAll() {
    baseSpec = null;
    sheetSpec = null;
    applyStage();
  }

  // ===== Shared Rich Visual Helpers (strictly zero-overflow, watch-only) =====
  function elColor(elId) {
    var e = C.EL_MAP[elId];
    return e ? e.color : '#d6aa52';
  }

  function makeHead(badge, title, rightNode, badgeCol) {
    return U.h('div', { cls: 'up-head' }, [
      U.h('div', { cls: 'up-head-left' }, [
        badge ? U.h('span', { cls: 'up-badge', style: badgeCol ? { borderColor: badgeCol, color: badgeCol } : null, text: badge }) : null,
        U.h('span', { cls: 'up-title', text: title || '' })
      ]),
      rightNode ? U.h('div', { cls: 'up-head-right' }, Array.isArray(rightNode) ? rightNode : [rightNode]) : null
    ]);
  }

  function makeStatCell(label, val, diffVal, isPct) {
    var diffEl = null;
    if (typeof diffVal === 'number' && Math.abs(diffVal) >= (isPct ? 0.004 : 0.5)) {
      var pos = diffVal > 0;
      var txt = (pos ? '+' : '') + (isPct ? Math.round(diffVal * 100) + '%' : U.fmtNum(Math.round(diffVal)));
      diffEl = U.h('span', { cls: 'up-diff ' + (pos ? 'is-pos' : 'is-neg'), text: txt });
    }
    return U.h('div', { cls: 'up-stat-cell' }, [
      U.h('span', { cls: 'up-stat-k', text: label }),
      U.h('span', { cls: 'up-stat-v num-mono' }, [String(val), diffEl])
    ]);
  }

  function makeResRow(resMap) {
    var row = U.h('div', { cls: 'up-res-row' });
    C.ELEMENTS.forEach(function (el) {
      var v = (resMap && resMap[el.id]) || 0;
      var pct = Math.round(v * 100);
      var col = pct > 0 ? '#7ef2ab' : (pct < 0 ? '#ff8b8b' : '#9aa7bd');
      row.appendChild(U.h('div', { cls: 'up-res-pill' }, [
        U.elIcoEl(el.id, true),
        U.h('span', { cls: 'up-res-val num-mono', style: { color: col }, text: (pct > 0 ? '+' : '') + pct + '%' })
      ]));
    });
    return row;
  }

  function makeProgBar(cur, max, col) {
    var pct = max > 0 ? Math.max(0, Math.min(100, Math.round((cur / max) * 100))) : 0;
    return U.h('div', { cls: 'up-bar-track' }, [
      U.h('div', { cls: 'up-bar-fill', style: { width: pct + '%', background: col || 'linear-gradient(90deg, #b5862e, #ffe082)' } })
    ]);
  }

  function formatEquipLines(stats) {
    if (!stats) return [];
    var out = [];
    if (stats.hp) out.push(['HP', '+' + U.fmtNum(stats.hp), 'hp', false]);
    if (stats.atk) out.push(['物攻', '+' + U.fmtNum(stats.atk), 'atk', false]);
    if (stats.mag) out.push(['魔攻', '+' + U.fmtNum(stats.mag), 'mag', false]);
    if (stats.def) out.push(['物防', '+' + U.fmtNum(stats.def), 'def', false]);
    if (stats.mdef) out.push(['魔防', '+' + U.fmtNum(stats.mdef), 'mdef', false]);
    if (stats.spd) out.push(['速度', '+' + stats.spd, 'spd', false]);
    if (stats.crit) out.push(['会心', '+' + Math.round(stats.crit * 100) + '%', 'crit', true]);
    if (stats.critDmg) out.push(['会心威', '+' + Math.round(stats.critDmg * 100) + '%', 'critDmg', true]);
    if (stats.brk) out.push(['盾削', '+' + stats.brk, 'brk', false]);
    if (stats.hit) out.push(['命中', '+' + Math.round(stats.hit * 100) + '%', 'hit', true]);
    return out;
  }

  var SCOPE_SHORT = { single: '単体', range: '範囲', all: '全体', self: '自身', allySingle: '味単', allyAll: '味全' };
  var DMG_SHORT = { phys: '物', mag: '魔', heal: '癒', buff: '補' };

  function makeSkillList(skills, compact) {
    if (!skills || !skills.length) return null;
    var items = skills.slice(0, 3);
    var wrap = U.h('div', { cls: 'up-skill-list' + (items.length <= 2 ? ' up-skill-list--2' : '') });
    var rom = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
    items.forEach(function (sk, idx) {
      var isUlt = (idx === 2 || sk.isUlt);
      var meta = (DMG_SHORT[sk.dmgType] || '補') + '・' + (SCOPE_SHORT[sk.scope] || sk.scope);
      if (sk.mult > 0) meta += ' ' + U.fmtMult(sk.mult);
      if (sk.hits > 1) meta += '×' + sk.hits;
      meta += ' 待' + (sk.ct || 0);
      wrap.appendChild(U.h('div', { cls: 'up-skill-row' + (isUlt ? ' is-ult' : '') }, [
        U.h('div', { cls: 'up-skill-top' }, [
          U.h('span', { cls: 'up-skill-nm', text: '技' + (rom[idx] || (idx + 1)) + ' ' + sk.name }),
          U.h('span', { cls: 'up-skill-tag num-mono', text: meta })
        ]),
        (!compact && sk.desc) ? U.h('div', { cls: 'up-skill-desc', text: sk.desc }) : null
      ]));
    });
    return wrap;
  }

  // 1. Hero Showcase (Grow / Codex detail / Hero shard / Shop hero preview)
  function buildHeroShowcase(shell, def, own, opts) {
    opts = opts || {};
    var F = IKAI.FORMULAS;
    var st = IKAI.STATE.get();
    var el = C.EL_MAP[def.el];
    var rc = C.RACE_MAP[def.race];
    var cl = C.CLASS_MAP[def.cls];
    var isOwned = Boolean(own);
    var stars = own ? own.stars : (opts.previewMax ? 7 : def.initStars);
    var stats = opts.stats || null;
    if (!stats) {
      if (isOwned && !opts.rawBase) {
        var inP = st.party && st.party.indexOf(def.id) >= 0;
        var pSyns = inP ? IKAI.DATA_SYNERGIES.evaluate(st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean)) : null;
        stats = F.calcHeroStats(st, def.id, 0, pSyns);
      } else {
        stats = F.calcHeroStats(null, def.id, 0, null, { stars: stars, equip: {}, tree: [] });
      }
    }
    var hpVal = stats.hp || stats.maxHp || 0;
    var pow = F.calcUnitPower(stats);
    var badge = opts.badge || (isOwned ? '加入済' : '未加入');
    var right = opts.rightNode || U.h('span', { cls: 'up-pow num-mono', text: '戦力 ' + U.fmtNum(pow) });
    shell.appendChild(makeHead(badge, def.name, right, el ? el.color : null));

    // Upper split: animated stage thumb (idle + optional move) & identity/tags/ability
    var stageBox = U.h('div', { cls: 'up-stage-duo' }, [
      U.h('div', { cls: 'up-portrait-pedestal', style: { borderColor: el ? el.color : 'var(--brass)' } }, [
        U.makeUnitThumb('hero', def.id, opts.dualAnim ? 'unit-thumb--lg' : 'unit-thumb--xxl', 0, { animate: 'idle' })
      ]),
      opts.dualAnim
        ? U.h('div', { cls: 'up-portrait-pedestal is-sub' }, [
            U.makeUnitThumb('hero', def.id, 'unit-thumb--lg', 4, { animate: 'move' })
          ])
        : null
    ]);

    var tagRow = U.h('div', { cls: 'up-tags' }, [
      U.h('span', { cls: 'up-chip', style: { color: el.color, borderColor: el.color } }, [U.elIcoEl(def.el, true), el.name]),
      U.h('span', { cls: 'up-chip', text: rc ? rc.name : def.race }),
      U.h('span', { cls: 'up-chip', text: cl ? cl.name : def.cls }),
      U.genderChip(def.gender, true),
      def.isBike ? U.h('span', { cls: 'up-chip txt-gold', text: '二輪' }) : null,
      def.isCar ? U.h('span', { cls: 'up-chip txt-gold', text: '車両' }) : null,
      def.quadruped ? U.h('span', { cls: 'up-chip txt-gold', text: '人外' }) : null
    ]);

    var shQty = (st.shards && st.shards[def.id]) || 0;
    var cost = C.BREAKTHROUGH_COST[stars];
    var subInfo = [];
    subInfo.push(U.h('div', { cls: 'up-star-row' }, [
      U.starsEl(stars),
      opts.starNote ? U.h('span', { cls: 'txt-sub', style: { fontSize: '9px' }, text: opts.starNote }) : null,
      isOwned && cost ? U.h('span', { cls: 'num-mono ' + (shQty >= cost.shards ? 'txt-ok' : 'txt-dim'), style: { fontSize: '9px' }, text: '欠片 ' + shQty + '/' + cost.shards }) : null,
      !isOwned && shQty > 0 ? U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '9px' }, text: '所持欠片 ' + shQty }) : null
    ]));
    subInfo.push(tagRow);
    if (def.ability) {
      subInfo.push(U.h('div', { cls: 'up-ability-box' }, [
        U.h('span', { cls: 'up-ab-lbl', text: '固有' }),
        U.h('strong', { cls: 'txt-gold', text: def.ability.name + '：' }),
        U.h('span', { cls: 'txt-sub', text: def.ability.desc })
      ]));
    }
    if (opts.extraNote) {
      subInfo.push(U.h('div', { cls: 'up-note-line', text: opts.extraNote }));
    }

    shell.appendChild(U.h('div', { cls: 'up-hero-split' }, [
      stageBox,
      U.h('div', { cls: 'up-hero-meta' }, subInfo)
    ]));

    // 8 core stats grid (4x2)
    var sGrid = U.h('div', { cls: 'up-stat-grid up-stat-grid--4' }, [
      makeStatCell('HP', U.fmtNum(hpVal)),
      makeStatCell('物攻', U.fmtNum(stats.atk || 0)),
      makeStatCell('魔攻', U.fmtNum(stats.mag || 0)),
      makeStatCell('速度', stats.spd || 0),
      makeStatCell('物防', U.fmtNum(stats.def || 0)),
      makeStatCell('魔防', U.fmtNum(stats.mdef || 0)),
      makeStatCell('会心', Math.round((stats.crit || 0) * 100) + '%'),
      makeStatCell('盾削', '+' + (stats.brk || 0))
    ]);
    shell.appendChild(sGrid);

    // Optional active equipment mini strip
    if (opts.showEquipRow && own && own.equip) {
      var eqRow = U.h('div', { cls: 'up-eq-mini-row' });
      C.EQUIP_SLOTS.forEach(function (sl) {
        var uid = own.equip[sl.id];
        var inst = uid ? IKAI.STATE.findEquip(uid) : null;
        var ed = inst ? IKAI.DATA_EQUIP.MAP[inst.id] : null;
        var q = inst ? C.QUALITIES[inst.quality] : null;
        eqRow.appendChild(U.h('div', { cls: 'up-eq-mini' + (inst ? '' : ' is-empty') }, [
          ed ? U.equipIconEl(sl.idx, ed.ico, inst.quality) : U.h('span', { cls: 'up-eq-empty-dot', text: sl.name[0] }),
          U.h('div', { cls: 'up-eq-mini-t' }, [
            U.h('div', { style: { color: q ? q.color : '#73829e' }, text: ed ? ('[' + q.name + '] ' + sl.name) : (sl.name + ' なし') }),
            inst && q && q.canBreak ? U.h('div', { cls: 'txt-gold', style: { fontSize: '7.5px' }, text: U.starsText(inst.stars) }) : null
          ])
        ]));
      });
      shell.appendChild(eqRow);
    }

    // Skill I-III live summary so the entire upper stage is richly utilized (zero dead void!)
    if (def.skills && def.skills.length && opts.hideSkills !== true) {
      shell.appendChild(makeSkillList(def.skills, Boolean(opts.compactSkills || opts.showEquipRow)));
    }

    // Bottom row: elemental resistances + obtain/recModes
    var footParts = [
      U.h('div', { cls: 'up-sec-lbl', text: '属性耐性' }),
      makeResRow(stats.res || def.res)
    ];
    if (opts.showObtain && def.obtain) {
      footParts.push(U.h('div', { cls: 'up-foot-line' }, [
        U.h('span', { cls: 'txt-dim', text: '入手：' + def.obtain }),
        def.recModes && def.recModes.length ? U.h('span', { cls: 'txt-gold', text: '適性：' + def.recModes.slice(0, 3).join('・') }) : null
      ]));
    }
    shell.appendChild(U.h('div', { cls: 'up-foot-block' }, footParts));
  }

  // 2. Foe / BOSS Showcase (Codex / Tower / Raid / Assault)
  function buildFoeShowcase(shell, def, opts) {
    opts = opts || {};
    var isBoss = Boolean(def.isBoss);
    var el = C.EL_MAP[def.el];
    var rc = C.RACE_MAP[def.race];
    var bCol = isBoss ? '#ff8b78' : (el ? el.color : 'var(--brass)');
    shell.appendChild(makeHead(opts.badge || (isBoss ? 'BOSS' : '一般'), opts.title || def.name, opts.rightNode || null, bCol));

    var base = opts.scaledStats || def.base || {};
    var metaItems = [
      U.h('div', { cls: 'up-tags' }, [
        el ? U.h('span', { cls: 'up-chip', style: { color: el.color, borderColor: el.color } }, [U.elIcoEl(def.el, true), el.name]) : null,
        rc ? U.h('span', { cls: 'up-chip', text: rc.name }) : null,
        isBoss && def.phases ? U.h('span', { cls: 'up-chip txt-warn', text: (opts.phases || def.phases) + '段階' }) : null,
        (opts.shield || def.shield) ? U.h('span', { cls: 'up-chip txt-gold', text: '盾 ' + (opts.shield || def.shield) }) : null
      ].concat(opts.extraChips || []))
    ];
    if (opts.subtitle) {
      metaItems.push(U.h('div', { cls: 'up-ability-box', text: opts.subtitle }));
    }
    if (opts.habitats && opts.habitats.length) {
      metaItems.push(U.h('div', { cls: 'up-note-line', text: '出現：' + opts.habitats.slice(0, 4).join(' / ') }));
    }
    if (opts.recHeroes && opts.recHeroes.length) {
      metaItems.push(U.makeRecStrip(opts.recHeroes, opts.recNote || '', true));
    }

    shell.appendChild(U.h('div', { cls: 'up-hero-split' }, [
      U.h('div', { cls: 'up-portrait-pedestal' + (isBoss ? ' is-boss' : ''), style: { borderColor: bCol } }, [
        U.makeUnitThumb(isBoss ? 'boss' : 'enemy', def.id, 'unit-thumb--xxl', 0, { animate: 'idle' })
      ]),
      U.h('div', { cls: 'up-hero-meta' }, metaItems)
    ]));

    if (opts.customMid) {
      shell.appendChild(opts.customMid);
    } else {
      shell.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--4' }, [
        makeStatCell('HP', U.fmtNum(base.hp || base.maxHp || 0)),
        makeStatCell('物攻', U.fmtNum(base.atk || 0)),
        makeStatCell('魔攻', U.fmtNum(base.mag || 0)),
        makeStatCell('速度', base.spd || 0),
        makeStatCell('物防', U.fmtNum(base.def || 0)),
        makeStatCell('魔防', U.fmtNum(base.mdef || 0)),
        makeStatCell('会心', Math.round((base.crit || 0.05) * 100) + '%'),
        makeStatCell('盾値', opts.shield || def.shield || base.shield || 0)
      ]));
    }

    if (def.skills && def.skills.length && opts.hideSkills !== true) {
      shell.appendChild(makeSkillList(def.skills, true));
    }

    shell.appendChild(U.h('div', { cls: 'up-foot-block' }, [
      opts.footCustom ? makeResRow(def.res) : null,
      opts.footTop || U.h('div', { cls: 'up-sec-lbl', text: '属性耐性' }),
      opts.footCustom || makeResRow(def.res)
    ]));
  }

  // 3. Equipment Showcase (with optional diff comparison against current equipped item!)
  function buildEquipShowcase(shell, def, inst, compareInst, opts) {
    opts = opts || {};
    var F = IKAI.FORMULAS;
    var st = IKAI.STATE.get();
    var sl = C.SLOT_MAP[def.slot];
    var setDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var qIdx = inst ? inst.quality : (opts.quality !== undefined ? opts.quality : 4);
    var q = C.QUALITIES[qIdx] || C.QUALITIES[0];
    var stars = inst ? inst.stars : (opts.stars || 1);
    var curRes = F.calcEquipStats(inst || { id: def.id, quality: qIdx, stars: stars });
    var curStats = (curRes && curRes.flat) || {};
    var cmpRes = compareInst ? F.calcEquipStats(compareInst) : null;
    var cmpStats = (cmpRes && cmpRes.flat) || null;
    var shardQty = (st.equipShards && st.equipShards[def.id]) || 0;

    var rightNode = opts.rightNode || U.h('span', { cls: 'num-mono', style: { color: q.color, fontSize: '10px', fontWeight: '800' }, text: '[' + q.name + '] ×' + q.mult.toFixed(2) });
    shell.appendChild(makeHead(opts.badge || (sl ? sl.name : '装備'), def.name, rightNode, q.color));

    var meta = [
      U.h('div', { cls: 'up-star-row' }, [
        U.h('span', { cls: 'up-chip', style: { color: q.color, borderColor: q.color }, text: '品質：' + q.name }),
        q.canBreak ? U.starsEl(stars) : null,
        q.canBreak ? U.h('span', { cls: 'up-chip txt-gold', text: '極突破対応' }) : null,
        inst && inst.locked ? U.h('span', { cls: 'up-chip txt-warn', text: '保護中' }) : null
      ]),
      U.h('div', { cls: 'up-note-line', text: (setDef ? setDef.name + '系列' : '') + ' ／ 所持欠片：' + shardQty }),
      opts.ownerText ? U.h('div', { cls: 'up-note-line txt-gold', text: opts.ownerText }) : null
    ];
    if (compareInst) {
      var cmpDef = IKAI.DATA_EQUIP.MAP[compareInst.id];
      var cmpQ = C.QUALITIES[compareInst.quality];
      meta.push(U.h('div', { cls: 'up-note-line txt-sub', text: '比較基準：[' + cmpQ.name + '] ' + (cmpDef ? cmpDef.name : '') }));
    }

    shell.appendChild(U.h('div', { cls: 'up-hero-split' }, [
      U.h('div', { cls: 'up-portrait-pedestal is-eq', style: { borderColor: q.color } }, [
        U.equipIconEl(sl ? sl.idx : 0, def.ico, qIdx)
      ]),
      U.h('div', { cls: 'up-hero-meta' }, meta)
    ]));

    // Stats with optional diff vs compareInst
    var statKeys = [
      ['hp', 'HP', false], ['atk', '物攻', false], ['mag', '魔攻', false], ['spd', '速度', false],
      ['def', '物防', false], ['mdef', '魔防', false], ['crit', '会心', true], ['brk', '盾削', false]
    ];
    var sGrid = U.h('div', { cls: 'up-stat-grid up-stat-grid--4' });
    var shownAny = 0;
    statKeys.forEach(function (k) {
      var v = (curStats && curStats[k[0]]) || 0;
      var cv = cmpStats ? (cmpStats[k[0]] || 0) : null;
      var d = cmpStats ? (v - cv) : null;
      var txt = v ? ('+' + (k[2] ? Math.round(v * 100) + '%' : U.fmtNum(Math.round(v)))) : '—';
      if (v || d) shownAny++;
      sGrid.appendChild(makeStatCell(k[1], txt, d, k[2]));
    });
    shell.appendChild(sGrid);

    // Next breakthrough preview if 極 & < 7
    if (q.canBreak && stars < IKAI.CONFIG.MAX_STARS && opts.showNextBreak) {
      var nxtRes = F.calcEquipStats({ id: def.id, quality: 4, stars: stars + 1 });
      var nxt = (nxtRes && nxtRes.flat) || {};
      var bc = C.EQUIP_BREAKTHROUGH_COST[stars];
      var diffs = [];
      statKeys.forEach(function (k) {
        var dv = ((nxt && nxt[k[0]]) || 0) - ((curStats && curStats[k[0]]) || 0);
        if (dv > 0) diffs.push(k[1] + '+' + (k[2] ? Math.round(dv * 100) + '%' : Math.round(dv)));
      });
      shell.appendChild(U.h('div', { cls: 'up-ability-box' }, [
        U.h('span', { cls: 'up-ab-lbl', text: '次突破' }),
        U.h('span', { cls: 'txt-ok', text: diffs.join(' / ') || '基礎性能上昇' }),
        bc ? U.h('span', { cls: 'txt-dim', text: '（欠片' + bc.shards + '・金貨' + U.fmtNum(bc.gold) + '）' }) : null
      ]));
    } else if (q.canBreak && q.bonus) {
      shell.appendChild(U.h('div', { cls: 'up-ability-box' }, [
        U.h('span', { cls: 'up-ab-lbl', text: '極補正' }),
        U.h('span', { cls: 'txt-gold', text: 'HP/物攻/魔攻+18% 物防/魔防+15% 速+8 会心+10% 盾削+2 命中+18%' })
      ]));
    }

    if (setDef) {
      shell.appendChild(U.h('div', { cls: 'up-foot-block' }, [
        U.h('div', { cls: 'up-set-grid' }, [
          U.h('div', { cls: 'up-set-card' }, [
            U.h('strong', { cls: 'txt-gold', text: '2点：' }),
            U.h('span', { cls: 'txt-sub', text: (setDef.s2 && setDef.s2.desc) || '—' })
          ]),
          U.h('div', { cls: 'up-set-card' }, [
            U.h('strong', { cls: 'txt-gold', text: '4点：' }),
            U.h('span', { cls: 'txt-sub', text: (setDef.s4 && setDef.s4.desc) || '—' })
          ])
        ])
      ]));
    }
  }

  // 4. Team Showcase (Normal 4 or Total Assault single 12-hero party or Preset comparison)
  function buildTeamShowcase(shell, ids, st, opts) {
    opts = opts || {};
    var F = IKAI.FORMULAS;
    var is12 = Boolean(opts.isAssault);
    var cleanIds = (ids || []).filter(function (id) { return Boolean(id && IKAI.DATA_HEROES.MAP[id] && st.heroes[id]); });
    var defs = cleanIds.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    var pow = F.calcTeamPower(st, ids || []);
    var title = opts.title || (is12 ? '総力戦 12人編成' : '通常 4人編成');
    var powTxt = '総戦力 ' + U.fmtNum(pow);
    if (typeof opts.comparePow === 'number') {
      var dp = pow - opts.comparePow;
      if (dp !== 0) powTxt += ' (' + (dp > 0 ? '+' : '') + U.fmtNum(dp) + ')';
    }
    shell.appendChild(makeHead(opts.badge || (cleanIds.length + '/' + (is12 ? 12 : 4) + '人'), title, U.h('span', { cls: 'up-pow num-mono', text: powTxt })));

    if (is12) {
      var g12 = U.h('div', { cls: 'up-team-12' });
      for (var i = 0; i < 12; i++) {
        var hid = ids && ids[i];
        var d = hid ? IKAI.DATA_HEROES.MAP[hid] : null;
        var own = hid ? st.heroes[hid] : null;
        var isSel = opts.selSlot === i;
        g12.appendChild(U.h('div', { cls: 'up-t12-cell' + (isSel ? ' is-sel' : '') + (d ? '' : ' is-empty') }, d && own ? [
          U.makeUnitThumb('hero', d.id, 'unit-thumb--xs', 0),
          U.h('div', { cls: 'up-t12-name', text: d.name })
        ] : [
          U.h('span', { cls: 'txt-dim', style: { fontSize: '8px' }, text: '枠' + (i + 1) })
        ]));
      }
      shell.appendChild(g12);
    } else {
      var g4 = U.h('div', { cls: 'up-team-4' });
      for (var j = 0; j < 4; j++) {
        var hid4 = ids && ids[j];
        var d4 = hid4 ? IKAI.DATA_HEROES.MAP[hid4] : null;
        var own4 = hid4 ? st.heroes[hid4] : null;
        var isSel4 = opts.selSlot === j;
        var st4 = (d4 && own4) ? F.calcHeroStats(st, d4.id, j, syns) : null;
        g4.appendChild(U.h('div', { cls: 'up-t4-card' + (isSel4 ? ' is-sel' : '') + (d4 ? '' : ' is-empty') }, d4 && own4 ? [
          U.makeUnitThumb('hero', d4.id, 'unit-thumb--sm', 0, isSel4 ? { animate: 'idle' } : null),
          U.h('div', { cls: 'up-t4-name', text: d4.name }),
          U.starsEl(own4.stars),
          U.h('div', { cls: 'up-t4-pow num-mono txt-sub', text: U.fmtNum(F.calcUnitPower(st4)) })
        ] : [
          U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: '枠' + (j + 1) + ' 空き' })
        ]));
      }
      shell.appendChild(g4);
    }

    // Selected slot rich detail card (fills upper middle cleanly with live stats & ability!)
    if (typeof opts.selSlot === 'number' && ids && ids[opts.selSlot]) {
      var shid = ids[opts.selSlot];
      var sd = IKAI.DATA_HEROES.MAP[shid];
      var sOwn = st.heroes[shid];
      if (sd && sOwn) {
        var ss = F.calcHeroStats(st, shid, opts.selSlot, syns);
        var selEl = C.EL_MAP[sd.el];
        var selRc = C.RACE_MAP[sd.race];
        var selCl = C.CLASS_MAP[sd.cls];
        shell.appendChild(U.h('div', { cls: 'up-sel-card', style: { borderLeftColor: selEl ? selEl.color : 'var(--brass)' } }, [
          U.makeUnitThumb('hero', sd.id, 'unit-thumb--sm', 0, { animate: 'idle' }),
          U.h('div', { cls: 'up-sel-card-body' }, [
            U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
                U.h('span', { cls: 'up-ab-lbl', style: selEl ? { background: selEl.color, marginRight: '0' } : { marginRight: '0' }, text: '枠' + (opts.selSlot + 1) }),
                U.h('strong', { cls: 'txt-gold', style: { fontSize: '10px' }, text: sd.name }),
                U.starsEl(sOwn.stars),
                U.genderChip(sd.gender, true)
              ]),
              U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '9px' }, text: '戦力 ' + U.fmtNum(F.calcUnitPower(ss)) })
            ]),
            U.h('div', { cls: 'up-stat-grid up-stat-grid--4' }, [
              makeStatCell('HP', U.fmtNum(ss.hp || ss.maxHp || 0)),
              makeStatCell('物攻', U.fmtNum(ss.atk || 0)),
              makeStatCell('魔攻', U.fmtNum(ss.mag || 0)),
              makeStatCell('速度', ss.spd || 0),
              makeStatCell('物防', U.fmtNum(ss.def || 0)),
              makeStatCell('魔防', U.fmtNum(ss.mdef || 0)),
              makeStatCell('会心', Math.round((ss.crit || 0) * 100) + '%'),
              makeStatCell('盾削', '+' + (ss.brk || 0))
            ]),
            U.h('div', { cls: 'txt-dim', style: { fontSize: '7.6px', lineHeight: '1.18' }, text: (selEl ? selEl.name : '') + '・' + (selRc ? selRc.name : '') + '・' + (selCl ? selCl.name : '') + (sd.ability ? (' ｜ 固有：' + sd.ability.name + ' — ' + sd.ability.desc) : '') })
          ])
        ]));
      }
    } else if (typeof opts.selSlot === 'number') {
      shell.appendChild(U.h('div', { cls: 'up-sel-card', style: { justifyContent: 'center' } }, [
        U.h('span', { cls: 'txt-dim', style: { fontSize: '9.5px' }, text: '枠' + (opts.selSlot + 1) + ' は空き枠です（下の仲間一覧をタップして配置）' })
      ]));
    } else if (opts.note) {
      shell.appendChild(U.h('div', { cls: 'up-ability-box', text: opts.note }));
    }

    // Active synergies strip (up to 6 chips + total count)
    var synWrap = U.h('div', { cls: 'up-syn-strip' });
    if (syns.length) {
      var lim = is12 ? 6 : 4;
      syns.slice(0, lim).forEach(function (sy) {
        synWrap.appendChild(U.h('div', { cls: 'up-syn-pill' }, [
          U.h('strong', { cls: 'txt-gold', text: sy.name }),
          U.h('span', { cls: 'txt-sub', text: sy.statDesc })
        ]));
      });
      if (syns.length > lim) {
        synWrap.appendChild(U.h('div', { cls: 'up-syn-pill is-more', text: '他 +' + (syns.length - lim) + '種発動中' }));
      }
    } else {
      synWrap.appendChild(U.h('div', { cls: 'txt-dim', style: { fontSize: '9.5px' }, text: '発動シナジーなし（属性・種族・クラス・絆を揃えると全体強化）' }));
    }
    shell.appendChild(U.h('div', { cls: 'up-foot-block' }, [
      U.h('div', { cls: 'up-sec-lbl', text: '発動シナジー（' + syns.length + '種）' }),
      synWrap
    ]));
  }

  // 5. Tutorial Showcase (Upper visual card with full 7-step index map!)
  function buildTutorialShowcase(shell, step, idx, total) {
    shell.appendChild(makeHead(step.tag || '案内', '旅の案内  ' + (idx + 1) + ' / ' + total, U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '9.5px' }, text: Math.round(((idx + 1) / total) * 100) + '%' })));
    var heroId = (step.heroId && IKAI.DATA_HEROES.MAP[step.heroId]) ? step.heroId : IKAI.DATA_HEROES.STARTER_IDS[0];
    var hd = IKAI.DATA_HEROES.MAP[heroId];
    shell.appendChild(U.h('div', { cls: 'up-hero-split', style: { alignItems: 'center', padding: '2px 0' } }, [
      U.h('div', { cls: 'up-portrait-pedestal', style: { borderColor: 'var(--brass-hi)' } }, [
        U.makeUnitThumb('hero', heroId, 'unit-thumb--xxl', 0, { animate: 'idle' })
      ]),
      U.h('div', { cls: 'up-hero-meta', style: { gap: '5px' } }, [
        U.h('div', { cls: 'txt-gold', style: { fontSize: '13px', fontWeight: '800', lineHeight: '1.25' }, text: step.title }),
        step.point ? U.h('div', { cls: 'up-ability-box txt-ok', style: { fontSize: '9.5px', fontWeight: '700' }, text: '要点：' + step.point }) : null,
        hd ? U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '案内役：' + hd.name }) : null
      ])
    ]));
    var allSteps = IKAI.DATA_HELP.TUTORIAL_STEPS || [];
    var mapEl = U.h('div', { cls: 'up-tut-map' });
    for (var mi = 0; mi < allSteps.length; mi++) {
      var stItem = allSteps[mi];
      mapEl.appendChild(U.h('div', { cls: 'up-tut-chip' + (mi === idx ? ' is-now' : (mi < idx ? ' is-done' : '')) }, [
        U.h('span', { cls: 'num-mono', text: mi < idx ? '✓' : (mi === idx ? '▶' : String(mi + 1)) }),
        U.h('span', { text: stItem.title.replace(/^[①-⑦]\s*/, '') })
      ]));
    }
    shell.appendChild(mapEl);
    var segs = U.h('div', { cls: 'up-step-bars' });
    for (var i = 0; i < total; i++) {
      segs.appendChild(U.h('span', { cls: 'up-step-seg' + (i === idx ? ' is-now' : (i < idx ? ' is-done' : '')) }));
    }
    shell.appendChild(U.h('div', { cls: 'up-foot-block' }, [
      U.h('div', { cls: 'up-sec-lbl', text: '案内の進み具合' }),
      segs
    ]));
  }

  // 6. Help Quick Reference Showcase (Affinity / Status colors / Quality table — zero overflow!)
  function buildHelpShowcase(shell, secIdx) {
    var secs = IKAI.DATA_HELP.HELP_SECTIONS;
    var sec = secs[secIdx] || secs[0];
    shell.appendChild(makeHead('早見表', sec.title, U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: (secIdx + 1) + ' / ' + secs.length })));

    if (secIdx === 0) {
      shell.appendChild(U.h('div', { cls: 'up-card-grid2' }, [
        U.h('div', { cls: 'up-mini-panel' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '三すくみ（1.25倍 / 0.80倍）' }),
          U.h('div', { cls: 'up-affinity-row' }, [
            U.h('span', { cls: 'el-fire', text: '炎' }), U.h('span', { cls: 'txt-dim', text: '▶' }),
            U.h('span', { cls: 'el-wind', text: '風' }), U.h('span', { cls: 'txt-dim', text: '▶' }),
            U.h('span', { cls: 'el-water', text: '水' }), U.h('span', { cls: 'txt-dim', text: '▶' }),
            U.h('span', { cls: 'el-fire', text: '炎' })
          ])
        ]),
        U.h('div', { cls: 'up-mini-panel' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '相互有利（1.20倍）・等倍' }),
          U.h('div', { cls: 'up-affinity-row' }, [
            U.h('span', { cls: 'el-light', text: '光' }), U.h('span', { cls: 'txt-gold', text: '⇔' }),
            U.h('span', { cls: 'el-dark', text: '闇' }), U.h('span', { cls: 'txt-dim', text: '｜' }),
            U.h('span', { cls: 'el-neutral', text: '無 1.0×' })
          ])
        ])
      ]));
      shell.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--3' }, [
        makeStatCell('BREAK被傷', '1.50倍'),
        makeStatCell('同時攻撃', 'なし'),
        makeStatCell('戦闘倍速', '×1/×2/×3')
      ]));
      shell.appendChild(U.h('div', { cls: 'up-mini-panel' }, [
        U.h('div', { cls: 'up-sec-lbl', text: 'BOSS 行動妨害の耐性変化（耐性中も盾削り+2＆遅延）' }),
        U.h('div', { cls: 'up-dr-steps num-mono' }, [
          U.h('div', { cls: 'up-dr-pill txt-ok', style: { borderColor: '#54cf8a' }, text: '初回 100%' }),
          U.h('div', { cls: 'up-dr-pill txt-gold', style: { borderColor: '#f2cf5c' }, text: '2回 50%' }),
          U.h('div', { cls: 'up-dr-pill txt-warn', style: { borderColor: '#f29f3d' }, text: '3回 25%' }),
          U.h('div', { cls: 'up-dr-pill txt-bad', style: { borderColor: '#ef6347' }, text: '以後 0%' })
        ])
      ]));
      shell.appendChild(U.h('div', { cls: 'up-list-compact' }, [
        U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: '#4fb3eb' } }, [
          U.h('strong', { style: { color: '#4fb3eb', minWidth: '64px' }, text: '行軍と戦闘' }),
          U.h('span', { cls: 'txt-sub', style: { fontSize: '8.3px' }, text: '通常・記録棚の待機行軍は等速(×1)。戦闘中の移動・攻防は倍速連動。' })
        ]),
        U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: '#ffe082' } }, [
          U.h('strong', { cls: 'txt-gold', style: { minWidth: '64px' }, text: '交戦中固定' }),
          U.h('span', { cls: 'txt-sub', style: { fontSize: '8.3px' }, text: '戦闘中は他タブ移動不可。自動周回OFFで決着後にロック解除。' })
        ]),
        U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: '#54cf8a' } }, [
          U.h('strong', { cls: 'txt-ok', style: { minWidth: '64px' }, text: '行動上限' }),
          U.h('span', { cls: 'txt-sub', style: { fontSize: '8.3px' }, text: '通常 240行動 ／ 総力戦 320行動。満了時は引き分け帰還。' })
        ])
      ]));
    } else if (secIdx === 1) {
      var cats = [
        ['行動妨害', '紫枠・5種', '#b676f2', '気絶・凍結・睡眠・拘束・沈黙'],
        ['継続被害', '橙枠・4種', '#f29f3d', '火傷・凍傷・出血・呪毒'],
        ['弱体', '赤枠・5種', '#ef6347', '破甲・魔蝕・衰弱・鈍足・脆弱'],
        ['BREAK', '金枠・1種', '#ffd65c', '盾破砕・行動遅延・被傷1.5倍'],
        ['強化', '緑枠・12種', '#54cf8a', '攻魔防速UP・再生・鉄壁・浄護等']
      ];
      var cg = U.h('div', { cls: 'up-list-compact' });
      cats.forEach(function (c) {
        cg.appendChild(U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: c[2] } }, [
          U.h('strong', { style: { color: c[2], minWidth: '58px' }, text: c[0] }),
          U.h('span', { cls: 'txt-gold', style: { minWidth: '52px', fontSize: '8.5px' }, text: c[1] }),
          U.h('span', { cls: 'txt-sub', style: { fontSize: '8.5px' }, text: c[3] })
        ]));
      });
      shell.appendChild(cg);
    } else if (secIdx === 2) {
      var qg = U.h('div', { cls: 'up-list-compact' });
      C.QUALITIES.forEach(function (q) {
        qg.appendChild(U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: q.color } }, [
          U.h('strong', { style: { color: q.color, minWidth: '28px' }, text: q.name }),
          U.h('span', { cls: 'num-mono txt-main', style: { minWidth: '46px' }, text: '×' + q.mult.toFixed(2) }),
          U.h('span', { cls: 'num-mono txt-sub', style: { minWidth: '56px', fontSize: '8.5px' }, text: '売欠片 ' + q.shard }),
          U.h('span', { cls: q.canBreak ? 'txt-gold' : 'txt-dim', style: { fontSize: '8.5px' }, text: q.canBreak ? '極突破・特大固有補正' : '基礎倍率' })
        ]));
      });
      shell.appendChild(qg);
    } else {
      var list = U.h('div', { cls: 'up-list-compact' });
      sec.items.slice(0, 5).forEach(function (it) {
        list.appendChild(U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: 'var(--brass)' } }, [
          U.h('strong', { cls: 'txt-gold', style: { minWidth: '94px', fontSize: '9px' }, text: it[0] }),
          U.h('span', { cls: 'txt-sub', style: { fontSize: '8.3px' }, text: it[1] })
        ]));
      });
      shell.appendChild(list);
    }
    shell.appendChild(U.h('div', { cls: 'up-foot-block' }, [
      U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '下の見出しから各項目を切り替えながら確認できます' })
    ]));
  }

  IKAI.UPPER = Object.freeze({
    show: show,
    clearBase: clearBase,
    showSheet: showSheet,
    clearSheet: clearSheet,
    clearAll: clearAll,
    refresh: applyStage,
    makeHead: makeHead,
    makeStatCell: makeStatCell,
    makeResRow: makeResRow,
    makeProgBar: makeProgBar,
    makeSkillList: makeSkillList,
    formatEquipLines: formatEquipLines,
    elColor: elColor,
    buildHeroShowcase: buildHeroShowcase,
    buildFoeShowcase: buildFoeShowcase,
    buildEquipShowcase: buildEquipShowcase,
    buildTeamShowcase: buildTeamShowcase,
    buildTutorialShowcase: buildTutorialShowcase,
    buildHelpShowcase: buildHelpShowcase
  });
})(window);
