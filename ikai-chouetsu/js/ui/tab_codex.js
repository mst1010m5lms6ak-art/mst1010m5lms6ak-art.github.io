/* 異界超越 — Tab 5: 図鑑 (Detailed Codex for 28 Heroes, 50 Foes[24+26], 56 Equips & 22 Synergies)
 * EXCLUSIVE HOME OF LORE / INTRO TEXT! ZERO stat rewards or combat buffs for completion! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var subTab = 'hero'; // 'hero' | 'foe' | 'equip' | 'synergy'
  var fltEl = 'all';
  var fltFoeKind = 'all'; // 'all' | 'normal' | 'boss'
  var fltEqCat = 'all';   // 'all' | 'normal' | 'event'

  function openHeroCodexSheet(def) {
    IKAI.SHELL.openSheet('仲間図鑑：' + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.makeUnitThumb('hero', def.id, 'unit-thumb--lg'),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: 'var(--fs-lg)' }, text: def.name }),
              def.isBike ? U.h('span', { cls: 'tag-chip tag-chip--bike', text: '単車搭乗' }) : null
            ]),
            U.h('div', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)' }, text: def.title }),
            U.h('div', { cls: 'row-wrap', style: { marginTop: '3px', gap: '3px' } }, [
              U.starsEl(def.initStars),
              U.h('span', { cls: 'tag-chip el-' + def.el, text: C.EL_MAP[def.el].name }),
              U.h('span', { cls: 'tag-chip', text: C.RACE_MAP[def.race].name }),
              U.h('span', { cls: 'tag-chip', text: C.CLASS_MAP[def.cls].name })
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '2px' }, text: '入手：' + def.obtain })
          ])
        ])
      ]));
      // EXCLUSIVE LORE PLATE (Codex only!)
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex' }, [
        U.h('div', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)', fontWeight: '700', marginBottom: '3px' }, text: '【紹介】' }),
        U.h('div', { style: { lineHeight: '1.55' }, text: def.lore })
      ]));
      var b = def.base;
      box.appendChild(U.h('div', { cls: 'stat-table', style: { marginBottom: '6px' } }, [
        U.h('div', { cls: 'stat-cell', text: '基礎HP ' + b.hp }),
        U.h('div', { cls: 'stat-cell', text: '物攻 ' + b.atk }),
        U.h('div', { cls: 'stat-cell', text: '魔攻 ' + b.mag }),
        U.h('div', { cls: 'stat-cell', text: '物防 ' + b.def }),
        U.h('div', { cls: 'stat-cell', text: '魔防 ' + b.mdef }),
        U.h('div', { cls: 'stat-cell', text: '速度 ' + b.spd }),
        U.h('div', { cls: 'stat-cell', text: '会心 ' + Math.round(b.crit * 100) + '%' }),
        U.h('div', { cls: 'stat-cell', text: '破砕 ' + b.brk }),
        U.h('div', { cls: 'stat-cell', text: '初期 ' + U.starsText(def.initStars) })
      ]));
      box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: 'var(--fs-xs)' }, text: '固有アビリティ：' + def.ability.name + ' — ' + def.ability.desc }));
      def.skills.forEach(function (sk, i) {
        box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: 'var(--fs-xs)', marginBottom: '4px' } }, [
          U.h('strong', { text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][i] + '：' + sk.name + '（倍率 ' + (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' / 待機' + sk.ct + '）' }),
          U.h('div', { cls: 'txt-sub', text: sk.desc })
        ]));
      });
    });
  }

  function openFoeCodexSheet(def) {
    var catName = !def.isBoss ? '通常敵' : ({ normal: '通常頭目', event: 'イベント頭目', tower: '塔専用頭目', raid: 'レイド頭目', assault: '総力戦頭目' }[def.cat] || '頭目');
    IKAI.SHELL.openSheet((def.isBoss ? '頭目図鑑：' : '敵図鑑：') + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate ' + (def.isBoss ? 'info-plate--boss' : 'info-plate--brass') }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.makeUnitThumb(def.isBoss ? 'boss' : 'enemy', def.id, def.isBoss ? 'unit-thumb--boss' : 'unit-thumb--lg'),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              def.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: catName }) : U.h('span', { cls: 'tag-chip', text: catName }),
              def.recTag ? U.h('span', { cls: 'tag-chip txt-gold', text: def.recTag }) : null
            ]),
            U.h('strong', { style: { fontSize: 'var(--fs-lg)', display: 'block', marginTop: '2px' }, text: def.name }),
            U.h('div', { cls: 'row-wrap', style: { marginTop: '3px', gap: '3px' } }, [
              U.h('span', { cls: 'tag-chip el-' + def.el, text: C.EL_MAP[def.el].name }),
              U.h('span', { cls: 'tag-chip', text: C.RACE_MAP[def.race].name }),
              U.h('span', { cls: 'tag-chip', text: C.CLASS_MAP[def.cls].name }),
              def.phases > 1 ? U.h('span', { cls: 'tag-chip txt-warn', text: def.phases + '段階' }) : null
            ])
          ])
        ])
      ]));
      // EXCLUSIVE LORE PLATE (Codex only!)
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex' }, [
        U.h('div', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)', fontWeight: '700', marginBottom: '3px' }, text: '【紹介】' }),
        U.h('div', { style: { lineHeight: '1.55' }, text: def.lore })
      ]));
      var b = def.base;
      box.appendChild(U.h('div', { cls: 'stat-table', style: { marginBottom: '6px' } }, [
        U.h('div', { cls: 'stat-cell', text: '基準HP ' + (def.cat === 'assault' ? '不滅' : U.fmtNum(b.hp)) }),
        U.h('div', { cls: 'stat-cell', text: '物攻 ' + b.atk }),
        U.h('div', { cls: 'stat-cell', text: '魔攻 ' + b.mag }),
        U.h('div', { cls: 'stat-cell', text: '物防 ' + b.def }),
        U.h('div', { cls: 'stat-cell', text: '魔防 ' + b.mdef }),
        U.h('div', { cls: 'stat-cell', text: '速度 ' + b.spd }),
        U.h('div', { cls: 'stat-cell', text: '盾値 ' + b.shield })
      ]));
      if (def.res && Object.keys(def.res).length) {
        var rRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } });
        Object.keys(def.res).forEach(function (rk) {
          var v = Math.round(def.res[rk] * 100);
          rRow.appendChild(U.h('span', { cls: 'tag-chip ' + (v > 0 ? 'txt-sub' : 'txt-warn'), text: C.EL_MAP[rk].name + '耐性 ' + (v > 0 ? '+' : '') + v + '%' }));
        });
        box.appendChild(rRow);
      }
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '使用技' }));
      def.skills.forEach(function (sk) {
        box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: 'var(--fs-xs)', marginBottom: '4px' },
          text: sk.name + '（' + (sk.dmgType === 'phys' ? '物理' : sk.dmgType === 'mag' ? '魔法' : '補助') + (sk.mult > 0 ? ' / 倍率' + U.fmtMult(sk.mult) + (sk.hits > 1 ? '×' + sk.hits : '') : '') + ' / 待機' + sk.ct + '）'
        }));
      });
    });
  }

  function openEquipCodexSheet(def) {
    var setDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var sl = C.SLOT_MAP[def.slot];
    IKAI.SHELL.openSheet('装備図鑑：' + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.equipIconEl(sl.idx, def.ico, 4),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('strong', { style: { fontSize: 'var(--fs-lg)' }, text: def.name }),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { text: (def.isEvent ? 'イベント' : '通常') + ' / ' + sl.name }),
              U.h('span', { text: '系列：' + def.setName })
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: '主な入手：' + def.source })
          ])
        ])
      ]));
      // EXCLUSIVE LORE PLATE (Codex only!)
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex' }, [
        U.h('div', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)', fontWeight: '700', marginBottom: '3px' }, text: '【紹介】' }),
        U.h('div', { style: { lineHeight: '1.55' }, text: def.lore })
      ]));
      box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: 'var(--fs-xs)' } }, [
        U.h('div', { text: 'セット【' + setDef.name + '】 2部位：' + setDef.s2.desc }),
        U.h('div', { text: 'セット【' + setDef.name + '】 4部位：' + setDef.s4.desc })
      ]));
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '品質別 ☆ 基礎性能（固定）' }));
      C.QUALITIES.forEach(function (q) {
        var es = IKAI.FORMULAS.calcEquipStats({ id: def.id, quality: q.id, stars: 1 });
        var parts = [];
        if (es.flat.hp) parts.push('HP+' + es.flat.hp);
        if (es.flat.atk) parts.push('物攻+' + es.flat.atk);
        if (es.flat.mag) parts.push('魔攻+' + es.flat.mag);
        if (es.flat.def) parts.push('物防+' + es.flat.def);
        if (es.flat.mdef) parts.push('魔防+' + es.flat.mdef);
        if (es.flat.spd) parts.push('速度+' + es.flat.spd);
        box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '4px 7px', marginBottom: '3px', fontSize: 'var(--fs-xs)' } }, [
          U.h('span', { cls: 'tag-chip tag-chip--q' + q.id, style: { marginRight: '6px' }, text: q.name }),
          U.h('span', { text: parts.join(' ') + ' ／ ' + q.trait })
        ]));
      });
    });
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    var ownH = Object.keys(st.codex.heroes).length;
    var allFoes = IKAI.DATA_ENEMIES.LIST.concat(IKAI.DATA_BOSSES.LIST);
    var seenF = Object.keys(st.codex.foes).length;
    var seenE = Object.keys(st.codex.equips).length;

    var subs = [
      { id: 'hero',    label: '仲間(' + ownH + '/28)' },
      { id: 'foe',     label: '敵(' + seenF + '/' + allFoes.length + ')' },
      { id: 'equip',   label: '装備(' + seenE + '/' + IKAI.DATA_EQUIP.LIST.length + ')' },
      { id: 'synergy', label: 'シナジー(' + IKAI.DATA_SYNERGIES.LIST.length + ')' }
    ];
    var bar = U.h('div', { cls: 'sub-tabs' });
    subs.forEach(function (sb) {
      bar.appendChild(U.h('button', {
        type: 'button', cls: 'sub-tab-btn' + (subTab === sb.id ? ' is-active' : ''), text: sb.label,
        onClick: function () { IKAI.AUDIO.play('tap'); subTab = sb.id; render(container); }
      }));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('codex_' + subTab);
    var box = sv.body;

    if (subTab === 'hero') {
      var fr = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px', gap: '3px' } });
      fr.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (fltEl === 'all' ? ' is-gold' : ''), text: '全属性', onClick: function () { fltEl = 'all'; render(container); } }));
      C.ELEMENTS.forEach(function (el) {
        fr.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (fltEl === el.id ? ' is-gold' : ''), text: el.name, onClick: function () { fltEl = el.id; render(container); } }));
      });
      box.appendChild(fr);
      box.appendChild(U.h('div', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)', marginBottom: '4px' }, text: '並順：属性 ＞ 種族 ＞ クラス ＞ 五十音（タップで紹介文・詳細）' }));

      U.sortHeroes(IKAI.DATA_HEROES.LIST).forEach(function (d) {
        if (fltEl !== 'all' && d.el !== fltEl) return;
        var has = Boolean(st.codex.heroes[d.id]);
        box.appendChild(U.h('button', {
          type: 'button', cls: 'card-item' + (!has ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openHeroCodexSheet(d); }
        }, [
          U.makeUnitThumb('hero', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              d.isBike ? U.h('span', { cls: 'tag-chip tag-chip--bike', text: '単車' }) : null,
              U.starsEl(d.initStars),
              has ? U.h('span', { cls: 'tag-chip txt-ok', text: '加入済' }) : U.h('span', { cls: 'tag-chip txt-dim', text: '未加入' })
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'el-' + d.el, text: C.EL_MAP[d.el].name }),
              U.h('span', { text: C.RACE_MAP[d.race].name + ' / ' + C.CLASS_MAP[d.cls].name }),
              U.h('span', { cls: 'txt-dim', text: d.title })
            ])
          ]),
          U.h('span', { cls: 'detail-arrow', text: '詳細 ▶' })
        ]));
      });
    } else if (subTab === 'foe') {
      var kf = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px', gap: '3px' } });
      [['all', '全て(50)'], ['normal', '通常敵(24)'], ['boss', '頭目(26)']].forEach(function (p) {
        kf.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (fltFoeKind === p[0] ? ' is-gold' : ''), text: p[1], onClick: function () { fltFoeKind = p[0]; render(container); } }));
      });
      box.appendChild(kf);
      box.appendChild(U.h('div', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)', marginBottom: '4px' }, text: '並順：通常→頭目 ＞ 属性 ＞ 種族 ＞ 職 ＞ 五十音（タップで紹介文）' }));

      U.sortFoes(allFoes).forEach(function (d) {
        if (fltFoeKind === 'normal' && d.isBoss) return;
        if (fltFoeKind === 'boss' && !d.isBoss) return;
        var seen = Boolean(st.codex.foes[d.id]);
        box.appendChild(U.h('button', {
          type: 'button', cls: 'card-item' + (d.isBoss ? ' is-boss' : '') + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openFoeCodexSheet(d); }
        }, [
          U.makeUnitThumb(d.isBoss ? 'boss' : 'enemy', d.id, d.isBoss ? 'unit-thumb--boss' : ''),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              d.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: '頭目' }) : null,
              U.h('span', { cls: 'card-name', text: d.name }),
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '遭遇済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'el-' + d.el, text: C.EL_MAP[d.el].name }),
              U.h('span', { text: C.RACE_MAP[d.race].name + ' / ' + C.CLASS_MAP[d.cls].name }),
              U.h('span', { text: '盾 ' + d.base.shield })
            ])
          ]),
          U.h('span', { cls: 'detail-arrow', text: '詳細 ▶' })
        ]));
      });
    } else if (subTab === 'equip') {
      var ef = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px', gap: '3px' } });
      [['all', '全て(56)'], ['normal', '通常(24)'], ['event', 'イベント(32)']].forEach(function (p) {
        ef.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (fltEqCat === p[0] ? ' is-gold' : ''), text: p[1], onClick: function () { fltEqCat = p[0]; render(container); } }));
      });
      box.appendChild(ef);
      box.appendChild(U.h('div', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)', marginBottom: '4px' }, text: '並順：通常→イベント ＞ 装備箇所 ＞ 入手順（タップで紹介文）' }));

      U.sortEquipDefs(IKAI.DATA_EQUIP.LIST).forEach(function (d) {
        if (fltEqCat === 'normal' && d.isEvent) return;
        if (fltEqCat === 'event' && !d.isEvent) return;
        var seen = Boolean(st.codex.equips[d.id]);
        box.appendChild(U.h('button', {
          type: 'button', cls: 'card-item' + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openEquipCodexSheet(d); }
        }, [
          U.equipIconEl(C.SLOT_MAP[d.slot].idx, d.ico, seen ? 4 : 0),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip', text: d.isEvent ? 'イベ' : '通常' }),
              U.h('span', { cls: 'card-name', text: d.name }),
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '入手済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { text: C.SLOT_MAP[d.slot].name + ' / ' + d.setName }),
              U.h('span', { cls: 'txt-dim', text: d.source })
            ])
          ]),
          U.h('span', { cls: 'detail-arrow', text: '詳細 ▶' })
        ]));
      });
    } else {
      var pDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; });
      var activeIds = IKAI.DATA_SYNERGIES.evaluate(pDefs).map(function (s) { return s.id; });
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--codex', text: '条件を満たす仲間を同時に編成すると自動で効果を発揮します（複数同時発動可）。' }));
      IKAI.DATA_SYNERGIES.LIST.forEach(function (sy) {
        var on = activeIds.indexOf(sy.id) >= 0;
        box.appendChild(U.h('div', { cls: 'info-plate' + (on ? ' info-plate--brass' : ''), style: { marginBottom: '5px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('span', {}, [
              U.h('span', { cls: 'tag-chip', style: { marginRight: '5px' }, text: sy.cat }),
              U.h('strong', { cls: on ? 'txt-gold' : '', text: sy.name })
            ]),
            on ? U.h('span', { cls: 'tag-chip txt-ok', text: '発動中' }) : null
          ]),
          U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '2px' }, text: '条件：' + sy.condText }),
          U.h('div', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)' }, text: '効果：' + sy.statDesc })
        ]));
      });
    }

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('codex', render);
})(window);
