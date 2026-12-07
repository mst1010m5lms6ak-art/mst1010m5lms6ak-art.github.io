/* ============================================================================
   data_enemies.js — 6 Attribute Slimes (2 skills each) + BOSS でかスライム (3 skills)
   - Every enemy has attr, race, cls, yomi, tier ('normal' | 'boss') for strict sorting
   - Distinct traits & skill patterns across the 6 slimes enable implicit tactical counters
   - Boss "でかスライム" appears ALONE on WAVE 4/4 of every stage 10, scaling by area
   - codexBio is ONLY displayed inside the Codex screen!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const ENEMIES = [
    // ---------- 6 ATTRIBUTE SLIMES (tier: 'normal', 2 skills each, 32x32 x 6F) ----------
    {
      id: 'slime_fire',
      name: '炎スライム',
      yomi: 'ほのおすらいむ',
      tier: 'normal',
      attr: 'fire',
      race: 'monster',
      cls: 'warrior',
      sprite: 'slime_fire',
      frameW: 32, frameH: 32, frames: 6,
      base: { hp: 340, atk: 168, matk: 148, def: 44, mdef: 40, spd: 98, tough: 5 },
      res: { fire: 0.35, water: -0.20, wind: 0.15, light: 0, dark: 0, none: 0 },
      statusRes: { burn: 0.65, freeze: -0.15 },
      trait: 'hitShield', // Starts with 2-hit heat shell reducing damage by 40% until peeled!
      traitLabel: '熱膜（開幕2回まで被ダメージ軽減）',
      skills: [
        {
          tier: 1, name: '熱体当たり', dmgType: 'phys', target: 'single', mult: 1.00, hits: 1, ct: 0,
          buildup: { burn: 28 },
          multLabel: '物理 100%',
          desc: '熱い体を弾ませて単体に体当たりし、炎上を28蓄積する。',
        },
        {
          tier: 2, name: '火の粉弾き', dmgType: 'mag', target: 'area', areaCount: 2, mult: 1.25, hits: 1, ct: 3,
          buildup: { burn: 48 }, refreshHitShield: 2,
          multLabel: '範囲 魔法 125% ＋ 熱膜(2回)',
          desc: '火の粉を周囲へ弾き飛ばし、自身の熱膜を張り直す。',
        },
      ],
      codexBio: '高い熱を内包した朱色のスライム。普段は丸く縮こまって温もりを保っているが、敵が近づくと表面が張り詰めて硬い熱膜をつくる。連続で衝撃を与え続けると膜がほどけ、柔らかな中身が露わになる。',
    },
    {
      id: 'slime_water',
      name: '水スライム',
      yomi: 'みずすらいむ',
      tier: 'normal',
      attr: 'water',
      race: 'monster',
      cls: 'knight',
      sprite: 'slime_water',
      frameW: 32, frameH: 32, frames: 6,
      base: { hp: 390, atk: 152, matk: 158, def: 82, mdef: 34, spd: 90, tough: 6 },
      res: { fire: 0.15, water: 0.35, wind: -0.20, light: 0, dark: 0, none: 0 },
      statusRes: { freeze: 0.55, burn: 0.25 },
      trait: 'thickFilm',
      traitLabel: '高粘性（物理防御が高く魔法に脆い）',
      skills: [
        {
          tier: 1, name: '水圧ぶつけ', dmgType: 'phys', target: 'single', mult: 0.95, hits: 1, ct: 0,
          buildup: { freeze: 24 },
          multLabel: '物理 95%',
          desc: '重みのある水塊で単体を押し潰し、凍結を24蓄積する。',
        },
        {
          tier: 2, name: '冷膜の守り', dmgType: 'mag', target: 'single', mult: 1.20, hits: 1, ct: 3,
          selfBuff: { id: 'defUp', turns: 2 },
          multLabel: '魔法 120% ＋ 自身防御上昇',
          desc: '冷たい飛沫を浴びせながら表面を固め、防御上昇(2行動)を得る。',
        },
      ],
      codexBio: '澄んだ青を湛えた最も瑞々しいスライム。表面張力が並外れて強く、剣や矢の衝撃をぬるりと受け流す。一方で魔力や熱の波はそのまま内側へ通してしまう性質がある。',
    },
    {
      id: 'slime_wind',
      name: '風スライム',
      yomi: 'かぜすらいむ',
      tier: 'normal',
      attr: 'wind',
      race: 'monster',
      cls: 'archer',
      sprite: 'slime_wind',
      frameW: 32, frameH: 32, frames: 6,
      base: { hp: 315, atk: 164, matk: 158, def: 40, mdef: 42, spd: 120, tough: 5 },
      res: { fire: -0.20, water: 0.15, wind: 0.35, light: 0, dark: 0, none: 0 },
      statusRes: { paralyze: 0.45, stun: -0.15 },
      trait: 'windCharge',
      traitLabel: '蓄風（強攻撃の前に大きく膨らんで構える）',
      skills: [
        {
          tier: 1, name: 'つむじ跳ね', dmgType: 'phys', target: 'single', mult: 0.98, hits: 1, ct: 0,
          buildup: { bleed: 26 },
          multLabel: '物理 98%',
          desc: '鋭い風を纏って飛びかかり、裂傷を26蓄積する。',
        },
        {
          tier: 2, name: '突風はじき', dmgType: 'mag', target: 'all', mult: 1.18, hits: 1, ct: 3,
          requiresCharge: true, debuff: { id: 'spdDown', turns: 1 },
          multLabel: '全体 魔法 118%（要チャージ）',
          desc: '1手ためた空気を一気に放出し、味方全体へダメージと速度低下を与える。スタン・凍結・BREAKで中断可能。',
        },
      ],
      codexBio: '内側に軽い気流を閉じ込めた翠色のスライム。飛び跳ねるたび柔らかな草いきれが漂う。体を大きく膨らませて空気を溜め始めたら要注意だが、その瞬間に強い衝撃を受けるとあっけなく萎んでしまう。',
    },
    {
      id: 'slime_light',
      name: '光スライム',
      yomi: 'ひかりすらいむ',
      tier: 'normal',
      attr: 'light',
      race: 'monster',
      cls: 'priest',
      sprite: 'slime_light',
      frameW: 32, frameH: 32, frames: 6,
      base: { hp: 355, atk: 140, matk: 162, def: 48, mdef: 64, spd: 104, tough: 5 },
      res: { fire: 0, water: 0, wind: 0, light: 0.35, dark: -0.20, none: 0 },
      statusRes: { blind: 0.5, silence: -0.15 },
      trait: 'selfMend',
      traitLabel: '微光再生（自身と仲間を癒やし強化する）',
      skills: [
        {
          tier: 1, name: '光粒とばし', dmgType: 'mag', target: 'single', mult: 1.00, hits: 1, ct: 0,
          buildup: { blind: 26 },
          multLabel: '魔法 100%',
          desc: '眩しい粒を飛ばして単体を攻撃し、暗闇を26蓄積する。',
        },
        {
          tier: 2, name: '陽だまりの揺らぎ', dmgType: 'heal', target: 'allyAll', mult: 0.90, hits: 1, ct: 3,
          allyBuff: { id: 'atkUp', turns: 2 },
          multLabel: '敵全体 治癒 90% ＋ 攻撃上昇',
          desc: '柔らかな光を広げて仲間スライムを回復し、攻撃上昇(2行動)を付与する。',
        },
      ],
      codexBio: '淡い黄金に透き通るスライム。日差しの強い場所では陽炎に紛れて見失いやすい。傷ついた仲間へ寄り添って光を分け与える習性を持ち、放っておくと群れ全体がいつまでも衰えない。',
    },
    {
      id: 'slime_dark',
      name: '闇スライム',
      yomi: 'やみすらいむ',
      tier: 'normal',
      attr: 'dark',
      race: 'monster',
      cls: 'assassin',
      sprite: 'slime_dark',
      frameW: 32, frameH: 32, frames: 6,
      base: { hp: 330, atk: 156, matk: 178, def: 42, mdef: 48, spd: 116, tough: 5 },
      res: { fire: 0, water: 0, wind: 0, light: -0.20, dark: 0.35, none: 0 },
      statusRes: { poison: 0.6, blind: 0.3 },
      trait: 'miasmaTouch',
      traitLabel: '夜露（状態異常を織り交ぜて攻める）',
      skills: [
        {
          tier: 1, name: '影したたり', dmgType: 'mag', target: 'single', mult: 1.02, hits: 1, ct: 0,
          buildup: { poison: 34 },
          multLabel: '魔法 102%',
          desc: '濃密な紫の雫を叩きつけ、浸食を34蓄積する。',
        },
        {
          tier: 2, name: '宵霧つつみ', dmgType: 'mag', target: 'area', areaCount: 2, mult: 1.18, hits: 1, ct: 3,
          buildup: { poison: 42, blind: 38, silence: 34 },
          multLabel: '範囲 魔法 118% ＋ 複合異常蓄積',
          desc: '暗い霧を広げて2体に浸食・暗闇・沈黙を蓄積する。',
        },
      ],
      codexBio: '夜の湿り気を吸って育つ深紫のスライム。物陰に潜むと輪郭が溶け込み、金色の瞳だけが静かに浮かび上がる。触れた箇所からじわじわと体力を奪う粘液を纏うため、長居は禁物である。',
    },
    {
      id: 'slime_none',
      name: '無スライム',
      yomi: 'むすらいむ',
      tier: 'normal',
      attr: 'none',
      race: 'monster',
      cls: 'mechanic',
      sprite: 'slime_none',
      frameW: 32, frameH: 32, frames: 6,
      base: { hp: 380, atk: 172, matk: 150, def: 58, mdef: 58, spd: 100, tough: 6 },
      res: { fire: 0.05, water: 0.05, wind: 0.05, light: 0.05, dark: 0.05, none: 0.25 },
      statusRes: { poison: 0.3, bleed: 0.3 },
      trait: 'elasticCounter',
      traitLabel: '弾性反発（3回被弾ごとに軽い跳ね返し）',
      skills: [
        {
          tier: 1, name: '銀球ぶつけ', dmgType: 'phys', target: 'single', mult: 1.05, hits: 1, ct: 0,
          multLabel: '物理 105%',
          desc: '密度の高い体で真正面から跳ね当てる。',
        },
        {
          tier: 2, name: '弾性うねり', dmgType: 'phys', target: 'area', areaCount: 2, mult: 1.32, hits: 1, ct: 3,
          debuff: { id: 'defDown', turns: 2 },
          multLabel: '範囲 物理 132% ＋ 防御低下',
          desc: '強く波打つ体躯で2体を薙ぎ、防御低下(2行動)を与える。',
        },
      ],
      codexBio: 'どの属性にも染まらない淡銀のスライム。透き通った体躯は驚くほど弾力に富み、小刻みに何度も叩くとその勢いを溜め込んで弾き返してくる。重く少ない一撃で押し切るのが定石とされる。',
    },

    // ---------- BOSS: でかスライム (Single unified form, scales per area, 3 skills, 80x80 x 6F) ----------
    {
      id: 'boss_slime',
      name: 'でかスライム',
      yomi: 'でかすらいむ',
      tier: 'boss',
      attr: 'none',
      race: 'monster',
      cls: 'knight',
      sprite: 'boss_slime',
      frameW: 80, frameH: 80, frames: 6,
      base: { hp: 1850, atk: 275, matk: 258, def: 66, mdef: 64, spd: 105, tough: 14 },
      res: { fire: 0, water: 0, wind: 0, light: 0, dark: 0, none: 0.10 },
      statusRes: { stun: 0.15, freeze: 0.15, paralyze: 0.15, silence: 0.15, blind: 0.15, burn: 0.1, poison: 0.1, bleed: 0.1 },
      trait: 'giantBody',
      traitLabel: '巨体（単独出現・大技構え・HP半減で高密度化）',
      skills: [
        {
          tier: 1, name: '巨体圧し', dmgType: 'phys', target: 'single', mult: 1.15, hits: 1, ct: 0,
          buildup: { stun: 25 },
          multLabel: '物理 115%',
          desc: '圧倒的な質量で味方単体を押し潰し、スタンを25蓄積する。',
        },
        {
          tier: 2, name: '大波うねり', dmgType: 'mag', target: 'area', areaCount: 2, mult: 1.42, hits: 1, ct: 2,
          debuff: { id: 'defDown', turns: 2 }, selfBuff: { id: 'atkUp', turns: 2 },
          multLabel: '範囲 魔法 142% ＋ 防御低下 ＋ 自身攻上昇',
          desc: '巨体を揺らして激しい飛沫を浴びせ、防御低下と自身の攻撃上昇を得る。',
        },
        {
          tier: 3, name: '巨塊大跳躍', dmgType: 'phys', target: 'all', mult: 1.92, hits: 1, ct: 4,
          requiresCharge: true, buildup: { stun: 35 },
          multLabel: '全体 物理 192%（要チャージ）',
          desc: '1手かけて巨体を沈み込ませた後、全体へ轟く大跳躍を叩き込む。スタン・凍結・BREAKで構えを中断できる。',
        },
      ],
      codexBio: '各異界の最奥にただ一体で鎮座する、途方もなく大きな深碧のスライム。王冠も鎧も纏わぬ純粋な塊でありながら、その透明な体積と静かな金色の双眸だけで対峙する者を圧倒する。奥の異界へ進むほど密度と重みを増していく。',
    },
  ];

  const ENEMY_MAP = Object.create(null);
  for (let i = 0; i < ENEMIES.length; i++) ENEMY_MAP[ENEMIES[i].id] = ENEMIES[i];

  IKAI.ENEMIES = ENEMIES;
  IKAI.ENEMY_MAP = ENEMY_MAP;
})();
