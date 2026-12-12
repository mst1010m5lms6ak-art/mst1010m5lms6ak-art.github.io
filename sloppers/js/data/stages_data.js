'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // =========================================================================
  // 1. MAIN AREAS: 6 Areas x 10 Stages x 4 WAVE = 60 Stages!
  // =========================================================================
  const MAIN_AREAS = [
    { id: 1, name: '翠風の古草原', theme: 'fantasy', bg: 'area1', setId: 'set_a1', foes: ['E01', 'E03', 'E04', 'E05'], midBoss: 'E06', boss: 'B08', baseScale: 0.72, growthCap: 200, dropRarities: ['N', 'R', 'SR'] },
    { id: 2, name: '緋灯の社山',   theme: 'shrine',  bg: 'area2', setId: 'set_a2', foes: ['E01', 'E02', 'E04', 'E11'], midBoss: 'E07', boss: 'B02', baseScale: 0.96, growthCap: 360, dropRarities: ['N', 'R', 'SR', 'SSR'] },
    { id: 3, name: '蒼淵の海底遺跡', theme: 'sea',   bg: 'area3', setId: 'set_a3', foes: ['E06', 'E12', 'E05', 'E03'], midBoss: 'E12', boss: 'B03', baseScale: 1.26, growthCap: 540, dropRarities: ['R', 'SR', 'SSR', 'UR'] },
    { id: 4, name: '電脳霓虹街',   theme: 'cyber',   bg: 'area4', setId: 'set_a4', foes: ['E07', 'E08', 'E09', 'E10'], midBoss: 'E10', boss: 'B06', baseScale: 1.62, growthCap: 760, dropRarities: ['R', 'SR', 'SSR', 'UR', 'LR'] },
    { id: 5, name: '星環軌道回廊', theme: 'orbital', bg: 'area5', setId: 'set_a5', foes: ['E08', 'E09', 'E10', 'E12'], midBoss: 'E09', boss: 'B04', baseScale: 2.02, growthCap: 1000, dropRarities: ['SR', 'SSR', 'UR', 'LR', 'MR'] },
    { id: 6, name: '白夜の神域',   theme: 'sky',     bg: 'area6', setId: 'set_a6', foes: ['E05', 'E06', 'E11', 'E12'], midBoss: 'B01', boss: 'B05', baseScale: 2.52, growthCap: 1280, dropRarities: ['SR', 'SSR', 'UR', 'LR', 'MR'] }
  ];

  function buildMainStage(areaId, stageNo) {
    const area = MAIN_AREAS[areaId - 1];
    const scale = +(area.baseScale * (1 + (stageNo - 1) * 0.085)).toFixed(2);
    const f = area.foes;
    const waves = [
      [f[0], f[1], f[(stageNo) % f.length]],
      [f[1], f[2], f[(stageNo + 1) % f.length]],
      [f[2], f[3], f[0], f[stageNo % f.length]],
      stageNo === 10
        ? [area.boss, f[0], f[2]]
        : stageNo === 5
          ? [area.midBoss, f[1], f[3]]
          : [f[0], f[1], f[2], f[3]]
    ];
    return {
      key: `main_${areaId}_${stageNo}`,
      mode: 'main',
      areaId,
      stageNo,
      name: `${area.id}-${stageNo} ${area.name}`,
      subtitle: stageNo === 10 ? 'エリア決戦' : stageNo === 5 ? '中盤関門' : '通常掃討',
      theme: area.theme,
      bg: area.bg,
      scale,
      growthCap: Math.round(area.growthCap + (stageNo - 1) * 18),
      waves,
      setId: area.setId,
      dropRarities: area.dropRarities,
      goldReward: Math.round(160 * scale),
      gemReward: stageNo === 10 ? 40 : stageNo === 5 ? 25 : 15,
      firstClearGems: stageNo === 10 ? 300 : stageNo === 5 ? 160 : 80,
      isBossStage: stageNo === 10
    };
  }

  // =========================================================================
  // 2. EVENT AREAS: 3 Permanent Switchable Events (each 5 stages + Exchange!)
  // =========================================================================
  const EVENT_AREAS = [
    { id: 'ev1', name: '星祭の異界市場', theme: 'event', bg: 'event', setId: 'set_ev1', tokenName: '星祭の灯貨', foes: ['E01', 'E05', 'E11'], boss: 'B01', baseScale: 1.05, growthCap: 560, dropRarities: ['R', 'SR', 'SSR', 'UR', 'LR'] },
    { id: 'ev2', name: '轟輪サーキット', theme: 'cyber', bg: 'area4', setId: 'set_ev2', tokenName: '轟輪の証章', foes: ['E07', 'E08', 'E10'], boss: 'B07', baseScale: 1.48, growthCap: 820, dropRarities: ['SR', 'SSR', 'UR', 'LR', 'MR'] },
    { id: 'ev3', name: '月白の幻宴',     theme: 'shrine', bg: 'area2', setId: 'set_ev3', tokenName: '月白の花札', foes: ['E02', 'E04', 'E12'], boss: 'B05', baseScale: 1.88, growthCap: 1080, dropRarities: ['SR', 'SSR', 'UR', 'LR', 'MR'] }
  ];

  function buildEventStage(evId, stageNo) {
    const ev = EVENT_AREAS.find((e) => e.id === evId) || EVENT_AREAS[0];
    const scale = +(ev.baseScale * (1 + (stageNo - 1) * 0.14)).toFixed(2);
    const f = ev.foes;
    const waves = stageNo === 5
      ? [[f[0], f[1], f[2]], [ev.boss, f[0], f[2]]]
      : [[f[0], f[1]], [f[1], f[2], f[0]], [f[0], f[1], f[2]]];
    return {
      key: `event_${ev.id}_${stageNo}`,
      mode: 'event',
      eventId: ev.id,
      stageNo,
      name: `${ev.name} 第${stageNo}幕`,
      subtitle: stageNo === 5 ? '幻宴ボス戦' : 'イベント戦',
      theme: ev.theme,
      bg: ev.bg,
      scale,
      growthCap: Math.round(ev.growthCap + (stageNo - 1) * 35),
      waves,
      setId: ev.setId,
      dropRarities: ev.dropRarities,
      goldReward: Math.round(240 * scale),
      gemReward: 22 + stageNo * 4,
      tokenReward: 25 + stageNo * 12,
      firstClearGems: stageNo === 5 ? 320 : 120,
      isBossStage: stageNo === 5
    };
  }

  // =========================================================================
  // 3. ARENA (闘技場 — Solo Mock Hero-Party Battles, NO Rank/Promotion!)
  // =========================================================================
  const ARENA_MATCHES = [
    { id: 'ar1', name: '模擬戦・初陣四傑',   squad: ['H02', 'H03', 'H08', 'H22'], scale: 0.78, growthCap: 320, setId: 'set_ar1', dropRarities: ['R', 'SR', 'SSR'], gold: 280, gems: 35, firstGems: 150 },
    { id: 'ar2', name: '模擬戦・蒼嵐の陣',   squad: ['H01', 'H07', 'H11', 'H14'], scale: 1.15, growthCap: 540, setId: 'set_ar1', dropRarities: ['R', 'SR', 'SSR', 'UR'], gold: 420, gems: 45, firstGems: 200 },
    { id: 'ar3', name: '模擬戦・宵闇魔導団', squad: ['H04', 'H09', 'H12', 'H23'], scale: 1.52, growthCap: 760, setId: 'set_ar1', dropRarities: ['SR', 'SSR', 'UR', 'LR'], gold: 620, gems: 55, firstGems: 250 },
    { id: 'ar4', name: '模擬戦・疾走騎団',   squad: ['H13', 'H14', 'H15', 'H18'], scale: 1.92, growthCap: 980, setId: 'set_ar2', dropRarities: ['SR', 'SSR', 'UR', 'LR', 'MR'], gold: 880, gems: 70, firstGems: 320 },
    { id: 'ar5', name: '模擬戦・聖域の頂',   squad: ['H05', 'H16', 'H17', 'H19'], scale: 2.38, growthCap: 1220, setId: 'set_ar2', dropRarities: ['SSR', 'UR', 'LR', 'MR'], gold: 1200, gems: 90, firstGems: 400 }
  ];

  function buildArenaStage(arId) {
    const a = ARENA_MATCHES.find((m) => m.id === arId) || ARENA_MATCHES[0];
    return {
      key: `arena_${a.id}`,
      mode: 'arena',
      arenaId: a.id,
      name: a.name,
      subtitle: '4対4英雄模擬戦',
      theme: 'arena',
      bg: 'arena',
      scale: a.scale,
      growthCap: a.growthCap,
      waves: [a.squad.slice()],
      arenaHeroEnemies: true,
      setId: a.setId,
      dropRarities: a.dropRarities,
      goldReward: a.gold,
      gemReward: a.gems,
      firstClearGems: a.firstGems,
      isBossStage: false
    };
  }

  // =========================================================================
  // 4. RAIDS (6 Elements x Lv1..10 — Dedicated Boss per Element!)
  // =========================================================================
  const RAID_BOSSES = [
    { elIdx: 0, element: '炎', name: '炎獄レイド・暁天竜オルド',   bossId: 'B02', setId: 'set_r0', theme: 'fire',  bg: 'raid' },
    { elIdx: 1, element: '水', name: '深海レイド・深海王ネレオ',   bossId: 'B03', setId: 'set_r1', theme: 'water', bg: 'area3' },
    { elIdx: 2, element: '風', name: '翠嵐レイド・蒼鷲王イブキ',   bossId: 'B08', setId: 'set_r2', theme: 'wind',  bg: 'area1' },
    { elIdx: 3, element: '光', name: '聖域レイド・熾天使セラ',     bossId: 'B05', setId: 'set_r3', theme: 'light', bg: 'area6' },
    { elIdx: 4, element: '闇', name: '月食レイド・月后月白',       bossId: 'B01', setId: 'set_r4', theme: 'dark',  bg: 'area2' },
    { elIdx: 5, element: '無', name: '軌道レイド・軌道神アトラス', bossId: 'B04', setId: 'set_r5', theme: 'null',  bg: 'area5' }
  ];

  function buildRaidStage(elIdx, lv) {
    const rb = RAID_BOSSES[elIdx] || RAID_BOSSES[0];
    const level = Math.max(1, Math.min(10, lv || 1));
    const scale = +(0.85 + (level - 1) * 0.28).toFixed(2);
    const rarities = level <= 2 ? ['R', 'SR', 'SSR']
      : level <= 5 ? ['SR', 'SSR', 'UR']
      : level <= 8 ? ['SSR', 'UR', 'LR']
      : ['UR', 'LR', 'MR'];
    return {
      key: `raid_${elIdx}_lv${level}`,
      mode: 'raid',
      elIdx,
      raidLv: level,
      name: `${rb.name} Lv.${level}`,
      subtitle: `${rb.element}属性レイド`,
      theme: rb.theme,
      bg: rb.bg,
      scale,
      growthCap: Math.round(320 + level * 105),
      waves: [[rb.bossId]],
      setId: rb.setId,
      dropRarities: rarities,
      goldReward: Math.round(320 * scale),
      gemReward: 20 + level * 6,
      firstClearGems: 80 + level * 25,
      isBossStage: true
    };
  }

  // =========================================================================
  // 5. WORLD BOSS (8-Unit Total War: Front 4 + Back 4 Simultaneous!)
  // =========================================================================
  const WORLD_BOSSES = [
    { id: 'wb1', name: '境界決戦・轟輪王ヴァルガ', bossId: 'B07', scale: 2.10, growthCap: 1180, theme: 'wb', bg: 'wb' },
    { id: 'wb2', name: '終末決戦・骸王ゼロ',       bossId: 'B06', scale: 2.45, growthCap: 1350, theme: 'dark', bg: 'wb' }
  ];

  function buildWorldBossStage(wbId) {
    const wb = WORLD_BOSSES.find((w) => w.id === wbId) || WORLD_BOSSES[0];
    return {
      key: `wb_${wb.id}`,
      mode: 'wb',
      wbId: wb.id,
      name: wb.name,
      subtitle: '8人総力戦・規定28行動または討伐',
      theme: wb.theme,
      bg: wb.bg,
      scale: wb.scale,
      growthCap: wb.growthCap,
      waves: [[wb.bossId]],
      maxActions: 28,
      isWorldBoss: true,
      setId: 'set_wb1',
      dropRarities: ['SSR', 'UR', 'LR', 'MR'],
      goldReward: 1100,
      gemReward: 95,
      firstClearGems: 450,
      isBossStage: true
    };
  }

  // =========================================================================
  // 6. TRAINING GROUNDS (20 Stages: 6 Elements + 7 Races + 7 Classes!)
  //    Requires >=1 matching hero; matching heroes gain +45% stats & 2.2x growth!
  // =========================================================================
  const TRAINING_LIST = [];
  G.Const.ELEMENTS.forEach((elName, i) => {
    TRAINING_LIST.push({
      id: 'tr_el_' + i, kind: 'element', value: elName,
      name: `${elName}の鍛錬場`, theme: G.Const.ELEMENT_THEMES[i], bg: 'train',
      foes: [['E01', 'E04', 'E07'], ['E02', 'E06', 'E10'], ['E08', 'E11', 'E12']]
    });
  });
  G.Const.RACES.forEach((raceName, i) => {
    TRAINING_LIST.push({
      id: 'tr_rc_' + i, kind: 'race', value: raceName,
      name: `${raceName}の鍛錬場`, theme: 'train', bg: 'train',
      foes: [['E03', 'E05', 'E08'], ['E01', 'E06', 'E09'], ['E02', 'E10', 'E12']]
    });
  });
  G.Const.CLASSES.forEach((clsName, i) => {
    TRAINING_LIST.push({
      id: 'tr_cl_' + i, kind: 'class', value: clsName,
      name: `${clsName}の鍛錬場`, theme: 'orbital', bg: 'train',
      foes: [['E02', 'E04', 'E09'], ['E03', 'E07', 'E11'], ['E06', 'E08', 'E10']]
    });
  });

  function buildTrainingStage(trId, tier) {
    const tr = TRAINING_LIST.find((t) => t.id === trId) || TRAINING_LIST[0];
    const t = Math.max(1, Math.min(3, tier || 1));
    const scale = [0.75, 1.35, 2.05][t - 1];
    const cap = [460, 880, 1320][t - 1];
    const tierName = ['初級', '上級', '極伝'][t - 1];
    return {
      key: `train_${tr.id}_t${t}`,
      mode: 'train',
      trainId: tr.id,
      trainKind: tr.kind,
      trainValue: tr.value,
      tier: t,
      name: `${tr.name}（${tierName}）`,
      subtitle: `対象「${tr.value}」特効+45%・成長2.2倍`,
      theme: tr.theme,
      bg: tr.bg,
      scale,
      growthCap: cap,
      waves: tr.foes,
      setId: ['set_a2', 'set_a4', 'set_a6'][t - 1],
      dropRarities: t === 1 ? ['N', 'R', 'SR'] : t === 2 ? ['R', 'SR', 'SSR', 'UR'] : ['SR', 'SSR', 'UR', 'LR', 'MR'],
      goldReward: Math.round(280 * scale),
      gemReward: 18 + t * 12,
      shardReward: 2 + t * 2,
      firstClearGems: 70 + t * 50,
      isBossStage: false
    };
  }

  // Compute next sequential stage for seamless "次の戦場へ" result button
  function getNextStage(st) {
    if (!st) return null;
    if (st.mode === 'main') {
      if (st.stageNo < 10) return buildMainStage(st.areaId, st.stageNo + 1);
      if (st.areaId < MAIN_AREAS.length) return buildMainStage(st.areaId + 1, 1);
      return null;
    }
    if (st.mode === 'event' && st.stageNo < 5) {
      return buildEventStage(st.eventId, st.stageNo + 1);
    }
    if (st.mode === 'raid' && st.raidLv < 10) {
      return buildRaidStage(st.elIdx, st.raidLv + 1);
    }
    if (st.mode === 'train' && st.tier < 3) {
      return buildTrainingStage(st.trainId, st.tier + 1);
    }
    return null;
  }

  G.Stages = {
    MAIN_AREAS,
    EVENT_AREAS,
    ARENA_MATCHES,
    RAID_BOSSES,
    WORLD_BOSSES,
    TRAINING_LIST,
    buildMainStage,
    buildEventStage,
    buildArenaStage,
    buildRaidStage,
    buildWorldBossStage,
    buildTrainingStage,
    getNextStage
  };
})(window.GAME);
