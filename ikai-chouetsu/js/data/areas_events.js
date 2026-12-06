/* 異界超越 — Normal 6 Areas (30 stages), 8 Events (80 stages, unique tokens!), Towers I-III (3x100F),
 * 5 Curated Raids, 3 Total Assaults (12-hero single party!), and Deterministic Exchange Shop (v3.6, ZERO meta text!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var NORMAL_AREAS = [
    {
      id: 'area_1', num: 1, name: '蒼緑の辺境街道', theme: 'frontier', stars: 1,
      tagline: '旅立ちの草原と古砦を抜ける一本道',
      accent: '#54cf8a',
      coverBg: 'linear-gradient(155deg, #1d4a3a 0%, #152b38 56%, #0f1826 100%)',
      setId: 'set_frontier', bossId: 'b_raid_grangel', rewardHero: 'brioche',
      pool: ['e_slime_fire', 'e_slime_aqua', 'e_slime_wind', 'e_slime_neutral', 'e_coffer_wind', 'e_bigslime_wind'],
      recHeroes: ['odette', 'renji', 'murasame', 'kagura'], recNote: '原初の巨粘体は無属性・高耐久。連撃と継続回復で安定突破',
      shardDrops: ['odette', 'renji', 'brioche'], baseGold: 140
    },
    {
      id: 'area_2', num: 2, name: '朱鳥の城下町', theme: 'crimson', stars: 2,
      tagline: '紅の提灯が灯るからくり大達磨の城下',
      accent: '#ef6347',
      coverBg: 'linear-gradient(155deg, #5e2226 0%, #341828 56%, #141220 100%)',
      setId: 'set_crimson', bossId: 'b_new_daruma', rewardHero: 'raizou',
      pool: ['e_kintsugi_fire', 'e_slime_fire', 'e_tinsoldier_fire', 'e_coffer_fire', 'e_kintsugi_wind', 'e_bigslime_fire'],
      recHeroes: ['murasame', 'kaito', 'louvel', 'marina'], recNote: '機巧の大達磨王は重装甲。破甲・盾削りと魔法火力で押し切ろう',
      shardDrops: ['murasame', 'brioche', 'raizou'], baseGold: 240
    },
    {
      id: 'area_3', num: 3, name: '蒸気機工港', theme: 'steam', stars: 3,
      tagline: '白煙と真鍮歯車が唸る鋼鉄の港湾',
      accent: '#d6aa52',
      coverBg: 'linear-gradient(155deg, #4f3a1e 0%, #2a2736 56%, #121520 100%)',
      setId: 'set_steam', bossId: 'b_new_airship', rewardHero: 'gears',
      pool: ['e_tinsoldier_neutral', 'e_slime_neutral', 'e_tinsoldier_wind', 'e_coffer_neutral', 'e_tinsoldier_water', 'e_bigslime_neutral'],
      recHeroes: ['renji', 'raizou', 'guren', 'gears'], recNote: '蒼穹の魔導飛空艦は風属性。炎属性アタッカーと高盾削りが有効',
      shardDrops: ['renji', 'kagura', 'raizou', 'gears'], baseGold: 380
    },
    {
      id: 'area_4', num: 4, name: '硝子の氷原', theme: 'glacier', stars: 4,
      tagline: '禁書守護者が封じられた透き通る極寒の地',
      accent: '#4fb3eb',
      coverBg: 'linear-gradient(155deg, #1b4b6b 0%, #172b46 56%, #0d1628 100%)',
      setId: 'set_glacier', bossId: 'b_new_grimoire', rewardHero: 'clepsya',
      pool: ['e_kintsugi_water', 'e_coffer_water', 'e_slime_aqua', 'e_tinsoldier_water', 'e_coffer_dark', 'e_bigslime_water'],
      recHeroes: ['kagura', 'lilia', 'lumina', 'claire'], recNote: '鎖封の禁書守護者は闇属性。光属性火力と浄化・魔防強化が鍵',
      shardDrops: ['murasame', 'gears', 'clepsya'], baseGold: 560
    },
    {
      id: 'area_5', num: 5, name: '黄昏の砂漠神殿', theme: 'desert', stars: 5,
      tagline: '禁書と魔導艦の残響が眠る黄金砂の古神殿',
      accent: '#b676f2',
      coverBg: 'linear-gradient(155deg, #4b2d5a 0%, #3d2c28 56%, #141220 100%)',
      setId: 'set_desert', bossId: 'b_new_airship', rewardHero: 'velvet',
      pool: ['e_coffer_dark', 'e_slime_dark', 'e_kintsugi_wind', 'e_tinsoldier_dark', 'e_kintsugi_dark', 'e_bigslime_dark'],
      recHeroes: ['kohaku', 'vulcan_loco', 'raizou', 'brioche'], recNote: '高出力の風属性砲撃に備え、炎属性火力と全体回復を編成しよう',
      shardDrops: ['kagura', 'clepsya', 'velvet'], baseGold: 820
    },
    {
      id: 'area_6', num: 6, name: '星鉄の空中回廊', theme: 'astral', stars: 6,
      tagline: '六翼熾天使が鎮座する雲上の白鉄回廊',
      accent: '#f2cf5c',
      coverBg: 'linear-gradient(155deg, #2b4478 0%, #242b52 56%, #0e1428 100%)',
      setId: 'set_astral', bossId: 'b_new_seraph', rewardHero: 'seraphina',
      pool: ['e_kintsugi_light', 'e_slime_light', 'e_tinsoldier_light', 'e_coffer_light', 'e_kintsugi_neutral', 'e_bigslime_light'],
      recHeroes: ['velvet', 'sumire', 'kagerou', 'chloe'], recNote: '星環の六翼熾天使は光属性。闇属性火力と耐久・暗闇対策を揃えよう',
      shardDrops: ['velvet', 'seraphina', 'odette'], baseGold: 1180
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
        bossPhasesOverride: isBoss ? (a === 5 ? 2 : 1) : 1,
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
      setId: 'set_sakura', bossId: 'b_new_airship', heroId: 'lilia',
      recHeroes: ['raizou', 'kohaku', 'guren', 'brioche'], recNote: '風属性の飛空艦。炎属性火力と回復役が好相性',
      pool: ['e_kintsugi_wind', 'e_coffer_wind', 'e_slime_wind']
    },
    {
      id: 'ev_summer', kind: '季節', name: '盛夏海岸の潮騒', shortTitle: '盛夏海岸', theme: 'ev_summer', stars: 3,
      curId: 'ev_summer', curName: '潮騒の貝貨',
      accent: '#5cd4f2', coverBg: 'linear-gradient(155deg, #123c5c 0%, #1d648a 52%, #13283d 100%)',
      tagline: '白波と珊瑚が煌めく真夏の浜辺',
      setId: 'set_summer', bossId: 'b_raid_grangel', heroId: 'louvel',
      recHeroes: ['reverb', 'zephyr', 'arashi', 'sorato'], recNote: '無属性の巨粘体。手数の多い連撃と全体回復で安定攻略',
      pool: ['e_slime_aqua', 'e_kintsugi_water', 'e_bigslime_water']
    },
    {
      id: 'ev_autumn', kind: '季節', name: '秋灯収穫祭', shortTitle: '秋灯収穫祭', theme: 'ev_autumn', stars: 3,
      curId: 'ev_autumn', curName: '秋灯の琥珀',
      accent: '#f29f3d', coverBg: 'linear-gradient(155deg, #3b1c2e 0%, #6b3024 52%, #241421 100%)',
      tagline: '南瓜灯と紅葉が彩る豊穣の宵',
      setId: 'set_autumn', bossId: 'b_new_grimoire', heroId: 'daiya',
      recHeroes: ['lumina', 'seraphina', 'lilia', 'claire'], recNote: '闇属性の禁書守護者。光属性火力と浄化が有効',
      pool: ['e_coffer_dark', 'e_kintsugi_dark', 'e_slime_dark']
    },
    {
      id: 'ev_winter', kind: '季節', name: '白銀聖夜の鐘', shortTitle: '白銀聖夜', theme: 'ev_winter', stars: 4,
      curId: 'ev_winter', curName: '聖夜の銀鈴',
      accent: '#b8d7f5', coverBg: 'linear-gradient(155deg, #152b4a 0%, #2b4f7d 52%, #131f33 100%)',
      tagline: '聖歌と銀雪が降り積もる星の夜',
      setId: 'set_winter', bossId: 'b_new_seraph', heroId: 'pearl_lynx',
      recHeroes: ['velvet', 'chloe', 'kagerou', 'sumire'], recNote: '光属性の六翼熾天使。闇属性の集中火力が鍵',
      pool: ['e_kintsugi_light', 'e_tinsoldier_light', 'e_slime_light']
    },
    {
      id: 'ev_school', kind: '学園', name: '異界学園', shortTitle: '異界学園', theme: 'ev_school', stars: 2,
      curId: 'ev_school', curName: '学園の徽章',
      accent: '#f2cf5c', coverBg: 'linear-gradient(155deg, #1b3159 0%, #2f548f 52%, #152138 100%)',
      tagline: '異界の生徒が集う熱血の学び舎',
      setId: 'set_school', bossId: 'b_new_daruma', heroId: 'reverb',
      recHeroes: ['odette', 'renji', 'todoroki', 'kagura'], recNote: '無属性の重装甲達磨。盾削りと鉄壁バフで安定攻略',
      pool: ['e_tinsoldier_neutral', 'e_coffer_neutral', 'e_slime_neutral']
    },
    {
      id: 'ev_martial', kind: '武闘', name: '蒼天武闘大会', shortTitle: '蒼天武闘', theme: 'ev_martial', stars: 4,
      curId: 'ev_martial', curName: '蒼天の武牌',
      accent: '#e0894a', coverBg: 'linear-gradient(155deg, #422217 0%, #733c22 52%, #261611 100%)',
      tagline: '剛拳と気迫がぶつかる蒼穹の闘場',
      setId: 'set_martial', bossId: 'b_new_daruma', heroId: 'kohaku',
      recHeroes: ['guren', 'raizou', 'vulcan_loco', 'vectra'], recNote: 'からくり達磨王の剛撃を破甲・連撃で押し切ろう',
      pool: ['e_tinsoldier_fire', 'e_kintsugi_fire', 'e_bigslime_fire']
    },
    {
      id: 'ev_onsen', kind: '秘湯', name: '湯煙温泉郷', shortTitle: '湯煙温泉郷', theme: 'ev_onsen', stars: 3,
      curId: 'ev_onsen', curName: '湯煙の木札',
      accent: '#d9b17c', coverBg: 'linear-gradient(155deg, #273445 0%, #4d4239 52%, #1b222c 100%)',
      tagline: '霊泉の湯気が心身を癒やす山あいの宿',
      setId: 'set_onsen', bossId: 'b_raid_grangel', heroId: 'yumebaku',
      recHeroes: ['clepsya', 'marina', 'kaito', 'valkia_mech'], recNote: '巨粘体の長期戦。継続回復と弱体解除が有効',
      pool: ['e_slime_aqua', 'e_kintsugi_neutral', 'e_coffer_water']
    },
    {
      id: 'ev_thief', kind: '夜曲', name: '白銀仮面の怪盗夜曲', shortTitle: '怪盗夜曲', theme: 'ev_thief', stars: 5,
      curId: 'ev_thief', curName: '怪盗の予告状',
      accent: '#ba82f2', coverBg: 'linear-gradient(155deg, #1b1636 0%, #3a2763 52%, #110f24 100%)',
      tagline: '月下の時計塔に届く一枚の予告状',
      setId: 'set_phantom', bossId: 'b_new_grimoire', heroId: 'sumire',
      recHeroes: ['claire', 'mira_broom', 'lumina', 'seraphina'], recNote: '闇の禁書守護者。光属性と手数・浄護が活躍',
      pool: ['e_coffer_dark', 'e_tinsoldier_dark', 'e_bigslime_dark']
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
    { id: 'tower_1', num: 1, name: '蒼石の塔（Ⅰ）', theme: 'tower_1', bossId: 'b_raid_grangel', baseStars: 2, baseScale: 1.00, perFloor: 0.015, curBase: 8, goldBase: 220, recHeroes: ['murasame', 'reverb', 'arashi', 'kagura'], recNote: '原初の巨粘体（無）対策に連撃役と回復役を編成' },
    { id: 'tower_2', num: 2, name: '赤銅の塔（Ⅱ）', theme: 'tower_2', bossId: 'b_new_daruma',   baseStars: 4, baseScale: 1.48, perFloor: 0.016, curBase: 14, goldBase: 420, recHeroes: ['vectra', 'gears', 'kaito', 'marina'], recNote: '機巧の大達磨王（無）対策に盾削り・破甲と火傷ケアが有効' },
    { id: 'tower_3', num: 3, name: '黒曜の塔（Ⅲ）', theme: 'tower_3', bossId: 'b_new_grimoire', baseStars: 5, baseScale: 1.92, perFloor: 0.017, curBase: 22, goldBase: 720, recHeroes: ['seraphina', 'claire', 'lilia', 'lumina'], recNote: '鎖封の禁書守護者（闇）対策に光属性と浄化・鉄壁が鍵' }
  ];

  var ALL_REG_ENEMIES = IKAI.DATA_ENEMIES.LIST.map(function (x) { return x.id; });
  var SUB_BOSS_POOL = ['b_raid_grangel', 'b_new_seraph', 'b_new_daruma', 'b_new_airship', 'b_new_grimoire'];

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
      var bid = isMajorBoss ? tw.bossId : SUB_BOSS_POOL[(tw.num * 2 + Math.floor(fl / 10)) % SUB_BOSS_POOL.length];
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

  // 5 Curated Raids — 1 dedicated raid per remaining bespoke BOSS (ZERO katakana!)
  var RAIDS = [
    { id: 'raid_slime',    el: 'neutral', name: '原初の巨粘体',     bossId: 'b_raid_grangel', theme: 'raid_water',   setId: 'set_glacier', isSlimeRaid: true, recHeroes: ['guren', 'kagerou', 'seraphina', 'todoroki'], recNote: '3連戦のため全体攻撃と継続回復が有効' },
    { id: 'raid_seraph',   el: 'light',   name: '星環の六翼熾天使', bossId: 'b_new_seraph',   theme: 'raid_light',   setId: 'set_astral',  vanguard: 'kintsugi', recHeroes: ['velvet', 'sumire', 'cipher_hover', 'cerbe'], recNote: '光属性の六翼天使。闇火力と暗闇対策・浄化が有効' },
    { id: 'raid_daruma',   el: 'neutral', name: '機巧の大達磨王',   bossId: 'b_new_daruma',   theme: 'raid_neutral', setId: 'set_steam',   vanguard: 'tinsoldier', recHeroes: ['vectra', 'odette', 'clock_owl', 'todoroki'], recNote: '重装甲のからくり達磨。高盾削り・破甲・火傷ケアが鍵' },
    { id: 'raid_airship',  el: 'wind',    name: '蒼穹の魔導飛空艦', bossId: 'b_new_airship',  theme: 'raid_wind',    setId: 'set_desert',  vanguard: 'tinsoldier', recHeroes: ['raizou', 'kohaku', 'vulcan_loco', 'guren'], recNote: '風属性の飛空戦艦。炎属性の連撃と全体回復で耐え抜く' },
    { id: 'raid_grimoire', el: 'dark',    name: '鎖封の禁書守護者', bossId: 'b_new_grimoire', theme: 'raid_dark',    setId: 'set_phantom', vanguard: 'coffer', recHeroes: ['kagura', 'lilia', 'seraphina', 'mira_broom'], recNote: '闇属性の禁書。光属性と浄化・魔防強化が活躍' }
  ];

  var SLIME_SMALL_ROT = ['e_slime_fire', 'e_slime_aqua', 'e_slime_wind', 'e_slime_light', 'e_slime_dark', 'e_slime_neutral'];
  var SLIME_BIG_ROT = ['e_bigslime_fire', 'e_bigslime_water', 'e_bigslime_wind', 'e_bigslime_light', 'e_bigslime_dark', 'e_bigslime_neutral'];
  var VANGUARD_ROT = {
    coffer:     ['e_coffer_fire', 'e_coffer_water', 'e_coffer_wind', 'e_coffer_light', 'e_coffer_dark', 'e_coffer_neutral'],
    tinsoldier: ['e_tinsoldier_fire', 'e_tinsoldier_water', 'e_tinsoldier_wind', 'e_tinsoldier_light', 'e_tinsoldier_dark', 'e_tinsoldier_neutral'],
    kintsugi:   ['e_kintsugi_fire', 'e_kintsugi_water', 'e_kintsugi_wind', 'e_kintsugi_light', 'e_kintsugi_dark', 'e_kintsugi_neutral']
  };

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
    } else if (rd.vanguard && VANGUARD_ROT[rd.vanguard]) {
      var vo = (td.lv - 1) % 6;
      var vr = VANGUARD_ROT[rd.vanguard];
      rWaves = [
        { foes: [vr[vo], vr[(vo + 2) % 6], vr[(vo + 4) % 6]], isBossWave: false },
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
      shardPool: ['lumina', 'marina', 'vulcan_loco']
    };
  }

  // 3 Total Assault Departments (single 12-hero party!)
  var ASSAULTS = [
    {
      id: 'as_phys', name: '物理の試練：六翼熾天使', rec: '物理推奨', bossId: 'b_new_seraph', theme: 'assault_phys',
      recHeroes: ['velvet', 'guren', 'raizou', 'arashi', 'cerbe', 'todoroki'],
      tip: '高い魔防を誇る熾天使。12人1部隊で物理攻撃・破甲・連撃を叩き込もう。',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    },
    {
      id: 'as_mag', name: '魔法の試練：大達磨王', rec: '魔法推奨', bossId: 'b_new_daruma', theme: 'assault_mag',
      recHeroes: ['kagerou', 'sumire', 'clepsya', 'lilia', 'kohaku', 'mira_broom'],
      tip: '分厚い機巧装甲の大達磨王。12人1部隊で魔法攻撃・魔蝕・継続被害を重ねよう。',
      milestones: [
        { score: 8000,   cur: 30, gold: 800,   core: 0 },
        { score: 25000,  cur: 50, gold: 1600,  core: 0 },
        { score: 65000,  cur: 80, gold: 3200,  core: 1 },
        { score: 140000, cur: 120, gold: 6000, core: 1 },
        { score: 280000, cur: 180, gold: 10000, core: 2 }
      ]
    },
    {
      id: 'as_cc', name: '妨害の試練：魔導飛空艦', rec: '妨害推奨', bossId: 'b_new_airship', theme: 'assault_cc',
      recHeroes: ['gears', 'clock_owl', 'vectra', 'yumebaku', 'daiya', 'cipher_hover'],
      tip: '巨砲の魔導飛空艦。気絶・凍結・睡眠・拘束・沈黙を当てるたび（耐性中も）大きく得点加算＆盾削り。',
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
      bossPhasesOverride: 1,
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

    // Tower (4)
    addHero(out.tower, 'tower', 'kaito', 160, 55);
    addHero(out.tower, 'tower', 'claire', 180, 60);
    addHero(out.tower, 'tower', 'mira_broom', 190, 60);
    addHero(out.tower, 'tower', 'clock_owl', 170, 55);
    out.tower.push({ key: 'tw_core', kind: 'core', qty: 1, cost: 110, cur: 'tower' });
    out.tower.push({ key: 'tw_gold', kind: 'gold', qty: 3000, cost: 40, cur: 'tower' });

    // Arena (4)
    addHero(out.arena, 'arena', 'sorato', 150, 50);
    addHero(out.arena, 'arena', 'arashi', 165, 55);
    addHero(out.arena, 'arena', 'zephyr', 165, 55);
    addHero(out.arena, 'arena', 'cipher_hover', 180, 60);
    out.arena.push({ key: 'ar_core', kind: 'core', qty: 1, cost: 100, cur: 'arena' });
    out.arena.push({ key: 'ar_gold', kind: 'gold', qty: 2500, cost: 35, cur: 'arena' });

    // Raid (3)
    addHero(out.raid, 'raid', 'lumina', 175, 55);
    addHero(out.raid, 'raid', 'marina', 180, 60);
    addHero(out.raid, 'raid', 'vulcan_loco', 195, 65);
    out.raid.push({ key: 'rd_core', kind: 'core', qty: 1, cost: 120, cur: 'raid' });
    out.raid.push({ key: 'rd_eq_ast', kind: 'equip', eqId: 'eq_astral_weapon', quality: 3, cost: 190, cur: 'raid', label: '星鉄の聖槍剣［匠］' });
    out.raid.push({ key: 'rd_gold', kind: 'gold', qty: 3500, cost: 45, cur: 'raid' });

    // Assault (4)
    addHero(out.assault, 'assault', 'chloe', 190, 60);
    addHero(out.assault, 'assault', 'kagerou', 200, 65);
    addHero(out.assault, 'assault', 'cerbe', 200, 65);
    addHero(out.assault, 'assault', 'valkia_mech', 210, 65);
    out.assault.push({ key: 'as_core', kind: 'core', qty: 1, cost: 110, cur: 'assault' });
    out.assault.push({ key: 'as_eq_mar', kind: 'equip', eqId: 'eq_martial_weapon', quality: 3, cost: 170, cur: 'assault', label: '白虎の鉄籠手［匠］' });
    out.assault.push({ key: 'as_gold', kind: 'gold', qty: 4000, cost: 45, cur: 'assault' });

    // Medal (auto-loop clear exclusive: 3 unlockable heroes + shards for 4 starters & 6 normal rewards)
    addHero(out.medal, 'medal', 'guren', 165, 55);
    addHero(out.medal, 'medal', 'todoroki', 165, 55);
    addHero(out.medal, 'medal', 'vectra', 170, 55);
    var medShards = ['odette', 'renji', 'murasame', 'kagura', 'brioche', 'raizou', 'gears', 'clepsya', 'velvet', 'seraphina'];
    for (var m = 0; m < medShards.length; m++) {
      out.medal.push({ key: 'md_s_' + medShards[m], kind: 'shard', heroId: medShards[m], qty: 10, cost: 30, cur: 'medal' });
    }
    out.medal.push({ key: 'md_core', kind: 'core', qty: 1, cost: 90, cur: 'medal' });
    out.medal.push({ key: 'md_gold', kind: 'gold', qty: 2500, cost: 20, cur: 'medal' });
    return out;
  }

  var ARENA_REC = {
    recHeroes: ['arashi', 'sorato', 'velvet', 'cipher_hover', 'claire', 'odette'],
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
