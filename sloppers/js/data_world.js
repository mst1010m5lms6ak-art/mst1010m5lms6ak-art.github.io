(function (SL) {
  'use strict';

  // =========================================================================
  // 1. DIVERSE EQUIPMENT SETS (2pc & 4pc unique identities across all 5 systems + Special Main MR Set!)
  // =========================================================================
  var EQUIP_SETS = {
    // General Equipment (6 sets tied to Main Areas 1..6 + Special MR Rift Set!)
    'gen_road':   { name:'旅人の翠装',   system:'一般装備', dropOrder:1, b2:{ hpPct:10, spdPct:6, text:'HP+10%・SPD+6%' }, b4:{ waveHeal:15, breakPct:15, text:'WAVE回復+15%・BREAK削り+15%' } },
    'gen_harbor': { name:'蒼潮の海装',   system:'一般装備', dropOrder:2, b2:{ defPct:12, resPct:12, text:'DEF・RES+12%' }, b4:{ startShield:1, healPct:20, text:'開幕障壁(2T)・回復量+20%' } },
    'gen_foundry':{ name:'紅炉の鍛鉄装', system:'一般装備', dropOrder:3, b2:{ atkPct:14, critAdd:6, text:'ATK+14%・CRIT+6%' }, b4:{ burnBonus:22, breakPct:22, text:'火傷相手へ与ダメ+22%・BREAK+22%' } },
    'gen_neon':   { name:'電脳影装',     system:'一般装備', dropOrder:4, b2:{ spdPct:12, avdAdd:7, text:'SPD+12%・AVD+7%' }, b4:{ startAtb:25, multiDmg:18, text:'開幕ATB+25%・連撃威力+18%' } },
    'gen_orbital':{ name:'軌道白銀装',   system:'一般装備', dropOrder:5, b2:{ intPct:14, resPct:12, text:'INT+14%・RES+12%' }, b4:{ resIgnore:18, critAtb:15, text:'RES18%無視・会心時ATB+15%' } },
    'gen_rift':   { name:'星屑境界装',   system:'一般装備', dropOrder:6, b2:{ atkPct:12, intPct:12, hpPct:8, text:'ATK・INT+12%、HP+8%' }, b4:{ breakDmg:25, drain:10, text:'BREAK特攻+25%・与ダメ10%吸収' } },
    'mr_rift':    { name:'境界星皇装',   system:'一般装備', dropOrder:0, isSpecialMR:true,
      b2:{ allStatPct:14, breakPct:20, text:'全基礎ステ+14%・BREAK削り+20%' },
      b4:{ startAtb:30, breakDmg:32, dmgCut:15, text:'開幕ATB+30%・BREAK特攻+32%・被ダメ15%軽減' } },

    // Event Equipment (6 sets tied to Event Areas 1..6)
    'ev_forge':   { name:'紅蓮祭礼装',   system:'イベント装備', dropOrder:11, b2:{ atkPct:15, statusAdd:10, text:'ATK+15%・異常付与+10%' }, b4:{ critAdd:14, burnBonus:25, text:'CRIT+14%・火傷特攻+25%' } },
    'ev_sea':     { name:'深海観測装',   system:'イベント装備', dropOrder:12, b2:{ intPct:14, healPct:15, text:'INT+14%・回復量+15%' }, b4:{ startShield:2, statusAdd:14, text:'開幕強障壁・異常付与+14%' } },
    'ev_cyber':   { name:'電脳夜市装',   system:'イベント装備', dropOrder:13, b2:{ spdPct:14, critAdd:8, text:'SPD+14%・CRIT+8%' }, b4:{ multiDmg:22, critAtb:18, text:'連撃威力+22%・会心時ATB+18%' } },
    'ev_star':    { name:'軌道祝祭装',   system:'イベント装備', dropOrder:14, b2:{ hpPct:14, resPct:14, text:'HP・RES+14%' }, b4:{ waveHeal:20, dmgCut:12, text:'WAVE回復+20%・被ダメ12%軽減' } },
    'ev_forest':  { name:'精霊収穫装',   system:'イベント装備', dropOrder:15, b2:{ spdPct:10, avdAdd:8, text:'SPD+10%・AVD+8%' }, b4:{ regenTick:7, healPct:22, text:'毎行動HP7%再生・回復量+22%' } },
    'ev_dusk':    { name:'黄昏夜会装',   system:'イベント装備', dropOrder:16, b2:{ intPct:15, statusAdd:12, text:'INT+15%・異常付与+12%' }, b4:{ ailmentKiller:28, drain:12, text:'異常相手へ与ダメ+28%・12%吸収' } },

    // Raid Equipment (3 specialized endgame sets)
    'raid_blaze': { name:'討伐龍炎装',   system:'レイド装備', dropOrder:21, b2:{ atkPct:16, breakPct:18, text:'ATK+16%・BREAK削り+18%' }, b4:{ defIgnore:20, breakDmg:28, text:'DEF20%無視・BREAK特攻+28%' } },
    'raid_abyss': { name:'討伐深蒼装',   system:'レイド装備', dropOrder:22, b2:{ intPct:16, resPct:14, text:'INT+16%・RES+14%' }, b4:{ resIgnore:22, statusAdd:16, text:'RES22%無視・異常付与+16%' } },
    'raid_aegis': { name:'討伐聖機装',   system:'レイド装備', dropOrder:23, b2:{ hpPct:16, defPct:16, text:'HP・DEF+16%' }, b4:{ dmgCut:16, counter:0.65, text:'被ダメ16%軽減・被弾反撃発動' } },

    // Arena Equipment (2 tactical duel sets)
    'arena_duel': { name:'闘鉄先制装',   system:'闘技場装備', dropOrder:31, b2:{ spdPct:16, avdAdd:8, text:'SPD+16%・AVD+8%' }, b4:{ startAtb:35, critAdd:12, text:'開幕ATB+35%・CRIT+12%' } },
    'arena_guard':{ name:'闘鉄不屈装',   system:'闘技場装備', dropOrder:32, b2:{ hpPct:16, resPct:14, text:'HP+16%・RES+14%' }, b4:{ startInvuln:1, dmgCut:14, text:'開幕1行動無敵・被ダメ14%軽減' } },

    // World Boss Equipment (3 grand total-war sets)
    'wb_phys':    { name:'星界破砕装',   system:'ワールドボス装備', dropOrder:41, b2:{ atkPct:18, critAdd:10, text:'ATK+18%・CRIT+10%' }, b4:{ multiDmg:26, defIgnore:22, text:'連撃威力+26%・DEF22%無視' } },
    'wb_mag':     { name:'星界賢導装',   system:'ワールドボス装備', dropOrder:42, b2:{ intPct:18, spdPct:10, text:'INT+18%・SPD+10%' }, b4:{ resIgnore:25, critAtb:20, text:'RES25%無視・会心時ATB+20%' } },
    'wb_all':     { name:'星界総力装',   system:'ワールドボス装備', dropOrder:43, b2:{ hpPct:14, atkPct:12, intPct:12, text:'HP+14%・ATK/INT+12%' }, b4:{ breakPct:30, breakDmg:30, text:'BREAK削り+30%・BREAK特攻+30%' } }
  };

  // Build Equipment Definitions (N..LR across sets + Special MR 4pc Rift Set!)
  var RAR_EQ_MUL = { N:1.0, R:1.25, SR:1.55, SSR:1.95, UR:2.45, LR:3.10, MR:4.00 };
  var SLOT_SUFFIX = { '武器':'の刃', '主防具':'の鎧', '副防具':'の盾', '装飾品':'の印' };
  var EQUIP_DEFS = [];
  var EQUIP_DEF_BY_ID = {};

  function makeEquipStats(slot, rar, setId) {
    var m = RAR_EQ_MUL[rar];
    var isMag = (setId.indexOf('orbital') >= 0 || setId.indexOf('sea') >= 0 || setId.indexOf('dusk') >= 0 || setId.indexOf('abyss') >= 0 || setId.indexOf('mag') >= 0);
    var isSpd = (setId.indexOf('neon') >= 0 || setId.indexOf('cyber') >= 0 || setId.indexOf('forest') >= 0 || setId.indexOf('duel') >= 0);
    if (slot === '武器') {
      return isMag
        ? { INT: Math.round(14 * m), ATK: Math.round(5 * m), CRIT: Math.round(3 * m) }
        : { ATK: Math.round(14 * m), INT: Math.round(5 * m), CRIT: Math.round(3 * m) };
    }
    if (slot === '主防具') {
      return { HP: Math.round(62 * m), DEF: Math.round(11 * m), RES: Math.round(8 * m) };
    }
    if (slot === '副防具') {
      return { HP: Math.round(36 * m), DEF: Math.round(8 * m), RES: Math.round(11 * m), AVD: Math.round(2 * m) };
    }
    return isSpd
      ? { SPD: Math.round(8 * m), CRIT: Math.round(4 * m), AVD: Math.round(3 * m) }
      : { HP: Math.round(42 * m), SPD: Math.round(5 * m), CRIT: Math.round(3 * m), ATK: Math.round(5 * m), INT: Math.round(5 * m) };
  }

  // Generate clean equipment defs for every set & rarity tier
  var SET_RARITIES = {
    gen_road: ['N','R'], gen_harbor: ['R','SR'], gen_foundry: ['SR','SSR'],
    gen_neon: ['SSR','UR'], gen_orbital: ['UR','LR'], gen_rift: ['UR','LR'],
    mr_rift: ['MR'],
    ev_forge: ['R','SR','SSR'], ev_sea: ['R','SR','SSR'], ev_cyber: ['SR','SSR','UR'],
    ev_star: ['SR','SSR','UR'], ev_forest: ['SSR','UR','LR'], ev_dusk: ['SSR','UR','LR'],
    raid_blaze: ['SR','SSR','UR','LR'], raid_abyss: ['SR','SSR','UR','LR'], raid_aegis: ['SR','SSR','UR','LR'],
    arena_duel: ['R','SR','SSR','UR','LR'], arena_guard: ['R','SR','SSR','UR','LR'],
    wb_phys: ['SSR','UR','LR'], wb_mag: ['SSR','UR','LR'], wb_all: ['SSR','UR','LR']
  };

  Object.keys(SET_RARITIES).forEach(function (setId) {
    var setMeta = EQUIP_SETS[setId];
    var rars = SET_RARITIES[setId];
    rars.forEach(function (rar) {
      SL.DataCore.EQUIP_SLOTS.forEach(function (slot) {
        var id = setId + '_' + rar + '_' + SL.DataCore.EQUIP_SLOT_IDX[slot];
        var def = {
          id: id,
          name: setMeta.name + SLOT_SUFFIX[slot],
          setId: setId,
          system: setMeta.system,
          rarity: rar,
          slot: slot,
          dropOrder: setMeta.dropOrder,
          stats: makeEquipStats(slot, rar, setId)
        };
        EQUIP_DEFS.push(def);
        EQUIP_DEF_BY_ID[id] = def;
      });
    });
  });
  EQUIP_DEFS.sort(SL.DataCore.sortEquipDefs);

  // Unified 84-Entry Equipment Codex (21 Sets x 4 Slots — ZERO rarity fragmentation, includes full N..MR comparison table!)
  var EQUIP_CODEX_LIST = [];
  var EQUIP_CODEX_BY_ID = {};
  var SOURCE_BY_SET = {
    gen_road:'メイン エリア1', gen_harbor:'メイン エリア2', gen_foundry:'メイン エリア3',
    gen_neon:'メイン エリア4', gen_orbital:'メイン エリア5', gen_rift:'メイン エリア6',
    mr_rift:'メイン交換所（異界メダル限定）',
    ev_forge:'イベント E1', ev_sea:'イベント E2', ev_cyber:'イベント E3',
    ev_star:'イベント E4', ev_forest:'イベント E5', ev_dusk:'イベント E6',
    raid_blaze:'レイド（炎・風）／レイド交換所', raid_abyss:'レイド（水・闇）／レイド交換所', raid_aegis:'レイド（光・無）／レイド交換所',
    arena_duel:'闘技場交換所', arena_guard:'闘技場交換所',
    wb_phys:'WB（物理戦）／WB交換所', wb_mag:'WB（魔法戦）／WB交換所', wb_all:'WB（全体戦）／WB交換所'
  };

  Object.keys(EQUIP_SETS).forEach(function (setId) {
    var setMeta = EQUIP_SETS[setId];
    var availRars = SET_RARITIES[setId] || ['N'];
    var topRar = availRars[availRars.length - 1];
    SL.DataCore.EQUIP_SLOTS.forEach(function (slot, slotIdx) {
      var statsByRarity = {};
      SL.DataCore.RARITIES.forEach(function (rar) {
        statsByRarity[rar] = makeEquipStats(slot, rar, setId);
      });
      var cid = setId + '_slot_' + slotIdx;
      var entry = {
        id: cid,
        name: setMeta.name + SLOT_SUFFIX[slot],
        setId: setId,
        system: setMeta.system,
        slot: slot,
        slotIdx: slotIdx,
        dropOrder: setMeta.dropOrder,
        rarity: topRar,
        availableRars: availRars.slice(),
        statsByRarity: statsByRarity,
        sourceText: SOURCE_BY_SET[setId] || setMeta.system
      };
      EQUIP_CODEX_LIST.push(entry);
      EQUIP_CODEX_BY_ID[cid] = entry;
    });
  });

  // Strict sort order for unified codex: System -> DropOrder -> Slot
  EQUIP_CODEX_LIST.sort(function (a, b) {
    var d = (SL.DataCore.EQUIP_SYS_IDX[a.system] - SL.DataCore.EQUIP_SYS_IDX[b.system]);
    if (d !== 0) return d;
    d = (a.dropOrder - b.dropOrder);
    if (d !== 0) return d;
    return a.slotIdx - b.slotIdx;
  });

  function getEquipDefsBySet(setId, rar) {
    return EQUIP_DEFS.filter(function (d) { return d.setId === setId && (!rar || d.rarity === rar); });
  }

  // =========================================================================
  // 2. MAIN AREAS (6 Areas x 10 Stages x 4 WAVE)
  // Balance Rule: Area N-10 cap - 1 clears Area (N+1)-1 cleanly!
  // =========================================================================
  var MAIN_AREAS = [
    { area:1, id:'main_1', name:'翠風の旧街道',   theme:'road',    bgSheet:'main', bgIdx:0, midBossId:'B15', midBoss2Id:'B21', bossId:'B08', setId:'gen_road',    rars:['N','R'],    recElem:'炎', pool:['E01','E02','E08','E15','E35','E36','E45','E48','E53','E58'], hp0:150, hp1:260, st0:20, st1:36 },
    { area:2, id:'main_2', name:'蒼潮の沈没港',   theme:'harbor',  bgSheet:'main', bgIdx:1, midBossId:'B16', midBoss2Id:'B24', bossId:'B02', setId:'gen_harbor',  rars:['R','SR'],   recElem:'風', pool:['E08','E09','E10','E11','E13','E22','E42','E48','E55','E60'], hp0:275, hp1:430, st0:38, st1:58 },
    { area:3, id:'main_3', name:'紅炉の重機工場', theme:'foundry', bgSheet:'main', bgIdx:2, midBossId:'B11', midBoss2Id:'B26', bossId:'B09', setId:'gen_foundry', rars:['SR','SSR'], recElem:'水', pool:['E03','E04','E05','E37','E38','E39','E41','E46','E47','E51','E53'], hp0:450, hp1:620, st0:60, st1:82 },
    { area:4, id:'main_4', name:'ネオン雨夜の下層街', theme:'neon', bgSheet:'main', bgIdx:3, midBossId:'B19', midBoss2Id:'B29', bossId:'B20', setId:'gen_neon',  rars:['SSR','UR'], recElem:'光', pool:['E18','E28','E29','E31','E32','E39','E43','E52','E54','E57'], hp0:645, hp1:840, st0:84, st1:108 },
    { area:5, id:'main_5', name:'白銀の軌道聖域', theme:'orbital', bgSheet:'main', bgIdx:4, midBossId:'B14', midBoss2Id:'B25', bossId:'B17', setId:'gen_orbital', rars:['UR','LR'],  recElem:'闇', pool:['E22','E23','E24','E25','E26','E27','E44','E49','E56','E59'], hp0:870, hp1:1090, st0:110, st1:136 },
    { area:6, id:'main_6', name:'境界の星屑回廊', theme:'rift',    bgSheet:'main', bgIdx:5, midBossId:'B30', midBoss2Id:'B27', bossId:'B18', setId:'gen_rift',    rars:['UR','LR'],  recElem:'光', pool:['E06','E07','E14','E21','E30','E33','E34','E40','E42','E50','E55','E56','E60'], hp0:1125, hp1:1400, st0:138, st1:168 }
  ];

  var STAGES_BY_ID = {};
  var MAIN_STAGES = [];

  MAIN_AREAS.forEach(function (a) {
    a.stages = [];
    for (var s = 1; s <= 10; s++) {
      var frac = (s - 1) / 9;
      var capHP = Math.round(a.hp0 + (a.hp1 - a.hp0) * frac);
      var capStat = Math.round(a.st0 + (a.st1 - a.st0) * frac);
      // Enemy power tuned so Area (N-1)-10 cap - 1 cleanly beats Area N-1!
      var foeHpMul = (0.62 + (a.area - 1) * 0.48 + (s - 1) * 0.055);
      var foeStat = Math.round(13 + (a.area - 1) * 19 + (s - 1) * 2.0);
      var waves = [];
      for (var w = 0; w < 4; w++) {
        if (w === 3 && (s === 5 || s === 8 || s === 10)) {
          var bId = (s === 10) ? a.bossId : (s === 8 ? a.midBoss2Id : a.midBossId);
          waves.push({ foes: [bId, a.pool[(s + w) % a.pool.length]], isBossWave: true });
        } else {
          var cnt = (w === 3) ? 3 : (w === 0 ? 2 : 3);
          var list = [];
          for (var c = 0; c < cnt; c++) list.push(a.pool[(s * 2 + w + c) % a.pool.length]);
          waves.push({ foes: list, isBossWave: false });
        }
      }
      var stg = {
        id: 'main_' + a.area + '_' + s,
        mode: 'main',
        areaIdx: a.area - 1,
        stageNum: s,
        name: a.area + '-' + s + ' ' + a.name,
        shortName: a.area + '-' + s,
        theme: a.theme,
        bgSheet: a.bgSheet,
        bgIdx: a.bgIdx,
        partySize: 4,
        waves: waves,
        capHP: capHP,
        capStat: capStat,
        foeHp: Math.round(capHP * (a.area === 1 ? 0.88 : 0.72) * (0.82 + frac * 0.28)),
        foeStat: foeStat,
        bossHpMul: s === 10 ? 3.2 : 2.3,
        recPower: Math.round((capHP * 0.24 + capStat * 7.2) * 3.2 * (0.76 + frac * 0.20)),
        recText: '推奨属性:' + a.recElem + ' / 4WAVE',
        dropSetId: a.setId,
        dropRars: s >= 6 ? a.rars : [a.rars[0]],
        goldMin: 80 + a.area * 55 + s * 14,
        riftMedal: a.area + (s >= 8 ? 2 : s >= 5 ? 1 : 0),
        awakenDrop: s >= 5 ? 2 : 1,
        stoneChance: 0.45 + a.area * 0.04,
        firstStone: s === 10 ? 15 : 5,
        foeHpMul: foeHpMul
      };
      a.stages.push(stg);
      MAIN_STAGES.push(stg);
      STAGES_BY_ID[stg.id] = stg;
    }
  });

  // =========================================================================
  // 3. EVENT AREAS (6 Areas x 10 Stages, each with own currency, pickup theme & exclusive Bike Hero!)
  // =========================================================================
  var EVENT_AREAS = [
    { idx:0, id:'ev_1', name:'紅蓮祭の鍛冶大会',   shortLabel:'紅蓮鍛冶祭', theme:'foundry', bgSheet:'special', bgIdx:4, midBossId:'B22', bossId:'B07', setId:'ev_forge',  rars:['R','SR','SSR'],  currency:'ev1', curName:'紅蓮印', bikeHeroId:'H56', bikeCost:120, pickupIds:['H08','H16','H26','H29','H31','H43','H46'], pool:['E01','E02','E03','E04','E05','E41','E47','E53'], hp0:220, hp1:520, st0:28, st1:66 },
    { idx:1, id:'ev_2', name:'深海観測船の漂流録', shortLabel:'深海観測録', theme:'harbor',  bgSheet:'main',    bgIdx:1, midBossId:'B24', bossId:'B16', setId:'ev_sea',    rars:['R','SR','SSR'],  currency:'ev2', curName:'深海印', bikeHeroId:'H58', bikeCost:200, pickupIds:['H02','H11','H13','H23','H27','H37','H41','H47','H53'], pool:['E08','E09','E10','E11','E12','E13','E42','E48','E55'], hp0:260, hp1:600, st0:34, st1:76 },
    { idx:2, id:'ev_3', name:'電脳夜市と暗号泥棒', shortLabel:'電脳夜市',   theme:'neon',    bgSheet:'main',    bgIdx:3, midBossId:'B21', bossId:'B29', setId:'ev_cyber',  rars:['SR','SSR','UR'], currency:'ev3', curName:'電脳印', bikeHeroId:'H57', bikeCost:60,  pickupIds:['H05','H18','H25','H28','H35','H48','H52'], pool:['E18','E25','E38','E39','E40','E51','E52','E56'], hp0:400, hp1:820, st0:50, st1:102 },
    { idx:3, id:'ev_4', name:'星巡りの軌道祝祭',   shortLabel:'星巡り祝祭', theme:'orbital', bgSheet:'main',    bgIdx:4, midBossId:'B25', bossId:'B13', setId:'ev_star',   rars:['SR','SSR','UR'], currency:'ev4', curName:'軌道印', bikeHeroId:'H55', bikeCost:260, pickupIds:['H03','H12','H20','H24','H34','H39','H44','H49'], pool:['E22','E23','E24','E25','E26','E27','E45','E49','E58','E59'], hp0:480, hp1:960, st0:60, st1:118 },
    { idx:4, id:'ev_5', name:'古森の精霊収穫祭',   shortLabel:'古森収穫祭', theme:'train',   bgSheet:'main',    bgIdx:0, midBossId:'B28', bossId:'B04', setId:'ev_forest', rars:['SSR','UR','LR'], currency:'ev5', curName:'古森印', bikeHeroId:'H60', bikeCost:90,  pickupIds:['H09','H15','H19','H20','H32','H38','H42','H51','H54'], pool:['E15','E16','E17','E19','E20','E21','E44','E50','E54','E60'], hp0:620, hp1:1160, st0:76, st1:142 },
    { idx:5, id:'ev_6', name:'黄昏の仮装夜会',     shortLabel:'黄昏夜会',   theme:'rift',    bgSheet:'special', bgIdx:4, midBossId:'B23', bossId:'B30', setId:'ev_dusk',   rars:['SSR','UR','LR'], currency:'ev6', curName:'黄昏印', bikeHeroId:'H59', bikeCost:160, pickupIds:['H06','H10','H14','H17','H22','H33','H40','H45','H50'], pool:['E28','E29','E30','E31','E32','E33','E34','E43','E46','E57'], hp0:720, hp1:1320, st0:88, st1:158 }
  ];

  EVENT_AREAS.forEach(function (ev) {
    ev.stages = [];
    for (var s = 1; s <= 10; s++) {
      var frac = (s - 1) / 9;
      var capHP = Math.round(ev.hp0 + (ev.hp1 - ev.hp0) * frac);
      var capStat = Math.round(ev.st0 + (ev.st1 - ev.st0) * frac);
      var waves = [];
      for (var w = 0; w < 3; w++) {
        if (w === 2 && (s === 5 || s === 10)) {
          var eBoss = (s === 10) ? ev.bossId : (ev.midBossId || ev.bossId);
          waves.push({ foes: [eBoss, ev.pool[(s + w) % ev.pool.length]], isBossWave: true });
        } else {
          waves.push({ foes: [ev.pool[(s + w) % ev.pool.length], ev.pool[(s + w + 2) % ev.pool.length], ev.pool[(s + w + 4) % ev.pool.length]], isBossWave: false });
        }
      }
      var stg = {
        id: ev.id + '_' + s,
        mode: 'event',
        eventIdx: ev.idx,
        stageNum: s,
        name: ev.name + ' ' + s,
        shortName: 'EV' + (ev.idx + 1) + '-' + s,
        theme: ev.theme,
        bgSheet: ev.bgSheet,
        bgIdx: ev.bgIdx,
        partySize: 4,
        waves: waves,
        capHP: capHP,
        capStat: capStat,
        foeHp: Math.round(capHP * 0.62 * (0.76 + frac * 0.24)),
        foeStat: Math.round(capStat * 0.72),
        bossHpMul: s === 10 ? 3.0 : 2.2,
        recPower: Math.round((capHP * 0.24 + capStat * 7.2) * 3.1 * (0.78 + frac * 0.20)),
        recText: '報酬:' + ev.curName + ' / 3WAVE',
        dropSetId: ev.setId,
        dropRars: s >= 8 ? [ev.rars[1], ev.rars[2]] : s >= 4 ? [ev.rars[0], ev.rars[1]] : [ev.rars[0]],
        goldMin: 110 + ev.idx * 45 + s * 18,
        eventCur: ev.currency,
        eventCurAmt: 12 + ev.idx * 4 + s * 3,
        awakenDrop: s >= 6 ? 2 : 1,
        stoneChance: 0.50,
        firstStone: s === 10 ? 15 : 5
      };
      ev.stages.push(stg);
      STAGES_BY_ID[stg.id] = stg;
    }
  });

  // =========================================================================
  // 4. RAIDS (6 Elements x Lv1..Lv10)
  // =========================================================================
  var RAID_ELEMENTS = [
    { elem:'炎', bossId:'B01', setId:'raid_blaze', rec:'水属性有利・火傷対策' },
    { elem:'水', bossId:'B05', setId:'raid_abyss', rec:'風属性有利・凍結対策' },
    { elem:'風', bossId:'B04', setId:'raid_aegis', rec:'炎属性有利・睡眠対策' },
    { elem:'光', bossId:'B06', setId:'raid_aegis', rec:'闇属性有利・暗闇対策' },
    { elem:'闇', bossId:'B10', setId:'raid_abyss', rec:'光属性有利・沈黙対策' },
    { elem:'無', bossId:'B03', setId:'raid_blaze', rec:'高BREAK編成推奨' }
  ];

  var RAID_STAGES = {};
  RAID_ELEMENTS.forEach(function (r, rIdx) {
    RAID_STAGES[r.elem] = [];
    for (var lv = 1; lv <= 10; lv++) {
      var frac = (lv - 1) / 9;
      var capHP = Math.round(320 + frac * 1260);
      var capStat = Math.round(42 + frac * 144);
      var stg = {
        id: 'raid_' + rIdx + '_' + lv,
        mode: 'raid',
        elem: r.elem,
        lv: lv,
        name: r.elem + '属性レイド Lv' + lv,
        shortName: r.elem + 'Lv' + lv,
        theme: 'raid',
        bgSheet: 'special',
        bgIdx: 1,
        partySize: 4,
        waves: [{ foes: [r.bossId], isBossWave: true }],
        capHP: capHP,
        capStat: capStat,
        foeHp: Math.round(capHP * 2.8),
        foeStat: Math.round(capStat * 0.78),
        bossHpMul: 1.4 + frac * 0.9,
        recPower: Math.round((capHP * 0.26 + capStat * 7.5) * 3.3),
        recText: r.rec,
        dropSetId: r.setId,
        dropRars: lv >= 8 ? ['UR','LR'] : lv >= 5 ? ['SSR','UR'] : ['SR','SSR'],
        goldMin: 220 + lv * 95,
        raidCrest: 8 + lv * 5,
        awakenDrop: lv >= 6 ? 3 : 2,
        stoneChance: 0.55,
        firstStone: lv === 10 ? 20 : 5
      };
      RAID_STAGES[r.elem].push(stg);
      STAGES_BY_ID[stg.id] = stg;
    }
  });

  // =========================================================================
  // 5. WORLD BOSSES (8-Hero Formation x 3 Types: Phys / Mag / AoE-All)
  // =========================================================================
  var WB_STAGES = [
    {
      id: 'wb_phys', mode: 'wb', wbType: 'phys', name: '黒焔古竜【物理有利】', shortName: '物理WB',
      theme: 'wb', bgSheet: 'special', bgIdx: 2, partySize: 8,
      waves: [{ foes: ['B01'], isBossWave: true }],
      capHP: 1580, capStat: 185, foeHp: 11500, foeStat: 132, bossHpMul: 1.0,
      recPower: 14500,
      wbMod: { physMul: 1.55, magMul: 0.55, aoeMul: 1.0 },
      recText: '8人編成・物理与ダメ1.55倍（魔法耐性高）',
      dropSetId: 'wb_phys', dropRars: ['SSR','UR','LR'],
      goldMin: 680, wbCore: 24, awakenDrop: 3, stoneChance: 0.65, firstStone: 20
    },
    {
      id: 'wb_mag', mode: 'wb', wbType: 'mag', name: '巨岩巨兵【魔法有利】', shortName: '魔法WB',
      theme: 'wb', bgSheet: 'special', bgIdx: 2, partySize: 8,
      waves: [{ foes: ['B12'], isBossWave: true }],
      capHP: 1580, capStat: 185, foeHp: 11500, foeStat: 132, bossHpMul: 1.0,
      recPower: 14500,
      wbMod: { physMul: 0.55, magMul: 1.55, aoeMul: 1.0 },
      recText: '8人編成・魔法与ダメ1.55倍（物理装甲高）',
      dropSetId: 'wb_mag', dropRars: ['SSR','UR','LR'],
      goldMin: 680, wbCore: 24, awakenDrop: 3, stoneChance: 0.65, firstStone: 20
    },
    {
      id: 'wb_aoe', mode: 'wb', wbType: 'aoe', name: '軌道天球【範囲全体有利】', shortName: '範囲WB',
      theme: 'wb', bgSheet: 'special', bgIdx: 2, partySize: 8,
      waves: [{ foes: ['B17', 'E25', 'E38', 'E18'], isBossWave: true }],
      capHP: 1580, capStat: 185, foeHp: 6200, foeStat: 126, bossHpMul: 1.55,
      recPower: 14800,
      wbMod: { physMul: 1.0, magMul: 1.0, aoeMul: 1.55 },
      recText: '8人編成・護衛3機同行／範囲＆全体与ダメ1.55倍',
      dropSetId: 'wb_all', dropRars: ['SSR','UR','LR'],
      goldMin: 720, wbCore: 26, awakenDrop: 3, stoneChance: 0.65, firstStone: 20
    }
  ];
  WB_STAGES.forEach(function (w) { STAGES_BY_ID[w.id] = w; });

  // =========================================================================
  // 6. TRAINING GROUNDS (4 Axes x 27 Total Grounds: Rarity 7 / Element 6 / Race 7 / Class 7)
  // =========================================================================
  var TRAIN_AXES = [
    { key: 'rarity',  label: 'レアリティ別', tomeKey: 'tome_rarity',  tomeName: 'レアの書',   vals: SL.DataCore.RARITIES },
    { key: 'element', label: '属性別',       tomeKey: 'tome_element', tomeName: '属性の書',   vals: SL.DataCore.ELEMENTS },
    { key: 'race',    label: '種族別',       tomeKey: 'tome_race',    tomeName: '種族の書',   vals: SL.DataCore.RACES },
    { key: 'job',     label: 'クラス別',     tomeKey: 'tome_job',     tomeName: 'クラスの書', vals: SL.DataCore.CLASSES }
  ];

  var TRAIN_TIERS = [
    { lv:1, tag:'初級', capHP: 360,  capStat: 48,  foeHp: 220,  foeStat: 30,  tomeAmt: 2, gold: 140 },
    { lv:2, tag:'中級', capHP: 780,  capStat: 98,  foeHp: 560,  foeStat: 68,  tomeAmt: 4, gold: 280 },
    { lv:3, tag:'上級', capHP: 1320, capStat: 158, foeHp: 1120, foeStat: 118, tomeAmt: 7, gold: 480 }
  ];

  var TRAIN_STAGES = {};
  var TRAIN_FLAT_GROUPS = [];
  TRAIN_AXES.forEach(function (ax, axIdx) {
    TRAIN_STAGES[ax.key] = [];
    ax.vals.forEach(function (val, vIdx) {
      var group = {
        id: ax.key + '_' + vIdx,
        axis: ax.key,
        axisShort: ax.key === 'rarity' ? 'レア' : ax.key === 'element' ? '属性' : ax.key === 'race' ? '種族' : '職',
        axisLabel: ax.label,
        val: val,
        tomeKey: ax.tomeKey,
        tomeName: ax.tomeName,
        isFirstInAxis: vIdx === 0,
        tiers: []
      };
      TRAIN_TIERS.forEach(function (tr) {
        var pool = SL.Units.ENEMIES.filter(function (e) {
          return ax.key === 'element' ? e.element === val : (ax.key === 'race' ? e.race === val : true);
        });
        if (pool.length < 3) pool = SL.Units.ENEMIES;
        var f1 = pool[(vIdx * 3) % pool.length].id;
        var f2 = pool[(vIdx * 3 + 1) % pool.length].id;
        var f3 = pool[(vIdx * 3 + 2) % pool.length].id;
        var stg = {
          id: 'train_' + ax.key + '_' + vIdx + '_' + tr.lv,
          mode: 'train',
          trainAxis: ax.key,
          trainVal: val,
          tierLv: tr.lv,
          name: '鍛錬【' + val + '】' + tr.tag,
          shortName: val + tr.tag,
          theme: 'train',
          bgSheet: 'special',
          bgIdx: 3,
          partySize: 4,
          waves: [
            { foes: [f1, f2], isBossWave: false },
            { foes: [f1, f2, f3], isBossWave: false }
          ],
          capHP: tr.capHP,
          capStat: tr.capStat,
          foeHp: tr.foeHp,
          foeStat: tr.foeStat,
          bossHpMul: 1.5,
          recPower: tr.lv === 1 ? 1500 : tr.lv === 2 ? 3600 : 6200,
          recText: '出撃条件:' + val + 'のみ編成可 / 報酬:' + ax.tomeName,
          tomeKey: ax.tomeKey,
          tomeAmt: tr.tomeAmt,
          goldMin: tr.gold,
          awakenDrop: tr.lv,
          stoneChance: 0.45,
          firstStone: tr.lv * 4
        };
        group.tiers.push(stg);
        STAGES_BY_ID[stg.id] = stg;
      });
      TRAIN_STAGES[ax.key].push(group);
      TRAIN_FLAT_GROUPS.push(group);
    });
  });

  // =========================================================================
  // 7. ARENA (Solo PvP-style, 3 Candidates with full inspectable party, NO rank / NO streak bonus)
  // =========================================================================
  var ARENA_RIVAL_NAMES = [
    '紅鉄旅団', '蒼穹警備隊', '夜霧の刃組', '軌道騎士団', '白銀鍛冶衆',
    '古森の番人隊', '電脳回収屋', '星海探索班', '風鳴り小隊', '黒曜の盾組',
    '翠嵐弓兵隊', '炉心整備班', '聖域祈祷団', '深淵討伐組', '黄昏傭兵隊'
  ];

  function generateArenaCandidates(partyPower) {
    var tiers = [
      { key: 'even', label: '互角', mul: 0.92, coin: 16, gold: 260, rar: 'SR',  capHP: 640,  capStat: 82 },
      { key: 'hard', label: '強敵', mul: 1.12, coin: 28, gold: 420, rar: 'UR',  capHP: 1020, capStat: 126 },
      { key: 'apex', label: '難敵', mul: 1.32, coin: 46, gold: 660, rar: 'LR',  capHP: 1450, capStat: 172 }
    ];
    var baseStat = Math.max(24, Math.min(160, Math.round(partyPower / 18)));
    var baseHp = Math.max(180, Math.min(1450, Math.round(partyPower * 0.42)));
    var usedNames = {};

    return tiers.map(function (t, ti) {
      var rName = ARENA_RIVAL_NAMES[Math.floor(Math.random() * ARENA_RIVAL_NAMES.length)];
      while (usedNames[rName]) rName = ARENA_RIVAL_NAMES[Math.floor(Math.random() * ARENA_RIVAL_NAMES.length)];
      usedNames[rName] = 1;

      var pool = SL.Units.HEROES.slice();
      var members = [];
      for (var m = 0; m < 4; m++) {
        var idx = Math.floor(Math.random() * pool.length);
        var hDef = pool.splice(idx, 1)[0];
        var eqSet = m % 2 === 0 ? 'arena_duel' : 'arena_guard';
        var eqs = {};
        SL.DataCore.EQUIP_SLOTS.forEach(function (sl, sIdx) {
          var id = eqSet + '_' + t.rar + '_' + sIdx;
          if (EQUIP_DEF_BY_ID[id]) eqs[sl] = { uid: 'ar_' + ti + '_' + m + '_' + sIdx, defId: id, randomOpts: [null, null, null, null] };
        });
        var grow = {
          HP:  Math.max(0, Math.round(baseHp * t.mul) - hDef.base.HP),
          ATK: Math.max(0, Math.round(baseStat * t.mul) - hDef.base.ATK),
          DEF: Math.max(0, Math.round(baseStat * t.mul) - hDef.base.DEF),
          INT: Math.max(0, Math.round(baseStat * t.mul) - hDef.base.INT),
          RES: Math.max(0, Math.round(baseStat * t.mul) - hDef.base.RES),
          SPD: Math.max(0, Math.round(baseStat * t.mul * 0.92) - hDef.base.SPD)
        };
        members.push({
          heroId: hDef.id,
          awaken: ti === 0 ? 2 : ti === 1 ? 4 : 5,
          skillRanks: [1 + ti * 8, 1 + ti * 8, 1 + ti * 8],
          trained: [ti >= 1, ti >= 2, ti >= 2],
          grow: grow,
          equips: eqs
        });
      }
      var stg = {
        id: 'arena_' + t.key + '_' + Date.now() + '_' + ti,
        mode: 'arena',
        tierKey: t.key,
        tierLabel: t.label,
        rivalName: rName,
        name: '闘技場【' + t.label + '】' + rName,
        shortName: '闘技:' + t.label,
        theme: 'arena',
        bgSheet: 'special',
        bgIdx: 0,
        partySize: 4,
        arenaMembers: members,
        waves: [{ foes: members.map(function (mm) { return mm.heroId; }), isArenaWave: true }],
        capHP: t.capHP,
        capStat: t.capStat,
        dropSetId: ti === 2 ? 'arena_guard' : 'arena_duel',
        dropRars: ti === 0 ? ['R','SR'] : ti === 1 ? ['SR','SSR','UR'] : ['UR','LR'],
        goldMin: t.gold,
        arenaCoin: t.coin,
        awakenDrop: ti + 1,
        stoneChance: 0.45,
        firstStone: 0
      };
      return stg;
    });
  }

  // =========================================================================
  // 8. IN-CONTENT EXCHANGE SHOPS (Inside Main / Event / Arena / Raid / WB / Training!)
  // =========================================================================
  function getExchangeShop(mode, subIdx) {
    if (mode === 'main') {
      // Main Area Exchange: Ultra-high-rate Special MR Rift 4-piece Set via 異界メダル!
      return {
        title: '異界メダル交換所',
        curKey: 'riftMedal',
        curName: '異界メダル',
        items: [
          { id:'ex_mr_0', kind:'equip', defId:'mr_rift_MR_0', cost: 260, label:'境界星皇装の刃【MR】' },
          { id:'ex_mr_1', kind:'equip', defId:'mr_rift_MR_1', cost: 260, label:'境界星皇装の鎧【MR】' },
          { id:'ex_mr_2', kind:'equip', defId:'mr_rift_MR_2', cost: 260, label:'境界星皇装の盾【MR】' },
          { id:'ex_mr_3', kind:'equip', defId:'mr_rift_MR_3', cost: 260, label:'境界星皇装の印【MR】' },
          { id:'ex_m_aw', kind:'currency', giveKey:'awakenCrystal', giveAmt: 10, cost: 20, label:'覚醒結晶 ×10' },
          { id:'ex_m_st', kind:'currency', giveKey:'summonStone',   giveAmt: 5,  cost: 35, label:'召喚石 ×5' }
        ]
      };
    }
    if (mode === 'event') {
      var ev = EVENT_AREAS[subIdx || 0] || EVENT_AREAS[0];
      var topRar = ev.rars[ev.rars.length - 1];
      var bikeHero = ev.bikeHeroId ? SL.Units.HERO_BY_ID[ev.bikeHeroId] : null;
      var evItems = [];
      if (bikeHero) {
        evItems.push({
          id: 'ex_ev_hero_' + bikeHero.id,
          kind: 'hero',
          heroId: bikeHero.id,
          cost: ev.bikeCost || 140,
          label: bikeHero.name + '【騎乗限定】'
        });
      }
      SL.DataCore.EQUIP_SLOTS.forEach(function (sl, sIdx) {
        var dId = ev.setId + '_' + topRar + '_' + sIdx;
        evItems.push({ id:'ex_ev_' + ev.idx + '_' + sIdx, kind:'equip', defId: dId, cost: 85, label: EQUIP_DEF_BY_ID[dId].name + '【' + topRar + '】' });
      });
      evItems.push(
        { id:'ex_ev_aw', kind:'currency', giveKey:'awakenCrystal', giveAmt: 10, cost: 35, label:'覚醒結晶 ×10' },
        { id:'ex_ev_st', kind:'currency', giveKey:'summonStone',   giveAmt: 5,  cost: 55, label:'召喚石 ×5' }
      );
      return {
        title: ev.name + ' 交換所',
        curKey: ev.currency,
        curName: ev.curName,
        items: evItems
      };
    }
    if (mode === 'arena') {
      return {
        title: '闘技場交換所',
        curKey: 'arenaCoin',
        curName: '闘技場メダル',
        items: [
          { id:'ex_ar_0', kind:'equip', defId:'arena_duel_LR_0',  cost: 160, label:'闘鉄先制装の刃【LR】' },
          { id:'ex_ar_1', kind:'equip', defId:'arena_duel_LR_1',  cost: 160, label:'闘鉄先制装の鎧【LR】' },
          { id:'ex_ar_2', kind:'equip', defId:'arena_duel_LR_2',  cost: 160, label:'闘鉄先制装の盾【LR】' },
          { id:'ex_ar_3', kind:'equip', defId:'arena_duel_LR_3',  cost: 160, label:'闘鉄先制装の印【LR】' },
          { id:'ex_ar_4', kind:'equip', defId:'arena_guard_LR_0', cost: 160, label:'闘鉄不屈装の刃【LR】' },
          { id:'ex_ar_5', kind:'equip', defId:'arena_guard_LR_1', cost: 160, label:'闘鉄不屈装の鎧【LR】' },
          { id:'ex_ar_aw', kind:'currency', giveKey:'awakenCrystal', giveAmt: 10, cost: 40, label:'覚醒結晶 ×10' }
        ]
      };
    }
    if (mode === 'raid') {
      return {
        title: 'レイド交換所',
        curKey: 'raidCrest',
        curName: 'レイド勲章',
        items: [
          { id:'ex_rd_0', kind:'equip', defId:'raid_blaze_LR_0', cost: 140, label:'討伐龍炎装の刃【LR】' },
          { id:'ex_rd_1', kind:'equip', defId:'raid_blaze_LR_1', cost: 140, label:'討伐龍炎装の鎧【LR】' },
          { id:'ex_rd_2', kind:'equip', defId:'raid_abyss_LR_0', cost: 140, label:'討伐深蒼装の刃【LR】' },
          { id:'ex_rd_3', kind:'equip', defId:'raid_abyss_LR_3', cost: 140, label:'討伐深蒼装の印【LR】' },
          { id:'ex_rd_4', kind:'equip', defId:'raid_aegis_LR_1', cost: 140, label:'討伐聖機装の鎧【LR】' },
          { id:'ex_rd_5', kind:'equip', defId:'raid_aegis_LR_2', cost: 140, label:'討伐聖機装の盾【LR】' },
          { id:'ex_rd_aw', kind:'currency', giveKey:'awakenCrystal', giveAmt: 15, cost: 45, label:'覚醒結晶 ×15' }
        ]
      };
    }
    if (mode === 'wb') {
      return {
        title: 'ワールドボス交換所',
        curKey: 'wbCore',
        curName: '星界核',
        items: [
          { id:'ex_wb_0', kind:'equip', defId:'wb_phys_LR_0', cost: 110, label:'星界破砕装の刃【LR】' },
          { id:'ex_wb_1', kind:'equip', defId:'wb_phys_LR_3', cost: 110, label:'星界破砕装の印【LR】' },
          { id:'ex_wb_2', kind:'equip', defId:'wb_mag_LR_0',  cost: 110, label:'星界賢導装の刃【LR】' },
          { id:'ex_wb_3', kind:'equip', defId:'wb_mag_LR_3',  cost: 110, label:'星界賢導装の印【LR】' },
          { id:'ex_wb_4', kind:'equip', defId:'wb_all_LR_1',  cost: 110, label:'星界総力装の鎧【LR】' },
          { id:'ex_wb_5', kind:'equip', defId:'wb_all_LR_2',  cost: 110, label:'星界総力装の盾【LR】' },
          { id:'ex_wb_st', kind:'currency', giveKey:'summonStone', giveAmt: 5, cost: 50, label:'召喚石 ×5' }
        ]
      };
    }
    // Training Exchange (convert between tomes or get awaken crystals via Equip Medal / Rift Medal / Tome exchange)
    return {
      title: '鍛錬交換所',
      curKey: 'equipMedal',
      curName: '装備メダル',
      items: [
        { id:'ex_tr_r', kind:'currency', giveKey:'tome_rarity',  giveAmt: 5,  cost: 25, label:'レアの書 ×5' },
        { id:'ex_tr_e', kind:'currency', giveKey:'tome_element', giveAmt: 5,  cost: 25, label:'属性の書 ×5' },
        { id:'ex_tr_c', kind:'currency', giveKey:'tome_race',    giveAmt: 5,  cost: 25, label:'種族の書 ×5' },
        { id:'ex_tr_j', kind:'currency', giveKey:'tome_job',     giveAmt: 5,  cost: 25, label:'クラスの書 ×5' },
        { id:'ex_tr_a', kind:'currency', giveKey:'awakenCrystal',giveAmt: 10, cost: 30, label:'覚醒結晶 ×10' }
      ]
    };
  }

  // =========================================================================
  // 9. PROGRESSIVE UNLOCK RULES (Approved Step-7 Progression Pacing!)
  //   - Main: 1-1 open initially; each clear unlocks the next stage sequentially
  //   - 鍛錬場 & 闘技場: unlock on clearing Main 1-3
  //   - イベント & レイド: unlock on clearing Main 1-10
  //   - ワールドボス: unlock on clearing Main 2-5
  // =========================================================================
  function isModeUnlocked(mode, cleared) {
    cleared = cleared || {};
    if (mode === 'main') return true;
    if (mode === 'train' || mode === 'arena') return !!cleared.main_1_3;
    if (mode === 'event' || mode === 'raid') return !!cleared.main_1_10;
    if (mode === 'wb') return !!cleared.main_2_5;
    return true;
  }

  function getModeUnlockText(mode) {
    if (mode === 'train' || mode === 'arena') return 'メイン 1-3 クリアで解放';
    if (mode === 'event' || mode === 'raid') return 'メイン 1-10 クリアで解放';
    if (mode === 'wb') return 'メイン 2-5 クリアで解放';
    return '';
  }

  function isStageUnlocked(stg, cleared) {
    if (!stg) return false;
    cleared = cleared || {};
    if (!isModeUnlocked(stg.mode, cleared)) return false;
    if (stg.mode === 'main') {
      if (stg.areaIdx === 0 && stg.stageNum === 1) return true;
      var prevId = stg.stageNum > 1
        ? ('main_' + (stg.areaIdx + 1) + '_' + (stg.stageNum - 1))
        : ('main_' + stg.areaIdx + '_10');
      return !!cleared[prevId];
    }
    if (stg.mode === 'event') {
      if (stg.stageNum <= 1) return true;
      return !!cleared['ev_' + (stg.eventIdx + 1) + '_' + (stg.stageNum - 1)];
    }
    if (stg.mode === 'raid') {
      if (stg.lv <= 1) return true;
      var rIdx = SL.DataCore.ELEMENT_IDX[stg.elem] || 0;
      return !!cleared['raid_' + rIdx + '_' + (stg.lv - 1)];
    }
    if (stg.mode === 'train') {
      if (stg.tierLv <= 1) return true;
      var prevTr = stg.id.replace(/_[23]$/, '_' + (stg.tierLv - 1));
      return !!cleared[prevTr];
    }
    return true;
  }

  function getStageUnlockText(stg) {
    if (!stg) return '';
    if (stg.mode === 'main') {
      if (stg.stageNum > 1) return 'メイン ' + (stg.areaIdx + 1) + '-' + (stg.stageNum - 1) + ' クリアで解放';
      return 'メイン ' + stg.areaIdx + '-10 クリアで解放';
    }
    if (stg.mode === 'event') return '前ステージ（' + (stg.stageNum - 1) + '）クリアで解放';
    if (stg.mode === 'raid') return stg.elem + '属性レイド Lv' + (stg.lv - 1) + ' クリアで解放';
    if (stg.mode === 'train') return '同鍛錬場の前難度クリアで解放';
    return getModeUnlockText(stg.mode);
  }

  function getNewlyUnlockedLabels(stageId, isFirstClear) {
    if (!isFirstClear) return [];
    var out = [];
    if (stageId === 'main_1_3') out.push('新コンテンツ解放：鍛錬場・闘技場');
    if (stageId === 'main_1_10') out.push('新コンテンツ解放：イベント・レイド・メイン エリア2');
    if (stageId === 'main_2_5') out.push('新コンテンツ解放：ワールドボス（8人総力戦）');
    var stg = STAGES_BY_ID[stageId];
    if (stg && stg.mode === 'main') {
      if (stg.stageNum < 10) out.push('次ステージ解放：メイン ' + (stg.areaIdx + 1) + '-' + (stg.stageNum + 1));
      else if (stg.areaIdx < 5 && stageId !== 'main_1_10') out.push('新エリア解放：メイン エリア' + (stg.areaIdx + 2));
    }
    return out;
  }

  // Random stat growth ONLY occurs in Main & Event (disabled in Arena / Raid / WB / Training!)
  function isGrowthStage(stg) {
    return !!(stg && (stg.mode === 'main' || stg.mode === 'event'));
  }

  SL.World = {
    EQUIP_SETS: EQUIP_SETS,
    EQUIP_DEFS: EQUIP_DEFS,
    EQUIP_DEF_BY_ID: EQUIP_DEF_BY_ID,
    EQUIP_CODEX_LIST: EQUIP_CODEX_LIST,
    EQUIP_CODEX_BY_ID: EQUIP_CODEX_BY_ID,
    getEquipStatsForRarity: function (setId, slot, rar) { return makeEquipStats(slot, rar, setId); },
    getEquipDefsBySet: getEquipDefsBySet,
    MAIN_AREAS: MAIN_AREAS,
    MAIN_STAGES: MAIN_STAGES,
    EVENT_AREAS: EVENT_AREAS,
    RAID_ELEMENTS: RAID_ELEMENTS,
    RAID_STAGES: RAID_STAGES,
    WB_STAGES: WB_STAGES,
    TRAIN_AXES: TRAIN_AXES,
    TRAIN_STAGES: TRAIN_STAGES,
    TRAIN_FLAT_GROUPS: TRAIN_FLAT_GROUPS,
    STAGES_BY_ID: STAGES_BY_ID,
    generateArenaCandidates: generateArenaCandidates,
    getExchangeShop: getExchangeShop,
    isGrowthStage: isGrowthStage,
    isModeUnlocked: isModeUnlocked,
    getModeUnlockText: getModeUnlockText,
    isStageUnlocked: isStageUnlocked,
    getStageUnlockText: getStageUnlockText,
    getNewlyUnlockedLabels: getNewlyUnlockedLabels
  };
})(window.SL = window.SL || {});
