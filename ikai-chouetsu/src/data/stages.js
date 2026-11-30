// All PvE Content Definitions (v3 Overhaul: +1 WAVE across all Normal / Tower / Raid / Training stages;
// Boss stages strictly WAVE + 1 with 1 solo Boss on the final WAVE!)
// 1. Normal Areas (6 Chapters x 5 Stages = 30 Stages: Normal 3W / Boss 4W)
// 2. Towers I - V (100F each = 500F total: Normal 3W / 10F & 100F Boss 4W; 100F reward characters)
// 3. Raids (4 Bosses x LV1..LV10: 3 Mob Waves + 1 Solo Boss = 4W; scaling material drops + exclusive crafted sets)
// 4. Special Training Grounds (12 restriction challenges: Normal 3W / Boss 4W)
// 5. Total War (Up to 3 teams, score reward track including exclusive characters & pet)

export const NORMAL_CHAPTERS = [
  {
    chapter: 1, name: '第1章・焦土の荒野', dropSetId: 'set_ember', elementHint: 'fire',
    stages: [
      { id: 'n_1_1', code: '1-1', name: '灰煙の入口', scale: 0.74, isBoss: false, waves: [['en_ashwolf', 'en_ashwolf'], ['en_ashwolf', 'en_emberimp'], ['en_emberimp', 'en_ashwolf']], summonDrop: 2, gold: 80, rankExp: 25, veinMat: 1, gateStone: 0 },
      { id: 'n_1_2', code: '1-2', name: '乾いた谷道', scale: 0.86, isBoss: false, waves: [['en_ashwolf', 'en_emberimp'], ['en_magmagolem', 'en_ashwolf'], ['en_emberimp', 'en_magmagolem']], summonDrop: 2, gold: 95, rankExp: 30, veinMat: 1, gateStone: 0 },
      { id: 'n_1_3', code: '1-3', name: '熱砂の関所', scale: 1.00, isBoss: false, waves: [['en_emberimp', 'en_ashwolf'], ['en_magmagolem', 'en_ashwolf', 'en_emberimp'], ['en_magmagolem', 'en_emberimp', 'en_firedrake']], summonDrop: 2, gold: 115, rankExp: 36, veinMat: 1, gateStone: 1 },
      { id: 'n_1_4', code: '1-4', name: '溶鉄の坂', scale: 1.14, isBoss: false, waves: [['en_magmagolem', 'en_ashwolf'], ['en_magmagolem', 'en_firedrake'], ['en_magmagolem', 'en_emberimp', 'en_firedrake']], summonDrop: 3, gold: 135, rankExp: 42, veinMat: 2, gateStone: 1 },
      { id: 'n_1_5', code: '1-5', name: '紅蓮獣王の巣', scale: 1.28, isBoss: true, waves: [['en_ashwolf', 'en_emberimp'], ['en_magmagolem', 'en_emberimp'], ['en_magmagolem', 'en_firedrake']], bossId: 'bs_crimson_lord', summonDrop: 4, gold: 210, rankExp: 65, veinMat: 3, gateStone: 2 }
    ]
  },
  {
    chapter: 2, name: '第2章・沈没都市', dropSetId: 'set_tide', elementHint: 'water',
    stages: [
      { id: 'n_2_1', code: '2-1', name: '潮満ちの石橋', scale: 1.44, isBoss: false, waves: [['en_tidecrab', 'en_frostwisp'], ['en_frostwisp', 'en_siren'], ['en_tidecrab', 'en_siren']], summonDrop: 2, gold: 150, rankExp: 48, veinMat: 2, gateStone: 1 },
      { id: 'n_2_2', code: '2-2', name: '水没広場', scale: 1.58, isBoss: false, waves: [['en_frostwisp', 'en_tidecrab'], ['en_frostwisp', 'en_frostwisp', 'en_tidecrab'], ['en_tidecrab', 'en_siren', 'en_frostwisp']], summonDrop: 3, gold: 170, rankExp: 54, veinMat: 2, gateStone: 1 },
      { id: 'n_2_3', code: '2-3', name: '蒼き水門', scale: 1.72, isBoss: false, waves: [['en_tidecrab', 'en_siren'], ['en_frostwisp', 'en_siren', 'en_tidecrab'], ['en_tidecrab', 'en_frostwisp', 'en_siren']], summonDrop: 3, gold: 195, rankExp: 60, veinMat: 2, gateStone: 1 },
      { id: 'n_2_4', code: '2-4', name: '海底神殿前', scale: 1.80, isBoss: false, waves: [['en_tidecrab', 'en_frostwisp'], ['en_frostwisp', 'en_siren', 'en_tidecrab'], ['en_tidecrab', 'en_tidecrab', 'en_siren']], summonDrop: 3, gold: 220, rankExp: 68, veinMat: 3, gateStone: 2 },
      { id: 'n_2_5', code: '2-5', name: '蒼海巨竜の玉座', scale: 1.85, isBoss: true, waves: [['en_tidecrab', 'en_frostwisp'], ['en_frostwisp', 'en_siren'], ['en_tidecrab', 'en_siren', 'en_frostwisp']], bossId: 'bs_abyss_leviathan', summonDrop: 5, gold: 320, rankExp: 95, veinMat: 4, gateStone: 3 }
    ]
  },
  {
    chapter: 3, name: '第3章・風鳴り渓谷', dropSetId: 'set_gale', elementHint: 'wind',
    stages: [
      { id: 'n_3_1', code: '3-1', name: '吊り橋の関', scale: 2.34, isBoss: false, waves: [['en_galehawk', 'en_leafsprite'], ['en_galehawk', 'en_galehawk'], ['en_galehawk', 'en_winddrake']], summonDrop: 3, gold: 240, rankExp: 74, veinMat: 3, gateStone: 1 },
      { id: 'n_3_2', code: '3-2', name: '翠風の断崖', scale: 2.55, isBoss: false, waves: [['en_galehawk', 'en_leafsprite'], ['en_galehawk', 'en_galehawk', 'en_leafsprite'], ['en_winddrake', 'en_leafsprite', 'en_galehawk']], summonDrop: 3, gold: 265, rankExp: 82, veinMat: 3, gateStone: 2 },
      { id: 'n_3_3', code: '3-3', name: '竜巻の螺旋', scale: 2.78, isBoss: false, waves: [['en_galehawk', 'en_winddrake'], ['en_winddrake', 'en_leafsprite'], ['en_winddrake', 'en_galehawk', 'en_leafsprite']], summonDrop: 4, gold: 295, rankExp: 90, veinMat: 3, gateStone: 2 },
      { id: 'n_3_4', code: '3-4', name: '風神の参道', scale: 3.02, isBoss: false, waves: [['en_galehawk', 'en_leafsprite'], ['en_galehawk', 'en_winddrake', 'en_leafsprite'], ['en_winddrake', 'en_winddrake', 'en_leafsprite']], summonDrop: 4, gold: 330, rankExp: 98, veinMat: 4, gateStone: 2 },
      { id: 'n_3_5', code: '3-5', name: '翠嵐女王の宮', scale: 3.12, isBoss: true, waves: [['en_galehawk', 'en_leafsprite'], ['en_winddrake', 'en_leafsprite'], ['en_winddrake', 'en_galehawk', 'en_leafsprite']], bossId: 'bs_tempest_queen', summonDrop: 6, gold: 450, rankExp: 130, veinMat: 5, gateStone: 4 }
    ]
  },
  {
    chapter: 4, name: '第4章・白光聖域', dropSetId: 'set_dawn', elementHint: 'light',
    stages: [
      { id: 'n_4_1', code: '4-1', name: '白石の大門', scale: 3.25, isBoss: false, waves: [['en_templar', 'en_radiantcleric'], ['en_seraphling', 'en_radiantcleric'], ['en_templar', 'en_seraphling']], summonDrop: 4, gold: 360, rankExp: 108, veinMat: 4, gateStone: 2 },
      { id: 'n_4_2', code: '4-2', name: '光柱の回廊', scale: 3.44, isBoss: false, waves: [['en_templar', 'en_seraphling'], ['en_templar', 'en_seraphling', 'en_radiantcleric'], ['en_templar', 'en_stoneidol', 'en_seraphling']], summonDrop: 4, gold: 395, rankExp: 118, veinMat: 4, gateStone: 2 },
      { id: 'n_4_3', code: '4-3', name: '聖歌の礼拝堂', scale: 3.62, isBoss: false, waves: [['en_templar', 'en_radiantcleric'], ['en_seraphling', 'en_radiantcleric', 'en_templar'], ['en_templar', 'en_radiantcleric', 'en_stoneidol']], summonDrop: 5, gold: 430, rankExp: 128, veinMat: 5, gateStone: 3 },
      { id: 'n_4_4', code: '4-4', name: '天蓋の階段', scale: 3.80, isBoss: false, waves: [['en_seraphling', 'en_stoneidol'], ['en_templar', 'en_seraphling', 'en_stoneidol'], ['en_templar', 'en_seraphling', 'en_radiantcleric']], summonDrop: 5, gold: 470, rankExp: 140, veinMat: 5, gateStone: 3 },
      { id: 'n_4_5', code: '4-5', name: '審判者の聖壇', scale: 4.00, isBoss: true, waves: [['en_templar', 'en_radiantcleric'], ['en_seraphling', 'en_radiantcleric'], ['en_seraphling', 'en_stoneidol', 'en_templar']], bossId: 'bs_radiant_archon', summonDrop: 7, gold: 620, rankExp: 185, veinMat: 6, gateStone: 5 }
    ]
  },
  {
    chapter: 5, name: '第5章・深淵回廊', dropSetId: 'set_night', elementHint: 'dark',
    stages: [
      { id: 'n_5_1', code: '5-1', name: '黒曜の断層', scale: 3.90, isBoss: false, waves: [['en_shadowknight', 'en_hexwitch'], ['en_voidhound', 'en_hexwitch'], ['en_voidhound', 'en_shadowknight']], summonDrop: 5, gold: 510, rankExp: 152, veinMat: 5, gateStone: 3 },
      { id: 'n_5_2', code: '5-2', name: '呪詛の地下道', scale: 4.10, isBoss: false, waves: [['en_shadowknight', 'en_voidhound'], ['en_shadowknight', 'en_hexwitch', 'en_voidhound'], ['en_abyssdrake', 'en_hexwitch', 'en_shadowknight']], summonDrop: 5, gold: 560, rankExp: 165, veinMat: 5, gateStone: 3 },
      { id: 'n_5_3', code: '5-3', name: '黒翼の祭壇', scale: 4.32, isBoss: false, waves: [['en_voidhound', 'en_hexwitch'], ['en_abyssdrake', 'en_voidhound', 'en_hexwitch'], ['en_shadowknight', 'en_abyssdrake', 'en_voidhound']], summonDrop: 6, gold: 610, rankExp: 180, veinMat: 6, gateStone: 4 },
      { id: 'n_5_4', code: '5-4', name: '奈落の門前', scale: 4.56, isBoss: false, waves: [['en_shadowknight', 'en_hexwitch'], ['en_shadowknight', 'en_abyssdrake', 'en_hexwitch'], ['en_abyssdrake', 'en_abyssdrake', 'en_voidhound']], summonDrop: 6, gold: 660, rankExp: 196, veinMat: 6, gateStone: 4 },
      { id: 'n_5_5', code: '5-5', name: '深淵黒帝の玉座', scale: 4.82, isBoss: true, waves: [['en_shadowknight', 'en_hexwitch'], ['en_voidhound', 'en_hexwitch'], ['en_abyssdrake', 'en_voidhound', 'en_shadowknight']], bossId: 'bs_eclipse_emperor', summonDrop: 8, gold: 850, rankExp: 250, veinMat: 8, gateStone: 6 }
    ]
  },
  {
    chapter: 6, name: '第6章・古代中枢', dropSetId: 'set_gear', elementHint: 'none',
    stages: [
      { id: 'n_6_1', code: '6-1', name: '外縁機関室', scale: 5.04, isBoss: false, waves: [['en_ironscout', 'en_clockwarden'], ['en_magmagolem', 'en_ironscout'], ['en_ironscout', 'en_magmagolem', 'en_clockwarden']], summonDrop: 6, gold: 720, rankExp: 215, veinMat: 6, gateStone: 4 },
      { id: 'n_6_2', code: '6-2', name: '歯車回廊', scale: 5.30, isBoss: false, waves: [['en_clockwarden', 'en_ironscout'], ['en_clockwarden', 'en_ironscout', 'en_stoneidol'], ['en_ironscout', 'en_ironscout', 'en_clockwarden']], summonDrop: 6, gold: 780, rankExp: 235, veinMat: 7, gateStone: 4 },
      { id: 'n_6_3', code: '6-3', name: '白鋼の動力炉', scale: 5.56, isBoss: false, waves: [['en_ironscout', 'en_seraphling'], ['en_ironscout', 'en_clockwarden', 'en_seraphling'], ['en_clockwarden', 'en_abyssdrake', 'en_ironscout']], summonDrop: 7, gold: 850, rankExp: 255, veinMat: 7, gateStone: 5 },
      { id: 'n_6_4', code: '6-4', name: '中枢防衛壁', scale: 5.84, isBoss: false, waves: [['en_clockwarden', 'en_templar'], ['en_ironscout', 'en_clockwarden', 'en_templar'], ['en_ironscout', 'en_clockwarden', 'en_stoneidol']], summonDrop: 7, gold: 930, rankExp: 278, veinMat: 8, gateStone: 5 },
      { id: 'n_6_5', code: '6-5', name: '零式覇機の炉心', scale: 6.12, isBoss: true, waves: [['en_ironscout', 'en_clockwarden'], ['en_clockwarden', 'en_stoneidol'], ['en_ironscout', 'en_stoneidol', 'en_clockwarden']], bossId: 'bs_omega_engine', summonDrop: 10, gold: 1200, rankExp: 350, veinMat: 10, gateStone: 8 }
    ]
  }
];

export const ALL_NORMAL_STAGES = NORMAL_CHAPTERS.flatMap((c) => c.stages.map((s) => ({ ...s, chapter: c.chapter, chapterName: c.name, dropSetId: c.dropSetId })));

// 5 Towers x 100 Floors (Sequential unlock: Tower I 100F -> Tower II -> III -> IV -> V)
export const TOWERS = [
  {
    id: 1, roman: 'Ⅰ', name: '塔Ⅰ・紅蓮の塔', element: 'fire', rewardCharId: 'ch_kaguya',
    baseScale: 0.74, stepScale: 0.022,
    mobPool: ['en_ashwolf', 'en_emberimp', 'en_magmagolem', 'en_firedrake'],
    midBossId: 'bs_crimson_lord', apexBossId: 'bs_tower_flame',
    themeDesc: '炎属性の敵が中心。火傷と高火力に備え、水属性や回復・防壁が有効。'
  },
  {
    id: 2, roman: 'Ⅱ', name: '塔Ⅱ・蒼海の塔', element: 'water', rewardCharId: 'ch_oruka',
    baseScale: 1.22, stepScale: 0.026,
    mobPool: ['en_tidecrab', 'en_frostwisp', 'en_siren', 'en_clockwarden'],
    midBossId: 'bs_abyss_leviathan', apexBossId: 'bs_raid_glacier',
    themeDesc: '水属性と凍結・回復が中心。風属性や治阻・弱体解除で突破口を拓く。'
  },
  {
    id: 3, roman: 'Ⅲ', name: '塔Ⅲ・疾風の塔', element: 'wind', rewardCharId: 'ch_zefi',
    baseScale: 1.72, stepScale: 0.030,
    mobPool: ['en_galehawk', 'en_leafsprite', 'en_winddrake', 'en_ironscout'],
    midBossId: 'bs_tempest_queen', apexBossId: 'bs_raid_gale',
    themeDesc: '高速の風属性軍団。炎属性や先手CC・堅牢なタンクで猛攻を受け切る。'
  },
  {
    id: 4, roman: 'Ⅳ', name: '塔Ⅳ・聖光の塔', element: 'light', rewardCharId: 'ch_serafu',
    baseScale: 2.26, stepScale: 0.035,
    mobPool: ['en_templar', 'en_radiantcleric', 'en_seraphling', 'en_stoneidol'],
    midBossId: 'bs_radiant_archon', apexBossId: 'bs_tower_holy',
    themeDesc: '強固な防御と回復の光軍団。闇属性・防御貫通・治阻で持久戦を断つ。'
  },
  {
    id: 5, roman: 'Ⅴ', name: '塔Ⅴ・深淵の塔', element: 'dark', rewardCharId: 'ch_nero',
    baseScale: 2.90, stepScale: 0.042,
    mobPool: ['en_shadowknight', 'en_hexwitch', 'en_voidhound', 'en_abyssdrake'],
    midBossId: 'bs_eclipse_emperor', apexBossId: 'bs_tower_void',
    themeDesc: '弱体と大火力渦巻く最終塔。光属性・状態抵抗・扉解放で頂を制する。'
  }
];

export function buildTowerStage(towerId, floor) {
  const t = TOWERS.find((x) => x.id === towerId);
  const f = Math.max(1, Math.min(100, floor));
  const isBoss = f % 10 === 0;
  const isApex = f === 100;
  const scale = Number((t.baseScale + (f - 1) * t.stepScale + (isApex ? 0.55 : isBoss ? 0.18 : 0)).toFixed(3));
  const p = t.mobPool;
  const w1 = [p[(f + 0) % p.length], p[(f + 1) % p.length]];
  const w2 = [p[(f + 1) % p.length], p[(f + 2) % p.length]];
  const w3 = [p[(f + 2) % p.length], p[(f + 3) % p.length], p[(f + 0) % p.length]];
  return {
    id: `tw_${towerId}_${f}`,
    mode: 'tower',
    towerId,
    floor: f,
    name: `${t.name} ${f}F`,
    scale,
    isBoss,
    waves: [w1, w2, w3],
    bossId: isApex ? t.apexBossId : isBoss ? t.midBossId : null,
    summonDrop: isApex ? 30 : isBoss ? 6 : 2,
    gold: Math.round((120 + f * 14) * (1 + (towerId - 1) * 0.45)),
    rankExp: Math.round((35 + f * 3) * (1 + (towerId - 1) * 0.35)),
    veinMat: isApex ? 25 : isBoss ? 6 : 2,
    gateStone: isApex ? 20 : isBoss ? 5 : 1,
    rewardCharId: isApex ? t.rewardCharId : null
  };
}

// 4 Raid Bosses x LV1..LV10 (scaling material drops + Raid exclusive equipment crafting)
export const RAIDS = [
  { id: 'raid_ignis', name: '灼熱災竜討伐', bossId: 'bs_raid_ignis', element: 'fire', matName: '災竜の焔鱗', setId: 'set_raid_flame', mobs: ['en_ashwolf', 'en_firedrake', 'en_magmagolem'] },
  { id: 'raid_glacier', name: '氷獄巨神討伐', bossId: 'bs_raid_glacier', element: 'water', matName: '氷獄の凍核', setId: 'set_raid_ice', mobs: ['en_tidecrab', 'en_frostwisp', 'en_siren'] },
  { id: 'raid_gale', name: '迅雷機皇討伐', bossId: 'bs_raid_gale', element: 'wind', matName: '迅雷の風回路', setId: 'set_raid_storm', mobs: ['en_galehawk', 'en_ironscout', 'en_winddrake'] },
  { id: 'raid_abyss', name: '虚無魔神討伐', bossId: 'bs_raid_abyss', element: 'dark', matName: '虚無の黒晶', setId: 'set_raid_void', mobs: ['en_shadowknight', 'en_hexwitch', 'en_voidhound'] }
];

export function buildRaidStage(raidId, level) {
  const r = RAIDS.find((x) => x.id === raidId);
  const lv = Math.max(1, Math.min(10, level));
  const scale = Number((0.92 + (lv - 1) * 0.36).toFixed(3));
  return {
    id: `${raidId}_lv${lv}`,
    mode: 'raid',
    raidId,
    raidLv: lv,
    name: `${r.name} LV${lv}`,
    scale,
    isBoss: true,
    waves: [
      [r.mobs[0], r.mobs[1]],
      [r.mobs[1], r.mobs[2]],
      [r.mobs[0], r.mobs[1], r.mobs[2]]
    ],
    bossId: r.bossId,
    raidMatMin: 2 + lv * 2,
    raidMatMax: 4 + lv * 3,
    summonDrop: 2 + Math.floor((lv + 1) / 2),
    gold: 180 + lv * 110,
    rankExp: 55 + lv * 28,
    veinMat: 2 + lv,
    gateStone: 1 + Math.floor(lv * 0.8)
  };
}

// 12 Special Training Ground Challenges (Deployment Restrictions, zero gacha-gate feeling; Normal 3W / Boss 4W)
export const TRAININGS = [
  { id: 'tr_fire', name: '紅蓮試練', desc: '炎属性キャラを1体以上編成', ruleType: 'minElement', ruleVal: 'fire', ruleCount: 1, scale: 1.02, waves: [['en_galehawk', 'en_leafsprite'], ['en_leafsprite', 'en_winddrake'], ['en_winddrake', 'en_galehawk']], isBoss: false, summonDrop: 4, gold: 260, veinMat: 5, gateStone: 3 },
  { id: 'tr_water', name: '蒼海試練', desc: '水属性キャラを1体以上編成', ruleType: 'minElement', ruleVal: 'water', ruleCount: 1, scale: 1.06, waves: [['en_ashwolf', 'en_emberimp'], ['en_magmagolem', 'en_emberimp'], ['en_firedrake', 'en_magmagolem']], isBoss: false, summonDrop: 4, gold: 280, veinMat: 5, gateStone: 3 },
  { id: 'tr_wind', name: '疾風試練', desc: '風属性キャラを1体以上編成', ruleType: 'minElement', ruleVal: 'wind', ruleCount: 1, scale: 1.12, waves: [['en_tidecrab', 'en_frostwisp'], ['en_frostwisp', 'en_siren'], ['en_tidecrab', 'en_siren']], isBoss: false, summonDrop: 4, gold: 300, veinMat: 5, gateStone: 3 },
  { id: 'tr_lowrar', name: '下剋上訓練', desc: 'N・Rレアリティのみで出撃', ruleType: 'onlyRarities', ruleVal: ['N', 'R'], scale: 0.92, waves: [['en_ironscout', 'en_ashwolf'], ['en_emberimp', 'en_templar'], ['en_templar', 'en_shadowknight']], isBoss: false, summonDrop: 5, gold: 340, veinMat: 6, gateStone: 4 },
  { id: 'tr_no_dealer', name: '堅守訓練', desc: 'ディーラー禁止で出撃', ruleType: 'banRole', ruleVal: 'dealer', scale: 0.96, waves: [['en_ashwolf', 'en_emberimp'], ['en_emberimp', 'en_voidhound'], ['en_shadowknight', 'en_voidhound']], isBoss: false, summonDrop: 5, gold: 340, veinMat: 6, gateStone: 4 },
  { id: 'tr_human', name: '人間旅団訓練', desc: '種族「人間」を2体以上編成', ruleType: 'minRace', ruleVal: 'human', ruleCount: 2, scale: 1.26, waves: [['en_shadowknight', 'en_hexwitch'], ['en_hexwitch', 'en_ironscout'], ['en_ironscout', 'en_clockwarden']], isBoss: false, summonDrop: 5, gold: 400, veinMat: 7, gateStone: 4 },
  { id: 'tr_prism', name: '四象調和訓練', desc: '全員異なる属性で出撃', ruleType: 'allDiffElements', scale: 1.40, waves: [['en_firedrake', 'en_frostwisp'], ['en_winddrake', 'en_frostwisp'], ['en_winddrake', 'en_abyssdrake']], isBoss: true, bossId: 'bs_omega_engine', summonDrop: 7, gold: 520, veinMat: 9, gateStone: 6 },
  { id: 'tr_cc_debuff', name: '絡め手訓練', desc: 'デバッファーまたはCCを1体以上', ruleType: 'anyRole', ruleVal: ['debuffer', 'cc'], scale: 1.50, waves: [['en_templar', 'en_radiantcleric'], ['en_seraphling', 'en_radiantcleric'], ['en_stoneidol', 'en_seraphling']], isBoss: false, summonDrop: 6, gold: 460, veinMat: 8, gateStone: 5 },
  { id: 'tr_two_man', name: '精鋭二騎訓練', desc: '2体以下で出撃', ruleType: 'maxCount', ruleVal: 2, scale: 1.05, waves: [['en_ashwolf', 'en_galehawk'], ['en_emberimp', 'en_galehawk'], ['en_shadowknight', 'en_emberimp']], isBoss: false, summonDrop: 6, gold: 480, veinMat: 8, gateStone: 5 },
  { id: 'tr_nonhuman', name: '異種共闘訓練', desc: '人間以外の種族のみで出撃', ruleType: 'banRace', ruleVal: 'human', scale: 1.70, waves: [['en_templar', 'en_seraphling'], ['en_seraphling', 'en_ironscout'], ['en_ironscout', 'en_clockwarden']], isBoss: true, bossId: 'bs_radiant_archon', summonDrop: 8, gold: 640, veinMat: 10, gateStone: 7 },
  { id: 'tr_no_heal', name: '背水連戦訓練', desc: 'ヒーラー禁止で出撃', ruleType: 'banRole', ruleVal: 'healer', scale: 1.80, waves: [['en_firedrake', 'en_winddrake'], ['en_winddrake', 'en_shadowknight'], ['en_abyssdrake', 'en_shadowknight']], isBoss: true, bossId: 'bs_crimson_lord', summonDrop: 8, gold: 700, veinMat: 11, gateStone: 7 },
  { id: 'tr_apex_mix', name: '極限戦術訓練', desc: '3種族以上の混成パーティー', ruleType: 'minDiffRaces', ruleVal: 3, scale: 2.28, waves: [['en_abyssdrake', 'en_seraphling'], ['en_seraphling', 'en_clockwarden'], ['en_clockwarden', 'en_stoneidol']], isBoss: true, bossId: 'bs_eclipse_emperor', summonDrop: 10, gold: 920, veinMat: 14, gateStone: 10 }
];

// Total War Score Reward Milestones (Cumulative best-run + total-score milestones)
export const TOTAL_WAR_REWARDS = [
  { id: 'twr_1', score: 6000, label: '召喚素材×20・金貨500', reward: { summonMat: 20, gold: 500 } },
  { id: 'twr_2', score: 15000, label: '扉の鍵石×12・聖脈晶×15', reward: { gateStone: 12, veinMat: 15 } },
  { id: 'twr_3', score: 25000, label: '限定キャラ【レクス(SSR)】獲得', reward: { charId: 'ch_rekusu', summonMat: 15 } },
  { id: 'twr_4', score: 42000, label: '召喚素材×35・扉の鍵石×20', reward: { summonMat: 35, gateStone: 20 } },
  { id: 'twr_5', score: 60000, label: '限定ペット【ルリア(UR)】獲得', reward: { petId: 'pet_ruria', gold: 1500 } },
  { id: 'twr_6', score: 80000, label: '限定キャラ【ヴァル(UR)】獲得', reward: { charId: 'ch_varu', summonMat: 30 } },
  { id: 'twr_7', score: 120000, label: '召喚素材×60・扉の鍵石×35', reward: { summonMat: 60, gateStone: 35, veinMat: 30 } }
];
