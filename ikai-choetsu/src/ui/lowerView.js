// 画面下半分（全操作・D&D編成・スワイプ詳細・DPSメーター・育成5系統・図鑑・設定・戦闘中タブロック）
import {
  RARITY_MAP, ELEMENT_MAP, ELEMENTS, RACE_MAP, ROLE_MAP, QUALITY_MAP,
  STATUS_DEFS, BATTLE_SPEEDS, BATTLE_CONFIG, DOOR_SHARD_COSTS, DOOR_KEY_COSTS,
  MAX_DOOR_STAGE, formatNum, formatRank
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
  TOWERS, RAIDS, RAID_TIERS, getArenaOpponents, ARENA_SHOP,
  TRAINING_COURSES, ASSAULT_OPERATIONS, ASSAULT_SHOP
} from '../data/contents.js';
import { sortCharacters, sortEnemies, sortPets } from '../core/sort.js';
import {
  computeEquipStats, getEquippedByMap, getCharMaxLv, saveState,
  exportSignedState, importSignedState, resetAllSaveData
} from '../core/state.js';
import {
  performSummon, unlockCharacterByShards, levelUpCharacter,
  setCharEngraving, upgradeCharEngraving, setCharCrest, upgradeCharCrest,
  unlockSacredVein, resetSacredVeins, setCharTattoo, openNextDoor,
  upgradeKeepsake, setGenericAbility, equipItemToChar, unequipSlot,
  enhanceEquipment, toggleEquipLock, bulkSalvageEquipment, autoOptimizeCharEquipment,
  purchaseArenaShop, purchaseAssaultShop
} from '../systems/progression.js';
import { el, clearNode, sanitizePlainText } from '../security/integrity.js';
import { createUnitEmblem, createEquipEmblem } from './emblem.js';
import { createScrollArea } from './scrollbar.js';
import { attachDraggable, attachHorizontalSwipe } from './gestures.js';
import { sfx } from '../audio/sfx.js';

function btn(text, cls, onClick, disabled = false) {
  return el('button', {
    type: 'button',
    className: `c-btn ${cls || ''}`.trim(),
    disabled,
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
    onClick: () => {
      sfx.unlock();
      sfx.play('switch');
      onClick();
    },
    text
  });
}

// ===== タイトル画面 下半分 =====
function renderTitleLower(container, app) {
  const wrap = el('div', { className: 'l-title-console' },
    el('div', { className: 'l-title-cta-box' },
      btn(app.state.progress.totalBattles > 0 ? '作戦を再開する' : '新たな遠征を開始する', 'is-primary is-xl', () => {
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
    el('div', { className: 'l-title-foot', text: '完全オフライン動作対応 ／ HMACセーブ保護有効' })
  );
  container.appendChild(wrap);
}

// ===== チュートリアル 下半分 =====
function renderTutorialLower(container, app) {
  const step = app.ui.tutorialStep || 0;
  const isLast = step >= 3;
  const wrap = el('div', { className: 'l-tut-console' },
    el('div', { className: 'l-tut-note', text: '※手引きはいつでも「設定」タブから再確認できます。' }),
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

// ===== 戦闘中 下半分（速度1x〜3x・詳細DPSメーター・リアルタイム状態・履歴・撤退・ロック中タブバー） =====
function renderBattleLower(container, app) {
  const b = app.battle;
  const ui = app.ui;
  const body = el('div', { className: 'l-body' });

  // 制御バー（速度1x/2x/3x、表示切替、撤退）
  const ctrlBar = el('div', { className: 'l-ctrl-bar' });
  const spdGroup = el('div', { className: 'l-btn-group' });
  for (const sp of BATTLE_SPEEDS) {
    spdGroup.appendChild(chip(`${sp}x`, b.speed === sp, () => {
      b.setSpeed(sp);
      app.state.settings.battleSpeed = sp;
      saveState(app.state);
      app.renderLower();
    }));
  }
  ctrlBar.appendChild(spdGroup);

  const viewGroup = el('div', { className: 'l-btn-group' },
    chip('DPS', ui.battleView === 'dps', () => { ui.battleView = 'dps'; app.renderLower(); }),
    chip('状態', ui.battleView === 'status', () => { ui.battleView = 'status'; app.renderLower(); }),
    chip('履歴', ui.battleView === 'history', () => { ui.battleView = 'history'; app.renderLower(); })
  );
  ctrlBar.appendChild(viewGroup);

  if (!b.finished) {
    const rLabel = ui.retreatArmed ? '撤退確定' : '撤退';
    ctrlBar.appendChild(btn(rLabel, ui.retreatArmed ? 'is-danger' : 'is-ghost is-sm', () => {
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
  body.appendChild(ctrlBar);

  // メイン領域（リストスクロール可能・位置保持）
  const scrollKey = `battle_${ui.battleView}`;
  const sc = createScrollArea(scrollKey, 'l-scroll-flex');
  fillBattleMonitorList(sc.viewport, app);
  body.appendChild(sc.wrapper);

  // 戦闘終了時アクションフッター
  if (b.finished) {
    const foot = el('div', { className: 'l-battle-finish-bar' });
    const enc = b.encounter;
    if (b.outcome === 'victory' && enc.mode === 'assault' && enc.phaseIdx + 1 < enc.totalPhases) {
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
    }
    foot.appendChild(btn('即再戦', 'is-accent', () => {
      sfx.play('tap');
      app.retryCurrentBattle();
    }));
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

// ===== 出撃タブ 下半分（5やり込みコンテンツ） =====
function renderSortieLower(container, app) {
  const { state, ui } = app;
  const body = el('div', { className: 'l-body' });

  const modes = [
    ['tower', '塔'],
    ['raid', 'レイド'],
    ['arena', '闘技場'],
    ['training', '訓練場'],
    ['assault', '総力戦']
  ];
  body.appendChild(el('div', { className: 'l-subtabs' },
    ...modes.map(([id, label]) => chip(label, ui.sortieMode === id, () => {
      ui.sortieMode = id;
      ui.arenaShopOpen = false;
      ui.assaultShopOpen = false;
      app.renderAll();
    }))
  ));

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
        vp.appendChild(el('div', { className: 'l-card-item' },
          el('div', { className: 'l-item-main' },
            el('div', { className: 'l-item-title', text: `${opp.label}・${opp.squadName}` }),
            el('div', { className: 'l-item-sub num', text: `勝利で ${formatRank(opp.targetRank)} へ ／ 勲章+${opp.medalReward}・限定装備抽選` })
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
    vp.appendChild(el('div', { className: 'l-row-between' },
      chip(`自動周回: ${state.settings.autoRepeatTraining ? 'ON' : 'OFF'}`, state.settings.autoRepeatTraining, () => {
        state.settings.autoRepeatTraining = !state.settings.autoRepeatTraining;
        saveState(state);
        app.renderLower();
      }),
      el('span', { className: 'u-dim', text: '全育成素材＋30秒DPS検証' })
    ));

    for (const c of TRAINING_COURSES) {
      const sel = ui.trainingId === c.id;
      vp.appendChild(el('div', {
        className: `l-card-item ${sel ? 'is-selected' : ''}`,
        onClick: () => { sfx.play('switch'); ui.trainingId = c.id; app.renderAll(); }
      },
        el('div', { className: 'l-item-main' },
          el('div', { className: 'l-item-title', text: c.name }),
          el('div', { className: 'l-item-sub', text: `獲得: ${c.rewardLabel}` })
        ),
        btn(c.isDummy ? '計測' : '開始', 'is-primary is-sm', () => {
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
  const { state, ui } = app;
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

function renderFormationSubView(body, app) {
  const { state, ui } = app;

  // 陣形・プリセット・自動編成の1行バー
  const topCtrl = el('div', { className: 'l-form-bar' });
  const formIdx = FORMATIONS.findIndex((f) => f.id === state.party.formationId);
  topCtrl.appendChild(btn(`陣:${FORMATIONS[Math.max(0, formIdx)].name}`, 'is-accent is-sm', () => {
    sfx.play('switch');
    const next = FORMATIONS[(formIdx + 1) % FORMATIONS.length];
    state.party.formationId = next.id;
    saveState(state);
    app.renderAll();
  }));

  // プリセットP1〜P5
  const pWrap = el('div', { className: 'l-btn-group' });
  state.presets.forEach((pr, idx) => {
    pWrap.appendChild(chip(`P${idx + 1}`, ui.activePreset === idx, () => {
      ui.activePreset = idx;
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
    // タンクを前衛先頭へ寄せる
    pick.sort((a, c) => {
      if (!a) return 1;
      if (!c) return -1;
      const ra = CHARACTER_MAP[a].role === 'tank' ? 0 : 1;
      const rc = CHARACTER_MAP[c].role === 'tank' ? 0 : 1;
      return ra - rc;
    });
    state.party.slots = pick;
    saveState(state);
    sfx.play('drop');
    app.toast('推奨メンバーを自動配置しました');
    app.renderAll();
  }));
  body.appendChild(topCtrl);

  // インタラクティブ 3×2 ドラッグ＆ドロップ編成盤（下半分内に完結！）
  const dropOnSlot = ({ charId, fromSlot, targetSlot }) => {
    const slots = state.party.slots;
    const prevIdx = slots.indexOf(charId);
    const existing = slots[targetSlot];
    if (fromSlot >= 0) {
      slots[targetSlot] = charId;
      slots[fromSlot] = existing || null;
    } else {
      if (prevIdx >= 0) slots[prevIdx] = existing || null;
      slots[targetSlot] = charId;
    }
    if (!slots.some(Boolean)) slots[targetSlot] = charId;
    saveState(state);
    app.renderAll();
  };

  const removeFromSlot = ({ fromSlot }) => {
    const count = state.party.slots.filter(Boolean).length;
    if (count <= 1) { app.toast('最低1体は出撃枠に必要です'); return; }
    state.party.slots[fromSlot] = null;
    saveState(state);
    app.renderAll();
  };

  const board = el('div', { className: 'l-dnd-board' });
  const mkRow = (label, indices) => {
    const r = el('div', { className: 'l-dnd-row' }, el('span', { className: 'l-dnd-lbl', text: label }));
    for (const idx of indices) {
      const cid = state.party.slots[idx];
      const def = cid ? CHARACTER_MAP[cid] : null;
      const isTargetReady = Boolean(ui.pendingAssignCharId);
      const cell = el('div', {
        className: `l-dnd-slot ${def ? 'is-filled' : ''} ${isTargetReady ? 'is-assign-hint' : ''}`,
        dataset: { dropSlot: idx }
      });
      if (def) {
        cell.appendChild(createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 22 }));
        cell.appendChild(el('span', { className: 'l-dnd-name', text: def.name }));
        attachDraggable(cell, {
          charId: def.id,
          label: def.name,
          accentColor: ELEMENT_MAP[def.element].color,
          sourceType: 'slot',
          fromSlot: idx,
          onTap: () => {
            if (ui.pendingAssignCharId) {
              dropOnSlot({ charId: ui.pendingAssignCharId, fromSlot: -1, targetSlot: idx });
              ui.pendingAssignCharId = null;
            } else {
              sfx.play('tap');
              ui.selectedCharId = def.id;
              app.toast(`${def.name}を選択（外す時は下リストへドラッグ）`);
            }
          },
          onDropSlot: dropOnSlot,
          onDropRemove: removeFromSlot
        });
      } else {
        cell.appendChild(el('span', { className: 'u-dim', text: `枠${idx + 1}` }));
        cell.addEventListener('click', () => {
          if (ui.pendingAssignCharId) {
            sfx.play('drop');
            dropOnSlot({ charId: ui.pendingAssignCharId, fromSlot: -1, targetSlot: idx });
            ui.pendingAssignCharId = null;
          }
        });
      }
      r.appendChild(cell);
    }
    return r;
  };
  board.appendChild(mkRow('前衛', [0, 1, 2]));
  board.appendChild(mkRow('後衛', [3, 4, 5]));
  body.appendChild(board);

  // フィルター帯（属性切替＋所持/未所持）
  const fBar = el('div', { className: 'l-filter-bar', dataset: { dropRemove: '1' } });
  fBar.appendChild(chip(ui.charElFilter === 'all' ? '全属性' : ELEMENT_MAP[ui.charElFilter].label, ui.charElFilter !== 'all', () => {
    const order = ['all', ...ELEMENTS.map((e) => e.id)];
    ui.charElFilter = order[(order.indexOf(ui.charElFilter) + 1) % order.length];
    app.renderLower();
  }));
  fBar.appendChild(chip(ui.showUnownedChars ? '全キャラ' : '所持のみ', ui.showUnownedChars, () => {
    ui.showUnownedChars = !ui.showUnownedChars;
    app.renderLower();
  }));
  fBar.appendChild(el('span', { className: 'l-hint-txt', text: ui.pendingAssignCharId ? `配置先タップ:${CHARACTER_MAP[ui.pendingAssignCharId].name}` : 'ドラッグまたはタップで配置' }));
  body.appendChild(fBar);

  // 厳密ソート済み控えキャラリスト（スクロール位置保持）
  const sc = createScrollArea('char_bench', 'l-scroll-flex');
  sc.wrapper.dataset.dropRemove = '1';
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
    const isSel = ui.selectedCharId === c.id || ui.pendingAssignCharId === c.id;

    const item = el('div', {
      className: `l-char-tile ${owned ? '' : 'is-unowned'} ${inSlot >= 0 ? 'is-deployed' : ''} ${isSel ? 'is-selected' : ''}`
    },
      createUnitEmblem({ element: c.element, race: c.race, role: c.role, rarity: c.rarity, size: 28 }),
      el('div', { className: 'l-tile-info' },
        el('div', { className: 'l-tile-name', text: c.name }),
        el('div', { className: 'l-tile-sub num', text: owned ? `${c.rarity} Lv${state.roster[c.id].lv}` : `欠片${shards}/${need}` })
      ),
      inSlot >= 0 ? el('span', { className: 'l-deploy-tag', text: inSlot < 3 ? '前' : '後' }) : null,
      (!owned && shards >= need) ? btn('解放', 'is-primary is-xs no-drag', () => {
        const res = unlockCharacterByShards(state, c.id);
        sfx.play(res.ok ? 'upgrade' : 'error');
        app.toast(res.message);
        app.renderAll();
      }) : null
    );

    if (owned) {
      attachDraggable(item, {
        charId: c.id,
        label: c.name,
        accentColor: ELEMENT_MAP[c.element].color,
        sourceType: 'bench',
        onTap: () => {
          sfx.play('tap');
          ui.selectedCharId = c.id;
          ui.pendingAssignCharId = (ui.pendingAssignCharId === c.id) ? null : c.id;
          app.renderAll();
        },
        onDropSlot: dropOnSlot
      });
    } else {
      item.addEventListener('click', () => {
        sfx.play('tap');
        ui.selectedCharId = c.id;
        app.toast(`${c.name} (${c.obtainDetail})`);
      });
    }
    grid.appendChild(item);
  }
  sc.viewport.appendChild(grid);
  body.appendChild(sc.wrapper);
}

// キャラ詳細スワイプ切替バー（育成・装備共通）
function makeOwnedCharSwiper(app) {
  const ownedSorted = sortCharacters(Object.keys(app.state.roster).map((id) => CHARACTER_MAP[id]));
  if (ownedSorted.length === 0) return { bar: el('div'), shift: () => {} };
  let idx = ownedSorted.findIndex((c) => c.id === app.ui.selectedCharId);
  if (idx < 0) {
    idx = 0;
    app.ui.selectedCharId = ownedSorted[0].id;
  }
  const cur = ownedSorted[idx];
  const shift = (delta) => {
    const nextIdx = (idx + delta + ownedSorted.length) % ownedSorted.length;
    app.ui.selectedCharId = ownedSorted[nextIdx].id;
    app.renderAll();
  };
  const bar = el('div', { className: 'l-swipe-bar' },
    btn('◀', 'is-ghost is-sm', () => { sfx.play('switch'); shift(-1); }),
    el('div', { className: 'l-swipe-center' },
      el('span', { className: 'l-swipe-name', text: `${cur.name}（${idx + 1}/${ownedSorted.length}）` }),
      el('span', { className: 'l-swipe-hint', text: '◀ 横スワイプで仲間切替 ▶' })
    ),
    btn('▶', 'is-ghost is-sm', () => { sfx.play('switch'); shift(1); })
  );
  return { bar, shift };
}

function renderGrowthSubView(body, app) {
  const { state, ui } = app;
  const { bar, shift } = makeOwnedCharSwiper(app);
  attachHorizontalSwipe(body, { onPrev: () => shift(-1), onNext: () => shift(1) });
  body.appendChild(bar);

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

    // 汎用アビリティ枠1・枠2（扉3解放）
    vp.appendChild(el('div', { className: 'l-sec-hdr', text: `汎用アビリティ装着（枠切替：現在 枠${ui.gaSlotIdx + 1}）` }));
    vp.appendChild(el('div', { className: 'l-row-gap' },
      chip('汎用枠1', ui.gaSlotIdx === 0, () => { ui.gaSlotIdx = 0; app.renderLower(); }),
      chip(cs.door >= 3 ? '汎用枠2' : '汎用枠2(扉3解放)', ui.gaSlotIdx === 1, () => {
        if (cs.door < 3) { app.toast('第3の扉開放で2枠目が使えます'); return; }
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
    // 扉・愛用品
    const nextDoor = cs.door < MAX_DOOR_STAGE ? DOORS[cs.door] : null;
    const haveShards = state.shards[cid] || 0;
    vp.appendChild(el('div', { className: 'l-card-item' },
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title', text: nextDoor ? `次: ${nextDoor.name}` : '全5つの扉を開放完了！' }),
        el('div', { className: 'l-item-sub', text: nextDoor ? `${nextDoor.desc}（欠片${haveShards}/${DOOR_SHARD_COSTS[cs.door]}・鍵${state.currencies.doorKey}/${DOOR_KEY_COSTS[cs.door]}）` : '最高段階に到達しています' })
      ),
      nextDoor ? btn('扉開放', 'is-primary is-sm', () => {
        const r = openNextDoor(state, cid);
        sfx.play(r.ok ? 'summonUR' : 'error');
        app.toast(r.message);
        app.renderAll();
      }) : null
    ));

    // 愛用品セクション
    const ksCost = 3 + cs.keepsakeLv * 2;
    vp.appendChild(el('div', { className: 'l-card-item' },
      el('div', { className: 'l-item-main' },
        el('div', { className: 'l-item-title', text: `愛用品: ${def.keepsake.name} ${cs.keepsakeUnlocked ? `Lv.${cs.keepsakeLv}/10` : '(扉2で解放)'}` }),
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
  const { bar, shift } = makeOwnedCharSwiper(app);
  attachHorizontalSwipe(body, { onPrev: () => shift(-1), onNext: () => shift(1) });
  body.appendChild(bar);
  const cid = ui.selectedCharId;

  const ctrl = el('div', { className: 'l-row-between' },
    el('div', { className: 'l-btn-group' },
      chip('全', ui.equipSlotFilter === 'all', () => { ui.equipSlotFilter = 'all'; app.renderLower(); }),
      chip('武器', ui.equipSlotFilter === 'weapon', () => { ui.equipSlotFilter = 'weapon'; app.renderLower(); }),
      chip('防具', ui.equipSlotFilter === 'armor', () => { ui.equipSlotFilter = 'armor'; app.renderLower(); }),
      chip('装飾', ui.equipSlotFilter === 'accessory', () => { ui.equipSlotFilter = 'accessory'; app.renderLower(); })
    ),
    el('div', { className: 'l-btn-group' },
      btn('最適', 'is-primary is-sm', () => {
        const r = autoOptimizeCharEquipment(state, cid);
        sfx.play('upgrade');
        app.toast(r.message);
        app.renderAll();
      }),
      btn('並良分解', 'is-ghost is-sm', () => {
        const r = bulkSalvageEquipment(state, 3);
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
    sc.viewport.appendChild(el('div', { className: 'u-dim', text: '該当する装備がありません（塔・レイド・闘技場で獲得）' }));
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
  const curIdx = Math.max(0, sorted.findIndex((p) => p.id === ui.selectedPetId));
  const shiftPet = (delta) => {
    const next = sorted[(curIdx + delta + sorted.length) % sorted.length];
    ui.selectedPetId = next.id;
    app.renderAll();
  };
  attachHorizontalSwipe(body, { onPrev: () => shiftPet(-1), onNext: () => shiftPet(1) });

  body.appendChild(el('div', { className: 'l-swipe-bar' },
    btn('◀', 'is-ghost is-sm', () => { sfx.play('switch'); shiftPet(-1); }),
    el('div', { className: 'l-swipe-center' },
      el('span', { className: 'l-swipe-name', text: `ペット ${curIdx + 1}/${PETS.length}（所持 ${state.ownedPets.length}）` }),
      el('span', { className: 'l-swipe-hint', text: '◀ 下画面スワイプでペット切替 ▶' })
    ),
    btn('▶', 'is-ghost is-sm', () => { sfx.play('switch'); shiftPet(1); })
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

// ===== 図鑑タブ 下半分（厳密ソート＋フィルター＋横スワイプ） =====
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
  const shift = (delta) => {
    if (list.length === 0) return;
    ui.codexItemId = list[(curIdx + delta + list.length) % list.length].id;
    app.renderAll();
  };
  attachHorizontalSwipe(body, { onPrev: () => shift(-1), onNext: () => shift(1) });

  const navRow = el('div', { className: 'l-swipe-bar' },
    btn('◀', 'is-ghost is-sm', () => { sfx.play('switch'); shift(-1); }),
    el('div', { className: 'l-swipe-center' },
      el('span', { className: 'l-swipe-name', text: `${curIdx + 1}/${list.length} ◀ 下画面スワイプ切替 ▶` })
    ),
    ui.codexTab !== 'equip' ? chip(ui.codexElFilter === 'all' ? '全属性' : ELEMENT_MAP[ui.codexElFilter].label, ui.codexElFilter !== 'all', () => {
      const order = ['all', ...ELEMENTS.map((e) => e.id)];
      ui.codexElFilter = order[(order.indexOf(ui.codexElFilter) + 1) % order.length];
      app.renderAll();
    }) : null,
    btn('▶', 'is-ghost is-sm', () => { sfx.play('switch'); shift(1); })
  );
  body.appendChild(navRow);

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

// ===== 設定（＆ヘルプ・データ保護）タブ 下半分 =====
function renderSettingsLower(container, app) {
  const { state, ui } = app;
  const body = el('div', { className: 'l-body' });

  body.appendChild(el('div', { className: 'l-subtabs' },
    chip('設定', ui.settingsSubTab === 'config', () => { ui.settingsSubTab = 'config'; app.renderAll(); }),
    chip('ヘルプ', ui.settingsSubTab === 'help', () => { ui.settingsSubTab = 'help'; app.renderAll(); }),
    chip('データ保護', ui.settingsSubTab === 'data', () => { ui.settingsSubTab = 'data'; app.renderAll(); })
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
      el('span', { className: 'l-grow', text: '標準戦闘速度（1x〜3x）' }),
      el('div', { className: 'l-btn-group' },
        ...BATTLE_SPEEDS.map((sp) => chip(`${sp}x`, s.battleSpeed === sp, () => {
          s.battleSpeed = sp;
          saveState(state);
          app.renderLower();
        }))
      )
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
      el('span', { className: 'l-grow', text: 'SafeArea境界プレビュー（PC確認用）' }),
      btn(s.safeAreaPreview ? 'ON' : 'OFF', s.safeAreaPreview ? 'is-accent is-sm' : 'is-ghost is-sm', () => {
        s.safeAreaPreview = !s.safeAreaPreview;
        saveState(state);
        app.syncSafeAreaClass();
        app.renderAll();
      })
    ));

    vp.appendChild(el('div', { className: 'l-list-row' },
      el('span', { className: 'l-grow', text: '基礎チュートリアル再表示' }),
      btn('開く', 'is-accent is-sm', () => {
        ui.tutorialStep = 0;
        ui.showTutorial = true;
        app.renderAll();
      })
    ));
  } else if (ui.settingsSubTab === 'help') {
    const items = [
      ['画面操作と配置', '上半分は閲覧専用、下半分で全操作を行います。編成はドラッグ＆ドロップまたはタップ配置、詳細画面は横スワイプで仲間を切替できます。'],
      ['戦闘とフルオート', '複数WAVEを完全フルオートで戦います。速度は1x/2x/3x対応。戦闘中は誤操作による部隊解体防止のため他タブ移動をロックします。'],
      ['属性相性とブレイク', '炎＞風＞水＞炎(1.3倍)、光⇔闇(相互1.25倍)、無は常時1.05倍。ボスへ弱点攻撃やCC技を当てるとブレイク値が減り、0で2.6秒崩壊します。'],
      ['育成5系統', '刻印(基礎型)・紋章(2枠特化)・聖脈(無料リセット可能な分岐ツリー)・刺青(個性契約)・扉(欠片による5段階覚醒)。'],
      ['装備品質とセット', '並・良・優・極・神工の5品質があり高品質ほど低確率かつ強力です。不要装備は星鉄へ一括分解でき、強化へ無駄なく還元できます。'],
      ['5つの戦線', '塔(各100F制)・レイド(限定装備)・闘技場(100万位開始・限定キャラ/装備)・特殊訓練場(素材/木人DPS)・総力戦(複数部隊連戦・限定キャラ)。']
    ];
    for (const [hdr, txt] of items) {
      vp.appendChild(el('div', { className: 'l-help-card' },
        el('div', { className: 'l-help-hdr', text: hdr }),
        el('div', { className: 'l-help-txt', text: txt })
      ));
    }
  } else {
    // データ保護（署名付きバックアップ出力/復元・非スクロール暗色単行インプット）
    vp.appendChild(el('div', { className: 'l-sec-hdr', text: '署名付きセーブコード（HMAC改ざん検知対応）' }));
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
        app.toast('署名付きセーブコードを生成しました');
        app.renderLower();
      }),
      btn('コード復元', 'is-primary', () => {
        const clean = sanitizePlainText(ui.exportCodeBuffer, 350000);
        const res = importSignedState(clean);
        if (!res.ok) {
          sfx.play('error');
          app.toast('無効または改ざんされたコードのため拒否しました');
          return;
        }
        app.state = res.state;
        sfx.configure(app.state.settings);
        sfx.play('upgrade');
        app.toast('セーブデータを安全に復元しました');
        app.renderAll();
      }),
      btn('クリア', 'is-ghost is-sm', () => {
        ui.exportCodeBuffer = '';
        sfx.play('tap');
        app.renderLower();
      })
    ));

    vp.appendChild(el('div', { className: 'l-sec-hdr', text: 'セーブ初期化' }));
    vp.appendChild(btn(ui.resetArmed ? '本当に初期化する（再タップ）' : 'セーブデータを初期化', ui.resetArmed ? 'is-danger' : 'is-ghost', () => {
      if (!ui.resetArmed) {
        ui.resetArmed = true;
        app.toast('確認のためもう一度押すと初期化されます');
        app.renderLower();
      } else {
        ui.resetArmed = false;
        app.state = resetAllSaveData();
        sfx.play('switch');
        app.toast('データを初期化しました');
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
          app.toast('戦闘中は他タブへ移動できません');
          return;
        }
        if (app.ui.tab !== id) {
          sfx.play('switch');
          app.ui.tab = id;
          app.ui.pendingAssignCharId = null;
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
