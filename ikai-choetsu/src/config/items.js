// 装備・ユニーク16種・ペット12種・汎用アビリティ18種・刻印6種・紋章6セット・刺青10種（すべて図鑑紹介文付き）
import { deepFreeze } from '../security/sanitize.js';

export const EQUIP_SLOTS = deepFreeze([
  { id: 'weapon', name: '武器' },
  { id: 'armor', name: '防具' },
  { id: 'accessory', name: '装飾' },
  { id: 'pet', name: 'ペット' },
]);

export const EQUIP_PREFIXES = deepFreeze([
  { id: 'fierce', name: '猛攻の', bonus: { atkPct: 0.08 } },
  { id: 'iron', name: '鉄壁の', bonus: { defPct: 0.1, hpPct: 0.06 } },
  { id: 'swift', name: '疾風の', bonus: { spd: 10 } },
  { id: 'keen', name: '鋭眼の', bonus: { crit: 0.07, critDmg: 0.12 } },
  { id: 'pierce', name: '穿貫の', bonus: { pen: 0.1 } },
  { id: 'hex', name: '呪縛の', bonus: { acc: 0.14 } },
  { id: 'ward', name: '聖護の', bonus: { res: 0.14, hpPct: 0.06 } },
  { id: 'vamp', name: '吸血の', bonus: { drain: 0.06 } },
]);

export const EQUIP_BASE_TYPES = deepFreeze({
  weapon: [
    { id: 'blade', name: '真鍮長剣', base: { atk: 62, crit: 0.04 } },
    { id: 'cannon', name: '機鋼魔砲', base: { atk: 70, pen: 0.06 } },
    { id: 'staff', name: '星図杖', base: { atk: 58, acc: 0.08 } },
    { id: 'twin', name: '双律短刃', base: { atk: 54, spd: 9, crit: 0.05 } },
  ],
  armor: [
    { id: 'plate', name: '黒鉄重鎧', base: { hp: 280, def: 52 } },
    { id: 'robe', name: '古文書法衣', base: { hp: 210, def: 32, res: 0.1 } },
    { id: 'coat', name: '測量外套', base: { hp: 230, def: 38, spd: 6 } },
  ],
  accessory: [
    { id: 'ring', name: '天球指輪', base: { atk: 32, crit: 0.05, spd: 5 } },
    { id: 'lens', name: '解析単眼鏡', base: { pen: 0.08, acc: 0.1 } },
    { id: 'amulet', name: '白銀護符', base: { hp: 190, def: 28, res: 0.09 } },
  ],
});

export const SUBSTAT_POOL = deepFreeze([
  { key: 'atk', label: '攻撃', min: 14, max: 38, isPct: false },
  { key: 'hp', label: 'HP', min: 70, max: 190, isPct: false },
  { key: 'def', label: '防御', min: 10, max: 28, isPct: false },
  { key: 'spd', label: '速度', min: 3, max: 10, isPct: false },
  { key: 'crit', label: '会心率', min: 0.02, max: 0.07, isPct: true },
  { key: 'critDmg', label: '会心倍', min: 0.06, max: 0.18, isPct: true },
  { key: 'pen', label: '貫通', min: 0.03, max: 0.09, isPct: true },
  { key: 'acc', label: '命中', min: 0.04, max: 0.12, isPct: true },
  { key: 'res', label: '耐性', min: 0.04, max: 0.12, isPct: true },
]);

// ルール書き換え型ユニーク装備（全16種）
export const UNIQUE_EQUIPS = deepFreeze([
  {
    id: 'u_scale_invert', name: '逆転の天秤', slot: 'accessory', rarity: 'myth',
    stats: { hp: 320, def: 48, res: 0.14 },
    uniqueKey: 'overheal_to_shield',
    desc: '【固有】過剰回復分の85%をそのままシールドへ変換する。',
    lore: '零れた命の水を一滴も無駄にせず、白銀の防壁へと鋳直す古代の天秤。癒やしがそのまま最強の盾となる。',
  },
  {
    id: 'u_furnace_core', name: '爆燃の機関炉', slot: 'weapon', rarity: 'myth',
    stats: { atk: 128, crit: 0.08, acc: 0.14 },
    uniqueKey: 'burn_triple_nova',
    desc: '【固有】火傷が3層に達すると自動で全敵に爆燃大爆発が発生。',
    lore: '蒸気圧と業火を臨界まで溜め込み、三度目の点火で戦場全体を焼き払う紅蓮の携帯炉心。',
  },
  {
    id: 'u_zero_chain', name: '零律の鎖環', slot: 'accessory', rarity: 'myth',
    stats: { spd: 18, acc: 0.18, pen: 0.1 },
    uniqueKey: 'break_team_accel',
    desc: '【固有】敵をブレイクした瞬間、味方全員のスキルCT-2.0秒＆奥義+20。',
    lore: '壊れた因果の破片を鎖で繋ぎ、味方全体の刻を一気に前へ引き寄せる時律の環。',
  },
  {
    id: 'u_blood_chalice', name: '呪血の聖杯', slot: 'armor', rarity: 'myth',
    stats: { hp: 420, def: 64, atk: 55 },
    uniqueKey: 'self_debuff_power',
    desc: '【固有】敵味方問わず戦場の弱体総数×5%の与ダメ＆吸血を獲得(最大+40%)。',
    lore: '呪詛を恐れず飲み干すことで力に変える禁忌の杯。瘴気に満ちた戦場ほど赤黒く脈動する。',
  },
  {
    id: 'u_twin_resonator', name: '双星共鳴器', slot: 'weapon', rarity: 'myth',
    stats: { atk: 112, spd: 14, crit: 0.08 },
    uniqueKey: 'pet_overdrive',
    desc: '【固有】装着ペットの連動支援技が2回連続発動し威力+55%。',
    lore: '使い魔と装備者の魂波長を完全同期させる真鍮の二重音叉。相棒の一撃が主役級の破壊力へ化ける。',
  },
  {
    id: 'u_frost_prism', name: '砕氷の結晶鏡', slot: 'weapon', rarity: 'epic',
    stats: { atk: 108, pen: 0.14, acc: 0.16 },
    uniqueKey: 'cc_extra_hit',
    desc: '【固有】CC状態の敵へ攻撃時、防御無視の攻撃95%追加ダメージ。',
    lore: '凍てついた対象の脆い亀裂を映し出し、一撃ごとに結晶ごと砕き切る光学鏡剣。',
  },
  {
    id: 'u_aegis_clock', name: '刻守の機鋼盾', slot: 'armor', rarity: 'myth',
    stats: { hp: 520, def: 96, res: 0.16 },
    uniqueKey: 'shield_periodic',
    desc: '【固有】4秒ごとに自身の最大HP12%のシールドを自動生成。',
    lore: 'ゼンマイ時計と防護結界が融合した重装甲。一定拍ごとに傷ついた防壁を自動的に再鋳造する。',
  },
  {
    id: 'u_phantom_cloak', name: '蜃気楼の羽織', slot: 'armor', rarity: 'epic',
    stats: { hp: 310, spd: 16, def: 46 },
    uniqueKey: 'evade_counter_boost',
    desc: '【固有】回避率+14%。回避するたび奥義ゲージ+16＆次撃必中会心。',
    lore: '光の屈折を自在に歪める妖精織の羽織。空を切った敵の懐へ確実に会心の反撃を差し込む。',
  },
  {
    id: 'u_execution_edge', name: '断罪の測量刃', slot: 'weapon', rarity: 'myth',
    stats: { atk: 136, crit: 0.12, critDmg: 0.3 },
    uniqueKey: 'execute_burst',
    desc: '【固有】HP45%未満の敵への与ダメ+40%、撃破でCT即全回復。',
    lore: '敵の残命をミリ単位で測り、臨界線を割った瞬間に一閃で決着をつける処刑用の細剣。',
  },
  {
    id: 'u_echo_pendulum', name: '残響の振り子', slot: 'accessory', rarity: 'epic',
    stats: { spd: 16, atk: 54, crit: 0.06 },
    uniqueKey: 'skill_double_echo',
    desc: '【固有】アクティブ技発動時、35%の確率で威力60%の追加残響発動。',
    lore: '一度振られると必ず二度目の余韻を刻む古時計の振り子。技の軌跡が空中に残り再び敵を襲う。',
  },
  {
    id: 'u_void_compass', name: '虚無の星針', slot: 'accessory', rarity: 'myth',
    stats: { atk: 78, pen: 0.18, critDmg: 0.22 },
    uniqueKey: 'ignore_elem_pen',
    desc: '【固有】属性不利を無効化し、無属性・有利属性攻撃の貫通+25%。',
    lore: 'あらゆる方位を指さぬことで逆に法則の死角を突く黒鉄の羅針盤。',
  },
  {
    id: 'u_venom_vial', name: '万毒の蒸留器', slot: 'accessory', rarity: 'epic',
    stats: { atk: 62, acc: 0.22, hp: 220 },
    uniqueKey: 'dot_accelerate',
    desc: '【固有】攻撃命中時、対象の毒・火傷・浸食の継続ダメを即座に1回追加誘発。',
    lore: '体内の毒液を瞬時に沸騰させる錬金蒸留器。継続ダメージを爆発的瞬間火力へ変える。',
  },
  {
    id: 'u_solar_halo', name: '白銀の偽光輪', slot: 'armor', rarity: 'myth',
    stats: { hp: 460, def: 78, res: 0.2 },
    uniqueKey: 'buff_to_armor',
    desc: '【固有】自身にかかるバフ1種につき防御+15%・被ダメ-6%（最大5種）。',
    lore: '神具の設計図を機械技師が再現した模造光輪。仲間の支援を受けるほど難攻不落の輝きを帯びる。',
  },
  {
    id: 'u_thunder_coil', name: '連環蓄電槍', slot: 'weapon', rarity: 'epic',
    stats: { atk: 118, spd: 14, pen: 0.12 },
    uniqueKey: 'basic_chain_bolt',
    desc: '【固有】通常攻撃が2体同時命中し、毎回自身の奥義ゲージ+8。',
    lore: '真鍮のコイルを幾重にも巻いた長槍。通常の一突きが紫電となって隣の敵へ跳躍する。',
  },
  {
    id: 'u_martyr_plate', name: '殉護の黒鉄鎧', slot: 'armor', rarity: 'epic',
    stats: { hp: 560, def: 86, res: 0.12 },
    uniqueKey: 'low_hp_team_shield',
    desc: '【固有】自身がHP50%未満になった瞬間、味方全体へ最大HP22%盾(戦闘中2回)。',
    lore: '傷跡が増えるほど守護の刻印が赤熱する黒鉄の胸甲。窮地でこそ真価を発揮する。',
  },
  {
    id: 'u_astral_grimoire', name: '星図演算書', slot: 'weapon', rarity: 'myth',
    stats: { atk: 104, spd: 16, acc: 0.16 },
    uniqueKey: 'ult_refund_loop',
    desc: '【固有】奥義発動直後、奥義ゲージを30%保持しスキルCTも1.8秒短縮。',
    lore: '魔導文字と二進数式が同じ頁に記された異形の書。大技の余波を次の詠唱へ即座に還元する。',
  },
]);

export const UNIQUE_EQUIP_MAP = deepFreeze(
  Object.fromEntries(UNIQUE_EQUIPS.map((u) => [u.id, u]))
);

// ペット（装備枠として装着・全12種・パッシブ＋連動支援技）
export const PETS = deepFreeze([
  {
    id: 'pet_ember_fox', name: '熾火狐', element: 'fire', rarity: 'rare',
    stats: { atk: 54, crit: 0.06, spd: 6 },
    trigger: 'on_crit', cd: 3.5,
    skillName: '狐火追撃',
    desc: '【装備者会心時】敵単体に攻撃95%炎追撃＋火傷(5秒)付与。',
    lore: '尾の先に青い炉火を宿す小さな炎狐。主人の会心の一撃に合わせて飛び出し、傷口に火種を落とす。',
  },
  {
    id: 'pet_dew_spirit', name: '雫精ミズチ', element: 'water', rarity: 'rare',
    stats: { hp: 220, def: 32, res: 0.1 },
    trigger: 'on_heal_or_hit', cd: 4.5,
    skillName: '清雫の霧',
    desc: '【装備者回復または被弾時】最もHP割合が低い味方を最大HP9%回復＋弱体1浄化。',
    lore: '透き通る水の膜を纏う小さな龍精。戦場の熱や毒を吸い取り、澄んだ雫として仲間へ還す。',
  },
  {
    id: 'pet_gale_owl', name: '疾風梟', element: 'wind', rarity: 'rare',
    stats: { spd: 14, crit: 0.05, atk: 42 },
    trigger: 'on_skill', cd: 4.0,
    skillName: '風切の羽音',
    desc: '【装備者技発動時】装備者の行動ゲージ+16%＆加速(4秒)。',
    lore: '真鍮の羽飾りを付けた白銀の梟。上空から風向きを読み、主人の次の行動を劇的に早める。',
  },
  {
    id: 'pet_iron_beetle', name: '黒鉄甲虫', element: 'none', rarity: 'rare',
    stats: { hp: 310, def: 58, res: 0.08 },
    trigger: 'on_start_and_periodic', cd: 6.0,
    skillName: '鉄殻展開',
    desc: '【開幕＆6秒毎】装備者へ最大HP14%シールド付与＋挑発維持補助。',
    lore: '歯車の羽を持つ重装機械甲虫。主人の周囲を周回しながら硬質な防護膜を張り続ける。',
  },
  {
    id: 'pet_star_moth', name: '星光蛾', element: 'light', rarity: 'epic',
    stats: { atk: 62, spd: 10, hp: 180 },
    trigger: 'on_ult', cd: 5.0,
    skillName: '星粉散布',
    desc: '【装備者奥義時】味方全体の奥義ゲージ+14＆攻昂(5秒)。',
    lore: '羽の鱗粉が星図のように瞬く光の妖蛾。大技の衝撃に呼応して仲間の星力を一気に満たす。',
  },
  {
    id: 'pet_shadow_crow', name: '冥影烏', element: 'dark', rarity: 'epic',
    stats: { atk: 72, acc: 0.16, pen: 0.08 },
    trigger: 'on_debuff', cd: 3.5,
    skillName: '黒羽の啄み',
    desc: '【装備者弱体付与時】対象へ攻撃110%闇追撃＋毒(6秒)追加。',
    lore: '三つの赤い瞳を持つ漆黒の烏。弱体を受けた敵の隙を見逃さず、容赦なく死印を重ねる。',
  },
  {
    id: 'pet_frost_lynx', name: '氷晶山猫', element: 'water', rarity: 'epic',
    stats: { spd: 12, acc: 0.18, atk: 58 },
    trigger: 'on_break', cd: 4.0,
    skillName: '凍牙連襲',
    desc: '【敵ブレイク時】対象へ攻撃165%氷追撃＋凍結(1.8秒)延長。',
    lore: '氷霧の結晶を鬣に宿す俊敏な山猫。体勢を崩した獲物へ音もなく跳躍し、完全封殺を決める。',
  },
  {
    id: 'pet_magma_drake', name: '熔岩幼竜', element: 'fire', rarity: 'myth',
    stats: { atk: 88, hp: 240, critDmg: 0.22 },
    trigger: 'on_skill', cd: 4.2,
    skillName: '幼竜の爆炎息',
    desc: '【装備者技発動時】敵全体へ攻撃115%炎ブレス＋火傷中なら爆燃起爆。',
    lore: 'まだ小さな体躯に古竜並みの熔岩袋を秘めた幼竜。主人の掛け声一つで豪快な爆炎を吐き出す。',
  },
  {
    id: 'pet_chrono_hare', name: '時針兎', element: 'none', rarity: 'myth',
    stats: { spd: 20, acc: 0.14, hp: 200 },
    trigger: 'on_start_and_periodic', cd: 5.5,
    skillName: '懐中時計の鐘',
    desc: '【開幕＆5.5秒毎】味方全員のスキルCT-0.8秒＆敵先頭の行動ゲージ-12%。',
    lore: '耳が長針と短針になった白兎型のからくり精霊。鐘を鳴らすたび戦場の刻が味方へ傾く。',
  },
  {
    id: 'pet_seraph_orb', name: '白銀天球機', element: 'light', rarity: 'myth',
    stats: { hp: 340, def: 64, res: 0.18 },
    trigger: 'on_heal_or_hit', cd: 4.0,
    skillName: '聖光障壁波',
    desc: '【回復または被弾時】味方全体へ最大HP10%の聖盾＆HP6%回復。',
    lore: '聖律殿で奉納された自律浮遊天球。危機を感知すると即座に幾何光膜を広げて部隊全体を包む。',
  },
  {
    id: 'pet_abyss_hound', name: '深淵猟犬', element: 'dark', rarity: 'myth',
    stats: { atk: 96, crit: 0.1, pen: 0.14 },
    trigger: 'on_crit', cd: 3.0,
    skillName: '影噛み処刑',
    desc: '【装備者会心時】敵単体に攻撃135%闇追撃＋装備者をダメージ35%分吸血回復。',
    lore: '影そのもので編み上げられた猟犬。獲物の血と魔力を啜り、主人の傷まで即座に縫い合わせる。',
  },
  {
    id: 'pet_sylph_butterfly', name: '翠嵐蝶', element: 'wind', rarity: 'myth',
    stats: { spd: 18, atk: 74, critDmg: 0.18 },
    trigger: 'on_ult', cd: 4.5,
    skillName: '嵐鱗の共鳴',
    desc: '【装備者奥義時】味方全体に見切(5秒)・鋭眼(6秒)・行動ゲージ+18%。',
    lore: '風車の光を反射する巨大な翠の蝶。大技の後に舞う鱗粉が部隊全員へ完璧な追い風をもたらす。',
  },
]);

export const PET_MAP = deepFreeze(
  Object.fromEntries(PETS.map((p) => [p.id, p]))
);

// 汎用アビリティ（全18種・どのキャラにも2枠まで自由付け替え）
export const GENERIC_ABILITIES = deepFreeze([
  { id: 'ga_vanguard', name: '先制の機略', cost: 0, unlock: '初期', desc: '戦闘開始時、行動ゲージ+24%・奥義ゲージ+15。', mod: { startAtb: 24, startUlt: 15 }, lore: '敵より一歩先に盤面へ干渉するための基本戦術律。' },
  { id: 'ga_pierce', name: '装甲貫徹', cost: 0, unlock: '初期', desc: '防御貫通+16%・攻撃+8%。', mod: { pen: 0.16, atkPct: 0.08 }, lore: '硬質な機械装甲や竜鱗の継ぎ目を正確に射抜く技法。' },
  { id: 'ga_fortress', name: '不動の城壁', cost: 0, unlock: '初期', desc: '最大HP+14%・防御+14%・被ダメ-6%。', mod: { hpPct: 0.14, defPct: 0.14, dmgCut: 0.06 }, lore: '重心を地に落とし、あらゆる衝撃を逸らす防御心得。' },
  { id: 'ga_keen', name: '急所見切り', cost: 0, unlock: '初期', desc: '会心率+11%・会心ダメージ+22%。', mod: { crit: 0.11, critDmg: 0.22 }, lore: '敵の呼吸の切れ目を捉えて致命の一撃を叩き込む。' },
  { id: 'ga_haste', name: '星律加速', cost: 0, unlock: '初期', desc: '速度+12%・スキルCT回復+10%。', mod: { spdPct: 0.12, cdRate: 0.1 }, lore: '天体儀の刻に動作を同期させ、手数を極限まで高める。' },
  { id: 'ga_hexer', name: '呪印浸透', cost: 0, unlock: '初期', desc: '異常命中+24%・弱体持続+1.2秒。', mod: { acc: 0.24, debuffDurAdd: 1.2 }, lore: '高い耐性を持つ覇者へも確実に弱体を染み込ませる技術。' },
  { id: 'ga_purify', name: '明鏡止水', cost: 0, unlock: '領域1-5 第一炉心殿', desc: '異常耐性+28%・毎秒最大HPの1.8%再生。', mod: { res: 0.28, regenPct: 0.018 }, lore: '心を静め、呪詛も傷も自らの呼吸だけで払い落とす。' },
  { id: 'ga_vampire', name: '渇血の理', cost: 0, unlock: '領域2-5 星海音楽堂', desc: '与ダメージの12%をHP吸収。', mod: { drain: 0.12 }, lore: '攻撃そのものを生存手段へ変換する獣と魔の闘法。' },
  { id: 'ga_breaker', name: '詠唱狩り', cost: 0, unlock: '領域3-5 古樹頂上巣', desc: '詠唱中・崩壊中の敵への与ダメ+28%、ブレイク力+1。', mod: { vsBreakCast: 0.28, breakAdd: 1 }, lore: '大技を構える強敵の隙を的確に突き崩す破術式。' },
  { id: 'ga_medic', name: '慈愛の回路', cost: 0, unlock: '試練：蒼氷単色試練', desc: '回復量+20%・シールド量+18%。', mod: { healPct: 0.2, shieldPct: 0.18 }, lore: '癒やしと防壁の効率を極限まで引き上げる聖律演算。' },
  { id: 'ga_ult_surge', name: '極光充填', cost: 0, unlock: '領域4-5 白銀至聖所', desc: '奥義ゲージ獲得+26%・奥義威力+16%。', mod: { ultRate: 0.26, ultDmgPct: 0.16 }, lore: '魔力炉心の回転数を上げ、奥義を連発可能にする回路。' },
  { id: 'ga_thorns', name: '荊棘の返礼', cost: 0, unlock: '試練：紅蓮単色試練', desc: '被弾時、防御60%の反撃ダメージを与え自身の奥義+4。', mod: { thornsDef: 0.6, hitUlt: 4 }, lore: '受けた暴力をそのまま倍の棘にして返す反撃陣。' },
  { id: 'ga_execute', name: '追討の牙', cost: 0, unlock: '試練：翠嵐単色試練', desc: 'HP50%未満の敵への与ダメ+26%・会心率+10%。', mod: { executeBonus: 0.26, executeCrit: 0.1 }, lore: '弱った獲物を確実に仕留め切る容赦なき追撃術。' },
  { id: 'ga_pet_bond', name: '使い魔同調', cost: 0, unlock: '試練：竜獣咆哮試練', desc: '装着ペットの能力+35%・連動支援技の威力+45%。', mod: { petBoost: 0.45 }, lore: '装備したペットと意識を直結し、連携を完成させる契約式。' },
  { id: 'ga_dot_lord', name: '腐食増幅', cost: 0, unlock: '覇者：紅蓮機神ヴァルガ', desc: '付与する火傷・毒・浸食の継続ダメージ+40%。', mod: { dotPct: 0.4 }, lore: '継続ダメージの燃焼・腐食反応を触媒で劇的に加速する。' },
  { id: 'ga_last_stand', name: '不屈の楔', cost: 0, unlock: '覇者：白銀律法神アストラ', desc: '戦闘中1回、致死ダメージをHP25%で耐え3秒間被ダメ-50%。', mod: { cheatDeath: 0.25 }, lore: '滅びの淵に楔を打ち込み、必ず一度は踏み留まる執念。' },
  { id: 'ga_rainbow', name: '万象適応', cost: 0, unlock: '試練：光闇交錯試練', desc: '属性相性の有利倍率+15%・不利軽減+15%。', mod: { elemMastery: 0.15 }, lore: '六属性すべての脈動を読み解き、有利をさらに伸ばす理。' },
  { id: 'ga_overload', name: '臨界演算', cost: 0, unlock: '五柱の儀 制覇', desc: '全与ダメ+22%・速度+10%（代わりに被ダメ+10%）。', mod: { dmgPct: 0.22, spdPct: 0.1, takenAdd: 0.1 }, lore: '安全弁を外して演算炉を臨界運転させる究極の攻撃思想。' },
]);

export const GENERIC_ABILITY_MAP = deepFreeze(
  Object.fromEntries(GENERIC_ABILITIES.map((g) => [g.id, g]))
);

// 刻印（ハクスラ厳選パーツ・3枠・6系統）
export const ENGRAVE_TYPES = deepFreeze([
  { id: 'eng_blade', name: '鋭刃刻印', mainKey: 'atk', mainBase: 36, desc: '攻撃特化の精密刻印' },
  { id: 'eng_aegis', name: '堅牢刻印', mainKey: 'hp', mainBase: 210, desc: '生命・耐久特化の刻印' },
  { id: 'eng_chrono', name: '迅刻刻印', mainKey: 'spd', mainBase: 9, desc: '速度・行動順特化の刻印' },
  { id: 'eng_prism', name: '穿光刻印', mainKey: 'pen', mainBase: 0.08, desc: '防御貫通特化の刻印' },
  { id: 'eng_crit', name: '星眼刻印', mainKey: 'crit', mainBase: 0.06, desc: '会心率特化の刻印' },
  { id: 'eng_hex', name: '呪律刻印', mainKey: 'acc', mainBase: 0.11, desc: '異常命中特化の刻印' },
]);

// 紋章（4枠盤面・6系統セット共鳴）
export const CREST_SETS = deepFreeze([
  {
    id: 'crest_inferno', name: '業火紋章', color: '#E84A27',
    set2: '攻撃+14%・火傷威力+25%',
    set4: '火傷状態の敵へ与ダメ+25%、スキル命中時に火傷を確率爆燃',
    mod2: { atkPct: 0.14, dotPct: 0.25 },
    mod4: { vsBurnDmg: 0.25, skillAutoDetonate: true },
    lore: '紅蓮機鋼域の炉壁に刻まれていた炎の共鳴図形。四枚揃うと業火が連鎖する。',
  },
  {
    id: 'crest_glacier', name: '氷結紋章', color: '#3898B8',
    set2: '異常命中+20%・速度+8%',
    set4: '敵をブレイクまたはCC付与時、味方全体の行動ゲージ+14%＆回復6%',
    mod2: { acc: 0.2, spdPct: 0.08 },
    mod4: { ccTeamBoost: true },
    lore: '蒼穹星海廊の氷柱に浮かび上がる六角星図。戦場の敵を静かに凍てつかせる。',
  },
  {
    id: 'crest_mecha', name: '機甲紋章', color: '#3A7D7C',
    set2: '防御+20%・HP+12%',
    set4: '戦闘開始時＆8秒毎に最大HP16%の盾を展開、盾維持中は与ダメ+18%',
    mod2: { defPct: 0.2, hpPct: 0.12 },
    mod4: { periodicShield: 0.16, shieldDmgBonus: 0.18 },
    lore: '古機械の制御盤から写し取られた真鍮幾何紋。鉄壁と反攻を両立させる。',
  },
  {
    id: 'crest_astral', name: '星霊紋章', color: '#F2C96B',
    set2: '奥義獲得+20%・回復/盾+15%',
    set4: '奥義発動時、味方全員のスキルCT-1.6秒＆与ダメ+14%(6秒)',
    mod2: { ultRate: 0.2, healPct: 0.15, shieldPct: 0.15 },
    mod4: { ultTeamCd: 1.6, ultTeamDmg: 0.14 },
    lore: '白銀聖律殿の天井星図を模した黄金紋章。奥義の循環を飛躍的に高める。',
  },
  {
    id: 'crest_abyss', name: '冥蝕紋章', color: '#9D62E8',
    set2: '貫通+14%・吸血+8%',
    set4: '敵の弱体1種につき与ダメ+9%（最大+45%）＆会心率+12%',
    mod2: { pen: 0.14, drain: 0.08 },
    mod4: { debuffDmgPer: 0.09, crit: 0.12 },
    lore: '冥淵の竜骨に刻まれた禁忌の幾何学。弱り切った獲物へ容赦なく牙を立てる。',
  },
  {
    id: 'crest_zero', name: '零律紋章', color: '#EFECE4',
    set2: '会心率+10%・会心ダメ+22%',
    set4: '3回行動するたびに次の一撃が防御50%無視＆ダメージ1.45倍',
    mod2: { crit: 0.1, critDmg: 0.22 },
    mod4: { every3Burst: 1.45 },
    lore: '零式虚空枢に浮かぶ純白の測量環。正確な拍動ごとに理外の破壊力を解放する。',
  },
]);

export const CREST_SET_MAP = deepFreeze(
  Object.fromEntries(CREST_SETS.map((c) => [c.id, c]))
);

// 刺青（1枠・ハイリスク・ハイリターンの禁忌特化文様・全10種）
export const TATTOOS = deepFreeze([
  {
    id: 'tat_blood_snake', name: '狂血の双蛇', unlock: '初期',
    merit: '与ダメ+34%・吸血+16%',
    demerit: '被ダメ+20%',
    mod: { dmgPct: 0.34, drain: 0.16, takenAdd: 0.2 },
    lore: '朱の顔料で背に刻む双頭の蛇。命を削る危うさと引き換えに、圧倒的な破壊と吸血力を得る。',
  },
  {
    id: 'tat_silent_chain', name: '静寂の縛鎖', unlock: '初期',
    merit: 'スキルCT-30%・異常命中+30%・CC時間+0.6秒',
    demerit: '通常攻撃ダメ-40%',
    mod: { cdRate: 0.3, acc: 0.3, ccDurBonus: 0.6, basicPenalty: -0.4 },
    lore: '手首から鎖骨へ走る漆黒の鎖文様。通常攻撃を捨てて技と妨害の回転率へ全振りする。',
  },
  {
    id: 'tat_iron_oath', name: '鋼核の誓印', unlock: '初期',
    merit: '最大HP+35%・被ダメ-22%・味方被ダメ肩代わり15%',
    demerit: '速度-18%',
    mod: { hpPct: 0.35, dmgCut: 0.22, coverTeam: 0.15, spdPct: -0.18 },
    lore: '胸郭の中心に打つ重鉄の誓印。俊敏さを差し出し、仲間を護る不沈の要塞と化す。',
  },
  {
    id: 'tat_glass_prism', name: '硝子星芒', unlock: '領域2-5 星海音楽堂',
    merit: '会心率+26%・会心ダメ+55%・貫通+18%',
    demerit: '最大HP-25%',
    mod: { crit: 0.26, critDmg: 0.55, pen: 0.18, hpPct: -0.25 },
    lore: '砕けやすい硝子結晶を模した極彩の文様。一撃必殺の極致を極める背水のアタッカー専用。',
  },
  {
    id: 'tat_twin_wedge', name: '双星の楔', unlock: '領域3-5 古樹頂上巣',
    merit: '奥義威力+48%・奥義獲得+35%',
    demerit: 'アクティブ技CT+25%',
    mod: { ultDmgPct: 0.48, ultRate: 0.35, cdRate: -0.25 },
    lore: '星図の二極を皮膚へ直結させる術印。通常技を抑え、超威力の奥義連打に特化する。',
  },
  {
    id: 'tat_plague_rose', name: '瘴薔薇の印', unlock: '試練：零律無属試練',
    merit: '継続ダメ+65%・弱体持続+2.5秒',
    demerit: '直接攻撃ダメ-20%',
    mod: { dotPct: 0.65, debuffDurAdd: 2.5, directPenalty: -0.2 },
    lore: '紫黒の棘が腕を這う毒薔薇の刺青。直撃ではなく火傷・毒・浸食の総量で敵を溶かし切る。',
  },
  {
    id: 'tat_sanctum_wing', name: '献身の白翼', unlock: '試練：機神同盟試練',
    merit: '回復量+42%・シールド量+38%',
    demerit: '与ダメ-35%',
    mod: { healPct: 0.42, shieldPct: 0.38, dmgPct: -0.35 },
    lore: '攻撃の衝動を封じることで純粋な治癒と守護の光だけを極限まで増幅させる白銀文様。',
  },
  {
    id: 'tat_gale_flash', name: '刹那の疾風紋', unlock: '覇者：深淵氷竜レグナス',
    merit: '開幕20秒間、速度+45%・与ダメ+30%',
    demerit: '20秒経過後、速度-15%',
    mod: { openingBurst: { sec: 20, spd: 0.45, dmg: 0.3, afterSpd: -0.15 } },
    lore: '短期決戦・30秒試練を制するために生まれた燃え尽き型の疾風刺青。',
  },
  {
    id: 'tat_beast_contract', name: '従魔同化の印', unlock: '覇者：翠嵐の双翼ガルダ',
    merit: '装着ペットの能力2倍＆連動技CT-40%',
    demerit: '自身の基礎防御-18%',
    mod: { petDouble: true, defPct: -0.18 },
    lore: '使い魔と同じ紋様を自らの肌にも刻み、主従の境界を越えた超連動を引き起こす。',
  },
  {
    id: 'tat_void_eye', name: '虚空の開眼', unlock: '五柱の儀 制覇',
    merit: '全攻撃が防御35%無視・状態異常完全耐性+45%',
    demerit: '受ける回復量-30%',
    mod: { pen: 0.35, res: 0.45, healTakenPenalty: -0.3 },
    lore: '額の奥に虚無の瞳を宿す最終禁忌。癒やしを拒む代わりに敵のあらゆる法則と防御を穿つ。',
  },
]);

export const TATTOO_MAP = deepFreeze(
  Object.fromEntries(TATTOOS.map((t) => [t.id, t]))
);
