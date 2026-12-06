/* 異界超越 — Per-Mode Exchange Sheet Helper (standalone 交換所 tab abolished; opened from each battle mode!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var W = IKAI.DATA_WORLD;

  function openExchange(mode, evId) {
    var curKey, items, title;
    if (mode === 'event') {
      var evDef = W.EVENT_MAP[evId] || W.EVENTS[0];
      curKey = evDef.curId;
      items = W.SHOP_ITEMS.event[evDef.id] || [];
      title = evDef.shortTitle + '・交換';
    } else {
      var tabInfo = W.SHOP_TABS.filter(function (x) { return x.id === mode; })[0] || W.SHOP_TABS[5];
      curKey = tabInfo.cur;
      items = W.SHOP_ITEMS[mode] || [];
      title = tabInfo.name;
    }

    function show() {
      var st = IKAI.STATE.get();
      var curInfo = C.CUR_MAP[curKey];
      var bal = st.currencies[curKey] || 0;
      IKAI.SHELL.openSheet(title, function (box) {
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass row-between', style: { padding: '5px 9px' } }, [
          U.h('strong', { cls: 'row-wrap', style: { color: curInfo.color, gap: '4px' } }, [
            U.curIcoEl(curInfo.id, false),
            curInfo.name
          ]),
          U.h('strong', { cls: 'num-mono txt-gold', text: '所持 ' + U.fmtNum(bal) })
        ]));

        items.forEach(function (it) {
          var rowTitle = '', thumb = null, ownedHero = false;
          var meta = [];
          if (it.kind === 'hero') {
            var hd = IKAI.DATA_HEROES.MAP[it.heroId];
            ownedHero = Boolean(st.heroes[it.heroId]);
            rowTitle = '仲間加入：' + hd.name;
            thumb = U.makeUnitThumb('hero', hd.id, 'unit-thumb--sm');
            meta.push(
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + hd.el }, [U.elIcoEl(hd.el), C.EL_MAP[hd.el].name]),
              U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(hd.race), C.RACE_MAP[hd.race].name]),
              U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(hd.cls), C.CLASS_MAP[hd.cls].name]),
              U.starsEl(hd.initStars)
            );
          } else if (it.kind === 'shard') {
            var hs = IKAI.DATA_HEROES.MAP[it.heroId];
            rowTitle = hs.name + 'の欠片 ×' + it.qty;
            thumb = U.makeUnitThumb('hero', hs.id, 'unit-thumb--sm');
            meta.push(
              U.elIcoEl(hs.el),
              U.h('span', { cls: 'num-mono', text: '所持 ' + U.fmtNum(st.shards[it.heroId] || 0) })
            );
          } else if (it.kind === 'equip') {
            var ed = IKAI.DATA_EQUIP.MAP[it.eqId];
            var qi = C.QUALITIES[it.quality];
            rowTitle = it.label || (ed.name + '［' + qi.name + '］');
            thumb = U.equipIconEl(C.SLOT_MAP[ed.slot].idx, ed.ico, it.quality);
            meta.push(
              U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: qi.name }),
              U.starsEl(1),
              U.h('span', { text: IKAI.DATA_EQUIP.SET_MAP[ed.setId].name + '系列' })
            );
          } else if (it.kind === 'core') {
            rowTitle = '星核 ×' + it.qty;
            thumb = U.h('div', { cls: 'eq-ico-frame eq-ico-frame--q4' }, U.icoEl(8, 3));
            meta.push(U.h('span', { text: '高星の突破素材' }));
          } else if (it.kind === 'gold') {
            rowTitle = '金貨 ×' + U.fmtNum(it.qty);
            thumb = U.h('div', { cls: 'eq-ico-frame eq-ico-frame--q2' }, U.icoEl(6, 3));
            meta.push(U.h('span', { text: '突破資金' }));
          }

          var canBuy = !ownedHero && bal >= it.cost;
          box.appendChild(U.h('div', { cls: 'card-item' + (ownedHero ? ' is-locked-unit' : ''), style: { padding: '5px 8px' } }, [
            thumb,
            U.h('div', { cls: 'card-main' }, [
              U.h('div', { cls: 'card-title-row' }, U.h('span', { cls: 'card-name', text: rowTitle })),
              U.h('div', { cls: 'card-meta' }, meta)
            ]),
            U.h('button', {
              type: 'button',
              cls: (ownedHero ? 'btn-sec' : 'btn-pri') + ' btn-sm',
              disabled: !canBuy,
              onClick: function () {
                var res = IKAI.STATE.buyShopItem(it);
                if (res.ok) { IKAI.AUDIO.play('coin'); IKAI.SHELL.toast(res.msg); show(); }
                else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(res.msg); }
              }
            }, ownedHero ? ['加入済'] : [U.curIcoEl(curInfo.id), U.fmtNum(it.cost)])
          ]));
        });
      }, 'sheet_ex_' + mode + (evId ? '_' + evId : ''));
    }
    show();
  }

  IKAI.SHOP_UI = Object.freeze({
    open: openExchange,
    openEventShop: function (evId) { openExchange('event', evId); }
  });
})(window);
