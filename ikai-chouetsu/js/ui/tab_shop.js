/* 異界超越 — Tab 4: 交換 (6-Currency Deterministic Exchange Shop — ZERO gacha, NO lore here!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var W = IKAI.DATA_WORLD;

  var subTab = 'event';

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);

    var bar = U.h('div', { cls: 'sub-tabs' });
    W.SHOP_TABS.forEach(function (tb) {
      var ci = C.CUR_MAP[tb.cur];
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === tb.id ? ' is-active' : ''),
        onClick: function () { IKAI.AUDIO.play('tap'); subTab = tb.id; render(container); }
      }, [U.icoEl(ci.ico[0], ci.ico[1], true), ci.short]));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('shop_' + subTab);
    var box = sv.body;
    var tabDef = W.SHOP_TABS.filter(function (x) { return x.id === subTab; })[0];
    var curInfo = C.CUR_MAP[tabDef.cur];
    var have = st.currencies[tabDef.cur] || 0;

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'txt-gold' }, [U.icoEl(curInfo.ico[0], curInfo.ico[1], true), ' ' + curInfo.name + ' 交換所']),
        U.h('span', { cls: 'tag-chip txt-gold num-mono', text: '所持 ' + U.fmtNum(have) })
      ]),
      U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '3px' }, text: tabDef.desc })
    ]));

    var items = W.SHOP_ITEMS[subTab] || [];
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        var thumb, title, meta = [], disabled = have < it.cost, btnLbl = curInfo.short + ' ' + it.cost;
        if (it.kind === 'hero') {
          var hd = IKAI.DATA_HEROES.MAP[it.heroId];
          var owned = Boolean(st.heroes[it.heroId]);
          thumb = U.makeUnitThumb('hero', hd.id);
          title = [
            U.h('span', { cls: 'tag-chip txt-gold', text: '仲間' }),
            U.h('span', { cls: 'card-name', text: hd.name }),
            U.starsEl(hd.initStars)
          ];
          meta.push(U.h('span', { cls: 'el-' + hd.el, text: C.EL_MAP[hd.el].name }));
          meta.push(U.h('span', { text: C.RACE_MAP[hd.race].name + ' / ' + C.CLASS_MAP[hd.cls].name }));
          meta.push(U.h('span', { cls: 'txt-dim', text: hd.ability.name }));
          if (owned) { disabled = true; btnLbl = '加入済'; }
        } else if (it.kind === 'shard') {
          var hs = IKAI.DATA_HEROES.MAP[it.heroId];
          thumb = U.makeUnitThumb('hero', hs.id);
          title = [
            U.h('span', { cls: 'card-name', text: hs.name + 'の欠片 ×' + it.qty })
          ];
          meta.push(U.h('span', { cls: 'txt-ok', text: '所持欠片：' + (st.shards[it.heroId] || 0) }));
          meta.push(U.h('span', { cls: 'txt-dim', text: '突破用素材' }));
        } else if (it.kind === 'equip') {
          var ed = IKAI.DATA_EQUIP.MAP[it.eqId];
          var qi = C.QUALITIES[it.quality];
          thumb = U.equipIconEl(C.SLOT_MAP[ed.slot].idx, ed.ico, it.quality);
          title = [
            U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: qi.name + '・確定' }),
            U.h('span', { cls: 'card-name', text: ed.name }),
            U.starsEl(1)
          ];
          meta.push(U.h('span', { text: C.SLOT_MAP[ed.slot].name + ' / ' + ed.setName + '系列' }));
          meta.push(U.h('span', { cls: 'txt-dim', text: qi.trait }));
        } else if (it.kind === 'core') {
          thumb = U.h('span', { cls: 'eq-ico-frame eq-ico-frame--q4' }, U.icoEl(8, 3));
          title = [U.h('span', { cls: 'card-name txt-gold', text: '星核 ×' + it.qty })];
          meta.push(U.h('span', { text: '所持：' + U.fmtNum(st.currencies.core) + '（上位突破素材）' }));
        } else {
          thumb = U.h('span', { cls: 'eq-ico-frame eq-ico-frame--q2' }, U.icoEl(6, 3));
          title = [U.h('span', { cls: 'card-name', text: '金貨 ' + U.fmtNum(it.qty) })];
          meta.push(U.h('span', { text: '所持：' + U.fmtNum(st.currencies.gold) }));
        }

        box.appendChild(U.h('div', { cls: 'card-item' }, [
          thumb,
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, title),
            U.h('div', { cls: 'card-meta' }, meta)
          ]),
          U.h('button', {
            type: 'button', cls: (disabled ? 'btn-sec' : 'btn-pri') + ' btn-sm', disabled: disabled,
            text: btnLbl,
            onClick: function () {
              var res = IKAI.STATE.buyShopItem(it);
              if (res.ok) {
                IKAI.AUDIO.play(it.kind === 'hero' ? 'forge' : 'coin');
                IKAI.SHELL.toast(res.msg);
                IKAI.SHELL.renderHeaderCurrencies();
                render(container);
              } else {
                IKAI.AUDIO.play('err');
                IKAI.SHELL.toast(res.msg);
              }
            }
          })
        ]));
      })(items[i]);
    }

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('shop', render);
})(window);
