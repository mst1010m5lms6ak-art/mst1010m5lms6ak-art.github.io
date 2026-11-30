// Battle Tab View (v3 Overhaul:
// - Damage Forecast strictly scoped to Total War; all other 5 modes display rich Stage & Enemy Details
// - 60fps Persistent-DOM + GPU scaleX Live Battle Sync (Zero jitter, zero DOM thrashing)
// - Live Action Order Bar + Single-Actor Queue sync (Zero simultaneous attacks)
// - Strictly Fixed-Height 4-Row Combat Lanes + Single-Line Priority Buff Strip (3 + "+N") + Lower "状態一覧" Inspector)

import {
  ELEMENT_META,
  RACE_META,
  ROLE_META,
  STATUS_META,
  QUALITIES,
  SCOPE_META,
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
  good: '#60c095',
  mid: '#e2c484',
  warn: '#edb95e',
  danger: '#e36559'
};

const ADVANTAGE_HINT = {
  fire: '水属性が有利(+25%)',
  water: '風属性が有利(+25%)',
  wind: '炎属性が有利(+25%)',
  light: '闇属性が相互弱点(+25%)',
  dark: '光属性が相互弱点(+25%)',
  none: '全属性等倍（編成火力重視）'
};

const STATUS_KIND_PRIORITY = { cc: 0, debuff: 1, buff: 2 };

function sortStatusesForDisplay(statuses) {
  if (!statuses || statuses.length <= 1) return statuses || [];
  return [...statuses].sort((a, b) => {
    const ma = STATUS_META[a.id];
    const mb = STATUS_META[b.id];
    const pa = ma ? (STATUS_KIND_PRIORITY[ma.kind] ?? 3) : 3;
    const pb = mb ? (STATUS_KIND_PRIORITY[mb.kind] ?? 3) : 3;
    return pa - pb || a.turns - b.turns;
  });
}

function summarizeStageThreats(wavesSnap) {
  const tags = [];
  const seen = new Set();
  const elemCounts = {};
  for (const w of wavesSnap || []) {
    for (const e of w) {
      elemCounts[e.element] = (elemCounts[e.element] || 0) + (e.isBoss ? 3 : 1);
      for (const sk of e.skills || []) {
        if (sk.scope === 'all' && !seen.has('all')) { seen.add('all'); tags.push('全体技'); }
        if (sk.kind === 'heal' && !seen.has('heal')) { seen.add('heal'); tags.push('敵回復'); }
        if (sk.kind === 'shield' && !seen.has('shield')) { seen.add('shield'); tags.push('敵防壁'); }
        if (sk.status && STATUS_META[sk.status] && !seen.has(sk.status)) {
          seen.add(sk.status);
          tags.push(STATUS_META[sk.status].label);
        }
      }
    }
  }
  const topElem = Object.entries(elemCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'none';
  return {
    topElem,
    advantageText: ADVANTAGE_HINT[topElem] || ADVANTAGE_HINT.none,
    threats: tags.slice(0, 6)
  };
}

function describeEnemySkillShort(sk) {
  const sc = SCOPE_META[sk.scope]?.label || '単体';
  const stLabel = sk.status && STATUS_META[sk.status] ? `・${STATUS_META[sk.status].label}` : '';
  const selfLabel = sk.selfStatus && STATUS_META[sk.selfStatus] ? `・自${STATUS_META[sk.selfStatus].label}` : '';
  const pct = sk.mult > 0 ? `${Math.round(sk.mult * 100)}%` : '補助';
  return `${sk.name}(${sc}/${pct}${stLabel}${selfLabel})`;
}

function collectUniqueStageEnemies(wavesSnap, limit = 3) {
  const list = [];
  const seen = new Set();
  for (const w of wavesSnap || []) {
    for (const e of w) {
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      list.push(e);
    }
  }
  // Boss first, then higher-tier enemies
  list.sort((a, b) => (b.isBoss ? 1 : 0) - (a.isBoss ? 1 : 0));
  return list.slice(0, limit);
}

function triggerPulse(node, cls) {
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}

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
    this.lowerBattlePanel = 'dps'; // 'dps' | 'status' | 'detail' | 'log'
    this.totalWarQueue = null;

    this.cutinTimer = 0;
    this.cutinData = null;

    this.forecastCacheKey = '';
    this.forecastCache = null;
    this.liveDom = null;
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

  // Damage Forecast strictly for Total War mode
  getTotalWarForecast(cfg) {
    const doc = store.state.doctrine || 'balanced';
    const key = `tw|${cfg.title}|${doc}|${cfg.partyIds.join(',')}|${cfg.petId}|${store.state.rank}|${computePartyPower(store.state, cfg.partyIds, cfg.petId)}`;
    if (this.forecastCacheKey === key && this.forecastCache) return this.forecastCache;
    this.forecastCacheKey = key;
    this.forecastCache = computeBattleForecast(
      store.state,
      cfg.partyIds,
      cfg.petId,
      cfg.wavesSnap,
      cfg.enemyPetId,
      'totalWar'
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

  // ==================== UPPER HALF: STAGE DETAIL (5 MODES) / DAMAGE FORECAST (TOTAL WAR ONLY) ====================
  renderPreBattleUpper(host, cfg) {
    clearNode(host);
    const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', gap: '4px' } });

    const waveCount = cfg.wavesSnap.length;
    const hasBoss = cfg.wavesSnap.some((w) => w.some((e) => e.isBoss));
    wrap.appendChild(el('div', { class: 'row-between' }, [
      el('div', { class: 'row-gap', style: { minWidth: '0' } }, [
        el('span', { class: 'slab-title', text: cfg.title }),
        hasBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : null
      ]),
      el('span', { class: `wave-pill num${hasBoss ? ' is-boss-wave' : ''}`, text: `全${waveCount}WAVE` })
    ]));

    if (cfg.mode === 'totalWar') {
      this.renderTotalWarForecastUpper(wrap, cfg);
    } else {
      this.renderStageDetailUpper(wrap, cfg);
    }

    host.appendChild(wrap);
  }

  renderTotalWarForecastUpper(wrap, cfg) {
    const boss = cfg.wavesSnap[0][0];
    const fc = this.getTotalWarForecast(cfg);
    const syns = evaluateSynergies(cfg.partyIds);
    const docObj = TACTICAL_DOCTRINES.find((d) => d.id === (store.state.doctrine || 'balanced')) || TACTICAL_DOCTRINES[0];

    wrap.appendChild(el('div', { class: 'slab-panel', style: { padding: '4px 6px' } }, [
      el('div', { class: 'row-between' }, [
        el('div', { class: 'row-gap' }, [
          makeElementGlyph(boss.element, 12),
          el('span', { style: { fontSize: '11px', fontWeight: '700', color: '#ffd6ce' }, text: `${boss.name}（${RACE_META[boss.race].label}・制限45s/部隊）` })
        ]),
        el('span', { class: 'tag-pill tag-rar-UR num', text: `HP ${fmtCompact(boss.stats.hp)}` })
      ])
    ]));

    const fcBox = el('div', { class: 'forecast-box', style: { flex: '1 1 auto', minHeight: '0', justifyContent: 'space-between' } });
    fcBox.appendChild(el('div', { class: 'row-between' }, [
      el('span', { style: { fontSize: '11px', fontWeight: '700', color: '#e2c484' }, text: `総力戦ダメージ予測［${docObj.label}］` }),
      el('span', { class: 'num', style: { fontSize: '10px', color: '#c0b9ab' }, text: `第1部隊シナジー ${syns.length}件` })
    ]));

    if (fc) {
      fcBox.appendChild(el('div', { class: 'forecast-summary' }, [
        el('div', { class: 'forecast-kpi' }, [
          el('span', { class: 'forecast-kpi-label', text: '予測評価' }),
          el('span', { class: 'forecast-kpi-val', style: { color: VERDICT_COLORS[fc.verdictTone] }, text: fc.verdict })
        ]),
        el('div', { class: 'forecast-kpi' }, [
          el('span', { class: 'forecast-kpi-label', text: '相性 / 想定時間' }),
          el('span', { class: 'forecast-kpi-val num', text: `${fc.elemLabel} / ${fc.estDuration}s` })
        ]),
        el('div', { class: 'forecast-kpi' }, [
          el('span', { class: 'forecast-kpi-label', text: '第1部隊予想与ダメ' }),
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
            el('span', { style: { fontSize: '9.5px', color: '#c0b9ab' }, text: `被${fmtCompact(u.estTaken)}` }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#f3e4c0' }, text: `与${fmtCompact(u.estDmg)}` }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#60c095' }, text: u.estSupport > 0 ? `癒${fmtCompact(u.estSupport)}` : '' })
          ]);
        })
      ));
      fcBox.appendChild(el('div', { style: { fontSize: '9.5px', color: '#8a867d', borderTop: '1px solid #2b303c', paddingTop: '2px' }, text: `方針効果：${docObj.desc}` }));
    } else {
      fcBox.appendChild(el('div', { class: 'empty-state', text: '総力戦の部隊を1体以上編成するとダメージ予測が表示されます' }));
    }

    wrap.appendChild(fcBox);
  }

  buildWaveLinesNode(wavesSnap) {
    return el('div', { class: 'col-gap', style: { gap: '2.5px' } },
      wavesSnap.map((wave, idx) => {
        const isBoss = wave.length === 1 && wave[0].isBoss;
        // Group duplicate enemy names within the same wave (e.g. 灰狼×2) for clean legibility
        const grouped = [];
        for (const e of wave) {
          const prev = grouped.find((g) => g.enemy.id === e.id && g.enemy.isBoss === e.isBoss);
          if (prev) prev.count += 1;
          else grouped.push({ enemy: e, count: 1 });
        }
        return el('div', { class: 'stage-wave-line' }, [
          el('span', { class: `stage-wave-tag num${isBoss ? ' is-boss' : ''}`, text: isBoss ? `W${idx + 1} 首領` : `W${idx + 1}` }),
          ...grouped.map((g) =>
            el('span', { class: `stage-enemy-mini${g.enemy.isBoss ? ' is-boss' : ''}` }, [
              makeElementGlyph(g.enemy.element, 10),
              el('span', { text: `${g.enemy.name}${g.count > 1 ? `×${g.count}` : ''}` }),
              g.enemy.isBoss ? el('span', { class: 'num', style: { color: '#e2c484', fontSize: '9px' }, text: `HP${fmtCompact(g.enemy.stats.hp)}` }) : null
            ])
          )
        ]);
      })
    );
  }

  buildEnemyDetailRowsNode(wavesSnap, limit = 3) {
    const uniq = collectUniqueStageEnemies(wavesSnap, limit);
    return el('div', { class: 'col-gap', style: { gap: '2.5px' } },
      uniq.map((e) => {
        // Show signature skill (skill 2, or both skills for Boss) cleanly wrapped as non-breaking pills
        const shownSkills = e.isBoss ? e.skills.slice(0, 2) : [e.skills[1] || e.skills[0]].filter(Boolean);
        return el('div', { class: `stage-enemy-detail-row${e.isBoss ? ' is-boss' : ''}` }, [
          el('div', { class: 'row-gap nowrap', style: { gap: '3px' } }, [
            makeElementGlyph(e.element, 10),
            el('strong', { style: { color: e.isBoss ? '#ffd6ce' : '#eee8dc' }, text: e.name }),
            el('span', { style: { color: '#8a867d', fontSize: '9px' }, text: `${RACE_META[e.race].label}/${ROLE_META[e.role].short}` })
          ]),
          el('div', { class: 'stage-skill-wrap' },
            shownSkills.map((sk) =>
              el('span', { class: `stage-skill-pill${e.isBoss ? ' is-boss' : ''}`, text: describeEnemySkillShort(sk) })
            )
          )
        ]);
      })
    );
  }

  renderStageDetailUpper(wrap, cfg) {
    const st = store.state;
    const body = el('div', { class: 'stage-detail-body' });
    const threatInfo = summarizeStageThreats(cfg.wavesSnap);
    const bossUnit = cfg.wavesSnap.flat().find((e) => e.isBoss) || null;

    if (cfg.mode === 'normal') {
      const s = cfg.stage;
      const setDef = EQUIP_SETS[s.dropSetId];
      const cleared = st.progress.clearedNormal.includes(s.id);

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `${s.chapterName} ／ WAVE構成` }),
          el('span', { style: { color: cleared ? '#60c095' : '#e2c484' }, text: cleared ? '踏破済' : '未踏破' })
        ]),
        this.buildWaveLinesNode(cfg.wavesSnap)
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card', style: { flex: '1 1 auto', gap: '4px' } }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: '出現敵の主要技・警戒要素' }),
          el('span', { style: { color: '#60c095' }, text: threatInfo.advantageText })
        ]),
        this.buildEnemyDetailRowsNode(cfg.wavesSnap, bossUnit ? 3 : 4),
        el('div', { class: 'stage-note-text', style: { marginTop: 'auto', borderTop: '1px solid #2b303c', paddingTop: '2px' }, text: threatInfo.threats.length ? `警戒効果：${threatInfo.threats.join('・')}` : '警戒効果：標準物理・属性攻撃' })
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `獲得装備【${setDef.name}セット】＆確定報酬` }),
          el('span', { class: 'num', style: { color: '#e2c484' }, text: `敵倍率 ×${s.scale.toFixed(2)}` })
        ]),
        el('div', { class: 'stage-note-text', style: { color: '#eee8dc' }, text: `2揃：${setDef.bonus2Desc} ／ 3揃：${setDef.bonus3Desc}` }),
        el('div', { class: 'stage-note-text num', style: { color: '#e2c484' }, text: `確定：召喚+${s.summonDrop} ・ 金貨${s.gold} ・ 聖脈晶+${s.veinMat}${s.gateStone ? ` ・ 鍵石+${s.gateStone}` : ''}（装備${s.isBoss ? '確定' : '72%'} / 欠片${s.isBoss ? '確定+2' : '30%+1'}）` })
      ]));
    } else if (cfg.mode === 'tower') {
      const s = cfg.stage;
      const tower = TOWERS.find((t) => t.id === s.towerId);
      const cleared = st.progress.towerCleared[s.towerId] || 0;
      const isFirst = s.floor > cleared;
      const rewardChar = CHARACTER_MAP[tower.rewardCharId];

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `階層構成（${s.floor === 100 ? '塔主決戦' : s.isBoss ? '10F区切り首領階' : '通常階'}）` }),
          el('span', { class: 'num', style: { color: '#e2c484' }, text: `敵倍率 ×${s.scale.toFixed(2)}` })
        ]),
        this.buildWaveLinesNode(cfg.wavesSnap)
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card', style: { flex: '1 1 auto', gap: '4px' } }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: '出現敵の主要技・攻略指針' }),
          el('span', { style: { color: '#60c095' }, text: threatInfo.advantageText })
        ]),
        this.buildEnemyDetailRowsNode(cfg.wavesSnap, bossUnit ? 3 : 4),
        el('div', { class: 'stage-note-text', style: { marginTop: 'auto', borderTop: '1px solid #2b303c', paddingTop: '2px' }, text: tower.themeDesc })
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: isFirst ? '初回突破報酬' : '再挑戦報酬（突破済）' }),
          el('span', { style: { color: '#adc4de' }, text: `100F報酬：${rewardChar.name}(${rewardChar.rarity})` })
        ]),
        el('div', { class: 'stage-note-text num', style: { color: '#e2c484' }, text: isFirst
          ? `召喚+${s.summonDrop} ・ 金貨${fmtNum(s.gold)} ・ 聖脈晶+${s.veinMat} ・ 鍵石+${s.gateStone}${s.floor === 100 ? ` ・ 【${rewardChar.name}】加入` : ''}`
          : `召喚+1 ・ 金貨${fmtNum(Math.round(s.gold * 0.45))} ・ 聖脈晶+1${s.isBoss ? ' ・ 鍵石+2' : ''}`
        })
      ]));
    } else if (cfg.mode === 'raid') {
      const s = cfg.stage;
      const raid = RAIDS.find((r) => r.id === s.raidId);
      const setDef = EQUIP_SETS[raid.setId];

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `前哨3波＋最終首領決戦` }),
          el('span', { class: 'num', style: { color: '#e2c484' }, text: `LV${s.raidLv} / 倍率 ×${s.scale.toFixed(2)}` })
        ]),
        this.buildWaveLinesNode(cfg.wavesSnap)
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card', style: { flex: '1 1 auto', gap: '4px' } }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: '首領能力・使用技詳細' }),
          el('span', { style: { color: '#60c095' }, text: threatInfo.advantageText })
        ]),
        bossUnit
          ? el('div', { class: 'stage-note-text num', style: { color: '#adc4de' }, text: `${bossUnit.name}（${RACE_META[bossUnit.race].label}/${ROLE_META[bossUnit.role].label}）：HP ${fmtNum(bossUnit.stats.hp)} / 攻 ${fmtNum(bossUnit.stats.atk)} / 防 ${fmtNum(bossUnit.stats.def)} / 速 ${bossUnit.stats.spd}` })
          : null,
        this.buildEnemyDetailRowsNode(cfg.wavesSnap, 3)
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `討伐素材＆鍛造【${setDef.name}セット】` }),
          el('span', { class: 'num', style: { color: '#e2c484' }, text: `${raid.matName} ${s.raidMatMin}〜${s.raidMatMax}個` })
        ]),
        el('div', { class: 'stage-note-text num', style: { color: '#e2c484' }, text: `確定：召喚+${s.summonDrop} ・ 金貨${fmtNum(s.gold)} ・ 聖脈晶+${s.veinMat} ・ 鍵石+${s.gateStone}` }),
        el('div', { class: 'stage-note-text', text: `2揃：${setDef.bonus2Desc} ／ 3揃：${setDef.bonus3Desc}` })
      ]));
    } else if (cfg.mode === 'arena') {
      const opp = cfg.opp;
      const pet = opp.petId ? PET_MAP[opp.petId] : null;
      const setDef = EQUIP_SETS[opp.equipSetId];
      const myPw = computePartyPower(st, st.party, st.partyPet);
      const diff = myPw - opp.power;
      const mySyns = evaluateSynergies(st.party);

      body.appendChild(el('div', { class: 'stage-detail-card', style: { flex: '1 1 auto', justifyContent: 'space-between' } }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `対戦相手編成（${opp.tierName}）` }),
          el('span', { class: 'num', style: { color: diff >= 0 ? '#60c095' : '#e36559' }, text: `相手戦力 ${fmtNum(opp.power)}（差 ${diff >= 0 ? '+' : ''}${fmtNum(diff)}）` })
        ]),
        el('div', { class: 'grid-2', style: { gap: '3px' } },
          opp.chars.map((cid) => {
            const c = CHARACTER_MAP[cid];
            return el('div', { style: { display: 'flex', alignItems: 'center', gap: '3px', background: '#111419', border: '1px solid #2b303c', padding: '3px 5px', fontSize: '10px' } }, [
              makeElementGlyph(c.element, 11),
              el('span', { class: `tag-rar-${c.rarity}`, style: { fontSize: '9px', fontWeight: '800' }, text: c.rarity }),
              el('span', { style: { fontWeight: '700', color: '#eee8dc' }, text: c.name }),
              el('span', { style: { marginLeft: 'auto', color: '#8a867d', fontSize: '9px' }, text: `${RACE_META[c.race].label}/${ROLE_META[c.role].short}` })
            ]);
          })
        ),
        el('div', { class: 'stage-note-text', style: { borderTop: '1px solid #2b303c', paddingTop: '3px' }, text: `同行ペット：${pet ? `${pet.name}（${pet.auraDesc}）` : 'なし'}` }),
        el('div', { class: 'stage-note-text', text: `統一装備：${setDef.name}セット（${setDef.bonus2Desc} ／ ${setDef.bonus3Desc}）` }),
        el('div', { class: 'stage-note-text', text: `相手シナジー：${opp.synergies.length ? opp.synergies.map((s) => `【${s.name}】`).join('') : 'なし'}（自部隊 ${mySyns.length}件）` })
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: '勝利報酬・闘技場規則' }),
          el('span', { class: 'num', style: { color: '#e2c484' }, text: `メダル+${opp.medalReward} ・ 召喚+${opp.summonDrop} ・ 金貨+${opp.goldReward}` })
        ]),
        el('div', { class: 'stage-note-text', text: '登録戦力に応じた3隊から選択。勝利後は相手候補が自動更新され、メダルは召喚タブの交換所で使用できます。' })
      ]));
    } else {
      // Special Training Ground
      const tr = cfg.stage;
      const chk = checkTrainingRule(tr, st.party);
      const cleared = st.progress.clearedTraining.includes(tr.id);

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `試練規則・WAVE構成` }),
          el('span', { style: { color: chk.ok ? '#60c095' : '#e36559' }, text: chk.ok ? '編成条件 達成' : '編成条件 未達' })
        ]),
        el('div', { style: { background: chk.ok ? 'rgba(60,152,112,0.14)' : 'rgba(188,69,59,0.16)', border: `1px solid ${chk.ok ? '#3c9870' : '#bc453b'}`, padding: '2px 6px', fontSize: '10px', fontWeight: '700', color: chk.ok ? '#9ce6c1' : '#f4aea6' }, text: `条件：${tr.desc}${chk.ok ? '' : `（${chk.reason}）`}` }),
        this.buildWaveLinesNode(cfg.wavesSnap)
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card', style: { flex: '1 1 auto', gap: '4px' } }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: '出現敵の主要技・対策' }),
          el('span', { style: { color: '#60c095' }, text: threatInfo.advantageText })
        ]),
        this.buildEnemyDetailRowsNode(cfg.wavesSnap, bossUnit ? 3 : 3)
      ]));

      body.appendChild(el('div', { class: 'stage-detail-card' }, [
        el('div', { class: 'stage-detail-head' }, [
          el('span', { text: `試練突破報酬（${cleared ? '突破済・再挑戦可' : '未突破'}）` }),
          el('span', { class: 'num', style: { color: '#e2c484' }, text: `敵倍率 ×${tr.scale.toFixed(2)}` })
        ]),
        el('div', { class: 'stage-note-text num', style: { color: '#e2c484' }, text: `召喚+${tr.summonDrop} ・ 金貨${tr.gold} ・ 聖脈晶+${tr.veinMat} ・ 鍵石+${tr.gateStone}（育成素材効率が高い特訓領域）` })
      ]));
    }

    wrap.appendChild(body);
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
              cleared ? el('span', { class: 'tag-pill tag-rar-R', text: '踏破済' }) : null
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
      el('div', { class: 'row-between', style: { background: '#111419', padding: '5px 7px', border: '1px solid #2b303c' } }, [
        el('div', { class: 'row-gap' }, [
          makeCrestSigil(rewardChar, false),
          el('div', { class: 'col-gap', style: { gap: '1px' } }, [
            el('span', { style: { fontSize: '11px', fontWeight: '700', color: '#f3e4c0' }, text: `100F制覇報酬：${rewardChar.name}(${rewardChar.rarity})` }),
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
      el('div', { style: { background: '#111419', border: '1px solid #2b303c', padding: '4px 6px', fontSize: '10px', color: '#c0b9ab' } }, [
        el('div', { style: { color: '#e2c484', fontWeight: '700' }, text: `制作可能【${setDef.name}セット】2揃:${setDef.bonus2Desc}` }),
        el('div', { text: `3揃:${setDef.bonus3Desc}（召喚タブの工房で制作）` })
      ])
    ]));

    this.appendLaunchFooter(root, cfg, true);
  }

  buildArenaControls(root, cfg) {
    const st = store.state;
    const regPower = computePartyPower(st, st.arenaRegParty, st.arenaRegPet);
    root.appendChild(el('div', { class: 'row-between', style: { flex: '0 0 auto' } }, [
      el('span', { class: 'num', style: { fontSize: '11px', color: '#e2c484' }, text: `登録戦力 ${fmtNum(regPower)} ／ メダル ${fmtNum(st.resources.arenaMedal)}` }),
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
              el('span', { class: 'num', style: { fontSize: '11px', color: '#e2c484' }, text: `戦力 ${fmtNum(opp.power)}` })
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
            el('div', { style: { fontSize: '11px', color: '#c0b9ab' }, text: `セット効果：${setDef.bonus2Desc} ／ ${setDef.bonus3Desc}` }),
            el('div', { class: 'num', style: { fontSize: '12px', color: '#e2c484', fontWeight: '700' }, text: `勝利報酬：メダル+${opp.medalReward} ／ 金貨+${opp.goldReward} ／ 召喚素材+${opp.summonDrop}` })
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
              el('span', { style: { color: chk.ok ? '#60c095' : '#e36559' }, text: chk.ok ? `達成：${tr.desc}` : `未達：${chk.reason}` })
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
          return el('div', { class: 'row-between', style: { background: '#111419', padding: '4px 6px', border: '1px solid #2b303c', fontSize: '11px' } }, [
            el('span', { text: `第${i + 1}部隊：${names.length ? names.join('・') : '未編成（キャラタブで編成）'}` }),
            el('span', { class: 'num text-accent', text: names.length ? fmtNum(pw) : '-' })
          ]);
        })
      ),
      el('div', { class: 'col-gap', style: { gap: '3px', borderTop: '1px solid #2b303c', paddingTop: '4px' } }, [
        el('div', { class: 'row-between', style: { fontSize: '10.5px' } }, [
          el('span', { style: { color: '#e2c484' }, text: nextMil ? `次報酬(${fmtNum(nextMil.score)})：${nextMil.label}` : '全スコア報酬を獲得済！' }),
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
          el('p', { class: 'text-muted', text: '最大3部隊（キャラ・ペット重複不可）で古神機・天穹へ連続出撃し、累計ダメージと撃破実績がスコアになります。キャラタブの「編成→総力1〜3」から各部隊を編成できます。' }),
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
      maxTimeSec: cfg.mode === 'totalWar' ? 45 : 95,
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
      maxTimeSec: record.maxTimeSec || 95,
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

  // ==================== LIVE BATTLE RENDERING (PERSISTENT DOM + 60FPS GPU BARS) ====================
  renderActiveBattle(upperHost, lowerHost) {
    clearNode(upperHost);
    clearNode(lowerHost);

    const stageGrid = el('div', { class: 'battle-stage-grid' });
    const topBar = el('div', { class: 'battle-top-bar' });
    const titleSpan = el('span', { class: 'slab-title', style: { fontSize: '11.5px' }, text: this.engine.title });
    const rightStatus = el('div', { class: 'row-gap' });
    const timerSpan = el('span', { class: 'num', text: '0.0s' });
    const wavePill = el('span', { class: 'wave-pill num', text: 'WAVE 1/1' });
    rightStatus.append(timerSpan, wavePill);
    topBar.append(titleSpan, rightStatus);
    stageGrid.appendChild(topBar);

    // Live Action Order Timeline Bar
    const orderTrack = el('div', { class: 'order-track' });
    const orderBar = el('div', { class: 'order-bar' }, [
      el('span', { class: 'order-label', text: '行動順' }),
      orderTrack
    ]);
    stageGrid.appendChild(orderBar);

    // Spear-Tipped Skill Cut-In Ribbon
    const cutinText = el('span', { class: 'skill-cutin-text', text: '' });
    const cutinEl = el('div', { class: 'skill-cutin-banner' }, [
      el('span', { class: 'anchor-diamond' }),
      cutinText,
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

    // Persistent Pet Bar with 60fps GPU mini gauge
    const petNameSpan = el('span', { text: '' });
    const petFill = el('div', { class: 'pet-gauge-fill' });
    const petPctSpan = el('span', { class: 'num text-accent', style: { minWidth: '30px', textAlign: 'right' }, text: '0%' });
    const petBar = el('div', { class: 'pet-battle-bar is-hidden' }, [
      petNameSpan,
      el('div', { class: 'row-gap' }, [
        el('div', { class: 'pet-gauge-mini' }, [petFill]),
        petPctSpan
      ])
    ]);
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

    // Lower Controls (4 subtabs including full Buff/Debuff Status Inspector!)
    const lowerRoot = el('div', { class: 'col-gap', style: { height: '100%', gap: '5px' } });
    const subTabs = [
      { id: 'dps', label: 'DPSメーター' },
      { id: 'status', label: '状態一覧' },
      { id: 'detail', label: '詳細内訳' },
      { id: 'log', label: '戦闘履歴' }
    ];
    const subtabBtns = subTabs.map((t) =>
      el('button', {
        type: 'button',
        class: `subtab-btn${this.lowerBattlePanel === t.id ? ' is-active' : ''}`,
        style: { fontSize: '10.5px' },
        text: t.label,
        onclick: () => {
          sound.play('tap');
          this.lowerBattlePanel = t.id;
          for (let i = 0; i < subtabBtns.length; i++) {
            subtabBtns[i].classList.toggle('is-active', subTabs[i].id === t.id);
          }
          if (this.liveDom) {
            this.liveDom.lastLowerPanelMode = '';
            this.liveDom.lastLowerStatsVer = -1;
            this.liveDom.lastLowerLogCount = 0;
            this.liveDom.logListInner = null;
          }
          this.syncLowerBattlePanel(true);
        }
      })
    );
    lowerRoot.appendChild(el('div', { class: 'subtab-row' }, subtabBtns));

    const panelHost = el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', minHeight: '0', overflow: 'hidden' } });
    lowerRoot.appendChild(panelHost);

    const actionBar = el('div', { class: 'row-between', style: { flex: '0 0 auto' } });
    this.buildBattleActionBar(actionBar, upperHost, lowerHost);
    lowerRoot.appendChild(actionBar);
    lowerHost.appendChild(lowerRoot);

    this.liveDom = {
      timerSpan,
      wavePill,
      orderTrack,
      cutinEl,
      cutinText,
      bossHost,
      lanes,
      allyCol,
      enemyCol,
      petBar,
      petNameSpan,
      petFill,
      petPctSpan,
      logRows,
      panelHost,
      actionBar,
      unitNodes: new Map(),
      bossRefs: null,
      renderedWaveVer: -1,
      lastTimerText: '',
      lastOrderSig: '',
      lastLogVer: -1,
      lastStatsVer: -1,
      lastCutinVis: false,
      lastCutinTxt: '',
      lastLowerPanelMode: '',
      lastLowerStatsVer: -1,
      lastLowerSyncMs: 0,
      lastLowerLogCount: 0,
      logListInner: null
    };

    this.syncLiveBattleDom(true);
  }

  buildBattleActionBar(actionBar, upperHost, lowerHost) {
    clearNode(actionBar);
    if (this.isReplay) {
      actionBar.append(
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-sm',
          text: this.replayPaused ? '再生再開' : '一時停止',
          onclick: () => {
            sound.play('tap');
            this.replayPaused = !this.replayPaused;
            this.buildBattleActionBar(actionBar, upperHost, lowerHost);
          }
        }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '最初から', onclick: () => { sound.play('tap'); this.startReplay(this.replayRecordSource); } }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-primary btn-sm', text: 'リプレイ終了', onclick: () => { sound.play('tap'); this.engine = null; this.isReplay = false; store.inBattle = false; this.app.fx.clear(); this.app.updateTabLock(); this.app.renderCurrentTab(); } })
      );
    } else if (this.autoRepeatRunning) {
      actionBar.append(
        el('span', {
          class: 'num',
          style: { fontSize: '11px', fontWeight: '700', color: this.autoRepeatStopRequested ? '#edb95e' : '#e2c484' },
          text: this.autoRepeatStopRequested
            ? `この戦闘の完了後に終了（${this.autoRepeatCount + 1}/${this.autoRepeatMax}）`
            : `自動周回中：${this.autoRepeatCount + 1} / ${this.autoRepeatMax} 周目`
        }),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-brass btn-sm', disabled: this.autoRepeatStopRequested,
          text: this.autoRepeatStopRequested ? '終了予約済' : 'この戦闘で周回終了',
          onclick: () => {
            sound.play('confirm');
            this.autoRepeatStopRequested = true;
            this.buildBattleActionBar(actionBar, upperHost, lowerHost);
          }
        })
      );
    } else {
      const docName = (TACTICAL_DOCTRINES.find((d) => d.id === this.engine.doctrine) || TACTICAL_DOCTRINES[0]).label;
      actionBar.append(
        el('span', { class: 'text-muted', text: `自動指揮中［${docName}］` }),
        el('button', { type: 'button', class: 'btn-ceremonial btn-danger btn-sm', text: '撤退する', onclick: () => this.retreatBattle() })
      );
    }
  }

  createPersistentUnitPlate(u) {
    const stateSpan = el('span', { class: 'unit-state-label', text: u.stateText });
    const hpFill = el('div', { class: `hp-bar-fill${u.isEnemy ? ' is-enemy' : ''}` });
    const shieldFill = el('div', { class: 'hp-bar-shield' });
    const atbFill = el('div', { class: 'atb-bar-fill' });
    const statusStrip = el('div', { class: 'status-strip' });

    const root = el('div', { class: 'unit-plate' }, [
      el('div', { class: 'unit-row-top' }, [
        el('div', { class: 'unit-name-group' }, [
          makeElementGlyph(u.element, 10),
          el('span', { class: 'unit-name', text: u.name })
        ]),
        stateSpan
      ]),
      el('div', { class: 'unit-bars' }, [
        el('div', { class: 'hp-bar-track' }, [hpFill, shieldFill]),
        el('div', { class: 'atb-bar-track' }, [atbFill])
      ]),
      statusStrip
    ]);

    return {
      root,
      stateSpan,
      hpFill,
      shieldFill,
      atbFill,
      statusStrip,
      lastStatusSig: '',
      lastStateText: '',
      lastFlags: ''
    };
  }

  createPersistentBossPlate(boss) {
    const stateSpan = el('span', { class: 'unit-state-label', text: boss.stateText });
    const hpFill = el('div', { class: 'boss-hp-fill' });
    const shieldFill = el('div', { class: 'boss-shield-fill' });
    const hpText = el('div', { class: 'boss-hp-text num', text: '' });
    const atbFill = el('div', { class: 'atb-bar-fill' });
    const statusStrip = el('div', { class: 'status-strip', style: { marginTop: '2px' } });

    const root = el('div', { class: 'boss-banner' }, [
      el('div', { class: 'boss-banner-head' }, [
        el('div', { class: 'boss-title-wrap' }, [
          el('span', { class: 'boss-seal', text: 'BOSS' }),
          makeElementGlyph(boss.element, 13),
          el('span', { class: 'boss-name', text: boss.name })
        ]),
        stateSpan
      ]),
      el('div', { class: 'boss-hp-track' }, [hpFill, shieldFill, hpText]),
      el('div', { class: 'atb-bar-track', style: { marginTop: '2px' } }, [atbFill]),
      statusStrip
    ]);

    return {
      root,
      stateSpan,
      hpFill,
      shieldFill,
      hpText,
      atbFill,
      statusStrip,
      lastStatusSig: '',
      lastHpText: '',
      lastStateText: ''
    };
  }

  rebuildWaveNodes() {
    const eng = this.engine;
    const d = this.liveDom;
    if (!eng || !d) return;

    d.unitNodes.clear();
    d.bossRefs = null;
    clearNode(d.bossHost);
    clearNode(d.allyCol);
    clearNode(d.enemyCol);

    const isBossWave = eng.enemies.length === 1 && eng.enemies[0].isBoss;
    d.wavePill.textContent = isBossWave ? `BOSS WAVE ${eng.waveIndex + 1}/${eng.totalWaves}` : `WAVE ${eng.waveIndex + 1}/${eng.totalWaves}`;
    d.wavePill.className = `wave-pill num${isBossWave ? ' is-boss-wave' : ''}`;

    if (isBossWave) {
      const boss = eng.enemies[0];
      d.bossHost.classList.remove('is-hidden');
      const refs = this.createPersistentBossPlate(boss);
      d.bossRefs = refs;
      d.unitNodes.set(boss.uid, refs);
      d.bossHost.appendChild(refs.root);
      d.lanes.classList.add('is-boss-layout');
      d.allyCol.className = 'lane-col allies-grid-2x2';
      d.enemyCol.classList.add('is-hidden');
    } else {
      d.bossHost.classList.add('is-hidden');
      d.lanes.classList.remove('is-boss-layout');
      d.allyCol.className = 'lane-col';
      d.enemyCol.classList.remove('is-hidden');
      for (const e of eng.enemies) {
        const refs = this.createPersistentUnitPlate(e);
        d.unitNodes.set(e.uid, refs);
        d.enemyCol.appendChild(refs.root);
      }
    }

    for (const a of eng.allies) {
      const refs = this.createPersistentUnitPlate(a);
      d.unitNodes.set(a.uid, refs);
      d.allyCol.appendChild(refs.root);
    }

    if (eng.petSnap) {
      d.petBar.classList.remove('is-hidden');
      d.petNameSpan.textContent = `ペット：${eng.petSnap.name}（${eng.petSnap.skill.name}）`;
    } else {
      d.petBar.classList.add('is-hidden');
    }

    d.renderedWaveVer = eng.waveVersion;
  }

  patchStatusStrip(stripNode, statuses, maxVisible) {
    clearNode(stripNode);
    if (!statuses || statuses.length === 0) return;
    const sorted = sortStatusesForDisplay(statuses);
    const hasOverflow = sorted.length > maxVisible;
    const shown = hasOverflow ? sorted.slice(0, maxVisible) : sorted;
    for (const s of shown) {
      const m = STATUS_META[s.id];
      if (!m) continue;
      stripNode.appendChild(el('span', { class: `st-chip is-${m.kind} num`, text: `${m.label}${s.turns}` }));
    }
    if (hasOverflow) {
      stripNode.appendChild(el('span', { class: 'st-chip is-overflow num', text: `+${sorted.length - maxVisible}` }));
    }
  }

  syncLiveBattleDom(force = false) {
    if (!this.engine || !this.liveDom) return;
    const eng = this.engine;
    const d = this.liveDom;

    if (force || d.renderedWaveVer !== eng.waveVersion) {
      this.rebuildWaveNodes();
      force = true;
    }

    // 1. Timer text (only when 0.1s string actually changes)
    const tStr = `${eng.elapsed.toFixed(1)}s`;
    if (tStr !== d.lastTimerText) {
      d.lastTimerText = tStr;
      d.timerSpan.textContent = tStr;
    }

    // 2. Cut-In Ribbon visibility
    const cutinVis = Boolean(this.cutinTimer > 0 && this.cutinData);
    const cutinTxt = cutinVis ? `${this.cutinData.actorName} ▸ ${this.cutinData.skillName}` : '';
    if (cutinVis !== d.lastCutinVis || cutinTxt !== d.lastCutinTxt) {
      d.lastCutinVis = cutinVis;
      d.lastCutinTxt = cutinTxt;
      if (cutinVis) {
        d.cutinEl.className = `skill-cutin-banner is-visible${this.cutinData.isEnemy ? ' is-enemy-cutin' : ''}`;
        d.cutinText.textContent = cutinTxt;
      } else {
        d.cutinEl.className = 'skill-cutin-banner';
      }
    }

    // 3. 60fps GPU-composited ATB / HP / Shield / Pet Bars (ZERO layout thrashing!)
    const isBossWave = eng.enemies.length === 1 && eng.enemies[0].isBoss;
    const needMetaPatch = force || d.lastStatsVer !== eng.statsVersion;

    const allUnits = [...eng.allies, ...eng.enemies];
    for (const u of allUnits) {
      const refs = d.unitNodes.get(u.uid);
      if (!refs) continue;

      const hpRatio = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
      const shRatio = Math.max(0, Math.min(1, u.shield / Math.max(1, u.maxHp)));
      const atbRatio = Math.max(0, Math.min(1, u.atb / 100));

      refs.hpFill.style.transform = `scaleX(${hpRatio.toFixed(4)})`;
      refs.shieldFill.style.transform = `scaleX(${shRatio.toFixed(4)})`;
      refs.atbFill.style.transform = `scaleX(${atbRatio.toFixed(4)})`;
      refs.atbFill.classList.toggle('is-full', atbRatio >= 0.995);

      if (u.isBoss && isBossWave && d.bossRefs === refs) {
        if (needMetaPatch) {
          const hpTxt = `${fmtCompact(u.hp)} / ${fmtCompact(u.maxHp)} (${Math.ceil(hpRatio * 100)}%)`;
          if (hpTxt !== refs.lastHpText) {
            refs.lastHpText = hpTxt;
            refs.hpText.textContent = hpTxt;
          }
          if (u.stateText !== refs.lastStateText) {
            refs.lastStateText = u.stateText;
            refs.stateSpan.textContent = u.stateText;
          }
          const stSig = u.statuses.map((s) => `${s.id}:${s.turns}`).join(',');
          if (stSig !== refs.lastStatusSig) {
            refs.lastStatusSig = stSig;
            this.patchStatusStrip(refs.statusStrip, u.statuses, 6);
          }
        }
      } else {
        if (needMetaPatch) {
          const isActing = eng.actingUid === u.uid;
          const isQueued = eng.isUnitQueued(u.uid);
          const isCC = u.statuses.some((s) => STATUS_META[s.id] && STATUS_META[s.id].kind === 'cc');
          const flags = `${isActing ? 1 : 0}${isQueued ? 1 : 0}${u.alive ? 1 : 0}${isCC ? 1 : 0}${!u.isEnemy && hpRatio < 0.3 ? 1 : 0}`;
          if (flags !== refs.lastFlags) {
            refs.lastFlags = flags;
            refs.root.classList.toggle('is-acting', isActing);
            refs.root.classList.toggle('is-queued', !isActing && isQueued);
            refs.root.classList.toggle('is-dead', !u.alive);
            refs.stateSpan.className = `unit-state-label${isCC ? ' is-cc' : isQueued ? ' is-queued' : ''}`;
            if (!u.isEnemy) refs.hpFill.classList.toggle('is-low', hpRatio < 0.3);
          }
          if (u.stateText !== refs.lastStateText) {
            refs.lastStateText = u.stateText;
            refs.stateSpan.textContent = u.stateText;
          }
          const stSig = u.statuses.map((s) => `${s.id}:${s.turns}`).join(',');
          if (stSig !== refs.lastStatusSig) {
            refs.lastStatusSig = stSig;
            // Strictly max 3 priority chips + '+N' overflow so plate height NEVER grows!
            this.patchStatusStrip(refs.statusStrip, u.statuses, 3);
          }
        }
      }
    }

    // Pet 60fps gauge
    if (eng.petSnap) {
      const pRatio = Math.max(0, Math.min(1, eng.petAtb / 100));
      d.petFill.style.transform = `scaleX(${pRatio.toFixed(4)})`;
      d.petPctSpan.textContent = `${Math.round(pRatio * 100)}%`;
    }

    // 4. Live Action Order Bar (updates only when order or acting state actually changes)
    const order = eng.getActionOrder(5);
    const orderSig = order.map((o) => `${o.key}:${o.state}`).join('|');
    if (force || orderSig !== d.lastOrderSig) {
      d.lastOrderSig = orderSig;
      clearNode(d.orderTrack);
      order.forEach((o, idx) => {
        if (idx > 0) d.orderTrack.appendChild(el('span', { class: 'order-arrow', text: '›' }));
        const chipCls = [
          'order-chip',
          o.isPet ? 'is-pet' : o.isEnemy ? 'is-enemy' : '',
          o.state === 'acting' ? 'is-acting' : o.state === 'queued' ? 'is-queued' : ''
        ].filter(Boolean).join(' ');
        d.orderTrack.appendChild(el('span', { class: chipCls }, [
          makeElementGlyph(o.element, 9),
          el('span', { text: o.name })
        ]));
      });
    }

    // 5. Fixed 5-Row Log (updates strictly on logVersion change)
    if (force || d.lastLogVer !== eng.logVersion) {
      d.lastLogVer = eng.logVersion;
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
    }

    if (needMetaPatch) {
      d.lastStatsVer = eng.statsVersion;
    }

    // 6. Lower Battle Panel (throttled & scroll-preserving!)
    this.syncLowerBattlePanel(force);
  }

  syncLowerBattlePanel(force = false) {
    if (!this.engine || !this.liveDom) return;
    const eng = this.engine;
    const d = this.liveDom;
    const host = d.panelHost;
    const now = performance.now();

    if (this.lowerBattlePanel === 'log') {
      // Build log scroller once, then only PREPEND new rows so user's scroll position NEVER resets!
      if (d.lastLowerPanelMode !== 'log' || !d.logListInner) {
        d.lastLowerPanelMode = 'log';
        clearNode(host);
        host.appendChild(el('span', { class: 'slab-title', text: '戦闘ログ履歴（最新順）' }));
        const inner = el('div', { class: 'col-gap', style: { gap: '2px' } });
        const sc = createScrollList('live_battle_log', inner);
        host.appendChild(sc.wrap);
        d.logListInner = inner;
        d.lastLowerLogCount = 0;
        for (const entry of [...eng.logs].reverse().slice(0, 80)) {
          inner.appendChild(this.makeLogRowEl(entry));
        }
        d.lastLowerLogCount = eng.logs.length;
        return;
      }
      if (eng.logs.length > d.lastLowerLogCount) {
        const added = eng.logs.slice(d.lastLowerLogCount);
        for (const entry of added) {
          d.logListInner.insertBefore(this.makeLogRowEl(entry), d.logListInner.firstChild);
        }
        while (d.logListInner.children.length > 80) {
          d.logListInner.removeChild(d.logListInner.lastChild);
        }
        d.lastLowerLogCount = eng.logs.length;
      }
      return;
    }

    if (!force && d.lastLowerPanelMode === this.lowerBattlePanel && d.lastLowerStatsVer === eng.statsVersion && now - d.lastLowerSyncMs < 200) {
      return;
    }
    if (!force && now - d.lastLowerSyncMs < 130) return;

    d.lastLowerPanelMode = this.lowerBattlePanel;
    d.lastLowerStatsVer = eng.statsVersion;
    d.lastLowerSyncMs = now;
    d.logListInner = null;

    if (this.lowerBattlePanel === 'dps') {
      const sum = eng.getSummary();
      const maxDmg = Math.max(1, ...sum.meters.map((m) => m.totalDmg));
      clearNode(host);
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
            el('span', { class: 'num', style: { fontSize: '10px', color: '#c0b9ab' }, text: `${fmtCompact(m.dps)}/s` }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#f3e4c0', fontWeight: '700' }, text: fmtCompact(m.totalDmg) }),
            el('span', { class: 'num', style: { textAlign: 'right', color: '#e2c484' }, text: `${m.share}%` })
          ]);
        })
      ));
    } else if (this.lowerBattlePanel === 'status') {
      // Full Buff/Debuff/Shield Inspector for ALL allies & enemies (zero truncation!)
      clearNode(host);
      host.appendChild(el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', text: '全ユニット状態・バフ／デバフ一覧' }),
        el('span', { class: 'text-muted', style: { fontSize: '9.5px' }, text: '全件表示（残行動数）' })
      ]));
      const cards = [...eng.allies, ...eng.enemies].map((u) => {
        const sorted = sortStatusesForDisplay(u.statuses);
        return el('div', { class: 'status-inspect-card', style: { opacity: u.alive ? '1' : '0.42', borderLeft: `2px solid ${u.isEnemy ? '#bc453b' : '#3c9870'}` } }, [
          el('div', { class: 'row-between', style: { fontSize: '10.5px' } }, [
            el('div', { class: 'row-gap' }, [
              makeElementGlyph(u.element, 10),
              el('strong', { style: { color: u.isEnemy ? '#f3c4be' : '#f3e4c0' }, text: u.name }),
              u.isBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : null
            ]),
            el('span', { class: 'num text-muted', style: { fontSize: '9.5px' }, text: `HP ${fmtCompact(u.hp)}/${fmtCompact(u.maxHp)}${u.shield > 0 ? ` 盾${fmtCompact(u.shield)}` : ''}` })
          ]),
          el('div', { class: 'status-inspect-chips' },
            sorted.length > 0
              ? sorted.map((s) => {
                  const m = STATUS_META[s.id];
                  return el('span', { class: `st-chip is-${m.kind} num`, style: { fontSize: '9.5px', padding: '1px 4px' }, text: `${m.label}(残${s.turns})` });
                })
              : [el('span', { class: 'text-muted', style: { fontSize: '9.5px' }, text: u.alive ? '付与中の状態変化なし' : '戦闘不能' })]
          )
        ]);
      });
      const sc = createScrollList('live_battle_status', el('div', { class: 'col-gap', style: { gap: '4px' } }, cards));
      host.appendChild(sc.wrap);
    } else {
      const sum = eng.getSummary();
      clearNode(host);
      host.appendChild(el('span', { class: 'slab-title', text: '技別与ダメ・耐久・回復・CC詳細' }));
      host.appendChild(el('div', { class: 'col-gap', style: { gap: '4px' } },
        sum.meters.map((m) =>
          el('div', { style: { background: '#12151b', border: '1px solid #2b303c', padding: '3px 6px', fontSize: '10px' } }, [
            el('div', { class: 'row-between' }, [
              el('strong', { style: { color: '#f3e4c0' }, text: m.name }),
              el('span', { class: 'num text-accent', text: `会心${m.critRate}% / CC ${m.ccCount}回` })
            ]),
            el('div', { class: 'row-between num text-muted' }, [
              el('span', { text: `技1:${fmtCompact(m.bySkill[1])} 技2:${fmtCompact(m.bySkill[2])} 技3:${fmtCompact(m.bySkill[3])} 追:${fmtCompact(m.bySkill.extra)}` }),
              el('span', { text: `被:${fmtCompact(m.takenDmg)} 癒:${fmtCompact(m.healing + m.shieldGiven)}` })
            ])
          ])
        )
      ));
    }
  }

  makeLogRowEl(entry) {
    return el('div', { class: 'log-row' }, [
      el('span', { class: 'log-time num', text: `${entry.timeSec.toFixed(1)}s` }),
      el('span', { class: `log-actor${entry.isEnemy ? ' is-enemy' : ''}`, text: entry.actorName }),
      el('span', { class: 'log-action', text: entry.actionText }),
      el('span', { class: `log-val num is-${entry.kind}`, text: entry.valueText })
    ]);
  }

  tick(dt) {
    if (!this.engine) return;
    if (this.isReplay && this.replayPaused) return;
    if (this.cutinTimer > 0) this.cutinTimer = Math.max(0, this.cutinTimer - dt);

    this.engine.step(dt);

    const evs = this.engine.consumeEvents();
    const isBossWave = this.engine.enemies.length === 1 && this.engine.enemies[0].isBoss;
    for (const ev of evs) {
      if (ev.type === 'act') {
        // Dismiss any previous actor's cut-in cleanly when the next actor moves so damage popups never clash
        if (this.cutinTimer > 0 && this.cutinData && this.cutinData.actorUid !== ev.actorUid) {
          this.cutinTimer = 0;
        }
        const refs = this.liveDom && this.liveDom.unitNodes.get(ev.actorUid);
        if (refs) triggerPulse(refs.root, 'anim-act');
      } else if (ev.type === 'hit') {
        sound.play('hit');
        const refs = this.liveDom && this.liveDom.unitNodes.get(ev.targetUid);
        if (refs) triggerPulse(refs.root, 'anim-hit');
        this.app.fx.spawnHit(ev.element, false, String(ev.targetUid || '').startsWith('e_'), ev.amount || 0, isBossWave);
      } else if (ev.type === 'crit') {
        sound.play('crit');
        const refs = this.liveDom && this.liveDom.unitNodes.get(ev.targetUid);
        if (refs) triggerPulse(refs.root, 'anim-hit');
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
        this.cutinTimer = 0.44;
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
          el('span', { class: 'slab-title', style: { fontSize: '16px' }, text: '総力戦 記録集計' }),
          el('div', { class: 'slab-panel col-gap' }, [
            el('div', { class: 'row-between' }, [
              el('span', { text: '今回スコア' }),
              el('strong', { class: 'num text-accent', style: { fontSize: '16px' }, text: `${fmtNum(score)} 点${isBest ? '（新記録）' : ''}` })
            ]),
            el('div', { class: 'row-between text-muted num' }, [
              el('span', { text: `累計与ダメ ${fmtNum(q.totalDmg)}` }),
              el('span', { text: `討伐回数 ${q.defeats}回` })
            ]),
            el('div', { class: 'num', style: { fontSize: '11.5px', color: '#eee8dc' }, text: `基本報酬：召喚素材+${baseSummon} / 金貨+${baseGold} / 聖脈晶+4${rankUps ? ` / RANK+${rankUps}` : ''}` })
          ]),
          claimed.length > 0
            ? el('div', { class: 'slab-panel', style: { borderColor: '#e2c484' } }, [
                el('div', { class: 'slab-title', text: '達成したスコア報酬！' }),
                ...claimed.map((m) => el('div', { style: { fontSize: '11.5px', color: '#f3e4c0' }, text: `・${m.label}` }))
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
          el('span', { class: 'slab-title', style: { fontSize: '16px', color: win ? '#f3e4c0' : '#e36559' }, text: win ? '勝利' : '敗北' }),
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
            lines.map((l) => el('div', { class: 'num', style: { fontSize: '11px', color: '#eee8dc' }, text: l }))
          ));
        }

        const maxD = Math.max(1, ...summary.meters.map((m) => m.totalDmg));
        box.appendChild(el('div', { class: 'col-gap', style: { gap: '2px', flex: '1 1 auto' } },
          summary.meters.map((m) =>
            el('div', { class: 'dps-row', style: { height: '21px', gridTemplateColumns: '64px 1fr 56px 40px' } }, [
              el('div', { class: 'dps-bg-bar', style: { width: `${Math.round((m.totalDmg / maxD) * 100)}%`, background: `${ELEMENT_META[m.element].color}36` } }),
              el('span', { style: { fontWeight: '700' }, text: m.name }),
              el('span', { class: 'num text-muted', text: `${fmtCompact(m.dps)}/s` }),
              el('span', { class: 'num', style: { textAlign: 'right', color: '#f3e4c0' }, text: fmtCompact(m.totalDmg) }),
              el('span', { class: 'num', style: { textAlign: 'right', color: '#e2c484' }, text: `${m.share}%` })
            ])
          )
        ));
        up.appendChild(box);
      },
      (low, close) => {
        const rec = store.state.replays[meta.mode];
        const mvp = [...summary.meters].sort((a, b) => b.totalDmg - a.totalDmg)[0];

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
            el('span', { class: 'slab-title', text: '戦闘解析' }),
            mvp ? el('div', { class: 'num', style: { fontSize: '11.5px', color: '#f3e4c0' }, text: `最多与ダメ：${mvp.name}（${fmtCompact(mvp.totalDmg)} / ${mvp.share}% / 会心${mvp.critRate}%）` }) : null,
            el('div', { class: 'text-muted', text: win ? 'ワンタップで次の領域・育成・召喚へ即移動できます。' : '育成や装備・戦術方針を見直して再挑戦しましょう。' })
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
              el('span', { text: '記録' }),
              el('strong', { style: { color: '#f3e4c0' }, text: `${agg.wins}勝 ${agg.losses}敗（計${agg.wins + agg.losses}周）` })
            ]),
            el('div', { class: 'num', style: { fontSize: '11.5px' }, text: `金貨 +${fmtNum(agg.gold)} / 召喚素材 +${agg.summonMat} / 聖脈晶 +${agg.veinMat} / 鍵石 +${agg.gateStone}` }),
            agg.raidMat > 0 ? el('div', { class: 'num text-accent', text: `レイド素材 +${agg.raidMat}` }) : null,
            el('div', { class: 'num', style: { fontSize: '11px', color: '#c0b9ab' }, text: `保管装備：${agg.keptEquips.length}個 / 自動売却：${agg.autoSoldCount}個（+${fmtNum(agg.autoSoldGold)}金貨）` }),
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
