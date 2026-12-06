/* 異界超越 — Core domain constants (6 elements, 7 races [zero insects], 7 classes, 5 qualities, 27 statuses, currencies incl. 8 event tokens) */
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

  // Inherent class aggro weight (replaces deprecated formation slot hate)
  var CLASSES = [
    { id: 'knight',   name: 'ナイト',     idx: 0, ico: [0, 2], role: '守護', hate: 56 },
    { id: 'warrior',  name: 'ウォリアー', idx: 1, ico: [1, 2], role: '物理', hate: 38 },
    { id: 'mechanic', name: 'メカニック', idx: 4, ico: [4, 2], role: '機巧', hate: 32 },
    { id: 'assassin', name: 'アサシン',   idx: 2, ico: [2, 2], role: '速攻', hate: 24 },
    { id: 'archer',   name: 'アーチャー', idx: 3, ico: [3, 2], role: '射撃', hate: 22 },
    { id: 'wizard',   name: 'ウィザード', idx: 5, ico: [5, 2], role: '魔法', hate: 20 },
    { id: 'priest',   name: 'プリースト', idx: 6, ico: [6, 2], role: '回復', hate: 18 }
  ];
  CLASSES.sort(function (a, b) { return a.idx - b.idx; });

  var EQUIP_SLOTS = [
    { id: 'weapon', name: '武器',   idx: 0, ico: [6, 0] },
    { id: 'armor',  name: '防具',   idx: 1, ico: [7, 0] },
    { id: 'acc1',   name: '装飾Ⅰ', idx: 2, ico: [8, 0] },
    { id: 'acc2',   name: '装飾Ⅱ', idx: 3, ico: [9, 0] }
  ];

  var GENDERS = [
    { id: 'm', name: '男', color: '#78c4ff' },
    { id: 'f', name: '女', color: '#ffa2c8' },
    { id: 'u', name: '不明', color: '#b8c4d9' }
  ];

  // Skin definitions (future-proof expandable map by heroId)
  var SKINS = {
    baldo: [
      { id: 'default', name: '通常装束', tag: '標準', unlockedByDefault: true },
      { id: 'baldo_spring', name: '春装バルド', tag: '桜花', unlockedByDefault: true, desc: '桜花マントと白金の春祭鎧を纏った装束' }
    ]
  };

  // 5 Drop-only Qualities — 並〜匠 are stepping stones (NO trait bonus, NO breakthrough!);
  // ONLY 極 (id:4) supports breakthrough & grants huge pinnacle bonuses!
  var QUALITIES = [
    { id: 0, key: 'nami',   name: '並', mult: 0.90, color: '#9aa7bd', sell: 40,  shard: 1, canBreak: false, trait: '標準品質（基礎倍率のみ・突破不可）', bonus: null },
    { id: 1, key: 'ryo',    name: '良', mult: 0.98, color: '#64c98a', sell: 90,  shard: 2, canBreak: false, trait: '良品（基礎倍率のみ・突破不可）', bonus: null },
    { id: 2, key: 'yu',     name: '優', mult: 1.06, color: '#5caef0', sell: 180, shard: 3, canBreak: false, trait: '優品（基礎倍率のみ・突破不可）', bonus: null },
    { id: 3, key: 'takumi', name: '匠', mult: 1.15, color: '#c382f5', sell: 360, shard: 5, canBreak: false, trait: '匠品（基礎倍率のみ・突破不可）', bonus: null },
    { id: 4, key: 'kiwami', name: '極', mult: 1.38, color: '#ffd65c', sell: 900, shard: 10, canBreak: true, trait: '至高（極専用突破・全性能大幅強化）', bonus: { hpPct: 0.18, atkPct: 0.18, magPct: 0.18, defPct: 0.15, mdefPct: 0.15, spd: 8, crit: 0.10, brk: 2, hit: 0.18 } }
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

  // Equipment Breakthrough (装備突破) cost using同名装備の欠片 (obtained by selling equipment; synthesis abolished!)
  var EQUIP_BREAKTHROUGH_COST = {
    1: { shards: 2,  gold: 300 },
    2: { shards: 4,  gold: 800 },
    3: { shards: 7,  gold: 1800 },
    4: { shards: 12, gold: 3500 },
    5: { shards: 18, gold: 6500 },
    6: { shards: 25, gold: 12000 }
  };

  var EVENT_CURRENCY_IDS = [
    'ev_sakura', 'ev_summer', 'ev_autumn', 'ev_winter',
    'ev_school', 'ev_martial', 'ev_onsen', 'ev_thief'
  ];

  var CURRENCIES = [
    { id: 'gold',       name: '金貨',         short: '金貨', ico: [6, 3], color: '#ffd866', sheet: 'ui' },
    { id: 'core',       name: '星核',         short: '星核', ico: [8, 3], color: '#ffe89e', sheet: 'ui' },
    { id: 'tower',      name: '塔の証',       short: '塔証', ico: [0, 3], color: '#78d2f5', sheet: 'ui' },
    { id: 'arena',      name: '闘技の勲章',   short: '闘勲', ico: [1, 3], color: '#f59a5c', sheet: 'ui' },
    { id: 'raid',       name: '討伐の印',     short: '討印', ico: [2, 3], color: '#ff6e5e', sheet: 'ui' },
    { id: 'assault',    name: '戦功章',       short: '戦功', ico: [3, 3], color: '#e6b8ff', sheet: 'ui' },
    { id: 'medal',      name: '異界メダル',   short: '異界', ico: [5, 3], color: '#7ef5be', sheet: 'ui' },
    // 8 event-specific materials (assets/ui/event_tokens.png 128x16 = 8x1)
    { id: 'ev_sakura',  name: '桜花の栞',     short: '桜栞', ico: [0, 0], color: '#ffa8c8', sheet: 'token', evId: 'ev_spring' },
    { id: 'ev_summer',  name: '潮騒の貝貨',   short: '貝貨', ico: [1, 0], color: '#7ee8ff', sheet: 'token', evId: 'ev_summer' },
    { id: 'ev_autumn',  name: '秋灯の琥珀',   short: '琥珀', ico: [2, 0], color: '#f7ad3e', sheet: 'token', evId: 'ev_autumn' },
    { id: 'ev_winter',  name: '聖夜の銀鈴',   short: '銀鈴', ico: [3, 0], color: '#d9e6f7', sheet: 'token', evId: 'ev_winter' },
    { id: 'ev_school',  name: '学園の徽章',   short: '徽章', ico: [4, 0], color: '#ffdf59', sheet: 'token', evId: 'ev_school' },
    { id: 'ev_martial', name: '蒼天の武牌',   short: '武牌', ico: [5, 0], color: '#78bdff', sheet: 'token', evId: 'ev_martial' },
    { id: 'ev_onsen',   name: '湯煙の木札',   short: '木札', ico: [6, 0], color: '#e0b77e', sheet: 'token', evId: 'ev_onsen' },
    { id: 'ev_thief',   name: '怪盗の予告状', short: '予告', ico: [7, 0], color: '#c882ff', sheet: 'token', evId: 'ev_thief' }
  ];

  // All 26 statuses + BREAK entry — each maps to a unique text-free 16x16 icon in status_icons.png (144x48 = 9x3)
  var STATUSES = {
    // Hard CC (subject to BOSS DR 100 -> 50 -> 25 -> 0%, recovers after 2 BOSS turns)
    stun:    { id: 'stun',    name: '気絶', kind: 'cc',     hard: true,  color: '#ffd94d', sico: [0, 0], desc: '行動不能になる。', note: 'BOSSへ連続付与すると耐性が段階上昇（100%→50%→25%→無効）。無効中も盾を2削り行動を少し遅らせる。浄化で解除可能。' },
    freeze:  { id: 'freeze',  name: '凍結', kind: 'cc',     hard: true,  color: '#7be8ff', sico: [1, 0], desc: '行動不能になり、受ける物理ダメージが少し増える。', note: 'BOSSの妨害耐性逓減の対象。無効中も盾削りと遅延が発生。浄化で解除可能。' },
    sleep:   { id: 'sleep',   name: '睡眠', kind: 'cc',     hard: true,  color: '#b89eff', sico: [2, 0], desc: '行動不能になる。攻撃を受けると目を覚ます。', note: 'BOSSの妨害耐性逓減の対象。被弾すると解除されるため行動順との噛み合いが鍵。' },
    bind:    { id: 'bind',    name: '拘束', kind: 'cc',     hard: false, color: '#c8d6eb', sico: [3, 0], desc: '速度が大きく低下（-28%）し、次の行動が遅れる。', note: 'BOSSの妨害耐性逓減を受けない。浄化で解除可能。' },
    silence: { id: 'silence', name: '沈黙', kind: 'cc',     hard: false, color: '#c48aff', sico: [4, 0], desc: '技Ⅱ・技Ⅲを封じ、技Ⅰしか使えなくなる。', note: '強敵の大技を遅らせるのに有効。浄化で解除可能。' },
    // DoT
    burn:    { id: 'burn',    name: '火傷', kind: 'dot',    hard: false, color: '#ff7043', sico: [5, 0], desc: '行動開始時に炎の継続ダメージを受ける。', note: '防御を貫きやすく長期戦で強力。浄化で解除可能。' },
    frost:   { id: 'frost',   name: '凍傷', kind: 'dot',    hard: false, color: '#5cc8ff', sico: [6, 0], desc: '行動開始時に水の継続ダメージを受け、速度が低下（-14%）する。', note: 'ダメージと減速を同時に与える。浄化で解除可能。' },
    bleed:   { id: 'bleed',   name: '裂傷', kind: 'dot',    hard: false, color: '#e84a5f', sico: [7, 0], desc: '行動開始時に最大HPに応じた継続ダメージを受ける。', note: '耐久の高い強敵にも安定した効果（上限あり）。浄化で解除可能。' },
    poison:  { id: 'poison',  name: '呪毒', kind: 'dot',    hard: false, color: '#a855f7', sico: [8, 0], desc: '行動開始時に闇の継続ダメージを受け、受ける回復量が低下する。', note: '回復を使う相手への対抗策。浄化で解除可能。' },
    // Debuffs
    blind:   { id: 'blind',   name: '暗闇', kind: 'debuff', hard: false, color: '#9c92bf', sico: [0, 1], desc: '攻撃の一部がかすり、与えるダメージが大きく落ちる。', note: '被弾を抑えたい時に有効。浄化で解除可能。' },
    vuln:    { id: 'vuln',    name: '脆弱', kind: 'debuff', hard: false, color: '#f59e42', sico: [1, 1], desc: '受けるダメージが22%増加する。', note: '物理・魔法を問わず全体の火力を底上げ。浄化で解除可能。' },
    weaken:  { id: 'weaken',  name: '衰弱', kind: 'debuff', hard: false, color: '#e07272', sico: [2, 1], desc: '与えるダメージが20%低下する。', note: 'BOSSの強撃に合わせると生存率が大きく上がる。浄化で解除可能。' },
    mbreak:  { id: 'mbreak',  name: '魔蝕', kind: 'debuff', hard: false, color: '#bd6eff', sico: [3, 1], desc: '魔法防御が28%低下する。', note: '魔法主体の編成で絶大な効果。浄化で解除可能。' },
    dbreak:  { id: 'dbreak',  name: '破甲', kind: 'debuff', hard: false, color: '#e6914c', sico: [4, 1], desc: '物理防御が28%低下する。', note: '物理主体の編成で絶大な効果。浄化で解除可能。' },
    // Buffs
    taunt:   { id: 'taunt',   name: '挑発', kind: 'buff',   hard: false, color: '#ff8a5c', sico: [6, 1], desc: '敵の単体攻撃を自身へ引きつける。', note: '守護役が味方を守る要。強化解除で消えることがある。' },
    shield:  { id: 'shield',  name: '障壁', kind: 'buff',   hard: false, color: '#64d2ff', sico: [7, 1], desc: '一定量のダメージをHPの代わりに受け止める。', note: 'HPバー上端の水色帯で残量を確認できる。' },
    regen:   { id: 'regen',   name: '再生', kind: 'buff',   hard: false, color: '#63e69e', sico: [8, 1], desc: '行動開始時にHPを回復する。', note: '長期戦や連戦で継戦能力を高める。' },
    atkUp:   { id: 'atkUp',   name: '剛力', kind: 'buff',   hard: false, color: '#ff9466', sico: [0, 2], desc: '物理攻撃が25%上昇する。', note: '物理アタッカーの奥義前に重なると強力。' },
    magUp:   { id: 'magUp',   name: '魔昂', kind: 'buff',   hard: false, color: '#9c94ff', sico: [1, 2], desc: '魔法攻撃が25%上昇する。', note: '魔法攻撃や魔力参照の回復を高める。' },
    defUp:   { id: 'defUp',   name: '鉄壁', kind: 'buff',   hard: false, color: '#92b4e6', sico: [2, 2], desc: '物理防御・魔法防御が28%上昇する。', note: '味方全体の被弾を大きく軽減。' },
    spdUp:   { id: 'spdUp',   name: '疾風', kind: 'buff',   hard: false, color: '#6ef2a8', sico: [3, 2], desc: '速度が22%上昇し、手番の回転が速まる。', note: '手数とBREAK削り・待機回復のすべてが加速。' },
    critUp:  { id: 'critUp',  name: '必殺', kind: 'buff',   hard: false, color: '#ffe066', sico: [4, 2], desc: '会心率+18%・会心ダメージ+20%。', note: '連撃技や高倍率奥義と好相性。' },
    evade:   { id: 'evade',   name: '見切', kind: 'buff',   hard: false, color: '#85f0d8', sico: [5, 2], desc: '敵の攻撃を一定確率でひらりとかわす。', note: '単発の大技を無効化できる頼もしい守り。' },
    resUp:   { id: 'resUp',   name: '浄護', kind: 'buff',   hard: false, color: '#b5f5ff', sico: [6, 2], desc: '状態異常耐性が40%上昇する。', note: '妨害や継続ダメージを多用する強敵対策に有効。' },
    counter: { id: 'counter', name: '反撃', kind: 'buff',   hard: false, color: '#f5c26b', sico: [7, 2], desc: '攻撃を受けたあと、順番に技Ⅰで応戦する。', note: '挑発と組み合わせると手数と盾削りが倍増。' },
    guts:    { id: 'guts',    name: '不屈', kind: 'buff',   hard: false, color: '#fff08a', sico: [8, 2], desc: '戦闘不能になるダメージを一度だけHP1で耐える。', note: '発動すると消費される。強撃の保険として優秀。' }
  };

  var BREAK_STATUS = {
    id: 'break',
    name: 'BREAK',
    kind: 'break',
    hard: false,
    color: '#ffd942',
    sico: [5, 1],
    desc: '盾値が0になった無防備状態。行動が大きく遅れ、復帰まで受けるダメージが150%になる。',
    note: '初回発生時に行動値を大きく遅延。自身の手番が回ると盾値が全回復し復帰する。'
  };

  var STATUS_CODEX_LIST = [
    STATUSES.stun, STATUSES.freeze, STATUSES.sleep, STATUSES.bind, STATUSES.silence,
    STATUSES.burn, STATUSES.frost, STATUSES.bleed, STATUSES.poison,
    STATUSES.blind, STATUSES.vuln, STATUSES.weaken, STATUSES.mbreak, STATUSES.dbreak,
    BREAK_STATUS,
    STATUSES.taunt, STATUSES.shield, STATUSES.regen,
    STATUSES.atkUp, STATUSES.magUp, STATUSES.defUp, STATUSES.spdUp, STATUSES.critUp,
    STATUSES.evade, STATUSES.resUp, STATUSES.counter, STATUSES.guts
  ];

  var STATUS_KIND_LABEL = {
    cc: '行動妨害',
    dot: '継続被害',
    debuff: '弱体',
    break: '盾破砕',
    buff: '強化'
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
    GENDERS: GENDERS,
    GENDER_MAP: indexBy(GENDERS),
    SKINS: SKINS,
    EQUIP_SLOTS: EQUIP_SLOTS,
    SLOT_MAP: indexBy(EQUIP_SLOTS),
    QUALITIES: QUALITIES,
    STAR_MULT: STAR_MULT,
    BREAKTHROUGH_COST: BREAKTHROUGH_COST,
    EQUIP_BREAKTHROUGH_COST: EQUIP_BREAKTHROUGH_COST,
    EVENT_CURRENCY_IDS: EVENT_CURRENCY_IDS,
    CURRENCIES: CURRENCIES,
    CUR_MAP: indexBy(CURRENCIES),
    STATUSES: STATUSES,
    BREAK_STATUS: BREAK_STATUS,
    STATUS_CODEX_LIST: STATUS_CODEX_LIST,
    STATUS_KIND_LABEL: STATUS_KIND_LABEL,
    elemMult: elemMult
  });
})(window);
