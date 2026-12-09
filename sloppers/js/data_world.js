'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  // =========================================================================
  // 6 WORLD-MIXING AREAS (60 STAGES TOTAL: 1-1 .. 6-10)
  // Normal stage X-1..X-9: 3 WAVE | Boss stage X-10: 4 WAVE (WAVE 4 = solo でかスライム!)
  // =========================================================================
  const ALL_QUALITIES = Object.freeze(['N', 'R', 'SR', 'SSR', 'UR']);

  const AREAS = Object.freeze([
    {
      id: 1, name: '古道の草原', bgKey: 'bg_area1',
      themeColor: '#5c9452',
      bossId: 'boss_big_slime',
      pool: ['slime_none', 'slime_wind', 'slime_water', 'enemy_beast_wind', 'enemy_beast_none', 'enemy_fairy_wind', 'enemy_human_none'],
      setId: 'set_meadow',
      dropQualities: ALL_QUALITIES,
      bossQualities: ALL_QUALITIES
    },
    {
      id: 2, name: '旧高架の赤道', bgKey: 'bg_area2',
      themeColor: '#c95632',
      bossId: 'boss_crimson_dragon',
      pool: ['slime_fire', 'enemy_dragon_fire', 'enemy_dragon_none', 'enemy_beast_fire', 'enemy_human_fire', 'enemy_machine_fire', 'enemy_fairy_fire'],
      setId: 'set_highway',
      dropQualities: ALL_QUALITIES,
      bossQualities: ALL_QUALITIES
    },
    {
      id: 3, name: '霧の鳥居渓谷', bgKey: 'bg_area3',
      themeColor: '#3a8aa8',
      bossId: 'boss_mist_spirit',
      pool: ['slime_water', 'enemy_fairy_water', 'enemy_fairy_dark', 'enemy_god_water', 'enemy_beast_water', 'enemy_dragon_water', 'enemy_human_water'],
      setId: 'set_shrine',
      dropQualities: ALL_QUALITIES,
      bossQualities: ALL_QUALITIES
    },
    {
      id: 4, name: '夕映えの学舎', bgKey: 'bg_area4',
      themeColor: '#d49a3f',
      bossId: 'boss_masked_sage',
      pool: ['slime_dark', 'slime_light', 'enemy_human_dark', 'enemy_human_light', 'enemy_god_dark', 'enemy_beast_dark', 'enemy_dragon_dark'],
      setId: 'set_academy',
      dropQualities: ALL_QUALITIES,
      bossQualities: ALL_QUALITIES
    },
    {
      id: 5, name: '鉄の歯車工廠', bgKey: 'bg_area5',
      themeColor: '#8d795a',
      bossId: 'boss_steam_colossus',
      pool: ['enemy_machine_wind', 'enemy_machine_none', 'enemy_machine_water', 'enemy_machine_dark', 'enemy_human_wind', 'enemy_dragon_wind', 'enemy_god_wind'],
      setId: 'set_foundry',
      dropQualities: ALL_QUALITIES,
      bossQualities: ALL_QUALITIES
    },
    {
      id: 6, name: '星天の狭間', bgKey: 'bg_area6',
      themeColor: '#6d7cb8',
      bossId: 'boss_astral_god',
      pool: ['enemy_god_light', 'enemy_god_fire', 'enemy_god_none', 'enemy_dragon_light', 'enemy_fairy_light', 'enemy_fairy_none', 'enemy_beast_light', 'enemy_machine_light'],
      setId: 'set_astral',
      dropQualities: ALL_QUALITIES,
      bossQualities: ALL_QUALITIES
    }
  ]);

  // =========================================================================
  // 7 EQUIPMENT SETS (6 Area Sets + 1 Exchange-Shop Exclusive Normal-Category UR Set!)
  // Every set has 2-piece & 4-piece bonuses (free 2+2 hybrid or 4-piece specialized builds!)
  // =========================================================================
  const EQUIP_SETS = Object.freeze([
    {
      id: 'set_meadow', name: '古道踏破',
      bonus2Text: 'HP +10%、物防 +8%',
      bonus4Text: '被ダメージ -10%、毎行動開始時に最大HPの5%回復',
      bonus2: { hpPct: 0.10, defPct: 0.08 },
      bonus4: { dmgTakenMult: 0.90, regenPct: 0.05 }
    },
    {
      id: 'set_highway', name: '紅蓮疾走',
      bonus2Text: '物攻 +10%、速度 +8%',
      bonus4Text: 'BREAK削り +25%、物理ダメージ +14%',
      bonus2: { atkPct: 0.10, spdPct: 0.08 },
      bonus4: { breakMultAdd: 0.25, physDmgAdd: 0.14 }
    },
    {
      id: 'set_shrine', name: '蒼霧神楽',
      bonus2Text: '魔攻 +10%、魔防 +8%',
      bonus4Text: '状態異常付与率 +18%、魔法ダメージ +14%',
      bonus2: { matkPct: 0.10, mdefPct: 0.08 },
      bonus4: { statusChanceAdd: 0.18, magDmgAdd: 0.14 }
    },
    {
      id: 'set_academy', name: '琥珀学徒',
      bonus2Text: '速度 +10%、魔攻 +8%',
      bonus4Text: '回復量 +25%、行動開始時に味方全体の障壁耐久を小補強',
      bonus2: { spdPct: 0.10, matkPct: 0.08 },
      bonus4: { healMultAdd: 0.25, atkPct: 0.08 }
    },
    {
      id: 'set_foundry', name: '黒鉄機工',
      bonus2Text: '物攻 +12%、会心率 +8%',
      bonus4Text: '会心ダメージ +30%、BREAK中の敵へのダメージ +20%',
      bonus2: { atkPct: 0.12, critAdd: 0.08 },
      bonus4: { critDmgAdd: 0.30, breakBonusAdd: 0.20 }
    },
    {
      id: 'set_astral', name: '星天境界',
      bonus2Text: '全能力 +8%',
      bonus4Text: '属性有利倍率 +12%、全属性耐性 +12、会心率 +10%',
      bonus2: { hpPct: 0.08, atkPct: 0.08, matkPct: 0.08, defPct: 0.08, mdefPct: 0.08, spdPct: 0.08 },
      bonus4: { elemAdvAdd: 0.12, allElemResAdd: 12, critAdd: 0.10 }
    },
    {
      id: 'set_exchange_ur', name: '異界の秘宝',
      bonus2Text: '全能力 +12%、BREAK削り +20%',
      bonus4Text: '与ダメージ +18%、被ダメージ -12%、毎行動開始時にHP 6%回復',
      bonus2: { hpPct: 0.12, atkPct: 0.12, matkPct: 0.12, defPct: 0.12, mdefPct: 0.12, spdPct: 0.12, breakMultAdd: 0.20 },
      bonus4: { allDmgAdd: 0.18, dmgTakenMult: 0.88, regenPct: 0.06 }
    },
    {
      id: 'set_forge_ur', name: '古鍛冶の覇具',
      bonus2Text: '物攻・魔攻 +12%、会心率 +10%',
      bonus4Text: '会心ダメージ +35%、BREAK中の敵への与ダメージ +25%、行動開始時にHP 4%回復',
      bonus2: { atkPct: 0.12, matkPct: 0.12, critAdd: 0.10 },
      bonus4: { critDmgAdd: 0.35, breakBonusAdd: 0.25, regenPct: 0.04 }
    }
  ]);

  // =========================================================================
  // 28 CANONICAL EQUIPMENT TEMPLATES (Fixed stats scaled cleanly by Quality N..UR — ZERO affix RNG!)
  // Ordered strictly by: category (normal/event) -> slot (weapon/mainArmor/subArmor/accessory) -> dropOrder
  // =========================================================================
  const EQUIP_TEMPLATES = Object.freeze([
    // Area 1 — set_meadow (all 4 slots drop on every stage 1-1..1-10)
    { id: 'eq_a1_w', name: '古道の旅剣',   category: 'normal', slot: 'weapon',    setId: 'set_meadow', dropOrder: 1,  dropText: '1-1〜1-10', baseStats: { atk: 12, matk: 9, spd: 2 },          intro: '草原の古道を往来する旅人たちが愛用する実直な鉄剣。癖がなく誰の手にもよく馴染む。' },
    { id: 'eq_a1_m', name: '古道の旅外套', category: 'normal', slot: 'mainArmor', setId: 'set_meadow', dropOrder: 2,  dropText: '1-1〜1-10', baseStats: { hp: 85, def: 10, mdef: 8 },          intro: '風雨を凌ぐ厚手の革と麻で仕立てられた旅装。長旅の疲労を和らげる工夫が施されている。' },
    { id: 'eq_a1_s', name: '古道の革小手', category: 'normal', slot: 'subArmor',  setId: 'set_meadow', dropOrder: 3,  dropText: '1-1〜1-10', baseStats: { hp: 55, def: 7, mdef: 6, spd: 2 },   intro: '手首を守る頑丈な革籠手。武器の握りを安定させ不意の打撃から身を守る。' },
    { id: 'eq_a1_a', name: '翠風の道標石', category: 'normal', slot: 'accessory', setId: 'set_meadow', dropOrder: 4,  dropText: '1-1〜1-10', baseStats: { hp: 65, def: 4, mdef: 5, spd: 4 },   intro: '古道の傍らに置かれていた小さな風紋の石。持つ者に穏やかな足取りをもたらす。' },

    // Area 2 — set_highway (all 4 slots drop on every stage 2-1..2-10)
    { id: 'eq_a2_w', name: '赤道の鋼鉄刃', category: 'normal', slot: 'weapon',    setId: 'set_highway', dropOrder: 11, dropText: '2-1〜2-10', baseStats: { atk: 24, matk: 14, spd: 5 },         intro: '崩れた高架道の鋼材を鍛え直した重厚な武器。勢いを乗せた一撃で敵の体勢を崩す。' },
    { id: 'eq_a2_m', name: '赤道の耐熱革衣',category:'normal', slot: 'mainArmor', setId: 'set_highway', dropOrder: 12, dropText: '2-1〜2-10', baseStats: { hp: 145, def: 17, mdef: 12 },        intro: '熱風の吹き抜ける赤岩高架を駆けるために作られた防熱ジャケット。' },
    { id: 'eq_a2_s', name: '赤道の鉄膝当て',category:'normal', slot: 'subArmor',  setId: 'set_highway', dropOrder: 13, dropText: '2-1〜2-10', baseStats: { hp: 90, def: 12, atk: 6, spd: 4 },   intro: '激しい突撃を支える補強プロテクター。踏み込みの鋭さを底上げする。' },
    { id: 'eq_a2_a', name: '旧高架の真鍮計',category:'normal', slot: 'accessory', setId: 'set_highway', dropOrder: 14, dropText: '2-1〜2-10', baseStats: { atk: 10, spd: 9, hp: 70 },           intro: 'かつての道路で時を刻んでいた真鍮の速度計。いまも微かな鼓動で持ち主を急かす。' },

    // Area 3 — set_shrine (all 4 slots drop on every stage 3-1..3-10)
    { id: 'eq_a3_w', name: '霧渓の霊木杖', category: 'normal', slot: 'weapon',    setId: 'set_shrine', dropOrder: 21, dropText: '3-1〜3-10', baseStats: { atk: 18, matk: 34, spd: 6 },         intro: '渓谷の清流に育まれた霊木を削り出した祭具。澄んだ魔力を遠くまで導く。' },
    { id: 'eq_a3_m', name: '蒼霧の狩衣',   category: 'normal', slot: 'mainArmor', setId: 'set_shrine', dropOrder: 22, dropText: '3-1〜3-10', baseStats: { hp: 200, def: 20, mdef: 26 },        intro: '霧を纏うように軽やかな社衣。呪詛や魔力攻撃を柔らかに受け流す。' },
    { id: 'eq_a3_s', name: '鳥居の組紐籠手',category:'normal', slot: 'subArmor',  setId: 'set_shrine', dropOrder: 23, dropText: '3-1〜3-10', baseStats: { hp: 125, def: 14, mdef: 18, matk: 10 }, intro: '朱と浅葱の組紐で編み上げられた腕当て。集中を高め術式の精度を上げる。' },
    { id: 'eq_a3_a', name: '清流の勾玉',   category: 'normal', slot: 'accessory', setId: 'set_shrine', dropOrder: 24, dropText: '3-1〜3-10', baseStats: { matk: 16, mdef: 12, spd: 8 },        intro: '渓流の底で磨かれた透き通る青玉。揺らめく霧の中でも迷わぬ静けさを与える。' },

    // Area 4 — set_academy (all 4 slots drop on every stage 4-1..4-10)
    { id: 'eq_a4_w', name: '学舎の銀装具', category: 'normal', slot: 'weapon',    setId: 'set_academy', dropOrder: 31, dropText: '4-1〜4-10', baseStats: { atk: 34, matk: 38, spd: 10 },        intro: '夕映えの学舎で魔導理論と武術の双方を修めた生徒へ贈られる銀装飾の式具。' },
    { id: 'eq_a4_m', name: '琥珀の礼装外套',category:'normal', slot: 'mainArmor', setId: 'set_academy', dropOrder: 32, dropText: '4-1〜4-10', baseStats: { hp: 270, def: 28, mdef: 30 },        intro: '金糸で校章が刺繍された格式ある礼装コート。防御力と動きやすさを高次元で両立する。' },
    { id: 'eq_a4_s', name: '時計塔の手甲', category: 'normal', slot: 'subArmor',  setId: 'set_academy', dropOrder: 33, dropText: '4-1〜4-10', baseStats: { hp: 170, def: 19, mdef: 21, spd: 9 },intro: '学舎の時計塔の装飾を模した銀の手甲。精緻な動作を補助する。' },
    { id: 'eq_a4_a', name: '夕陽の懐中時計',category:'normal', slot: 'accessory', setId: 'set_academy', dropOrder: 34, dropText: '4-1〜4-10', baseStats: { matk: 20, atk: 14, spd: 14 },        intro: '黄昏時だけ静かに針を刻むアンティークの懐中時計。行動の機微を研ぎ澄ます。' },

    // Area 5 — set_foundry (all 4 slots drop on every stage 5-1..5-10)
    { id: 'eq_a5_w', name: '歯車工廠の重装刃',category:'normal',slot: 'weapon',   setId: 'set_foundry', dropOrder: 41, dropText: '5-1〜5-10', baseStats: { atk: 54, matk: 36, spd: 11 },        intro: '精密な真鍮歯車と黒鉄鋼を組み合わせた蒸気駆動の武装。急所を穿つ破壊力を秘める。' },
    { id: 'eq_a5_m', name: '黒鉄の蒸気重鎧',category:'normal', slot: 'mainArmor', setId: 'set_foundry', dropOrder: 42, dropText: '5-1〜5-10', baseStats: { hp: 350, def: 40, mdef: 32 },        intro: '幾重にもリベットで打ち固められた重厚な黒鉄の胸甲。内部の補助機構が重さを打ち消す。' },
    { id: 'eq_a5_s', name: '真鍮の駆動籠手',category:'normal', slot: 'subArmor',  setId: 'set_foundry', dropOrder: 43, dropText: '5-1〜5-10', baseStats: { hp: 220, def: 26, atk: 18, spd: 10 },intro: '蒸気圧で腕力を増幅する機械式籠手。連撃の勢いを一切落とさない。' },
    { id: 'eq_a5_a', name: '黄金歯車の護符',category:'normal', slot: 'accessory', setId: 'set_foundry', dropOrder: 44, dropText: '5-1〜5-10', baseStats: { atk: 24, def: 16, spd: 14 },         intro: '狂いなく噛み合い続ける微小な黄金歯車の封入飾。戦局の歯車を味方に引き寄せる。' },

    // Area 6 — set_astral (all 4 slots drop on every stage 6-1..6-10)
    { id: 'eq_a6_w', name: '星天の境界刃', category: 'normal', slot: 'weapon',    setId: 'set_astral', dropOrder: 51, dropText: '6-1〜6-10', baseStats: { atk: 64, matk: 64, spd: 15 },         intro: '古今東西の異界が交わる星天の狭間で鍛えられた双極の聖具。物理と魔法の双方を極める。' },
    { id: 'eq_a6_m', name: '星天の導き衣', category: 'normal', slot: 'mainArmor', setId: 'set_astral', dropOrder: 52, dropText: '6-1〜6-10', baseStats: { hp: 440, def: 46, mdef: 46 },         intro: '夜空の星図を織り込んだ重厚な礼鎧。あらゆる属性の衝撃を穏やかに散らす。' },
    { id: 'eq_a6_s', name: '境界の星環籠手',category:'normal', slot: 'subArmor',  setId: 'set_astral', dropOrder: 53, dropText: '6-1〜6-10', baseStats: { hp: 280, def: 30, mdef: 30, spd: 13 },intro: '星環の軌道を刻んだ双腕の防具。攻守の隙を完全に塞ぐ。' },
    { id: 'eq_a6_a', name: '星辰の羅針盤', category: 'normal', slot: 'accessory', setId: 'set_astral', dropOrder: 54, dropText: '6-1〜6-10', baseStats: { atk: 26, matk: 26, spd: 18, hp: 180 },intro: '異なる世界の境界を指し示す黄金の天球儀。持つ者の潜在能力を余さず引き出す。' },

    // EXCHANGE SHOP EXCLUSIVE NORMAL-CATEGORY UR SET (Otherworld Medals!)
    { id: 'eq_ex_w', name: '異界の秘剣・暁星',category:'normal',slot: 'weapon',   setId: 'set_exchange_ur', dropOrder: 901, dropText: '交換所（異界メダル）', isExchangeOnly: true, exchangeCurrency: 'otherworldMedals', exchangeCost: 180, baseStats: { atk: 74, matk: 74, spd: 18 },         intro: '異界メダルを極めた冒険者のみが手にできる秘宝の武器。あらゆる世界観の技を一段高みへ昇華する。' },
    { id: 'eq_ex_m', name: '異界の秘鎧・星殻',category:'normal',slot: 'mainArmor',setId: 'set_exchange_ur', dropOrder: 902, dropText: '交換所（異界メダル）', isExchangeOnly: true, exchangeCurrency: 'otherworldMedals', exchangeCost: 160, baseStats: { hp: 520, def: 54, mdef: 54 },         intro: '数多の領域を踏破した証として授けられる秘宝の主防具。強固な守りと軽やかさを併せ持つ。' },
    { id: 'eq_ex_s', name: '異界の秘手・双輪',category:'normal',slot: 'subArmor', setId: 'set_exchange_ur', dropOrder: 903, dropText: '交換所（異界メダル）', isExchangeOnly: true, exchangeCurrency: 'otherworldMedals', exchangeCost: 140, baseStats: { hp: 330, def: 36, mdef: 36, spd: 16 },intro: '交差する双輪の紋様が刻まれた秘宝の副防具。敵の体勢を崩す追撃の要となる。' },
    { id: 'eq_ex_a', name: '異界の秘印・万象',category:'normal',slot: 'accessory',setId: 'set_exchange_ur', dropOrder: 904, dropText: '交換所（異界メダル）', isExchangeOnly: true, exchangeCurrency: 'otherworldMedals', exchangeCost: 200, baseStats: { atk: 32, matk: 32, spd: 20, hp: 240 },intro: '六つの属性と七つの種族の理を封じた秘宝の装飾品。交換所に並ぶ最高峰の逸品。' },

    // EXCHANGE SHOP EXCLUSIVE NORMAL-CATEGORY UR SET (Equip Medals!)
    { id: 'eq_fm_w', name: '古鍛冶の覇剣・真打',category:'normal',slot: 'weapon',   setId: 'set_forge_ur', dropOrder: 911, dropText: '交換所（装備メダル）', isExchangeOnly: true, exchangeCurrency: 'equipMedals', exchangeCost: 220, baseStats: { atk: 82, matk: 68, spd: 20 },         intro: '名もなき古鍛冶が装備メダルの鋼を幾度も折り返して鍛え上げた真打の覇剣。急所を穿つ凄まじい切れ味を誇る。' },
    { id: 'eq_fm_m', name: '古鍛冶の黒鉄重鎧',  category:'normal',slot: 'mainArmor',setId: 'set_forge_ur', dropOrder: 912, dropText: '交換所（装備メダル）', isExchangeOnly: true, exchangeCurrency: 'equipMedals', exchangeCost: 200, baseStats: { hp: 550, def: 58, mdef: 48 },         intro: '燻し黒鉄と真鍮の補強帯を緻密に打ち合わせた古鍛冶の重鎧。猛攻を受け止め反撃の起点を作る。' },
    { id: 'eq_fm_s', name: '古鍛冶の剛腕籠手',  category:'normal',slot: 'subArmor', setId: 'set_forge_ur', dropOrder: 913, dropText: '交換所（装備メダル）', isExchangeOnly: true, exchangeCurrency: 'equipMedals', exchangeCost: 180, baseStats: { hp: 310, atk: 28, def: 34, spd: 18 }, intro: '鍛造炉の熱に耐え抜いた黒鉄の剛腕籠手。連撃と会心の一撃を力強く支える。' },
    { id: 'eq_fm_a', name: '古鍛冶の紅蓮火種',  category:'normal',slot: 'accessory',setId: 'set_forge_ur', dropOrder: 914, dropText: '交換所（装備メダル）', isExchangeOnly: true, exchangeCurrency: 'equipMedals', exchangeCost: 240, baseStats: { atk: 36, matk: 36, spd: 22, hp: 200 }, intro: '消えることのない古鍛冶の炉心を封じた真鍮の護符。体勢を崩した強敵へ容赦ない追撃を叩き込む。' }
  ]);

  const SET_MAP = new Map(EQUIP_SETS.map((s) => [s.id, s]));
  const EQUIP_TPL_MAP = new Map(EQUIP_TEMPLATES.map((t) => [t.id, t]));
  const AREA_MAP = new Map(AREAS.map((a) => [a.id, a]));

  // Compute exact fixed stats of an equipment piece by template + quality (ZERO random affixes!)
  function getEquipStats(tplId, qualityId) {
    const tpl = EQUIP_TPL_MAP.get(tplId);
    const q = G.CONFIG.QUALITY_MAP.get(qualityId);
    if (!tpl || !q) return { hp: 0, atk: 0, matk: 0, def: 0, mdef: 0, spd: 0 };
    const out = { hp: 0, atk: 0, matk: 0, def: 0, mdef: 0, spd: 0 };
    for (const k of G.CONFIG.STAT_KEYS) {
      if (tpl.baseStats[k]) out[k] = Math.round(tpl.baseStats[k] * q.mult);
    }
    return out;
  }

  // Weighted quality probability table across all 60 stages (N..UR everywhere!)
  // 1-1 starts at UR 0.3% (rare excitement) and rises smoothly with progression & boss bonus!
  function getStageQualityWeights(areaId, stageNum, isBossStage) {
    const t = ((areaId - 1) * 10 + (stageNum - 1)) / 59; // 0.0 (1-1) .. 1.0 (6-10)
    const ur  = Number(((0.3 + Math.pow(t, 1.85) * 6.7) * (isBossStage ? 1.65 : 1.0)).toFixed(2));
    const ssr = Number(((3.0 + Math.pow(t, 1.35) * 20.0) * (isBossStage ? 1.35 : 1.0)).toFixed(2));
    const sr  = Number((11.0 + t * 17.0 + (isBossStage ? 3.5 : 0)).toFixed(2));
    const r   = Number((27.0 + Math.sin(t * Math.PI) * 5.0 - t * 6.0).toFixed(2));
    const n   = Number(Math.max(8.0, 100 - (ur + ssr + sr + r)).toFixed(2));
    return Object.freeze({ N: n, R: r, SR: sr, SSR: ssr, UR: ur });
  }

  // Generate all 60 deterministic stages (1-1 .. 6-10)
  // Carefully tuned so reaching Area N-10 cap - 2 cleanly clears Area (N+1)-1!
  const STAGES = [];
  for (const area of AREAS) {
    for (let st = 1; st <= 10; st++) {
      const isBossStage = st === 10;
      const wavesCount = isBossStage ? 4 : 3;
      const qb = G.CONFIG.getStageQuestBase(area.id, st);
      // Compound area scaling that matches hero growth + tiered equipment + set % + synergies
      // Calibrated so Area N-10 cap - 2 cleanly challenges Area (N+1)-1 with ~22-35s engaging fights!
      const areaIdx = area.id - 1;
      const areaGrowth = 1 + areaIdx * 0.22 + Math.pow(areaIdx, 1.32) * 0.055;
      const enemyPower = Math.round((qb * 0.72 + st * 0.72) * areaGrowth);
      // Select a thematic 3-enemy sub-pool per stage sliding across area.pool (all 42 general enemies appear cleanly, <=4 chips in Home preview!)
      const pLen = area.pool.length;
      const pBase = (st - 1) % pLen;
      const stagePool = [
        area.pool[pBase],
        area.pool[(pBase + 1) % pLen],
        area.pool[(pBase + 2) % pLen]
      ];
      const waves = [];
      for (let w = 0; w < wavesCount; w++) {
        if (isBossStage && w === 3) {
          // WAVE 4 Boss Stage: STRICTLY 1 SOLO AREA BOSS!
          waves.push([{ enemyId: area.bossId || 'boss_big_slime', power: Math.round(enemyPower * 1.12) }]);
        } else {
          const count = w === 0 ? 2 : (st >= 4 || w === 2 ? 3 : 2);
          const list = [];
          for (let c = 0; c < count; c++) {
            const idx = (w + c) % stagePool.length;
            list.push({ enemyId: stagePool[idx], power: enemyPower });
          }
          waves.push(list);
        }
      }
      // Every stage drops ALL 4 area equipment slots (weapon / mainArmor / subArmor / accessory) & N..UR!
      const areaEquips = EQUIP_TEMPLATES.filter((t) => t.setId === area.setId && !t.isExchangeOnly);
      const dropPool = areaEquips.map((t) => t.id);
      const qualityWeights = getStageQualityWeights(area.id, st, isBossStage);

      const medalMin = area.id * 2 + (isBossStage ? area.id * 3 : Math.floor(st / 4));
      const medalMax = medalMin + (isBossStage ? area.id * 2 + 2 : 2);

      // Accurately calibrated Recommended Party Combat Power (matches 4-hero party + area gear!)
      const recPower = Math.round((1020 + qb * 58) * (1 + areaIdx * 0.32 + Math.pow(areaIdx, 1.45) * 0.12) * (isBossStage ? 1.15 : 1.0));

      STAGES.push(Object.freeze({
        id: `${area.id}-${st}`,
        areaId: area.id,
        stageNum: st,
        name: `${area.name} ${area.id}-${st}`,
        shortName: `${area.id}-${st}`,
        isBossStage,
        wavesCount,
        questBase: qb,
        recPower,
        waves: Object.freeze(waves),
        dropPool: Object.freeze(dropPool),
        dropQualities: ALL_QUALITIES,
        qualityWeights,
        medalMin,
        medalMax
      }));
    }
  }
  const STAGE_MAP = new Map(STAGES.map((s) => [s.id, s]));

  // Exchange shop catalog (Normal-category exclusive UR sets for Otherworld Medals & Equip Medals!)
  const EXCHANGE_ITEMS = Object.freeze(
    EQUIP_TEMPLATES.filter((t) => t.isExchangeOnly).map((t) => Object.freeze({
      id: `ex_${t.id}`,
      tplId: t.id,
      quality: 'UR',
      currency: t.exchangeCurrency || 'otherworldMedals',
      cost: t.exchangeCost
    }))
  );

  G.WORLD = Object.freeze({
    AREAS,
    EQUIP_SETS,
    EQUIP_TEMPLATES,
    STAGES,
    EXCHANGE_ITEMS,
    AREA_MAP,
    SET_MAP,
    EQUIP_TPL_MAP,
    STAGE_MAP,
    getEquipStats,
    getStageQualityWeights
  });
})(window.SLOPPERS);
