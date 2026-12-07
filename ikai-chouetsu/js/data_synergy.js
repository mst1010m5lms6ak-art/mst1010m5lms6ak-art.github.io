/* ============================================================================
   data_synergy.js — Formation Synergies (Numeric + Behavioral Effects!)
   - Evaluates active & "1 more needed" synergies from current 4-member party
   - Covers Attribute, Race, Class, Cross-World diversity & Bike Squad combos
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const SYNERGIES = [
    // Attribute synergies
    {
      id: 'syn_fire2', name: '紅蓮共鳴', group: '属性', need: 2,
      condLabel: '炎属性 2体以上',
      effectLabel: '全員の攻撃+12% / 炎上蓄積+25%',
      count: (m) => m.filter((c) => c.attr === 'fire').length,
      bonus: { atkPct: 0.12, buildupPct: 0.25 },
    },
    {
      id: 'syn_water2', name: '蒼流共鳴', group: '属性', need: 2,
      condLabel: '水属性 2体以上',
      effectLabel: '全員の魔攻+12% / 治癒量+18%',
      count: (m) => m.filter((c) => c.attr === 'water').length,
      bonus: { matkPct: 0.12, healPct: 0.18 },
    },
    {
      id: 'syn_wind2', name: '翠嵐共鳴', group: '属性', need: 2,
      condLabel: '風属性 2体以上',
      effectLabel: '全員の速度+12 / 開幕行動順12%前倒し',
      count: (m) => m.filter((c) => c.attr === 'wind').length,
      bonus: { spdFlat: 12, startAdvance: 0.12 },
    },
    {
      id: 'syn_none2', name: '無垢共鳴', group: '属性', need: 2,
      condLabel: '無属性 2体以上',
      effectLabel: '全員の防御・魔防+14% / BREAK削り+1',
      count: (m) => m.filter((c) => c.attr === 'none').length,
      bonus: { defPct: 0.14, mdefPct: 0.14, breakFlat: 1 },
    },
    {
      id: 'syn_twilight', name: '光闇均衡', group: '属性', need: 2,
      condLabel: '光属性1体＋闇属性1体',
      effectLabel: '全員の与ダメ+14% / 弱体・異常の蓄積+20%',
      count: (m) => (m.some((c) => c.attr === 'light') ? 1 : 0) + (m.some((c) => c.attr === 'dark') ? 1 : 0),
      bonus: { dmgPct: 0.14, buildupPct: 0.20 },
    },
    {
      id: 'syn_tri_elem', name: '三極循環', group: '属性', need: 3,
      condLabel: '炎・水・風を各1体以上',
      effectLabel: '全員のHP+12% / 全攻+10% / 毎WAVE開始HP8%回復',
      count: (m) => ['fire', 'water', 'wind'].filter((a) => m.some((c) => c.attr === a)).length,
      bonus: { hpPct: 0.12, atkPct: 0.10, matkPct: 0.10, waveHealPct: 0.08 },
    },
    {
      id: 'syn_quad_attr', name: '四界交錯', group: '属性', need: 4,
      condLabel: 'すべて異なる4属性で編成',
      effectLabel: '全員のHP・攻・魔攻・防・魔防+10% / BREAK時追撃',
      count: (m) => new Set(m.map((c) => c.attr)).size,
      bonus: { hpPct: 0.10, atkPct: 0.10, matkPct: 0.10, defPct: 0.10, mdefPct: 0.10, breakFollowup: true },
    },

    // Race synergies
    {
      id: 'syn_human2', name: '人の絆', group: '種族', need: 2,
      condLabel: '人間 2体以上',
      effectLabel: '全員の会心率+10% / 会心ダメ+15%',
      count: (m) => m.filter((c) => c.race === 'human').length,
      bonus: { crit: 10, critDmg: 0.15 },
    },
    {
      id: 'syn_fairy2', name: '結晶の加護', group: '種族', need: 2,
      condLabel: '妖精 2体以上',
      effectLabel: '全員の魔防+14% / 状態異常耐性+18%',
      count: (m) => m.filter((c) => c.race === 'fairy').length,
      bonus: { mdefPct: 0.14, statusResFlat: 0.18 },
    },
    {
      id: 'syn_machine2', name: '歯車連動', group: '種族', need: 2,
      condLabel: '機械 2体以上',
      effectLabel: '全員の防御+16% / 開幕に味方障壁12%',
      count: (m) => m.filter((c) => c.race === 'machine').length,
      bonus: { defPct: 0.16, startBarrier: 0.12 },
    },
    {
      id: 'syn_mythic', name: '竜神魔の威', group: '種族', need: 2,
      condLabel: '竜・神・魔物から2体以上',
      effectLabel: '全員の攻撃・魔攻+12% / BREAK中の与ダメ+16%',
      count: (m) => m.filter((c) => c.race === 'dragon' || c.race === 'god' || c.race === 'monster').length,
      bonus: { atkPct: 0.12, matkPct: 0.12, bonusVsBroken: 0.16 },
    },
    {
      id: 'syn_quad_race', name: '多種族連合', group: '種族', need: 4,
      condLabel: 'すべて異なる4種族で編成',
      effectLabel: '全員のHP+14% / 速度+8 / 異常耐性+12%',
      count: (m) => new Set(m.map((c) => c.race)).size,
      bonus: { hpPct: 0.14, spdFlat: 8, statusResFlat: 0.12 },
    },

    // Class synergies
    {
      id: 'syn_warrior2', name: '双剣の陣', group: 'クラス', need: 2,
      condLabel: 'ウォリアー 2体以上',
      effectLabel: '全員の攻撃+15% / 防御貫通+10%',
      count: (m) => m.filter((c) => c.cls === 'warrior').length,
      bonus: { atkPct: 0.15, defPen: 0.10 },
    },
    {
      id: 'syn_assassin2', name: '影風の連環', group: 'クラス', need: 2,
      condLabel: 'アサシン 2体以上',
      effectLabel: '全員の速度+14 / 会心率+12%',
      count: (m) => m.filter((c) => c.cls === 'assassin').length,
      bonus: { spdFlat: 14, crit: 12 },
    },
    {
      id: 'syn_wizard2', name: '魔導共鳴', group: 'クラス', need: 2,
      condLabel: 'ウィザード 2体以上',
      effectLabel: '全員の魔攻+16% / 技2・技3ダメ+10%',
      count: (m) => m.filter((c) => c.cls === 'wizard').length,
      bonus: { matkPct: 0.16, skillDmgPct: 0.10 },
    },

    // Special Bike Squad synergy
    {
      id: 'syn_bike2', name: '疾走編隊', group: '特殊', need: 2,
      condLabel: 'バイク騎乗キャラ 2体以上',
      effectLabel: '全員の速度+10 / 開幕行動順14%前倒し',
      count: (m) => m.filter((c) => c.isBike).length,
      bonus: { spdFlat: 10, startAdvance: 0.14 },
    },
    {
      id: 'syn_bike4', name: '超越車列', group: '特殊', need: 4,
      condLabel: 'バイク騎乗キャラ 4体',
      effectLabel: '全員の攻撃・魔攻+18% / 速度+14 / 毎WAVE開始CT-1',
      count: (m) => m.filter((c) => c.isBike).length,
      bonus: { atkPct: 0.18, matkPct: 0.18, spdFlat: 14, waveCtReduce: 1 },
    },
  ];

  function evaluateSynergies(partyCharIds) {
    const members = [];
    for (let i = 0; i < partyCharIds.length; i++) {
      const id = partyCharIds[i];
      if (id && IKAI.CHAR_MAP[id]) members.push(IKAI.CHAR_MAP[id]);
    }
    const active = [];
    const near = [];
    const total = {
      hpPct: 0, atkPct: 0, matkPct: 0, defPct: 0, mdefPct: 0,
      spdFlat: 0, crit: 0, critDmg: 0, dmgPct: 0, skillDmgPct: 0,
      healPct: 0, buildupPct: 0, statusResFlat: 0, defPen: 0,
      breakFlat: 0, bonusVsBroken: 0, startAdvance: 0,
      startBarrier: 0, waveHealPct: 0, waveCtReduce: 0, breakFollowup: false,
    };

    for (let i = 0; i < SYNERGIES.length; i++) {
      const s = SYNERGIES[i];
      const cur = s.count(members);
      if (cur >= s.need) {
        active.push({ def: s, cur });
        const b = s.bonus;
        const keys = Object.keys(b);
        for (let k = 0; k < keys.length; k++) {
          const key = keys[k];
          if (typeof b[key] === 'boolean') total[key] = total[key] || b[key];
          else total[key] += b[key];
        }
      } else if (cur === s.need - 1 && members.length > 0) {
        near.push({ def: s, cur });
      }
    }
    return { active, near, total };
  }

  IKAI.SYNERGIES = SYNERGIES;
  IKAI.evaluateSynergies = evaluateSynergies;
})();
