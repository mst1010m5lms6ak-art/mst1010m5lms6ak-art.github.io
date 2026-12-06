/* 異界超越 — Tab 3: 所持品（通貨・証・記録棚固有素材・装備の欠片・仲間の欠片 + Upper Info Stage v3.6）
 * - STRICT: ZERO lore, ZERO innerHTML, ZERO ellipsis, ZERO digit-stars, ZERO meta text! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var subTab = 'all'; // all | currency | eqShard | heroShard
  var focus = null;   // { kind: 'currency'|'eqShard'|'heroShard', id: string }

  var SUBS = [
    ['all',       'すべて'],
    ['currency',  '通貨・素材'],
    ['eqShard',   '装備欠片'],
    ['heroShard', '仲間欠片']
  ];

  var CUR_GUIDE = {
    gold:      ['全戦場・装備売却・帰還報酬', '仲間突破・「極」装備突破の資金'],
    core:      ['塔50F/100F・総力戦報酬・各種交換', '高星の仲間突破に使う希少結晶'],
    medal:     ['自動周回の勝利報酬限定', '通常タブ「交換」で仲間・欠片・星核へ'],
    tower:     ['塔Ⅰ〜Ⅲの初回制覇報酬', '塔の証交換で限定仲間・星核へ'],
    arena:     ['闘技場の勝利報酬', '闘技交換で限定仲間・星核へ'],
    raid:      ['レイド Lv.1〜Lv.10 の討伐報酬', '討伐交換で限定仲間・匠装備・星核へ'],
    assault:   ['総力戦スコア＆到達報酬', '戦功交換で限定仲間・匠装備・星核へ'],
    ev_sakura: ['記録棚：春宴・千年桜の宵', '同章の交換でリリア・桜花装備へ'],
    ev_summer: ['記録棚：盛夏海岸の潮騒', '同章の交換でルーヴェル・潮騒装備へ'],
    ev_autumn: ['記録棚：秋灯収穫祭', '同章の交換でダイヤ・秋灯装備へ'],
    ev_winter: ['記録棚：白銀聖夜の鐘', '同章の交換でパール・白銀装備へ'],
    ev_school: ['記録棚：異界学園', '同章の交換でリバーブ・学園装備へ'],
    ev_martial:['記録棚：蒼天武闘大会', '同章の交換でコハク・武闘装備へ'],
    ev_onsen:  ['記録棚：湯煙温泉郷', '同章の交換でユメバク・秘湯装備へ'],
    ev_thief:  ['記録棚：白銀仮面の怪盗夜曲', '同章の交換でスミレ・怪盗装備へ']
  };

  function slotIdxOf(slotId) {
    if (slotId === 'weapon') return 0;
    if (slotId === 'armor') return 1;
    if (slotId === 'acc1') return 2;
    return 3;
  }

  function hasBreakableEquip(st, eqDefId) {
    if (!IKAI.STATE.canBreakEquip) return false;
    for (var i = 0; i < st.bag.length; i++) {
      if (st.bag[i].id === eqDefId && IKAI.STATE.canBreakEquip(st.bag[i].uid)) return true;
    }
    return false;
  }

  function countKiwamiOf(st, eqDefId) {
    var c = 0;
    for (var i = 0; i < st.bag.length; i++) {
      if (st.bag[i].id === eqDefId && st.bag[i].quality === 4) c++;
    }
    return c;
  }

  function canBreakHeroById(st, hid) {
    var own = st.heroes[hid];
    if (!own || own.stars >= IKAI.CONFIG.MAX_STARS) return false;
    var cost = C.BREAKTHROUGH_COST[own.stars];
    if (!cost) return false;
    return (st.shards[hid] || 0) >= cost.shards
      && (st.currencies.gold || 0) >= cost.gold
      && (st.currencies.core || 0) >= cost.core;
  }

  function updateUpper(st) {
    if (!IKAI.UPPER) return;
    if (focus && focus.kind === 'heroShard') {
      var hd = IKAI.DATA_HEROES.MAP[focus.id];
      if (hd) {
        var own = st.heroes[hd.id];
        var qty = (st.shards && st.shards[hd.id]) || 0;
        var canBr = canBreakHeroById(st, hd.id);
        IKAI.UPPER.show('所持品 — ' + hd.name + 'の欠片', function (sh) {
          IKAI.UPPER.buildHeroShowcase(sh, hd, own, {
            badge: canBr ? '突破可能' : '仲間欠片',
            rightNode: U.h('span', { cls: 'up-pow num-mono', text: '欠片 ×' + U.fmtNum(qty) }),
            extraNote: own ? 'もう一度タップすると育成画面を開きます' : ('加入先：' + (hd.obtain || '各戦場の交換')),
            showObtain: true
          });
        }, { accent: IKAI.UPPER.elColor(hd.el) });
        return;
      }
    }
    if (focus && focus.kind === 'eqShard') {
      var ed = IKAI.DATA_EQUIP.MAP[focus.id];
      if (ed) {
        var eqQty = (st.equipShards && st.equipShards[ed.id]) || 0;
        var kCnt = countKiwamiOf(st, ed.id);
        var brOk = hasBreakableEquip(st, ed.id);
        IKAI.UPPER.show('所持品 — ' + ed.name + 'の欠片', function (sh) {
          IKAI.UPPER.buildEquipShowcase(sh, ed, null, null, {
            badge: brOk ? '極突破可' : '装備欠片',
            quality: 4,
            stars: 1,
            rightNode: U.h('span', { cls: 'up-pow num-mono', text: '欠片 ×' + U.fmtNum(eqQty) }),
            ownerText: '所持中の「極」装備：' + kCnt + ' 点（希少な「極」の突破に使用）'
          });
        }, { accent: brOk ? '#7ef2ab' : '#ffd65c' });
        return;
      }
    }
    if (focus && focus.kind === 'currency') {
      var ci = C.CUR_MAP[focus.id];
      if (ci) {
        var bal = st.currencies[ci.id] || 0;
        var g = CUR_GUIDE[ci.id] || ['各戦場の報酬', '対応する交換・育成で使用'];
        IKAI.UPPER.show('所持品 — ' + ci.name, function (sh) {
          sh.appendChild(IKAI.UPPER.makeHead(ci.sheet === 'token' ? '固有素材' : '通貨・証', ci.name, U.h('span', { cls: 'up-pow num-mono', style: { color: ci.color }, text: '所持 ' + U.fmtNum(bal) }), ci.color));
          sh.appendChild(U.h('div', { cls: 'up-hero-split', style: { alignItems: 'center', padding: '6px 0' } }, [
            U.h('div', { cls: 'up-portrait-pedestal is-eq', style: { borderColor: ci.color } }, [
              U.curIcoEl(ci.id, false)
            ]),
            U.h('div', { cls: 'up-hero-meta', style: { gap: '5px' } }, [
              U.h('div', { cls: 'up-ability-box' }, [
                U.h('span', { cls: 'up-ab-lbl', text: '入手' }),
                U.h('span', { cls: 'txt-main', text: g[0] })
              ]),
              U.h('div', { cls: 'up-ability-box' }, [
                U.h('span', { cls: 'up-ab-lbl', text: '用途' }),
                U.h('span', { cls: 'txt-sub', text: g[1] })
              ])
            ])
          ]));
          sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
            U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '下の各項目をタップすると詳細プレビューが切り替わります' })
          ]));
        }, { accent: ci.color });
        return;
      }
    }

    // Default summary view
    var eqShTypes = 0, eqShSum = 0, eqBrReady = 0;
    IKAI.DATA_EQUIP.LIST.forEach(function (d) {
      var q = (st.equipShards && st.equipShards[d.id]) || 0;
      if (q > 0) { eqShTypes++; eqShSum += q; if (hasBreakableEquip(st, d.id)) eqBrReady++; }
    });
    var hShTypes = 0, hShSum = 0, hBrReady = 0;
    IKAI.DATA_HEROES.LIST.forEach(function (d) {
      var q = (st.shards && st.shards[d.id]) || 0;
      if (q > 0) { hShTypes++; hShSum += q; if (canBreakHeroById(st, d.id)) hBrReady++; }
    });
    var evOwned = 0;
    C.CURRENCIES.forEach(function (c) { if (c.sheet === 'token' && (st.currencies[c.id] || 0) > 0) evOwned++; });

    IKAI.UPPER.show('所持品', function (sh) {
      sh.appendChild(IKAI.UPPER.makeHead('一覧', '所持品サマリ', U.h('span', { cls: 'up-pow num-mono', text: '金貨 ' + U.fmtNum(st.currencies.gold) })));
      sh.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--3' }, [
        IKAI.UPPER.makeStatCell('異界メダル', U.fmtNum(st.currencies.medal || 0)),
        IKAI.UPPER.makeStatCell('星核', U.fmtNum(st.currencies.core || 0)),
        IKAI.UPPER.makeStatCell('固有素材', evOwned + ' / 8種'),
        IKAI.UPPER.makeStatCell('塔の証', U.fmtNum(st.currencies.tower || 0)),
        IKAI.UPPER.makeStatCell('闘技の証', U.fmtNum(st.currencies.arena || 0)),
        IKAI.UPPER.makeStatCell('討伐/戦功', U.fmtNum(st.currencies.raid || 0) + '/' + U.fmtNum(st.currencies.assault || 0))
      ]));
      sh.appendChild(U.h('div', { cls: 'up-card-grid2' }, [
        U.h('div', { cls: 'up-mini-panel' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '装備の欠片' }),
          U.h('div', { cls: 'num-mono txt-gold', style: { fontSize: '12px', fontWeight: '800' }, text: eqShTypes + '種 / 計 ' + U.fmtNum(eqShSum) + '個' }),
          U.h('div', { cls: eqBrReady ? 'txt-ok' : 'txt-dim', style: { fontSize: '8.5px' }, text: eqBrReady ? ('極突破可能：' + eqBrReady + '種') : '売却で自動蓄積' })
        ]),
        U.h('div', { cls: 'up-mini-panel' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '仲間の欠片' }),
          U.h('div', { cls: 'num-mono txt-gold', style: { fontSize: '12px', fontWeight: '800' }, text: hShTypes + '種 / 計 ' + U.fmtNum(hShSum) + '個' }),
          U.h('div', { cls: hBrReady ? 'txt-ok' : 'txt-dim', style: { fontSize: '8.5px' }, text: hBrReady ? ('突破可能：' + hBrReady + '人') : '加入・突破に使用' })
        ])
      ]));
      sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
        U.h('div', { cls: 'up-ability-box', text: '通貨・装備欠片・仲間欠片をタップすると、詳細・入手先・性能プレビューを表示します。' })
      ]));
    });
  }

  function renderCurrencies(box, st, rerender) {
    var coreList = [];
    var evList = [];
    C.CURRENCIES.forEach(function (ci) {
      if (ci.sheet === 'token') evList.push(ci);
      else coreList.push(ci);
    });

    function makeCurBtn(ci, val, isEv) {
      var isSel = focus && focus.kind === 'currency' && focus.id === ci.id;
      return U.h('button', {
        type: 'button',
        cls: 'item-cell' + (isEv && val === 0 ? ' is-zero' : '') + (isSel ? ' is-picked' : ''),
        style: { cursor: 'pointer', borderColor: isSel ? 'var(--brass-hi)' : '' },
        onClick: function () { IKAI.AUDIO.play('tap'); focus = { kind: 'currency', id: ci.id }; rerender(); }
      }, [
        U.h('span', { cls: 'row-wrap', style: { gap: '4px', alignItems: 'center' } }, [
          U.curIcoEl(ci.id, true),
          U.h('span', { cls: 'item-cell-name', text: ci.name })
        ]),
        U.h('strong', { cls: 'num-mono item-cell-qty', style: { color: (val > 0 || !isEv) ? ci.color : 'var(--text-dim)' }, text: U.fmtNum(val) })
      ]);
    }

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '通貨・戦場の証' }));
    var coreGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '8px' } });
    coreList.forEach(function (ci) { coreGrid.appendChild(makeCurBtn(ci, st.currencies[ci.id] || 0, false)); });
    box.appendChild(coreGrid);

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '異界の記録棚・固有素材' }));
    var evGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '8px' } });
    evList.forEach(function (ci) { evGrid.appendChild(makeCurBtn(ci, st.currencies[ci.id] || 0, true)); });
    box.appendChild(evGrid);
  }

  function renderEquipShards(box, st, rerender) {
    var map = st.equipShards || {};
    var held = [];
    IKAI.DATA_EQUIP.LIST.forEach(function (def) {
      var qty = map[def.id] || 0;
      if (qty > 0) held.push({ def: def, qty: qty, canBr: hasBreakableEquip(st, def.id) });
    });
    held.sort(function (a, b) {
      if (a.canBr !== b.canBr) return a.canBr ? -1 : 1;
      if (b.qty !== a.qty) return b.qty - a.qty;
      return a.def.kana.localeCompare(b.def.kana, 'ja');
    });

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '装備の欠片（' + held.length + '種）' }));
    if (!held.length) {
      box.appendChild(U.h('div', { cls: 'info-plate txt-dim', style: { fontSize: '11px', marginBottom: '8px' }, text: '装備を売却すると、金貨とともに同名装備の欠片が貯まります。' }));
      return;
    }

    var grid = U.h('div', { cls: 'grid-2', style: { marginBottom: '8px' } });
    held.forEach(function (it) {
      var sDef = IKAI.DATA_EQUIP.SET_MAP[it.def.setId];
      var isSel = focus && focus.kind === 'eqShard' && focus.id === it.def.id;
      grid.appendChild(U.h('button', {
        type: 'button',
        cls: 'item-shard-card' + (it.canBr ? ' is-ready' : ''),
        style: { textAlign: 'left', cursor: 'pointer', borderColor: isSel ? 'var(--brass-hi)' : '' },
        onClick: function () { IKAI.AUDIO.play('tap'); focus = { kind: 'eqShard', id: it.def.id }; rerender(); }
      }, [
        U.equipIconEl(slotIdxOf(it.def.slot), it.def.ico, it.canBr ? 4 : 2),
        U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
          U.h('div', { cls: 'item-shard-name', text: it.def.name }),
          U.h('div', { cls: 'row-between', style: { marginTop: '2px', gap: '3px' } }, [
            U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: sDef ? sDef.name : '' }),
            U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [
              it.canBr ? U.h('span', { cls: 'tag-chip txt-ok', style: { fontSize: '8.5px', padding: '0 3px' }, text: '突破可' }) : null,
              U.h('strong', { cls: 'num-mono txt-gold', style: { fontSize: '10.5px' }, text: '×' + U.fmtNum(it.qty) })
            ])
          ])
        ])
      ]));
    });
    box.appendChild(grid);
  }

  function renderHeroShards(box, st, rerender) {
    var map = st.shards || {};
    var held = [];
    IKAI.DATA_HEROES.LIST.forEach(function (def) {
      var qty = map[def.id] || 0;
      if (qty > 0) {
        var own = st.heroes[def.id];
        held.push({ def: def, qty: qty, owned: Boolean(own), stars: own ? own.stars : 0, canBr: canBreakHeroById(st, def.id) });
      }
    });
    held.sort(function (a, b) {
      if (a.canBr !== b.canBr) return a.canBr ? -1 : 1;
      if (a.owned !== b.owned) return a.owned ? -1 : 1;
      if (b.qty !== a.qty) return b.qty - a.qty;
      return a.def.kana.localeCompare(b.def.kana, 'ja');
    });

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '仲間の欠片（' + held.length + '種）' }));
    if (!held.length) {
      box.appendChild(U.h('div', { cls: 'info-plate txt-dim', style: { fontSize: '11px', marginBottom: '8px' }, text: '所持している仲間の欠片はまだありません。' }));
      return;
    }

    var grid = U.h('div', { cls: 'grid-2', style: { marginBottom: '8px' } });
    held.forEach(function (it) {
      var isSel = focus && focus.kind === 'heroShard' && focus.id === it.def.id;
      var card = U.h('button', {
        type: 'button',
        cls: 'item-shard-card' + (it.canBr ? ' is-ready' : ''),
        style: { textAlign: 'left', cursor: 'pointer', borderColor: isSel ? 'var(--brass-hi)' : '' },
        onClick: function () {
          IKAI.AUDIO.play('tap');
          if (isSel && it.owned && IKAI.CHARA_UI && IKAI.CHARA_UI.openHero) {
            IKAI.CHARA_UI.openHero(it.def.id);
          } else {
            focus = { kind: 'heroShard', id: it.def.id };
            rerender();
          }
        }
      }, [
        U.makeUnitThumb('hero', it.def.id, 'unit-thumb--xs'),
        U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
          U.h('div', { cls: 'row-between', style: { gap: '2px' } }, [
            U.h('span', { cls: 'item-shard-name', text: it.def.name }),
            U.h('strong', { cls: 'num-mono txt-gold', style: { fontSize: '10.5px' }, text: '×' + U.fmtNum(it.qty) })
          ]),
          U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '2px', alignItems: 'center' } }, [
            it.owned
              ? U.h('span', { style: { fontSize: '8px', color: '#ffe066', letterSpacing: '-1px', lineHeight: '1' }, text: U.starsText(it.stars) })
              : U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: '未加入' }),
            it.canBr ? U.h('span', { cls: 'tag-chip txt-ok', style: { fontSize: '8.5px', padding: '0 3px' }, text: '突破可' }) : null
          ])
        ])
      ]);
      grid.appendChild(card);
    });
    box.appendChild(grid);
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    updateUpper(st);

    var bar = U.h('div', { cls: 'sub-tab-bar' });
    SUBS.forEach(function (t) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === t[0] ? ' is-active' : ''),
        text: t[1],
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = t[0]; focus = null; render(container); }
      }));
    });
    container.appendChild(bar);

    var rerender = function () { render(container); };
    var sv = U.createScrollView('items_' + subTab);
    var box = sv.body;
    if (subTab === 'all' || subTab === 'currency') renderCurrencies(box, st, rerender);
    if (subTab === 'all' || subTab === 'eqShard') renderEquipShards(box, st, rerender);
    if (subTab === 'all' || subTab === 'heroShard') renderHeroShards(box, st, rerender);

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('items', render);
})(window);
