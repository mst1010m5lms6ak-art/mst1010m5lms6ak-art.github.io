// 画面下半分（タップ完結操作・横スクロールキャラ/領域選択・自動売却・出撃制限訓練・DPSメーター・戦闘中タブロック）
import {
  RARITY_MAP, ELEMENT_MAP, ELEMENTS, RACE_MAP, ROLE_MAP, QUALITY_MAP,
  AUTO_SELL_MODES, AUTO_SELL_MAP, STATUS_DEFS, BATTLE_CONFIG,
  DOOR_SHARD_COSTS, DOOR_KEY_COSTS, MAX_DOOR_STAGE,
  formatNum, formatRank
} from '../config/constants.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { ENEMIES } from '../data/enemies.js';
import { PETS } from '../data/pets.js';
import { EQUIP_TEMPLATES, EQUIP_TEMPLATE_MAP, EQUIP_SETS } from '../data/equipment.js';
import {
  GENERIC_ABILITIES, FORMATIONS, ENGRAVINGS, CRESTS, SACRED_VEINS, TATTOOS, DOORS,
  MAX_ENGRAVING_LV, MAX_CREST_LV
} from '../data/growth.js';
import {
  NORMAL_AREAS, NORMAL_STAGES_PER_AREA, TOTAL_NORMAL_STAGES, getNormalGlobalIndex,
  TOWERS, RAIDS, RAID_TIERS, getArenaOpponents, ARENA_SHOP,
  TRAINING_COURSES, validateTrainingParty, buildAutoTrainingParty,
  ASSAULT_OPERATIONS, ASSAULT_SHOP
} from '../data/contents.js';
import { sortCharacters, sortPets } from '../core/sort.js';
import {
  computeEquipStats, getEquippedByMap, getCharMaxLv, saveState,
  exportSignedState, importSignedState, resetAllSaveData
} from '../core/state.js';
import {
  unlockCharacterByShards, levelUpCharacter,
  setCharEngraving, upgradeCharEngraving, setCharCrest, upgradeCharCrest,
  unlockSacredVein, resetSacredVeins, setCharTattoo, openNextDoor,
  upgradeKeepsake, setGenericAbility, equipItemToChar, unequipSlot,
  enhanceEquipment, toggleEquipLock, bulkSalvageEquipment, autoOptimizeCharEquipment,
  purchaseArenaShop, purchaseAssaultShop
} from '../systems/progression.js';
import { el, clearNode, sanitizePlainText } from '../security/integrity.js';
import { createUnitEmblem, createEquipEmblem } from './emblem.js';
import { createScrollArea, createHorizontalScrollArea } from './scrollbar.js';
import { sfx } from '../audio/sfx.js';

function btn(text, cls, onClick, disabled = false, extra = null) {
  return el('button', {
    type: 'button',
    className: `c-btn ${cls || ''}`.trim(),
    disabled,
    dataset: extra?.dataset || null,
    onClick: (e) => {
      e.stopPropagation();
      sfx.unlock();
      if (!disabled && onClick) onClick(e);
    },
    text
  });
}

function chip(text, active, onClick, colorVar = null) {
  return el('button', {
    type: 'button',
    className: `c-chip ${active ? 'is-active' : ''}`,
    cssVars: colorVar ? { '--chip-c': colorVar } : null,
    onClick: (e) => {
      e.stopPropagation();
      sfx.unlock();
      sfx.play('switch');
      onClick();
    },
    text
  });
}

function cycleAutoSellMode(state, app) {
  const curId = state.settings.autoSellMode || 'off';
  const idx = AUTO_SELL_MODES.findIndex((m) => m.id === curId);
  const next = AUTO_SELL_MODES[(idx + 1) % AUTO_SELL_MODES.length];
  state.settings.autoSellMode = next.id;
  saveState(state);
  app.toast(`自動売却: ${next.label}`);
  app.renderAll();
}

// ===== タイトル画面 下半分 =====
function renderTitleLower(container, app) {
  const p = app.state.progress;
  const footText = p.totalBattles > 0
    ? `遠征記録: 勝利${formatNum(p.totalWins)}回 ／ 領域踏破 ${p.normalCleared || 0}/${TOTAL_NORMAL_STAGES}`
    : '星環の彼方へ、遠征部隊を出撃させよ';

  const wrap = el('div', { className: 'l-title-console' },
    el('div', { className: 'l-title-cta-box' },
      btn(p.totalBattles > 0 ? '作戦を再開する' : '新たな遠征を開始する', 'is-primary is-xl', () => {
        sfx.play('upgrade');
        app.enterGame();
      }),
      el('div', { className: 'l-title-sub-btns' },
        btn('手引きを確認', 'is-ghost', () => {
          sfx.play('tap');
          app.enterGame(true);
        }),
        btn(app.state.settings.seEnabled ? 'SE: ON' : 'SE: OFF', 'is-ghost', () => {
          app.state.settings.seEnabled = !app.state.settings.seEnabled;
          sfx.configure(app.state.settings);
          saveState(app.state);
          app.renderAll();
        })
      )
    ),
    el('div', { className: 'l-title-foot', text: footText })
  );
  container.appendChild(wrap);
}

// ===== チュートリアル 下半分 =====
function renderTutorialLower(container, app) {
  const step = app.ui.tutorialStep || 0;
  const isLast = step >= 3;
  const wrap = el('div', { className: 'l-tut-console' },
    el('div', { className: 'l-tut-note', text: '※手引きはいつでも「設定」から再確認できます。' }),
    el('div', { className: 'l-tut-actions' },
      btn('戻る', 'is-ghost', () => {
        sfx.play('switch');
        app.ui.tutorialStep = Math.max(0, step - 1);
        app.renderAll();
      }, step === 0),
      btn(isLast ? '遠征を開始' : '次へ進む', 'is-primary', () => {
        sfx.play(isLast ? 'upgrade' : 'tap');
        if (isLast) {
          app.ui.showTutorial = false;
          app.state.tutorialDone = true;
          saveState(app.state);
        } else {
          app.ui.tutorialStep = step + 1;
        }
        app.renderAll();
      }),
      btn('スキップ', 'is-ghost', () => {
        sfx.play('switch');
        app.ui.showTutorial = false;
        app.state.tutorialDone = true;
        saveState(app.state);
        app.renderAll();
      })
    )
  );
  container.appendChild(wrap);
}

// ===== 戦闘中 下半分（倍速廃止・DPSメーター・リアルタイム状態・履歴・自動周回切替・撤退・ロック中タブバー） =====
function renderBattleLower(container, app) {
  const b = app.battle;
  const ui = app.ui;
  const enc = b.encounter;
  const body = el('div', { className: 'l-body' });

  // 制御バー（表示切替、自動周回トグル、撤退）
  const ctrlBar = el('div', { className: 'l-ctrl-bar' });
  const viewGroup = el('div', { className: 'l-btn-group' },
    chip('DPS', ui.battleView === 'dps', () => { ui.battleView = 'dps'; app.renderLower(); }),
    chip('状態', ui.battleView === 'status', () => { ui.battleView = 'status'; app.renderLower(); }),
    chip('履歴', ui.battleView === 'history', () => { ui.battleView = 'history'; app.renderLower(); })
  );
  ctrlBar.appendChild(viewGroup);

  const rightGroup = el('div', { className: 'l-btn-group' });
  if (enc.mode === 'normal') {
    rightGroup.appendChild(chip(`自動周回:${app.state.settings.autoRepeatNormal ? 'ON' : 'OFF'}`, app.state.settings.autoRepeatNormal, () => {
      app.state.settings.autoRepeatNormal = !app.state.settings.autoRepeatNormal;
      if (!app.state.settings.autoRepeatNormal) app._clearAutoTimer();
      saveState(app.state);
      app.renderAll();
    }));
  } else if (enc.mode === 'tower') {
    rightGroup.appendChild(chip(`連続登塔:${app.state.settings.autoAdvanceTower ? 'ON' : 'OFF'}`, app.state.settings.autoAdvanceTower, () => {
      app.state.settings.autoAdvanceTower = !app.state.settings.autoAdvanceTower;
      if (!app.state.settings.autoAdvanceTower) app._clearAutoTimer();
      saveState(app.state);
      app.renderAll();
    }));
  } else if (enc.mode === 'training' && !enc.isDummy) {
    rightGroup.appendChild(chip(`自動周回:${app.state.settings.autoRepeatTraining ? 'ON' : 'OFF'}`, app.state.settings.autoRepeatTraining, () => {
      app.state.settings.autoRepeatTraining = !app.state.settings.autoRepeatTraining;
      if (!app.state.settings.autoRepeatTraining) app._clearAutoTimer();
      saveState(app.state);
      app.renderAll();
    }));
  }

  if (!b.finished) {
    const rLabel = ui.retreatArmed ? '撤退確定' : '撤退';
    rightGroup.appendChild(btn(rLabel, ui.retreatArmed ? 'is-danger is-sm' : 'is-ghost is-sm', () => {
      if (!ui.retreatArmed) {
        ui.retreatArmed = true;
        app.toast('もう一度押すと撤退します');
        app.renderLower();
      } else {
        ui.retreatArmed = false;
        b.retreat();
        app.onBattleFinished();
      }
    }));
  }
  ctrlBar.appendChild(rightGroup);
  body.appendChild(ctrlBar);

  // メイン領域（リストスクロール可能・位置保持）
  const scrollKey = `battle_${ui.battleView}`;
  const sc = createScrollArea(scrollKey, 'l-scroll-flex');
  fillBattleMonitorList(sc.viewport, app);
  body.appendChild(sc.wrapper);

  // 戦闘終了時アクションフッター
  if (b.finished) {
    const foot = el('div', { className: 'l-battle-finish-bar' });
    const autoPending = Boolean(app.autoTimer);

    if (autoPending) {
      foot.appendChild(btn('自動停止', 'is-danger', () => {
        sfx.play('switch');
        app.stopAutoRepeat();
      }));
    } else if (b.outcome === 'victory' && enc.mode === 'normal') {
      const nextIdx = (enc.globalIdx ?? 0) + 1;
      if (nextIdx < TOTAL_NORMAL_STAGES) {
        const na = Math.floor(nextIdx / NORMAL_STAGES_PER_AREA);
        const ns = (nextIdx % NORMAL_STAGES_PER_AREA) + 1;
        foot.appendChild(btn(`次へ (${na + 1}-${ns})`, 'is-primary', () => {
          sfx.play('tap');
          app.startNormalBattle(na, ns);
        }));
      }
    } else if (b.outcome === 'victory' && enc.mode === 'assault' && enc.phaseIdx + 1 < enc.totalPhases) {
      foot.appendChild(btn(`次部隊出撃 (${enc.phaseIdx + 2}/${enc.totalPhases})`, 'is-primary', () => {
        sfx.play('upgrade');
        app.startAssaultPhase(enc.opId, enc.phaseIdx + 1);
      }));
    } else if (b.outcome === 'victory' && enc.mode === 'tower' && enc.floor < 100) {
      foot.appendChild(btn(`次の階 (${enc.floor + 1}F)`, 'is-primary', () => {
        sfx.play('tap');
        ui.towerFloor = enc.floor + 1;
        app.startTowerBattle(enc.towerId, enc.floor + 1);
      }));
    } else if (b.outcome === 'victory' && enc.mode === 'arena') {
      foot.appendChild(btn('次の試練隊へ', 'is-primary', () => {
        sfx.play('upgrade');
        app.startNextArenaBattle(enc.tierIdx ?? 1);
      }));
    }

    if (enc.mode !== 'arena') {
      foot.appendChild(btn('即再戦', 'is-accent', () => {
        sfx.play('tap');
        app.retryCurrentBattle();
      }));
    }
    foot.appendChild(btn('出撃へ戻る', 'is-ghost', () => {
      sfx.play('switch');
      app.exitBattle();
    }));
    body.appendChild(foot);
  }

  container.appendChild(body);
  container.appendChild(renderMainNavBar(app, true));
}

export function fillBattleMonitorList(viewport, app) {
  const b = app.battle;
  if (!b) return;
  clearNode(viewport);
  const view = app.ui.battleView;

  if (view === 'dps') {
    const rep = b.getDpsReport();
    viewport.appendChild(el('div', { className: 'dps-summary-line' },
      el('span', { className: 'num', text: `総与ダメ ${formatNum(rep.totalDamage)}` }),
      el('span', { className: 'num is-accent', text: `部隊DPS ${formatNum(rep.totalAllyDps)}/s` }),
      el('span', { className: 'num is-heal', text: `総回復 ${formatNum(rep.totalHeal)}` })
    ));

    for (const row of rep.rows) {
      const elDef = ELEMENT_MAP[row.element];
      const expanded = app.ui.expandedDpsUid === row.uid;
      const pct = Math.round(row.share * 100);
      const card = el('div', {
        className: `dps-row ${expanded ? 'is-open' : ''}`,
        onClick: () => {
          sfx.play('tap');
          app.ui.expandedDpsUid = expanded ? null : row.uid;
          app.renderLower();
        }
      },
        el('div', { className: 'dps-top' },
          el('span', { className: 'dps-name', cssVars: { '--el-c': elDef.color }, text: `${elDef.short} ${row.name}` }),
          el('span', { className: 'dps-nums num', text: `${formatNum(row.damage)} (${formatNum(row.dps)}/s・${pct}%)` })
        ),
        el('div', { className: 'dps-bar-track' },
          el('div', { className: 'dps-bar-fill', cssVars: { '--pct': `${pct}%`, '--el-c': elDef.color } })
        ),
        el('div', { className: 'dps-sub num' },
          el('span', { text: `被弾:${formatNum(row.taken)}` }),
          el('span', { text: `回復:${formatNum(row.healing)}` }),
          el('span', { text: `CC:${row.ccCount}` }),
          el('span', { text: `撃破:${row.kills}` }),
          el('span', { className: 'dps-more', text: expanded ? '▲内訳' : '▼内訳' })
        )
      );
      if (expanded) {
        const skWrap = el('div', { className: 'dps-skills-box' });
        const entries = Object.entries(row.skillDamage).sort((a, c) => c[1] - a[1]);
        if (entries.length === 0) {
          skWrap.appendChild(el('div', { className: 'u-dim', text: '与ダメージ履歴なし' }));
        } else {
          for (const [skName, val] of entries) {
            skWrap.appendChild(el('div', { className: 'dps-sk-line' },
              el('span', { text: skName }),
              el('span', { className: 'num', text: formatNum(val) })
            ));
          }
        }
        card.appendChild(skWrap);
      }
      viewport.appendChild(card);
    }
  } else if (view === 'status') {
    const mkSection = (title, units) => {
      viewport.appendChild(el('div', { className: 'l-sec-hdr', text: title }));
      for (const u of units) {
        const stTags = Object.entries(u.statuses).map(([k, rem]) =>
          el('span', { className: 'st-pill', cssVars: { '--st-c': STATUS_DEFS[k]?.color || '#ebe6da' }, text: `${STATUS_DEFS[k]?.label || k}${rem.toFixed(0)}s` })
        );
        viewport.appendChild(el('div', { className: `st-unit-row ${u.alive ? '' : 'is-dead'}` },
          el('div', { className: 'st-unit-top' },
            el('span', { className: 'st-unit-name', text: u.name }),
            el('span', { className: 'st-live-badge', text: u.liveState }),
            el('span', { className: 'num', text: `HP ${formatNum(u.hp)}/${formatNum(u.maxHp)}` }),
            el('span', { className: 'num u-accent', text: `ATB ${Math.round(u.atb / 10)}%` })
          ),
          stTags.length > 0 ? el('div', { className: 'st-pill-row' }, ...stTags) : null
        ));
      }
    };
    mkSection('味方リアルタイム状態', b.allies);
    mkSection('敵リアルタイム状態', b.enemies);
  } else {
    const hist = [...b.logHistory].reverse();
    if (hist.length === 0) {
      viewport.appendChild(el('div', { className: 'u-dim', text: '戦闘ログ待機中...' }));
    }
    for (const h of hist) {
      viewport.appendChild(el('div', { className: 'hist-row' },
        el('span', { className: 'hist-t num', text: `${h.t.toFixed(1)}s` }),
        el('span', { className: 'hist-txt', text: h.text })
      ));
    }
  }
}

// ===== 出撃タブ 下半分（通常エリア＋やり込み5戦線＝全6戦線） =====
function renderSortieLower(container, app) {
  const { state, ui } = app;
  const body = el('div', { className: 'l-body' });

  const modes = [
    ['normal', '通常'],
    ['tower', '塔'],
    ['raid', 'レイド'],
    ['arena', '闘技場'],
    ['training', '訓練場'],
    ['assault', '総力戦']
  ];
  body.appendChild(el('div', { className: 'l-subtabs is-tight' },
    ...modes.map(([id, label]) => chip(label, ui.sortieMode === id, () => {
      ui.sortieMode = id;
      ui.arenaShopOpen = false;
      ui.assaultShopOpen = false;
      app.renderAll();
    }))
  ));

  if (ui.sortieMode === 'normal') {
    // 10領域の横スクロール選択帯（極細カスタム横スクロールバー＆位置記憶）
    const hArea = createHorizontalScrollArea('normal_area_strip', 'l-area-hwrap');
    const clearedTotal = state.progress.normalCleared || 0;
    for (const area of NORMAL_AREAS) {
      const unlocked = area.idx * NORMAL_STAGES_PER_AREA <= clearedTotal;
      const areaCleared = Math.max(0, Math.min(NORMAL_STAGES_PER_AREA, clearedTotal - area.idx * NORMAL_STAGES_PER_AREA));
      const active = ui.normalAreaIdx === area.idx;
      hArea.viewport.appendChild(el('button', {
        type: 'button',
        className: `l-area-pill ${active ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}`,
        cssVars: { '--el-c': ELEMENT_MAP[area.themeEl]?.color || '#d4af68' },
        onClick: () => {
          sfx.unlock();
          if (!unlocked) {
            sfx.play('error');
            app.toast(`領域${NORMAL_AREAS[area.idx - 1]?.roman}の最終ステージ踏破で解放`);
            return;
          }
          sfx.play('switch');
          ui.normalAreaIdx = area.idx;
          const availInArea = Math.min(NORMAL_STAGES_PER_AREA, areaCleared + 1);
          ui.normalStageNum = availInArea;
          app.renderAll();
        }
      },
        el('span', { className: 'l-area-pill-name', text: unlocked ? area.short : `${area.short}(鍵)` }),
        el('span', { className: 'l-area-pill-sub num', text: unlocked ? `${areaCleared}/6` : '未解放' })
      ));
    }
    body.appendChild(hArea.wrapper);

    // 自動周回（回数無制限）＆自動売却の1行操作バー
    const sellLbl = AUTO_SELL_MAP[state.settings.autoSellMode || 'off']?.label || 'OFF';
    body.appendChild(el('div', { className: 'l-row-between' },
      chip(`自動周回: ${state.settings.autoRepeatNormal ? 'ON' : 'OFF'}`, state.settings.autoRepeatNormal, () => {
        state.settings.autoRepeatNormal = !state.settings.autoRepeatNormal;
        saveState(state);
        app.renderAll();
      }),
      chip(`自動売却: ${sellLbl}`, (state.settings.autoSellMode || 'off') !== 'off', () => {
        cycleAutoSellMode(state, app);
      })
    ));

    // 選択領域の6ステージ縦リスト
    const sc = createScrollArea(`sortie_normal_${ui.normalAreaIdx}`, 'l-scroll-flex');
    const area = NORMAL_AREAS[ui.normalAreaIdx] || NORMAL_AREAS[0];
    const maxGlobalAvail = Math.min(TOTAL_NORMAL_STAGES - 1, clearedTotal);
    for (let st = 1; st <= NORMAL_STAGES_PER_AREA; st++) {
      const gIdx = getNormalGlobalIndex(area.idx, st);
      const isBoss = st === NORMAL_STAGES_PER_AREA;
      const unlocked = gIdx <= maxGlobalAvail;
      const cleared = gIdx < clearedTotal;
      const sel = ui.normalStageNum === st;
      const setLbl = EQUIP_SETS[area.focusSetId]?.name || '標準武具';

      sc.viewport.appendChild(el('div', {
        className: `l-card-item ${sel ? 'is-selected' : ''} ${unlocked ? '' : 'is-unowned'}`,
        onClick: () => {
          if (!unlocked) { app.toast('前ステージ踏破で解放されます'); return; }
          sfx.play('switch');
          ui.normalStageNum = st;
          app.renderAll();
        }
      },
        el('div', { className: 'l-item-main' },
          el('div', { className: 'l-item-title' },
            el('span', { className: 'num', text: `${area.idx + 1}-${st}` }),
            el('span', { text: area.stageNames[st - 1] }),
            isBoss ? el('span', { className: 'q-badge', cssVars: { '--q-c': '#e04f47' }, text: '5W BOSS単独' }) : el('span', { className: 'q-badge', cssVars: { '--q-c': '#4ea7f0' }, text: '4W' }),
            cleared ? el('span', { className: 'u-accent', text: '済' }) : null
          ),
          el('div', { className: 'l-item-sub', text: isBoss ? `標準武具確定ドロップ（${setLbl}狙い）` : `標準武具ドロップ（${setLbl}狙い）` })
        ),
        btn(unlocked ? '出撃' : '未解放', unlocked ? 'is-primary is-sm' : 'is-ghost is-sm', () => {
          sfx.play('upgrade');
          app.startNormalBattle(area.idx, st);
        }, !unlocked)
      ));
    }
    body.appendChild(sc.wrapper);
    container.appendChild(body);
    container.appendChild(renderMainNavBar(app, false));
    return;
  }

  const sc = createScrollArea(`sortie_${ui.sortieMode}`, 'l-scroll-flex');
  const vp = sc.viewport;

  if (ui.sortieMode === 'tower') {
    const tBar = el('div', { className: 'l-row-gap' });
    for (const t of TOWERS) {
      const unlocked = !t.unlockReq || (state.progress.tower[t.unlockReq.tower] || 0) >= t.unlockReq.floor;
      tBar.appendChild(chip(unlocked ? `塔${t.roman}` : `塔${t.roman}(鍵)`, ui.towerId === t.id, () => {
        if (!unlocked) { app.toast(t.unlockReq.label); return; }
        ui.towerId = t.id;
        ui.towerFloor = Math.min(100, (state.progress.tower[t.id] || 0) + 1);
        app.renderAll();
      }));
    }
    vp.appendChild(tBar);

    const tower = TOWERS.find((t) => t.id === ui.towerId) || TOWERS[0];
    const maxAvail = Math.min(100, (state.progress.tower[tower.id] || 0) + 1);
    ui.towerFloor = Math.max(1, Math.min(maxAvail, ui.towerFloor || 1));

    const floorCtrl = el('div', { className: 'l-floor-ctrl' },
      btn('-10', 'is-sm is-ghost', () => { ui.towerFloor = Math.max(1, ui.towerFloor - 10); app.renderAll(); }),
      btn('-1', 'is-sm is-ghost', () => { ui.towerFloor = Math.max(1, ui.towerFloor - 1); app.renderAll(); }),
      el('div', { className: 'l-floor-num num', text: `${ui.towerFloor}F / 100F` }),
      btn('+1', 'is-sm is-ghost', () => { ui.towerFloor = Math.min(maxAvail, ui.towerFloor + 1); app.renderAll(); }),
      btn('+10', 'is-sm is-ghost', () => { ui.towerFloor = Math.min(maxAvail, ui.towerFloor + 10); app.renderAll(); }),
      btn('最前線', 'is-sm is-accent', () => { ui.towerFloor = maxAvail; app.renderAll(); })
    );
    vp.appendChild(floorCtrl);

    const optRow = el('div', { className: 'l-row-between' },
      chip(`連続登塔: ${state.settings.autoAdvanceTower ? 'ON' : 'OFF'}`, state.settings.autoAdvanceTower, () => {
        state.settings.autoAdvanceTower = !state.settings.autoAdvanceTower;
        saveState(state);
        app.renderAll();
      }),
      btn(`塔${tower.roman} ${ui.towerFloor}F 出撃`, 'is-primary', () => {
        sfx.play('upgrade');
        app.startTowerBattle(tower.id, ui.towerFloor);
      })
    );
    vp.appendChild(optRow);

    vp.appendChild(el('div', { className: 'l-sec-hdr', text: '階層節目報酬（確定獲得）' }));
    for (const [flStr, ms] of Object.entries(tower.milestones)) {
      const fl = Number(flStr);
      const got = Boolean(state.progress.towerClaimed[`${tower.id}_${fl}`]);
      vp.appendChild(el('div', { className: `l-list-row ${got ? 'is-done' : ''}` },
        el('span', { className: 'num', text: `${fl}F` }),
        el('span', { className: 'l-grow', text: ms.label }),
        el('span', { className: got ? 'u-accent' : 'u-dim', text: got ? '達成済' : '未達成' })
      ));
    }
  } else if (ui.sortieMode === 'raid') {
    const tierRow = el('div', { className: 'l-row-gap' },
      ...RAID_TIERS.map((rt, idx) => chip(`難度${rt.label}`, ui.raidTier === idx, () => {
        ui.raidTier = idx;
        app.renderAll();
      }))
    );
    vp.appendChild(tierRow);

    for (const r of RAIDS) {
      const sel = ui.raidId === r.id;
      vp.appendChild(el('div', {
        className: `l-card-item ${sel ? 'is-selected' : ''}`,
        onClick: () => { sfx.play('switch'); ui.raidId = r.id; app.renderAll(); }
      },
        el('div', { className: 'l-item-main' },
          el('div', { className: 'l-item-title', text: r.name }),
          el('div', { className: 'l-item-sub', text: r.desc })
        ),
        btn('出撃', 'is-primary is-sm', () => {
          ui.raidId = r.id;
          sfx.play('upgrade');
          app.startRaidBattle(r.id, ui.raidTier);
        })
      ));
    }
  } else if (ui.sortieMode === 'arena') {
    vp.appendChild(el('div', { className: 'l-row-between' },
      el('div', { className: 'l-btn-group' },
        chip('試練隊へ挑戦', !ui.arenaShopOpen, () => { ui.arenaShopOpen = false; app.renderLower(); }),
        chip(`勲章交換 (${formatNum(state.currencies.arenaMedal)})`, ui.arenaShopOpen, () => { ui.arenaShopOpen = true; app.renderLower(); })
      ),
      el('span', { className: 'u-accent num', text: formatRank(state.progress.arenaRank) })
    ));

    if (!ui.arenaShopOpen) {
      const opps = getArenaOpponents(state.progress.arenaRank);
      for (const opp of opps) {
        const gainTxt = opp.gain > 0 ? `+${opp.gain}位 → ${formatRank(opp.targetRank)}` : '1位防衛戦';
        vp.appendChild(el('div', { className: 'l-card-item' },
          el('div', { className: 'l-item-main' },
            el('div', { className: 'l-item-title', text: `${opp.label}・${opp.squadName}` }),
            el('div', { className: 'l-item-sub num', text: `勝利で ${gainTxt} ／ 勲章+${opp.medalReward}` })
          ),
          btn('挑戦', 'is-primary is-sm', () => {
            sfx.play('upgrade');
            app.startArenaBattle(opp);
          })
        ));
      }
    } else {
      for (const item of ARENA_SHOP) {
        vp.appendChild(el('div', { className: 'l-card-item' },
          el('div', { className: 'l-item-main' },
            el('div', { className: 'l-item-title', text: item.label }),
            el('div', { className: 'l-item-sub num', text: `必要勲章: ${item.cost}` })
          ),
          btn('交換', 'is-accent is-sm', () => {
            const res = purchaseArenaShop(state, item.id);
            sfx.play(res.ok ? 'upgrade' : 'error');
            app.toast(res.message);
            app.renderAll();
          })
        ));
      }
    }
  } else if (ui.sortieMode === 'training') {
    const selCourse = TRAINING_COURSES.find((c) => c.id === ui.trainingId) || TRAINING_COURSES[0];
    const selCheck = validateTrainingParty(selCourse.id, state.party.slots);

    vp.appendChild(el('div', { className: 'l-row-between' },
      chip(`自動周回: ${state.settings.autoRepeatTraining ? 'ON' : 'OFF'}`, state.settings.autoRepeatTraining, () => {
        state.settings.autoRepeatTraining = !state.settings.autoRepeatTraining;
        saveState(state);
        app.renderLower();
      }),
      selCheck.ok
        ? el('span', { className: 'u-ok-txt', text: '現在部隊: 出撃規定達成' })
        : btn('適合編成を組む', 'is-accent is-sm', () => {
          const autoSlots = buildAutoTrainingParty(selCourse.id, state);
          if (!autoSlots) {
            sfx.play('error');
            app.toast('規定を満たせる仲間が不足しています');
            return;
          }
          state.party.slots = autoSlots;
          saveState(state);
          sfx.play('drop');
          app.toast(`「${selCourse.ruleTag}」適合編成へ切替（P1等で復元可）`);
          app.renderAll();
        })
    ));

    for (const c of TRAINING_COURSES) {
      const sel = ui.trainingId === c.id;
      const chk = validateTrainingParty(c.id, state.party.slots);
      vp.appendChild(el('div', {
        className: `l-card-item ${sel ? 'is-selected' : ''}`,
        onClick: () => { sfx.play('switch'); ui.trainingId = c.id; app.renderAll(); }
      },
        el('div', { className: 'l-item-main' },
          el('div', { className: 'l-item-title' },
            el('span', { text: c.name }),
            el('span', { className: 'q-badge', cssVars: { '--q-c': c.isDummy ? '#d4af68' : (chk.ok ? '#53c987' : '#e04f47') }, text: c.ruleTag })
          ),
          el('div', { className: 'l-item-sub', text: `獲得: ${c.rewardLabel}${chk.ok ? '' : ' ／ 規定未達'}` })
        ),
        btn(c.isDummy ? '計測' : (chk.ok ? '開始' : '不可'), chk.ok ? 'is-primary is-sm' : 'is-ghost is-sm', () => {
          ui.trainingId = c.id;
          if (!chk.ok) {
            sfx.play('error');
            app.toast(chk.reason);
            app.renderAll();
            return;
          }
          sfx.play('upgrade');
          app.startTrainingBattle(c.id);
        })
      ));
    }
  } else {
    // 総力戦
    vp.appendChild(el('div', { className: 'l-row-between' },
      el('div', { className: 'l-btn-group' },
        chip('総力戦線', !ui.assaultShopOpen, () => { ui.assaultShopOpen = false; app.renderLower(); }),
        chip(`戦証交換 (${formatNum(state.currencies.assaultToken)})`, ui.assaultShopOpen, () => { ui.assaultShopOpen = true; app.renderLower(); })
      )
    ));

    if (!ui.assaultShopOpen) {
      for (const op of ASSAULT_OPERATIONS) {
        const sel = ui.assaultId === op.id;
        vp.appendChild(el('div', {
          className: `l-card-item ${sel ? 'is-selected' : ''}`,
          onClick: () => { sfx.play('switch'); ui.assaultId = op.id; app.renderAll(); }
        },
          el('div', { className: 'l-item-main' },
            el('div', { className: 'l-item-title', text: `${op.name} (${op.squadCount}連戦)` }),
            el('div', { className: 'l-item-sub', text: state.progress.assaultClears[op.id] ? `制圧済 / 戦証+${op.tokenReward}` : op.firstClearReward.label })
          ),
          btn('出撃', 'is-primary is-sm', () => {
            sfx.play('upgrade');
            app.startAssaultPhase(op.id, 0);
          })
        ));
      }
      vp.appendChild(el('div', { className: 'l-sec-hdr', text: 'リレー出撃部隊（プリセットP1〜P3を順に出撃）' }));
      vp.appendChild(el('div', { className: 'u-dim', text: '※プリセットが空の場合は現在の主力編成が自動出撃します。' }));
    } else {
      for (const item of ASSAULT_SHOP) {
        vp.appendChild(el('div', { className: 'l-card-item' },
          el('div', { className: 'l-item-main' },
            el('div', { className: 'l-item-title', text: item.label }),
            el('div', { className: 'l-item-sub num', text: `必要戦証: ${item.cost}` })
          ),
          btn('交換', 'is-accent is-sm', () => {
            const res = purchaseAssaultShop(state, item.id);
            sfx.play(res.ok ? 'upgrade' : 'error');
            app.toast(res.message);
            app.renderAll();
          })
        ));
      }
    }
  }

  body.appendChild(sc.wrapper);
  container.appendChild(body);
  container.appendChild(renderMainNavBar(app, false));
}

// ===== キャラタブ 下半分（編成・育成・装備・ペット統合） =====
function renderCharLower(container, app) {
  const { ui } = app;
  const body = el('div', { className: 'l-body' });

  const subTabs = [
    ['formation', '編成'],
    ['growth', '育成'],
    ['equip', '装備'],
    ['pet', 'ペット']
  ];
  body.appendChild(el('div', { className: 'l-subtabs' },
    ...subTabs.map(([id, label]) => chip(label, ui.charSubTab === id, () => {
      ui.charSubTab = id;
      ui.pendingAssignCharId = null;
      ui.pendingMoveSlot = null;
      app.renderAll();
    }))
  ));

  if (ui.charSubTab === 'formation') {
    renderFormationSubView(body, app);
  } else if (ui.charSubTab === 'growth') {
    renderGrowthSubView(body, app);
  } else if (ui.charSubTab === 'equip') {
    renderEquipSubView(body, app);
  } else {
    renderPetSubView(body, app);
  }

  container.appendChild(body);
  container.appendChild(renderMainNavBar(app, false));
}

// タップ完結編成画面（D&D完全廃止）
function renderFormationSubView(body, app) {
  const { state, ui } = app;

  const topCtrl = el('div', { className: 'l-form-bar' });
  const formIdx = FORMATIONS.findIndex((f) => f.id === state.party.formationId);
  topCtrl.appendChild(btn(`陣:${FORMATIONS[Math.max(0, formIdx)].name}`, 'is-accent is-sm', () => {
    sfx.play('switch');
    const next = FORMATIONS[(formIdx + 1) % FORMATIONS.length];
    state.party.formationId = next.id;
    saveState(state);
    app.renderAll();
  }));

  const pWrap = el('div', { className: 'l-btn-group' });
  state.presets.forEach((pr, idx) => {
    pWrap.appendChild(chip(`P${idx + 1}`, ui.activePreset === idx, () => {
      ui.activePreset = idx;
      ui.pendingAssignCharId = null;
      ui.pendingMoveSlot = null;
      if (pr.slots.some(Boolean)) {
        state.party.slots = [...pr.slots];
        state.party.formationId = pr.formationId;
        state.party.petId = pr.petId;
        saveState(state);
        app.toast(`プリセットP${idx + 1}を読込`);
      }
      app.renderAll();
    }));
  });
  topCtrl.appendChild(pWrap);

  topCtrl.appendChild(btn('保存', 'is-ghost is-sm', () => {
    const idx = ui.activePreset || 0;
    state.presets[idx] = {
      name: state.presets[idx].name,
      slots: [...state.party.slots],
      formationId: state.party.formationId,
      petId: state.party.petId
    };
    saveState(state);
    sfx.play('upgrade');
    app.toast(`P${idx + 1}へ現在編成を保存`);
  }));

  topCtrl.appendChild(btn('自動', 'is-ghost is-sm', () => {
    const owned = sortCharacters(Object.keys(state.roster).map((id) => CHARACTER_MAP[id]));
    const pick = owned.slice(0, 6).map((c) => c.id);
    while (pick.length < 6) pick.push(null);
    pick.sort((a, c) => {
      if (!a) return 1;
      if (!c) return -1;
      const ra = CHARACTER_MAP[a].role === 'tank' ? 0 : 1;
      const rc = CHARACTER_MAP[c].role === 'tank' ? 0 : 1;
      return ra - rc;
    });
    state.party.slots = pick;
    ui.pendingAssignCharId = null;
    ui.pendingMoveSlot = null;
    saveState(state);
    sfx.play('drop');
    app.toast('推奨メンバーを自動配置しました');
    app.renderAll();
  }));
  body.appendChild(topCtrl);

  const assignToSlot = (charId, targetSlot) => {
    const slots = state.party.slots;
    const prevIdx = slots.indexOf(charId);
    const existing = slots[targetSlot];
    if (prevIdx >= 0) slots[prevIdx] = existing || null;
    slots[targetSlot] = charId;
    if (!slots.some(Boolean)) slots[targetSlot] = charId;
    saveState(state);
    sfx.play('drop');
    app.renderAll();
  };

  const swapSlots = (fromSlot, targetSlot) => {
    const slots = state.party.slots;
    const tmp = slots[targetSlot];
    slots[targetSlot] = slots[fromSlot];
    slots[fromSlot] = tmp;
    saveState(state);
    sfx.play('drop');
    app.renderAll();
  };

  const removeFromSlot = (fromSlot) => {
    const count = state.party.slots.filter(Boolean).length;
    if (count <= 1) {
      sfx.play('error');
      app.toast('最低1体は出撃枠に必要です');
      return;
    }
    const removedName = CHARACTER_MAP[state.party.slots[fromSlot]]?.name || '';
    state.party.slots[fromSlot] = null;
    ui.pendingMoveSlot = null;
    saveState(state);
    sfx.play('switch');
    app.toast(`${removedName}を編成から外しました`);
    app.renderAll();
  };

  // タップ操作 3×2 編成盤
  const board = el('div', { className: 'l-form-board' });
  const mkRow = (label, indices) => {
    const r = el('div', { className: 'l-form-row' }, el('span', { className: 'l-form-lbl', text: label }));
    for (const idx of indices) {
      const cid = state.party.slots[idx];
      const def = cid ? CHARACTER_MAP[cid] : null;
      const isMoveSrc = ui.pendingMoveSlot === idx;
      const isTargetHint = Boolean(ui.pendingAssignCharId) || (ui.pendingMoveSlot !== null && ui.pendingMoveSlot !== idx);
      const cell = el('button', {
        type: 'button',
        className: `l-form-slot ${def ? 'is-filled' : ''} ${isMoveSrc ? 'is-move-src' : ''} ${isTargetHint ? 'is-assign-hint' : ''}`,
        onClick: () => {
          sfx.unlock();
          if (ui.pendingAssignCharId) {
            const targetCid = ui.pendingAssignCharId;
            ui.pendingAssignCharId = null;
            ui.pendingMoveSlot = null;
            assignToSlot(targetCid, idx);
            return;
          }
          if (ui.pendingMoveSlot !== null) {
            if (ui.pendingMoveSlot === idx) {
              removeFromSlot(idx);
            } else {
              const src = ui.pendingMoveSlot;
              ui.pendingMoveSlot = null;
              swapSlots(src, idx);
            }
            return;
          }
          if (def) {
            sfx.play('tap');
            ui.selectedCharId = def.id;
            ui.pendingMoveSlot = idx;
            app.renderLower();
          }
        }
      });
      if (def) {
        cell.appendChild(createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 22 }));
        cell.appendChild(el('span', { className: 'l-form-name', text: def.name }));
      } else {
        cell.appendChild(el('span', { className: 'u-dim', text: `枠${idx + 1}` }));
      }
      r.appendChild(cell);
    }
    return r;
  };
  board.appendChild(mkRow('前衛', [0, 1, 2]));
  board.appendChild(mkRow('後衛', [3, 4, 5]));
  body.appendChild(board);

  // フィルター＆操作ガイド帯
  const fBar = el('div', { className: 'l-filter-bar' });
  const leftF = el('div', { className: 'l-btn-group' },
    chip(ui.charElFilter === 'all' ? '全属性' : ELEMENT_MAP[ui.charElFilter].label, ui.charElFilter !== 'all', () => {
      const order = ['all', ...ELEMENTS.map((e) => e.id)];
      ui.charElFilter = order[(order.indexOf(ui.charElFilter) + 1) % order.length];
      app.renderLower();
    }),
    chip(ui.showUnownedChars ? '全キャラ' : '所持のみ', ui.showUnownedChars, () => {
      ui.showUnownedChars = !ui.showUnownedChars;
      app.renderLower();
    })
  );
  fBar.appendChild(leftF);

  if (ui.pendingMoveSlot !== null && state.party.slots[ui.pendingMoveSlot]) {
    fBar.appendChild(btn('枠から外す', 'is-danger is-xs', () => removeFromSlot(ui.pendingMoveSlot)));
  } else {
    const hint = ui.pendingAssignCharId
      ? `配置先タップ: ${CHARACTER_MAP[ui.pendingAssignCharId].name}`
      : '仲間選択→枠タップで配置/入替';
    fBar.appendChild(el('span', { className: 'l-hint-txt', text: hint }));
  }
  body.appendChild(fBar);

  // 厳密ソート済み控えキャラリスト（スクロール位置保持）
  const sc = createScrollArea('char_bench', 'l-scroll-flex');
  const sorted = sortCharacters(CHARACTERS).filter((c) => {
    if (!ui.showUnownedChars && !state.roster[c.id]) return false;
    if (ui.charElFilter !== 'all' && c.element !== ui.charElFilter) return false;
    return true;
  });

  const grid = el('div', { className: 'l-char-grid' });
  for (const c of sorted) {
    const owned = Boolean(state.roster[c.id]);
    const inSlot = state.party.slots.indexOf(c.id);
    const shards = state.shards[c.id] || 0;
    const need = RARITY_MAP[c.rarity].unlockShards;
    const isSel = ui.pendingAssignCharId === c.id;

    const item = el('div', {
      className: `l-char-tile ${owned ? '' : 'is-unowned'} ${inSlot >= 0 ? 'is-deployed' : ''} ${isSel ? 'is-selected' : ''}`,
      onClick: () => {
        sfx.unlock();
        if (!owned) {
          sfx.play('tap');
          ui.selectedCharId = c.id;
          app.toast(`${c.name} (${c.obtainDetail})`);
          return;
        }
        sfx.play('tap');
        ui.selectedCharId = c.id;
        ui.pendingMoveSlot = null;
        ui.pendingAssignCharId = (ui.pendingAssignCharId === c.id) ? null : c.id;
        app.renderAll();
      }
    },
      createUnitEmblem({ element: c.element, race: c.race, role: c.role, rarity: c.rarity, size: 28 }),
      el('div', { className: 'l-tile-info' },
        el('div', { className: 'l-tile-name', text: c.name }),
        el('div', { className: 'l-tile-sub num', text: owned ? `${c.rarity} Lv${state.roster[c.id].lv}` : `欠片${shards}/${need}` })
      ),
      inSlot >= 0 ? el('span', { className: 'l-deploy-tag', text: inSlot < 3 ? '前' : '後' }) : null,
      (!owned && shards >= need) ? btn('解放', 'is-primary is-xs', () => {
        const res = unlockCharacterByShards(state, c.id);
        sfx.play(res.ok ? 'upgrade' : 'error');
        app.toast(res.message);
        app.renderAll();
      }) : null
    );
    grid.appendChild(item);
  }
  sc.viewport.appendChild(grid);
  body.appendChild(sc.wrapper);
}

// 育成・装備共通：所持キャラ横スクロールリスト（厳密多段ソート＋極細カスタム横スクロールバー＋位置記憶）
function renderOwnedCharHStrip(app, scrollKey = 'char_hstrip') {
  const { state, ui } = app;
  const ownedSorted = sortCharacters(Object.keys(state.roster).map((id) => CHARACTER_MAP[id]));
  if (ownedSorted.length > 0 && !state.roster[ui.selectedCharId]) {
    ui.selectedCharId = ownedSorted[0].id;
  }

  const hsc = createHorizontalScrollArea(scrollKey, 'l-char-hwrap');
  for (const c of ownedSorted) {
    const cs = state.roster[c.id];
    const inParty = state.party.slots.includes(c.id);
    const active = ui.selectedCharId === c.id;
    const rar = RARITY_MAP[c.rarity];
    hsc.viewport.appendChild(el('button', {
      type: 'button',
      className: `l-char-hcard ${active ? 'is-active' : ''} ${inParty ? 'is-deployed' : ''}`,
      cssVars: { '--rar-c': rar.color },
      onClick: () => {
        sfx.unlock();
        if (ui.selectedCharId !== c.id) {
          sfx.play('switch');
          ui.selectedCharId = c.id;
          app.renderAll();
        }
      }
    },
      createUnitEmblem({ element: c.element, race: c.race, role: c.role, rarity: c.rarity, size: 22 }),
      el('div', { className: 'l-char-hmeta' },
        el('div', { className: 'l-char-hname', text: c.name }),
        el('div', { className: 'l-char-hsub num', text: `Lv${cs.lv}` })
      )
    ));
  }
  return hsc.wrapper;
}

function renderGrowthSubView(body, app) {
  const { state, ui } = app;
  body.appendChild(renderOwnedCharHStrip(app, 'char_hstrip_growth'));

  const cid = ui.selectedCharId;
  const def = CHARACTER_MAP[cid];
  const cs = state.roster[cid];
  if (!def || !cs) return;

  const gTabs = [
    ['basic', '基本'],
    ['engraving', '刻印'],
    ['crest', '紋章'],
    ['vein', '聖脈'],
    ['tattoo', '刺青'],
    ['door', '扉・愛']
  ];
  body.appendChild(el('div', { className: 'l-subtabs is-tight' },
    ...gTabs.map(([id, label]) => chip(label, ui.growthSubTab === id, () => {
      ui.growthSubTab = id;
      app.renderAll();
    }))
  ));

  const sc = createScrollArea(`growth_${ui.growthSubTab}`, 'l-scroll-flex');
  const vp = sc.viewport;

  if (ui.growthSubTab === 'basic') {
    const maxLv = getCharMaxLv(cid, cs.door);
    const nextCost = Math.round(65 + cs.lv * 28 + Math.pow(cs.lv, 1.45) * 4);
    vp.appendChild(el('div', { className: 'l-sec-hdr', text: `レベル強化（現在 Lv.${cs.lv}/${maxLv} ・次費用 ${formatNum(nextCost)}金貨）` }));
    vp.appendChild(el('div', { className: 'l-row-gap' },
      btn('Lv +1', 'is-primary', () => { const r = levelUpCharacter(state, cid, 1); sfx.play(r.ok ? 'upgrade' : 'error'); app.toast(r.message); app.renderAll(); }, cs.lv >= maxLv),
      btn('Lv +5', 'is-accent', () => { const r = levelUpCharacter(state, cid, 5); sfx.play(r.ok ? 'upgrade' : 'error'); app.toast(r.message); app.renderAll(); }, cs.lv >= maxLv),
      btn('MAX強化', 'is-ghost', () => { const r = levelUpCharacter(state, cid, 'max'); sfx.play(r.ok ? 'upgrade' : 'error'); app.toast(r.message); app.renderAll(); }, cs.lv >= maxLv)
    ));

    // 汎用アビリティ枠1・枠2（扉Ⅲ解放）
    vp.appendChild(el('div', { className: 'l-sec-hdr', text: `汎用アビリティ装着（枠切替：現在 枠${ui.gaSlotIdx + 1}）` }));
    vp.appendChild(el('div', { className: 'l-row-gap' },
      chip('汎用枠1', ui.gaSlotIdx === 0, () => { ui.gaSlotIdx = 0; app.renderLower(); }),
      chip(cs.door >= 3 ? '汎用枠2' : '汎用枠2(扉Ⅲ解放)', ui.gaSlotIdx === 1, () => {
        if (cs.door < 3) { app.toast('扉Ⅲ開放で2枠目が使えます'); return; }
        ui.gaSlotIdx = 1;
        app.renderLower();
      })
    ));
    for (const ga of GENERIC_ABILITIES) {
      const equipped = cs.genericAbilities[ui.gaSlotIdx] === ga.id;
      vp.appendChild(el('div', { className: `l-list-row ${equipped ? 'is-selected' : ''}` },
        el('span', { className: 'l-grow', text: `${ga.name}（${ga.desc}）` }),
        btn(equipped ? '装着中' : '装着', equipped ? 'is-ghost is-xs' : 'is-accent is-xs', () => {
          const r = setGenericAbility(state, cid, ui.gaSlotIdx, ga.id);
          sfx.play(r.ok ? 'tap' : 'error');
          if (r.message) app.toast(r.message);
          app.renderAll();
        }, equipped)
      ));
    }
  } else if (ui.growthSubTab === 'engraving') {
    const matCost = 4 + cs.engravingLv * 3;
    vp.appendChild(el('div', { className: 'l-row-between' },
      el('span', { className: 'num', text: `刻印Lv.${cs.engravingLv}/${MAX_ENGRAVING_LV}  刻印石:${state.currencies.engraveMat}` }),
      btn(cs.engravingLv >= MAX_ENGRAVING_LV ? '最大' : `強化(石${matCost})`, 'is-primary is-sm', () => {
        const r = upgradeCharEngraving(state, cid);
        sfx.play(r.ok ? 'upgrade' : 'error');
        app.toast(r.message);
        app.renderAll();
      }, cs.engravingLv >= MAX_ENGRAVING_LV)
    ));
    for (const eng of ENGRAVINGS) {
      const active = cs.engravingId === eng.id;
      vp.appendChild(el('div', { className: `l-list-row ${active ? 'is-selected' : ''}` },
        el('div', { className: 'l-grow' },
          el('div', { text: `${eng.name}` }),
          el('div', { className: 'u-dim', text: eng.desc })
        ),
        btn(active ? '適用中' : '切替', active ? 'is-ghost is-xs' : 'is-accent is-xs', () => {
          const r = setCharEngraving(state, cid, eng.id);
          sfx.play('switch');
          app.toast(r.message);
          app.renderAll();
        }, active)
      ));
    }
  } else if (ui.growthSubTab === 'crest') {
    const slotIdx = ui.crestSlotIdx || 0;
    const curSlot = cs.crests[slotIdx];
    const matCost = 5 + curSlot.lv * 4;
    vp.appendChild(el('div', { className: 'l-row-between' },
      el('div', { className: 'l-btn-group' },
        chip(`紋章枠1 Lv${cs.crests[0].lv}`, slotIdx === 0, () => { ui.crestSlotIdx = 0; app.renderLower(); }),
        chip(`紋章枠2 Lv${cs.crests[1].lv}`, slotIdx === 1, () => { ui.crestSlotIdx = 1; app.renderLower(); })
      ),
      btn(curSlot.lv >= MAX_CREST_LV ? '最大' : `強化(片${matCost}/持${state.currencies.crestMat})`, 'is-primary is-sm', () => {
        const r = upgradeCharCrest(state, cid, slotIdx);
        sfx.play(r.ok ? 'upgrade' : 'error');
        app.toast(r.message);
        app.renderAll();
      }, curSlot.lv >= MAX_CREST_LV)
    ));
    for (const cr of CRESTS) {
      const active = curSlot.id === cr.id;
      vp.appendChild(el('div', { className: `l-list-row ${active ? 'is-selected' : ''}` },
        el('div', { className: 'l-grow' },
          el('div', { text: cr.name }),
          el('div', { className: 'u-dim', text: cr.desc })
        ),
        btn(active ? '装着中' : '選択', active ? 'is-ghost is-xs' : 'is-accent is-xs', () => {
          const r = setCharCrest(state, cid, slotIdx, cr.id);
          sfx.play('switch');
          app.toast(r.message);
          app.renderAll();
        }, active)
      ));
    }
  } else if (ui.growthSubTab === 'vein') {
    vp.appendChild(el('div', { className: 'l-row-between' },
      el('span', { className: 'num', text: `開通 ${cs.veins.length}/12  聖脈露:${state.currencies.veinMat}` }),
      btn('無料リセット', 'is-ghost is-sm', () => {
        const r = resetSacredVeins(state, cid);
        sfx.play(r.ok ? 'switch' : 'error');
        app.toast(r.message);
        app.renderAll();
      })
    ));
    for (const v of SACRED_VEINS) {
      const done = cs.veins.includes(v.id);
      const canOpen = !done && (!v.req || cs.veins.includes(v.req));
      const cost = v.cost * 3;
      vp.appendChild(el('div', { className: `l-list-row ${done ? 'is-done' : ''}` },
        el('div', { className: 'l-grow' },
          el('div', { text: `[${v.branch}] ${v.name}` }),
          el('div', { className: 'u-dim', text: v.desc })
        ),
        btn(done ? '開通済' : canOpen ? `開通(露${cost})` : '要前提', done ? 'is-ghost is-xs' : canOpen ? 'is-primary is-xs' : 'is-ghost is-xs', () => {
          const r = unlockSacredVein(state, cid, v.id);
          sfx.play(r.ok ? 'upgrade' : 'error');
          app.toast(r.message);
          app.renderAll();
        }, !canOpen)
      ));
    }
  } else if (ui.growthSubTab === 'tattoo') {
    vp.appendChild(el('div', { className: 'l-sec-hdr', text: `刺青契約（所持朱墨: ${state.currencies.tattooMat} ／ 切替消費4）` }));
    for (const t of TATTOOS) {
      const active = cs.tattooId === t.id;
      vp.appendChild(el('div', { className: `l-list-row ${active ? 'is-selected' : ''}` },
        el('div', { className: 'l-grow' },
          el('div', { text: t.name }),
          el('div', { className: 'u-dim', text: t.desc })
        ),
        btn(active ? '刻印中' : '刻む', active ? 'is-ghost is-xs' : 'is-accent is-xs', () => {
          const r = setCharTattoo(state, cid, t.id);
          sfx.play(r.ok ? 'upgrade' : 'error');
          app.toast(r.message);
          app.renderAll();
        }, active)
      ));
    }
  } else {
    // 扉Ⅰ〜扉Ⅴ・愛用品
    const nextDoor = cs.door < MAX_DOOR_STAGE ? DOORS[cs.door] : null;
    const haveShards = state.shards[cid] || 0;
    vp.appendChild(el('div', { className: 'l-card-item' },
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title', text: nextDoor ? `次: ${nextDoor.name}` : '扉Ⅴまで全開放完了！' }),
        el('div', { className: 'l-item-sub', text: nextDoor ? `${nextDoor.desc}（欠片${haveShards}/${DOOR_SHARD_COSTS[cs.door]}・鍵${state.currencies.doorKey}/${DOOR_KEY_COSTS[cs.door]}）` : '最高段階へ到達しています' })
      ),
      nextDoor ? btn(`${nextDoor.roman}開放`, 'is-primary is-sm', () => {
        const r = openNextDoor(state, cid);
        sfx.play(r.ok ? 'summonUR' : 'error');
        app.toast(r.message);
        app.renderAll();
      }) : null
    ));

    const ksCost = 3 + cs.keepsakeLv * 2;
    vp.appendChild(el('div', { className: 'l-card-item' },
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title', text: `愛用品: ${def.keepsake.name} ${cs.keepsakeUnlocked ? `Lv.${cs.keepsakeLv}/10` : '(扉Ⅱで解放)'}` }),
        el('div', { className: 'l-item-sub', text: `特効: ${def.keepsake.perk}（所持素材:${state.currencies.keepsakeMat}）` })
      ),
      btn(cs.keepsakeUnlocked ? `強化(${ksCost})` : '未解放', cs.keepsakeUnlocked ? 'is-accent is-sm' : 'is-ghost is-sm', () => {
        const r = upgradeKeepsake(state, cid);
        sfx.play(r.ok ? 'upgrade' : 'error');
        app.toast(r.message);
        app.renderAll();
      }, !cs.keepsakeUnlocked || cs.keepsakeLv >= 10)
    ));

    for (const d of DOORS) {
      const opened = cs.door >= d.stage;
      vp.appendChild(el('div', { className: `l-list-row ${opened ? 'is-done' : ''}` },
        el('span', { className: 'l-grow', text: `${d.name}: ${d.desc}` }),
        el('span', { className: opened ? 'u-accent' : 'u-dim', text: opened ? '開放済' : '未開放' })
      ));
    }
  }

  body.appendChild(sc.wrapper);
}

function renderEquipSubView(body, app) {
  const { state, ui } = app;
  body.appendChild(renderOwnedCharHStrip(app, 'char_hstrip_equip'));
  const cid = ui.selectedCharId;
  const sellMode = state.settings.autoSellMode || 'off';
  const sellDef = AUTO_SELL_MAP[sellMode] || AUTO_SELL_MODES[0];

  const ctrl = el('div', { className: 'l-row-between' },
    el('div', { className: 'l-btn-group' },
      chip('全', ui.equipSlotFilter === 'all', () => { ui.equipSlotFilter = 'all'; app.renderLower(); }),
      chip('武器', ui.equipSlotFilter === 'weapon', () => { ui.equipSlotFilter = 'weapon'; app.renderLower(); }),
      chip('防具', ui.equipSlotFilter === 'armor', () => { ui.equipSlotFilter = 'armor'; app.renderLower(); }),
      chip('装飾', ui.equipSlotFilter === 'accessory', () => { ui.equipSlotFilter = 'accessory'; app.renderLower(); })
    ),
    el('div', { className: 'l-btn-group' },
      chip(`自売:${sellDef.label}`, sellMode !== 'off', () => cycleAutoSellMode(state, app)),
      btn('最適', 'is-primary is-xs', () => {
        const r = autoOptimizeCharEquipment(state, cid);
        sfx.play('upgrade');
        app.toast(r.message);
        app.renderAll();
      }),
      btn('一括売', 'is-ghost is-xs', () => {
        const order = sellMode === 'off' ? 3 : sellDef.maxOrder;
        const r = bulkSalvageEquipment(state, order);
        sfx.play(r.ok ? 'switch' : 'error');
        app.toast(r.message);
        app.renderAll();
      })
    )
  );
  body.appendChild(ctrl);

  const sc = createScrollArea('equip_inv', 'l-scroll-flex');
  const owners = getEquippedByMap(state);
  const list = [...state.equipment].filter((eq) => {
    const tpl = EQUIP_TEMPLATE_MAP[eq.templateId];
    return tpl && (ui.equipSlotFilter === 'all' || tpl.slot === ui.equipSlotFilter);
  });
  list.sort((a, c) => {
    const qa = QUALITY_MAP[a.quality]?.order ?? 9;
    const qc = QUALITY_MAP[c.quality]?.order ?? 9;
    if (qa !== qc) return qa - qc;
    return c.lv - a.lv;
  });

  if (list.length === 0) {
    sc.viewport.appendChild(el('div', { className: 'u-dim', text: '該当する装備がありません（通常領域・レイド・闘技場で獲得）' }));
  }

  for (const eq of list) {
    const tpl = EQUIP_TEMPLATE_MAP[eq.templateId];
    const ql = QUALITY_MAP[eq.quality];
    const est = computeEquipStats(eq);
    const ownerId = owners[eq.uid];
    const isMine = ownerId === cid;
    const isInspected = ui.selectedEquipUid === eq.uid;
    const setDef = tpl.setId ? EQUIP_SETS[tpl.setId] : null;
    const statSummary = [est.atk ? `攻+${est.atk}` : '', est.def ? `防+${est.def}` : '', est.hp ? `HP+${est.hp}` : '', est.spd ? `速+${est.spd}` : '', est.crit ? `会+${est.crit}` : ''].filter(Boolean).join(' ');

    sc.viewport.appendChild(el('div', {
      className: `l-card-item ${isMine || isInspected ? 'is-selected' : ''}`,
      onClick: () => {
        sfx.play('tap');
        ui.selectedEquipUid = eq.uid;
        app.renderAll();
      }
    },
      createEquipEmblem(tpl.slot, ql.color, 26),
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title' },
          el('span', { className: 'q-badge', cssVars: { '--q-c': ql.color }, text: ql.label }),
          el('span', { text: `${tpl.name}+${eq.lv}` }),
          ownerId ? el('span', { className: 'u-dim', text: ` [${CHARACTER_MAP[ownerId]?.name}]` }) : null
        ),
        el('div', { className: 'l-item-sub num', text: `${statSummary}${setDef ? ` / ${setDef.name}` : ''}` })
      ),
      el('div', { className: 'l-btn-group' },
        btn(eq.locked ? '保護中' : '未保護', eq.locked ? 'is-accent is-xs' : 'is-ghost is-xs', () => {
          toggleEquipLock(state, eq.uid);
          sfx.play('tap');
          app.renderLower();
        }),
        btn('強化', 'is-ghost is-xs', () => {
          ui.selectedEquipUid = eq.uid;
          const r = enhanceEquipment(state, eq.uid);
          sfx.play(r.ok ? 'upgrade' : 'error');
          app.toast(r.message);
          app.renderAll();
        }, eq.lv >= 15),
        btn(isMine ? '外す' : '装備', isMine ? 'is-ghost is-xs' : 'is-primary is-xs', () => {
          ui.selectedEquipUid = eq.uid;
          const r = isMine ? unequipSlot(state, cid, tpl.slot) : equipItemToChar(state, cid, eq.uid);
          sfx.play('drop');
          app.toast(r.message);
          app.renderAll();
        })
      )
    ));
  }
  body.appendChild(sc.wrapper);
}

function renderPetSubView(body, app) {
  const { state, ui } = app;
  const sorted = sortPets(PETS);
  if (!ui.selectedPetId) ui.selectedPetId = state.party.petId || sorted[0].id;

  body.appendChild(el('div', { className: 'l-row-between' },
    el('span', { className: 'l-sec-hdr', text: `随伴ペット一覧（所持 ${state.ownedPets.length}/${PETS.length}体）` }),
    el('span', { className: 'u-dim', text: '選択で詳細確認' })
  ));

  const sc = createScrollArea('pet_list', 'l-scroll-flex');
  for (const p of sorted) {
    const owned = state.ownedPets.includes(p.id);
    const active = state.party.petId === p.id;
    const sel = ui.selectedPetId === p.id;
    sc.viewport.appendChild(el('div', {
      className: `l-card-item ${sel ? 'is-selected' : ''} ${owned ? '' : 'is-unowned'}`,
      onClick: () => { sfx.play('tap'); ui.selectedPetId = p.id; app.renderAll(); }
    },
      createUnitEmblem({ element: p.element, race: p.race, rarity: p.rarity, size: 28 }),
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title', text: `[${p.rarity}] ${p.name}` }),
        el('div', { className: 'l-item-sub', text: `${p.aura.label} ／ ${p.skill.name}` })
      ),
      owned ? btn(active ? '同行中' : '同行', active ? 'is-ghost is-xs' : 'is-primary is-xs', () => {
        state.party.petId = p.id;
        saveState(state);
        sfx.play('drop');
        app.toast(`${p.name}を同行設定しました`);
        app.renderAll();
      }, active) : el('span', { className: 'u-dim', text: p.obtainDetail })
    ));
  }
  body.appendChild(sc.wrapper);
}

// ===== 召喚タブ 下半分 =====
function renderSummonLower(container, app) {
  const { state } = app;
  const body = el('div', { className: 'l-body' });
  const isAnimating = app.stageRenderer.summonAnim.active;

  body.appendChild(el('div', { className: 'l-row-between' },
    el('span', { className: 'u-accent num', text: `所持星晶: ${formatNum(state.currencies.gems)}` }),
    el('span', { className: 'num', text: `UR確定天井: あと${BATTLE_CONFIG.SUMMON_PITY_UR - state.progress.summonPity}回` })
  ));

  const actionRow = el('div', { className: 'l-summon-btns' },
    isAnimating
      ? btn('演出スキップ', 'is-accent is-xl', () => app.stageRenderer.skipSummonAnimation())
      : [
        btn(`1回召喚 (星晶${BATTLE_CONFIG.SUMMON_COST_1})`, 'is-accent', () => app.triggerSummon(1), state.currencies.gems < BATTLE_CONFIG.SUMMON_COST_1),
        btn(`10連召喚 (星晶${BATTLE_CONFIG.SUMMON_COST_10})`, 'is-primary', () => app.triggerSummon(10), state.currencies.gems < BATTLE_CONFIG.SUMMON_COST_10)
      ]
  );
  body.appendChild(actionRow);

  body.appendChild(el('div', { className: 'l-rate-strip num' },
    el('div', { text: '排出率: UR 3.5% / SSR 11.5% / SR 28% / R 34% / N 23%' }),
    el('div', { text: '10連はSR以上1体確定 ／ 重複キャラは自動で欠片へ変換' })
  ));

  const sc = createScrollArea('summon_pool', 'l-scroll-flex');
  sc.viewport.appendChild(el('div', { className: 'l-sec-hdr', text: '星環召喚ラインナップ＆欠片進捗' }));
  const summonChars = sortCharacters(CHARACTERS.filter((c) => c.obtain === 'summon'));
  for (const c of summonChars) {
    const owned = Boolean(state.roster[c.id]);
    const sh = state.shards[c.id] || 0;
    const need = RARITY_MAP[c.rarity].unlockShards;
    sc.viewport.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'q-badge', cssVars: { '--q-c': RARITY_MAP[c.rarity].color }, text: c.rarity }),
      el('span', { className: 'l-grow', text: `${c.name} (${ELEMENT_MAP[c.element].label}/${RACE_MAP[c.race].label}/${ROLE_MAP[c.role].label})` }),
      owned
        ? el('span', { className: 'u-accent num', text: `加入済 欠片${sh}` })
        : sh >= need
          ? btn('欠片解放', 'is-primary is-xs', () => {
            const r = unlockCharacterByShards(state, c.id);
            sfx.play(r.ok ? 'upgrade' : 'error');
            app.toast(r.message);
            app.renderAll();
          })
          : el('span', { className: 'u-dim num', text: `欠片${sh}/${need}` })
    ));
  }
  body.appendChild(sc.wrapper);
  container.appendChild(body);
  container.appendChild(renderMainNavBar(app, false));
}

// ===== 図鑑タブ 下半分（厳密ソート＋フィルター・横スワイプ廃止） =====
function renderCodexLower(container, app) {
  const { state, ui } = app;
  const body = el('div', { className: 'l-body' });

  const tabs = [['char', 'キャラ'], ['enemy', '敵'], ['pet', 'ペット'], ['equip', '装備']];
  body.appendChild(el('div', { className: 'l-subtabs' },
    ...tabs.map(([id, label]) => chip(label, ui.codexTab === id, () => {
      ui.codexTab = id;
      ui.codexElFilter = 'all';
      ui.codexItemId = null;
      app.renderAll();
    }))
  ));

  const list = app.ensureCodexSelection();
  const curIdx = Math.max(0, list.findIndex((x) => x.id === ui.codexItemId));

  const filterRow = el('div', { className: 'l-row-between' },
    el('span', { className: 'l-sec-hdr num', text: `収録一覧 (${curIdx + 1}/${list.length})` }),
    ui.codexTab !== 'equip' ? chip(ui.codexElFilter === 'all' ? '全属性' : `${ELEMENT_MAP[ui.codexElFilter].label}属性`, ui.codexElFilter !== 'all', () => {
      const order = ['all', ...ELEMENTS.map((e) => e.id)];
      ui.codexElFilter = order[(order.indexOf(ui.codexElFilter) + 1) % order.length];
      app.renderAll();
    }) : el('span', { className: 'u-dim', text: '全24名品収録' })
  );
  body.appendChild(filterRow);

  const sc = createScrollArea(`codex_${ui.codexTab}`, 'l-scroll-flex');
  for (const item of list) {
    const sel = ui.codexItemId === item.id;
    let emblemNode;
    let subText = '';
    let statusYes = false;
    let statusLabel = '';
    if (ui.codexTab === 'char') {
      emblemNode = createUnitEmblem({ element: item.element, race: item.race, role: item.role, rarity: item.rarity, size: 26 });
      subText = `${item.rarity}・${ELEMENT_MAP[item.element].label}・${RACE_MAP[item.race].label}・${ROLE_MAP[item.role].label}`;
      statusYes = Boolean(state.roster[item.id]);
      statusLabel = statusYes ? '加入済' : '未加入';
    } else if (ui.codexTab === 'enemy') {
      emblemNode = createUnitEmblem({ element: item.element, race: item.race, role: item.role, isBoss: item.isBoss, size: 26 });
      subText = `${item.isBoss ? 'BOSS' : '通常'}・${ELEMENT_MAP[item.element].label}・${RACE_MAP[item.race].label}・${ROLE_MAP[item.role].label}`;
      statusYes = Boolean(state.progress.discoveredEnemies[item.id]);
      statusLabel = statusYes ? '遭遇済' : '未遭遇';
    } else if (ui.codexTab === 'pet') {
      emblemNode = createUnitEmblem({ element: item.element, race: item.race, rarity: item.rarity, size: 26 });
      subText = `${item.rarity}・${ELEMENT_MAP[item.element].label}・${RACE_MAP[item.race].label}`;
      statusYes = state.ownedPets.includes(item.id);
      statusLabel = statusYes ? '所持済' : '未所持';
    } else {
      const col = item.source === 'raid' ? '#e04f47' : item.source === 'arena' ? '#f2b84b' : '#4ea7f0';
      emblemNode = createEquipEmblem(item.slot, col, 24);
      subText = item.sourceLabel;
      statusYes = Boolean(state.progress.discoveredEquip?.[item.id]);
      statusLabel = statusYes ? '入手済' : '未発見';
    }

    sc.viewport.appendChild(el('div', {
      className: `l-card-item ${sel ? 'is-selected' : ''}`,
      onClick: () => { sfx.play('tap'); ui.codexItemId = item.id; app.renderAll(); }
    },
      emblemNode,
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title', text: item.name }),
        el('div', { className: 'l-item-sub', text: subText })
      ),
      el('span', { className: statusYes ? 'u-accent' : 'u-dim', text: statusLabel })
    ));
  }

  body.appendChild(sc.wrapper);
  container.appendChild(body);
  container.appendChild(renderMainNavBar(app, false));
}

// ===== 設定（＆ヘルプ・記録保全）タブ 下半分 =====
function renderSettingsLower(container, app) {
  const { state, ui } = app;
  const body = el('div', { className: 'l-body' });

  body.appendChild(el('div', { className: 'l-subtabs' },
    chip('設定', ui.settingsSubTab === 'config', () => { ui.settingsSubTab = 'config'; app.renderAll(); }),
    chip('ヘルプ', ui.settingsSubTab === 'help', () => { ui.settingsSubTab = 'help'; app.renderAll(); }),
    chip('記録保全', ui.settingsSubTab === 'data', () => { ui.settingsSubTab = 'data'; app.renderAll(); })
  ));

  const sc = createScrollArea(`settings_${ui.settingsSubTab}`, 'l-scroll-flex');
  const vp = sc.viewport;

  if (ui.settingsSubTab === 'config') {
    const s = state.settings;
    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: '効果音（SE）' }),
      btn(s.seEnabled ? 'ON' : 'OFF', s.seEnabled ? 'is-primary is-sm' : 'is-ghost is-sm', () => {
        s.seEnabled = !s.seEnabled;
        sfx.configure(s);
        saveState(state);
        app.renderLower();
      })
    ));

    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: `SE音量 (${Math.round(s.seVolume * 100)}%)` }),
      el('div', { className: 'l-btn-group' },
        ...[0.25, 0.65, 1.0].map((v) => chip(`${Math.round(v * 100)}%`, Math.abs(s.seVolume - v) < 0.05, () => {
          s.seVolume = v;
          sfx.configure(s);
          sfx.play('tap');
          saveState(state);
          app.renderLower();
        }))
      )
    ));

    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: 'ドロップ装備の自動売却' }),
      chip(AUTO_SELL_MAP[s.autoSellMode || 'off']?.label || 'OFF', (s.autoSellMode || 'off') !== 'off', () => {
        cycleAutoSellMode(state, app);
      })
    ));

    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: '省電力演出（軽量粒子）' }),
      btn(s.reduceParticles ? 'ON' : 'OFF', s.reduceParticles ? 'is-accent is-sm' : 'is-ghost is-sm', () => {
        s.reduceParticles = !s.reduceParticles;
        saveState(state);
        app.renderLower();
      })
    ));

    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: '安全領域ガイド表示' }),
      btn(s.safeAreaPreview ? 'ON' : 'OFF', s.safeAreaPreview ? 'is-accent is-sm' : 'is-ghost is-sm', () => {
        s.safeAreaPreview = !s.safeAreaPreview;
        saveState(state);
        app.syncSafeAreaClass();
        app.renderAll();
      }, false, { dataset: { setting: 'safeAreaPreview' } })
    ));

    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: '遠征基礎手引きを再確認' }),
      btn('開く', 'is-accent is-sm', () => {
        ui.tutorialStep = 0;
        ui.showTutorial = true;
        app.renderAll();
      })
    ));
  } else if (ui.settingsSubTab === 'help') {
    const items = [
      ['部隊編成と陣形', '前衛3枠・後衛3枠へ仲間をタップで配置・入替します。陣形ボーナスと同属性・同種族シナジーを組み合わせて戦力を伸ばしましょう。'],
      ['自律戦闘と戦果分析', '戦闘は各ユニットの行動順に従い1体ずつ自律進行します。戦闘中もDPS内訳・状態・行動履歴をリアルタイムに確認できます。'],
      ['属性相性とブレイク', '炎＞風＞水＞炎(1.3倍)、光⇔闇(相互1.25倍)、無は常時1.05倍。ボスへ弱点攻撃やCC技を当てるとブレイク値が減り、0で2.6秒崩壊します。'],
      ['五系統の鍛錬と扉', '刻印(基礎型)・紋章(2枠特化)・聖脈(無料リセット可能な分岐ツリー)・刺青(個性契約)・扉(扉Ⅰ〜扉Ⅴの段階覚醒)で自在に育成できます。'],
      ['武具品質と自動売却', '並・良・優・極・神工の5品質があり高品質ほど強力です。自動売却を設定すると不要品質を自動で金貨と星鉄へ変換できます。'],
      ['六つの戦線', '通常領域(全10領域・標準武具＆自動周回)・塔(各100F)・レイド(限定武具)・闘技場(50〜150位昇格)・訓練場(出撃規定試練＆木人)・総力戦(部隊リレー)。']
    ];
    for (const [hdr, txt] of items) {
      vp.appendChild(el('div', { className: 'l-help-card' },
        el('div', { className: 'l-help-hdr', text: hdr }),
        el('div', { className: 'l-help-txt', text: txt })
      ));
    }
  } else {
    // 記録保全（引き継ぎコード出力/復元・非スクロール暗色単行インプット）
    vp.appendChild(el('div', { className: 'l-sec-hdr', text: '遠征引き継ぎコード（出力・復元）' }));
    const codeInput = el('input', {
      type: 'text',
      className: 'l-code-input',
      placeholder: '出力コード表示 ／ 復元コードをここへ貼付',
      value: ui.exportCodeBuffer || ''
    });
    codeInput.addEventListener('input', () => { ui.exportCodeBuffer = codeInput.value; });
    vp.appendChild(codeInput);

    vp.appendChild(el('div', { className: 'l-row-gap' },
      btn('コード出力', 'is-accent', () => {
        ui.exportCodeBuffer = exportSignedState(state);
        sfx.play('upgrade');
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(ui.exportCodeBuffer).catch(() => {});
        app.toast('引き継ぎコードを出力しました');
        app.renderLower();
      }),
      btn('コード復元', 'is-primary', () => {
        const clean = sanitizePlainText(ui.exportCodeBuffer, 350000);
        const res = importSignedState(clean);
        if (!res.ok) {
          sfx.play('error');
          app.toast('無効な引き継ぎコードのため復元できませんでした');
          return;
        }
        app.state = res.state;
        sfx.configure(app.state.settings);
        sfx.play('upgrade');
        app.toast('遠征記録を復元しました');
        app.renderAll();
      }),
      btn('クリア', 'is-ghost is-sm', () => {
        ui.exportCodeBuffer = '';
        sfx.play('tap');
        app.renderLower();
      })
    ));

    vp.appendChild(el('div', { className: 'l-sec-hdr', text: '遠征記録の初期化' }));
    vp.appendChild(btn(ui.resetArmed ? '本当に初期化する（再タップ）' : '遠征記録を初期化', ui.resetArmed ? 'is-danger' : 'is-ghost', () => {
      if (!ui.resetArmed) {
        ui.resetArmed = true;
        app.toast('確認のためもう一度押すと初期化されます');
        app.renderLower();
      } else {
        ui.resetArmed = false;
        app.state = resetAllSaveData();
        sfx.play('switch');
        app.toast('遠征記録を初期化しました');
        app.renderAll();
      }
    }));
  }

  body.appendChild(sc.wrapper);
  container.appendChild(body);
  container.appendChild(renderMainNavBar(app, false));
}

// ===== 下部5タブ固定バー（戦闘中ロック機能付き） =====
function renderMainNavBar(app, locked) {
  const tabs = [
    ['sortie', '出撃'],
    ['char', 'キャラ'],
    ['summon', '召喚'],
    ['codex', '図鑑'],
    ['settings', '設定']
  ];
  return el('nav', { className: `l-main-nav ${locked ? 'is-locked' : ''}`, 'aria-label': 'メインメニュー' },
    ...tabs.map(([id, label]) => el('button', {
      type: 'button',
      className: `l-nav-btn ${app.ui.tab === id ? 'is-active' : ''} ${locked ? 'is-locked' : ''}`,
      onClick: () => {
        sfx.unlock();
        if (locked) {
          sfx.play('error');
          app.toast('交戦中は他メニューへ移動できません');
          return;
        }
        if (app.ui.tab !== id) {
          sfx.play('switch');
          app.ui.tab = id;
          app.ui.pendingAssignCharId = null;
          app.ui.pendingMoveSlot = null;
          app.ui.resetArmed = false;
          app.renderAll();
        }
      }
    },
      el('span', { className: 'l-nav-lbl', text: label }),
      locked ? el('span', { className: 'l-nav-lock', text: '錠' }) : null
    ))
  );
}

export function renderLowerConsole(container, app) {
  clearNode(container);
  if (app.screen === 'title') {
    renderTitleLower(container, app);
    return;
  }
  if (app.ui.showTutorial) {
    renderTutorialLower(container, app);
    return;
  }
  if (app.battle) {
    renderBattleLower(container, app);
    return;
  }
  switch (app.ui.tab) {
    case 'sortie': renderSortieLower(container, app); break;
    case 'char': renderCharLower(container, app); break;
    case 'summon': renderSummonLower(container, app); break;
    case 'codex': renderCodexLower(container, app); break;
    case 'settings': renderSettingsLower(container, app); break;
    default: renderSortieLower(container, app);
  }
}
