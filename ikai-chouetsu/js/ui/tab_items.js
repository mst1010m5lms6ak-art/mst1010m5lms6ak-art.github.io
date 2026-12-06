/* 異界超越 — Tab 3: 所持品（通貨・証・記録棚固有素材・装備の欠片・仲間の欠片）
 * - STRICT: ZERO lore, ZERO innerHTML, ZERO ellipsis, ZERO digit-stars, ZERO meta text! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var subTab = 'all'; // all | currency | eqShard | heroShard

  var SUBS = [
    ['all',       'すべて'],
    ['currency',  '通貨・素材'],
    ['eqShard',   '装備欠片'],
    ['heroShard', '仲間欠片']
  ];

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

  function canBreakHeroById(st, hid) {
    var own = st.heroes[hid];
    if (!own || own.stars >= IKAI.CONFIG.MAX_STARS) return false;
    var cost = C.BREAKTHROUGH_COST[own.stars];
    if (!cost) return false;
    return (st.shards[hid] || 0) >= cost.shards
      && (st.currencies.gold || 0) >= cost.gold
      && (st.currencies.core || 0) >= cost.core;
  }

  function renderCurrencies(box, st) {
    var coreList = [];
    var evList = [];
    C.CURRENCIES.forEach(function (ci) {
      if (ci.sheet === 'token') evList.push(ci);
      else coreList.push(ci);
    });

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '通貨・戦場の証' }));
    var coreGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '8px' } });
    coreList.forEach(function (ci) {
      coreGrid.appendChild(U.h('div', { cls: 'item-cell' }, [
        U.h('span', { cls: 'row-wrap', style: { gap: '4px', alignItems: 'center' } }, [
          U.curIcoEl(ci.id, true),
          U.h('span', { cls: 'item-cell-name', text: ci.name })
        ]),
        U.h('strong', { cls: 'num-mono item-cell-qty', style: { color: ci.color }, text: U.fmtNum(st.currencies[ci.id] || 0) })
      ]));
    });
    box.appendChild(coreGrid);

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '異界の記録棚・固有素材' }));
    var evGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '8px' } });
    evList.forEach(function (ci) {
      var val = st.currencies[ci.id] || 0;
      evGrid.appendChild(U.h('div', { cls: 'item-cell' + (val === 0 ? ' is-zero' : '') }, [
        U.h('span', { cls: 'row-wrap', style: { gap: '4px', alignItems: 'center' } }, [
          U.curIcoEl(ci.id, true),
          U.h('span', { cls: 'item-cell-name', text: ci.name })
        ]),
        U.h('strong', { cls: 'num-mono item-cell-qty', style: { color: val > 0 ? ci.color : 'var(--text-dim)' }, text: U.fmtNum(val) })
      ]));
    });
    box.appendChild(evGrid);
  }

  function renderEquipShards(box, st) {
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
      grid.appendChild(U.h('div', { cls: 'item-shard-card' + (it.canBr ? ' is-ready' : '') }, [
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

  function renderHeroShards(box, st) {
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
      var card = U.h('button', {
        type: 'button',
        cls: 'item-shard-card' + (it.canBr ? ' is-ready' : ''),
        style: { textAlign: 'left', cursor: 'pointer' },
        onClick: function () {
          IKAI.AUDIO.play('tap');
          if (it.owned && IKAI.CHARA_UI && IKAI.CHARA_UI.openHero) {
            IKAI.CHARA_UI.openHero(it.def.id);
          } else {
            IKAI.SHELL.toast(it.def.name + '：' + it.def.obtain);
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

    var bar = U.h('div', { cls: 'sub-tab-bar' });
    SUBS.forEach(function (t) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === t[0] ? ' is-active' : ''),
        text: t[1],
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = t[0]; render(container); }
      }));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('items_' + subTab);
    var box = sv.body;
    if (subTab === 'all' || subTab === 'currency') renderCurrencies(box, st);
    if (subTab === 'all' || subTab === 'eqShard') renderEquipShards(box, st);
    if (subTab === 'all' || subTab === 'heroShard') renderHeroShards(box, st);

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('items', render);
})(window);
