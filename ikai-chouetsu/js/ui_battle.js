/* ============================================================================
   ui_battle.js — Battle Control Deck (Above-the-Fold 1-Tap Launch, Live HUD & Logs)
   - Pinned .deck-cta-bar guarantees 1-tap 出撃 / 自動周回 / 次へ without scrolling on 375x667!
   - Compact engaged bar fits ALL 4 ally HP gauges + active enemies + logs on 1 screen!
   - Displays post-battle MVP & contribution breakdown (damage / heal / BREAK)
   - Explicit note that 異界メダル is earned ONLY on Auto-Loop stage clear
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  let liveRefs = null;
  let logListNode = null;
  let logScrollCtrl = null;
  let lastLogTopId = '';

  function setSpeed(sp) {
    const rec = IKAI.state.get();
    rec.settings.speed = sp;
    IKAI.state.scheduleSave(false);
    IKAI.ui.playTap();
    IKAI.ui.renderBody();
  }

  function makeSpeedStrip(curSpeed) {
    const U = IKAI.ui;
    const row = U.el('div', { className: 'row', style: { gap: '2px' } });
    for (const v of [1, 2, 3]) {
      row.appendChild(U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (curSpeed === v ? ' is-selected' : ''),
        style: { minWidth: '34px', minHeight: '28px', fontSize: '10px' },
        text: `${v}x`,
        on: { click: () => setSpeed(v) },
      }));
    }
    return row;
  }

  function getNextStageTarget(areaId, stageNum) {
    if (stageNum < 10) {
      const n = stageNum + 1;
      if (IKAI.state.isStageUnlocked(areaId, n)) return { areaId, stageNum: n };
    } else if (areaId < 6) {
      if (IKAI.state.isStageUnlocked(areaId + 1, 1)) return { areaId: areaId + 1, stageNum: 1 };
    }
    return null;
  }

  function openContribModal() {
    const U = IKAI.ui;
    const st = IKAI.battle.state.lastStats;
    if (!st) return;
    U.playTap();
    U.showModal({
      title: `戦績詳細 ${st.stage}`,
      bodyNodes: [
        U.makeContribCard(st),
        U.el('div', { className: 'subtext muted', style: { marginTop: '6px' }, text: '与ダメ・治癒量・BREAK数の偏りをもとに、編成シナジーや装備セットを調整できます。' }),
      ],
      actions: [{ label: '閉じる', accent: true }],
    });
  }

  function renderSubtabs(container) {
    const U = IKAI.ui;
    const cur = IKAI.state.ui.subTab.battle;
    container.appendChild(U.el('div', { className: 'subtabs' }, [
      U.el('button', {
        type: 'button',
        className: 'px-btn' + (cur === 'stage' ? ' is-selected' : ''),
        text: IKAI.battle.isEngaged() ? '戦況' : '出撃',
        on: { click: () => { if (cur !== 'stage') { U.playTap(); IKAI.state.ui.subTab.battle = 'stage'; U.renderBody(); } } },
      }),
      U.el('button', {
        type: 'button',
        className: 'px-btn' + (cur === 'log' ? ' is-selected' : ''),
        text: `戦況・統計 (${IKAI.battle.state.logs.length})`,
        on: { click: () => { if (cur !== 'log') { U.playTap(); IKAI.state.ui.subTab.battle = 'log'; U.renderBody(); } } },
      }),
    ]));
  }

  function confirmRetreat(st, isLoop) {
    const U = IKAI.ui;
    U.playTap();
    U.showModal({
      title: '撤退の確認',
      bodyNodes: [
        U.el('div', { className: 'subtext', text: `${st.fullName} から撤退しますか？` }),
        isLoop ? U.el('div', { className: 'subtext gold', style: { marginTop: '4px' }, text: '※すでに獲得した異界メダル・装備・硬貨は保持されます。' }) : null,
      ],
      actions: [
        { label: '戦闘を続ける' },
        {
          label: '撤退する',
          danger: true,
          onClick: () => {
            IKAI.audio.playSe('locked');
            IKAI.battle.retreat();
          },
        },
      ],
    });
  }

  function renderEngagedView(vp) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const bt = IKAI.battle.state;
    const st = bt.stage;
    liveRefs = { allies: [], enemies: [], waveTxt: null, loopTxt: null, miniLog: null };

    // Auto-loop compact lock banner
    if (ui.autoLoop) {
      const ls = ui.loopStats;
      const coinTxt = U.formatCoins({ copper: ls.copper, silver: ls.silver, gold: ls.gold });
      const loopNode = U.el('div', {
        className: 'num',
        style: { fontSize: '10px', color: '#f5e6bc' },
        text: `周回 ${ls.runs}回 ／ メダル+${ls.medals} ／ 装備+${ls.drops} ／ 自動売${ls.sold}${ls.sold > 0 ? `(${coinTxt})` : ''}`,
      });
      liveRefs.loopTxt = loopNode;

      vp.appendChild(U.el('div', { className: 'loop-lock-bar col', style: { alignItems: 'stretch', padding: '3px 6px', marginBottom: '3px', gap: '1px' } }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('span', { className: 'row', style: { fontSize: '10px', gap: '3px' } }, [
            IKAI.assets.makeIcon('ui', 8, 12),
            U.el('span', { text: ui.stopAfterWave ? 'クリア後に周回停止予定' : '自動周回中（他画面ロック）' }),
          ]),
          IKAI.assets.makeIcon('ui', 6, 11),
        ]),
        loopNode,
      ]));
    }

    // Slim 1-block active control header (keeps ALL 4 ally bars + enemy list visible at once!)
    const waveSpan = U.el('span', {
      className: 'num gold',
      style: { fontSize: '11px' },
      text: `WAVE ${bt.waveIdx + 1}/${st.totalWaves}${st.isBossStage && bt.waveIdx === 3 ? ' BOSS' : ''}`,
    });
    liveRefs.waveTxt = waveSpan;

    const actionBtns = U.el('div', { className: 'row', style: { gap: '4px' } });
    if (ui.autoLoop) {
      actionBtns.appendChild(U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (ui.stopAfterWave ? ' is-disabled' : ' px-btn--accent'),
        style: { minHeight: '28px' },
        disabled: ui.stopAfterWave,
        on: { click: () => { IKAI.audio.playSe('confirm'); IKAI.battle.requestStopLoop(); } },
      }, [
        IKAI.assets.makeIcon('ui', 9, 12),
        U.el('span', { text: ui.stopAfterWave ? '停止予約' : 'クリア後停止' }),
      ]));
    }
    actionBtns.appendChild(U.el('button', {
      type: 'button',
      className: 'px-btn px-btn--sm px-btn--danger',
      style: { minHeight: '28px', minWidth: '58px' },
      text: '撤退',
      on: { click: () => confirmRetreat(st, ui.autoLoop) },
    }));

    vp.appendChild(U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 6px', marginBottom: '3px', gap: '3px' } }, [
      U.el('div', { className: 'row row--between row--wrap' }, [
        U.el('span', { style: { fontSize: '11px', fontWeight: '500' }, text: st.fullName }),
        waveSpan,
      ]),
      U.el('div', { className: 'row row--between row--wrap' }, [
        makeSpeedStrip(rec.settings.speed),
        actionBtns,
      ]),
    ]));

    // Live 4-ally status grid (all 4 visible simultaneously on 375x667!)
    const partyGrid = U.el('div', { className: 'grid-2', style: { gap: '3px', marginBottom: '3px' } });
    for (let i = 0; i < bt.allies.length; i++) {
      const a = bt.allies[i];
      const fill = U.el('div', { className: 'px-gauge__fill' });
      const hpTxt = U.el('span', { className: 'num', style: { fontSize: '10px', color: '#cfd4e0' } });
      const ctTxt = U.el('span', { className: 'num muted', style: { fontSize: '9px' } });
      const stRow = U.el('div', { className: 'row', style: { gap: '1px', minHeight: '11px' } });
      const card = U.el('div', { className: 'px-panel-dark col', style: { gap: '1px', padding: '2px 4px' } }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('span', { className: 'row', style: { gap: '2px' } }, [
            IKAI.assets.makeIcon('attr_race', IKAI.CONST.ATTR_MAP[a.attr].iconIdx, 11),
            U.el('span', { style: { fontSize: '10px', fontWeight: '500' }, text: a.name }),
          ]),
          hpTxt,
        ]),
        U.el('div', { className: 'px-gauge', style: { height: '10px' } }, [fill, U.el('div', { className: 'px-gauge__frame' })]),
        U.el('div', { className: 'row row--between' }, [ctTxt, stRow]),
      ]);
      partyGrid.appendChild(card);
      liveRefs.allies.push({ unit: a, fill, hpTxt, ctTxt, stRow, card });
    }
    vp.appendChild(partyGrid);

    // Compact live enemy summary strip
    const enemyWrap = U.el('div', { className: 'px-panel-dark col', style: { gap: '1px', padding: '3px 6px', marginBottom: '3px' } });
    const enemyRows = U.el('div', { className: 'col', style: { gap: '1px' } });
    enemyWrap.appendChild(enemyRows);
    liveRefs.enemyRows = enemyRows;
    liveRefs.lastEnemyKey = '';
    vp.appendChild(enemyWrap);

    // Latest 2 combat logs preview
    const miniLog = U.el('div', { className: 'px-panel-dark col', style: { gap: '0', padding: '2px 5px' } });
    liveRefs.miniLog = miniLog;
    liveRefs.lastMiniId = '';
    vp.appendChild(miniLog);

    tickLive();
  }

  function renderIdleStageSelect(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const bt = IKAI.battle.state;
    liveRefs = null;

    const curAreaId = rec.selectedArea;
    const curStageNum = rec.selectedStage;
    const area = IKAI.AREAS[curAreaId - 1] || IKAI.AREAS[0];
    const stCfg = IKAI.getStageConfig(curAreaId, curStageNum);
    const setDef = IKAI.SET_MAP[area.setId];
    const unlocked = IKAI.state.isStageUnlocked(curAreaId, curStageNum);
    const nextTarget = IKAI.state.isStageCleared(curAreaId, curStageNum)
      ? getNextStageTarget(curAreaId, curStageNum)
      : null;

    const sc = U.createScrollShell('battle_stage');
    const vp = sc.viewport;

    // Recent battle summary bar with 1-tap MVP breakdown modal
    if (bt.lastClearSummary) {
      const s = bt.lastClearSummary;
      vp.appendChild(U.el('div', {
        className: 'px-panel-dark row row--between row--wrap',
        style: { padding: '3px 6px', marginBottom: '3px', fontSize: '10px', borderColor: s.win ? '#7c6035' : '#943c44' },
      }, [
        U.el('span', { style: { color: s.win ? '#f5e6bc' : '#f09096', fontWeight: '500' }, text: `${s.stage} ${s.win ? '踏破' : '敗北'}：${s.sub}` }),
        bt.lastStats ? U.el('button', {
          type: 'button',
          className: 'chip',
          style: { minHeight: '20px', padding: '0 5px', fontSize: '10px' },
          text: '貢献を見る',
          on: { click: openContribModal },
        }) : null,
      ]));
    }

    // Area selector (compact 3x2 grid — all 6 full shortNames, zero ellipsis!)
    const areaGrid = U.el('div', { className: 'grid-3', style: { gap: '3px' } });
    for (let i = 0; i < IKAI.AREAS.length; i++) {
      const a = IKAI.AREAS[i];
      const aUnlocked = IKAI.state.isAreaUnlocked(a.id);
      const aCleared = IKAI.state.isAreaCleared(a.id);
      const selected = a.id === curAreaId;
      const attrInfo = IKAI.CONST.ATTR_MAP[a.themeAttr];
      areaGrid.appendChild(U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (selected ? ' is-selected' : ''),
        style: { minHeight: '28px', fontSize: '10px', padding: '0 2px' },
        disabled: !aUnlocked,
        on: {
          click: () => {
            U.playTap();
            rec.selectedArea = a.id;
            let pick = 1;
            for (let sn = 10; sn >= 1; sn--) {
              if (IKAI.state.isStageUnlocked(a.id, sn)) { pick = sn; break; }
            }
            rec.selectedStage = pick;
            IKAI.battle.refreshIdleParty();
            IKAI.state.scheduleSave(false);
            U.renderBody();
          },
        },
      }, [
        IKAI.assets.makeIcon(attrInfo.iconSheet, attrInfo.iconIdx, 11),
        U.el('span', { text: `${a.id}.${a.shortName}${aCleared ? ' 済' : ''}` }),
      ]));
    }

    vp.appendChild(U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 5px', marginBottom: '3px', gap: '3px' } }, [
      U.el('div', { className: 'row row--between' }, [
        U.el('span', { className: 'gold', style: { fontSize: '10px', fontWeight: '500' }, text: `エリア ${area.id}：${area.name}` }),
        U.el('span', { className: 'muted num', style: { fontSize: '10px' }, text: `踏破 ${rec.clearedStages.length}/60` }),
      ]),
      areaGrid,
    ]));

    // Stage 1..10 selector grid (compact 5x2 — fits ABOVE the fold with area grid!)
    const stGrid = U.el('div', { className: 'grid-5', style: { gap: '3px' } });
    for (let sn = 1; sn <= 10; sn++) {
      const sUnl = IKAI.state.isStageUnlocked(curAreaId, sn);
      const sClr = IKAI.state.isStageCleared(curAreaId, sn);
      const isBoss = sn === 10;
      const isSel = sn === curStageNum;
      const label = isBoss ? 'BOSS' : `${curAreaId}-${sn}`;
      stGrid.appendChild(U.el('button', {
        type: 'button',
        className: 'px-btn stage-btn' + (isSel ? ' is-selected' : '') + (sClr ? ' is-cleared' : '') + (isBoss ? ' is-boss' : ''),
        disabled: !sUnl,
        on: {
          click: () => {
            U.playTap();
            rec.selectedStage = sn;
            IKAI.battle.refreshIdleParty();
            IKAI.state.scheduleSave(false);
            U.renderBody();
          },
        },
      }, [
        U.el('span', { text: `${label}${sClr ? ' 済' : ''}` }),
      ]));
    }
    vp.appendChild(U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 5px', marginBottom: '3px', gap: '2px' } }, [
      U.el('div', { className: 'row row--between' }, [
        U.el('span', { className: 'gold', style: { fontSize: '10px', fontWeight: '500' }, text: `ステージ ${stCfg.label}（全${stCfg.totalWaves} WAVE）` }),
        U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: `落：${setDef ? setDef.name : ''} ${Math.round(stCfg.dropChance * 100)}%×${stCfg.dropCount}` }),
      ]),
      stGrid,
    ]));

    // Detailed stage preview & area description (accessible by gentle scroll if desired)
    const uniqueEnemies = [];
    const seenE = new Set();
    for (let w = 0; w < stCfg.waves.length; w++) {
      for (let k = 0; k < stCfg.waves[w].enemies.length; k++) {
        const eid = stCfg.waves[w].enemies[k].id;
        if (!seenE.has(eid)) { seenE.add(eid); uniqueEnemies.push(IKAI.ENEMY_MAP[eid]); }
      }
    }
    const enemyBadges = U.el('div', { className: 'chip-row' });
    for (let i = 0; i < uniqueEnemies.length; i++) {
      const ed = uniqueEnemies[i];
      if (!ed) continue;
      const isB = ed.tier === 'boss';
      enemyBadges.appendChild(U.el('span', {
        className: 'attr-tag',
        style: {
          color: isB ? '#ffae8c' : IKAI.CONST.ATTR_MAP[ed.attr].color,
          borderColor: isB ? '#e06a38' : IKAI.CONST.ATTR_MAP[ed.attr].color,
        },
      }, [
        IKAI.assets.makeIcon('attr_race', IKAI.CONST.ATTR_MAP[ed.attr].iconIdx, 11),
        U.el('span', { text: isB ? `BOSS ${ed.name}` : ed.name }),
      ]));
    }
    vp.appendChild(U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 6px', gap: '3px' } }, [
      U.el('div', { className: 'row row--between' }, [
        U.el('span', { className: 'subtext', text: '出現する敵' }),
        U.el('span', { className: 'muted num', style: { fontSize: '10px' }, text: `装備枠 ${rec.inventory.length}/${IKAI.CONST.MAX_INVENTORY}` }),
      ]),
      enemyBadges,
      U.el('div', { className: 'muted', style: { fontSize: '10px' }, text: area.desc }),
    ]));

    body.appendChild(sc.shell);

    // PINNED ABOVE-THE-FOLD 1-TAP CTA DOCK (Always visible on iPhone SE 375x667!)
    const ctaBtns = [
      U.el('button', {
        type: 'button',
        className: 'px-btn',
        style: { flex: '1 1 0', minHeight: '38px' },
        disabled: !unlocked,
        on: {
          click: () => {
            IKAI.audio.playSe('confirm');
            IKAI.battle.startStage(curAreaId, curStageNum, false);
          },
        },
      }, [
        IKAI.assets.makeIcon('ui', 0, 14),
        U.el('span', { text: '出撃する' }),
      ]),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--accent',
        style: { flex: '1.2 1 0', minHeight: '38px' },
        disabled: !unlocked,
        on: {
          click: () => {
            IKAI.audio.playSe('confirm');
            IKAI.battle.startStage(curAreaId, curStageNum, true);
          },
        },
      }, [
        IKAI.assets.makeIcon('ui', 8, 14),
        U.el('span', { text: `自動周回 (+${stCfg.medalReward})` }),
      ]),
    ];
    if (nextTarget) {
      ctaBtns.push(U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm',
        style: { flex: '0 0 auto', minHeight: '38px', padding: '0 6px' },
        text: `次 ${nextTarget.areaId}-${nextTarget.stageNum}`,
        on: {
          click: () => {
            IKAI.audio.playSe('confirm');
            rec.selectedArea = nextTarget.areaId;
            rec.selectedStage = nextTarget.stageNum;
            IKAI.battle.startStage(nextTarget.areaId, nextTarget.stageNum, false);
          },
        },
      }));
    }

    body.appendChild(U.el('div', { className: 'deck-cta-bar' }, [
      U.el('div', { className: 'row row--between row--wrap' }, [
        makeSpeedStrip(rec.settings.speed),
        U.el('span', { className: 'row', style: { gap: '2px', fontSize: '10px', color: '#8ad8ff' } }, [
          IKAI.assets.makeIcon('class_slot', 11, 11),
          U.el('span', { text: `異界メダル +${stCfg.medalReward}（自動周回クリア限定）` }),
        ]),
      ]),
      U.el('div', { className: 'row', style: { gap: '4px' } }, ctaBtns),
    ]));

    sc.restoreScroll();
  }

  function populateLogs(listNode) {
    const U = IKAI.ui;
    const logs = IKAI.battle.state.logs;
    U.clearNode(listNode);
    if (logs.length === 0) {
      listNode.appendChild(U.el('div', { className: 'subtext muted', style: { padding: '8px' }, text: 'まだ戦況ログはありません。出撃すると行動履歴が記録されます。' }));
      lastLogTopId = '';
      return;
    }
    lastLogTopId = logs[0].id;
    for (let i = 0; i < logs.length; i++) {
      const r = logs[i];
      const cls = r.kind && r.kind !== 'normal' ? `log-row log-row--${r.kind}` : 'log-row';
      listNode.appendChild(U.el('div', { className: cls, text: r.text }));
    }
  }

  function renderLogSubtab(body) {
    const U = IKAI.ui;
    const sc = U.createScrollShell('battle_log', 'px-panel-dark');
    logScrollCtrl = sc;
    if (IKAI.battle.state.lastStats) {
      const card = U.makeContribCard(IKAI.battle.state.lastStats);
      if (card) {
        card.style.marginBottom = '6px';
        sc.viewport.appendChild(card);
      }
    }
    logListNode = U.el('div', { className: 'col', style: { gap: '0' } });
    populateLogs(logListNode);
    sc.viewport.appendChild(logListNode);
    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function render(body) {
    const U = IKAI.ui;
    liveRefs = null;
    logListNode = null;
    logScrollCtrl = null;

    renderSubtabs(body);
    if (IKAI.state.ui.subTab.battle === 'log') {
      renderLogSubtab(body);
      return;
    }
    if (IKAI.battle.isEngaged()) {
      const sc = U.createScrollShell('battle_live');
      renderEngagedView(sc.viewport);
      body.appendChild(sc.shell);
      sc.restoreScroll();
    } else {
      renderIdleStageSelect(body);
    }
  }

  // Smooth ~10Hz in-place DOM gauge & enemy strip updater (ZERO scroll reset!)
  function tickLive() {
    const U = IKAI.ui;
    const bt = IKAI.battle.state;
    const ui = IKAI.state.ui;
    if (ui.tab !== 'battle') return;

    if (ui.subTab.battle === 'log' && logListNode) {
      const topId = bt.logs.length > 0 ? bt.logs[0].id : '';
      if (topId !== lastLogTopId) {
        const vp = logScrollCtrl ? logScrollCtrl.viewport : null;
        const prevTop = vp ? vp.scrollTop : 0;
        populateLogs(logListNode);
        if (vp && prevTop > 4) vp.scrollTop = prevTop;
        if (logScrollCtrl) logScrollCtrl.sync();
      }
      return;
    }

    if (!liveRefs || !IKAI.battle.isEngaged()) return;
    if (liveRefs.waveTxt && bt.stage) {
      liveRefs.waveTxt.textContent = `WAVE ${bt.waveIdx + 1}/${bt.stage.totalWaves}${bt.stage.isBossStage && bt.waveIdx === 3 ? ' BOSS' : ''}`;
    }
    if (liveRefs.loopTxt && ui.autoLoop) {
      const ls = ui.loopStats;
      const coinTxt = U.formatCoins({ copper: ls.copper, silver: ls.silver, gold: ls.gold });
      liveRefs.loopTxt.textContent = `周回 ${ls.runs}回 ／ メダル+${ls.medals} ／ 装備+${ls.drops} ／ 自動売${ls.sold}${ls.sold > 0 ? `(${coinTxt})` : ''}`;
    }

    for (let i = 0; i < liveRefs.allies.length; i++) {
      const r = liveRefs.allies[i];
      const u = r.unit;
      const ratio = u.maxHp > 0 ? Math.max(0, Math.min(1, u.hp / u.maxHp)) : 0;
      r.fill.style.width = `calc(${(ratio * 100).toFixed(1)}% - 4px)`;
      r.fill.style.backgroundColor = !u.alive ? '#555b66' : (ratio > 0.5 ? '#3eb87a' : ratio > 0.25 ? '#d9a43b' : '#d44848');
      r.hpTxt.textContent = u.alive ? `${u.hp}/${u.maxHp}${u.barrier > 0 ? `+${u.barrier}` : ''}` : '戦闘不能';
      r.card.style.opacity = u.alive ? '1' : '0.48';
      r.ctTxt.textContent = `技2:${u.cts[1] === 0 ? '可' : u.cts[1]} 技3:${u.cts[2] === 0 ? '可' : u.cts[2]}`;

      const sKey = Object.keys(u.statuses).map((k) => `${k}:${u.statuses[k].turns}`).join(',');
      if (r.lastSKey !== sKey) {
        r.lastSKey = sKey;
        U.clearNode(r.stRow);
        const ks = Object.keys(u.statuses).slice(0, 4);
        for (let k = 0; k < ks.length; k++) {
          const sd = IKAI.CONST.STATUS_MAP[ks[k]];
          if (sd) r.stRow.appendChild(IKAI.assets.makeIcon('status', sd.iconIdx, 10));
        }
      }
    }

    if (liveRefs.enemyRows) {
      const eKey = bt.enemies.map((e) => `${e.uid}:${e.hp}:${e.tough}:${e.broken ? 1 : 0}:${e.charging ? 1 : 0}:${e.phase2Triggered ? 1 : 0}`).join('|');
      if (eKey !== liveRefs.lastEnemyKey) {
        liveRefs.lastEnemyKey = eKey;
        U.clearNode(liveRefs.enemyRows);
        for (let i = 0; i < bt.enemies.length; i++) {
          const e = bt.enemies[i];
          const a = IKAI.CONST.ATTR_MAP[e.attr];
          const statusTxt = !e.alive
            ? '撃破'
            : (e.broken ? 'BREAK' : (e.charging ? '構え!' : (e.phase2Triggered ? `高密度 ${e.tough}/${e.toughMax}` : `靭${e.tough}/${e.toughMax}`)));
          liveRefs.enemyRows.appendChild(U.el('div', {
            className: 'row row--between',
            style: { fontSize: '10px', opacity: e.alive ? '1' : '0.40' },
          }, [
            U.el('span', { className: 'row', style: { gap: '2px' } }, [
              IKAI.assets.makeIcon(a.iconSheet, a.iconIdx, 11),
              U.el('span', { text: `${e.isBoss ? 'BOSS ' : ''}${e.name}` }),
            ]),
            U.el('span', { className: 'num subtext', style: { fontSize: '10px' } }, [
              U.el('span', { text: `${e.hp}/${e.maxHp} ` }),
              U.el('span', { style: { color: e.broken ? '#ffe070' : (e.charging ? '#ffbf59' : (e.phase2Triggered ? '#ff9978' : '#b5b9c4')) }, text: `[${statusTxt}]` }),
            ]),
          ]));
        }
      }
    }

    if (liveRefs.miniLog) {
      const topId = bt.logs.length > 0 ? bt.logs[0].id : '';
      if (topId !== liveRefs.lastMiniId) {
        liveRefs.lastMiniId = topId;
        U.clearNode(liveRefs.miniLog);
        const take = Math.min(2, bt.logs.length);
        for (let i = 0; i < take; i++) {
          const r = bt.logs[i];
          const cls = r.kind && r.kind !== 'normal' ? `log-row log-row--${r.kind}` : 'log-row';
          liveRefs.miniLog.appendChild(U.el('div', { className: cls, style: { fontSize: '10px', padding: '1px 2px' }, text: r.text }));
        }
      }
    }
  }

  IKAI.uiBattle = Object.freeze({
    render,
    tickLive,
  });
})();
