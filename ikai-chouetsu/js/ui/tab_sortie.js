/* 異界超越 — Tab 1: 出撃 (Normal 6 areas, 8 Permanent Events incl. Academy, Arena random match, Towers I-III 100F, 6 Raids, 3 Total Assaults) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var W = IKAI.DATA_WORLD;

  var subTab = 'normal';
  var selArea = 0;
  var selTower = 'tower_1';

  var SUBS = [
    { id: 'normal',  label: '通常' },
    { id: 'event',   label: 'イベント' },
    { id: 'arena',   label: '闘技場' },
    { id: 'tower',   label: '塔' },
    { id: 'raid',    label: 'レイド' },
    { id: 'assault', label: '総力戦' }
  ];

  function openArenaDetailSheet(match) {
    var form = IKAI.DATA_FORMATIONS.MAP[match.formation];
    var defs = match.members.map(function (m) { return IKAI.DATA_HEROES.MAP[m.id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    IKAI.SHELL.openSheet('挑戦者詳細：' + match.title, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { cls: 'txt-gold', text: '陣形：' + form.name }),
          U.h('span', { cls: 'num-mono txt-warn', text: '推定戦力 ' + U.fmtNum(match.power) })
        ]),
        U.h('div', { cls: 'row-wrap', style: { marginTop: '4px' } },
          syns.length ? syns.map(function (s) { return U.h('span', { cls: 'tag-chip', text: s.name + '（' + s.statDesc + '）' }); })
                      : [U.h('span', { cls: 'txt-dim', text: '発動シナジーなし' })]
        )
      ]));

      for (var i = 0; i < match.members.length; i++) {
        var mm = match.members[i];
        var d = IKAI.DATA_HEROES.MAP[mm.id];
        var cs = IKAI.FORMULAS.calcHeroStats(null, mm.id, i, match.formation, syns, { stars: mm.stars, equip: {}, tree: [] });
        var sc = match.scale;
        box.appendChild(U.h('div', { cls: 'info-plate' }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
            U.makeUnitThumb('hero', d.id),
            U.h('div', { style: { flex: '1 1 auto' } }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'card-name', text: d.name }),
                U.starsEl(mm.stars),
                U.h('span', { cls: 'tag-chip el-' + d.el, text: C.EL_MAP[d.el].name }),
                U.h('span', { cls: 'tag-chip', text: C.RACE_MAP[d.race].name + ' / ' + C.CLASS_MAP[d.cls].name }),
                U.h('span', { cls: 'tag-chip', text: form.slots[i].label })
              ]),
              U.h('div', { cls: 'stat-table', style: { marginTop: '4px' } }, [
                U.h('div', { cls: 'stat-cell', text: 'HP ' + U.fmtNum(cs.hp * sc * 1.05) }),
                U.h('div', { cls: 'stat-cell', text: '物攻 ' + U.fmtNum(cs.atk * sc * 0.92) }),
                U.h('div', { cls: 'stat-cell', text: '魔攻 ' + U.fmtNum(cs.mag * sc * 0.92) }),
                U.h('div', { cls: 'stat-cell', text: '物防 ' + U.fmtNum(cs.def * sc * 0.92) }),
                U.h('div', { cls: 'stat-cell', text: '魔防 ' + U.fmtNum(cs.mdef * sc * 0.92) }),
                U.h('div', { cls: 'stat-cell', text: '速度 ' + cs.spd })
              ])
            ])
          ]),
          U.h('div', { style: { marginTop: '4px', fontSize: 'var(--fs-xs)' } },
            d.skills.map(function (sk, si) {
              return U.h('div', { cls: 'txt-sub', text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + '：' + sk.name + '（倍率' + (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits + '回' : '') + ' / 待機' + sk.ct + '） ' + sk.desc });
            })
          )
        ]));
      }
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%' }, text: 'この相手に挑戦する',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          IKAI.SHELL.closeSheet();
          IKAI.ENGINE.startArena(match);
          IKAI.SHELL.toast('闘技場：' + match.title + ' と交戦開始！');
        }
      }));
    }, 'sheet_arena_detail');
  }

  function renderNormal(box, st) {
    var aRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '7px' } });
    for (var i = 0; i < W.NORMAL_AREAS.length; i++) {
      (function (idx, ar) {
        var unlocked = IKAI.STATE.isStageUnlocked(ar.stages[0]);
        aRow.appendChild(U.h('button', {
          type: 'button',
          cls: 'btn-pill' + (selArea === idx ? ' is-gold' : ''),
          disabled: !unlocked,
          onClick: function () { IKAI.AUDIO.play('tap'); selArea = idx; IKAI.SHELL.renderActiveTab(); }
        }, unlocked ? [ar.num + '.' + ar.name] : [U.icoEl(10, 1, true), ar.num + '.' + ar.name]));
      })(i, W.NORMAL_AREAS[i]);
    }
    box.appendChild(aRow);

    var area = W.NORMAL_AREAS[selArea];
    var setDef = IKAI.DATA_EQUIP.SET_MAP[area.setId];
    var rewardH = IKAI.DATA_HEROES.MAP[area.rewardHero];
    var bossCleared = Boolean(st.progress.clearedStages[area.stages[4].id]);

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'txt-gold', text: '第' + area.num + '章：' + area.name }),
        U.starsEl(area.stars)
      ]),
      U.h('div', { cls: 'card-meta', style: { marginTop: '3px' } }, [
        U.h('span', { text: '獲得装備：' + setDef.name + '系列（☆ドロップ）' }),
        U.h('span', { cls: bossCleared ? 'txt-ok' : 'txt-gold', text: '頭目初回加入：' + rewardH.name + (bossCleared ? '（済）' : '') })
      ])
    ]));

    var curId = IKAI.ENGINE.battle.stage && IKAI.ENGINE.battle.stage.id;
    for (var s = 0; s < area.stages.length; s++) {
      (function (stage) {
        var unl = IKAI.STATE.isStageUnlocked(stage);
        var clr = Boolean(st.progress.clearedStages[stage.id]);
        var running = (curId === stage.id);
        var thumb = stage.isBossStage
          ? U.makeUnitThumb('boss', stage.bossId, 'unit-thumb--boss')
          : U.makeUnitThumb('enemy', stage.waves[2].foes[0]);

        var card = U.h('div', { cls: 'card-item' + (stage.isBossStage ? ' is-boss' : '') + (running ? ' is-selected' : '') + (!unl ? ' is-locked-unit' : '') }, [
          thumb,
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: stage.name }),
              stage.isBossStage ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: '頭目 4WAVE' }) : U.h('span', { cls: 'tag-chip', text: '3WAVE' }),
              clr ? U.h('span', { cls: 'tag-chip txt-ok', text: '制覇' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.starsEl(stage.stars),
              U.h('span', { text: '金貨 ' + U.fmtNum(stage.gold) }),
              U.h('span', { cls: 'txt-ok', text: '周回メダル +' + stage.medalAuto })
            ]),
            stage.isBossStage ? U.h('div', { cls: 'txt-warn', style: { fontSize: 'var(--fs-xs)' }, text: '頭目：' + IKAI.DATA_BOSSES.MAP[stage.bossId].name + '（単独出現）' }) : null
          ]),
          U.h('div', { cls: 'card-actions' }, [
            U.h('button', {
              type: 'button',
              cls: (running ? 'btn-sec' : 'btn-pri') + ' btn-sm',
              disabled: !unl,
              text: !unl ? '未解放' : (running ? '戦闘中' : '出撃'),
              onClick: function () {
                IKAI.AUDIO.play('tap');
                IKAI.ENGINE.startStage(stage);
                IKAI.SHELL.renderActiveTab();
              }
            })
          ])
        ]);
        box.appendChild(card);
      })(area.stages[s]);
    }
  }

  function renderEvents(box, st) {
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '全8種の常設イベント（季節4種＋学園・武闘・秘湯・夜曲）。「祝祭の札」で8人の仲間や確定品質装備と交換できます。所持：' + U.fmtNum(st.currencies.event) + ' 枚' }));
    var curId = IKAI.ENGINE.battle.stage && IKAI.ENGINE.battle.stage.id;
    for (var i = 0; i < W.EVENTS.length; i++) {
      (function (ev) {
        var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
        var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
        var setDef = IKAI.DATA_EQUIP.SET_MAP[ev.setId];
        var btns = U.h('div', { cls: 'row-wrap', style: { marginTop: '6px' } });
        for (var t = 0; t < ev.stages.length; t++) {
          (function (stage) {
            var running = curId === stage.id;
            var lbl = (t === 2 ? '頭目(4W)' : ['初級(3W)', '上級(3W)'][t]) + ' 札+' + stage.eventCur;
            btns.appendChild(U.h('button', {
              type: 'button',
              cls: (running ? 'btn-sec' : (t === 2 ? 'btn-danger' : 'btn-pri')) + ' btn-sm',
              text: lbl,
              onClick: function () {
                IKAI.AUDIO.play('tap');
                IKAI.ENGINE.startStage(stage);
                IKAI.SHELL.renderActiveTab();
              }
            }));
          })(ev.stages[t]);
        }
        box.appendChild(U.h('div', { cls: 'info-plate', style: { marginBottom: '7px' } }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
            U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss'),
            U.h('div', { style: { flex: '1 1 160px' } }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'tag-chip txt-gold', text: ev.kind }),
                U.h('span', { cls: 'card-name', text: ev.name }),
                U.starsEl(ev.stars)
              ]),
              U.h('div', { cls: 'card-meta' }, [
                U.h('span', { text: '頭目：' + bDef.shortName }),
                U.h('span', { text: '装備：' + setDef.name }),
                U.h('span', { cls: 'txt-ok', text: '交換仲間：' + hDef.name })
              ])
            ])
          ]),
          btns
        ]));
      })(W.EVENTS[i]);
    }
  }

  function renderArena(box, st) {
    var match = IKAI.STATE.getArenaMatch();
    var myPow = IKAI.FORMULAS.calcPartyPower(st);
    var form = IKAI.DATA_FORMATIONS.MAP[match.formation];
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'txt-gold', text: '闘技場（無作為選出・1戦完結）' }),
        U.h('span', { cls: 'num-mono', text: '闘技の勲章：' + U.fmtNum(st.currencies.arena) })
      ]),
      U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '3px' },
        text: '現在の自軍戦力（' + U.fmtNum(myPow) + '）に合わせて異界の挑戦者1組が現れます。戦う前に詳細確認・無料再抽選が可能です。'
      })
    ]));

    var portraits = U.h('div', { cls: 'grid-4', style: { margin: '8px 0' } });
    for (var i = 0; i < match.members.length; i++) {
      var mm = match.members[i];
      var d = IKAI.DATA_HEROES.MAP[mm.id];
      portraits.appendChild(U.h('div', { cls: 'form-slot ' + (form.slots[i].pos === 'front' ? 'is-front' : 'is-back') }, [
        U.makeUnitThumb('hero', d.id),
        U.h('div', { style: { fontSize: 'var(--fs-xs)', fontWeight: '700' }, text: d.name }),
        U.starsEl(mm.stars),
        U.h('div', { cls: 'el-' + d.el, style: { fontSize: '9px' }, text: C.EL_MAP[d.el].name + '・' + form.slots[i].label })
      ]));
    }

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'txt-gold', style: { fontSize: 'var(--fs-lg)' }, text: '挑戦者：' + match.title }),
        U.h('span', { cls: 'tag-chip txt-warn num-mono', text: '戦力 ' + U.fmtNum(match.power) })
      ]),
      U.h('div', { cls: 'card-meta', style: { marginTop: '3px' } }, [
        U.h('span', { text: '陣形：' + form.name }),
        U.h('span', { cls: 'txt-ok', text: '勝利報酬：闘技の勲章 +' + match.arenaCur + ' / 金貨 +' + U.fmtNum(match.gold) })
      ]),
      portraits,
      U.h('div', { cls: 'row-wrap', style: { justifyContent: 'space-between', marginTop: '6px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '相手を詳細確認',
          onClick: function () { IKAI.AUDIO.play('tap'); openArenaDetailSheet(match); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '無料再抽選',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.STATE.rerollArenaMatch(); IKAI.SHELL.renderActiveTab(); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', text: '挑戦する',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.ENGINE.startArena(match);
            IKAI.SHELL.toast('闘技場：' + match.title + ' と交戦開始！');
          }
        })
      ])
    ]));
  }

  function renderTower(box, st) {
    var tRow = U.h('div', { cls: 'row-between', style: { marginBottom: '6px' } });
    var pills = U.h('div', { cls: 'row-wrap' });
    for (var i = 0; i < W.TOWERS.length; i++) {
      (function (tw) {
        pills.appendChild(U.h('button', {
          type: 'button',
          cls: 'btn-pill' + (selTower === tw.id ? ' is-gold' : ''),
          text: tw.name,
          onClick: function () { IKAI.AUDIO.play('tap'); selTower = tw.id; IKAI.SHELL.renderActiveTab(); }
        }));
      })(W.TOWERS[i]);
    }
    tRow.appendChild(pills);
    tRow.appendChild(U.h('button', {
      type: 'button',
      cls: 'btn-pill' + (st.settings.towerAutoClimb ? ' is-on' : ''),
      text: st.settings.towerAutoClimb ? '自動登頂 ON' : '自動登頂 OFF',
      onClick: function () {
        IKAI.AUDIO.play('tap');
        st.settings.towerAutoClimb = !st.settings.towerAutoClimb;
        IKAI.STATE.save();
        IKAI.SHELL.renderActiveTab();
      }
    }));
    box.appendChild(tRow);

    var twDef = W.TOWERS.filter(function (x) { return x.id === selTower; })[0];
    var cleared = st.progress.towers[selTower] || 0;
    var nextFloor = Math.min(100, cleared + 1);
    var nextSt = W.buildTowerStage(selTower, nextFloor);
    var bossDef = IKAI.DATA_BOSSES.MAP[twDef.bossId];

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
        U.makeUnitThumb('boss', twDef.bossId, 'unit-thumb--boss'),
        U.h('div', { style: { flex: '1 1 160px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: 'txt-gold', text: twDef.name + '（制覇 ' + cleared + ' / 100F）' }),
            U.h('span', { cls: 'num-mono', text: '塔の証：' + U.fmtNum(st.currencies.tower) })
          ]),
          U.h('div', { cls: 'meter-bar', style: { margin: '4px 0' } },
            U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: cleared + '%' } })
          ),
          U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)' }, text: '50F・100F 塔主：' + bossDef.name + '（1Fごとに初回報酬あり）' })
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '6px' } }, [
        U.h('span', { cls: 'txt-ok', style: { fontSize: 'var(--fs-xs)' }, text: '次階 ' + nextFloor + 'F 初回：塔の証 +' + nextSt.firstTowerCur + ' / 金貨 +' + U.fmtNum(nextSt.firstGold) + (nextSt.firstCore ? ' / 星核 +' + nextSt.firstCore : '') }),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', text: nextFloor + 'F へ挑戦',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(nextSt); }
        })
      ])
    ]));

    // Show jumpable list around current floor + milestones (10F intervals up to nextFloor+10)
    var showFrom = Math.max(1, nextFloor - 8);
    var showTo = Math.min(100, Math.max(nextFloor + 12, 20));
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '階層一覧（' + showFrom + 'F〜' + showTo + 'F / 節目10F毎）' }));
    var floors = [];
    for (var fl = showTo; fl >= showFrom; fl--) floors.push(fl);
    [50, 100].forEach(function (mf) { if (floors.indexOf(mf) < 0) floors.unshift(mf); });
    floors.sort(function (a, b) { return b - a; });

    for (var k = 0; k < floors.length; k++) {
      (function (f) {
        var fst = W.buildTowerStage(selTower, f);
        var isClr = f <= cleared;
        var canGo = f <= cleared + 1;
        var isMaj = (f === 50 || f === 100);
        box.appendChild(U.h('div', { cls: 'card-item' + (isMaj ? ' is-boss' : '') + (!canGo ? ' is-locked-unit' : '') }, [
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { cls: 'num-mono', text: f + 'F' }),
              isMaj ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: '塔主：' + bossDef.shortName }) :
              (f % 10 === 0 ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: '番人戦' }) : null),
              U.starsEl(fst.stars),
              isClr ? U.h('span', { cls: 'tag-chip txt-ok', text: '初回済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { text: isClr ? ('再戦：金貨 ' + U.fmtNum(fst.gold)) : ('初回：塔の証 +' + fst.firstTowerCur + ' / 金貨 +' + U.fmtNum(fst.firstGold) + (fst.firstCore ? ' / 星核 +' + fst.firstCore : '')) })
            ])
          ]),
          U.h('button', {
            type: 'button', cls: (isClr ? 'btn-sec' : 'btn-pri') + ' btn-sm', disabled: !canGo,
            text: !canGo ? '未解放' : (isClr ? '再戦' : '挑戦'),
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(fst); }
          })
        ]));
      })(floors[k]);
    }
  }

  function renderRaids(box, st) {
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '6属性の3段階・長尺単独頭目戦（自動周回対応・異界メダル獲得可）。所持 討伐の印：' + U.fmtNum(st.currencies.raid) }));
    var curId = IKAI.ENGINE.battle.stage && IKAI.ENGINE.battle.stage.id;
    for (var i = 0; i < W.RAIDS.length; i++) {
      (function (rd) {
        var bDef = IKAI.DATA_BOSSES.MAP[rd.bossId];
        var elInfo = C.EL_MAP[rd.el];
        var btns = U.h('div', { cls: 'row-wrap', style: { marginTop: '6px' } });
        for (var t = 0; t < W.RAID_TIERS.length; t++) {
          (function (td) {
            var stage = W.buildRaidStage(rd.id, td.tier);
            var run = curId === stage.id;
            btns.appendChild(U.h('button', {
              type: 'button',
              cls: (run ? 'btn-sec' : (td.tier === 3 ? 'btn-danger' : 'btn-pri')) + ' btn-sm',
              text: td.label + ' 印+' + td.cur,
              onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(stage); IKAI.SHELL.renderActiveTab(); }
            }));
          })(W.RAID_TIERS[t]);
        }
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss' }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
            U.makeUnitThumb('boss', rd.bossId, 'unit-thumb--boss'),
            U.h('div', { style: { flex: '1 1 160px' } }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'tag-chip el-' + rd.el, text: elInfo.name + '属性' }),
                U.h('span', { cls: 'card-name', text: bDef.name })
              ]),
              U.h('div', { cls: 'card-meta' }, [
                U.h('span', { text: '3段階変化・単独出現' }),
                U.h('span', { text: '装備：' + IKAI.DATA_EQUIP.SET_MAP[rd.setId].name })
              ])
            ])
          ]),
          btns
        ]));
      })(W.RAIDS[i]);
    }
  }

  function renderAssault(box, st) {
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '全滅まで戦い抜き累計得点を競う3部門の試練（毎回 戦功章を獲得＋有限の到達初回報酬あり）。所持 戦功章：' + U.fmtNum(st.currencies.assault) }));
    for (var i = 0; i < W.ASSAULTS.length; i++) {
      (function (as) {
        var best = st.progress.assaultBest[as.id] || 0;
        var claimed = st.progress.assaultClaimed[as.id] || [];
        var msRow = U.h('div', { cls: 'row-wrap', style: { marginTop: '5px', gap: '4px' } });
        for (var m = 0; m < as.milestones.length; m++) {
          var ms = as.milestones[m];
          var done = claimed.indexOf(m) >= 0;
          msRow.appendChild(U.h('span', {
            cls: 'tag-chip ' + (done ? 'txt-ok' : 'txt-dim'),
            text: (done ? '✓' : '') + U.fmtNum(ms.score) + '点(章' + ms.cur + (ms.core ? '・核' + ms.core : '') + ')'
          }));
        }
        box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss' }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
            U.makeUnitThumb('boss', as.bossId, 'unit-thumb--boss'),
            U.h('div', { style: { flex: '1 1 160px' } }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'tag-chip tag-chip--boss', text: as.rec }),
                U.h('span', { cls: 'card-name', text: as.name })
              ]),
              U.h('div', { cls: 'txt-gold num-mono', style: { fontSize: 'var(--fs-xs)' }, text: '自己最高得点：' + U.fmtNum(best) }),
              U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '2px' }, text: as.tip })
            ])
          ]),
          msRow,
          U.h('div', { style: { marginTop: '6px', textAlign: 'right' } }, [
            U.h('button', {
              type: 'button', cls: 'btn-danger btn-sm', text: '総力戦へ挑む',
              onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(W.buildAssaultStage(as.id)); }
            })
          ])
        ]));
      })(W.ASSAULTS[i]);
    }
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    var subBar = U.h('div', { cls: 'sub-tabs' });
    for (var i = 0; i < SUBS.length; i++) {
      (function (sb) {
        subBar.appendChild(U.h('button', {
          type: 'button',
          cls: 'sub-tab-btn' + (subTab === sb.id ? ' is-active' : ''),
          text: sb.label,
          onClick: function () { IKAI.AUDIO.play('tap'); subTab = sb.id; render(container); }
        }));
      })(SUBS[i]);
    }
    container.appendChild(subBar);

    var sv = U.createScrollView('sortie_' + subTab);
    if (subTab === 'normal') renderNormal(sv.body, st);
    else if (subTab === 'event') renderEvents(sv.body, st);
    else if (subTab === 'arena') renderArena(sv.body, st);
    else if (subTab === 'tower') renderTower(sv.body, st);
    else if (subTab === 'raid') renderRaids(sv.body, st);
    else renderAssault(sv.body, st);
    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('sortie', render);
})(window);
