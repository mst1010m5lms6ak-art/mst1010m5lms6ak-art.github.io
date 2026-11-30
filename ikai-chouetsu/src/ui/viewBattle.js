// Battle Tab View (v2 Overhaul: Tactical Doctrine, Spear-Tipped Skill Cut-In Ribbon,
// Floating Damage/Heal Numbers, Non-Spoiler Tactical Verdict Forecast, Zero Empty Voids)

import {
  ELEMENT_META,
  RACE_META,
  ROLE_META,
  STATUS_META,
  QUALITIES,
  TACTICAL_DOCTRINES
} from '../config/constants.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { ENEMY_MAP } from '../data/enemies.js';
import { PET_MAP } from '../data/pets.js';
import { EQUIP_SETS, EQUIPMENT_TEMPLATES } from '../data/equipment.js';
import {
  NORMAL_CHAPTERS,
  ALL_NORMAL_STAGES,
  TOWERS,
  buildTowerStage,
  RAIDS,
  buildRaidStage,
  TRAININGS,
  TOTAL_WAR_REWARDS
} from '../data/stages.js';
import {
  store,
  computePartyPower,
  evaluateSynergies,
  rollEquipmentQuality,
  generateArenaOpponents,
  checkTrainingRule,
  getMaxAutoRuns
} from '../core/state.js';
import { makeRandomSeed, createRng } from '../core/rng.js';
import { sound } from '../core/audio.js';
import {
  BattleEngine,
  buildAllyUnitSnapshot,
  buildStageWavesSnapshot,
  buildArenaOpponentWave,
  buildEnemyUnitSnapshot
} from '../battle/engine.js';
import { computeBattleForecast } from '../battle/forecast.js';
import {
  el,
  clearNode,
  fmtNum,
  fmtCompact,
  createScrollList,
  showToast,
  openSplitOverlay
} from './dom.js';
import { makeIcon, makeElementGlyph, makeCrestSigil } from './svg.js';

const BATTLE_MODES = [
  { id: 'normal', label: '通常' },
  { id: 'tower', label: '塔' },
  { id: 'raid', label: 'レイド' },
  { id: 'arena', label: '闘技場' },
  { id: 'training', label: '訓練' },
  { id: 'totalWar', label: '総力戦' }
];

const VERDICT_COLORS = {
  good: '#60ba8e',
  mid: '#dfc082',
  warn: '#eab95f',
  danger: '#e06154'
};

export class BattleView {
  constructor(app) {
    this.app = app;
    this.mode = 'normal';
    this.selectedChapter = 1;
    this.selectedNormalId = 'n_1_1';
    this.selectedTowerId = 1;
    this.selectedTowerFloor = 1;
    this.selectedRaidId = 'raid_ignis';
    this.selectedRaidLv = 1;
    this.selectedArenaIdx = 0;
    this.selectedTrainingId = 'tr_fire';

    this.autoRepeatEnabled = false;
    this.autoRepeatRunning = false;
    this.autoRepeatStopRequested = false;
    this.autoRepeatMax = 10;
    this.autoRepeatCount = 0;
    this.autoRepeatSummary = null;

    this.engine = null;
    this.activeMeta = null;
    this.isReplay = false;
    this.replayPaused = false;
    this.replayRecordSource = null;
    this.lowerBattlePanel = 'dps';
    this.totalWarQueue = null;

    this.cutinTimer = 0;
    this.cutinData = null;

    this.forecastCacheKey = '';
    this.forecastCache = null;
    this.liveDom = null;
    this.lastUiSync = 0;
  }

  isBusy() {
    return Boolean(this.engine && !this.isReplay) || this.autoRepeatRunning;
  }

  getCurrentSelectionConfig() {
    const st = store.state;
    if (this.mode === 'normal') {
      const stage = ALL_NORMAL_STAGES.find((s) => s.id === this.selectedNormalId) || ALL_NORMAL_STAGES[0];
      return {
        mode: 'normal',
        title: `${stage.code} ${stage.name}`,
        stage,
        wavesSnap: buildStageWavesSnapshot(stage),
        partyIds: st.party,
        petId: st.partyPet,
        enemyPetId: null,
        canAutoRepeat: true
      };
    }
    if (this.mode === 'tower') {
      const cleared = st.progress.towerCleared[this.selectedTowerId] || 0;
      const maxSelectable = Math.min(100, cleared + 1);
      if (this.selectedTowerFloor > maxSelectable) this.selectedTowerFloor = maxSelectable;
      const stage = buildTowerStage(this.selectedTowerId, this.selectedTowerFloor);
      return {
        mode: 'tower',
        title: stage.name,
        stage,
        wavesSnap: buildStageWavesSnapshot(stage),
        partyIds: st.party,
        petId: st.partyPet,
        enemyPetId: null,
        canAutoRepeat: false
      };
    }
    if (this.mode === 'raid') {
      const maxLv = st.progress.raidMaxLv[this.selectedRaidId] || 1;
      if (this.selectedRaidLv > maxLv) this.selectedRaidLv = maxLv;
      const stage = buildRaidStage(this.selectedRaidId, this.selectedRaidLv);
      return {
        mode: 'raid',
        title: stage.name,
        stage,
        wavesSnap: buildStageWavesSnapshot(stage),
        partyIds: st.party,
        petId: st.partyPet,
        enemyPetId: null,
        canAutoRepeat: true
      };
    }
    if (this.mode === 'arena') {
      const opp = st.arenaOpponents[this.selectedArenaIdx] || st.arenaOpponents[0];
      return {
        mode: 'arena',
        title: `闘技場・${opp.squadName}`,
        opp,
        wavesSnap: [buildArenaOpponentWave(opp)],
        partyIds: st.party,
        petId: st.partyPet,
        enemyPetId: opp.petId,
        canAutoRepeat: false
      };
    }
    if (this.mode === 'training') {
      const tr = TRAININGS.find((t) => t.id === this.selectedTrainingId) || TRAININGS[0];
      return {
        mode: 'training',
        title: `訓練・${tr.name}`,
        stage: tr,
        wavesSnap: buildStageWavesSnapshot(tr),
        partyIds: st.party,
        petId: st.partyPet,
        enemyPetId: null,
        canAutoRepeat: false
      };
    }
    const firstValidTeam = st.totalWarTeams.find((t) => t.chars.some(Boolean)) || { chars: st.party, pet: st.partyPet };
    const boss = buildEnemyUnitSnapshot('bs_total_sovereign', 1.45, true);
    return {
      mode: 'totalWar',
      title: '総力戦・古神機天穹',
      wavesSnap: [[boss]],
      partyIds: firstValidTeam.chars,
      petId: firstValidTeam.pet,
      enemyPetId: null,
      canAutoRepeat: false
    };
  }

  getForecast(cfg) {
    const doc = store.state.doctrine || 'balanced';
    const key = `${cfg.mode}|${cfg.title}|${doc}|${cfg.partyIds.join(',')}|${cfg.petId}|${store.state.rank}|${computePartyPower(store.state, cfg.partyIds, cfg.petId)}`;
    if (this.forecastCacheKey === key && this.forecastCache) return this.forecastCache;
    this.forecastCacheKey = key;
    this.forecastCache = computeBattleForecast(
      store.state,
      cfg.partyIds,
      cfg.petId,
      cfg.wavesSnap,
      cfg.enemyPetId,
      cfg.mode
    );
    return this.forecastCache;
  }

  render(upperHost, lowerHost) {
    if (this.engine) {
      this.renderActiveBattle(upperHost, lowerHost);
      return;
    }
    this.liveDom = null;
    const cfg = this.getCurrentSelectionConfig();
    this.renderPreBattleUpper(upperHost, cfg);
    this.renderPreBattleLower(lowerHost, cfg);
  }

  renderUpper(upperHost) {
    if (this.engine) return;
    this.renderPreBattleUpper(upperHost, this.getCurrentSelectionConfig());
  }

  // ==================== UPPER HALF: PRE-BATTLE PREVIEW + DAMAGE FORECAST ====================
  renderPreBattleUpper(host, cfg) {
    clearNode(host);
    const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', gap: '4px' } });

    const waveCount = cfg.wavesSnap.length;
    const hasBoss = cfg.wavesSnap.some((w) => w.some((e) => e.isBoss));
    wrap.appendChild(el('div', { class: 'row-between' }, [
      el('div', { class: 'row-gap' }, [
        el('span', { class: 'slab-title', text: cfg.title }),
        hasBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : null
      ]),
      el('span', { class: `wave-pill${hasBoss ? ' is-boss-wave' : ''}`, text: `全${waveCount}WAVE` })
    ]));

    // Enemy Preview Strip
    const flatEnemies = [];
    const seenIds = new Set();
    for (const w of cfg.wavesSnap) {
      for (const e of w) {
        if (!seenIds.has(e.id) || e.isBoss) {
          seenIds.add(e.id);
          flatEnemies.push(e);
        }
      }
    }
    wrap.appendChild(el('div', { class: 'slab-panel', style: { padding: '4px 6px' } }, [
      el('div', { class: 'row-gap', style: { flexWrap: 'wrap', gap: '4px' } },
        flatEnemies.slice(0, 4).map((e) =>
          el('div', {
            class: 'row-gap',
            style: {
              background: e.isBoss ? 'rgba(184,66,55,0.22)' : '#141210',
              border: `1px solid ${e.isBoss ? '#e06154' : '#332e28'}`,
              padding: '2px 5px',
              borderRadius: '2px'
            }
          }, [
            makeElementGlyph(e.element, 12),
            el('span', { style: { fontSize: '11px', fontWeight: '700', color: e.isBoss ? '#ffd3cb' : '#efe6d5' }, text: e.name }),
            e.isBoss ? el('span', { class: 'tag-pill tag-rar-UR', text: '首領' }) : null
          ])
        )
      )
    ]));

    // Damage Forecast & Tactical Verdict Panel (fills remaining upper half gracefully!)
    const fc = this.getForecast(cfg);
    const syns = evaluateSynergies(cfg.partyIds);
    const docObj = TACTICAL_DOCTRINES.find((d) => d.id === (store.state.doctrine || 'balanced')) || TACTICAL_DOCTRINES[0];

    const fcBox = el('div', { class: 'forecast-box', style: { flex: '1 1 auto', minHeight: '0', justifyContent: 'space-between' } });
    fcBox.appendChild(el('div', { class: 'row-between' }, [
      el('span', { style: { fontSize: '11px', fontWeight: '700', color: '#dfc082' }, text: `ダメージ予測［${docObj.label}］` }),
      el('span', { class: 'num', style: { fontSize: '10px', color: '#c2b6a0' }, text: `シナジー ${syns.length}件` })
    ]));

    if (fc) {
      fcBox.appendChild(el('div', { class: 'forecast-summary' }, [
        el('div', { class: 'forecast-kpi' }, [
          el('span', { class: 'forecast-kpi-label', text: '戦況見立て' }),
          el('span', { class: 'forecast-kpi-val', style: { color: VERDICT_COLORS[fc.verdictTone] }, text: fc.verdict })
        ]),
        el('div', { class: 'forecast-kpi' }, [
          el('span', { class: 'forecast-kpi-label', text: '相性 / 想定時間' }),
          el('span', { class: 'forecast-kpi-val num', text: `${fc.elemLabel} / ${fc.estDuration}s` })
        ]),
        el('div', { class: 'forecast-kpi' }, [
          el('span', { class: 'forecast-kpi-label', text: '予想総与ダメ' }),
          el('span', { class: 'forecast-kpi-val num', text: fmtCompact(fc.estTeamDmg) })
        ])
      ]));

      const maxUnitDmg = Math.max(1, ...fc.units.map((u) => u.estDmg));
      fcBox.appendChild(el('div', { class: 'col-gap', style: { gap: '2px' } },
        fc.units.map((u) => {
          const pct = Math.round((u.estDmg / maxUnitDmg) * 100);
          return el('div', { class: 'dps-row', style: { height: '20px', gridTemplateColumns: '64px 1fr 56px 52px' } }, [
            el('div', { class: 'dps-bg-bar', style: { width: `${pct}%`, background: `${ELEMENT_META[u.element].color}36` } }),
            el('span', { style: { fontWeight: '700' }, text: u.name }),
            el('span', { style: { fontSize: '9.5px', color: '#c2b6a0' }, text: `被${fmtCompact(u.estTaken)}` }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#f2e2bc' }, text: `与${fmtCompact(u.estDmg)}` }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#60ba8e' }, text: u.estSupport > 0 ? `癒${fmtCompact(u.estSupport)}` : '' })
          ]);
        })
      ));
      fcBox.appendChild(el('div', { style: { fontSize: '9.5px', color: '#8c8170', borderTop: '1px solid #2a241e', paddingTop: '2px' }, text: `方針効果：${docObj.desc}` }));
    } else {
      fcBox.appendChild(el('div', { class: 'empty-state', text: 'パーティーに1体以上編成すると予測が表示されます' }));
    }

    wrap.appendChild(fcBox);
    host.appendChild(wrap);
  }

  // ==================== LOWER HALF: PRE-BATTLE CONTROLS ====================
  renderPreBattleLower(host, cfg) {
    clearNode(host);
    const root = el('div', { class: 'col-gap', style: { height: '100%', gap: '4px' } });

    root.appendChild(el('div', { class: 'subtab-row' },
      BATTLE_MODES.map((m) =>
        el('button', {
          type: 'button',
          class: `subtab-btn${this.mode === m.id ? ' is-active' : ''}`,
          text: m.label,
          onclick: () => {
            sound.play('tab');
            this.mode = m.id;
            if (!['normal', 'raid'].includes(m.id)) this.autoRepeatEnabled = false;
            this.app.renderCurrentTab();
          }
        })
      )
    ));

    if (this.mode === 'normal') this.buildNormalControls(root, cfg);
    else if (this.mode === 'tower') this.buildTowerControls(root, cfg);
    else if (this.mode === 'raid') this.buildRaidControls(root, cfg);
    else if (this.mode === 'arena') this.buildArenaControls(root, cfg);
    else if (this.mode === 'training') this.buildTrainingControls(root, cfg);
    else this.buildTotalWarControls(root, cfg);

    host.appendChild(root);
  }

  buildNormalControls(root, cfg) {
    const st = store.state;
    root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '1px' } },
      NORMAL_CHAPTERS.map((c) =>
        el('button', {
          type: 'button',
          class: `subtab-btn${this.selectedChapter === c.chapter ? ' is-active' : ''}`,
          style: { minHeight: '26px', fontSize: '10.5px' },
          text: `${c.chapter}章`,
          onclick: () => {
            sound.play('tap');
            this.selectedChapter = c.chapter;
            this.selectedNormalId = c.stages[0].id;
            this.app.renderCurrentTab();
          }
        })
      )
    ));

    const chap = NORMAL_CHAPTERS.find((c) => c.chapter === this.selectedChapter) || NORMAL_CHAPTERS[0];
    const setName = EQUIP_SETS[chap.dropSetId].name;
    const listInner = el('div', { class: 'entity-list', style: { gap: '3px', paddingBottom: '6px' } },
      chap.stages.map((s) => {
        const cleared = st.progress.clearedNormal.includes(s.id);
        const sel = s.id === this.selectedNormalId;
        return el('button', {
          type: 'button',
          class: `entity-row${sel ? ' is-selected' : ''}`,
          style: { minHeight: '34px', padding: '2px 7px' },
          onclick: () => {
            sound.play('tap');
            this.selectedNormalId = s.id;
            this.app.renderCurrentTab();
          }
        }, [
          el('div', { class: 'entity-info', style: { gap: '1px' } }, [
            el('div', { class: 'entity-head-line' }, [
              el('span', { class: 'entity-name', style: { fontSize: '11.5px' }, text: `${s.code} ${s.name}` }),
              s.isBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : null,
              cleared ? el('span', { class: 'tag-pill tag-rar-R', text: '制圧済' }) : null
            ]),
            el('div', { class: 'entity-meta-line num', style: { fontSize: '9.5px' } }, [
              el('span', { text: `${setName}装備` }),
              el('span', { text: `召喚+${s.summonDrop}` }),
              el('span', { text: `金貨${s.gold}` })
            ])
          ]),
          el('div', { class: 'entity-right' }, [
            el('span', { class: 'tag-pill num', text: `${s.waves.length + (s.isBoss ? 1 : 0)}W` })
          ])
        ]);
      })
    );
    const scroll = createScrollList(`battle_normal_${this.selectedChapter}`, listInner);
    root.appendChild(scroll.wrap);
    this.appendLaunchFooter(root, cfg, true);
  }

  buildTowerControls(root, cfg) {
    const st = store.state;
    root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '1px' } },
      TOWERS.map((t) => {
        const unlocked = t.id === 1 || (st.progress.towerCleared[t.id - 1] || 0) >= 100;
        return el('button', {
          type: 'button',
          class: `subtab-btn${this.selectedTowerId === t.id ? ' is-active' : ''}`,
          style: { minHeight: '27px', opacity: unlocked ? '1' : '0.45' },
          disabled: !unlocked,
          text: unlocked ? `塔${t.roman}` : `塔${t.roman}[封]`,
          onclick: () => {
            sound.play('tap');
            this.selectedTowerId = t.id;
            this.selectedTowerFloor = Math.min(100, (st.progress.towerCleared[t.id] || 0) + 1);
            this.app.renderCurrentTab();
          }
        });
      })
    ));

    const tower = TOWERS.find((t) => t.id === this.selectedTowerId);
    const cleared = st.progress.towerCleared[this.selectedTowerId] || 0;
    const rewardChar = CHARACTER_MAP[tower.rewardCharId];
    const maxF = Math.min(100, cleared + 1);

    root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', minHeight: '0', justifyContent: 'space-between' } }, [
      el('div', { class: 'col-gap', style: { gap: '4px' } }, [
        el('div', { class: 'row-between' }, [
          el('span', { class: 'slab-title', text: tower.name }),
          el('span', { class: 'tag-pill tag-rar-SSR num', text: `制覇 ${cleared}/100F` })
        ]),
        el('div', { class: 'progress-track' }, [el('div', { class: 'progress-fill', style: { width: `${cleared}%` } })]),
        el('div', { class: 'text-muted', text: tower.themeDesc })
      ]),
      el('div', { class: 'row-between', style: { background: '#13110f', padding: '5px 7px', border: '1px solid #2e2822' } }, [
        el('div', { class: 'row-gap' }, [
          makeCrestSigil(rewardChar, false),
          el('div', { class: 'col-gap', style: { gap: '1px' } }, [
            el('span', { style: { fontSize: '11px', fontWeight: '700', color: '#f2e2bc' }, text: `100F制覇報酬：${rewardChar.name}(${rewardChar.rarity})` }),
            el('span', { class: 'text-muted', text: '10F毎に中ボス・100Fで塔主と決戦' })
          ])
        ]),
        el('span', { class: `tag-pill ${cleared >= 100 ? 'tag-rar-R' : 'tag-rar-N'}`, text: cleared >= 100 ? '獲得済' : '未制覇' })
      ]),
      el('div', { class: 'row-between' }, [
        el('button', { type: 'button', class: 'btn-ceremonial btn-xs', text: '-10F', disabled: this.selectedTowerFloor <= 1, onclick: () => { sound.play('tap'); this.selectedTowerFloor = Math.max(1, this.selectedTowerFloor - 10); this.app.renderCurrentTab(); } }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-xs', text: '-1F', disabled: this.selectedTowerFloor <= 1, onclick: () => { sound.play('tap'); this.selectedTowerFloor = Math.max(1, this.selectedTowerFloor - 1); this.app.renderCurrentTab(); } }),
        el('span', { class: 'slab-title num', text: `${this.selectedTowerFloor}F${this.selectedTowerFloor % 10 === 0 ? ' [BOSS]' : ''}` }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-xs', text: '+1F', disabled: this.selectedTowerFloor >= maxF, onclick: () => { sound.play('tap'); this.selectedTowerFloor = Math.min(maxF, this.selectedTowerFloor + 1); this.app.renderCurrentTab(); } }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-xs', text: '最新階', disabled: this.selectedTowerFloor === maxF, onclick: () => { sound.play('tap'); this.selectedTowerFloor = maxF; this.app.renderCurrentTab(); } })
      ])
    ]));

    this.appendLaunchFooter(root, cfg, false);
  }

  buildRaidControls(root, cfg) {
    const st = store.state;
    root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '1px' } },
      RAIDS.map((r) =>
        el('button', {
          type: 'button',
          class: `subtab-btn${this.selectedRaidId === r.id ? ' is-active' : ''}`,
          style: { minHeight: '27px', fontSize: '10.5px' },
          text: r.name.replace('討伐', ''),
          onclick: () => {
            sound.play('tap');
            this.selectedRaidId = r.id;
            this.selectedRaidLv = st.progress.raidMaxLv[r.id] || 1;
            this.app.renderCurrentTab();
          }
        })
      )
    ));

    const raid = RAIDS.find((r) => r.id === this.selectedRaidId);
    const setDef = EQUIP_SETS[raid.setId];
    const maxLv = st.progress.raidMaxLv[this.selectedRaidId] || 1;
    const stage = cfg.stage;
    const matCount = st.resources.raidMats[raid.id] || 0;

    const lvGrid = el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' } },
      Array.from({ length: 10 }, (_, idx) => {
        const lv = idx + 1;
        const unlocked = lv <= maxLv;
        return el('button', {
          type: 'button',
          class: `subtab-btn num${this.selectedRaidLv === lv ? ' is-active' : ''}`,
          style: { minHeight: '28px', opacity: unlocked ? '1' : '0.38' },
          disabled: !unlocked,
          text: `LV${lv}`,
          onclick: () => { sound.play('tap'); this.selectedRaidLv = lv; this.app.renderCurrentTab(); }
        });
      })
    );

    root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', minHeight: '0', justifyContent: 'space-between' } }, [
      el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', text: `${raid.matName}：所持 ${fmtNum(matCount)}` }),
        el('span', { class: 'tag-pill tag-rar-SSR num', text: `獲得 ${stage.raidMatMin}〜${stage.raidMatMax}個` })
      ]),
      lvGrid,
      el('div', { style: { background: '#13110f', border: '1px solid #2e2822', padding: '4px 6px', fontSize: '10px', color: '#c2b6a0' } }, [
        el('div', { style: { color: '#dfc082', fontWeight: '700' }, text: `制作可能【${setDef.name}セット】2揃:${setDef.bonus2Desc}` }),
        el('div', { text: `3揃:${setDef.bonus3Desc}（召喚タブの工房で制作）` })
      ])
    ]));

    this.appendLaunchFooter(root, cfg, true);
  }

  buildArenaControls(root, cfg) {
    const st = store.state;
    const regPower = computePartyPower(st, st.arenaRegParty, st.arenaRegPet);
    root.appendChild(el('div', { class: 'row-between', style: { flex: '0 0 auto' } }, [
      el('span', { class: 'num', style: { fontSize: '11px', color: '#dfc082' }, text: `登録戦力 ${fmtNum(regPower)} ／ メダル ${fmtNum(st.resources.arenaMedal)}` }),
      el('button', {
        type: 'button', class: 'btn-ceremonial btn-xs', text: '相手更新',
        onclick: () => {
          sound.play('confirm');
          st.arenaOpponents = generateArenaOpponents(st);
          this.selectedArenaIdx = 0;
          store.scheduleSave();
          this.app.renderCurrentTab();
        }
      })
    ]));

    const listInner = el('div', { class: 'entity-list' },
      st.arenaOpponents.map((opp, idx) => {
        const sel = idx === this.selectedArenaIdx;
        return el('div', {
          class: `entity-row${sel ? ' is-selected' : ''}`,
          style: { minHeight: '46px', padding: '4px 7px', cursor: 'pointer' },
          onclick: () => { sound.play('tap'); this.selectedArenaIdx = idx; this.app.renderCurrentTab(); }
        }, [
          el('div', { class: 'entity-info' }, [
            el('div', { class: 'entity-head-line' }, [
              el('span', { class: `tag-pill ${idx === 2 ? 'tag-rar-UR' : idx === 1 ? 'tag-rar-SSR' : 'tag-rar-R'}`, text: opp.tierName }),
              el('span', { class: 'entity-name', text: opp.squadName }),
              el('span', { class: 'num', style: { fontSize: '11px', color: '#dfc082' }, text: `戦力 ${fmtNum(opp.power)}` })
            ]),
            el('div', { class: 'entity-meta-line num' }, [
              el('span', { text: `メダル+${opp.medalReward}` }),
              el('span', { text: `召喚+${opp.summonDrop}` }),
              el('span', { text: `${EQUIP_SETS[opp.equipSetId].name}装備` })
            ])
          ]),
          el('button', {
            type: 'button', class: 'btn-ceremonial btn-xs btn-brass', text: '詳細',
            onclick: (ev) => { ev.stopPropagation(); sound.play('tap'); this.openArenaDetailOverlay(opp); }
          })
        ]);
      })
    );
    const scroll = createScrollList('battle_arena_list', listInner);
    root.appendChild(scroll.wrap);
    this.appendLaunchFooter(root, cfg, false);
  }

  openArenaDetailOverlay(opp) {
    const pet = PET_MAP[opp.petId];
    const setDef = EQUIP_SETS[opp.equipSetId];
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { height: '100%', gap: '4px' } }, [
          el('div', { class: 'row-between' }, [
            el('span', { class: 'slab-title', text: `${opp.squadName}（${opp.tierName}）` }),
            el('span', { class: 'tag-pill tag-rar-SSR num', text: `戦力 ${fmtNum(opp.power)}` })
          ]),
          el('div', { class: 'row-between text-muted' }, [
            el('span', { text: `同行ペット：${pet ? `${pet.name}(${pet.rarity})` : 'なし'}` }),
            el('span', { text: `装備統一：${setDef.name}セット` })
          ]),
          el('div', { class: 'col-gap', style: { gap: '3px', flex: '1 1 auto' } },
            opp.chars.map((cid) => {
              const c = CHARACTER_MAP[cid];
              return el('div', { class: 'slab-panel row-gap', style: { padding: '4px 6px' } }, [
                makeCrestSigil(c, false),
                el('div', { class: 'entity-info' }, [
                  el('div', { class: 'entity-head-line' }, [
                    el('span', { class: `tag-pill tag-rar-${c.rarity}`, text: c.rarity }),
                    el('span', { class: 'entity-name', text: c.name }),
                    el('span', { class: `tag-pill tag-el-${c.element}`, text: ELEMENT_META[c.element].label }),
                    el('span', { class: 'tag-pill', text: RACE_META[c.race].label }),
                    el('span', { class: 'tag-pill', text: ROLE_META[c.role].label })
                  ]),
                  el('div', { class: 'entity-meta-line', text: `技：${c.skills.map((s) => s.name).join(' / ')}` })
                ])
              ]);
            })
          )
        ]));
      },
      (low, close) => {
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
          el('div', { class: 'slab-panel col-gap' }, [
            el('span', { class: 'slab-title', text: '相手シナジー＆勝利報酬' }),
            el('div', { class: 'text-muted', text: opp.synergies.length ? opp.synergies.map((s) => `【${s.name}】`).join(' ') : '発動シナジーなし' }),
            el('div', { style: { fontSize: '11px', color: '#c2b6a0' }, text: `セット効果：${setDef.bonus2Desc} ／ ${setDef.bonus3Desc}` }),
            el('div', { class: 'num', style: { fontSize: '12px', color: '#dfc082', fontWeight: '700' }, text: `勝利報酬：メダル+${opp.medalReward} ／ 金貨+${opp.goldReward} ／ 召喚素材+${opp.summonDrop}` })
          ]),
          el('div', { class: 'grid-2' }, [
            el('button', { type: 'button', class: 'btn-ceremonial', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-primary', text: 'この隊へ挑む', onclick: () => { sound.play('confirm'); close(); this.startBattle(false); } })
          ])
        ]));
      }
    );
  }

  buildTrainingControls(root, cfg) {
    const st = store.state;
    const listInner = el('div', { class: 'entity-list' },
      TRAININGS.map((tr) => {
        const chk = checkTrainingRule(tr, st.party);
        const cleared = st.progress.clearedTraining.includes(tr.id);
        const sel = tr.id === this.selectedTrainingId;
        return el('button', {
          type: 'button',
          class: `entity-row${sel ? ' is-selected' : ''}`,
          style: { minHeight: '42px', padding: '4px 7px' },
          onclick: () => { sound.play('tap'); this.selectedTrainingId = tr.id; this.app.renderCurrentTab(); }
        }, [
          el('div', { class: 'entity-info' }, [
            el('div', { class: 'entity-head-line' }, [
              el('span', { class: 'entity-name', text: tr.name }),
              tr.isBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : null,
              cleared ? el('span', { class: 'tag-pill tag-rar-R', text: '突破済' }) : null
            ]),
            el('div', { class: 'entity-meta-line' }, [
              el('span', { style: { color: chk.ok ? '#60ba8e' : '#e06154' }, text: chk.ok ? `達成：${tr.desc}` : `未達：${chk.reason}` })
            ])
          ]),
          el('div', { class: 'entity-right num' }, [
            el('span', { class: 'tag-pill', text: `聖脈+${tr.veinMat}` })
          ])
        ]);
      })
    );
    const scroll = createScrollList('battle_training_list', listInner);
    root.appendChild(scroll.wrap);
    this.appendLaunchFooter(root, cfg, false);
  }

  buildTotalWarControls(root, cfg) {
    const st = store.state;
    const validTeams = st.totalWarTeams.filter((t) => t.chars.some(Boolean));
    const nextMil = TOTAL_WAR_REWARDS.find((m) => !st.progress.totalWarClaimed.includes(m.id));
    const nextPct = nextMil ? Math.min(100, Math.round((st.progress.totalWarBestScore / nextMil.score) * 100)) : 100;

    root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', minHeight: '0', justifyContent: 'space-between' } }, [
      el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', text: `最高スコア：${fmtNum(st.progress.totalWarBestScore)}` }),
        el('span', { class: 'tag-pill tag-rar-SSR num', text: `出撃可能 ${validTeams.length}/3部隊` })
      ]),
      el('div', { class: 'col-gap', style: { gap: '3px' } },
        st.totalWarTeams.map((t, i) => {
          const names = t.chars.filter(Boolean).map((id) => CHARACTER_MAP[id].name);
          const pw = computePartyPower(st, t.chars, t.pet);
          return el('div', { class: 'row-between', style: { background: '#13110f', padding: '4px 6px', border: '1px solid #2b2620', fontSize: '11px' } }, [
            el('span', { text: `第${i + 1}部隊：${names.length ? names.join('・') : '未編成（キャラタブで編成）'}` }),
            el('span', { class: 'num text-accent', text: names.length ? fmtNum(pw) : '-' })
          ]);
        })
      ),
      el('div', { class: 'col-gap', style: { gap: '3px', borderTop: '1px solid #2d2721', paddingTop: '4px' } }, [
        el('div', { class: 'row-between', style: { fontSize: '10.5px' } }, [
          el('span', { style: { color: '#dfc082' }, text: nextMil ? `次報酬(${fmtNum(nextMil.score)})：${nextMil.label}` : '全スコア報酬を獲得済！' }),
          el('button', { type: 'button', class: 'btn-ceremonial btn-xs', text: '報酬一覧', onclick: () => { sound.play('tap'); this.openTotalWarRewardsOverlay(); } })
        ]),
        el('div', { class: 'progress-track' }, [el('div', { class: 'progress-fill', style: { width: `${nextPct}%` } })])
      ])
    ]));

    this.appendLaunchFooter(root, cfg, false);
  }

  openTotalWarRewardsOverlay() {
    const st = store.state;
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: '総力戦スコア報酬' }),
          el('p', { class: 'text-muted', text: '最大3部隊（キャラ・ペット重複不可）で古神機・天穹へ連続出撃し、累計ダメージと撃破戦果がスコアになります。キャラタブの「編成→総力1〜3」から各部隊を編成できます。' }),
          el('div', { class: 'slab-panel row-between num' }, [
            el('span', { text: '現在の最高記録' }),
            el('strong', { class: 'text-accent', style: { fontSize: '15px' }, text: `${fmtNum(st.progress.totalWarBestScore)} 点` })
          ])
        ]));
      },
      (low, close) => {
        const list = el('div', { class: 'entity-list' },
          TOTAL_WAR_REWARDS.map((m) => {
            const done = st.progress.totalWarClaimed.includes(m.id);
            return el('div', { class: 'entity-row', style: { minHeight: '38px' } }, [
              el('div', { class: 'entity-info' }, [
                el('span', { class: 'entity-name num', text: `${fmtNum(m.score)} 点` }),
                el('span', { class: 'entity-meta-line', text: m.label })
              ]),
              el('span', { class: `tag-pill ${done ? 'tag-rar-R' : 'tag-rar-N'}`, text: done ? '獲得済' : '未達' })
            ]);
          })
        );
        const sc = createScrollList('tw_rewards_list', list);
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          sc.wrap,
          el('button', { type: 'button', class: 'btn-ceremonial', text: '閉じる', onclick: () => { sound.play('tap'); close(); } })
        ]));
      }
    );
  }

  appendLaunchFooter(root, cfg, allowAutoRepeat) {
    const st = store.state;
    const replayRec = st.replays[this.mode];
    const maxRuns = getMaxAutoRuns(st.rank);
    const curDoc = st.doctrine || 'balanced';

    // Compact Tactical Doctrine Bar (Instantly updates Utility AI & Damage Forecast!)
    root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '0' } },
      TACTICAL_DOCTRINES.map((d) =>
        el('button', {
          type: 'button',
          class: `subtab-btn${curDoc === d.id ? ' is-active' : ''}`,
          style: { minHeight: '25px', fontSize: '10px' },
          text: d.label,
          onclick: () => {
            sound.play('tap');
            st.doctrine = d.id;
            store.scheduleSave();
            this.app.renderCurrentTab();
          }
        })
      )
    ));

    const bar = el('div', { class: 'row-gap', style: { flex: '0 0 auto' } });
    if (allowAutoRepeat) {
      bar.appendChild(el('button', {
        type: 'button',
        class: `btn-ceremonial btn-sm${this.autoRepeatEnabled ? ' btn-brass' : ''}`,
        text: this.autoRepeatEnabled ? `自動周回 ON(${maxRuns}周)` : '自動周回 OFF',
        onclick: () => {
          sound.play('tap');
          this.autoRepeatEnabled = !this.autoRepeatEnabled;
          this.app.renderCurrentTab();
        }
      }));
    }

    bar.appendChild(el('button', {
      type: 'button',
      class: 'btn-ceremonial btn-sm',
      disabled: !replayRec,
      onclick: () => { if (!replayRec) return; sound.play('confirm'); this.startReplay(replayRec); }
    }, [makeIcon('replay', 13), el('span', { text: 'リプレイ' })]));

    let canStart = cfg.partyIds.some(Boolean);
    let blockReason = '';
    if (this.mode === 'training') {
      const chk = checkTrainingRule(cfg.stage, st.party);
      if (!chk.ok) { canStart = false; blockReason = chk.reason; }
    } else if (this.mode === 'totalWar') {
      canStart = st.totalWarTeams.some((t) => t.chars.some(Boolean));
    }

    bar.appendChild(el('button', {
      type: 'button',
      class: 'btn-ceremonial btn-primary',
      style: { flex: '1 1 auto' },
      text: this.autoRepeatEnabled && allowAutoRepeat ? '自動周回を開始' : '出撃する',
      onclick: () => {
        if (!canStart) {
          sound.play('error');
          showToast(blockReason || '出撃パーティーを編成してください');
          return;
        }
        sound.play('confirm');
        this.startBattle(Boolean(allowAutoRepeat && this.autoRepeatEnabled));
      }
    }));

    root.appendChild(bar);
  }

  // ==================== START BATTLE / REPLAY / RETREAT ====================
  startBattle(isAutoRepeat) {
    const st = store.state;
    const cfg = this.getCurrentSelectionConfig();
    this.isReplay = false;
    this.replayPaused = false;
    this.lowerBattlePanel = 'dps';
    this.cutinTimer = 0;
    this.cutinData = null;
    store.inBattle = true;
    this.app.updateTabLock();

    if (isAutoRepeat) {
      this.autoRepeatRunning = true;
      this.autoRepeatStopRequested = false;
      this.autoRepeatMax = getMaxAutoRuns(st.rank);
      this.autoRepeatCount = 0;
      this.autoRepeatSummary = {
        wins: 0, losses: 0, gold: 0, summonMat: 0, veinMat: 0, gateStone: 0, raidMat: 0,
        keptEquips: [], autoSoldCount: 0, autoSoldGold: 0, rankUps: 0
      };
    } else {
      this.autoRepeatRunning = false;
      this.autoRepeatStopRequested = false;
      this.autoRepeatSummary = null;
    }

    if (cfg.mode === 'totalWar') {
      const validTeams = st.totalWarTeams.filter((t) => t.chars.some(Boolean));
      const bossMaxHp = buildEnemyUnitSnapshot('bs_total_sovereign', 1.45, true).stats.hp;
      this.totalWarQueue = { teams: validTeams, teamIdx: 0, bossHp: bossMaxHp, bossMaxHp, totalDmg: 0, defeats: 0 };
      this.launchSingleRun(cfg, validTeams[0].chars, validTeams[0].pet, bossMaxHp);
    } else {
      this.totalWarQueue = null;
      this.launchSingleRun(cfg, cfg.partyIds, cfg.petId, null);
    }
  }

  launchSingleRun(cfg, partyIds, petId, bossCarryHp) {
    const st = store.state;
    const validIds = partyIds.filter(Boolean);
    const partySnap = validIds.map((id) => buildAllyUnitSnapshot(st, id, validIds, petId)).filter(Boolean);
    const petSnap = petId ? PET_MAP[petId] || null : null;
    const enemyPetSnap = cfg.enemyPetId ? PET_MAP[cfg.enemyPetId] || null : null;

    const enemyIds = cfg.wavesSnap.flat().map((e) => e.id).filter((id) => Boolean(ENEMY_MAP[id]));
    store.markSeenEnemies(enemyIds);

    this.activeMeta = { ...cfg };
    this.engine = new BattleEngine({
      seed: makeRandomSeed(),
      title: this.totalWarQueue ? `総力戦 第${this.totalWarQueue.teamIdx + 1}部隊` : cfg.title,
      mode: cfg.mode,
      doctrine: st.doctrine || 'balanced',
      partySnap,
      petSnap,
      enemyPetSnap,
      wavesSnap: cfg.wavesSnap,
      maxTimeSec: cfg.mode === 'totalWar' ? 45 : 90,
      bossCarryHp
    });

    this.liveDom = null;
    this.app.renderCurrentTab();
  }

  startReplay(record) {
    this.isReplay = true;
    this.replayPaused = false;
    this.replayRecordSource = record;
    this.autoRepeatRunning = false;
    this.lowerBattlePanel = 'dps';
    this.cutinTimer = 0;
    this.cutinData = null;
    store.inBattle = true;
    this.app.updateTabLock();

    this.engine = new BattleEngine({
      seed: record.seed,
      title: `リプレイ・${record.title}`,
      mode: record.mode,
      doctrine: record.doctrine || 'balanced',
      partySnap: record.partySnap,
      petSnap: record.petSnap,
      enemyPetSnap: record.enemyPetSnap,
      wavesSnap: record.wavesSnap,
      maxTimeSec: record.maxTimeSec || 90,
      bossCarryHp: record.bossCarryHp ?? null
    });
    this.liveDom = null;
    this.app.renderCurrentTab();
  }

  retreatBattle() {
    if (this.autoRepeatRunning) return;
    sound.play('error');
    this.engine = null;
    this.activeMeta = null;
    this.totalWarQueue = null;
    this.liveDom = null;
    store.inBattle = false;
    this.app.fx.clear();
    this.app.updateTabLock();
    this.app.renderCurrentTab();
    showToast('撤退しました（この戦闘は無効となります）');
  }

  // ==================== LIVE BATTLE RENDERING ====================
  renderActiveBattle(upperHost, lowerHost) {
    clearNode(upperHost);
    clearNode(lowerHost);

    const stageGrid = el('div', { class: 'battle-stage-grid' });
    const topBar = el('div', { class: 'battle-top-bar' });
    const titleSpan = el('span', { style: { fontWeight: '700', color: '#f2e2bc' }, text: this.engine.title });
    const rightStatus = el('div', { class: 'row-gap' });
    const timerSpan = el('span', { class: 'num', text: '0.0s' });
    const wavePill = el('span', { class: 'wave-pill num', text: 'W1/1' });
    rightStatus.append(timerSpan, wavePill);
    topBar.append(titleSpan, rightStatus);
    stageGrid.appendChild(topBar);

    // Spear-Tipped Skill Cut-In Ribbon
    const cutinEl = el('div', { class: 'skill-cutin-banner' }, [
      el('span', { class: 'anchor-diamond' }),
      el('span', { class: 'skill-cutin-text', text: '' }),
      el('span', { class: 'anchor-diamond' })
    ]);
    stageGrid.appendChild(cutinEl);

    const bossHost = el('div', { class: 'is-hidden' });
    stageGrid.appendChild(bossHost);

    const lanes = el('div', { class: 'combat-lanes' });
    const allyCol = el('div', { class: 'lane-col' });
    const enemyCol = el('div', { class: 'lane-col' });
    lanes.append(allyCol, enemyCol);
    stageGrid.appendChild(lanes);

    const petBar = el('div', { class: 'pet-battle-bar is-hidden' });
    stageGrid.appendChild(petBar);

    const logBox = el('div', { class: 'fixed-log-box' });
    const logRows = Array.from({ length: 5 }, () => {
      const r = el('div', { class: 'log-row' }, [
        el('span', { class: 'log-time num' }),
        el('span', { class: 'log-actor' }),
        el('span', { class: 'log-action' }),
        el('span', { class: 'log-val num' })
      ]);
      logBox.appendChild(r);
      return r;
    });
    stageGrid.appendChild(logBox);
    upperHost.appendChild(stageGrid);

    // Lower Controls
    const lowerRoot = el('div', { class: 'col-gap', style: { height: '100%', gap: '5px' } });
    lowerRoot.appendChild(el('div', { class: 'subtab-row' }, [
      el('button', { type: 'button', class: `subtab-btn${this.lowerBattlePanel === 'dps' ? ' is-active' : ''}`, text: 'DPSメーター', onclick: () => { sound.play('tap'); this.lowerBattlePanel = 'dps'; this.renderActiveBattle(upperHost, lowerHost); } }),
      el('button', { type: 'button', class: `subtab-btn${this.lowerBattlePanel === 'detail' ? ' is-active' : ''}`, text: '詳細内訳', onclick: () => { sound.play('tap'); this.lowerBattlePanel = 'detail'; this.renderActiveBattle(upperHost, lowerHost); } }),
      el('button', { type: 'button', class: `subtab-btn${this.lowerBattlePanel === 'log' ? ' is-active' : ''}`, text: '戦闘履歴', onclick: () => { sound.play('tap'); this.lowerBattlePanel = 'log'; this.renderActiveBattle(upperHost, lowerHost); } })
    ]));

    const panelHost = el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', minHeight: '0', overflow: 'hidden' } });
    lowerRoot.appendChild(panelHost);

    const actionBar = el('div', { class: 'row-between', style: { flex: '0 0 auto' } });
    if (this.isReplay) {
      actionBar.append(
        el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: this.replayPaused ? '再生再開' : '一時停止', onclick: () => { sound.play('tap'); this.replayPaused = !this.replayPaused; this.renderActiveBattle(upperHost, lowerHost); } }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '最初から', onclick: () => { sound.play('tap'); this.startReplay(this.replayRecordSource); } }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-primary btn-sm', text: 'リプレイ終了', onclick: () => { sound.play('tap'); this.engine = null; this.isReplay = false; store.inBattle = false; this.app.fx.clear(); this.app.updateTabLock(); this.app.renderCurrentTab(); } })
      );
    } else if (this.autoRepeatRunning) {
      actionBar.append(
        el('span', {
          class: 'num',
          style: { fontSize: '11.5px', fontWeight: '700', color: this.autoRepeatStopRequested ? '#eab95f' : '#dfc082' },
          text: this.autoRepeatStopRequested
            ? `この戦闘の完了後に終了（${this.autoRepeatCount + 1}/${this.autoRepeatMax}）`
            : `自動周回中：${this.autoRepeatCount + 1} / ${this.autoRepeatMax} 周目`
        }),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-brass btn-sm', disabled: this.autoRepeatStopRequested,
          text: this.autoRepeatStopRequested ? '終了予約済' : 'この戦闘で周回終了',
          onclick: () => { sound.play('confirm'); this.autoRepeatStopRequested = true; this.renderActiveBattle(upperHost, lowerHost); }
        })
      );
    } else {
      const docName = (TACTICAL_DOCTRINES.find((d) => d.id === this.engine.doctrine) || TACTICAL_DOCTRINES[0]).label;
      actionBar.append(
        el('span', { class: 'text-muted', text: `自動指揮中［${docName}］` }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-danger btn-sm', text: '撤退する', onclick: () => this.retreatBattle() })
      );
    }
    lowerRoot.appendChild(actionBar);
    lowerHost.appendChild(lowerRoot);

    this.liveDom = { timerSpan, wavePill, cutinEl, bossHost, lanes, allyCol, enemyCol, petBar, logRows, panelHost };
    this.syncLiveBattleDom(true);
  }

  buildUnitPlateNode(u) {
    const pct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
    const shPct = Math.max(0, Math.min(100, (u.shield / u.maxHp) * 100));
    const atbPct = Math.max(0, Math.min(100, u.atb));
    const isActing = this.engine && this.engine.actingUid === u.uid;
    const isCC = u.statuses.some((s) => STATUS_META[s.id] && STATUS_META[s.id].kind === 'cc');

    return el('div', {
      class: `unit-plate${isActing ? ' is-acting anim-act' : ''}${!u.alive ? ' is-dead' : ''}${u.hitFlash > 0.12 ? ' anim-hit' : ''}`
    }, [
      el('div', { class: 'unit-row-top' }, [
        el('div', { class: 'unit-name-group' }, [
          makeElementGlyph(u.element, 11),
          el('span', { class: 'unit-name', text: u.name })
        ]),
        el('span', { class: `unit-state-label${isCC ? ' is-cc' : ''}`, text: u.stateText })
      ]),
      el('div', { class: 'unit-bars' }, [
        el('div', { class: 'hp-bar-track' }, [
          el('div', { class: `hp-bar-fill${u.isEnemy ? ' is-enemy' : pct < 30 ? ' is-low' : ''}`, style: { width: `${pct}%` } }),
          shPct > 0 ? el('div', { class: 'hp-bar-shield', style: { width: `${shPct}%` } }) : null
        ]),
        el('div', { class: 'atb-bar-track' }, [
          el('div', { class: 'atb-bar-fill', style: { width: `${atbPct}%` } })
        ])
      ]),
      el('div', { class: 'status-strip' },
        u.statuses.slice(0, 6).map((s) => {
          const m = STATUS_META[s.id];
          return el('span', { class: `st-chip is-${m.kind} num`, text: `${m.label}${s.turns}` });
        })
      )
    ]);
  }

  syncLiveBattleDom(force = false) {
    if (!this.engine || !this.liveDom) return;
    const now = performance.now();
    if (!force && now - this.lastUiSync < 70) return;
    this.lastUiSync = now;

    const eng = this.engine;
    const d = this.liveDom;
    d.timerSpan.textContent = `${eng.elapsed.toFixed(1)}s`;
    const isBossWave = eng.enemies.length === 1 && eng.enemies[0].isBoss;
    d.wavePill.textContent = isBossWave ? `BOSS WAVE ${eng.waveIndex + 1}/${eng.totalWaves}` : `WAVE ${eng.waveIndex + 1}/${eng.totalWaves}`;
    d.wavePill.className = `wave-pill num${isBossWave ? ' is-boss-wave' : ''}`;

    // Cut-in Banner visibility
    if (this.cutinTimer > 0 && this.cutinData) {
      d.cutinEl.className = `skill-cutin-banner is-visible${this.cutinData.isEnemy ? ' is-enemy-cutin' : ''}`;
      d.cutinEl.children[1].textContent = `${this.cutinData.actorName} ▸ ${this.cutinData.skillName}`;
    } else {
      d.cutinEl.className = 'skill-cutin-banner';
    }

    if (isBossWave) {
      const boss = eng.enemies[0];
      d.bossHost.classList.remove('is-hidden');
      clearNode(d.bossHost);
      const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      const shPct = Math.max(0, Math.min(100, (boss.shield / boss.maxHp) * 100));
      d.bossHost.appendChild(el('div', { class: `boss-banner${boss.hitFlash > 0.12 ? ' anim-hit' : ''}` }, [
        el('div', { class: 'boss-banner-head' }, [
          el('div', { class: 'boss-title-wrap' }, [
            el('span', { class: 'boss-seal', text: 'BOSS' }),
            makeElementGlyph(boss.element, 14),
            el('span', { class: 'boss-name', text: boss.name })
          ]),
          el('span', { class: 'unit-state-label', text: boss.stateText })
        ]),
        el('div', { class: 'boss-hp-track' }, [
          el('div', { class: 'boss-hp-fill', style: { width: `${hpPct}%` } }),
          shPct > 0 ? el('div', { class: 'boss-shield-fill', style: { width: `${shPct}%` } }) : null,
          el('div', { class: 'boss-hp-text num', text: `${fmtCompact(boss.hp)} / ${fmtCompact(boss.maxHp)} (${Math.ceil(hpPct)}%)` })
        ]),
        el('div', { class: 'atb-bar-track', style: { marginTop: '2px' } }, [
          el('div', { class: 'atb-bar-fill', style: { width: `${Math.min(100, boss.atb)}%` } })
        ]),
        el('div', { class: 'status-strip', style: { marginTop: '2px' } },
          boss.statuses.slice(0, 8).map((s) => {
            const m = STATUS_META[s.id];
            return el('span', { class: `st-chip is-${m.kind} num`, text: `${m.label}${s.turns}` });
          })
        )
      ]));
      d.lanes.classList.add('is-boss-layout');
      d.allyCol.className = 'lane-col allies-grid-2x2';
      d.enemyCol.classList.add('is-hidden');
    } else {
      d.bossHost.classList.add('is-hidden');
      d.lanes.classList.remove('is-boss-layout');
      d.allyCol.className = 'lane-col';
      d.enemyCol.classList.remove('is-hidden');
      clearNode(d.enemyCol);
      for (const e of eng.enemies) d.enemyCol.appendChild(this.buildUnitPlateNode(e));
    }

    clearNode(d.allyCol);
    for (const a of eng.allies) d.allyCol.appendChild(this.buildUnitPlateNode(a));

    if (eng.petSnap) {
      d.petBar.classList.remove('is-hidden');
      clearNode(d.petBar);
      d.petBar.append(
        el('span', { text: `ペット：${eng.petSnap.name}（${eng.petSnap.skill.name}）` }),
        el('span', { class: 'num text-accent', text: `支援 ${Math.min(100, Math.round(eng.petAtb))}%` })
      );
    } else {
      d.petBar.classList.add('is-hidden');
    }

    const recent = eng.logs.slice(-5);
    for (let i = 0; i < 5; i++) {
      const row = d.logRows[i];
      const entry = recent[i];
      if (!entry) {
        row.children[0].textContent = '';
        row.children[1].textContent = '';
        row.children[2].textContent = '';
        row.children[3].textContent = '';
      } else {
        row.children[0].textContent = `${entry.timeSec.toFixed(1)}s`;
        row.children[1].textContent = entry.actorName;
        row.children[1].className = `log-actor${entry.isEnemy ? ' is-enemy' : ''}`;
        row.children[2].textContent = entry.actionText;
        row.children[3].textContent = entry.valueText;
        row.children[3].className = `log-val num is-${entry.kind}`;
      }
    }

    this.syncLowerBattlePanel(d.panelHost, eng);
  }

  syncLowerBattlePanel(host, eng) {
    const sum = eng.getSummary();
    clearNode(host);
    if (this.lowerBattlePanel === 'dps') {
      const maxDmg = Math.max(1, ...sum.meters.map((m) => m.totalDmg));
      host.appendChild(el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', text: 'リアルタイムDPSメーター' }),
        el('span', { class: 'num text-accent', style: { fontSize: '11px' }, text: `総与ダメ ${fmtCompact(sum.totalTeamDmg)}` })
      ]));
      host.appendChild(el('div', { class: 'col-gap', style: { gap: '4px' } },
        sum.meters.map((m) => {
          const pct = Math.round((m.totalDmg / maxDmg) * 100);
          return el('div', { class: 'dps-row', style: { height: '28px', gridTemplateColumns: '68px 1fr 64px 50px' } }, [
            el('div', { class: 'dps-bg-bar', style: { width: `${pct}%`, background: `${ELEMENT_META[m.element].color}3a` } }),
            el('span', { style: { fontWeight: '700' }, text: m.name }),
            el('span', { class: 'num', style: { fontSize: '10px', color: '#c2b6a0' }, text: `${fmtCompact(m.dps)}/s` }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#f2e2bc', fontWeight: '700' }, text: fmtCompact(m.totalDmg) }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#dfc082' }, text: `${m.share}%` })
          ]);
        })
      ));
    } else if (this.lowerBattlePanel === 'detail') {
      host.appendChild(el('span', { class: 'slab-title', text: '技別与ダメ・耐久・回復・CC詳細' }));
      host.appendChild(el('div', { class: 'col-gap', style: { gap: '4px' } },
        sum.meters.map((m) =>
          el('div', { style: { background: '#13110f', border: '1px solid #2b2620', padding: '3px 6px', fontSize: '10px' } }, [
            el('div', { class: 'row-between' }, [
              el('strong', { style: { color: '#f2e2bc' }, text: m.name }),
              el('span', { class: 'num text-accent', text: `会心${m.critRate}% / CC ${m.ccCount}回` })
            ]),
            el('div', { class: 'row-between num text-muted' }, [
              el('span', { text: `技1:${fmtCompact(m.bySkill[1])} 技2:${fmtCompact(m.bySkill[2])} 技3:${fmtCompact(m.bySkill[3])} 追:${fmtCompact(m.bySkill.extra)}` }),
              el('span', { text: `被:${fmtCompact(m.takenDmg)} 癒:${fmtCompact(m.healing + m.shieldGiven)}` })
            ])
          ])
        )
      ));
    } else {
      host.appendChild(el('span', { class: 'slab-title', text: '戦闘ログ履歴（最新順）' }));
      const inner = el('div', { class: 'col-gap', style: { gap: '2px' } },
        [...eng.logs].reverse().slice(0, 60).map((entry) =>
          el('div', { class: 'log-row' }, [
            el('span', { class: 'log-time num', text: `${entry.timeSec.toFixed(1)}s` }),
            el('span', { class: `log-actor${entry.isEnemy ? ' is-enemy' : ''}`, text: entry.actorName }),
            el('span', { class: 'log-action', text: entry.actionText }),
            el('span', { class: `log-val num is-${entry.kind}`, text: entry.valueText })
          ])
        )
      );
      const sc = createScrollList('live_battle_log', inner);
      host.appendChild(sc.wrap);
    }
  }

  tick(dt) {
    if (!this.engine) return;
    if (this.isReplay && this.replayPaused) return;
    if (this.cutinTimer > 0) this.cutinTimer = Math.max(0, this.cutinTimer - dt);

    this.engine.step(dt);

    const evs = this.engine.consumeEvents();
    const isBossWave = this.engine.enemies.length === 1 && this.engine.enemies[0].isBoss;
    for (const ev of evs) {
      if (ev.type === 'hit') {
        sound.play('hit');
        this.app.fx.spawnHit(ev.element, false, String(ev.targetUid || '').startsWith('e_'), ev.amount || 0, isBossWave);
      } else if (ev.type === 'crit') {
        sound.play('crit');
        this.app.fx.spawnHit(ev.element, true, String(ev.targetUid || '').startsWith('e_'), ev.amount || 0, isBossWave);
      } else if (ev.type === 'heal') {
        sound.play('heal');
        this.app.fx.spawnHeal(ev.amount || 0);
      } else if (ev.type === 'buff') {
        sound.play('buff');
        this.app.fx.spawnBuff();
      } else if (ev.type === 'bossWave') {
        sound.play('boss');
        this.app.fx.spawnBossWave();
      } else if (ev.type === 'wave') {
        sound.play('wave');
      } else if (ev.type === 'cutin') {
        this.cutinData = ev;
        this.cutinTimer = 0.72;
      }
    }

    this.syncLiveBattleDom(false);
    if (this.engine.status !== 'running') this.onSingleRunFinished();
  }

  onSingleRunFinished() {
    const finishedEngine = this.engine;
    const summary = finishedEngine.getSummary();

    if (this.isReplay) {
      sound.play(summary.status === 'victory' ? 'win' : 'lose');
      this.syncLiveBattleDom(true);
      this.replayPaused = true;
      showToast(`リプレイ完了（${summary.status === 'victory' ? '勝利' : '敗北'} / ${summary.duration}s）`);
      return;
    }

    store.state.replays[this.activeMeta.mode] = finishedEngine.makeReplayRecord();
    if (this.totalWarQueue) {
      this.handleTotalWarPhaseEnd(finishedEngine, summary);
      return;
    }

    const rewardReport = summary.status === 'victory' ? this.applyVictoryRewards(this.activeMeta) : null;

    if (this.autoRepeatRunning) {
      this.autoRepeatCount += 1;
      const agg = this.autoRepeatSummary;
      if (summary.status === 'victory' && rewardReport) {
        agg.wins += 1;
        agg.gold += rewardReport.gold;
        agg.summonMat += rewardReport.summonMat;
        agg.veinMat += rewardReport.veinMat;
        agg.gateStone += rewardReport.gateStone;
        agg.raidMat += rewardReport.raidMat || 0;
        agg.rankUps += rewardReport.rankUps;
        if (rewardReport.equipDrop) {
          if (rewardReport.equipDrop.autoSold) {
            agg.autoSoldCount += 1;
            agg.autoSoldGold += rewardReport.equipDrop.gold;
          } else {
            agg.keptEquips.push(rewardReport.equipDrop);
          }
        }
      } else {
        agg.losses += 1;
      }

      if (this.autoRepeatStopRequested || this.autoRepeatCount >= this.autoRepeatMax) {
        sound.play('win');
        this.engine = null;
        this.autoRepeatRunning = false;
        this.autoRepeatStopRequested = false;
        store.inBattle = false;
        store.scheduleSave();
        this.app.updateTabLock();
        this.app.renderCurrentTab();
        this.openAutoRepeatResultOverlay(agg);
        return;
      }

      const nextCfg = this.getCurrentSelectionConfig();
      this.launchSingleRun(nextCfg, nextCfg.partyIds, nextCfg.petId, null);
      return;
    }

    sound.play(summary.status === 'victory' ? 'win' : 'lose');
    this.engine = null;
    store.inBattle = false;
    store.scheduleSave();
    this.app.updateTabLock();
    this.app.renderCurrentTab();
    this.openBattleResultOverlay(summary, rewardReport, this.activeMeta);
  }

  handleTotalWarPhaseEnd(eng, summary) {
    const q = this.totalWarQueue;
    q.totalDmg += summary.totalTeamDmg;
    q.bossHp = summary.totalBossRemaining;
    if (q.bossHp <= 0) {
      q.defeats += 1;
      q.bossHp = Math.round(q.bossMaxHp * (1 + q.defeats * 0.45));
    }

    if (q.teamIdx + 1 < q.teams.length) {
      q.teamIdx += 1;
      const nextTeam = q.teams[q.teamIdx];
      this.launchSingleRun(this.activeMeta, nextTeam.chars, nextTeam.pet, q.bossHp);
      return;
    }

    const score = Math.round(q.totalDmg + q.defeats * 15000);
    const st = store.state;
    const isBest = score > st.progress.totalWarBestScore;
    if (isBest) st.progress.totalWarBestScore = score;
    const baseSummon = 4 + Math.min(8, Math.floor(score / 15000));
    const baseGold = 250 + Math.min(2000, Math.floor(score / 40));
    st.resources.summonMat += baseSummon;
    st.resources.gold += baseGold;
    st.resources.veinMat += 4;
    const rankUps = store.addRankExp(90);
    const claimed = store.claimTotalWarRewards();

    sound.play('win');
    this.engine = null;
    this.totalWarQueue = null;
    store.inBattle = false;
    store.scheduleSave();
    this.app.updateTabLock();
    this.app.renderCurrentTab();

    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'center' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '16px' }, text: '総力戦 戦果集計' }),
          el('div', { class: 'slab-panel col-gap' }, [
            el('div', { class: 'row-between' }, [
              el('span', { text: '今回スコア' }),
              el('strong', { class: 'num text-accent', style: { fontSize: '16px' }, text: `${fmtNum(score)} 点${isBest ? '（新記録）' : ''}` })
            ]),
            el('div', { class: 'row-between text-muted num' }, [
              el('span', { text: `累計与ダメ ${fmtNum(q.totalDmg)}` }),
              el('span', { text: `討伐回数 ${q.defeats}回` })
            ]),
            el('div', { class: 'num', style: { fontSize: '11.5px', color: '#efe6d5' }, text: `基本報酬：召喚素材+${baseSummon} / 金貨+${baseGold} / 聖脈晶+4${rankUps ? ` / RANK+${rankUps}` : ''}` })
          ]),
          claimed.length > 0
            ? el('div', { class: 'slab-panel', style: { borderColor: '#dfc082' } }, [
                el('div', { class: 'slab-title', text: '達成したスコア報酬！' }),
                ...claimed.map((m) => el('div', { style: { fontSize: '11.5px', color: '#f2e2bc' }, text: `・${m.label}` }))
              ])
            : null
        ]));
      },
      (low, close) => {
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
          el('div', { class: 'slab-panel text-muted', text: '第2・第3部隊を増強すると累計スコアが大幅に伸び、限定キャラやペットが解放されます。' }),
          el('div', { class: 'grid-2' }, [
            el('button', { type: 'button', class: 'btn-ceremonial', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-primary', text: '再挑戦する', onclick: () => { sound.play('confirm'); close(); this.startBattle(false); } })
          ])
        ]));
      }
    );
  }

  applyVictoryRewards(meta) {
    const st = store.state;
    const rng = createRng(makeRandomSeed());
    const rep = { gold: 0, summonMat: 0, veinMat: 0, gateStone: 0, arenaMedal: 0, raidMat: 0, raidMatName: '', equipDrop: null, rewardChar: null, shardChar: null, rankUps: 0 };

    if (meta.mode === 'normal') {
      const s = meta.stage;
      if (!st.progress.clearedNormal.includes(s.id)) st.progress.clearedNormal.push(s.id);
      rep.gold = s.gold;
      rep.summonMat = s.summonDrop;
      rep.veinMat = s.veinMat;
      rep.gateStone = s.gateStone;
      rep.rankUps = store.addRankExp(s.rankExp);
      if (s.isBoss || rng() < 0.72) {
        const setTemplates = EQUIPMENT_TEMPLATES.filter((t) => t.setId === s.dropSetId);
        const picked = setTemplates[Math.floor(rng() * setTemplates.length)];
        const qual = rollEquipmentQuality(rng, s.isBoss ? 0.25 + s.chapter * 0.04 : s.chapter * 0.03);
        rep.equipDrop = store.grantEquipment(picked.id, qual, true);
      }
      if (s.isBoss || rng() < 0.30) {
        const valid = st.party.filter(Boolean);
        if (valid.length) {
          const cid = valid[Math.floor(rng() * valid.length)];
          st.shards[cid] = (st.shards[cid] || 0) + (s.isBoss ? 2 : 1);
          rep.shardChar = { name: CHARACTER_MAP[cid].name, count: s.isBoss ? 2 : 1 };
        }
      }
    } else if (meta.mode === 'tower') {
      const s = meta.stage;
      const prev = st.progress.towerCleared[s.towerId] || 0;
      const firstClear = s.floor > prev;
      if (firstClear) {
        st.progress.towerCleared[s.towerId] = s.floor;
        if (s.floor < 100) this.selectedTowerFloor = s.floor + 1;
      }
      rep.gold = firstClear ? s.gold : Math.round(s.gold * 0.45);
      rep.summonMat = firstClear ? s.summonDrop : 1;
      rep.veinMat = firstClear ? s.veinMat : 1;
      rep.gateStone = firstClear ? s.gateStone : (s.isBoss ? 2 : 0);
      rep.rankUps = store.addRankExp(firstClear ? s.rankExp : Math.round(s.rankExp * 0.4));
      if (s.rewardCharId && firstClear) {
        store.grantCharacter(s.rewardCharId);
        rep.rewardChar = CHARACTER_MAP[s.rewardCharId];
      }
    } else if (meta.mode === 'raid') {
      const s = meta.stage;
      const raid = RAIDS.find((r) => r.id === s.raidId);
      if (s.raidLv >= (st.progress.raidMaxLv[s.raidId] || 1) && s.raidLv < 10) {
        st.progress.raidMaxLv[s.raidId] = s.raidLv + 1;
      }
      const matAmt = s.raidMatMin + Math.floor(rng() * (s.raidMatMax - s.raidMatMin + 1));
      st.resources.raidMats[s.raidId] = (st.resources.raidMats[s.raidId] || 0) + matAmt;
      rep.raidMat = matAmt;
      rep.raidMatName = raid.matName;
      rep.gold = s.gold;
      rep.summonMat = s.summonDrop;
      rep.veinMat = s.veinMat;
      rep.gateStone = s.gateStone;
      rep.rankUps = store.addRankExp(s.rankExp);
    } else if (meta.mode === 'arena') {
      const opp = meta.opp;
      rep.arenaMedal = opp.medalReward;
      rep.gold = opp.goldReward;
      rep.summonMat = opp.summonDrop;
      rep.veinMat = 2;
      rep.rankUps = store.addRankExp(65);
      st.resources.arenaMedal += rep.arenaMedal;
      st.arenaOpponents = generateArenaOpponents(st);
    } else if (meta.mode === 'training') {
      const tr = meta.stage;
      if (!st.progress.clearedTraining.includes(tr.id)) st.progress.clearedTraining.push(tr.id);
      rep.gold = tr.gold;
      rep.summonMat = tr.summonDrop;
      rep.veinMat = tr.veinMat;
      rep.gateStone = tr.gateStone;
      rep.rankUps = store.addRankExp(85);
    }

    st.resources.gold += rep.gold;
    st.resources.summonMat += rep.summonMat;
    st.resources.veinMat += rep.veinMat;
    st.resources.gateStone += rep.gateStone;
    return rep;
  }

  openBattleResultOverlay(summary, rep, meta) {
    const win = summary.status === 'victory';
    openSplitOverlay(
      (up) => {
        const box = el('div', { class: 'col-gap', style: { height: '100%', gap: '4px' } });
        box.appendChild(el('div', { class: 'row-between' }, [
          el('span', { class: 'slab-title', style: { fontSize: '16px', color: win ? '#f2e2bc' : '#e06154' }, text: win ? '勝利' : '敗北' }),
          el('span', { class: 'num text-muted', text: `${meta.title} / ${summary.duration}s` })
        ]));

        if (win && rep) {
          const lines = [`金貨 +${fmtNum(rep.gold)} / 召喚素材 +${rep.summonMat} / 聖脈晶 +${rep.veinMat}${rep.gateStone ? ` / 鍵石 +${rep.gateStone}` : ''}`];
          if (rep.raidMat) lines.push(`${rep.raidMatName} +${rep.raidMat}`);
          if (rep.arenaMedal) lines.push(`闘技場メダル +${rep.arenaMedal}`);
          if (rep.shardChar) lines.push(`${rep.shardChar.name}の欠片 +${rep.shardChar.count}`);
          if (rep.equipDrop) {
            const q = QUALITIES[rep.equipDrop.inst.quality];
            lines.push(rep.equipDrop.autoSold
              ? `装備：${rep.equipDrop.tmpl.name}[${q.label}] → 自動売却(+${rep.equipDrop.gold}金貨)`
              : `装備獲得：${rep.equipDrop.tmpl.name}[${q.label}]`);
          }
          if (rep.rewardChar) lines.push(`制覇報酬キャラ【${rep.rewardChar.name}(${rep.rewardChar.rarity})】加入！`);
          if (rep.rankUps) lines.push(`プレイヤーRANK上昇（現在 RANK ${store.state.rank}）！`);
          box.appendChild(el('div', { class: 'slab-panel col-gap', style: { gap: '2px' } },
            lines.map((l) => el('div', { class: 'num', style: { fontSize: '11px', color: '#efe6d5' }, text: l }))
          ));
        }

        const maxD = Math.max(1, ...summary.meters.map((m) => m.totalDmg));
        box.appendChild(el('div', { class: 'col-gap', style: { gap: '2px', flex: '1 1 auto' } },
          summary.meters.map((m) =>
            el('div', { class: 'dps-row', style: { height: '21px', gridTemplateColumns: '64px 1fr 56px 40px' } }, [
              el('div', { class: 'dps-bg-bar', style: { width: `${Math.round((m.totalDmg / maxD) * 100)}%`, background: `${ELEMENT_META[m.element].color}36` } }),
              el('span', { style: { fontWeight: '700' }, text: m.name }),
              el('span', { class: 'num text-muted', text: `${fmtCompact(m.dps)}/s` }),
              el('span', { class: 'num', style: { textAlign: 'right', color: '#f2e2bc' }, text: fmtCompact(m.totalDmg) }),
              el('span', { class: 'num', style: { textAlign: 'right', color: '#dfc082' }, text: `${m.share}%` })
            ])
          )
        ));
        up.appendChild(box);
      },
      (low, close) => {
        const rec = store.state.replays[meta.mode];
        const mvp = [...summary.meters].sort((a, b) => b.totalDmg - a.totalDmg)[0];

        // Compute direct "Next Stage" shortcut for Normal / Raid / Tower victory!
        let nextStageAction = null;
        if (win && meta.mode === 'normal') {
          const idx = ALL_NORMAL_STAGES.findIndex((s) => s.id === meta.stage.id);
          if (idx >= 0 && idx + 1 < ALL_NORMAL_STAGES.length) {
            const nxt = ALL_NORMAL_STAGES[idx + 1];
            nextStageAction = {
              label: `次へ進む（${nxt.code}）`,
              run: () => {
                this.selectedChapter = nxt.chapter;
                this.selectedNormalId = nxt.id;
                close();
                this.startBattle(false);
              }
            };
          }
        } else if (win && meta.mode === 'raid' && meta.stage.raidLv < 10) {
          const nextLv = meta.stage.raidLv + 1;
          nextStageAction = {
            label: `LV${nextLv}へ挑む`,
            run: () => {
              this.selectedRaidLv = nextLv;
              close();
              this.startBattle(false);
            }
          };
        } else if (win && meta.mode === 'tower' && this.selectedTowerFloor <= 100) {
          nextStageAction = {
            label: `次の階へ（${this.selectedTowerFloor}F）`,
            run: () => { close(); this.startBattle(false); }
          };
        }

        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
          el('div', { class: 'slab-panel col-gap', style: { gap: '4px' } }, [
            el('span', { class: 'slab-title', text: '戦果分析' }),
            mvp ? el('div', { class: 'num', style: { fontSize: '11.5px', color: '#f2e2bc' }, text: `最多与ダメ：${mvp.name}（${fmtCompact(mvp.totalDmg)} / ${mvp.share}% / 会心${mvp.critRate}%）` }) : null,
            el('div', { class: 'text-muted', text: win ? 'ワンタップで次の戦場・育成・召喚へ即移動できます。' : '育成や装備・戦術方針を見直して再挑戦しましょう。' })
          ]),
          el('div', { class: 'col-gap', style: { gap: '5px' } }, [
            el('div', { class: 'grid-2' }, [
              rec
                ? el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: 'リプレイ再生', onclick: () => { sound.play('tap'); close(); this.startReplay(rec); } })
                : el('button', { type: 'button', class: 'btn-ceremonial btn-sm', disabled: true, text: 'リプレイ' }),
              el('button', {
                type: 'button', class: 'btn-ceremonial btn-sm btn-brass', text: '編成・育成へ',
                onclick: () => { sound.play('tab'); close(); this.app.switchTab('roster'); }
              })
            ]),
            nextStageAction
              ? el('button', {
                  type: 'button', class: 'btn-ceremonial btn-primary', text: nextStageAction.label,
                  onclick: () => { sound.play('confirm'); nextStageAction.run(); }
                })
              : null,
            el('div', { class: 'grid-2' }, [
              el('button', { type: 'button', class: 'btn-ceremonial', text: '戻る', onclick: () => { sound.play('tap'); close(); } }),
              el('button', {
                type: 'button', class: `btn-ceremonial${nextStageAction ? '' : ' btn-primary'}`,
                text: 'もう一度出撃',
                onclick: () => { sound.play('confirm'); close(); this.startBattle(false); }
              })
            ])
          ])
        ]));
      }
    );
  }

  openAutoRepeatResultOverlay(agg) {
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'center' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '16px' }, text: '自動周回 累計リザルト' }),
          el('div', { class: 'slab-panel col-gap', style: { gap: '4px' } }, [
            el('div', { class: 'row-between num' }, [
              el('span', { text: '戦績' }),
              el('strong', { style: { color: '#f2e2bc' }, text: `${agg.wins}勝 ${agg.losses}敗（計${agg.wins + agg.losses}周）` })
            ]),
            el('div', { class: 'num', style: { fontSize: '11.5px' }, text: `金貨 +${fmtNum(agg.gold)} / 召喚素材 +${agg.summonMat} / 聖脈晶 +${agg.veinMat} / 鍵石 +${agg.gateStone}` }),
            agg.raidMat > 0 ? el('div', { class: 'num text-accent', text: `レイド素材 +${agg.raidMat}` }) : null,
            el('div', { class: 'num', style: { fontSize: '11px', color: '#c2b6a0' }, text: `保管装備：${agg.keptEquips.length}個 / 自動売却：${agg.autoSoldCount}個（+${fmtNum(agg.autoSoldGold)}金貨）` }),
            agg.rankUps > 0 ? el('div', { class: 'num text-accent', text: `RANK上昇 +${agg.rankUps}（現在 RANK ${store.state.rank}）` }) : null
          ])
        ]));
      },
      (low, close) => {
        const list = el('div', { class: 'entity-list' },
          agg.keptEquips.length > 0
            ? agg.keptEquips.map((d) => {
                const q = QUALITIES[d.inst.quality];
                return el('div', { class: 'entity-row', style: { minHeight: '34px', padding: '3px 7px' } }, [
                  el('span', { class: `tag-pill tag-qual-${q.id}`, text: q.label }),
                  el('span', { class: 'entity-name', text: d.tmpl.name })
                ]);
              })
            : [el('div', { class: 'empty-state', text: '保管された新規装備はありません' })]
        );
        const sc = createScrollList('auto_result_equips', list);
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          sc.wrap,
          el('div', { class: 'grid-2' }, [
            el('button', { type: 'button', class: 'btn-ceremonial', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-primary', text: 'もう一度自動周回', onclick: () => { sound.play('confirm'); close(); this.startBattle(true); } })
          ])
        ]));
      }
    );
  }
}
