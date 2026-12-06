/* 異界超越 — Party Synergies (Element, Race, Class & World-Crossing Bonds — all recorded in Codex!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var LIST = [
    // Element synergies
    { id: 'syn_el_2', cat: '属性', name: '同属共鳴・双', condText: '同じ属性を2人以上編成', statDesc: '全員の物攻・魔攻+6%', stat: { atkPct: 0.06, magPct: 0.06 },
      check: function (hs) { return maxCount(hs, 'el') >= 2 && maxCount(hs, 'el') < 3; } },
    { id: 'syn_el_3', cat: '属性', name: '同属共鳴・三', condText: '同じ属性を3人編成', statDesc: '全員の物攻・魔攻+11% / HP+6%', stat: { atkPct: 0.11, magPct: 0.11, hpPct: 0.06 },
      check: function (hs) { return maxCount(hs, 'el') === 3; } },
    { id: 'syn_el_4', cat: '属性', name: '同属極鳴・四', condText: '同じ属性を4人以上編成', statDesc: '全員の物攻・魔攻+18% / 異常命中+12%', stat: { atkPct: 0.18, magPct: 0.18, statusHit: 0.12 },
      check: function (hs) { return hs.length >= 4 && maxCount(hs, 'el') >= 4; } },
    { id: 'syn_el_rainbow', cat: '属性', name: '四彩交界', condText: '異なる属性を4種以上編成', statDesc: '全員の全基礎能力+7% / 速度+4', stat: { hpPct: 0.07, atkPct: 0.07, magPct: 0.07, defPct: 0.07, mdefPct: 0.07, spd: 4 },
      check: function (hs) { return hs.length >= 4 && uniqueCount(hs, 'el') >= 4; } },

    // Race synergies
    { id: 'syn_race_human', cat: '種族', name: '人の灯火', condText: '人間を2人以上編成', statDesc: '全員の会心率+6% / HP+6%', stat: { crit: 0.06, hpPct: 0.06 },
      check: function (hs) { return countOf(hs, 'race', 'human') >= 2; } },
    { id: 'syn_race_dragon', cat: '種族', name: '竜脈の咆哮', condText: '竜を2人以上編成', statDesc: '全員の物攻・魔攻+10% / 物防+8%', stat: { atkPct: 0.10, magPct: 0.10, defPct: 0.08 },
      check: function (hs) { return countOf(hs, 'race', 'dragon') >= 2; } },
    { id: 'syn_race_god', cat: '種族', name: '神域の祝福', condText: '神を2人以上編成', statDesc: '全員の回復量+12% / 異常耐性+14%', stat: { healPct: 0.12, statusRes: 0.14 },
      check: function (hs) { return countOf(hs, 'race', 'god') >= 2; } },
    { id: 'syn_race_monster', cat: '種族', name: '百鬼夜行', condText: '魔物を2人以上編成', statDesc: '全員の異常命中+14% / 魔攻+8%', stat: { statusHit: 0.14, magPct: 0.08 },
      check: function (hs) { return countOf(hs, 'race', 'monster') >= 2; } },
    { id: 'syn_race_fairy', cat: '種族', name: '妖精の輪舞', condText: '妖精を2人以上編成', statDesc: '全員の速度+6 / 魔防+10%', stat: { spd: 6, mdefPct: 0.10 },
      check: function (hs) { return countOf(hs, 'race', 'fairy') >= 2; } },
    { id: 'syn_race_beast', cat: '種族', name: '牙と風の群れ', condText: '獣を2人以上編成', statDesc: '全員の会心威力+18% / 速度+5', stat: { critDmg: 0.18, spd: 5 },
      check: function (hs) { return countOf(hs, 'race', 'beast') >= 2; } },
    { id: 'syn_race_machine', cat: '種族', name: '精密歯車網', condText: '機械を2人以上編成', statDesc: '全員の物防+12% / BREAK削り+1', stat: { defPct: 0.12, brk: 1 },
      check: function (hs) { return countOf(hs, 'race', 'machine') >= 2; } },
    { id: 'syn_race_mix', cat: '種族', name: '万族融和', condText: '異なる種族を4種以上編成', statDesc: '全員のHP+10% / 異常耐性+10%', stat: { hpPct: 0.10, statusRes: 0.10 },
      check: function (hs) { return hs.length >= 4 && uniqueCount(hs, 'race') >= 4; } },

    // Class synergies
    { id: 'syn_cls_vanguard', cat: 'クラス', name: '鋼の前線', condText: 'ナイト＋ウォリアーを編成', statDesc: '全員の物攻+8% / 物防+8%', stat: { atkPct: 0.08, defPct: 0.08 },
      check: function (hs) { return countOf(hs, 'cls', 'knight') >= 1 && countOf(hs, 'cls', 'warrior') >= 1; } },
    { id: 'syn_cls_swift', cat: 'クラス', name: '迅雷の挟撃', condText: 'アサシン＋アーチャーを編成', statDesc: '全員の速度+7 / 会心率+7%', stat: { spd: 7, crit: 0.07 },
      check: function (hs) { return countOf(hs, 'cls', 'assassin') >= 1 && countOf(hs, 'cls', 'archer') >= 1; } },
    { id: 'syn_cls_arcane', cat: 'クラス', name: '賢者の円環', condText: 'ウィザード＋プリーストを編成', statDesc: '全員の魔攻+9% / 回復量+10%', stat: { magPct: 0.09, healPct: 0.10 },
      check: function (hs) { return countOf(hs, 'cls', 'wizard') >= 1 && countOf(hs, 'cls', 'priest') >= 1; } },
    { id: 'syn_cls_mech', cat: 'クラス', name: '改造工房団', condText: 'メカニックを2人以上編成', statDesc: '全員のBREAK削り+1 / 異常命中+12%', stat: { brk: 1, statusHit: 0.12 },
      check: function (hs) { return countOf(hs, 'cls', 'mechanic') >= 2; } },

    // Named bond synergies (v3.6: all 36 remaining heroes!)
    { id: 'syn_bond_starter', cat: '絆', name: '旅立ちの四騎', condText: 'オデット・レンジ・ムラサメ・カグラを同時編成', statDesc: '全員の全基礎能力+8% / 回復+8%', stat: { hpPct: 0.08, atkPct: 0.08, magPct: 0.08, defPct: 0.08, mdefPct: 0.08, healPct: 0.08 },
      check: function (hs) { return hasAll(hs, ['odette', 'renji', 'murasame', 'kagura']); } },
    { id: 'syn_bond_flame_pack', cat: '絆', name: '紅蓮の疾走', condText: 'レンジ＋グレンを同時編成', statDesc: '全員の物攻+10% / 炎与ダメ+12%', stat: { atkPct: 0.10, elDmg: { fire: 0.12 } },
      check: function (hs) { return hasAll(hs, ['renji', 'guren']); } },
    { id: 'syn_bond_east', cat: '絆', name: '東洋霊域の縁', condText: 'カグラ・ムラサメ・スミレ・コハクから3人以上', statDesc: '全員の物攻・魔攻+9% / 会心率+6%', stat: { atkPct: 0.09, magPct: 0.09, crit: 0.06 },
      check: function (hs) { return countIds(hs, ['kagura', 'murasame', 'sumire', 'kohaku']) >= 3; } },
    { id: 'syn_bond_fest', cat: '絆', name: '華彩の共演', condText: 'リリア・ブリオッシュ・リバーブ・ダイヤから2人以上', statDesc: '全員のHP+8% / 速度+5 / 回復+6%', stat: { hpPct: 0.08, spd: 5, healPct: 0.06 },
      check: function (hs) { return countIds(hs, ['lilia', 'brioche', 'reverb', 'daiya']) >= 2; } },
    { id: 'syn_bond_campus', cat: '絆', name: '剛気と鉄壁', condText: 'ライゾウ＋ルーヴェル（またはオデット）を同時編成', statDesc: '全員の物攻+12% / BREAK削り+1', stat: { atkPct: 0.12, brk: 1 },
      check: function (hs) { return hasAll(hs, ['raizou', 'louvel']) || hasAll(hs, ['raizou', 'odette']); } },
    { id: 'syn_bond_night', cat: '絆', name: '冥夜の密約', condText: 'ベルベット＋ダイヤ（またはサイファ）を同時編成', statDesc: '全員の異常命中+14% / 速度+6', stat: { statusHit: 0.14, spd: 6 },
      check: function (hs) { return hasAll(hs, ['velvet', 'daiya']) || hasAll(hs, ['velvet', 'cipher_hover']); } },
    { id: 'syn_bond_riders', cat: '機駆', name: '二輪疾走団', condText: '二輪キャラを2人以上編成', statDesc: '全員の速度+8 / 物攻+8%', stat: { spd: 8, atkPct: 0.08 },
      check: function (hs) { return countFlag(hs, 'isBike') >= 2; } },
    { id: 'syn_bond_cars', cat: '機駆', name: '四輪車列隊', condText: '車両キャラを2人以上編成', statDesc: '全員のHP+10% / 物防+8% / 速度+6', stat: { hpPct: 0.10, defPct: 0.08, spd: 6 },
      check: function (hs) { return countFlag(hs, 'isCar') >= 2; } },
    { id: 'syn_bond_nonhuman', cat: '異形', name: '異界の巨影', condText: '人外（四足・多脚・翼獣）を2体以上編成', statDesc: '全員の物攻・魔攻+10% / 会心威力+15%', stat: { atkPct: 0.10, magPct: 0.10, critDmg: 0.15 },
      check: function (hs) { return countFlag(hs, 'quadruped') >= 2; } }
  ];

  function countFlag(hs, flag) {
    var c = 0;
    for (var i = 0; i < hs.length; i++) if (hs[i] && hs[i][flag]) c++;
    return c;
  }

  function countOf(hs, key, val) {
    var c = 0;
    for (var i = 0; i < hs.length; i++) if (hs[i] && hs[i][key] === val) c++;
    return c;
  }
  function maxCount(hs, key) {
    var m = Object.create(null), mx = 0;
    for (var i = 0; i < hs.length; i++) {
      if (!hs[i]) continue;
      var v = hs[i][key];
      m[v] = (m[v] || 0) + 1;
      if (m[v] > mx) mx = m[v];
    }
    return mx;
  }
  function uniqueCount(hs, key) {
    var m = Object.create(null), u = 0;
    for (var i = 0; i < hs.length; i++) {
      if (!hs[i]) continue;
      var v = hs[i][key];
      if (!m[v]) { m[v] = 1; u++; }
    }
    return u;
  }
  function hasAll(hs, ids) {
    for (var i = 0; i < ids.length; i++) {
      var found = false;
      for (var j = 0; j < hs.length; j++) if (hs[j] && hs[j].id === ids[i]) { found = true; break; }
      if (!found) return false;
    }
    return true;
  }
  function countIds(hs, ids) {
    var c = 0;
    for (var j = 0; j < hs.length; j++) if (hs[j] && ids.indexOf(hs[j].id) >= 0) c++;
    return c;
  }

  function evaluate(heroDefs) {
    var active = [];
    for (var i = 0; i < LIST.length; i++) {
      if (LIST[i].check(heroDefs)) active.push(LIST[i]);
    }
    return active;
  }

  IKAI.DATA_SYNERGIES = Object.freeze({ LIST: LIST, evaluate: evaluate });
})(window);
