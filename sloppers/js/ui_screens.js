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
        '各キャラは「速度」に応じて行動ゲージが溜まり、満タンになった者から1体ずつ順番に行動します。発動した技と結果は戦場の行動表示で常に確認でき、味方・敵タブでHP・状態・DPSをひと目で把握できます。',
        '技は「技1 ＜ 技2 ＜ 技3」の順に強力になり、技2・技3は再使用までの行動回数（CT）を持ちます。'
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
        '装備箇所は「武器・主防具・副防具・装飾品」の4種、品質は「N ＜ R ＜ SR ＜ SSR ＜ UR」の5段階です。どのステージでもエリア装備4種と全品質が出現し、先のステージやBOSSほど高品質を狙いやすくなります。',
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
      id: 'h_auto', title: '自動周回・演出・売却設定',
      lines: [
        '出撃前に「自動周回：ON」へ切り替えてから出撃すると、勝利後に報酬と成長結果を表示したあと、同じステージへ続けて自動で出撃します。周回を止めたい時は戦闘中の「この戦闘で終了」予約、または勝利結果の「周回終了」で安全に拠点へ戻れます。',
        '技3カットイン演出のON/OFFは設定画面からいつでも切り替えられます。',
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
  let lastClockSec = 0;

  const ui = {
    screen: 'home', // 'home' | 'battle' | 'party' | 'equip' | 'exchange' | 'encyclopedia' | 'menu'
    // Home
    homeArea: 1,
    homeStageId: '1-1',
    homeAutoRepeat: false,
    // Battle
    battle: null,
    battleRenderer: null,
    battleCanvas: null,
    turnOrderCanvas: null,
    turnOrderRenderer: null,
    battleTab: 'allies', // 'allies' | 'enemies' | 'result'
    lastActiveBattleTab: 'allies',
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
    equipFilterOpen: false,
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
    menuSubTab: 'settings', // 'settings' | 'help'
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
    ui.homeAutoRepeat = Boolean(save.settings.autoRepeatDefault);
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
    ui.homeAutoRepeat = Boolean(save.settings.autoRepeatDefault);
    if (ui.screen === 'battle') ui.screen = 'home';
    ui.battle = null;
    renderNav();
    renderScreen();
  }

  function switchScreen(nextId) {
    if (ui.screen === 'battle') return; // MANDATORY: Cannot leave battle screen mid-battle!
    if (ui.screen === nextId) return;
    clearToasts();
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

    // Area 1-6 full-name 3x2 grid selector (ZERO mid-word truncation, ZERO same-tap flicker!)
    const areaBar = el('div', { className: 'area-grid' });
    for (const area of G.WORLD.AREAS) {
      const active = area.id === ui.homeArea;
      areaBar.appendChild(el('button', {
        type: 'button',
        className: `pill-btn${active ? ' is-active' : ''}`,
        text: `${area.id} ${area.name}`,
        onClick: () => {
          if (area.id === ui.homeArea) return;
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

    // Stage 1-10 keyed scrollable list (preserves scroll position & ZERO black flicker on same tap!)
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
          if (st.id === ui.homeStageId) return;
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

    // Primary Sortie CTA row: Fixed 44px height & fixed 128px auto-repeat column (ZERO jitter!)
    const autoBtn = el('button', {
      type: 'button',
      className: `btn-sprite btn-h-cta ${ui.homeAutoRepeat ? 'btn-emerald' : 'btn-secondary'}`,
      text: ui.homeAutoRepeat ? '自動周回：ON' : '自動周回：OFF',
      onClick: () => {
        G.AUDIO.playSe('tap');
        ui.homeAutoRepeat = !ui.homeAutoRepeat;
        save.settings.autoRepeatDefault = ui.homeAutoRepeat;
        G.SECURITY.saveGame(save);
        autoBtn.className = `btn-sprite btn-h-cta ${ui.homeAutoRepeat ? 'btn-emerald' : 'btn-secondary'}`;
        autoBtn.textContent = ui.homeAutoRepeat ? '自動周回：ON' : '自動周回：OFF';
      }
    });
    const ctaBar = el('div', { className: 'cta-grid-home' }, [
      el('button', {
        type: 'button',
        className: 'btn-sprite btn-primary btn-h-cta',
        text: '出撃する',
        onClick: () => startBattle(ui.homeStageId, ui.homeAutoRepeat, 1, false)
      }),
      autoBtn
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
    const setDef = area ? G.WORLD.SET_MAP.get(area.setId) : null;
    const partyPower = G.BATTLE.computePartyPower(save, save.party);
    const hr = G.BATTLE.getStageGrowthHeadroom(save, stage);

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
      el('span', { className: 'txt-xs txt-gold', text: '出現敵' }),
      ...uniqEnemyIds.map((eid) => {
        const eDef = G.UNITS.ENEMY_MAP.get(eid);
        const elDef = G.CONFIG.ELEMENT_MAP.get(eDef.element);
        return el('span', { className: 'enemy-preview-chip' }, [
          makeIcon(elDef.iconIdx, 'g-icon-sm'),
          el('span', { className: eDef.isBoss ? 'txt-danger' : '', text: eDef.isBoss ? `BOSS ${eDef.name}` : eDef.name })
        ]);
      })
    ]);

    // All 4 area equipment drops displayed cleanly with slot icons
    const dropGrid = el('div', { className: 'home-drop-grid' }, stage.dropPool.map((tid) => {
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(tid);
      const slDef = tpl ? G.CONFIG.SLOT_MAP.get(tpl.slot) : null;
      return tpl ? el('div', { className: 'home-drop-chip' }, [
        slDef ? makeIcon(slDef.iconIdx, 'g-icon-xs') : null,
        el('span', { text: tpl.name })
      ]) : null;
    }));

    const powerTone = partyPower >= stage.recPower ? 'txt-ok' : (partyPower >= stage.recPower * 0.85 ? 'txt-warn' : 'txt-danger');

    const infoCard = el('div', { className: 'panel-md col grow', style: { justifyContent: 'flex-start', gap: '6px' } }, [
      el('div', { className: 'row-between tnum' }, [
        el('span', { className: 'txt-md' }, [
          el('span', { className: 'txt-muted txt-xs', text: '編成戦力 ' }),
          el('strong', { className: powerTone, text: String(partyPower) }),
          el('span', { className: 'txt-muted txt-xs', text: ` ／ 推奨 ${stage.recPower}` })
        ]),
        el('span', { className: `txt-sm txt-${hr.tone}`, style: { fontWeight: '700' }, text: `成長余地：${hr.label}` })
      ]),
      enemyRow,
      el('div', { className: 'col', style: { gap: '3px', marginTop: 'auto' } }, [
        el('div', { className: 'row-between txt-xs' }, [
          el('span', { className: 'txt-gold', text: `獲得装備（${setDef ? setDef.name : ''}）` }),
          el('span', { className: 'txt-muted', text: '全4部位・N〜UR' })
        ]),
        dropGrid
      ])
    ]);

    body.appendChild(previewWrap);
    body.appendChild(infoCard);
    topZoneEl.appendChild(header);
    topZoneEl.appendChild(body);

    // Synchronous initial paint right after DOM attachment -> ZERO 1-frame black flash!
    G.RENDERER.renderStagePreview(cv, area, stage, save.party, lastClockSec);
  }

  // =========================================================================
  // 2. BATTLE SCREEN (Live Action Ticker + Unified Allies/Enemies Status & DPS)
  // =========================================================================
  function startBattle(stageId, autoRepeat, runCount, seamless) {
    clearToasts();
    if (!seamless) G.AUDIO.playSe('confirm');

    const canReuse = Boolean(
      seamless && ui.screen === 'battle' && ui.battleDom && ui.battleCanvas && ui.battleRenderer && ui.turnOrderRenderer
    );

    ui.screen = 'battle';
    ui.battleTab = (canReuse && autoRepeat) ? (ui.lastActiveBattleTab === 'enemies' ? 'enemies' : 'allies') : 'allies';
    ui.lastActiveBattleTab = ui.battleTab;
    ui.battleInspectUid = null;
    ui.battleRetreatArm = 0;
    ui.battle = G.BATTLE.createBattle(save, stageId, {
      speed: save.settings.battleSpeed || 1,
      autoRepeat,
      runCount: runCount || 1,
      seamless: canReuse
    });

    if (canReuse) {
      // Seamless repeat transition: reuse existing shell & canvases with ZERO flicker!
      ui.battleDom.lastFeedSeq = -1;
      ui.battleDom.statusWaveIdx = -1;
      ui.battleDom.inspectOverlay.style.display = 'none';
      rebuildBattleTabs();
      rebuildBattleTabBody();
      rebuildBattleControls();
      syncBattleHud(true);
      return;
    }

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
    const runLbl = el('span', { className: 'txt-xs tnum txt-muted', text: b.autoRepeat ? `周回#${b.runCount} 00:00` : '00:00' });
    bHeader.appendChild(waveLbl);
    bHeader.appendChild(runLbl);

    // Real-time 60fps Canvas Turn-Order Timeline!
    const turnWrap = el('div', { className: 'turn-order-wrap' });
    const turnCanvas = el('canvas');
    turnWrap.appendChild(turnCanvas);

    // Real-time 1-Line Live Action Ticker (replaces Combat Log!)
    const actionTicker = el('div', { className: 'battle-action-ticker is-sys' });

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
    const bossHpFill = el('div', { className: 'gauge-fill-boss' });
    const bossHpFrame = el('div', { className: 'gauge-frame-boss' }, bossHpFill);
    const bossBrkFill = el('div', { className: 'gauge-fill-brk' });
    const bossBrkFrame = el('div', { className: 'gauge-frame-brk' }, bossBrkFill);
    bossHud.appendChild(bossTitleRow);
    bossHud.appendChild(bossHpFrame);
    bossHud.appendChild(bossBrkFrame);
    canvasBox.appendChild(bossHud);

    // Read-only Unit Detail Overlay inside Top Zone
    const inspectOverlay = el('div', { className: 'top-inspect-overlay', style: { display: 'none' } });
    canvasBox.appendChild(inspectOverlay);

    topWrap.appendChild(bHeader);
    topWrap.appendChild(turnWrap);
    topWrap.appendChild(actionTicker);
    topWrap.appendChild(canvasBox);
    topZoneEl.appendChild(topWrap);

    ui.battleCanvas = bCanvas;
    ui.battleRenderer = G.RENDERER.createBattleRenderer(bCanvas);
    ui.turnOrderCanvas = turnCanvas;
    ui.turnOrderRenderer = G.RENDERER.createTurnOrderRenderer(turnCanvas);

    // --- BOTTOM ZONE (100% INTERACTIVE) ---
    const tabBar = el('div', { className: 'sub-tabs', role: 'tablist', 'aria-label': '戦況切替' });
    const tabBody = el('div', { className: 'col grow', style: { minHeight: '0', overflow: 'hidden' } });
    const ctrlBar = el('div', { className: 'battle-ctrl-bar' });

    bottomContentEl.appendChild(tabBar);
    bottomContentEl.appendChild(tabBody);
    bottomContentEl.appendChild(ctrlBar);

    ui.battleDom = {
      bHeader, waveLbl, runLbl, actionTicker, bossHud, bossNameEl, bossHpTxt, bossHpFill, bossBrkFill,
      inspectOverlay, tabBar, tabBody, ctrlBar,
      lastFeedSeq: -1, lastHudTick: 0, statusWaveIdx: -1,
      tabMetaEl: null,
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
      ? [{ id: 'result', label: '結果' }, { id: 'allies', label: '味方' }, { id: 'enemies', label: '敵' }]
      : [{ id: 'allies', label: '味方' }, { id: 'enemies', label: '敵' }];

    for (const t of tabs) {
      const active = ui.battleTab === t.id;
      d.tabBar.appendChild(el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': active ? 'true' : 'false',
        className: `btn-sprite btn-tab${active ? ' is-active' : ''}`,
        text: t.label,
        onClick: () => {
          if (ui.battleTab === t.id) return;
          G.AUDIO.playSe('tap');
          ui.battleTab = t.id;
          if (t.id !== 'result') ui.lastActiveBattleTab = t.id;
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

    // 1. Speed button (fixed 42px height, 50% grid column)
    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: 'btn-sprite btn-cobalt btn-h-ctrl',
      text: `速度 ${b.speed}x`,
      onClick: () => {
        G.AUDIO.playSe('tap');
        b.speed = b.speed === 1 ? 2 : (b.speed === 2 ? 3 : 1);
        save.settings.battleSpeed = b.speed;
        G.SECURITY.saveGame(save);
        rebuildBattleControls();
      }
    }));

    // 2. Right action button (strictly fixed 42px height & 50% width — ZERO size shift!)
    // - Auto-repeat mid-battle: NO retreat! Only "stop after this battle" reservation toggle!
    // - Normal mid-battle: 2-step Retreat / Confirm Retreat (exact same 42px height!)
    // - Battle ended: Stop repeat / Return to base
    const isEnd = b.phase === 'victory' || b.phase === 'defeat';
    if (isEnd) {
      const isRepeating = b.autoRepeat && b.phase === 'victory';
      d.ctrlBar.appendChild(el('button', {
        type: 'button',
        className: 'btn-sprite btn-primary btn-h-ctrl',
        text: isRepeating ? '周回終了' : '拠点へ戻る',
        onClick: () => {
          G.AUDIO.playSe('tap');
          exitBattleToHome();
        }
      }));
      return;
    }

    if (b.autoRepeat) {
      d.ctrlBar.appendChild(el('button', {
        type: 'button',
        className: `btn-sprite btn-h-ctrl ${b.stopAfterThisBattle ? 'btn-emerald is-active' : 'btn-secondary'}`,
        text: b.stopAfterThisBattle ? '終了予約済' : 'この戦闘で終了',
        onClick: () => {
          G.AUDIO.playSe('tap');
          b.stopAfterThisBattle = !b.stopAfterThisBattle;
          showToast(b.stopAfterThisBattle ? 'この戦闘の勝利後に自動周回を終了します' : '終了予約を解除しました');
          rebuildBattleControls();
        }
      }));
      return;
    }

    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: `btn-sprite btn-h-ctrl ${ui.battleRetreatArm > 0 ? 'btn-primary' : 'btn-secondary'}`,
      text: ui.battleRetreatArm > 0 ? '撤退確定' : '撤退',
      onClick: () => {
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
    ui.turnOrderRenderer = null;
    ui.turnOrderCanvas = null;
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
    d.statusCardsMap.clear();
    d.tabMetaEl = null;

    // 1. ALLIES UNIVERSAL STATUS + DPS TAB (NON-SCROLLING 2x2 FIXED GRID!)
    if (ui.battleTab === 'allies') {
      const wrap = el('div', { className: 'battle-noscr-wrap' });
      const metaSpan = el('span', { className: 'txt-muted tnum', text: '' });
      d.tabMetaEl = metaSpan;
      const hdr = el('div', { className: 'row-between txt-xs txt-gold', style: { flexShrink: '0' } }, [
        el('span', { text: '味方戦況・DPS（選択で詳細）' }),
        ui.battleInspectUid ? el('button', {
          type: 'button', className: 'pill-btn is-active', style: { minHeight: '20px', height: '20px', padding: '0 8px', fontSize: '10px' }, text: '詳細を閉じる',
          onClick: () => { G.AUDIO.playSe('tap'); ui.battleInspectUid = null; rebuildBattleTabBody(); renderBattleInspectOverlay(); }
        }) : metaSpan
      ]);
      const grid = el('div', { className: 'battle-allies-grid' });
      for (const a of b.allies) {
        const card = buildBattleUnitCard(a, false);
        grid.appendChild(card.root);
        d.statusCardsMap.set(a.uid, card);
      }
      wrap.appendChild(hdr);
      wrap.appendChild(grid);
      d.tabBody.appendChild(wrap);
      d.statusWaveIdx = b.waveIdx;
      updateBattleUnitCards();
      syncBattleGauges60fps();
      return;
    }

    // 2. ENEMIES UNIVERSAL STATUS + TELEMETRY TAB (NON-SCROLLING 1..3 FIXED STACK!)
    if (ui.battleTab === 'enemies') {
      const wrap = el('div', { className: 'battle-noscr-wrap' });
      const metaSpan = el('span', { className: 'txt-muted tnum', text: '' });
      d.tabMetaEl = metaSpan;
      const hdr = el('div', { className: 'row-between txt-xs txt-danger', style: { flexShrink: '0' } }, [
        el('span', { text: `敵戦況 WAVE ${b.waveIdx + 1}/${b.stage.wavesCount}（選択で詳細）` }),
        ui.battleInspectUid ? el('button', {
          type: 'button', className: 'pill-btn is-active', style: { minHeight: '20px', height: '20px', padding: '0 8px', fontSize: '10px' }, text: '詳細を閉じる',
          onClick: () => { G.AUDIO.playSe('tap'); ui.battleInspectUid = null; rebuildBattleTabBody(); renderBattleInspectOverlay(); }
        }) : metaSpan
      ]);
      const stack = el('div', { className: 'battle-enemies-stack' });
      const soloBoss = b.enemies.length === 1 && b.enemies[0].isBoss;
      for (const e of b.enemies) {
        const card = buildBattleUnitCard(e, soloBoss);
        stack.appendChild(card.root);
        d.statusCardsMap.set(e.uid, card);
      }
      wrap.appendChild(hdr);
      wrap.appendChild(stack);
      d.tabBody.appendChild(wrap);
      d.statusWaveIdx = b.waveIdx;
      updateBattleUnitCards();
      syncBattleGauges60fps();
      return;
    }

    // 3. VICTORY / DEFEAT RESULT TAB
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

        const isRepeating = b.autoRepeat && b.repeatCountdown > 0;
        const repeatLbl = el('div', {
          className: 'repeat-countdown-bar tnum',
          style: { display: isRepeating ? 'block' : 'none' },
          text: isRepeating ? `自動周回：${b.repeatCountdown.toFixed(1)}秒後に次の出撃へ…` : ''
        });
        d.repeatLbl = repeatLbl;

        d.tabBody.appendChild(sbox.el);
        d.tabBody.appendChild(repeatLbl);
        d.tabBody.appendChild(el('button', {
          type: 'button', className: 'btn-sprite btn-primary btn-h-cta',
          style: { width: '100%' },
          text: isRepeating ? '今すぐ次戦へ' : 'もう一度出撃',
          onClick: () => startBattle(b.stage.id, isRepeating ? true : ui.homeAutoRepeat, b.runCount + 1, true)
        }));
      } else {
        sbox.viewport.appendChild(el('div', { className: 'panel-md col' }, [
          el('div', { className: 'txt-md txt-danger', text: '敗北… 立て直して再挑戦しよう' }),
          el('div', { className: 'txt-xs txt-muted', text: '前のステージで能力値を伸ばしたり、セット効果・編成シナジーを見直すと突破しやすくなります。' })
        ]));
        d.tabBody.appendChild(sbox.el);
        d.tabBody.appendChild(el('button', {
          type: 'button', className: 'btn-sprite btn-primary btn-h-cta',
          style: { width: '100%' },
          text: '再挑戦する',
          onClick: () => startBattle(b.stage.id, false, 1, true)
        }));
      }
      sbox.sync();
    }
  }

  function buildBattleUnitCard(u, isSoloBoss) {
    const elInfo = G.CONFIG.ELEMENT_MAP.get(u.element);
    const hpGhost = el('div', { className: 'gauge-ghost-hp' });
    const hpFill = el('div', { className: `gauge-fill-hp${u.isAlly ? '' : ' is-enemy'}` });
    const hpTxt = el('span', { className: 'txt-xs tnum', text: `${u.hp}/${u.maxHp}` });
    const actFill = el('div', { className: `gauge-fill-act${u.isAlly ? '' : ' is-enemy'}` });
    const brkFill = !u.isAlly ? el('div', { className: 'gauge-fill-brk' }) : null;
    const iconRow = el('div', { className: 'status-icon-row' });
    const mvpTag = u.isAlly ? el('span', { className: 'dps-rank-tag tnum', text: '#1' }) : null;

    // Integrated DPS / Telemetry strip on EVERY card (inline on enemy stack for ZERO vertical clipping!)
    const dpsBarFill = el('div', { className: `dps-mini-bar-fill${u.isAlly ? '' : ' is-enemy'}` });
    const dpsMainEl = el('span', { className: 'bunit-dps-val tnum', text: 'DPS 0' });
    const dpsSubEl = el('span', { className: 'bunit-dps-sub tnum', text: '与0' });

    const dpsFoot = u.isAlly
      ? el('div', { className: 'bunit-dps-foot' }, [
          el('div', { className: 'dps-mini-bar-bg' }, dpsBarFill),
          el('div', { className: 'bunit-dps-row' }, [dpsMainEl, dpsSubEl])
        ])
      : el('div', { className: 'dps-mini-bar-bg' }, dpsBarFill);

    const statusLine = u.isAlly
      ? iconRow
      : el('div', { className: 'bunit-enemy-meta' }, [
          iconRow,
          el('div', { className: 'bunit-dps-row', style: { flexShrink: '0' } }, [dpsMainEl, dpsSubEl])
        ]);

    let bossSkillEls = null;
    let bossTacticsBox = null;
    if (isSoloBoss) {
      bossSkillEls = [];
      const skGrid = el('div', { className: 'col', style: { gap: '2px' } });
      for (let i = 0; i < u.def.skills.length; i++) {
        const sk = u.def.skills[i];
        const ctBadge = el('span', { className: 'txt-xs tnum txt-ok', text: '発動可' });
        bossSkillEls.push(ctBadge);
        skGrid.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'txt-xs txt-gold', text: `技${sk.tier}「${sk.name}」` }),
          ctBadge
        ]));
      }
      const resTxt = G.CONFIG.ELEMENTS.map((e) => `${e.name}${u.elemRes[e.id] >= 0 ? '+' : ''}${u.elemRes[e.id] || 0}%`).join(' ');
      bossTacticsBox = el('div', { className: 'boss-tactics-box' }, [
        el('div', { className: 'row-between txt-xs' }, [
          el('span', { className: 'txt-gold', text: 'BOSS 技待機状況' }),
          el('span', { className: 'txt-warn', text: 'BREAK中 被ダメ+40%' })
        ]),
        skGrid,
        el('div', { className: 'txt-xs txt-muted tnum', style: { fontSize: '10px', lineHeight: '1.2' }, text: `属性耐性：${resTxt}` })
      ]);
    }

    const root = el('button', {
      type: 'button',
      className: `bunit-card${isSoloBoss ? ' is-boss-solo' : ''}${ui.battleInspectUid === u.uid ? ' is-selected' : ''}`,
      onClick: (ev) => {
        ev.currentTarget.focus({ preventScroll: true });
        G.AUDIO.playSe('tap');
        ui.battleInspectUid = ui.battleInspectUid === u.uid ? null : u.uid;
        rebuildBattleTabBody();
        renderBattleInspectOverlay();
      }
    }, [
      el('div', { className: 'row-between' }, [
        el('div', { className: 'row', style: { gap: '3px', minWidth: '0' } }, [
          makeIcon(elInfo ? elInfo.iconIdx : 5, 'g-icon-sm'),
          el('span', { className: 'txt-xs', style: { fontWeight: '700' }, text: u.name }),
          mvpTag,
          u.isBoss ? makeStdBadge('BOSS', 2) : null
        ]),
        hpTxt
      ]),
      el('div', { className: 'col', style: { gap: '1px' } }, [
        el('div', { className: 'gauge-frame-hp' }, [hpGhost, hpFill]),
        brkFill ? el('div', { className: 'gauge-frame-brk' }, brkFill) : null,
        el('div', { className: 'gauge-frame-act' }, actFill)
      ]),
      statusLine,
      dpsFoot,
      bossTacticsBox
    ]);

    return {
      root, unit: u, hpGhost, hpFill, hpTxt, brkFill, actFill, iconRow, mvpTag,
      dpsBarFill, dpsMainEl, dpsSubEl, dpsTargetRatio: 0, dpsCurRatio: 0,
      bossSkillEls, lastIconSig: ''
    };
  }

  function buildStatusIconSignature(u) {
    const parts = [];
    if (u.broken) parts.push(`B:${u.breakTurnsLeft}`);
    if (u.barrier > 0) parts.push(`S:${Math.round(u.barrier)}`);
    for (const st of u.statuses) parts.push(`st:${st.id}:${st.turns}`);
    for (const bf of u.buffs) parts.push(`bf:${bf.stat}:${bf.turns}`);
    if (u.isAlly && parts.length === 0) parts.push(`ct:${u.skillCts[1]}:${u.skillCts[2]}`);
    return parts.join('|');
  }

  function updateBattleUnitCards() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b || (ui.battleTab !== 'allies' && ui.battleTab !== 'enemies')) return;

    // If WAVE changed while on enemies tab, rebuild enemy cards cleanly
    if (ui.battleTab === 'enemies' && d.statusWaveIdx !== b.waveIdx) {
      rebuildBattleTabBody();
      return;
    }

    const sec = Math.max(0.5, b.combatElapsed);
    const group = ui.battleTab === 'allies' ? b.allies : b.enemies;
    let maxDmg = 1;
    let topUid = null;
    let topDmgVal = 0;
    let totalPartyDmg = 0;
    for (const gu of group) {
      if (gu.telemetry.dmgDealt > maxDmg) maxDmg = gu.telemetry.dmgDealt;
      if (gu.telemetry.dmgDealt > topDmgVal) {
        topDmgVal = gu.telemetry.dmgDealt;
        topUid = gu.uid;
      }
      totalPartyDmg += gu.telemetry.dmgDealt;
    }

    if (d.tabMetaEl) {
      if (ui.battleTab === 'allies') {
        const alive = b.allies.filter((u) => u.alive).length;
        d.tabMetaEl.textContent = `総DPS ${Math.round(totalPartyDmg / sec)} / 生存 ${alive}/${b.allies.length}`;
      } else {
        const alive = b.enemies.filter((u) => u.alive).length;
        d.tabMetaEl.textContent = `残存 ${alive}/${b.enemies.length}`;
      }
    }

    const actingUid = b.activeAction ? b.activeAction.actor.uid : null;
    for (const [uid, card] of d.statusCardsMap.entries()) {
      const u = card.unit;
      const isMvp = u.isAlly && topDmgVal > 0 && uid === topUid;
      card.root.classList.toggle('is-dead', !u.alive);
      card.root.classList.toggle('is-acting', uid === actingUid);
      card.root.classList.toggle('is-selected', uid === ui.battleInspectUid);
      if (card.mvpTag) card.mvpTag.classList.toggle('is-mvp', isMvp);
      card.dpsBarFill.classList.toggle('is-mvp', isMvp);
      const hpStr = u.barrier > 0 ? `${u.hp}+${u.barrier}` : `${u.hp}/${u.maxHp}`;
      if (card.hpTxt.textContent !== hpStr) card.hpTxt.textContent = hpStr;

      // Update integrated DPS & Contribution telemetry cleanly
      const dps = Math.round(u.telemetry.dmgDealt / sec);
      const mainTxt = `DPS ${dps}`;
      if (card.dpsMainEl.textContent !== mainTxt) card.dpsMainEl.textContent = mainTxt;
      const subTxt = u.isAlly
        ? (u.telemetry.healing > 0
          ? `与${u.telemetry.dmgDealt} 癒${u.telemetry.healing}`
          : `与${u.telemetry.dmgDealt} 崩${u.telemetry.breakDealt}`)
        : `与${u.telemetry.dmgDealt} 被${u.telemetry.dmgTaken}`;
      if (card.dpsSubEl.textContent !== subTxt) card.dpsSubEl.textContent = subTxt;
      card.dpsTargetRatio = u.telemetry.dmgDealt > 0 ? Math.min(1, u.telemetry.dmgDealt / maxDmg) : 0;

      if (card.bossSkillEls) {
        for (let i = 0; i < card.bossSkillEls.length; i++) {
          const ct = u.skillCts[i] || 0;
          const lbl = ct > 0 ? `CT ${ct}` : '発動可';
          if (card.bossSkillEls[i].textContent !== lbl) {
            card.bossSkillEls[i].textContent = lbl;
            card.bossSkillEls[i].className = `txt-xs tnum ${ct > 0 ? 'txt-muted' : 'txt-ok'}`;
          }
        }
      }

      // Render buff/debuff/status/BREAK as crisp icons (+ remaining turns) ONLY when changed!
      const sig = buildStatusIconSignature(u);
      if (sig === card.lastIconSig) continue;
      card.lastIconSig = sig;
      clearNode(card.iconRow);

      let shown = 0;
      const maxChips = u.isAlly ? 6 : 9;
      if (u.broken && shown < maxChips) {
        card.iconRow.appendChild(el('span', { className: 'status-chip is-break', title: 'BREAK' }, [
          makeIcon(G.CONFIG.BUFF_ICON_MAP.breakState, 'g-icon-xs'),
          el('span', { text: String(u.breakTurnsLeft) })
        ]));
        shown++;
      }
      if (u.barrier > 0 && shown < maxChips) {
        card.iconRow.appendChild(el('span', { className: 'status-chip is-buff', title: '障壁' }, [
          makeIcon(G.CONFIG.BUFF_ICON_MAP.barrier, 'g-icon-xs')
        ]));
        shown++;
      }
      for (const st of u.statuses) {
        if (shown >= maxChips) break;
        const sDef = G.CONFIG.STATUS_MAP.get(st.id);
        if (!sDef) continue;
        card.iconRow.appendChild(el('span', { className: 'status-chip is-debuff', title: sDef.name }, [
          makeIcon(sDef.iconIdx, 'g-icon-xs'),
          el('span', { style: { color: sDef.color }, text: String(st.turns) })
        ]));
        shown++;
      }
      for (const bf of u.buffs) {
        if (shown >= maxChips) break;
        const idx = G.CONFIG.BUFF_ICON_MAP[bf.stat];
        if (idx === undefined) continue;
        const isDown = bf.stat.includes('Down');
        card.iconRow.appendChild(el('span', { className: `status-chip ${isDown ? 'is-debuff' : 'is-buff'}`, title: G.CONFIG.BUFF_LABELS[bf.stat] || bf.stat }, [
          makeIcon(idx, 'g-icon-xs'),
          el('span', { text: String(bf.turns) })
        ]));
        shown++;
      }
      if (shown === 0 && u.isAlly) {
        const ct2 = u.skillCts[1] > 0 ? `技2:${u.skillCts[1]}` : '技2:可';
        const ct3 = u.skillCts[2] > 0 ? `技3:${u.skillCts[2]}` : '技3:可';
        card.iconRow.appendChild(el('span', { className: 'txt-xs txt-muted tnum', text: `${ct2} ／ ${ct3}` }));
      } else if (shown === 0 && !u.isAlly) {
        const brkPct = Math.round((u.breakVal / Math.max(1, u.breakMax)) * 100);
        card.iconRow.appendChild(el('span', { className: 'txt-xs txt-muted tnum', text: `体勢 ${brkPct}%` }));
      }
    }
  }

  // 60FPS GPU-accelerated smooth gauge & integrated DPS bar synchronization!
  function syncBattleGauges60fps() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;

    // 1. Boss Giant HUD smooth bars
    const boss = b.enemies.find((e) => e.isBoss);
    if (boss && boss.alive) {
      const hpR = Math.max(0, Math.min(1, boss.displayHp / Math.max(1, boss.maxHp)));
      const brkR = boss.broken ? 0 : Math.max(0, Math.min(1, (boss.displayBreak ?? boss.breakVal) / Math.max(1, boss.breakMax)));
      d.bossHpFill.style.transform = `scaleX(${hpR.toFixed(4)})`;
      d.bossBrkFill.style.transform = `scaleX(${brkR.toFixed(4)})`;
    }

    // 2. Allies / Enemies Status Card smooth HP + Ghost + BREAK + Action + DPS Share Gauges
    if (ui.battleTab === 'allies' || ui.battleTab === 'enemies') {
      for (const card of d.statusCardsMap.values()) {
        const u = card.unit;
        const hpR = Math.max(0, Math.min(1, u.displayHp / Math.max(1, u.maxHp)));
        const ghR = Math.max(hpR, Math.min(1, u.ghostHp / Math.max(1, u.maxHp)));
        const gR = Math.max(0, Math.min(1, (u.displayGauge ?? u.gauge) / 1000));
        card.hpFill.style.transform = `scaleX(${hpR.toFixed(4)})`;
        card.hpGhost.style.transform = `scaleX(${ghR.toFixed(4)})`;
        card.actFill.style.transform = `scaleX(${gR.toFixed(4)})`;
        card.actFill.classList.toggle('is-full', gR >= 0.99);
        if (card.brkFill) {
          const brkR = u.broken ? 0 : Math.max(0, Math.min(1, (u.displayBreak ?? u.breakVal) / Math.max(1, u.breakMax)));
          card.brkFill.style.transform = `scaleX(${brkR.toFixed(4)})`;
        }
        card.dpsCurRatio += (card.dpsTargetRatio - card.dpsCurRatio) * 0.22;
        card.dpsBarFill.style.transform = `scaleX(${Math.max(0, Math.min(1, card.dpsCurRatio)).toFixed(4)})`;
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

    const sec = Math.max(0.5, b.combatElapsed);
    const dps = Math.round(u.telemetry.dmgDealt / sec);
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

    // Battle Telemetry strip (DPS, Damage, Heal/Barrier, Break)
    d.inspectOverlay.appendChild(el('div', { className: 'stat-grid tnum' }, [
      el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: 'DPS' }), el('strong', { className: 'txt-gold', text: String(dps) })]),
      el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '与ダメ' }), el('strong', { text: String(u.telemetry.dmgDealt) })]),
      el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: u.isAlly ? '癒・障壁' : '被ダメ' }), el('strong', { className: u.isAlly ? 'txt-ok' : '', text: String(u.isAlly ? u.telemetry.healing : u.telemetry.dmgTaken) })])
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

  function syncBattleActionTicker() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b || !d.actionTicker || !b.actionFeed) return;
    if (d.lastFeedSeq === b.actionFeedSeq) return;
    d.lastFeedSeq = b.actionFeedSeq;

    const entry = b.actionFeed;
    const m = entry.meta;
    const tick = d.actionTicker;
    tick.className = `battle-action-ticker is-${entry.category || 'sys'}`;
    clearNode(tick);

    if (!m || m.kind === 'sys' || m.kind === 'wave') {
      if (m && m.isBoss) tick.appendChild(makeIcon(G.CONFIG.BUFF_ICON_MAP.breakState, 'g-icon-xs'));
      tick.appendChild(el('span', { className: 'ticker-main txt-gold', text: (m && m.text) || entry.text }));
      return;
    }

    if (m.kind === 'break') {
      tick.appendChild(makeIcon(G.CONFIG.BUFF_ICON_MAP.breakState, 'g-icon-xs'));
      tick.appendChild(el('span', { className: 'ticker-main txt-warn', style: { fontWeight: '800' }, text: `${m.targetLabel} BREAK！` }));
      tick.appendChild(el('span', { className: 'ticker-res is-break', text: '被ダメ+40%' }));
      return;
    }

    if (m.kind === 'dot' || m.kind === 'cc') {
      if (m.iconIdx !== undefined) tick.appendChild(makeIcon(m.iconIdx, 'g-icon-xs'));
      tick.appendChild(el('span', { className: 'ticker-main' }, [
        el('span', { className: 'ticker-actor', text: m.targetLabel }),
        el('span', { className: 'ticker-target', text: m.kind === 'cc' ? `${m.label}で行動不能` : m.label })
      ]));
      if (m.value) tick.appendChild(el('span', { className: 'ticker-res is-enemy tnum', text: `-${m.value}` }));
      return;
    }

    // Cast / Attack / Support / Miss live callout
    const elDef = G.CONFIG.ELEMENT_MAP.get(m.elem);
    if (elDef) tick.appendChild(makeIcon(elDef.iconIdx, 'g-icon-xs'));
    tick.appendChild(el('span', { className: 'ticker-main' }, [
      el('span', { className: 'ticker-actor', text: m.actor }),
      el('span', { className: 'ticker-skill', text: m.skill }),
      el('span', { className: 'ticker-arrow', text: '▶' }),
      el('span', { className: 'ticker-target', text: m.targetLabel })
    ]));

    if (m.kind === 'miss') {
      tick.appendChild(el('span', { className: 'ticker-res txt-muted', text: '回避' }));
    } else if (m.kind === 'sup' && m.valueText) {
      tick.appendChild(el('span', { className: 'ticker-res is-heal tnum', text: m.valueText }));
    } else if (m.kind === 'atk' && m.valueText) {
      const valCls = m.isCrit ? 'is-crit' : (m.adv > 0 ? 'is-adv' : (entry.category === 'enemy' ? 'is-enemy' : ''));
      const tagTxt = m.isCrit ? `★${m.valueText}` : (m.adv > 0 ? `▲${m.valueText}` : m.valueText);
      tick.appendChild(el('span', { className: `ticker-res tnum ${valCls}`, text: tagTxt }));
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
    d.runLbl.textContent = b.autoRepeat
      ? `${b.stopAfterThisBattle ? '終了予約 ' : ''}周回#${b.runCount} ${mm}:${ss}`
      : `${mm}:${ss}`;

    // BOSS Giant HUD text (bars updated at 60fps in syncBattleGauges60fps!)
    if (boss && boss.alive) {
      d.bossHud.style.display = 'flex';
      d.bossNameEl.textContent = boss.broken ? `BOSS ${boss.name}  [BREAK中 +40%!]` : `BOSS ${boss.name}`;
      d.bossHpTxt.textContent = `HP ${boss.hp} / ${boss.maxHp}`;
    } else {
      d.bossHud.style.display = 'none';
    }

    syncBattleActionTicker();
    if (ui.battleTab === 'allies' || ui.battleTab === 'enemies') updateBattleUnitCards();
    if (ui.battleInspectUid) renderBattleInspectOverlay();
    if (ui.battleTab === 'result' && d.repeatLbl) {
      const showCd = b.autoRepeat && b.repeatCountdown > 0;
      d.repeatLbl.style.display = showCd ? 'block' : 'none';
      d.repeatLbl.textContent = showCd
        ? `自動周回：${b.repeatCountdown.toFixed(1)}秒後に次の出撃へ…`
        : '';
    }
  }

  // =========================================================================
  // 3. PARTY & PRESETS SCREEN (編成 — MAJOR OVERHAUL!)
  // =========================================================================
  function renderParty(preserveScrollTop) {
    renderPartyTop();
    clearNode(bottomContentEl);

    let activeSbox = null;

    // 4-Slot Visual Party Deck (Pixel Face Portraits + Element + Power, ZERO same-tap flicker!)
    const partyBar = el('div', { className: 'party-bar' });
    const faceJobs = [];
    save.party.forEach((hid, slotIdx) => {
      const hDef = G.UNITS.HERO_MAP.get(hid);
      const elInfo = G.CONFIG.ELEMENT_MAP.get(hDef.element);
      const isSel = ui.partySelectedSlot === slotIdx;
      const faceCv = el('canvas', { className: 'party-slot-face' });
      faceJobs.push([faceCv, hDef.spriteKey]);
      partyBar.appendChild(el('button', {
        type: 'button',
        className: `party-slot-btn${isSel ? ' is-selected' : ''}`,
        onClick: () => {
          if (ui.partySelectedSlot === slotIdx && ui.partySelectedHeroId === hid) return;
          G.AUDIO.playSe('tap');
          const topY = activeSbox ? activeSbox.getScrollTop() : 0;
          ui.partySelectedSlot = slotIdx;
          ui.partySelectedHeroId = hid;
          renderParty(topY);
        }
      }, [
        el('div', { className: 'party-slot-top' }, [
          faceCv,
          el('div', { className: 'party-slot-meta' }, [
            el('div', { className: 'row', style: { gap: '2px' } }, [
              makeIcon(elInfo.iconIdx, 'g-icon-xs'),
              el('span', { className: 'txt-xs txt-gold tnum', style: { fontSize: '9.5px', fontWeight: '800' }, text: `枠${slotIdx + 1}` })
            ]),
            el('span', { className: 'party-slot-name', text: hDef.name })
          ])
        ])
      ]));
    });

    // Cleanly separated 2-row controls: Row 1 = Bottom Mode Tabs, Row 2 = Top Display Page Switcher (min ~120px wide!)
    const modeTabs = el('div', { className: 'sub-tabs' }, [
      ['roster', '仲間一覧'], ['presets', 'プリセット']
    ].map(([id, lbl]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.partySubTab === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        if (ui.partySubTab === id) return;
        G.AUDIO.playSe('tap');
        ui.partySubTab = id;
        renderParty();
      }
    })));

    const detailBtns = [];
    const detailBar = el('div', { className: 'filter-grid-3' }, [
      ['stats', '能力詳細'], ['skills', '技一覧'], ['gear', 'シナジー・装備']
    ].map(([pid, lbl]) => {
      const btn = el('button', {
        type: 'button',
        className: `pill-btn${ui.partyDetailPage === pid ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => {
          if (ui.partyDetailPage === pid) return;
          G.AUDIO.playSe('tap');
          ui.partyDetailPage = pid;
          for (const d of detailBtns) d.el.classList.toggle('is-active', d.id === pid);
          renderPartyTop();
        }
      });
      detailBtns.push({ id: pid, el: btn });
      return btn;
    }));

    bottomContentEl.appendChild(partyBar);
    bottomContentEl.appendChild(modeTabs);
    bottomContentEl.appendChild(detailBar);

    // Paint all 4 pixel portraits synchronously right after attachment -> ZERO blank frame!
    for (const [cv, sk] of faceJobs) G.RENDERER.renderFacePortrait(cv, sk);

    if (ui.partySubTab === 'roster') {
      // Equal 7-column Element Filter Grid (eliminates 27px tiny buttons!)
      const fBar = el('div', { className: 'filter-grid-7' });
      fBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.partyElemFilter === 'all' ? ' is-active' : ''}`, text: '全',
        onClick: () => {
          if (ui.partyElemFilter === 'all') return;
          G.AUDIO.playSe('tap');
          ui.partyElemFilter = 'all';
          renderParty();
        }
      }));
      for (const e of G.CONFIG.ELEMENTS) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.partyElemFilter === e.id ? ' is-active' : ''}`, text: e.name,
          onClick: () => {
            if (ui.partyElemFilter === e.id) return;
            G.AUDIO.playSe('tap');
            ui.partyElemFilter = e.id;
            renderParty();
          }
        }));
      }

      // Sorted Hero Roster (MANDATORY: Element -> Race -> Class -> Gojuon!)
      const sbox = createScrollBox('panel-log');
      activeSbox = sbox;
      const sorted = [...G.UNITS.HEROES]
        .filter((h) => ui.partyElemFilter === 'all' || h.element === ui.partyElemFilter)
        .sort(G.CONFIG.compareUnitOrder);

      for (const h of sorted) {
        const build = G.BATTLE.computeHeroBuild(save, h.id, save.party);
        const inPartyIdx = save.party.indexOf(h.id);
        const races = h.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
        const cls = G.CONFIG.CLASS_MAP.get(h.classId)?.name || '';

        const row = el('div', {
          className: `list-card list-card-split${h.id === ui.partySelectedHeroId ? ' is-selected' : ''}`,
          dataset: { itemKey: h.id }
        }, [
          el('button', {
            type: 'button',
            className: 'list-card-hit',
            onClick: (ev) => {
              ev.currentTarget.focus({ preventScroll: true });
              if (ui.partySelectedHeroId === h.id) return;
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
            ])
          ]),
          el('button', {
            type: 'button',
            className: `btn-sprite roster-assign-btn ${inPartyIdx >= 0 ? 'btn-cobalt' : 'btn-emerald'}`,
            text: inPartyIdx >= 0 ? `枠${inPartyIdx + 1}編成中` : `枠${ui.partySelectedSlot + 1}へ配置`,
            onClick: (ev) => {
              ev.currentTarget.focus({ preventScroll: true });
              const topScroll = sbox.getScrollTop();
              const curIdx = save.party.indexOf(h.id);
              if (curIdx === ui.partySelectedSlot) {
                if (ui.partySelectedHeroId !== h.id) {
                  ui.partySelectedHeroId = h.id;
                  patchSelectionInPlace(sbox.viewport, h.id);
                  renderPartyTop();
                }
                return;
              }
              if (curIdx >= 0) {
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
              renderParty(topScroll);
            }
          })
        ]);
        sbox.viewport.appendChild(row);
      }

      bottomContentEl.appendChild(fBar);
      bottomContentEl.appendChild(sbox.el);
      if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
      else sbox.sync();
      return;
    }

    // Presets Sub-tab (6 full party + equips presets, UNIFORM 44px CTA buttons!)
    const sbox = createScrollBox('panel-log');
    activeSbox = sbox;
    save.presets.forEach((pr, idx) => {
      const names = pr.party ? pr.party.map((id) => G.UNITS.HERO_MAP.get(id)?.name).join('・') : '（未登録）';
      const card = el('button', {
        type: 'button',
        className: `list-card${idx === ui.partySelectedPreset ? ' is-selected' : ''}`,
        dataset: { itemKey: String(idx) },
        onClick: (ev) => {
          ev.currentTarget.focus({ preventScroll: true });
          if (ui.partySelectedPreset === idx) return;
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

    const presetBtns = el('div', { className: 'cta-grid-2' }, [
      el('button', {
        type: 'button', className: 'btn-sprite btn-primary btn-h-cta', text: '現在を保存',
        onClick: () => {
          const topY = sbox.getScrollTop();
          const cleanName = (nameInput.value || '').trim().slice(0, 14) || `編成 ${ui.partySelectedPreset + 1}`;
          const eqSnap = {};
          for (const hid of save.party) eqSnap[hid] = { ...save.heroes[hid].equips };
          save.presets[ui.partySelectedPreset] = { name: cleanName, party: [...save.party], equips: eqSnap };
          G.AUDIO.playSe('confirm');
          G.SECURITY.saveGame(save);
          showToast(`プリセット「${cleanName}」に編成と装備を保存しました`);
          renderParty(topY);
        }
      }),
      el('button', {
        type: 'button', className: 'btn-sprite btn-emerald btn-h-cta', text: '呼び出す',
        onClick: () => {
          const topY = sbox.getScrollTop();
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
          renderParty(topY);
        }
      })
    ]);

    bottomContentEl.appendChild(sbox.el);
    bottomContentEl.appendChild(nameInput);
    bottomContentEl.appendChild(presetBtns);
    if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
    else sbox.sync();
  }

  function renderPartyTop() {
    clearNode(topZoneEl);
    const hDef = G.UNITS.HERO_MAP.get(ui.partySelectedHeroId) || G.UNITS.HEROES[0];
    const build = G.BATTLE.computeHeroBuild(save, hDef.id, save.party);
    const races = hDef.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
    const cls = G.CONFIG.CLASS_MAP.get(hDef.classId)?.name || '';
    const slotNum = save.party.indexOf(hDef.id);

    const header = el('div', { className: 'top-header' }, [
      el('div', { className: 'row' }, [
        makeElemBadge(hDef.element),
        el('strong', { className: 'txt-md txt-gold', text: hDef.name }),
        el('span', { className: 'txt-xs txt-muted', text: `${races} / ${cls}` })
      ]),
      el('span', { className: 'txt-sm tnum txt-gold', text: `戦闘力 ${build.power}` })
    ]);

    const body = el('div', { className: 'top-body' });

    // Compact Top Showcase Strip (82x70 sprite box — fits cleanly on iPhone SE/14/15/16!)
    const stageBox = el('div', { className: 'sprite-stage-box' });
    const cv = el('canvas');
    stageBox.appendChild(cv);
    ui.showcaseCanvas = cv;
    ui.showcaseSpriteKey = hDef.spriteKey;

    const topRow = el('div', { className: 'row', style: { alignItems: 'stretch' } }, [
      stageBox,
      el('div', { className: 'panel-md col grow', style: { justifyContent: 'center', gap: '2px' } }, [
        el('div', { className: 'row-between' }, [
          el('span', { className: 'txt-sm txt-gold', style: { fontWeight: '700' }, text: hDef.title }),
          el('span', { className: slotNum >= 0 ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: slotNum >= 0 ? `枠${slotNum + 1}出撃中` : '待機中' })
        ]),
        el('div', { className: 'txt-xs', text: `発動セット：${build.activeSets.length ? build.activeSets.map((s) => `${s.set.name}(${s.tier})`).join('・') : 'なし'}` }),
        el('div', { className: 'txt-xs txt-ok tnum', text: `編成合計戦力：${G.BATTLE.computePartyPower(save, save.party)}` })
      ])
    ]);
    body.appendChild(topRow);

    if (ui.partyDetailPage === 'stats') {
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '4px' } });
      const sg = el('div', { className: 'stat-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        const eq = build.equipStats[k] || 0;
        sg.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('strong', { text: eq > 0 ? `${build.stats[k]}(+${eq})` : String(build.stats[k]) })
        ]));
      }
      panel.appendChild(sg);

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

      // Compact 3x2 Growth Cap Grid (NEVER clips even on iPhone SE / Dynamic Island!)
      const refStage = G.WORLD.STAGE_MAP.get(ui.homeStageId) || G.WORLD.STAGES[0];
      const caps = G.CONFIG.getHeroStageCaps(hDef, refStage.areaId, refStage.stageNum);
      const baseSt = save.heroes[hDef.id].stats;
      const gGrid = el('div', { className: 'growth-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        const atCap = baseSt[k] >= caps[k];
        gGrid.appendChild(el('div', { className: 'growth-cell' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('span', { className: atCap ? 'txt-ok' : '', text: `${baseSt[k]}/${caps[k]}` })
        ]));
      }
      panel.appendChild(el('div', { className: 'col', style: { gap: '2px', marginTop: 'auto' } }, [
        el('div', { className: 'row-between txt-xs' }, [
          el('span', { className: 'txt-gold', text: `基礎成長（目標：${refStage.shortName} 上限）` }),
          el('span', { className: 'txt-muted', text: '現在/上限' })
        ]),
        gGrid
      ]));
      body.appendChild(panel);
    } else if (ui.partyDetailPage === 'skills') {
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '4px' } });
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
      // Synergies & Gear Page — Displays ALL active synergies (ZERO 4-item truncation bug!) + 4-slot gear
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '4px' } });
      const invMap = new Map(save.inventory.map((i) => [i.uid, i]));
      const hEq = save.heroes[hDef.id].equips;
      panel.appendChild(el('div', { className: 'txt-xs txt-gold', text: `${hDef.name}の装備中武具` }));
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
      panel.appendChild(el('div', { className: 'txt-xs txt-gold', style: { marginTop: '2px' }, text: `発動中の編成シナジー（${syns.length}件）` }));
      if (!syns.length) {
        panel.appendChild(el('div', { className: 'txt-xs txt-muted', text: '現在発動しているシナジーはありません。属性・種族・クラスを組み合わせてみましょう。' }));
      } else {
        const synGrid = el('div', { className: 'synergy-grid' });
        for (const syn of syns) {
          synGrid.appendChild(el('div', { className: 'synergy-chip' }, [
            el('strong', { className: 'txt-gold', text: syn.name }),
            el('span', { className: 'txt-ok', text: syn.effectText })
          ]));
        }
        panel.appendChild(synGrid);
      }
      body.appendChild(panel);
    }

    topZoneEl.appendChild(header);
    topZoneEl.appendChild(body);

    // Synchronous initial paint right after attachment -> ZERO 1-frame black flash!
    G.RENDERER.renderSpriteShowcase(cv, hDef.spriteKey, lastClockSec);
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

    let activeSbox = null;

    // Compact 1-row 6-Hero Strip (ZERO same-tap re-render!)
    const heroStrip = el('div', { className: 'equip-hero-bar' });
    for (const h of G.UNITS.HEROES) {
      const act = h.id === ui.equipHeroId;
      heroStrip.appendChild(el('button', {
        type: 'button',
        className: `equip-hero-btn${act ? ' is-active' : ''}`,
        text: h.name,
        onClick: () => {
          if (ui.equipHeroId === h.id) return;
          G.AUDIO.playSe('tap');
          const topY = activeSbox ? activeSbox.getScrollTop() : 0;
          ui.equipHeroId = h.id;
          renderEquip(topY);
        }
      }));
    }

    // Permanent 3-equal-column Sub-tabs (NEVER shifts widths when switching tabs!)
    const tabs = el('div', { className: 'sub-tabs' }, [
      ['list', '装備一覧'], ['bulk', '一括売却'], ['auto', '自動売却']
    ].map(([id, lbl]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.equipSubTab === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        if (ui.equipSubTab === id) return;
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
      const hasActiveFilter = ui.equipSlotFilter !== 'all' || ui.equipQualityFilter !== 'all';
      const filterSummaryParts = [];
      if (ui.equipSlotFilter !== 'all') filterSummaryParts.push(G.CONFIG.SLOT_MAP.get(ui.equipSlotFilter)?.name || '');
      if (ui.equipQualityFilter !== 'all') filterSummaryParts.push(ui.equipQualityFilter);
      const filterLabel = hasActiveFilter
        ? `絞込中：${filterSummaryParts.join(' / ')} ${ui.equipFilterOpen ? '▲' : '▼'}`
        : (ui.equipFilterOpen ? '部位・品質で絞り込み ▲' : '部位・品質で絞り込み ▼');

      // Dedicated compact filter toggle bar (tab widths above stay 100% frozen!)
      const filterToggleRow = el('div', { className: 'row', style: { flexShrink: '0', gap: '4px' } }, [
        el('button', {
          type: 'button',
          className: `pill-btn grow${(ui.equipFilterOpen || hasActiveFilter) ? ' is-active' : ''}`,
          text: filterLabel,
          onClick: () => {
            G.AUDIO.playSe('tap');
            const topY = activeSbox ? activeSbox.getScrollTop() : 0;
            ui.equipFilterOpen = !ui.equipFilterOpen;
            renderEquip(topY);
          }
        }),
        hasActiveFilter ? el('button', {
          type: 'button',
          className: 'pill-btn',
          style: { minWidth: '58px' },
          text: '解除',
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.equipSlotFilter = 'all';
            ui.equipQualityFilter = 'all';
            renderEquip();
          }
        }) : null
      ]);
      bottomContentEl.appendChild(filterToggleRow);

      // Equal-width Filter Grids when expanded (eliminates 23.7px tiny R button!)
      if (ui.equipFilterOpen) {
        const slotRow = el('div', { className: 'filter-grid-5' });
        slotRow.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.equipSlotFilter === 'all' ? ' is-active' : ''}`, text: '全部位',
          onClick: () => { if (ui.equipSlotFilter === 'all') return; G.AUDIO.playSe('tap'); ui.equipSlotFilter = 'all'; renderEquip(); }
        }));
        for (const sl of G.CONFIG.EQUIP_SLOTS) {
          slotRow.appendChild(el('button', {
            type: 'button', className: `pill-btn${ui.equipSlotFilter === sl.id ? ' is-active' : ''}`, text: sl.name,
            onClick: () => { if (ui.equipSlotFilter === sl.id) return; G.AUDIO.playSe('tap'); ui.equipSlotFilter = sl.id; renderEquip(); }
          }));
        }

        const qualRow = el('div', { className: 'filter-grid-6' });
        qualRow.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.equipQualityFilter === 'all' ? ' is-active' : ''}`, text: '全品質',
          onClick: () => { if (ui.equipQualityFilter === 'all') return; G.AUDIO.playSe('tap'); ui.equipQualityFilter = 'all'; renderEquip(); }
        }));
        for (const q of G.CONFIG.QUALITIES) {
          qualRow.appendChild(el('button', {
            type: 'button', className: `pill-btn${ui.equipQualityFilter === q.id ? ' is-active' : ''}`, text: q.name,
            onClick: () => {
              G.AUDIO.playSe('tap');
              ui.equipQualityFilter = ui.equipQualityFilter === q.id ? 'all' : q.id;
              renderEquip();
            }
          }));
        }

        bottomContentEl.appendChild(el('div', { className: 'equip-filter-drawer' }, [slotRow, qualRow]));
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
      activeSbox = sbox;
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
            if (ui.equipSelectedUid === it.uid) return;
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

      // Uniform 44px Fixed-Ratio Action Grid (ZERO height step / ZERO width jitter!)
      const actionBar = el('div', { className: 'cta-grid-equip' });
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
          className: `btn-sprite btn-h-cta ${isEquippedByHero ? 'btn-secondary' : 'btn-primary'}`,
          text: isEquippedByHero ? '外す' : `${G.UNITS.HERO_MAP.get(ui.equipHeroId).name}に装備`,
          onClick: () => {
            const topY = sbox.getScrollTop();
            if (isEquippedByHero) {
              curHeroEq[tpl.slot] = null;
              G.AUDIO.playSe('cancel');
              showToast(`${tpl.name}を外しました`);
            } else {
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
          type: 'button', className: 'btn-sprite btn-cobalt btn-h-cta',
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
          type: 'button', className: 'btn-sprite btn-secondary btn-h-cta', disabled: !canSell,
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
      bottomContentEl.appendChild(sbox.el);
      bottomContentEl.appendChild(actionBar);
      if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
      else sbox.sync();
      return;
    }

    if (ui.equipSubTab === 'bulk') {
      const sellable = getSortedInventory().filter((x) => !ownerMap.has(x.item.uid) && !x.item.locked && x.quality !== 'UR');
      const sbox = createScrollBox('panel-log');
      activeSbox = sbox;

      const quickBar = el('div', { className: 'filter-grid-4' }, [
        ['N', 'N選択'], ['R', 'R以下'], ['SR', 'SR以下'], ['clear', '選択解除']
      ].map(([mode, lbl]) => el('button', {
        type: 'button', className: 'pill-btn', text: lbl,
        onClick: () => {
          const topY = sbox.getScrollTop();
          G.AUDIO.playSe('tap');
          ui.equipBulkSelected.clear();
          if (mode !== 'clear') {
            const maxOrd = G.CONFIG.QUALITY_MAP.get(mode).order;
            for (const x of sellable) {
              if (G.CONFIG.QUALITY_MAP.get(x.quality).order <= maxOrd) ui.equipBulkSelected.add(x.item.uid);
            }
          }
          renderEquip(topY);
        }
      })));

      if (!sellable.length) {
        sbox.viewport.appendChild(el('div', { className: 'txt-xs txt-muted', style: { padding: '12px', textAlign: 'center' }, text: '売却可能な装備がありません（装備中・ロック・URは保護されています）' }));
      }
      for (const x of sellable) {
        const checked = ui.equipBulkSelected.has(x.item.uid);
        const qDef = G.CONFIG.QUALITY_MAP.get(x.quality);
        const statusLbl = el('span', { className: checked ? 'txt-xs txt-gold' : 'txt-xs txt-muted', text: checked ? '選択中' : '未選択' });
        const row = el('button', {
          type: 'button',
          className: `list-card${checked ? ' is-selected' : ''}`,
          dataset: { itemKey: x.item.uid },
          onClick: (ev) => {
            ev.currentTarget.focus({ preventScroll: true });
            G.AUDIO.playSe('tap');
            if (ui.equipBulkSelected.has(x.item.uid)) ui.equipBulkSelected.delete(x.item.uid);
            else ui.equipBulkSelected.add(x.item.uid);
            const nowChecked = ui.equipBulkSelected.has(x.item.uid);
            ev.currentTarget.classList.toggle('is-selected', nowChecked);
            statusLbl.className = nowChecked ? 'txt-xs txt-gold' : 'txt-xs txt-muted';
            statusLbl.textContent = nowChecked ? '選択中' : '未選択';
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
          statusLbl
        ]);
        sbox.viewport.appendChild(row);
      }

      const sellBtn = el('button', { type: 'button', className: 'btn-sprite btn-primary btn-h-cta', style: { width: '100%' } });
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
        const topY = sbox.getScrollTop();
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
        renderEquip(topY);
      });
      updateBulkCta();

      bottomContentEl.appendChild(quickBar);
      bottomContentEl.appendChild(sbox.el);
      bottomContentEl.appendChild(sellBtn);
      if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
      else sbox.sync();
      return;
    }

    // Auto-Sell Sub-tab (fixed-size toggle button — ZERO jitter!)
    const panel = el('div', { className: 'panel-lg col grow', style: { gap: '8px' } }, [
      el('div', { className: 'row-between' }, [
        el('strong', { className: 'txt-sm txt-gold', text: '獲得時の自動売却' }),
        el('button', {
          type: 'button',
          className: `btn-sprite toggle-fixed-btn ${save.autoSell.enabled ? 'btn-emerald' : 'btn-secondary'}`,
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
      el('div', { className: 'sub-tabs' }, ['N', 'R', 'SR', 'SSR'].map((q) => el('button', {
        type: 'button',
        className: `btn-sprite btn-tab${save.autoSell.maxQuality === q ? ' is-active' : ''}`,
        text: `${q}以下`,
        onClick: () => {
          if (save.autoSell.maxQuality === q) return;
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

    // Bulk-Sell Mode Synced Top-Zone Summary!
    if (ui.equipSubTab === 'bulk') {
      const ownerMap = getEquippedOwnerMap();
      let sellableCnt = 0, protectedCnt = 0, selCnt = 0, selMedals = 0;
      for (const it of save.inventory) {
        const isProt = ownerMap.has(it.uid) || it.locked || it.quality === 'UR';
        if (isProt) {
          protectedCnt++;
        } else {
          sellableCnt++;
          if (ui.equipBulkSelected.has(it.uid)) {
            selCnt++;
            selMedals += G.CONFIG.QUALITY_MAP.get(it.quality)?.sellMedal || 0;
          }
        }
      }
      const header = el('div', { className: 'top-header' }, [
        el('strong', { className: 'txt-md txt-gold', text: '一括売却サマリー' }),
        el('div', { className: 'row txt-xs tnum' }, [
          makeIcon(26, 'g-icon-sm'),
          el('span', { className: 'txt-gold', text: `装備メダル ${save.equipMedals}` })
        ])
      ]);
      const selItem = save.inventory.find((i) => i.uid === ui.equipSelectedUid);
      const selTpl = selItem ? G.WORLD.EQUIP_TPL_MAP.get(selItem.tplId) : null;
      const selStats = selItem && selTpl ? G.WORLD.getEquipStats(selItem.tplId, selItem.quality) : null;
      const previewBlock = selItem && selTpl ? el('div', { className: 'col', style: { gap: '4px', borderTop: '1px solid #4a3a29', paddingTop: '6px' } }, [
        el('div', { className: 'row-between' }, [
          el('div', { className: 'row' }, [makeQualityBadge(selItem.quality), el('strong', { className: 'txt-sm txt-gold', text: selTpl.name })]),
          el('span', { className: 'txt-xs txt-muted', text: G.WORLD.SET_MAP.get(selTpl.setId)?.name || '' })
        ]),
        el('div', { className: 'stat-grid tnum' }, G.CONFIG.STAT_KEYS.filter((k) => selStats[k]).map((k) =>
          el('div', { className: 'stat-cell' }, [
            el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
            el('strong', { text: `+${selStats[k]}` })
          ])
        ))
      ]) : el('div', { className: 'txt-xs txt-muted', text: '売却する装備を選ぶと、ここに性能プレビューが表示されます。' });

      topZoneEl.appendChild(header);
      topZoneEl.appendChild(el('div', { className: 'top-body' }, [
        el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '7px' } }, [
          el('div', { className: 'stat-grid tnum' }, [
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '選択中' }), el('strong', { className: selCnt > 0 ? 'txt-gold' : 'txt-muted', text: `${selCnt}件` })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '獲得予定' }), el('strong', { className: selMedals > 0 ? 'txt-ok' : 'txt-muted', text: `+${selMedals}` })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '売却対象' }), el('strong', { text: `${sellableCnt}件` })])
          ]),
          el('div', { className: 'stat-cell row-between tnum' }, [
            el('span', { className: 'txt-ok', text: '安全保護（装備中・ロック・UR）' }),
            el('strong', { className: 'txt-muted', text: `${protectedCnt}件 保護中` })
          ]),
          previewBlock
        ])
      ]));
      return;
    }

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

    // Selected Item Comparison Card (top-aligned, ZERO dead vertical void!)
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
        sg.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('span', {}, [
            el('strong', { className: val > 0 ? '' : 'txt-muted', text: val > 0 ? `+${val}` : '0' }),
            curUid !== sel.uid && diff !== 0
              ? el('span', { className: diff > 0 ? 'txt-ok' : 'txt-danger', text: ` (${formatDelta(diff)})` })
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

      const curTpl = curItem ? G.WORLD.EQUIP_TPL_MAP.get(curItem.tplId) : null;
      const slDefSel = G.CONFIG.SLOT_MAP.get(tpl.slot);
      const compareStrip = el('div', { className: 'stat-cell row-between' }, [
        el('span', { className: 'txt-muted', text: `現在の${slDefSel ? slDefSel.name : '装備'}` }),
        el('span', { className: curItem ? 'txt-gold' : 'txt-muted', text: curItem && curTpl ? `[${curItem.quality}] ${curTpl.name}` : '未装備' })
      ]);

      body.appendChild(el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '6px' } }, [
        el('div', { className: 'col', style: { gap: '4px' } }, [
          el('div', { className: 'row-between' }, [
            el('div', { className: 'row' }, [
              makeQualityBadge(sel.quality),
              el('strong', { className: 'txt-sm txt-gold', text: tpl.name })
            ]),
            el('span', { className: 'txt-xs txt-muted', text: `入手：${tpl.dropText}` })
          ]),
          compareStrip,
          el('div', { className: 'stat-cell tnum' }, [
            el('span', { className: 'txt-muted', text: `${hDef.name} 装備時戦闘力` }),
            el('strong', { className: pDiff > 0 ? 'txt-ok' : (pDiff < 0 ? 'txt-danger' : 'txt-gold'), text: curUid === sel.uid ? `${build.power}（現在装備中）` : `${build.power} → ${nextPower} (${formatDelta(pDiff)})` })
          ]),
          sg
        ]),
        sDef ? el('div', { className: 'col', style: { gap: '3px', borderTop: '1px solid #4a3a29', paddingTop: '5px', marginTop: 'auto' } }, [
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
  function renderExchange(preserveScrollTop) {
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
          if (ui.exchangeSelectedId === ex.id) return;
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

    const buyBtn = el('button', { type: 'button', className: 'btn-sprite btn-primary btn-h-cta', style: { width: '100%' } });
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
      const topY = sbox.getScrollTop();
      save.otherworldMedals -= ex.cost;
      const uid = `eq_${save.nextEquipSeq++}`;
      save.inventory.push({ uid, tplId: ex.tplId, quality: ex.quality, locked: true });
      if (!save.encyclopedia.equips.includes(ex.tplId)) save.encyclopedia.equips.push(ex.tplId);
      G.AUDIO.playSe('victory');
      G.SECURITY.saveGame(save);
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(ex.tplId);
      showToast(`UR「${tpl.name}」を交換しました！（保護ロック済）`);
      renderExchange(topY);
    });
    updateExchangeCta();

    bottomContentEl.appendChild(sbox.el);
    bottomContentEl.appendChild(buyBtn);
    if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
    else sbox.sync();
  }

  function renderExchangeTop() {
    clearNode(topZoneEl);
    const ex = G.WORLD.EXCHANGE_ITEMS.find((x) => x.id === ui.exchangeSelectedId) || G.WORLD.EXCHANGE_ITEMS[0];
    const tpl = G.WORLD.EQUIP_TPL_MAP.get(ex.tplId);
    const sDef = G.WORLD.SET_MAP.get(tpl.setId);
    const stats = G.WORLD.getEquipStats(ex.tplId, ex.quality);
    const owned = save.inventory.filter((i) => i.tplId === ex.tplId && i.quality === ex.quality).length;

    // Header shows ONLY Otherworld Medals (exchange currency — zero confusing unused Equip Medal clutter!)
    const header = el('div', { className: 'top-header' }, [
      el('strong', { className: 'txt-md txt-gold', text: '異界交換所' }),
      el('div', { className: 'row txt-xs tnum' }, [
        makeIcon(25, 'g-icon-sm'),
        el('span', { className: 'txt-gold', text: `異界メダル ${save.otherworldMedals}` })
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
        el('span', { className: hasIt ? 'txt-ok' : 'txt-muted', text: hasIt ? '所持済' : '未所持' })
      ]);
    }));

    const body = el('div', { className: 'top-body' }, [
      el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '7px' } }, [
        el('div', { className: 'col', style: { gap: '4px' } }, [
          el('div', { className: 'row-between' }, [
            el('div', { className: 'row' }, [
              makeQualityBadge(ex.quality),
              el('strong', { className: 'txt-md txt-gold', text: tpl.name })
            ]),
            el('span', { className: 'txt-xs txt-muted tnum', text: `${G.CONFIG.SLOT_MAP.get(tpl.slot).name} ／ 所持 ${owned}` })
          ]),
          sg
        ]),
        el('div', { className: 'col', style: { gap: '3px', borderTop: '1px solid #4a3a29', paddingTop: '5px' } }, [
          el('div', { className: 'txt-xs txt-gold', text: `セット効果「${sDef.name}」` }),
          el('div', { className: 'txt-xs', text: `2箇所：${sDef.bonus2Text}` }),
          el('div', { className: 'txt-xs', text: `4箇所：${sDef.bonus4Text}` })
        ]),
        el('div', { className: 'col', style: { gap: '4px', borderTop: '1px solid #4a3a29', paddingTop: '5px', marginTop: 'auto' } }, [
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
        if (ui.encycTab === id) return;
        G.AUDIO.playSe('tap');
        ui.encycTab = id;
        ui.encycSelectedId = null;
        renderEncyclopedia();
      }
    })));
    bottomContentEl.appendChild(tabs);

    // Context filter strip (uniform grids, ZERO tiny buttons, ZERO same-tap flicker!)
    if (ui.encycTab === 'heroes') {
      const fBar = el('div', { className: 'filter-grid-7' });
      fBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.encycHeroElemFilter === 'all' ? ' is-active' : ''}`, text: '全',
        onClick: () => { if (ui.encycHeroElemFilter === 'all') return; G.AUDIO.playSe('tap'); ui.encycHeroElemFilter = 'all'; renderEncyclopedia(); }
      }));
      for (const e of G.CONFIG.ELEMENTS) {
        fBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.encycHeroElemFilter === e.id ? ' is-active' : ''}`, text: e.name,
          onClick: () => { if (ui.encycHeroElemFilter === e.id) return; G.AUDIO.playSe('tap'); ui.encycHeroElemFilter = e.id; renderEncyclopedia(); }
        }));
      }
      bottomContentEl.appendChild(fBar);
    } else if (ui.encycTab === 'enemies') {
      bottomContentEl.appendChild(el('div', { className: 'filter-grid-2' }, [
        ['normal', '一般'], ['boss', 'BOSS']
      ].map(([id, lbl]) => el('button', {
        type: 'button', className: `pill-btn${ui.encycEnemyBossFilter === id ? ' is-active' : ''}`, text: lbl,
        onClick: () => { if (ui.encycEnemyBossFilter === id) return; G.AUDIO.playSe('tap'); ui.encycEnemyBossFilter = id; ui.encycSelectedId = null; renderEncyclopedia(); }
      }))));
    } else if (ui.encycTab === 'equips') {
      const catBar = el('div', { className: 'filter-grid-2' }, [['normal', '一般'], ['event', 'EVENT']].map(([id, lbl]) =>
        el('button', {
          type: 'button', className: `pill-btn${ui.encycEquipCatFilter === id ? ' is-active' : ''}`, text: lbl,
          onClick: () => { if (ui.encycEquipCatFilter === id) return; G.AUDIO.playSe('tap'); ui.encycEquipCatFilter = id; ui.encycSelectedId = null; renderEncyclopedia(); }
        })
      ));
      const slotBar = el('div', { className: 'filter-grid-5' });
      slotBar.appendChild(el('button', {
        type: 'button', className: `pill-btn${ui.encycEquipSlotFilter === 'all' ? ' is-active' : ''}`, text: '全部位',
        onClick: () => { if (ui.encycEquipSlotFilter === 'all') return; G.AUDIO.playSe('tap'); ui.encycEquipSlotFilter = 'all'; renderEncyclopedia(); }
      }));
      for (const sl of G.CONFIG.EQUIP_SLOTS) {
        slotBar.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.encycEquipSlotFilter === sl.id ? ' is-active' : ''}`, text: sl.name,
          onClick: () => { if (ui.encycEquipSlotFilter === sl.id) return; G.AUDIO.playSe('tap'); ui.encycEquipSlotFilter = sl.id; renderEncyclopedia(); }
        }));
      }
      bottomContentEl.appendChild(catBar);
      bottomContentEl.appendChild(slotBar);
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
          if (ui.encycSelectedId === item.id) return;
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
      const baseSummary = ui.encycTab === 'heroes' && item.baseStats
        ? `初期能力：HP ${item.baseStats.hp} / 物攻 ${item.baseStats.atk} / 魔攻 ${item.baseStats.matk} / 速度 ${item.baseStats.spd}`
        : (item.isBoss ? '区分：BOSS（単独出現・BREAK有効）' : '区分：一般（スライム種）');

      // Removed redundant skill-name chips; replaced with non-duplicated role/base info!
      const topRow = el('div', { className: 'row', style: { alignItems: 'stretch' } }, [
        stageBox,
        el('div', { className: 'panel-md col grow', style: { justifyContent: 'center', gap: '3px' } }, [
          el('div', { className: 'row' }, [
            makeElemBadge(item.element),
            el('strong', { className: 'txt-md txt-gold', text: item.name }),
            item.isBoss ? makeStdBadge('BOSS', 2) : null
          ]),
          el('div', { className: 'txt-xs txt-muted', text: `${races} ／ ${cls}${item.title ? ' ／ ' + item.title : ''}` }),
          el('div', { className: 'txt-xs tnum', text: baseSummary })
        ])
      ]);
      body.appendChild(topRow);

      // Smoked Dark Archive Parchment card — goes STRAIGHT into body text (NO "紹介文" header!)
      const parch = el('div', { className: 'panel-parchment col grow', style: { justifyContent: 'flex-start', gap: '5px' } }, [
        el('div', { className: 'intro-box', text: item.intro }),
        el('div', { className: 'col', style: { gap: '2px' } }, item.skills.map((sk) => {
          const multTxt = sk.mult > 0 ? `${Math.round(sk.mult * 100)}%${sk.hits > 1 ? `×${sk.hits}` : ''}` : '補助';
          return el('div', { className: 'txt-xs' }, [
            el('span', { className: 'txt-gold', style: { fontWeight: '700' }, text: `技${sk.tier}「${sk.name}」` }),
            el('span', { className: 'txt-info tnum', text: `(${multTxt}/CT${sk.ct})` }),
            el('span', { className: 'txt-muted', text: `：${sk.desc}` })
          ]);
        })),
        el('div', { className: 'txt-xs txt-muted tnum', style: { marginTop: 'auto' }, text: `属性耐性：${G.CONFIG.ELEMENTS.map((e) => `${e.name}${item.elemRes[e.id] >= 0 ? '+' : ''}${item.elemRes[e.id] || 0}%`).join(' ')}` })
      ]);
      body.appendChild(parch);
      topZoneEl.appendChild(body);

      // Synchronous initial paint right after attachment -> ZERO 1-frame black flash!
      G.RENDERER.renderSpriteShowcase(cv, item.spriteKey, lastClockSec);
      return;
    } else if (ui.encycTab === 'equips') {
      const sDef = G.WORLD.SET_MAP.get(item.setId);
      const refQ = item.isExchangeOnly ? 'UR' : 'SR';
      const refStats = G.WORLD.getEquipStats(item.id, refQ);
      const sg = el('div', { className: 'stat-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        if (!refStats[k]) continue;
        sg.appendChild(el('div', { className: 'stat-cell stat-cell-parchment' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('strong', { className: 'txt-gold', text: `+${refStats[k]}` })
        ]));
      }

      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { justifyContent: 'flex-start', gap: '5px' } }, [
        el('div', { className: 'row-between' }, [
          el('strong', { className: 'txt-md txt-gold', text: item.name }),
          el('span', { className: 'txt-xs txt-muted', text: `${G.CONFIG.SLOT_MAP.get(item.slot).name} ／ 入手：${item.dropText}` })
        ]),
        el('div', { className: 'intro-box', text: item.intro }),
        el('div', { className: 'txt-xs txt-gold', style: { fontWeight: '700' }, text: `参考性能（品質 ${refQ}）` }),
        sg,
        sDef ? el('div', { className: 'txt-xs', style: { marginTop: 'auto' }, text: `セット「${sDef.name}」：2箇所(${sDef.bonus2Text}) ／ 4箇所(${sDef.bonus4Text})` }) : null
      ]));
    } else if (ui.encycTab === 'synergies') {
      const activeSyns = G.BATTLE.getActiveSynergies(save.party);
      const isNowActive = activeSyns.some((s) => s.id === item.id);
      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { gap: '7px', justifyContent: 'flex-start' } }, [
        el('div', { className: 'row-between' }, [
          el('strong', { className: 'txt-lg txt-gold', text: item.name }),
          el('span', { className: isNowActive ? 'txt-xs txt-ok' : 'txt-xs txt-muted', style: { fontWeight: '800' }, text: isNowActive ? '現在の編成で発動中' : '現在の編成では未発動' })
        ]),
        el('div', { className: 'intro-box', text: `発動条件：${item.condText}` }),
        el('div', { className: 'stat-cell stat-cell-parchment', style: { padding: '6px 8px' } }, [
          el('span', { className: 'txt-muted', text: '発動効果' }),
          el('strong', { className: 'txt-md txt-ok', text: item.effectText })
        ])
      ]));
    } else {
      body.appendChild(el('div', { className: 'panel-parchment col grow', style: { gap: '7px', justifyContent: 'flex-start' } }, [
        el('div', { className: 'row-between' }, [
          el('div', { className: 'row' }, [
            makeIcon(item.iconIdx, 'g-icon-lg'),
            el('strong', { className: 'txt-lg txt-gold', text: `${item.name}（${item.short}）` })
          ]),
          el('span', { className: 'txt-xs txt-info', style: { fontWeight: '700' }, text: item.isCC ? '行動阻害（CC）' : '継続・弱体異常' })
        ]),
        el('div', { className: 'intro-box', text: item.desc }),
        el('div', { className: 'stat-cell stat-cell-parchment', style: { padding: '5px 8px' } }, [
          el('span', { className: 'txt-muted', text: 'BOSS戦での挙動' }),
          el('span', { className: 'txt-xs txt-gold', text: item.isCC ? '未BREAK時は大量の体勢削りへ変換' : '耐性に応じて通常どおり付与' })
        ])
      ]));
    }

    topZoneEl.appendChild(body);
  }

  // =========================================================================
  // 7. MENU SCREEN (ヘルプ & 設定・データ管理 — COMPACT VOLUME & UNIFORM 3-COL BUTTONS!)
  // =========================================================================
  function renderMenu(preserveScrollTop) {
    renderMenuTop();
    clearNode(bottomContentEl);

    const tabs = el('div', { className: 'sub-tabs' }, [
      ['settings', '設定・データ'], ['help', 'ヘルプ']
    ].map(([id, lbl]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.menuSubTab === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        if (ui.menuSubTab === id) return;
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
            if (ui.helpSelectedId === topic.id) return;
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
      if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
      else sbox.sync();
      return;
    }

    // Settings & Data Management — ALL controls mutate in-place so scroll NEVER jumps to top!
    const sbox = createScrollBox('panel-log');
    const st = save.settings;

    // Compact single-line Volume Row (BGM & SE inside ONE panel -> cuts height by ~50%!)
    function buildCompactVolumeRow(shortLabel, volKey, muteKey, playPreviewSe) {
      const pctEl = el('span', { className: 'vol-pct-val tnum' });
      const muteBtn = el('button', { type: 'button', className: 'pill-btn vol-mute-btn' });
      const slider = el('input', {
        type: 'range', className: 'range-slider', min: 0, max: 100, step: 1,
        value: Math.round(st[volKey] * 100)
      });

      function syncVolUi() {
        const pct = Math.round(st[volKey] * 100);
        slider.value = String(pct);
        pctEl.textContent = st[muteKey] ? '消音' : `${pct}%`;
        pctEl.classList.toggle('txt-muted', st[muteKey]);
        muteBtn.classList.toggle('is-active', st[muteKey]);
        muteBtn.textContent = st[muteKey] ? '消音' : '音ON';
      }

      function applyPct(nextPct, preview) {
        const clamped = Math.max(0, Math.min(100, Math.round(nextPct)));
        st[volKey] = clamped / 100;
        if (clamped > 0 && st[muteKey]) st[muteKey] = false;
        G.AUDIO.setSettings(st);
        G.SECURITY.saveGame(save);
        syncVolUi();
        renderMenuTop();
        if (preview && playPreviewSe) G.AUDIO.playSe('confirm');
      }

      slider.addEventListener('input', (e) => applyPct(Number(e.target.value), false));
      if (playPreviewSe) slider.addEventListener('change', () => G.AUDIO.playSe('confirm'));

      muteBtn.addEventListener('click', (ev) => {
        ev.currentTarget.focus({ preventScroll: true });
        st[muteKey] = !st[muteKey];
        G.AUDIO.setSettings(st);
        G.SECURITY.saveGame(save);
        syncVolUi();
        renderMenuTop();
      });

      const minusBtn = el('button', {
        type: 'button', className: 'pill-btn vol-step-btn', 'aria-label': `${shortLabel}を5%下げる`, text: '−',
        onClick: (ev) => { ev.currentTarget.focus({ preventScroll: true }); applyPct(Math.round(st[volKey] * 100) - 5, true); }
      });
      const plusBtn = el('button', {
        type: 'button', className: 'pill-btn vol-step-btn', 'aria-label': `${shortLabel}を5%上げる`, text: '＋',
        onClick: (ev) => { ev.currentTarget.focus({ preventScroll: true }); applyPct(Math.round(st[volKey] * 100) + 5, true); }
      });

      syncVolUi();
      return el('div', { className: 'vol-compact-row' }, [
        el('span', { className: 'vol-label', text: shortLabel }),
        muteBtn,
        minusBtn,
        el('div', { className: 'vol-slider-wrap' }, slider),
        plusBtn,
        pctEl
      ]);
    }

    sbox.viewport.appendChild(el('div', { className: 'panel-sm col', style: { gap: '3px', padding: '3px 5px' } }, [
      buildCompactVolumeRow('BGM', 'bgmVol', 'bgmMute', false),
      buildCompactVolumeRow('SE', 'seVol', 'seMute', true)
    ]));

    // Battle Speed & Cut-In ON/OFF (equal-width segments, ZERO scroll reset!)
    const speedBtns = [];
    const speedRow = el('div', { className: 'filter-grid-3', style: { width: '164px' } }, [1, 2, 3].map((sp) => {
      const btn = el('button', {
        type: 'button', className: `pill-btn${st.battleSpeed === sp ? ' is-active' : ''}`, text: `${sp}x`,
        onClick: (ev) => {
          ev.currentTarget.focus({ preventScroll: true });
          if (st.battleSpeed === sp) return;
          G.AUDIO.playSe('tap');
          st.battleSpeed = sp;
          G.SECURITY.saveGame(save);
          for (const b of speedBtns) b.el.classList.toggle('is-active', b.val === sp);
          renderMenuTop();
        }
      });
      speedBtns.push({ val: sp, el: btn });
      return btn;
    }));

    const cutBtns = [];
    const cutOnNow = st.cutInMode !== 'off';
    const cutRow = el('div', { className: 'filter-grid-2', style: { width: '164px' } }, [['on', 'ON'], ['off', 'OFF']].map(([m, l]) => {
      const btn = el('button', {
        type: 'button', className: `pill-btn${(m === 'on' ? cutOnNow : !cutOnNow) ? ' is-active' : ''}`, text: l,
        onClick: (ev) => {
          ev.currentTarget.focus({ preventScroll: true });
          if (st.cutInMode === m) return;
          G.AUDIO.playSe('tap');
          st.cutInMode = m;
          G.SECURITY.saveGame(save);
          for (const b of cutBtns) b.el.classList.toggle('is-active', b.val === m);
          renderMenuTop();
        }
      });
      cutBtns.push({ val: m, el: btn });
      return btn;
    }));

    sbox.viewport.appendChild(el('div', { className: 'panel-sm col', style: { gap: '3px', padding: '3px 5px' } }, [
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: '基本戦闘速度' }),
        speedRow
      ]),
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: '技3カットイン演出' }),
        cutRow
      ])
    ]));

    // Data Management (保存 / 復元 / 削除) — STRICT 3-EQUAL-COLUMN 42px UNIFORM BUTTONS (ZERO size disparity/shift!)
    const ioArea = el('textarea', { className: 'text-area-box', placeholder: '保存コードの出力・復元用コードの貼り付け欄' });
    const delBtn = el('button', {
      type: 'button', className: `btn-sprite btn-h-ctrl ${ui.resetArm > 0 ? 'btn-primary' : 'btn-secondary'}`,
      text: ui.resetArm > 0 ? '削除確定' : '削除',
      onClick: (ev) => {
        ev.currentTarget.focus({ preventScroll: true });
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
          delBtn.className = 'btn-sprite btn-h-ctrl btn-primary';
          delBtn.textContent = '削除確定';
        }
      }
    });

    sbox.viewport.appendChild(el('div', { className: 'panel-sm col', style: { gap: '4px', padding: '3px 5px' } }, [
      el('div', { className: 'txt-xs txt-gold', text: '冒険データの管理' }),
      ioArea,
      el('div', { className: 'cta-grid-3' }, [
        el('button', {
          type: 'button', className: 'btn-sprite btn-cobalt btn-h-ctrl', text: '保存',
          onClick: (ev) => {
            ev.currentTarget.focus({ preventScroll: true });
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
          type: 'button', className: 'btn-sprite btn-emerald btn-h-ctrl', text: '復元',
          onClick: (ev) => {
            ev.currentTarget.focus({ preventScroll: true });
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
        delBtn
      ])
    ]));

    bottomContentEl.appendChild(sbox.el);
    if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
    else sbox.sync();
  }

  function renderMenuTop() {
    clearNode(topZoneEl);
    if (ui.menuSubTab === 'help') {
      const idx = Math.max(0, HELP_TOPICS.findIndex((t) => t.id === ui.helpSelectedId));
      const topic = HELP_TOPICS[idx] || HELP_TOPICS[0];
      topZoneEl.appendChild(el('div', { className: 'top-header' }, [
        el('strong', { className: 'txt-md txt-gold', text: '冒険の手引き' }),
        el('span', { className: 'txt-xs tnum txt-muted', text: `${idx + 1} / ${HELP_TOPICS.length}` })
      ]));
      topZoneEl.appendChild(el('div', { className: 'top-body' }, [
        el('div', { className: 'panel-parchment col grow', style: { gap: '6px', justifyContent: 'flex-start' } }, [
          el('strong', { className: 'txt-md txt-gold', text: topic.title }),
          ...topic.lines.map((line) => el('div', { className: 'intro-box', text: line }))
        ])
      ]));
      return;
    }

    const clearedCnt = Object.keys(save.clearedStages).length;
    const cutLabel = save.settings.cutInMode === 'off' ? 'OFF' : 'ON';
    const knownAll = save.encyclopedia.heroes.length + save.encyclopedia.enemies.length + save.encyclopedia.equips.length;
    const totalAll = G.UNITS.HEROES.length + G.UNITS.ENEMIES.length + G.WORLD.EQUIP_TEMPLATES.length;
    const encycPct = Math.min(100, Math.round((knownAll / Math.max(1, totalAll)) * 100));
    const clearPct = Math.min(100, Math.round((clearedCnt / 60) * 100));
    const autoSellTxt = save.autoSell.enabled ? `ON（${save.autoSell.maxQuality}以下）` : 'OFF';

    topZoneEl.appendChild(el('div', { className: 'top-header' }, [
      el('strong', { className: 'txt-md txt-gold', text: '設定と冒険記録' }),
      el('span', { className: 'txt-xs tnum txt-muted', text: `Sloppers` })
    ]));
    topZoneEl.appendChild(el('div', { className: 'top-body' }, [
      el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '6px' } }, [
        el('div', { className: 'col', style: { gap: '4px' } }, [
          el('div', { className: 'txt-xs txt-gold', text: '現在の記録' }),
          el('div', { className: 'stat-grid tnum' }, [
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '制覇数' }), el('strong', { text: `${clearedCnt}/60` })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '所持装備' }), el('strong', { text: `${save.inventory.length}` })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '編成戦力' }), el('strong', { text: String(G.BATTLE.computePartyPower(save, save.party)) })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '異界メダル' }), el('strong', { className: 'txt-gold', text: String(save.otherworldMedals) })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '装備メダル' }), el('strong', { text: String(save.equipMedals) })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '演出' }), el('strong', { text: cutLabel })])
          ])
        ]),
        el('div', { className: 'col', style: { gap: '4px', borderTop: '1px solid #4a3a29', paddingTop: '5px' } }, [
          el('div', { className: 'row-between txt-xs tnum' }, [
            el('span', { className: 'txt-gold', text: 'ステージ制覇進捗' }),
            el('span', { className: 'txt-muted', text: `${clearedCnt} / 60 (${clearPct}%)` })
          ]),
          el('div', { className: 'progress-bar-bg' }, [
            el('div', { className: 'progress-bar-fill', style: { width: `${clearPct}%` } })
          ]),
          el('div', { className: 'row-between txt-xs tnum' }, [
            el('span', { className: 'txt-gold', text: '冒険図鑑の記録率' }),
            el('span', { className: 'txt-muted', text: `${knownAll} / ${totalAll} (${encycPct}%)` })
          ]),
          el('div', { className: 'progress-bar-bg' }, [
            el('div', { className: 'progress-bar-fill', style: { width: `${encycPct}%` } })
          ])
        ]),
        el('div', { className: 'col', style: { gap: '3px', borderTop: '1px solid #4a3a29', paddingTop: '5px' } }, [
          el('div', { className: 'txt-xs txt-muted tnum', text: `BGM：${save.settings.bgmMute ? '消音' : Math.round(save.settings.bgmVol * 100) + '%'} ／ SE：${save.settings.seMute ? '消音' : Math.round(save.settings.seVol * 100) + '%'} ／ 速度：${save.settings.battleSpeed}x` }),
          el('div', { className: 'txt-xs txt-muted', text: `自動周回初期値：${save.settings.autoRepeatDefault ? 'ON' : 'OFF'} ／ 自動売却：${autoSellTxt}` }),
          el('div', { className: 'txt-xs txt-muted', text: '「保存」で進行状況を控えておくと、いつでも「復元」から再開できます。' })
        ])
      ])
    ]));
  }

  // =========================================================================
  // 60FPS FRAME TICK (Drives Battle Simulation + Live Timeline + Smooth Gauges!)
  // =========================================================================
  function tick(dt, clockSec) {
    lastClockSec = clockSec;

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
      if (ui.turnOrderRenderer) ui.turnOrderRenderer.render(b);
      syncBattleGauges60fps();
      syncBattleActionTicker();

      if (ui.battleRetreatArm > 0) {
        ui.battleRetreatArm = Math.max(0, ui.battleRetreatArm - dt);
        if (ui.battleRetreatArm === 0) rebuildBattleControls();
      }

      // Transition to Victory / Defeat cleanly once (auto-close unit detail overlay!)
      if (prevPhase !== b.phase && (b.phase === 'victory' || b.phase === 'defeat')) {
        if (b.phase === 'victory') G.BATTLE.applyBattleVictoryRewards(save, b);
        ui.battleInspectUid = null;
        renderBattleInspectOverlay();
        ui.battleTab = 'result';
        rebuildBattleTabs();
        rebuildBattleTabBody();
        rebuildBattleControls();
      }

      // Seamless auto-repeat next sortie launch once countdown finishes (ZERO flicker!)
      if (b.phase === 'victory' && b.autoRepeat && b.result && b.repeatCountdown <= 0) {
        startBattle(b.stage.id, true, b.runCount + 1, true);
        return;
      }

      // Throttle DOM text/icon HUD updates to ~10Hz (gauges, timeline & action ticker run at 60fps!)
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
