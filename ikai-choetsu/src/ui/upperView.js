// 画面上半分（完全閲覧専用：pointer-events: none、高密度ビジュアル＆空白ゼロ設計）
import {
  RARITY_MAP, ELEMENT_MAP, ELEMENTS, RACE_MAP, ROLE_MAP, OBTAIN_SOURCES,
  TARGET_SCOPES, QUALITY_MAP, EQUIP_QUALITIES, AUTO_SELL_MAP, BATTLE_CONFIG,
  getElementMultiplier, formatNum, formatRank, formatDoorStage
} from '../config/constants.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { ENEMY_MAP } from '../data/enemies.js';
import { PET_MAP } from '../data/pets.js';
import { EQUIP_TEMPLATES, EQUIP_TEMPLATE_MAP, EQUIP_SETS } from '../data/equipment.js';
import {
  FORMATION_MAP, ENGRAVING_MAP, TATTOO_MAP, GENERIC_ABILITY_MAP
} from '../data/growth.js';
import {
  NORMAL_AREAS, NORMAL_STAGES_PER_AREA, TOTAL_NORMAL_STAGES,
  TOWERS, RAIDS, ARENA_MILESTONES, TRAINING_COURSES, ASSAULT_OPERATIONS,
  buildNormalEncounter, buildTowerEncounter, getArenaOpponents, validateTrainingParty
} from '../data/contents.js';
import {
  computePartySummary, computeCharacterStats, computeEquipStats, getCharMaxLv
} from '../core/state.js';
import { el, clearNode } from '../security/integrity.js';
import { createUnitEmblem, createEquipEmblem, createStatRadarSvg } from './emblem.js';

const STAT_LABEL_MAP = Object.freeze({ hp: 'HP', atk: 'ATK', def: 'DEF', spd: 'SPD' });

function tag(text, cls = '', colorVar = null) {
  return el('span', {
    className: `u-tag ${cls}`.trim(),
    cssVars: colorVar ? { '--tag-c': colorVar } : null,
    text
  });
}

function statCell(label, val, accent = false) {
  return el('div', { className: `u-stat-cell ${accent ? 'is-accent' : ''}` },
    el('span', { className: 'u-stat-lbl', text: label }),
    el('span', { className: 'u-stat-val num', text: String(val) })
  );
}

function progressBarRow(label, cur, max, valText, color = '#d4af68') {
  const pct = max > 0 ? Math.min(100, Math.round((cur / max) * 100)) : 0;
  return el('div', { className: 'u-prog-row' },
    el('div', { className: 'u-prog-top' },
      el('span', { className: 'u-prog-lbl', text: label }),
      el('span', { className: 'u-prog-val num', text: valText })
    ),
    el('div', { className: 'u-prog-track' },
      el('div', { className: 'u-prog-fill', cssVars: { '--pct': `${pct}%`, '--bar-c': color } })
    )
  );
}

// 紹介文（図鑑限定・全件厳密2行出力）
function renderLoreBlock(headerText, loreText) {
  const rawLines = String(loreText || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const line1 = rawLines[0] || '';
  const line2 = rawLines[1] || '';
  return el('div', { className: 'u-codex-lore' },
    el('div', { className: 'u-lore-hdr', text: headerText }),
    el('div', { className: 'u-lore-txt' },
      el('div', { className: 'u-lore-line', text: line1 }),
      el('div', { className: 'u-lore-line', text: line2 })
    )
  );
}

// 技詳細（全件必ず1行）
function skillRow(sk, idx, isEnemy = false) {
  const sc = TARGET_SCOPES[sk.scope] || TARGET_SCOPES.single;
  let powerStr = '';
  if (sk.mul) powerStr = `${sk.stat === 'def' ? 'DEF' : 'ATK'}${Math.round(sk.mul * 100)}%`;
  else if (sk.healMul) powerStr = `回復${Math.round(sk.healMul * 100)}%`;
  else if (sk.shieldMul) powerStr = `障壁${Math.round(sk.shieldMul * 100)}%`;
  else powerStr = '強化支援';

  return el('div', { className: 'u-skill-row' },
    el('div', { className: 'u-skill-head' },
      tag(isEnemy ? `敵技${idx + 1}` : `技${sk.tier || idx + 1}`, 'is-tier'),
      el('span', { className: 'u-skill-name', text: sk.name }),
      tag(sc.label, 'is-scope', sc.color),
      el('span', { className: 'u-skill-mul num', text: powerStr })
    ),
    el('div', { className: 'u-skill-desc', text: sk.desc })
  );
}

function passiveRow(p) {
  return el('div', { className: 'u-skill-row is-passive' },
    el('div', { className: 'u-skill-head' },
      tag('固有P', 'is-passive-tag'),
      el('span', { className: 'u-skill-name', text: p.name })
    ),
    el('div', { className: 'u-skill-desc', text: p.desc })
  );
}

function renderResourceBar(state) {
  const c = state.currencies;
  return el('div', { className: 'u-res-bar' },
    el('div', { className: 'u-res-item' }, el('span', { className: 'u-res-k', text: '金貨' }), el('span', { className: 'u-res-v num', text: formatNum(c.gold) })),
    el('div', { className: 'u-res-item is-gem' }, el('span', { className: 'u-res-k', text: '星晶' }), el('span', { className: 'u-res-v num', text: formatNum(c.gems) })),
    el('div', { className: 'u-res-item' }, el('span', { className: 'u-res-k', text: '勲章' }), el('span', { className: 'u-res-v num', text: formatNum(c.arenaMedal) })),
    el('div', { className: 'u-res-item' }, el('span', { className: 'u-res-k', text: '戦証' }), el('span', { className: 'u-res-v num', text: formatNum(c.assaultToken) }))
  );
}

// 部隊と敵編成の属性相性カウント＆敵プレビュー帯
function renderEnemyPreviewStrip(state, enemyIds) {
  const uniqueIds = [...new Set(enemyIds)].slice(0, 4);
  const allies = state.party.slots.filter(Boolean).map((id) => CHARACTER_MAP[id]).filter(Boolean);
  let adv = 0;
  let dis = 0;
  for (const eid of uniqueIds) {
    const ed = ENEMY_MAP[eid];
    if (!ed) continue;
    for (const a of allies) {
      const m = getElementMultiplier(a.element, ed.element);
      if (m >= 1.2) adv += 1;
      else if (m <= 0.85) dis += 1;
    }
  }
  const strip = el('div', { className: 'u-enemy-prev-wrap' },
    el('div', { className: 'u-prev-head' },
      el('span', { className: 'u-prev-lbl', text: '出現敵・属性相性' }),
      el('span', { className: 'u-prev-match num', text: `有利判定:${adv} ／ 不利:${dis}` })
    ),
    el('div', { className: 'u-prev-chips' },
      ...uniqueIds.map((eid) => {
        const ed = ENEMY_MAP[eid];
        if (!ed) return null;
        return el('div', { className: `u-prev-unit ${ed.isBoss ? 'is-boss' : ''}` },
          createUnitEmblem({ element: ed.element, race: ed.race, role: ed.role, isBoss: ed.isBoss, size: 24 }),
          el('div', { className: 'u-prev-txt' },
            el('div', { className: 'u-prev-name', text: ed.short }),
            el('div', { className: 'u-prev-el', cssVars: { '--tag-c': ELEMENT_MAP[ed.element].color }, text: `${ELEMENT_MAP[ed.element].label}/${ROLE_MAP[ed.role].short}` })
          )
        );
      })
    )
  );
  return strip;
}

// ===== タイトル画面 上半分（タイトルロゴ表示専用箇所） =====
function renderTitleUpper(container, app) {
  const ownedCount = Object.keys(app.state.roster).length;
  const normalCleared = app.state.progress.normalCleared || 0;
  const topTower = app.state.progress.tower.tower_1 || 0;
  const wrap = el('div', { className: 'u-title-stage' },
    el('div', { className: 'u-title-crest' },
      createUnitEmblem({ element: 'light', race: 'god', role: 'dealer', rarity: 'UR', size: 76 })
    ),
    el('div', { className: 'u-title-sub', text: 'CHRONICLES BEYOND THE RIFT' }),
    el('h1', { className: 'u-title-logo', text: '異界超越' }),
    el('div', { className: 'u-title-rule' }),
    el('div', { className: 'u-title-meta' },
      tag(`仲間 ${ownedCount}/30`),
      tag(`領域 ${normalCleared}/${TOTAL_NORMAL_STAGES}`),
      tag(`塔Ⅰ ${topTower}F`),
      tag(`闘技場 ${formatRank(app.state.progress.arenaRank)}`)
    ),
    el('div', { className: 'u-title-note', text: '星環が交わる果て、六つの戦線が待つ' })
  );
  container.appendChild(wrap);
}

// ===== 戦闘中 上半分（倍速UI廃止・標準高速進行） =====
export function renderBattleUpperStructure(container, app) {
  const b = app.battle;
  const wrap = el('div', { className: 'u-battle-wrap' });
  const isAuto = (b.encounter.mode === 'normal' && app.state.settings.autoRepeatNormal)
    || (b.encounter.mode === 'tower' && app.state.settings.autoAdvanceTower)
    || (b.encounter.mode === 'training' && !b.encounter.isDummy && app.state.settings.autoRepeatTraining);

  const head = el('div', { className: 'u-b-head' },
    el('span', { className: 'u-b-title', text: b.encounter.title }),
    el('span', { className: 'u-b-wave num', dataset: { bind: 'wave' }, text: `WAVE 1/${b.totalWaves}` }),
    el('span', { className: 'u-b-time num', dataset: { bind: 'time' }, text: '00.0s' }),
    isAuto ? el('span', { className: 'u-b-auto', dataset: { bind: 'autoTag' }, text: '自動' }) : null
  );

  const bossBar = el('div', { className: 'u-boss-bar is-hidden', dataset: { bind: 'bossWrap' } },
    el('div', { className: 'u-boss-row' },
      el('span', { className: 'u-boss-name', dataset: { bind: 'bossName' }, text: '' }),
      el('span', { className: 'u-boss-hp-txt num', dataset: { bind: 'bossHpTxt' }, text: '' })
    ),
    el('div', { className: 'u-boss-hp-track' },
      el('div', { className: 'u-boss-hp-fill', dataset: { bind: 'bossHpFill' } }),
      el('div', { className: 'u-boss-tick t65' }),
      el('div', { className: 'u-boss-tick t30' })
    ),
    el('div', { className: 'u-boss-brk-track' },
      el('div', { className: 'u-boss-brk-fill', dataset: { bind: 'bossBrkFill' } })
    )
  );

  const timeline = el('div', { className: 'u-timeline', dataset: { bind: 'timeline' } });
  const canvasBox = el('div', { className: 'u-canvas-box' }, app.stageCanvas);
  const outcomeBanner = el('div', { className: 'u-outcome-banner is-hidden', dataset: { bind: 'outcome' } });
  canvasBox.appendChild(outcomeBanner);

  const logBox = el('div', { className: 'u-fixed-log', dataset: { bind: 'logs' } });
  for (let i = 0; i < BATTLE_CONFIG.LOG_LINES; i++) {
    logBox.appendChild(el('div', { className: 'u-log-line', dataset: { logIdx: i }, text: ' ' }));
  }

  wrap.appendChild(head);
  wrap.appendChild(bossBar);
  wrap.appendChild(timeline);
  wrap.appendChild(canvasBox);
  wrap.appendChild(logBox);
  container.appendChild(wrap);
}

export function updateBattleUpperDynamic(container, app) {
  const b = app.battle;
  if (!b) return;
  const q = (k) => container.querySelector(`[data-bind="${k}"]`);
  const waveEl = q('wave');
  if (waveEl) waveEl.textContent = b.isDummy ? '木人計測' : `WAVE ${b.waveIndex + 1}/${b.totalWaves}`;
  const timeEl = q('time');
  if (timeEl) {
    const rem = b.isDummy ? Math.max(0, BATTLE_CONFIG.DUMMY_BATTLE_SEC - b.elapsed) : b.elapsed;
    timeEl.textContent = b.isDummy ? `残${rem.toFixed(1)}s` : `${b.elapsed.toFixed(1)}s`;
  }

  const bossWrap = q('bossWrap');
  const boss = b.activeBoss;
  if (bossWrap) {
    if (boss && boss.alive) {
      bossWrap.classList.remove('is-hidden');
      const bn = q('bossName');
      const bt = q('bossHpTxt');
      const bf = q('bossHpFill');
      const br = q('bossBrkFill');
      if (bn) bn.textContent = `BOSS ${boss.name} [${boss.liveState}]`;
      if (bt) bt.textContent = `${formatNum(boss.hp)}/${formatNum(boss.maxHp)}`;
      if (bf) bf.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
      if (br) br.style.width = `${boss.breakMax > 0 ? Math.max(0, Math.min(100, (boss.breakVal / boss.breakMax) * 100)) : 0}%`;
    } else {
      bossWrap.classList.add('is-hidden');
    }
  }

  // 行動順タイムライン（敵は自然な短縮名shortNameで文字切れ完全ゼロ）
  const tl = q('timeline');
  if (tl) {
    const alive = [...b.allies, ...b.enemies].filter((u) => u.alive);
    alive.sort((a, c) => c.atb - a.atb);
    const top5 = alive.slice(0, 5);
    const sig = top5.map((u) => `${u.uid}:${u.statuses.freeze || u.statuses.stun ? 'c' : ''}`).join('|');
    if (tl.dataset.sig !== sig) {
      tl.dataset.sig = sig;
      clearNode(tl);
      tl.appendChild(el('span', { className: 'u-tl-lbl', text: '行動順' }));
      top5.forEach((u, idx) => {
        const ec = ELEMENT_MAP[u.element]?.color || '#b8c0cc';
        const label = u.side === 'enemy' ? (u.shortName || u.name) : u.name;
        tl.appendChild(el('span', {
          className: `u-tl-chip ${u.side === 'ally' ? 'is-ally' : 'is-enemy'} ${idx === 0 ? 'is-next' : ''}`,
          cssVars: { '--el-c': ec },
          text: label
        }));
      });
    }
  }

  const logsWrap = q('logs');
  if (logsWrap) {
    const lines = b.logs;
    for (let i = 0; i < BATTLE_CONFIG.LOG_LINES; i++) {
      const row = logsWrap.children[i];
      if (!row) continue;
      const text = lines[i] || '—';
      if (row.textContent !== text) row.textContent = text;
    }
  }

  const ob = q('outcome');
  if (ob) {
    if (b.finished) {
      ob.classList.remove('is-hidden');
      ob.className = `u-outcome-banner is-${b.outcome}`;
      const title = b.outcome === 'victory' ? (b.isDummy ? '計測完了' : '作戦勝利') : b.outcome === 'retreat' ? '撤退完了' : '作戦敗北';
      const lootText = (app.lastBattleLoot || []).slice(0, 4).join(' / ');
      if (ob.dataset.rendered !== `${title}|${lootText}`) {
        ob.dataset.rendered = `${title}|${lootText}`;
        clearNode(ob);
        ob.appendChild(el('div', { className: 'u-outcome-title', text: title }));
        if (lootText) ob.appendChild(el('div', { className: 'u-outcome-loot', text: lootText }));
      }
    } else {
      ob.classList.add('is-hidden');
      ob.dataset.rendered = '';
    }
  }
}

// ===== 出撃タブ 上半分（6戦線ブリーフィング＋敵プレビュー＋相性判定） =====
function renderSortieUpper(container, app) {
  const { state, ui } = app;
  const summary = computePartySummary(state);
  const form = FORMATION_MAP[state.party.formationId];
  const pet = PET_MAP[state.party.petId];

  const wrap = el('div', { className: 'u-panel-col' });
  wrap.appendChild(renderResourceBar(state));

  const squadCard = el('div', { className: 'u-card' },
    el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: `出撃部隊・${form.name}` }),
      el('span', { className: 'u-power-badge num', text: `戦力 ${formatNum(summary.totalPower)}` })
    )
  );
  const miniGrid = el('div', { className: 'u-mini-party' });
  state.party.slots.forEach((cid, idx) => {
    const cell = el('div', { className: `u-mini-slot ${idx < 3 ? 'is-front' : 'is-back'}` });
    if (cid && CHARACTER_MAP[cid]) {
      const def = CHARACTER_MAP[cid];
      cell.appendChild(createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 26 }));
      cell.appendChild(el('span', { className: 'u-mini-name', text: def.name }));
    } else {
      cell.appendChild(el('span', { className: 'u-mini-empty', text: idx < 3 ? '前空' : '後空' }));
    }
    miniGrid.appendChild(cell);
  });
  squadCard.appendChild(miniGrid);

  const synRow = el('div', { className: 'u-syn-strip' });
  if (pet) synRow.appendChild(tag(`寵:${pet.name}`, 'is-pet', ELEMENT_MAP[pet.element].color));
  if (summary.synergies.length > 0) {
    summary.synergies.slice(0, 3).forEach((s) => synRow.appendChild(tag(s.name, 'is-syn')));
  } else {
    synRow.appendChild(el('span', { className: 'u-dim', text: '同属性/同種族2体以上でシナジー発動' }));
  }
  squadCard.appendChild(synRow);
  wrap.appendChild(squadCard);

  // モード別詳細ブリーフィング＋出現敵プレビュー
  const mode = ui.sortieMode;
  const brief = el('div', { className: 'u-card is-grow' });

  if (mode === 'normal') {
    const area = NORMAL_AREAS[ui.normalAreaIdx] || NORMAL_AREAS[0];
    const stNum = Math.max(1, Math.min(NORMAL_STAGES_PER_AREA, ui.normalStageNum || 1));
    const enc = buildNormalEncounter(area.idx, stNum);
    const enemyIds = enc.isBossStage ? [area.bossId, ...area.enemyPool] : enc.waves.flat().map((x) => x.id);
    const clearedTotal = state.progress.normalCleared || 0;
    const areaCleared = Math.max(0, Math.min(NORMAL_STAGES_PER_AREA, clearedTotal - area.idx * NORMAL_STAGES_PER_AREA));
    const sellLbl = AUTO_SELL_MAP[state.settings.autoSellMode || 'off']?.label || 'OFF';

    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: `${area.name}・${area.idx + 1}-${stNum}` }),
      el('span', { className: 'u-accent num', text: `全制覇 ${clearedTotal}/${TOTAL_NORMAL_STAGES}` })
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, enemyIds));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: `構成: ${enc.subtitle} ／ 自動周回: ${state.settings.autoRepeatNormal ? 'ON' : 'OFF'}` }),
      el('div', { className: 'u-accent', text: `主狙い武具: ${enc.focusSetName}（標準武具ドロップ） ／ 自動売却:${sellLbl}` })
    ));
    brief.appendChild(progressBarRow(`${area.short} 踏破状況`, areaCleared, NORMAL_STAGES_PER_AREA, `${areaCleared}/${NORMAL_STAGES_PER_AREA}`, ELEMENT_MAP[area.themeEl]?.color || '#d4af68'));
  } else if (mode === 'tower') {
    const t = TOWERS.find((x) => x.id === ui.towerId) || TOWERS[0];
    const cleared = state.progress.tower[t.id] || 0;
    const enc = buildTowerEncounter(t.id, ui.towerFloor || 1);
    const enemyIds = enc.waves.flat().map((x) => x.id);
    const nextMsFloor = Object.keys(t.milestones).map(Number).find((fl) => fl > cleared);

    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: `${t.name}・${enc.floor}F` }),
      el('span', { className: 'u-accent num', text: `制覇 ${cleared}/100F` })
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, enemyIds));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: `構成: 3WAVE（${enc.subtitle}） ／ 連続登塔: ${state.settings.autoAdvanceTower ? 'ON' : 'OFF'}` }),
      el('div', { className: 'u-accent', text: nextMsFloor ? `次節目(${nextMsFloor}F): ${t.milestones[nextMsFloor].label}` : '全節目報酬を達成済み！' })
    ));
    brief.appendChild(progressBarRow(`塔${t.roman} 制覇率`, cleared, 100, `${cleared}%`, '#e04f47'));
  } else if (mode === 'raid') {
    const r = RAIDS.find((x) => x.id === ui.raidId) || RAIDS[0];
    const boss = ENEMY_MAP[r.bossId];
    const tierLbl = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][ui.raidTier];
    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: `${r.name}・難度${tierLbl}` }),
      tag(`討伐済:難度${state.progress.raidClears[r.id] || 0}`, 'is-syn')
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, [r.bossId, ...r.escort]));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: `標的: ${boss.name}（ブレイク値 ${boss.breakMax}・形態変化2段階）` }),
      el('div', { className: 'u-accent', text: r.desc }),
      el('div', { className: 'u-dim', text: 'レイド限定武具確定獲得・高難度ほど神工品質率上昇' })
    ));
  } else if (mode === 'arena') {
    const opps = getArenaOpponents(state.progress.arenaRank);
    const midOpp = opps[1] || opps[0];
    const nextMs = ARENA_MILESTONES.find((m) => state.progress.arenaBestRank > m.rank);
    const climbed = Math.max(0, BATTLE_CONFIG.ARENA_START_RANK - state.progress.arenaBestRank);
    const rankProg = Math.min(100, Math.round((climbed / BATTLE_CONFIG.ARENA_START_RANK) * 100));

    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: '覇道闘技場（試練隊戦）' }),
      el('span', { className: 'u-accent num', text: formatRank(state.progress.arenaRank) })
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, midOpp.members.map((m) => m.id)));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: `最高順位: ${formatRank(state.progress.arenaBestRank)} ／ 1勝で50〜150位昇格` }),
      el('div', { className: 'u-accent', text: nextMs ? `次節目 ${nextMs.label}` : '闘技場頂点・1位制覇達成！' })
    ));
    brief.appendChild(progressBarRow('頂点到達度', climbed, BATTLE_CONFIG.ARENA_START_RANK, `${rankProg}%`, '#f2b84b'));
  } else if (mode === 'training') {
    const c = TRAINING_COURSES.find((x) => x.id === ui.trainingId) || TRAINING_COURSES[0];
    const check = validateTrainingParty(c.id, state.party.slots);
    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: `特殊訓練場・${c.name}` }),
      tag(c.ruleTag, c.isDummy ? 'is-syn' : 'is-warn')
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, c.enemies));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: `出撃規定: ${c.ruleDesc} ／ 報酬: ${c.rewardLabel}` }),
      el('div', { className: check.ok ? 'u-ok-txt' : 'u-warn-txt', text: check.ok ? '現在部隊: 出撃規定クリア（出撃可能）' : `現在部隊: 規定未達（${check.reason}）` }),
      el('div', { className: 'u-dim num', text: `木人最高DPS: ${formatNum(state.progress.bestDummyDps)}/s ／ 刻印${state.currencies.engraveMat} 紋章${state.currencies.crestMat} 聖脈${state.currencies.veinMat} 朱墨${state.currencies.tattooMat}` })
    ));
  } else {
    const op = ASSAULT_OPERATIONS.find((x) => x.id === ui.assaultId) || ASSAULT_OPERATIONS[0];
    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: op.name }),
      tag(`${op.squadCount}部隊リレー`, 'is-warn')
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, op.phases.map((p) => p.bossId)));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: op.desc }),
      el('div', { className: 'u-accent', text: state.progress.assaultClears[op.id] ? '初回制圧済（戦証周回・限定交換可）' : op.firstClearReward.label }),
      el('div', { className: 'u-dim', text: 'プリセットP1〜P3が各戦線へ順に出撃します' })
    ));
  }
  wrap.appendChild(brief);
  container.appendChild(wrap);
}

// ===== キャラタブ 上半分（陣形図・5軸SVGレーダー・実差分装備比較・ペット比較） =====
function renderCharUpper(container, app) {
  const { state, ui } = app;
  const wrap = el('div', { className: 'u-panel-col' });
  wrap.appendChild(renderResourceBar(state));

  if (ui.charSubTab === 'formation') {
    const summary = computePartySummary(state);
    const form = FORMATION_MAP[state.party.formationId];
    const card = el('div', { className: 'u-card is-grow' },
      el('div', { className: 'u-card-head' },
        el('span', { className: 'u-card-title', text: `陣形プレビュー・${form.name}` }),
        el('span', { className: 'u-power-badge num', text: `総戦力 ${formatNum(summary.totalPower)}` })
      ),
      el('div', { className: 'u-form-desc', text: form.desc })
    );
    const diorama = el('div', { className: 'u-diorama-grid' });
    const backCol = el('div', { className: 'u-diorama-col' }, el('div', { className: 'u-col-hdr', text: '後衛' }));
    const frontCol = el('div', { className: 'u-diorama-col' }, el('div', { className: 'u-col-hdr', text: '前衛' }));
    [3, 4, 5].forEach((idx) => backCol.appendChild(makeDioramaSlot(state, summary, idx)));
    [0, 1, 2].forEach((idx) => frontCol.appendChild(makeDioramaSlot(state, summary, idx)));
    diorama.appendChild(backCol);
    diorama.appendChild(frontCol);
    card.appendChild(diorama);

    const synBox = el('div', { className: 'u-syn-box' });
    if (summary.synergies.length > 0) {
      summary.synergies.slice(0, 3).forEach((s) => {
        synBox.appendChild(el('div', { className: 'u-syn-line is-on', text: `◆ ${s.name}: ${s.desc}` }));
      });
    } else {
      synBox.appendChild(el('div', { className: 'u-syn-line', text: '発動シナジーなし（同属性・同種族2体以上で共鳴）' }));
    }
    if (summary.near.length > 0) {
      const n = summary.near[0];
      synBox.appendChild(el('div', { className: 'u-syn-line is-near', text: `◇ あと1体で「${n.syn.name}」発動` }));
    }
    card.appendChild(synBox);
    wrap.appendChild(card);
    container.appendChild(wrap);
    return;
  }

  if (ui.charSubTab === 'pet') {
    const pid = ui.selectedPetId || state.party.petId || state.ownedPets[0];
    const pet = PET_MAP[pid];
    if (!pet) { container.appendChild(wrap); return; }
    const rar = RARITY_MAP[pet.rarity];
    const elDef = ELEMENT_MAP[pet.element];
    const owned = state.ownedPets.includes(pet.id);
    const active = state.party.petId === pet.id;
    const curSum = computePartySummary(state);
    const simSum = computePartySummary(state, null, null, pet.id);
    const powerDiff = simSum.totalPower - curSum.totalPower;

    const card = el('div', { className: 'u-card is-grow' },
      el('div', { className: 'u-char-hero' },
        createUnitEmblem({ element: pet.element, race: pet.race, rarity: pet.rarity, size: 58 }),
        el('div', { className: 'u-hero-info' },
          el('div', { className: 'u-hero-name-row' },
            tag(pet.rarity, 'is-rar', rar.color),
            el('span', { className: 'u-hero-name', text: pet.name }),
            active ? tag('同行中', 'is-syn') : owned ? tag('所持', '') : tag('未所持', 'is-dim')
          ),
          el('div', { className: 'u-hero-tags' },
            tag(`${elDef.label}属性`, '', elDef.color),
            tag(RACE_MAP[pet.race].label),
            tag(pet.obtainDetail)
          )
        )
      ),
      el('div', { className: 'u-skill-row' },
        el('div', { className: 'u-skill-head' }, tag('常時オーラ', 'is-syn'), el('span', { className: 'u-skill-name', text: pet.aura.label }))
      ),
      el('div', { className: 'u-skill-row' },
        el('div', { className: 'u-skill-head' },
          tag(`支援 ${pet.skill.interval}秒周期`, 'is-tier'),
          el('span', { className: 'u-skill-name', text: pet.skill.name }),
          tag(TARGET_SCOPES[pet.skill.scope]?.label || '全体', 'is-scope', TARGET_SCOPES[pet.skill.scope]?.color)
        ),
        el('div', { className: 'u-skill-desc', text: pet.skill.desc })
      ),
      el('div', { className: 'u-stat-grid is-3' },
        statCell('現在部隊戦力', formatNum(curSum.totalPower)),
        statCell('同行時戦力', formatNum(simSum.totalPower), true),
        statCell('増減差', active ? '同行中' : `${powerDiff >= 0 ? '+' : ''}${formatNum(powerDiff)}`)
      ),
      progressBarRow('ペット収集達成', state.ownedPets.length, 12, `${state.ownedPets.length}/12体`, elDef.color)
    );
    wrap.appendChild(card);
    container.appendChild(wrap);
    return;
  }

  const cid = ui.selectedCharId || Object.keys(state.roster)[0];
  const def = CHARACTER_MAP[cid];
  const cs = state.roster[cid];
  if (!def) { container.appendChild(wrap); return; }

  const rar = RARITY_MAP[def.rarity];
  const elDef = ELEMENT_MAP[def.element];
  const roleDef = ROLE_MAP[def.role];
  const st = computeCharacterStats(state, cid);
  const maxLv = getCharMaxLv(cid, cs?.door || 0);
  const shards = state.shards[cid] || 0;
  const doorLabel = cs && cs.door > 0 ? formatDoorStage(cs.door) : '扉未';

  const card = el('div', { className: 'u-card is-grow' });
  card.appendChild(el('div', { className: 'u-char-hero' },
    createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 46 }),
    el('div', { className: 'u-hero-info' },
      el('div', { className: 'u-hero-name-row' },
        tag(def.rarity, 'is-rar', rar.color),
        el('span', { className: 'u-hero-name', text: def.name }),
        el('span', { className: 'u-hero-lv num', text: cs ? `Lv.${cs.lv}/${maxLv}` : '未加入' }),
        el('span', { className: 'u-power-badge num', text: formatNum(st.power) })
      ),
      el('div', { className: 'u-hero-tags' },
        tag(elDef.label, '', elDef.color),
        tag(RACE_MAP[def.race].label),
        tag(roleDef.label, '', roleDef.color),
        tag(doorLabel, cs?.door > 0 ? 'is-syn' : ''),
        tag(`欠片${shards}`)
      )
    )
  ));

  if (ui.charSubTab === 'equip') {
    card.appendChild(el('div', { className: 'u-stat-grid' },
      statCell('HP', formatNum(st.hp)),
      statCell('ATK', formatNum(st.atk)),
      statCell('DEF', formatNum(st.def)),
      statCell('SPD', st.spd),
      statCell('会心', `${st.crit}%`)
    ));

    // 3部位スロット（全補正値を省略せず明示）
    const eqRow = el('div', { className: 'u-eq-slots' });
    for (const [sl, lbl] of [['weapon', '武器'], ['armor', '防具'], ['accessory', '装飾']]) {
      const uid = cs?.equip?.[sl];
      const item = uid ? state.equipment.find((e) => e.uid === uid) : null;
      const tpl = item ? EQUIP_TEMPLATE_MAP[item.templateId] : null;
      const ql = item ? QUALITY_MAP[item.quality] : null;
      const box = el('div', { className: 'u-eq-slot-card' });
      box.appendChild(el('div', { className: 'u-eq-slot-lbl', text: lbl }));
      if (item && tpl && ql) {
        const est = computeEquipStats(item);
        const statTxt = [
          est.atk ? `攻+${est.atk}` : '',
          est.def ? `防+${est.def}` : '',
          est.hp ? `HP+${est.hp}` : '',
          est.spd ? `速+${est.spd}` : '',
          est.crit ? `会+${est.crit}%` : ''
        ].filter(Boolean).join(' ');
        box.appendChild(el('div', { className: 'u-eq-slot-head' },
          createEquipEmblem(sl, ql.color, 20),
          el('span', { className: 'u-eq-slot-name', text: tpl.name })
        ));
        box.appendChild(el('div', { className: 'u-eq-slot-meta' },
          tag(ql.label, '', ql.color),
          el('span', { className: 'num', text: `+${item.lv}` })
        ));
        box.appendChild(el('div', { className: 'u-eq-stat-all num', text: statTxt }));
      } else {
        box.appendChild(el('div', { className: 'u-eq-empty', text: '未装備' }));
      }
      eqRow.appendChild(box);
    }
    card.appendChild(eqRow);

    // 選択中装備の差分比較パネル
    const selEq = ui.selectedEquipUid ? state.equipment.find((e) => e.uid === ui.selectedEquipUid) : null;
    if (selEq) {
      const tpl = EQUIP_TEMPLATE_MAP[selEq.templateId];
      const ql = QUALITY_MAP[selEq.quality];
      const curUid = cs?.equip?.[tpl.slot];
      const isSame = curUid === selEq.uid;
      const curEq = curUid ? state.equipment.find((e) => e.uid === curUid) : null;
      const newSt = computeEquipStats(selEq);
      const oldSt = curEq ? computeEquipStats(curEq) : { hp: 0, atk: 0, def: 0, spd: 0, crit: 0 };
      const diffTxt = isSame
        ? '現在このキャラが装備中です'
        : [
          ['HP', newSt.hp - oldSt.hp],
          ['ATK', newSt.atk - oldSt.atk],
          ['DEF', newSt.def - oldSt.def],
          ['SPD', newSt.spd - oldSt.spd],
          ['会心', newSt.crit - oldSt.crit]
        ].filter(([, d]) => d !== 0).map(([k, d]) => `${k}${d > 0 ? `+${d}` : d}`).join(' / ') || '能力差分なし';
      card.appendChild(el('div', { className: 'u-skill-row' },
        el('div', { className: 'u-skill-head' },
          tag(ql.label, '', ql.color),
          el('span', { className: 'u-skill-name', text: `${tpl.name}+${selEq.lv}` }),
          tag(tpl.sourceLabel)
        ),
        el('div', { className: 'u-skill-desc num', text: `変更時差分: ${diffTxt}` })
      ));
    }

    // セット効果状況
    const setWrap = el('div', { className: 'u-set-matrix' });
    if (st.activeSets.length > 0) {
      st.activeSets.forEach((as) => setWrap.appendChild(tag(`発動:${as.name}(${as.count}点)`, 'is-syn')));
    } else {
      setWrap.appendChild(el('span', { className: 'u-dim', text: `同セット2点/3点で効果発動（星鉄:${state.currencies.forgeDust}）` }));
    }
    card.appendChild(setWrap);
  } else {
    // 育成タブ上半分：5軸SVGレーダー + 実数値 + 副能力グリッド + 技構成(1行) + 5系統要約
    const radarRow = el('div', { className: 'u-radar-row' },
      createStatRadarSvg(st, elDef.color, 90),
      el('div', { className: 'u-radar-stats' },
        el('div', { className: 'u-stat-grid is-compact' },
          statCell('HP', formatNum(st.hp)),
          statCell('ATK', formatNum(st.atk)),
          statCell('DEF', formatNum(st.def)),
          statCell('SPD', st.spd),
          statCell('会心', `${st.crit}%`)
        ),
        el('div', { className: 'u-substat-grid num' },
          el('span', { text: `会ダメ+${Math.round(st.mod.critDmg * 100)}%` }),
          el('span', { text: `貫通+${Math.round(st.mod.penBonus * 100)}%` }),
          el('span', { text: `命中+${Math.round(st.mod.accBonus * 100)}%` }),
          el('span', { text: `耐性+${Math.round(st.mod.resBonus * 100)}%` }),
          el('span', { text: `回復+${Math.round(st.mod.healBonus * 100)}%` }),
          el('span', { text: `軽減-${Math.round(st.mod.dmgReduce * 100)}%` })
        )
      )
    );
    card.appendChild(radarRow);

    const skBox = el('div', { className: 'u-skills-list' });
    def.skills.forEach((sk, idx) => skBox.appendChild(skillRow(sk, idx, false)));
    if (def.passive) skBox.appendChild(passiveRow(def.passive));
    card.appendChild(skBox);

    const eng = cs ? ENGRAVING_MAP[cs.engravingId] : null;
    const tat = cs ? TATTOO_MAP[cs.tattooId] : null;
    const ga1 = cs ? GENERIC_ABILITY_MAP[cs.genericAbilities[0]] : null;
    const ga2 = cs && cs.door >= 3 ? GENERIC_ABILITY_MAP[cs.genericAbilities[1]] : null;
    card.appendChild(el('div', { className: 'u-growth-foot' },
      tag(`固有:${def.uniqueAbility.name}`),
      eng ? tag(`刻印:${eng.short}Lv${cs.engravingLv}`) : null,
      cs ? tag(`聖脈:${cs.veins.length}/12`) : null,
      tat && tat.id !== 'tat_none' ? tag(`刺青:${tat.short}`, 'is-warn') : null,
      ga1 ? tag(`汎用:${ga1.name}`) : null,
      ga2 ? tag(`汎用2:${ga2.name}`) : null,
      cs?.keepsakeUnlocked ? tag(`愛用:${def.keepsake.name}Lv${cs.keepsakeLv}`, 'is-syn') : null
    ));
  }

  wrap.appendChild(card);
  container.appendChild(wrap);
}

function makeDioramaSlot(state, summary, slotIdx) {
  const cid = state.party.slots[slotIdx];
  const box = el('div', { className: `u-diorama-slot ${cid ? 'is-filled' : ''}` });
  if (cid && CHARACTER_MAP[cid]) {
    const def = CHARACTER_MAP[cid];
    const st = summary.memberStats[cid];
    box.appendChild(createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 26 }));
    box.appendChild(el('div', { className: 'u-diorama-txt' },
      el('div', { className: 'u-diorama-name', text: def.name }),
      el('div', { className: 'u-diorama-sub num', text: `${ROLE_MAP[def.role].short} ${formatNum(st?.power || 0)}` })
    ));
  } else {
    box.appendChild(el('span', { className: 'u-mini-empty', text: `枠${slotIdx + 1} 空` }));
  }
  return box;
}

// ===== 召喚タブ 上半分 =====
function renderSummonUpper(container, app) {
  const wrap = el('div', { className: 'u-panel-col' });
  wrap.appendChild(renderResourceBar(app.state));

  if (app.ui.summonResults && !app.stageRenderer.summonAnim.active) {
    const res = app.ui.summonResults;
    const counts = { UR: 0, SSR: 0, SR: 0, R: 0, N: 0 };
    let newCount = 0;
    for (const r of res.results) {
      counts[r.char.rarity] = (counts[r.char.rarity] || 0) + 1;
      if (r.isNew) newCount += 1;
    }
    const summaryText = ['UR', 'SSR', 'SR', 'R', 'N'].filter((k) => counts[k] > 0).map((k) => `${k}×${counts[k]}`).join(' ');

    const card = el('div', { className: 'u-card is-grow' },
      el('div', { className: 'u-card-head' },
        el('span', { className: 'u-card-title', text: `星環召喚結果（新加入 ${newCount}体）` }),
        el('span', { className: 'u-accent num', text: summaryText })
      )
    );
    const grid = el('div', { className: `u-summon-grid ${res.results.length === 1 ? 'is-single' : ''}` });
    for (const item of res.results) {
      const c = item.char;
      const rar = RARITY_MAP[c.rarity];
      const isHigh = c.rarity === 'UR' || c.rarity === 'SSR';
      grid.appendChild(el('div', {
        className: `u-summon-cell is-rar-${c.rarity} ${isHigh ? 'is-high' : ''} ${item.isNew ? 'is-new' : ''}`,
        cssVars: { '--rar-c': rar.color }
      },
        item.isNew ? el('span', { className: 'u-new-ribbon', text: 'NEW' }) : null,
        createUnitEmblem({ element: c.element, race: c.race, role: c.role, rarity: c.rarity, size: res.results.length === 1 ? 56 : 32 }),
        el('div', { className: 'u-summon-name', text: c.name }),
        el('div', { className: 'u-summon-sub', text: item.isNew ? `${c.rarity} 新加入` : `欠片+${item.shardsGained}` })
      ));
    }
    card.appendChild(grid);
    if (res.bonusPet) {
      card.appendChild(el('div', { className: 'u-syn-line is-on', text: `★ 特別同行: ペット「${res.bonusPet.name}」加入！` }));
    } else {
      card.appendChild(el('div', { className: 'u-dim num', text: `UR確定天井まであと ${BATTLE_CONFIG.SUMMON_PITY_UR - app.state.progress.summonPity} 回` }));
    }
    wrap.appendChild(card);
  } else {
    const canvasBox = el('div', { className: 'u-canvas-box is-summon' }, app.stageCanvas);
    wrap.appendChild(canvasBox);
  }

  container.appendChild(wrap);
}

// ===== 図鑑タブ 上半分（紹介文はここ図鑑のみ厳密2行・固有アビ＆愛用品詳細記載） =====
function renderCodexUpper(container, app) {
  const { state, ui } = app;
  const wrap = el('div', { className: 'u-panel-col' });
  const card = el('div', { className: 'u-card is-grow is-codex-card' });

  if (ui.codexTab === 'char') {
    const def = CHARACTER_MAP[ui.codexItemId] || CHARACTER_MAP.kagura;
    const rar = RARITY_MAP[def.rarity];
    const elDef = ELEMENT_MAP[def.element];
    const roleDef = ROLE_MAP[def.role];
    const owned = Boolean(state.roster[def.id]);
    const ksStatLbl = STAT_LABEL_MAP[def.keepsake.stat] || '能力';
    const ksBonusPct = Math.round((def.keepsake.bonus || 0) * 100);

    card.appendChild(el('div', { className: 'u-char-hero is-tight' },
      createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 38 }),
      el('div', { className: 'u-hero-info' },
        el('div', { className: 'u-hero-name-row' },
          tag(def.rarity, 'is-rar', rar.color),
          el('span', { className: 'u-hero-name', text: def.name }),
          tag(owned ? '加入済' : '未加入', owned ? 'is-syn' : 'is-dim')
        ),
        el('div', { className: 'u-hero-tags' },
          tag(elDef.label, '', elDef.color),
          tag(RACE_MAP[def.race].label),
          tag(roleDef.label, '', roleDef.color),
          tag(OBTAIN_SOURCES[def.obtain]?.label || def.obtain)
        )
      )
    ));
    // 図鑑限定紹介文（厳密2行）
    card.appendChild(renderLoreBlock(`【記録】入手: ${def.obtainDetail}`, def.codexLore));
    // 基礎能力
    card.appendChild(el('div', { className: 'u-stat-grid is-compact' },
      statCell('基礎HP', def.stats.hp),
      statCell('基礎ATK', def.stats.atk),
      statCell('基礎DEF', def.stats.def),
      statCell('基礎SPD', def.stats.spd),
      statCell('基礎会心', `${def.stats.crit}%`)
    ));
    // 技（必ず1行詳細）＋固有アビリティ詳細＋愛用品詳細
    const skBox = el('div', { className: 'u-skills-list is-codex-skills' });
    def.skills.forEach((sk, idx) => skBox.appendChild(skillRow(sk, idx, false)));
    if (def.passive) skBox.appendChild(passiveRow(def.passive));
    skBox.appendChild(el('div', { className: 'u-skill-row is-unique' },
      el('div', { className: 'u-skill-head' },
        tag('固有アビ', 'is-syn'),
        el('span', { className: 'u-skill-name', text: def.uniqueAbility.name })
      ),
      el('div', { className: 'u-skill-desc', text: def.uniqueAbility.desc })
    ));
    skBox.appendChild(el('div', { className: 'u-skill-row is-keepsake' },
      el('div', { className: 'u-skill-head' },
        tag('愛用品', 'is-tier'),
        el('span', { className: 'u-skill-name', text: def.keepsake.name }),
        el('span', { className: 'u-skill-mul num', text: `扉Ⅱ/${ksStatLbl}+${ksBonusPct}%` })
      ),
      el('div', { className: 'u-skill-desc', text: `特効: ${def.keepsake.perk}` })
    ));
    card.appendChild(skBox);
  } else if (ui.codexTab === 'enemy') {
    const def = ENEMY_MAP[ui.codexItemId] || ENEMY_MAP.e_ash_knight;
    const elDef = ELEMENT_MAP[def.element];
    const roleDef = ROLE_MAP[def.role];
    const seen = Boolean(state.progress.discoveredEnemies[def.id]);
    const weakEls = ELEMENTS.filter((e) => getElementMultiplier(e.id, def.element) >= 1.2).map((e) => e.label).join('・') || 'なし';
    const resEls = ELEMENTS.filter((e) => getElementMultiplier(e.id, def.element) <= 0.85).map((e) => e.label).join('・') || 'なし';

    card.appendChild(el('div', { className: 'u-char-hero' },
      createUnitEmblem({ element: def.element, race: def.race, role: def.role, isBoss: def.isBoss, size: 46 }),
      el('div', { className: 'u-hero-info' },
        el('div', { className: 'u-hero-name-row' },
          tag(def.isBoss ? 'BOSS' : '通常', def.isBoss ? 'is-warn' : ''),
          el('span', { className: 'u-hero-name', text: def.name }),
          tag(seen ? '遭遇済' : '未遭遇', seen ? 'is-syn' : 'is-dim')
        ),
        el('div', { className: 'u-hero-tags' },
          tag(`${elDef.label}属性`, '', elDef.color),
          tag(RACE_MAP[def.race].label),
          tag(roleDef.label, '', roleDef.color),
          tag(`弱点:${weakEls}`, 'is-warn'),
          tag(`耐性:${resEls}`)
        )
      )
    ));
    card.appendChild(renderLoreBlock('【敵性記録】固有戦技2種', def.codexLore));
    card.appendChild(el('div', { className: 'u-radar-row' },
      createStatRadarSvg(def.stats, elDef.color, 80),
      el('div', { className: 'u-radar-stats' },
        el('div', { className: 'u-stat-grid is-compact' },
          statCell('HP', formatNum(def.stats.hp)),
          statCell('ATK', def.stats.atk),
          statCell('DEF', def.stats.def),
          statCell('SPD', def.stats.spd),
          statCell('会心', `${def.stats.crit}%`)
        ),
        el('div', { className: 'u-dim', text: def.isBoss ? `ボス特性: ブレイク値${def.breakMax} ／ HP65%・30%で形態強化` : '通常敵性: 凍結・気絶・沈黙などの行動阻害が有効' })
      )
    ));
    const skBox = el('div', { className: 'u-skills-list' });
    def.skills.forEach((sk, idx) => skBox.appendChild(skillRow(sk, idx, true)));
    card.appendChild(skBox);
  } else if (ui.codexTab === 'pet') {
    const pet = PET_MAP[ui.codexItemId] || PET_MAP.p_ember_fox;
    const rar = RARITY_MAP[pet.rarity];
    const elDef = ELEMENT_MAP[pet.element];
    const owned = state.ownedPets.includes(pet.id);
    card.appendChild(el('div', { className: 'u-char-hero' },
      createUnitEmblem({ element: pet.element, race: pet.race, rarity: pet.rarity, size: 50 }),
      el('div', { className: 'u-hero-info' },
        el('div', { className: 'u-hero-name-row' },
          tag(pet.rarity, 'is-rar', rar.color),
          el('span', { className: 'u-hero-name', text: pet.name }),
          tag(owned ? '所持済' : '未所持', owned ? 'is-syn' : 'is-dim')
        ),
        el('div', { className: 'u-hero-tags' },
          tag(`${elDef.label}属性`, '', elDef.color),
          tag(RACE_MAP[pet.race].label),
          tag(pet.obtainDetail)
        )
      )
    ));
    card.appendChild(renderLoreBlock('【随伴記録】', pet.codexLore));
    card.appendChild(el('div', { className: 'u-skill-row' },
      el('div', { className: 'u-skill-head' }, tag('常時オーラ', 'is-syn'), el('span', { className: 'u-skill-name', text: pet.aura.label })),
      el('div', { className: 'u-skill-desc', text: '編成へ同行させている間、味方全員に常時適用。' })
    ));
    card.appendChild(el('div', { className: 'u-skill-row' },
      el('div', { className: 'u-skill-head' },
        tag(`自動支援 ${pet.skill.interval}秒`, 'is-tier'),
        el('span', { className: 'u-skill-name', text: pet.skill.name }),
        tag(TARGET_SCOPES[pet.skill.scope]?.label || '全体', 'is-scope', TARGET_SCOPES[pet.skill.scope]?.color)
      ),
      el('div', { className: 'u-skill-desc', text: pet.skill.desc })
    ));
    card.appendChild(progressBarRow('ペット図鑑収集', state.ownedPets.length, 12, `${state.ownedPets.length}/12体`, rar.color));
  } else {
    // 装備図鑑（5品質スケーリング比較表＋セット詳細＋厳密2行紹介文）
    const tpl = EQUIP_TEMPLATE_MAP[ui.codexItemId] || EQUIP_TEMPLATE_MAP.eq_crimson_blade;
    const setDef = tpl.setId ? EQUIP_SETS[tpl.setId] : null;
    const srcColor = tpl.source === 'raid' ? '#e04f47' : tpl.source === 'arena' ? '#f2b84b' : '#4ea7f0';
    const found = Boolean(state.progress.discoveredEquip?.[tpl.id]);
    const foundCount = Object.keys(state.progress.discoveredEquip || {}).length;

    card.appendChild(el('div', { className: 'u-char-hero is-tight' },
      createEquipEmblem(tpl.slot, srcColor, 42),
      el('div', { className: 'u-hero-info' },
        el('div', { className: 'u-hero-name-row' },
          el('span', { className: 'u-hero-name', text: tpl.name }),
          tag(found ? '入手済' : '未発見', found ? 'is-syn' : 'is-dim')
        ),
        el('div', { className: 'u-hero-tags' },
          tag(tpl.slot === 'weapon' ? '武器' : tpl.slot === 'armor' ? '防具' : '装飾'),
          tag(tpl.sourceLabel, '', srcColor),
          setDef ? tag(`セット:${setDef.name}`, 'is-syn') : tag('単独名品')
        )
      )
    ));
    card.appendChild(renderLoreBlock('【武具記録】品質別性能一覧', tpl.codexLore));

    // 5品質スケーリング表
    const qTable = el('div', { className: 'u-q-table' });
    for (const q of EQUIP_QUALITIES) {
      const sim = computeEquipStats({ templateId: tpl.id, quality: q.id, lv: 1 });
      const vals = [
        sim.atk ? `攻${sim.atk}` : '',
        sim.def ? `防${sim.def}` : '',
        sim.hp ? `HP${sim.hp}` : '',
        sim.spd ? `速${sim.spd}` : '',
        sim.crit ? `会${sim.crit}%` : ''
      ].filter(Boolean).join(' ');
      qTable.appendChild(el('div', { className: 'u-q-row' },
        el('span', { className: 'q-badge', cssVars: { '--q-c': q.color }, text: q.label }),
        el('span', { className: 'u-q-rate num', text: `${q.weight}%` }),
        el('span', { className: 'u-q-vals num', text: vals })
      ));
    }
    card.appendChild(qTable);

    if (setDef) {
      card.appendChild(el('div', { className: 'u-skill-row' },
        el('div', { className: 'u-skill-desc', text: `2点: ${setDef.bonus2.label} ／ 3点: ${setDef.bonus3.label}` })
      ));
    }
    card.appendChild(progressBarRow('装備図鑑収集', foundCount, EQUIP_TEMPLATES.length, `${foundCount}/${EQUIP_TEMPLATES.length}種`, srcColor));
  }

  wrap.appendChild(card);
  container.appendChild(wrap);
}

// ===== 設定タブ 上半分（戦績ダッシュボード：闘技場1行独立レイアウト＆メタ表記ゼロ） =====
function renderSettingsUpper(container, app) {
  const { state, ui } = app;
  const wrap = el('div', { className: 'u-panel-col' });
  const card = el('div', { className: 'u-card is-grow' });

  if (ui.settingsSubTab === 'help') {
    card.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: '戦術早見表・属性相性' }),
      tag('戦術書', 'is-syn')
    ));
    card.appendChild(el('div', { className: 'u-help-diagram' },
      el('div', { className: 'u-match-line', text: '炎 ▶(1.3倍)▶ 風 ▶(1.3倍)▶ 水 ▶(1.3倍)▶ 炎' }),
      el('div', { className: 'u-match-line is-gold', text: '光 ◀▶(相互1.25倍)◀▶ 闇 ／ 無(常時1.05倍)' })
    ));
    card.appendChild(el('div', { className: 'u-stat-grid is-4' },
      statCell('属性有利', '1.30倍'),
      statCell('光闇相克', '1.25倍'),
      statCell('ボス崩壊', '1.50倍'),
      statCell('扉上限', '扉Ⅴ')
    ));
    card.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: '・弱点攻撃やCC技でボスのブレイク値を削ると2.6秒崩壊(被ダメ1.5倍)' }),
      el('div', { text: '・通常領域の周回で標準武具が集まり、自動売却で金貨と星鉄へ還元可能' }),
      el('div', { text: '・訓練場は出撃規定を満たす部隊編成で各種鍛錬素材を効率よく獲得可能' }),
      el('div', { className: 'u-accent', text: '・闘技場は1勝毎に50〜150位ずつ昇格し、節目で限定英霊や霊獣が加入' })
    ));
  } else {
    const ownedChars = Object.keys(state.roster).length;
    const seenEnemies = Object.keys(state.progress.discoveredEnemies).length;
    const seenEquip = Object.keys(state.progress.discoveredEquip || {}).length;
    const normalCleared = state.progress.normalCleared || 0;
    const totalTower = (state.progress.tower.tower_1 || 0) + (state.progress.tower.tower_2 || 0) + (state.progress.tower.tower_3 || 0);
    const totalRaid = Object.values(state.progress.raidClears || {}).reduce((s, v) => s + v, 0);
    const totalAssault = Object.keys(state.progress.assaultClears || {}).length;
    const codexCur = ownedChars + seenEnemies + state.ownedPets.length + seenEquip;
    const codexMax = 30 + 24 + 12 + EQUIP_TEMPLATES.length;

    card.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: '遠征戦績・踏破台帳' }),
      tag('記録正常', 'is-syn')
    ));
    // 4列基本戦績（全セル確実に1行）
    card.appendChild(el('div', { className: 'u-stat-grid is-4' },
      statCell('総戦闘', formatNum(state.progress.totalBattles)),
      statCell('総勝利', formatNum(state.progress.totalWins)),
      statCell('木人計測', formatNum(state.progress.dummyRuns || 0)),
      statCell('最高DPS', formatNum(state.progress.bestDummyDps))
    ));
    // 闘技場順位は横長1行専用帯（1,000,000位でも絶対に2行化しない）
    card.appendChild(el('div', { className: 'u-arena-rank-strip' },
      el('div', { className: 'u-rank-pill' },
        el('span', { className: 'u-stat-lbl', text: '闘技場 最高' }),
        el('span', { className: 'u-rank-val num is-gold', text: formatRank(state.progress.arenaBestRank) })
      ),
      el('div', { className: 'u-rank-pill' },
        el('span', { className: 'u-stat-lbl', text: '闘技場 現在' }),
        el('span', { className: 'u-rank-val num', text: formatRank(state.progress.arenaRank) })
      )
    ));
    card.appendChild(el('div', { className: 'u-prog-group' },
      progressBarRow('通常領域 踏破 (Ⅰ〜Ⅹ)', normalCleared, TOTAL_NORMAL_STAGES, `${normalCleared}/${TOTAL_NORMAL_STAGES}`, '#4ea7f0'),
      progressBarRow('塔 踏破進行 (Ⅰ〜Ⅲ)', totalTower, 300, `${totalTower}/300F`, '#e04f47'),
      progressBarRow('レイド討伐進度', totalRaid, 20, `${totalRaid}/20段階`, '#ff8a5b'),
      progressBarRow('総力戦 制圧作戦', totalAssault, 3, `${totalAssault}/3作戦`, '#b474ff'),
      progressBarRow('総合図鑑 収集率', codexCur, codexMax, `${codexCur}/${codexMax}`, '#d4af68')
    ));
    card.appendChild(el('div', { className: 'u-sec-foot' },
      tag(`仲間 ${ownedChars}/30`),
      tag(`霊獣 ${state.ownedPets.length}/12`),
      tag(`武具 ${seenEquip}/${EQUIP_TEMPLATES.length}`),
      tag('自動記録済', 'is-syn')
    ));
    if (app.integrityNotice) {
      card.appendChild(el('div', { className: 'u-warn-txt', text: app.integrityNotice }));
    }
  }
  wrap.appendChild(card);
  container.appendChild(wrap);
}

// ===== チュートリアル上半分（世界観に沿った遠征基礎手引き） =====
function renderTutorialUpper(container, app) {
  const steps = [
    {
      title: '遠征部隊と陣形の布陣',
      body: '「キャラ」では前衛3枠・後衛3枠の計6枠へ仲間を配置できます。陣形を切り替えて前衛の守りと後衛の火力を引き出し、同属性・同種族の共鳴シナジーを発動させましょう。'
    },
    {
      title: '属性相性とボスブレイク',
      body: '炎は風に、風は水に、水は炎に1.3倍の有利を持ち、光と闇は互いに1.25倍の弱点を突きます。弱点攻撃や行動阻害でボスのブレイク値を削り切ると、2.6秒間崩壊して大ダメージの好機が生まれます。'
    },
    {
      title: '五系統の秘儀と武具鍛錬',
      body: '刻印・紋章・聖脈・刺青・扉（扉Ⅰ〜扉Ⅴ）の五系統で同じ仲間も自在に特化できます。通常領域で手に入る武具は品質とセット効果で部隊を底上げし、不要品は自動売却で金貨と星鉄に還元できます。'
    },
    {
      title: '六つの戦線へ踏み出せ',
      body: '武具収集の通常領域、百層の尖塔、限定武具の巨獣レイド、一歩ずつ頂点を目指す闘技場、出撃規定に挑む特殊訓練場、複数部隊の総力戦。まずは星環召喚で仲間を迎え、領域Ⅰから進軍しましょう。'
    }
  ];
  const idx = Math.max(0, Math.min(steps.length - 1, app.ui.tutorialStep || 0));
  const st = steps[idx];
  const wrap = el('div', { className: 'u-panel-col' },
    el('div', { className: 'u-card is-grow is-tutorial' },
      el('div', { className: 'u-card-head' },
        el('span', { className: 'u-card-title', text: `案内 ${idx + 1}/${steps.length}・${st.title}` }),
        tag('遠征手引き', 'is-syn')
      ),
      el('div', { className: 'u-tut-body', text: st.body }),
      el('div', { className: 'u-tut-dots' },
        ...steps.map((_, i) => el('span', { className: `u-tut-dot ${i === idx ? 'is-active' : ''}` }))
      )
    )
  );
  container.appendChild(wrap);
}

export function renderUpperStage(container, app) {
  clearNode(container);
  if (app.screen === 'title') {
    renderTitleUpper(container, app);
    return;
  }
  if (app.ui.showTutorial) {
    renderTutorialUpper(container, app);
    return;
  }
  if (app.battle) {
    renderBattleUpperStructure(container, app);
    updateBattleUpperDynamic(container, app);
    return;
  }
  switch (app.ui.tab) {
    case 'sortie': renderSortieUpper(container, app); break;
    case 'char': renderCharUpper(container, app); break;
    case 'summon': renderSummonUpper(container, app); break;
    case 'codex': renderCodexUpper(container, app); break;
    case 'settings': renderSettingsUpper(container, app); break;
    default: renderSortieUpper(container, app);
  }
}
