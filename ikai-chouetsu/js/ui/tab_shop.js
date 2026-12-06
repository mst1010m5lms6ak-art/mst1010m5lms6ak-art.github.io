/* 異界超越 — Per-Mode Exchange Sheet Helper + Upper Info Stage Preview (v3.6) */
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

    var previewIdx = 0;
    var st0 = IKAI.STATE.get();
    for (var fi = 0; fi < items.length; fi++) {
      if (items[fi].kind === 'hero' && !st0.heroes[items[fi].heroId]) { previewIdx = fi; break; }
    }

    function buildShopUpper(sh, st, curInfo, bal) {
      var it = items[previewIdx] || items[0];
      if (!it) return;
      var balBadge = U.h('span', { cls: 'up-pow num-mono', style: { color: curInfo.color }, text: curInfo.name + ' ' + U.fmtNum(bal) });
      if (it.kind === 'hero' || it.kind === 'shard') {
        var hd = IKAI.DATA_HEROES.MAP[it.heroId];
        if (hd) {
          IKAI.UPPER.buildHeroShowcase(sh, hd, st.heroes[hd.id], {
            badge: it.kind === 'hero' ? (st.heroes[hd.id] ? '加入済' : '仲間加入') : ('欠片 ×' + it.qty),
            rightNode: balBadge,
            extraNote: '必要 ' + curInfo.name + ' ' + U.fmtNum(it.cost) + '（商品をタップでプレビュー切替）',
            dualAnim: true
          });
          return;
        }
      }
      if (it.kind === 'equip') {
        var ed = IKAI.DATA_EQUIP.MAP[it.eqId];
        if (ed) {
          IKAI.UPPER.buildEquipShowcase(sh, ed, null, null, {
            badge: '交換装備',
            quality: it.quality,
            stars: 1,
            rightNode: balBadge,
            ownerText: '必要 ' + curInfo.name + ' ' + U.fmtNum(it.cost)
          });
          return;
        }
      }
      var isCore = it.kind === 'core';
      sh.appendChild(IKAI.UPPER.makeHead('交換品', isCore ? ('星核 ×' + it.qty) : ('金貨 ×' + U.fmtNum(it.qty)), balBadge, curInfo.color));
      sh.appendChild(U.h('div', { cls: 'up-hero-split', style: { alignItems: 'center', padding: '6px 0' } }, [
        U.h('div', { cls: 'up-portrait-pedestal is-eq', style: { borderColor: isCore ? '#ffd65c' : '#5caef0' } }, [
          U.icoEl(isCore ? 8 : 6, 3, false)
        ]),
        U.h('div', { cls: 'up-hero-meta', style: { gap: '4px' } }, [
          U.h('div', { cls: 'up-ability-box', text: isCore ? '高星（☆☆☆☆☆☆〜☆☆☆☆☆☆☆）の仲間突破に必要な希少結晶です。' : '仲間突破や「極」装備突破に使う基本資金です。' }),
          U.h('div', { cls: 'num-mono txt-gold', style: { fontSize: '10px' }, text: '現在所持：' + U.fmtNum(isCore ? (st.currencies.core || 0) : (st.currencies.gold || 0)) + ' ／ 必要：' + U.fmtNum(it.cost) })
        ])
      ]));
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

        items.forEach(function (it, idx) {
          var rowTitle = '', thumb = null, ownedHero = false;
          var meta = [];
          if (it.kind === 'hero') {
            var hd = IKAI.DATA_HEROES.MAP[it.heroId];
            if (!hd) return;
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
            if (!hs) return;
            rowTitle = hs.name + 'の欠片 ×' + it.qty;
            thumb = U.makeUnitThumb('hero', hs.id, 'unit-thumb--sm');
            meta.push(
              U.elIcoEl(hs.el),
              U.h('span', { cls: 'num-mono', text: '所持 ' + U.fmtNum(st.shards[it.heroId] || 0) })
            );
          } else if (it.kind === 'equip') {
            var ed = IKAI.DATA_EQUIP.MAP[it.eqId];
            if (!ed) return;
            var qi = C.QUALITIES[it.quality];
            rowTitle = it.label || (ed.name + '［' + qi.name + '］');
            thumb = U.equipIconEl(C.SLOT_MAP[ed.slot].idx, ed.ico, it.quality);
            meta.push(
              U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: qi.name }),
              qi.canBreak ? U.starsEl(1) : null,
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

          var isSel = (previewIdx === idx);
          var canBuy = !ownedHero && bal >= it.cost;
          box.appendChild(U.h('div', {
            cls: 'card-item' + (ownedHero ? ' is-locked-unit' : ''),
            style: { padding: '5px 8px', cursor: 'pointer', borderColor: isSel ? 'var(--brass-hi)' : '' },
            onClick: function () {
              if (previewIdx === idx) return;
              IKAI.AUDIO.play('tap');
              previewIdx = idx;
              show();
            }
          }, [
            thumb,
            U.h('div', { cls: 'card-main' }, [
              U.h('div', { cls: 'card-title-row' }, U.h('span', { cls: 'card-name', text: rowTitle })),
              U.h('div', { cls: 'card-meta' }, meta)
            ]),
            U.h('button', {
              type: 'button',
              cls: (ownedHero ? 'btn-sec' : 'btn-pri') + ' btn-sm',
              disabled: !canBuy,
              onClick: function (ev) {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                previewIdx = idx;
                var res = IKAI.STATE.buyShopItem(it);
                if (res.ok) { IKAI.AUDIO.play('coin'); IKAI.SHELL.toast(res.msg); show(); }
                else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(res.msg); }
              }
            }, ownedHero ? ['加入済'] : [U.curIcoEl(curInfo.id), U.fmtNum(it.cost)])
          ]));
        });
      }, 'sheet_ex_' + mode + (evId ? '_' + evId : ''), {
        upperInfo: {
          title: title,
          accent: curInfo.color,
          buildFn: function (sh) { buildShopUpper(sh, st, curInfo, bal); }
        }
      });
    }
    show();
  }

  IKAI.SHOP_UI = Object.freeze({
    open: openExchange
  });
})(window);
