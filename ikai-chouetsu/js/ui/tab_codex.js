/* 異界超越 — Tab 4: 図鑑 (Heroes 28, Foes 24+26 BOSS, Equip 56, Synergies 22, Statuses 27!)
 * STRICT: The ONLY place where `lore` flavor text is shown! ZERO stat bonuses! ZERO meta wording! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var subTab = 'heroes';
  var foeFilter = 'all';     // 'all' | 'normal' | 'boss'
  var statusFilter = 'all';  // 'all' | 'cc' | 'dot' | 'debuff' | 'break' | 'buff'

  function openHeroCodexSheet(def) {
    var owned = Boolean(IKAI.STATE.get().heroes[def.id]);
    IKAI.SHELL.openSheet('仲間図鑑：' + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.makeUnitThumb('hero', def.id, 'unit-thumb--lg'),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '15px' }, text: def.name }),
              U.starsEl(def.initStars),
              owned ? U.h('span', { cls: 'tag-chip txt-ok', text: '加入済' }) : U.h('span', { cls: 'tag-chip txt-dim', text: '未加入' })
            ]),
            U.h('div', { cls: 'txt-gold', style: { fontSize: '11px', margin: '2px 0' }, text: def.title }),
            U.h('div', { cls: 'row-wrap', style: { gap: '4px', marginTop: '2px' } }, [
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + def.el }, [U.elIcoEl(def.el, true), C.EL_MAP[def.el].name]),
              U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(def.race, true), C.RACE_MAP[def.race].name]),
              U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(def.cls, true), C.CLASS_MAP[def.cls].name])
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '3px' }, text: '加入：' + def.obtain + ' / 欠片：' + def.shardSource })
          ])
        ]),
        U.h('div', { style: { marginTop: '8px', padding: '7px 9px', background: 'rgba(10,12,18,0.52)', borderLeft: '3px solid var(--brass)', lineHeight: '1.58', fontSize: '11.5px' }, text: def.lore })
      ]));

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '初期基礎能力' }));
      box.appendChild(U.h('div', { cls: 'stat-table' }, [
        U.h('div', { cls: 'stat-cell', text: 'HP ' + U.fmtNum(def.base.hp) }),
        U.h('div', { cls: 'stat-cell', text: '物攻 ' + U.fmtNum(def.base.atk) }),
        U.h('div', { cls: 'stat-cell', text: '魔攻 ' + U.fmtNum(def.base.mag) }),
        U.h('div', { cls: 'stat-cell', text: '物防 ' + U.fmtNum(def.base.def) }),
        U.h('div', { cls: 'stat-cell', text: '魔防 ' + U.fmtNum(def.base.mdef) }),
        U.h('div', { cls: 'stat-cell', text: '速度 ' + def.base.spd }),
        U.h('div', { cls: 'stat-cell', text: '会心 ' + U.fmtPct(def.base.crit) }),
        U.h('div', { cls: 'stat-cell', text: '破砕 ' + def.base.brk })
      ]));

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '固有アビリティ・技' }));
      box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '6px 8px' } }, [
        U.h('strong', { cls: 'txt-gold', text: '固有：' + def.ability.name }),
        U.h('div', { cls: 'txt-sub', style: { fontSize: '11px', marginTop: '2px' }, text: def.ability.desc })
      ]));
      def.skills.forEach(function (sk, si) {
        var skIco = sk.dmgType === 'mag' ? U.icoEl(11, 0, true) : sk.dmgType === 'heal' ? U.statusIcoEl('regen', 14) : sk.dmgType === 'buff' ? U.statusIcoEl('atkUp', 14) : U.icoEl(10, 0, true);
        box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '4px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: 'row-wrap', style: { gap: '4px' } }, [skIco, '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + '：' + sk.name]),
            U.h('span', { cls: 'tag-chip num-mono', text: (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' / 待機' + sk.ct + ' / 盾-' + sk.brk })
          ]),
          U.h('div', { cls: 'txt-sub', style: { fontSize: '11px', marginTop: '2px' }, text: sk.desc })
        ]));
      });
    }, 'codex_hero_' + def.id);
  }

  function openFoeCodexSheet(def) {
    var catName = !def.isBoss ? '通常敵' : ({ normal: '通常・BOSS', event: 'イベント・BOSS', tower: '塔・BOSS', raid: 'レイド・BOSS', assault: '総力戦・BOSS' }[def.cat] || 'BOSS');
    IKAI.SHELL.openSheet((def.isBoss ? 'BOSS図鑑：' : '敵図鑑：') + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate ' + (def.isBoss ? 'info-plate--boss' : 'info-plate--codex') }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.makeUnitThumb(def.isBoss ? 'boss' : 'enemy', def.id, def.isBoss ? 'unit-thumb--boss-lg' : 'unit-thumb--lg'),
          U.h('div', { style: { flex: '1 1 150px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '14.5px' }, text: def.name }),
              U.h('span', { cls: 'tag-chip' + (def.isBoss ? ' tag-chip--boss' : ''), text: catName })
            ]),
            U.h('div', { cls: 'row-wrap', style: { gap: '4px', marginTop: '4px' } }, [
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + def.el }, [U.elIcoEl(def.el, true), C.EL_MAP[def.el].name]),
              U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(def.race, true), C.RACE_MAP[def.race].name]),
              U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(def.cls, true), C.CLASS_MAP[def.cls].name]),
              U.h('span', { cls: 'tag-chip num-mono', text: '盾 ' + def.base.shield })
            ])
          ])
        ]),
        U.h('div', { style: { marginTop: '8px', padding: '7px 9px', background: 'rgba(10,12,18,0.52)', borderLeft: '3px solid ' + (def.isBoss ? '#e05d4d' : 'var(--brass)'), lineHeight: '1.58', fontSize: '11.5px' }, text: def.lore })
      ]));

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '基礎能力' }));
      box.appendChild(U.h('div', { cls: 'stat-table' }, [
        U.h('div', { cls: 'stat-cell', text: 'HP ' + U.fmtNum(def.base.hp) }),
        U.h('div', { cls: 'stat-cell', text: '物攻 ' + U.fmtNum(def.base.atk) }),
        U.h('div', { cls: 'stat-cell', text: '魔攻 ' + U.fmtNum(def.base.mag) }),
        U.h('div', { cls: 'stat-cell', text: '物防 ' + U.fmtNum(def.base.def) }),
        U.h('div', { cls: 'stat-cell', text: '魔防 ' + U.fmtNum(def.base.mdef) }),
        U.h('div', { cls: 'stat-cell', text: '速度 ' + def.base.spd })
      ]));

      if (def.res && Object.keys(def.res).length) {
        var rRow = U.h('div', { cls: 'row-wrap', style: { marginTop: '5px' } });
        Object.keys(def.res).forEach(function (ek) {
          var v = def.res[ek];
          if (!v || !C.EL_MAP[ek]) return;
          rRow.appendChild(U.h('span', { cls: 'tag-chip ' + (v > 0 ? 'txt-sub' : 'txt-ok') }, [
            U.elIcoEl(ek, true),
            C.EL_MAP[ek].name + (v > 0 ? '耐性+' : '弱点') + Math.round(Math.abs(v) * 100) + '%'
          ]));
        });
        box.appendChild(rRow);
      }

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '使用技' }));
      def.skills.forEach(function (sk) {
        var fxIcons = (sk.fx || []).map(function (ef) { return U.statusIcoEl(ef.id, 14); });
        box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '3px', fontSize: '11px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { text: sk.name + (sk.isUlt ? ' ★強撃' : '') }),
            U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, fxIcons.concat([
              U.h('span', { cls: 'tag-chip num-mono', text: (sk.dmgType === 'mag' ? '魔法 ' : sk.dmgType === 'phys' ? '物理 ' : '補助 ') + (sk.mult > 0 ? U.fmtMult(sk.mult) : '') + (sk.hits > 1 ? '×' + sk.hits : '') + ' / 待機' + sk.ct })
            ]))
          ])
        ]));
      });
    }, 'codex_foe_' + def.id);
  }

  function openEquipCodexSheet(def) {
    var sDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var sl = C.SLOT_MAP[def.slot];
    IKAI.SHELL.openSheet('装備図鑑：' + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.equipIconEl(sl.idx, def.ico, 4),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('strong', { style: { fontSize: '14.5px' }, text: def.name }),
            U.h('div', { cls: 'card-meta', style: { marginTop: '3px' } }, [
              U.h('span', { cls: 'tag-chip' }, [U.icoEl(sl.ico[0], sl.ico[1], true), sl.name]),
              U.h('span', { cls: 'tag-chip', text: sDef.name + '系列' }),
              U.h('span', { text: sDef.source })
            ])
          ])
        ]),
        U.h('div', { style: { marginTop: '8px', padding: '7px 9px', background: 'rgba(10,12,18,0.52)', borderLeft: '3px solid var(--brass)', lineHeight: '1.58', fontSize: '11.5px' }, text: def.lore })
      ]));
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { fontSize: '11px' } }, [
        U.h('strong', { cls: 'txt-gold', text: sDef.name + ' セット効果' }),
        U.h('div', { text: '2箇所：' + sDef.s2.desc }),
        U.h('div', { text: '4箇所：' + sDef.s4.desc })
      ]));
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '品質ごとの ☆ 基礎性能' }));
      C.QUALITIES.forEach(function (q) {
        var es = IKAI.FORMULAS.calcEquipStats({ id: def.id, quality: q.id, stars: 1 });
        var tx = [];
        if (es.flat.hp) tx.push('HP+' + es.flat.hp);
        if (es.flat.atk) tx.push('物攻+' + es.flat.atk);
        if (es.flat.mag) tx.push('魔攻+' + es.flat.mag);
        if (es.flat.def) tx.push('物防+' + es.flat.def);
        if (es.flat.mdef) tx.push('魔防+' + es.flat.mdef);
        if (es.flat.spd) tx.push('速度+' + es.flat.spd);
        box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '3px', fontSize: '11px' } }, [
          U.h('span', { cls: 'tag-chip tag-chip--q' + q.id, style: { marginRight: '6px' }, text: q.name }),
          U.h('span', { cls: 'num-mono', text: tx.join(' / ') }),
          U.h('div', { cls: 'txt-dim', style: { fontSize: '10px', marginTop: '2px' }, text: '個性：' + q.trait })
        ]));
      });
    }, 'codex_eq_' + def.id);
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);

    var hOwn = Object.keys(st.codex.heroes).length;
    var fSeen = Object.keys(st.codex.foes).length;
    var eSeen = Object.keys(st.codex.equips).length;
    var fTotal = IKAI.DATA_ENEMIES.LIST.length + IKAI.DATA_BOSSES.LIST.length;

    // 5 equal columns — ZERO horizontal clipping on 375px screens!
    var bar = U.h('div', { cls: 'sub-tab-bar sub-tab-bar--grid5' });
    [
      ['heroes',    '仲間',     hOwn + '/28'],
      ['foes',      '敵',       fSeen + '/' + fTotal],
      ['equips',    '装備',     eSeen + '/56'],
      ['synergies', 'シナジー', String(IKAI.DATA_SYNERGIES.LIST.length)],
      ['statuses',  '状態異常', String(C.STATUS_CODEX_LIST.length)]
    ].forEach(function (t) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === t[0] ? ' is-active' : ''),
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = t[0]; render(container); }
      }, [
        U.h('span', { text: t[1] }),
        U.h('span', { cls: 'sub-tab-cnt num-mono', text: t[2] })
      ]));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('codex_' + subTab);
    var box = sv.body;

    if (subTab === 'heroes') {
      var sortedH = U.sortHeroes(IKAI.DATA_HEROES.LIST);
      sortedH.forEach(function (d) {
        var seen = Boolean(st.heroes[d.id]);
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openHeroCodexSheet(d); }
        }, [
          U.makeUnitThumb('hero', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              U.starsEl(d.initStars),
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '加入済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name])
            ])
          ]),
          U.h('span', { cls: 'tap-chip', text: '詳細 ▶' })
        ]));
      });
    } else if (subTab === 'foes') {
      var fBar = U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } });
      [['all', '全て(50)'], ['normal', '通常敵(24)'], ['boss', 'BOSS(26)']].forEach(function (p) {
        fBar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (foeFilter === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); foeFilter = p[0]; render(container); }
        }));
      });
      box.appendChild(fBar);

      var allF = U.sortFoes(IKAI.DATA_ENEMIES.LIST.concat(IKAI.DATA_BOSSES.LIST));
      if (foeFilter === 'normal') allF = allF.filter(function (x) { return !x.isBoss; });
      if (foeFilter === 'boss') allF = allF.filter(function (x) { return x.isBoss; });
      allF.forEach(function (d) {
        var seen = Boolean(st.codex.foes[d.id]);
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (d.isBoss ? ' is-boss' : '') + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openFoeCodexSheet(d); }
        }, [
          U.makeUnitThumb(d.isBoss ? 'boss' : 'enemy', d.id, d.isBoss ? 'unit-thumb--boss' : ''),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              d.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null,
              U.h('span', { cls: 'card-name', text: d.name }),
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '遭遇済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name]),
              U.h('span', { cls: 'num-mono', text: '盾 ' + d.base.shield })
            ])
          ]),
          U.h('span', { cls: 'tap-chip', text: '詳細 ▶' })
        ]));
      });
    } else if (subTab === 'equips') {
      var sortedE = U.sortEquipDefs(IKAI.DATA_EQUIP.LIST);
      sortedE.forEach(function (d) {
        var seen = Boolean(st.codex.equips[d.id]);
        var sl = C.SLOT_MAP[d.slot];
        var sDef = IKAI.DATA_EQUIP.SET_MAP[d.setId];
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openEquipCodexSheet(d); }
        }, [
          U.equipIconEl(sl.idx, d.ico, seen ? 2 : 0),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              d.isEvent ? U.h('span', { cls: 'tag-chip txt-gold', text: 'イベント' }) : null,
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '入手済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.icoEl(sl.ico[0], sl.ico[1], true), sl.name]),
              U.h('span', { text: sDef.name + '系列' }),
              U.h('span', { cls: 'txt-dim', text: sDef.source })
            ])
          ]),
          U.h('span', { cls: 'tap-chip', text: '詳細 ▶' })
        ]));
      });
    } else if (subTab === 'synergies') {
      var activeDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
      var activeIds = IKAI.DATA_SYNERGIES.evaluate(activeDefs).map(function (s) { return s.id; });
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '属性・種族・クラス・絆の組み合わせで発動する全22種の編成シナジー一覧。' }));
      IKAI.DATA_SYNERGIES.LIST.forEach(function (sy) {
        var on = activeIds.indexOf(sy.id) >= 0;
        box.appendChild(U.h('div', { cls: 'info-plate' + (on ? ' info-plate--brass' : ''), style: { padding: '6px 9px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: on ? 'txt-gold' : '', text: '[' + sy.cat + '] ' + sy.name }),
            on ? U.h('span', { cls: 'tag-chip txt-ok', text: '発動中' }) : null
          ]),
          U.h('div', { cls: 'txt-sub', style: { fontSize: '11px', marginTop: '2px' }, text: '条件：' + sy.condText }),
          U.h('div', { cls: 'txt-ok', style: { fontSize: '11px' }, text: '効果：' + sy.statDesc })
        ]));
      });
    } else {
      // NEW: Status Codex (all 26 statuses + BREAK = 27 unique text-free 16x16 icons!)
      var sBar = U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } });
      [
        ['all', '全て(27)'],
        ['cc', '行動妨害(5)'],
        ['dot', '継続被害(4)'],
        ['debuff', '弱体(5)'],
        ['break', 'BREAK(1)'],
        ['buff', '強化(12)']
      ].forEach(function (p) {
        sBar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (statusFilter === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); statusFilter = p[0]; render(container); }
        }));
      });
      box.appendChild(sBar);
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { fontSize: '11px' }, text: '戦闘中の状態異常・強化は文字を使わず下記の絵印のみで表示されます。枠の色（紫=妨害 / 橙=継続 / 赤=弱体 / 金=BREAK / 緑=強化）でも区別できます。' }));

      var list = C.STATUS_CODEX_LIST.filter(function (s) {
        return statusFilter === 'all' || s.kind === statusFilter;
      });
      list.forEach(function (sd) {
        box.appendChild(U.h('div', { cls: 'card-item', style: { alignItems: 'flex-start' } }, [
          U.h('div', { cls: 'st-codex-box st-ico-btn--' + sd.kind }, U.statusIcoEl(sd.id, 32)),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { color: sd.color, fontSize: '13px' }, text: sd.name }),
              U.h('span', { cls: 'tag-chip', text: C.STATUS_KIND_LABEL[sd.kind] || '' }),
              sd.hard ? U.h('span', { cls: 'tag-chip txt-warn', text: 'BOSS耐性逓減' }) : null
            ]),
            U.h('div', { style: { fontSize: '11.5px', color: 'var(--text-main)' }, text: sd.desc }),
            sd.note ? U.h('div', { cls: 'txt-dim', style: { fontSize: '10.5px', lineHeight: '1.38' }, text: sd.note }) : null
          ])
        ]));
      });
    }

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('codex', render);
})(window);
