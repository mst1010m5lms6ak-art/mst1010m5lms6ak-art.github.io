/* 異界超越 — Normal 6 Areas (30 stages), 8 Permanent Events (24 stages), Towers I-III (3x100F),
 * 6-Element Raids, 3 Total Assaults, and 6-Currency Exchange Shop (ZERO gacha!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  // 6 Normal Areas (each 5 stages: 1-4 are 3 WAVE normal, 5 is 4 WAVE boss stage with solo boss!)
  var NORMAL_AREAS = [
    {
      id: 'area_1', num: 1, name: '蒼緑の辺境街道', theme: 'frontier', stars: 1,
      setId: 'set_frontier', bossId: 'b_basalt', rewardHero: 'kaede',
      pool: ['e_goblin_fire', 'e_slime_aqua', 'e_bandit_axe', 'e_wolf_red'],
      shardDrops: ['baldo', 'renji', 'kaede'], baseGold: 140
    },
    {
      id: 'area_2', num: 2, name: '朱鳥の城下町', theme: 'crimson', stars: 2,
      setId: 'set_crimson', bossId: 'b_akagi', rewardHero: 'shizuku',
      pool: ['e_lantern_imp', 'e_drake_ember', 'e_fox_bamboo', 'e_wolf_red'],
      shardDrops: ['minato', 'kaede', 'shizuku'], baseGold: 240
    },
    {
      id: 'area_3', num: 3, name: '蒸気機工港', theme: 'steam', stars: 3,
      setId: 'set_steam', bossId: 'b_haganemaru', rewardHero: 'hayate',
      pool: ['e_steam_guard', 'e_wind_doll', 'e_shell_pirate', 'e_bandit_axe'],
      shardDrops: ['koharu', 'renji', 'hayate'], baseGold: 380
    },
    {
      id: 'area_4', num: 4, name: '硝子の氷原', theme: 'glacier', stars: 4,
      setId: 'set_glacier', bossId: 'b_fubuki', rewardHero: 'tamamo',
      pool: ['e_ice_sprite', 'e_snow_knight', 'e_slime_aqua', 'e_dusk_drake'],
      shardDrops: ['shizuku', 'minato', 'tamamo'], baseGold: 560
    },
    {
      id: 'area_5', num: 5, name: '黄昏の砂漠神殿', theme: 'desert', stars: 5,
      setId: 'set_desert', bossId: 'b_rasuha', rewardHero: 'tetsujin',
      pool: ['e_gale_hawk', 'e_sun_wyvern', 'e_bone_guard', 'e_shadow_mage'],
      shardDrops: ['hayate', 'tetsujin', 'koharu'], baseGold: 820
    },
    {
      id: 'area_6', num: 6, name: '星鉄の空中回廊', theme: 'astral', stars: 6,
      setId: 'set_astral', bossId: 'b_tellus', rewardHero: 'subaru',
      pool: ['e_holy_golem', 'e_prism_drone', 'e_bell_cherub', 'e_dusk_drake'],
      shardDrops: ['tamamo', 'tetsujin', 'subaru'], baseGold: 1180
    }
  ];

  // Expand 30 normal stages with deterministic WAVE layouts
  var NORMAL_STAGES = [];
  var STAGE_MAP = Object.create(null);

  for (var a = 0; a < NORMAL_AREAS.length; a++) {
    var ar = NORMAL_AREAS[a];
    ar.stages = [];
    for (var s = 1; s <= 5; s++) {
      var isBoss = (s === 5);
      var stId = ar.id + '_' + s;
      var stStars = Math.min(7, ar.stars + (s >= 4 ? 1 : 0));
      var waves = [];
      for (var w = 0; w < 3; w++) {
        var cnt = (w === 0) ? 2 : 3;
        var grp = [];
        for (var k = 0; k < cnt; k++) {
          grp.push(ar.pool[(s + w + k) % ar.pool.length]);
        }
        waves.push({ foes: grp, isBossWave: false });
      }
      if (isBoss) {
        waves.push({ foes: [ar.bossId], isBossWave: true }); // Boss ALWAYS appears alone (1 body)!
      }
      var st = {
        id: stId, mode: 'normal', areaId: ar.id, areaNum: ar.num, stageNum: s,
        name: ar.num + '-' + s + ' ' + ar.name + (isBoss ? '・主戦' : ''),
        shortName: ar.num + '-' + s + (isBoss ? ' 頭目' : ''),
        theme: ar.theme, stars: stStars, scaleMult: 0.72 + (a * 0.42) + (s - 1) * 0.08,
        isBossStage: isBoss, bossId: isBoss ? ar.bossId : null,
        waves: waves, setId: ar.setId,
        gold: Math.round(ar.baseGold * (1 + (s - 1) * 0.25) * (isBoss ? 1.5 : 1)),
        medalAuto: isBoss ? (3 + a) : (1 + Math.floor(a / 2)),
        shardPool: ar.shardDrops,
        firstHero: isBoss ? ar.rewardHero : null,
        firstGold: isBoss ? ar.baseGold * 4 : ar.baseGold * 2
      };
      ar.stages.push(st);
      NORMAL_STAGES.push(st);
      STAGE_MAP[stId] = st;
    }
  }

  // 8 Permanent Events (4 seasonal + 4 non-seasonal including mandatory Academy!)
  var EVENTS = [
    {
      id: 'ev_spring', kind: '季節', name: '春宴・千年桜の宵', theme: 'ev_spring', stars: 2,
      setId: 'set_sakura', bossId: 'b_konoha', heroId: 'sakura',
      pool: ['e_petal_spirit', 'e_fox_bamboo', 'e_slime_aqua']
    },
    {
      id: 'ev_summer', kind: '季節', name: '盛夏海岸の潮騒', theme: 'ev_summer', stars: 3,
      setId: 'set_summer', bossId: 'b_oowada', heroId: 'nagisa',
      pool: ['e_shell_pirate', 'e_slime_aqua', 'e_gale_hawk']
    },
    {
      id: 'ev_autumn', kind: '季節', name: '秋灯収穫祭', theme: 'ev_autumn', stars: 3,
      setId: 'set_autumn', bossId: 'b_tomoshi', heroId: 'rou',
      pool: ['e_lantern_imp', 'e_shadow_mage', 'e_goblin_fire']
    },
    {
      id: 'ev_winter', kind: '季節', name: '白銀聖夜の鐘', theme: 'ev_winter', stars: 4,
      setId: 'set_winter', bossId: 'b_shirokane', heroId: 'noel',
      pool: ['e_snow_knight', 'e_ice_sprite', 'e_bell_cherub']
    },
    {
      id: 'ev_school', kind: '学園', name: '星ヶ丘交界学園', theme: 'ev_school', stars: 2,
      setId: 'set_school', bossId: 'b_daigo', heroId: 'akari',
      pool: ['e_school_punk', 'e_dojo_monk', 'e_wind_doll']
    },
    {
      id: 'ev_martial', kind: '武闘', name: '蒼天武闘大会', theme: 'ev_martial', stars: 4,
      setId: 'set_martial', bossId: 'b_tenryu', heroId: 'gouki',
      pool: ['e_dojo_monk', 'e_wolf_red', 'e_drake_ember']
    },
    {
      id: 'ev_onsen', kind: '秘湯', name: '湯煙温泉郷', theme: 'ev_onsen', stars: 3,
      setId: 'set_onsen', bossId: 'b_bunbuku', heroId: 'yuno',
      pool: ['e_slime_aqua', 'e_lantern_imp', 'e_fox_bamboo']
    },
    {
      id: 'ev_thief', kind: '夜曲', name: '白銀仮面の怪盗夜曲', theme: 'ev_thief', stars: 5,
      setId: 'set_phantom', bossId: 'b_masca', heroId: 'shion',
      pool: ['e_phantom_doll', 'e_shadow_mage', 'e_bone_guard']
    }
  ];

  var EV_TIERS = ['初級', '上級', '頭目戦'];
  for (var e = 0; e < EVENTS.length; e++) {
    var ev = EVENTS[e];
    ev.stages = [];
    for (var t = 1; t <= 3; t++) {
      var isB = (t === 3);
      var eid = ev.id + '_' + t;
      var ws = [];
      for (var ew = 0; ew < 3; ew++) {
        ws.push({ foes: [ev.pool[ew % 3], ev.pool[(ew + 1) % 3], ev.pool[(ew + t) % 3]], isBossWave: false });
      }
      if (isB) ws.push({ foes: [ev.bossId], isBossWave: true });
      var stEv = {
        id: eid, mode: 'event', eventId: ev.id, tier: t,
        name: ev.name + '・' + EV_TIERS[t - 1],
        shortName: ev.kind + ' ' + EV_TIERS[t - 1],
        theme: ev.theme, stars: Math.min(7, ev.stars + (t - 1)),
        scaleMult: 0.85 + (ev.stars - 1) * 0.34 + (t - 1) * 0.32,
        isBossStage: isB, bossId: isB ? ev.bossId : null,
        waves: ws, setId: ev.setId,
        gold: Math.round((180 + ev.stars * 110) * t),
        eventCur: 12 * t + (isB ? 16 : 0),
        medalAuto: isB ? 4 : 2,
        shardPool: [ev.heroId]
      };
      ev.stages.push(stEv);
      STAGE_MAP[eid] = stEv;
    }
  }

  // 3 Towers (Ⅰ〜Ⅲ, NO theme gimmick differences — pure progressive difficulty, 100F each, first-clear reward EVERY floor!)
  var TOWERS = [
    { id: 'tower_1', num: 1, name: '蒼石の塔（Ⅰ）', theme: 'tower_1', bossId: 'b_tower_seiran', baseStars: 2, baseScale: 1.00, perFloor: 0.015, curBase: 8, goldBase: 220 },
    { id: 'tower_2', num: 2, name: '赤銅の塔（Ⅱ）', theme: 'tower_2', bossId: 'b_tower_kanaya', baseStars: 4, baseScale: 1.48, perFloor: 0.016, curBase: 14, goldBase: 420 },
    { id: 'tower_3', num: 3, name: '黒曜の塔（Ⅲ）', theme: 'tower_3', bossId: 'b_tower_yomi',   baseStars: 5, baseScale: 1.92, perFloor: 0.017, curBase: 22, goldBase: 720 }
  ];

  var ALL_REG_ENEMIES = IKAI.DATA_ENEMIES.LIST.map(function (x) { return x.id; });
  var SUB_BOSS_POOL = ['b_basalt', 'b_akagi', 'b_haganemaru', 'b_fubuki', 'b_rasuha', 'b_tellus', 'b_daigo', 'b_tenryu', 'b_masca'];

  function buildTowerStage(towerId, floor) {
    var tw = TOWERS[0];
    for (var i = 0; i < TOWERS.length; i++) if (TOWERS[i].id === towerId) { tw = TOWERS[i]; break; }
    var fl = Math.max(1, Math.min(100, Math.floor(floor || 1)));
    var isMajorBoss = (fl === 50 || fl === 100);
    var isTenBoss = (fl % 10 === 0);
    var stStars = Math.max(1, Math.min(7, tw.baseStars + Math.floor((fl - 1) / 34)));
    var scale = tw.baseScale + (fl - 1) * tw.perFloor;
    var waves = [];
    if (isMajorBoss || isTenBoss) {
      var bid = isMajorBoss ? tw.bossId : SUB_BOSS_POOL[(tw.num * 3 + Math.floor(fl / 10)) % SUB_BOSS_POOL.length];
      waves.push({ foes: [bid], isBossWave: true }); // Solo large boss!
    } else {
      var cnt = fl < 20 ? 2 : 3;
      var grp = [];
      for (var k = 0; k < cnt; k++) {
        grp.push(ALL_REG_ENEMIES[(tw.num * 7 + fl * 3 + k * 5) % ALL_REG_ENEMIES.length]);
      }
      waves.push({ foes: grp, isBossWave: false });
    }
    return {
      id: tw.id + '_f' + fl, mode: 'tower', towerId: tw.id, floor: fl,
      name: tw.name + ' ' + fl + 'F' + (isMajorBoss ? '・塔主' : isTenBoss ? '・番人' : ''),
      shortName: '塔' + tw.num + ' ' + fl + 'F',
      theme: tw.theme, stars: stStars, scaleMult: scale,
      isBossStage: isMajorBoss || isTenBoss,
      bossId: (isMajorBoss || isTenBoss) ? waves[0].foes[0] : null,
      bossPhasesOverride: (fl === 100) ? 3 : (fl === 50 ? 2 : 1),
      waves: waves,
      firstTowerCur: tw.curBase + (isMajorBoss ? 120 : isTenBoss ? 35 : Math.floor(fl / 10) * 2),
      firstGold: Math.round(tw.goldBase * (1 + fl * 0.04) * (isMajorBoss ? 4 : isTenBoss ? 2 : 1)),
      firstCore: (fl === 50) ? 1 : (fl === 100 ? 3 : 0),
      gold: Math.round(tw.goldBase * 0.35),
      setId: NORMAL_AREAS[Math.min(5, tw.num * 2 - 1)].setId
    };
  }

  // 6-Element Raids (3 tiers each, long 3-phase solo boss fights!)
  var RAIDS = [
    { id: 'raid_fire',    el: 'fire',    name: '炎帝竜エンマ討伐',       bossId: 'b_raid_enma',      theme: 'raid_fire',    setId: 'set_crimson' },
    { id: 'raid_water',   el: 'water',   name: '海皇龍ワダツミ討伐',     bossId: 'b_raid_wadatsumi', theme: 'raid_water',   setId: 'set_glacier' },
    { id: 'raid_wind',    el: 'wind',    name: '大鷲王オオカゼ討伐',     bossId: 'b_raid_ookaze',    theme: 'raid_wind',    setId: 'set_desert' },
    { id: 'raid_light',   el: 'light',   name: '黄金機神アサヒ討伐',     bossId: 'b_raid_asahi',     theme: 'raid_light',   setId: 'set_astral' },
    { id: 'raid_dark',    el: 'dark',    name: '双角竜ヤミガミ討伐',     bossId: 'b_raid_yamigami',  theme: 'raid_dark',    setId: 'set_autumn' },
    { id: 'raid_neutral', el: 'neutral', name: '白鉄巨神オベリスク討伐', bossId: 'b_raid_obelisk',   theme: 'raid_neutral', setId: 'set_steam' }
  ];

  var RAID_TIERS = [
    { tier: 1, label: '初級', stars: 3, scale: 1.72, cur: 14, gold: 420, medal: 2 },
    { tier: 2, label: '上級', stars: 5, scale: 2.08, cur: 30, gold: 880, medal: 4 },
    { tier: 3, label: '極級', stars: 7, scale: 2.68, cur: 60, gold: 1680, medal: 6 }
  ];

  function buildRaidStage(raidId, tier) {
    var rd = RAIDS[0];
    for (var i = 0; i < RAIDS.length; i++) if (RAIDS[i].id === raidId) { rd = RAIDS[i]; break; }
    var td = RAID_TIERS[Math.max(0, Math.min(2, (tier || 1) - 1))];
    return {
      id: rd.id + '_t' + td.tier, mode: 'raid', raidId: rd.id, tier: td.tier,
      name: rd.name + '・' + td.label, shortName: '討伐 ' + td.label,
      theme: rd.theme, stars: td.stars, scaleMult: td.scale,
      isBossStage: true, bossId: rd.bossId, bossPhasesOverride: 3,
      waves: [{ foes: [rd.bossId], isBossWave: true }],
      raidCur: td.cur, gold: td.gold, medalAuto: td.medal, setId: rd.setId,
      shardPool: ['mizuchi', 'yakumo']
    };
  }

  // 3 Total Assault Departments (fight until party defeat -> score -> currency + finite milestone rewards!)
  var ASSAULTS = [
    {
      id: 'as_phys', name: '物理の試練：クリスタ', rec: '物理推奨', bossId: 'b_as_crysta', theme: 'assault_phys',
      tip: '高い魔防と魔鏡を持つ神官。物理攻撃・破甲・防御貫通で高得点を目指せる。',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    },
    {
      id: 'as_mag', name: '魔法の試練：ガンテツ', rec: '魔法推奨', bossId: 'b_as_gantetsu', theme: 'assault_mag',
      tip: '分厚い玄鉄装甲の重戦車。魔法攻撃・魔蝕・継続ダメージが通りやすい。',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    },
    {
      id: 'as_cc', name: '妨害の試練：ナラシ', rec: 'CC推奨', bossId: 'b_as_narashi', theme: 'assault_cc',
      tip: '高速の三尾妖獣。気絶・凍結・睡眠・拘束・沈黙を当てるたび（耐性中も！）大きく得点加算＆BREAK削り！',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    }
  ];

  function buildAssaultStage(asId) {
    var as = ASSAULTS[0];
    for (var i = 0; i < ASSAULTS.length; i++) if (ASSAULTS[i].id === asId) { as = ASSAULTS[i]; break; }
    return {
      id: as.id, mode: 'assault', assaultId: as.id,
      name: as.name, shortName: '総力 ' + as.rec,
      theme: as.theme, stars: 5, scaleMult: 1.05,
      isBossStage: true, bossId: as.bossId,
      waves: [{ foes: [as.bossId], isBossWave: true }],
      rec: as.rec
    };
  }

  // 6-Currency Exchange Shop (100% deterministic — ZERO gacha/lootbox!)
  var SHOP_TABS = [
    { id: 'event',   name: '祝祭の札',   cur: 'event',   desc: '常設イベント周回で手に入る札。8人の仲間や確定品質の祝祭装備と交換。' },
    { id: 'tower',   name: '塔の証',     cur: 'tower',   desc: '塔Ⅰ〜Ⅲの各階初回制覇で手に入る証。精鋭3人や星核と交換。' },
    { id: 'arena',   name: '闘技の勲章', cur: 'arena',   desc: '闘技場の勝利で手に入る勲章。技に秀でた3人や欠片と交換。' },
    { id: 'raid',    name: '討伐の印',   cur: 'raid',    desc: '6属性レイドの討伐報酬。長期戦に強い2人や星核と交換。' },
    { id: 'assault', name: '戦功章',     cur: 'assault', desc: '総力戦のスコア報酬。無属性狙撃手カナメや星核と交換。' },
    { id: 'medal',   name: '異界メダル', cur: 'medal',   desc: '自動周回でクリアした時のみ手に入る特別なメダル。イバラや初期仲間の欠片と交換。' }
  ];

  function buildShopItems() {
    var out = { event: [], tower: [], arena: [], raid: [], assault: [], medal: [] };
    function addHero(tab, heroId, unlockCost, shardCost) {
      out[tab].push({ key: tab + '_h_' + heroId, kind: 'hero', heroId: heroId, cost: unlockCost, cur: tab });
      out[tab].push({ key: tab + '_s_' + heroId, kind: 'shard', heroId: heroId, qty: 10, cost: shardCost, cur: tab });
    }
    // Event 8 heroes
    var evHeroes = ['sakura', 'nagisa', 'rou', 'noel', 'akari', 'gouki', 'yuno', 'shion'];
    for (var i = 0; i < evHeroes.length; i++) addHero('event', evHeroes[i], 120, 45);
    out.event.push({ key: 'ev_eq_school_w', kind: 'equip', eqId: 'eq_school_weapon', quality: 2, cost: 80, cur: 'event', label: '特注・霊木木刀（優・確定）' });
    out.event.push({ key: 'ev_eq_school_a', kind: 'equip', eqId: 'eq_school_armor', quality: 2, cost: 80, cur: 'event', label: '星ヶ丘の特攻学ラン（優・確定）' });
    out.event.push({ key: 'ev_gold', kind: 'gold', qty: 2000, cost: 30, cur: 'event' });

    // Tower 3 heroes
    addHero('tower', 'garou', 140, 50);
    addHero('tower', 'arte', 180, 60);
    addHero('tower', 'ryuuga', 180, 60);
    out.tower.push({ key: 'tw_core', kind: 'core', qty: 1, cost: 110, cur: 'tower' });
    out.tower.push({ key: 'tw_gold', kind: 'gold', qty: 3000, cost: 40, cur: 'tower' });

    // Arena 3 heroes
    addHero('arena', 'volt', 130, 45);
    addHero('arena', 'tsubaki', 160, 55);
    addHero('arena', 'doran', 130, 45);
    out.arena.push({ key: 'ar_core', kind: 'core', qty: 1, cost: 100, cur: 'arena' });
    out.arena.push({ key: 'ar_gold', kind: 'gold', qty: 2500, cost: 35, cur: 'arena' });

    // Raid 2 heroes
    addHero('raid', 'mizuchi', 180, 60);
    addHero('raid', 'yakumo', 180, 60);
    out.raid.push({ key: 'rd_core', kind: 'core', qty: 1, cost: 120, cur: 'raid' });
    out.raid.push({ key: 'rd_eq_ast', kind: 'equip', eqId: 'eq_astral_weapon', quality: 3, cost: 190, cur: 'raid', label: '星鉄の聖槍剣（匠・確定）' });
    out.raid.push({ key: 'rd_gold', kind: 'gold', qty: 3500, cost: 45, cur: 'raid' });

    // Assault 1 hero
    addHero('assault', 'kaname', 200, 65);
    out.assault.push({ key: 'as_core', kind: 'core', qty: 1, cost: 110, cur: 'assault' });
    out.assault.push({ key: 'as_eq_mar', kind: 'equip', eqId: 'eq_martial_weapon', quality: 3, cost: 170, cur: 'assault', label: '白虎の鉄籠手（匠・確定）' });
    out.assault.push({ key: 'as_gold', kind: 'gold', qty: 4000, cost: 45, cur: 'assault' });

    // Medal (auto-loop clear exclusive!) 1 hero + starter & story shards
    addHero('medal', 'ibara', 160, 50);
    var medShards = ['baldo', 'renji', 'minato', 'koharu', 'kaede', 'shizuku', 'hayate', 'tamamo', 'tetsujin', 'subaru'];
    for (var m = 0; m < medShards.length; m++) {
      out.medal.push({ key: 'md_s_' + medShards[m], kind: 'shard', heroId: medShards[m], qty: 10, cost: 30, cur: 'medal' });
    }
    out.medal.push({ key: 'md_core', kind: 'core', qty: 1, cost: 90, cur: 'medal' });
    out.medal.push({ key: 'md_gold', kind: 'gold', qty: 2500, cost: 20, cur: 'medal' });
    return out;
  }

  IKAI.DATA_WORLD = Object.freeze({
    NORMAL_AREAS: NORMAL_AREAS,
    NORMAL_STAGES: NORMAL_STAGES,
    EVENTS: EVENTS,
    STAGE_MAP: STAGE_MAP,
    TOWERS: TOWERS,
    RAIDS: RAIDS,
    RAID_TIERS: RAID_TIERS,
    ASSAULTS: ASSAULTS,
    SHOP_TABS: SHOP_TABS,
    SHOP_ITEMS: buildShopItems(),
    buildTowerStage: buildTowerStage,
    buildRaidStage: buildRaidStage,
    buildAssaultStage: buildAssaultStage
  });
})(window);
