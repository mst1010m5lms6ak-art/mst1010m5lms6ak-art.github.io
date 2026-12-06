/* 異界超越 — Normal 6 Areas (30 stages), 8 Events (24 stages, unique tokens!), Towers I-III (3x100F),
 * 6-Element Raids, 3 Total Assaults (4x3 relay), and Deterministic Exchange Shop (ZERO gacha, ZERO meta text!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var NORMAL_AREAS = [
    {
      id: 'area_1', num: 1, name: '蒼緑の辺境街道', theme: 'frontier', stars: 1,
      tagline: '旅立ちの草原と古砦を抜ける一本道',
      accent: '#54cf8a',
      coverBg: 'linear-gradient(155deg, #1d4a3a 0%, #152b38 56%, #0f1826 100%)',
      setId: 'set_frontier', bossId: 'b_basalt', rewardHero: 'kaede',
      pool: ['e_blade_fire', 'e_slime_aqua', 'e_slime_wind', 'e_blade_neutral', 'e_wolf_fire', 'e_bigslime_wind'],
      recHeroes: ['baldo', 'minato', 'renji', 'koharu'], recNote: '炎の鉄鱗竜には水属性のミナト・シズクが有利',
      shardDrops: ['baldo', 'renji', 'kaede'], baseGold: 140
    },
    {
      id: 'area_2', num: 2, name: '朱鳥の城下町', theme: 'crimson', stars: 2,
      tagline: '紅の提灯が灯る鬼武者統治の城下',
      accent: '#ef6347',
      coverBg: 'linear-gradient(155deg, #5e2226 0%, #341828 56%, #141220 100%)',
      setId: 'set_crimson', bossId: 'b_akagi', rewardHero: 'shizuku',
      pool: ['e_sprite_fire', 'e_slime_fire', 'e_drake_fire', 'e_wolf_wind', 'e_spirit_fire', 'e_bigslime_fire'],
      recHeroes: ['minato', 'shizuku', 'kaiga', 'marina'], recNote: '大鬼武者は炎属性・高物攻。水属性と守護役が有効',
      shardDrops: ['minato', 'kaede', 'shizuku'], baseGold: 240
    },
    {
      id: 'area_3', num: 3, name: '蒸気機工港', theme: 'steam', stars: 3,
      tagline: '白煙と真鍮歯車が唸る鋼鉄の港湾',
      accent: '#d6aa52',
      coverBg: 'linear-gradient(155deg, #4f3a1e 0%, #2a2736 56%, #121520 100%)',
      setId: 'set_steam', bossId: 'b_haganemaru', rewardHero: 'hayate',
      pool: ['e_mech_neutral', 'e_slime_neutral', 'e_mech_wind', 'e_mech_fire', 'e_wolf_water', 'e_bigslime_neutral'],
      recHeroes: ['kurogane', 'gears', 'todoroki', 'minato'], recNote: '重汽巨兵は物防が高い。盾削り・破甲や魔法攻撃が有効',
      shardDrops: ['koharu', 'renji', 'hayate'], baseGold: 380
    },
    {
      id: 'area_4', num: 4, name: '硝子の氷原', theme: 'glacier', stars: 4,
      tagline: '白狼王の遠吠え響く透き通る極寒の地',
      accent: '#4fb3eb',
      coverBg: 'linear-gradient(155deg, #1b4b6b 0%, #172b46 56%, #0d1628 100%)',
      setId: 'set_glacier', bossId: 'b_fubuki', rewardHero: 'tamamo',
      pool: ['e_sprite_water', 'e_blade_water', 'e_slime_aqua', 'e_drake_water', 'e_mech_water', 'e_bigslime_water'],
      recHeroes: ['hayate', 'zepha', 'arashi', 'koharu'], recNote: '凍河の白狼王は水属性・高速。風属性アタッカーが有利',
      shardDrops: ['shizuku', 'minato', 'tamamo'], baseGold: 560
    },
    {
      id: 'area_5', num: 5, name: '黄昏の砂漠神殿', theme: 'desert', stars: 5,
      tagline: '双翼神が眠る黄金砂と冥影の古神殿',
      accent: '#b676f2',
      coverBg: 'linear-gradient(155deg, #4b2d5a 0%, #3d2c28 56%, #141220 100%)',
      setId: 'set_desert', bossId: 'b_rasuha', rewardHero: 'tetsujin',
      pool: ['e_drake_wind', 'e_slime_dark', 'e_spirit_wind', 'e_blade_dark', 'e_sprite_dark', 'e_bigslime_dark'],
      recHeroes: ['kaede', 'renji', 'souga', 'guren'], recNote: '双翼神は風属性・高魔攻。炎属性と浄護・回復役が活躍',
      shardDrops: ['hayate', 'tetsujin', 'koharu'], baseGold: 820
    },
    {
      id: 'area_6', num: 6, name: '星鉄の空中回廊', theme: 'astral', stars: 6,
      tagline: '星環の守護神が鎮座する雲上の白鉄回廊',
      accent: '#f2cf5c',
      coverBg: 'linear-gradient(155deg, #2b4478 0%, #242b52 56%, #0e1428 100%)',
      setId: 'set_astral', bossId: 'b_tellus', rewardHero: 'subaru',
      pool: ['e_spirit_light', 'e_slime_light', 'e_mech_light', 'e_drake_light', 'e_blade_light', 'e_bigslime_light'],
      recHeroes: ['tamamo', 'nuera', 'kagerou', 'ryuuga'], recNote: '星環の守護神は光属性2段階。闇属性火力と耐久役を揃えよう',
      shardDrops: ['tamamo', 'tetsujin', 'subaru'], baseGold: 1180
    }
  ];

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
        waves.push({ foes: [ar.bossId], isBossWave: true });
      }
      var st = {
        id: stId, mode: 'normal', areaId: ar.id, areaNum: ar.num, stageNum: s,
        name: ar.num + '-' + s + ' ' + ar.name + (isBoss ? '・BOSS' : ''),
        shortName: ar.num + '-' + s + (isBoss ? ' BOSS' : ''),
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

  // 8 Events — each with its own currency token & distinct booklet cover palette!
  var EVENTS = [
    {
      id: 'ev_spring', kind: '季節', name: '春宴・千年桜の宵', shortTitle: '千年桜の宵', theme: 'ev_spring', stars: 2,
      curId: 'ev_sakura', curName: '桜花の栞',
      accent: '#f08db4', coverBg: 'linear-gradient(155deg, #3b223d 0%, #5c2f52 50%, #24172b 100%)',
      tagline: '薄桃の花吹雪舞う夜宴の記憶',
      setId: 'set_sakura', bossId: 'b_konoha', heroId: 'sakura',
      recHeroes: ['kaede', 'souga', 'guren', 'solon'], recNote: '風の大樹精。炎属性火力と睡眠対策の浄護が好相性',
      pool: ['e_sprite_wind', 'e_wolf_wind', 'e_slime_wind']
    },
    {
      id: 'ev_summer', kind: '季節', name: '盛夏海岸の潮騒', shortTitle: '盛夏海岸', theme: 'ev_summer', stars: 3,
      curId: 'ev_summer', curName: '潮騒の貝貨',
      accent: '#5cd4f2', coverBg: 'linear-gradient(155deg, #123c5c 0%, #1d648a 52%, #13283d 100%)',
      tagline: '白波と珊瑚が煌めく真夏の浜辺',
      setId: 'set_summer', bossId: 'b_oowada', heroId: 'nagisa',
      recHeroes: ['hayate', 'zepha', 'arashi', 'yakumo'], recNote: '水の巨甲亀。風属性と破甲・魔攻で硬い甲羅を突破',
      pool: ['e_slime_aqua', 'e_spirit_water', 'e_drake_water']
    },
    {
      id: 'ev_autumn', kind: '季節', name: '秋灯収穫祭', shortTitle: '秋灯収穫祭', theme: 'ev_autumn', stars: 3,
      curId: 'ev_autumn', curName: '秋灯の琥珀',
      accent: '#f29f3d', coverBg: 'linear-gradient(155deg, #3b1c2e 0%, #6b3024 52%, #241421 100%)',
      tagline: '南瓜灯と紅葉が彩る豊穣の宵',
      setId: 'set_autumn', bossId: 'b_tomoshi', heroId: 'rou',
      recHeroes: ['lumina', 'arte', 'solon', 'claire'], recNote: '闇の灯火鬼。光属性火力と継続被害の浄化が有効',
      pool: ['e_sprite_dark', 'e_spirit_dark', 'e_slime_dark']
    },
    {
      id: 'ev_winter', kind: '季節', name: '白銀聖夜の鐘', shortTitle: '白銀聖夜', theme: 'ev_winter', stars: 4,
      curId: 'ev_winter', curName: '聖夜の銀鈴',
      accent: '#b8d7f5', coverBg: 'linear-gradient(155deg, #152b4a 0%, #2b4f7d 52%, #131f33 100%)',
      tagline: '聖歌と銀雪が降り積もる星の夜',
      setId: 'set_winter', bossId: 'b_shirokane', heroId: 'noel',
      recHeroes: ['nuera', 'chloe', 'kagerou', 'tamamo'], recNote: '光の白鹿神。闇属性と再生を上回る集中火力が鍵',
      pool: ['e_sprite_light', 'e_wolf_light', 'e_spirit_light']
    },
    {
      id: 'ev_school', kind: '学園', name: '異界学園', shortTitle: '異界学園', theme: 'ev_school', stars: 2,
      curId: 'ev_school', curName: '学園の徽章',
      accent: '#f2cf5c', coverBg: 'linear-gradient(155deg, #1b3159 0%, #2f548f 52%, #152138 100%)',
      tagline: '異界の生徒が集う熱血の学び舎',
      setId: 'set_school', bossId: 'b_daigo', heroId: 'akari',
      recHeroes: ['baldo', 'renji', 'todoroki', 'koharu'], recNote: '無属性の豪腕型。盾削りと鉄壁バフで安定攻略',
      pool: ['e_blade_neutral', 'e_wolf_neutral', 'e_mech_neutral']
    },
    {
      id: 'ev_martial', kind: '武闘', name: '蒼天武闘大会', shortTitle: '蒼天武闘', theme: 'ev_martial', stars: 4,
      curId: 'ev_martial', curName: '蒼天の武牌',
      accent: '#e0894a', coverBg: 'linear-gradient(155deg, #422217 0%, #733c22 52%, #261611 100%)',
      tagline: '剛拳と気迫がぶつかる蒼穹の闘場',
      setId: 'set_martial', bossId: 'b_tenryu', heroId: 'gouki',
      recHeroes: ['guren', 'souga', 'tsubaki', 'akari'], recNote: '風の古竜師範。炎属性の連撃・破砕で押し切ろう',
      pool: ['e_blade_wind', 'e_drake_wind', 'e_wolf_fire']
    },
    {
      id: 'ev_onsen', kind: '秘湯', name: '湯煙温泉郷', shortTitle: '湯煙温泉郷', theme: 'ev_onsen', stars: 3,
      curId: 'ev_onsen', curName: '湯煙の木札',
      accent: '#d9b17c', coverBg: 'linear-gradient(155deg, #273445 0%, #4d4239 52%, #1b222c 100%)',
      tagline: '霊泉の湯気が心身を癒やす山あいの宿',
      setId: 'set_onsen', bossId: 'b_bunbuku', heroId: 'yuno',
      recHeroes: ['volt', 'sakura', 'zepha', 'sorato'], recNote: '水の大湯煙狸。風属性と衰弱対策・再生解除が有効',
      pool: ['e_slime_aqua', 'e_sprite_water', 'e_spirit_neutral']
    },
    {
      id: 'ev_thief', kind: '夜曲', name: '白銀仮面の怪盗夜曲', shortTitle: '怪盗夜曲', theme: 'ev_thief', stars: 5,
      curId: 'ev_thief', curName: '怪盗の予告状',
      accent: '#ba82f2', coverBg: 'linear-gradient(155deg, #1b1636 0%, #3a2763 52%, #110f24 100%)',
      tagline: '月下の時計塔に届く一枚の予告状',
      setId: 'set_phantom', bossId: 'b_masca', heroId: 'shion',
      recHeroes: ['claire', 'arte', 'lumina', 'baldo'], recNote: '闇の怪盗王。光属性と必中寄り手数・浄護が活躍',
      pool: ['e_mech_dark', 'e_wolf_dark', 'e_drake_dark']
    }
  ];

  var EVENT_MAP = Object.create(null);
  var EV_ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ'];
  for (var e = 0; e < EVENTS.length; e++) {
    var ev = EVENTS[e];
    EVENT_MAP[ev.id] = ev;
    ev.stages = [];
    for (var t = 1; t <= 10; t++) {
      var isB = (t === 5 || t === 10);
      var eid = ev.id + '_' + t;
      var ws = [];
      var waveCnt = t <= 3 ? 2 : 3;
      for (var ew = 0; ew < waveCnt; ew++) {
        ws.push({ foes: [ev.pool[ew % 3], ev.pool[(ew + 1) % 3], ev.pool[(ew + t) % 3]], isBossWave: false });
      }
      if (isB) ws.push({ foes: [ev.bossId], isBossWave: true });
      var stageStars = Math.max(1, Math.min(7, ev.stars + Math.floor((t - 1) * 0.45)));
      var stEv = {
        id: eid, mode: 'event', eventId: ev.id, tier: t,
        name: ev.name + ' ' + EV_ROMAN[t - 1] + (isB ? '・BOSS' : ''),
        shortName: ev.shortTitle + ' ' + EV_ROMAN[t - 1],
        tierLabel: EV_ROMAN[t - 1],
        theme: ev.theme, stars: stageStars,
        scaleMult: 0.72 + (ev.stars - 1) * 0.28 + (t - 1) * 0.16 + (t === 10 ? 0.28 : 0),
        isBossStage: isB, bossId: isB ? ev.bossId : null,
        bossPhasesOverride: t === 10 ? 2 : 1,
        waves: ws, setId: ev.setId,
        gold: Math.round((120 + ev.stars * 68) * (0.8 + t * 0.38) * (t === 10 ? 1.24 : (t === 5 ? 1.08 : 1))),
        eventCurId: ev.curId,
        eventCurName: ev.curName,
        eventCur: Math.round(6 + t * 5.2 + (t === 5 ? 2 : t === 10 ? 16 : 0)),
        medalAuto: t >= 10 ? 5 : (t >= 7 ? 4 : (t >= 4 ? 3 : 2)),
        shardPool: [ev.heroId]
      };
      ev.stages.push(stEv);
      STAGE_MAP[eid] = stEv;
    }
  }

  // 3 Towers (Ⅰ〜Ⅲ, 100F each, progressive difficulty, first-clear reward every floor)
  var TOWERS = [
    { id: 'tower_1', num: 1, name: '蒼石の塔（Ⅰ）', theme: 'tower_1', bossId: 'b_tower_seiran', baseStars: 2, baseScale: 1.00, perFloor: 0.015, curBase: 8, goldBase: 220, recHeroes: ['hayate', 'zepha', 'arashi', 'koharu'], recNote: '蒼石巨竜（水）対策に風属性と回復役を編成' },
    { id: 'tower_2', num: 2, name: '赤銅の塔（Ⅱ）', theme: 'tower_2', bossId: 'b_tower_kanaya', baseStars: 4, baseScale: 1.48, perFloor: 0.016, curBase: 14, goldBase: 420, recHeroes: ['kaiga', 'mizuchi', 'kaito', 'marina'], recNote: '鍛冶機神（炎）対策に水属性と火傷ケアが有効' },
    { id: 'tower_3', num: 3, name: '黒曜の塔（Ⅲ）', theme: 'tower_3', bossId: 'b_tower_yomi',   baseStars: 5, baseScale: 1.92, perFloor: 0.017, curBase: 22, goldBase: 720, recHeroes: ['solon', 'claire', 'arte', 'lumina'], recNote: '星蝕魔王（闇）対策に光属性と浄化・鉄壁が鍵' }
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
      waves.push({ foes: [bid], isBossWave: true });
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
      name: tw.name + ' ' + fl + 'F' + ((isMajorBoss || isTenBoss) ? '・BOSS' : ''),
      shortName: '塔' + tw.num + ' ' + fl + 'F',
      theme: tw.theme, stars: stStars, scaleMult: scale,
      isBossStage: isMajorBoss || isTenBoss,
      isMajorBoss: isMajorBoss,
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

  // 6-Element Raids (content name preserved as レイド; enemy rank unified to BOSS)
  var RAIDS = [
    { id: 'raid_fire',    el: 'fire',    name: '熔岩核の炎帝竜',   bossId: 'b_raid_enma',      theme: 'raid_fire',    setId: 'set_crimson', recHeroes: ['kaiga', 'mizuchi', 'kaito', 'marina'], recNote: '水属性で弱点突破＆火傷対策' },
    { id: 'raid_water',   el: 'water',   name: '深淵の海皇龍',     bossId: 'b_raid_wadatsumi', theme: 'raid_water',   setId: 'set_glacier', recHeroes: ['zepha', 'arashi', 'yakumo', 'koharu'], recNote: '風属性の高速連撃で削り切る' },
    { id: 'raid_wind',    el: 'wind',    name: '嵐嶺の大鷲王',     bossId: 'b_raid_ookaze',    theme: 'raid_wind',    setId: 'set_desert',  recHeroes: ['souga', 'guren', 'tsubaki', 'kaede'],  recNote: '炎属性火力で高速度の隙を突く' },
    { id: 'raid_light',   el: 'light',   name: '日輪の黄金機神',   bossId: 'b_raid_asahi',     theme: 'raid_light',   setId: 'set_astral',  recHeroes: ['nuera', 'kagerou', 'chloe', 'tamamo'], recNote: '闇属性＋呪毒で再生を封じる' },
    { id: 'raid_dark',    el: 'dark',    name: '冥淵の双角竜',     bossId: 'b_raid_yamigami',  theme: 'raid_dark',    setId: 'set_autumn',  recHeroes: ['solon', 'claire', 'arte', 'lumina'],   recNote: '光属性＋浄護で沈黙・呪毒対策' },
    { id: 'raid_neutral', el: 'neutral', name: '交界の白鉄巨神',   bossId: 'b_raid_obelisk',   theme: 'raid_neutral', setId: 'set_steam',   recHeroes: ['kurogane', 'gears', 'todoroki', 'kaname'], recNote: '高盾削り＆破甲・魔蝕で突破' },
    { id: 'raid_slime',   el: 'neutral', name: '原初の巨粘体',     bossId: 'b_raid_grangel',   theme: 'raid_water',   setId: 'set_glacier', isSlimeRaid: true, recHeroes: ['guren', 'kagerou', 'solon', 'kurogane'], recNote: '3連戦のため全体攻撃と継続回復が有効' }
  ];

  var SLIME_SMALL_ROT = ['e_slime_fire', 'e_slime_aqua', 'e_slime_wind', 'e_slime_light', 'e_slime_dark', 'e_slime_neutral'];
  var SLIME_BIG_ROT = ['e_bigslime_fire', 'e_bigslime_water', 'e_bigslime_wind', 'e_bigslime_light', 'e_bigslime_dark', 'e_bigslime_neutral'];

  // Finite Raid Levels Lv.1..Lv.10 (replayable, NO first-clear bonus, rewards scale with Lv!)
  var RAID_LEVELS = [];
  for (var rl = 1; rl <= 10; rl++) {
    RAID_LEVELS.push({
      lv: rl,
      tier: rl,
      label: 'Lv.' + rl,
      stars: Math.max(2, Math.min(7, Math.round(1.8 + rl * 0.54))),
      scale: Number((1.35 + (rl - 1) * 0.19).toFixed(2)),
      cur: Math.round(8 + rl * 5.8 + (rl >= 8 ? (rl - 7) * 4 : 0)),
      gold: Math.round(240 + rl * 165 + (rl >= 7 ? (rl - 6) * 140 : 0)),
      medal: rl >= 9 ? 6 : (rl >= 6 ? 4 : (rl >= 3 ? 3 : 2)),
      eqRolls: rl >= 8 ? 2 : 1
    });
  }

  function buildRaidStage(raidId, lv) {
    var rd = RAIDS[0];
    for (var i = 0; i < RAIDS.length; i++) if (RAIDS[i].id === raidId) { rd = RAIDS[i]; break; }
    var idx = Math.max(0, Math.min(RAID_LEVELS.length - 1, Math.floor(lv || 1) - 1));
    var td = RAID_LEVELS[idx];
    var rWaves = [{ foes: [rd.bossId], isBossWave: true }];
    if (rd.isSlimeRaid) {
      var o = (td.lv - 1) % 6;
      rWaves = [
        { foes: [SLIME_SMALL_ROT[o], SLIME_SMALL_ROT[(o + 1) % 6], SLIME_SMALL_ROT[(o + 2) % 6]], isBossWave: false },
        { foes: [SLIME_BIG_ROT[(o + 3) % 6], SLIME_BIG_ROT[(o + 4) % 6]], isBossWave: false },
        { foes: [rd.bossId], isBossWave: true }
      ];
    }
    return {
      id: rd.id + '_lv' + td.lv, mode: 'raid', raidId: rd.id, raidLv: td.lv, tier: td.lv,
      name: 'レイド：' + rd.name + ' ' + td.label, shortName: rd.name + ' ' + td.label,
      theme: rd.theme, stars: td.stars, scaleMult: td.scale,
      isBossStage: true, bossId: rd.bossId, bossPhasesOverride: 3,
      waves: rWaves,
      raidCur: td.cur, gold: td.gold, medalAuto: td.medal, eqRolls: td.eqRolls, setId: rd.setId,
      shardPool: ['mizuchi', 'yakumo', 'lumina']
    };
  }

  // 3 Total Assault Departments (4x3 relay teams!)
  var ASSAULTS = [
    {
      id: 'as_phys', name: '物理の試練：結晶神官', rec: '物理推奨', bossId: 'b_as_crysta', theme: 'assault_phys',
      recHeroes: ['nuera', 'guren', 'souga', 'arashi', 'kaname', 'todoroki'],
      tip: '高い魔防と魔鏡を持つ神官。12人全員出撃で物理攻撃・破甲・貫通を叩き込もう。',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    },
    {
      id: 'as_mag', name: '魔法の試練：重装戦車兵', rec: '魔法推奨', bossId: 'b_as_gantetsu', theme: 'assault_mag',
      recHeroes: ['kagerou', 'arte', 'mizuchi', 'tamamo', 'minato', 'solon'],
      tip: '分厚い玄鉄装甲の重戦車。12人全員出撃で魔法攻撃・魔蝕・継続被害を重ねよう。',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    },
    {
      id: 'as_cc', name: '妨害の試練：暴風妖獣', rec: '妨害推奨', bossId: 'b_as_narashi', theme: 'assault_cc',
      recHeroes: ['kaiga', 'kurogane', 'gears', 'volt', 'noel', 'rou'],
      tip: '高速の三尾妖獣。気絶・凍結・睡眠・拘束・沈黙を当てるたび（耐性中も）大きく得点加算＆盾削り。',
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
      name: as.name, shortName: '総力戦 ' + as.rec,
      theme: as.theme, stars: 5, scaleMult: 1.05,
      isBossStage: true, bossId: as.bossId,
      waves: [{ foes: [as.bossId], isBossWave: true }],
      rec: as.rec
    };
  }

  // Per-content Deterministic Exchange Catalog (standalone shop tab abolished!)
  var SHOP_TABS = [
    { id: 'event',   name: '記録交換',   cur: 'ev_sakura', desc: '' },
    { id: 'tower',   name: '塔の証交換', cur: 'tower',     desc: '' },
    { id: 'arena',   name: '闘技交換',   cur: 'arena',     desc: '' },
    { id: 'raid',    name: '討伐交換',   cur: 'raid',      desc: '' },
    { id: 'assault', name: '戦功交換',   cur: 'assault',   desc: '' },
    { id: 'medal',   name: '異界メダル', cur: 'medal',     desc: '' }
  ];

  function buildShopItems() {
    var out = { event: {}, tower: [], arena: [], raid: [], assault: [], medal: [] };
    function addHero(arr, cur, heroId, unlockCost, shardCost) {
      arr.push({ key: cur + '_h_' + heroId, kind: 'hero', heroId: heroId, cost: unlockCost, cur: cur });
      arr.push({ key: cur + '_s_' + heroId, kind: 'shard', heroId: heroId, qty: 10, cost: shardCost, cur: cur });
    }

    // 8 Events — each uses its own unique material!
    for (var i = 0; i < EVENTS.length; i++) {
      var ev = EVENTS[i];
      var list = [];
      addHero(list, ev.curId, ev.heroId, 120, 45);
      var prefix = ev.setId.replace('set_', 'eq_');
      var wDef = IKAI.DATA_EQUIP.MAP[prefix + '_weapon'];
      var aDef = IKAI.DATA_EQUIP.MAP[prefix + '_armor'];
      if (wDef) list.push({ key: ev.curId + '_eq_w', kind: 'equip', eqId: wDef.id, quality: 2, cost: 80, cur: ev.curId, label: wDef.name + '［優］' });
      if (aDef) list.push({ key: ev.curId + '_eq_a', kind: 'equip', eqId: aDef.id, quality: 2, cost: 80, cur: ev.curId, label: aDef.name + '［優］' });
      list.push({ key: ev.curId + '_gold', kind: 'gold', qty: 2000, cost: 30, cur: ev.curId });
      out.event[ev.id] = list;
    }

    // Tower
    addHero(out.tower, 'tower', 'garou', 140, 50);
    addHero(out.tower, 'tower', 'arte', 180, 60);
    addHero(out.tower, 'tower', 'ryuuga', 180, 60);
    addHero(out.tower, 'tower', 'kaito', 180, 60);
    addHero(out.tower, 'tower', 'kaiga', 190, 60);
    addHero(out.tower, 'tower', 'claire', 190, 60);
    out.tower.push({ key: 'tw_core', kind: 'core', qty: 1, cost: 110, cur: 'tower' });
    out.tower.push({ key: 'tw_gold', kind: 'gold', qty: 3000, cost: 40, cur: 'tower' });

    // Arena
    addHero(out.arena, 'arena', 'volt', 130, 45);
    addHero(out.arena, 'arena', 'tsubaki', 160, 55);
    addHero(out.arena, 'arena', 'doran', 130, 45);
    addHero(out.arena, 'arena', 'sorato', 160, 55);
    addHero(out.arena, 'arena', 'zepha', 170, 55);
    addHero(out.arena, 'arena', 'arashi', 170, 55);
    out.arena.push({ key: 'ar_core', kind: 'core', qty: 1, cost: 100, cur: 'arena' });
    out.arena.push({ key: 'ar_gold', kind: 'gold', qty: 2500, cost: 35, cur: 'arena' });

    // Raid
    addHero(out.raid, 'raid', 'mizuchi', 180, 60);
    addHero(out.raid, 'raid', 'yakumo', 180, 60);
    addHero(out.raid, 'raid', 'lumina', 180, 60);
    addHero(out.raid, 'raid', 'solon', 190, 60);
    addHero(out.raid, 'raid', 'marina', 190, 60);
    out.raid.push({ key: 'rd_core', kind: 'core', qty: 1, cost: 120, cur: 'raid' });
    out.raid.push({ key: 'rd_eq_ast', kind: 'equip', eqId: 'eq_astral_weapon', quality: 3, cost: 190, cur: 'raid', label: '星鉄の聖槍剣［匠］' });
    out.raid.push({ key: 'rd_gold', kind: 'gold', qty: 3500, cost: 45, cur: 'raid' });

    // Assault
    addHero(out.assault, 'assault', 'kaname', 200, 65);
    addHero(out.assault, 'assault', 'chloe', 200, 65);
    addHero(out.assault, 'assault', 'nuera', 210, 65);
    addHero(out.assault, 'assault', 'kagerou', 210, 65);
    out.assault.push({ key: 'as_core', kind: 'core', qty: 1, cost: 110, cur: 'assault' });
    out.assault.push({ key: 'as_eq_mar', kind: 'equip', eqId: 'eq_martial_weapon', quality: 3, cost: 170, cur: 'assault', label: '白虎の鉄籠手［匠］' });
    out.assault.push({ key: 'as_gold', kind: 'gold', qty: 4000, cost: 45, cur: 'assault' });

    // Medal (auto-loop clear exclusive)
    addHero(out.medal, 'medal', 'ibara', 160, 50);
    addHero(out.medal, 'medal', 'gears', 160, 50);
    addHero(out.medal, 'medal', 'souga', 160, 50);
    addHero(out.medal, 'medal', 'kurogane', 170, 55);
    addHero(out.medal, 'medal', 'guren', 170, 55);
    addHero(out.medal, 'medal', 'todoroki', 170, 55);
    var medShards = ['baldo', 'renji', 'minato', 'koharu', 'kaede', 'shizuku', 'hayate', 'tamamo', 'tetsujin', 'subaru'];
    for (var m = 0; m < medShards.length; m++) {
      out.medal.push({ key: 'md_s_' + medShards[m], kind: 'shard', heroId: medShards[m], qty: 10, cost: 30, cur: 'medal' });
    }
    out.medal.push({ key: 'md_core', kind: 'core', qty: 1, cost: 90, cur: 'medal' });
    out.medal.push({ key: 'md_gold', kind: 'gold', qty: 2500, cost: 20, cur: 'medal' });
    return out;
  }

  var ARENA_REC = {
    recHeroes: ['arashi', 'sorato', 'souga', 'shion', 'claire', 'baldo'],
    recNote: '先手を取れる高速アタッカーと守護・妨害役のバランスが鍵'
  };

  IKAI.DATA_WORLD = Object.freeze({
    NORMAL_AREAS: NORMAL_AREAS,
    NORMAL_STAGES: NORMAL_STAGES,
    EVENTS: EVENTS,
    EVENT_MAP: EVENT_MAP,
    STAGE_MAP: STAGE_MAP,
    TOWERS: TOWERS,
    RAIDS: RAIDS,
    RAID_LEVELS: RAID_LEVELS,
    RAID_TIERS: RAID_LEVELS,
    ASSAULTS: ASSAULTS,
    ARENA_REC: ARENA_REC,
    SHOP_TABS: SHOP_TABS,
    SHOP_ITEMS: buildShopItems(),
    buildTowerStage: buildTowerStage,
    buildRaidStage: buildRaidStage,
    buildAssaultStage: buildAssaultStage
  });
})(window);
