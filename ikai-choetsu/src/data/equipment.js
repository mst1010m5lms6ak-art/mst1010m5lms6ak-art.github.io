// 装備定義（通常・セット装備6種・レイド限定装備6種・闘技場限定装備6種）
// ※品質（並/良/優/極/神工）により基礎値が決まる明快設計（オプション厳選なし）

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
  // ===== 通常＆標準セット装備 (12種) =====
  { id: 'eq_crimson_blade', name: '紅蓮の太刀', slot: 'weapon', setId: 'crimson_oath', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { atk: 46, crit: 5 }, codexLore: '紅蓮の炉で鍛えられた片刃刀。振うたびに微かな火の粉を纏う。' },
  { id: 'eq_crimson_mail', name: '紅蓮の陣羽織', slot: 'armor', setId: 'crimson_oath', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { hp: 220, def: 26, atk: 14 }, codexLore: '耐熱繊維で織られた軽量甲冑。攻め手を緩めぬ剣士に好まれる。' },
  { id: 'eq_crimson_ring', name: '紅蓮の火玉輪', slot: 'accessory', setId: 'crimson_oath', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { atk: 24, crit: 8 }, codexLore: '封じられた種火が脈打つ指環。持ち主の闘志に呼応して熱を増す。' },

  { id: 'eq_aegis_hammer', name: '城壁の戦鎚', slot: 'weapon', setId: 'aegis_wall', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { atk: 26, def: 34, hp: 140 }, codexLore: '敵の攻撃を受け流しながら反撃へ転じるための重厚な戦鎚。' },
  { id: 'eq_aegis_plate', name: '城壁の重鎧', slot: 'armor', setId: 'aegis_wall', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { hp: 360, def: 44 }, codexLore: '多層鍛造の鋼鉄板を重ねた要塞鎧。重みに見合う圧倒的な安心感を持つ。' },
  { id: 'eq_aegis_crest', name: '城壁の守護章', slot: 'accessory', setId: 'aegis_wall', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { hp: 240, def: 32 }, codexLore: '旧城塞の門章を模した護符。前衛の背負う衝撃を和らげる。' },

  { id: 'eq_gale_dagger', name: '疾風の双短剣', slot: 'weapon', setId: 'gale_stride', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { atk: 38, spd: 14, crit: 4 }, codexLore: '空気抵抗を極限まで削いだ風切りの短剣。初動の速さが段違いに上がる。' },
  { id: 'eq_gale_cloak', name: '疾風の外套', slot: 'armor', setId: 'gale_stride', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { hp: 230, def: 24, spd: 12 }, codexLore: '風精の糸を織り込んだ外套。着る者の歩幅を軽やかに押し出す。' },
  { id: 'eq_gale_boots', name: '疾風の脚甲', slot: 'accessory', setId: 'gale_stride', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { spd: 18, crit: 6 }, codexLore: '風紋が刻まれた軽量脚甲。一歩の踏み込みで戦場を駆け抜ける。' },

  { id: 'eq_saint_staff', name: '聖泉の錫杖', slot: 'weapon', setId: 'saint_grace', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { atk: 34, hp: 180, spd: 6 }, codexLore: '澄んだ鈴の音を鳴らす癒やしの杖。魔力の巡りを滑らかに整える。' },
  { id: 'eq_saint_robe', name: '聖泉の法衣', slot: 'armor', setId: 'saint_grace', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { hp: 310, def: 34 }, codexLore: '清流の紋様が浮かぶ白銀の法衣。呪いや毒を弾く力を持つ。' },
  { id: 'eq_saint_pendant', name: '聖泉の雫首飾', slot: 'accessory', setId: 'saint_grace', source: 'standard', sourceLabel: '塔・訓練ドロップ', base: { hp: 250, def: 18, spd: 8 }, codexLore: '鏡湖の雫を封じた硝子の首飾り。仲間の呼吸と波長を合わせる。' },

  // ===== レイド限定装備 (6種) =====
  { id: 'eq_raid_wyrmblade', name: '古竜牙の大剣', slot: 'weapon', setId: 'abyss_raid', source: 'raid', sourceLabel: 'レイド限定ドロップ', base: { atk: 64, crit: 8 }, codexLore: '紅蓮古竜の牙を削り出した巨剣。強大な敵の装甲を容易く両断する。' },
  { id: 'eq_raid_omegaplate', name: '機神零式装甲', slot: 'armor', setId: 'abyss_raid', source: 'raid', sourceLabel: 'レイド限定ドロップ', base: { hp: 460, def: 58 }, codexLore: '機神オメガ零号の外殻を転用した超合金装甲。並の砲撃では傷一つつかない。' },
  { id: 'eq_raid_eclipseorb', name: '黒蝕の星核', slot: 'accessory', setId: 'abyss_raid', source: 'raid', sourceLabel: 'レイド限定ドロップ', base: { atk: 38, spd: 12, crit: 9 }, codexLore: '蝕王の領域から回収された黒い結晶核。敵の結界を内側から穿つ。' },
  { id: 'eq_raid_krakenspear', name: '深海覇王の槍', slot: 'weapon', setId: null, source: 'raid', sourceLabel: 'レイド限定ドロップ', base: { atk: 58, hp: 190, spd: 10 }, codexLore: '深海の圧力を宿す三叉槍。突き出すたびに渦潮のような衝撃波を放つ。' },
  { id: 'eq_raid_solarcoat', name: '太陽審判の衣', slot: 'armor', setId: null, source: 'raid', sourceLabel: 'レイド限定ドロップ', base: { hp: 410, def: 48, atk: 20 }, codexLore: '審判神の黄金糸で紡がれた外套。持ち主の体力を絶えず光で満たす。' },
  { id: 'eq_raid_garudafeather', name: '覇獣王の金羽', slot: 'accessory', setId: null, source: 'raid', sourceLabel: 'レイド限定ドロップ', base: { atk: 30, spd: 20, crit: 7 }, codexLore: '嵐を切り裂く黄金の風切羽。装備者の反応速度を限界まで引き上げる。' },

  // ===== 闘技場限定装備 (6種) =====
  { id: 'eq_arena_gladius', name: '覇王の決闘剣', slot: 'weapon', setId: 'champion_glory', source: 'arena', sourceLabel: '闘技場限定報酬', base: { atk: 62, spd: 12, crit: 9 }, codexLore: '闘技場の連勝者にのみ授けられる細身の名剣。先制の一閃に特化している。' },
  { id: 'eq_arena_aegis', name: '覇道の銀鱗鎧', slot: 'armor', setId: 'champion_glory', source: 'arena', sourceLabel: '闘技場限定報酬', base: { hp: 420, def: 52, spd: 10 }, codexLore: '軽快さと堅牢さを両立した白銀の鱗鎧。短期決戦でも持久戦でも輝く。' },
  { id: 'eq_arena_crown', name: '覇者の月桂冠', slot: 'accessory', setId: 'champion_glory', source: 'arena', sourceLabel: '闘技場限定報酬', base: { atk: 34, spd: 16, crit: 10 }, codexLore: '数多の試練隊を制した証たる金冠。戦場での集中力を研ぎ澄ます。' },
  { id: 'eq_arena_knuckle', name: '闘神の緋籠手', slot: 'weapon', setId: null, source: 'arena', sourceLabel: '闘技場限定報酬', base: { atk: 56, crit: 13 }, codexLore: '激闘の熱を吸い込んだ緋色の籠手。会心の一撃を連続で叩き込む。' },
  { id: 'eq_arena_mantle', name: '無敗の闘士外套', slot: 'armor', setId: null, source: 'arena', sourceLabel: '闘技場限定報酬', base: { hp: 450, def: 46, crit: 5 }, codexLore: '幾百の刃を受け止めてなお破れぬ闘士のマント。' },
  { id: 'eq_arena_medal', name: '覇道戦士の勲章', slot: 'accessory', setId: null, source: 'arena', sourceLabel: '闘技場限定報酬', base: { hp: 280, atk: 28, def: 28, spd: 10 }, codexLore: '攻防速すべてを底上げする闘技場最高位の勲章。' }
];

export const EQUIP_TEMPLATE_MAP = Object.freeze(Object.fromEntries(EQUIP_TEMPLATES.map((e) => [e.id, e])));
