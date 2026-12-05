/* 異界超越 — Tab 1: 出撃
 * - While fighting / looping: mounts REAL-TIME zero-scroll battle console (IKAI.BATTLE_BAR.mountLiveView)
 * - Standalone shop abolished: each mode header embeds its own Exchange sheet button (IKAI.SHOP_UI.open)
 * - Events: stacked infinite-loop booklet shelf (NO bottom jump grid!) -> 10-tier stages (Ⅰ〜Ⅹ)
 * - Raids: finite Lv.1..Lv.10 selectable (replayable, NO first-clear bonus, rewards scale with Lv)
 * - STRICT: ZERO lore, ZERO innerHTML, ZERO ellipsis, ZERO digit-stars, ZERO meta text! */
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
  var selRaidLv = {};         // { [raidId]: 1..10 }
  var openEventId = null;     // null = stacked infinite-loop shelf; ev.id = 10-tier detail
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

  function makeExchangeBtn(mode, label, curId, evId) {
    return U.h('button', {
      type: 'button',
      cls: 'btn-pri btn-xs',
      onClick: function () {
        IKAI.AUDIO.play('tab');
        if (IKAI.SHOP_UI) IKAI.SHOP_UI.open(mode, evId);
      }
    }, [curId ? U.curIcoEl(curId, true) : null, label || '交換']);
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
    var elapsedMs = 900 + Math.floor(Math.random() * 400);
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
    IKAI.SHELL.openSheet('相手部隊：' + match.title, function (box) {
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
            U.h('div', { style: { flex: '1 1 auto', minWidth: '0' } }, [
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
          U.h('div', { style: { marginTop: '4px', fontSize: '10px' } },
            d.skills.map(function (sk, si) {
              return U.h('div', { cls: 'txt-sub', text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + '：' + sk.name + '（' + (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' / 待機' + sk.ct + '）' });
            })
          )
        ]));
      }
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%' }, text: '挑戦する',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          IKAI.SHELL.closeSheet();
          IKAI.ENGINE.startArena(match);
        }
      }));
    }, 'sheet_arena_detail');
  }

  function renderNormal(box, st, myPow) {
    var aRow = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px' } });
    for (var i = 0; i < W.NORMAL_AREAS.length; i++) {
      (function (idx, ar) {
        var unlocked = IKAI.STATE.isStageUnlocked(ar.stages[0]);
        aRow.appendChild(U.h('button', {
          type: 'button',
          cls: 'btn-pill btn-xs' + (selArea === idx ? ' is-gold' : ''),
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
        U.h('div', { cls: 'row-wrap', style: { gap: '5px' } }, [
          U.h('strong', { cls: 'txt-gold', text: '第' + area.num + '章 ' + area.name }),
          U.starsEl(area.stars)
        ]),
        makeExchangeBtn('medal', 'メダル交換', 'medal')
      ]),
      U.h('div', { cls: 'card-meta', style: { marginTop: '3px' } }, [
        U.h('span', { text: '装備：' + setDef.name + '系列' }),
        U.h('span', { cls: bossCleared ? 'txt-ok' : 'txt-gold', text: '初回加入：' + rewardH.name + (bossCleared ? '（済）' : '') })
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
            stage.isBossStage ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null,
            U.starsEl(stage.stars),
            cleared ? U.h('span', { cls: 'tag-chip txt-ok', text: '制覇' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            recBadge(myPow, recPow),
            U.h('span', { cls: 'num-mono', text: '金貨 ' + U.fmtNum(stage.gold) }),
            U.h('span', { cls: 'txt-ok num-mono', text: 'メダル +' + stage.medalAuto })
          ]),
          bossDef ? U.h('div', { cls: 'txt-warn', style: { fontSize: '10px' }, text: 'BOSS：' + bossDef.name }) : null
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

  // Stacked Infinite-Loop Booklet Shelf (zero vertical scroll, NO bottom jump grid!)
  function renderEventShelf(container, st) {
    var len = W.EVENTS.length;
    shelfFocusIdx = ((shelfFocusIdx % len) + len) % len;
    var wrap = U.h('div', { cls: 'ev-deck-wrap' });

    var curEv = W.EVENTS[shelfFocusIdx];
    var hdTitle = U.h('strong', { cls: 'txt-gold', style: { fontSize: '12px' }, text: '異界の記録棚（' + (shelfFocusIdx + 1) + ' / ' + len + '）' });
    var exBtnHolder = U.h('div', {});
    function syncHeaderBtn() {
      var ev = W.EVENTS[shelfFocusIdx];
      hdTitle.textContent = '異界の記録棚（' + (shelfFocusIdx + 1) + ' / ' + len + '）';
      U.clearEl(exBtnHolder);
      exBtnHolder.appendChild(makeExchangeBtn('event', ev.curName + '交換', ev.curId, ev.id));
    }
    syncHeaderBtn();

    wrap.appendChild(U.h('div', { cls: 'row-between', style: { width: '100%', flex: '0 0 auto' } }, [
      hdTitle,
      exBtnHolder
    ]));

    var stage = U.h('div', { cls: 'ev-deck-stage' });
    var dots = [];
    var dotBar = U.h('div', { cls: 'ev-book-dots' });
    var dragStartX = 0;
    var dragDeltaX = 0;
    var dragging = false;
    var suppressClick = false;

    function stepShelf(delta) {
      shelfFocusIdx = ((shelfFocusIdx + delta) % len + len) % len;
      IKAI.AUDIO.play('tap');
      rebuildDeck();
    }

    // Offsets rendered back-to-front so center card stacks cleanly on top
    var DRAW_ORDER = [-2, 2, -1, 1, 0];
    var OFF_STYLE = {
      '0':  { x: 0,    y: 0,  sc: 1.00, rot: 0,    op: 1.00, z: 5 },
      '-1': { x: -64,  y: 7,  sc: 0.89, rot: -4.0, op: 0.88, z: 3 },
      '1':  { x: 64,   y: 7,  sc: 0.89, rot: 4.0,  op: 0.88, z: 3 },
      '-2': { x: -112, y: 16, sc: 0.78, rot: -7.5, op: 0.56, z: 1 },
      '2':  { x: 112,  y: 16, sc: 0.78, rot: 7.5,  op: 0.56, z: 1 }
    };

    function rebuildDeck() {
      U.clearEl(stage);
      syncHeaderBtn();
      for (var d = 0; d < dots.length; d++) dots[d].classList.toggle('is-on', d === shelfFocusIdx);

      DRAW_ORDER.forEach(function (off) {
        var idx = ((shelfFocusIdx + off) % len + len) % len;
        var ev = W.EVENTS[idx];
        var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
        var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
        var bal = st.currencies[ev.curId] || 0;
        var clrCnt = ev.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;
        var ownedH = Boolean(st.heroes[ev.heroId]);
        var sp = OFF_STYLE[String(off)];

        var card = U.h('button', {
          type: 'button',
          cls: 'ev-deck-card' + (off !== 0 ? ' is-side' : ''),
          style: {
            background: ev.coverBg,
            zIndex: String(sp.z),
            opacity: String(sp.op),
            transform: 'translateX(' + sp.x + 'px) translateY(' + sp.y + 'px) scale(' + sp.sc + ') rotate(' + sp.rot + 'deg)'
          },
          onClick: function () {
            if (suppressClick) { suppressClick = false; return; }
            if (off !== 0) {
              stepShelf(off > 0 ? 1 : -1);
              return;
            }
            IKAI.AUDIO.play('tap');
            openEventId = ev.id;
            render(container);
          }
        }, [
          U.h('span', { cls: 'ev-deck-spine', style: { background: ev.accent } }),
          U.h('div', { style: { width: '100%' } }, [
            U.h('div', { cls: 'row-between', style: { marginBottom: '3px' } }, [
              U.h('span', { cls: 'tag-chip', style: { borderColor: ev.accent, color: '#fff8e8' }, text: ev.kind }),
              U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt >= ev.stages.length ? 'txt-ok' : ''), text: clrCnt + '/' + ev.stages.length })
            ]),
            U.h('div', { style: { fontWeight: '800', fontSize: '13.5px', color: '#fffaf0', lineHeight: '1.22' }, text: ev.name }),
            U.h('div', { style: { fontSize: '9.5px', color: '#dce2f0', lineHeight: '1.25', marginTop: '2px' }, text: ev.tagline })
          ]),
          U.h('div', { cls: 'row-between', style: { width: '100%', alignItems: 'flex-end', margin: '4px 0' } }, [
            U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss'),
            U.h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' } }, [
              U.makeUnitThumb('hero', ev.heroId, 'unit-thumb--xs'),
              U.h('span', { style: { fontSize: '9.5px', color: ownedH ? '#7ef2ab' : '#ffe082', fontWeight: '700' }, text: hDef.name + (ownedH ? '済' : '') })
            ])
          ]),
          U.h('div', { cls: 'row-between', style: { width: '100%', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.2)', fontSize: '10px' } }, [
            U.h('span', { cls: 'row-wrap num-mono', style: { gap: '3px', color: '#fff2cc' } }, [
              U.curIcoEl(ev.curId, true),
              ev.curName + ' ' + U.fmtNum(bal)
            ]),
            U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [
              U.elIcoEl(bDef.el, true),
              off === 0 ? U.h('span', { style: { fontSize: '9.5px', color: '#ffe58f', fontWeight: '800' }, text: '開く' }) : null
            ])
          ])
        ]);
        stage.appendChild(card);
      });
    }

    stage.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      dragging = true;
      dragStartX = e.clientX;
      dragDeltaX = 0;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      dragDeltaX = e.clientX - dragStartX;
    });
    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      if (Math.abs(dragDeltaX) >= 34) {
        suppressClick = true;
        stepShelf(dragDeltaX < 0 ? 1 : -1);
        root.setTimeout(function () { suppressClick = false; }, 120);
      }
      dragDeltaX = 0;
    }
    stage.addEventListener('pointerup', finishDrag);
    stage.addEventListener('pointercancel', finishDrag);

    for (var i = 0; i < len; i++) {
      (function (di) {
        var dt = U.h('button', {
          type: 'button',
          cls: 'ev-dot' + (di === shelfFocusIdx ? ' is-on' : ''),
          style: { border: '0', padding: '0', cursor: 'pointer' },
          'aria-label': W.EVENTS[di].name,
          onClick: function () {
            if (shelfFocusIdx === di) return;
            shelfFocusIdx = di;
            IKAI.AUDIO.play('tap');
            rebuildDeck();
          }
        });
        dots.push(dt);
        dotBar.appendChild(dt);
      })(i);
    }

    rebuildDeck();
    wrap.appendChild(stage);
    wrap.appendChild(U.h('div', { cls: 'ev-deck-ctrl' }, [
      U.h('button', { type: 'button', cls: 'btn-sec btn-xs', text: '◀ 前の章', onClick: function () { stepShelf(-1); } }),
      dotBar,
      U.h('button', { type: 'button', cls: 'btn-sec btn-xs', text: '次の章 ▶', onClick: function () { stepShelf(1); } })
    ]));
    container.appendChild(wrap);
    void curEv;
  }

  // Opened Event 10-Tier Stage Detail (Ⅰ〜Ⅹ)
  function renderEventDetail(box, st, myPow, container) {
    var ev = W.EVENT_MAP[openEventId];
    var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
    var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
    var sDef = IKAI.DATA_EQUIP.SET_MAP[ev.setId];
    var bal = st.currencies[ev.curId] || 0;
    var ownedH = Boolean(st.heroes[ev.heroId]);
    var clrCnt = ev.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;

    box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } }, [
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '◀ 記録棚へ',
        onClick: function () { IKAI.AUDIO.play('tap'); openEventId = null; render(container); }
      }),
      makeExchangeBtn('event', ev.curName + '交換', ev.curId, ev.id)
    ]));

    box.appendChild(U.h('div', {
      cls: 'ev-cover-hero',
      style: { background: ev.coverBg }
    }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
        U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss'),
        U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '4px', marginBottom: '2px' } }, [
            U.h('span', { cls: 'tag-chip', style: { borderColor: ev.accent, color: '#fff8eb' }, text: ev.kind }),
            U.starsEl(ev.stars),
            U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt >= ev.stages.length ? 'txt-ok' : ''), text: clrCnt + '/10 制覇' })
          ]),
          U.h('strong', { style: { fontSize: '14px', color: '#fff9ec' }, text: ev.name }),
          U.h('div', { style: { fontSize: '10px', color: '#dce2f0', marginTop: '1px' }, text: '装備：' + sDef.name + ' ／ BOSS：' + bDef.name })
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '5px', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: '10.5px' } }, [
        U.h('span', { cls: 'row-wrap num-mono', style: { gap: '3px' } }, [
          U.curIcoEl(ev.curId, true),
          ev.curName + ' ',
          U.h('strong', { cls: 'txt-gold', text: U.fmtNum(bal) })
        ]),
        U.h('span', { cls: ownedH ? 'txt-ok' : 'txt-gold', text: '仲間：' + hDef.name + (ownedH ? '（済）' : '') })
      ])
    ]));

    var grid = U.h('div', { cls: 'ev-tier-grid' });
    ev.stages.forEach(function (stage) {
      var unlocked = IKAI.STATE.isStageUnlocked(stage);
      var cleared = Boolean(st.progress.clearedStages[stage.id]);
      var recPow = F.calcStageRecPower(stage);
      var cmp = F.powerCompareMeta(myPow, recPow);
      var lbl = '段階 ' + (stage.tierLabel || stage.tier);
      grid.appendChild(U.h('button', {
        type: 'button',
        cls: 'ev-tier-btn' + (stage.isBossStage ? ' is-boss' : '') + (!unlocked ? ' is-locked' : ''),
        disabled: !unlocked,
        onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(stage); }
      }, [
        U.h('div', { cls: 'row-between', style: { width: '100%', gap: '2px' } }, [
          U.h('span', { cls: 'row-wrap', style: { gap: '3px', fontWeight: '800', fontSize: '11.5px', color: '#fff6e0' } }, [
            !unlocked ? U.icoEl(10, 1, true) : U.elIcoEl(bDef.el, true),
            lbl
          ]),
          stage.isBossStage
            ? U.h('span', { cls: 'tag-chip tag-chip--boss', style: { padding: '0 4px', fontSize: '8.5px' }, text: stage.tier === 10 ? 'BOSSⅡ' : 'BOSS' })
            : (cleared ? U.h('span', { cls: 'txt-ok', style: { fontSize: '9.5px', fontWeight: '800' }, text: '済' }) : null)
        ]),
        U.h('div', { cls: 'row-between', style: { width: '100%', fontSize: '9.5px' } }, [
          U.h('span', { cls: 'num-mono ' + cmp.cls, text: '推奨 ' + U.fmtNum(recPow) }),
          stage.isBossStage && cleared ? U.h('span', { cls: 'txt-ok', style: { fontWeight: '800' }, text: '済' }) : U.starsEl(stage.stars)
        ]),
        U.h('div', { cls: 'row-between num-mono', style: { width: '100%', fontSize: '9.5px', color: '#dce4f5' } }, [
          U.h('span', { cls: 'row-wrap txt-gold', style: { gap: '2px' } }, [U.curIcoEl(ev.curId, true), '+' + stage.eventCur]),
          U.h('span', { cls: 'txt-dim', text: '金' + U.fmtNum(stage.gold) + ' 枚+' + stage.medalAuto })
        ])
      ]));
    });
    box.appendChild(grid);
  }

  // Solo Matchmaking Arena
  function renderArena(box, st, myPow, container) {
    box.appendChild(U.h('div', { cls: 'row-between info-plate info-plate--brass', style: { padding: '6px 9px' } }, [
      U.h('span', { cls: 'row-wrap num-mono', style: { gap: '4px', fontWeight: '700', color: 'var(--text-gold)' } }, [
        U.curIcoEl('arena', true),
        '勲章 ' + U.fmtNum(st.currencies.arena) + ' ／ ' + U.fmtNum(st.stats.arenaWins) + '勝'
      ]),
      makeExchangeBtn('arena', '闘技交換', 'arena')
    ]));

    if (arenaSearching) {
      box.appendChild(U.h('div', { cls: 'arena-lobby' }, [
        U.h('div', { cls: 'arena-radar' }, [
          U.h('div', { cls: 'arena-radar-ring' }),
          U.h('div', { cls: 'arena-radar-sweep' }),
          U.icoEl(7, 2, false)
        ]),
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '13.5px' }, text: '対戦相手を探しています' }),
        U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '11px' }, text: '戦力 ' + U.fmtNum(myPow) + ' 付近の好敵手を照合中' }),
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
        U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '11px' }, text: '現在戦力 ' + U.fmtNum(myPow) }),
        U.h('button', {
          type: 'button', cls: 'btn-pri', style: { width: '100%', maxWidth: '220px', minHeight: '38px', fontSize: '13px', marginTop: '4px' },
          text: '対戦相手を探す',
          onClick: function () { startArenaSearch(container); }
        })
      ]));
      return;
    }

    var ratio = myPow / Math.max(1, myPow + match.power);
    var myPct = Math.max(18, Math.min(82, Math.round(ratio * 100)));
    var cmp = F.powerCompareMeta(myPow, match.power);
    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '8px 9px' } }, [
      U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
        U.h('span', { cls: 'tag-chip txt-ok', text: match.emblem + ' ・ ' + match.callSign }),
        U.h('span', { cls: 'tag-chip num-mono ' + cmp.cls, text: '推奨 ' + U.fmtNum(match.power) + '（' + cmp.label + '）' })
      ]),
      U.h('strong', { style: { fontSize: '14px', color: '#fff8e0', display: 'block', marginBottom: '4px' }, text: match.title }),
      U.h('div', { cls: 'row-between num-mono', style: { fontSize: '10.5px' } }, [
        U.h('span', { cls: 'txt-ok', text: '自軍 ' + U.fmtNum(myPow) }),
        U.h('span', { cls: 'arena-vs-badge', text: 'VS' }),
        U.h('span', { cls: 'txt-bad', text: '相手 ' + U.fmtNum(match.power) })
      ]),
      U.h('div', { cls: 'arena-pow-compare' }, [
        U.h('div', { style: { width: myPct + '%', background: 'linear-gradient(90deg, #2fb06b, #56d99a)' } }),
        U.h('div', { style: { width: (100 - myPct) + '%', background: 'linear-gradient(90deg, #e05348, #9e262e)' } })
      ]),
      U.h('div', { cls: 'party-slot-grid', style: { marginTop: '6px' } },
        match.members.map(function (mm) {
          var d = IKAI.DATA_HEROES.MAP[mm.id];
          return U.h('div', { cls: 'party-slot' }, [
            U.makeUnitThumb('hero', d.id, 'unit-thumb--xs'),
            U.h('div', { cls: 'row-wrap', style: { gap: '2px', justifyContent: 'center' } }, [
              U.elIcoEl(d.el, true),
              U.h('span', { cls: 'party-slot-name', text: d.name })
            ]),
            U.starsEl(mm.stars)
          ]);
        })
      ),
      U.h('div', { cls: 'row-wrap num-mono txt-gold', style: { fontSize: '10.5px', gap: '4px', margin: '3px 0 6px' } }, [
        '報酬：', U.curIcoEl('arena', true), '+' + match.arenaCur, ' ／ 金貨 +' + U.fmtNum(match.gold)
      ]),
      U.h('div', { cls: 'row-wrap', style: { gap: '5px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '再検索',
          onClick: function () { startArenaSearch(container); }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '詳細',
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
    var tRow = U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } });
    var pills = U.h('div', { cls: 'row-wrap', style: { gap: '3px' } });
    W.TOWERS.forEach(function (tw) {
      pills.appendChild(U.h('button', {
        type: 'button',
        cls: 'btn-pill btn-xs' + (selTower === tw.id ? ' is-gold' : ''),
        text: tw.name.replace('の塔', ''),
        onClick: function () { IKAI.AUDIO.play('tap'); selTower = tw.id; IKAI.SHELL.renderActiveTab(); }
      }));
    });
    tRow.appendChild(pills);
    tRow.appendChild(makeExchangeBtn('tower', '証交換', 'tower'));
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
        U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: 'txt-gold', text: twDef.name + ' ' + cleared + '/100F' }),
            U.h('span', { cls: 'row-wrap num-mono', style: { gap: '2px', fontSize: '10.5px' } }, [U.curIcoEl('tower', true), U.fmtNum(st.currencies.tower)])
          ]),
          U.h('div', { cls: 'meter-bar', style: { margin: '4px 0' } },
            U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: cleared + '%' } })
          ),
          U.h('div', { cls: 'row-between', style: { fontSize: '10px' } }, [
            U.h('span', { cls: 'txt-sub', text: '50・100F：' + bossDef.shortName }),
            U.h('button', {
              type: 'button',
              cls: 'btn-pill btn-xs' + (st.settings.towerAutoClimb ? ' is-on' : ''),
              onClick: function () {
                IKAI.AUDIO.play('tap');
                st.settings.towerAutoClimb = !st.settings.towerAutoClimb;
                IKAI.STATE.save();
                IKAI.SHELL.renderActiveTab();
              }
            }, [U.h('span', { cls: 'toggle-ico' + (st.settings.towerAutoClimb ? ' is-on' : '') }), '自動登頂'])
          ])
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '5px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
          recBadge(myPow, nextRec),
          U.h('span', { cls: 'txt-ok num-mono', style: { fontSize: '10px' }, text: '初回 証+' + nextSt.firstTowerCur + (nextSt.firstCore ? ' 核+' + nextSt.firstCore : '') })
        ]),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', text: nextFloor + 'F 挑戦',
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
            U.h('span', { text: isClr ? ('金貨 ' + U.fmtNum(fst.gold)) : ('初回 証+' + fst.firstTowerCur + ' 金+' + U.fmtNum(fst.firstGold) + (fst.firstCore ? ' 核+' + fst.firstCore : '')) })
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

  // Finite Lv.1..Lv.10 Raids (replayable past Lv, NO first-clear reward, scaled drops!)
  function renderRaids(box, st, myPow, container) {
    box.appendChild(U.h('div', { cls: 'row-between info-plate info-plate--brass', style: { padding: '6px 9px' } }, [
      U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '4px', fontWeight: '700' } }, [
        U.curIcoEl('raid', true),
        '討伐の印 ' + U.fmtNum(st.currencies.raid)
      ]),
      makeExchangeBtn('raid', '討伐交換', 'raid')
    ]));

    W.RAIDS.forEach(function (rd) {
      var elInfo = C.EL_MAP[rd.el];
      var sDef = IKAI.DATA_EQUIP.SET_MAP[rd.setId];
      var maxLv = IKAI.STATE.getRaidMaxLv(rd.id);
      var pickedLv = selRaidLv[rd.id] ? Math.min(maxLv, Math.max(1, selRaidLv[rd.id])) : maxLv;
      selRaidLv[rd.id] = pickedLv;
      var rst = W.buildRaidStage(rd.id, pickedLv);
      var rRec = F.calcStageRecPower(rst);

      var lvGrid = U.h('div', { cls: 'raid-lv-grid' });
      W.RAID_LEVELS.forEach(function (td) {
        var unlocked = td.lv <= maxLv;
        lvGrid.appendChild(U.h('button', {
          type: 'button',
          cls: 'raid-lv-btn num-mono' + (td.lv === pickedLv ? ' is-picked' : ''),
          disabled: !unlocked,
          onClick: function () {
            IKAI.AUDIO.play('tap');
            selRaidLv[rd.id] = td.lv;
            render(container);
          }
        }, unlocked ? ['Lv.' + td.lv] : ['Lv.' + td.lv]));
      });

      box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss', style: { padding: '7px 9px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
          U.makeUnitThumb('boss', rd.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + rd.el }, [U.elIcoEl(rd.el, true), elInfo.name]),
              U.h('strong', { text: rd.name }),
              U.h('span', { cls: 'tag-chip num-mono txt-gold', text: '解放 Lv.' + maxLv })
            ]),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { text: '装備：' + sDef.name }),
              U.starsEl(rst.stars)
            ])
          ])
        ]),
        lvGrid,
        U.h('div', { cls: 'row-between', style: { marginTop: '6px', gap: '4px' } }, [
          U.h('div', { cls: 'row-wrap num-mono', style: { gap: '4px', fontSize: '10px' } }, [
            recBadge(myPow, rRec),
            U.h('span', { cls: 'txt-gold', text: '印+' + rst.raidCur }),
            U.h('span', { text: '金' + U.fmtNum(rst.gold) }),
            U.h('span', { cls: 'txt-ok', text: '装備×' + (rst.eqRolls || 1) })
          ]),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-xs',
            text: 'Lv.' + pickedLv + ' 出撃',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(rst); }
          })
        ])
      ]));
    });
  }

  function renderAssault(box, st) {
    var validTeams = IKAI.STATE.getValidAssaultTeams();
    var totalPow = F.calcAssaultTotalPower(st);

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '7px 9px' } }, [
      U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
        U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '4px', fontWeight: '700' } }, [
          U.curIcoEl('assault', true),
          '戦功章 ' + U.fmtNum(st.currencies.assault) + ' ／ 合計 ' + U.fmtNum(totalPow)
        ]),
        makeExchangeBtn('assault', '戦功交換', 'assault')
      ]),
      U.h('div', { cls: 'grid-3', style: { marginBottom: '5px' } },
        [0, 1, 2].map(function (ti) {
          var row = (st.assaultTeams && st.assaultTeams[ti]) || [];
          var ids = row.filter(Boolean);
          var tp = F.calcTeamPower(st, ids);
          return U.h('div', { cls: 'info-plate', style: { padding: '3px', marginBottom: '0', textAlign: 'center' } }, [
            U.h('div', { style: { fontSize: '9.5px', fontWeight: '700', color: ids.length ? 'var(--text-gold)' : 'var(--text-dim)' }, text: '第' + (ti + 1) + '隊(' + ids.length + ')' }),
            U.h('div', { cls: 'row-wrap', style: { justifyContent: 'center', gap: '2px', margin: '2px 0' } },
              ids.length ? ids.map(function (id) { return U.makeUnitThumb('hero', id, 'unit-thumb--xxs'); })
                         : [U.h('span', { cls: 'txt-dim', style: { fontSize: '9px', lineHeight: '24px' }, text: '未編成' })]
            ),
            U.h('div', { cls: 'num-mono txt-dim', style: { fontSize: '9px' }, text: ids.length ? U.fmtNum(tp) : '—' })
          ]);
        })
      ),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', style: { width: '100%' }, text: '3部隊（4×3）を編成する',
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
      var msRow = U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '4px' } });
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
          U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.elIcoEl(bDef.el, true),
              U.h('strong', { text: as.name }),
              U.h('span', { cls: 'tag-chip txt-gold', text: as.rec })
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: '10px', marginTop: '2px' }, text: as.tip }),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { cls: 'tag-chip num-mono ' + cmp.cls, text: '目安 ' + U.fmtNum(recP) }),
              U.h('span', { cls: 'num-mono txt-gold', text: '最高 ' + U.fmtNum(best) })
            ])
          ])
        ]),
        msRow,
        U.h('div', { style: { marginTop: '5px', textAlign: 'right' } },
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm',
            disabled: validTeams.length === 0,
            text: validTeams.length ? (validTeams.length + '部隊で挑戦') : '1人以上編成',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(ast); }
          })
        )
      ]));
    });
  }

  function render(container) {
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

    // Event booklet shelf uses stacked infinite-loop zero-scroll deck directly!
    if (subTab === 'event' && (!openEventId || !W.EVENT_MAP[openEventId])) {
      renderEventShelf(container, st);
      return;
    }

    var sv = U.createScrollView('sortie_' + subTab + (subTab === 'event' && openEventId ? '_' + openEventId : ''));
    var box = sv.body;
    if (subTab === 'normal') renderNormal(box, st, myPow);
    else if (subTab === 'event') renderEventDetail(box, st, myPow, container);
    else if (subTab === 'arena') renderArena(box, st, myPow, container);
    else if (subTab === 'tower') renderTower(box, st, myPow);
    else if (subTab === 'raid') renderRaids(box, st, myPow, container);
    else if (subTab === 'assault') renderAssault(box, st);

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('sortie', render);
})(window);
