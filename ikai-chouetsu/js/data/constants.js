/* 異界超越 — Core domain constants (6 elements, 7 races [zero insects], 7 classes, 5 qualities, statuses, currencies) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var ELEMENTS = [
    { id: 'fire',    name: '炎', idx: 0, color: '#ef6347', ico: [0, 0] },
    { id: 'water',   name: '水', idx: 1, color: '#4fb3eb', ico: [1, 0] },
    { id: 'wind',    name: '風', idx: 2, color: '#54cf8a', ico: [2, 0] },
    { id: 'light',   name: '光', idx: 3, color: '#f2cf5c', ico: [3, 0] },
    { id: 'dark',    name: '闇', idx: 4, color: '#b676f2', ico: [4, 0] },
    { id: 'neutral', name: '無', idx: 5, color: '#aeb9cc', ico: [5, 0] }
  ];

  // Advantage chart: fire > wind > water > fire, light <-> dark (mutual bonus), neutral = 1.0
  function elemMult(atkEl, defEl) {
    if (atkEl === 'neutral' || defEl === 'neutral') return 1.0;
    if (atkEl === 'fire' && defEl === 'wind') return 1.35;
    if (atkEl === 'wind' && defEl === 'water') return 1.35;
    if (atkEl === 'water' && defEl === 'fire') return 1.35;
    if (atkEl === 'fire' && defEl === 'water') return 0.75;
    if (atkEl === 'water' && defEl === 'wind') return 0.75;
    if (atkEl === 'wind' && defEl === 'fire') return 0.75;
    if ((atkEl === 'light' && defEl === 'dark') || (atkEl === 'dark' && defEl === 'light')) return 1.30;
    return 1.0;
  }

  var RACES = [
    { id: 'human',   name: '人間', idx: 0, ico: [0, 1] },
    { id: 'dragon',  name: '竜',   idx: 1, ico: [1, 1] },
    { id: 'god',     name: '神',   idx: 2, ico: [2, 1] },
    { id: 'monster', name: '魔物', idx: 3, ico: [3, 1] },
    { id: 'fairy',   name: '妖精', idx: 4, ico: [4, 1] },
    { id: 'beast',   name: '獣',   idx: 5, ico: [5, 1] },
    { id: 'machine', name: '機械', idx: 6, ico: [6, 1] }
  ];

  var CLASSES = [
    { id: 'knight',   name: 'ナイト',     idx: 0, ico: [0, 2], role: '守護' },
    { id: 'warrior',  name: 'ウォリアー', idx: 1, ico: [1, 2], role: '物理' },
    { id: 'assassin', name: 'アサシン',   idx: 2, ico: [2, 2], role: '速攻' },
    { id: 'archer',   name: 'アーチャー', idx: 3, ico: [3, 2], role: '射撃' },
    { id: 'mechanic', name: 'メカニック', idx: 4, ico: [4, 2], role: '機巧' },
    { id: 'wizard',   name: 'ウィザード', idx: 5, ico: [5, 2], role: '魔法' },
    { id: 'priest',   name: 'プリースト', idx: 6, ico: [6, 2], role: '回復' }
  ];

  var EQUIP_SLOTS = [
    { id: 'weapon', name: '武器',   idx: 0, ico: [6, 0] },
    { id: 'armor',  name: '防具',   idx: 1, ico: [7, 0] },
    { id: 'acc1',   name: '装飾Ⅰ', idx: 2, ico: [8, 0] },
    { id: 'acc2',   name: '装飾Ⅱ', idx: 3, ico: [9, 0] }
  ];

  // 5 Drop-only Qualities — ZERO random options, every quality has an intentional fixed strength!
  var QUALITIES = [
    { id: 0, key: 'nami',   name: '並', mult: 0.92, color: '#9aa7bd', sell: 40,  trait: '軽量（速度補正）',     bonus: { spd: 5 } },
    { id: 1, key: 'ryo',    name: '良', mult: 0.98, color: '#64c98a', sell: 90,  trait: '堅牢（耐久補正）',     bonus: { hpPct: 0.08, defPct: 0.08, mdefPct: 0.08 } },
    { id: 2, key: 'yu',     name: '優', mult: 1.05, color: '#5caef0', sell: 180, trait: '剛強（火力補正）',     bonus: { atkPct: 0.09, magPct: 0.09 } },
    { id: 3, key: 'takumi', name: '匠', mult: 1.12, color: '#c382f5', sell: 360, trait: '技巧（会心・破砕）',   bonus: { crit: 0.06, brk: 1, hit: 0.12 } },
    { id: 4, key: 'kiwami', name: '極', mult: 1.25, color: '#ffd65c', sell: 800, trait: '至高（全性能高水準）', bonus: { hpPct: 0.08, atkPct: 0.08, magPct: 0.08, defPct: 0.06, mdefPct: 0.06, spd: 4, crit: 0.05, brk: 1 } }
  ];

  // Star geometric multiplier r = 1.24 (index 1..7)
  var STAR_MULT = [0, 1.00, 1.24, 1.54, 1.91, 2.37, 2.94, 3.64];

  // Breakthrough (突破) cost to ascend FROM stars -> stars+1 (NOTE: "超越" is reserved for future system!)
  var BREAKTHROUGH_COST = {
    1: { shards: 10, gold: 400,  core: 0 },
    2: { shards: 20, gold: 1000, core: 0 },
    3: { shards: 35, gold: 2200, core: 0 },
    4: { shards: 50, gold: 4500, core: 0 },
    5: { shards: 75, gold: 8500, core: 2 },
    6: { shards: 110, gold: 15000, core: 5 }
  };

  var CURRENCIES = [
    { id: 'gold',    name: '金貨',       short: '金貨', ico: [6, 3], color: '#ffd866' },
    { id: 'core',    name: '星核',       short: '星核', ico: [8, 3], color: '#ffe89e' },
    { id: 'tower',   name: '塔の証',     short: '塔証', ico: [0, 3], color: '#78d2f5' },
    { id: 'arena',   name: '闘技の勲章', short: '闘勲', ico: [1, 3], color: '#f59a5c' },
    { id: 'raid',    name: '討伐の印',   short: '討印', ico: [2, 3], color: '#ff6e5e' },
    { id: 'assault', name: '戦功章',     short: '戦功', ico: [3, 3], color: '#e6b8ff' },
    { id: 'event',   name: '祝祭の札',   short: '祭札', ico: [4, 3], color: '#ffadc9' },
    { id: 'medal',   name: '異界メダル', short: '異界', ico: [5, 3], color: '#7ef5be' }
  ];

  var STATUSES = {
    // Hard CC (subject to boss DR 100 -> 50 -> 25 -> 0%, resets after 2 boss turns)
    stun:    { name: '気絶', short: '気', kind: 'cc', hard: true,  color: '#ffd94d', ico: [0, 4], desc: '行動不能になる。' },
    freeze:  { name: '凍結', short: '凍', kind: 'cc', hard: true,  color: '#7be8ff', ico: [1, 4], desc: '行動不能・被物理が少し増加。' },
    sleep:   { name: '睡眠', short: '眠', kind: 'cc', hard: true,  color: '#b89eff', ico: [2, 4], desc: '行動不能。被弾すると目覚める。' },
    bind:    { name: '拘束', short: '拘', kind: 'cc', hard: false, color: '#aeb9cc', ico: [3, 4], desc: '速度が大きく低下し行動遅延。' },
    silence: { name: '沈黙', short: '黙', kind: 'cc', hard: false, color: '#c48aff', ico: [5, 4], desc: '技Ⅱ・技Ⅲが使えず技Ⅰのみになる。' },
    blind:   { name: '暗闇', short: '暗', kind: 'debuff', hard: false, color: '#7a7599', ico: [5, 4], desc: '攻撃の一部がかすり弱体化する。' },
    // DoT
    burn:    { name: '火傷', short: '傷', kind: 'dot', color: '#ff7043', ico: [6, 4], desc: '行動時に炎の継続ダメージ。' },
    frost:   { name: '凍傷', short: '冷', kind: 'dot', color: '#5cc8ff', ico: [7, 4], desc: '行動時に水の継続ダメージと速度低下。' },
    bleed:   { name: '裂傷', short: '裂', kind: 'dot', color: '#e84a5f', ico: [8, 4], desc: '行動時に最大HP比例の継続ダメージ。' },
    poison:  { name: '呪毒', short: '毒', kind: 'dot', color: '#a855f7', ico: [9, 4], desc: '行動時に闇の継続ダメージと回復低下。' },
    // Debuffs
    vuln:    { name: '脆弱', short: '脆', kind: 'debuff', color: '#f59e42', ico: [10, 4], desc: '受けるダメージが22%増加。' },
    weaken:  { name: '衰弱', short: '衰', kind: 'debuff', color: '#d97777', ico: [10, 4], desc: '与えるダメージが20%低下。' },
    mbreak:  { name: '魔蝕', short: '蝕', kind: 'debuff', color: '#bd6eff', ico: [10, 4], desc: '魔法防御が28%低下。' },
    dbreak:  { name: '破甲', short: '破', kind: 'debuff', color: '#e6914c', ico: [10, 4], desc: '物理防御が28%低下。' },
    // Buffs
    taunt:   { name: '挑発', short: '挑', kind: 'buff', color: '#ff8a5c', ico: [4, 4], desc: '敵の単体攻撃を引きつける。' },
    shield:  { name: '障壁', short: '壁', kind: 'buff', color: '#64d2ff', ico: [11, 4], desc: '一定量のダメージを肩代わりする。' },
    regen:   { name: '再生', short: '生', kind: 'buff', color: '#63e69e', ico: [11, 4], desc: '行動時にHPを回復する。' },
    atkUp:   { name: '剛力', short: '力', kind: 'buff', color: '#ff9466', ico: [11, 4], desc: '物理攻撃が25%上昇。' },
    magUp:   { name: '魔昂', short: '魔', kind: 'buff', color: '#9c94ff', ico: [11, 4], desc: '魔法攻撃が25%上昇。' },
    defUp:   { name: '鉄壁', short: '鉄', kind: 'buff', color: '#92b4e6', ico: [11, 4], desc: '物理・魔法防御が28%上昇。' },
    spdUp:   { name: '疾風', short: '速', kind: 'buff', color: '#6ef2a8', ico: [11, 4], desc: '速度が22%上昇。' },
    critUp:  { name: '必殺', short: '会', kind: 'buff', color: '#ffe066', ico: [11, 4], desc: '会心率+18%・会心倍率+20%。' },
    evade:   { name: '見切', short: '避', kind: 'buff', color: '#85f0d8', ico: [11, 4], desc: '攻撃を確率でかわす。' },
    resUp:   { name: '浄護', short: '護', kind: 'buff', color: '#b5f5ff', ico: [11, 4], desc: '状態異常耐性が40%上昇。' },
    counter: { name: '反撃', short: '反', kind: 'buff', color: '#f5c26b', ico: [4, 4], desc: '被弾時に技Ⅰで応戦する。' },
    guts:    { name: '不屈', short: '屈', kind: 'buff', color: '#fff08a', ico: [11, 4], desc: '致命打を一度だけHP1で耐える。' }
  };

  function indexBy(arr) {
    var m = Object.create(null);
    for (var i = 0; i < arr.length; i++) m[arr[i].id] = arr[i];
    return m;
  }

  IKAI.CONST = Object.freeze({
    ELEMENTS: ELEMENTS,
    EL_MAP: indexBy(ELEMENTS),
    RACES: RACES,
    RACE_MAP: indexBy(RACES),
    CLASSES: CLASSES,
    CLASS_MAP: indexBy(CLASSES),
    EQUIP_SLOTS: EQUIP_SLOTS,
    SLOT_MAP: indexBy(EQUIP_SLOTS),
    QUALITIES: QUALITIES,
    STAR_MULT: STAR_MULT,
    BREAKTHROUGH_COST: BREAKTHROUGH_COST,
    CURRENCIES: CURRENCIES,
    CUR_MAP: indexBy(CURRENCIES),
    STATUSES: STATUSES,
    elemMult: elemMult
  });
})(window);
