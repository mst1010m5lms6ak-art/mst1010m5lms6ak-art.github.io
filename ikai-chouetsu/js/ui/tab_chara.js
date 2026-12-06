/* 異界超越 — Tab 2: キャラ
 * - Synthesis system ABOLISHED: selling/auto-selling grants same-name equipment shards for star breakthrough (突破)!
 * - 編成 (team) & 育成・装備 (grow): ZERO vertical scroll on 375x812 portrait (.ns-pane)!
 * - STRICT: ZERO lore (Codex only), ZERO innerHTML, ZERO ellipsis, ZERO digit-stars, ZERO meta text! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var F = IKAI.FORMULAS;

  var subTab = 'team';        // 'team' | 'grow' | 'bag' | 'presets'
  var teamMode = 'normal';    // 'normal' (4) | 'assault' (4x3)
  var growPane = 'stats';     // 'stats' | 'equip' | 'skills' | 'tree' (4 tabs, ZERO scroll!)
  var growRailScroll = 0;
  var selSlot = 0;            // 0..3
  var selAssaultTeam = 0;     // 0..2
  var selHeroId = 'baldo';
  var hFilt = { el: 'all', race: 'all', cls: 'all', gender: 'all' };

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
    return U.h('span', { cls: 'num-mono ' + cls, style: { fontSize: '9.5px' }, text: label + sign + U.fmtNum(delta) + (suffix || '') + arrow });
  }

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

  function countHeroFilters() {
    return (hFilt.el !== 'all' ? 1 : 0) + (hFilt.race !== 'all' ? 1 : 0) + (hFilt.cls !== 'all' ? 1 : 0) + (hFilt.gender !== 'all' ? 1 : 0);
  }

  function openSynergySheet(curIds) {
    var actDefs = curIds.filter(Boolean).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
    var syns = IKAI.DATA_SYNERGIES.evaluate(actDefs);
    IKAI.SHELL.openSheet('発動シナジー（' + syns.length + '）', function (box) {
      if (!syns.length) {
        box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '現在発動中のシナジーはありません。同じ属性・種族・職業や絆のある仲間を揃えると発動します。' }));
        return;
      }
      syns.forEach(function (sy) {
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
          U.h('strong', { cls: 'txt-gold', text: sy.name }),
          U.h('div', { cls: 'txt-ok', style: { fontSize: '11px', marginTop: '2px' }, text: sy.statDesc })
        ]));
      });
    }, 'sheet_synergy');
  }

  function openHeroFilterSheet(rerender) {
    function show() {
      IKAI.SHELL.openSheet('仲間の絞り込み', function (box) {
        var rEl = U.h('div', { cls: 'filter-row' });
        rEl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.el === 'all' ? ' is-gold' : ''), text: '全属性', onClick: function () { IKAI.AUDIO.play('tap'); hFilt.el = 'all'; show(); rerender(); } }));
        C.ELEMENTS.forEach(function (e) {
          rEl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.el === e.id ? ' is-gold' : ''), onClick: function () { IKAI.AUDIO.play('tap'); hFilt.el = e.id; show(); rerender(); } }, [U.elIcoEl(e.id, true), e.name]));
        });
        var rRc = U.h('div', { cls: 'filter-row' });
        rRc.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.race === 'all' ? ' is-gold' : ''), text: '全種族', onClick: function () { IKAI.AUDIO.play('tap'); hFilt.race = 'all'; show(); rerender(); } }));
        C.RACES.forEach(function (r) {
          rRc.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.race === r.id ? ' is-gold' : ''), onClick: function () { IKAI.AUDIO.play('tap'); hFilt.race = r.id; show(); rerender(); } }, [U.raceIcoEl(r.id, true), r.name]));
        });
        var rCl = U.h('div', { cls: 'filter-row' });
        rCl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.cls === 'all' ? ' is-gold' : ''), text: '全職業', onClick: function () { IKAI.AUDIO.play('tap'); hFilt.cls = 'all'; show(); rerender(); } }));
        C.CLASSES.forEach(function (c) {
          rCl.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.cls === c.id ? ' is-gold' : ''), onClick: function () { IKAI.AUDIO.play('tap'); hFilt.cls = c.id; show(); rerender(); } }, [U.clsIcoEl(c.id, true), c.name]));
        });
        var rGn = U.h('div', { cls: 'filter-row' });
        [['all', '全性別'], ['m', '男'], ['f', '女'], ['u', '不明']].forEach(function (g) {
          rGn.appendChild(U.h('button', { type: 'button', cls: 'btn-pill btn-xs' + (hFilt.gender === g[0] ? ' is-gold' : ''), text: g[1], onClick: function () { IKAI.AUDIO.play('tap'); hFilt.gender = g[0]; show(); rerender(); } }));
        });
        box.appendChild(U.h('div', { cls: 'info-plate' }, [U.h('div', { cls: 'txt-gold', style: { fontSize: '10.5px', fontWeight: '700', marginBottom: '4px' }, text: '属性' }), rEl]));
        box.appendChild(U.h('div', { cls: 'info-plate' }, [U.h('div', { cls: 'txt-gold', style: { fontSize: '10.5px', fontWeight: '700', marginBottom: '4px' }, text: '種族' }), rRc]));
        box.appendChild(U.h('div', { cls: 'info-plate' }, [U.h('div', { cls: 'txt-gold', style: { fontSize: '10.5px', fontWeight: '700', marginBottom: '4px' }, text: '職業' }), rCl]));
        box.appendChild(U.h('div', { cls: 'info-plate' }, [U.h('div', { cls: 'txt-gold', style: { fontSize: '10.5px', fontWeight: '700', marginBottom: '4px' }, text: '性別' }), rGn]));
        box.appendChild(U.h('div', { cls: 'row-between', style: { marginTop: '4px' } }, [
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-sm', text: 'リセット',
            onClick: function () { IKAI.AUDIO.play('tap'); hFilt = { el: 'all', race: 'all', cls: 'all', gender: 'all' }; show(); rerender(); }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm', text: '閉じる',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.SHELL.closeSheet(); }
          })
        ]));
      }, 'sheet_hero_filter');
    }
    show();
  }

  // === Sheets: Equip Picker / Equip Detail (with shard breakthrough!) / Auto Sell / Bulk Sell ===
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
          var canBrCur = IKAI.STATE.canBreakEquip(curInst);
          var curSh = (st.equipShards && st.equipShards[curInst.id]) || 0;
          box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('div', { cls: 'row-wrap', style: { gap: '6px', alignItems: 'center', flex: '1 1 0', minWidth: '0' } }, [
                U.equipIconEl(sl.idx, cd.ico, curInst.quality),
                U.h('div', { style: { minWidth: '0' } }, [
                  U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
                    U.h('strong', { style: { fontSize: '12px' }, text: cd.name }),
                    U.h('span', { cls: 'tag-chip tag-chip--q' + curInst.quality, text: cq.name }),
                    U.starsEl(curInst.stars)
                  ]),
                  U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '9.5px' }, text: formatEquipStats(curInst).join(' / ') }),
                  cq.canBreak && curInst.stars < IKAI.CONFIG.MAX_STARS
                    ? U.h('div', { cls: 'num-mono ' + (canBrCur ? 'txt-ok' : 'txt-dim'), style: { fontSize: '9px' }, text: '所持欠片 ' + curSh + ' / ' + C.EQUIP_BREAKTHROUGH_COST[curInst.stars].shards })
                    : (!cq.canBreak
                      ? U.h('div', { cls: 'txt-dim', style: { fontSize: '9px' }, text: '突破不可（突破は「極」のみ）' })
                      : null)
                ])
              ]),
              U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
                U.h('button', {
                  type: 'button', cls: (canBrCur ? 'btn-pri' : 'btn-sec') + ' btn-xs',
                  text: canBrCur ? '突破可' : (cq.canBreak ? '強化' : '詳細'),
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
          diffs = [
            diffChip('戦力', diff.pow),
            diffChip('HP', diff.hp),
            diffChip('物攻', diff.atk),
            diffChip('魔攻', diff.mag),
            diffChip('物防', diff.def),
            diffChip('魔防', diff.mdef),
            diffChip('速', diff.spd)
          ].filter(Boolean).slice(0, 5);
        }

        box.appendChild(U.h('div', { cls: 'card-item' }, [
          U.equipIconEl(sl.idx, d.ico, it.quality),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              it.locked ? U.icoEl(10, 1, true) : null,
              U.h('span', { cls: 'card-name', text: d.name }),
              U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: q.name }),
              q.canBreak ? U.starsEl(it.stars) : U.h('span', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '突破不可' }),
              owner ? U.h('span', { cls: 'tag-chip txt-warn', text: IKAI.DATA_HEROES.MAP[owner].name }) : null
            ]),
            U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, diffs.length ? diffs : [U.h('span', { cls: 'txt-dim', style: { fontSize: '9.5px' }, text: '能力差なし' })]),
            U.h('div', { cls: 'txt-dim', style: { fontSize: '9px' }, text: IKAI.DATA_EQUIP.SET_MAP[d.setId].name + '系列 ／ ' + (q.canBreak ? (q.trait || '極補正・突破可') : '基礎倍率のみ・突破不可') })
          ]),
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
          })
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
    var sellSh = IKAI.STATE.sellShardValue(inst);
    var haveSh = (st.equipShards && st.equipShards[inst.id]) || 0;
    var isMax = inst.stars >= IKAI.CONFIG.MAX_STARS;
    var brCost = isMax ? null : C.EQUIP_BREAKTHROUGH_COST[inst.stars];
    var canBr = IKAI.STATE.canBreakEquip(inst);

    IKAI.SHELL.openSheet(def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
          U.equipIconEl(sl.idx, def.ico, inst.quality),
          U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '13.5px' }, text: def.name }),
              U.h('span', { cls: 'tag-chip tag-chip--q' + inst.quality, text: q.name })
            ]),
            U.h('div', { style: { margin: '2px 0' } }, U.starsEl(inst.stars, true)),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'tag-chip' }, [U.icoEl(sl.ico[0], sl.ico[1], true), sl.name]),
              U.h('span', { cls: 'tag-chip', text: sDef.name + '系列' }),
              owner ? U.h('span', { cls: 'tag-chip txt-gold', text: IKAI.DATA_HEROES.MAP[owner].name + '装着中' }) : U.h('span', { cls: 'tag-chip txt-dim', text: '未装着' })
            ])
          ])
        ]),
        U.h('div', { cls: 'txt-sub num-mono', style: { marginTop: '5px', fontSize: '11px' }, text: formatEquipStats(inst).join(' ／ ') }),
        U.h('div', { cls: 'txt-dim', style: { fontSize: '10px', marginTop: '2px' }, text: '品質特性：' + q.trait })
      ]));

      // Equipment Breakthrough — STRICTLY 極 (quality === 4) ONLY!
      if (!q.canBreak) {
        box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: '10px', borderLeft: '3px solid #6b7a99' } }, [
          U.h('strong', { cls: 'txt-sub', text: '突破不可（基礎倍率のみ）' }),
          U.h('div', { cls: 'txt-dim', style: { marginTop: '2px' }, text: '並〜匠品質は突破できません。不要な装備は売却して同名装備の欠片（所持 ' + haveSh + '）を貯め、「極」品質の突破に備えましょう。' })
        ]));
      } else if (!isMax && brCost) {
        var pct = Math.min(100, Math.round((haveSh / brCost.shards) * 100));
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
          U.h('div', { cls: 'row-between', style: { marginBottom: '3px', fontSize: '10.5px' } }, [
            U.h('span', { cls: 'num-mono ' + (haveSh >= brCost.shards ? 'txt-ok' : 'txt-sub'), text: '欠片 ' + haveSh + '/' + brCost.shards + ' ／ 金貨 ' + U.fmtNum(brCost.gold) }),
            U.h('button', {
              type: 'button', cls: 'btn-pri btn-xs', disabled: !canBr,
              text: '極突破 → ' + U.starsText(inst.stars + 1),
              onClick: function () {
                var r = IKAI.STATE.breakthroughEquip(uid);
                if (r.ok) {
                  IKAI.AUDIO.play('forge');
                  IKAI.SHELL.toast(def.name + ' が ' + U.starsText(r.inst.stars) + ' へ突破！');
                  openEquipDetailSheet(uid, onDone);
                  if (onDone) onDone();
                } else {
                  IKAI.AUDIO.play('err');
                  IKAI.SHELL.toast(r.msg);
                }
              }
            })
          ]),
          U.h('div', { cls: 'meter-bar', style: { height: '5px' } },
            U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: pct + '%' } })
          ),
          U.h('div', { cls: 'txt-dim', style: { fontSize: '9.5px', marginTop: '2px' }, text: '同名装備の売却で欠片を入手（極品質専用）' })
        ]));
      } else {
        box.appendChild(U.h('div', { cls: 'info-plate txt-gold', style: { fontSize: '10.5px', fontWeight: '700' }, text: '★ 極・最高星到達（所持欠片：' + haveSh + '）' }));
      }

      box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: '10.5px' } }, [
        U.h('strong', { cls: 'txt-gold', text: sDef.name + ' セット効果' }),
        U.h('div', { text: '2箇所：' + sDef.s2.desc }),
        U.h('div', { text: '4箇所：' + sDef.s4.desc })
      ]));

      box.appendChild(U.h('div', { cls: 'row-between', style: { gap: '5px', marginBottom: '6px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm' + (inst.locked ? ' is-active' : ''),
          onClick: function () {
            IKAI.AUDIO.play('tap');
            var lk = IKAI.STATE.toggleLockEquip(uid);
            IKAI.SHELL.toast(lk ? '保護しました' : '保護を解除しました');
            openEquipDetailSheet(uid, onDone);
            if (onDone) onDone();
          }
        }, [U.icoEl(10, 1, true), inst.locked ? '保護中' : '保護']),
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
              text: inst.locked ? '保護中' : ('売却 金+' + U.fmtNum(sellG) + ' 欠片+' + sellSh),
              onClick: function () {
                var r = IKAI.STATE.sellEquipOne(uid);
                if (r.ok) {
                  IKAI.AUDIO.play('coin');
                  IKAI.SHELL.toast('金貨 +' + U.fmtNum(r.gold) + ' ／ ' + def.name + 'の欠片 +' + r.shards);
                  IKAI.SHELL.closeSheet();
                  if (onDone) onDone();
                } else {
                  IKAI.AUDIO.play('err');
                  IKAI.SHELL.toast('売却できません');
                }
              }
            })
      ]));

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '仲間に装着する' }));
      var owned = U.sortHeroes(Object.keys(st.heroes).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }));
      owned.sort(function (a, b) {
        return (st.party.indexOf(a.id) >= 0 ? 0 : 1) - (st.party.indexOf(b.id) >= 0 ? 0 : 1);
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
          U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.elIcoEl(hd.el, true), hd.name + (inP ? '★' : '')]),
          isHere ? U.h('span', { cls: 'txt-gold', text: '装着中' })
                 : (df && df.pow !== 0 ? U.h('span', { cls: 'num-mono ' + (df.pow > 0 ? 'diff-up' : 'diff-dn'), text: (df.pow > 0 ? '+' : '') + df.pow }) : U.h('span', { cls: 'txt-dim', text: '±0' }))
        ]));
      });
      box.appendChild(hGrid);
    }, 'sheet_eq_detail_' + uid);
  }

  function openAutoSellSheet(onDone) {
    function show() {
      var st = IKAI.STATE.get();
      var as = st.autoSell;
      IKAI.SHELL.openSheet('自動売却の設定', function (box) {
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { fontSize: '10.5px' }, text: '指定品質以下の ☆ 装備を自動で売却し、金貨と同名装備の欠片へ換えます。最高品質「極」は除外されます。' }));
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
        box.appendChild(U.h('div', { cls: 'info-plate', style: { fontSize: '10.5px' } }, [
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
          U.h('span', { text: '対象 ' + pv.count + ' 点' }),
          U.h('strong', { cls: 'num-mono txt-gold', text: '金貨 +' + U.fmtNum(pv.gold) + ' ／ 欠片 +' + U.fmtNum(pv.shards || 0) })
        ]));
        box.appendChild(U.h('button', {
          type: 'button', cls: 'btn-danger', style: { width: '100%' }, disabled: pv.count === 0,
          text: pv.count > 0 ? (pv.count + ' 点を売却する') : '該当装備なし',
          onClick: function () {
            var r = IKAI.STATE.executeBulkSell(pv.uids);
            IKAI.AUDIO.play('coin');
            IKAI.SHELL.closeSheet();
            IKAI.SHELL.toast(r.sold + ' 点売却：金貨 +' + U.fmtNum(r.gold) + ' ／ 欠片 +' + U.fmtNum(r.shards || 0));
            if (onDone) onDone();
          }
        }));
      });
    }
    show();
  }

  // === Sub-Tab 1: 編成 (ZERO VERTICAL SCROLL — .ns-pane + 4x3 tile grid + pager!) ===
  function renderTeamNoScroll(container, st, rerender) {
    var pane = U.h('div', { cls: 'ns-pane' });

    // Row 1: Normal / Assault 4x3 switch + power / auto
    pane.appendChild(U.h('div', { cls: 'row-between', style: { flex: '0 0 auto' } }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (teamMode === 'normal' ? ' is-gold' : ''),
          text: '通常 4人',
          onClick: function () { IKAI.AUDIO.play('tap'); teamMode = 'normal'; selSlot = 0; rerender(); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (teamMode === 'assault' ? ' is-gold' : ''),
          text: '総力戦 4×3',
          onClick: function () { IKAI.AUDIO.play('tap'); teamMode = 'assault'; selSlot = 0; rerender(); }
        })
      ]),
      teamMode === 'assault'
        ? U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
            U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '9.5px', fontWeight: '700' }, text: '計' + U.fmtNum(F.calcAssaultTotalPower(st)) }),
            U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: 'おまかせ',
              onClick: function () { IKAI.AUDIO.play('forge'); IKAI.STATE.autoFillAssaultTeams(); IKAI.SHELL.toast('3部隊を戦力順で編成しました'); rerender(); }
            })
          ])
        : U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '10.5px', fontWeight: '700' }, text: '戦力 ' + U.fmtNum(F.calcPartyPower(st)) })
    ]));

    // Assault 3-team mini bar (only when teamMode === 'assault')
    var curIds = [];
    if (teamMode === 'assault') {
      var tTabs = U.h('div', { cls: 'grid-3', style: { flex: '0 0 auto', gap: '3px' } });
      for (var ti = 0; ti < 3; ti++) {
        (function (idx) {
          var row = (st.assaultTeams && st.assaultTeams[idx]) || [null, null, null, null];
          var cnt = row.filter(Boolean).length;
          tTabs.appendChild(U.h('button', {
            type: 'button',
            cls: 'btn-pill btn-xs' + (selAssaultTeam === idx ? ' is-gold' : ''),
            style: { justifyContent: 'center', minHeight: '22px' },
            text: '第' + (idx + 1) + '隊 (' + cnt + '/4)',
            onClick: function () { IKAI.AUDIO.play('tap'); selAssaultTeam = idx; selSlot = 0; rerender(); }
          }));
        })(ti);
      }
      pane.appendChild(tTabs);
      curIds = (st.assaultTeams && st.assaultTeams[selAssaultTeam]) || [null, null, null, null];
    } else {
      curIds = [st.party[0] || null, st.party[1] || null, st.party[2] || null, st.party[3] || null];
    }

    // 4 Active Slots (compact, single-tap select; zero redundant per-slot buttons!)
    var slotGrid = U.h('div', { cls: 'party-slot-grid', style: { marginBottom: '0', flex: '0 0 auto' } });
    for (var s = 0; s < 4; s++) {
      (function (si, hid) {
        var d = hid ? IKAI.DATA_HEROES.MAP[hid] : null;
        var own = hid ? st.heroes[hid] : null;
        var picked = (selSlot === si);
        if (d && own) {
          var canBr = canBreakHero(st, hid);
          slotGrid.appendChild(U.h('button', {
            type: 'button',
            cls: 'party-slot' + (picked ? ' is-picked' : ''),
            style: { minHeight: '52px', padding: '2px 2px' },
            onClick: function () { IKAI.AUDIO.play('tap'); selSlot = si; rerender(); }
          }, [
            canBr ? U.h('span', { cls: 'nav-badge-dot', style: { top: '2px', right: '2px', width: '6px', height: '6px' } }) : null,
            U.makeUnitThumb('hero', d.id, 'unit-thumb--xxs'),
            U.h('div', { cls: 'party-slot-name', style: { fontSize: '9px' }, text: d.name }),
            U.starsEl(own.stars)
          ]));
        } else {
          slotGrid.appendChild(U.h('button', {
            type: 'button',
            cls: 'party-slot is-empty' + (picked ? ' is-picked' : ''),
            style: { minHeight: '52px', padding: '2px' },
            onClick: function () { IKAI.AUDIO.play('tap'); selSlot = si; rerender(); }
          }, [
            U.h('span', { text: '枠' + (si + 1) }),
            U.h('span', { text: '空き' })
          ]));
        }
      })(s, curIds[s]);
    }
    pane.appendChild(slotGrid);

    // Compact action/filter bar (Synergy sheet + Filter sheet + selected slot shortcut)
    var actDefs = curIds.filter(Boolean).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
    var syns = IKAI.DATA_SYNERGIES.evaluate(actDefs);
    var selHid = curIds[selSlot];
    var fCnt = countHeroFilters();
    pane.appendChild(U.h('div', { cls: 'row-between', style: { flex: '0 0 auto', gap: '3px' } }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (syns.length ? ' is-gold' : ''),
          text: 'シナジー(' + syns.length + ')',
          onClick: function () { IKAI.AUDIO.play('tap'); openSynergySheet(curIds); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (fCnt ? ' is-gold' : ''),
          text: '絞込' + (fCnt ? '(' + fCnt + ')' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openHeroFilterSheet(rerender); }
        })
      ]),
      U.h('div', { cls: 'row-wrap', style: { gap: '4px', alignItems: 'center' } }, [
        teamMode === 'assault' && selHid
          ? U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: '外す',
              onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.setAssaultSlot(selAssaultTeam, selSlot, null); rerender(); }
            })
          : null,
        U.h('span', { cls: 'num-mono txt-dim', style: { fontSize: '9.5px' }, text: '枠' + (selSlot + 1) + ' ／ 加入 ' + Object.keys(st.heroes).length + '/' + IKAI.DATA_HEROES.LIST.length })
      ])
    ]));

    // Vertically scrollable 4-column Roster Tile Grid (owned first, then unowned; zero star/label frame overflow!)
    var allH = U.sortHeroes(IKAI.DATA_HEROES.LIST).filter(function (d) {
      if (hFilt.el !== 'all' && d.el !== hFilt.el) return false;
      if (hFilt.race !== 'all' && d.race !== hFilt.race) return false;
      if (hFilt.cls !== 'all' && d.cls !== hFilt.cls) return false;
      if (hFilt.gender !== 'all' && (d.gender || 'u') !== hFilt.gender) return false;
      return true;
    });
    var ownedList = allH.filter(function (d) { return Boolean(st.heroes[d.id]); });
    var lockedList = allH.filter(function (d) { return !st.heroes[d.id]; });
    var ordered = ownedList.concat(lockedList);

    var rSv = U.createScrollView('chara_team_roster');
    rSv.el.classList.add('roster-scroll-host');
    var grid = U.h('div', { cls: 'roster-tile-grid roster-tile-grid--scroll' });
    ordered.forEach(function (d) {
      var own = st.heroes[d.id];
      if (!own) {
        grid.appendChild(U.h('button', {
          type: 'button',
          cls: 'roster-tile is-locked-unit',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.SHELL.toast(d.name + '：' + d.obtain); }
        }, [
          U.makeUnitThumb('hero', d.id, 'unit-thumb--xs'),
          U.h('span', { cls: 'roster-tile-nm txt-dim', text: d.name }),
          U.h('span', { cls: 'roster-tile-lock', text: '未加入' })
        ]));
        return;
      }

      var tagText = '';
      var tagOther = false;
      var isIn = false;
      var isCur = false;
      if (teamMode === 'normal') {
        var pi = st.party.indexOf(d.id);
        if (pi >= 0) {
          isIn = true;
          isCur = (pi === selSlot);
          tagText = '枠' + (pi + 1);
        }
      } else {
        var ao = IKAI.STATE.findAssaultOwner(d.id);
        if (ao) {
          isIn = true;
          isCur = (ao.team === selAssaultTeam && ao.slot === selSlot);
          tagOther = ao.team !== selAssaultTeam;
          tagText = (ao.team + 1) + '-' + (ao.slot + 1);
        }
      }
      var canBr = canBreakHero(st, d.id);
      grid.appendChild(U.h('button', {
        type: 'button',
        cls: 'roster-tile' + (isIn ? ' is-in' : '') + (isCur ? ' is-cur' : ''),
        onClick: function () {
          IKAI.AUDIO.play('tap');
          if (teamMode === 'normal') {
            var idx = st.party.indexOf(d.id);
            if (idx === selSlot) {
              selHeroId = d.id;
              subTab = 'grow';
            } else if (idx >= 0) {
              var tmp = st.party[selSlot];
              st.party[selSlot] = d.id;
              st.party[idx] = tmp;
              IKAI.STATE.markPartyChanged();
              selSlot = (selSlot + 1) % 4;
            } else {
              st.party[selSlot] = d.id;
              IKAI.STATE.markPartyChanged();
              selSlot = (selSlot + 1) % 4;
            }
          } else {
            if (isCur) IKAI.STATE.setAssaultSlot(selAssaultTeam, selSlot, null);
            else {
              IKAI.STATE.setAssaultSlot(selAssaultTeam, selSlot, d.id);
              selSlot = (selSlot + 1) % 4;
            }
          }
          rerender();
        }
      }, [
        tagText ? U.h('span', { cls: 'roster-tile-tag' + (tagOther ? ' roster-tile-tag--other' : ''), text: tagText }) : null,
        canBr ? U.h('span', { cls: 'nav-badge-dot', style: { top: '3px', left: '3px', right: 'auto', width: '5px', height: '5px' } }) : null,
        U.makeUnitThumb('hero', d.id, 'unit-thumb--xs'),
        U.h('span', { cls: 'roster-tile-nm', text: d.name }),
        U.h('span', { cls: 'roster-tile-stars', text: U.starsText(own.stars) })
      ]));
    });
    rSv.body.appendChild(grid);
    pane.appendChild(rSv.el);

    container.appendChild(pane);
    rSv.restore();
  }

  // Dedicated Pop-up Sheet: Skin / Outfit Selector (e.g., 春装バルド!)
  function openSkinSheet(heroId, rerender) {
    function show() {
      var def = IKAI.DATA_HEROES.MAP[heroId];
      var list = IKAI.STATE.getHeroSkins(heroId);
      var cur = IKAI.STATE.getHeroSkin(heroId);
      if (U.stopThumbLoops) U.stopThumbLoops();
      IKAI.SHELL.openSheet(def.name + '：衣装変更', function (box) {
        if (!list.length) {
          box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '現在変更できる衣装はありません。' }));
          return;
        }
        list.forEach(function (sd) {
          var isEq = (cur === sd.id);
          var unlocked = IKAI.STATE.isSkinUnlocked(sd.id);
          box.appendChild(U.h('div', { cls: 'skin-card' + (isEq ? ' is-equipped' : '') }, [
            U.h('div', { cls: 'cx-stage-box' }, [
              U.makeUnitThumb('hero', heroId, 'unit-thumb--lg', 4, { skinId: sd.id, animate: 'move', fps: 6 })
            ]),
            U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('strong', { style: { fontSize: '12.5px' }, text: sd.name }),
                sd.tag ? U.h('span', { cls: 'tag-chip txt-gold', text: sd.tag }) : null
              ]),
              U.h('div', { cls: 'txt-sub', style: { fontSize: '10px', marginTop: '2px' }, text: sd.desc || '標準の装束（能力値への影響なし）' }),
              U.h('div', { style: { marginTop: '5px' } }, [
                U.h('button', {
                  type: 'button',
                  cls: (isEq ? 'btn-sec' : 'btn-pri') + ' btn-xs',
                  disabled: isEq || !unlocked,
                  text: isEq ? '着用中' : (unlocked ? '着替える' : '未解放'),
                  onClick: function () {
                    if (IKAI.STATE.setHeroSkin(heroId, sd.id)) {
                      IKAI.AUDIO.play('forge');
                      IKAI.SHELL.toast(def.name + ' の衣装を「' + sd.name + '」に変更しました');
                      show();
                      rerender();
                    }
                  }
                })
              ])
            ])
          ]));
        });
      }, 'sheet_skin', { compact: true });
    }
    show();
  }

  // === Sub-Tab 2: 育成・装備 (v3.2 ZERO VERTICAL SCROLL — UNIFIED Identity + Params + Breakthrough Card + Tree Sheet + Skin!) ===
  function renderGrowNoScroll(container, st, rerender) {
    if (!st.heroes[selHeroId]) selHeroId = st.party[0] || Object.keys(st.heroes)[0];
    if (['stats', 'equip', 'skills', 'tree'].indexOf(growPane) < 0) growPane = 'stats';
    var ownedIds = U.sortHeroes(Object.keys(st.heroes).map(function (id) { return IKAI.DATA_HEROES.MAP[id]; })).map(function (d) { return d.id; });
    ownedIds.sort(function (a, b) {
      var ia = st.party.indexOf(a), ib = st.party.indexOf(b);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return 0;
    });

    var pane = U.h('div', { cls: 'ns-pane', style: { gap: '4px', padding: '3px 6px 4px' } });

    // Slim horizontal hero rail (preserves horizontal scroll position!)
    var rail = U.h('div', { cls: 'hero-rail', style: { flex: '0 0 auto', marginBottom: '0', padding: '0 1px 1px', gap: '3px' } });
    rail.addEventListener('scroll', function () { growRailScroll = rail.scrollLeft; }, { passive: true });
    ownedIds.forEach(function (id) {
      var d = IKAI.DATA_HEROES.MAP[id];
      var inP = st.party.indexOf(id) >= 0;
      var cb = canBreakHero(st, id);
      rail.appendChild(U.h('button', {
        type: 'button',
        cls: 'hero-rail-chip' + (id === selHeroId ? ' is-active' : '') + (inP ? ' in-party' : ''),
        style: { padding: '1px 5px', fontSize: '9px', flexDirection: 'row', gap: '3px' },
        onClick: function () { IKAI.AUDIO.play('tap'); growRailScroll = rail.scrollLeft; selHeroId = id; rerender(); }
      }, [
        U.makeUnitThumb('hero', id, 'unit-thumb--xxs'),
        U.h('span', { text: d.name + (cb ? '★' : '') })
      ]));
    });
    pane.appendChild(rail);

    var def = IKAI.DATA_HEROES.MAP[selHeroId];
    var own = st.heroes[selHeroId];
    var inParty = st.party.indexOf(selHeroId) >= 0;
    var syns = inParty ? IKAI.DATA_SYNERGIES.evaluate(st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean)) : null;
    var cs = F.calcHeroStats(st, selHeroId, 0, syns);
    var upow = F.calcUnitPower(cs);
    var skinList = IKAI.STATE.getHeroSkins(selHeroId);
    var hasSkins = skinList.length > 1;
    var canBrHero = canBreakHero(st, selHeroId);
    var hasEqBr = C.EQUIP_SLOTS.some(function (sl) {
      var u = own.equip[sl.id];
      return u && IKAI.STATE.canBreakEquip(IKAI.STATE.findEquip(u));
    });
    var canTreePt = own.stars >= 7 && own.tree.length < IKAI.CONFIG.TREE_MAX_POINTS;

    // Compact Identity Header Plate (liberates ample vertical space for all 4 zero-scroll sub-tabs!)
    pane.appendChild(U.h('div', { cls: 'info-plate info-plate--brass grow-head-card' }, [
      U.h('div', { cls: 'grow-unified-top' }, [
        U.makeUnitThumb('hero', def.id, 'unit-thumb--sm'),
        U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
          U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
            U.h('span', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
              U.h('strong', { style: { fontSize: '13px' }, text: def.name }),
              U.starsEl(own.stars),
              U.genderChip(def.gender, true)
            ]),
            U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '11px', fontWeight: '800' }, text: '戦力 ' + U.fmtNum(upow) })
          ]),
          U.h('div', { cls: 'row-between', style: { marginTop: '2px', gap: '3px' } }, [
            U.h('span', { cls: 'row-wrap', style: { gap: '2px', alignItems: 'center', fontSize: '9px' } }, [
              U.elIcoEl(def.el, true),
              U.h('span', { cls: 'txt-sub', text: C.RACE_MAP[def.race].name + '・' + C.CLASS_MAP[def.cls].name }),
              def.isBike ? U.h('span', { cls: 'tag-chip txt-gold', style: { fontSize: '8px', padding: '0 3px' }, text: '二輪' }) : null,
              def.isCar ? U.h('span', { cls: 'tag-chip txt-gold', style: { fontSize: '8px', padding: '0 3px' }, text: '車両' }) : null,
              def.quadruped ? U.h('span', { cls: 'tag-chip txt-warn', style: { fontSize: '8px', padding: '0 3px' }, text: '人外' }) : null
            ])
          ])
        ])
      ])
    ]));

    // 4-Way Forged Sub-Tab Switcher: 能力・突破 / 装備 / 固有・技 / ツリー (ZERO clipping / ZERO scroll!)
    pane.appendChild(U.h('div', { cls: 'grid-4', style: { flex: '0 0 auto', gap: '3px' } }, [
      ['stats',  '能力・突破' + (canBrHero ? '★' : '')],
      ['equip',  '装備' + (hasEqBr ? '★' : '')],
      ['skills', '固有・技'],
      ['tree',   'ツリー' + (canTreePt ? '★' : '')]
    ].map(function (gp) {
      return U.h('button', {
        type: 'button',
        cls: 'btn-sec btn-xs' + (growPane === gp[0] ? ' is-active' : ''),
        style: { justifyContent: 'center', minHeight: '24px', padding: '2px 2px', fontSize: '9.5px' },
        text: gp[1],
        onClick: function () { IKAI.AUDIO.play('tap'); growPane = gp[0]; rerender(); }
      });
    })));

    var body = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '4px', overflow: 'hidden' } });

    if (growPane === 'stats') {
      var clsDef = C.CLASS_MAP[def.cls];
      body.appendChild(U.h('div', { cls: 'cx-panel', style: { padding: '5px 7px', flex: '0 0 auto' } }, [
        U.h('div', { cls: 'row-between', style: { marginBottom: '3px', fontSize: '9px' } }, [
          U.h('span', { cls: 'txt-gold', style: { fontWeight: '800' }, text: '基礎能力' + (inParty && syns && syns.length ? '（シナジー反映中）' : '') }),
          U.h('span', { cls: 'txt-dim num-mono', text: '狙われ ' + (clsDef ? clsDef.hate : 25) + ' ／ 会心倍 150%' })
        ]),
        U.h('div', { cls: 'grow-stat-band grow-stat-band--spacious num-mono' }, [
          ['HP', U.fmtNum(cs.hp)],
          ['物攻', U.fmtNum(cs.atk)],
          ['魔攻', U.fmtNum(cs.mag)],
          ['速度', String(cs.spd)],
          ['物防', U.fmtNum(cs.def)],
          ['魔防', U.fmtNum(cs.mdef)],
          ['会心', U.fmtPct(cs.crit)],
          ['破砕', String(cs.brk)]
        ].map(function (kv) {
          return U.h('div', { cls: 'grow-stat-item grow-stat-item--lg' }, [
            U.h('span', { text: kv[0] }),
            U.h('strong', { text: kv[1] })
          ]);
        }))
      ]));

      if (own.stars < IKAI.CONFIG.MAX_STARS) {
        var cost = C.BREAKTHROUGH_COST[own.stars];
        var haveS = st.shards[selHeroId] || 0;
        var okS = haveS >= cost.shards, okG = st.currencies.gold >= cost.gold, okC = st.currencies.core >= cost.core;
        var pct = Math.min(100, Math.round((haveS / cost.shards) * 100));
        body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '5px 8px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '3px' } }, [
          U.h('div', { cls: 'row-between', style: { fontSize: '9.5px', gap: '4px' } }, [
            U.h('strong', { cls: 'txt-gold', text: '星突破 → ' + U.starsText(own.stars + 1) }),
            U.h('span', { cls: 'txt-sub', style: { fontSize: '8.5px' }, text: '欠片：' + (def.shardSource || def.obtain) })
          ]),
          U.h('div', { cls: 'grow-brk-bar', style: { padding: '4px 7px' } }, [
            U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
              U.h('div', { cls: 'row-between', style: { fontSize: '10px', gap: '4px' } }, [
                U.h('span', { cls: 'num-mono ' + (okS ? 'txt-ok' : 'txt-sub'), text: '欠片 ' + haveS + ' / ' + cost.shards }),
                U.h('span', { cls: 'num-mono ' + (okG && okC ? 'txt-sub' : 'txt-bad'), text: '金貨 ' + U.fmtNum(cost.gold) + (cost.core ? ' ／ 星核 ' + cost.core : '') })
              ]),
              U.h('div', { cls: 'meter-bar', style: { height: '6px', marginTop: '3px' } },
                U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: pct + '%' } })
              )
            ]),
            U.h('button', {
              type: 'button', cls: 'btn-pri btn-sm', disabled: !(okS && okG && okC),
              style: { flex: '0 0 auto', padding: '4px 13px' },
              text: '突破',
              onClick: function () {
                var r = IKAI.STATE.breakthroughHero(selHeroId);
                if (r.ok) { IKAI.AUDIO.play('forge'); IKAI.SHELL.toast(def.name + ' が ' + U.starsText(r.stars) + ' へ突破！'); rerender(); }
                else { IKAI.AUDIO.play('err'); IKAI.SHELL.toast(r.msg); }
              }
            })
          ])
        ]));
      } else {
        body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass row-between', style: { padding: '8px 10px', flex: '0 0 auto' } }, [
          U.h('div', {}, [
            U.h('strong', { cls: 'txt-gold', style: { fontSize: '10.5px' }, text: '★ 最高星到達（ツリー解放済）' }),
            U.h('div', { cls: 'txt-ok num-mono', style: { fontSize: '9.5px', marginTop: '2px' }, text: 'ツリー習得 ' + own.tree.length + ' / ' + IKAI.CONFIG.TREE_MAX_POINTS })
          ]),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-xs', text: 'ツリーへ',
            onClick: function () { IKAI.AUDIO.play('tap'); growPane = 'tree'; rerender(); }
          })
        ]));
      }

      var resChips = [];
      Object.keys(def.res || {}).forEach(function (ek) {
        var v = def.res[ek];
        if (!v || !C.EL_MAP[ek]) return;
        resChips.push(U.h('span', { cls: 'tag-chip ' + (v > 0 ? 'txt-ok' : 'txt-bad'), style: { fontSize: '8.5px', padding: '0 4px' } }, [
          U.elIcoEl(ek, true), C.EL_MAP[ek].name + (v > 0 ? '+' : '-') + Math.round(Math.abs(v) * 100) + '%'
        ]));
      });
      var eqSkinId = IKAI.STATE.getHeroSkin ? IKAI.STATE.getHeroSkin(selHeroId) : 'default';
      var isAltSkin = hasSkins && eqSkinId && eqSkinId !== 'default';
      body.appendChild(U.h('div', { cls: 'grow-res-skin-row' }, [
        U.h('div', { cls: 'cx-panel grow-res-box' }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
            U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: '属性耐性：' })
          ].concat(resChips.length ? resChips : [U.h('span', { cls: 'txt-sub', style: { fontSize: '9px' }, text: '標準' })]))
        ]),
        U.h('button', {
          type: 'button',
          cls: 'btn-sec grow-skin-btn' + (isAltSkin ? ' is-active' : ''),
          disabled: !hasSkins,
          onClick: function () {
            if (!hasSkins) return;
            IKAI.AUDIO.play('tap');
            openSkinSheet(selHeroId, rerender);
          }
        }, [
          U.h('strong', { style: { fontSize: '10px', lineHeight: '1.1' }, text: '衣装' }),
          U.h('span', {
            cls: hasSkins ? (isAltSkin ? 'txt-gold' : 'txt-ok') : 'txt-dim',
            style: { fontSize: '7.8px', lineHeight: '1.1' },
            text: hasSkins ? (isAltSkin ? '着替中' : (skinList.length + '着')) : '標準のみ'
          })
        ])
      ]));
    } else if (growPane === 'equip') {
      var aeRow = U.h('div', { cls: 'row-between', style: { flex: '0 0 auto', gap: '3px' } });
      var aeBtns = U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
        U.h('span', { cls: 'txt-dim', style: { fontSize: '9.5px' }, text: 'おまかせ:' })
      ]);
      [['atk', '物攻'], ['mag', '魔攻'], ['def', '耐久'], ['spd', '速度']].forEach(function (pm) {
        aeBtns.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs', style: { padding: '2px 7px', fontSize: '9.5px' }, text: pm[1],
          onClick: function () {
            var ch = IKAI.STATE.autoEquipHero(selHeroId, pm[0]);
            IKAI.AUDIO.play(ch > 0 ? 'forge' : 'tap');
            IKAI.SHELL.toast(ch > 0 ? (def.name + ' の装備を ' + ch + '箇所更新') : '空き装備に上位候補なし');
            rerender();
          }
        }));
      });
      aeRow.appendChild(aeBtns);
      aeRow.appendChild(U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '全外し',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          ['weapon', 'armor', 'acc1', 'acc2'].forEach(function (k) { IKAI.STATE.unequipSlot(selHeroId, k); });
          rerender();
        }
      }));
      body.appendChild(aeRow);

      var eqGrid = U.h('div', { cls: 'grow-eq-grid', style: { flex: '1 1 0', minHeight: '0', gridTemplateRows: 'repeat(2, minmax(0, 1fr))', gap: '5px' } });
      C.EQUIP_SLOTS.forEach(function (sl) {
        var uid = own.equip[sl.id];
        var inst = uid ? IKAI.STATE.findEquip(uid) : null;
        var ed = inst ? IKAI.DATA_EQUIP.MAP[inst.id] : null;
        var q = inst ? C.QUALITIES[inst.quality] : null;
        var canBrE = inst ? IKAI.STATE.canBreakEquip(inst) : false;
        eqGrid.appendChild(U.h('button', {
          type: 'button',
          cls: 'grow-eq-tile' + (inst ? ' has-item' : ''),
          style: { position: 'relative', minHeight: '0', padding: '6px 7px' },
          onClick: function () { IKAI.AUDIO.play('tap'); openEquipPickerSheet(selHeroId, sl.id, rerender); }
        }, inst && ed ? [
          canBrE ? U.h('span', { cls: 'nav-badge-dot', style: { top: '4px', right: '4px', width: '6px', height: '6px' } }) : null,
          U.equipIconEl(sl.idx, ed.ico, inst.quality),
          U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
            U.h('div', { style: { fontSize: '10.5px', fontWeight: '700', lineHeight: '1.18', color: q.color }, text: ed.name }),
            U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '3px', alignItems: 'center' } }, [
              U.h('span', { cls: 'tag-chip tag-chip--q' + inst.quality, style: { padding: '0 4px', fontSize: '8.5px' }, text: q.name }),
              q.canBreak
                ? U.h('span', { style: { fontSize: '8.5px', color: '#ffe066', letterSpacing: '-0.8px' }, text: U.starsText(inst.stars) })
                : U.h('span', { cls: 'txt-dim', style: { fontSize: '8px' }, text: '突破不可' })
            ]),
            U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '8.5px', marginTop: '2px', lineHeight: '1.15' }, text: formatEquipStats(inst).slice(0, 2).join(' ') })
          ])
        ] : [
          U.h('div', { cls: 'eq-ico-frame eq-ico-frame--q0' }, U.icoEl(sl.ico[0], sl.ico[1])),
          U.h('div', {}, [
            U.h('div', { style: { fontSize: '11px', fontWeight: '700', color: 'var(--text-sub)' }, text: sl.name }),
            U.h('div', { cls: 'txt-dim', style: { fontSize: '9px', marginTop: '2px' }, text: '未装着' })
          ])
        ]));
      });
      body.appendChild(eqGrid);

      body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '5px 8px', fontSize: '9.5px', flex: '0 0 auto' } },
        cs.activeSets.length
          ? cs.activeSets.slice(0, 2).map(function (as) {
              return U.h('div', { style: { lineHeight: '1.28' } }, [
                U.h('strong', { cls: 'txt-gold', text: as.name + '(' + as.pieces + ')：' }),
                U.h('span', { cls: 'txt-ok', text: as.desc })
              ]);
            })
          : [U.h('span', { cls: 'txt-dim', text: 'セット効果：同系列 2箇所 / 4箇所で発動（突破は「極」のみ）' })]
      ));
    } else if (growPane === 'skills') {
      body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '5px 8px', fontSize: '10px', flex: '0 0 auto', lineHeight: '1.28' } }, [
        U.h('strong', { cls: 'txt-gold', text: '固有・' + def.ability.name + '：' }),
        U.h('span', { cls: 'txt-sub', text: def.ability.desc })
      ]));

      var skWrap = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(3, minmax(0, 1fr))', gap: '4px' } });
      def.skills.forEach(function (sk, si) {
        var skIco = sk.dmgType === 'mag' ? U.icoEl(11, 0, true) : sk.dmgType === 'heal' ? U.statusIcoEl('regen', 16) : sk.dmgType === 'buff' ? U.statusIcoEl('atkUp', 16) : U.icoEl(10, 0, true);
        skWrap.appendChild(U.h('div', { cls: 'cx-skill-card' + (si === 2 ? ' is-ult' : ''), style: { padding: '5px 8px', gap: '2px' } }, [
          U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
            U.h('strong', { cls: 'row-wrap' + (si === 2 ? ' txt-gold' : ''), style: { gap: '3px', fontSize: '10.5px', lineHeight: '1.15' } }, [skIco, '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + ' ' + sk.name]),
            U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '8.5px', padding: '0 4px', flexShrink: '0' }, text: (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' 待機' + sk.ct + ' 盾-' + (sk.brk || 0) })
          ]),
          U.h('div', { cls: 'txt-sub', style: { fontSize: '9.5px', lineHeight: '1.25' }, text: sk.desc })
        ]));
      });
      body.appendChild(skWrap);
    } else {
      var usedPts = own.tree.length;
      body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass row-between', style: { padding: '4px 8px', flex: '0 0 auto', gap: '4px' } }, [
        U.h('div', { style: { minWidth: '0' } }, [
          U.h('strong', { cls: 'txt-gold num-mono', style: { fontSize: '10px' }, text: '習得 ' + usedPts + ' / ' + IKAI.CONFIG.TREE_MAX_POINTS }),
          U.h('span', { cls: 'txt-sub', style: { fontSize: '9px', marginLeft: '6px' }, text: own.stars < 7 ? (U.starsText(7) + ' 突破で解放') : '左から順に習得・解除可' })
        ]),
        own.stars >= 7 && usedPts > 0
          ? U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', style: { minHeight: '20px', padding: '1px 7px', fontSize: '9px' }, text: '振り直し',
              onClick: function () {
                IKAI.AUDIO.play('tap');
                IKAI.STATE.resetTree(selHeroId);
                IKAI.SHELL.toast('ツリーを振り直しました');
                rerender();
              }
            })
          : U.h('span', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: own.stars < 7 ? '未解放' : '解放済' })
      ]));
      var brWrap = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(' + Math.max(1, (def.trees || []).length) + ', minmax(0, 1fr))', gap: '4px' } });
      (def.trees || []).forEach(function (br) {
        brWrap.appendChild(U.h('div', { cls: 'tree-branch' + (own.stars < 7 ? ' is-locked-unit' : ''), style: { marginBottom: '0', padding: '3px 5px', display: 'flex', flexDirection: 'column', minHeight: '0', overflow: 'hidden' } }, [
          U.h('strong', { cls: 'txt-gold', style: { fontSize: '9px', flex: '0 0 auto', lineHeight: '1.1' }, text: br.name }),
          U.h('div', { cls: 'tree-nodes', style: { flex: '1 1 0', minHeight: '0', marginTop: '2px', gap: '3px' } }, br.nodes.map(function (nd, ni) {
            var on = own.tree.indexOf(nd.id) >= 0;
            var canT = own.stars >= 7 && IKAI.STATE.canToggleTreeNode(selHeroId, nd.id);
            return U.h('button', {
              type: 'button',
              cls: 'tree-node' + (on ? ' is-on' : '') + (ni === 3 ? ' is-cap' : ''),
              style: { minHeight: '0', padding: '2px', fontSize: '8px', gap: '1px', overflow: 'hidden' },
              disabled: own.stars < 7 || (!on && !canT),
              onClick: function () {
                if (IKAI.STATE.toggleTreeNode(selHeroId, nd.id)) {
                  IKAI.AUDIO.play(on ? 'tap' : 'forge');
                  rerender();
                }
              }
            }, [
              U.h('strong', { style: { fontSize: '8px', lineHeight: '1.08' }, text: nd.name }),
              U.h('span', { style: { fontSize: '7.2px', color: on ? '#ffe9a6' : '#c6d2e8', lineHeight: '1.1' }, text: nd.desc })
            ]);
          }))
        ]));
      });
      body.appendChild(brWrap);
    }

    pane.appendChild(body);
    container.appendChild(pane);
    rail.scrollLeft = growRailScroll;
  }

  // === Sub-Tab 3: 装備袋 (NO synthesis! Selling yields shards for breakthrough!) ===
  function countBagFilters() {
    return (bFilt.slot !== 'all' ? 1 : 0) + (bFilt.q !== 'all' ? 1 : 0) + (bFilt.set !== 'all' ? 1 : 0) + (bFilt.freeOnly ? 1 : 0);
  }

  function renderBagSub(box, st, rerender) {
    box.appendChild(U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px', gap: '4px' } }, [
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

    box.appendChild(U.h('div', { cls: 'row-between txt-sub', style: { fontSize: '10px', marginBottom: '4px' } }, [
      U.h('span', { text: '所持 ' + sorted.length + ' 点（袋 ' + st.bag.length + ' / ' + IKAI.CONFIG.MAX_EQUIP_BAG + '）' }),
      U.h('span', { cls: 'txt-dim', text: '売却で欠片入手・極のみ突破可' })
    ]));

    if (!sorted.length) {
      box.appendChild(U.h('div', { cls: 'info-plate txt-dim', text: '条件に合う装備がありません。' }));
      return;
    }

    sorted.slice(0, bagLimit).forEach(function (it) {
      var d = IKAI.DATA_EQUIP.MAP[it.id];
      var sl = C.SLOT_MAP[d.slot];
      var q = C.QUALITIES[it.quality];
      var owner = IKAI.STATE.getEquipOwner(it.uid);
      var sh = (st.equipShards && st.equipShards[it.id]) || 0;
      var canBr = IKAI.STATE.canBreakEquip(it);
      box.appendChild(U.h('div', {
        cls: 'card-item card-item--tap' + (canBr ? ' is-selected' : ''),
        onClick: function () { IKAI.AUDIO.play('tap'); openEquipDetailSheet(it.uid, rerender); }
      }, [
        U.equipIconEl(sl.idx, d.ico, it.quality),
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            it.locked ? U.icoEl(10, 1, true) : null,
            U.h('span', { cls: 'card-name', text: d.name }),
            U.h('span', { cls: 'tag-chip tag-chip--q' + it.quality, text: q.name }),
            q.canBreak ? U.starsEl(it.stars) : U.h('span', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '突破不可' }),
            owner ? U.h('span', { cls: 'tag-chip txt-gold', text: IKAI.DATA_HEROES.MAP[owner].name }) : null,
            canBr ? U.h('span', { cls: 'tag-chip txt-ok', text: '突破可' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            U.h('span', { cls: 'num-mono', text: formatEquipStats(it).slice(0, 3).join(' / ') }),
            sh > 0 ? U.h('span', { cls: 'num-mono txt-gold', text: '欠片' + sh }) : null
          ])
        ])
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

  // === Sub-Tab 4: 編成控え (16 editable slots) ===
  function openRenamePresetSheet(idx, curName, onDone) {
    IKAI.SHELL.openSheet('編成控え ' + (idx + 1) + ' の保存', function (box) {
      var inp = U.h('input', { type: 'text', cls: 'text-input', style: { width: '100%' }, maxlength: 14, value: curName || ('部隊 ' + (idx + 1)), placeholder: '部隊名を入力' });
      box.appendChild(U.h('div', { cls: 'info-plate' }, [
        U.h('div', { style: { fontSize: '10.5px', marginBottom: '5px' }, text: '現在の仲間4人・装備・ツリーをまとめて控えます。' }),
        inp
      ]));
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%' }, text: '保存する',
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
    var notices = IKAI.STATE.getNavNotices ? IKAI.STATE.getNavNotices() : { partyBreak: false, equipBreak: false };

    var bar = U.h('div', { cls: 'sub-tab-bar' });
    [
      ['team',    '編成', false],
      ['grow',    '育成・装備', notices.partyBreak || notices.equipBreak],
      ['bag',     '装備袋(' + st.bag.length + ')', notices.equipBreak],
      ['presets', '控え(16)', false]
    ].forEach(function (t) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === t[0] ? ' is-active' : ''),
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = t[0]; rerender(); }
      }, t[2] ? [t[1], U.h('span', { style: { display: 'inline-block', width: '6px', height: '6px', background: '#ff6b57', transform: 'rotate(45deg)', marginLeft: '2px' } })] : [t[1]]));
    });
    container.appendChild(bar);

    // 編成 & 育成・装備 render directly into zero-vertical-scroll .ns-pane!
    if (subTab === 'team') {
      renderTeamNoScroll(container, st, rerender);
      return;
    }
    if (subTab === 'grow') {
      renderGrowNoScroll(container, st, rerender);
      return;
    }

    var sv = U.createScrollView('chara_' + subTab);
    if (subTab === 'bag') renderBagSub(sv.body, st, rerender);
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
