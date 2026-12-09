'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  const { el, clearNode, makeIcon, makeElemBadge, makeQualityBadge, makeStdBadge, makeGenderTag, showToast, clearToasts, createScrollBox, patchSelectionInPlace, formatDelta } = G.UI;
  const IC = G.CONFIG.UI_ICONS;

  function makeSecHdr(iconIdx, title, rightNode) {
    return el('div', { className: 'sec-hdr' }, [
      el('span', { className: 'sec-hdr-left' }, [
        iconIdx !== null && iconIdx !== undefined ? makeIcon(iconIdx, 'g-icon-xs') : null,
        el('span', { text: title })
      ]),
      rightNode || null
    ]);
  }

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
        '各キャラは「速度」に応じて行動ゲージが溜まり、満タンになった者から1体ずつ順番に行動します。発動した技と結果は行動表示で確認でき、味方・敵タブでHP・体勢・状態アイコン（2列表示）を把握できます。',
        '味方や敵のカードを選ぶと詳細情報が表示され、同じカードをもう一度選ぶと閉じます。技は「技1 ＜ 技2 ＜ 技3」の順に強力になり、技2・技3は再使用までの行動回数（CT）を持ちます。'
      ]
    },
    {
      id: 'h_ability', title: '固有アビリティと性別',
      lines: [
        '仲間はそれぞれ2種類の「固有アビリティ」を持っており、常時能力を高める特性や、開幕・BREAK時・状態異常特効など戦況に応じた効果を発揮します。',
        '各エリアの最奥に君臨するBOSSもそれぞれ固有の特性を持ち、HPが半分を下回ると強化や障壁を展開して反撃してきます。編成や図鑑で各キャラやBOSSの特性を確認しましょう。',
        'また全キャラ・敵には性別（男・女・不明）が設定されており、性別の組み合わせで発動する編成シナジーも存在します。'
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
        '戦闘に勝利すると、出撃した仲間の能力値（HPは1〜6ランダム、他は+1）が確率で上昇し、戦場のキャラ頭上に成長数値が表示されます。',
        '各ステージには能力値ごとの成長上限があり、上限に近づくほど上昇確率は穏やかになります。編成画面では制覇済みのうち最も成長上限が高いステージの基準が常に表示されます。',
        'エリア終盤のステージ上限付近まで鍛えることで、次のエリアの序盤へ無理なく挑めるよう調整されています。ステージ一覧の「成長余地」を目安に周回先を選びましょう。'
      ]
    },
    {
      id: 'h_equip', title: '装備・品質・セット効果・交換所',
      lines: [
        '装備箇所は「武器・主防具・副防具・装飾品」の4種、品質は「N ＜ R ＜ SR ＜ SSR ＜ UR」の5段階です。どのステージでもエリア装備4種と全品質が出現し、先のステージやBOSSほど高品質を狙いやすくなります。',
        '同じシリーズの装備を2箇所・4箇所揃えると強力な「セット効果」が発動します。2＋2の複合構成も、4箇所特化構成も自由です。',
        '交換所では「異界メダル」で「異界の秘宝」URセットを、不要装備の売却で貯めた「装備メダル」で「古鍛冶の覇具」URセットを交換できます。'
      ]
    },
    {
      id: 'h_synergy', title: '編成シナジーとプリセット',
      lines: [
        '4名の仲間の属性・種族・クラス・性別の組み合わせによって「編成シナジー」が発動し、仲間全体の能力やBREAK性能、回復量などが強化されます。',
        '2つの種族を併せ持つ仲間は複数の種族条件を同時に満たせるため、編成の幅が大きく広がります。',
        'お気に入りの仲間と装備の組み合わせは、最大6件までプリセットとして保存・呼び出しができます。'
      ]
    },
    {
      id: 'h_auto', title: '自動周回・演出・売却設定',
      lines: [
        '出撃前に「自動周回：ON」へ切り替えてから出撃すると、勝利後に1秒間隔で次の戦闘へ自動で進みます。「この戦闘で終了」を予約すると、終了した周に全周回の累計成長・保持装備・メダル合計をまとめて確認できます。',
        '技3カットイン演出のON/OFFは設定画面からいつでも切り替えられます。',
        '装備の「自動売却」を設定すると、指定品質以下の獲得装備を自動で装備メダルへ変換できます。自動売却された装備は戦果一覧には並ばず、獲得装備メダル合計のみ表示されます。UR装備・ロック中・装備中の品は常に保護されます。'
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
    battleTab: 'allies', // 'allies' | 'enemies'
    lastActiveBattleTab: 'allies',
    battleInspectUid: null,
    battleRetreatArm: 0,
    battleResultShown: false,
    repeatSession: null,
    battleDom: null,
    // Party
    partySubTab: 'roster', // 'roster' | 'presets'
    partyDetailPage: 'stats', // 'stats' | 'abilities' | 'skills' | 'gear' | 'synergy'
    partySynergyPage: 0,
    partySelectedSlot: 0,
    partySelectedHeroId: 'cedric',
    partyElemFilter: 'all',
    partyRaceFilter: 'all',
    partyFilterOpen: false,
    partySelectedPreset: 0,
    // Equip
    equipSubTab: 'list', // 'list' | 'bulk' | 'auto'
    equipHeroId: 'cedric',
    equipHeroDrawerOpen: false,
    equipSlotFilter: 'all',
    equipQualityFilter: 'all',
    equipFilterOpen: false,
    equipSelectedUid: null,
    equipBulkSelected: new Set(),
    // Exchange
    exchangeTab: 'otherworldMedals', // 'otherworldMedals' | 'equipMedals'
    exchangeSelectedId: null,
    // Encyclopedia
    encycTab: 'heroes', // 'heroes' | 'enemies' | 'equips' | 'synergies' | 'statuses'
    encycUnitPage: 'profile', // 'profile' | 'combat'
    encycEnemyBossFilter: 'normal', // 'normal' | 'boss'
    encycEnemyElemFilter: 'all',
    encycEnemyRaceFilter: 'all',
    encycEquipCatFilter: 'normal',  // 'normal' | 'event'
    encycEquipSlotFilter: 'all',
    encycHeroElemFilter: 'all',
    encycHeroRaceFilter: 'all',
    encycFilterOpen: false,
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
            cleared
              ? el('span', { className: 'row txt-xs txt-ok', style: { gap: '2px' } }, [makeIcon(IC.victory, 'g-icon-xs'), el('span', { text: '制覇済' })])
              : el('span', { className: 'txt-xs txt-muted', text: `${st.wavesCount}WAVE` })
          ]),
          el('div', { className: 'row-between list-card-sub tnum' }, [
            el('span', { text: `推奨戦力 ${st.recPower} / 異界メダル ${st.medalMin}〜${st.medalMax}` }),
            el('span', { className: `txt-${hr.tone}`, text: `成長余地:${hr.label}` })
          ])
        ])
      ]);
      sbox.viewport.appendChild(card);
    }

    // Primary Sortie CTA row: Compact 36px height & fixed 128px auto-repeat column (ZERO jitter!)
    const autoBtn = el('button', {
      type: 'button',
      className: `btn-sprite btn-h-cta ${ui.homeAutoRepeat ? 'btn-emerald' : 'btn-secondary'}`,
      onClick: () => {
        G.AUDIO.playSe('tap');
        ui.homeAutoRepeat = !ui.homeAutoRepeat;
        save.settings.autoRepeatDefault = ui.homeAutoRepeat;
        G.SECURITY.saveGame(save);
        syncAutoBtn();
      }
    });
    function syncAutoBtn() {
      clearNode(autoBtn);
      autoBtn.className = `btn-sprite btn-h-cta ${ui.homeAutoRepeat ? 'btn-emerald' : 'btn-secondary'}`;
      autoBtn.appendChild(makeIcon(IC.autoRepeat, 'g-icon-xs'));
      autoBtn.appendChild(el('span', { text: ui.homeAutoRepeat ? '自動周回:ON' : '自動周回:OFF' }));
    }
    syncAutoBtn();
    const ctaBar = el('div', { className: 'cta-grid-home' }, [
      el('button', {
        type: 'button',
        className: 'btn-sprite btn-primary btn-h-cta',
        onClick: () => startBattle(ui.homeStageId, ui.homeAutoRepeat, 1, false)
      }, [makeIcon(7, 'g-icon-sm'), el('span', { text: '出撃する' })]),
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
    const enemyRow = el('div', { className: 'row-wrap' }, uniqEnemyIds.map((eid) => {
      const eDef = G.UNITS.ENEMY_MAP.get(eid);
      const elDef = G.CONFIG.ELEMENT_MAP.get(eDef.element);
      return el('span', { className: 'enemy-preview-chip' }, [
        makeIcon(elDef.iconIdx, 'g-icon-sm'),
        el('span', { className: eDef.isBoss ? 'txt-danger' : '', text: eDef.isBoss ? `BOSS ${eDef.name}` : eDef.name })
      ]);
    }));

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
    const clearCnt = save.clearedStages[stage.id] || 0;
    const areaCleared = G.WORLD.STAGES.filter((s) => s.areaId === stage.areaId && save.clearedStages[s.id]).length;

    const infoCard = el('div', { className: 'panel-md col grow', style: { justifyContent: 'space-between', gap: '4px' } }, [
      el('div', { className: 'row-between tnum' }, [
        el('span', { className: 'txt-sm' }, [
          el('span', { className: 'txt-muted txt-xs', text: '編成戦力 ' }),
          el('strong', { className: powerTone, text: String(partyPower) }),
          el('span', { className: 'txt-muted txt-xs', text: ` ／ 推奨 ${stage.recPower}` })
        ]),
        el('span', { className: `row txt-xs txt-${hr.tone}`, style: { gap: '2px', fontWeight: '700' } }, [
          makeIcon(IC.growth, 'g-icon-xs'),
          el('span', { text: `成長余地:${hr.label}` })
        ])
      ]),
      el('div', { className: 'col', style: { gap: '3px' } }, [
        makeSecHdr(7, '出現敵', el('span', { className: 'txt-xs txt-muted tnum', text: `エリア踏破 ${areaCleared}/10${clearCnt > 0 ? ` ・ 制覇${clearCnt}回` : ''}` })),
        enemyRow
      ]),
      el('div', { className: 'col', style: { gap: '3px' } }, [
        makeSecHdr(IC.setBonus, `獲得装備（${setDef ? setDef.name : ''}）`, el('span', { className: 'txt-xs txt-muted', text: '全4部位・N〜UR' })),
        dropGrid,
        setDef ? el('div', { className: 'txt-xs txt-muted', style: { paddingLeft: '2px' }, text: `2箇所：${setDef.bonus2Text}` }) : null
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
  // 2. BATTLE SCREEN (DPS Abolished -> 2-Row Status Icons + Spacious Top Result)
  // =========================================================================
  function createRepeatSession(stageId) {
    return {
      stageId,
      runs: 0,
      otherworldMedals: 0,
      equipMedals: 0,
      statUpMap: new Map(), // heroId -> { name, stats: Map<statKey, { label, inc, val }> }
      dropsKept: []
    };
  }

  function accumulateRepeatResult(session, res) {
    if (!session || !res) return;
    session.runs += 1;
    session.otherworldMedals += res.otherworldMedals || 0;
    session.equipMedals += res.equipMedalsEarned || 0;
    for (const su of (res.statUps || [])) {
      let hRec = session.statUpMap.get(su.heroId);
      if (!hRec) {
        hRec = { heroId: su.heroId, name: su.name, stats: new Map() };
        session.statUpMap.set(su.heroId, hRec);
      }
      for (const g of su.gains) {
        const prev = hRec.stats.get(g.stat);
        if (prev) {
          prev.inc += g.inc;
          prev.val = g.val;
        } else {
          hRec.stats.set(g.stat, { stat: g.stat, label: g.label, inc: g.inc, val: g.val });
        }
      }
    }
    for (const it of (res.dropsKept || [])) {
      session.dropsKept.push(it);
    }
  }

  function startBattle(stageId, autoRepeat, runCount, seamless) {
    clearToasts();
    if (!seamless) G.AUDIO.playSe('confirm');

    const canReuse = Boolean(
      seamless && ui.screen === 'battle' && ui.battleDom && ui.battleCanvas && ui.battleRenderer && ui.turnOrderRenderer
    );

    if (!seamless || !autoRepeat || !ui.repeatSession || ui.repeatSession.stageId !== stageId) {
      ui.repeatSession = autoRepeat ? createRepeatSession(stageId) : null;
    }

    ui.screen = 'battle';
    ui.battleTab = (canReuse && autoRepeat) ? (ui.lastActiveBattleTab === 'enemies' ? 'enemies' : 'allies') : 'allies';
    ui.lastActiveBattleTab = ui.battleTab;
    ui.battleInspectUid = null;
    ui.battleRetreatArm = 0;
    ui.battleResultShown = false;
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
      ui.battleDom.resultOverlay.style.display = 'none';
      ui.battleDom.repeatBanner.style.display = 'none';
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
    const runLbl = el('span', { className: 'txt-xs tnum txt-light', style: { fontWeight: '700' }, text: b.autoRepeat ? `周回#${b.runCount} 00:00` : '00:00' });
    bHeader.appendChild(waveLbl);
    bHeader.appendChild(runLbl);

    // Real-time 60fps Canvas Turn-Order Timeline!
    const turnWrap = el('div', { className: 'turn-order-wrap' });
    const turnCanvas = el('canvas');
    turnWrap.appendChild(turnCanvas);

    // Real-time 1-Line Live Action Ticker
    const actionTicker = el('div', { className: 'battle-action-ticker is-sys' });

    const canvasBox = el('div', { className: 'battle-canvas-box' });
    const bCanvas = el('canvas');
    canvasBox.appendChild(bCanvas);

    // Boss Giant Bar Overlay (hidden unless boss alive)
    const bossHud = el('div', { className: 'boss-hud', style: { display: 'none' } });
    const bossTitleRow = el('div', { className: 'row-between txt-xs' });
    const bossNameEl = el('span', { className: 'txt-gold', style: { fontWeight: '700' }, text: 'BOSS でかスライム' });
    const bossHpTxt = el('span', { className: 'tnum', style: { fontWeight: '700' }, text: '' });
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

    // Non-intrusive Auto-Repeat 1s interval banner above battlefield (keeps overhead stat-ups visible!)
    const repeatBanner = el('div', { className: 'repeat-live-banner tnum' });
    canvasBox.appendChild(repeatBanner);

    // Spacious Top-Zone Victory / Defeat Result Overlay (Read-Only!)
    const resultOverlay = el('div', { className: 'top-result-overlay', style: { display: 'none' } });
    canvasBox.appendChild(resultOverlay);

    // Opaque Read-Only Unit Detail Overlay inside Top Zone (sits above result too!)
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
      repeatBanner, resultOverlay, inspectOverlay, tabBar, tabBody, ctrlBar,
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
    // Result is displayed spaciously in Top-Zone; bottom tabs stay strictly [味方][敵]
    const tabs = [{ id: 'allies', label: '味方' }, { id: 'enemies', label: '敵' }];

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
          ui.lastActiveBattleTab = t.id;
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

    const isEnd = b.phase === 'victory' || b.phase === 'defeat';
    const isRepeatingNow = b.phase === 'victory' && b.autoRepeat && b.repeatCountdown > 0;

    // Post-battle final state (manual end or auto-repeat ended): compact 1-row [もう一度 / 再挑戦] [拠点へ戻る]
    if (isEnd && !isRepeatingNow) {
      const wasRepeat = Boolean(ui.repeatSession);
      const retryLabel = b.phase === 'defeat' ? '再挑戦する' : (wasRepeat ? 'もう一度周回' : 'もう一度出撃');
      d.ctrlBar.appendChild(el('button', {
        type: 'button',
        className: 'btn-sprite btn-primary btn-h-ctrl',
        onClick: () => startBattle(b.stage.id, b.phase === 'defeat' ? false : wasRepeat, 1, true)
      }, [makeIcon(wasRepeat && b.phase === 'victory' ? IC.autoRepeat : 7, 'g-icon-xs'), el('span', { text: retryLabel })]));

      d.ctrlBar.appendChild(el('button', {
        type: 'button',
        className: 'btn-sprite btn-secondary btn-h-ctrl',
        onClick: () => {
          G.AUDIO.playSe('tap');
          exitBattleToHome();
        }
      }, [makeIcon(IC.retreat, 'g-icon-xs'), el('span', { text: '拠点へ戻る' })]));
      return;
    }

    // 1. Speed button (compact 34px height, 50% grid column)
    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: 'btn-sprite btn-cobalt btn-h-ctrl',
      onClick: () => {
        G.AUDIO.playSe('tap');
        b.speed = b.speed === 1 ? 2 : (b.speed === 2 ? 3 : 1);
        save.settings.battleSpeed = b.speed;
        G.SECURITY.saveGame(save);
        rebuildBattleControls();
      }
    }, [makeIcon(IC.speed, 'g-icon-xs'), el('span', { text: `速度 ${b.speed}x` })]));

    // 2. Right action button (strictly fixed 34px height & 50% width — ZERO size shift!)
    if (b.autoRepeat) {
      d.ctrlBar.appendChild(el('button', {
        type: 'button',
        className: `btn-sprite btn-h-ctrl ${b.stopAfterThisBattle ? 'btn-emerald is-active' : 'btn-secondary'}`,
        onClick: () => {
          G.AUDIO.playSe('tap');
          if (isRepeatingNow) {
            // Stop immediately during 1s interval and show cumulative summary!
            b.autoRepeat = false;
            b.repeatCountdown = 0;
            b.resultRevealDelay = 0;
            ui.battleResultShown = true;
            d.repeatBanner.style.display = 'none';
            renderBattleResultOverlay();
            rebuildBattleControls();
            return;
          }
          b.stopAfterThisBattle = !b.stopAfterThisBattle;
          showToast(b.stopAfterThisBattle ? 'この戦闘の勝利後に自動周回を終了します' : '終了予約を解除しました');
          rebuildBattleControls();
        }
      }, [makeIcon(IC.autoRepeat, 'g-icon-xs'), el('span', { text: isRepeatingNow ? '周回終了' : (b.stopAfterThisBattle ? '終了予約済' : 'この戦闘で終了') })]));
      return;
    }

    d.ctrlBar.appendChild(el('button', {
      type: 'button',
      className: `btn-sprite btn-h-ctrl ${ui.battleRetreatArm > 0 ? 'btn-primary' : 'btn-secondary'}`,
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
    }, [makeIcon(IC.retreat, 'g-icon-xs'), el('span', { text: ui.battleRetreatArm > 0 ? '撤退確定' : '撤退' })]));
  }

  function exitBattleToHome() {
    clearToasts();
    ui.battle = null;
    ui.battleRenderer = null;
    ui.turnOrderRenderer = null;
    ui.turnOrderCanvas = null;
    ui.battleDom = null;
    ui.repeatSession = null;
    ui.battleResultShown = false;
    ui.screen = 'home';
    G.AUDIO.playBgm('hub');
    renderNav();
    renderScreen();
  }

  function renderBattleResultOverlay() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b || !d.resultOverlay) return;
    if (!ui.battleResultShown) {
      d.resultOverlay.style.display = 'none';
      return;
    }

    const isDefeat = b.phase === 'defeat';
    const isRepeatSummary = Boolean(ui.repeatSession && ui.repeatSession.runs > 0);
    d.resultOverlay.className = `top-result-overlay${isDefeat ? ' is-defeat' : ''}`;
    d.resultOverlay.style.display = 'flex';
    clearNode(d.resultOverlay);

    if (isDefeat && !isRepeatSummary) {
      d.resultOverlay.appendChild(el('div', { className: 'row-between' }, [
        el('div', { className: 'row', style: { gap: '5px' } }, [
          makeIcon(IC.retreat, 'g-icon-sm'),
          el('strong', { className: 'txt-md txt-danger', text: `敗北… ${b.stage.name}` })
        ]),
        el('span', { className: 'txt-xs txt-muted tnum', text: `WAVE ${b.waveIdx + 1}/${b.stage.wavesCount}` })
      ]));
      d.resultOverlay.appendChild(el('div', { className: 'intro-box', text: '前のステージで基礎能力値を伸ばしたり、固有アビリティ・編成シナジー・装備セットを見直すと突破しやすくなります。' }));
      return;
    }

    // Gather display payload (either cumulative auto-repeat summary or single-battle result)
    let titleText = `勝利！ ${b.stage.name}`;
    let owMedals = 0;
    let eqMedals = 0;
    let statUpRows = [];
    let dropsKept = [];

    if (isRepeatSummary) {
      const s = ui.repeatSession;
      titleText = isDefeat
        ? `周回終了（${s.runs}周制覇後に敗北）`
        : `自動周回まとめ（全${s.runs}周完了）`;
      owMedals = s.otherworldMedals;
      eqMedals = s.equipMedals;
      statUpRows = Array.from(s.statUpMap.values()).map((h) => ({
        name: h.name,
        gains: Array.from(h.stats.values())
      }));
      dropsKept = [...s.dropsKept];
    } else if (b.result) {
      owMedals = b.result.otherworldMedals || 0;
      eqMedals = b.result.equipMedalsEarned || 0;
      statUpRows = b.result.statUps || [];
      dropsKept = [...(b.result.dropsKept || [])];
    }

    // Sort kept drops highest quality first (UR -> N) and NEVER display sold equips!
    dropsKept.sort((a, z) => (G.CONFIG.QUALITY_MAP.get(z.quality)?.order ?? 0) - (G.CONFIG.QUALITY_MAP.get(a.quality)?.order ?? 0));

    // 1. Header strip with Crown + Medal totals
    d.resultOverlay.appendChild(el('div', { className: 'row-between', style: { borderBottom: '1px solid #6b522a', paddingBottom: '4px' } }, [
      el('div', { className: 'row', style: { gap: '5px' } }, [
        makeIcon(isDefeat ? IC.retreat : IC.victory, 'g-icon-sm'),
        el('strong', { className: `txt-md ${isDefeat ? 'txt-danger' : 'txt-gold'}`, text: titleText })
      ]),
      el('div', { className: 'row txt-xs tnum', style: { gap: '6px' } }, [
        el('span', { className: 'row txt-gold', style: { gap: '2px' } }, [makeIcon(25, 'g-icon-xs'), el('span', { text: `+${owMedals}` })]),
        eqMedals > 0 ? el('span', { className: 'row txt-info', style: { gap: '2px' } }, [makeIcon(26, 'g-icon-xs'), el('span', { text: `+${eqMedals}` })]) : null
      ])
    ]));

    // 2. Stat Growth Summary block
    const upBlock = el('div', { className: 'col', style: { gap: '3px' } }, [
      makeSecHdr(IC.growth, isRepeatSummary ? '累計 能力成長' : '戦闘後の能力成長')
    ]);
    if (!statUpRows.length) {
      upBlock.appendChild(el('div', { className: 'txt-xs txt-muted', style: { paddingLeft: '4px' }, text: '能力値の上昇なし（上限付近は低確率になります）' }));
    } else {
      for (const su of statUpRows) {
        const txt = su.gains.map((g) => `${g.label}+${g.inc}(${g.val})`).join('・');
        upBlock.appendChild(el('div', { className: 'stat-cell tnum' }, [
          el('strong', { className: 'txt-gold', text: su.name }),
          el('span', { className: 'txt-ok', text: txt })
        ]));
      }
    }
    d.resultOverlay.appendChild(upBlock);

    // 3. Kept Equipment Drops block (SOLD EQUIPS ARE STRICTLY HIDDEN!)
    const dropBlock = el('div', { className: 'col', style: { gap: '3px' } }, [
      makeSecHdr(IC.setBonus, '獲得装備', eqMedals > 0 ? el('span', { className: 'txt-xs txt-info tnum', text: `自動売却 装備メダル +${eqMedals}` }) : null)
    ]);
    if (!dropsKept.length) {
      dropBlock.appendChild(el('div', {
        className: 'txt-xs txt-muted',
        style: { paddingLeft: '4px' },
        text: eqMedals > 0 ? '保持した装備なし（自動売却分は装備メダルへ変換済）' : '獲得装備なし'
      }));
    } else {
      const maxShow = statUpRows.length >= 3 ? 4 : 6;
      const grid = el('div', { className: 'result-drops-grid' });
      for (const it of dropsKept.slice(0, maxShow)) {
        grid.appendChild(el('div', { className: 'result-drop-chip' }, [
          makeQualityBadge(it.quality),
          el('span', { text: it.name })
        ]));
      }
      dropBlock.appendChild(grid);
      if (dropsKept.length > maxShow) {
        dropBlock.appendChild(el('div', { className: 'txt-xs txt-muted tnum', style: { textAlign: 'right' }, text: `ほか獲得装備 ${dropsKept.length - maxShow}件（装備一覧に格納済）` }));
      }
    }
    d.resultOverlay.appendChild(dropBlock);
  }

  function rebuildBattleTabBody() {
    const d = ui.battleDom;
    const b = ui.battle;
    if (!d || !b) return;
    clearNode(d.tabBody);
    d.statusCardsMap.clear();
    d.tabMetaEl = null;

    // 1. ALLIES STATUS TAB (DPS Abolished -> Spacious 2-Row Status Icons, NO Close Button Shift!)
    if (ui.battleTab === 'allies') {
      const wrap = el('div', { className: 'battle-noscr-wrap' });
      const metaSpan = el('span', { className: 'txt-muted tnum', text: '' });
      d.tabMetaEl = metaSpan;
      const hdr = el('div', { className: 'row-between txt-xs txt-gold', style: { flexShrink: '0', fontWeight: '700' } }, [
        el('span', { text: '味方戦況（選択で詳細・再選択で閉じる）' }),
        metaSpan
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

    // 2. ENEMIES STATUS TAB (DPS Abolished -> Spacious 2-Row Status Icons, NO Close Button Shift!)
    if (ui.battleTab === 'enemies') {
      const wrap = el('div', { className: 'battle-noscr-wrap' });
      const metaSpan = el('span', { className: 'txt-muted tnum', text: '' });
      d.tabMetaEl = metaSpan;
      const hdr = el('div', { className: 'row-between txt-xs txt-danger', style: { flexShrink: '0', fontWeight: '700' } }, [
        el('span', { text: `敵戦況 WAVE ${b.waveIdx + 1}/${b.stage.wavesCount}（選択で詳細）` }),
        metaSpan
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
  }

  function buildBattleUnitCard(u, isSoloBoss) {
    const elInfo = G.CONFIG.ELEMENT_MAP.get(u.element);
    const hpGhost = el('div', { className: 'gauge-ghost-hp' });
    const hpFill = el('div', { className: `gauge-fill-hp${u.isAlly ? '' : ' is-enemy'}` });
    const hpTxt = el('span', { className: 'txt-xs tnum', style: { fontWeight: '700' }, text: `${u.hp}/${u.maxHp}` });
    const actFill = el('div', { className: `gauge-fill-act${u.isAlly ? '' : ' is-enemy'}` });
    const brkFill = !u.isAlly ? el('div', { className: 'gauge-fill-brk' }) : null;
    const iconRow = el('div', { className: 'status-icon-row' });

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
          el('span', { className: 'txt-gold', style: { fontWeight: '700' }, text: 'BOSS 技待機状況' }),
          el('span', { className: 'txt-warn', style: { fontWeight: '700' }, text: 'BREAK中 被ダメ+40%' })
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
        updateBattleUnitCards();
        renderBattleInspectOverlay();
      }
    }, [
      el('div', { className: 'row-between' }, [
        el('div', { className: 'row', style: { gap: '3px', minWidth: '0' } }, [
          makeIcon(elInfo ? elInfo.iconIdx : 5, 'g-icon-sm'),
          el('span', { className: 'txt-xs', style: { fontWeight: '800' }, text: u.name }),
          u.isBoss ? makeStdBadge('BOSS', 2) : null
        ]),
        hpTxt
      ]),
      el('div', { className: 'col', style: { gap: '2px' } }, [
        el('div', { className: 'gauge-frame-hp' }, [hpGhost, hpFill]),
        brkFill ? el('div', { className: 'gauge-frame-brk' }, brkFill) : null,
        el('div', { className: 'gauge-frame-act' }, actFill)
      ]),
      iconRow,
      bossTacticsBox
    ]);

    return {
      root, unit: u, hpGhost, hpFill, hpTxt, brkFill, actFill, iconRow,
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
    if (!u.isAlly && parts.length === 0) parts.push(`br:${Math.round((u.breakVal / Math.max(1, u.breakMax)) * 100)}`);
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

    if (d.tabMetaEl) {
      if (ui.battleTab === 'allies') {
        const alive = b.allies.filter((u) => u.alive).length;
        d.tabMetaEl.textContent = `生存 ${alive}/${b.allies.length}`;
      } else {
        const alive = b.enemies.filter((u) => u.alive).length;
        d.tabMetaEl.textContent = `残存 ${alive}/${b.enemies.length}`;
      }
    }

    const actingUid = b.activeAction ? b.activeAction.actor.uid : null;
    for (const [uid, card] of d.statusCardsMap.entries()) {
      const u = card.unit;
      card.root.classList.toggle('is-dead', !u.alive);
      card.root.classList.toggle('is-acting', uid === actingUid);
      card.root.classList.toggle('is-selected', uid === ui.battleInspectUid);
      const hpStr = u.barrier > 0 ? `${u.hp}+${u.barrier}` : `${u.hp}/${u.maxHp}`;
      if (card.hpTxt.textContent !== hpStr) card.hpTxt.textContent = hpStr;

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

      // Render buff/debuff/status/BREAK as crisp 2-row wrapped icons (+ remaining turns) ONLY when changed!
      const sig = buildStatusIconSignature(u);
      if (sig === card.lastIconSig) continue;
      card.lastIconSig = sig;
      clearNode(card.iconRow);

      let shown = 0;
      const maxChips = u.isAlly ? 10 : 14;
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

  // 60FPS GPU-accelerated smooth unified gauge synchronization!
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

    // 2. Allies / Enemies Status Card smooth HP + Ghost + BREAK + Action Gauges (unified widths!)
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
      el('div', { className: 'row', style: { gap: '4px' } }, [
        makeElemBadge(u.element),
        el('strong', { className: 'txt-sm txt-gold', text: u.name }),
        makeGenderTag(u.gender, true),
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

    // Abilities block (if hero or boss!)
    if (u.abilities && u.abilities.length) {
      const abWrap = el('div', { className: 'col', style: { gap: '2px' } });
      for (const ab of u.abilities) {
        abWrap.appendChild(el('div', { className: 'panel-ability txt-xs', style: { padding: '1px 4px', borderWidth: '3px 4px' } }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'row txt-gold', style: { gap: '3px', fontWeight: '700' } }, [makeIcon(IC.ability, 'g-icon-xs'), el('span', { text: ab.name })]),
            el('span', { className: 'ability-tag', text: ab.tag })
          ]),
          el('div', { className: 'txt-muted', style: { fontSize: '9.8px', lineHeight: '1.2' }, text: ab.desc })
        ]));
      }
      d.inspectOverlay.appendChild(abWrap);
    }

    // Skills & CTs
    const skList = el('div', { className: 'col', style: { gap: '1px' } });
    u.def.skills.forEach((sk, idx) => {
      const ct = u.skillCts[idx] || 0;
      skList.appendChild(el('div', { className: 'txt-xs', style: { fontSize: '10px', lineHeight: '1.22' } }, [
        el('span', { className: 'txt-gold', style: { fontWeight: '700' }, text: `技${sk.tier}「${sk.name}」` }),
        el('span', { className: ct > 0 ? 'txt-muted' : 'txt-ok', text: ct > 0 ? `[CT${ct}] ` : '[可] ' }),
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
      d.bossNameEl.textContent = boss.broken ? `BOSS ${boss.name} [BREAK +40%!]` : `BOSS ${boss.name}`;
      d.bossHpTxt.textContent = `HP ${boss.hp} / ${boss.maxHp}`;
    } else {
      d.bossHud.style.display = 'none';
    }

    syncBattleActionTicker();
    if (ui.battleTab === 'allies' || ui.battleTab === 'enemies') updateBattleUnitCards();
    if (ui.battleInspectUid) renderBattleInspectOverlay();
    if (d.repeatBanner) {
      const showBanner = b.phase === 'victory' && b.autoRepeat && b.repeatCountdown > 0;
      d.repeatBanner.style.display = showBanner ? 'inline-flex' : 'none';
      if (showBanner) {
        clearNode(d.repeatBanner);
        d.repeatBanner.appendChild(makeIcon(IC.autoRepeat, 'g-icon-xs'));
        d.repeatBanner.appendChild(el('span', { text: `周回#${b.runCount} 勝利！ ${b.repeatCountdown.toFixed(1)}秒後に次戦へ` }));
      }
    }
  }

  // =========================================================================
  // 3. PARTY & PRESETS SCREEN (編成 — MAJOR OVERHAUL!)
  // =========================================================================
  function renderParty(preserveScrollTop) {
    renderPartyTop();
    clearNode(bottomContentEl);

    let activeSbox = null;

    // Vertical 4-Slot Visual Party Deck (Element+Slot -> 24x24 Pixel Face -> Full Centered Name!)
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
        el('div', { className: 'party-slot-head' }, [
          makeIcon(elInfo.iconIdx, 'g-icon-xs'),
          el('span', { className: 'txt-xs txt-gold tnum', style: { fontSize: '9.5px', fontWeight: '800' }, text: `枠${slotIdx + 1}` })
        ]),
        faceCv,
        el('span', { className: 'party-slot-name', text: hDef.name })
      ]));
    });

    // Mode Tabs + 4-Page Top Display Switcher (能力詳細 / 技・特性 / 装備 / シナジー)
    const modeTabs = el('div', { className: 'sub-tabs' }, [
      ['roster', '仲間一覧', 6], ['presets', 'プリセット', IC.preset]
    ].map(([id, lbl, ic]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.partySubTab === id ? ' is-active' : ''}`,
      onClick: () => {
        if (ui.partySubTab === id) return;
        G.AUDIO.playSe('tap');
        ui.partySubTab = id;
        renderParty();
      }
    }, [makeIcon(ic, 'g-icon-xs'), el('span', { text: lbl })])));

    const detailBtns = [];
    const detailBar = el('div', { className: 'filter-grid-5' }, [
      ['stats', '能力'], ['abilities', 'アビリティ'], ['skills', '技'], ['gear', '装備'], ['synergy', 'シナジー']
    ].map(([pid, lbl]) => {
      const btn = el('button', {
        type: 'button',
        className: `pill-btn${ui.partyDetailPage === pid ? ' is-active' : ''}`,
        style: { fontSize: '10px', padding: '0 2px' },
        text: lbl,
        onClick: () => {
          if (ui.partyDetailPage === pid) return;
          G.AUDIO.playSe('tap');
          ui.partyDetailPage = pid;
          ui.partySynergyPage = 0;
          renderParty(activeSbox ? activeSbox.getScrollTop() : undefined);
        }
      });
      detailBtns.push({ id: pid, el: btn });
      return btn;
    }));

    bottomContentEl.appendChild(partyBar);
    bottomContentEl.appendChild(modeTabs);
    bottomContentEl.appendChild(detailBar);

    // Bottom-zone pagination control ONLY when viewing Synergy page with > 6 active synergies (ZERO top-zone touch!)
    const activeSynsNow = G.BATTLE.getActiveSynergies(save.party);
    const synPages = Math.max(1, Math.ceil(activeSynsNow.length / 6));
    if (ui.partyDetailPage === 'synergy' && synPages > 1) {
      if (ui.partySynergyPage >= synPages) ui.partySynergyPage = 0;
      bottomContentEl.appendChild(el('div', { className: 'row-between', style: { flexShrink: '0', gap: '4px' } }, [
        el('button', {
          type: 'button', className: 'pill-btn', style: { minWidth: '64px' }, text: '◀ 前頁',
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.partySynergyPage = (ui.partySynergyPage - 1 + synPages) % synPages;
            renderParty(activeSbox ? activeSbox.getScrollTop() : undefined);
          }
        }),
        el('span', { className: 'txt-xs txt-gold tnum', text: `発動シナジー ${ui.partySynergyPage + 1} / ${synPages} ページ（全${activeSynsNow.length}件）` }),
        el('button', {
          type: 'button', className: 'pill-btn', style: { minWidth: '64px' }, text: '次頁 ▶',
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.partySynergyPage = (ui.partySynergyPage + 1) % synPages;
            renderParty(activeSbox ? activeSbox.getScrollTop() : undefined);
          }
        })
      ]));
    }

    // Paint all 4 pixel portraits synchronously right after attachment -> ZERO blank frame!
    for (const [cv, sk] of faceJobs) G.RENDERER.renderFacePortrait(cv, sk);

    if (ui.partySubTab === 'roster') {
      // Unified Collapsible 9-Slice Filter Bar (Element + Race) for 20-Hero Roster!
      const hasPartyFilter = ui.partyElemFilter !== 'all' || ui.partyRaceFilter !== 'all';
      const pSum = [];
      if (ui.partyElemFilter !== 'all') pSum.push(G.CONFIG.ELEMENT_MAP.get(ui.partyElemFilter)?.name || '');
      if (ui.partyRaceFilter !== 'all') pSum.push(G.CONFIG.RACE_MAP.get(ui.partyRaceFilter)?.name || '');

      const filterToggleRow = el('div', { className: 'row', style: { flexShrink: '0', gap: '4px' } }, [
        el('button', {
          type: 'button',
          className: `filter-bar-btn grow${(ui.partyFilterOpen || hasPartyFilter) ? ' is-active' : ''}`,
          onClick: () => {
            G.AUDIO.playSe('tap');
            const topY = activeSbox ? activeSbox.getScrollTop() : 0;
            ui.partyFilterOpen = !ui.partyFilterOpen;
            renderParty(topY);
          }
        }, [
          el('span', { className: 'row', style: { gap: '5px' } }, [
            makeIcon(IC.filter, 'g-icon-xs'),
            el('span', { text: hasPartyFilter ? `絞込中：${pSum.join(' / ')}` : '属性・種族で絞り込み' })
          ]),
          el('span', { className: 'txt-xs txt-gold', text: ui.partyFilterOpen ? '▲ 閉じる' : '▼ 開く' })
        ]),
        hasPartyFilter ? el('button', {
          type: 'button',
          className: 'pill-btn',
          style: { minWidth: '52px', height: '29px', minHeight: '29px' },
          text: '解除',
          onClick: () => {
            G.AUDIO.playSe('tap');
            ui.partyElemFilter = 'all';
            ui.partyRaceFilter = 'all';
            renderParty();
          }
        }) : null
      ]);
      bottomContentEl.appendChild(filterToggleRow);

      if (ui.partyFilterOpen) {
        const elRow = el('div', { className: 'filter-grid-7' });
        elRow.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.partyElemFilter === 'all' ? ' is-active' : ''}`, text: '全',
          onClick: () => { if (ui.partyElemFilter === 'all') return; G.AUDIO.playSe('tap'); ui.partyElemFilter = 'all'; renderParty(); }
        }));
        for (const e of G.CONFIG.ELEMENTS) {
          elRow.appendChild(el('button', {
            type: 'button', className: `pill-btn${ui.partyElemFilter === e.id ? ' is-active' : ''}`, text: e.name,
            onClick: () => { if (ui.partyElemFilter === e.id) return; G.AUDIO.playSe('tap'); ui.partyElemFilter = e.id; renderParty(); }
          }));
        }
        const raceRow = el('div', { className: 'filter-grid-4' });
        raceRow.appendChild(el('button', {
          type: 'button', className: `pill-btn${ui.partyRaceFilter === 'all' ? ' is-active' : ''}`, text: '全種族',
          onClick: () => { if (ui.partyRaceFilter === 'all') return; G.AUDIO.playSe('tap'); ui.partyRaceFilter = 'all'; renderParty(); }
        }));
        for (const r of G.CONFIG.RACES) {
          raceRow.appendChild(el('button', {
            type: 'button', className: `pill-btn${ui.partyRaceFilter === r.id ? ' is-active' : ''}`, text: r.name,
            onClick: () => { if (ui.partyRaceFilter === r.id) return; G.AUDIO.playSe('tap'); ui.partyRaceFilter = r.id; renderParty(); }
          }));
        }
        bottomContentEl.appendChild(el('div', { className: 'equip-filter-drawer' }, [elRow, raceRow]));
      }

      // Sorted Hero Roster (MANDATORY: Element -> Race -> Class -> Gojuon!)
      const sbox = createScrollBox('panel-log');
      activeSbox = sbox;
      const sorted = [...G.UNITS.HEROES]
        .filter((h) => (ui.partyElemFilter === 'all' || h.element === ui.partyElemFilter) &&
          (ui.partyRaceFilter === 'all' || h.races.includes(ui.partyRaceFilter)))
        .sort(G.CONFIG.compareUnitOrder);

      const listFaceJobs = [];
      if (!sorted.length) {
        sbox.viewport.appendChild(el('div', { className: 'txt-xs txt-muted', style: { padding: '14px', textAlign: 'center' }, text: '条件に一致する仲間がいません。' }));
      }
      for (const h of sorted) {
        const build = G.BATTLE.computeHeroBuild(save, h.id, save.party);
        const inPartyIdx = save.party.indexOf(h.id);
        const races = h.races.map((r) => G.CONFIG.RACE_MAP.get(r)?.name).join('・');
        const cls = G.CONFIG.CLASS_MAP.get(h.classId)?.name || '';
        const lfCv = el('canvas', { className: 'list-face-cv' });
        listFaceJobs.push([lfCv, h.spriteKey]);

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
            lfCv,
            el('div', { className: 'list-card-body' }, [
              el('div', { className: 'row-between' }, [
                el('div', { className: 'row', style: { gap: '4px' } }, [
                  el('span', { className: 'list-card-title', text: h.name }),
                  makeGenderTag(h.gender, true)
                ]),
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

      bottomContentEl.appendChild(sbox.el);
      for (const [cv, sk] of listFaceJobs) G.RENDERER.renderFacePortrait(cv, sk);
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
      el('div', { className: 'row', style: { gap: '4px' } }, [
        makeElemBadge(hDef.element),
        el('strong', { className: 'txt-md txt-gold', text: hDef.name }),
        makeGenderTag(hDef.gender, true),
        el('span', { className: 'txt-xs txt-muted', text: `${races} / ${cls}` })
      ]),
      el('span', { className: 'txt-sm tnum txt-gold', text: `戦力 ${build.power}` })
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
          el('span', { className: 'txt-sm txt-gold', text: hDef.title }),
          el('span', { className: slotNum >= 0 ? 'txt-xs txt-ok' : 'txt-xs txt-muted', text: slotNum >= 0 ? `枠${slotNum + 1}出撃中` : '待機中' })
        ]),
        el('div', { className: 'txt-xs', text: `発動セット：${build.activeSets.length ? build.activeSets.map((s) => `${s.set.name}(${s.tier})`).join('・') : 'なし'}` }),
        el('div', { className: 'row-between txt-xs tnum' }, [
          el('span', { className: 'txt-ok', text: `編成合計戦力：${G.BATTLE.computePartyPower(save, save.party)}` }),
          el('span', { className: 'txt-gold', text: `シナジー ${build.activeSyns.length}件` })
        ])
      ])
    ]);
    body.appendChild(topRow);

    if (ui.partyDetailPage === 'stats') {
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '4px' } });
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
      panel.appendChild(el('div', { className: 'stat-cell txt-xs', style: { padding: '2px 6px' } }, [
        el('span', { className: 'txt-muted', text: '状態異常耐性' }),
        el('span', { text: stResTxt })
      ]));

      // ALWAYS display highest cleared stage's growth cap (or 1-1 benchmark when 0 stages cleared)
      const highestCleared = G.CONFIG.getHighestClearedStage(save.clearedStages, G.WORLD.STAGES);
      const capStage = highestCleared || G.WORLD.STAGES[0];
      const capLabel = highestCleared ? `基礎成長（制覇最高：${capStage.shortName} 上限）` : `基礎成長（未制覇：1-1 目安）`;
      const caps = G.CONFIG.getHeroStageCaps(hDef, capStage.areaId, capStage.stageNum);
      const baseSt = save.heroes[hDef.id].stats;
      const gGrid = el('div', { className: 'growth-grid tnum' });
      for (const k of G.CONFIG.STAT_KEYS) {
        const atCap = baseSt[k] >= caps[k];
        gGrid.appendChild(el('div', { className: 'growth-cell' }, [
          el('span', { className: 'txt-muted', text: G.CONFIG.STAT_LABELS[k] }),
          el('span', { className: atCap ? 'txt-ok' : '', text: `${baseSt[k]}/${caps[k]}` })
        ]));
      }
      panel.appendChild(el('div', { className: 'col', style: { gap: '3px' } }, [
        makeSecHdr(IC.growth, capLabel, el('span', { className: 'txt-xs txt-muted', text: '現在/上限' })),
        gGrid
      ]));
      body.appendChild(panel);
    } else if (ui.partyDetailPage === 'abilities') {
      // Dedicated Engraved Passive Abilities Showcase — ZERO clipping on iPhone SE..PC!
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '5px' } });
      const abWrap = el('div', { className: 'col', style: { gap: '5px' } }, [
        makeSecHdr(IC.ability, `${hDef.name}の固有アビリティ`, el('span', { className: 'txt-xs txt-info', text: '常時・自動発動' }))
      ]);
      for (const ab of (hDef.abilities || [])) {
        abWrap.appendChild(el('div', { className: 'panel-ability ability-card', style: { padding: '4px 6px', gap: '3px' } }, [
          el('div', { className: 'row-between' }, [
            el('span', { className: 'row txt-sm txt-gold', style: { gap: '4px' } }, [makeIcon(IC.ability, 'g-icon-xs'), el('strong', { text: ab.name })]),
            el('span', { className: 'ability-tag', text: ab.tag })
          ]),
          el('div', { className: 'txt-xs', style: { lineHeight: '1.38' }, text: ab.desc })
        ]));
      }
      panel.appendChild(abWrap);
      panel.appendChild(el('div', { className: 'stat-cell row-between txt-xs' }, [
        el('span', { className: 'txt-muted', text: '性別・役割特性' }),
        el('span', { className: 'row', style: { gap: '5px' } }, [
          makeGenderTag(hDef.gender, true),
          el('span', { className: 'txt-gold', text: `${races} ／ ${cls}` })
        ])
      ]));
      body.appendChild(panel);
    } else if (ui.partyDetailPage === 'skills') {
      // Dedicated Skills View — ZERO clipping on iPhone SE..PC!
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '4px' } });
      panel.appendChild(makeSecHdr(7, `${hDef.name}の保有スキル`, el('span', { className: 'txt-xs txt-muted', text: '技1〜技3' })));
      for (const sk of hDef.skills) {
        const typeTxt = sk.dmgType === 'phys' ? '物理' : (sk.dmgType === 'mag' ? '魔法' : '補助');
        const multTxt = sk.mult > 0 ? `${typeTxt} ${Math.round(sk.mult * 100)}%${sk.hits > 1 ? `×${sk.hits}` : ''}` : '補助';
        panel.appendChild(el('div', { className: 'stat-cell col', style: { alignItems: 'stretch', gap: '2px', padding: '3px 6px' } }, [
          el('div', { className: 'row-between' }, [
            el('strong', { className: 'txt-xs txt-gold', text: `技${sk.tier}「${sk.name}」` }),
            el('span', { className: 'txt-xs tnum txt-info', text: `${multTxt} / CT${sk.ct}` })
          ]),
          el('div', { className: 'txt-xs', style: { fontSize: '10.5px', lineHeight: '1.28' }, text: sk.desc })
        ]));
      }
      body.appendChild(panel);
    } else if (ui.partyDetailPage === 'gear') {
      // Dedicated Equipped Gear + Active Set Effects View (zero dead space!)
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '5px' } });
      const invMap = new Map(save.inventory.map((i) => [i.uid, i]));
      const hEq = save.heroes[hDef.id].equips;
      panel.appendChild(makeSecHdr(13, `${hDef.name}の装備中武具`));
      const eqGrid = el('div', { className: 'battle-unit-grid' });
      for (const sl of G.CONFIG.EQUIP_SLOTS) {
        const item = hEq[sl.id] ? invMap.get(hEq[sl.id]) : null;
        const tpl = item ? G.WORLD.EQUIP_TPL_MAP.get(item.tplId) : null;
        eqGrid.appendChild(el('div', { className: 'stat-cell' }, [
          el('span', { className: 'row txt-muted', style: { gap: '3px' } }, [makeIcon(sl.iconIdx, 'g-icon-xs'), el('span', { text: sl.name })]),
          el('span', { className: item ? 'txt-gold' : 'txt-muted', text: item && tpl ? `[${item.quality}]${tpl.name}` : '未装備' })
        ]));
      }
      panel.appendChild(eqGrid);

      panel.appendChild(makeSecHdr(IC.setBonus, `発動中のセット効果（${build.activeSets.length}件）`));
      if (!build.activeSets.length) {
        panel.appendChild(el('div', { className: 'intro-box txt-muted', text: '同じシリーズの装備を2箇所または4箇所装備すると強力なセット効果が発動します。' }));
      } else {
        for (const st of build.activeSets) {
          panel.appendChild(el('div', { className: 'panel-md col', style: { gap: '2px', padding: '2px 5px' } }, [
            el('div', { className: 'row-between txt-xs' }, [
              el('strong', { className: 'txt-gold', text: st.set.name }),
              el('span', { className: 'txt-ok tnum', text: `${st.count}/4 装備中` })
            ]),
            el('div', { className: 'txt-xs txt-ok', text: `2箇所：${st.set.bonus2Text}` }),
            st.count >= 4 ? el('div', { className: 'txt-xs txt-ok', text: `4箇所：${st.set.bonus4Text}` }) : el('div', { className: 'txt-xs txt-muted', text: `4箇所：${st.set.bonus4Text}` })
          ]));
        }
      }
      body.appendChild(panel);
    } else {
      // Dedicated Synergy Page (6 cards per page with bottom-zone pagination -> NEVER clips at 6+ synergies!)
      const panel = el('div', { className: 'panel-lg col grow', style: { justifyContent: 'flex-start', gap: '4px' } });
      const syns = G.BATTLE.getActiveSynergies(save.party);
      const totalPages = Math.max(1, Math.ceil(syns.length / 6));
      const curPage = Math.min(ui.partySynergyPage, totalPages - 1);
      const pageSyns = syns.slice(curPage * 6, curPage * 6 + 6);
      panel.appendChild(makeSecHdr(
        IC.synergy,
        `発動中の編成シナジー（${syns.length}件）`,
        totalPages > 1 ? el('span', { className: 'txt-xs txt-gold tnum', text: `${curPage + 1}/${totalPages}頁` }) : null
      ));
      if (!syns.length) {
        panel.appendChild(el('div', { className: 'intro-box txt-muted', text: '現在発動しているシナジーはありません。属性・種族・クラス・性別を組み合わせてみましょう。' }));
      } else {
        const synGrid = el('div', { className: 'synergy-grid' });
        for (const syn of pageSyns) {
          synGrid.appendChild(el('div', { className: 'panel-synergy synergy-chip' }, [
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

    // Compact 20-Hero Selector Strip (◀ [Face + Name + N/20 + 切替] ▶) + Collapsible 4x5 Drawer!
    const orderedHeroes = [...G.UNITS.HEROES].sort(G.CONFIG.compareUnitOrder);
    let curHeroIdx = orderedHeroes.findIndex((h) => h.id === ui.equipHeroId);
    if (curHeroIdx < 0) { curHeroIdx = 0; ui.equipHeroId = orderedHeroes[0].id; }
    const curHero = orderedHeroes[curHeroIdx];
    const curElem = G.CONFIG.ELEMENT_MAP.get(curHero.element);
    const curInParty = save.party.indexOf(curHero.id);

    const equipFaceJobs = [];
    const curFaceCv = el('canvas', { className: 'mini-face-cv' });
    equipFaceJobs.push([curFaceCv, curHero.spriteKey]);

    const heroNav = el('div', { className: 'equip-hero-nav' }, [
      el('button', {
        type: 'button',
        className: 'pill-btn equip-hero-step',
        text: '◀',
        onClick: () => {
          G.AUDIO.playSe('tap');
          const topY = activeSbox ? activeSbox.getScrollTop() : 0;
          const nextIdx = (curHeroIdx - 1 + orderedHeroes.length) % orderedHeroes.length;
          ui.equipHeroId = orderedHeroes[nextIdx].id;
          renderEquip(topY);
        }
      }),
      el('button', {
        type: 'button',
        className: `filter-bar-btn${ui.equipHeroDrawerOpen ? ' is-active' : ''}`,
        onClick: () => {
          G.AUDIO.playSe('tap');
          const topY = activeSbox ? activeSbox.getScrollTop() : 0;
          ui.equipHeroDrawerOpen = !ui.equipHeroDrawerOpen;
          if (ui.equipHeroDrawerOpen) ui.equipFilterOpen = false;
          renderEquip(topY);
        }
      }, [
        el('span', { className: 'row', style: { gap: '4px' } }, [
          curFaceCv,
          curElem ? makeIcon(curElem.iconIdx, 'g-icon-xs') : null,
          el('span', { text: curHero.name }),
          curInParty >= 0 ? el('span', { className: 'txt-xs txt-ok', text: `枠${curInParty + 1}` }) : null
        ]),
        el('span', { className: 'txt-xs txt-gold tnum', text: `${curHeroIdx + 1}/${orderedHeroes.length} ${ui.equipHeroDrawerOpen ? '▲' : '▼ 切替'}` })
      ]),
      el('button', {
        type: 'button',
        className: 'pill-btn equip-hero-step',
        text: '▶',
        onClick: () => {
          G.AUDIO.playSe('tap');
          const topY = activeSbox ? activeSbox.getScrollTop() : 0;
          const nextIdx = (curHeroIdx + 1) % orderedHeroes.length;
          ui.equipHeroId = orderedHeroes[nextIdx].id;
          renderEquip(topY);
        }
      })
    ]);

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

    bottomContentEl.appendChild(heroNav);
    if (ui.equipHeroDrawerOpen) {
      const drawer = el('div', { className: 'equip-hero-drawer' });
      for (const h of orderedHeroes) {
        const act = h.id === ui.equipHeroId;
        const pIdx = save.party.indexOf(h.id);
        const fCv = el('canvas', { className: 'mini-face-cv' });
        equipFaceJobs.push([fCv, h.spriteKey]);
        drawer.appendChild(el('button', {
          type: 'button',
          className: `equip-hero-btn${act ? ' is-active' : ''}${pIdx >= 0 ? ' is-in-party' : ''}`,
          onClick: () => {
            G.AUDIO.playSe('tap');
            const topY = activeSbox ? activeSbox.getScrollTop() : 0;
            ui.equipHeroId = h.id;
            ui.equipHeroDrawerOpen = false;
            renderEquip(topY);
          }
        }, [
          fCv,
          el('span', { className: 'equip-hero-name', text: h.name }),
          pIdx >= 0 ? el('span', { className: 'party-slot-pip tnum', text: String(pIdx + 1) }) : null
        ]));
      }
      bottomContentEl.appendChild(drawer);
    }
    for (const [cv, sk] of equipFaceJobs) G.RENDERER.renderFacePortrait(cv, sk);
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

      // Dedicated 9-Slice Filter Bar (ZERO stretched pill distortion!)
      const filterToggleRow = el('div', { className: 'row', style: { flexShrink: '0', gap: '4px' } }, [
        el('button', {
          type: 'button',
          className: `filter-bar-btn grow${(ui.equipFilterOpen || hasActiveFilter) ? ' is-active' : ''}`,
          onClick: () => {
            G.AUDIO.playSe('tap');
            const topY = activeSbox ? activeSbox.getScrollTop() : 0;
            ui.equipFilterOpen = !ui.equipFilterOpen;
            if (ui.equipFilterOpen) ui.equipHeroDrawerOpen = false;
            renderEquip(topY);
          }
        }, [
          el('span', { className: 'row', style: { gap: '5px' } }, [
            makeIcon(IC.filter, 'g-icon-xs'),
            el('span', { text: hasActiveFilter ? `絞込中：${filterSummaryParts.join(' / ')}` : '部位・品質で絞り込み' })
          ]),
          el('span', { className: 'txt-xs txt-gold', text: ui.equipFilterOpen ? '▲ 閉じる' : '▼ 開く' })
        ]),
        hasActiveFilter ? el('button', {
          type: 'button',
          className: 'pill-btn',
          style: { minWidth: '52px', height: '29px', minHeight: '29px' },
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
          makeSecHdr(IC.sell, '一括売却の内訳'),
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

    // Auto-Sell Mode Synced Top-Zone Summary!
    if (ui.equipSubTab === 'auto') {
      const ownerMap = getEquippedOwnerMap();
      const maxOrd = G.CONFIG.QUALITY_MAP.get(save.autoSell.maxQuality)?.order ?? 0;
      let matchNow = 0;
      let protectedCnt = 0;
      for (const it of save.inventory) {
        if (ownerMap.has(it.uid) || it.locked || it.quality === 'UR') protectedCnt++;
        else if ((G.CONFIG.QUALITY_MAP.get(it.quality)?.order ?? 0) <= maxOrd) matchNow++;
      }
      const header = el('div', { className: 'top-header' }, [
        el('strong', { className: 'txt-md txt-gold', text: '自動売却の設定状況' }),
        el('div', { className: 'row txt-xs tnum' }, [
          makeIcon(26, 'g-icon-sm'),
          el('span', { className: 'txt-gold', text: `装備メダル ${save.equipMedals}` })
        ])
      ]);
      topZoneEl.appendChild(header);
      topZoneEl.appendChild(el('div', { className: 'top-body' }, [
        el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '6px' } }, [
          el('div', { className: 'col', style: { gap: '5px' } }, [
            makeSecHdr(IC.sell, '獲得時の自動売却ルール'),
            el('div', { className: 'stat-grid tnum' }, [
              el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '状態' }), el('strong', { className: save.autoSell.enabled ? 'txt-ok' : 'txt-muted', text: save.autoSell.enabled ? 'ON' : 'OFF' })]),
              el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '対象品質' }), el('strong', { className: 'txt-gold', text: `${save.autoSell.maxQuality}以下` })]),
              el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '保護中' }), el('strong', { text: `${protectedCnt}件` })])
            ]),
            el('div', { className: 'stat-cell row-between tnum' }, [
              el('span', { className: 'txt-muted', text: `現在の所持品で${save.autoSell.maxQuality}以下の未保護装備` }),
              el('strong', { className: 'txt-gold', text: `${matchNow}件` })
            ])
          ]),
          el('div', { className: 'col', style: { gap: '4px' } }, [
            makeSecHdr(IC.setBonus, '売却仕様と保護対象'),
            el('div', { className: 'intro-box', text: '自動売却がONの時、戦闘で獲得した指定品質以下の装備は自動で装備メダルへ変換されます。売却済の装備はリザルト装備欄に並ばず、獲得した装備メダル合計のみ表示されます。' }),
            el('div', { className: 'txt-xs txt-ok', text: 'UR装備・装備中・ロック済みの装備は常に安全に保護されます。' })
          ])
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

      body.appendChild(el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '5px' } }, [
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
        sDef ? el('div', { className: 'col', style: { gap: '3px' } }, [
          makeSecHdr(IC.setBonus, `セット「${sDef.name}」`, el('span', { className: 'txt-xs txt-gold tnum', text: `現在 ${cnt}/4` })),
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
  // 5. EXCHANGE SHOP SCREEN (交換所 — Otherworld Medals UR & Equip Medals UR!)
  // =========================================================================
  function getExchangeList() {
    return G.WORLD.EXCHANGE_ITEMS.filter((ex) => ex.currency === ui.exchangeTab);
  }

  function renderExchange(preserveScrollTop) {
    const items = getExchangeList();
    if (items.length && !items.some((x) => x.id === ui.exchangeSelectedId)) {
      ui.exchangeSelectedId = items[0].id;
    }
    renderExchangeTop();
    clearNode(bottomContentEl);

    const isEquipTab = ui.exchangeTab === 'equipMedals';
    const curBalance = isEquipTab ? save.equipMedals : save.otherworldMedals;
    const curLabel = isEquipTab ? '装備メダル' : '異界メダル';
    const setTitle = isEquipTab ? '古鍛冶の覇具' : '異界の秘宝';

    const tabs = el('div', { className: 'sub-tabs' }, [
      ['otherworldMedals', '異界メダル交換', 25],
      ['equipMedals', '装備メダル交換', 26]
    ].map(([id, lbl, ic]) => el('button', {
      type: 'button',
      className: `btn-sprite btn-tab${ui.exchangeTab === id ? ' is-active' : ''}`,
      onClick: () => {
        if (ui.exchangeTab === id) return;
        G.AUDIO.playSe('tap');
        ui.exchangeTab = id;
        ui.exchangeSelectedId = null;
        renderExchange();
      }
    }, [makeIcon(ic, 'g-icon-xs'), el('span', { text: lbl })])));
    bottomContentEl.appendChild(tabs);

    const sbox = createScrollBox('panel-log');
    for (const ex of items) {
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
            el('span', { text: `${slDef.name} / ${setTitle}` }),
            el('span', { className: curBalance >= ex.cost ? 'txt-gold' : 'txt-danger', text: `${curLabel} ${ex.cost}` })
          ])
        ])
      ]));
    }

    const buyBtn = el('button', { type: 'button', className: 'btn-sprite btn-primary btn-h-cta', style: { width: '100%' } });
    function updateExchangeCta() {
      const ex = items.find((x) => x.id === ui.exchangeSelectedId);
      if (!ex) return;
      const bal = isEquipTab ? save.equipMedals : save.otherworldMedals;
      const canBuy = bal >= ex.cost;
      buyBtn.disabled = !canBuy;
      buyBtn.textContent = canBuy
        ? `${curLabel} ${ex.cost} で交換する`
        : `${curLabel}が ${ex.cost - bal} 足りません`;
    }
    buyBtn.addEventListener('click', () => {
      const ex = items.find((x) => x.id === ui.exchangeSelectedId);
      const bal = isEquipTab ? save.equipMedals : save.otherworldMedals;
      if (!ex || bal < ex.cost) return;
      const topY = sbox.getScrollTop();
      if (isEquipTab) save.equipMedals -= ex.cost;
      else save.otherworldMedals -= ex.cost;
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
    const items = getExchangeList();
    const ex = items.find((x) => x.id === ui.exchangeSelectedId) || items[0];
    const tpl = G.WORLD.EQUIP_TPL_MAP.get(ex.tplId);
    const sDef = G.WORLD.SET_MAP.get(tpl.setId);
    const stats = G.WORLD.getEquipStats(ex.tplId, ex.quality);
    const owned = save.inventory.filter((i) => i.tplId === ex.tplId && i.quality === ex.quality).length;
    const isEquipTab = ui.exchangeTab === 'equipMedals';
    const curBalance = isEquipTab ? save.equipMedals : save.otherworldMedals;
    const curLabel = isEquipTab ? '装備メダル' : '異界メダル';
    const curIcon = isEquipTab ? 26 : 25;

    const header = el('div', { className: 'top-header' }, [
      el('strong', { className: 'txt-md txt-gold', text: isEquipTab ? '交換所（装備メダル限定UR）' : '交換所（異界メダル限定UR）' }),
      el('div', { className: 'row txt-xs tnum' }, [
        makeIcon(curIcon, 'g-icon-sm'),
        el('span', { className: 'txt-gold', text: `${curLabel} ${curBalance}` })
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

    const ratio = Math.min(100, Math.round((curBalance / ex.cost) * 100));
    const setCollection = el('div', { className: 'battle-unit-grid' }, items.map((itemEx) => {
      const t = G.WORLD.EQUIP_TPL_MAP.get(itemEx.tplId);
      const slDef = G.CONFIG.SLOT_MAP.get(t.slot);
      const hasIt = save.inventory.some((i) => i.tplId === itemEx.tplId && i.quality === 'UR');
      return el('div', { className: 'stat-cell' }, [
        el('span', { className: 'row txt-muted', style: { gap: '3px' } }, [makeIcon(slDef.iconIdx, 'g-icon-xs'), el('span', { text: slDef.name })]),
        el('span', { className: hasIt ? 'txt-ok' : 'txt-muted', text: hasIt ? '所持済' : '未所持' })
      ]);
    }));

    // Compute exact party power gain preview if equipped on each current party member (eliminates dead space!)
    const tempUid = '__ex_preview__';
    const tempItem = { uid: tempUid, tplId: ex.tplId, quality: ex.quality, locked: true };
    save.inventory.push(tempItem);
    const recList = save.party.map((hid) => {
      const hDef = G.UNITS.HERO_MAP.get(hid);
      const curPow = G.BATTLE.computeHeroBuild(save, hid, save.party).power;
      const prevSlot = save.heroes[hid].equips[tpl.slot];
      save.heroes[hid].equips[tpl.slot] = tempUid;
      const nextPow = G.BATTLE.computeHeroBuild(save, hid, save.party).power;
      save.heroes[hid].equips[tpl.slot] = prevSlot;
      return { name: hDef.name, diff: nextPow - curPow };
    }).sort((a, z) => z.diff - a.diff).slice(0, 2);
    save.inventory.pop();

    const recGrid = el('div', { className: 'battle-unit-grid tnum' }, recList.map((r) =>
      el('div', { className: 'stat-cell' }, [
        el('span', { className: 'txt-gold', text: r.name }),
        el('strong', { className: r.diff >= 0 ? 'txt-ok' : 'txt-danger', text: `戦力 ${formatDelta(r.diff)}` })
      ])
    ));

    const body = el('div', { className: 'top-body' }, [
      el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '4px' } }, [
        el('div', { className: 'col', style: { gap: '3px' } }, [
          el('div', { className: 'row-between' }, [
            el('div', { className: 'row' }, [
              makeQualityBadge(ex.quality),
              el('strong', { className: 'txt-md txt-gold', text: tpl.name })
            ]),
            el('span', { className: 'txt-xs txt-muted tnum', text: `${G.CONFIG.SLOT_MAP.get(tpl.slot).name} ／ 所持 ${owned}` })
          ]),
          sg
        ]),
        el('div', { className: 'col', style: { gap: '2px' } }, [
          makeSecHdr(IC.setBonus, `セット効果「${sDef.name}」`),
          el('div', { className: 'txt-xs', text: `2箇所：${sDef.bonus2Text}` }),
          el('div', { className: 'txt-xs', text: `4箇所：${sDef.bonus4Text}` })
        ]),
        el('div', { className: 'col', style: { gap: '2px' } }, [
          makeSecHdr(IC.growth, '編成メンバー装備時の戦力上昇（上位2名）'),
          recGrid
        ]),
        el('div', { className: 'col', style: { gap: '3px' } }, [
          makeSecHdr(curIcon, `交換進捗（${sDef.name} 4部位）`, el('span', { className: `txt-xs tnum ${ratio >= 100 ? 'txt-ok' : 'txt-muted'}`, text: `${curBalance} / ${ex.cost} (${ratio}%)` })),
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
        .filter((h) => (ui.encycHeroElemFilter === 'all' || h.element === ui.encycHeroElemFilter) &&
          (ui.encycHeroRaceFilter === 'all' || h.races.includes(ui.encycHeroRaceFilter)))
        .sort(G.CONFIG.compareUnitOrder);
    }
    if (ui.encycTab === 'enemies') {
      const wantBoss = ui.encycEnemyBossFilter === 'boss';
      return [...G.UNITS.ENEMIES]
        .filter((e) => Boolean(e.isBoss) === wantBoss &&
          (wantBoss || ((ui.encycEnemyElemFilter === 'all' || e.element === ui.encycEnemyElemFilter) &&
            (ui.encycEnemyRaceFilter === 'all' || e.races.includes(ui.encycEnemyRaceFilter)))))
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

  function renderEncyclopedia(preserveScrollTop) {
    const list = getEncyclopediaItems();
    if (list.length && !list.some((x) => x.id === ui.encycSelectedId)) {
      ui.encycSelectedId = list[0].id;
    }
    renderEncyclopediaTop();
    clearNode(bottomContentEl);

    let activeSbox = null;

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
        ui.encycFilterOpen = false;
        ui.encycSelectedId = null;
        renderEncyclopedia();
      }
    })));
    bottomContentEl.appendChild(tabs);

    // Helper for unified collapsible Element+Race filter bar (Heroes 20 & General Enemies 42!)
    const appendUnitFilterBar = (isHero) => {
      const elVal = isHero ? ui.encycHeroElemFilter : ui.encycEnemyElemFilter;
      const rcVal = isHero ? ui.encycHeroRaceFilter : ui.encycEnemyRaceFilter;
      const hasF = elVal !== 'all' || rcVal !== 'all';
      const parts = [];
      if (rcVal !== 'all') parts.push(G.CONFIG.RACE_MAP.get(rcVal)?.name || '');
      if (elVal !== 'all') parts.push(G.CONFIG.ELEMENT_MAP.get(elVal)?.name || '');
      bottomContentEl.appendChild(el('div', { className: 'row', style: { flexShrink: '0', gap: '4px' } }, [
        el('button', {
          type: 'button',
          className: `filter-bar-btn grow${(ui.encycFilterOpen || hasF) ? ' is-active' : ''}`,
          onClick: () => {
            G.AUDIO.playSe('tap');
            const topY = activeSbox ? activeSbox.getScrollTop() : 0;
            ui.encycFilterOpen = !ui.encycFilterOpen;
            renderEncyclopedia(topY);
          }
        }, [
          el('span', { className: 'row', style: { gap: '5px' } }, [
            makeIcon(IC.filter, 'g-icon-xs'),
            el('span', { text: hasF ? `絞込中：${parts.join(' / ')}（${list.length}件）` : `種族・属性で絞り込み（全${list.length}件）` })
          ]),
          el('span', { className: 'txt-xs txt-gold', text: ui.encycFilterOpen ? '▲ 閉じる' : '▼ 開く' })
        ]),
        hasF ? el('button', {
          type: 'button',
          className: 'pill-btn',
          style: { minWidth: '52px', height: '29px', minHeight: '29px' },
          text: '解除',
          onClick: () => {
            G.AUDIO.playSe('tap');
            if (isHero) { ui.encycHeroElemFilter = 'all'; ui.encycHeroRaceFilter = 'all'; }
            else { ui.encycEnemyElemFilter = 'all'; ui.encycEnemyRaceFilter = 'all'; }
            renderEncyclopedia();
          }
        }) : null
      ]));
      if (ui.encycFilterOpen) {
        const rcRow = el('div', { className: 'filter-grid-4' });
        rcRow.appendChild(el('button', {
          type: 'button', className: `pill-btn${rcVal === 'all' ? ' is-active' : ''}`, text: '全種族',
          onClick: () => { if (rcVal === 'all') return; G.AUDIO.playSe('tap'); if (isHero) ui.encycHeroRaceFilter = 'all'; else ui.encycEnemyRaceFilter = 'all'; renderEncyclopedia(); }
        }));
        for (const r of G.CONFIG.RACES) {
          rcRow.appendChild(el('button', {
            type: 'button', className: `pill-btn${rcVal === r.id ? ' is-active' : ''}`, text: r.name,
            onClick: () => { if (rcVal === r.id) return; G.AUDIO.playSe('tap'); if (isHero) ui.encycHeroRaceFilter = r.id; else ui.encycEnemyRaceFilter = r.id; renderEncyclopedia(); }
          }));
        }
        const elRow = el('div', { className: 'filter-grid-7' });
        elRow.appendChild(el('button', {
          type: 'button', className: `pill-btn${elVal === 'all' ? ' is-active' : ''}`, text: '全',
          onClick: () => { if (elVal === 'all') return; G.AUDIO.playSe('tap'); if (isHero) ui.encycHeroElemFilter = 'all'; else ui.encycEnemyElemFilter = 'all'; renderEncyclopedia(); }
        }));
        for (const e of G.CONFIG.ELEMENTS) {
          elRow.appendChild(el('button', {
            type: 'button', className: `pill-btn${elVal === e.id ? ' is-active' : ''}`, text: e.name,
            onClick: () => { if (elVal === e.id) return; G.AUDIO.playSe('tap'); if (isHero) ui.encycHeroElemFilter = e.id; else ui.encycEnemyElemFilter = e.id; renderEncyclopedia(); }
          }));
        }
        bottomContentEl.appendChild(el('div', { className: 'equip-filter-drawer' }, [rcRow, elRow]));
      }
    };

    // Context filter strip + Unit top-page toggle (ZERO clipping on iPhone SE!)
    if (ui.encycTab === 'heroes') {
      const pageBar = el('div', { className: 'filter-grid-2' }, [
        ['profile', '紹介・アビリティ'], ['combat', '技・属性耐性']
      ].map(([pid, lbl]) => el('button', {
        type: 'button', className: `pill-btn${ui.encycUnitPage === pid ? ' is-active' : ''}`, text: lbl,
        onClick: () => { if (ui.encycUnitPage === pid) return; G.AUDIO.playSe('tap'); ui.encycUnitPage = pid; renderEncyclopedia(activeSbox ? activeSbox.getScrollTop() : undefined); }
      })));
      bottomContentEl.appendChild(pageBar);
      appendUnitFilterBar(true);
    } else if (ui.encycTab === 'enemies') {
      const pageBar = el('div', { className: 'filter-grid-2' }, [
        ['profile', '紹介・特性'], ['combat', '技・属性耐性']
      ].map(([pid, lbl]) => el('button', {
        type: 'button', className: `pill-btn${ui.encycUnitPage === pid ? ' is-active' : ''}`, text: lbl,
        onClick: () => { if (ui.encycUnitPage === pid) return; G.AUDIO.playSe('tap'); ui.encycUnitPage = pid; renderEncyclopedia(activeSbox ? activeSbox.getScrollTop() : undefined); }
      })));
      bottomContentEl.appendChild(pageBar);
      bottomContentEl.appendChild(el('div', { className: 'filter-grid-2' }, [
        ['normal', '一般（42）'], ['boss', 'BOSS（6）']
      ].map(([id, lbl]) => el('button', {
        type: 'button', className: `pill-btn${ui.encycEnemyBossFilter === id ? ' is-active' : ''}`, text: lbl,
        onClick: () => { if (ui.encycEnemyBossFilter === id) return; G.AUDIO.playSe('tap'); ui.encycEnemyBossFilter = id; ui.encycFilterOpen = false; ui.encycSelectedId = null; renderEncyclopedia(); }
      }))));
      if (ui.encycEnemyBossFilter === 'normal') {
        appendUnitFilterBar(false);
      }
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
    activeSbox = sbox;
    const encFaceJobs = [];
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
        const fCv = el('canvas', { className: 'list-face-cv' });
        encFaceJobs.push([fCv, item.spriteKey]);
        row.appendChild(makeElemBadge(item.element));
        row.appendChild(fCv);
        row.appendChild(el('div', { className: 'list-card-body' }, [
          el('div', { className: 'row-between' }, [
            el('div', { className: 'row', style: { gap: '4px' } }, [
              el('span', { className: 'list-card-title', text: item.name }),
              makeGenderTag(item.gender, true)
            ]),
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
    for (const [cv, sk] of encFaceJobs) G.RENDERER.renderFacePortrait(cv, sk);
    if (typeof preserveScrollTop === 'number') sbox.setScrollTop(preserveScrollTop);
    else sbox.sync();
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
        : (item.isBoss ? '区分：BOSS（単独出現・BREAK有効）' : `区分：一般（${races}）`);

      // Compute enemy habitat areas dynamically from WORLD.AREAS for instant navigation!
      let enemyAreaText = '';
      if (ui.encycTab === 'enemies') {
        const areaNames = G.WORLD.AREAS
          .filter((a) => (item.isBoss ? a.bossId === item.id : a.pool.includes(item.id)))
          .map((a) => (item.isBoss ? `${a.name}（${a.id}-10）` : `${a.name}（${a.id}-1〜${a.id}-10）`));
        enemyAreaText = areaNames.join(' / ') || '異界各地';
      }

      const topRow = el('div', { className: 'row', style: { alignItems: 'stretch' } }, [
        stageBox,
        el('div', { className: 'panel-md col grow', style: { justifyContent: 'center', gap: '2px' } }, [
          el('div', { className: 'row', style: { gap: '3px', flexWrap: 'nowrap' } }, [
            makeElemBadge(item.element),
            el('strong', { className: 'txt-gold', style: { fontSize: item.name.length >= 9 ? '11.2px' : '12.5px', whiteSpace: 'nowrap' }, text: item.name }),
            item.isBoss ? makeStdBadge('BOSS', 2) : makeGenderTag(item.gender, true)
          ]),
          el('div', { className: 'row-between txt-xs txt-muted' }, [
            el('span', { text: `${races} ／ ${cls}${item.title ? ' ／ ' + item.title : ''}` }),
            item.isBoss ? makeGenderTag(item.gender, true) : null
          ]),
          el('div', { className: 'txt-xs tnum', text: ui.encycTab === 'enemies' ? `出現：${enemyAreaText}` : baseSummary })
        ])
      ]);
      body.appendChild(topRow);

      // Smoked Dark Archive Parchment card — 2 clean pages (紹介・特性 / 技・耐性) -> ZERO clipping on iPhone SE!
      let parch;
      if (ui.encycUnitPage === 'combat') {
        const rg = el('div', { className: 'res-grid tnum' });
        for (const e of G.CONFIG.ELEMENTS) {
          const v = item.elemRes[e.id] || 0;
          rg.appendChild(el('div', { className: 'res-chip' }, [
            el('span', { style: { color: e.color, fontWeight: '700' }, text: e.name }),
            el('span', { className: v > 0 ? 'txt-ok' : (v < 0 ? 'txt-danger' : 'txt-muted'), text: `${v > 0 ? '+' : ''}${v}%` })
          ]));
        }
        const stResTxt = Object.entries(item.statusRes || {})
          .filter(([, v]) => v)
          .map(([k, v]) => `${G.CONFIG.STATUS_MAP.get(k)?.name || k}+${v}%`).join(' / ') || 'なし';
        parch = el('div', { className: 'panel-parchment col grow', style: { justifyContent: 'space-between', gap: '4px' } }, [
          el('div', { className: 'col', style: { gap: '2px' } }, [
            makeSecHdr(7, '保有スキル'),
            ...item.skills.map((sk) => {
              const multTxt = sk.mult > 0 ? `${Math.round(sk.mult * 100)}%${sk.hits > 1 ? `×${sk.hits}` : ''}` : '補助';
              return el('div', { className: 'txt-xs', style: { fontSize: '10.2px', lineHeight: '1.25' } }, [
                el('span', { className: 'txt-gold', style: { fontWeight: '700' }, text: `技${sk.tier}「${sk.name}」` }),
                el('span', { className: 'txt-info tnum', text: `(${multTxt}/CT${sk.ct})` }),
                el('span', { className: 'txt-muted', text: `：${sk.desc}` })
              ]);
            })
          ]),
          el('div', { className: 'col', style: { gap: '3px' } }, [
            rg,
            el('div', { className: 'txt-xs txt-muted', text: `状態異常耐性：${stResTxt}` })
          ])
        ]);
      } else {
        const abBlock = item.abilities && item.abilities.length
          ? el('div', { className: 'col', style: { gap: '3px' } }, [
              makeSecHdr(IC.ability, item.isBoss ? 'BOSS特性' : '固有アビリティ'),
              ...item.abilities.map((ab) =>
                el('div', { className: 'panel-ability txt-xs', style: { padding: '2px 5px', borderWidth: '3px 4px', fontSize: '10.2px', lineHeight: '1.26' } }, [
                  el('div', { className: 'row-between' }, [
                    el('span', { className: 'row txt-gold', style: { gap: '3px', fontWeight: '700' } }, [makeIcon(IC.ability, 'g-icon-xs'), el('span', { text: ab.name })]),
                    el('span', { className: 'ability-tag', text: ab.tag })
                  ]),
                  el('div', { className: 'txt-light', text: ab.desc })
                ])
              )
            ])
          : el('div', { className: 'stat-cell row-between txt-xs' }, [
              el('span', { className: 'txt-muted', text: '遭遇区分・特性' }),
              el('span', { className: 'txt-gold', text: `一般・${races}（技2種・BREAK有効）` })
            ]);
        parch = el('div', { className: 'panel-parchment col grow', style: { justifyContent: 'space-between', gap: '4px' } }, [
          el('div', { className: 'intro-box', style: { fontSize: '11.2px', lineHeight: '1.42', padding: '5px 7px' }, text: item.intro }),
          abBlock
        ]);
      }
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

    sbox.viewport.appendChild(el('div', { className: 'panel-sm col', style: { gap: '2px', padding: '1px 4px' } }, [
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

    sbox.viewport.appendChild(el('div', { className: 'panel-sm col', style: { gap: '2px', padding: '1px 4px' } }, [
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: '基本戦闘速度' }),
        speedRow
      ]),
      el('div', { className: 'row-between' }, [
        el('span', { className: 'txt-xs txt-gold', text: '技3カットイン演出' }),
        cutRow
      ])
    ]));

    // Data Management (保存 / 復元 / 削除) — STRICT 3-EQUAL-COLUMN 34px UNIFORM BUTTONS (ZERO size disparity/shift!)
    const ioArea = el('textarea', { className: 'text-area-box', placeholder: '保存コードの出力・復元貼り付け欄' });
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

    sbox.viewport.appendChild(el('div', { className: 'panel-sm col', style: { gap: '3px', padding: '1px 4px' } }, [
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
      el('div', { className: 'panel-lg col grow', style: { justifyContent: 'space-between', gap: '5px' } }, [
        el('div', { className: 'col', style: { gap: '4px' } }, [
          makeSecHdr(IC.help, '現在の冒険記録'),
          el('div', { className: 'stat-grid tnum' }, [
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '制覇数' }), el('strong', { text: `${clearedCnt}/60` })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '所持装備' }), el('strong', { text: `${save.inventory.length}` })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '編成戦力' }), el('strong', { text: String(G.BATTLE.computePartyPower(save, save.party)) })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '異界メダル' }), el('strong', { className: 'txt-gold', text: String(save.otherworldMedals) })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '装備メダル' }), el('strong', { text: String(save.equipMedals) })]),
            el('div', { className: 'stat-cell' }, [el('span', { className: 'txt-muted', text: '演出' }), el('strong', { text: cutLabel })])
          ])
        ]),
        el('div', { className: 'col', style: { gap: '4px' } }, [
          makeSecHdr(IC.victory, 'ステージ制覇進捗', el('span', { className: 'txt-xs txt-muted tnum', text: `${clearedCnt} / 60 (${clearPct}%)` })),
          el('div', { className: 'progress-bar-bg' }, [
            el('div', { className: 'progress-bar-fill', style: { width: `${clearPct}%` } })
          ]),
          makeSecHdr(IC.help, '冒険図鑑の記録率', el('span', { className: 'txt-xs txt-muted tnum', text: `${knownAll} / ${totalAll} (${encycPct}%)` })),
          el('div', { className: 'progress-bar-bg' }, [
            el('div', { className: 'progress-bar-fill', style: { width: `${encycPct}%` } })
          ])
        ]),
        el('div', { className: 'col', style: { gap: '2px', borderTop: '1px solid #4a3a29', paddingTop: '4px' } }, [
          el('div', { className: 'txt-xs txt-muted tnum', text: `BGM：${save.settings.bgmMute ? '消音' : Math.round(save.settings.bgmVol * 100) + '%'} ／ SE：${save.settings.seMute ? '消音' : Math.round(save.settings.seVol * 100) + '%'} ／ 速度：${save.settings.battleSpeed}x` }),
          el('div', { className: 'txt-xs txt-muted', text: `自動周回初期値：${save.settings.autoRepeatDefault ? 'ON' : 'OFF'} ／ 自動売却：${autoSellTxt}` }),
          el('div', { className: 'txt-xs txt-muted', text: '「保存」で控えたコードから、いつでも「復元」で再開できます。' })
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

      // Transition to Victory / Defeat cleanly once
      if (prevPhase !== b.phase && (b.phase === 'victory' || b.phase === 'defeat')) {
        if (b.phase === 'victory') {
          const res = G.BATTLE.applyBattleVictoryRewards(save, b);
          if (ui.repeatSession) accumulateRepeatResult(ui.repeatSession, res);
        }
        ui.battleInspectUid = null;
        renderBattleInspectOverlay();
        if (b.phase === 'defeat') {
          ui.battleResultShown = true;
          renderBattleResultOverlay();
        }
        rebuildBattleControls();
        syncBattleHud(true);
      }

      // Reveal Top-Zone Result Overlay cleanly after hero overhead stat-up celebration finishes!
      if (b.phase === 'victory' && !b.autoRepeat && !ui.battleResultShown && b.resultRevealDelay <= 0) {
        ui.battleResultShown = true;
        renderBattleResultOverlay();
        rebuildBattleControls();
      }

      // Seamless auto-repeat next sortie launch once 1.0s interval finishes (ZERO flicker!)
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
