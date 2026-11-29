(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 画面下半分（50〜100%）全操作コンソール（大幅改修版）
  // 厳守：
  // 1. resetTabStage() を全タブ描画冒頭で必ず実行（パネル複製バグ完全根絶＆スクロール位置同期保持）
  // 2. すべての操作・シート・閉じるボタンを下半分内に完結
  // 3. リスト系のみ専用ガター極細カスタムスクロールバーを使用
  let dom = null;
  let growthSub = 'enhance'; // 'enhance' | 'gambit'
  let relicSub = 'bag';      // 'bag' | 'craft'
  let depthsSub = 'zones';   // 'zones' | 'tree'
  let recentSummons = [];
  let battleLogContainer = null;
  let lastBattleLogId = null;

  function init() {
    dom = {
      gameRoot: document.getElementById('game-root'),
      quickbar: document.getElementById('lower-quickbar'),
      body: document.getElementById('lower-body'),
      titlePanel: document.getElementById('lower-title-panel'),
      tabStage: document.getElementById('lower-tab-stage'),
      nav: document.getElementById('lower-nav'),
      sheet: document.getElementById('lower-sheet'),
      sheetKicker: document.getElementById('sheet-kicker'),
      sheetTitle: document.getElementById('sheet-title'),
      sheetContent: document.getElementById('sheet-content'),
      btnSheetClose: document.getElementById('btn-sheet-close'),
      upperTitleOverlay: document.getElementById('upper-title-overlay')
    };

    dom.btnSheetClose.addEventListener('click', function () {
      NS.Audio.tap();
      closeSheet();
    });

    // 下半分左右スワイプで高速タブ切替（高感度PointerEvent＋追従演出）
    NS.Gestures.attachHorizontalSwipe(dom.body, function (dir) {
      const S = NS.State.get();
      if (!S || !S.started || !dom.sheet.classList.contains('is-hidden')) return;
      const tabs = NS.Config.TABS;
      const curIdx = tabs.findIndex((t) => t.id === S.ui.activeTab);
      const nextIdx = (curIdx + dir + tabs.length) % tabs.length;
      switchTab(tabs[nextIdx].id);
    });
  }

  // 全タブ描画の共通リセット：現在のスクロール位置を必ず捕捉してからクリア（複製0＆最上部戻り0）
  function resetTabStage() {
    NS.Scrollbar.captureVisibleScroll(dom.tabStage);
    NS.Security.clearEl(dom.tabStage);
    battleLogContainer = null;
  }

  function openSheet(kicker, title, builderFn) {
    NS.Scrollbar.captureVisibleScroll(dom.sheetContent);
    dom.sheetKicker.textContent = kicker;
    dom.sheetTitle.textContent = title;
    NS.Security.clearEl(dom.sheetContent);
    builderFn(dom.sheetContent);
    dom.sheet.classList.remove('is-hidden');
  }

  function closeSheet() {
    NS.Scrollbar.captureVisibleScroll(dom.sheetContent);
    dom.sheet.classList.add('is-hidden');
    NS.Security.clearEl(dom.sheetContent);
  }

  function enterGame() {
    const S = NS.State.get();
    S.started = true;
    NS.Audio.unlock();
    NS.Audio.drop();
    dom.gameRoot.classList.remove('is-title-mode');
    dom.upperTitleOverlay.classList.add('is-hidden');
    dom.titlePanel.classList.add('is-hidden');
    dom.tabStage.classList.remove('is-hidden');
    dom.nav.classList.remove('is-hidden');
    renderQuickbar();
    renderNav();
    renderActiveTab();
    NS.UpperViewport.updateContextView(S, true);
  }

  function switchTab(tabId) {
    const S = NS.State.get();
    if (S.ui.activeTab === tabId) return;
    S.ui.activeTab = tabId;
    renderNav();
    renderActiveTab();
    NS.UpperViewport.updateContextView(S, true);
  }

  // ================= 下半分最上段：クイック操作バー =================
  function renderQuickbar() {
    const S = NS.State.get();
    if (!S || !S.started) {
      NS.Security.clearEl(dom.quickbar);
      return;
    }
    const el = NS.Security.el;
    NS.Security.clearEl(dom.quickbar);

    const speeds = [1, 2, 4, 8];
    const leftGroup = el('div', { className: 'qb-group' }, [
      el('button', {
        type: 'button',
        className: 'qb-btn is-on num',
        text: S.speed + 'x',
        onclick: function () {
          const idx = (speeds.indexOf(S.speed) + 1) % speeds.length;
          S.speed = speeds[idx];
          NS.Audio.tap();
          NS.State.markDirty();
          renderQuickbar();
        }
      }),
      el('button', {
        type: 'button',
        className: 'qb-btn' + (S.autoAdvance ? ' is-on' : ''),
        text: S.autoAdvance ? '自動進行' : '現在層周回',
        onclick: function () {
          S.autoAdvance = !S.autoAdvance;
          NS.Audio.tap();
          NS.State.markDirty();
          renderQuickbar();
          NS.UpperViewport.showToast(S.autoAdvance ? '次層へ自動進行します' : '現在層で遺物・金貨を周回します');
        }
      }),
      el('button', {
        type: 'button',
        className: 'qb-btn' + (S.paused ? ' is-alert' : ''),
        text: S.paused ? '再開' : '停止',
        onclick: function () {
          S.paused = !S.paused;
          NS.Audio.tap();
          renderQuickbar();
        }
      })
    ]);

    const rightGroup = el('div', { className: 'qb-group' }, [
      el('button', { type: 'button', className: 'qb-btn', text: '意匠', onclick: cycleTheme }),
      el('button', {
        type: 'button',
        className: 'qb-btn' + (S.settings.sound ? ' is-on' : ''),
        text: S.settings.sound ? '音ON' : '消音',
        onclick: function () {
          S.settings.sound = !S.settings.sound;
          NS.Audio.setEnabled(S.settings.sound);
          if (S.settings.sound) NS.Audio.tap();
          NS.State.markDirty();
          renderQuickbar();
        }
      }),
      el('button', { type: 'button', className: 'qb-btn', text: '手引', onclick: function () { NS.Audio.tap(); openGuideSheet(); } }),
      el('button', { type: 'button', className: 'qb-btn', text: '設定', onclick: function () { NS.Audio.tap(); openSettingsSheet(); } })
    ]);

    dom.quickbar.appendChild(leftGroup);
    dom.quickbar.appendChild(rightGroup);
  }

  function cycleTheme() {
    const S = NS.State.get();
    const list = NS.Config.THEMES;
    const idx = (list.findIndex((t) => t.id === S.settings.theme) + 1) % list.length;
    S.settings.theme = list[idx].id;
    document.documentElement.setAttribute('data-theme', S.settings.theme);
    NS.Audio.tap();
    NS.State.markDirty();
    NS.UpperViewport.showToast('意匠テーマ：' + list[idx].name);
    NS.UpperViewport.updateContextView(S, true);
    const titleThemeBtn = document.getElementById('btn-title-theme');
    if (titleThemeBtn) titleThemeBtn.textContent = '意匠切替：' + list[idx].name;
  }

  // ================= 最下段：メインタブナビゲーション =================
  function renderNav() {
    const S = NS.State.get();
    const el = NS.Security.el;
    NS.Security.clearEl(dom.nav);
    const hasAch = NS.State.hasClaimableAchievement();

    const tabs = NS.Config.TABS;
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      const active = S.ui.activeTab === t.id;
      dom.nav.appendChild(el('button', {
        type: 'button',
        className: 'nav-btn' + (active ? ' is-active' : ''),
        onclick: function () {
          NS.Audio.tap();
          switchTab(t.id);
        }
      }, [
        el('span', { className: 'nav-num', text: t.num }),
        el('span', { className: 'nav-label', text: t.label }),
        (t.id === 'codex' && hasAch) ? el('span', { className: 'nav-dot' }) : null
      ]));
    }
  }

  function renderActiveTab() {
    const S = NS.State.get();
    if (!S || !S.started) return;
    switch (S.ui.activeTab) {
      case 'battle':    renderBattleTab(S); break;
      case 'formation': renderFormationTab(S); break;
      case 'growth':    renderGrowthTab(S); break;
      case 'relic':     renderRelicTab(S); break;
      case 'summon':    renderSummonTab(S); break;
      case 'depths':    renderDepthsTab(S); break;
      case 'codex':     renderCodexTab(S); break;
    }
  }

  // =========================================================================
  // 01 / 戦況タブ
  // =========================================================================
  function renderBattleTab(S) {
    resetTabStage();
    const el = NS.Security.el;
    const pow = NS.State.getTotalPartyPower();
    const syn = NS.State.computePartySynergies();

    dom.tabStage.appendChild(el('div', { className: 'stat-bar-row' }, [
      el('div', { className: 'mini-kpi' }, [
        el('span', { className: 'mini-kpi-k', text: '部隊戦力' }),
        el('span', { className: 'mini-kpi-v num', id: 'kpi-power', text: NS.BigNum.format(pow) })
      ]),
      el('div', { className: 'mini-kpi' }, [
        el('span', { className: 'mini-kpi-k', text: '到達最高層' }),
        el('span', { className: 'mini-kpi-v num', id: 'kpi-maxfloor', text: '第' + S.maxFloor + '層' })
      ]),
      el('div', { className: 'mini-kpi' }, [
        el('span', { className: 'mini-kpi-k', text: '最大単発' }),
        el('span', { className: 'mini-kpi-v num', id: 'kpi-maxhit', text: NS.BigNum.format(S.stats.maxHit) })
      ]),
      el('div', { className: 'mini-kpi' }, [
        el('span', { className: 'mini-kpi-k', text: '共鳴発動' }),
        el('span', { className: 'mini-kpi-v', text: syn.active.length + '種' })
      ])
    ]));

    dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
      el('div', { className: 'filter-row' }, [
        el('button', {
          type: 'button',
          className: 'action-btn is-primary',
          text: '編成全員を強化',
          onclick: function () {
            const entries = NS.State.getPartyEntries();
            let totalLv = 0;
            for (let i = 0; i < entries.length; i++) {
              const r = NS.State.levelUpChar(entries[i].id, 1);
              if (r.ok) totalLv += r.count;
            }
            if (totalLv > 0) {
              NS.Battle.syncPartyChanges();
              NS.UpperViewport.showToast('編成部隊を一括強化（計+' + totalLv + 'Lv）');
              renderBattleTab(S);
            } else {
              NS.Audio.error();
              NS.UpperViewport.showToast('金貨が不足しています');
            }
          }
        }),
        el('button', {
          type: 'button',
          className: 'action-btn',
          text: '現層再戦',
          onclick: function () {
            NS.Audio.tap();
            NS.Battle.startWave(S.floor, false);
            NS.UpperViewport.showToast('第' + S.floor + '層を再開しました');
          }
        })
      ]),
      el('div', { className: 'filter-row' }, [
        el('button', {
          type: 'button',
          id: 'btn-prev-floor',
          className: 'action-btn is-cyan',
          text: '前層周回',
          disabled: S.floor <= 1,
          onclick: function () {
            if (S.floor > 1) {
              NS.Audio.tap();
              S.autoAdvance = false;
              NS.Battle.startWave(S.floor - 1, false);
              renderQuickbar();
              renderBattleTab(S);
            }
          }
        }),
        el('button', {
          type: 'button',
          id: 'btn-next-floor',
          className: 'action-btn is-cyan',
          text: '次層挑戦',
          disabled: S.floor >= S.maxFloor,
          onclick: function () {
            if (S.floor < S.maxFloor) {
              NS.Audio.tap();
              NS.Battle.startWave(S.floor + 1, false);
              renderBattleTab(S);
            }
          }
        })
      ])
    ]));

    battleLogContainer = el('div', { className: 'list-stack' });
    const sc = NS.Scrollbar.createScrollContainer('battle_log', battleLogContainer);
    dom.tabStage.appendChild(sc.wrap);
    lastBattleLogId = null;
    refreshBattleLiveWidgets(S);
  }

  function refreshBattleLiveWidgets(S) {
    if (!S || S.ui.activeTab !== 'battle') return;
    const snap = NS.Battle.getSnapshot();
    const kMax = document.getElementById('kpi-maxfloor');
    const kHit = document.getElementById('kpi-maxhit');
    const btnPrev = document.getElementById('btn-prev-floor');
    const btnNext = document.getElementById('btn-next-floor');
    if (kMax) kMax.textContent = '第' + S.maxFloor + '層';
    if (kHit) kHit.textContent = NS.BigNum.format(S.stats.maxHit);
    if (btnPrev) btnPrev.disabled = S.floor <= 1;
    if (btnNext) btnNext.disabled = S.floor >= S.maxFloor;

    if (battleLogContainer && snap.logs.length > 0 && snap.logs[0].id !== lastBattleLogId) {
      lastBattleLogId = snap.logs[0].id;
      const el = NS.Security.el;
      NS.Security.clearEl(battleLogContainer);
      for (let i = 0; i < snap.logs.length; i++) {
        const lg = snap.logs[i];
        battleLogContainer.appendChild(el('div', { className: 'battle-log-line log-' + lg.kind }, [
          el('span', { className: 'log-time', text: lg.time }),
          el('span', { text: lg.text })
        ]));
      }
    }
  }

  // =========================================================================
  // 02 / 編成タブ（3×3拡大盤面 D&D + 位置保持キャラ一覧）
  // =========================================================================
  function renderFormationTab(S) {
    resetTabStage();
    const el = NS.Security.el;

    const realms = [
      { id: 'all', name: '全' },
      { id: 'tech', name: '機工' },
      { id: 'arcana', name: '古儀' },
      { id: 'yugen', name: '幽玄' },
      { id: 'abyss', name: '深淵' }
    ];
    const filterBtns = realms.map((r) => el('button', {
      type: 'button',
      className: 'chip-btn' + (S.ui.realmFilter === r.id ? ' is-active' : ''),
      text: r.name,
      onclick: function () {
        NS.Audio.tap();
        S.ui.realmFilter = r.id;
        renderFormationTab(S);
      }
    }));

    dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
      el('div', { className: 'filter-row' }, filterBtns),
      el('button', {
        type: 'button',
        className: 'action-btn is-primary',
        text: '最適編成',
        onclick: function () {
          NS.State.autoOptimalFormation();
          NS.Battle.syncPartyChanges();
          NS.UpperViewport.showToast('戦力と役割に応じて3×3盤面を最適化しました');
          renderFormationTab(S);
          NS.UpperViewport.updateContextView(S, true);
        }
      })
    ]));

    const grid = el('div', { className: 'board-grid' });
    for (let i = 0; i < 9; i++) {
      const cid = S.board[i];
      const def = cid ? NS.Characters.get(cid) : null;
      const cell = el('div', {
        className: 'board-cell' + (def ? ' has-unit' : ''),
        dataset: { cell: String(i) },
        style: def ? { '--cell-realm': NS.Config.REALMS[def.realm].color } : null
      }, def ? [
        NS.SvgEmblem.buildCharEmblem(def, 'board-cell-emblem'),
        el('div', { className: 'board-cell-name', text: def.name })
      ] : [
        el('div', { className: 'board-cell-empty', text: i % 3 === 2 ? '前列' : i % 3 === 1 ? '中列' : '後列' })
      ]);

      if (def) {
        NS.Gestures.makeDraggable(cell, {
          label: def.name + '（移動）',
          payload: { charId: cid, fromCell: i },
          dropSelector: '.board-cell',
          onDrop: function (targetEl, payload) {
            const toCell = Number(targetEl.dataset.cell);
            if (NS.State.placeCharOnBoard(payload.charId, toCell)) {
              NS.Battle.syncPartyChanges();
              renderFormationTab(S);
              NS.UpperViewport.updateContextView(S, true);
            }
          },
          onDropOutside: function (payload) {
            if (NS.State.removeCharFromBoard(payload.charId)) {
              NS.Battle.syncPartyChanges();
              NS.UpperViewport.showToast(def.name + 'を編成から外しました');
              renderFormationTab(S);
              NS.UpperViewport.updateContextView(S, true);
            }
          },
          onTap: function () {
            NS.Audio.tap();
            // 選択中キャラが別ならタップ入替、同じなら詳細確認
            if (S.ui.selectedCharId && S.ui.selectedCharId !== cid && S.roster[S.ui.selectedCharId]) {
              if (NS.State.placeCharOnBoard(S.ui.selectedCharId, i)) {
                NS.Battle.syncPartyChanges();
                renderFormationTab(S);
                NS.UpperViewport.updateContextView(S, true);
                return;
              }
            }
            S.ui.selectedCharId = cid;
            NS.UpperViewport.showToast(def.name + '選択中（盤面外へドラッグで外せます）');
            NS.UpperViewport.updateContextView(S, true);
          }
        });
      } else {
        cell.addEventListener('click', function () {
          if (S.ui.selectedCharId && S.roster[S.ui.selectedCharId]) {
            if (NS.State.placeCharOnBoard(S.ui.selectedCharId, i)) {
              NS.Battle.syncPartyChanges();
              renderFormationTab(S);
              NS.UpperViewport.updateContextView(S, true);
            } else {
              NS.Audio.error();
              NS.UpperViewport.showToast('編成は最大5体です（既存枠タップorドロップで入替可能）');
            }
          }
        });
      }
      grid.appendChild(cell);
    }

    const boardWrap = el('div', { className: 'board-wrap' }, [
      el('div', { className: 'board-col-labels' }, [
        el('span', { text: '後列(攻)' }),
        el('span', { text: '中列(速)' }),
        el('span', { text: '前列(護)' })
      ]),
      grid
    ]);

    const listStack = el('div', { className: 'list-stack' });
    const ownedIds = Object.keys(S.roster).filter(function (id) {
      if (S.ui.realmFilter === 'all') return true;
      return NS.Characters.get(id).realm === S.ui.realmFilter;
    });

    for (let i = 0; i < ownedIds.length; i++) {
      const cid = ownedIds[i];
      const def = NS.Characters.get(cid);
      const owned = S.roster[cid];
      const deployed = S.board.indexOf(cid) >= 0;
      const realm = NS.Config.REALMS[def.realm];

      const grip = el('div', { className: 'drag-grip', text: '⠿', title: '盤面へドラッグ' });
      const card = el('div', {
        className: 'item-card' + (S.ui.selectedCharId === cid ? ' is-selected' : '') + (deployed ? ' is-deployed' : ''),
        dataset: { cid: cid },
        style: { '--card-accent': realm.color }
      }, [
        grip,
        el('div', { className: 'card-main' }, [
          el('div', { className: 'card-title-row' }, [
            el('span', { className: 'card-name', text: def.name }),
            el('span', { className: 'card-badge', style: { color: realm.color }, text: realm.name })
          ]),
          el('div', { className: 'card-meta' }, [
            el('span', { className: 'num', text: 'Lv.' + owned.level }),
            el('span', { text: deployed ? '出撃中' : '控え' })
          ])
        ])
      ]);

      card.addEventListener('click', function () {
        NS.Audio.tap();
        S.ui.selectedCharId = cid;
        const cards = listStack.querySelectorAll('.item-card');
        for (let k = 0; k < cards.length; k++) {
          cards[k].classList.toggle('is-selected', cards[k].dataset.cid === cid);
        }
        NS.UpperViewport.updateContextView(S, true);
      });

      NS.Gestures.makeDraggable(grip, {
        label: def.name + '（盤面へ配置）',
        payload: { charId: cid },
        dropSelector: '.board-cell',
        onDrop: function (targetEl, payload) {
          const toCell = Number(targetEl.dataset.cell);
          if (NS.State.placeCharOnBoard(payload.charId, toCell)) {
            NS.Battle.syncPartyChanges();
            renderFormationTab(S);
            NS.UpperViewport.updateContextView(S, true);
          } else {
            NS.Audio.error();
            NS.UpperViewport.showToast('5体編成済みです（既存キャラ枠へ重ねて入替できます）');
          }
        }
      });

      listStack.appendChild(card);
    }

    const sc = NS.Scrollbar.createScrollContainer('formation_roster', listStack);
    dom.tabStage.appendChild(el('div', { className: 'formation-split' }, [boardWrap, sc.wrap]));
  }

  // =========================================================================
  // 03 / 育成タブ（複製ゼロ＋スクロール位置完全維持＋小型画面快適高さ）
  // =========================================================================
  function renderGrowthTab(S) {
    resetTabStage();
    const el = NS.Security.el;
    if (!S.roster[S.ui.selectedCharId]) S.ui.selectedCharId = Object.keys(S.roster)[0];
    const cid = S.ui.selectedCharId;
    const def = NS.Characters.get(cid);
    const owned = S.roster[cid];

    dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
      el('div', { className: 'filter-row' }, [
        el('button', {
          type: 'button',
          className: 'chip-btn' + (growthSub === 'enhance' ? ' is-active' : ''),
          text: '強化・覚醒',
          onclick: function () { NS.Audio.tap(); growthSub = 'enhance'; renderGrowthTab(S); }
        }),
        el('button', {
          type: 'button',
          className: 'chip-btn' + (growthSub === 'gambit' ? ' is-active' : ''),
          text: '戦術AI設定',
          onclick: function () { NS.Audio.tap(); growthSub = 'gambit'; renderGrowthTab(S); }
        })
      ]),
      el('span', { className: 'num', style: { 'font-size': '10.5px', 'font-weight': '800', color: 'var(--accent-gold)' }, text: def.name + ' Lv.' + owned.level + ' +' + owned.ascend })
    ]));

    if (growthSub === 'enhance') {
      const c1 = NS.State.getLevelUpCost(owned.level, 1);
      const c10 = NS.State.getLevelUpCost(owned.level, 10);
      const ascCost = Math.floor(100 * Math.pow(1.65, owned.ascend));

      dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
        el('button', {
          type: 'button',
          className: 'action-btn is-primary',
          disabled: S.gold < c1,
          text: 'Lv+1 (' + NS.BigNum.format(c1) + '◆)',
          onclick: function () {
            const r = NS.State.levelUpChar(cid, 1);
            if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
            NS.Battle.syncPartyChanges();
            renderGrowthTab(S);
            NS.UpperViewport.updateContextView(S, true);
          }
        }),
        el('button', {
          type: 'button',
          className: 'action-btn is-cyan',
          disabled: S.gold < c1,
          text: 'Lv+10 (' + NS.BigNum.format(c10) + '◆)',
          onclick: function () {
            const r = NS.State.levelUpChar(cid, 10);
            if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
            NS.Battle.syncPartyChanges();
            renderGrowthTab(S);
            NS.UpperViewport.updateContextView(S, true);
          }
        }),
        el('button', {
          type: 'button',
          className: 'action-btn is-crimson',
          disabled: S.shard < ascCost,
          text: '超越覚醒 (' + NS.BigNum.format(ascCost) + '◈)',
          onclick: function () {
            const r = NS.State.ascendCharWithShard(cid);
            if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
            NS.Battle.syncPartyChanges();
            NS.UpperViewport.showToast(def.name + 'が超越+' + owned.ascend + 'へ覚醒！');
            renderGrowthTab(S);
            NS.UpperViewport.updateContextView(S, true);
          }
        })
      ]));
    } else {
      const gWrap = el('div', { className: 'list-stack is-compact' });
      for (let i = 0; i < 3; i++) {
        const g = owned.gambits[i];
        const cDef = NS.Config.GAMBIT_CONDITIONS.find((x) => x.id === g.cond) || NS.Config.GAMBIT_CONDITIONS[0];
        const aDef = NS.Config.GAMBIT_ACTIONS.find((x) => x.id === g.action) || NS.Config.GAMBIT_ACTIONS[0];
        gWrap.appendChild(el('div', { className: 'gambit-row' }, [
          el('span', { className: 'gambit-idx', text: String(i + 1) }),
          el('button', {
            type: 'button',
            className: 'gambit-cycle-btn',
            text: '条件：' + cDef.label,
            onclick: function () {
              const list = NS.Config.GAMBIT_CONDITIONS;
              const next = (list.findIndex((x) => x.id === g.cond) + 1) % list.length;
              g.cond = list[next].id;
              NS.Audio.tap();
              NS.State.markDirty();
              renderGrowthTab(S);
            }
          }),
          el('button', {
            type: 'button',
            className: 'gambit-cycle-btn',
            text: '行動：' + aDef.label,
            onclick: function () {
              const list = NS.Config.GAMBIT_ACTIONS;
              const next = (list.findIndex((x) => x.id === g.action) + 1) % list.length;
              g.action = list[next].id;
              NS.Audio.tap();
              NS.State.markDirty();
              renderGrowthTab(S);
            }
          })
        ]));
      }
      dom.tabStage.appendChild(gWrap);
    }

    const listStack = el('div', { className: 'list-grid-2' });
    const ids = Object.keys(S.roster);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const d = NS.Characters.get(id);
      const ow = S.roster[id];
      const rm = NS.Config.REALMS[d.realm];
      const card = el('div', {
        className: 'item-card' + (cid === id ? ' is-selected' : '') + (S.board.includes(id) ? ' is-deployed' : ''),
        dataset: { cid: id },
        style: { '--card-accent': rm.color }
      }, [
        NS.SvgEmblem.buildCharEmblem(d, 'card-emblem'),
        el('div', { className: 'card-main' }, [
          el('div', { className: 'card-title-row' }, [el('span', { className: 'card-name', text: d.name })]),
          el('div', { className: 'card-meta num' }, [
            el('span', { text: 'Lv.' + ow.level }),
            el('span', { text: '超越+' + ow.ascend })
          ])
        ])
      ]);
      card.addEventListener('click', function () {
        NS.Audio.tap();
        S.ui.selectedCharId = id;
        renderGrowthTab(S);
        NS.UpperViewport.updateContextView(S, true);
      });
      listStack.appendChild(card);
    }
    const sc = NS.Scrollbar.createScrollContainer('growth_roster', listStack);
    dom.tabStage.appendChild(sc.wrap);
  }

  // =========================================================================
  // 04 / 遺物タブ（D&D装着・差分比較・錬成釜・複製ゼロ＆位置保持）
  // =========================================================================
  function renderRelicTab(S) {
    resetTabStage();
    const el = NS.Security.el;
    if (!S.roster[S.ui.selectedCharId]) S.ui.selectedCharId = Object.keys(S.roster)[0];
    const cid = S.ui.selectedCharId;
    const charDef = NS.Characters.get(cid);
    const owned = S.roster[cid];

    dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
      el('div', { className: 'filter-row' }, [
        el('button', {
          type: 'button',
          className: 'chip-btn' + (relicSub === 'bag' ? ' is-active' : ''),
          text: '装備装着(' + S.relics.length + ')',
          onclick: function () { NS.Audio.tap(); relicSub = 'bag'; renderRelicTab(S); }
        }),
        el('button', {
          type: 'button',
          className: 'chip-btn' + (relicSub === 'craft' ? ' is-active' : ''),
          text: '錬成釜',
          onclick: function () { NS.Audio.tap(); relicSub = 'craft'; renderRelicTab(S); }
        }),
        el('button', {
          type: 'button',
          className: 'chip-btn',
          text: '対象:' + charDef.name + ' ▸',
          onclick: function () {
            const ids = Object.keys(S.roster);
            const next = (ids.indexOf(cid) + 1) % ids.length;
            S.ui.selectedCharId = ids[next];
            NS.Audio.tap();
            renderRelicTab(S);
            NS.UpperViewport.updateContextView(S, true);
          }
        })
      ]),
      el('button', {
        type: 'button',
        className: 'chip-btn',
        text: '良以下分解',
        onclick: function () {
          const r = NS.State.dismantleRelicsUpTo(2);
          NS.UpperViewport.showToast(r.ok ? (r.count + '個分解：結晶片+' + r.gained) : r.msg);
          renderRelicTab(S);
        }
      })
    ]));

    const socketRow = el('div', { className: 'relic-socket-row' });
    if (relicSub === 'bag') {
      for (let s = 0; s < 3; s++) {
        const eqId = owned.equip[s];
        const eqRel = NS.State.findRelicById(eqId);
        const slotName = NS.Relics.SLOTS[s].name;
        const rar = eqRel ? NS.Relics.RARITIES[eqRel.tier - 1] : null;
        socketRow.appendChild(el('div', {
          className: 'relic-socket' + (eqRel ? ' is-filled' : ''),
          dataset: { slot: String(s) },
          style: rar ? { 'border-color': rar.color } : null,
          onclick: function () {
            if (eqRel) {
              NS.State.unequipRelic(cid, s);
              NS.Battle.syncPartyChanges();
              NS.UpperViewport.showToast(eqRel.name + 'を外しました');
              renderRelicTab(S);
              NS.UpperViewport.updateContextView(S, true);
            }
          }
        }, eqRel ? [
          el('div', { style: { 'font-size': '10px', 'font-weight': '800', color: rar.color }, text: eqRel.name }),
          el('div', { className: 'num', style: { 'font-size': '9px', color: 'var(--text-secondary)' }, text: 'Lv.' + eqRel.ilvl + ' +' + eqRel.enhance + ' (外す)' })
        ] : [
          el('div', { style: { 'font-size': '10px', color: 'var(--text-muted)', 'text-align': 'center' }, text: slotName + ' (空)' })
        ]));
      }
      dom.tabStage.appendChild(socketRow);
    } else {
      for (let s = 0; s < 3; s++) {
        const mId = S.craftSlots[s];
        const mRel = NS.State.findRelicById(mId);
        const rar = mRel ? NS.Relics.RARITIES[mRel.tier - 1] : null;
        socketRow.appendChild(el('div', {
          className: 'relic-socket' + (mRel ? ' is-filled' : ''),
          dataset: { craft: String(s) },
          style: rar ? { 'border-color': rar.color } : null,
          onclick: function () {
            if (mRel) { S.craftSlots[s] = null; NS.Audio.tap(); renderRelicTab(S); }
          }
        }, mRel ? [
          el('div', { style: { 'font-size': '10px', 'font-weight': '800', color: rar.color }, text: mRel.name }),
          el('div', { style: { 'font-size': '9px', color: 'var(--text-muted)' }, text: 'タップで取消' })
        ] : [
          el('div', { style: { 'font-size': '10px', color: 'var(--text-muted)', 'text-align': 'center' }, text: '素材枠' + (s + 1) })
        ]));
      }
      dom.tabStage.appendChild(socketRow);
      dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
        el('span', { style: { 'font-size': '10px', color: 'var(--text-secondary)' }, text: '未装備遺物3個投入で上位レアへ錬成' }),
        el('button', {
          type: 'button',
          className: 'action-btn is-primary',
          disabled: S.craftSlots.filter(Boolean).length < 3,
          text: '上位遺物を錬成',
          onclick: function () {
            const r = NS.State.craftRelicFromSlots();
            if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
            const rn = NS.Relics.RARITIES[r.relic.tier - 1].name;
            NS.UpperViewport.showToast('錬成成功：【' + rn + '】' + r.relic.name + '！');
            renderRelicTab(S);
            NS.UpperViewport.updateContextView(S, true);
          }
        })
      ]));
    }

    const selRel = NS.State.findRelicById(S.ui.selectedRelicId);
    if (relicSub === 'bag' && selRel) {
      const enhCost = Math.floor(20 * Math.pow(1.45, selRel.enhance) * (0.7 + selRel.tier * 0.3));
      dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
        el('div', { className: 'filter-row' }, [
          el('button', {
            type: 'button',
            className: 'action-btn is-cyan',
            text: charDef.name + 'へ装着',
            onclick: function () {
              const r = NS.State.equipRelic(cid, selRel.id);
              if (r.ok) {
                NS.Battle.syncPartyChanges();
                NS.UpperViewport.showToast(selRel.name + 'を装着しました');
                renderRelicTab(S);
                NS.UpperViewport.updateContextView(S, true);
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'action-btn is-primary',
            disabled: S.shard < enhCost || selRel.enhance >= 20,
            text: '強化+1 (' + NS.BigNum.format(enhCost) + '◈)',
            onclick: function () {
              const r = NS.State.enhanceRelic(selRel.id);
              if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
              NS.Battle.syncPartyChanges();
              renderRelicTab(S);
              NS.UpperViewport.updateContextView(S, true);
            }
          })
        ]),
        el('button', {
          type: 'button',
          className: 'chip-btn' + (selRel.locked ? ' is-active' : ''),
          text: selRel.locked ? '保護中' : '保護',
          onclick: function () {
            NS.State.toggleRelicLock(selRel.id);
            renderRelicTab(S);
          }
        })
      ]));
    }

    const listStack = el('div', { className: 'list-stack' });
    for (let i = 0; i < S.relics.length; i++) {
      const rel = S.relics[i];
      const ownerId = NS.State.findRelicOwner(rel.id);
      const ownerName = ownerId ? NS.Characters.get(ownerId).name : '';
      const rar = NS.Relics.RARITIES[rel.tier - 1];
      const slotName = NS.Relics.SLOTS[rel.slot].name;
      const setName = NS.Relics.SETS[rel.set].name;
      const inCraft = S.craftSlots.includes(rel.id);

      const grip = el('div', { className: 'drag-grip', text: '⠿', title: 'ソケットへドラッグ' });
      const card = el('div', {
        className: 'item-card' + (S.ui.selectedRelicId === rel.id ? ' is-selected' : ''),
        dataset: { rid: rel.id },
        style: { '--card-accent': rar.color }
      }, [
        grip,
        el('div', { className: 'card-main' }, [
          el('div', { className: 'card-title-row' }, [
            el('span', { className: 'card-badge', style: { color: rar.color }, text: rar.name }),
            el('span', { className: 'card-name', text: rel.name + (rel.enhance > 0 ? ' +' + rel.enhance : '') }),
            rel.locked ? el('span', { className: 'card-badge', style: { color: 'var(--accent-gold)' }, text: '保護' }) : null
          ]),
          el('div', { className: 'card-meta' }, [
            el('span', { text: slotName + '・' + setName }),
            el('span', { className: 'num', text: NS.Relics.statLabel(rel.mainStat) + NS.Relics.formatStatValue(rel.mainStat, rel.mainVal * (1 + rel.enhance * 0.22)) }),
            ownerName ? el('span', { style: { color: 'var(--ok)' }, text: '装備:' + ownerName }) : (inCraft ? el('span', { style: { color: 'var(--accent-gold)' }, text: '投入中' }) : null)
          ])
        ])
      ]);

      card.addEventListener('click', function () {
        NS.Audio.tap();
        S.ui.selectedRelicId = rel.id;
        if (relicSub === 'craft') {
          if (ownerId || rel.locked) {
            NS.UpperViewport.showToast('装備中・保護中の遺物は素材にできません');
          } else if (!S.craftSlots.includes(rel.id)) {
            const emptyIdx = S.craftSlots.indexOf(null);
            if (emptyIdx >= 0) {
              S.craftSlots[emptyIdx] = rel.id;
              renderRelicTab(S);
              return;
            }
          }
        }
        renderRelicTab(S);
        NS.UpperViewport.updateContextView(S, true);
      });

      NS.Gestures.makeDraggable(grip, {
        label: rel.name + '（装着）',
        payload: { relicId: rel.id },
        dropSelector: '.relic-socket',
        onDrop: function (targetEl, payload) {
          if (relicSub === 'bag') {
            const slotIdx = Number(targetEl.dataset.slot);
            const r = NS.State.equipRelic(cid, payload.relicId, slotIdx);
            if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
            NS.Battle.syncPartyChanges();
            NS.UpperViewport.showToast(rel.name + 'を直接装着しました');
            renderRelicTab(S);
            NS.UpperViewport.updateContextView(S, true);
          } else {
            const cIdx = Number(targetEl.dataset.craft);
            if (ownerId || rel.locked) {
              NS.Audio.error();
              NS.UpperViewport.showToast('未装備かつ未保護の遺物のみ投入可能です');
              return;
            }
            if (!S.craftSlots.includes(payload.relicId)) {
              S.craftSlots[cIdx] = payload.relicId;
              NS.Audio.drop();
              renderRelicTab(S);
            }
          }
        }
      });

      listStack.appendChild(card);
    }

    const sc = NS.Scrollbar.createScrollContainer('relic_inventory', listStack);
    dom.tabStage.appendChild(sc.wrap);
  }

  // =========================================================================
  // 05 / 召喚タブ（複製ゼロ・星晶不足明確無効化・5×2連動）
  // =========================================================================
  function renderSummonTab(S) {
    resetTabStage();
    const el = NS.Security.el;
    const picks = [
      { id: 'all', name: '全界域' },
      { id: 'tech', name: '機工集中' },
      { id: 'arcana', name: '古儀集中' },
      { id: 'yugen', name: '幽玄集中' },
      { id: 'abyss', name: '深淵集中' }
    ];

    dom.tabStage.appendChild(el('div', { className: 'filter-row' }, picks.map((p) => el('button', {
      type: 'button',
      className: 'chip-btn' + (S.pickupRealm === p.id ? ' is-active' : ''),
      text: p.name,
      onclick: function () {
        NS.Audio.tap();
        S.pickupRealm = p.id;
        NS.State.markDirty();
        renderSummonTab(S);
        NS.UpperViewport.updateContextView(S, true);
      }
    }))));

    function doSummon(n) {
      const r = NS.State.performSummon(n);
      if (!r.ok) {
        NS.Audio.error();
        NS.UpperViewport.showToast(r.msg);
        return;
      }
      recentSummons = r.results.concat(recentSummons).slice(0, 60);
      NS.UpperViewport.setLatestSummonResults(r.results);
      const news = r.results.filter((x) => x.isNew).length;
      const r5s = r.results.filter((x) => x.def.rarity === 5).length;
      NS.UpperViewport.showToast(n + '回観測完了（★5×' + r5s + '・新規' + news + '体・重複自動超越）');
      renderSummonTab(S);
      renderNav();
      NS.UpperViewport.updateContextView(S, true);
    }

    dom.tabStage.appendChild(el('div', { className: 'summon-banner chamfer-sm' }, [
      el('div', { className: 'summon-btn-row' }, [
        el('button', { type: 'button', className: 'action-btn', disabled: S.gem < 100, text: '1回 (100✦)', onclick: () => doSummon(1) }),
        el('button', { type: 'button', className: 'action-btn is-primary', disabled: S.gem < 950, text: '10連 (950✦)', onclick: () => doSummon(10) }),
        el('button', { type: 'button', className: 'action-btn is-crimson', disabled: S.gem < 4500, text: '50連 (4500✦)', onclick: () => doSummon(50) })
      ])
    ]));

    const listStack = el('div', { className: 'list-grid-2' });
    if (recentSummons.length === 0) {
      listStack.appendChild(el('div', { className: 'setting-sub', style: { 'grid-column': '1 / -1', padding: '6px 4px', 'line-height': '1.5' }, text: '観測を実行すると獲得履歴が並びます。カードタップで即育成へ移動できます。' }));
    } else {
      for (let i = 0; i < recentSummons.length; i++) {
        const r = recentSummons[i];
        const rm = NS.Config.REALMS[r.def.realm];
        listStack.appendChild(el('div', {
          className: 'item-card',
          style: { '--card-accent': r.def.rarity === 5 ? 'var(--accent-gold)' : rm.color },
          onclick: function () {
            NS.Audio.tap();
            S.ui.selectedCharId = r.def.id;
            switchTab('growth');
          }
        }, [
          NS.SvgEmblem.buildCharEmblem(r.def, 'card-emblem'),
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-name', text: r.def.name }),
              el('span', { className: 'card-badge', style: { color: r.isNew ? 'var(--ok)' : 'var(--accent-gold)' }, text: r.isNew ? '新規' : '超越+' + r.ascend })
            ]),
            el('div', { className: 'card-meta', text: '★' + r.def.rarity + '・' + rm.name })
          ])
        ]));
      }
    }
    const sc = NS.Scrollbar.createScrollContainer('summon_log', listStack);
    dom.tabStage.appendChild(sc.wrap);
  }

  // =========================================================================
  // 06 / 深層タブ（界域跳躍・開放条件明記・輪廻星盤ツリー）
  // =========================================================================
  function renderDepthsTab(S) {
    resetTabStage();
    const el = NS.Security.el;
    const gain = NS.State.previewRebirthGain();

    dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
      el('div', { className: 'filter-row' }, [
        el('button', {
          type: 'button',
          className: 'chip-btn' + (depthsSub === 'zones' ? ' is-active' : ''),
          text: '界域跳躍',
          onclick: function () { NS.Audio.tap(); depthsSub = 'zones'; renderDepthsTab(S); }
        }),
        el('button', {
          type: 'button',
          className: 'chip-btn' + (depthsSub === 'tree' ? ' is-active' : ''),
          text: '星盤ツリー (' + NS.BigNum.format(S.core) + '核)',
          onclick: function () { NS.Audio.tap(); depthsSub = 'tree'; renderDepthsTab(S); }
        })
      ]),
      el('button', {
        type: 'button',
        className: 'action-btn is-crimson',
        disabled: gain <= 0,
        text: gain > 0 ? ('輪廻転生 (+' + NS.BigNum.format(gain) + '核)') : '10層で転生解放',
        onclick: function () { openRebirthConfirmSheet(S, gain); }
      })
    ]));

    const listStack = el('div', { className: 'list-stack' });
    if (depthsSub === 'zones') {
      const zones = NS.Realms.ZONES;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const unlocked = S.maxFloor >= z.startFloor;
        const rm = NS.Config.REALMS[z.realm];
        const jumpFloor = Math.min(S.maxFloor, z.endFloor);
        listStack.appendChild(el('div', {
          className: 'item-card' + (S.floor >= z.startFloor && S.floor <= z.endFloor ? ' is-selected' : ''),
          style: { '--card-accent': rm.color, opacity: unlocked ? '1' : '0.78' }
        }, [
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-name', text: z.name }),
              el('span', { className: 'card-badge num', style: { color: rm.color }, text: z.idx === 4 ? '101層〜無限' : (z.startFloor + '〜' + z.endFloor + '層') })
            ]),
            el('div', { className: 'card-meta', text: unlocked ? z.desc : ('開放条件：第' + z.startFloor + '層到達 ／ ' + z.desc) })
          ]),
          el('div', { className: 'card-right' }, [
            el('button', {
              type: 'button',
              className: 'action-btn' + (unlocked ? ' is-cyan' : ''),
              disabled: !unlocked,
              text: unlocked ? ('第' + Math.max(z.startFloor, jumpFloor) + '層へ') : ('第' + z.startFloor + '層開放'),
              onclick: function () {
                const target = Math.max(z.startFloor, jumpFloor);
                NS.Audio.drop();
                NS.Battle.startWave(target, false);
                NS.UpperViewport.showToast(z.name + ' 第' + target + '層へ跳躍しました');
                renderDepthsTab(S);
                NS.UpperViewport.updateContextView(S, true);
              }
            })
          ])
        ]));
      }
    } else {
      const nodes = NS.Config.REBIRTH_NODES;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const lv = S.rebirth[n.id] || 0;
        const cost = NS.State.getRebirthNodeCost(n.id);
        const maxed = lv >= n.maxLv;
        listStack.appendChild(el('div', { className: 'item-card', style: { '--card-accent': 'var(--accent-gold)' } }, [
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-name', text: n.name }),
              el('span', { className: 'card-badge num', style: { color: 'var(--accent-gold)' }, text: 'Lv.' + lv + '/' + n.maxLv })
            ]),
            el('div', { className: 'card-meta', text: n.desc })
          ]),
          el('div', { className: 'card-right' }, [
            el('button', {
              type: 'button',
              className: 'action-btn is-primary',
              disabled: maxed || S.core < cost,
              text: maxed ? '極致' : (NS.BigNum.format(cost) + '核'),
              onclick: function () {
                const r = NS.State.upgradeRebirthNode(n.id);
                if (!r.ok) { NS.Audio.error(); NS.UpperViewport.showToast(r.msg); return; }
                NS.Battle.syncPartyChanges();
                renderDepthsTab(S);
                NS.UpperViewport.updateContextView(S, true);
              }
            })
          ])
        ]));
      }
    }
    const sc = NS.Scrollbar.createScrollContainer('depths_' + depthsSub, listStack);
    dom.tabStage.appendChild(sc.wrap);
  }

  // =========================================================================
  // 07 / 図鑑タブ（実績達成済み最上部ソート＆一括受取・複製ゼロ）
  // =========================================================================
  function renderCodexTab(S) {
    resetTabStage();
    const el = NS.Security.el;
    const subs = [
      { id: 'guide', name: '手引辞典' },
      { id: 'chars', name: 'キャラ(24)' },
      { id: 'ach',   name: '実績報酬' },
      { id: 'status', name: '状態異常' }
    ];

    const claimableList = NS.Config.ACHIEVEMENTS.filter((a) => !S.claimedAch[a.id] && NS.State.getAchProgress(a) >= a.target);
    dom.tabStage.appendChild(el('div', { className: 'panel-toolbar' }, [
      el('div', { className: 'filter-row' }, subs.map((sb) => el('button', {
        type: 'button',
        className: 'chip-btn' + (S.ui.codexSub === sb.id ? ' is-active' : ''),
        text: sb.name + (sb.id === 'ach' && claimableList.length > 0 ? '(' + claimableList.length + ')' : ''),
        onclick: function () {
          NS.Audio.tap();
          S.ui.codexSub = sb.id;
          renderCodexTab(S);
          NS.UpperViewport.updateContextView(S, true);
        }
      }))),
      (S.ui.codexSub === 'ach' && claimableList.length > 0) ? el('button', {
        type: 'button',
        className: 'action-btn is-primary',
        text: '一括受取(' + claimableList.length + ')',
        onclick: function () {
          let totalGem = 0;
          for (let i = 0; i < claimableList.length; i++) {
            const r = NS.State.claimAchievement(claimableList[i].id);
            if (r.ok) totalGem += r.ach.rewardGem;
          }
          NS.Battle.syncPartyChanges();
          NS.UpperViewport.showToast('実績' + claimableList.length + '件を一括受取！星晶+' + NS.BigNum.format(totalGem));
          renderCodexTab(S);
          renderNav();
          NS.UpperViewport.updateContextView(S, true);
        }
      }) : null
    ]));

    const listStack = el('div', { className: 'list-stack' });
    if (S.ui.codexSub === 'guide') {
      const guides = NS.Realms.CODEX_GUIDES;
      for (let i = 0; i < guides.length; i++) {
        const g = guides[i];
        listStack.appendChild(el('div', { className: 'item-card', style: { '--card-accent': 'var(--accent-main)' } }, [
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-badge', style: { color: 'var(--accent-main)' }, text: g.cat }),
              el('span', { className: 'card-name', text: g.title })
            ]),
            el('div', { className: 'card-meta', text: g.body })
          ])
        ]));
      }
    } else if (S.ui.codexSub === 'chars') {
      const all = NS.Characters.LIST;
      for (let i = 0; i < all.length; i++) {
        const d = all[i];
        const owned = S.roster[d.id];
        const rm = NS.Config.REALMS[d.realm];
        listStack.appendChild(el('div', {
          className: 'item-card',
          style: { '--card-accent': rm.color, opacity: owned ? '1' : '0.68' }
        }, [
          NS.SvgEmblem.buildCharEmblem(d, 'card-emblem'),
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-name', text: d.name }),
              el('span', { className: 'card-badge', style: { color: rm.color }, text: rm.name + '・' + NS.Config.ROLES[d.role].name }),
              el('span', { className: 'card-badge', style: { color: owned ? 'var(--ok)' : 'var(--text-muted)' }, text: owned ? ('所持 超越+' + owned.ascend) : '未観測' })
            ]),
            el('div', { className: 'card-meta', text: '奥義【' + d.ult.name + '】' + d.ult.desc })
          ])
        ]));
      }
    } else if (S.ui.codexSub === 'ach') {
      // 達成済み未受取 → 進行中 → 受取済 の優先順ソート
      const sorted = NS.Config.ACHIEVEMENTS.slice().sort(function (a, b) {
        const ra = (!S.claimedAch[a.id] && NS.State.getAchProgress(a) >= a.target) ? 0 : (S.claimedAch[a.id] ? 2 : 1);
        const rb = (!S.claimedAch[b.id] && NS.State.getAchProgress(b) >= b.target) ? 0 : (S.claimedAch[b.id] ? 2 : 1);
        return ra - rb;
      });
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];
        const cur = NS.State.getAchProgress(a);
        const claimed = Boolean(S.claimedAch[a.id]);
        const ready = !claimed && cur >= a.target;
        listStack.appendChild(el('div', {
          className: 'item-card' + (ready ? ' is-selected' : ''),
          style: { '--card-accent': claimed ? 'var(--ok)' : (ready ? 'var(--accent-gold)' : 'var(--line-hair)') }
        }, [
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-name', text: a.name }),
              el('span', { className: 'card-badge num', style: { color: 'var(--accent-gold)' }, text: '永続火力+' + Math.round(a.bonusAtk * 100) + '%' })
            ]),
            el('div', { className: 'card-meta num', text: a.desc + '（' + NS.BigNum.format(Math.min(cur, a.target)) + '/' + NS.BigNum.format(a.target) + '）' })
          ]),
          el('div', { className: 'card-right' }, [
            el('button', {
              type: 'button',
              className: 'action-btn' + (ready ? ' is-primary' : ''),
              disabled: !ready,
              text: claimed ? '達成済' : (ready ? ('+' + a.rewardGem + '✦') : '進行中'),
              onclick: function () {
                const r = NS.State.claimAchievement(a.id);
                if (r.ok) {
                  NS.Battle.syncPartyChanges();
                  NS.UpperViewport.showToast('実績達成！星晶+' + a.rewardGem + '＆永続火力強化');
                  renderCodexTab(S);
                  renderNav();
                  NS.UpperViewport.updateContextView(S, true);
                }
              }
            })
          ])
        ]));
      }
    } else {
      const keys = Object.keys(NS.Config.STATUSES);
      for (let i = 0; i < keys.length; i++) {
        const st = NS.Config.STATUSES[keys[i]];
        listStack.appendChild(el('div', { className: 'item-card', style: { '--card-accent': st.color } }, [
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-badge', style: { color: st.color }, text: st.type === 'buff' ? '強化' : '弱体' }),
              el('span', { className: 'card-name', text: st.name })
            ]),
            el('div', { className: 'card-meta', text: st.desc })
          ])
        ]));
      }
    }

    const sc = NS.Scrollbar.createScrollContainer('codex_' + S.ui.codexSub, listStack);
    dom.tabStage.appendChild(sc.wrap);
  }

  // =========================================================================
  // 下半分専用ドロワーシート群（360x667でも完全収容・下端はみ出しゼロ）
  // =========================================================================
  function openGuideSheet() {
    openSheet('GUIDE', '操作と法則の手引', function (root) {
      const el = NS.Security.el;
      const stack = el('div', { className: 'list-stack' });
      const guides = NS.Realms.CODEX_GUIDES;
      for (let i = 0; i < guides.length; i++) {
        stack.appendChild(el('div', { className: 'item-card', style: { '--card-accent': 'var(--accent-gold)' } }, [
          el('div', { className: 'card-main' }, [
            el('div', { className: 'card-title-row' }, [
              el('span', { className: 'card-badge', style: { color: 'var(--accent-gold)' }, text: guides[i].cat }),
              el('span', { className: 'card-name', text: guides[i].title })
            ]),
            el('div', { className: 'card-meta', text: guides[i].body })
          ])
        ]));
      }
      root.appendChild(NS.Scrollbar.createScrollContainer('sheet_guide', stack).wrap);
    });
  }

  function openSettingsSheet() {
    const S = NS.State.get();
    openSheet('CONFIG', '環境・記録管理', function (root) {
      const el = NS.Security.el;
      const stack = el('div', { className: 'list-stack', style: { 'padding-bottom': '8px' } });

      stack.appendChild(el('div', { className: 'setting-row' }, [
        el('div', null, [
          el('div', { className: 'setting-label', text: '画面意匠テーマ' }),
          el('div', { className: 'setting-sub', text: '3種類の世界観配色を即時切替' })
        ]),
        el('div', { className: 'filter-row' }, NS.Config.THEMES.map((t) => el('button', {
          type: 'button',
          className: 'chip-btn' + (S.settings.theme === t.id ? ' is-active' : ''),
          text: t.name,
          onclick: function () {
            S.settings.theme = t.id;
            document.documentElement.setAttribute('data-theme', t.id);
            NS.Audio.tap();
            NS.State.markDirty();
            NS.UpperViewport.updateContextView(S, true);
            openSettingsSheet();
          }
        })))
      ]));

      const nots = [{ id: 'en', name: 'K/M/B' }, { id: 'jp', name: '万/億/兆' }, { id: 'sci', name: '指数e' }];
      stack.appendChild(el('div', { className: 'setting-row' }, [
        el('div', null, [
          el('div', { className: 'setting-label', text: '数値の単位表記' }),
          el('div', { className: 'setting-sub', text: '桁が増えても枠内に整列表示' })
        ]),
        el('div', { className: 'filter-row' }, nots.map((n) => el('button', {
          type: 'button',
          className: 'chip-btn' + (S.settings.notation === n.id ? ' is-active' : ''),
          text: n.name,
          onclick: function () {
            S.settings.notation = n.id;
            NS.BigNum.setMode(n.id);
            NS.Audio.tap();
            NS.State.markDirty();
            NS.UpperViewport.updateContextView(S, true);
            openSettingsSheet();
          }
        })))
      ]));

      stack.appendChild(el('div', { className: 'setting-row' }, [
        el('div', null, [
          el('div', { className: 'setting-label', text: '描画フレーム制御' }),
          el('div', { className: 'setting-sub', text: '省電力30fpsと滑らか60fpsを切替' })
        ]),
        el('button', {
          type: 'button',
          className: 'action-btn' + (S.settings.ecoFps ? ' is-cyan' : ''),
          text: S.settings.ecoFps ? '省電力 30fps' : '標準 60fps',
          onclick: function () {
            S.settings.ecoFps = !S.settings.ecoFps;
            NS.Audio.tap();
            NS.State.markDirty();
            openSettingsSheet();
          }
        })
      ]));

      const autoOpts = [{ v: 0, t: 'OFF' }, { v: 1, t: '並' }, { v: 2, t: '良以下' }, { v: 3, t: '稀以下' }];
      stack.appendChild(el('div', { className: 'setting-row' }, [
        el('div', null, [
          el('div', { className: 'setting-label', text: '獲得遺物の自動分解' }),
          el('div', { className: 'setting-sub', text: '指定レア以下の新規遺物を自動結晶化' })
        ]),
        el('div', { className: 'filter-row' }, autoOpts.map((o) => el('button', {
          type: 'button',
          className: 'chip-btn' + (S.settings.autoDismantleTier === o.v ? ' is-active' : ''),
          text: o.t,
          onclick: function () {
            S.settings.autoDismantleTier = o.v;
            NS.Audio.tap();
            NS.State.markDirty();
            openSettingsSheet();
          }
        })))
      ]));

      const ioArea = el('textarea', { className: 'code-io-box', placeholder: 'ここに記録コードが表示されます／復元時は貼り付け' });
      stack.appendChild(el('div', { className: 'setting-row', style: { 'flex-direction': 'column', 'align-items': 'stretch' } }, [
        el('div', { className: 'setting-label', text: '観測記録の書出・復元' }),
        ioArea,
        el('div', { className: 'filter-row' }, [
          el('button', {
            type: 'button',
            className: 'action-btn is-cyan',
            text: '記録を書出',
            onclick: function () {
              NS.State.saveNow(true);
              ioArea.value = NS.Security.Storage.exportCode(S);
              NS.Audio.tap();
              NS.UpperViewport.showToast('署名付き記録コードを生成しました');
            }
          }),
          el('button', {
            type: 'button',
            className: 'action-btn is-primary',
            text: 'コードから復元',
            onclick: function () {
              const res = NS.Security.Storage.importCode(ioArea.value);
              if (!res.ok) {
                NS.Audio.error();
                NS.UpperViewport.showToast('記録コードの署名検証に失敗しました');
                return;
              }
              NS.Security.Storage.save(NS.State.sanitizeLoadedState(res.data)).then(function () {
                NS.UpperViewport.showToast('記録を検証・復元しました。再読み込みします');
                setTimeout(function () { global.location.reload(); }, 600);
              });
            }
          }),
          el('button', {
            type: 'button',
            className: 'action-btn is-crimson',
            text: '記録初期化',
            onclick: openResetConfirmSheet
          })
        ])
      ]));

      root.appendChild(NS.Scrollbar.createScrollContainer('sheet_settings', stack).wrap);
    });
  }

  function openRebirthConfirmSheet(S, gain) {
    openSheet('REBIRTH', '輪廻転生の実行確認', function (root) {
      const el = NS.Security.el;
      root.appendChild(el('div', { className: 'ctx-skill-box' }, [
        el('div', { className: 'ctx-skill-name', text: '獲得する超越核：+' + NS.BigNum.format(gain) + '核' }),
        el('div', { text: '・初期化：現在層・所持金貨・キャラレベル' }),
        el('div', { text: '・すべて引継：全キャラ・超越覚醒・遺物・星晶・結晶片・星盤ツリー・図鑑・実績' })
      ]));
      root.appendChild(el('div', { className: 'panel-toolbar' }, [
        el('button', { type: 'button', className: 'action-btn', text: '取り消す', onclick: closeSheet }),
        el('button', {
          type: 'button',
          className: 'action-btn is-crimson',
          text: '輪廻転生を実行',
          onclick: function () {
            const r = NS.State.executeRebirth();
            if (r.ok) {
              NS.Battle.startWave(r.startFloor, false);
              closeSheet();
              depthsSub = 'tree';
              renderDepthsTab(S);
              NS.UpperViewport.showToast('輪廻転生完了！超越核+' + NS.BigNum.format(r.gain) + 'を獲得');
              NS.UpperViewport.updateContextView(S, true);
            }
          }
        })
      ]));
    });
  }

  function openResetConfirmSheet() {
    openSheet('RESET', '観測記録の完全初期化', function (root) {
      const el = NS.Security.el;
      root.appendChild(el('div', { className: 'ctx-skill-box' }, [
        el('div', { className: 'ctx-skill-name', text: 'すべての進行記録を消去して最初からやり直しますか？' }),
        el('div', { text: 'この操作は取り消せません。必要に応じて事前に記録コードを書出してください。' })
      ]));
      root.appendChild(el('div', { className: 'panel-toolbar' }, [
        el('button', { type: 'button', className: 'action-btn', text: '戻る', onclick: openSettingsSheet }),
        el('button', {
          type: 'button',
          className: 'action-btn is-crimson',
          text: '完全に初期化する',
          onclick: function () {
            NS.Security.Storage.clearAll().then(function () { global.location.reload(); });
          }
        })
      ]));
    });
  }

  function openOfflineSummarySheet(summary) {
    openSheet('OFFLINE', '離脱中の自動踏破報告', function (root) {
      const el = NS.Security.el;
      const mins = Math.floor(summary.seconds / 60);
      const hrs = Math.floor(mins / 60);
      const timeLabel = hrs > 0 ? (hrs + '時間' + (mins % 60) + '分') : (mins + '分');
      root.appendChild(el('div', { className: 'ctx-skill-box' }, [
        el('div', { className: 'ctx-skill-name', text: '経過時間：' + timeLabel + '（自動踏破 ' + summary.clears + '戦）' }),
        el('div', { className: 'num', text: '金貨 +' + NS.BigNum.format(summary.goldGain) + ' ◆ ／ 星晶 +' + NS.BigNum.format(summary.gemGain) + ' ✦' }),
        el('div', { className: 'num', text: '結晶片 +' + NS.BigNum.format(summary.shardGain) + ' ◈ ／ 遺物獲得 ' + summary.relicDrops + '個' })
      ]));
      root.appendChild(el('button', {
        type: 'button',
        className: 'action-btn is-primary',
        text: '報酬を受け取って観測を続ける',
        onclick: function () { NS.Audio.drop(); closeSheet(); }
      }));
    });
  }

  NS.LowerPanels = Object.freeze({
    init,
    enterGame,
    switchTab,
    renderQuickbar,
    renderNav,
    renderActiveTab,
    refreshBattleLiveWidgets,
    cycleTheme,
    openGuideSheet,
    openOfflineSummarySheet
  });
})(window);
