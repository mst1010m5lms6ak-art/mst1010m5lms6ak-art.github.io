/* 異界超越 — Tab 2: キャラ (Unified Party + 4x3 Assault Relay + Growth/Breakthrough/Tree + Equip Compare + Bag + 16 Presets)
 * STRICT: ZERO `lore` (Codex only), ZERO innerHTML, ZERO ellipsis, ZERO digit-stars, ZERO meta text! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var F = IKAI.FORMULAS;

  var subTab = 'team';        // 'team' | 'grow' | 'bag' | 'presets'
  var teamMode = 'normal';    // 'normal' (4) | 'assault' (4x3)
  var selSlot = 0;            // 0..3
  var selAssaultTeam = 0;     // 0..2
  var selHeroId = 'baldo';
  var synOpen = false;
  var hFilterOpen = false;
  var hFilt = { el: 'all', race: 'all', cls: 'all' };

  var bFilterOpen = false;
  var bFilt = { slot: 'all', q: 'all', set: 'all', freeOnly: false };
  var bagLimit = 60;
  var PAGE_STEP = 60;

  function canBreakHero(st, heroId) {
    var h = st.heroes[heroId];
    if (!h || h.stars >= IKAI.CONFIG.MAX_STARS) return false;
    var cost = C.BREAKTHROUGH_COST[h.stars];
    return Boolean(cost && (st.shards[heroId] || 0) >= cost.shards && st.currencies.gold >= cost.gold && st.currencies.core >= cost.core);
  }

  function formatEquipStats(inst) {
    var es = F.calcEquipStats(inst);
    var p = [];
    if (es.flat.hp) p.push('HP+' + es.flat.hp);
    if (es.flat.atk) p.push('物攻+' + es.flat.atk);
    if (es.flat.mag) p.push('魔攻+' + es.flat.mag);
    if (es.flat.def) p.push('物防+' + es.flat.def);
    if (es.flat.mdef) p.push('魔防+' + es.flat.mdef);
    if (es.flat.spd) p.push('速度+' + es.flat.spd);
    if (es.flat.crit) p.push('会心+' + Math.round(es.flat.crit * 100) + '%');
    if (es.flat.brk) p.push('破砕+' + es.flat.brk);
    if (es.pct.hpPct) p.push('HP+' + Math.round(es.pct.hpPct * 100) + '%');
    if (es.pct.atkPct) p.push('物攻+' + Math.round(es.pct.atkPct * 100) + '%');
    if (es.pct.magPct) p.push('魔攻+' + Math.round(es.pct.magPct * 100) + '%');
    if (es.pct.defPct) p.push('物防+' + Math.round(es.pct.defPct * 100) + '%');
    if (es.pct.mdefPct) p.push('魔防+' + Math.round(es.pct.mdefPct * 100) + '%');
    return p;
  }

  function diffChip(label, delta, suffix) {
    if (!delta) return null;
    var cls = delta > 0 ? 'diff-up' : 'diff-dn';
    var arrow = delta > 0 ? '↑' : '↓';
    var sign = delta > 0 ? '+' : '';
    return U.h('span', { cls: 'num-mono ' + cls, style: { fontSize: '10px' }, text: label + sign + U.fmtNum(delta) + (suffix || '') + arrow });
  }

  // Simulate stat diff if `heroId` equips `candUid` (or null to unequip) into `slotId`
  function previewEquipDiff(st, heroId, slotId, candUid) {
    var own = st.heroes[heroId];
    if (!own) return null;
    var syns = st.party.indexOf(heroId) >= 0
      ? IKAI.DATA_SYNERGIES.evaluate(st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean))
      : null;
    var curS = F.calcHeroStats(st, heroId, 0, syns);
    var simEq = { weapon: own.equip.weapon, armor: own.equip.armor, acc1: own.equip.acc1, acc2: own.equip.acc2 };
    simEq[slotId] = candUid;
    var nxtS = F.calcHeroStats(st, heroId, 0, syns, { stars: own.stars, equip: simEq, tree: own.tree });
    return {
      pow: F.calcUnitPower(nxtS) - F.calcUnitPower(curS),
      hp: nxtS.hp - curS.hp,
      atk: nxtS.atk - curS.atk,
      mag: nxtS.mag - curS.mag,
      def: nxtS.def - curS.def,
      mdef: nxtS.mdef - curS.mdef,
      spd: nxtS.spd - curS.spd
    };
  }

  // === Sheets: Equip Picker (with live green↑/red↓ diff!), Equip Detail, Batch Merge, Auto Sell, Bulk Sell ===
  function openEquipPickerSheet(heroId, slotId, onDone) {
    var st = IKAI.STATE.get();
    var hDef = IKAI.DATA_HEROES.MAP[heroId];
    var own = st.heroes[heroId];
    var sl = C.SLOT_MAP[slotId];
    var curUid = own.equip[slotId];

    IKAI.SHELL.openSheet(hDef.name + ' の ' + sl.name, function (box) {
      if (curUid) {
        var curInst = IKAI.STATE.findEquip(curUid);
        if (curInst) {
          var cd = IKAI.DATA_EQUIP.MAP[curInst.id];
          var cq = C.QUALITIES[curInst.quality];
          box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('div', { cls: 'row-wrap', style: { gap: '6px', alignItems: 'center' } }, [
                U.equipIconEl(sl.idx, cd.ico, curInst.quality),
                U.h('div', {}, [
                  U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
                    U.h('strong', { text: cd.name }),
                    U.h('span', { cls: 'tag-chip tag-chip--q' + curInst.quality, text: cq.name }),
                    U.starsEl(curInst.stars)
                  ]),
                  U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '10px' }, text: formatEquipStats(curInst).join(' / ') })
                ])
              ]),
              U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
                U.h('button', {
                  type: 'button', cls: 'btn-sec btn-xs', text: '詳細',
                  onClick: function () { IKAI.AUDIO.play('tap'); openEquipDetailSheet(curUid, function () { openEquipPickerSheet(heroId, slotId, onDone); if (onDone) onDone(); }); }
                }),
                U.h('button', {
                  type: 'button', cls: 'btn-sec btn-xs', text: '外す',
                  onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.unequipSlot(heroId, slotId); IKAI.SHELL.closeSheet(); if (onDone) onDone(); }
                })
              ])
            ])
          ]));
        }
      }

      var cands = st.bag.filter(function (it) {
        var d = IKAI.DATA_EQUIP.MAP[it.id];
        return d && d.slot === slotId && it.uid !== curUid;
      });
      cands = U.sortEquipInsts(cands, IKAI.DATA_EQUIP.MAP);

      // Sort free items first while keeping Q6 order inside each group? Keep best power delta visible cleanly!
      if (!cands.length) {
        box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '付け替え可能な ' + sl.name + ' がありません。' }));
        return;
      }

      cands.slice(0, 80).forEach(function (it) {
        var d = IKAI.DATA_EQUIP.MAP[it.id];
        var q = C.QUALITIES[it.quality];
        var owner = IKAI.STATE.getEquipOwner(it.uid);
        var diff = previewEquipDiff(st, heroId, slotId, it.uid);
        var diffs = [];
        if (diff) {
          var dc = [
            diffChip('戦力', diff.pow),
            diffChip('HP', diff.hp),
            diffChip('物攻', diff.atk),
            diffChip('魔攻', diff.mag),
            diffChip('物防', diff.def),
            diffChip('魔防', diff.mdef),
            diffChip('速', diff.spd)
          ].filter(Boolean);
          diffs = dc.slice(0, 5);
        }
        var mergeable = curUid && IKAI.STATE.findEquip(curUid) && !it.locked && !owner &&
          (function () {
            var ci = IKAI.STATE.findEquip(curUid);
            return ci.stars < IKAI.CONFIG.MAX_STARS && ci.id === it.id && ci.quality === it.quality && ci.stars === it.stars;
          })();

        box.appendChild(U.h('div', { cls: 'card-item' }, [
          U.equipIconEl(sl.idx, d.ico, it.quality),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              it.locked ? U.icoEl(10, 1, true) : null,
              U.h('span', { cls: 'card-name', text: d.name }),
              U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: q.name }),
              U.starsEl(it.stars),
              owner ? U.h('span', { cls: 'tag-chip txt-warn', text: IKAI.DATA_HEROES.MAP[owner].name + '装着中' }) : null
            ]),
            U.h('div', { cls: 'row-wrap', style: { gap: '5px' } }, diffs.length ? diffs : [U.h('span', { cls: 'txt-dim', style: { fontSize: '10px' }, text: '能力差なし' })]),
            U.h('div', { cls: 'txt-dim', style: { fontSize: '9.5px' }, text: IKAI.DATA_EQUIP.SET_MAP[d.setId].name + '系列 / ' + q.trait })
          ]),
          U.h('div', { style: { display: 'flex', flexDirection: 'column', gap: '3px' } }, [
            U.h('button', {
              type: 'button', cls: (owner ? 'btn-sec' : 'btn-pri') + ' btn-xs',
              text: owner ? '付替' : '装備',
              onClick: function () {
                IKAI.AUDIO.play('forge');
                IKAI.STATE.equipItem(heroId, it.uid);
                IKAI.SHELL.toast(hDef.name + ' に ' + d.name + ' を装備しました');
                IKAI.SHELL.closeSheet();
                if (onDone) onDone();
              }
            }),
            mergeable ? U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', style: { borderColor: '#f5d887', color: '#ffe082' },
              text: '合成☆↑',
              onClick: function () {
                var r = IKAI.STATE.mergeEquipPair(curUid, it.uid);
                if (r.ok) {
                  IKAI.AUDIO.play('forge');
                  IKAI.SHELL.toast(d.name + ' が ' + U.starsText(r.stars) + ' に成長！');
                  openEquipPickerSheet(heroId, slotId, onDone);
                  if (onDone) onDone();
                }
              }
            }) : null
          ])
        ]));
      });
    }, 'sheet_eq_pick_' + slotId);
  }

  function openEquipDetailSheet(uid, onDone) {
    var st = IKAI.STATE.get();
    var inst = IKAI.STATE.findEquip(uid);
    if (!inst) return;
    var def = IKAI.DATA_EQUIP.MAP[inst.id];
    var sDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var q = C.QUALITIES[inst.quality];
    var sl = C.SLOT_MAP[def.slot];
    var owner = IKAI.STATE.getEquipOwner(uid);
    var sellG = IKAI.STATE.sellValue(inst);

    var mats = st.bag.filter(function (o) {
      return o.uid !== uid && o.id === inst.id && o.quality === inst.quality && o.stars === inst.stars && !o.locked && !IKAI.STATE.getEquipOwner(o.uid);
    });

    IKAI.SHELL.openSheet(def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.equipIconEl(sl.idx, def.ico, inst.quality),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '14px' }, text: def.name }),
              U.h('span', { cls: 'tag-chip tag-chip--q' + inst.quality, text: q.name })
            ]),
            U.h('div', { style: { margin: '3px 0' } }, U.starsEl(inst.stars, true)),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'tag-chip' }, [U.icoEl(sl.ico[0], sl.ico[1], true), sl.name]),
              U.h('span', { cls: 'tag-chip', text: sDef.name + '系列' }),
              owner ? U.h('span', { cls: 'tag-chip txt-gold', text: IKAI.DATA_HEROES.MAP[owner].name + ' 装着中' }) : U.h('span', { cls: 'tag-chip txt-dim', text: '未装着' })
            ])
          ])
        ]),
        U.h('div', { cls: 'txt-sub num-mono', style: { marginTop: '6px', fontSize: '11.5px' }, text: formatEquipStats(inst).join(' ／ ') }),
        U.h('div', { cls: 'txt-dim', style: { fontSize: '10.5px', marginTop: '3px' }, text: '品質特性：' + q.trait })
      ]));

      box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: '11px' } }, [
        U.h('strong', { cls: 'txt-gold', text: sDef.name + ' セット効果' }),
        U.h('div', { text: '2箇所：' + sDef.s2.desc }),
        U.h('div', { text: '4箇所：' + sDef.s4.desc })
      ]));

      // Actions: Lock / Merge / Sell
      box.appendChild(U.h('div', { cls: 'row-wrap', style: { gap: '5px', marginBottom: '7px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm' + (inst.locked ? ' is-active' : ''),
          onClick: function () {
            IKAI.AUDIO.play('tap');
            var lk = IKAI.STATE.toggleLockEquip(uid);
            IKAI.SHELL.toast(lk ? '保護しました' : '保護を解除しました');
            openEquipDetailSheet(uid, onDone);
            if (onDone) onDone();
          }
        }, [U.icoEl(10, 1, true), inst.locked ? '保護中' : '保護する']),
        inst.stars < IKAI.CONFIG.MAX_STARS
          ? U.h('button', {
              type: 'button', cls: 'btn-pri btn-sm', disabled: mats.length === 0,
              text: mats.length > 0 ? ('合成して ' + U.starsText(inst.stars + 1) + ' へ') : '同名同品質同星なし',
              onClick: function () {
                var r = IKAI.STATE.mergeEquipPair(uid, mats[0].uid);
                if (r.ok) {
                  IKAI.AUDIO.play('forge');
                  IKAI.SHELL.toast(def.name + ' が ' + U.starsText(r.stars) + ' に成長！');
                  openEquipDetailSheet(uid, onDone);
                  if (onDone) onDone();
                } else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(r.msg); }
              }
            })
          : U.h('span', { cls: 'tag-chip txt-gold', text: '最高星到達' }),
        owner
          ? U.h('button', {
              type: 'button', cls: 'btn-sec btn-sm', text: '外す',
              onClick: function () {
                IKAI.AUDIO.play('tap');
                IKAI.STATE.unequipSlot(owner, def.slot);
                openEquipDetailSheet(uid, onDone);
                if (onDone) onDone();
              }
            })
          : U.h('button', {
              type: 'button', cls: 'btn-danger btn-sm', disabled: inst.locked,
              text: inst.locked ? '保護中' : ('売却 +' + U.fmtNum(sellG)),
              onClick: function () {
                var r = IKAI.STATE.sellEquipOne(uid);
                if (r.ok) { IKAI.AUDIO.play('coin'); IKAI.SHELL.toast('金貨 +' + U.fmtNum(r.gold)); IKAI.SHELL.closeSheet(); if (onDone) onDone(); }
                else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(r.msg); }
              }
            })
      ]));

      // Quick equip to any owned hero
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '仲間に装着する' }));
      var owned = U.sortHeroes(Object.keys(st.heroes).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }));
      // Put active party first
      owned.sort(function (a, b) {
        var ia = st.party.indexOf(a.id) >= 0 ? 0 : 1;
        var ib = st.party.indexOf(b.id) >= 0 ? 0 : 1;
        return ia - ib;
      });
      var hGrid = U.h('div', { cls: 'grid-2' });
      owned.forEach(function (hd) {
        var isHere = (owner === hd.id);
        var inP = st.party.indexOf(hd.id) >= 0;
        var df = previewEquipDiff(st, hd.id, def.slot, uid);
        hGrid.appendChild(U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs' + (isHere ? ' is-active' : ''),
          disabled: isHere,
          style: { justifyContent: 'space-between', padding: '4px 6px' },
          onClick: function () {
            IKAI.AUDIO.play('forge');
            IKAI.STATE.equipItem(hd.id, uid);
            IKAI.SHELL.toast(hd.name + ' に装備しました');
            openEquipDetailSheet(uid, onDone);
            if (onDone) onDone();
          }
        }, [
          U.h('span', { cls: 'row-wrap', style: { gap: '3px' } }, [U.elIcoEl(hd.el, true), hd.name + (inP ? '★' : '')]),
          isHere ? U.h('span', { cls: 'txt-gold', text: '装着中' })
                 : (df && df.pow !== 0 ? U.h('span', { cls: 'num-mono ' + (df.pow > 0 ? 'diff-up' : 'diff-dn'), text: (df.pow > 0 ? '+' : '') + df.pow }) : U.h('span', { cls: 'txt-dim', text: '±0' }))
        ]));
      });
      box.appendChild(hGrid);
    }, 'sheet_eq_detail_' + uid);
  }

  function openBatchMergeSheet(onDone) {
    var pv = IKAI.STATE.previewBatchMerge();
    IKAI.SHELL.openSheet('一括合成の確認', function (box) {
      if (!pv || pv.totalMerges <= 0) {
        box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: 'いま合成できる未保護・未装着の装備組はありません。' }));
        return;
      }
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('strong', { cls: 'txt-gold', text: pv.totalMerges + ' 回の合成を実行できます（消費 ' + pv.consumed + '点）' }),
        U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '2px' }, text: '保護中・他者装着中の装備は素材に消費されません。装着中の装備が土台として強化されることはあります。' })
      ]));
      pv.entries.slice(0, 40).forEach(function (en) {
        var d = IKAI.DATA_EQUIP.MAP[en.id];
        var sl = C.SLOT_MAP[d.slot];
        var q = C.QUALITIES[en.quality];
        box.appendChild(U.h('div', { cls: 'card-item', style: { padding: '5px 8px' } }, [
          U.equipIconEl(sl.idx, d.ico, en.quality),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              U.h('span', { cls: 'tag-chip tag-chip--q' + en.quality, text: q.name }),
              U.h('span', { cls: 'num-mono txt-ok', text: '×' + en.count })
            ]),
            U.h('div', { cls: 'card-meta' }, [U.starsEl(en.fromStars), ' → ', U.starsEl(en.toStars)])
          ])
        ]));
      });
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%', marginTop: '6px' },
        text: '一括合成を実行する（' + pv.totalMerges + '回）',
        onClick: function () {
          var n = IKAI.STATE.batchMergeAll();
          IKAI.AUDIO.play('forge');
          IKAI.SHELL.closeSheet();
          IKAI.SHELL.toast(n + ' 回の装備合成を完了しました！');
          if (onDone) onDone();
        }
      }));
    }, 'sheet_batch_merge');
  }

  function openAutoSellSheet(onDone) {
    function show() {
      var st = IKAI.STATE.get();
      var as = st.autoSell;
      IKAI.SHELL.openSheet('自動売却の設定', function (box) {
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { fontSize: '11px' }, text: '戦闘や帰還報酬で得た ☆ 装備を、指定品質以下なら自動で金貨へ換えます。最高品質「極」は決して自動売却されません。' }));
        box.appendChild(U.h('div', { cls: 'row-between info-plate' }, [
          U.h('span', { text: '自動売却' }),
          U.h('button', {
            type: 'button', cls: 'btn-pill' + (as.enabled ? ' is-on' : ''),
            onClick: function () { IKAI.AUDIO.play('tap'); as.enabled = !as.enabled; IKAI.STATE.save(); show(); if (onDone) onDone(); }
          }, [U.h('span', { cls: 'toggle-ico' + (as.enabled ? ' is-on' : '') }), as.enabled ? 'ON' : 'OFF'])
        ]));
        box.appendChild(U.h('div', { cls: 'info-plate' }, [
          U.h('div', { style: { marginBottom: '5px' }, text: '対象品質の上限' }),
          U.h('div', { cls: 'row-wrap' }, [0, 1, 2, 3].map(function (qi) {
            return U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (as.maxQuality === qi ? ' is-gold' : ''),
              text: C.QUALITIES[qi].name + (qi === 0 ? 'のみ' : '以下'),
              onClick: function () { IKAI.AUDIO.play('tap'); as.maxQuality = qi; IKAI.STATE.save(); show(); if (onDone) onDone(); }
            });
          }))
        ]));
        box.appendChild(U.h('div', { cls: 'row-between info-plate' }, [
          U.h('span', { text: 'イベント装備を残す' }),
          U.h('button', {
            type: 'button', cls: 'btn-pill' + (as.keepEvent ? ' is-on' : ''),
            onClick: function () { IKAI.AUDIO.play('tap'); as.keepEvent = !as.keepEvent; IKAI.STATE.save(); show(); }
          }, [U.h('span', { cls: 'toggle-ico' + (as.keepEvent ? ' is-on' : '') }), as.keepEvent ? '残す' : '対象に含む'])
        ]));
      });
    }
    show();
  }

  function openBulkSellSheet(onDone) {
    var maxQ = 0, incEv = false, maxS = 1;
    function show() {
      var pv = IKAI.STATE.previewBulkSell(maxQ, incEv, maxS);
      IKAI.SHELL.openSheet('一括売却の確認', function (box) {
        box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: '11px' } }, [
          U.h('div', { style: { marginBottom: '4px' }, text: '品質の上限（極・保護中・装着中は除外）' }),
          U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } }, [0, 1, 2, 3].map(function (qi) {
            return U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (maxQ === qi ? ' is-gold' : ''),
              text: C.QUALITIES[qi].name + (qi === 0 ? 'のみ' : '以下'),
              onClick: function () { IKAI.AUDIO.play('tap'); maxQ = qi; show(); }
            });
          })),
          U.h('div', { style: { marginBottom: '4px' }, text: '星の上限' }),
          U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px' } }, [1, 2, 3].map(function (si) {
            return U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (maxS === si ? ' is-gold' : ''),
              text: U.starsText(si) + '以下',
              onClick: function () { IKAI.AUDIO.play('tap'); maxS = si; show(); }
            });
          })),
          U.h('button', {
            type: 'button', cls: 'btn-pill btn-xs' + (incEv ? ' is-gold' : ''),
            text: incEv ? 'イベント装備も含める' : 'イベント装備は除外',
            onClick: function () { IKAI.AUDIO.play('tap'); incEv = !incEv; show(); }
          })
        ]));
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass row-between' }, [
          U.h('span', { text: '売却対象：' + pv.count + ' 点' }),
          U.h('strong', { cls: 'num-mono txt-gold', text: '金貨 +' + U.fmtNum(pv.gold) })
        ]));
        box.appendChild(U.h('button', {
          type: 'button', cls: 'btn-danger', style: { width: '100%' }, disabled: pv.count === 0,
          text: pv.count > 0 ? (pv.count + ' 点を売却する（+' + U.fmtNum(pv.gold) + '）') : '該当装備なし',
          onClick: function () {
            var r = IKAI.STATE.executeBulkSell(pv.uids);
            IKAI.AUDIO.play('coin');
            IKAI.SHELL.closeSheet();
            IKAI.SHELL.toast(r.sold + ' 点を売却し 金貨 +' + U.fmtNum(r.gold));
            if (onDone) onDone();
          }
        }));
      });
    }
    show();
  }

  // === Sub-Tab 1: 編成 (Normal 4 + Total Assault 4x3 Relay!) ===
  function countHeroFilters() {
    return (hFilt.el !== 'all' ? 1 : 0) + (hFilt.race !== 'all' ? 1 : 0) + (hFilt.cls !== 'all' ? 1 : 0);
  }

  function renderTeamSub(box, st, rerender) {
    // Mode switch: 通常部隊(4) / 総力戦(4×3)
    var mRow = U.h('div', { cls: 'row-between', style: { marginBottom: '6px' } }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-pill' + (teamMode === 'normal' ? ' is-gold' : ''),
          text: '通常部隊（4人）',
          onClick: function () { IKAI.AUDIO.play('tap'); teamMode = 'normal'; selSlot = 0; rerender(); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pill' + (teamMode === 'assault' ? ' is-gold' : ''),
          text: '総力戦（4×3）',
          onClick: function () { IKAI.AUDIO.play('tap'); teamMode = 'assault'; selSlot = 0; rerender(); }
        })
      ]),
      teamMode === 'assault'
        ? U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs', text: 'おまかせ編成',
            onClick: function () { IKAI.AUDIO.play('forge'); IKAI.STATE.autoFillAssaultTeams(); IKAI.SHELL.toast('総力戦3部隊を戦力順で編成しました'); rerender(); }
          })
        : U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '11px', fontWeight: '700' }, text: '戦力 ' + U.fmtNum(F.calcPartyPower(st)) })
    ]);
    box.appendChild(mRow);

    var curIds = [];
    if (teamMode === 'assault') {
      // 3-team tabs with power summary
      var tTabs = U.h('div', { cls: 'grid-3', style: { marginBottom: '6px' } });
      for (var ti = 0; ti < 3; ti++) {
        (function (idx) {
          var row = (st.assaultTeams && st.assaultTeams[idx]) || [null, null, null, null];
          var cnt = row.filter(Boolean).length;
          var tp = F.calcTeamPower(st, row);
          tTabs.appendChild(U.h('button', {
            type: 'button',
            cls: 'btn-sec btn-xs' + (selAssaultTeam === idx ? ' is-active' : ''),
            style: { flexDirection: 'column', gap: '1px', padding: '4px 3px', minHeight: '38px' },
            onClick: function () { IKAI.AUDIO.play('tap'); selAssaultTeam = idx; selSlot = 0; rerender(); }
          }, [
            U.h('span', { text: '第' + (idx + 1) + '部隊 (' + cnt + '/4)' }),
            U.h('span', { cls: 'num-mono txt-dim', style: { fontSize: '9.5px' }, text: cnt ? U.fmtNum(tp) : '空き' })
          ]));
        })(ti);
      }
      box.appendChild(tTabs);
      curIds = (st.assaultTeams && st.assaultTeams[selAssaultTeam]) || [null, null, null, null];
      box.appendChild(U.h('div', { cls: 'row-between txt-sub', style: { fontSize: '10.5px', marginBottom: '4px' } }, [
        U.h('span', { text: '第' + (selAssaultTeam + 1) + '部隊の枠 ' + (selSlot + 1) + ' を選択中（重複不可）' }),
        U.h('strong', { cls: 'num-mono txt-gold', text: '3部隊合計 ' + U.fmtNum(F.calcAssaultTotalPower(st)) })
      ]));
    } else {
      curIds = [st.party[0] || null, st.party[1] || null, st.party[2] || null, st.party[3] || null];
    }

    // 4 Active Slots (zero overlap, 1-tap slot select, quick jump to Growth/Equip!)
    var slotGrid = U.h('div', { cls: 'party-slot-grid' });
    for (var s = 0; s < 4; s++) {
      (function (si, hid) {
        var d = hid ? IKAI.DATA_HEROES.MAP[hid] : null;
        var own = hid ? st.heroes[hid] : null;
        var picked = (selSlot === si);
        if (d && own) {
          var canBr = canBreakHero(st, hid);
          slotGrid.appendChild(U.h('div', {
            cls: 'party-slot' + (picked ? ' is-picked' : ''),
            style: { cursor: 'pointer' },
            onClick: function () { IKAI.AUDIO.play('tap'); selSlot = si; rerender(); }
          }, [
            canBr ? U.h('span', { cls: 'nav-badge-dot', style: { top: '3px', right: '3px' } }) : null,
            U.makeUnitThumb('hero', d.id, 'unit-thumb--xs'),
            U.h('div', { cls: 'row-wrap', style: { gap: '2px', justifyContent: 'center' } }, [
              U.elIcoEl(d.el, true),
              U.h('span', { cls: 'party-slot-name', text: d.name })
            ]),
            U.starsEl(own.stars),
            U.h('button', {
              type: 'button', cls: 'btn-sec',
              style: { minHeight: '19px', padding: '1px 6px', fontSize: '9.5px', marginTop: '2px', width: '100%' },
              text: '育成',
              onClick: function (e) { e.stopPropagation(); IKAI.AUDIO.play('tab'); selHeroId = d.id; subTab = 'grow'; rerender(); }
            })
          ]));
        } else {
          slotGrid.appendChild(U.h('button', {
            type: 'button', cls: 'party-slot is-empty' + (picked ? ' is-picked' : ''),
            onClick: function () { IKAI.AUDIO.play('tap'); selSlot = si; rerender(); }
          }, [
            U.h('span', { text: '枠 ' + (si + 1) }),
            U.h('span', { text: '空き' })
          ]));
        }
      })(s, curIds[s]);
    }
    box.appendChild(slotGrid);

    // Collapsible Synergies for active slot group
    var actDefs = curIds.filter(Boolean).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
    var syns = IKAI.DATA_SYNERGIES.evaluate(actDefs);
    box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } }, [
      U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (syns.length ? ' is-gold' : ''),
        text: '発動シナジー (' + syns.length + ') ' + (synOpen ? '▲' : '▼'),
        onClick: function () { IKAI.AUDIO.play('tap'); synOpen = !synOpen; rerender(); }
      }),
      U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (countHeroFilters() ? ' is-gold' : ''),
        text: '絞込' + (countHeroFilters() ? '(' + countHeroFilters() + ')' : '') + (hFilterOpen ? ' ▲' : ' ▼'),
        onClick: function () { IKAI.AUDIO.play('tap'); hFilterOpen = !hFilterOpen; rerender(); }
      })
    ]));

    if (synOpen) {
      box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', fontSize: '10.5px' } },
        syns.length
          ? syns.map(function (sy) {
              return U.h('div', { style: { padding: '2px 0' } }, [
                U.h('strong', { cls: 'txt-gold', text: sy.name + '：' }),
                U.h('span', { cls: 'txt-ok', text: sy.statDesc })
              ]);
            })
          : [U.h('span', { cls: 'txt-dim', text: '現在発動中のシナジーはありません（属性・種族・クラス・絆を揃えると発動）' })]
      ));
    }

    if (hFilterOpen) {
      var fd = U.h('div', { cls: 'filter-drawer' });
      var rEl = U.h('div', { cls: 'filter-row' }, U.h('span', { cls: 'filter-lbl', text: '属性' }));
      rEl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.el === 'all' ? ' is-gold' : ''), text: '全', onClick: function () { hFilt.el = 'all'; rerender(); } }));
      C.ELEMENTS.forEach(function (e) {
        rEl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.el === e.id ? ' is-gold' : ''), onClick: function () { hFilt.el = e.id; rerender(); } }, [U.elIcoEl(e.id, true), e.name]));
      });
      var rRc = U.h('div', { cls: 'filter-row' }, U.h('span', { cls: 'filter-lbl', text: '種族' }));
      rRc.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.race === 'all' ? ' is-gold' : ''), text: '全', onClick: function () { hFilt.race = 'all'; rerender(); } }));
      C.RACES.forEach(function (r) {
        rRc.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.race === r.id ? ' is-gold' : ''), onClick: function () { hFilt.race = r.id; rerender(); } }, [U.raceIcoEl(r.id, true), r.name]));
      });
      var rCl = U.h('div', { cls: 'filter-row' }, U.h('span', { cls: 'filter-lbl', text: '職業' }));
      rCl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.cls === 'all' ? ' is-gold' : ''), text: '全', onClick: function () { hFilt.cls = 'all'; rerender(); } }));
      C.CLASSES.forEach(function (c) {
        rCl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.cls === c.id ? ' is-gold' : ''), onClick: function () { hFilt.cls = c.id; rerender(); } }, [U.clsIcoEl(c.id, true), c.name]));
      });
      fd.appendChild(rEl); fd.appendChild(rRc); fd.appendChild(rCl);
      if (countHeroFilters()) {
        fd.appendChild(U.h('button', { type: 'button', cls: 'btn-sec btn-xs', style: { alignSelf: 'flex-end' }, text: '絞込リセット', onClick: function () { hFilt = { el: 'all', race: 'all', cls: 'all' }; rerender(); } }));
      }
      box.appendChild(fd);
    }

    // Hero roster (Q6 order: element > race > class > kana; owned first, unowned dimmed below)
    var allH = U.sortHeroes(IKAI.DATA_HEROES.LIST).filter(function (d) {
      if (hFilt.el !== 'all' && d.el !== hFilt.el) return false;
      if (hFilt.race !== 'all' && d.race !== hFilt.race) return false;
      if (hFilt.cls !== 'all' && d.cls !== hFilt.cls) return false;
      return true;
    });
    var ownedList = allH.filter(function (d) { return Boolean(st.heroes[d.id]); });
    var lockedList = allH.filter(function (d) { return !st.heroes[d.id]; });

    box.appendChild(U.h('div', { cls: 'sec-heading' }, [
      U.h('span', { text: '加入済みの仲間（' + ownedList.length + '人）' }),
      teamMode === 'assault' && curIds[selSlot]
        ? U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs', text: '枠' + (selSlot + 1) + 'を外す',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.setAssaultSlot(selAssaultTeam, selSlot, null); rerender(); }
          })
        : null
    ]));

    ownedList.forEach(function (d) {
      var own = st.heroes[d.id];
      var cs = F.calcHeroStats(st, d.id, 0, null);
      var upow = F.calcUnitPower(cs);
      var canBr = canBreakHero(st, d.id);
      var badge = null, btnLbl = '枠' + (selSlot + 1) + 'へ', isCur = false;

      if (teamMode === 'normal') {
        var pi = st.party.indexOf(d.id);
        if (pi >= 0) {
          isCur = (pi === selSlot);
          badge = U.h('span', { cls: 'tag-chip txt-ok', text: '枠' + (pi + 1) });
          btnLbl = isCur ? '編成中' : '入替';
        }
      } else {
        var ao = IKAI.STATE.findAssaultOwner(d.id);
        if (ao) {
          isCur = (ao.team === selAssaultTeam && ao.slot === selSlot);
          badge = U.h('span', { cls: 'tag-chip ' + (ao.team === selAssaultTeam ? 'txt-ok' : 'txt-warn'), text: '第' + (ao.team + 1) + '隊・' + (ao.slot + 1) });
          btnLbl = isCur ? '外す' : '入替';
        }
      }

      var eqCnt = ['weapon', 'armor', 'acc1', 'acc2'].filter(function (k) { return Boolean(own.equip[k]); }).length;
      box.appendChild(U.h('div', { cls: 'card-item' + (isCur ? ' is-selected' : '') }, [
        U.makeUnitThumb('hero', d.id),
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            U.h('span', { cls: 'card-name', text: d.name }),
            U.starsEl(own.stars),
            badge,
            canBr ? U.h('span', { cls: 'tag-chip txt-gold', style: { borderColor: '#ffe066' }, text: '突破可' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
            U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
            U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name]),
            U.h('span', { cls: 'num-mono', text: '戦力' + U.fmtNum(upow) }),
            U.h('span', { cls: 'txt-dim num-mono', text: '装備' + eqCnt + '/4' })
          ])
        ]),
        U.h('div', { style: { display: 'flex', flexDirection: 'column', gap: '3px' } }, [
          U.h('button', {
            type: 'button',
            cls: (isCur ? 'btn-sec' : 'btn-pri') + ' btn-xs',
            disabled: teamMode === 'normal' && isCur,
            text: btnLbl,
            onClick: function () {
              IKAI.AUDIO.play('tap');
              if (teamMode === 'normal') {
                var idx = st.party.indexOf(d.id);
                if (idx >= 0) {
                  var tmp = st.party[selSlot];
                  st.party[selSlot] = d.id;
                  st.party[idx] = tmp;
                } else {
                  st.party[selSlot] = d.id;
                }
                IKAI.STATE.markPartyChanged();
                selSlot = (selSlot + 1) % 4;
              } else {
                if (isCur) IKAI.STATE.setAssaultSlot(selAssaultTeam, selSlot, null);
                else {
                  IKAI.STATE.setAssaultSlot(selAssaultTeam, selSlot, d.id);
                  selSlot = (selSlot + 1) % 4;
                }
              }
              rerender();
            }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs', text: '育成',
            onClick: function () { IKAI.AUDIO.play('tab'); selHeroId = d.id; subTab = 'grow'; rerender(); }
          })
        ])
      ]));
    });

    if (lockedList.length) {
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '未加入の仲間（' + lockedList.length + '人）' }));
      lockedList.forEach(function (d) {
        var sh = st.shards[d.id] || 0;
        box.appendChild(U.h('div', { cls: 'card-item is-locked-unit' }, [
          U.makeUnitThumb('hero', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.icoEl(10, 1, true),
              U.h('span', { cls: 'card-name', text: d.name }),
              U.starsEl(d.initStars)
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.elIcoEl(d.el, true),
              U.h('span', { text: d.obtain }),
              sh > 0 ? U.h('span', { cls: 'num-mono txt-gold', text: '欠片 ' + sh }) : null
            ])
          ])
        ]));
      });
    }
  }

  // === Sub-Tab 2: 育成・装備 (Selected hero all-in-one hub!) ===
  function renderGrowSub(box, st, rerender) {
    if (!st.heroes[selHeroId]) selHeroId = st.party[0] || Object.keys(st.heroes)[0];
    var ownedIds = U.sortHeroes(Object.keys(st.heroes).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; })).map(function (d) { return d.id; });
    ownedIds.sort(function (a, b) {
      var ia = st.party.indexOf(a), ib = st.party.indexOf(b);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return 0;
    });

    // Quick-switch horizontal hero rail!
    var rail = U.h('div', { cls: 'hero-rail' });
    ownedIds.forEach(function (id) {
      var d = IKAI.DATA_HEROES.MAP[id];
      var inP = st.party.indexOf(id) >= 0;
      var cb = canBreakHero(st, id);
      rail.appendChild(U.h('button', {
        type: 'button',
        cls: 'hero-rail-chip' + (id === selHeroId ? ' is-active' : '') + (inP ? ' in-party' : ''),
        onClick: function () { IKAI.AUDIO.play('tap'); selHeroId = id; rerender(); }
      }, [
        U.makeUnitThumb('hero', id, 'unit-thumb--xs'),
        U.h('span', { text: d.name + (cb ? '★' : '') })
      ]));
    });
    box.appendChild(rail);

    var def = IKAI.DATA_HEROES.MAP[selHeroId];
    var own = st.heroes[selHeroId];
    var inParty = st.party.indexOf(selHeroId) >= 0;
    var syns = inParty ? IKAI.DATA_SYNERGIES.evaluate(st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean)) : null;
    var cs = F.calcHeroStats(st, selHeroId, 0, syns);
    var upow = F.calcUnitPower(cs);

    // Hero Overview + Breakthrough
    var brkNode = null;
    if (own.stars < IKAI.CONFIG.MAX_STARS) {
      var cost = C.BREAKTHROUGH_COST[own.stars];
      var haveS = st.shards[selHeroId] || 0;
      var okS = haveS >= cost.shards, okG = st.currencies.gold >= cost.gold, okC = st.currencies.core >= cost.core;
      var pct = Math.min(100, Math.round((haveS / cost.shards) * 100));
      brkNode = U.h('div', { style: { marginTop: '7px', paddingTop: '6px', borderTop: '1px solid #354563' } }, [
        U.h('div', { cls: 'row-between', style: { fontSize: '10.5px', marginBottom: '3px' } }, [
          U.h('span', { cls: 'num-mono ' + (okS ? 'txt-ok' : 'txt-sub'), text: '欠片 ' + haveS + '/' + cost.shards + '  /  金貨 ' + U.fmtNum(cost.gold) + (cost.core ? '  /  星核 ' + cost.core : '') }),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-xs', disabled: !(okS && okG && okC),
            text: '突破 → ' + U.starsText(own.stars + 1),
            onClick: function () {
              var r = IKAI.STATE.breakthroughHero(selHeroId);
              if (r.ok) { IKAI.AUDIO.play('forge'); IKAI.SHELL.toast(def.name + ' が ' + U.starsText(r.stars) + ' へ突破！'); rerender(); }
              else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(r.msg); }
            }
          })
        ]),
        U.h('div', { cls: 'meter-bar', style: { height: '5px' } },
          U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: pct + '%' } })
        ),
        U.h('div', { cls: 'txt-dim', style: { fontSize: '9.5px', marginTop: '2px' }, text: '欠片入手：' + def.shardSource })
      ]);
    } else {
      brkNode = U.h('div', { cls: 'txt-gold', style: { marginTop: '5px', fontSize: '11px', fontWeight: '700' }, text: '★ 最高星到達（アビリティツリー解放済み）' });
    }

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
        U.makeUnitThumb('hero', def.id, 'unit-thumb--lg'),
        U.h('div', { style: { flex: '1 1 160px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { style: { fontSize: '15px' }, text: def.name }),
            U.h('span', { cls: 'tag-chip num-mono txt-gold', text: '戦力 ' + U.fmtNum(upow) })
          ]),
          U.h('div', { style: { margin: '2px 0' } }, U.starsEl(own.stars, true)),
          U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '3px' } }, [
            U.h('span', { cls: 'tag-chip tag-chip--el el-' + def.el }, [U.elIcoEl(def.el, true), C.EL_MAP[def.el].name]),
            U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(def.race, true), C.RACE_MAP[def.race].name]),
            U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(def.cls, true), C.CLASS_MAP[def.cls].name]),
            inParty ? U.h('span', { cls: 'tag-chip txt-ok', text: '通常編成中' }) : null
          ])
        ])
      ]),
      U.h('div', { cls: 'stat-table', style: { marginTop: '7px' } }, [
        U.h('div', { cls: 'stat-cell', text: 'HP ' + U.fmtNum(cs.hp) }),
        U.h('div', { cls: 'stat-cell', text: '物攻 ' + U.fmtNum(cs.atk) }),
        U.h('div', { cls: 'stat-cell', text: '魔攻 ' + U.fmtNum(cs.mag) }),
        U.h('div', { cls: 'stat-cell', text: '物防 ' + U.fmtNum(cs.def) }),
        U.h('div', { cls: 'stat-cell', text: '魔防 ' + U.fmtNum(cs.mdef) }),
        U.h('div', { cls: 'stat-cell', text: '速度 ' + cs.spd }),
        U.h('div', { cls: 'stat-cell', text: '会心 ' + U.fmtPct(cs.crit) }),
        U.h('div', { cls: 'stat-cell', text: '会心倍 ' + U.fmtPct(cs.critDmg) }),
        U.h('div', { cls: 'stat-cell', text: '破砕 ' + cs.brk })
      ]),
      brkNode
    ]));

    // 4 Equipment Slots + Auto-Equip (does NOT steal from other heroes!)
    box.appendChild(U.h('div', { cls: 'sec-heading' }, [
      U.h('span', { text: '装備（4箇所）' }),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '全て外す',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          ['weapon', 'armor', 'acc1', 'acc2'].forEach(function (k) { IKAI.STATE.unequipSlot(selHeroId, k); });
          rerender();
        }
      })
    ]));
    var aeRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px' } }, U.h('span', { cls: 'txt-dim', style: { fontSize: '10px' }, text: 'おまかせ：' }));
    [['bal', '総合'], ['atk', '火力'], ['def', '耐久'], ['spd', '速度']].forEach(function (pm) {
      aeRow.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs', text: pm[1],
        onClick: function () {
          var ch = IKAI.STATE.autoEquipHero(selHeroId, pm[0]);
          IKAI.AUDIO.play(ch > 0 ? 'forge' : 'tap');
          IKAI.SHELL.toast(ch > 0 ? (def.name + ' の装備を ' + ch + '箇所更新しました') : '空き装備に上位候補がありません');
          rerender();
        }
      }));
    });
    box.appendChild(aeRow);

    var eqGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '5px' } });
    C.EQUIP_SLOTS.forEach(function (sl) {
      var uid = own.equip[sl.id];
      var inst = uid ? IKAI.STATE.findEquip(uid) : null;
      var ed = inst ? IKAI.DATA_EQUIP.MAP[inst.id] : null;
      var q = inst ? C.QUALITIES[inst.quality] : null;
      eqGrid.appendChild(U.h('button', {
        type: 'button',
        cls: 'eq-slot-btn' + (inst ? ' has-item' : ''),
        onClick: function () { IKAI.AUDIO.play('tap'); openEquipPickerSheet(selHeroId, sl.id, rerender); }
      }, inst && ed ? [
        U.equipIconEl(sl.idx, ed.ico, inst.quality),
        U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
          U.h('div', { style: { fontSize: '10.5px', fontWeight: '700', lineHeight: '1.2', color: q.color }, text: ed.name }),
          U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '2px' } }, [
            U.h('span', { cls: 'tag-chip tag-chip--q' + inst.quality, style: { padding: '0 4px', fontSize: '9px' }, text: q.name }),
            U.starsEl(inst.stars)
          ])
        ])
      ] : [
        U.h('div', { cls: 'eq-ico-frame eq-ico-frame--q0' }, U.icoEl(sl.ico[0], sl.ico[1])),
        U.h('div', {}, [
          U.h('div', { style: { fontSize: '11px', fontWeight: '700', color: 'var(--text-sub)' }, text: sl.name }),
          U.h('div', { cls: 'txt-dim', style: { fontSize: '9.5px' }, text: '未装着' })
        ])
      ]));
    });
    box.appendChild(eqGrid);

    if (cs.activeSets.length) {
      box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', fontSize: '10.5px' } },
        cs.activeSets.map(function (as) {
          return U.h('div', {}, [
            U.h('strong', { cls: 'txt-gold', text: as.name + '（' + as.pieces + '箇所）：' }),
            U.h('span', { cls: 'txt-ok', text: as.desc })
          ]);
        })
      ));
    }

    // Skills & Ability
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '固有アビリティ・技' }));
    box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', fontSize: '11px' } }, [
      U.h('strong', { cls: 'txt-gold', text: '固有：' + def.ability.name }),
      U.h('div', { cls: 'txt-sub', style: { marginTop: '2px' }, text: def.ability.desc })
    ]));
    def.skills.forEach(function (sk, si) {
      var skIco = sk.dmgType === 'mag' ? U.icoEl(11, 0, true) : sk.dmgType === 'heal' ? U.statusIcoEl('regen', 14) : sk.dmgType === 'buff' ? U.statusIcoEl('atkUp', 14) : U.icoEl(10, 0, true);
      var fxIcos = (sk.fx || []).map(function (ef) { return U.statusIcoEl(ef.id, 14); });
      box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '4px', fontSize: '11px' } }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { cls: 'row-wrap', style: { gap: '3px' } }, [skIco, '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + '：' + sk.name]),
          U.h('div', { cls: 'row-wrap', style: { gap: '2px' } }, fxIcos.concat([
            U.h('span', { cls: 'tag-chip num-mono', text: (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' / 待機' + sk.ct })
          ]))
        ]),
        U.h('div', { cls: 'txt-sub', style: { marginTop: '2px', fontSize: '10.5px' }, text: sk.desc })
      ]));
    });

    // ☆7 Ability Tree
    var usedPts = own.tree.length;
    box.appendChild(U.h('div', { cls: 'sec-heading' }, [
      U.h('span', { text: 'アビリティツリー（' + usedPts + ' / ' + IKAI.CONFIG.TREE_MAX_POINTS + '）' }),
      own.stars >= 7 && usedPts > 0
        ? U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs', text: '振り直し',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.resetTree(selHeroId); IKAI.SHELL.toast('ツリーを振り直しました'); rerender(); }
          })
        : U.h('span', { cls: 'txt-dim', style: { fontSize: '10px' }, text: own.stars >= 7 ? '何度でも振り直し可' : '☆☆☆☆☆☆☆で解放' })
    ]));
    (def.trees || []).forEach(function (br) {
      box.appendChild(U.h('div', { cls: 'tree-branch' + (own.stars < 7 ? ' is-locked-unit' : '') }, [
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '11px' }, text: br.name }),
        U.h('div', { cls: 'tree-nodes' }, br.nodes.map(function (nd, ni) {
          var on = own.tree.indexOf(nd.id) >= 0;
          var canT = own.stars >= 7 && IKAI.STATE.canToggleTreeNode(selHeroId, nd.id);
          return U.h('button', {
            type: 'button',
            cls: 'tree-node' + (on ? ' is-on' : '') + (ni === 3 ? ' is-cap' : ''),
            disabled: own.stars < 7 || (!on && !canT),
            onClick: function () {
              if (IKAI.STATE.toggleTreeNode(selHeroId, nd.id)) {
                IKAI.AUDIO.play(on ? 'tap' : 'forge');
                rerender();
              }
            }
          }, [
            U.h('strong', { text: nd.name }),
            U.h('span', { style: { fontSize: '8.5px', color: on ? '#ffe9a6' : '#9aa8c2' }, text: nd.desc })
          ]);
        }))
      ]));
    });
  }

  // === Sub-Tab 3: 装備袋 (Individual bag, 60-item staged rendering, batch merge/auto sell/bulk sell!) ===
  function countBagFilters() {
    return (bFilt.slot !== 'all' ? 1 : 0) + (bFilt.q !== 'all' ? 1 : 0) + (bFilt.set !== 'all' ? 1 : 0) + (bFilt.freeOnly ? 1 : 0);
  }

  function renderBagSub(box, st, rerender) {
    var pvMerge = IKAI.STATE.previewBatchMerge();
    var mCnt = pvMerge ? pvMerge.totalMerges : 0;

    box.appendChild(U.h('div', { cls: 'row-wrap', style: { marginBottom: '6px', gap: '4px' } }, [
      U.h('button', {
        type: 'button', cls: (mCnt > 0 ? 'btn-pri' : 'btn-sec') + ' btn-xs',
        text: mCnt > 0 ? ('一括合成(' + mCnt + ')') : '一括合成',
        onClick: function () { IKAI.AUDIO.play('tap'); openBatchMergeSheet(rerender); }
      }),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs' + (st.autoSell.enabled ? ' is-active' : ''),
        text: st.autoSell.enabled ? '自動売却 ON' : '自動売却',
        onClick: function () { IKAI.AUDIO.play('tap'); openAutoSellSheet(rerender); }
      }),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '一括売却',
        onClick: function () { IKAI.AUDIO.play('tap'); openBulkSellSheet(rerender); }
      }),
      U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs' + (countBagFilters() ? ' is-gold' : ''),
        style: { marginLeft: 'auto' },
        text: '絞込' + (countBagFilters() ? '(' + countBagFilters() + ')' : '') + (bFilterOpen ? ' ▲' : ' ▼'),
        onClick: function () { IKAI.AUDIO.play('tap'); bFilterOpen = !bFilterOpen; rerender(); }
      })
    ]));

    if (bFilterOpen) {
      var fd = U.h('div', { cls: 'filter-drawer' });
      var rSl = U.h('div', { cls: 'filter-row' }, U.h('span', { cls: 'filter-lbl', text: '箇所' }));
      rSl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (bFilt.slot === 'all' ? ' is-gold' : ''), text: '全', onClick: function () { bFilt.slot = 'all'; bagLimit = PAGE_STEP; rerender(); } }));
      C.EQUIP_SLOTS.forEach(function (sl) {
        rSl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (bFilt.slot === sl.id ? ' is-gold' : ''), onClick: function () { bFilt.slot = sl.id; bagLimit = PAGE_STEP; rerender(); } }, [U.icoEl(sl.ico[0], sl.ico[1], true), sl.name]));
      });
      var rQ = U.h('div', { cls: 'filter-row' }, U.h('span', { cls: 'filter-lbl', text: '品質' }));
      rQ.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (bFilt.q === 'all' ? ' is-gold' : ''), text: '全', onClick: function () { bFilt.q = 'all'; bagLimit = PAGE_STEP; rerender(); } }));
      C.QUALITIES.forEach(function (q) {
        rQ.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (bFilt.q === q.id ? ' is-gold' : ''), text: q.name, onClick: function () { bFilt.q = q.id; bagLimit = PAGE_STEP; rerender(); } }));
      });
      var rSt = U.h('div', { cls: 'filter-row' }, [
        U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (bFilt.freeOnly ? ' is-on' : ''), text: '未装着のみ', onClick: function () { bFilt.freeOnly = !bFilt.freeOnly; bagLimit = PAGE_STEP; rerender(); } }),
        countBagFilters() ? U.h('button', { type: 'button', cls: 'btn-sec btn-xs', style: { marginLeft: 'auto' }, text: 'リセット', onClick: function () { bFilt = { slot: 'all', q: 'all', set: 'all', freeOnly: false }; bagLimit = PAGE_STEP; rerender(); } }) : null
      ]);
      fd.appendChild(rSl); fd.appendChild(rQ); fd.appendChild(rSt);
      box.appendChild(fd);
    }

    var filtered = st.bag.filter(function (it) {
      var d = IKAI.DATA_EQUIP.MAP[it.id];
      if (!d) return false;
      if (bFilt.slot !== 'all' && d.slot !== bFilt.slot) return false;
      if (bFilt.q !== 'all' && it.quality !== bFilt.q) return false;
      if (bFilt.set !== 'all' && d.setId !== bFilt.set) return false;
      if (bFilt.freeOnly && IKAI.STATE.getEquipOwner(it.uid)) return false;
      return true;
    });
    var sorted = U.sortEquipInsts(filtered, IKAI.DATA_EQUIP.MAP);

    box.appendChild(U.h('div', { cls: 'row-between txt-sub', style: { fontSize: '10.5px', marginBottom: '4px' } }, [
      U.h('span', { text: '所持装備 ' + sorted.length + ' 点（袋 ' + st.bag.length + ' / ' + IKAI.CONFIG.MAX_EQUIP_BAG + '）' }),
      U.h('span', { cls: 'txt-dim', text: '同名・同品質・同星2つで合成' })
    ]));

    if (!sorted.length) {
      box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '条件に合う装備がありません。' }));
      return;
    }

    var shown = sorted.slice(0, bagLimit);
    shown.forEach(function (it) {
      var d = IKAI.DATA_EQUIP.MAP[it.id];
      var sl = C.SLOT_MAP[d.slot];
      var q = C.QUALITIES[it.quality];
      var owner = IKAI.STATE.getEquipOwner(it.uid);
      box.appendChild(U.h('div', {
        cls: 'card-item card-item--tap',
        onClick: function () { IKAI.AUDIO.play('tap'); openEquipDetailSheet(it.uid, rerender); }
      }, [
        U.equipIconEl(sl.idx, d.ico, it.quality),
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            it.locked ? U.icoEl(10, 1, true) : null,
            U.h('span', { cls: 'card-name', text: d.name }),
            U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: q.name }),
            U.starsEl(it.stars),
            owner ? U.h('span', { cls: 'tag-chip txt-gold', text: IKAI.DATA_HEROES.MAP[owner].name }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            U.h('span', { cls: 'num-mono', text: formatEquipStats(it).slice(0, 3).join(' / ') }),
            U.h('span', { cls: 'txt-dim', text: IKAI.DATA_EQUIP.SET_MAP[d.setId].name })
          ])
        ]),
        U.h('span', { cls: 'tap-chip', text: '詳細 ▶' })
      ]));
    });

    if (sorted.length > bagLimit) {
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-sec btn-sm', style: { width: '100%', marginTop: '4px' },
        text: 'さらに表示（残り ' + (sorted.length - bagLimit) + ' 点）',
        onClick: function () { IKAI.AUDIO.play('tap'); bagLimit += PAGE_STEP; rerender(); }
      }));
    }
  }

  // === Sub-Tab 4: 編成控え (16 editable slots: party + equips + ☆7 tree!) ===
  function openRenamePresetSheet(idx, curName, onDone) {
    IKAI.SHELL.openSheet('編成控え ' + (idx + 1) + ' の保存', function (box) {
      var inp = U.h('input', { type: 'text', cls: 'text-input', style: { width: '100%' }, maxlength: 14, value: curName || ('部隊 ' + (idx + 1)), placeholder: '部隊名を入力' });
      box.appendChild(U.h('div', { cls: 'info-plate' }, [
        U.h('div', { style: { fontSize: '11px', marginBottom: '5px' }, text: '現在の仲間4人・装備・アビリティツリーをまとめて控えます。' }),
        inp
      ]));
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%' }, text: 'この名前で保存する',
        onClick: function () {
          var nm = inp.value.trim() || ('部隊 ' + (idx + 1));
          IKAI.STATE.savePreset(idx, nm);
          IKAI.AUDIO.play('forge');
          IKAI.SHELL.closeSheet();
          IKAI.SHELL.toast('控え' + (idx + 1) + '「' + nm + '」に保存しました');
          if (onDone) onDone();
        }
      }));
    });
  }

  function renderPresetsSub(box, st, rerender) {
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { fontSize: '11px' }, text: '全16枠。通常部隊の仲間4人・各自の装備・☆☆☆☆☆☆☆ツリーを丸ごと控え、いつでも呼び出せます。' }));
    for (var i = 0; i < IKAI.CONFIG.MAX_PRESETS; i++) {
      (function (idx) {
        var pr = st.presets[idx];
        var thumbs = pr ? pr.party.map(function (id) { return U.makeUnitThumb('hero', id, 'unit-thumb--xxs'); }) : [];
        box.appendChild(U.h('div', { cls: 'card-item' }, [
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip num-mono', text: '枠' + (idx + 1) }),
              U.h('span', { cls: 'card-name', text: pr ? pr.name : '空き枠' })
            ]),
            pr ? U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '3px' } }, thumbs) : U.h('div', { cls: 'txt-dim', style: { fontSize: '10px' }, text: '未登録' })
          ]),
          U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
            U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: '保存',
              onClick: function () { IKAI.AUDIO.play('tap'); openRenamePresetSheet(idx, pr ? pr.name : '', rerender); }
            }),
            pr ? U.h('button', {
              type: 'button', cls: 'btn-pri btn-xs', text: '呼出',
              onClick: function () { IKAI.AUDIO.play('forge'); IKAI.STATE.loadPreset(idx); IKAI.SHELL.toast(pr.name + ' を呼び出しました'); rerender(); }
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
    var rerender = function () { render(container); };
    var notices = IKAI.STATE.getNavNotices ? IKAI.STATE.getNavNotices() : { partyBreak: false, equipMerge: false };

    var bar = U.h('div', { cls: 'sub-tab-bar' });
    [
      ['team',    '編成', false],
      ['grow',    '育成・装備', notices.partyBreak],
      ['bag',     '装備袋(' + st.bag.length + ')', notices.equipMerge],
      ['presets', '控え(16)', false]
    ].forEach(function (t) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === t[0] ? ' is-active' : ''),
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = t[0]; rerender(); }
      }, t[2] ? [t[1], U.h('span', { style: { display: 'inline-block', width: '6px', height: '6px', background: '#ff6b57', transform: 'rotate(45deg)', marginLeft: '2px' } })] : [t[1]]));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('chara_' + subTab + (subTab === 'team' ? '_' + teamMode : ''));
    if (subTab === 'team') renderTeamSub(sv.body, st, rerender);
    else if (subTab === 'grow') renderGrowSub(sv.body, st, rerender);
    else if (subTab === 'bag') renderBagSub(sv.body, st, rerender);
    else renderPresetsSub(sv.body, st, rerender);

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.CHARA_UI = Object.freeze({
    openAssault: function () {
      subTab = 'team';
      teamMode = 'assault';
      selAssaultTeam = 0;
      selSlot = 0;
      IKAI.SHELL.switchTab('chara');
    },
    openHero: function (heroId) {
      if (heroId) selHeroId = heroId;
      subTab = 'grow';
      IKAI.SHELL.switchTab('chara');
    }
  });

  IKAI.SHELL.registerTab('chara', render);
})(window);
