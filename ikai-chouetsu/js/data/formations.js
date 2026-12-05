/* 異界超越 — 6 Tactical Formations (4 slots, front/back row, hate weights & position bonuses) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var LIST = [
    {
      id: 'balanced', name: '均衡二列陣', short: '均衡',
      desc: '前衛2・後衛2の王道陣形。攻守の釣り合いが良くあらゆる戦場に対応できる。',
      slots: [
        { pos: 'front', label: '前衛・上', hate: 34, stat: { hpPct: 0.08, defPct: 0.10 }, desc: 'HP+8% 物防+10%' },
        { pos: 'front', label: '前衛・下', hate: 30, stat: { atkPct: 0.08, defPct: 0.06 }, desc: '物攻+8% 物防+6%' },
        { pos: 'back',  label: '後衛・上', hate: 18, stat: { magPct: 0.10, crit: 0.04 },   desc: '魔攻+10% 会心+4%' },
        { pos: 'back',  label: '後衛・下', hate: 18, stat: { mdefPct: 0.10, healPct: 0.10 }, desc: '魔防+10% 回復+10%' }
      ]
    },
    {
      id: 'aegis', name: '鉄壁一柱陣', short: '鉄壁',
      desc: '先頭の盾役へ敵の視線を集中させ、後方の3人が安全に火力と癒やしを注ぐ。',
      slots: [
        { pos: 'front', label: '主盾',     hate: 58, stat: { hpPct: 0.16, defPct: 0.18, mdefPct: 0.14 }, desc: 'HP+16% 両防UP' },
        { pos: 'back',  label: '後衛・左', hate: 14, stat: { atkPct: 0.10, magPct: 0.06 }, desc: '物攻+10% 魔攻+6%' },
        { pos: 'back',  label: '後衛・中', hate: 14, stat: { magPct: 0.12, statusHit: 0.08 }, desc: '魔攻+12% 異常+8%' },
        { pos: 'back',  label: '後衛・右', hate: 14, stat: { healPct: 0.14, mdefPct: 0.10 }, desc: '回復+14% 魔防+10%' }
      ]
    },
    {
      id: 'gale', name: '疾風鶴翼陣', short: '疾風',
      desc: '全体の速度と先制力を引き上げる速攻陣形。手数とBREAK削りに優れる。',
      slots: [
        { pos: 'front', label: '先鋒',     hate: 32, stat: { spd: 9, brk: 1 }, desc: '速度+9 破砕+1' },
        { pos: 'front', label: '右翼',     hate: 28, stat: { spd: 11, crit: 0.07 }, desc: '速度+11 会心+7%' },
        { pos: 'back',  label: '左翼',     hate: 20, stat: { spd: 10, atkPct: 0.07, magPct: 0.07 }, desc: '速度+10 両攻+7%' },
        { pos: 'back',  label: '殿軍',     hate: 20, stat: { spd: 8, statusHit: 0.10 }, desc: '速度+8 異常+10%' }
      ]
    },
    {
      id: 'arcane', name: '星環魔導陣', short: '魔導',
      desc: '魔力の共鳴を高め、魔法攻撃と異常命中を大きく引き上げる布陣。',
      slots: [
        { pos: 'front', label: '護衛',     hate: 44, stat: { hpPct: 0.12, mdefPct: 0.16, defPct: 0.10 }, desc: 'HP+12% 魔防+16%' },
        { pos: 'back',  label: '魔核・上', hate: 19, stat: { magPct: 0.16, crit: 0.05 }, desc: '魔攻+16% 会心+5%' },
        { pos: 'back',  label: '魔核・中', hate: 19, stat: { magPct: 0.14, statusHit: 0.12 }, desc: '魔攻+14% 異常+12%' },
        { pos: 'back',  label: '魔核・下', hate: 18, stat: { healPct: 0.14, magPct: 0.08 }, desc: '回復+14% 魔攻+8%' }
      ]
    },
    {
      id: 'vanguard', name: '背水三槍陣', short: '突撃',
      desc: '前衛3人が一斉に踏み込む物理火力特化陣形。守りを薄めて短期決戦を狙う。',
      slots: [
        { pos: 'front', label: '突槍・上', hate: 30, stat: { atkPct: 0.16, crit: 0.06 }, desc: '物攻+16% 会心+6%' },
        { pos: 'front', label: '突槍・中', hate: 30, stat: { atkPct: 0.15, critDmg: 0.15 }, desc: '物攻+15% 会心威+15%' },
        { pos: 'front', label: '突槍・下', hate: 26, stat: { atkPct: 0.12, brk: 1 }, desc: '物攻+12% 破砕+1' },
        { pos: 'back',  label: '援護',     hate: 14, stat: { spd: 7, healPct: 0.12 }, desc: '速度+7 回復+12%' }
      ]
    },
    {
      id: 'gear', name: '機巧封縛陣', short: '機巧',
      desc: '状態異常命中・耐性とBREAK削りに特化した堅実な制御陣形。',
      slots: [
        { pos: 'front', label: '制圧・上', hate: 36, stat: { defPct: 0.12, brk: 1, statusRes: 0.12 }, desc: '物防+12% 破砕+1' },
        { pos: 'front', label: '制圧・下', hate: 28, stat: { statusHit: 0.16, brk: 1 }, desc: '異常+16% 破砕+1' },
        { pos: 'back',  label: '調律・上', hate: 18, stat: { statusHit: 0.14, spd: 6 }, desc: '異常+14% 速度+6' },
        { pos: 'back',  label: '調律・下', hate: 18, stat: { statusRes: 0.18, healPct: 0.10 }, desc: '耐性+18% 回復+10%' }
      ]
    }
  ];

  var MAP = Object.create(null);
  for (var i = 0; i < LIST.length; i++) MAP[LIST[i].id] = LIST[i];

  IKAI.DATA_FORMATIONS = Object.freeze({ LIST: LIST, MAP: MAP });
})(window);
