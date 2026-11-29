// 敵24種（通常16・ボス8、レアリティなし、カタカナ/漢字、全6属性・全7種族・全6ロール網羅、技2種）
// ※技詳細は必ず1行、紹介文（codexLore）は図鑑タブ限定・必ず2行（\n区切り・各行28文字以内）

export const ENEMIES = [
  // ===== 通常敵 (16種) =====
  {
    id: 'e_ash_knight', name: '灰燼の騎士', element: 'fire', race: 'human', role: 'tank', isBoss: false,
    stats: { hp: 1180, atk: 105, def: 122, spd: 94, crit: 8 },
    skills: [
      { name: '焦熱盾打', scope: 'single', cd: 0, mul: 1.00, stat: 'atk', desc: '単体にATK100%ダメ。' },
      { name: '灰壁展開', scope: 'self', cd: 3, shieldMul: 1.15, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 4 }, desc: '自身にDEF115%障壁＋挑発。' }
    ],
    codexLore: '燃え落ちた城砦の灰を鎧に纏う無言の重装兵。\n隊列の最前に立ち塞がり、挑む者の刃を受け止める。'
  },
  {
    id: 'e_ember_drake', name: '火蜥蜴竜', element: 'fire', race: 'dragon', role: 'dealer', isBoss: false,
    stats: { hp: 960, atk: 144, def: 80, spd: 110, crit: 14 },
    skills: [
      { name: '火球吐息', scope: 'single', cd: 0, mul: 1.05, stat: 'atk', effect: { status: 'burn', chance: 0.40, dur: 4 }, desc: '単体にATK105%ダメ＋燃焼。' },
      { name: '灼熱薙払', scope: 'row', cd: 3, mul: 1.38, stat: 'atk', effect: { status: 'burn', chance: 0.60, dur: 4 }, desc: '一列にATK138%ダメ＋燃焼。' }
    ],
    codexLore: '溶岩の裂け目に群れを成す紅鱗の亜竜。\n縄張りに踏み入った者へ容赦なく火の粉を浴びせる。'
  },
  {
    id: 'e_ice_ogre', name: '氷鬼', element: 'water', race: 'demon', role: 'tank', isBoss: false,
    stats: { hp: 1240, atk: 112, def: 118, spd: 92, crit: 10 },
    skills: [
      { name: '氷柱砕き', scope: 'single', cd: 0, mul: 1.06, stat: 'atk', desc: '単体にATK106%ダメ。' },
      { name: '凍てつく咆哮', scope: 'row', cd: 3, mul: 1.25, stat: 'atk', effect: { status: 'freeze', chance: 0.45, dur: 2.2 }, desc: '一列にATK125%ダメ＋凍結。' }
    ],
    codexLore: '万年雪の渓谷に棲む蒼肌の巨鬼。\n凍りついた大木を棍棒代わりに振るい、進軍を阻む。'
  },
  {
    id: 'e_tide_spirit', name: '潮騒の精', element: 'water', race: 'fairy', role: 'healer', isBoss: false,
    stats: { hp: 920, atk: 108, def: 86, spd: 114, crit: 8 },
    skills: [
      { name: '水沫弾', scope: 'single', cd: 0, mul: 0.95, stat: 'atk', desc: '単体にATK95%ダメ。' },
      { name: '蒼波の癒し', scope: 'ally_all', cd: 3, healMul: 1.15, stat: 'atk', desc: '敵全体をATK115%回復。' }
    ],
    codexLore: '海底神殿の周辺を漂う澄んだ水の精霊。\n仲間が傷つくと満ち潮のように魔力を注いで癒やす。'
  },
  {
    id: 'e_aqua_hound', name: '水鏡の猟犬', element: 'water', race: 'beast', role: 'cc', isBoss: false,
    stats: { hp: 940, atk: 128, def: 82, spd: 122, crit: 14 },
    skills: [
      { name: '氷牙襲', scope: 'single', cd: 0, mul: 1.02, stat: 'atk', desc: '単体にATK102%ダメ。' },
      { name: '霧氷縛り', scope: 'single', cd: 3, mul: 1.40, stat: 'atk', effect: { status: 'freeze', chance: 0.65, dur: 2.5 }, desc: '単体にATK140%ダメ＋65%凍結。' }
    ],
    codexLore: '鏡のような水面を音もなく駆ける蒼毛の猟犬。\n獲物の脚を冷気で凍らせ、動きを封じる狩りを行う。'
  },
  {
    id: 'e_gale_archer', name: '旋風射手', element: 'wind', race: 'human', role: 'dealer', isBoss: false,
    stats: { hp: 860, atk: 148, def: 72, spd: 126, crit: 18 },
    skills: [
      { name: '風切矢', scope: 'single', cd: 0, mul: 1.04, stat: 'atk', desc: '単体にATK104%の矢撃。' },
      { name: '嵐雨射撃', scope: 'area', cd: 3, mul: 1.32, stat: 'atk', desc: '3体にATK132%の連射。' }
    ],
    codexLore: '断崖の砦を守る熟練の長弓兵。\n気流を読み切った矢は盾のわずかな隙間を正確に射抜く。'
  },
  {
    id: 'e_sylvan_imp', name: '翠霧の小妖', element: 'wind', race: 'fairy', role: 'buffer', isBoss: false,
    stats: { hp: 880, atk: 106, def: 78, spd: 128, crit: 10 },
    skills: [
      { name: '木の葉針', scope: 'single', cd: 0, mul: 0.94, stat: 'atk', desc: '単体にATK94%ダメ。' },
      { name: '疾風の笛', scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'spdUp', chance: 1.0, dur: 4 }, desc: '敵全体へ速度↑を付与。' }
    ],
    codexLore: '迷いの森でいたずらを仕掛ける風の小妖精。\n軽快な笛の音で周囲の魔獣を勢いづけ、歩調を早める。'
  },
  {
    id: 'e_gale_wolf', name: '疾風狼', element: 'wind', race: 'beast', role: 'dealer', isBoss: false,
    stats: { hp: 920, atk: 142, def: 76, spd: 130, crit: 18 },
    skills: [
      { name: '裂風爪', scope: 'single', cd: 0, mul: 1.06, stat: 'atk', desc: '単体にATK106%ダメ。' },
      { name: '牙の旋風', scope: 'row', cd: 3, mul: 1.40, stat: 'atk', desc: '一列にATK140%ダメ。' }
    ],
    codexLore: '広大な平原を嵐のように駆け抜ける碧眼の魔狼。\n単独でも油断ならない俊足を誇り、鋭い爪で切り裂く。'
  },
  {
    id: 'e_sun_warden', name: '聖域衛士', element: 'light', race: 'god', role: 'buffer', isBoss: false,
    stats: { hp: 1120, atk: 120, def: 108, spd: 108, crit: 10 },
    skills: [
      { name: '光槍突き', scope: 'single', cd: 0, mul: 1.02, stat: 'atk', desc: '単体にATK102%ダメ。' },
      { name: '栄光の聖歌', scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'atkUp', chance: 1.0, dur: 4 }, desc: '敵全体へ攻撃↑を付与。' }
    ],
    codexLore: '白亜の神殿門を昼夜問わず守る下級神使。\n荘厳な聖歌を響かせ、戦列の士気と闘志を奮い立たせる。'
  },
  {
    id: 'e_prism_golem', name: '白光機兵', element: 'light', race: 'machine', role: 'healer', isBoss: false,
    stats: { hp: 1100, atk: 112, def: 114, spd: 102, crit: 8 },
    skills: [
      { name: '収束光線', scope: 'single', cd: 0, mul: 0.98, stat: 'atk', desc: '単体にATK98%ダメ。' },
      { name: '修復光波', scope: 'ally_row', cd: 3, healMul: 1.25, stat: 'atk', shieldMul: 0.40, desc: '敵前衛をATK125%回復＋障壁。' }
    ],
    codexLore: '光学結晶を動力炉に据えた自律支援機兵。\n破損した僚機の装甲を修復光波で瞬時に溶着し直す。'
  },
  {
    id: 'e_shadow_mage', name: '黒衣の呪術師', element: 'dark', race: 'human', role: 'debuffer', isBoss: false,
    stats: { hp: 890, atk: 138, def: 78, spd: 118, crit: 12 },
    skills: [
      { name: '呪詛弾', scope: 'single', cd: 0, mul: 1.00, stat: 'atk', effect: { status: 'poison', chance: 0.45, dur: 4 }, desc: '単体にATK100%ダメ＋猛毒。' },
      { name: '衰弱の刻印', scope: 'area', cd: 3, mul: 1.24, stat: 'atk', effect: { status: 'defDown', chance: 0.70, dur: 4 }, desc: '3体にATK124%ダメ＋防御↓。' }
    ],
    codexLore: '禁書庫の奥で禁呪を紐解き続けた黒衣の術士。\n戦場に立つ者の筋力と守りを蝕む冷たい呪いを操る。'
  },
  {
    id: 'e_abyss_imp', name: '深淵の道化', element: 'dark', race: 'demon', role: 'cc', isBoss: false,
    stats: { hp: 950, atk: 130, def: 82, spd: 121, crit: 14 },
    skills: [
      { name: '影の礫', scope: 'single', cd: 0, mul: 1.02, stat: 'atk', effect: { status: 'blind', chance: 0.45, dur: 4 }, desc: '単体にATK102%ダメ＋暗闇。' },
      { name: '狂笑の呪縛', scope: 'row', cd: 3, mul: 1.30, stat: 'atk', effect: { status: 'silence', chance: 0.60, dur: 3.5 }, desc: '一列にATK130%ダメ＋沈黙。' }
    ],
    codexLore: '歪んだ白仮面を被って踊る魔界の道化師。\n甲高い笑い声で術者の詠唱を乱し、戦列をかき回す。'
  },
  {
    id: 'e_void_serpent', name: '冥竜の子', element: 'dark', race: 'dragon', role: 'debuffer', isBoss: false,
    stats: { hp: 1060, atk: 142, def: 94, spd: 112, crit: 14 },
    skills: [
      { name: '冥毒牙', scope: 'single', cd: 0, mul: 1.06, stat: 'atk', effect: { status: 'poison', chance: 0.50, dur: 4 }, desc: '単体にATK106%ダメ＋猛毒。' },
      { name: '黒霧の吐息', scope: 'all', cd: 3, mul: 1.26, stat: 'atk', effect: { status: 'atkDown', chance: 0.65, dur: 4 }, desc: '全体にATK126%ダメ＋攻撃↓。' }
    ],
    codexLore: '常夜の渓谷に巣食う漆黒鱗の幼竜。\n周囲の光を吸い込む霧を吐き、敵の腕力を静かに奪う。'
  },
  {
    id: 'e_iron_sentry', name: '鋼鉄歩哨', element: 'none', race: 'machine', role: 'tank', isBoss: false,
    stats: { hp: 1320, atk: 108, def: 136, spd: 90, crit: 6 },
    skills: [
      { name: '鉄拳打', scope: 'single', cd: 0, mul: 1.05, stat: 'def', desc: '単体にDEF105%打撃。' },
      { name: '防盾起動', scope: 'self', cd: 3, shieldMul: 1.30, stat: 'def', effect: { status: 'defUp', chance: 1.0, dur: 5 }, desc: '自身にDEF130%障壁＋防御↑。' }
    ],
    codexLore: '旧時代の回廊を今も巡回し続ける無口な鋼鉄人形。\n侵入者を完全に排除するまで歩みを止めることはない。'
  },
  {
    id: 'e_clock_drone', name: '歯車偵察機', element: 'none', race: 'machine', role: 'debuffer', isBoss: false,
    stats: { hp: 870, atk: 126, def: 86, spd: 132, crit: 14 },
    skills: [
      { name: '針射撃', scope: 'single', cd: 0, mul: 1.00, stat: 'atk', desc: '単体にATK100%ダメ。' },
      { name: '照準固定', scope: 'single', cd: 2, mul: 1.22, stat: 'atk', effect: { status: 'defDown', chance: 0.85, dur: 5 }, desc: '単体にATK122%ダメ＋85%防御↓。' }
    ],
    codexLore: '真鍮の羽を高速振動させて浮遊する小型偵察機。\n標的の弱点を刻印し、後続の砲撃を精密に誘導する。'
  },
  {
    id: 'e_silver_stag', name: '白銀鹿', element: 'light', race: 'beast', role: 'buffer', isBoss: false,
    stats: { hp: 1040, atk: 122, def: 96, spd: 120, crit: 12 },
    skills: [
      { name: '角突き', scope: 'single', cd: 0, mul: 1.04, stat: 'atk', desc: '単体にATK104%ダメ。' },
      { name: '聖角の輝き', scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'critUp', chance: 1.0, dur: 5 }, desc: '敵全体に会心↑を付与。' }
    ],
    codexLore: '聖森の朝霧に紛れて姿を現す神聖な巨鹿。\n白銀の角が放つ光は、同行する獣たちの闘志を燃やす。'
  },

  // ===== ボス敵 (8種：ブレイクゲージ＆フェーズ閾値搭載) =====
  {
    id: 'b_crimson_wyrm', name: '紅蓮古竜ヴァルム', element: 'fire', race: 'dragon', role: 'dealer', isBoss: true,
    breakMax: 100, phaseThresholds: [0.65, 0.30],
    stats: { hp: 4600, atk: 205, def: 138, spd: 112, crit: 18 },
    skills: [
      { name: '業炎の爪撃', scope: 'row', cd: 0, mul: 1.28, stat: 'atk', effect: { status: 'burn', chance: 0.60, dur: 4 }, desc: '一列にATK128%ダメ＋燃焼。' },
      { name: '終焔メテオ', scope: 'all', cd: 3, mul: 1.82, stat: 'atk', effect: { status: 'burn', chance: 0.85, dur: 5 }, desc: '全体にATK182%隕石炎＋85%燃焼。' }
    ],
    codexLore: '紅蓮の尖塔の頂に君臨する太古の火竜。\n翼の一振りで溶岩の嵐を呼び、挑む者の覚悟を焼き試す。'
  },
  {
    id: 'b_abyss_kraken', name: '深海覇王クラーク', element: 'water', race: 'demon', role: 'cc', isBoss: true,
    breakMax: 110, phaseThresholds: [0.65, 0.30],
    stats: { hp: 4950, atk: 192, def: 146, spd: 108, crit: 14 },
    skills: [
      { name: '渦潮触手', scope: 'area', cd: 0, mul: 1.22, stat: 'atk', effect: { status: 'freeze', chance: 0.40, dur: 2.2 }, desc: '3体にATK122%ダメ＋凍結。' },
      { name: '大津波氷牢', scope: 'all', cd: 3, mul: 1.72, stat: 'atk', effect: { status: 'freeze', chance: 0.65, dur: 2.8 }, atbCut: 160, desc: '全体にATK172%＋凍結＋ATB削減。' }
    ],
    codexLore: '蒼氷の書架を水底へ沈めた深海の巨魔。\n冷たい触腕で獲物の自由を奪い、暗い海の底へ引き込む。'
  },
  {
    id: 'b_tempest_queen', name: '嵐妃シルフィーナ', element: 'wind', race: 'fairy', role: 'buffer', isBoss: true,
    breakMax: 95, phaseThresholds: [0.65, 0.30],
    stats: { hp: 4300, atk: 196, def: 124, spd: 132, crit: 20 },
    skills: [
      { name: '翠嵐の舞', scope: 'row', cd: 0, mul: 1.24, stat: 'atk', desc: '一列にATK124%の疾風斬。' },
      { name: '天蓋の竜巻', scope: 'all', cd: 3, mul: 1.76, stat: 'atk', effect: { status: 'spdUp', chance: 1.0, dur: 5 }, selfBuff: true, desc: '全体にATK176%ダメ＋自身速度↑。' }
    ],
    codexLore: '吹き荒れる大気そのものを王冠とする妖精女王。\n緩急自在の暴風を操り、戦場の主導権を完全に支配する。'
  },
  {
    id: 'b_solar_archon', name: '太陽審判官ソリス', element: 'light', race: 'god', role: 'healer', isBoss: true,
    breakMax: 115, phaseThresholds: [0.60, 0.25],
    stats: { hp: 5100, atk: 198, def: 152, spd: 116, crit: 16 },
    skills: [
      { name: '断罪の光槍', scope: 'single', cd: 0, mul: 1.55, stat: 'atk', desc: '単体にATK155%の聖槍。' },
      { name: '白昼の審判', scope: 'all', cd: 3, mul: 1.78, stat: 'atk', selfHeal: 0.08, desc: '全体にATK178%＋自身HP8%再生。' }
    ],
    codexLore: '黄金の光輪を背負い聖堂に臨む厳格な審判神。\n濁りなき裁きの光で侵入者を照らし、偽りの力を焼き払う。'
  },
  {
    id: 'b_eclipse_lord', name: '蝕王ノクターン', element: 'dark', race: 'god', role: 'debuffer', isBoss: true,
    breakMax: 120, phaseThresholds: [0.65, 0.30],
    stats: { hp: 5300, atk: 212, def: 148, spd: 120, crit: 18 },
    skills: [
      { name: '黒蝕の波動', scope: 'area', cd: 0, mul: 1.30, stat: 'atk', effect: { status: 'defDown', chance: 0.70, dur: 5 }, desc: '3体にATK130%ダメ＋防御↓。' },
      { name: '終夜レクイエム', scope: 'all', cd: 3, mul: 1.92, stat: 'atk', effect: { status: 'poison', chance: 0.85, dur: 5 }, desc: '全体にATK192%ダメ＋85%猛毒。' }
    ],
    codexLore: '星骸の玉座に坐す静謐なる暗黒の王。\n光を呑む黒蝕の領域を広げ、命の灯を静かに摘み取る。'
  },
  {
    id: 'b_omega_titan', name: '機神オメガ零号', element: 'none', race: 'machine', role: 'tank', isBoss: true,
    breakMax: 130, phaseThresholds: [0.65, 0.30],
    stats: { hp: 5800, atk: 188, def: 178, spd: 102, crit: 14 },
    skills: [
      { name: '重粒子砲', scope: 'row', cd: 0, mul: 1.32, stat: 'atk', desc: '一列にATK132%の貫通砲撃。' },
      { name: '軌道衛星照射', scope: 'all', cd: 3, mul: 1.88, stat: 'atk', shieldSelf: 0.80, desc: '全体にATK188%照射＋自身障壁。' }
    ],
    codexLore: '失われた超文明が最終防衛用に建造した巨神機。\n厚い装甲をブレイクしない限りその砲門は決して止まない。'
  },
  {
    id: 'b_behemoth_king', name: '覇獣王ガルーダ', element: 'wind', race: 'beast', role: 'dealer', isBoss: true,
    breakMax: 105, phaseThresholds: [0.65, 0.30],
    stats: { hp: 4800, atk: 222, def: 132, spd: 128, crit: 24 },
    skills: [
      { name: '烈空裂爪', scope: 'single', cd: 0, mul: 1.62, stat: 'atk', desc: '単体にATK162%の超速裂爪。' },
      { name: '天衝暴風撃', scope: 'all', cd: 3, mul: 1.96, stat: 'atk', effect: { status: 'stun', chance: 0.45, dur: 2.0 }, desc: '全体にATK196%ダメ＋45%気絶。' }
    ],
    codexLore: '雲海の高みを統べる黄金翼の獣王。\n獲物を定めた急降下の一撃は、城壁すら紙のように裂く。'
  },
  {
    id: 'b_mirror_emperor', name: '鏡界皇帝アウロラ', element: 'none', race: 'human', role: 'dealer', isBoss: true,
    breakMax: 125, phaseThresholds: [0.70, 0.35],
    stats: { hp: 5600, atk: 218, def: 156, spd: 124, crit: 22 },
    skills: [
      { name: '鏡面断層斬', scope: 'row', cd: 0, mul: 1.38, stat: 'atk', desc: '一列にATK138%の空間斬撃。' },
      { name: '万華鏡崩壊', scope: 'all', cd: 3, mul: 2.04, stat: 'atk', effect: { status: 'atkDown', chance: 0.70, dur: 4 }, desc: '全体にATK204%ダメ＋攻撃↓。' }
    ],
    codexLore: '幾つもの時代を束ねた伝説の皇帝の残影。\n鏡界の玉座で全軍の総合力を試すように静かに剣を構える。'
  }
];

export const ENEMY_SHORT_MAP = Object.freeze({
  e_ash_knight: '灰騎士',
  e_ember_drake: '火蜥蜴',
  e_ice_ogre: '氷鬼',
  e_tide_spirit: '潮騒精',
  e_aqua_hound: '水猟犬',
  e_gale_archer: '旋風弓',
  e_sylvan_imp: '翠小妖',
  e_gale_wolf: '疾風狼',
  e_sun_warden: '聖衛士',
  e_prism_golem: '白機兵',
  e_shadow_mage: '黒呪師',
  e_abyss_imp: '深道化',
  e_void_serpent: '冥幼竜',
  e_iron_sentry: '鋼歩哨',
  e_clock_drone: '歯車機',
  e_silver_stag: '白銀鹿',
  b_crimson_wyrm: '紅古竜',
  b_abyss_kraken: '深海王',
  b_tempest_queen: '嵐妃',
  b_solar_archon: '太陽神',
  b_eclipse_lord: '蝕王',
  b_omega_titan: '機神零',
  b_behemoth_king: '覇獣王',
  b_mirror_emperor: '鏡皇帝'
});

export const ENEMY_MAP = Object.freeze(Object.fromEntries(ENEMIES.map((e) => [e.id, { ...e, short: ENEMY_SHORT_MAP[e.id] || e.name.slice(0, 4) }])));
