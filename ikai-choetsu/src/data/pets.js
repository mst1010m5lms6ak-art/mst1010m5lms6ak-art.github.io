// ペット12体（レアリティ・属性・種族あり、支援オーラ＋戦闘中定期スキル発動）
// ※技詳細は必ず1行、紹介文（codexLore）は図鑑タブ限定・必ず2行（\n区切り・各行28文字以内）

export const PETS = [
  {
    id: 'p_ember_fox', name: 'ヒノキツネ', rarity: 'R', element: 'fire', race: 'beast',
    obtain: 'starter', obtainDetail: '初期同行ペット',
    aura: { label: '味方ATK+6%', atkPct: 0.06 },
    skill: { name: '狐火の援護', interval: 9, scope: 'area', mul: 1.15, effect: { status: 'burn', chance: 0.50, dur: 4 }, desc: '9秒毎に敵3体へ火球援護＋燃焼。' },
    codexLore: '尾の先に消えない種火を灯す愛らしい小狐。\n旅人の懐を温め、戦場では敵の足元へ火の玉を転がす。'
  },
  {
    id: 'p_drop_slime', name: 'シズク', rarity: 'R', element: 'water', race: 'fairy',
    obtain: 'summon', obtainDetail: '星環召喚・試練報酬',
    aura: { label: '味方HP+8%', hpPct: 0.08 },
    skill: { name: '癒しの雨粒', interval: 10, scope: 'ally_all', healPct: 0.10, desc: '10秒毎に味方全体のHPを10%回復。' },
    codexLore: '清らかな湧き水から生まれた丸い水の精霊。\nぷるんと跳ねるだけで傷を潤す涼やかな霧を振りまく。'
  },
  {
    id: 'p_gear_owl', name: 'クロノフクロウ', rarity: 'R', element: 'none', race: 'machine',
    obtain: 'summon', obtainDetail: '星環召喚・試練報酬',
    aura: { label: '味方SPD+5%', spdPct: 0.05 },
    skill: { name: '秒針加速', interval: 10, scope: 'ally_all', atbPush: 120, desc: '10秒毎に味方全体のATBを+12%加速。' },
    codexLore: '精密時計の工房で組み上げられた真鍮の梟。\n正確なリズムで羽ばたき、味方部隊の行動間隔を整える。'
  },
  {
    id: 'p_wind_hawk', name: 'ハヤブサマル', rarity: 'SR', element: 'wind', race: 'beast',
    obtain: 'summon', obtainDetail: '星環召喚・塔報酬',
    aura: { label: '味方SPD+8% / 会心+5%', spdPct: 0.08, critFlat: 5 },
    skill: { name: '疾風急襲', interval: 8.5, scope: 'single', mul: 1.65, desc: '8.5秒毎に最弱の敵単体を急襲。' },
    codexLore: '山頂の気流を自在に乗りこなす碧羽の隼。\n弱った敵の隙を上空から見抜き、一閃で的確に仕留める。'
  },
  {
    id: 'p_mini_wyrm', name: 'コリュウ', rarity: 'SR', element: 'fire', race: 'dragon',
    obtain: 'tower', obtainDetail: '塔Ⅰ 30F 踏破報酬',
    aura: { label: '味方ATK+10% / 炎ダメ+8%', atkPct: 0.10, fireDmg: 0.08 },
    skill: { name: 'ちいさな業炎', interval: 8.5, scope: 'row', mul: 1.45, effect: { status: 'burn', chance: 0.65, dur: 4 }, desc: '8.5秒毎に敵一列へ炎ブレス＋燃焼。' },
    codexLore: '肩に乗るほど小柄ながら気位は古竜並みの幼竜。\n褒められると鼻先から嬉しそうに小さな火花を散らす。'
  },
  {
    id: 'p_lumen_wisp', name: 'ルミナス', rarity: 'SR', element: 'light', race: 'fairy',
    obtain: 'arena', obtainDetail: '闘技場 998,500位報酬',
    aura: { label: '味方DEF+10% / 回復+10%', defPct: 0.10, healBonus: 0.10 },
    skill: { name: '聖光の幕', interval: 9.5, scope: 'ally_all', shieldPct: 0.12, desc: '9.5秒毎に味方全体へHP12%障壁。' },
    codexLore: '聖堂のステンドグラスから抜け出した光の妖精。\n危険を察知すると瞬時に温かな光の膜を張り巡らせる。'
  },
  {
    id: 'p_shade_cat', name: 'ヨミネコ', rarity: 'SR', element: 'dark', race: 'demon',
    obtain: 'summon', obtainDetail: '星環召喚・レイド報酬',
    aura: { label: '味方異常命中+15% / ATK+8%', accBonus: 0.15, atkPct: 0.08 },
    skill: { name: '黒猫の呪縛', interval: 9, scope: 'area', mul: 1.25, effect: { status: 'defDown', chance: 0.75, dur: 5 }, desc: '9秒毎に敵3体へ闇爪＋防御↓。' },
    codexLore: '影の中を泳ぐように駆け抜ける二尾の黒猫。\n敵の足元へ飛び出して体勢を崩させるのが得意な日課。'
  },
  {
    id: 'p_frost_drake', name: 'ヒョウリュウ', rarity: 'SSR', element: 'water', race: 'dragon',
    obtain: 'summon', obtainDetail: '星環召喚・塔報酬',
    aura: { label: '味方DEF+12% / 水ダメ+12%', defPct: 0.12, waterDmg: 0.12 },
    skill: { name: '氷晶の息吹', interval: 8.5, scope: 'all', mul: 1.38, effect: { status: 'freeze', chance: 0.45, dur: 2.4 }, desc: '8.5秒毎に敵全体へ氷結波動＋凍結。' },
    codexLore: '透き通る氷結晶の翼を広げる氷竜の精霊。\n凛とした冷気を纏うだけで敵の進撃を鈍らせていく。'
  },
  {
    id: 'p_aegis_core', name: 'イージス球', rarity: 'SSR', element: 'none', race: 'machine',
    obtain: 'assault', obtainDetail: '総力戦 報酬',
    aura: { label: '味方被ダメ-10% / DEF+14%', dmgReduce: 0.10, defPct: 0.14 },
    skill: { name: '光学防壁展開', interval: 9, scope: 'ally_all', shieldPct: 0.16, effect: { status: 'defUp', chance: 1.0, dur: 4 }, desc: '9秒毎に味方全体16%障壁＋防御↑。' },
    codexLore: '静かに浮遊する白金色の正二十面体ユニット。\n攻撃の軌道を先読みし、精密な力場を展開して仲間を護る。'
  },
  {
    id: 'p_valkyrie_doll', name: 'ミネルヴァ', rarity: 'SSR', element: 'light', race: 'human',
    obtain: 'arena', obtainDetail: '闘技場 985,000位報酬',
    aura: { label: '味方ATK+12% / 会心+8%', atkPct: 0.12, critFlat: 8 },
    skill: { name: '戦乙女の号令', interval: 8.5, scope: 'ally_all', effect: { status: 'atkUp', chance: 1.0, dur: 5 }, atbPush: 150, desc: '8.5秒毎に味方全体攻撃↑＋ATB+15%。' },
    codexLore: '古の英雄の記憶を封じた掌サイズの戦術人形。\n凛とした号令の声で味方部隊の連携を極限まで高める。'
  },
  {
    id: 'p_solar_phoenix', name: 'スザク', rarity: 'UR', element: 'fire', race: 'god',
    obtain: 'tower', obtainDetail: '塔Ⅰ 75F 踏破報酬',
    aura: { label: '味方ATK+16% / HP+14% / 回復+15%', atkPct: 0.16, hpPct: 0.14, healBonus: 0.15 },
    skill: { name: '不死鳥の焔翼', interval: 8, scope: 'all', mul: 1.72, healPct: 0.12, effect: { status: 'burn', chance: 0.70, dur: 4 }, desc: '8秒毎に敵全体炎撃＋味方HP12%回復。' },
    codexLore: '南天の星宿を司る紅蓮の神鳥。\n灰から蘇る焔を羽ばたかせ、敵を焼きつつ仲間を癒やす。'
  },
  {
    id: 'p_eclipse_dragon', name: 'アビスワーム', rarity: 'UR', element: 'dark', race: 'god',
    obtain: 'assault', obtainDetail: '総力戦 制圧報酬',
    aura: { label: '味方与ダメ+14% / 貫通+12%', allDmg: 0.14, penBonus: 0.12 },
    skill: { name: '星喰いの咆哮', interval: 8, scope: 'all', mul: 1.80, effect: { status: 'defDown', chance: 0.85, dur: 5 }, atbCut: 150, desc: '8秒毎に敵全体闇撃＋防御↓＋ATB-15%。' },
    codexLore: '星間の狭間を漂う神格の幼体。\n小さな体躯からは想像できぬ重力波で強敵の守りを砕く。'
  }
];

export const PET_MAP = Object.freeze(Object.fromEntries(PETS.map((p) => [p.id, p])));
