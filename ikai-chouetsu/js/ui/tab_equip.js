/* 異界超越 — Tab 3: 装備 (Individual instance display, NO stack merge, default sort: Normal->Event > Slot > DropOrder,
 * 2-identical merge, batch merge, auto-sell, bulk-sell preview confirmation, scrollTop preserved, NO lore here!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var F = IKAI.FORMULAS;

  var fltCat = 'all';  // 'all' | 'normal' | 'event'
  var fltSlot = 'all'; // 'all' | 'weapon' | 'armor' | 'acc1' | 'acc2'
  var fltQual = -1;    // -1 = all, 0..4
  var fltOpen = false;
  var PAGE_STEP = 60;
  var showLimit = 60;

  function formatStatList(inst) {
    var es = F.calcEquipStats(inst);
    var arr = [];
    if (es.flat.hp) arr.push('HP+' + es.flat.hp);
    if (es.flat.atk) arr.push('物攻+' + es.flat.atk);
    if (es.flat.mag) arr.push('魔攻+' + es.flat.mag);
    if (es.flat.def) arr.push('物防+' + es.flat.def);
    if (es.flat.mdef) arr.push('魔防+' + es.flat.mdef);
    if (es.flat.spd) arr.push('速度+' + es.flat.spd);
    if (es.flat.crit) arr.push('会心+' + Math.round(es.flat.crit * 100) + '%');
    if (es.flat.brk) arr.push('破砕+' + es.flat.brk);
    if (es.pct.hpPct) arr.push('HP+' + Math.round(es.pct.hpPct * 100) + '%');
    if (es.pct.atkPct) arr.push('物攻+' + Math.round(es.pct.atkPct * 100) + '%');
    if (es.pct.magPct) arr.push('魔攻+' + Math.round(es.pct.magPct * 100) + '%');
    if (es.pct.defPct) arr.push('物防+' + Math.round(es.pct.defPct * 100) + '%');
    if (es.pct.mdefPct) arr.push('魔防+' + Math.round(es.pct.mdefPct * 100) + '%');
    if (es.pct.statusHit) arr.push('異常命中+' + Math.round(es.pct.statusHit * 100) + '%');
    return arr;
  }

  function openEquipDetailSheet(uid) {
    var st = IKAI.STATE.get();
    var inst = IKAI.STATE.findEquip(uid);
    if (!inst) return;
    var def = IKAI.DATA_EQUIP.MAP[inst.id];
    var setDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var q = C.QUALITIES[inst.quality];
    var owner = IKAI.STATE.getEquipOwner(uid);
    var slotInfo = C.SLOT_MAP[def.slot];

    // Find identical un-locked merge partner(s)
    var mats = st.bag.filter(function (x) {
      return x.uid !== uid && !x.locked && x.id === inst.id && x.quality === inst.quality && x.stars === inst.stars;
    });

    IKAI.SHELL.openSheet(def.name + '（' + q.name + '）', function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.equipIconEl(slotInfo.idx, def.ico, inst.quality),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip tag-chip--q' + inst.quality, text: '品質：' + q.name }),
              U.h('span', { cls: 'tag-chip', text: slotInfo.name }),
              U.h('span', { cls: 'tag-chip', text: def.isEvent ? 'イベント' : '通常' })
            ]),
            U.h('div', { style: { margin: '3px 0' } }, U.starsEl(inst.stars, true)),
            U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: '品質特性：' + q.trait + '（固定性能）' })
          ])
        ]),
        U.h('div', { cls: 'row-wrap', style: { marginTop: '7px', gap: '4px' } },
          formatStatList(inst).map(function (t) { return U.h('span', { cls: 'tag-chip txt-gold', text: t }); })
        ),
        U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '6px' } }, [
          U.h('div', { text: 'セット【' + setDef.name + '】 2部位：' + setDef.s2.desc }),
          U.h('div', { text: 'セット【' + setDef.name + '】 4部位：' + setDef.s4.desc })
        ])
      ]));

      // Merge action (2 identical -> stars+1)
      if (inst.stars < 7) {
        box.appendChild(U.h('div', { cls: 'info-plate' }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('div', {}, [
              U.h('div', { style: { fontWeight: '700' } }, ['装備合成 → ', U.starsEl(inst.stars + 1)]),
              U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: '同名・同品質・同星の未保護素材：' + mats.length + '個' })
            ]),
            U.h('button', {
              type: 'button', cls: 'btn-pri btn-sm', disabled: mats.length === 0,
              text: mats.length > 0 ? '2個で合成' : '素材不足',
              onClick: function () {
                // Prefer unequipped material
                mats.sort(function (a, b) { return (IKAI.STATE.getEquipOwner(a.uid) ? 1 : 0) - (IKAI.STATE.getEquipOwner(b.uid) ? 1 : 0); });
                var res = IKAI.STATE.mergeEquipPair(uid, mats[0].uid);
                if (res.ok) {
                  IKAI.AUDIO.play('forge');
                  IKAI.SHELL.toast(def.name + ' が ' + U.starsText(res.inst.stars) + ' に合成されました！');
                  IKAI.SHELL.renderActiveTab();
                  openEquipDetailSheet(uid);
                } else {
                  IKAI.AUDIO.play('err');
                  IKAI.SHELL.toast(res.msg);
                }
              }
            })
          ])
        ]));
      }

      // Quick equip to any active party member
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '装着先の変更' }));
      var eqRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '7px' } });
      st.party.forEach(function (hid) {
        var hd = IKAI.DATA_HEROES.MAP[hid];
        var isCur = owner === hid;
        eqRow.appendChild(U.h('button', {
          type: 'button', cls: (isCur ? 'btn-sec' : 'btn-pri') + ' btn-xs', disabled: isCur,
          text: hd.name + (isCur ? '(装着中)' : 'へ'),
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.STATE.equipItem(hid, uid);
            IKAI.SHELL.toast(hd.name + ' に装備しました');
            IKAI.SHELL.renderActiveTab();
            openEquipDetailSheet(uid);
          }
        }));
      });
      if (owner) {
        eqRow.appendChild(U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs', text: '外す',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.STATE.unequipSlot(owner, def.slot);
            IKAI.SHELL.renderActiveTab();
            openEquipDetailSheet(uid);
          }
        }));
      }
      box.appendChild(eqRow);

      // Lock & Sell
      var sv = IKAI.STATE.sellValue(inst);
      box.appendChild(U.h('div', { cls: 'row-between', style: { marginTop: '6px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-pill' + (inst.locked ? ' is-gold' : ''),
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.STATE.toggleLockEquip(uid);
            IKAI.SHELL.renderActiveTab();
            openEquipDetailSheet(uid);
          }
        }, [U.icoEl(10, 1, true), inst.locked ? '保護中（解除）' : '保護する']),
        U.h('button', {
          type: 'button', cls: 'btn-danger btn-sm', disabled: inst.locked || Boolean(owner),
          text: inst.locked ? '保護中' : (owner ? '装着中' : '売却 (+' + U.fmtNum(sv) + '金貨)'),
          onClick: function () {
            var g = IKAI.STATE.sellEquipOne(uid);
            if (g > 0) {
              IKAI.AUDIO.play('coin');
              IKAI.SHELL.closeSheet();
              IKAI.SHELL.toast('金貨 +' + U.fmtNum(g) + ' で売却しました');
              IKAI.SHELL.renderActiveTab();
            }
          }
        })
      ]));
    });
  }

  function openAutoSellSheet() {
    var st = IKAI.STATE.get();
    function show() {
      IKAI.SHELL.openSheet('自動売却の設定', function (box) {
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '戦闘ドロップおよび帰還報酬で獲得した ☆ 装備を、指定品質以下なら自動で金貨へ換えます。最高品質「極」は自動売却されません。' }));
        box.appendChild(U.h('div', { cls: 'row-between info-plate' }, [
          U.h('strong', { text: '自動売却' }),
          U.h('button', {
            type: 'button', cls: 'btn-pill' + (st.autoSell.enabled ? ' is-on' : ''),
            text: st.autoSell.enabled ? 'ON' : 'OFF',
            onClick: function () { IKAI.AUDIO.play('tap'); st.autoSell.enabled = !st.autoSell.enabled; IKAI.STATE.save(); show(); }
          })
        ]));
        var qRow = U.h('div', { cls: 'row-wrap', style: { margin: '6px 0' } });
        [0, 1, 2, 3].forEach(function (qi) {
          qRow.appendChild(U.h('button', {
            type: 'button', cls: 'btn-pill' + (st.autoSell.maxQuality === qi ? ' is-gold' : ''),
            text: C.QUALITIES[qi].name + '以下',
            onClick: function () { IKAI.AUDIO.play('tap'); st.autoSell.maxQuality = qi; IKAI.STATE.save(); show(); }
          }));
        });
        box.appendChild(U.h('div', { cls: 'info-plate' }, [
          U.h('div', { style: { fontWeight: '700', marginBottom: '4px' }, text: '自動売却する品質の上限' }),
          qRow
        ]));
        box.appendChild(U.h('div', { cls: 'row-between info-plate' }, [
          U.h('span', { text: 'イベント装備は残す' }),
          U.h('button', {
            type: 'button', cls: 'btn-pill' + (st.autoSell.keepEvent ? ' is-on' : ''),
            text: st.autoSell.keepEvent ? '残す' : '売る',
            onClick: function () { IKAI.AUDIO.play('tap'); st.autoSell.keepEvent = !st.autoSell.keepEvent; IKAI.STATE.save(); show(); }
          })
        ]));
      });
    }
    show();
  }

  function openBulkSellSheet() {
    var maxQ = 0;
    var maxS = 1;
    var incEv = false;
    function show() {
      var prev = IKAI.STATE.previewBulkSell(maxQ, incEv, maxS);
      IKAI.SHELL.openSheet('一括売却（保護・装着中は除外）', function (box) {
        var qRow = U.h('div', { cls: 'row-wrap', style: { marginTop: '4px' } });
        [0, 1, 2, 3].forEach(function (qi) {
          qRow.appendChild(U.h('button', {
            type: 'button', cls: 'btn-pill btn-xs' + (maxQ === qi ? ' is-gold' : ''),
            text: C.QUALITIES[qi].name + '以下',
            onClick: function () { IKAI.AUDIO.play('tap'); maxQ = qi; show(); }
          }));
        });
        var sRow = U.h('div', { cls: 'row-wrap', style: { marginTop: '4px' } });
        [1, 2, 3].forEach(function (si) {
          sRow.appendChild(U.h('button', {
            type: 'button', cls: 'btn-pill btn-xs' + (maxS === si ? ' is-gold' : ''),
            text: U.starsText(si) + '以下',
            onClick: function () { IKAI.AUDIO.play('tap'); maxS = si; show(); }
          }));
        });
        box.appendChild(U.h('div', { cls: 'info-plate' }, [
          U.h('div', { text: '品質の上限（極は対象外）' }), qRow,
          U.h('div', { style: { marginTop: '6px' }, text: '星の上限' }), sRow,
          U.h('div', { cls: 'row-between', style: { marginTop: '8px' } }, [
            U.h('span', { text: 'イベント装備も含める' }),
            U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (incEv ? ' is-on' : ''),
              text: incEv ? '含める' : '除外する',
              onClick: function () { IKAI.AUDIO.play('tap'); incEv = !incEv; show(); }
            })
          ])
        ]));
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
          U.h('strong', { cls: 'txt-gold', text: '売却対象：' + prev.count + ' 点 ／ 獲得金貨：+' + U.fmtNum(prev.gold) })
        ]));
        box.appendChild(U.h('button', {
          type: 'button', cls: 'btn-danger', style: { width: '100%' }, disabled: prev.count === 0,
          text: prev.count > 0 ? (prev.count + ' 点をまとめて売却する') : '該当する装備がありません',
          onClick: function () {
            var res = IKAI.STATE.executeBulkSell(prev.uids);
            IKAI.AUDIO.play('coin');
            IKAI.SHELL.closeSheet();
            IKAI.SHELL.toast(res.sold + ' 点を売却（金貨 +' + U.fmtNum(res.gold) + '）');
            IKAI.SHELL.renderActiveTab();
          }
        }));
      });
    }
    show();
  }

  function openBatchMergeSheet(onDone) {
    var prev = IKAI.STATE.previewBatchMerge();
    IKAI.SHELL.openSheet('一括合成の確認', function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '同名・同品質・同星の装備を2個ずつ自動で合成します。保護中・装着中の装備は素材として消費されません。' }));
      if (!prev.totalMerges) {
        box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '現在、合成できる未保護・未装着の組はありません。' }));
        return;
      }
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '合成予定（合計 ' + prev.totalMerges + ' 回）' }));
      prev.rows.forEach(function (rw) {
        var q = C.QUALITIES[rw.quality];
        box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '4px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
              U.h('span', { cls: 'tag-chip tag-chip--q' + rw.quality, text: q.name }),
              U.h('strong', { style: { fontSize: 'var(--fs-sm)' }, text: rw.name })
            ]),
            U.h('span', { cls: 'tag-chip txt-gold num-mono', text: '×' + rw.count + '回' })
          ]),
          U.h('div', { cls: 'row-wrap', style: { marginTop: '2px', gap: '5px', fontSize: 'var(--fs-xs)' } }, [
            U.starsEl(rw.fromStars),
            U.h('span', { cls: 'txt-gold', text: '→' }),
            U.starsEl(rw.toStars)
          ])
        ]));
      });
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%', marginTop: '6px' },
        text: prev.totalMerges + ' 回の合成を実行する',
        onClick: function () {
          var n = IKAI.STATE.batchMergeAll();
          IKAI.SHELL.closeSheet();
          if (n > 0) {
            IKAI.AUDIO.play('forge');
            IKAI.SHELL.toast(n + ' 回の装備合成を行いました！');
            if (onDone) onDone();
          } else {
            IKAI.AUDIO.play('tap');
            IKAI.SHELL.toast('合成できる組がありません');
          }
        }
      }));
    }, 'sheet_batch_merge');
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);

    // Top action ribbon
    var topBar = U.h('div', { cls: 'sub-tabs', style: { justifyContent: 'space-between', alignItems: 'center' } }, [
      U.h('span', { cls: 'num-mono txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: '所持 ' + st.bag.length + '/' + IKAI.CONFIG.MAX_EQUIP_BAG }),
      U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-xs', text: '一括合成',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            openBatchMergeSheet(function () { render(container); });
          }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (st.autoSell.enabled ? ' is-on' : ''),
          text: '自動売却' + (st.autoSell.enabled ? ':' + C.QUALITIES[st.autoSell.maxQuality].name + '↓' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openAutoSellSheet(); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs', text: '一括売却',
          onClick: function () { IKAI.AUDIO.play('tap'); openBulkSellSheet(); }
        })
      ])
    ]);
    container.appendChild(topBar);

    var sv = U.createScrollView('equip_list');
    var box = sv.body;

    // Count duplicate keys so mergeable items show a crisp badge!
    var pairCnt = Object.create(null);
    for (var p = 0; p < st.bag.length; p++) {
      var bi = st.bag[p];
      if (bi.stars < 7) {
        var pk = bi.id + '|' + bi.quality + '|' + bi.stars;
        pairCnt[pk] = (pairCnt[pk] || 0) + 1;
      }
    }

    // Strict Q6 Default Order: Normal->Event > Slot > DropOrder > Stars desc > Quality desc (INDIVIDUAL items, no stacking!)
    var sorted = U.sortEquipInsts(st.bag, IKAI.DATA_EQUIP.MAP).filter(function (it) {
      var d = IKAI.DATA_EQUIP.MAP[it.id];
      if (fltCat === 'normal' && d.isEvent) return false;
      if (fltCat === 'event' && !d.isEvent) return false;
      if (fltSlot !== 'all' && d.slot !== fltSlot) return false;
      if (fltQual >= 0 && it.quality !== fltQual) return false;
      return true;
    });

    var actFlt = (fltCat !== 'all' ? 1 : 0) + (fltSlot !== 'all' ? 1 : 0) + (fltQual >= 0 ? 1 : 0);
    box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } }, [
      U.h('span', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: '個別表示(' + sorted.length + '点) 通常→イベ＞箇所＞入手順' }),
      U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
        actFlt > 0 ? U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs', text: '解除',
          onClick: function () { IKAI.AUDIO.play('tap'); fltCat = 'all'; fltSlot = 'all'; fltQual = -1; render(container); }
        }) : null,
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (actFlt > 0 ? ' is-gold' : ''),
          text: '絞込' + (actFlt > 0 ? '(' + actFlt + ')' : '') + (fltOpen ? ' ▲' : ' ▼'),
          onClick: function () { IKAI.AUDIO.play('tap'); fltOpen = !fltOpen; render(container); }
        })
      ])
    ]));

    if (fltOpen) {
      var drawer = U.h('div', { cls: 'filter-drawer' });
      var fr1 = U.h('div', { cls: 'row-wrap', style: { marginBottom: '4px', gap: '3px' } });
      [['all', '全て'], ['normal', '通常'], ['event', 'イベント']].forEach(function (pair) {
        fr1.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (fltCat === pair[0] ? ' is-gold' : ''), text: pair[1],
          onClick: function () { IKAI.AUDIO.play('tap'); fltCat = pair[0]; render(container); }
        }));
      });
      [['all', '全箇所']].concat(C.EQUIP_SLOTS.map(function (s) { return [s.id, s.name]; })).forEach(function (pair) {
        fr1.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (fltSlot === pair[0] ? ' is-on' : ''), text: pair[1],
          onClick: function () { IKAI.AUDIO.play('tap'); fltSlot = pair[0]; render(container); }
        }));
      });
      drawer.appendChild(fr1);

      var fr2 = U.h('div', { cls: 'row-wrap', style: { gap: '3px' } });
      fr2.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (fltQual === -1 ? ' is-gold' : ''), text: '全品質',
        onClick: function () { IKAI.AUDIO.play('tap'); fltQual = -1; render(container); }
      }));
      C.QUALITIES.forEach(function (q) {
        fr2.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (fltQual === q.id ? ' is-gold' : ''), text: q.name,
          onClick: function () { IKAI.AUDIO.play('tap'); fltQual = q.id; render(container); }
        }));
      });
      drawer.appendChild(fr2);
      box.appendChild(drawer);
    }

    if (st.bag.length >= Math.floor(IKAI.CONFIG.MAX_EQUIP_BAG * 0.85)) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '4px 8px', marginBottom: '5px', fontSize: 'var(--fs-xs)' } }, [
        U.h('span', { cls: 'txt-warn', text: '装備袋が混雑中（' + st.bag.length + '/' + IKAI.CONFIG.MAX_EQUIP_BAG + '）：一括合成や自動売却で整理できます。' })
      ]));
    }

    if (!sorted.length) {
      box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '条件に合う装備がありません。' }));
    } else {
      var visibleCnt = Math.min(sorted.length, showLimit);
      for (var i = 0; i < visibleCnt; i++) {
        (function (it) {
          var d = IKAI.DATA_EQUIP.MAP[it.id];
          var q = C.QUALITIES[it.quality];
          var owner = IKAI.STATE.getEquipOwner(it.uid);
          var canMerge = it.stars < 7 && (pairCnt[it.id + '|' + it.quality + '|' + it.stars] || 0) >= 2;
          box.appendChild(U.h('button', {
            type: 'button', cls: 'card-item',
            onClick: function () { IKAI.AUDIO.play('tap'); openEquipDetailSheet(it.uid); }
          }, [
            U.equipIconEl(C.SLOT_MAP[d.slot].idx, d.ico, it.quality),
            U.h('div', { cls: 'card-main' }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: q.name }),
                U.h('span', { cls: 'card-name', text: d.name }),
                U.starsEl(it.stars),
                it.locked ? U.icoEl(10, 1, true) : null,
                canMerge ? U.h('span', { cls: 'tag-chip txt-ok', text: '合成可' }) : null
              ]),
              U.h('div', { cls: 'card-meta' }, [
                U.h('span', { text: C.SLOT_MAP[d.slot].name + ' / ' + d.setName }),
                U.h('span', { text: formatStatList(it).slice(0, 3).join(' ') }),
                owner ? U.h('span', { cls: 'txt-warn', text: '装着：' + IKAI.DATA_HEROES.MAP[owner].name }) : null
              ])
            ])
          ]));
        })(sorted[i]);
      }
      if (visibleCnt < sorted.length) {
        var remain = sorted.length - visibleCnt;
        box.appendChild(U.h('div', { cls: 'row-between', style: { marginTop: '4px', gap: '6px' } }, [
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm', style: { flex: '1 1 auto' },
            text: 'さらに ' + Math.min(PAGE_STEP, remain) + ' 点表示（残り ' + remain + ' 点）',
            onClick: function () { IKAI.AUDIO.play('tap'); showLimit += PAGE_STEP; render(container); }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-sm',
            text: '全件表示',
            onClick: function () { IKAI.AUDIO.play('tap'); showLimit = sorted.length; render(container); }
          })
        ]));
      }
    }

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('equip', render);
})(window);
