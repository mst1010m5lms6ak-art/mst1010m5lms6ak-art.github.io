/* 異界超越 — Tab 3: 交換 (Deterministic exchange shop incl. all 8 unique event materials, ZERO gacha!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var W = IKAI.DATA_WORLD;

  var subTab = 'event';
  var selEventId = 'ev_spring';

  function openEventShop(evId) {
    subTab = 'event';
    if (W.EVENT_MAP[evId]) selEventId = evId;
    IKAI.SHELL.switchTab('shop');
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);

    // Balanced 3x2 grid — all 6 exchange categories visible at once with ZERO clipping on 375px!
    var bar = U.h('div', { cls: 'sub-tab-bar sub-tab-bar--grid6' });
    W.SHOP_TABS.forEach(function (tb) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === tb.id ? ' is-active' : ''),
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = tb.id; render(container); }
      }, [tb.id === 'event' ? U.curIcoEl(W.EVENT_MAP[selEventId].curId, true) : U.curIcoEl(tb.cur, true), tb.name]));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('shop_' + subTab + (subTab === 'event' ? '_' + selEventId : ''));
    var box = sv.body;

    var tabInfo = W.SHOP_TABS.filter(function (x) { return x.id === subTab; })[0];
    var curKey = tabInfo.cur;
    var items = [];

    if (subTab === 'event') {
      // 8 Event material selector pills with unique 16x16 event tokens!
      var evRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } });
      W.EVENTS.forEach(function (ev) {
        var balEv = st.currencies[ev.curId] || 0;
        var ownedH = Boolean(st.heroes[ev.heroId]);
        evRow.appendChild(U.h('button', {
          type: 'button',
          cls: 'btn-pill btn-xs' + (selEventId === ev.id ? ' is-gold' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); selEventId = ev.id; render(container); }
        }, [
          U.curIcoEl(ev.curId, true),
          ev.curName,
          balEv > 0 ? U.h('span', { cls: 'num-mono txt-gold', text: U.fmtNum(balEv) }) : null,
          !ownedH && balEv >= 120 ? U.h('span', { cls: 'txt-ok', text: '★' }) : null
        ]));
      });
      box.appendChild(evRow);
      var evDef = W.EVENT_MAP[selEventId] || W.EVENTS[0];
      curKey = evDef.curId;
      items = W.SHOP_ITEMS.event[evDef.id] || [];
    } else {
      items = W.SHOP_ITEMS[subTab] || [];
    }

    var curInfo = C.CUR_MAP[curKey];
    var bal = st.currencies[curKey] || 0;

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'row-wrap', style: { color: curInfo.color, gap: '4px' } }, [
          U.curIcoEl(curInfo.id, false),
          curInfo.name
        ]),
        U.h('strong', { cls: 'num-mono txt-gold', text: '所持：' + U.fmtNum(bal) })
      ]),
      U.h('div', { cls: 'txt-sub', style: { fontSize: '11px', marginTop: '3px' },
        text: subTab === 'event' ? ('「' + W.EVENT_MAP[selEventId].name + '」で獲得できる固有素材と交換できます。') : tabInfo.desc
      })
    ]));

    items.forEach(function (it) {
      var title = '', thumb = null, ownedHero = false;
      var meta = [];
      if (it.kind === 'hero') {
        var hd = IKAI.DATA_HEROES.MAP[it.heroId];
        ownedHero = Boolean(st.heroes[it.heroId]);
        title = '仲間加入：' + hd.name;
        thumb = U.makeUnitThumb('hero', hd.id);
        meta.push(
          U.h('span', { cls: 'tag-chip tag-chip--el el-' + hd.el }, [U.elIcoEl(hd.el, true), C.EL_MAP[hd.el].name]),
          U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(hd.race, true), C.RACE_MAP[hd.race].name]),
          U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(hd.cls, true), C.CLASS_MAP[hd.cls].name]),
          U.starsEl(hd.initStars)
        );
      } else if (it.kind === 'shard') {
        var hs = IKAI.DATA_HEROES.MAP[it.heroId];
        title = hs.name + 'の欠片 ×' + it.qty;
        thumb = U.makeUnitThumb('hero', hs.id);
        meta.push(
          U.elIcoEl(hs.el, true),
          U.h('span', { cls: 'num-mono', text: '所持欠片：' + U.fmtNum(st.shards[it.heroId] || 0) }),
          U.h('span', { cls: 'txt-dim', text: '突破素材' })
        );
      } else if (it.kind === 'equip') {
        var ed = IKAI.DATA_EQUIP.MAP[it.eqId];
        var qi = C.QUALITIES[it.quality];
        title = it.label || (ed.name + '［' + qi.name + '］');
        thumb = U.equipIconEl(C.SLOT_MAP[ed.slot].idx, ed.ico, it.quality);
        meta.push(
          U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: qi.name }),
          U.starsEl(1),
          U.h('span', { text: IKAI.DATA_EQUIP.SET_MAP[ed.setId].name + '系列' })
        );
      } else if (it.kind === 'core') {
        title = '星核 ×' + it.qty;
        thumb = U.h('div', { cls: 'eq-ico-frame eq-ico-frame--q4' }, U.icoEl(8, 3));
        meta.push(U.h('span', { text: '☆☆☆☆☆☆以降の突破に使用' }));
      } else if (it.kind === 'gold') {
        title = '金貨 ×' + U.fmtNum(it.qty);
        thumb = U.h('div', { cls: 'eq-ico-frame eq-ico-frame--q2' }, U.icoEl(6, 3));
        meta.push(U.h('span', { text: '突破・強化の資金' }));
      }

      var canBuy = !ownedHero && bal >= it.cost;
      box.appendChild(U.h('div', { cls: 'card-item' + (ownedHero ? ' is-locked-unit' : '') }, [
        thumb,
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, U.h('span', { cls: 'card-name', text: title })),
          U.h('div', { cls: 'card-meta' }, meta)
        ]),
        U.h('button', {
          type: 'button',
          cls: (ownedHero ? 'btn-sec' : 'btn-pri') + ' btn-sm',
          disabled: !canBuy,
          onClick: function () {
            var res = IKAI.STATE.buyShopItem(it);
            if (res.ok) { IKAI.AUDIO.play('coin'); IKAI.SHELL.toast(res.msg); render(container); }
            else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(res.msg); }
          }
        }, ownedHero ? ['加入済'] : [U.curIcoEl(curInfo.id, true), U.fmtNum(it.cost)])
      ]));
    });

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHOP_UI = Object.freeze({ openEventShop: openEventShop });
  IKAI.SHELL.registerTab('shop', render);
})(window);
