'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  // Ordered master definitions — sorting strictly follows these exact indices!
  const ELEMENTS = Object.freeze([
    { id: 'fire',  name: '炎', color: '#e85a35', bg: '#7a221d', iconIdx: 0, badgeIdx: 0 },
    { id: 'water', name: '水', color: '#45b2f5', bg: '#1b4775', iconIdx: 1, badgeIdx: 1 },
    { id: 'wind',  name: '風', color: '#4ed486', bg: '#1b593a', iconIdx: 2, badgeIdx: 2 },
    { id: 'light', name: '光', color: '#f2cb4e', bg: '#785a16', iconIdx: 3, badgeIdx: 3 },
    { id: 'dark',  name: '闇', color: '#b474eb', bg: '#422266', iconIdx: 4, badgeIdx: 4 },
    { id: 'none',  name: '無', color: '#b8c8d9', bg: '#444e59', iconIdx: 5, badgeIdx: 5 }
  ]);

  const RACES = Object.freeze([
    { id: 'human',   name: '人間' },
    { id: 'dragon',  name: '竜' },
    { id: 'god',     name: '神' },
    { id: 'monster', name: '魔物' },
    { id: 'fairy',   name: '妖精' },
    { id: 'beast',   name: '獣' },
    { id: 'machine', name: '機械' }
  ]);

  const CLASSES = Object.freeze([
    { id: 'knight',   name: 'ナイト',     iconIdx: 6 },
    { id: 'warrior',  name: 'ウォリアー', iconIdx: 7 },
    { id: 'assassin', name: 'アサシン',   iconIdx: 8 },
    { id: 'archer',   name: 'アーチャー', iconIdx: 9 },
    { id: 'mechanic', name: 'メカニック', iconIdx: 10 },
    { id: 'wizard',   name: 'ウィザード', iconIdx: 11 },
    { id: 'priest',   name: 'プリースト', iconIdx: 12 }
  ]);

  const GENDERS = Object.freeze([
    { id: 'male',    name: '男',   color: '#78c8f5', iconIdx: 40 },
    { id: 'female',  name: '女',   color: '#ff96be', iconIdx: 41 },
    { id: 'unknown', name: '不明', color: '#e6c87a', iconIdx: 42 }
  ]);

  const EQUIP_SLOTS = Object.freeze([
    { id: 'weapon',    name: '武器',   iconIdx: 13 },
    { id: 'mainArmor', name: '主防具', iconIdx: 14 },
    { id: 'subArmor',  name: '副防具', iconIdx: 15 },
    { id: 'accessory', name: '装飾品', iconIdx: 16 }
  ]);

  const QUALITIES = Object.freeze([
    { id: 'N',   name: 'N',   mult: 1.00, sellMedal: 2,  color: '#c7c1ba', badgeIdx: 6 },
    { id: 'R',   name: 'R',   mult: 1.32, sellMedal: 5,  color: '#7ab8f0', badgeIdx: 7 },
    { id: 'SR',  name: 'SR',  mult: 1.72, sellMedal: 12, color: '#6ee0a5', badgeIdx: 8 },
    { id: 'SSR', name: 'SSR', mult: 2.25, sellMedal: 28, color: '#f5cc58', badgeIdx: 9 },
    { id: 'UR',  name: 'UR',  mult: 3.00, sellMedal: 65, color: '#ffe078', badgeIdx: 10 }
  ]);

  const STAT_KEYS = Object.freeze(['hp', 'atk', 'matk', 'def', 'mdef', 'spd']);
  const STAT_LABELS = Object.freeze({
    hp: 'HP', atk: '物攻', matk: '魔攻', def: '物防', mdef: '魔防', spd: '速度'
  });

  // 8 Status Ailments (4 CC + 4 DoT/Impair)
  const STATUS_DEFS = Object.freeze([
    {
      id: 'stun', name: 'スタン', isCC: true, ccPower: 34, iconIdx: 17, color: '#ffe066',
      short: '行動不能',
      desc: '付与された対象の次の行動を1回封じる行動阻害。ボスがBREAK前の時は大量のBREAK値へ変換される。'
    },
    {
      id: 'freeze', name: '凍結', isCC: true, ccPower: 34, iconIdx: 18, color: '#78d8ff',
      short: '行動不能・被ダメ増',
      desc: '対象を氷結させて1行動を止め、解除されるまで受ける物理・炎ダメージを20%増加させる。ボスにはBREAK削りへ変換。'
    },
    {
      id: 'silence', name: '沈黙', isCC: true, ccPower: 26, iconIdx: 19, color: '#d482ff',
      short: '技2・技3封印',
      desc: '2行動のあいだ技2および技3を封じ、技1のみ使用可能にする。ボスがBREAK前の時はBREAK値を大きく削る。'
    },
    {
      id: 'delay', name: '遅延', isCC: true, ccPower: 22, iconIdx: 20, color: '#72c2e8',
      short: '行動順後退',
      desc: '対象の行動ゲージを35%後退させ、行動順を遅らせる。ボス戦でも行動順操作とBREAK削りの両面で有効。'
    },
    {
      id: 'burn', name: '火傷', isCC: false, ccPower: 12, iconIdx: 21, color: '#ff8547',
      short: '行動時炎ダメ',
      desc: '2行動のあいだ行動開始時に最大HPの6%＋付与者の攻撃力に応じた炎ダメージを与え、物攻を10%低下させる。'
    },
    {
      id: 'poison', name: '猛毒', isCC: false, ccPower: 12, iconIdx: 22, color: '#b472f0',
      short: '行動時割合ダメ',
      desc: '3行動のあいだ行動開始時に最大HPの7%ダメージ（ボスは3.5%）を与える。高防御の敵に対しても安定して効く。'
    },
    {
      id: 'blind', name: '暗闇', isCC: false, ccPower: 14, iconIdx: 23, color: '#9c86bd',
      short: '命中率低下',
      desc: '2行動のあいだ攻撃の命中率を30%低下させ、回避を誘発する。強敵の痛打を凌ぐ防御手段になる。'
    },
    {
      id: 'bleed', name: '裂傷', isCC: false, ccPower: 14, iconIdx: 24, color: '#eb5959',
      short: '被ダメ増・回復減',
      desc: '2行動のあいだ受ける全ダメージを20%増加させ、受けるHP回復量を40%減少させる。集中攻撃と相性抜群。'
    }
  ]);

  const BUFF_LABELS = Object.freeze({
    atkUp: '物攻UP', matkUp: '魔攻UP', defUp: '物防UP', mdefUp: '魔防UP', spdUp: '速度UP',
    barrier: '障壁', taunt: '挑発',
    atkDown: '物攻DOWN', defDown: '物防DOWN', mdefDown: '魔防DOWN', spdDown: '速度DOWN'
  });

  // 56-frame game_icons.png indices: 0-27 base, 28-39 buffs/debuffs/BREAK, 40-55 UI & gender/ability icons
  const ICON_COUNT = 56;
  const BUFF_ICON_MAP = Object.freeze({
    atkUp: 28,
    matkUp: 29,
    defUp: 30,
    mdefUp: 31,
    spdUp: 32,
    barrier: 33,
    taunt: 34,
    atkDown: 35,
    defDown: 36,
    mdefDown: 37,
    spdDown: 38,
    breakState: 39
  });

  const UI_ICONS = Object.freeze({
    genderMale: 40,
    genderFemale: 41,
    genderUnknown: 42,
    ability: 43,
    filter: 44,
    victory: 45,
    growth: 46,
    synergy: 47,
    autoRepeat: 48,
    speed: 49,
    retreat: 50,
    setBonus: 51,
    preset: 52,
    sell: 53,
    audio: 54,
    help: 55
  });

  // Attribute Advantage Table: Fire -> Wind -> Water -> Fire (1.35 / 0.75), Light <-> Dark (1.35), None (1.00)
  function getElementMultiplier(atkElem, defElem) {
    if (atkElem === 'fire' && defElem === 'wind') return 1.35;
    if (atkElem === 'wind' && defElem === 'water') return 1.35;
    if (atkElem === 'water' && defElem === 'fire') return 1.35;
    if (atkElem === 'fire' && defElem === 'water') return 0.75;
    if (atkElem === 'water' && defElem === 'wind') return 0.75;
    if (atkElem === 'wind' && defElem === 'fire') return 0.75;
    if ((atkElem === 'light' && defElem === 'dark') || (atkElem === 'dark' && defElem === 'light')) return 1.35;
    return 1.00;
  }

  // Index lookup maps (using Map to eliminate prototype-chain lookups!)
  const ELEMENT_MAP = new Map(ELEMENTS.map((e, i) => [e.id, { ...e, order: i }]));
  const RACE_MAP = new Map(RACES.map((r, i) => [r.id, { ...r, order: i }]));
  const CLASS_MAP = new Map(CLASSES.map((c, i) => [c.id, { ...c, order: i }]));
  const GENDER_MAP = new Map(GENDERS.map((g, i) => [g.id, { ...g, order: i }]));
  const SLOT_MAP = new Map(EQUIP_SLOTS.map((s, i) => [s.id, { ...s, order: i }]));
  const QUALITY_MAP = new Map(QUALITIES.map((q, i) => [q.id, { ...q, order: i }]));
  const STATUS_MAP = new Map(STATUS_DEFS.map((s, i) => [s.id, { ...s, order: i }]));

  // Strict required sort comparator for Characters & Enemies (after splitting 一般 vs BOSS)
  // Order: Element -> Race (1st then 2nd) -> Class -> Japanese Gojuon (五十音)
  function compareUnitOrder(a, b) {
    if (Boolean(a.isBoss) !== Boolean(b.isBoss)) return a.isBoss ? 1 : -1;
    const ea = ELEMENT_MAP.get(a.element)?.order ?? 99;
    const eb = ELEMENT_MAP.get(b.element)?.order ?? 99;
    if (ea !== eb) return ea - eb;
    const ra0 = RACE_MAP.get(a.races[0])?.order ?? 99;
    const rb0 = RACE_MAP.get(b.races[0])?.order ?? 99;
    if (ra0 !== rb0) return ra0 - rb0;
    const ra1 = a.races[1] ? (RACE_MAP.get(a.races[1])?.order ?? 99) : -1;
    const rb1 = b.races[1] ? (RACE_MAP.get(b.races[1])?.order ?? 99) : -1;
    if (ra1 !== rb1) return ra1 - rb1;
    const ca = CLASS_MAP.get(a.classId)?.order ?? 99;
    const cb = CLASS_MAP.get(b.classId)?.order ?? 99;
    if (ca !== cb) return ca - cb;
    return (a.kana || a.name).localeCompare(b.kana || b.name, 'ja');
  }

  // Strict required sort comparator for Equipment (一般 vs EVENT -> Equip Slot -> Earliest Drop Stage)
  function compareEquipOrder(a, b) {
    const catA = a.category === 'event' ? 1 : 0;
    const catB = b.category === 'event' ? 1 : 0;
    if (catA !== catB) return catA - catB;
    const sa = SLOT_MAP.get(a.slot)?.order ?? 99;
    const sb = SLOT_MAP.get(b.slot)?.order ?? 99;
    if (sa !== sb) return sa - sb;
    if (a.dropOrder !== b.dropOrder) return a.dropOrder - b.dropOrder;
    const qa = QUALITY_MAP.get(a.quality)?.order ?? 0;
    const qb = QUALITY_MAP.get(b.quality)?.order ?? 0;
    if (qa !== qb) return qb - qa; // higher quality first among identical piece
    return (a.name || '').localeCompare(b.name || '', 'ja');
  }

  // Stage Stat Cap Formula: QuestBase(A, s) = 20 + 25*(A-1) + 2*(s-1)
  // Area 1: 20..38 | Area 2: 45..63 | Area 3: 70..88 | Area 4: 95..113 | Area 5: 120..138 | Area 6: 145..163
  function getStageQuestBase(area, stage) {
    return 20 + 25 * (area - 1) + 2 * (stage - 1);
  }

  function getHeroStageCaps(heroDef, area, stage) {
    const qb = getStageQuestBase(area, stage);
    const t = heroDef.tendency;
    return {
      hp:   Math.round(10 * qb + 200 + (t.hp || 0) * 18),
      atk:  qb + (t.atk || 0),
      matk: qb + (t.matk || 0),
      def:  qb + (t.def || 0),
      mdef: qb + (t.mdef || 0),
      spd:  qb + (t.spd || 0)
    };
  }

  // Diminishing probability curve P(gap) against stage cap
  // gap >= 11 => 42%, gap=7 => 18.6%, gap=4 => 6.8%, gap=2 => 2.0%, gap=1 => 0.6%, gap<=0 => 0%
  function getStatUpChance(gap, isHp) {
    if (gap <= 0) return 0;
    const normGap = isHp ? gap / 10 : gap;
    const clamped = Math.min(normGap, 11) / 11;
    return 0.42 * Math.pow(clamped, 1.8);
  }

  // Return the cleared stage with the highest growth cap (questBase), or null if none cleared yet
  function getHighestClearedStage(clearedStages, stages) {
    if (!clearedStages || !Array.isArray(stages)) return null;
    let best = null;
    for (const st of stages) {
      if (!clearedStages[st.id]) continue;
      if (!best || st.questBase > best.questBase) best = st;
    }
    return best;
  }

  // Combat Power (戦闘力) balanced weighting across offense, defense, speed, HP & resistance
  function calcUnitPower(stats) {
    return Math.round(
      stats.hp * 0.42 +
      Math.max(stats.atk, stats.matk) * 5.2 +
      Math.min(stats.atk, stats.matk) * 1.4 +
      stats.def * 3.4 +
      stats.mdef * 3.4 +
      stats.spd * 3.8
    );
  }

  // Embedded sprite & VFX atlas metadata (multi-row consolidated atlases; zero fetch() dependency on file://!)
  const ELEM_ROWS = ['fire', 'water', 'wind', 'light', 'dark', 'none'];
  const SPRITES_META = {
    // Foot heroes (48x48x13F x 8 rows)
    hero_cedric:  { file: 'heroes_foot_atlas.png',  row: 0, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [13, 6, 20, 20], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_shizuku: { file: 'heroes_foot_atlas.png',  row: 1, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [12, 3, 21, 21], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_haruka:  { file: 'heroes_foot_atlas.png',  row: 2, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [13, 6, 20, 20], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_claris:  { file: 'heroes_foot_atlas.png',  row: 3, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [14, 4, 20, 20], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_borg:    { file: 'heroes_foot_atlas.png',  row: 4, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [13, 5, 20, 20], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_lilith:  { file: 'heroes_foot_atlas.png',  row: 5, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [13, 5, 20, 20], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_varga:   { file: 'heroes_foot_atlas.png',  row: 6, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [12, 4, 21, 21], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_veil:    { file: 'heroes_foot_atlas.png',  row: 7, fw: 48, fh: 48, frames: 13, pivotY: 44, faceRect: [13, 6, 20, 20], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },

    // Bike heroes (72x56x13F x 6 rows)
    hero_ren:     { file: 'heroes_bike_atlas.png',  row: 0, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [21, 5, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_kagura:  { file: 'heroes_bike_atlas.png',  row: 1, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [24, 6, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_minato:  { file: 'heroes_bike_atlas.png',  row: 2, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [19, 5, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_sora:    { file: 'heroes_bike_atlas.png',  row: 3, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [23, 5, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_lucian:  { file: 'heroes_bike_atlas.png',  row: 4, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [22, 5, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_crow:    { file: 'heroes_bike_atlas.png',  row: 5, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [14, 9, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },

    // Mount heroes (72x56x13F x 6 rows)
    hero_aria:    { file: 'heroes_mount_atlas.png', row: 0, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [20, 2, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_baldo:   { file: 'heroes_mount_atlas.png', row: 1, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [23, 2, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_serina:  { file: 'heroes_mount_atlas.png', row: 2, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [22, 3, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_felis:   { file: 'heroes_mount_atlas.png', row: 3, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [22, 3, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_nox:     { file: 'heroes_mount_atlas.png', row: 4, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [22, 3, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },
    hero_garon:   { file: 'heroes_mount_atlas.png', row: 5, fw: 72, fh: 56, frames: 13, pivotY: 52, faceRect: [23, 2, 22, 22], tags: { idle: [0, 3], move: [4, 7], attack: [8, 12] } },

    // Area Bosses (Area 1 Big Slime 80x72 + Areas 2..6 Oblique 3/4 Bosses 112x96)
    boss_big_slime:      { file: 'boss_big_slime.png',   row: 0, fw: 80,  fh: 72, frames: 8, pivotY: 65, faceRect: [12, 16, 56, 54], tags: { idle: [0, 3], attack: [4, 7] } },
    boss_crimson_dragon: { file: 'bosses_new_atlas.png', row: 0, fw: 112, fh: 96, frames: 8, pivotY: 88, faceRect: [11, 19, 34, 34], tags: { idle: [0, 3], attack: [4, 7] } },
    boss_mist_spirit:    { file: 'bosses_new_atlas.png', row: 1, fw: 112, fh: 96, frames: 8, pivotY: 88, faceRect: [34, 10, 30, 30], tags: { idle: [0, 3], attack: [4, 7] } },
    boss_masked_sage:    { file: 'bosses_new_atlas.png', row: 2, fw: 112, fh: 96, frames: 8, pivotY: 88, faceRect: [37, 13, 30, 30], tags: { idle: [0, 3], attack: [4, 7] } },
    boss_steam_colossus: { file: 'bosses_new_atlas.png', row: 3, fw: 112, fh: 96, frames: 8, pivotY: 88, faceRect: [39, 10, 32, 32], tags: { idle: [0, 3], attack: [4, 7] } },
    boss_astral_god:     { file: 'bosses_new_atlas.png', row: 4, fw: 112, fh: 96, frames: 8, pivotY: 88, faceRect: [35,  6, 32, 32], tags: { idle: [0, 3], attack: [4, 7] } }
  };

  // Register 7 general enemy races x 6 element rows = 42 sprites
  ELEM_ROWS.forEach((el, row) => {
    SPRITES_META[`slime_${el}`] = {
      file: 'enemy_slime_atlas.png', row, fw: 32, fh: 32, frames: 8, pivotY: 28,
      faceRect: [5, 9, 22, 22], tags: { idle: [0, 3], attack: [4, 7] }
    };
  });
  const ENEMY_RACE_SHEETS = [
    ['human',   [12,  5, 24, 24]],
    ['dragon',  [ 5,  9, 26, 26]],
    ['god',     [11,  6, 26, 26]],
    ['fairy',   [14,  8, 24, 24]],
    ['beast',   [ 4, 13, 26, 26]],
    ['machine', [ 8,  7, 28, 28]]
  ];
  for (const [rId, faceRect] of ENEMY_RACE_SHEETS) {
    ELEM_ROWS.forEach((el, row) => {
      SPRITES_META[`enemy_${rId}_${el}`] = {
        file: `enemy_${rId}_atlas.png`, row, fw: 48, fh: 48, frames: 8, pivotY: 44,
        faceRect, tags: { idle: [0, 3], attack: [4, 7] }
      };
    });
  }

  const VFX_META = {
    vfx_elem_fire:     { file: 'vfx_elem_atlas.png',        row: 0, fw: 48,  fh: 48, frames: 6 },
    vfx_elem_water:    { file: 'vfx_elem_atlas.png',        row: 1, fw: 48,  fh: 48, frames: 6 },
    vfx_elem_wind:     { file: 'vfx_elem_atlas.png',        row: 2, fw: 48,  fh: 48, frames: 6 },
    vfx_elem_light:    { file: 'vfx_elem_atlas.png',        row: 3, fw: 48,  fh: 48, frames: 6 },
    vfx_elem_dark:     { file: 'vfx_elem_atlas.png',        row: 4, fw: 48,  fh: 48, frames: 6 },
    vfx_elem_none:     { file: 'vfx_elem_atlas.png',        row: 5, fw: 48,  fh: 48, frames: 6 },
    vfx_ult_cedric_1:  { file: 'vfx_ult_core64_atlas.png',  row: 0, fw: 64,  fh: 64, frames: 8 },
    vfx_ult_shizuku_1: { file: 'vfx_ult_core64_atlas.png',  row: 1, fw: 64,  fh: 64, frames: 8 },
    vfx_ult_cedric_2:  { file: 'vfx_ult_core112_atlas.png', row: 0, fw: 112, fh: 64, frames: 8 },
    vfx_ult_shizuku_2: { file: 'vfx_ult_core112_atlas.png', row: 1, fw: 112, fh: 64, frames: 8 },
    vfx_ult_aria:      { file: 'vfx_ult_core112_atlas.png', row: 2, fw: 112, fh: 64, frames: 8 },
    vfx_ult_ren:       { file: 'vfx_ult_core128_atlas.png', row: 0, fw: 128, fh: 72, frames: 8 },
    vfx_ult_haruka:    { file: 'vfx_ult_core128_atlas.png', row: 1, fw: 128, fh: 72, frames: 8 },
    vfx_ult_shizuku_3: { file: 'vfx_ult_core128_atlas.png', row: 2, fw: 128, fh: 72, frames: 8 },
    vfx_ult_claris:    { file: 'vfx_ult_core128_atlas.png', row: 3, fw: 128, fh: 72, frames: 8 }
  };
  [
    'kagura', 'minato', 'sora', 'lucian', 'crow',
    'baldo', 'serina', 'felis', 'nox', 'garon',
    'borg', 'lilith', 'varga', 'veil'
  ].forEach((hid, row) => {
    VFX_META[`vfx_ult_${hid}`] = { file: 'vfx_ult_new_atlas.png', row, fw: 128, fh: 72, frames: 8 };
  });

  const SPRITE_META = Object.freeze({
    sprites: Object.freeze(SPRITES_META),
    vfx: Object.freeze(VFX_META)
  });

  G.CONFIG = Object.freeze({
    ELEMENTS, RACES, CLASSES, GENDERS, EQUIP_SLOTS, QUALITIES,
    STAT_KEYS, STAT_LABELS, STATUS_DEFS, BUFF_LABELS,
    ICON_COUNT, BUFF_ICON_MAP, UI_ICONS,
    ELEMENT_MAP, RACE_MAP, CLASS_MAP, GENDER_MAP, SLOT_MAP, QUALITY_MAP, STATUS_MAP,
    SPRITE_META,
    PARTY_SIZE: 4,
    PRESET_COUNT: 6,
    BREAK_DMG_BONUS: 1.40,
    getElementMultiplier,
    compareUnitOrder,
    compareEquipOrder,
    getStageQuestBase,
    getHeroStageCaps,
    getHighestClearedStage,
    getStatUpChance,
    calcUnitPower
  });
})(window.SLOPPERS);
