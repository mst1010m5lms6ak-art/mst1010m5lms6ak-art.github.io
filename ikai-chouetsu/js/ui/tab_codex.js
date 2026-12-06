/* 異界超越 — Tab 3: 図鑑 (Heroes 34, Foes 24+26 BOSS, Equip 56, Synergies 22, Statuses 27)
 * ZERO vertical scroll on all 3 detail sheets (hero / foe / equip)!
 * STRICT: The ONLY place where `lore` flavor text is shown! ZERO stat bonuses! ZERO meta wording! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var subTab = 'heroes';
  var foeFilter = 'all';     // 'all' | 'normal' | 'boss'
  var statusFilter = 'all';  // 'all' | 'cc' | 'dot' | 'debuff' | 'break' | 'buff'

  // ZERO-SCROLL Hero Detail Sheet (profile+lore / skills compact segmented switch!)
  function openHeroCodexSheet(def) {
    var owned = Boolean(IKAI.STATE.get().heroes[def.id]);
    var view = 'info'; // 'info' | 'skills'
    function show() {
      IKAI.SHELL.openSheet('仲間図鑑：' + def.name, function (box) {
        // Header portrait & identity
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex', style: { padding: '6px 8px', marginBottom: '0', flex: '0 0 auto' } }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center', flexWrap: 'nowrap' } }, [
            U.makeUnitThumb('hero', def.id, 'unit-thumb--lg'),
            U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
              U.h('div', { cls: 'card-title-row', style: { gap: '4px' } }, [
                U.h('strong', { style: { fontSize: '14px' }, text: def.name }),
                U.starsEl(def.initStars),
                owned ? U.h('span', { cls: 'tag-chip txt-ok', text: '加入済' }) : U.h('span', { cls: 'tag-chip txt-dim', text: '未加入' })
              ]),
              U.h('div', { cls: 'txt-gold', style: { fontSize: '10.5px', margin: '1px 0' }, text: def.title }),
              U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '2px' } }, [
                U.h('span', { cls: 'tag-chip tag-chip--el el-' + def.el }, [U.elIcoEl(def.el), C.EL_MAP[def.el].name]),
                U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(def.race), C.RACE_MAP[def.race].name]),
                U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(def.cls), C.CLASS_MAP[def.cls].name])
              ]),
              U.h('div', { cls: 'txt-sub', style: { fontSize: '9.5px', marginTop: '2px' }, text: '加入：' + def.obtain })
            ])
          ])
        ]));

        // Compact 2-tab switch (guarantees zero vertical scroll on 375x812!)
        box.appendChild(U.h('div', { cls: 'grid-2', style: { gap: '4px', flex: '0 0 auto' } }, [
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs' + (view === 'info' ? ' is-active' : ''), text: '来歴・能力',
            onClick: function () { IKAI.AUDIO.play('tap'); view = 'info'; show(); }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs' + (view === 'skills' ? ' is-active' : ''), text: '固有・技',
            onClick: function () { IKAI.AUDIO.play('tap'); view = 'skills'; show(); }
          })
        ]));

        if (view === 'info') {
          box.appendChild(U.h('div', {
            cls: 'info-plate info-plate--codex',
            style: { marginBottom: '0', padding: '7px 9px', lineHeight: '1.52', fontSize: '11px', flex: '0 0 auto' },
            text: def.lore
          }));
          box.appendChild(U.h('div', { cls: 'stat-mini-grid', style: { flex: '0 0 auto' } }, [
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: 'HP' }), U.h('strong', { cls: 'num-mono', text: U.fmtNum(def.base.hp) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '物攻' }), U.h('strong', { cls: 'num-mono', text: U.fmtNum(def.base.atk) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '魔攻' }), U.h('strong', { cls: 'num-mono', text: U.fmtNum(def.base.mag) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '速度' }), U.h('strong', { cls: 'num-mono', text: String(def.base.spd) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '物防' }), U.h('strong', { cls: 'num-mono', text: U.fmtNum(def.base.def) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '魔防' }), U.h('strong', { cls: 'num-mono', text: U.fmtNum(def.base.mdef) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '会心' }), U.h('strong', { cls: 'num-mono', text: U.fmtPct(def.base.crit) })]),
            U.h('div', { cls: 'stat-mini-cell' }, [U.h('div', { cls: 'txt-dim', text: '破砕' }), U.h('strong', { cls: 'num-mono', text: String(def.base.brk) })])
          ]));
          box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '0', fontSize: '10.5px' } }, [
            U.h('strong', { cls: 'txt-gold', text: '固有：' + def.ability.name }),
            U.h('div', { cls: 'txt-sub', style: { marginTop: '1px', lineHeight: '1.32' }, text: def.ability.desc })
          ]));
        } else {
          box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '4px 8px', marginBottom: '0', fontSize: '10px' } }, [
            U.h('strong', { cls: 'txt-gold', text: '固有：' + def.ability.name + '　' }),
            U.h('span', { cls: 'txt-sub', text: def.ability.desc })
          ]));
          def.skills.forEach(function (sk, si) {
            var skIco = sk.dmgType === 'mag' ? U.icoEl(11, 0) : sk.dmgType === 'heal' ? U.statusIcoEl('regen') : sk.dmgType === 'buff' ? U.statusIcoEl('atkUp') : U.icoEl(10, 0);
            box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '4px 7px', marginBottom: '0', fontSize: '10px', flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'center' } }, [
              U.h('div', { cls: 'row-between' }, [
                U.h('strong', { cls: 'row-wrap', style: { gap: '3px', fontSize: '10.5px' } }, [skIco, '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + ' ' + sk.name]),
                U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '9px' }, text: (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' CT' + sk.ct + ' 盾-' + sk.brk })
              ]),
              U.h('div', { cls: 'txt-sub', style: { fontSize: '9.5px', marginTop: '1px', lineHeight: '1.28' }, text: sk.desc })
            ]));
          });
        }
      }, null, { noScroll: true });
    }
    show();
  }

  // ZERO-SCROLL Foe / BOSS Detail Sheet (STRICT square thumb for BOSS too!)
  function openFoeCodexSheet(def) {
    var catName = !def.isBoss ? '通常敵' : ({ normal: '通常 BOSS', event: 'イベント BOSS', tower: '塔 BOSS', raid: 'レイド BOSS', assault: '総力戦 BOSS' }[def.cat] || 'BOSS');
    IKAI.SHELL.openSheet((def.isBoss ? 'BOSS図鑑：' : '敵図鑑：') + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate ' + (def.isBoss ? 'info-plate--boss' : 'info-plate--codex'), style: { padding: '6px 8px', marginBottom: '0', flex: '0 0 auto' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center', flexWrap: 'nowrap' } }, [
          U.makeUnitThumb(def.isBoss ? 'boss' : 'enemy', def.id, def.isBoss ? 'unit-thumb--boss-lg' : 'unit-thumb--lg'),
          U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '13px' }, text: def.name }),
              U.h('span', { cls: 'tag-chip' + (def.isBoss ? ' tag-chip--boss' : ''), text: catName })
            ]),
            U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '3px' } }, [
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + def.el }, [U.elIcoEl(def.el), C.EL_MAP[def.el].name]),
              U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(def.race), C.RACE_MAP[def.race].name]),
              U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(def.cls), C.CLASS_MAP[def.cls].name]),
              U.h('span', { cls: 'tag-chip num-mono', text: '盾 ' + def.base.shield })
            ])
          ])
        ]),
        U.h('div', { style: { marginTop: '5px', padding: '4px 7px', background: 'rgba(8,10,16,0.52)', borderLeft: '3px solid ' + (def.isBoss ? '#e05d4d' : 'var(--brass)'), lineHeight: '1.38', fontSize: '10.5px' }, text: def.lore })
      ]));

      box.appendChild(U.h('div', { cls: 'stat-mini-grid', style: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', flex: '0 0 auto' } }, [
        U.h('div', { cls: 'stat-mini-cell', text: 'HP ' + U.fmtNum(def.base.hp) }),
        U.h('div', { cls: 'stat-mini-cell', text: '物攻 ' + U.fmtNum(def.base.atk) }),
        U.h('div', { cls: 'stat-mini-cell', text: '魔攻 ' + U.fmtNum(def.base.mag) }),
        U.h('div', { cls: 'stat-mini-cell', text: '物防 ' + U.fmtNum(def.base.def) }),
        U.h('div', { cls: 'stat-mini-cell', text: '魔防 ' + U.fmtNum(def.base.mdef) }),
        U.h('div', { cls: 'stat-mini-cell', text: '速度 ' + def.base.spd })
      ]));

      if (def.res && Object.keys(def.res).length) {
        var rRow = U.h('div', { cls: 'row-wrap', style: { gap: '3px', flex: '0 0 auto' } });
        Object.keys(def.res).forEach(function (ek) {
          var v = def.res[ek];
          if (!v || !C.EL_MAP[ek]) return;
          rRow.appendChild(U.h('span', { cls: 'tag-chip ' + (v > 0 ? 'txt-sub' : 'txt-ok'), style: { fontSize: '9px' } }, [
            U.elIcoEl(ek),
            C.EL_MAP[ek].name + (v > 0 ? '耐性+' : '弱点') + Math.round(Math.abs(v) * 100) + '%'
          ]));
        });
        box.appendChild(rRow);
      }

      var skWrap = U.h('div', { style: { display: 'flex', flexDirection: 'column', gap: '3px', flex: '1 1 0', minHeight: '0' } });
      def.skills.forEach(function (sk) {
        var fxIcons = (sk.fx || []).map(function (ef) { return U.statusIcoEl(ef.id); });
        skWrap.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '3px 7px', marginBottom: '0', fontSize: '10px', flex: '1 1 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' } }, [
          U.h('strong', { text: sk.name + (sk.isUlt ? ' ★強撃' : '') }),
          U.h('div', { cls: 'row-wrap', style: { gap: '2px', flexWrap: 'nowrap' } }, fxIcons.concat([
            U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '9px' }, text: (sk.dmgType === 'mag' ? '魔' : sk.dmgType === 'phys' ? '物' : '補') + (sk.mult > 0 ? U.fmtMult(sk.mult) : '') + (sk.hits > 1 ? '×' + sk.hits : '') + ' CT' + sk.ct })
          ]))
        ]));
      });
      box.appendChild(skWrap);
    }, null, { noScroll: true });
  }

  // ZERO-SCROLL Equipment Detail Sheet (all 5 qualities + lore + set bonus cleanly fitted!)
  function openEquipCodexSheet(def) {
    var sDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var sl = C.SLOT_MAP[def.slot];
    var haveShards = (IKAI.STATE.get().equipShards && IKAI.STATE.get().equipShards[def.id]) || 0;
    IKAI.SHELL.openSheet('装備図鑑：' + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex', style: { padding: '6px 8px', marginBottom: '0', flex: '0 0 auto' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center', flexWrap: 'nowrap' } }, [
          U.equipIconEl(sl.idx, def.ico, 4),
          U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('strong', { style: { fontSize: '13.5px' }, text: def.name }),
              U.h('span', { cls: 'tag-chip num-mono txt-gold', text: '欠片 ' + U.fmtNum(haveShards) })
            ]),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px', fontSize: '10px' } }, [
              U.h('span', { cls: 'tag-chip' }, [U.icoEl(sl.ico[0], sl.ico[1]), sl.name]),
              U.h('span', { cls: 'tag-chip', text: sDef.name + '系列' }),
              U.h('span', { text: sDef.source })
            ])
          ])
        ]),
        U.h('div', { style: { marginTop: '5px', padding: '4px 7px', background: 'rgba(8,10,16,0.52)', borderLeft: '3px solid var(--brass)', lineHeight: '1.35', fontSize: '10.5px' }, text: def.lore })
      ]));

      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '4px 8px', marginBottom: '0', fontSize: '10px', flex: '0 0 auto' } }, [
        U.h('div', { text: '2箇所：' + sDef.s2.desc }),
        U.h('div', { text: '4箇所：' + sDef.s4.desc })
      ]));

      var qList = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(5, minmax(0, 1fr))', gap: '2px' } });
      C.QUALITIES.forEach(function (q) {
        var es = IKAI.FORMULAS.calcEquipStats({ id: def.id, quality: q.id, stars: 1 });
        var tx = [];
        if (es.flat.hp) tx.push('HP+' + es.flat.hp);
        if (es.flat.atk) tx.push('攻+' + es.flat.atk);
        if (es.flat.mag) tx.push('魔+' + es.flat.mag);
        if (es.flat.def) tx.push('防+' + es.flat.def);
        if (es.flat.mdef) tx.push('魔防+' + es.flat.mdef);
        if (es.flat.spd) tx.push('速+' + es.flat.spd);
        qList.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '2px 7px', marginBottom: '0', fontSize: '9.5px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' } }, [
          U.h('span', { cls: 'row-wrap', style: { gap: '4px', flexWrap: 'nowrap' } }, [
            U.h('span', { cls: 'tag-chip tag-chip--q' + q.id, text: q.name }),
            U.h('span', { cls: 'num-mono', text: tx.join(' ') })
          ]),
          U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: q.trait + ' / 売欠片' + q.shard })
        ]));
      });
      box.appendChild(qList);
    }, null, { noScroll: true });
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);

    var hTotal = IKAI.DATA_HEROES.LIST.length;
    var hOwn = Object.keys(st.codex.heroes).length;
    var fSeen = Object.keys(st.codex.foes).length;
    var eSeen = Object.keys(st.codex.equips).length;
    var fTotal = IKAI.DATA_ENEMIES.LIST.length + IKAI.DATA_BOSSES.LIST.length;

    var bar = U.h('div', { cls: 'sub-tab-bar sub-tab-bar--grid5' });
    [
      ['heroes',    '仲間',     hOwn + '/' + hTotal],
      ['foes',      '敵',       fSeen + '/' + fTotal],
      ['equips',    '装備',     eSeen + '/' + IKAI.DATA_EQUIP.LIST.length],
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
      U.sortHeroes(IKAI.DATA_HEROES.LIST).forEach(function (d) {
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
              (d.isBike || d.bike) ? U.h('span', { cls: 'tag-chip txt-gold', text: '二輪' }) : null,
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '加入済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el), C.EL_MAP[d.el].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race), C.RACE_MAP[d.race].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls), C.CLASS_MAP[d.cls].name])
            ])
          ])
        ]));
      });
    } else if (subTab === 'foes') {
      var fBar = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px' } });
      var nEn = IKAI.DATA_ENEMIES.LIST.length;
      var nBs = IKAI.DATA_BOSSES.LIST.length;
      [['all', '全て(' + (nEn + nBs) + ')'], ['normal', '通常敵(' + nEn + ')'], ['boss', 'BOSS(' + nBs + ')']].forEach(function (p) {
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
          U.makeUnitThumb(d.isBoss ? 'boss' : 'enemy', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              d.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null,
              U.h('span', { cls: 'card-name', text: d.name }),
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '遭遇済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el), C.EL_MAP[d.el].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race), C.RACE_MAP[d.race].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls), C.CLASS_MAP[d.cls].name]),
              U.h('span', { cls: 'num-mono', text: '盾 ' + d.base.shield })
            ])
          ])
        ]));
      });
    } else if (subTab === 'equips') {
      U.sortEquipDefs(IKAI.DATA_EQUIP.LIST).forEach(function (d) {
        var seen = Boolean(st.codex.equips[d.id]);
        var sl = C.SLOT_MAP[d.slot];
        var sDef = IKAI.DATA_EQUIP.SET_MAP[d.setId];
        var sh = (st.equipShards && st.equipShards[d.id]) || 0;
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openEquipCodexSheet(d); }
        }, [
          U.equipIconEl(sl.idx, d.ico, seen ? 2 : 0),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              d.isEvent ? U.h('span', { cls: 'tag-chip txt-gold', text: 'イベント' }) : null,
              sh > 0 ? U.h('span', { cls: 'tag-chip num-mono', text: '欠片' + sh }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.icoEl(sl.ico[0], sl.ico[1]), sl.name]),
              U.h('span', { text: sDef.name + '系列' }),
              U.h('span', { cls: 'txt-dim', text: sDef.source })
            ])
          ])
        ]));
      });
    } else if (subTab === 'synergies') {
      var activeDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
      var activeIds = IKAI.DATA_SYNERGIES.evaluate(activeDefs).map(function (s) { return s.id; });
      IKAI.DATA_SYNERGIES.LIST.forEach(function (sy) {
        var on = activeIds.indexOf(sy.id) >= 0;
        box.appendChild(U.h('div', { cls: 'info-plate' + (on ? ' info-plate--brass' : ''), style: { padding: '6px 9px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: on ? 'txt-gold' : '', text: '[' + sy.cat + '] ' + sy.name }),
            on ? U.h('span', { cls: 'tag-chip txt-ok', text: '発動中' }) : null
          ]),
          U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '2px' }, text: '条件：' + sy.condText }),
          U.h('div', { cls: 'txt-ok', style: { fontSize: '10.5px' }, text: '効果：' + sy.statDesc })
        ]));
      });
    } else {
      // Status Codex (27 unique text-free icons — rule explanation moved to Help, ZERO meta text!)
      var sBar = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px' } });
      [
        ['all', '全て(27)'],
        ['cc', '妨害(5)'],
        ['dot', '継続(4)'],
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

      C.STATUS_CODEX_LIST.filter(function (s) {
        return statusFilter === 'all' || s.kind === statusFilter;
      }).forEach(function (sd) {
        box.appendChild(U.h('div', { cls: 'card-item', style: { alignItems: 'center' } }, [
          U.h('div', { cls: 'st-codex-box st-ico-btn--' + sd.kind }, U.statusIcoEl(sd.id, 32)),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { color: sd.color, fontSize: '12.5px' }, text: sd.name }),
              U.h('span', { cls: 'tag-chip', text: C.STATUS_KIND_LABEL[sd.kind] || '' }),
              sd.hard ? U.h('span', { cls: 'tag-chip txt-warn', text: 'BOSS耐性逓減' }) : null
            ]),
            U.h('div', { style: { fontSize: '11px', color: 'var(--text-main)' }, text: sd.desc })
          ])
        ]));
      });
    }

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('codex', render);
})(window);
