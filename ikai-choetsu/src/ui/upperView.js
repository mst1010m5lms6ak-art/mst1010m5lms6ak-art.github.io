// 画面上半分（完全閲覧専用：pointer-events: none、高密度ビジュアル＆空白ゼロ設計）
import {
  RARITY_MAP, ELEMENT_MAP, ELEMENTS, RACE_MAP, ROLE_MAP, OBTAIN_SOURCES,
  TARGET_SCOPES, QUALITY_MAP, EQUIP_QUALITIES, BATTLE_CONFIG,
  getElementMultiplier, formatNum, formatRank
} from '../config/constants.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { ENEMY_MAP } from '../data/enemies.js';
import { PET_MAP } from '../data/pets.js';
import { EQUIP_TEMPLATES, EQUIP_TEMPLATE_MAP, EQUIP_SETS } from '../data/equipment.js';
import {
  FORMATION_MAP, ENGRAVING_MAP, TATTOO_MAP, GENERIC_ABILITY_MAP
} from '../data/growth.js';
import {
  TOWERS, RAIDS, TRAINING_COURSES, ASSAULT_OPERATIONS,
  buildTowerEncounter, getArenaOpponents
} from '../data/contents.js';
import {
  computePartySummary, computeCharacterStats, computeEquipStats, getCharMaxLv
} from '../core/state.js';
import { el, clearNode } from '../security/integrity.js';
import { createUnitEmblem, createEquipEmblem, createStatRadarSvg } from './emblem.js';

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
  const topTower = app.state.progress.tower.tower_1 || 0;
  const wrap = el('div', { className: 'u-title-stage' },
    el('div', { className: 'u-title-crest' },
      createUnitEmblem({ element: 'light', race: 'god', role: 'dealer', rarity: 'UR', size: 76 })
    ),
    el('div', { className: 'u-title-sub', text: 'CROSS-REALM TACTICAL AUTO RPG' }),
    el('h1', { className: 'u-title-logo', text: '異界超越' }),
    el('div', { className: 'u-title-rule' }),
    el('div', { className: 'u-title-meta' },
      tag(`仲間 ${ownedCount}/30`),
      tag(`塔Ⅰ ${topTower}F`),
      tag(`闘技場 ${formatRank(app.state.progress.arenaRank)}`)
    ),
    el('div', { className: 'u-title-note', text: '上画面:閲覧専用 ／ 下画面のみで全操作完結' })
  );
  container.appendChild(wrap);
}

// ===== 戦闘中 上半分 =====
export function renderBattleUpperStructure(container, app) {
  const b = app.battle;
  const wrap = el('div', { className: 'u-battle-wrap' });

  const head = el('div', { className: 'u-b-head' },
    el('span', { className: 'u-b-title', text: b.encounter.title }),
    el('span', { className: 'u-b-wave num', dataset: { bind: 'wave' }, text: `WAVE 1/${b.totalWaves}` }),
    el('span', { className: 'u-b-time num', dataset: { bind: 'time' }, text: '00.0s' }),
    el('span', { className: 'u-b-spd num', dataset: { bind: 'spd' }, text: `${b.speed}x` })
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
  const spdEl = q('spd');
  if (spdEl) spdEl.textContent = `${b.speed}x`;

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

// ===== 出撃タブ 上半分（敵プレビュー＋相性判定＋報酬見通しで高密度化） =====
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
  if (mode === 'tower') {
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
      el('div', { text: `標的: ${boss.name}（ブレイク値 ${boss.breakMax}・フェーズ2段階）` }),
      el('div', { className: 'u-accent', text: r.desc }),
      el('div', { className: 'u-dim', text: 'レイド限定装備確定ドロップ・高難度ほど神工品質率上昇' })
    ));
  } else if (mode === 'arena') {
    const opps = getArenaOpponents(state.progress.arenaRank);
    const midOpp = opps[1] || opps[0];
    const rankProg = Math.round((1 - Math.log10(Math.max(1, state.progress.arenaBestRank)) / 6) * 100);
    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: '覇道闘技場（試練隊戦）' }),
      el('span', { className: 'u-accent num', text: formatRank(state.progress.arenaRank) })
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, midOpp.members.map((m) => m.id)));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: `最高到達: ${formatRank(state.progress.arenaBestRank)} ／ 1,000,000位から1位へ` }),
      el('div', { className: 'u-accent', text: '節目到達で闘技場限定キャラ・ペット加入＆限定装備ドロップ' })
    ));
    brief.appendChild(progressBarRow('頂点到達度', rankProg, 100, `${rankProg}%`, '#f2b84b'));
  } else if (mode === 'training') {
    const c = TRAINING_COURSES.find((x) => x.id === ui.trainingId) || TRAINING_COURSES[0];
    brief.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: `特殊訓練場・${c.name}` }),
      tag(c.rewardLabel, 'is-syn')
    ));
    brief.appendChild(renderEnemyPreviewStrip(state, c.enemies));
    brief.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: c.isDummy ? '30秒間で部隊の総与ダメ・実戦DPS・スキル内訳を計測します。' : `育成素材「${c.rewardLabel}」と金貨・装備を安定獲得できます。` }),
      el('div', { className: 'u-accent num', text: `直近木人DPS: ${formatNum(state.progress.lastDummyDps)}/s ／ 最高: ${formatNum(state.progress.bestDummyDps)}/s` }),
      el('div', { className: 'u-dim', text: `所持素材: 刻印石${state.currencies.engraveMat} / 紋章片${state.currencies.crestMat} / 聖脈露${state.currencies.veinMat} / 朱墨${state.currencies.tattooMat}` })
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

// ===== キャラタブ 上半分（5軸SVGレーダー・実差分装備比較・ペット部隊増強試算） =====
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
        tag(`扉${cs ? cs.door : 0}/5`),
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

    // 選択中装備の差分比較パネル（自身装備中は差分ゼロとして正しく表示）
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
      setWrap.appendChild(el('span', { className: 'u-dim', text: '同セット2点/3点でセット効果発動（星鉄:' + state.currencies.forgeDust + '）' }));
    }
    card.appendChild(setWrap);
  } else {
    // 育成タブ上半分：5軸SVGレーダー + 実数値 + 副能力グリッド + 技構成 + 5系統要約
    const radarRow = el('div', { className: 'u-radar-row' },
      createStatRadarSvg(st, elDef.color, 94),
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

// ===== 召喚タブ 上半分（レアリティ集計帯＋NEWリボン＋UR/SSR二重金枠演出） =====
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

// ===== 図鑑タブ 上半分（紹介文はここ図鑑のみ！＋空白ゼロ高密度表示） =====
function renderCodexUpper(container, app) {
  const { state, ui } = app;
  const wrap = el('div', { className: 'u-panel-col' });
  const card = el('div', { className: 'u-card is-grow' });

  if (ui.codexTab === 'char') {
    const def = CHARACTER_MAP[ui.codexItemId] || CHARACTER_MAP.kagura;
    const rar = RARITY_MAP[def.rarity];
    const elDef = ELEMENT_MAP[def.element];
    const roleDef = ROLE_MAP[def.role];
    const owned = Boolean(state.roster[def.id]);
    card.appendChild(el('div', { className: 'u-char-hero' },
      createUnitEmblem({ element: def.element, race: def.race, role: def.role, rarity: def.rarity, size: 46 }),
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
    // 図鑑限定紹介文
    card.appendChild(el('div', { className: 'u-codex-lore' },
      el('div', { className: 'u-lore-hdr', text: `【記録】入手: ${def.obtainDetail}` }),
      el('div', { className: 'u-lore-txt', text: def.codexLore })
    ));
    // 基礎能力＋固有アビ＋愛用品（上半分余白を価値あるデータで満たす）
    card.appendChild(el('div', { className: 'u-stat-grid' },
      statCell('基礎HP', def.stats.hp),
      statCell('基礎ATK', def.stats.atk),
      statCell('基礎DEF', def.stats.def),
      statCell('基礎SPD', def.stats.spd),
      statCell('基礎会心', `${def.stats.crit}%`)
    ));
    const skBox = el('div', { className: 'u-skills-list' });
    def.skills.forEach((sk, idx) => skBox.appendChild(skillRow(sk, idx, false)));
    if (def.passive) skBox.appendChild(passiveRow(def.passive));
    card.appendChild(skBox);
    card.appendChild(el('div', { className: 'u-growth-foot' },
      tag(`固有:${def.uniqueAbility.name}`),
      tag(`愛用品:${def.keepsake.name}`, 'is-syn')
    ));
  } else if (ui.codexTab === 'enemy') {
    const def = ENEMY_MAP[ui.codexItemId] || ENEMY_MAP.e_ash_knight;
    const elDef = ELEMENT_MAP[def.element];
    const roleDef = ROLE_MAP[def.role];
    const seen = Boolean(state.progress.discoveredEnemies[def.id]);
    const weakEls = ELEMENTS.filter((e) => getElementMultiplier(e.id, def.element) >= 1.2).map((e) => e.label).join('・') || 'なし';
    const resEls = ELEMENTS.filter((e) => getElementMultiplier(e.id, def.element) <= 0.85).map((e) => e.label).join('・') || 'なし';

    card.appendChild(el('div', { className: 'u-char-hero' },
      createUnitEmblem({ element: def.element, race: def.race, role: def.role, isBoss: def.isBoss, size: 48 }),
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
    card.appendChild(el('div', { className: 'u-codex-lore' },
      el('div', { className: 'u-lore-hdr', text: '【敵性記録】レアリティなし・固有技2種' }),
      el('div', { className: 'u-lore-txt', text: def.codexLore })
    ));
    card.appendChild(el('div', { className: 'u-radar-row' },
      createStatRadarSvg(def.stats, elDef.color, 84),
      el('div', { className: 'u-radar-stats' },
        el('div', { className: 'u-stat-grid is-compact' },
          statCell('HP', formatNum(def.stats.hp)),
          statCell('ATK', def.stats.atk),
          statCell('DEF', def.stats.def),
          statCell('SPD', def.stats.spd),
          statCell('会心', `${def.stats.crit}%`)
        ),
        el('div', { className: 'u-dim', text: def.isBoss ? `ボス特性: ブレイク値${def.breakMax} ／ HP65%・30%で形態強化` : '通常敵: CC(凍結・気絶・沈黙)が通常通り有効' })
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
      createUnitEmblem({ element: pet.element, race: pet.race, rarity: pet.rarity, size: 54 }),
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
    card.appendChild(el('div', { className: 'u-codex-lore' },
      el('div', { className: 'u-lore-hdr', text: '【随伴記録】' }),
      el('div', { className: 'u-lore-txt', text: pet.codexLore })
    ));
    card.appendChild(el('div', { className: 'u-skill-row' },
      el('div', { className: 'u-skill-head' }, tag('常時オーラ', 'is-syn'), el('span', { className: 'u-skill-name', text: pet.aura.label })),
      el('div', { className: 'u-skill-desc', text: '編成へ同行させている間、味方全員に常時適用されます。' })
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
    // 装備図鑑（5品質スケーリング比較表＋セット詳細＋紹介文）
    const tpl = EQUIP_TEMPLATE_MAP[ui.codexItemId] || EQUIP_TEMPLATE_MAP.eq_crimson_blade;
    const setDef = tpl.setId ? EQUIP_SETS[tpl.setId] : null;
    const srcColor = tpl.source === 'raid' ? '#e04f47' : tpl.source === 'arena' ? '#f2b84b' : '#4ea7f0';
    const found = Boolean(state.progress.discoveredEquip?.[tpl.id]);
    const foundCount = Object.keys(state.progress.discoveredEquip || {}).length;

    card.appendChild(el('div', { className: 'u-char-hero' },
      createEquipEmblem(tpl.slot, srcColor, 46),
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
    card.appendChild(el('div', { className: 'u-codex-lore' },
      el('div', { className: 'u-lore-hdr', text: '【武具記録】品質別性能（ランダム厳選なし）' }),
      el('div', { className: 'u-lore-txt', text: tpl.codexLore })
    ));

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

// ===== 設定タブ 上半分（5コンテンツ制覇ダッシュボード＋改行崩れゼロ） =====
function renderSettingsUpper(container, app) {
  const { state, ui } = app;
  const wrap = el('div', { className: 'u-panel-col' });
  const card = el('div', { className: 'u-card is-grow' });

  if (ui.settingsSubTab === 'help') {
    card.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: '戦術早見表・属性相性' }),
      tag('閲覧専用', 'is-syn')
    ));
    card.appendChild(el('div', { className: 'u-help-diagram' },
      el('div', { className: 'u-match-line', text: '炎 ▶(1.3倍)▶ 風 ▶(1.3倍)▶ 水 ▶(1.3倍)▶ 炎' }),
      el('div', { className: 'u-match-line is-gold', text: '光 ◀▶(相互1.25倍)◀▶ 闇 ／ 無(常時1.05倍)' })
    ));
    card.appendChild(el('div', { className: 'u-stat-grid' },
      statCell('タップ', '基本選択'),
      statCell('ドラッグ', '編成配置'),
      statCell('スワイプ', '詳細送り'),
      statCell('戦闘速度', '1x〜3x'),
      statCell('上半分', '閲覧専用')
    ));
    card.appendChild(el('div', { className: 'u-brief-body' },
      el('div', { text: '・弱点攻撃やCC技でボスのブレイク値を削ると2.6秒崩壊(被ダメ1.5倍)' }),
      el('div', { text: '・装備は品質(並<良<優<極<神工)で基礎性能が上昇。サブ厳選不要' }),
      el('div', { text: '・キャラ・敵・ペット・武具の背景記録は「図鑑」タブ限定掲載' }),
      el('div', { className: 'u-accent', text: '・戦闘中は編成保護のため下部5タブ移動を自動ロックします' })
    ));
  } else {
    const ownedChars = Object.keys(state.roster).length;
    const seenEnemies = Object.keys(state.progress.discoveredEnemies).length;
    const seenEquip = Object.keys(state.progress.discoveredEquip || {}).length;
    const totalTower = (state.progress.tower.tower_1 || 0) + (state.progress.tower.tower_2 || 0) + (state.progress.tower.tower_3 || 0);
    const totalRaid = Object.values(state.progress.raidClears || {}).reduce((s, v) => s + v, 0);
    const totalAssault = Object.keys(state.progress.assaultClears || {}).length;
    const codexCur = ownedChars + seenEnemies + state.ownedPets.length + seenEquip;
    const codexMax = 30 + 24 + 12 + EQUIP_TEMPLATES.length;

    card.appendChild(el('div', { className: 'u-card-head' },
      el('span', { className: 'u-card-title', text: '遠征戦績・データ保護状態' }),
      tag('HMAC保護正常', 'is-syn')
    ));
    card.appendChild(el('div', { className: 'u-stat-grid' },
      statCell('総戦闘', formatNum(state.progress.totalBattles)),
      statCell('総勝利', formatNum(state.progress.totalWins)),
      statCell('木人計測', formatNum(state.progress.dummyRuns || 0)),
      statCell('最高DPS', formatNum(state.progress.bestDummyDps)),
      statCell('闘技場', formatRank(state.progress.arenaBestRank))
    ));
    card.appendChild(el('div', { className: 'u-prog-group' },
      progressBarRow('塔 踏破進行 (Ⅰ〜Ⅲ)', totalTower, 300, `${totalTower}/300F`, '#e04f47'),
      progressBarRow('レイド討伐進度', totalRaid, 20, `${totalRaid}/20段階`, '#ff8a5b'),
      progressBarRow('総力戦 制圧作戦', totalAssault, 3, `${totalAssault}/3作戦`, '#b474ff'),
      progressBarRow('総合図鑑 収集率', codexCur, codexMax, `${codexCur}/${codexMax}`, '#d4af68')
    ));
    card.appendChild(el('div', { className: 'u-sec-foot' },
      tag('HMAC-SHA256署名'),
      tag('自動バックアップ'),
      tag('オフラインPWA対応')
    ));
    if (app.integrityNotice) {
      card.appendChild(el('div', { className: 'u-warn-txt', text: app.integrityNotice }));
    }
  }
  wrap.appendChild(card);
  container.appendChild(wrap);
}

// ===== チュートリアル上半分 =====
function renderTutorialUpper(container, app) {
  const steps = [
    {
      title: '片手完結の二層インターフェース',
      body: '画面の上半分は戦場と情報の閲覧専用です。編成・育成・出撃・図鑑など、すべての操作は画面の下半分だけで完結します。'
    },
    {
      title: '陣形ドラッグ＆シナジー構築',
      body: '「キャラ」タブでは編成と育成を一体で行えます。前衛・後衛の6枠へドラッグ＆ドロップまたはタップで配置し、属性・種族シナジーを発動させましょう。'
    },
    {
      title: '5系統の自由育成と完全フルオート',
      body: '刻印・紋章・聖脈・刺青・扉の5系統で同じ仲間でも全く異なる役割へ育成可能。戦闘は完全フルオート（1x〜3x）で進行し、詳細DPSメーターで成果を分析できます。'
    },
    {
      title: '5つのやり込み戦線へ',
      body: '100F制の塔・限定装備のレイド・100万位から頂点を目指す闘技場・素材と木人検証の訓練場・複数部隊で挑む総力戦。まずは星晶で召喚し、塔Ⅰから踏み出しましょう。'
    }
  ];
  const idx = Math.max(0, Math.min(steps.length - 1, app.ui.tutorialStep || 0));
  const st = steps[idx];
  const wrap = el('div', { className: 'u-panel-col' },
    el('div', { className: 'u-card is-grow is-tutorial' },
      el('div', { className: 'u-card-head' },
        el('span', { className: 'u-card-title', text: `案内 ${idx + 1}/${steps.length}・${st.title}` }),
        tag('基礎手引き', 'is-syn')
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
