'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  const { el, clearNode, makeIcon, makeElemBadge, makeQualityBadge, makeStdBadge, showToast, clearToasts, createScrollBox, patchSelectionInPlace, formatDelta } = G.UI;

  const NAV_ITEMS = [
    { id: 'home',         label: '出撃',   icon: 7 },
    { id: 'party',        label: '編成',   icon: 6 },
    { id: 'equip',        label: '装備',   icon: 13 },
    { id: 'exchange',     label: '交換所', icon: 25 },
    { id: 'encyclopedia', label: '図鑑',   icon: 11 },
    { id: 'menu',         label: '設定',   icon: 10 }
  ];

  // Comprehensive in-world Help Topics (ZERO meta-wording!)
  const HELP_TOPICS = [
    {
      id: 'h_battle', title: '戦闘の基本と行動順',
      lines: [
        '冒険は最大4名の仲間で挑む自動戦闘です。各WAVEの移動を終えて敵と対峙すると戦いが始まります。',
        '各キャラは「速度」に応じて行動ゲージが溜まり、満タンになった者から1体ずつ順番に行動します。',
        '行動順ゲージで次に動く仲間や敵がひと目で分かります。技は「技1 ＜ 技2 ＜ 技3」の順に強力になり、技2・技3は再使用までの行動回数（CT）を持ちます。'
      ]
    },
    {
      id: 'h_elem', title: '属性相性と耐性',
      lines: [
        '属性は「炎・水・風・光・闇・無」の6種です。',
        '有利相性（炎→風→水→炎、光↔闇）では与ダメージが1.35倍かつBREAK削りも増加します。不利相性（炎→水→風→炎）は0.75倍となります。無属性は相性の影響を受けません。',
        'さらに各キャラ・敵は属性耐性と状態異常耐性を持ち、編成や装備選びで強敵への対策が可能です。'
      ]
    },
    {
      id: 'h_break', title: 'BREAKと状態異常',
      lines: [
        '攻撃を重ねて敵のBREAKゲージを0にすると「BREAK」が発生します。BREAK中の敵は行動順が大きく後退し、受けるダメージが+40%増加します。',
        '状態異常は「スタン・凍結・沈黙・遅延」の行動阻害4種と、「火傷・猛毒・暗闇・裂傷」の4種があります。',
        'BOSSがBREAK前の時は、行動阻害の付与が大量のBREAK削りへ変換されます。同じ阻害を連続すると効き目が緩やかになるため、異なる手段を組み合わせるのが有効です。'
      ]
    },
    {
      id: 'h_growth', title: '戦闘後の能力成長と上限',
      lines: [
        '戦闘に勝利すると、出撃した仲間の能力値（HP・物攻・魔攻・物防・魔防・速度）が確率でランダム上昇します。',
        '各ステージには能力値ごとの成長上限があり、上限に近づくほど上昇確率は穏やかになります。',
        'エリア終盤のステージ上限付近まで鍛えることで、次のエリアの序盤へ無理なく挑めるよう調整されています。ステージ一覧の「成長余地」を目安に周回先を選びましょう。'
      ]
    },
    {
      id: 'h_equip', title: '装備・品質・セット効果',
      lines: [
        '装備箇所は「武器・主防具・副防具・装飾品」の4種、品質は「N ＜ R ＜ SR ＜ SSR ＜ UR」の5段階です。同じ装備・品質の性能は固定のため、狙った構成を組みやすくなっています。',
        '同じシリーズの装備を2箇所・4箇所揃えると強力な「セット効果」が発動します。2＋2の複合構成も、4箇所特化構成も自由です。',
        '不要な装備を売却すると「装備メダル」を獲得できます。各ステージで集めた「異界メダル」は交換所で希少なUR装備と交換できます。'
      ]
    },
    {
      id: 'h_synergy', title: '編成シナジーとプリセット',
      lines: [
        '4名の仲間の属性・種族・クラスの組み合わせによって「編成シナジー」が発動し、仲間全体の能力やBREAK性能、回復量などが強化されます。',
        '2つの種族を併せ持つ仲間は複数の種族条件を同時に満たせるため、編成の幅が大きく広がります。',
        'お気に入りの仲間と装備の組み合わせは、最大6件までプリセットとして保存・呼び出しができます。'
      ]
    },
    {
      id: 'h_auto', title: '自動周回と売却設定',
      lines: [
        '「自動周回」を有効にすると、勝利後に報酬と成長結果を表示したあと、同じステージへ続けて自動で出撃します。敗北時や手動解除で安全に停止します。',
        '装備の「自動売却」を設定すると、指定品質以下の獲得装備を自動で装備メダルへ変換できます。UR装備・ロック中・装備中の品は常に保護されます。'
      ]
    }
  ];

  // =========================================================================
  // UI STATE
  // =========================================================================
  let save = null;
  let topZoneEl = null;
  let bottomZoneEl = null;
  let bottomContentEl = null;
  let bottomNavEl = null;

  const ui = {
    screen: 'home', // 'home' | 'battle' | 'party' | 'equip' | 'exchange' | 'encyclopedia' | 'menu'
    // Home
    homeArea: 1,
    homeStageId: '1-1',
    // Battle
    battle: null,
    battleRenderer: null,
    battleCanvas: null,
    battleTab: 'status', // 'status' | 'log' | 'dps' | 'result'
    battleLogFilter: 'all', // 'all' | 'ally' | 'enemy' | 'break'
    battleLogAutoFollow: true,
    battleInspectUid: null,
    battleRetreatArm: 0,
    battleDom: null,
    // Party
    partySubTab: 'roster', // 'roster' | 'presets'
    partyDetailPage: 'stats', // 'stats' | 'skills' | 'gear'
    partySelectedSlot: 0,
    partySelectedHeroId: 'cedric',
    partyElemFilter: 'all',
    partySelectedPreset: 0,
    // Equip
    equipSubTab: 'list', // 'list' | 'bulk' | 'auto'
    equipHeroId: 'cedric',
    equipSlotFilter: 'all',
    equipQualityFilter: 'all',
    equipSelectedUid: null,
    equipBulkSelected: new Set(),
    // Exchange
    exchangeSelectedId: null,
    // Encyclopedia
    encycTab: 'heroes', // 'heroes' | 'enemies' | 'equips' | 'synergies' | 'statuses'
    encycEnemyBossFilter: 'normal', // 'normal' | 'boss'
    encycEquipCatFilter: 'normal',  // 'normal' | 'event'
    encycEquipSlotFilter: 'all',
    encycHeroElemFilter: 'all',
    encycSelectedId: 'cedric',
    // Menu
    menuSubTab: 'help', // 'help' | 'settings'
    helpSelectedId: 'h_battle',
    resetArm: 0,
    // Active animated preview canvases
    previewCanvas: null,
    showcaseCanvas: null,
    showcaseSpriteKey: null
  };

  function init(loadedSave) {
    save = loadedSave;
    ui.homeArea = save.selectedArea || 1;
    ui.homeStageId = save.selectedStageId || '1-1';
    ui.partySelectedHeroId = save.party[0] || 'cedric';
    ui.equipHeroId = save.party[0] || 'cedric';
    ui.exchangeSelectedId = G.WORLD.EXCHANGE_ITEMS[0]?.id || null;

    topZoneEl = document.getElementById('top-zone');
    bottomZoneEl = document.getElementById('bottom-zone');
    clearNode(bottomZoneEl);

    bottomContentEl = el('div', { className: 'bottom-content' });
    bottomNavEl = el('nav', { className: 'bottom-nav', 'aria-label': 'メインメニュー' });
    bottomZoneEl.appendChild(bottomContentEl);
    bottomZoneEl.appendChild(bottomNavEl);

    renderNav();
    renderScreen();
  }

  function setSave(nextSave) {
    save = nextSave;
    ui.homeArea = save.selectedArea || 1;
    ui.homeStageId = save.selectedStageId || '1-1';
    if (ui.screen === 'battle') ui.screen = 'home';
    ui.battle = null;
    renderNav();
    renderScreen();
  }

  function switchScreen(nextId) {
    if (ui.screen === 'battle') return; // MANDATORY: Cannot leave battle screen mid-battle!
    if (ui.screen === nextId) return;
    G.AUDIO.playSe('tap');
    ui.screen = nextId;
    ui.resetArm = 0;
    renderNav();
    renderScreen();
  }

  function renderNav() {
    clearNode(bottomNavEl);
    const inBattle = ui.screen === 'battle';
    for (const item of NAV_ITEMS) {
      const isAct = ui.screen === item.id;
      const btn = el('button', {
        type: 'button',
        className: `btn-sprite btn-nav${isAct ? ' is-active' : ''}${inBattle ? ' is-locked' : ''}`,
        disabled: inBattle,
        onClick: () => switchScreen(item.id)
      }, [
        makeIcon(item.icon, 'g-icon-sm'),
        el('span', { text: item.label })
      ]);
      bottomNavEl.appendChild(btn);
    }
  }

  function renderScreen() {
    ui.previewCanvas = null;
    ui.showcaseCanvas = null;
    ui.showcaseSpriteKey = null;
    ui.battleDom = null;

    switch (ui.screen) {
      case 'home': renderHome(); break;
      case 'battle': renderBattleScreen(); break;
      case 'party': renderParty(); break;
      case 'equip': renderEquip(); break;
      case 'exchange': renderExchange(); break;
      case 'encyclopedia': renderEncyclopedia(); break;
      case 'menu': renderMenu(); break;
    }
  }

  // =========================================================================
  // 1. HOME SCREEN (出撃 — NO TITLE SCREEN!)
  // =========================================================================
  function renderHome() {
    renderHomeTop();
    clearNode(bottomContentEl);

    // Area 1-6 full-name 3x2 grid selector (ZERO mid-word truncation!)
    const areaBar = el('div', { className: 'area-grid' });
    for (const area of G.WORLD.AREAS) {
      const active = area.id === ui.homeArea;
      areaBar.appendChild(el('button', {
        type: 'button',
        className: `pill-btn${active ? ' is-active' : ''}`,
        text: `${area.id} ${area.name}`,
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.homeArea = area.id;
          save.selectedArea = area.id;
          const firstStage = G.WORLD.STAGES.find((s) => s.areaId === area.id);
          if (firstStage) {
            ui.homeStageId = firstStage.id;
            save.selectedStageId = firstStage.id;
          }
          G.SECURITY.saveGame(save);
          renderHome();
        }
      }));
    }

    // Stage 1-10 keyed scrollable list (preserves scroll position on selection!)
    const sbox = createScrollBox('panel-log');
    const areaStages = G.WORLD.STAGES.filter((s) => s.areaId === ui.homeArea);
    for (const st of areaStages) {
      const hr = G.BATTLE.getStageGrowthHeadroom(save, st);
      const cleared = Boolean(save.clearedStages[st.id]);
      const card = el('button', {
        type: 'button',
        className: `list-card${st.id === ui.homeStageId ? ' is-selected' : ''}`,
        dataset: { itemKey: st.id },
        onClick: (ev) => {
          ev.currentTarget.focus({ preventScroll: true });
          G.AUDIO.playSe('tap');
          ui.homeStageId = st.id;
          save.selectedStageId = st.id;
          G.SECURITY.saveGame(save);
          patchSelectionInPlace(sbox.viewport, st.id);
          renderHomeTop();
        }
      }, [
        st.isBossStage ? makeStdBadge('BOSS', 2) : makeStdBadge(st.shortName, 0),
        el('div', { className: 'list-card-body' }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'list-card-title', text: st.name }),
            cleared ? el('span', { className: 'txt-xs txt-ok', text: '制覇済' }) : el('span', { className: 'txt-xs txt-muted', text: `${st.wavesCount}WAVE` })
          ]),
          el('div', { className: 'row-between list-card-sub tnum' }, [
            el('span', { text: `推奨戦力 ${st.recPower} / 異界メダル ${st.medalMin}〜${st.medalMax}` }),
            el('span', { className: `txt-${hr.tone}`, text: `成長余地:${hr.label}` })
          ])
        ])
      ]);
      sbox.viewport.appendChild(card);
    }

    // Primary Sortie CTA row
    const ctaBar = el('div', { className: 'row' }, [
      el('button', {
        type: 'button',
        className: 'btn-sprite btn-primary grow',
        text: '出撃する',
        onClick: () => startBattle(ui.homeStageId, false, 1)
      }),
      el('button', {
        type: 'button',
        className: 'btn-sprite btn-emerald',
        text: '自動周回出撃',
        onClick: () => startBattle(ui.homeStageId, true, 1)
      })
    ]);

    bottomContentEl.appendChild(areaBar);
    bottomContentEl.appendChild(sbox.el);
    bottomContentEl.appendChild(ctaBar);
    sbox.sync();
  }

  function renderHomeTop() {
    clearNode(topZoneEl);
    const stage = G.WORLD.STAGE_MAP.get(ui.homeStageId) || G.WORLD.STAGES[0];
    const area = G.WORLD.AREA_MAP.get(stage.areaId);
    const partyPower = G.BATTLE.computePartyPower(save, save.party);
    const hr = G.BATTLE.getStageGrowthHeadroom(save, stage);
    const syns = G.BATTLE.getActiveSynergies(save.party);

    const header = el('div', { className: `top-header${stage.isBossStage ? ' top-header-boss' : ''}` }, [
      el('div', { className: 'row' }, [
        el('span', { className: 'txt-md txt-gold', text: stage.name }),
        stage.isBossStage ? makeStdBadge('BOSS', 2) : null
      ]),
      el('div', { className: 'row tnum txt-xs' }, [
        makeIcon(25, 'g-icon-sm'),
        el('span', { className: 'txt-gold', text: `異界 ${save.otherworldMedals}` }),
        makeIcon(26, 'g-icon-sm'),
        el('span', { className: 'txt-muted', text: `装備 ${save.equipMedals}` })
      ])
    ]);

    const body = el('div', { className: 'top-body' });

    // Live animated stage diorama preview
    const previewWrap = el('div', { className: 'preview-canvas-wrap' });
    const cv = el('canvas');
    previewWrap.appendChild(cv);
    ui.previewCanvas = cv;

    // Collect unique appearing enemies in this stage for instant tactical planning
    const uniqEnemyIds = [];
    for (const wv of stage.waves) {
      for (const sp of wv) {
        if (!uniqEnemyIds.includes(sp.enemyId)) uniqEnemyIds.push(sp.enemyId);
      }
    }
    const enemyRow = el('div', { className: 'row-wrap' }, [
      el('span', { className: 'txt-xs txt-gold', text: '出現敵：' }),
      ...uniqEnemyIds.map((eid) => {
        const eDef = G.UNITS.ENEMY_MAP.get(eid);
        const elDef = G.CONFIG.ELEMENT_MAP.get(eDef.element);
        return el('span', { className: 'enemy-preview-chip' }, [
          makeIcon(elDef.iconIdx, 'g-icon-sm'),
          el('span', { className: eDef.isBoss ? 'txt-danger' : '', text: eDef.isBoss ? `BOSS ${eDef.name}` : eDef.name })
        ]);
      })
    ]);

    const dropNames = stage.dropPool.map((tid) => G.WORLD.EQUIP_TPL_MAP.get(tid)?.name).filter(Boolean);
    const powerTone = partyPower >= stage.recPower ? 'txt-ok' : (partyPower >= stage.recPower * 0.85 ? 'txt-warn' : 'txt-danger');

    const infoCard = el('div', { className: 'panel-md col grow', style: { justifyContent: 'space-between' } }, [
      el('div', { className: 'row-between tnum' }, [
        el('span', { className: 'txt-sm', text: '編成戦闘力：' }, [
          el('strong', { className: powerTone, text: String(partyPower) }),
          el('span', { className: 'txt-muted', text: ` ／ 推奨 ${stage.recPower}` })
        ]),
        el('span', { className: `txt-xs txt-${hr.tone}`, text: `成長余地：${hr.label}` })
      ]),
      enemyRow,
      el('div', { className: 'txt-xs txt-muted tnum', text: `全${stage.wavesCount}WAVE ／ 品質：${stage.dropQualities.join('・')} ／ 異界メダル：${stage.medalMin}〜${stage.medalMax}` }),
      el('div', { className: 'txt-xs' }, [
        el('span', { className: 'txt-gold', text: '獲得装備：' }),
        el('span', { text: dropNames.join('・') || 'なし' })
      ]),
      el('div', { className: 'txt-xs' }, [
        el('span', { className: 'txt-gold', text: '発動シナジー：' }),
        el('span', { className: syns.length ? 'txt-ok' : 'txt-muted', text: syns.length ? syns.map((s) => s.name).join('・') : 'なし（編成で組み合わせ可能）' })
      ])
    ]);

    body.appendChild(previewWrap);
    body.appendChild(infoCard);
    topZoneEl.appendChild(header);
    topZoneEl.appendChild(body);
  }

  // =========================================================================
  // 2. BATTLE SCREEN (Strict Top 50% Canvas+HUD / Bottom 50% Tabs+Controls)
  // =========================================================================
  function startBattle(stageId, autoRepeat, runCount) {
    clearToasts();
    G.AUDIO.playSe('confirm');
    ui.screen = 'battle';
    ui.battleTab = 'status';
    ui.battleInspectUid = null;
    ui.battleRetreatArm = 0;
    ui.battle = G.BATTLE.createBattle(save, stageId, {
      speed: save.settings.battleSpeed || 1,
      autoRepeat,
      runCount: runCount || 1
    });
    renderNav();
    renderBattleScreen();
  }

  function renderBattleScreen() {
    const b = ui.battle;
    if (!b) return;
    clearNode(topZoneEl);
    clearNode(bottomContentEl);

    // --- TOP ZONE (100% READ-ONLY) ---
    const topWrap = el('div', { className: 'battle-top-wrap' });
    const bHeader = el('div', { className: 'top-header' });
    const waveLbl = el('span', { className: 'txt-sm txt-gold', text: `${b.stage.name}  WAVE 1/${b.stage.wavesCount}` });
    const runLbl = el('span', { className: 'txt-xs tnum txt-muted', text: b.autoRepeat ? `自動周回 #${b.runCount}` : '00:00' });
    bHeader.appendChild(waveLbl);
    bHeader.appendChild(runLbl);

    const turnBar = el('div', { className: 'turn-order-bar' });
    const canvasBox = el('div', { className: 'battle-canvas-box' });
    const bCanvas = el('canvas');
    canvasBox.appendChild(bCanvas);

    // Boss Giant Bar Overlay (hidden unless boss alive)
    const bossHud = el('div', { className: 'boss-hud', style: { display: 'none' } });
    const bossTitleRow = el('div', { className: 'row-between txt-xs' });
    const bossNameEl = el('span', { className: 'txt-gold', text: 'BOSS でかスライム' });
    const bossHpTxt = el('span', { className: 'tnum', text: '' });
    bossTitleRow.appendChild(bossNameEl);
    bossTitleRow.appendChild(bossHpTxt);
    const bossHpFill = el('div', { className: 'gauge-fill-boss', style: { width: '100%' } });
    const bossHpFrame = el('div', { className: 'gauge-frame-boss' }, bossHpFill);
    const bossBrkFill = el('div', { className: 'gauge-fill-brk', style: { width: '100%' } });
    const bossBrkFrame = el('div', { className: 'gauge-frame-brk' }, bossBrkFill);
    bossHud.appendChild(bossTitleRow);
    bossHud.appendChild(bossHpFrame);
    bossHud.appendChild(bossBrkFrame);
    canvasBox.appendChild(bossHud);

    // Read-only Unit Detail Overlay inside Top Zone
    const inspectOverlay = el('div', { className: 'top-inspect-overlay', style: { display: 'none' } });
    canvasBox.appendChild(inspectOverlay);

    topWrap.appendChild(bHeader);
    topWrap.appendChild(turnBar);
    topWrap.appendChild(canvasBox);
    topZoneEl.appendChild(topWrap);

    ui.battleCanvas = bCanvas;
    ui.battleRenderer = G.RENDERER.createBattleRenderer(bCanvas);

    // --- BOTTOM ZONE (100% INTERACTIVE) ---
    const tabBar = el('div', { className: 'sub-tabs' });
    const tabBody = el('div', { className: 'col grow', style: { minHeight: '0', overflow: 'hidden' } });
    const ctrlBar = el('div', { className: 'battle-ctrl-bar' });

    bottomContentEl.appendChild(tabBar);
    bottomContentEl.appendChild(tabBody);
    bottomContentEl.appendChild(ctrlBar);

    ui.battleDom = {
      bHeader, waveLbl, runLbl, turnBar, bossHud, bossNameEl, bossHpTxt, bossHpFill, bossBrkFill,
      inspectOverlay, tabBar, tabBody, ctrlBar,
      lastLogVersion: -1, lastTurnSig: '', lastHudTick: 0,
      logScrollBox: null, logListEl: null, logRenderedIds: new Set(),
      statusCardsMap: new Map()
    };

    rebuildBattleTabs();
    rebuildBattleTabBody();
    rebuildBattleControls();
    syncBattleHud(true);
  }

  function rebuildBattleTabs() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;
    clearNode(d.tabBar);
    const finished = b.phase === 'victory' || b.phase === 'defeat';
    const tabs = finished
      ? [{ id: 'result', label: '結果' }, { id: 'log', label: 'ログ' }, { id: 'dps', label: 'DPS' }]
      : [{ id: 'status', label: '戦況' }, { id: 'log', label: 'ログ' }, { id: 'dps', label: 'DPS' }];

    for (const t of tabs) {
      d.tabBar.appendChild(el('button', {
        type: 'button',
        className: `btn-sprite btn-tab${ui.battleTab === t.id ? ' is-active' : ''}`,
        text: t.label,
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.battleTab = t.id;
          rebuildBattleTabs();
          rebuildBattleTabBody();
        }
      }));
    }
  }

  function rebuildBattleControls() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;
    clearNode(d.ctrlBar);

    const cutLabels = { standard: '演出:標準', short: '演出:短縮', off: '演出:OFF' };

    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: 'btn-sprite btn-cobalt',
      text: `速度 ${b.speed}x`,
      onClick: () => {
        G.AUDIO.playSe('tap');
        b.speed = b.speed === 1 ? 2 : (b.speed === 2 ? 3 : 1);
        save.settings.battleSpeed = b.speed;
        G.SECURITY.saveGame(save);
        rebuildBattleControls();
      }
    }));

    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: `btn-sprite ${b.autoRepeat ? 'btn-emerald' : 'btn-sm'}`,
      text: b.autoRepeat ? '周回:ON' : '周回:OFF',
      onClick: () => {
        G.AUDIO.playSe('tap');
        b.autoRepeat = !b.autoRepeat;
        if (!b.autoRepeat) b.repeatCountdown = 0;
        rebuildBattleControls();
      }
    }));

    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: 'btn-sprite btn-sm',
      text: cutLabels[b.cutInMode] || '演出:標準',
      onClick: () => {
        G.AUDIO.playSe('tap');
        b.cutInMode = b.cutInMode === 'standard' ? 'short' : (b.cutInMode === 'short' ? 'off' : 'standard');
        save.settings.cutInMode = b.cutInMode;
        G.SECURITY.saveGame(save);
        rebuildBattleControls();
      }
    }));

    const isEnd = b.phase === 'victory' || b.phase === 'defeat';
    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: `btn-sprite ${ui.battleRetreatArm > 0 ? 'btn-primary' : 'btn-sm'}`,
      text: isEnd ? '拠点へ戻る' : (ui.battleRetreatArm > 0 ? '撤退確定' : '撤退'),
      onClick: () => {
        if (isEnd) {
          exitBattleToHome();
          return;
        }
        if (ui.battleRetreatArm > 0) {
          G.AUDIO.playSe('cancel');
          exitBattleToHome();
        } else {
          G.AUDIO.playSe('tap');
          ui.battleRetreatArm = 3.0;
          showToast('もう一度「撤退確定」を押すと拠点へ戻ります');
          rebuildBattleControls();
        }
      }
    }));
  }

  function exitBattleToHome() {
    clearToasts();
    ui.battle = null;
    ui.battleRenderer = null;
    ui.battleDom = null;
    ui.screen = 'home';
    G.AUDIO.playBgm('hub');
    renderNav();
    renderScreen();
  }

  function rebuildBattleTabBody() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;
    clearNode(d.tabBody);
    d.logScrollBox = null;
    d.logListEl = null;
    d.logRenderedIds.clear();
    d.statusCardsMap.clear();

    if (ui.battleTab === 'status') {
      const sbox = createScrollBox('panel-log');
      const allyHdr = el('div', { className: 'row-between txt-xs txt-gold', style: { padding: '0 2px' } }, [
        el('span', { text: '味方（タップで詳細表示）' }),
        ui.battleInspectUid ? el('button', {
          type: 'button', className: 'pill-btn is-active', text: '詳細を閉じる',
          onClick: () => { G.AUDIO.playSe('tap'); ui.battleInspectUid = null; rebuildBattleTabBody(); syncBattleHud(true); }
        }) : null
      ]);
      const allyGrid = el('div', { className: 'battle-unit-grid' });
      for (const a of b.allies) {
        const card = buildBattleUnitCard(a);
        allyGrid.appendChild(card.root);
        d.statusCardsMap.set(a.uid, card);
      }

      const enemyHdr = el('div', { className: 'txt-xs txt-danger', style: { padding: '2px 2px 0' }, text: `敵（WAVE ${b.waveIdx + 1}/${b.stage.wavesCount}）` });
      const enemyGrid = el('div', { className: 'battle-unit-grid' });
      for (const e of b.enemies) {
        const card = buildBattleUnitCard(e);
        enemyGrid.appendChild(card.root);
        d.statusCardsMap.set(e.uid, card);
      }

      sbox.viewport.appendChild(allyHdr);
      sbox.viewport.appendChild(allyGrid);
      sbox.viewport.appendChild(enemyHdr);
      sbox.viewport.appendChild(enemyGrid);
      d.tabBody.appendChild(sbox.el);
      d.statusWaveIdx = b.waveIdx;
      sbox.sync();
      updateBattleUnitCards();
      return;
    }

    if (ui.battleTab === 'log') {
      const filterBar = el('div', { className: 'filter-bar' });
      const filters = [
        { id: 'all', label: '全て' },
        { id: 'ally', label: '味方' },
        { id: 'enemy', label: '敵' },
        { id: 'break', label: 'BREAK' }
      ];
      for (const f of filters) {
        filterBar.appendChild(el('button', {
          type: 'button',
          className: `pill-btn${ui.battleLogFilter === f.id ? ' is-active' : ''}`,
          text: f.label,
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.battleLogFilter = f.id;
            rebuildBattleTabBody();
          }
        }));
      }
      filterBar.appendChild(el('button', {
        type: 'button',
        className: `pill-btn${ui.battleLogAutoFollow ? ' is-active' : ''}`,
        style: { marginLeft: 'auto' },
        text: ui.battleLogAutoFollow ? '最新追従:ON' : '最新追従:OFF',
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.battleLogAutoFollow = !ui.battleLogAutoFollow;
          rebuildBattleTabBody();
        }
      }));

      const sbox = createScrollBox('panel-log');
      const listEl = el('div', { className: 'log-list' });
      sbox.viewport.appendChild(listEl);
      d.tabBody.appendChild(filterBar);
      d.tabBody.appendChild(sbox.el);
      d.logScrollBox = sbox;
      d.logListEl = listEl;
      d.lastLogVersion = -1;
      syncBattleLogs();
      return;
    }

    if (ui.battleTab === 'dps') {
      const sbox = createScrollBox('panel-log');
      d.dpsWrap = sbox.viewport;
      d.tabBody.appendChild(sbox.el);
      renderBattleDps(sbox.viewport);
      sbox.sync();
      return;
    }

    if (ui.battleTab === 'result') {
      const sbox = createScrollBox('panel-log');
      const res = b.result;
      if (b.phase === 'victory' && res) {
        sbox.viewport.appendChild(el('div', { className: 'row-between panel-strip' }, [
          el('span', { className: 'txt-md txt-gold', text: `勝利！ ${b.stage.name}` }),
          el('span', { className: 'txt-xs tnum txt-ok', text: `異界メダル +${res.otherworldMedals}` })
        ]));

        // Stat-up block
        const upBox = el('div', { className: 'panel-sm col' }, [
          el('div', { className: 'txt-xs txt-gold', text: '戦闘後の能力成長' })
        ]);
        if (res.statUps.length === 0) {
          upBox.appendChild(el('div', { className: 'txt-xs txt-muted', text: '今回は能力値の上昇がありませんでした（上限付近は低確率になります）' }));
        } else {
          for (const su of res.statUps) {
            const txt = su.gains.map((g) => `${g.label}+${g.inc}(${g.val})`).join('・');
            upBox.appendChild(el('div', { className: 'txt-xs txt-ok tnum', text: `${su.name}：${txt}` }));
          }
        }
        sbox.viewport.appendChild(upBox);

        // Drops & Auto-sell block
        const dropBox = el('div', { className: 'panel-sm col' }, [
          el('div', { className: 'txt-xs txt-gold', text: '獲得装備・売却' })
        ]);
        if (!res.dropsKept.length && !res.dropsSold.length) {
          dropBox.appendChild(el('div', { className: 'txt-xs txt-muted', text: '装備ドロップなし' }));
        }
        for (const it of res.dropsKept) {
          dropBox.appendChild(el('div', { className: 'row txt-xs' }, [
            makeQualityBadge(it.quality),
            el('span', { text: it.name })
          ]));
        }
        for (const it of res.dropsSold) {
          dropBox.appendChild(el('div', { className: 'row txt-xs txt-muted' }, [
            makeQualityBadge(it.quality),
            el('span', { text: `${it.name} → 自動売却（装備メダル +${it.medals}）` })
          ]));
        }
        sbox.viewport.appendChild(dropBox);

        const repeatLbl = el('div', { className: 'txt-xs txt-info tnum', style: { textAlign: 'center' } });
        d.repeatLbl = repeatLbl;
        sbox.viewport.appendChild(repeatLbl);

        d.tabBody.appendChild(sbox.el);
        d.tabBody.appendChild(el('div', { className: 'row', style: { flexShrink: '0' } }, [
          el('button', {
            type: 'button', className: 'btn-sprite btn-primary grow', text: 'もう一度出撃',
            onClick: () => startBattle(b.stage.id, b.autoRepeat, b.runCount + 1)
          }),
          el('button', {
            type: 'button', className: 'btn-sprite btn-secondary', text: '拠点へ戻る',
            onClick: () => exitBattleToHome()
          })
        ]));
      } else {
        sbox.viewport.appendChild(el('div', { className: 'panel-md col' }, [
          el('div', { className: 'txt-md txt-danger', text: '敗北… 立て直して再挑戦しよう' }),
          el('div', { className: 'txt-xs txt-muted', text: '前のステージで能力値を伸ばしたり、セット効果・編成シナジーを見直すと突破しやすくなります。' })
        ]));
        d.tabBody.appendChild(sbox.el);
        d.tabBody.appendChild(el('div', { className: 'row', style: { flexShrink: '0' } }, [
          el('button', {
            type: 'button', className: 'btn-sprite btn-primary grow', text: '再挑戦する',
            onClick: () => startBattle(b.stage.id, false, 1)
          }),
          el('button', {
            type: 'button', className: 'btn-sprite btn-secondary', text: '拠点へ戻る',
            onClick: () => exitBattleToHome()
          })
        ]));
      }
      sbox.sync();
    }
  }

  function buildBattleUnitCard(u) {
    const elInfo = G.CONFIG.ELEMENT_MAP.get(u.element);
    const hpFill = el('div', { className: `gauge-fill-hp${u.isAlly ? '' : ' is-enemy'}`, style: { width: '100%' } });
    const hpTxt = el('span', { className: 'txt-xs tnum', text: `${u.hp}/${u.maxHp}` });
    const subRow = el('div', { className: 'row-wrap txt-xs' });
    const brkFill = !u.isAlly ? el('div', { className: 'gauge-fill-brk', style: { width: '100%' } }) : null;

    const root = el('button', {
      type: 'button',
      className: `bunit-card${ui.battleInspectUid === u.uid ? ' is-selected' : ''}`,
      onClick: (ev) => {
        ev.currentTarget.focus({ preventScroll: true });
        G.AUDIO.playSe('tap');
        ui.battleInspectUid = ui.battleInspectUid === u.uid ? null : u.uid;
        updateBattleUnitCards();
        renderBattleInspectOverlay();
      }
    }, [
      el('div', { className: 'row-between' }, [
        el('div', { className: 'row', style: { gap: '4px', minWidth: '0' } }, [
          makeIcon(elInfo ? elInfo.iconIdx : 5, 'g-icon-sm'),
          el('span', { className: 'txt-xs', style: { fontWeight: '700' }, text: u.name })
        ]),
        hpTxt
      ]),
      el('div', { className: 'gauge-frame-hp' }, hpFill),
      brkFill ? el('div', { className: 'gauge-frame-brk' }, brkFill) : null,
      subRow
    ]);

    return { root, unit: u, hpFill, hpTxt, brkFill, subRow };
  }

  function updateBattleUnitCards() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b || ui.battleTab !== 'status') return;

    // If WAVE changed while on status tab, rebuild enemy cards cleanly
    if (d.statusWaveIdx !== b.waveIdx) {
      rebuildBattleTabBody();
      return;
    }

    const actingUid = b.activeAction ? b.activeAction.actor.uid : null;
    for (const [uid, card] of d.statusCardsMap.entries()) {
      const u = card.unit;
      card.root.classList.toggle('is-dead', !u.alive);
      card.root.classList.toggle('is-acting', uid === actingUid);
      card.root.classList.toggle('is-selected', uid === ui.battleInspectUid);
      const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
      card.hpFill.style.width = `${hpPct.toFixed(1)}%`;
      card.hpTxt.textContent = u.barrier > 0 ? `${u.hp}+${u.barrier}` : `${u.hp}/${u.maxHp}`;
      if (card.brkFill) {
        const bp = u.broken ? 0 : Math.max(0, Math.min(100, (u.breakVal / u.breakMax) * 100));
        card.brkFill.style.width = `${bp.toFixed(1)}%`;
      }

      // Render compact status/buff/BREAK badges
      clearNode(card.subRow);
      if (u.broken) {
        card.subRow.appendChild(el('span', { className: 'txt-warn', style: { fontWeight: '800' }, text: `BREAK(${u.breakTurnsLeft})` }));
      }
      for (const st of u.statuses) {
        const sDef = G.CONFIG.STATUS_MAP.get(st.id);
        if (sDef) card.subRow.appendChild(el('span', { style: { color: sDef.color }, text: `${sDef.name}${st.turns}` }));
      }
      for (const bf of u.buffs) {
        const lbl = G.CONFIG.BUFF_LABELS[bf.stat] || bf.stat;
        card.subRow.appendChild(el('span', { className: bf.stat.includes('Down') ? 'txt-danger' : 'txt-info', text: lbl }));
      }
      if (u.isAlly && u.statuses.length === 0 && u.buffs.length === 0) {
        const ct2 = u.skillCts[1] > 0 ? `技2:${u.skillCts[1]}` : '技2:可';
        const ct3 = u.skillCts[2] > 0 ? `技3:${u.skillCts[2]}` : '技3:可';
        card.subRow.appendChild(el('span', { className: 'txt-muted tnum', text: `${ct2} / ${ct3}` }));
      }
    }
  }

  function renderBattleInspectOverlay() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;
    if (!ui.battleInspectUid) {
      d.inspectOverlay.style.display = 'none';
      return;
    }
    const u = [...b.allies, ...b.enemies].find((x) => x.uid === ui.battleInspectUid);
    if (!u) {
      d.inspectOverlay.style.display = 'none';
      return;
    }
    d.inspectOverlay.style.display = 'flex';
    clearNode(d.inspectOverlay);

    const races = u.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
    const cls = G.CONFIG.CLASS_MAP.get(u.classId)?.name || '';
    d.inspectOverlay.appendChild(el('div', { className: 'row-between' }, [
      el('div', { className: 'row' }, [
        makeElemBadge(u.element),
        el('strong', { className: 'txt-md txt-gold', text: u.name }),
        u.isBoss ? makeStdBadge('BOSS', 2) : null
      ]),
      el('span', { className: 'txt-xs txt-muted', text: `${races} / ${cls}` })
    ]));

    const sg = el('div', { className: 'stat-grid tnum' });
    for (const k of G.CONFIG.STAT_KEYS) {
      sg.appendChild(el('div', { className: 'stat-cell' }, [
        el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
        el('strong', { text: k === 'hp' ? `${u.hp}/${u.maxHp}` : String(u.stats[k]) })
      ]));
    }
    d.inspectOverlay.appendChild(sg);

    // Skills & CTs
    const skList = el('div', { className: 'col', style: { gap: '2px' } });
    u.def.skills.forEach((sk, idx) => {
      const ct = u.skillCts[idx] || 0;
      skList.appendChild(el('div', { className: 'txt-xs' }, [
        el('span', { className: 'txt-gold', text: `技${sk.tier}「${sk.name}」` }),
        el('span', { className: ct > 0 ? 'txt-muted' : 'txt-ok', text: ct > 0 ? `[CT${ct}] ` : '[発動可] ' }),
        el('span', { className: 'txt-muted', text: sk.desc })
      ]));
    });
    d.inspectOverlay.appendChild(skList);
  }

  function syncBattleLogs() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b || ui.battleTab !== 'log' || !d.logListEl) return;
    if (d.lastLogVersion === b.logVersion) return;
    d.lastLogVersion = b.logVersion;

    const filter = ui.battleLogFilter;
    let appended = false;
    for (const entry of b.logs) {
      if (d.logRenderedIds.has(entry.id)) continue;
      if (filter === 'ally' && entry.category !== 'ally' && entry.category !== 'heal') continue;
      if (filter === 'enemy' && entry.category !== 'enemy') continue;
      if (filter === 'break' && entry.category !== 'break') continue;
      d.logRenderedIds.add(entry.id);
      d.logListEl.appendChild(el('div', { className: `log-row log-${entry.category}` }, [
        el('span', { className: 'txt-muted tnum', text: `[W${entry.wave} ${entry.timeStr}] ` }),
        el('span', { text: entry.text })
      ]));
      appended = true;
    }
    if (appended && d.logScrollBox) {
      if (ui.battleLogAutoFollow) d.logScrollBox.scrollToBottom();
      else d.logScrollBox.sync();
    }
  }

  function renderBattleDps(container) {
    const b = ui.battle;
    if (!b || !container) return;
    clearNode(container);
    const sec = Math.max(0.5, b.combatElapsed);
    const sorted = [...b.allies].sort((a, b2) => b2.telemetry.dmgDealt - a.telemetry.dmgDealt);
    const maxDmg = Math.max(1, sorted[0]?.telemetry.dmgDealt || 1);

    for (const u of sorted) {
      const dps = Math.round(u.telemetry.dmgDealt / sec);
      const pct = Math.min(100, (u.telemetry.dmgDealt / maxDmg) * 100);
      container.appendChild(el('div', { className: 'dps-row tnum' }, [
        el('div', { className: 'row-between' }, [
          el('div', { className: 'row' }, [
            makeElemBadge(u.element),
            el('strong', { className: 'txt-sm', text: u.name })
          ]),
          el('span', { className: 'txt-sm txt-gold', text: `DPS ${dps}` })
        ]),
        el('div', { className: 'dps-bar-bg' }, [
          el('div', { className: 'dps-bar-fill', style: { width: `${pct.toFixed(1)}%` } })
        ]),
        el('div', { className: 'row-between txt-xs txt-muted' }, [
          el('span', { text: `総与ダメ ${u.telemetry.dmgDealt}` }),
          el('span', { text: `回復・障壁 ${u.telemetry.healing}` }),
          el('span', { text: `BREAK削り ${u.telemetry.breakDealt}` })
        ])
      ]));
    }
  }

  function syncBattleHud(force) {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;

    const boss = b.enemies.find((e) => e.isBoss);
    d.bHeader.classList.toggle('top-header-boss', Boolean(boss));
    d.waveLbl.textContent = `${b.stage.name}  WAVE ${b.waveIdx + 1}/${b.stage.wavesCount}${boss ? ' [BOSS]' : ''}`;
    const mm = String(Math.floor(b.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(b.elapsed % 60)).padStart(2, '0');
    d.runLbl.textContent = b.autoRepeat ? `周回#${b.runCount} ${mm}:${ss}` : `${mm}:${ss}`;

    // Turn-Order Forecast Bar (5 fitted chips — NEVER clips at right edge!)
    const order = G.BATTLE.forecastTurnOrder(b, 5);
    const sig = order.map((o) => `${o.unit.uid}:${o.isNow ? 1 : 0}`).join('|');
    if (force || sig !== d.lastTurnSig) {
      d.lastTurnSig = sig;
      clearNode(d.turnBar);
      d.turnBar.appendChild(el('span', { className: 'turn-order-label', text: '行動順' }));
      for (const item of order) {
        const elDef = G.CONFIG.ELEMENT_MAP.get(item.unit.element);
        d.turnBar.appendChild(el('span', {
          className: `turn-chip ${item.unit.isAlly ? 'is-ally' : 'is-enemy'}${item.isNow ? ' is-now' : ''}`
        }, [
          makeIcon(elDef ? elDef.iconIdx : 5, 'g-icon-sm'),
          el('span', { text: item.unit.name })
        ]));
      }
    }

    // BOSS Giant HUD
    if (boss && boss.alive) {
      d.bossHud.style.display = 'flex';
      d.bossNameEl.textContent = boss.broken ? `BOSS ${boss.name}  [BREAK中 +40%!]` : `BOSS ${boss.name}`;
      d.bossHpTxt.textContent = `HP ${boss.hp} / ${boss.maxHp}`;
      d.bossHpFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
      d.bossBrkFill.style.width = boss.broken ? '0%' : `${Math.max(0, (boss.breakVal / boss.breakMax) * 100).toFixed(1)}%`;
    } else {
      d.bossHud.style.display = 'none';
    }

    if (ui.battleTab === 'status') updateBattleUnitCards();
    if (ui.battleTab === 'log') syncBattleLogs();
    if (ui.battleTab === 'dps' && d.dpsWrap) renderBattleDps(d.dpsWrap);
    if (ui.battleInspectUid) renderBattleInspectOverlay();
    if (ui.battleTab === 'result' && d.repeatLbl) {
      d.repeatLbl.textContent = b.autoRepeat && b.repeatCountdown > 0
        ? `自動周回：${b.repeatCountdown.toFixed(1)}秒後に次の出撃へ…`
        : '';
    }
  }

  // =========================================================================
  // 3. PARTY & PRESETS SCREEN (編成)
  // =========================================================================
  function renderParty() {
    renderPartyTop();
    clearNode(bottomContentEl);

    // 4-Slot Active Party Strip
    const partyBar = el('div', { className: 'party-bar' });
    save.party.forEach((hid, slotIdx) => {
      const hDef = G.UNITS.HERO_MAP.get(hid);
      const elInfo = G.CONFIG.ELEMENT_MAP.get(hDef.element);
      const isSel = ui.partySelectedSlot === slotIdx;
      partyBar.appendChild(el('button', {
        type: 'button',
        className: `party-slot-btn${isSel ? ' is-selected' : ''}`,
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.partySelectedSlot = slotIdx;
          ui.partySelectedHeroId = hid;
          renderParty();
        }
      }, [
        el('div', { className: 'row', style: { gap: '3px' } }, [
          makeIcon(elInfo.iconIdx, 'g-icon-sm'),
          el('span', { className: 'txt-xs', style: { fontWeight: '700' }, text: hDef.name })
        ]),
        el('span', { className: 'txt-xs txt-muted', text: `枠${slotIdx + 1}` })
      ]));
    });

    // Sub-tabs + Top-Zone Detail Page Switcher (Operated cleanly from Bottom Zone!)
    const navRow = el('div', { className: 'row-between' }, [
      el('div', { className: 'sub-tabs', style: { width: '48%' } }, [
        el('button', {
          type: 'button', className: `btn-sprite btn-tab${ui.partySubTab === 'roster' ? ' is-active' : ''}`, text: '仲間一覧',
          onClick: () => { G.AUDIO.playSe('tap'); ui.partySubTab = 'roster'; renderParty(); }
        }),
        el('button', {
          type: 'button', className: `btn-sprite btn-tab${ui.partySubTab === 'presets' ? ' is-active' : ''}`, text: 'プリセット',
          onClick: () => { G.AUDIO.playSe('tap'); ui.partySubTab = 'presets'; renderParty(); }
        })
      ]),
      el('div', { className: 'filter-bar' }, [
        ['stats', '能力'], ['skills', '技'], ['gear', 'シナジー']
      ].map(([pid, lbl]) => el('button', {
        type: 'button',
        className: `pill-btn${ui.partyDetailPage === pid ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.partyDetailPage = pid;
          renderPartyTop();
          renderParty();
        }
      })))
    ]);

    bottomContentEl.appendChild(partyBar);
    bottomContentEl.appendChild(navRow);

    if (ui.partySubTab === 'roster') {
      // Element Filter Bar
      const fBar = el('div', { className: 'filter-bar' });
      fBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.partyElemFilter === 'all' ? ' is-active' : ''}`, text: '全属性',
        onClick: () => { G.AUDIO.playSe('tap'); ui.partyElemFilter = 'all'; renderParty(); }
      }));
      for (const e of G.CONFIG.ELEMENTS) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.partyElemFilter === e.id ? ' is-active' : ''}`, text: e.name,
          onClick: () => { G.AUDIO.playSe('tap'); ui.partyElemFilter = e.id; renderParty(); }
        }));
      }

      // Sorted Hero Roster (MANDATORY: Element -> Race -> Class -> Gojuon!)
      const sbox = createScrollBox('panel-log');
      const sorted = [...G.UNITS.HEROES]
        .filter((h) => ui.partyElemFilter === 'all' || h.element === ui.partyElemFilter)
        .sort(G.CONFIG.compareUnitOrder);

      for (const h of sorted) {
        const build = G.BATTLE.computeHeroBuild(save, h.id, save.party);
        const inPartyIdx = save.party.indexOf(h.id);
        const races = h.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
        const cls = G.CONFIG.CLASS_MAP.get(h.classId)?.name || '';

        const row = el('div', {
          className: `list-card${h.id === ui.partySelectedHeroId ? ' is-selected' : ''}`,
          dataset: { itemKey: h.id },
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.partySelectedHeroId = h.id;
            patchSelectionInPlace(sbox.viewport, h.id);
            renderPartyTop();
          }
        }, [
          makeElemBadge(h.element),
          el('div', { className: 'list-card-body' }, [
            el('div', { className: 'row-between' }, [
              el('span', { className: 'list-card-title', text: h.name }),
              el('span', { className: 'txt-xs tnum txt-gold', text: `戦力 ${build.power}` })
            ]),
            el('div', { className: 'list-card-sub', text: `${races} / ${cls}` })
          ]),
          el('button', {
            type: 'button',
            className: `btn-sprite ${inPartyIdx >= 0 ? 'btn-cobalt' : 'btn-emerald'}`,
            text: inPartyIdx >= 0 ? `枠${inPartyIdx + 1}編成中` : `枠${ui.partySelectedSlot + 1}へ配置`,
            onClick: (ev) => {
              ev.stopPropagation();
              ev.currentTarget.focus({ preventScroll: true });
              const curIdx = save.party.indexOf(h.id);
              if (curIdx >= 0) {
                // Swap slot positions cleanly!
                const tmp = save.party[ui.partySelectedSlot];
                save.party[ui.partySelectedSlot] = h.id;
                save.party[curIdx] = tmp;
              } else {
                save.party[ui.partySelectedSlot] = h.id;
              }
              ui.partySelectedHeroId = h.id;
              G.AUDIO.playSe('equip');
              G.SECURITY.saveGame(save);
              showToast(`${h.name}を枠${ui.partySelectedSlot + 1}に編成しました`);
              const topScroll = sbox.getScrollTop();
              renderParty();
              // Note: only 6 heroes so fits cleanly; scroll preserved on selection!
              void topScroll;
            }
          })
        ]);
        sbox.viewport.appendChild(row);
      }

      bottomContentEl.appendChild(fBar);
      bottomContentEl.appendChild(sbox.el);
      sbox.sync();
      return;
    }

    // Presets Sub-tab (6 full party + equips presets!)
    const sbox = createScrollBox('panel-log');
    save.presets.forEach((pr, idx) => {
      const names = pr.party ? pr.party.map((id) => G.UNITS.HERO_MAP.get(id)?.name).join('・') : '（未登録）';
      const card = el('div', {
        className: `list-card${idx === ui.partySelectedPreset ? ' is-selected' : ''}`,
        dataset: { itemKey: String(idx) },
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.partySelectedPreset = idx;
          patchSelectionInPlace(sbox.viewport, String(idx));
          nameInput.value = save.presets[idx].name;
        }
      }, [
        makeStdBadge(`P${idx + 1}`, pr.party ? 1 : 0),
        el('div', { className: 'list-card-body' }, [
          el('div', { className: 'list-card-title', text: pr.name }),
          el('div', { className: 'list-card-sub', text: names })
        ])
      ]);
      sbox.viewport.appendChild(card);
    });

    const curPreset = save.presets[ui.partySelectedPreset];
    const nameInput = el('input', {
      type: 'text', className: 'text-input-box', maxLength: 14,
      value: curPreset.name, placeholder: 'プリセット名'
    });

    const presetBtns = el('div', { className: 'row' }, [
      el('button', {
        type: 'button', className: 'btn-sprite btn-primary grow', text: '現在を保存',
        onClick: () => {
          const cleanName = (nameInput.value || '').trim().slice(0, 14) || `編成 ${ui.partySelectedPreset + 1}`;
          const eqSnap = {};
          for (const hid of save.party) eqSnap[hid] = { ...save.heroes[hid].equips };
          save.presets[ui.partySelectedPreset] = { name: cleanName, party: [...save.party], equips: eqSnap };
          G.AUDIO.playSe('confirm');
          G.SECURITY.saveGame(save);
          showToast(`プリセット「${cleanName}」に編成と装備を保存しました`);
          renderParty();
        }
      }),
      el('button', {
        type: 'button', className: 'btn-sprite btn-emerald grow', text: '呼び出す',
        onClick: () => {
          const p = save.presets[ui.partySelectedPreset];
          if (!p || !p.party) { showToast('このスロットは未登録です'); return; }
          save.party = [...p.party];
          // Restore saved equips cleanly (unequipping conflicting heroes first!)
          if (p.equips) {
            const invSet = new Set(save.inventory.map((i) => i.uid));
            const claimed = new Set();
            for (const hid of save.party) {
              const target = save.heroes[hid].equips;
              const snap = p.equips[hid] || {};
              for (const sl of G.CONFIG.EQUIP_SLOTS) {
                const uid = snap[sl.id];
                if (uid && invSet.has(uid) && !claimed.has(uid)) {
                  // Detach from any other hero holding it
                  for (const oh of G.UNITS.HEROES) {
                    if (save.heroes[oh.id].equips[sl.id] === uid) save.heroes[oh.id].equips[sl.id] = null;
                  }
                  target[sl.id] = uid;
                  claimed.add(uid);
                } else {
                  target[sl.id] = null;
                }
              }
            }
          }
          ui.partySelectedHeroId = save.party[0];
          G.AUDIO.playSe('equip');
          G.SECURITY.saveGame(save);
          showToast(`「${p.name}」の編成と装備を呼び出しました`);
          renderParty();
        }
      })
    ]);

    bottomContentEl.appendChild(sbox.el);
    bottomContentEl.appendChild(nameInput);
    bottomContentEl.appendChild(presetBtns);
    sbox.sync();
  }

  function renderPartyTop() {
    clearNode(topZoneEl);
    const hDef = G.UNITS.HERO_MAP.get(ui.partySelectedHeroId) || G.UNITS.HEROES[0];
    const build = G.BATTLE.computeHeroBuild(save, hDef.id, save.party);
    const races = hDef.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
    const cls = G.CONFIG.CLASS_MAP.get(hDef.classId)?.name || '';

    const header = el('div', { className: 'top-header' }, [
      el('div', { className: 'row' }, [
        makeElemBadge(hDef.element),
        el('strong', { className: 'txt-md txt-gold', text: hDef.name }),
        el('span', { className: 'txt-xs txt-muted', text: `${races} / ${cls}` })
      ]),
      el('span', { className: 'txt-sm tnum txt-gold', text: `戦闘力 ${build.power}` })
    ]);

    const body = el('div', { className: 'top-body' });

    // Top showcase strip (Animated Sprite + Key summary)
    const stageBox = el('div', { className: 'sprite-stage-box' });
    const cv = el('canvas');
    stageBox.appendChild(cv);
    ui.showcaseCanvas = cv;
    ui.showcaseSpriteKey = hDef.spriteKey;

    const topRow = el('div', { className: 'row', style: { alignItems: 'stretch' } }, [
      stageBox,
      el('div', { className: 'panel-md col grow', style: { justifyContent: 'center' } }, [
        el('div', { className: 'txt-sm txt-gold', text: hDef.title }),
        el('div', { className: 'txt-xs txt-muted', text: `編成状態：${save.party.includes(hDef.id) ? '出撃メンバー' : '待機中'}` }),
        el('div', { className: 'txt-xs', text: `発動セット：${build.activeSets.length ? build.activeSets.map((s) => `${s.set.name}(${s.tier})`).join('・') : 'なし'}` }),
        el('div', { className: 'txt-xs txt-ok', text: `編成合計戦力：${G.BATTLE.computePartyPower(save, save.party)}` })
      ])
    ]);
    body.appendChild(topRow);

    if (ui.partyDetailPage === 'stats') {
      const panel = el('div', { className: 'panel-lg col grow' });
      const sg = el('div', { className: 'stat-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        const eq = build.equipStats[k] || 0;
        sg.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('strong', { text: eq > 0 ? `${build.stats[k]}(+${eq})` : String(build.stats[k]) })
        ]));
      }
      panel.appendChild(sg);

      panel.appendChild(el('div', { className: 'txt-xs txt-gold', style: { marginTop: '3px' }, text: '属性耐性' }));
      const rg = el('div', { className: 'res-grid tnum' });
      for (const e of G.CONFIG.ELEMENTS) {
        const v = build.elemRes[e.id] || 0;
        rg.appendChild(el('div', { className: 'res-chip' }, [
          el('span', { style: { color: e.color, fontWeight: '700' }, text: e.name }),
          el('span', { className: v > 0 ? 'txt-ok' : (v < 0 ? 'txt-danger' : 'txt-muted'), text: `${v > 0 ? '+' : ''}${v}%` })
        ]));
      }
      panel.appendChild(rg);

      const stResTxt = Object.entries(build.statusRes)
        .filter(([, v]) => v)
        .map(([k, v]) => `${G.CONFIG.STATUS_MAP.get(k)?.name || k}+${v}%`).join(' / ') || 'なし';
      panel.appendChild(el('div', { className: 'txt-xs txt-muted', text: `状態異常耐性：${stResTxt}` }));

      // Selected Stage Growth Cap comparison (eliminates dead space + helps planning!)
      const refStage = G.WORLD.STAGE_MAP.get(ui.homeStageId) || G.WORLD.STAGES[0];
      const caps = G.CONFIG.getHeroStageCaps(hDef, refStage.areaId, refStage.stageNum);
      const baseSt = save.heroes[hDef.id].stats;
      const capLine = G.CONFIG.STAT_KEYS.map((k) => `${G.CONFIG.STAT_LABELS[k]}${baseSt[k]}/${caps[k]}`).join(' ');
      panel.appendChild(el('div', { className: 'stat-cell col', style: { alignItems: 'flex-start', gap: '2px', marginTop: 'auto' } }, [
        el('span', { className: 'txt-xs txt-gold', text: `基礎成長（目標：${refStage.shortName} 上限）` }),
        el('span', { className: 'txt-xs tnum txt-muted', text: capLine })
      ]));
      body.appendChild(panel);
    } else if (ui.partyDetailPage === 'skills') {
      const panel = el('div', { className: 'panel-lg col grow', style: { gap: '4px' } });
      for (const sk of hDef.skills) {
        const typeTxt = sk.dmgType === 'phys' ? '物理' : (sk.dmgType === 'mag' ? '魔法' : '補助');
        const multTxt = sk.mult > 0 ? `${typeTxt} ${Math.round(sk.mult * 100)}%${sk.hits > 1 ? `×${sk.hits}` : ''}` : '補助';
        panel.appendChild(el('div', { className: 'stat-cell col', style: { alignItems: 'stretch', gap: '1px' } }, [
          el('div', { className: 'row-between' }, [
            el('strong', { className: 'txt-xs txt-gold', text: `技${sk.tier}「${sk.name}」` }),
            el('span', { className: 'txt-xs tnum txt-info', text: `${multTxt} / CT${sk.ct}` })
          ]),
          el('div', { className: 'txt-xs', text: sk.desc })
        ]));
      }
      body.appendChild(panel);
    } else {
      const panel = el('div', { className: 'panel-lg col grow', style: { gap: '4px' } });
      const invMap = new Map(save.inventory.map((i) => [i.uid, i]));
      const hEq = save.heroes[hDef.id].equips;
      panel.appendChild(el('div', { className: 'txt-xs txt-gold', text: '装備中の武具' }));
      const eqGrid = el('div', { className: 'battle-unit-grid' });
      for (const sl of G.CONFIG.EQUIP_SLOTS) {
        const item = hEq[sl.id] ? invMap.get(hEq[sl.id]) : null;
        const tpl = item ? G.WORLD.EQUIP_TPL_MAP.get(item.tplId) : null;
        eqGrid.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'txt-muted', text: sl.name }),
          el('span', { className: item ? 'txt-gold' : 'txt-muted', text: item && tpl ? `[${item.quality}]${tpl.name}` : '未装備' })
        ]));
      }
      panel.appendChild(eqGrid);

      const syns = G.BATTLE.getActiveSynergies(save.party);
      panel.appendChild(el('div', { className: 'txt-xs txt-gold', style: { marginTop: '3px' }, text: `発動中の編成シナジー（${syns.length}件）` }));
      if (!syns.length) {
        panel.appendChild(el('div', { className: 'txt-xs txt-muted', text: '現在発動しているシナジーはありません。属性・種族・クラスを組み合わせてみましょう。' }));
      } else {
        for (const syn of syns.slice(0, 4)) {
          panel.appendChild(el('div', { className: 'txt-xs txt-ok', text: `・${syn.name}：${syn.effectText}` }));
        }
      }
      body.appendChild(panel);
    }

    topZoneEl.appendChild(header);
    topZoneEl.appendChild(body);
  }

  // =========================================================================
  // 4. EQUIPMENT, BULK SELL & AUTO-SELL SCREEN (装備)
  // =========================================================================
  function getEquippedOwnerMap() {
    const map = new Map();
    for (const h of G.UNITS.HEROES) {
      const eq = save.heroes[h.id].equips;
      for (const sl of G.CONFIG.EQUIP_SLOTS) {
        if (eq[sl.id]) map.set(eq[sl.id], h.id);
      }
    }
    return map;
  }

  function getSortedInventory() {
    return [...save.inventory].map((item) => {
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(item.tplId);
      return { item, tpl, category: tpl.category, slot: tpl.slot, dropOrder: tpl.dropOrder, quality: item.quality, name: tpl.name };
    }).sort(G.CONFIG.compareEquipOrder);
  }

  function renderEquip(preserveScrollTop) {
    renderEquipTop();
    clearNode(bottomContentEl);

    // Hero Selector Strip (choose which hero to equip)
    const heroStrip = el('div', { className: 'filter-bar' });
    for (const h of G.UNITS.HEROES) {
      const act = h.id === ui.equipHeroId;
      heroStrip.appendChild(el('button', {
        type: 'button',
        className: `pill-btn${act ? ' is-active' : ''}`,
        text: h.name,
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.equipHeroId = h.id;
          renderEquip();
        }
      }));
    }

    // Sub-tabs: 装備一覧 / 一括売却 / 自動売却
    const tabs = el('div', { className: 'sub-tabs' }, [
      ['list', '装備一覧'], ['bulk', '一括売却'], ['auto', '自動売却']
    ].map(([id, lbl]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.equipSubTab === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        G.AUDIO.playSe('tap');
        ui.equipSubTab = id;
        ui.equipBulkSelected.clear();
        renderEquip();
      }
    })));

    bottomContentEl.appendChild(heroStrip);
    bottomContentEl.appendChild(tabs);

    const ownerMap = getEquippedOwnerMap();

    if (ui.equipSubTab === 'list') {
      const fBar = el('div', { className: 'filter-bar' });
      fBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.equipSlotFilter === 'all' ? ' is-active' : ''}`, text: '全部位',
        onClick: () => { G.AUDIO.playSe('tap'); ui.equipSlotFilter = 'all'; renderEquip(); }
      }));
      for (const sl of G.CONFIG.EQUIP_SLOTS) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.equipSlotFilter === sl.id ? ' is-active' : ''}`, text: sl.name,
          onClick: () => { G.AUDIO.playSe('tap'); ui.equipSlotFilter = sl.id; renderEquip(); }
        }));
      }
      for (const q of G.CONFIG.QUALITIES) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.equipQualityFilter === q.id ? ' is-active' : ''}`, text: q.name,
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.equipQualityFilter = ui.equipQualityFilter === q.id ? 'all' : q.id;
            renderEquip();
          }
        }));
      }

      const list = getSortedInventory().filter((x) =>
        (ui.equipSlotFilter === 'all' || x.slot === ui.equipSlotFilter) &&
        (ui.equipQualityFilter === 'all' || x.quality === ui.equipQualityFilter)
      );

      if (list.length && !list.some((x) => x.item.uid === ui.equipSelectedUid)) {
        ui.equipSelectedUid = list[0].item.uid;
        renderEquipTop();
      }

      const sbox = createScrollBox('panel-log');
      if (!list.length) {
        sbox.viewport.appendChild(el('div', { className: 'txt-xs txt-muted', style: { padding: '12px', textAlign: 'center' }, text: '条件に一致する装備がありません。' }));
      }
      for (const entry of list) {
        const it = entry.item;
        const tpl = entry.tpl;
        const slDef = G.CONFIG.SLOT_MAP.get(tpl.slot);
        const ownerId = ownerMap.get(it.uid);
        const ownerName = ownerId ? G.UNITS.HERO_MAP.get(ownerId)?.name : null;

        const row = el('button', {
          type: 'button',
          className: `list-card${it.uid === ui.equipSelectedUid ? ' is-selected' : ''}`,
          dataset: { itemKey: it.uid },
          onClick: (ev) => {
            ev.currentTarget.focus({ preventScroll: true });
            G.AUDIO.playSe('tap');
            ui.equipSelectedUid = it.uid;
            patchSelectionInPlace(sbox.viewport, it.uid);
            renderEquipTop();
            refreshEquipActions();
          }
        }, [
          makeQualityBadge(it.quality),
          makeIcon(slDef.iconIdx, 'g-icon-sm'),
          el('div', { className: 'list-card-body' }, [
            el('div', { className: 'row-between' }, [
              el('span', { className: 'list-card-title', text: tpl.name }),
              it.locked ? makeIcon(27, 'g-icon-sm') : null
            ]),
            el('div', { className: 'row-between list-card-sub' }, [
              el('span', { text: `${G.WORLD.SET_MAP.get(tpl.setId)?.name || ''}` }),
              ownerName ? el('span', { className: 'txt-ok', text: `${ownerName} 装備中` }) : el('span', { className: 'txt-muted', text: slDef.name })
            ])
          ])
        ]);
        sbox.viewport.appendChild(row);
      }

      const actionBar = el('div', { className: 'row' });
      function refreshEquipActions() {
        clearNode(actionBar);
        const sel = save.inventory.find((i) => i.uid === ui.equipSelectedUid);
        if (!sel) return;
        const tpl = G.WORLD.EQUIP_TPL_MAP.get(sel.tplId);
        const curHeroEq = save.heroes[ui.equipHeroId].equips;
        const isEquippedByHero = curHeroEq[tpl.slot] === sel.uid;
        const qDef = G.CONFIG.QUALITY_MAP.get(sel.quality);

        actionBar.appendChild(el('button', {
          type: 'button',
          className: `btn-sprite ${isEquippedByHero ? 'btn-secondary' : 'btn-primary'} grow`,
          text: isEquippedByHero ? '外す' : `${G.UNITS.HERO_MAP.get(ui.equipHeroId).name}に装備`,
          onClick: () => {
            const topY = sbox.getScrollTop();
            if (isEquippedByHero) {
              curHeroEq[tpl.slot] = null;
              G.AUDIO.playSe('cancel');
              showToast(`${tpl.name}を外しました`);
            } else {
              // If worn by someone else, swap cleanly
              for (const oh of G.UNITS.HEROES) {
                if (save.heroes[oh.id].equips[tpl.slot] === sel.uid) save.heroes[oh.id].equips[tpl.slot] = null;
              }
              curHeroEq[tpl.slot] = sel.uid;
              G.AUDIO.playSe('equip');
              showToast(`${G.UNITS.HERO_MAP.get(ui.equipHeroId).name}に${tpl.name}を装備しました`);
            }
            G.SECURITY.saveGame(save);
            renderEquip(topY);
          }
        }));

        actionBar.appendChild(el('button', {
          type: 'button', className: 'btn-sprite btn-cobalt',
          text: sel.locked ? 'ロック解除' : 'ロック',
          onClick: () => {
            const topY = sbox.getScrollTop();
            sel.locked = !sel.locked;
            G.AUDIO.playSe('tap');
            G.SECURITY.saveGame(save);
            renderEquip(topY);
          }
        }));

        const canSell = !ownerMap.has(sel.uid) && !sel.locked && sel.quality !== 'UR';
        actionBar.appendChild(el('button', {
          type: 'button', className: 'btn-sprite btn-sm', disabled: !canSell,
          text: `売却(+${qDef.sellMedal})`,
          onClick: () => {
            if (!canSell) return;
            const topY = sbox.getScrollTop();
            save.inventory = save.inventory.filter((i) => i.uid !== sel.uid);
            save.equipMedals += qDef.sellMedal;
            ui.equipSelectedUid = null;
            G.AUDIO.playSe('sell');
            G.SECURITY.saveGame(save);
            showToast(`売却して装備メダル +${qDef.sellMedal} を獲得`);
            renderEquip(topY);
          }
        }));
      }

      refreshEquipActions();
      bottomContentEl.appendChild(fBar);
      bottomContentEl.appendChild(sbox.el);
      bottomContentEl.appendChild(actionBar);
      if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
      else sbox.sync();
      return;
    }

    if (ui.equipSubTab === 'bulk') {
      // Sellable candidates: strictly excludes equipped, locked, AND UR!
      const sellable = getSortedInventory().filter((x) => !ownerMap.has(x.item.uid) && !x.item.locked && x.quality !== 'UR');

      const quickBar = el('div', { className: 'filter-bar' }, [
        ['N', 'N選択'], ['R', 'R以下'], ['SR', 'SR以下'], ['clear', '解除']
      ].map(([mode, lbl]) => el('button', {
        type: 'button', className: 'pill-btn', text: lbl,
        onClick: () => {
          G.AUDIO.playSe('tap');
          ui.equipBulkSelected.clear();
          if (mode !== 'clear') {
            const maxOrd = G.CONFIG.QUALITY_MAP.get(mode).order;
            for (const x of sellable) {
              if (G.CONFIG.QUALITY_MAP.get(x.quality).order <= maxOrd) ui.equipBulkSelected.add(x.item.uid);
            }
          }
          renderEquip();
        }
      })));

      const sbox = createScrollBox('panel-log');
      if (!sellable.length) {
        sbox.viewport.appendChild(el('div', { className: 'txt-xs txt-muted', style: { padding: '12px', textAlign: 'center' }, text: '売却可能な装備がありません（装備中・ロック・URは保護されています）' }));
      }
      for (const x of sellable) {
        const checked = ui.equipBulkSelected.has(x.item.uid);
        const qDef = G.CONFIG.QUALITY_MAP.get(x.quality);
        const row = el('button', {
          type: 'button',
          className: `list-card${checked ? ' is-selected' : ''}`,
          dataset: { itemKey: x.item.uid },
          onClick: (ev) => {
            ev.currentTarget.focus({ preventScroll: true });
            G.AUDIO.playSe('tap');
            if (ui.equipBulkSelected.has(x.item.uid)) ui.equipBulkSelected.delete(x.item.uid);
            else ui.equipBulkSelected.add(x.item.uid);
            ev.currentTarget.classList.toggle('is-selected', ui.equipBulkSelected.has(x.item.uid));
            ui.equipSelectedUid = x.item.uid;
            renderEquipTop();
            updateBulkCta();
          }
        }, [
          makeQualityBadge(x.quality),
          el('div', { className: 'list-card-body' }, [
            el('div', { className: 'list-card-title', text: x.tpl.name }),
            el('div', { className: 'list-card-sub tnum', text: `売却値：装備メダル +${qDef.sellMedal}` })
          ]),
          el('span', { className: checked ? 'txt-xs txt-gold' : 'txt-xs txt-muted', text: checked ? '選択中' : '未選択' })
        ]);
        sbox.viewport.appendChild(row);
      }

      const sellBtn = el('button', { type: 'button', className: 'btn-sprite btn-primary', style: { width: '100%' } });
      function updateBulkCta() {
        let count = 0, medals = 0;
        for (const x of sellable) {
          if (ui.equipBulkSelected.has(x.item.uid)) {
            count++;
            medals += G.CONFIG.QUALITY_MAP.get(x.quality).sellMedal;
          }
        }
        sellBtn.disabled = count === 0;
        sellBtn.textContent = count > 0 ? `${count}件を一括売却（装備メダル +${medals}）` : '売却する装備を選択してください';
      }
      sellBtn.addEventListener('click', () => {
        if (ui.equipBulkSelected.size === 0) return;
        let medals = 0, count = 0;
        save.inventory = save.inventory.filter((it) => {
          if (ui.equipBulkSelected.has(it.uid) && !ownerMap.has(it.uid) && !it.locked && it.quality !== 'UR') {
            medals += G.CONFIG.QUALITY_MAP.get(it.quality).sellMedal;
            count++;
            return false;
          }
          return true;
        });
        save.equipMedals += medals;
        ui.equipBulkSelected.clear();
        G.AUDIO.playSe('sell');
        G.SECURITY.saveGame(save);
        showToast(`${count}件を売却！ 装備メダル +${medals}`);
        renderEquip();
      });
      updateBulkCta();

      bottomContentEl.appendChild(quickBar);
      bottomContentEl.appendChild(sbox.el);
      bottomContentEl.appendChild(sellBtn);
      sbox.sync();
      return;
    }

    // Auto-Sell Sub-tab
    const panel = el('div', { className: 'panel-lg col grow', style: { gap: '8px' } }, [
      el('div', { className: 'row-between' }, [
        el('strong', { className: 'txt-sm txt-gold', text: '獲得時の自動売却' }),
        el('button', {
          type: 'button',
          className: `btn-sprite ${save.autoSell.enabled ? 'btn-emerald' : 'btn-secondary'}`,
          text: save.autoSell.enabled ? '自動売却：ON' : '自動売却：OFF',
          onClick: () => {
            G.AUDIO.playSe('confirm');
            save.autoSell.enabled = !save.autoSell.enabled;
            G.SECURITY.saveGame(save);
            renderEquip();
          }
        })
      ]),
      el('div', { className: 'txt-xs txt-muted', text: '自動売却する品質の上限（指定品質以下を自動で装備メダルへ変換）' }),
      el('div', { className: 'row' }, ['N', 'R', 'SR', 'SSR'].map((q) => el('button', {
        type: 'button',
        className: `btn-sprite btn-tab${save.autoSell.maxQuality === q ? ' is-active' : ''}`,
        text: `${q}以下`,
        onClick: () => {
          G.AUDIO.playSe('tap');
          save.autoSell.maxQuality = q;
          G.SECURITY.saveGame(save);
          renderEquip();
        }
      }))),
      el('div', { className: 'stat-cell col', style: { alignItems: 'flex-start', gap: '3px', padding: '6px 8px' } }, [
        el('div', { className: 'txt-xs txt-ok', text: '安全保護：UR装備は常に自動売却の対象外です。' }),
        el('div', { className: 'txt-xs txt-muted', text: '装備中およびロック済みの装備も一括売却・自動売却から保護されます。' })
      ])
    ]);
    bottomContentEl.appendChild(panel);
  }

  function renderEquipTop() {
    clearNode(topZoneEl);
    const hDef = G.UNITS.HERO_MAP.get(ui.equipHeroId) || G.UNITS.HEROES[0];
    const build = G.BATTLE.computeHeroBuild(save, hDef.id, save.party);
    const invMap = new Map(save.inventory.map((i) => [i.uid, i]));

    const header = el('div', { className: 'top-header' }, [
      el('div', { className: 'row' }, [
        makeElemBadge(hDef.element),
        el('strong', { className: 'txt-sm txt-gold', text: `${hDef.name}の装備` }),
        el('span', { className: 'txt-xs tnum', text: `戦力 ${build.power}` })
      ]),
      el('div', { className: 'row txt-xs tnum' }, [
        makeIcon(26, 'g-icon-sm'),
        el('span', { className: 'txt-gold', text: `装備メダル ${save.equipMedals}` })
      ])
    ]);

    const body = el('div', { className: 'top-body' });

    // Current 4-slot summary for selected hero
    const eqRow = el('div', { className: 'battle-unit-grid' });
    for (const sl of G.CONFIG.EQUIP_SLOTS) {
      const uid = save.heroes[hDef.id].equips[sl.id];
      const item = uid ? invMap.get(uid) : null;
      const tpl = item ? G.WORLD.EQUIP_TPL_MAP.get(item.tplId) : null;
      eqRow.appendChild(el('div', { className: 'stat-cell' }, [
        el('span', { className: 'txt-muted', text: sl.name }),
        el('span', { className: item ? 'txt-gold' : 'txt-muted', text: item && tpl ? `[${item.quality}]${tpl.name}` : '未装備' })
      ]));
    }
    body.appendChild(eqRow);

    // Selected Item Comparison Card
    const sel = save.inventory.find((i) => i.uid === ui.equipSelectedUid);
    if (sel) {
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(sel.tplId);
      const sDef = G.WORLD.SET_MAP.get(tpl.setId);
      const candStats = G.WORLD.getEquipStats(sel.tplId, sel.quality);
      const curUid = save.heroes[hDef.id].equips[tpl.slot];
      const curItem = curUid ? invMap.get(curUid) : null;
      const curStats = curItem ? G.WORLD.getEquipStats(curItem.tplId, curItem.quality) : { hp: 0, atk: 0, matk: 0, def: 0, mdef: 0, spd: 0 };

      const sg = el('div', { className: 'stat-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        const val = candStats[k] || 0;
        const diff = val - (curStats[k] || 0);
        if (val === 0 && diff === 0) continue;
        sg.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('span', {}, [
            el('strong', { text: `+${val} ` }),
            curUid !== sel.uid && diff !== 0
              ? el('span', { className: diff > 0 ? 'txt-ok' : 'txt-danger', text: `(${formatDelta(diff)})` })
              : null
          ])
        ]));
      }

      const setCounts = G.BATTLE.getHeroSetCounts(save, hDef.id);
      const cnt = setCounts.get(tpl.setId) || 0;

      // Compute exact Before -> After Hero Total Combat Power delta!
      let nextPower = build.power;
      if (curUid !== sel.uid) {
        const prevSlotVal = save.heroes[hDef.id].equips[tpl.slot];
        save.heroes[hDef.id].equips[tpl.slot] = sel.uid;
        nextPower = G.BATTLE.computeHeroBuild(save, hDef.id, save.party).power;
        save.heroes[hDef.id].equips[tpl.slot] = prevSlotVal;
      }
      const pDiff = nextPower - build.power;

      body.appendChild(el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between' } }, [
        el('div', { className: 'col', style: { gap: '4px' } }, [
          el('div', { className: 'row-between' }, [
            el('div', { className: 'row' }, [
              makeQualityBadge(sel.quality),
              el('strong', { className: 'txt-sm txt-gold', text: tpl.name })
            ]),
            el('span', { className: 'txt-xs txt-muted', text: `入手：${tpl.dropText}` })
          ]),
          el('div', { className: 'stat-cell tnum' }, [
            el('span', { className: 'txt-muted', text: `${hDef.name} 装備時戦闘力` }),
            el('strong', { className: pDiff > 0 ? 'txt-ok' : (pDiff < 0 ? 'txt-danger' : 'txt-gold'), text: curUid === sel.uid ? `${build.power}（現在装備中）` : `${build.power} → ${nextPower} (${formatDelta(pDiff)})` })
          ]),
          sg
        ]),
        sDef ? el('div', { className: 'col', style: { gap: '2px', borderTop: '1px solid #4a3a29', paddingTop: '4px' } }, [
          el('div', { className: 'txt-xs txt-gold', text: `セット「${sDef.name}」（現在 ${cnt}/4）` }),
          el('div', { className: cnt >= 2 ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: `2箇所：${sDef.bonus2Text}` }),
          el('div', { className: cnt >= 4 ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: `4箇所：${sDef.bonus4Text}` })
        ]) : null
      ]));
    } else {
      body.appendChild(el('div', { className: 'panel-md col grow', style: { justifyContent: 'center', alignItems: 'center' } }, [
        el('span', { className: 'txt-xs txt-muted', text: '装備を選択すると性能と比較が表示されます' })
      ]));
    }

    topZoneEl.appendChild(header);
    topZoneEl.appendChild(body);
  }

  // =========================================================================
  // 5. EXCHANGE SHOP SCREEN (交換所 — High-rate Normal Exclusive UR Set)
  // =========================================================================
  function renderExchange() {
    renderExchangeTop();
    clearNode(bottomContentEl);

    const sbox = createScrollBox('panel-log');
    for (const ex of G.WORLD.EXCHANGE_ITEMS) {
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(ex.tplId);
      const slDef = G.CONFIG.SLOT_MAP.get(tpl.slot);
      const owned = save.inventory.filter((i) => i.tplId === ex.tplId && i.quality === ex.quality).length;

      sbox.viewport.appendChild(el('button', {
        type: 'button',
        className: `list-card${ex.id === ui.exchangeSelectedId ? ' is-selected' : ''}`,
        dataset: { itemKey: ex.id },
        onClick: (ev) => {
          ev.currentTarget.focus({ preventScroll: true });
          G.AUDIO.playSe('tap');
          ui.exchangeSelectedId = ex.id;
          patchSelectionInPlace(sbox.viewport, ex.id);
          renderExchangeTop();
          updateExchangeCta();
        }
      }, [
        makeQualityBadge(ex.quality),
        makeIcon(slDef.iconIdx, 'g-icon-sm'),
        el('div', { className: 'list-card-body' }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'list-card-title', text: tpl.name }),
            el('span', { className: 'txt-xs txt-muted tnum', text: `所持 ${owned}` })
          ]),
          el('div', { className: 'row-between list-card-sub tnum' }, [
            el('span', { text: `${slDef.name} / 異界の秘宝` }),
            el('span', { className: save.otherworldMedals >= ex.cost ? 'txt-gold' : 'txt-danger', text: `異界メダル ${ex.cost}` })
          ])
        ])
      ]));
    }

    const buyBtn = el('button', { type: 'button', className: 'btn-sprite btn-primary', style: { width: '100%' } });
    function updateExchangeCta() {
      const ex = G.WORLD.EXCHANGE_ITEMS.find((x) => x.id === ui.exchangeSelectedId);
      if (!ex) return;
      const canBuy = save.otherworldMedals >= ex.cost;
      buyBtn.disabled = !canBuy;
      buyBtn.textContent = canBuy
        ? `異界メダル ${ex.cost} で交換する`
        : `異界メダルが ${ex.cost - save.otherworldMedals} 足りません`;
    }
    buyBtn.addEventListener('click', () => {
      const ex = G.WORLD.EXCHANGE_ITEMS.find((x) => x.id === ui.exchangeSelectedId);
      if (!ex || save.otherworldMedals < ex.cost) return;
      save.otherworldMedals -= ex.cost;
      const uid = `eq_${save.nextEquipSeq++}`;
      save.inventory.push({ uid, tplId: ex.tplId, quality: ex.quality, locked: true });
      if (!save.encyclopedia.equips.includes(ex.tplId)) save.encyclopedia.equips.push(ex.tplId);
      G.AUDIO.playSe('victory');
      G.SECURITY.saveGame(save);
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(ex.tplId);
      showToast(`UR「${tpl.name}」を交換しました！（保護ロック済）`);
      renderExchange();
    });
    updateExchangeCta();

    bottomContentEl.appendChild(sbox.el);
    bottomContentEl.appendChild(buyBtn);
    sbox.sync();
  }

  function renderExchangeTop() {
    clearNode(topZoneEl);
    const ex = G.WORLD.EXCHANGE_ITEMS.find((x) => x.id === ui.exchangeSelectedId) || G.WORLD.EXCHANGE_ITEMS[0];
    const tpl = G.WORLD.EQUIP_TPL_MAP.get(ex.tplId);
    const sDef = G.WORLD.SET_MAP.get(tpl.setId);
    const stats = G.WORLD.getEquipStats(ex.tplId, ex.quality);
    const owned = save.inventory.filter((i) => i.tplId === ex.tplId && i.quality === ex.quality).length;

    const header = el('div', { className: 'top-header' }, [
      el('strong', { className: 'txt-md txt-gold', text: '異界交換所' }),
      el('div', { className: 'row txt-xs tnum' }, [
        makeIcon(25, 'g-icon-sm'),
        el('span', { className: 'txt-gold', text: `異界メダル ${save.otherworldMedals}` }),
        makeIcon(26, 'g-icon-sm'),
        el('span', { className: 'txt-muted', text: `装備メダル ${save.equipMedals}` })
      ])
    ]);

    const sg = el('div', { className: 'stat-grid tnum' });
    for (const k of G.CONFIG.STAT_KEYS) {
      if (!stats[k]) continue;
      sg.appendChild(el('div', { className: 'stat-cell' }, [
        el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
        el('strong', { className: 'txt-gold', text: `+${stats[k]}` })
      ]));
    }

    const ratio = Math.min(100, Math.round((save.otherworldMedals / ex.cost) * 100));
    const setCollection = el('div', { className: 'battle-unit-grid' }, G.WORLD.EXCHANGE_ITEMS.map((itemEx) => {
      const t = G.WORLD.EQUIP_TPL_MAP.get(itemEx.tplId);
      const slName = G.CONFIG.SLOT_MAP.get(t.slot).name;
      const hasIt = save.inventory.some((i) => i.tplId === itemEx.tplId && i.quality === 'UR');
      return el('div', { className: 'stat-cell' }, [
        el('span', { className: 'txt-muted', text: slName }),
        el('span', { className: hasIt ? 'txt-ok' : 'txt-muted', text: hasIt ? '所持済' : `${itemEx.cost}枚` })
      ]);
    }));

    const body = el('div', { className: 'top-body' }, [
      el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between' } }, [
        el('div', { className: 'col', style: { gap: '4px' } }, [
          el('div', { className: 'row-between' }, [
            el('div', { className: 'row' }, [
              makeQualityBadge(ex.quality),
              el('strong', { className: 'txt-md txt-gold', text: tpl.name })
            ]),
            el('span', { className: 'txt-xs txt-muted tnum', text: `所持数 ${owned}` })
          ]),
          el('div', { className: 'txt-xs txt-muted', text: `区分：一般 ／ 部位：${G.CONFIG.SLOT_MAP.get(tpl.slot).name} ／ 交換レート：異界メダル ${ex.cost}` }),
          sg
        ]),
        el('div', { className: 'col', style: { gap: '2px' } }, [
          el('div', { className: 'txt-xs txt-gold', text: `セット効果「${sDef.name}」` }),
          el('div', { className: 'txt-xs', text: `2箇所：${sDef.bonus2Text}` }),
          el('div', { className: 'txt-xs', text: `4箇所：${sDef.bonus4Text}` })
        ]),
        el('div', { className: 'col', style: { gap: '3px', borderTop: '1px solid #4a3a29', paddingTop: '4px' } }, [
          el('div', { className: 'row-between txt-xs tnum' }, [
            el('span', { className: 'txt-gold', text: '交換進捗（異界の秘宝 4部位）' }),
            el('span', { className: ratio >= 100 ? 'txt-ok' : 'txt-muted', text: `${save.otherworldMedals} / ${ex.cost} (${ratio}%)` })
          ]),
          el('div', { className: 'progress-bar-bg' }, [
            el('div', { className: 'progress-bar-fill', style: { width: `${ratio}%` } })
          ]),
          setCollection
        ])
      ])
    ]);

    topZoneEl.appendChild(header);
    topZoneEl.appendChild(body);
  }

  // =========================================================================
  // 6. ENCYCLOPEDIA SCREEN (図鑑 — ONLY PLACE SHOWING `intro` FLAVOR TEXT!)
  // =========================================================================
  function getEncyclopediaItems() {
    if (ui.encycTab === 'heroes') {
      return [...G.UNITS.HEROES]
        .filter((h) => ui.encycHeroElemFilter === 'all' || h.element === ui.encycHeroElemFilter)
        .sort(G.CONFIG.compareUnitOrder);
    }
    if (ui.encycTab === 'enemies') {
      const wantBoss = ui.encycEnemyBossFilter === 'boss';
      return [...G.UNITS.ENEMIES]
        .filter((e) => Boolean(e.isBoss) === wantBoss)
        .sort(G.CONFIG.compareUnitOrder);
    }
    if (ui.encycTab === 'equips') {
      return [...G.WORLD.EQUIP_TEMPLATES]
        .filter((t) => t.category === ui.encycEquipCatFilter && (ui.encycEquipSlotFilter === 'all' || t.slot === ui.encycEquipSlotFilter))
        .sort(G.CONFIG.compareEquipOrder);
    }
    if (ui.encycTab === 'synergies') return [...G.UNITS.SYNERGIES];
    return [...G.CONFIG.STATUS_DEFS];
  }

  function renderEncyclopedia() {
    const list = getEncyclopediaItems();
    if (list.length && !list.some((x) => x.id === ui.encycSelectedId)) {
      ui.encycSelectedId = list[0].id;
    }
    renderEncyclopediaTop();
    clearNode(bottomContentEl);

    const tabs = el('div', { className: 'sub-tabs' }, [
      ['heroes', 'キャラ'], ['enemies', '敵'], ['equips', '装備'], ['synergies', 'シナジー'], ['statuses', '状態異常']
    ].map(([id, lbl]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.encycTab === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        G.AUDIO.playSe('tap');
        ui.encycTab = id;
        ui.encycSelectedId = null;
        renderEncyclopedia();
      }
    })));
    bottomContentEl.appendChild(tabs);

    // Context filter strip
    if (ui.encycTab === 'heroes') {
      const fBar = el('div', { className: 'filter-bar' });
      fBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.encycHeroElemFilter === 'all' ? ' is-active' : ''}`, text: '全属性',
        onClick: () => { G.AUDIO.playSe('tap'); ui.encycHeroElemFilter = 'all'; renderEncyclopedia(); }
      }));
      for (const e of G.CONFIG.ELEMENTS) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.encycHeroElemFilter === e.id ? ' is-active' : ''}`, text: e.name,
          onClick: () => { G.AUDIO.playSe('tap'); ui.encycHeroElemFilter = e.id; renderEncyclopedia(); }
        }));
      }
      bottomContentEl.appendChild(fBar);
    } else if (ui.encycTab === 'enemies') {
      bottomContentEl.appendChild(el('div', { className: 'filter-bar' }, [
        ['normal', '一般'], ['boss', 'BOSS']
      ].map(([id, lbl]) => el('button', {
        type: 'button', className: `pill-btn${ui.encycEnemyBossFilter === id ? ' is-active' : ''}`, text: lbl,
        onClick: () => { G.AUDIO.playSe('tap'); ui.encycEnemyBossFilter = id; ui.encycSelectedId = null; renderEncyclopedia(); }
      }))));
    } else if (ui.encycTab === 'equips') {
      const fBar = el('div', { className: 'filter-bar' });
      [['normal', '一般'], ['event', 'EVENT']].forEach(([id, lbl]) => {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.encycEquipCatFilter === id ? ' is-active' : ''}`, text: lbl,
          onClick: () => { G.AUDIO.playSe('tap'); ui.encycEquipCatFilter = id; ui.encycSelectedId = null; renderEncyclopedia(); }
        }));
      });
      fBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.encycEquipSlotFilter === 'all' ? ' is-active' : ''}`, text: '全部位',
        onClick: () => { G.AUDIO.playSe('tap'); ui.encycEquipSlotFilter = 'all'; renderEncyclopedia(); }
      }));
      for (const sl of G.CONFIG.EQUIP_SLOTS) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.encycEquipSlotFilter === sl.id ? ' is-active' : ''}`, text: sl.name,
          onClick: () => { G.AUDIO.playSe('tap'); ui.encycEquipSlotFilter = sl.id; renderEncyclopedia(); }
        }));
      }
      bottomContentEl.appendChild(fBar);
    }

    const sbox = createScrollBox('panel-log');
    if (!list.length) {
      sbox.viewport.appendChild(el('div', { className: 'txt-xs txt-muted', style: { padding: '14px', textAlign: 'center' }, text: '該当する項目はまだ登録されていません。' }));
    }
    for (const item of list) {
      const row = el('button', {
        type: 'button',
        className: `list-card${item.id === ui.encycSelectedId ? ' is-selected' : ''}`,
        dataset: { itemKey: item.id },
        onClick: (ev) => {
          ev.currentTarget.focus({ preventScroll: true });
          G.AUDIO.playSe('tap');
          ui.encycSelectedId = item.id;
          patchSelectionInPlace(sbox.viewport, item.id);
          renderEncyclopediaTop();
        }
      });

      if (ui.encycTab === 'heroes' || ui.encycTab === 'enemies') {
        const races = item.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
        const cls = G.CONFIG.CLASS_MAP.get(item.classId)?.name || '';
        const seen = ui.encycTab === 'heroes' || save.encyclopedia.enemies.includes(item.id);
        row.appendChild(makeElemBadge(item.element));
        row.appendChild(el('div', { className: 'list-card-body' }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'list-card-title', text: item.name }),
            el('span', { className: seen ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: seen ? '記録済' : '未遭遇' })
          ]),
          el('div', { className: 'list-card-sub', text: `${races} / ${cls}` })
        ]));
      } else if (ui.encycTab === 'equips') {
        const slDef = G.CONFIG.SLOT_MAP.get(item.slot);
        const seen = save.encyclopedia.equips.includes(item.id);
        row.appendChild(makeIcon(slDef.iconIdx, 'g-icon-sm'));
        row.appendChild(el('div', { className: 'list-card-body' }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'list-card-title', text: item.name }),
            el('span', { className: seen ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: seen ? '入手済' : '未入手' })
          ]),
          el('div', { className: 'list-card-sub', text: `${slDef.name} / 入手：${item.dropText}` })
        ]));
      } else if (ui.encycTab === 'synergies') {
        const seen = save.encyclopedia.synergies.includes(item.id);
        row.appendChild(el('div', { className: 'list-card-body' }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'list-card-title', text: item.name }),
            el('span', { className: seen ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: seen ? '発動済' : '未発動' })
          ]),
          el('div', { className: 'list-card-sub', text: item.condText })
        ]));
      } else {
        row.appendChild(makeIcon(item.iconIdx, 'g-icon-sm'));
        row.appendChild(el('div', { className: 'list-card-body' }, [
          el('div', { className: 'list-card-title', text: `${item.name}（${item.short}）` }),
          el('div', { className: 'list-card-sub', text: item.isCC ? '分類：行動阻害（CC）' : '分類：継続・弱体' })
        ]));
      }
      sbox.viewport.appendChild(row);
    }

    bottomContentEl.appendChild(sbox.el);
    sbox.sync();
  }

  function renderEncyclopediaTop() {
    clearNode(topZoneEl);
    ui.showcaseCanvas = null;
    ui.showcaseSpriteKey = null;

    const list = getEncyclopediaItems();
    const item = list.find((x) => x.id === ui.encycSelectedId) || list[0];

    const totalKnown = save.encyclopedia.heroes.length + save.encyclopedia.enemies.length + save.encyclopedia.equips.length;
    const totalAll = G.UNITS.HEROES.length + G.UNITS.ENEMIES.length + G.WORLD.EQUIP_TEMPLATES.length;

    const header = el('div', { className: 'top-header' }, [
      el('strong', { className: 'txt-md txt-gold', text: '冒険図鑑' }),
      el('span', { className: 'txt-xs tnum txt-muted', text: `記録 ${totalKnown} / ${totalAll}` })
    ]);
    topZoneEl.appendChild(header);

    const body = el('div', { className: 'top-body' });
    if (!item) {
      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { justifyContent: 'center', alignItems: 'center' } }, [
        el('span', { text: '記録されている項目がありません。' })
      ]));
      topZoneEl.appendChild(body);
      return;
    }

    if (ui.encycTab === 'heroes' || ui.encycTab === 'enemies') {
      const stageBox = el('div', { className: 'sprite-stage-box' });
      const cv = el('canvas');
      stageBox.appendChild(cv);
      ui.showcaseCanvas = cv;
      ui.showcaseSpriteKey = item.spriteKey;

      const races = item.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
      const cls = G.CONFIG.CLASS_MAP.get(item.classId)?.name || '';
      const topRow = el('div', { className: 'row', style: { alignItems: 'stretch' } }, [
        stageBox,
        el('div', { className: 'panel-md col grow', style: { justifyContent: 'center' } }, [
          el('div', { className: 'row' }, [
            makeElemBadge(item.element),
            el('strong', { className: 'txt-md txt-gold', text: item.name }),
            item.isBoss ? makeStdBadge('BOSS', 2) : null
          ]),
          el('div', { className: 'txt-xs txt-muted', text: `${races} ／ ${cls}${item.title ? ' ／ ' + item.title : ''}` }),
          el('div', { className: 'txt-xs', text: `技構成：${item.skills.map((s) => `技${s.tier}「${s.name}」`).join('・')}` })
        ])
      ]);
      body.appendChild(topRow);

      // Aged Parchment card with Encyclopedia-ONLY intro + Full Skill Details!
      const parch = el('div', { className: 'panel-parchment col grow', style: { gap: '4px' } }, [
        el('div', { className: 'txt-xs', style: { fontWeight: '800', color: '#5c3c18' }, text: '紹介文' }),
        el('div', { className: 'intro-box', text: item.intro }),
        el('div', { className: 'col', style: { gap: '2px' } }, item.skills.map((sk) => {
          const multTxt = sk.mult > 0 ? `${Math.round(sk.mult * 100)}%${sk.hits > 1 ? `×${sk.hits}` : ''}` : '補助';
          return el('div', { className: 'txt-xs', style: { color: '#332214' }, text: `技${sk.tier}「${sk.name}」(${multTxt}/CT${sk.ct})：${sk.desc}` });
        })),
        el('div', { className: 'txt-xs', style: { color: '#4d3929', marginTop: 'auto' }, text: `属性耐性：${G.CONFIG.ELEMENTS.map((e) => `${e.name}${item.elemRes[e.id] >= 0 ? '+' : ''}${item.elemRes[e.id] || 0}%`).join(' ')}` })
      ]);
      body.appendChild(parch);
    } else if (ui.encycTab === 'equips') {
      const sDef = G.WORLD.SET_MAP.get(item.setId);
      const refQ = item.isExchangeOnly ? 'UR' : 'SR';
      const refStats = G.WORLD.getEquipStats(item.id, refQ);
      const sg = el('div', { className: 'stat-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        if (!refStats[k]) continue;
        sg.appendChild(el('div', { className: 'stat-cell stat-cell-parchment' }, [
          el('span', { text: G.CONFIG.STAT_LABELS[k] }),
          el('strong', { text: `+${refStats[k]}` })
        ]));
      }

      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { gap: '5px' } }, [
        el('div', { className: 'row-between' }, [
          el('strong', { className: 'txt-md', text: item.name }),
          el('span', { className: 'txt-xs', style: { color: '#5c3c18' }, text: `${G.CONFIG.SLOT_MAP.get(item.slot).name} ／ 入手：${item.dropText}` })
        ]),
        el('div', { className: 'intro-box', text: item.intro }),
        el('div', { className: 'txt-xs', style: { fontWeight: '700', color: '#4d3929' }, text: `参考性能（品質 ${refQ}）` }),
        sg,
        sDef ? el('div', { className: 'txt-xs', style: { color: '#3b2817' }, text: `セット「${sDef.name}」：2箇所(${sDef.bonus2Text}) ／ 4箇所(${sDef.bonus4Text})` }) : null
      ]));
    } else if (ui.encycTab === 'synergies') {
      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { gap: '8px', justifyContent: 'center' } }, [
        el('strong', { className: 'txt-lg', text: item.name }),
        el('div', { className: 'intro-box', text: `発動条件：${item.condText}` }),
        el('div', { className: 'txt-md', style: { fontWeight: '800', color: '#1f5e39' }, text: `効果：${item.effectText}` })
      ]));
    } else {
      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { gap: '8px', justifyContent: 'center' } }, [
        el('div', { className: 'row' }, [
          makeIcon(item.iconIdx, 'g-icon-lg'),
          el('strong', { className: 'txt-lg', text: `${item.name}（${item.short}）` })
        ]),
        el('div', { className: 'txt-xs', style: { fontWeight: '700', color: '#5c3c18' }, text: item.isCC ? '区分：行動阻害（CC）' : '区分：継続・弱体異常' }),
        el('div', { className: 'intro-box', text: item.desc })
      ]));
    }

    topZoneEl.appendChild(body);
  }

  // =========================================================================
  // 7. MENU SCREEN (ヘルプ & 設定・データ管理)
  // =========================================================================
  function renderMenu() {
    renderMenuTop();
    clearNode(bottomContentEl);

    const tabs = el('div', { className: 'sub-tabs' }, [
      ['help', 'ヘルプ'], ['settings', '設定・データ']
    ].map(([id, lbl]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.menuSubTab === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        G.AUDIO.playSe('tap');
        ui.menuSubTab = id;
        ui.resetArm = 0;
        renderMenu();
      }
    })));
    bottomContentEl.appendChild(tabs);

    if (ui.menuSubTab === 'help') {
      const sbox = createScrollBox('panel-log');
      for (const topic of HELP_TOPICS) {
        sbox.viewport.appendChild(el('button', {
          type: 'button',
          className: `list-card${topic.id === ui.helpSelectedId ? ' is-selected' : ''}`,
          dataset: { itemKey: topic.id },
          onClick: (ev) => {
            ev.currentTarget.focus({ preventScroll: true });
            G.AUDIO.playSe('tap');
            ui.helpSelectedId = topic.id;
            patchSelectionInPlace(sbox.viewport, topic.id);
            renderMenuTop();
          }
        }, [
          el('div', { className: 'list-card-body' }, [
            el('div', { className: 'list-card-title', text: topic.title })
          ])
        ]));
      }
      bottomContentEl.appendChild(sbox.el);
      sbox.sync();
      return;
    }

    // Settings & Data Management
    const sbox = createScrollBox('panel-log');
    const st = save.settings;

    // BGM controls
    const bgmRange = el('input', {
      type: 'range', className: 'range-slider', min: 0, max: 100, value: Math.round(st.bgmVol * 100),
      onInput: (e) => {
        st.bgmVol = Number(e.target.value) / 100;
        G.AUDIO.setSettings(st);
        G.SECURITY.saveGame(save);
        renderMenuTop();
      }
    });
    sbox.viewport.appendChild(el('div', { className: 'panel-sm col' }, [
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: 'BGM音量' }),
        el('button', {
          type: 'button', className: `pill-btn${st.bgmMute ? ' is-active' : ''}`,
          text: st.bgmMute ? '消音中' : '再生中',
          onClick: () => {
            st.bgmMute = !st.bgmMute;
            G.AUDIO.setSettings(st);
            G.SECURITY.saveGame(save);
            renderMenu();
          }
        })
      ]),
      bgmRange
    ]));

    // SE controls
    const seRange = el('input', {
      type: 'range', className: 'range-slider', min: 0, max: 100, value: Math.round(st.seVol * 100),
      onInput: (e) => {
        st.seVol = Number(e.target.value) / 100;
        G.AUDIO.setSettings(st);
        G.SECURITY.saveGame(save);
        renderMenuTop();
      },
      onChange: () => G.AUDIO.playSe('confirm')
    });
    sbox.viewport.appendChild(el('div', { className: 'panel-sm col' }, [
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: 'SE音量' }),
        el('button', {
          type: 'button', className: `pill-btn${st.seMute ? ' is-active' : ''}`,
          text: st.seMute ? '消音中' : '再生中',
          onClick: () => {
            st.seMute = !st.seMute;
            G.AUDIO.setSettings(st);
            G.SECURITY.saveGame(save);
            renderMenu();
          }
        })
      ]),
      seRange
    ]));

    // Battle Speed & Cut-In Default
    sbox.viewport.appendChild(el('div', { className: 'panel-sm col' }, [
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: '基本戦闘速度' }),
        el('div', { className: 'row' }, [1, 2, 3].map((sp) => el('button', {
          type: 'button', className: `pill-btn${st.battleSpeed === sp ? ' is-active' : ''}`, text: `${sp}x`,
          onClick: () => {
            G.AUDIO.playSe('tap');
            st.battleSpeed = sp;
            G.SECURITY.saveGame(save);
            renderMenu();
          }
        })))
      ]),
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: '技3カットイン演出' }),
        el('div', { className: 'row' }, [['standard', '標準'], ['short', '短縮'], ['off', 'OFF']].map(([m, l]) => el('button', {
          type: 'button', className: `pill-btn${st.cutInMode === m ? ' is-active' : ''}`, text: l,
          onClick: () => {
            G.AUDIO.playSe('tap');
            st.cutInMode = m;
            G.SECURITY.saveGame(save);
            renderMenu();
          }
        })))
      ])
    ]));

    // Data Management (保存 / 復元 / 削除)
    const ioArea = el('textarea', { className: 'text-area-box', placeholder: '保存コードの出力・復元用コードの貼り付け欄' });
    sbox.viewport.appendChild(el('div', { className: 'panel-sm col' }, [
      el('div', { className: 'txt-xs txt-gold', text: '冒険データの管理' }),
      ioArea,
      el('div', { className: 'row' }, [
        el('button', {
          type: 'button', className: 'btn-sprite btn-cobalt grow', text: '保存',
          onClick: () => {
            const code = G.SECURITY.exportSaveString(save);
            ioArea.value = code;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(code).catch(() => {});
            }
            G.AUDIO.playSe('confirm');
            showToast('保存コードを出力しました');
          }
        }),
        el('button', {
          type: 'button', className: 'btn-sprite btn-emerald grow', text: '復元',
          onClick: () => {
            const res = G.SECURITY.importSaveString(ioArea.value);
            if (!res.ok) {
              G.AUDIO.playSe('cancel');
              showToast(res.reason);
              return;
            }
            G.AUDIO.playSe('victory');
            showToast('冒険データを復元しました');
            G.APP.replaceSave(res.save);
          }
        }),
        el('button', {
          type: 'button', className: `btn-sprite ${ui.resetArm > 0 ? 'btn-primary' : 'btn-sm'}`,
          text: ui.resetArm > 0 ? '削除確定' : '削除',
          onClick: () => {
            if (ui.resetArm > 0) {
              const fresh = G.SECURITY.resetSave();
              ui.resetArm = 0;
              G.AUDIO.playSe('cancel');
              showToast('データを初期化しました');
              G.APP.replaceSave(fresh);
            } else {
              ui.resetArm = 1;
              G.AUDIO.playSe('tap');
              showToast('もう一度「削除確定」を押すと初期化されます');
              renderMenu();
            }
          }
        })
      ])
    ]));

    bottomContentEl.appendChild(sbox.el);
    sbox.sync();
  }

  function renderMenuTop() {
    clearNode(topZoneEl);
    if (ui.menuSubTab === 'help') {
      const topic = HELP_TOPICS.find((t) => t.id === ui.helpSelectedId) || HELP_TOPICS[0];
      topZoneEl.appendChild(el('div', { className: 'top-header' }, [
        el('strong', { className: 'txt-md txt-gold', text: '冒険の手引き' }),
        el('span', { className: 'txt-xs txt-muted', text: topic.title })
      ]));
      topZoneEl.appendChild(el('div', { className: 'top-body' }, [
        el('div', { className: 'panel-parchment col grow', style: { gap: '6px' } }, [
          el('strong', { className: 'txt-md', style: { color: '#452b12' }, text: topic.title }),
          ...topic.lines.map((line) => el('div', { className: 'intro-box', text: line }))
        ])
      ]));
      return;
    }

    const clearedCnt = Object.keys(save.clearedStages).length;
    const cutLabel = { standard: '標準', short: '短縮', off: 'OFF' }[save.settings.cutInMode] || '標準';
    topZoneEl.appendChild(el('div', { className: 'top-header' }, [
      el('strong', { className: 'txt-md txt-gold', text: '設定と冒険記録' }),
      el('span', { className: 'txt-xs tnum txt-muted', text: `Sloppers` })
    ]));
    topZoneEl.appendChild(el('div', { className: 'top-body' }, [
      el('div', { className: 'panel-lg col grow', style: { gap: '6px' } }, [
        el('div', { className: 'txt-xs txt-gold', text: '現在の記録' }),
        el('div', { className: 'stat-grid tnum' }, [
          el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '制覇数' }), el('strong', { text: `${clearedCnt}/60` })]),
          el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '所持装備' }), el('strong', { text: `${save.inventory.length}` })]),
          el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '編成戦力' }), el('strong', { text: String(G.BATTLE.computePartyPower(save, save.party)) })]),
          el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '異界メダル' }), el('strong', { className: 'txt-gold', text: String(save.otherworldMedals) })]),
          el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '装備メダル' }), el('strong', { text: String(save.equipMedals) })]),
          el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: 'カットイン' }), el('strong', { text: cutLabel })])
        ]),
        el('div', { className: 'txt-xs txt-muted', text: `BGM：${save.settings.bgmMute ? '消音' : Math.round(save.settings.bgmVol * 100) + '%'} ／ SE：${save.settings.seMute ? '消音' : Math.round(save.settings.seVol * 100) + '%'} ／ 基本速度：${save.settings.battleSpeed}x` }),
        el('div', { className: 'txt-xs txt-muted', text: '「保存」で現在の進行状況を控えておくと、いつでも「復元」から再開できます。' })
      ])
    ]));
  }

  // =========================================================================
  // 60FPS FRAME TICK (Drives Battle Simulation + Top-Zone Animated Canvases)
  // =========================================================================
  function tick(dt, clockSec) {
    if (ui.screen === 'home' && ui.previewCanvas) {
      const stage = G.WORLD.STAGE_MAP.get(ui.homeStageId) || G.WORLD.STAGES[0];
      const area = G.WORLD.AREA_MAP.get(stage.areaId);
      G.RENDERER.renderStagePreview(ui.previewCanvas, area, stage, save.party, clockSec);
      return;
    }

    if ((ui.screen === 'party' || ui.screen === 'encyclopedia') && ui.showcaseCanvas && ui.showcaseSpriteKey) {
      G.RENDERER.renderSpriteShowcase(ui.showcaseCanvas, ui.showcaseSpriteKey, clockSec);
      return;
    }

    if (ui.screen === 'battle' && ui.battle && ui.battleRenderer) {
      const b = ui.battle;
      const prevPhase = b.phase;
      G.BATTLE.stepBattle(b, dt);
      ui.battleRenderer.render(b, dt);

      if (ui.battleRetreatArm > 0) {
        ui.battleRetreatArm = Math.max(0, ui.battleRetreatArm - dt);
        if (ui.battleRetreatArm === 0) rebuildBattleControls();
      }

      // Transition to Victory / Defeat cleanly once
      if (prevPhase !== b.phase && (b.phase === 'victory' || b.phase === 'defeat')) {
        if (b.phase === 'victory') G.BATTLE.applyBattleVictoryRewards(save, b);
        ui.battleTab = 'result';
        rebuildBattleTabs();
        rebuildBattleTabBody();
        rebuildBattleControls();
      }

      // Auto-repeat next sortie launch once countdown finishes!
      if (b.phase === 'victory' && b.autoRepeat && b.result && b.repeatCountdown <= 0) {
        startBattle(b.stage.id, true, b.runCount + 1);
        return;
      }

      // Throttle DOM HUD updates to ~10Hz (zero layout thrash, crisp 60fps canvas!)
      if (ui.battleDom && (clockSec - ui.battleDom.lastHudTick >= 0.10)) {
        ui.battleDom.lastHudTick = clockSec;
        syncBattleHud(false);
      }
    }
  }

  G.SCREENS = Object.freeze({
    init,
    setSave,
    tick
  });
})(window.SLOPPERS);
