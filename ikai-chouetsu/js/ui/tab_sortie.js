/* 異界超越 — Tab 1: 出撃
 * - While fighting / looping: shows REAL-TIME live battle status view (locks moving to another stage until done/retreat!)
 * - Normal 6 Areas (recommended power!), 8 Events (horizontal edge-bleed booklet shelf carousel -> cover detail!),
 *   Arena (online-style matchmaking search -> skeleton radar -> VS card, 100% solo!),
 *   Towers I-III (100F, BOSS unified, zero flicker), 6 Raids, 3 Total Assaults (4x3 relay teams!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var W = IKAI.DATA_WORLD;
  var F = IKAI.FORMULAS;

  var subTab = 'normal';
  var selArea = 0;
  var selTower = 'tower_1';
  var openEventId = null;     // null = booklet shelf carousel; ev.id = opened event detail cover!
  var shelfFocusIdx = 0;
  var arenaSearching = false;
  var arenaTimer = 0;

  var SUBS = [
    { id: 'normal',  label: '通常' },
    { id: 'event',   label: 'イベント' },
    { id: 'arena',   label: '闘技場' },
    { id: 'tower',   label: '塔' },
    { id: 'raid',    label: 'レイド' },
    { id: 'assault', label: '総力戦' }
  ];

  function recBadge(myPow, recPow) {
    var m = F.powerCompareMeta(myPow, recPow);
    return U.h('span', { cls: 'tag-chip num-mono ' + m.cls, text: '推奨 ' + U.fmtNum(recPow) + '（' + m.label + '）' });
  }

  function clearArenaTimer() {
    if (arenaTimer) {
      root.clearTimeout(arenaTimer);
      arenaTimer = 0;
    }
    arenaSearching = false;
  }

  function startArenaSearch(container) {
    clearArenaTimer();
    arenaSearching = true;
    IKAI.AUDIO.play('matchPing');
    render(container);
    var elapsedMs = 950 + Math.floor(Math.random() * 450);
    arenaTimer = root.setTimeout(function () {
      arenaTimer = 0;
      arenaSearching = false;
      IKAI.STATE.rerollArenaMatch();
      IKAI.AUDIO.play('matchFound');
      if (container.isConnected && IKAI.SHELL.getActiveTab() === 'sortie' && !IKAI.ENGINE.isBattleLocked()) {
        render(container);
      }
    }, elapsedMs);
  }

  function openArenaDetailSheet(match) {
    var defs = match.members.map(function (m) { return IKAI.DATA_HEROES.MAP[m.id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    IKAI.SHELL.openSheet('対戦相手詳細：' + match.title, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { cls: 'txt-gold', text: match.emblem + ' ・ ' + match.callSign }),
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
        var cs = F.calcHeroStats(null, mm.id, i, syns, { stars: mm.stars, equip: {}, tree: [] });
        var sc = match.scale;
        box.appendChild(U.h('div', { cls: 'info-plate' }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
            U.makeUnitThumb('hero', d.id),
            U.h('div', { style: { flex: '1 1 auto' } }, [
              U.h('div', { cls: 'card-title-row' }, [
                U.h('span', { cls: 'card-name', text: d.name }),
                U.starsEl(mm.stars),
                U.h('span', { cls: 'tag-chip tag-chip--el el-' + d.el }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
                U.h('span', { cls: 'tag-chip' }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
                U.h('span', { cls: 'tag-chip' }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name])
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
          U.h('div', { style: { marginTop: '4px', fontSize: '10.5px' } },
            d.skills.map(function (sk, si) {
              return U.h('div', { cls: 'txt-sub', text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + '：' + sk.name + '（' + (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' / 待機' + sk.ct + '） ' + sk.desc });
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

  function renderNormal(box, st, myPow) {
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
    var bossCleared = Boolean(st.progress.clearedStages[area.id + '_5']);
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'txt-gold', text: '第' + area.num + '章 ' + area.name }),
        U.starsEl(area.stars)
      ]),
      U.h('div', { cls: 'card-meta', style: { marginTop: '3px' } }, [
        U.h('span', { text: '獲得装備：' + setDef.name + '系列（☆）' }),
        U.h('span', { cls: bossCleared ? 'txt-ok' : 'txt-gold', text: 'BOSS初回加入：' + rewardH.name + (bossCleared ? '（済）' : '') })
      ])
    ]));

    area.stages.forEach(function (stage) {
      var unlocked = IKAI.STATE.isStageUnlocked(stage);
      var cleared = Boolean(st.progress.clearedStages[stage.id]);
      var recPow = F.calcStageRecPower(stage);
      var bossDef = stage.isBossStage ? IKAI.DATA_BOSSES.MAP[stage.bossId] : null;
      var foeLead = bossDef || IKAI.DATA_ENEMIES.MAP[stage.waves[2].foes[0]];
      box.appendChild(U.h('div', {
        cls: 'card-item' + (stage.isBossStage ? ' is-boss' : '') + (!unlocked ? ' is-locked-unit' : '')
      }, [
        stage.isBossStage
          ? U.makeUnitThumb('boss', stage.bossId, 'unit-thumb--boss')
          : U.makeUnitThumb('enemy', stage.waves[2].foes[0]),
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            foeLead ? U.elIcoEl(foeLead.el, true) : null,
            U.h('span', { cls: 'card-name', text: stage.shortName }),
            stage.isBossStage ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS 4W' }) : U.h('span', { cls: 'tag-chip', text: '3W' }),
            U.starsEl(stage.stars),
            cleared ? U.h('span', { cls: 'tag-chip txt-ok', text: '制覇' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            recBadge(myPow, recPow),
            U.h('span', { cls: 'num-mono', text: '金貨 ' + U.fmtNum(stage.gold) }),
            U.h('span', { cls: 'txt-ok num-mono', text: 'メダル +' + stage.medalAuto })
          ]),
          bossDef ? U.h('div', { cls: 'txt-warn', style: { fontSize: '10.5px' }, text: 'BOSS：' + bossDef.name }) : null
        ]),
        U.h('button', {
          type: 'button',
          cls: (stage.isBossStage ? 'btn-pri' : 'btn-sec') + ' btn-sm',
          disabled: !unlocked,
          text: unlocked ? '出撃' : '未解放',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(stage); }
        })
      ]));
    });
  }

  // Horizontal Edge-Bleed Booklet Shelf Carousel -> Tap to open individual Event Cover & 3 Stages!
  function renderEvents(box, st, myPow, container) {
    if (openEventId && W.EVENT_MAP[openEventId]) {
      var ev = W.EVENT_MAP[openEventId];
      var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
      var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
      var sDef = IKAI.DATA_EQUIP.SET_MAP[ev.setId];
      var bal = st.currencies[ev.curId] || 0;
      var ownedH = Boolean(st.heroes[ev.heroId]);

      box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '6px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs', text: '◀ イベント棚へ戻る',
          onClick: function () { IKAI.AUDIO.play('tap'); openEventId = null; render(container); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-xs',
          onClick: function () { IKAI.AUDIO.play('tab'); if (IKAI.SHOP_UI) IKAI.SHOP_UI.openEventShop(ev.id); }
        }, [U.curIcoEl(ev.curId, true), ev.curName + ' 交換'])
      ]));

      box.appendChild(U.h('div', {
        cls: 'ev-cover-hero',
        style: { background: ev.coverBg, borderColor: ev.accent }
      }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'row-wrap', style: { gap: '4px', marginBottom: '2px' } }, [
              U.h('span', { cls: 'tag-chip', style: { borderColor: ev.accent, color: '#fff8eb' }, text: ev.kind }),
              U.starsEl(ev.stars)
            ]),
            U.h('strong', { style: { fontSize: '15px', color: '#fff9ec' }, text: ev.name }),
            U.h('div', { style: { fontSize: '11px', color: '#e6e8f2', marginTop: '2px' }, text: ev.tagline })
          ])
        ]),
        U.h('div', { cls: 'row-between', style: { marginTop: '8px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: '11px' } }, [
          U.h('span', { cls: 'row-wrap', style: { gap: '4px' } }, [
            U.curIcoEl(ev.curId, true),
            ev.curName + '：',
            U.h('strong', { cls: 'num-mono txt-gold', text: U.fmtNum(bal) })
          ]),
          U.h('span', { cls: ownedH ? 'txt-ok' : 'txt-gold', text: '仲間：' + hDef.name + (ownedH ? '（加入済）' : '') })
        ]),
        U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '2px' }, text: '獲得装備：' + sDef.name + '系列 ／ BOSS：' + bDef.name })
      ]));

      ev.stages.forEach(function (stage, ti) {
        var cleared = Boolean(st.progress.clearedStages[stage.id]);
        var recPow = F.calcStageRecPower(stage);
        var tierLbl = ['初級（3WAVE）', '上級（3WAVE）', 'BOSS戦（4WAVE）'][ti];
        box.appendChild(U.h('div', { cls: 'card-item' + (stage.isBossStage ? ' is-boss' : '') }, [
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.elIcoEl(bDef.el, true),
              U.h('span', { cls: 'card-name', text: tierLbl }),
              U.starsEl(stage.stars),
              stage.isBossStage ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null,
              cleared ? U.h('span', { cls: 'tag-chip txt-ok', text: '制覇' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              recBadge(myPow, recPow),
              U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '2px' } }, [U.curIcoEl(ev.curId, true), '+' + stage.eventCur]),
              U.h('span', { cls: 'num-mono', text: '金貨 ' + U.fmtNum(stage.gold) }),
              U.h('span', { cls: 'txt-ok num-mono', text: 'メダル +' + stage.medalAuto })
            ])
          ]),
          U.h('button', {
            type: 'button', cls: (stage.isBossStage ? 'btn-pri' : 'btn-sec') + ' btn-sm', text: '出撃',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(stage); }
          })
        ]));
      });
      return;
    }

    // Booklet Shelf Carousel View (8 separate booklets, edge-bleed right peek, zero clutter!)
    box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
      U.h('strong', { cls: 'txt-gold', style: { fontSize: '12px' }, text: '異界の記録棚（全8章）' }),
      U.h('span', { cls: 'txt-dim', style: { fontSize: '10.5px' }, text: '横に流して表紙を開く ◀ ▶' })
    ]));

    var shelf = U.h('div', { cls: 'ev-shelf' });
    var dots = [];
    var dotBar = U.h('div', { cls: 'ev-book-dots' });

    W.EVENTS.forEach(function (ev, idx) {
      var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
      var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
      var bal = st.currencies[ev.curId] || 0;
      var clrCnt = ev.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;
      var ownedH = Boolean(st.heroes[ev.heroId]);
      var card = U.h('button', {
        type: 'button',
        cls: 'ev-book',
        style: { background: ev.coverBg, borderColor: ev.accent },
        onClick: function () {
          IKAI.AUDIO.play('tap');
          shelfFocusIdx = idx;
          openEventId = ev.id;
          render(container);
        }
      }, [
        U.h('span', { cls: 'ev-book-spine', style: { background: ev.accent } }),
        U.h('div', { style: { width: '100%' } }, [
          U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
            U.h('span', { cls: 'tag-chip', style: { borderColor: ev.accent, color: '#fff8e8' }, text: ev.kind }),
            U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt === 3 ? 'txt-ok' : ''), text: clrCnt + '/3 制覇' })
          ]),
          U.h('div', { style: { fontWeight: '800', fontSize: '13.5px', color: '#fffaf0', lineHeight: '1.25', marginBottom: '2px' }, text: ev.name }),
          U.h('div', { style: { fontSize: '10px', color: '#dce2f0', lineHeight: '1.3' }, text: ev.tagline })
        ]),
        U.h('div', { cls: 'row-between', style: { width: '100%', margin: '8px 0 6px', alignItems: 'flex-end' } }, [
          U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' } }, [
            U.makeUnitThumb('hero', ev.heroId, 'unit-thumb--xs'),
            U.h('span', { style: { fontSize: '9.5px', color: ownedH ? '#7ef2ab' : '#ffe082', fontWeight: '700' }, text: hDef.name + (ownedH ? '済' : '') })
          ])
        ]),
        U.h('div', { cls: 'row-between', style: { width: '100%', paddingTop: '5px', borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: '10.5px' } }, [
          U.h('span', { cls: 'row-wrap num-mono', style: { gap: '3px', color: '#fff2cc' } }, [
            U.curIcoEl(ev.curId, true),
            ev.curName + ' ' + U.fmtNum(bal)
          ]),
          U.elIcoEl(bDef.el, true)
        ])
      ]);
      shelf.appendChild(card);

      var dt = U.h('span', { cls: 'ev-dot' + (idx === shelfFocusIdx ? ' is-on' : '') });
      dots.push(dt);
      dotBar.appendChild(dt);
    });

    shelf.addEventListener('scroll', function () {
      var idx = Math.max(0, Math.min(W.EVENTS.length - 1, Math.round(shelf.scrollLeft / 208)));
      shelfFocusIdx = idx;
      for (var d = 0; d < dots.length; d++) dots[d].classList.toggle('is-on', d === idx);
    }, { passive: true });
    if (shelfFocusIdx > 0) {
      root.requestAnimationFrame(function () { shelf.scrollLeft = shelfFocusIdx * 208; });
    }

    box.appendChild(shelf);
    box.appendChild(dotBar);

    // Symmetrical 4x2 quick-jump index grid (zero orphan pills!)
    var qRow = U.h('div', { cls: 'ev-jump-grid' });
    W.EVENTS.forEach(function (ev, idx) {
      qRow.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pill btn-xs',
        style: { borderColor: ev.accent },
        onClick: function () { IKAI.AUDIO.play('tap'); shelfFocusIdx = idx; openEventId = ev.id; render(container); }
      }, [U.curIcoEl(ev.curId, true), ev.shortTitle]));
    });
    box.appendChild(qRow);
  }

  // Online-style solo matchmaking Arena (Search button -> Radar + Skeleton -> VS Card!)
  function renderArena(box, st, myPow, container) {
    box.appendChild(U.h('div', { cls: 'row-between info-plate info-plate--brass', style: { padding: '6px 9px' } }, [
      U.h('span', { cls: 'row-wrap', style: { gap: '5px', fontWeight: '700', color: 'var(--text-gold)' } }, [
        U.curIcoEl('arena', false),
        '異界闘技場'
      ]),
      U.h('span', { cls: 'num-mono', text: '闘技の勲章：' + U.fmtNum(st.currencies.arena) + ' / 勝利 ' + U.fmtNum(st.stats.arenaWins) })
    ]));

    if (arenaSearching) {
      box.appendChild(U.h('div', { cls: 'arena-lobby' }, [
        U.h('div', { cls: 'arena-radar' }, [
          U.h('div', { cls: 'arena-radar-ring' }),
          U.h('div', { cls: 'arena-radar-sweep' }),
          U.icoEl(7, 2, false)
        ]),
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '13.5px' }, text: '対戦相手を探しています' }),
        U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '11px' }, text: '自軍戦力 ' + U.fmtNum(myPow) + ' に釣り合う好敵手を照合中' }),
        U.h('div', { cls: 'arena-skel-row' }, [
          U.h('div', { cls: 'arena-skel-slot' }),
          U.h('div', { cls: 'arena-skel-slot' }),
          U.h('div', { cls: 'arena-skel-slot' }),
          U.h('div', { cls: 'arena-skel-slot' })
        ])
      ]));
      return;
    }

    var match = IKAI.STATE.peekArenaMatch();
    if (!match) {
      box.appendChild(U.h('div', { cls: 'arena-lobby' }, [
        U.h('div', { cls: 'arena-radar' }, [
          U.h('div', { cls: 'arena-radar-ring' }),
          U.icoEl(7, 2, false)
        ]),
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '14px' }, text: '異界の好敵手と腕試し' }),
        U.h('div', { cls: 'txt-sub', style: { fontSize: '11.5px', maxWidth: '280px' }, text: '現在の部隊戦力（' + U.fmtNum(myPow) + '）に応じた挑戦者部隊を探し出します。戦う前に相手の編成と技を確認できます。' }),
        U.h('button', {
          type: 'button', cls: 'btn-pri', style: { width: '100%', maxWidth: '230px', minHeight: '38px', fontSize: '13px', marginTop: '4px' },
          text: '対戦相手を探す',
          onClick: function () { startArenaSearch(container); }
        })
      ]));
      return;
    }

    // Matched VS Card!
    var ratio = myPow / Math.max(1, myPow + match.power);
    var myPct = Math.max(18, Math.min(82, Math.round(ratio * 100)));
    var cmp = F.powerCompareMeta(myPow, match.power);
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '9px' } }, [
      U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } }, [
        U.h('span', { cls: 'tag-chip txt-ok', text: '好敵手を発見' }),
        U.h('span', { cls: 'tag-chip', text: match.emblem + ' ・ ' + match.callSign })
      ]),
      U.h('div', { cls: 'row-between', style: { marginBottom: '6px' } }, [
        U.h('strong', { style: { fontSize: '14.5px', color: '#fff8e0' }, text: match.title }),
        U.h('span', { cls: 'tag-chip num-mono ' + cmp.cls, text: '推奨 ' + U.fmtNum(match.power) + '（' + cmp.label + '）' })
      ]),
      // Power comparison bar (Ally vs Rival)
      U.h('div', { cls: 'row-between num-mono', style: { fontSize: '10.5px' } }, [
        U.h('span', { cls: 'txt-ok', text: '自軍 ' + U.fmtNum(myPow) }),
        U.h('span', { cls: 'arena-vs-badge', text: 'VS' }),
        U.h('span', { cls: 'txt-bad', text: '相手 ' + U.fmtNum(match.power) })
      ]),
      U.h('div', { cls: 'arena-pow-compare' }, [
        U.h('div', { style: { width: myPct + '%', background: 'linear-gradient(90deg, #2fb06b, #56d99a)' } }),
        U.h('div', { style: { width: (100 - myPct) + '%', background: 'linear-gradient(90deg, #e05348, #9e262e)' } })
      ]),
      // Rival 4 members
      U.h('div', { cls: 'party-slot-grid', style: { marginTop: '7px' } },
        match.members.map(function (mm) {
          var d = IKAI.DATA_HEROES.MAP[mm.id];
          return U.h('div', { cls: 'party-slot', style: { borderColor: '#8c444c' } }, [
            U.makeUnitThumb('hero', d.id, 'unit-thumb--xs'),
            U.h('div', { cls: 'row-wrap', style: { gap: '2px', justifyContent: 'center' } }, [
              U.elIcoEl(d.el, true),
              U.h('span', { cls: 'party-slot-name', text: d.name })
            ]),
            U.starsEl(mm.stars)
          ]);
        })
      ),
      U.h('div', { cls: 'row-between', style: { fontSize: '11px', margin: '4px 0 8px' } }, [
        U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '4px' } }, [
          '勝利報酬：', U.curIcoEl('arena', true), '+' + match.arenaCur, ' / 金貨 +' + U.fmtNum(match.gold)
        ])
      ]),
      U.h('div', { cls: 'row-wrap', style: { gap: '5px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '別の相手を探す',
          onClick: function () { startArenaSearch(container); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '相手詳細',
          onClick: function () { IKAI.AUDIO.play('tap'); openArenaDetailSheet(match); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', style: { flex: '1 1 90px' }, text: '挑戦する',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startArena(match); }
        })
      ])
    ]));
  }

  function renderTower(box, st, myPow) {
    var tRow = U.h('div', { cls: 'row-between', style: { marginBottom: '6px' } });
    var pills = U.h('div', { cls: 'row-wrap' });
    W.TOWERS.forEach(function (tw) {
      pills.appendChild(U.h('button', {
        type: 'button',
        cls: 'btn-pill' + (selTower === tw.id ? ' is-gold' : ''),
        text: tw.name,
        onClick: function () { IKAI.AUDIO.play('tap'); selTower = tw.id; IKAI.SHELL.renderActiveTab(); }
      }));
    });
    tRow.appendChild(pills);
    tRow.appendChild(U.h('button', {
      type: 'button',
      cls: 'btn-pill' + (st.settings.towerAutoClimb ? ' is-on' : ''),
      onClick: function () {
        IKAI.AUDIO.play('tap');
        st.settings.towerAutoClimb = !st.settings.towerAutoClimb;
        IKAI.STATE.save();
        IKAI.SHELL.renderActiveTab();
      }
    }, [U.h('span', { cls: 'toggle-ico' + (st.settings.towerAutoClimb ? ' is-on' : '') }), '自動登頂']));
    box.appendChild(tRow);

    var twDef = W.TOWERS.filter(function (x) { return x.id === selTower; })[0];
    var cleared = st.progress.towers[selTower] || 0;
    var nextFloor = Math.min(100, cleared + 1);
    var nextSt = W.buildTowerStage(selTower, nextFloor);
    var nextRec = F.calcStageRecPower(nextSt);
    var bossDef = IKAI.DATA_BOSSES.MAP[twDef.bossId];

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
        U.makeUnitThumb('boss', twDef.bossId, 'unit-thumb--boss'),
        U.h('div', { style: { flex: '1 1 160px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: 'txt-gold', text: twDef.name + '（' + cleared + ' / 100F）' }),
            U.h('span', { cls: 'row-wrap num-mono', style: { gap: '2px', fontSize: '11px' } }, [U.curIcoEl('tower', true), U.fmtNum(st.currencies.tower)])
          ]),
          U.h('div', { cls: 'meter-bar', style: { margin: '4px 0' } },
            U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: cleared + '%' } })
          ),
          U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px' }, text: '50F・100F BOSS：' + bossDef.name })
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '6px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
          recBadge(myPow, nextRec),
          U.h('span', { cls: 'txt-ok num-mono', style: { fontSize: '10.5px' }, text: '初回 証+' + nextSt.firstTowerCur + (nextSt.firstCore ? ' 星核+' + nextSt.firstCore : '') })
        ]),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', text: nextFloor + 'F へ挑戦',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(nextSt); }
        })
      ])
    ]));

    var showFrom = Math.max(1, nextFloor - 8);
    var showTo = Math.min(100, Math.max(nextFloor + 12, 20));
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '階層一覧（' + showFrom + 'F〜' + showTo + 'F）' }));
    var floors = [];
    for (var fl = showTo; fl >= showFrom; fl--) floors.push(fl);
    [50, 100].forEach(function (mf) { if (floors.indexOf(mf) < 0) floors.unshift(mf); });
    floors.sort(function (a, b) { return b - a; });

    floors.forEach(function (f) {
      var fst = W.buildTowerStage(selTower, f);
      var isClr = f <= cleared;
      var canGo = f <= cleared + 1;
      var isMaj = (f === 50 || f === 100);
      var isBossF = fst.isBossStage;
      var fRec = F.calcStageRecPower(fst);
      box.appendChild(U.h('div', { cls: 'card-item' + (isBossF ? ' is-boss' : '') + (!canGo ? ' is-locked-unit' : '') }, [
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            U.h('strong', { cls: 'num-mono', text: f + 'F' }),
            isBossF ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: isMaj ? ('BOSS ' + bossDef.shortName) : 'BOSS' }) : null,
            U.starsEl(fst.stars),
            isClr ? U.h('span', { cls: 'tag-chip txt-ok', text: '済' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            recBadge(myPow, fRec),
            U.h('span', { text: isClr ? ('再戦：金貨 ' + U.fmtNum(fst.gold)) : ('初回：証+' + fst.firstTowerCur + ' / 金貨+' + U.fmtNum(fst.firstGold) + (fst.firstCore ? ' / 星核+' + fst.firstCore : '')) })
          ])
        ]),
        U.h('button', {
          type: 'button', cls: (isClr ? 'btn-sec' : 'btn-pri') + ' btn-sm', disabled: !canGo,
          text: !canGo ? '未解放' : (isClr ? '再戦' : '挑戦'),
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(fst); }
        })
      ]));
    });
  }

  function renderRaids(box, st, myPow) {
    box.appendChild(U.h('div', { cls: 'row-between info-plate info-plate--brass', style: { padding: '6px 9px' } }, [
      U.h('span', { text: '6属性レイド（3段階の気迫変化）' }),
      U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '3px' } }, [U.curIcoEl('raid', true), '討伐の印：' + U.fmtNum(st.currencies.raid)])
    ]));
    W.RAIDS.forEach(function (rd) {
      var elInfo = C.EL_MAP[rd.el];
      var sDef = IKAI.DATA_EQUIP.SET_MAP[rd.setId];
      var tierBtns = U.h('div', { cls: 'grid-3', style: { marginTop: '6px' } });
      W.RAID_TIERS.forEach(function (td) {
        var rst = W.buildRaidStage(rd.id, td.tier);
        var rRec = F.calcStageRecPower(rst);
        var cmp = F.powerCompareMeta(myPow, rRec);
        tierBtns.appendChild(U.h('button', {
          type: 'button',
          cls: (td.tier === 3 ? 'btn-pri' : 'btn-sec') + ' btn-xs',
          style: { flexDirection: 'column', gap: '1px', padding: '4px 3px', minHeight: '42px' },
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(rst); }
        }, [
          U.h('span', { text: td.label + ' 印+' + td.cur }),
          U.h('span', { cls: 'num-mono ' + cmp.cls, style: { fontSize: '9.5px' }, text: '推奨' + U.fmtNum(rRec) })
        ]));
      });
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss', style: { padding: '7px 9px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
          U.makeUnitThumb('boss', rd.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }),
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + rd.el }, [U.elIcoEl(rd.el, true), elInfo.name]),
              U.h('strong', { text: rd.name })
            ]),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { text: '装備：' + sDef.name + '系列' }),
              U.h('span', { cls: 'txt-ok', text: '自動周回で異界メダル' })
            ])
          ])
        ]),
        tierBtns
      ]));
    });
  }

  function renderAssault(box, st) {
    var validTeams = IKAI.STATE.getValidAssaultTeams();
    var totalPow = F.calcAssaultTotalPower(st);
    var totalMembers = validTeams.reduce(function (s, t) { return s + t.ids.length; }, 0);

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '7px 9px' } }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('strong', { cls: 'txt-gold', text: '総力戦（4人×3部隊リレー）' }),
        U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '3px' } }, [U.curIcoEl('assault', true), U.fmtNum(st.currencies.assault)])
      ]),
      U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', margin: '3px 0 6px' }, text: '前の部隊が倒れると次部隊が自動出撃（重複不可・最大12人）。現在 ' + validTeams.length + '部隊 ' + totalMembers + '人 ／ 合計戦力 ' + U.fmtNum(totalPow) }),
      U.h('div', { cls: 'grid-3', style: { marginBottom: '6px' } },
        [0, 1, 2].map(function (ti) {
          var row = (st.assaultTeams && st.assaultTeams[ti]) || [];
          var ids = row.filter(Boolean);
          var tp = F.calcTeamPower(st, ids);
          return U.h('div', { cls: 'info-plate', style: { padding: '4px', marginBottom: '0', textAlign: 'center' } }, [
            U.h('div', { style: { fontSize: '10px', fontWeight: '700', color: ids.length ? 'var(--text-gold)' : 'var(--text-dim)' }, text: '第' + (ti + 1) + '部隊(' + ids.length + ')' }),
            U.h('div', { cls: 'row-wrap', style: { justifyContent: 'center', gap: '2px', margin: '2px 0' } },
              ids.length ? ids.map(function (id) { return U.makeUnitThumb('hero', id, 'unit-thumb--xxs'); })
                         : [U.h('span', { cls: 'txt-dim', style: { fontSize: '9.5px', lineHeight: '26px' }, text: '未編成' })]
            ),
            U.h('div', { cls: 'num-mono txt-dim', style: { fontSize: '9.5px' }, text: ids.length ? U.fmtNum(tp) : '—' })
          ]);
        })
      ),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', style: { width: '100%' }, text: '3部隊（4×3）を編成する ▶',
        onClick: function () { IKAI.AUDIO.play('tab'); if (IKAI.CHARA_UI) IKAI.CHARA_UI.openAssault(); }
      })
    ]));

    W.ASSAULTS.forEach(function (as) {
      var best = st.progress.assaultBest[as.id] || 0;
      var claimed = st.progress.assaultClaimed[as.id] || [];
      var bDef = IKAI.DATA_BOSSES.MAP[as.bossId];
      var ast = W.buildAssaultStage(as.id);
      var recP = F.calcStageRecPower(ast);
      var cmp = F.powerCompareMeta(totalPow, recP);
      var msRow = U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '5px' } });
      as.milestones.forEach(function (ms, mi) {
        var done = claimed.indexOf(mi) >= 0;
        msRow.appendChild(U.h('span', {
          cls: 'tag-chip num-mono ' + (done ? 'txt-ok' : 'txt-dim'),
          text: (done ? '✓' : '') + (ms.score / 1000) + 'k(章' + ms.cur + (ms.core ? '・核' + ms.core : '') + ')'
        }));
      });
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss', style: { padding: '7px 9px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
          U.makeUnitThumb('boss', as.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { flex: '1 1 160px' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }),
              U.elIcoEl(bDef.el, true),
              U.h('strong', { text: as.name }),
              U.h('span', { cls: 'tag-chip txt-gold', text: as.rec })
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '2px' }, text: as.tip }),
            U.h('div', { cls: 'card-meta', style: { marginTop: '3px' } }, [
              U.h('span', { cls: 'tag-chip num-mono ' + cmp.cls, text: '目安合計 ' + U.fmtNum(recP) }),
              U.h('span', { cls: 'num-mono txt-gold', text: '最高得点：' + U.fmtNum(best) })
            ])
          ])
        ]),
        msRow,
        U.h('div', { style: { marginTop: '6px', textAlign: 'right' } },
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm',
            disabled: validTeams.length === 0,
            text: validTeams.length ? (validTeams.length + '部隊で挑戦') : '1人以上編成してください',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(ast); }
          })
        )
      ]));
    });
  }

  function render(container) {
    // STRICT RULE: While fighting or looping, replace stage selector with REAL-TIME live battle status view!
    if (IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked()) {
      clearArenaTimer();
      IKAI.BATTLE_BAR.mountLiveView(container);
      return;
    }

    if (IKAI.BATTLE_BAR && IKAI.BATTLE_BAR.stopLiveLoop) IKAI.BATTLE_BAR.stopLiveLoop();
    var st = IKAI.STATE.get();
    var myPow = F.calcPartyPower(st);
    U.clearEl(container);

    var bar = U.h('div', { cls: 'sub-tab-bar' });
    SUBS.forEach(function (sb) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === sb.id ? ' is-active' : ''),
        text: sb.label,
        onClick: function () {
          IKAI.AUDIO.play('tab');
          clearArenaTimer();
          if (sb.id !== 'event') openEventId = null;
          subTab = sb.id;
          render(container);
        }
      }));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('sortie_' + subTab + (subTab === 'event' && openEventId ? '_' + openEventId : ''));
    var box = sv.body;
    if (subTab === 'normal') renderNormal(box, st, myPow);
    else if (subTab === 'event') renderEvents(box, st, myPow, container);
    else if (subTab === 'arena') renderArena(box, st, myPow, container);
    else if (subTab === 'tower') renderTower(box, st, myPow);
    else if (subTab === 'raid') renderRaids(box, st, myPow);
    else if (subTab === 'assault') renderAssault(box, st);

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('sortie', render);
})(window);
