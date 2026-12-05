/* 異界超越 — Tab 2: 編成 (4-Hero Party, 6 Formations, Synergies, Breakthrough[突破], ☆7 Ability Trees, 16 Presets)
 * STRICT: Lore is NEVER shown here (Codex only!). ScrollTop strictly preserved on every tap! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var F = IKAI.FORMULAS;

  var subTab = 'party'; // 'party' | 'formation' | 'grow' | 'presets'
  var selSlot = 0;
  var selHeroId = 'renji';
  var fltEl = 'all';
  var fltRace = 'all';
  var fltCls = 'all';
  var fltOpen = false;
  var synOpen = false;

  function openEquipPickerSheet(heroId, slotId) {
    var st = IKAI.STATE.get();
    var hDef = IKAI.DATA_HEROES.MAP[heroId];
    var hOwn = st.heroes[heroId];
    var slotName = C.SLOT_MAP[slotId].name;
    var curUid = hOwn.equip[slotId];
    var items = U.sortEquipInsts(
      st.bag.filter(function (it) { return IKAI.DATA_EQUIP.MAP[it.id].slot === slotId; }),
      IKAI.DATA_EQUIP.MAP
    );
    IKAI.SHELL.openSheet(hDef.name + ' の ' + slotName + ' を選択', function (box) {
      if (curUid) {
        box.appendChild(U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', style: { width: '100%', marginBottom: '6px' },
          text: '現在の ' + slotName + ' を外す',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.STATE.unequipSlot(heroId, slotId);
            IKAI.SHELL.closeSheet();
            IKAI.SHELL.renderActiveTab();
          }
        }));
      }
      if (!items.length) {
        box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '所持している ' + slotName + ' がありません。' }));
        return;
      }
      for (var i = 0; i < items.length; i++) {
        (function (it) {
          var eDef = IKAI.DATA_EQUIP.MAP[it.id];
          var q = C.QUALITIES[it.quality];
          var es = F.calcEquipStats(it);
          var owner = IKAI.STATE.getEquipOwner(it.uid);
          var statTxts = [];
          if (es.flat.hp) statTxts.push('HP+' + es.flat.hp);
          if (es.flat.atk) statTxts.push('物攻+' + es.flat.atk);
          if (es.flat.mag) statTxts.push('魔攻+' + es.flat.mag);
          if (es.flat.def) statTxts.push('物防+' + es.flat.def);
          if (es.flat.mdef) statTxts.push('魔防+' + es.flat.mdef);
          if (es.flat.spd) statTxts.push('速度+' + es.flat.spd);
          if (es.flat.crit) statTxts.push('会心+' + Math.round(es.flat.crit * 100) + '%');
          if (es.flat.brk) statTxts.push('破砕+' + es.flat.brk);

          box.appendChild(U.h('div', { cls: 'card-item' + (it.uid === curUid ? ' is-selected' : '') }, [
            U.equipIconEl(C.SLOT_MAP[eDef.slot].idx, eDef.ico, it.quality),
            U.h('div', { cls: 'card-main' }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: q.name }),
                U.h('span', { cls: 'card-name', text: eDef.name }),
                U.starsEl(it.stars)
              ]),
              U.h('div', { cls: 'card-meta' }, [
                U.h('span', { text: statTxts.join(' / ') }),
                U.h('span', { cls: 'txt-dim', text: '[' + eDef.setName + ']' }),
                owner ? U.h('span', { cls: 'txt-warn', text: '装着中：' + IKAI.DATA_HEROES.MAP[owner].name }) : null
              ])
            ]),
            U.h('button', {
              type: 'button', cls: (it.uid === curUid ? 'btn-sec' : 'btn-pri') + ' btn-sm',
              disabled: it.uid === curUid,
              text: it.uid === curUid ? '装着中' : (owner ? '付替' : '装備'),
              onClick: function () {
                IKAI.AUDIO.play('tap');
                IKAI.STATE.equipItem(heroId, it.uid);
                IKAI.SHELL.closeSheet();
                IKAI.SHELL.renderActiveTab();
              }
            })
          ]));
        })(items[i]);
      }
    }, 'sheet_eq_pick_' + slotId);
  }

  function countActiveFilters() {
    return (fltEl !== 'all' ? 1 : 0) + (fltRace !== 'all' ? 1 : 0) + (fltCls !== 'all' ? 1 : 0);
  }

  function renderFilterRow(box, rerender) {
    var drawer = U.h('div', { cls: 'filter-drawer' });
    var r1 = U.h('div', { cls: 'row-wrap', style: { marginBottom: '4px', gap: '3px' } });
    r1.appendChild(U.h('button', {
      type: 'button', cls: 'btn-pill btn-xs' + (fltEl === 'all' ? ' is-gold' : ''), text: '全属性',
      onClick: function () { IKAI.AUDIO.play('tap'); fltEl = 'all'; rerender(); }
    }));
    C.ELEMENTS.forEach(function (el) {
      r1.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (fltEl === el.id ? ' is-gold' : ''), text: el.name,
        onClick: function () { IKAI.AUDIO.play('tap'); fltEl = el.id; rerender(); }
      }));
    });
    drawer.appendChild(r1);

    var r2 = U.h('div', { cls: 'row-wrap', style: { marginBottom: '4px', gap: '3px' } });
    r2.appendChild(U.h('button', {
      type: 'button', cls: 'btn-pill btn-xs' + (fltRace === 'all' ? ' is-on' : ''), text: '全種族',
      onClick: function () { IKAI.AUDIO.play('tap'); fltRace = 'all'; rerender(); }
    }));
    C.RACES.forEach(function (rc) {
      r2.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (fltRace === rc.id ? ' is-on' : ''), text: rc.name,
        onClick: function () { IKAI.AUDIO.play('tap'); fltRace = (fltRace === rc.id ? 'all' : rc.id); rerender(); }
      }));
    });
    drawer.appendChild(r2);

    var r3 = U.h('div', { cls: 'row-wrap', style: { gap: '3px' } });
    r3.appendChild(U.h('button', {
      type: 'button', cls: 'btn-pill btn-xs' + (fltCls === 'all' ? ' is-gold' : ''), text: '全職',
      onClick: function () { IKAI.AUDIO.play('tap'); fltCls = 'all'; rerender(); }
    }));
    C.CLASSES.forEach(function (cl) {
      r3.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (fltCls === cl.id ? ' is-gold' : ''), text: cl.name,
        onClick: function () { IKAI.AUDIO.play('tap'); fltCls = (fltCls === cl.id ? 'all' : cl.id); rerender(); }
      }));
    });
    drawer.appendChild(r3);
    box.appendChild(drawer);
  }

  function renderPartySub(box, st, rerender) {
    var form = IKAI.DATA_FORMATIONS.MAP[st.formation];
    var pDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(pDefs);

    // 4 Active Slots (compact height so 3-4 hero cards appear immediately below without scrolling!)
    var fg = U.h('div', { cls: 'form-grid', style: { marginBottom: '4px', gap: '4px' } });
    for (var i = 0; i < 4; i++) {
      (function (idx) {
        var hid = st.party[idx];
        var d = hid ? IKAI.DATA_HEROES.MAP[hid] : null;
        var own = hid ? st.heroes[hid] : null;
        var fs = form.slots[idx];
        var sl = U.h('button', {
          type: 'button',
          cls: 'form-slot form-slot--compact ' + (fs.pos === 'front' ? 'is-front' : 'is-back') + (selSlot === idx ? ' is-active' : ''),
          onClick: function () {
            IKAI.AUDIO.play('tap');
            selSlot = idx;
            if (hid) selHeroId = hid;
            rerender();
          }
        }, [
          U.h('span', { style: { fontSize: '9px', lineHeight: '1.1', color: fs.pos === 'front' ? '#ffbc7a' : '#8ec8ff' }, text: fs.label + ' ' + fs.hate + '%' }),
          d ? U.makeUnitThumb('hero', d.id, 'unit-thumb--xs') : U.h('div', { cls: 'unit-thumb unit-thumb--xs' }),
          U.h('span', { style: { fontSize: '10px', fontWeight: '700', lineHeight: '1.1' }, text: d ? d.name : '空き' }),
          own ? U.starsEl(own.stars) : null
        ]);
        fg.appendChild(sl);
      })(i);
    }
    box.appendChild(fg);

    // Compact 1-line Formation & Synergy drawer (tap to expand full synergy bonuses!)
    var synPlateChildren = [
      U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
        U.h('span', { style: { fontSize: 'var(--fs-xs)' }, text: form.short + '／枠' + (selSlot + 1) + '選択' }),
        U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
          U.h('strong', { cls: 'txt-gold num-mono', style: { fontSize: 'var(--fs-xs)' }, text: '戦力 ' + U.fmtNum(F.calcPartyPower(st)) }),
          U.h('button', {
            type: 'button',
            cls: 'btn-pill btn-xs' + (syns.length ? ' is-on' : ''),
            style: { minHeight: '20px', padding: '1px 7px', fontSize: '10px' },
            text: 'シナジー(' + syns.length + ')' + (synOpen ? ' ▲' : ' ▼'),
            onClick: function () { IKAI.AUDIO.play('tap'); synOpen = !synOpen; rerender(); }
          })
        ])
      ])
    ];
    if (synOpen) {
      synPlateChildren.push(U.h('div', { cls: 'row-wrap', style: { marginTop: '4px', gap: '3px' } },
        syns.length ? syns.map(function (sy) { return U.h('span', { cls: 'tag-chip txt-ok', text: sy.name + '：' + sy.statDesc }); })
                    : [U.h('span', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: '属性・種族・クラス・絆を揃えるとシナジー発動' })]
      ));
    }
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '4px 7px', marginBottom: '4px' } }, synPlateChildren));

    var actFlt = countActiveFilters();
    box.appendChild(U.h('div', { cls: 'sec-heading' }, [
      U.h('span', { text: '仲間一覧（属性＞種族＞職＞五十音）' }),
      U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
        actFlt > 0 ? U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs', text: '解除',
          onClick: function () { IKAI.AUDIO.play('tap'); fltEl = 'all'; fltRace = 'all'; fltCls = 'all'; rerender(); }
        }) : null,
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (actFlt > 0 ? ' is-gold' : ''),
          text: '絞込' + (actFlt > 0 ? '(' + actFlt + ')' : '') + (fltOpen ? ' ▲' : ' ▼'),
          onClick: function () { IKAI.AUDIO.play('tap'); fltOpen = !fltOpen; rerender(); }
        })
      ])
    ]));
    if (fltOpen) renderFilterRow(box, rerender);

    var sorted = U.sortHeroes(IKAI.DATA_HEROES.LIST).filter(function (d) {
      if (fltEl !== 'all' && d.el !== fltEl) return false;
      if (fltRace !== 'all' && d.race !== fltRace) return false;
      if (fltCls !== 'all' && d.cls !== fltCls) return false;
      return true;
    });

    for (var k = 0; k < sorted.length; k++) {
      (function (d) {
        var own = st.heroes[d.id];
        var inSlot = st.party.indexOf(d.id);
        var shards = st.shards[d.id] || 0;
        var pow = own ? F.calcUnitPower(F.calcHeroStats(st, d.id, inSlot >= 0 ? inSlot : 0, st.formation, inSlot >= 0 ? syns : null)) : 0;
        var card = U.h('div', { cls: 'card-item' + (inSlot >= 0 ? ' is-selected' : '') + (!own ? ' is-locked-unit' : '') }, [
          U.makeUnitThumb('hero', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              d.isBike ? U.h('span', { cls: 'tag-chip tag-chip--bike', text: '単車' }) : null,
              U.starsEl(own ? own.stars : d.initStars),
              inSlot >= 0 ? U.h('span', { cls: 'tag-chip txt-gold', text: '枠' + (inSlot + 1) }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'el-' + d.el, text: C.EL_MAP[d.el].name }),
              U.h('span', { text: C.RACE_MAP[d.race].name }),
              U.h('span', { text: C.CLASS_MAP[d.cls].name }),
              own ? U.h('span', { cls: 'num-mono', text: '戦力 ' + U.fmtNum(pow) }) : U.h('span', { cls: 'txt-dim', text: d.obtain }),
              shards > 0 ? U.h('span', { cls: 'txt-ok', text: '欠片 ' + shards }) : null
            ])
          ]),
          U.h('div', { cls: 'card-actions' }, own ? [
            U.h('button', {
              type: 'button', cls: (inSlot === selSlot ? 'btn-sec' : 'btn-pri') + ' btn-xs',
              disabled: inSlot === selSlot,
              text: inSlot === selSlot ? '配置済' : (inSlot >= 0 ? '入替' : '枠' + (selSlot + 1) + 'へ'),
              onClick: function () {
                IKAI.AUDIO.play('tap');
                if (inSlot >= 0) {
                  var tmp = st.party[selSlot];
                  st.party[selSlot] = d.id;
                  st.party[inSlot] = tmp;
                } else {
                  st.party[selSlot] = d.id;
                }
                IKAI.STATE.markPartyChanged();
                rerender();
              }
            }),
            U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: '育成',
              onClick: function () { IKAI.AUDIO.play('tap'); selHeroId = d.id; subTab = 'grow'; rerender(); }
            })
          ] : [
            U.h('span', { cls: 'tag-chip txt-dim', text: '未加入' })
          ])
        ]);
        box.appendChild(card);
      })(sorted[k]);
    }
  }

  function renderFormationSub(box, st, rerender) {
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '陣形によって前衛・後衛の狙われやすさと能力補正が変わります。自動周回中に変えると次戦から反映されます。' }));
    IKAI.DATA_FORMATIONS.LIST.forEach(function (fm) {
      var active = st.formation === fm.id;
      var sg = U.h('div', { cls: 'grid-4', style: { marginTop: '5px' } },
        fm.slots.map(function (sl) {
          return U.h('div', { cls: 'form-slot ' + (sl.pos === 'front' ? 'is-front' : 'is-back'), style: { padding: '4px 2px' } }, [
            U.h('div', { style: { fontSize: '10px', fontWeight: '700' }, text: sl.label }),
            U.h('div', { style: { fontSize: '9px', color: '#ffe082' }, text: '狙:' + sl.hate + '%' }),
            U.h('div', { style: { fontSize: '9px', textAlign: 'center', color: '#dce6f5' }, text: sl.desc })
          ]);
        })
      );
      box.appendChild(U.h('div', { cls: 'info-plate' + (active ? ' info-plate--brass' : ''), style: { marginBottom: '7px' } }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { cls: active ? 'txt-gold' : '', text: fm.name }),
          U.h('button', {
            type: 'button', cls: (active ? 'btn-sec' : 'btn-pri') + ' btn-xs', disabled: active,
            text: active ? '採用中' : 'この陣形にする',
            onClick: function () {
              IKAI.AUDIO.play('tap');
              st.formation = fm.id;
              IKAI.STATE.markPartyChanged();
              rerender();
            }
          })
        ]),
        U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '2px' }, text: fm.desc }),
        sg
      ]));
    });
  }

  function renderGrowSub(box, st, rerender) {
    if (!st.heroes[selHeroId]) selHeroId = st.party[0] || 'baldo';
    var owned = U.sortHeroes(Object.keys(st.heroes).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }));
    var picker = U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px', gap: '3px' } });
    owned.forEach(function (d) {
      picker.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (d.id === selHeroId ? ' is-gold' : ''),
        text: d.name,
        onClick: function () { IKAI.AUDIO.play('tap'); selHeroId = d.id; rerender(); }
      }));
    });
    box.appendChild(picker);

    var def = IKAI.DATA_HEROES.MAP[selHeroId];
    var own = st.heroes[selHeroId];
    var slotIdx = st.party.indexOf(selHeroId);
    var pDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; });
    var syns = slotIdx >= 0 ? IKAI.DATA_SYNERGIES.evaluate(pDefs) : null;
    var cs = F.calcHeroStats(st, selHeroId, slotIdx >= 0 ? slotIdx : 0, st.formation, syns);

    // Header + Stats (NO lore here! Strictly Codex only!)
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '9px', alignItems: 'center' } }, [
        U.makeUnitThumb('hero', def.id, 'unit-thumb--lg'),
        U.h('div', { style: { flex: '1 1 170px' } }, [
          U.h('div', { cls: 'card-title-row' }, [
            U.h('strong', { style: { fontSize: 'var(--fs-lg)' }, text: def.name }),
            def.isBike ? U.h('span', { cls: 'tag-chip tag-chip--bike', text: '単車搭乗' }) : null,
            U.h('span', { cls: 'tag-chip el-' + def.el, text: C.EL_MAP[def.el].name }),
            U.h('span', { cls: 'tag-chip', text: C.RACE_MAP[def.race].name + ' / ' + C.CLASS_MAP[def.cls].name })
          ]),
          U.h('div', { style: { margin: '2px 0' } }, [U.starsEl(own.stars, true), U.h('span', { cls: 'txt-gold num-mono', style: { marginLeft: '8px', fontSize: 'var(--fs-xs)' }, text: '戦力 ' + U.fmtNum(F.calcUnitPower(cs)) })]),
          U.h('div', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: def.title + '（欠片：' + (st.shards[selHeroId] || 0) + '）' })
        ])
      ]),
      U.h('div', { cls: 'stat-table', style: { marginTop: '6px' } }, [
        U.h('div', { cls: 'stat-cell', text: 'HP ' + U.fmtNum(cs.hp) }),
        U.h('div', { cls: 'stat-cell', text: '物攻 ' + U.fmtNum(cs.atk) }),
        U.h('div', { cls: 'stat-cell', text: '魔攻 ' + U.fmtNum(cs.mag) }),
        U.h('div', { cls: 'stat-cell', text: '物防 ' + U.fmtNum(cs.def) }),
        U.h('div', { cls: 'stat-cell', text: '魔防 ' + U.fmtNum(cs.mdef) }),
        U.h('div', { cls: 'stat-cell', text: '速度 ' + cs.spd }),
        U.h('div', { cls: 'stat-cell', text: '会心 ' + Math.round(cs.crit * 100) + '%' }),
        U.h('div', { cls: 'stat-cell', text: '会心威 ' + Math.round(cs.critDmg * 100) + '%' }),
        U.h('div', { cls: 'stat-cell', text: '破砕力 ' + cs.brk })
      ]),
      U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '4px' }, text: '固有：' + def.ability.name + ' — ' + def.ability.desc })
    ]));

    // Breakthrough (突破 — "超越" reserved for future system!)
    if (own.stars < 7) {
      var cost = C.BREAKTHROUGH_COST[own.stars];
      var haveS = st.shards[selHeroId] || 0;
      var ok = haveS >= cost.shards && st.currencies.gold >= cost.gold && st.currencies.core >= cost.core;
      box.appendChild(U.h('div', { cls: 'info-plate' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('div', {}, [
            U.h('div', { style: { fontWeight: '700' } }, ['突破 → ', U.starsEl(own.stars + 1)]),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { cls: haveS >= cost.shards ? 'txt-ok' : 'txt-bad', text: '欠片 ' + haveS + '/' + cost.shards }),
              U.h('span', { cls: st.currencies.gold >= cost.gold ? 'txt-ok' : 'txt-bad', text: '金貨 ' + U.fmtNum(cost.gold) }),
              cost.core > 0 ? U.h('span', { cls: st.currencies.core >= cost.core ? 'txt-ok' : 'txt-bad', text: '星核 ' + st.currencies.core + '/' + cost.core }) : null
            ]),
            U.h('div', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: '欠片の主な入手：' + def.shardSource })
          ]),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm', disabled: !ok, text: '突破する',
            onClick: function () {
              var res = IKAI.STATE.breakthroughHero(selHeroId);
              if (res.ok) {
                IKAI.AUDIO.play('forge');
                IKAI.SHELL.toast(def.name + ' が ' + U.starsText(res.stars) + ' に突破しました！');
                rerender();
              } else {
                IKAI.AUDIO.play('err');
                IKAI.SHELL.toast(res.msg);
              }
            }
          })
        ])
      ]));
    } else {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass txt-gold', text: '最高星 ☆☆☆☆☆☆☆ 到達済み！下のアビリティツリーを自在に組めます。' }));
    }

    // 4 Equipment Slots (武器 / 防具 / 装飾Ⅰ / 装飾Ⅱ) + One-Tap Auto-Equip
    box.appendChild(U.h('div', { cls: 'sec-heading' }, [
      U.h('span', { text: '装備（4箇所・タップで変更）' }),
      U.h('span', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: '空き装備から自動装着' })
    ]));
    var aeRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px', gap: '4px' } }, [
      U.h('span', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: 'おまかせ：' })
    ].concat([['atk', '火力'], ['mag', '魔力'], ['def', '耐久'], ['spd', '速度']].map(function (pm) {
      return U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: pm[1],
        onClick: function () {
          var ch = IKAI.STATE.autoEquipHero(selHeroId, pm[0]);
          if (ch > 0) {
            IKAI.AUDIO.play('forge');
            IKAI.SHELL.toast(def.name + ' の装備を「' + pm[1] + '」向けに ' + ch + '箇所更新しました');
            rerender();
          } else {
            IKAI.AUDIO.play('tap');
            IKAI.SHELL.toast('すでに最適な「' + pm[1] + '」装備です');
          }
        }
      });
    })));
    box.appendChild(aeRow);
    var eqGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '6px' } });
    C.EQUIP_SLOTS.forEach(function (sl) {
      var uid = own.equip[sl.id];
      var inst = uid ? IKAI.STATE.findEquip(uid) : null;
      var eDef = inst ? IKAI.DATA_EQUIP.MAP[inst.id] : null;
      eqGrid.appendChild(U.h('button', {
        type: 'button', cls: 'card-item', style: { marginBottom: '0', padding: '5px 6px' },
        onClick: function () { IKAI.AUDIO.play('tap'); openEquipPickerSheet(selHeroId, sl.id); }
      }, [
        inst ? U.equipIconEl(sl.idx, eDef.ico, inst.quality) : U.h('span', { cls: 'eq-ico-frame eq-ico-frame--q0' }, U.icoEl(sl.ico[0], sl.ico[1])),
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { style: { fontSize: 'var(--fs-xs)', color: 'var(--text-dim)' }, text: sl.name }),
          inst
            ? U.h('div', { style: { fontSize: 'var(--fs-xs)', fontWeight: '700' }, text: '[' + C.QUALITIES[inst.quality].name + '] ' + eDef.name })
            : U.h('div', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: '未装備' }),
          inst ? U.starsEl(inst.stars) : null
        ])
      ]));
    });
    box.appendChild(eqGrid);
    if (cs.activeSets.length) {
      box.appendChild(U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } },
        cs.activeSets.map(function (as) { return U.h('span', { cls: 'tag-chip txt-ok', text: as.name + '(' + as.pieces + '): ' + as.desc }); })
      ));
    }

    // 3 Skills with explicit multipliers
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '技（強さ Ⅰ ＜ Ⅱ ＜ Ⅲ）' }));
    def.skills.forEach(function (sk, idx) {
      var effMult = sk.mult + (idx === 2 ? (cs.mods.s3MultAdd || 0) : 0);
      var effCt = idx === 1 ? Math.max(1, sk.ct - (cs.mods.s2CtRed || 0)) : sk.ct;
      var typeLbl = sk.dmgType === 'phys' ? '物理' : sk.dmgType === 'mag' ? '魔法' : sk.dmgType === 'heal' ? '回復' : '補助';
      var scLbl = { single: '単体', range: '範囲', all: '全体', self: '自身', allySingle: '味方単体', allyAll: '味方全体' }[sk.scope] || '';
      box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '4px' } }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][idx] + '：' + sk.name }),
          U.h('span', { cls: 'tag-chip', text: typeLbl + '・' + scLbl + '・待機' + effCt })
        ]),
        U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
          effMult > 0 ? U.h('span', { cls: 'txt-gold num-mono', text: '倍率 ' + U.fmtMult(effMult) + (sk.hits > 1 ? '（' + sk.hits + '連撃）' : '') }) : null,
          sk.brk > 0 ? U.h('span', { cls: 'txt-warn', text: '盾削り ' + (sk.brk + (idx === 1 ? (cs.mods.s2BrkAdd || 0) : 0)) }) : null
        ]),
        U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: sk.desc })
      ]));
    });

    // ☆7 Ability Tree (3 branches x 4 nodes, max 7pt, free reset!)
    var pts = own.tree.length;
    box.appendChild(U.h('div', { cls: 'sec-heading' }, [
      U.h('span', { text: 'アビリティツリー（' + pts + ' / 7点）' }),
      own.stars >= 7 && pts > 0
        ? U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs', text: '無料リセット',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.resetTree(selHeroId); IKAI.SHELL.toast('ツリーを無料で振り直しました'); rerender(); }
          })
        : U.h('span', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: own.stars >= 7 ? '振り直し無料' : '☆☆☆☆☆☆☆で解放' })
    ]));

    def.trees.forEach(function (br) {
      var nGrid = U.h('div', { cls: 'tree-nodes' });
      br.nodes.forEach(function (nd, ni) {
        var taken = own.tree.indexOf(nd.id) >= 0;
        var chk = IKAI.STATE.canToggleTreeNode(selHeroId, nd.id);
        nGrid.appendChild(U.h('button', {
          type: 'button',
          cls: 'tree-node' + (taken ? ' is-taken' : (chk.ok && own.stars >= 7 ? ' is-avail' : '')),
          onClick: function () {
            var res = IKAI.STATE.toggleTreeNode(selHeroId, nd.id);
            if (res.ok) { IKAI.AUDIO.play(res.action === 'add' ? 'forge' : 'tap'); rerender(); }
            else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(res.msg); }
          }
        }, [
          U.h('span', { style: { fontWeight: '700', fontSize: '10px' }, text: (ni === 3 ? '★' : '') + nd.name }),
          U.h('span', { style: { fontSize: '9px', lineHeight: '1.15' }, text: nd.desc })
        ]));
      });
      box.appendChild(U.h('div', { cls: 'tree-branch' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { cls: 'txt-gold', text: br.name }),
          U.h('span', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: br.tag })
        ]),
        nGrid
      ]));
    });
  }

  function renderPresetsSub(box, st, rerender) {
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '全16枠。仲間4人・陣形・各自の装備・☆☆☆☆☆☆☆ツリー型を丸ごと保存し、ワンタップで呼び出せます。' }));
    for (var i = 0; i < 16; i++) {
      (function (idx) {
        var pr = st.presets[idx];
        var names = pr ? pr.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id] ? IKAI.DATA_HEROES.MAP[id].name : ''; }).join('・') : '（未保存）';
        box.appendChild(U.h('div', { cls: 'card-item' }, [
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip num-mono', text: '枠' + (idx + 1) }),
              U.h('span', { cls: 'card-name', text: pr ? pr.name : '空きスロット' }),
              pr ? U.h('span', { cls: 'tag-chip', text: IKAI.DATA_FORMATIONS.MAP[pr.formation].short }) : null
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: names })
          ]),
          U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
            U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: '保存',
              onClick: function () {
                IKAI.AUDIO.play('tap');
                var defName = pr ? pr.name : (IKAI.DATA_FORMATIONS.MAP[st.formation].short + '編成' + (idx + 1));
                IKAI.STATE.savePreset(idx, defName);
                IKAI.SHELL.toast('プリセット枠' + (idx + 1) + ' に保存しました');
                rerender();
              }
            }),
            pr ? U.h('button', {
              type: 'button', cls: 'btn-pri btn-xs', text: '呼出',
              onClick: function () {
                IKAI.AUDIO.play('forge');
                IKAI.STATE.loadPreset(idx);
                IKAI.SHELL.toast(pr.name + ' を呼び出しました');
                rerender();
              }
            }) : null,
            pr ? U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: '消去',
              onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.deletePreset(idx); rerender(); }
            }) : null
          ])
        ]));
      })(i);
    }
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    var subs = [
      { id: 'party', label: '部隊編成' },
      { id: 'formation', label: '陣形' },
      { id: 'grow', label: '育成・突破' },
      { id: 'presets', label: 'プリセット(16)' }
    ];
    var bar = U.h('div', { cls: 'sub-tabs' });
    subs.forEach(function (sb) {
      bar.appendChild(U.h('button', {
        type: 'button', cls: 'sub-tab-btn' + (subTab === sb.id ? ' is-active' : ''), text: sb.label,
        onClick: function () { IKAI.AUDIO.play('tap'); subTab = sb.id; render(container); }
      }));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('party_' + subTab);
    var rerender = function () { render(container); };
    if (subTab === 'party') renderPartySub(sv.body, st, rerender);
    else if (subTab === 'formation') renderFormationSub(sv.body, st, rerender);
    else if (subTab === 'grow') renderGrowSub(sv.body, st, rerender);
    else renderPresetsSub(sv.body, st, rerender);
    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('party', render);
})(window);
