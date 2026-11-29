// 装備定義（通常セット12種・レイド限定6種・闘技場限定6種）
// ※紹介文（codexLore）は図鑑タブ限定・全件厳密2行（\n区切り・各行28文字以内）

export const EQUIP_SETS = Object.freeze({
  crimson_oath: {
    id: 'crimson_oath', name: '紅蓮誓約', source: 'standard',
    bonus2: { label: 'ATK+12%', atkPct: 0.12 },
    bonus3: { label: '会心ダメ+28% / 燃焼時与ダメ+15%', critDmg: 0.28, statusBonus: 0.15 }
  },
  aegis_wall: {
    id: 'aegis_wall', name: '鋼鉄城壁', source: 'standard',
    bonus2: { label: 'DEF+15% / HP+10%', defPct: 0.15, hpPct: 0.10 },
    bonus3: { label: '被ダメ-14% / 開始時障壁15%', dmgReduce: 0.14, startShieldPct: 0.15 }
  },
  gale_stride: {
    id: 'gale_stride', name: '疾風軌道', source: 'standard',
    bonus2: { label: 'SPD+12%', spdPct: 0.12 },
    bonus3: { label: '開始ATB+25% / 会心率+12%', startAtb: 250, critFlat: 12 }
  },
  saint_grace: {
    id: 'saint_grace', name: '聖泉加護', source: 'standard',
    bonus2: { label: '回復量+18% / HP+10%', healBonus: 0.18, hpPct: 0.10 },
    bonus3: { label: '行動時最低HP味方を6%癒す', actHealPct: 0.06 }
  },
  abyss_raid: {
    id: 'abyss_raid', name: '深淵巨神', source: 'raid',
    bonus2: { label: 'ボス与ダメ+18% / ATK+14%', bossDmg: 0.18, atkPct: 0.14 },
    bonus3: { label: '防御貫通+22% / ブレイク+30%', penBonus: 0.22, breakBonus: 0.30 }
  },
  champion_glory: {
    id: 'champion_glory', name: '覇道栄光', source: 'arena',
    bonus2: { label: 'SPD+14% / 会心率+10%', spdPct: 0.14, critFlat: 10 },
    bonus3: { label: '先制10秒間ATK+28% / 異常命中+22%', openingAtk: 0.28, accBonus: 0.22 }
  }
});

export const EQUIP_TEMPLATES = [
  // ===== 通常＆標準セット装備 (12種：通常エリアドロップへ統一) =====
  {
    id: 'eq_crimson_blade', name: '紅蓮の太刀', slot: 'weapon', setId: 'crimson_oath', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { atk: 46, crit: 5 },
    codexLore: '紅蓮の炉で幾度も折り返し鍛え上げた片刃の太刀。\n振るうたびに微かな火の粉を纏い、敵の守りを灼く。'
  },
  {
    id: 'eq_crimson_mail', name: '紅蓮の陣羽織', slot: 'armor', setId: 'crimson_oath', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { hp: 220, def: 26, atk: 14 },
    codexLore: '耐熱繊維と薄鋼を織り込んだ軽快な紅の甲冑。\n攻め手を緩めぬ前衛剣士たちに長年愛されている。'
  },
  {
    id: 'eq_crimson_ring', name: '紅蓮の火玉輪', slot: 'accessory', setId: 'crimson_oath', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { atk: 24, crit: 8 },
    codexLore: '消えぬ種火を結晶に封じ込めた真紅の指環。\n使い手の闘志が高まるほど熱量を増して輝く。'
  },

  {
    id: 'eq_aegis_hammer', name: '城壁の戦鎚', slot: 'weapon', setId: 'aegis_wall', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { atk: 26, def: 34, hp: 140 },
    codexLore: '敵の剛撃を受け流しながら反撃へ転じる重厚な戦鎚。\n鉄塊の重心設計により、構えるだけで堅固な盾となる。'
  },
  {
    id: 'eq_aegis_plate', name: '城壁の重鎧', slot: 'armor', setId: 'aegis_wall', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { hp: 360, def: 44 },
    codexLore: '多層鍛造の鋼鉄板を隙間なく重ねた要塞仕様の重鎧。\nずしりとした重みに見合う揺るぎない守護を誇る。'
  },
  {
    id: 'eq_aegis_crest', name: '城壁の守護章', slot: 'accessory', setId: 'aegis_wall', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { hp: 240, def: 32 },
    codexLore: '旧城塞の正門に掲げられていた鉄紋を模した護符。\n前線で受ける激しい衝撃を静かに散らし和らげる。'
  },

  {
    id: 'eq_gale_dagger', name: '疾風の双短剣', slot: 'weapon', setId: 'gale_stride', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { atk: 38, spd: 14, crit: 4 },
    codexLore: '空気抵抗を極限まで削ぎ落とした風切りの双短剣。\n抜刀の初動を研ぎ澄まし、敵より先に懐へ飛び込む。'
  },
  {
    id: 'eq_gale_cloak', name: '疾風の外套', slot: 'armor', setId: 'gale_stride', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { hp: 230, def: 24, spd: 12 },
    codexLore: '風精の織り糸を縫い込んだ羽根のように軽い外套。\n纏う者の歩幅を追い風が押し出し、戦場を駆ける。'
  },
  {
    id: 'eq_gale_boots', name: '疾風の脚甲', slot: 'accessory', setId: 'gale_stride', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { spd: 18, crit: 6 },
    codexLore: '細やかな風紋が刻まれた軽量合金の脚甲。\n一歩の踏み込みで間合いを詰め、連撃の起点を作る。'
  },

  {
    id: 'eq_saint_staff', name: '聖泉の錫杖', slot: 'weapon', setId: 'saint_grace', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { atk: 34, hp: 180, spd: 6 },
    codexLore: '澄み渡る鈴の音を響かせる白銀の癒やし杖。\n滞った魔力の巡りを整え、清らかな祈りを届ける。'
  },
  {
    id: 'eq_saint_robe', name: '聖泉の法衣', slot: 'armor', setId: 'saint_grace', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { hp: 310, def: 34 },
    codexLore: '清流の紋様が淡く浮かび上がる白銀糸の法衣。\n纏う者を邪気や瘴気から守り、静穏な心を保つ。'
  },
  {
    id: 'eq_saint_pendant', name: '聖泉の雫首飾', slot: 'accessory', setId: 'saint_grace', source: 'standard', sourceLabel: '通常エリアドロップ',
    base: { hp: 250, def: 18, spd: 8 },
    codexLore: '霧深い鏡湖の聖水を封じ込めた硝子の首飾り。\n仲間の呼吸と波長を合わせ、癒やしの循環を強める。'
  },

  // ===== レイド限定装備 (6種) =====
  {
    id: 'eq_raid_wyrmblade', name: '古竜牙の大剣', slot: 'weapon', setId: 'abyss_raid', source: 'raid', sourceLabel: 'レイド限定ドロップ',
    base: { atk: 64, crit: 8 },
    codexLore: '紅蓮古竜の抜け牙を削り出して鍛えた巨剣。\n強大な巨獣の厚い外殻すら容易く両断する威力を秘める。'
  },
  {
    id: 'eq_raid_omegaplate', name: '機神零式装甲', slot: 'armor', setId: 'abyss_raid', source: 'raid', sourceLabel: 'レイド限定ドロップ',
    base: { hp: 460, def: 58 },
    codexLore: '機神オメガ零号の外殻から精製された超合金装甲。\n凄まじい砲火の直撃を受けても傷一つ付かない。'
  },
  {
    id: 'eq_raid_eclipseorb', name: '黒蝕の星核', slot: 'accessory', setId: 'abyss_raid', source: 'raid', sourceLabel: 'レイド限定ドロップ',
    base: { atk: 38, spd: 12, crit: 9 },
    codexLore: '蝕王の領域の最奥から回収された漆黒の結晶核。\n堅牢な敵の結界を内側から穿ち崩す力を宿す。'
  },
  {
    id: 'eq_raid_krakenspear', name: '深海覇王の槍', slot: 'weapon', setId: null, source: 'raid', sourceLabel: 'レイド限定ドロップ',
    base: { atk: 58, hp: 190, spd: 10 },
    codexLore: '深海の凄まじい水圧を穂先に宿す蒼銀の三叉槍。\n突き出すたびに渦潮のような衝撃波が敵陣を呑む。'
  },
  {
    id: 'eq_raid_solarcoat', name: '太陽審判の衣', slot: 'armor', setId: null, source: 'raid', sourceLabel: 'レイド限定ドロップ',
    base: { hp: 410, def: 48, atk: 20 },
    codexLore: '太陽審判官の黄金糸で紡がれた眩い聖外套。\n装備者の体力を絶えず光の加護で満たし続ける。'
  },
  {
    id: 'eq_raid_garudafeather', name: '覇獣王の金羽', slot: 'accessory', setId: null, source: 'raid', sourceLabel: 'レイド限定ドロップ',
    base: { atk: 30, spd: 20, crit: 7 },
    codexLore: '雲海の嵐を切り裂く黄金の風切羽を仕立てた飾り。\n装備者の反応速度を限界のその先まで引き上げる。'
  },

  // ===== 闘技場限定装備 (6種) =====
  {
    id: 'eq_arena_gladius', name: '覇王の決闘剣', slot: 'weapon', setId: 'champion_glory', source: 'arena', sourceLabel: '闘技場限定報酬',
    base: { atk: 62, spd: 12, crit: 9 },
    codexLore: '闘技場で連勝を重ねた猛者にのみ授けられる名剣。\n開幕の先制一閃に全霊を込める細身の決闘仕様。'
  },
  {
    id: 'eq_arena_aegis', name: '覇道の銀鱗鎧', slot: 'armor', setId: 'champion_glory', source: 'arena', sourceLabel: '闘技場限定報酬',
    base: { hp: 420, def: 52, spd: 10 },
    codexLore: '軽快な機動力と堅牢さを両立した白銀の鱗鎧。\n短期決戦の猛攻にも長期戦の消耗にも揺るがない。'
  },
  {
    id: 'eq_arena_crown', name: '覇者の月桂冠', slot: 'accessory', setId: 'champion_glory', source: 'arena', sourceLabel: '闘技場限定報酬',
    base: { atk: 34, spd: 16, crit: 10 },
    codexLore: '数多の試練隊を制した者に贈られる黄金の月桂冠。\n喧騒の闘技場でも揺るがぬ極限の集中力をもたらす。'
  },
  {
    id: 'eq_arena_knuckle', name: '闘神の緋籠手', slot: 'weapon', setId: null, source: 'arena', sourceLabel: '闘技場限定報酬',
    base: { atk: 56, crit: 13 },
    codexLore: '幾多の激闘の熱気を吸い込んだ緋色の鋼籠手。\n敵の急所を正確に穿つ会心の一撃を連続で叩き込む。'
  },
  {
    id: 'eq_arena_mantle', name: '無敗の闘士外套', slot: 'armor', setId: null, source: 'arena', sourceLabel: '闘技場限定報酬',
    base: { hp: 450, def: 46, crit: 5 },
    codexLore: '幾百もの鋭い刃を受け止めてなお破れぬ闘士の外套。\n背に翻るたびに仲間の士気を奮い立たせる誇りの証。'
  },
  {
    id: 'eq_arena_medal', name: '覇道戦士の勲章', slot: 'accessory', setId: null, source: 'arena', sourceLabel: '闘技場限定報酬',
    base: { hp: 280, atk: 28, def: 28, spd: 10 },
    codexLore: '攻防速すべてを底上げする闘技場最高位の栄誉章。\n地道に順位を刻み続けた戦士の軌跡が刻まれている。'
  }
];

export const EQUIP_TEMPLATE_MAP = Object.freeze(Object.fromEntries(EQUIP_TEMPLATES.map((e) => [e.id, e])));
