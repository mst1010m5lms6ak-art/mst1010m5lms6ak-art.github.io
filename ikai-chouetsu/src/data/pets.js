// 14 distinct Pets covering all 5 rarities, all 6 elements, and all 7 races.
// Lore text (lore) is strictly displayed inside Codex (図鑑) only.

export const PETS = [
  {
    id: 'pet_moko',
    name: 'モコ',
    rarity: 'N',
    element: 'none',
    race: 'beast',
    acquire: 'initial',
    auraDesc: '味方全体のHP+6%',
    aura: { hpPct: 0.06 },
    skill: { name: '体当たり', scope: 'single', mult: 0.90, cd: 3, desc: '敵単体に平均攻撃90%の無属性攻撃。' },
    lore: '旅人の荷物袋に潜り込む毛玉の獣。戦場でも臆せず敵の足元へ転がり込み、仲間の隙を作る。'
  },
  {
    id: 'pet_piko',
    name: 'ピコ',
    rarity: 'N',
    element: 'wind',
    race: 'fairy',
    acquire: 'summon',
    auraDesc: '味方全体の速度+4',
    aura: { spdFlat: 4 },
    skill: { name: '微風の羽', scope: 'allyAll', mult: 0.12, kind: 'atb', cd: 3, desc: '味方全体の行動ゲージ+12%。' },
    lore: '草原の風車小屋に住み着いた小さな風精。羽音のリズムで仲間の足取りを軽やかに揃える。'
  },
  {
    id: 'pet_kuro',
    name: 'クロ',
    rarity: 'N',
    element: 'dark',
    race: 'monster',
    acquire: 'summon',
    auraDesc: '味方全体の状態命中+10%',
    aura: { effHit: 10 },
    skill: { name: '影噛み', scope: 'single', mult: 0.95, status: 'defDown', statusTurn: 2, cd: 3, desc: '敵単体に95%闇攻撃＋防御↓(2行動)。' },
    lore: '影だけを食べて育つ黒い小魔。敵の足元の影に噛みつき、鎧の継ぎ目を脆くさせる癖がある。'
  },
  {
    id: 'pet_rubi',
    name: 'ルビィ',
    rarity: 'R',
    element: 'fire',
    race: 'dragon',
    acquire: 'summon',
    auraDesc: '味方全体の攻撃+8%',
    aura: { atkPct: 0.08 },
    skill: { name: '火の粉息', scope: 'range', mult: 0.85, status: 'burn', statusTurn: 2, cd: 3, desc: '敵範囲(2体)に85%炎攻撃＋火傷(2行動)。' },
    lore: '火山灰の巣から孵ったばかりの幼竜。くしゃみのたびに炭を熾すほどの火の粉を撒き散らす。'
  },
  {
    id: 'pet_shizuku',
    name: 'シズク',
    rarity: 'R',
    element: 'water',
    race: 'fairy',
    acquire: 'summon',
    auraDesc: '味方全体の回復力+12%',
    aura: { healPower: 0.12 },
    skill: { name: '露の雫', scope: 'allyAll', mult: 0.14, kind: 'heal', cd: 3, desc: '味方全体のHPを最大HP14%回復。' },
    lore: '朝露が集まり意志を持った水の妖精。傷ついた者の頬に触れると冷たい水膜で痛みを鎮める。'
  },
  {
    id: 'pet_gia',
    name: 'ギア',
    rarity: 'R',
    element: 'none',
    race: 'machine',
    acquire: 'summon',
    auraDesc: '味方全体の防御+10%',
    aura: { defPct: 0.10 },
    skill: { name: '防壁展開', scope: 'allyAll', mult: 0.14, kind: 'shield', cd: 3, desc: '味方全体へ最大HP14%の防壁を展開。' },
    lore: '古い工房で組み上げられた球体の整備機。主の危機を感知すると即座に薄い障壁膜を張る。'
  },
  {
    id: 'pet_soru',
    name: 'ソル',
    rarity: 'SR',
    element: 'light',
    race: 'beast',
    acquire: 'summon',
    auraDesc: '味方全体の会心率+8%・HP+6%',
    aura: { crit: 8, hpPct: 0.06 },
    skill: { name: '陽光咆哮', scope: 'allyAll', kind: 'buff', status: 'atkUp', statusTurn: 2, cd: 3, desc: '味方全体へ攻撃↑(2行動)を付与。' },
    lore: '金色の鬣を持つ小獅子。朝日に向かって吠える習性があり、その声は仲間の闘志を奮い立たせる。'
  },
  {
    id: 'pet_mizuchi',
    name: 'ミズチ',
    rarity: 'SR',
    element: 'water',
    race: 'dragon',
    acquire: 'summon',
    auraDesc: '味方全体の防御+12%・状態抵抗+10%',
    aura: { defPct: 0.12, effRes: 10 },
    skill: { name: '氷霧吐息', scope: 'all', mult: 0.78, status: 'spdDown', statusTurn: 2, cd: 3, desc: '敵全体に78%水攻撃＋速度↓(2行動)。' },
    lore: '渓谷の滝壺に棲む水竜の幼体。鱗から立ち昇る冷気が戦場全体を覆い、敵の動きを鈍らせる。'
  },
  {
    id: 'pet_noku',
    name: 'ノクス',
    rarity: 'SR',
    element: 'dark',
    race: 'human',
    acquire: 'summon',
    auraDesc: '味方全体の会心倍率+18%',
    aura: { critDmg: 0.18 },
    skill: { name: '宵闇の刃', scope: 'range', mult: 1.05, status: 'fragile', statusTurn: 2, cd: 3, desc: '敵範囲(2体)に105%闇攻撃＋脆弱(2行動)。' },
    lore: '黒衣の従者人形に宿った影の使い魔。無言で戦場を駆け、敵の急所を正確に印付けて回る。'
  },
  {
    id: 'pet_furei',
    name: 'フレイム',
    rarity: 'SSR',
    element: 'fire',
    race: 'beast',
    acquire: 'summon',
    auraDesc: '味方全体の攻撃+14%・速度+5',
    aura: { atkPct: 0.14, spdFlat: 5 },
    skill: { name: '紅蓮突撃', scope: 'all', mult: 1.05, status: 'burn', statusTurn: 2, cd: 3, desc: '敵全体に105%炎攻撃＋火傷(2行動)。' },
    lore: '燃える尾を引きながら駆ける焔狼。通り過ぎた跡には赤い火線が残り、敵陣を焼き払う。'
  },
  {
    id: 'pet_shirufu',
    name: 'シルフ',
    rarity: 'SSR',
    element: 'wind',
    race: 'god',
    acquire: 'arena',
    arenaCost: 350,
    auraDesc: '味方全体の速度+10・会心率+8%',
    aura: { spdFlat: 10, crit: 8 },
    skill: { name: '天風の調べ', scope: 'allyAll', mult: 0.18, kind: 'atb', status: 'spdUp', statusTurn: 2, cd: 3, desc: '味方全体のゲージ+18%＋速度↑(2行動)。' },
    lore: '闘技の聖域に舞い降りた風神の使い。勝者の背に追い風を送り、連戦の好機を切り拓く。'
  },
  {
    id: 'pet_orion',
    name: 'オリオン',
    rarity: 'SSR',
    element: 'light',
    race: 'machine',
    acquire: 'summon',
    auraDesc: '味方全体の防御+14%・開幕防壁12%',
    aura: { defPct: 0.14, waveShieldPct: 0.12 },
    skill: { name: '星光照射', scope: 'allyAll', mult: 0.18, kind: 'shield', status: 'defUp', statusTurn: 2, cd: 3, desc: '味方全体へ18%防壁＋防御↑(2行動)。' },
    lore: '天球儀を模して造られた自律観測機。星々の軌道計算から敵の猛攻を予見し防壁を最適展開する。'
  },
  {
    id: 'pet_ignis',
    name: 'イグニス',
    rarity: 'UR',
    element: 'fire',
    race: 'god',
    acquire: 'summon',
    auraDesc: '味方全体の攻撃+18%・会心倍率+22%',
    aura: { atkPct: 0.18, critDmg: 0.22 },
    skill: { name: '陽炎審判', scope: 'all', mult: 1.32, status: 'defDown', statusTurn: 2, cd: 3, desc: '敵全体に132%炎攻撃＋防御↓(2行動)。' },
    lore: '太陽炉の火種から生まれた朱雀の化身。羽ばたき一つで戦場の熱量を極限まで引き上げる。'
  },
  {
    id: 'pet_ruria',
    name: 'ルリア',
    rarity: 'UR',
    element: 'light',
    race: 'dragon',
    acquire: 'totalWar',
    totalWarScore: 60000,
    auraDesc: '味方全体の攻防HP+14%・回復力+18%',
    aura: { atkPct: 0.14, defPct: 0.14, hpPct: 0.14, healPower: 0.18 },
    skill: { name: '白竜の福音', scope: 'allyAll', mult: 0.22, kind: 'heal', status: 'regen', statusTurn: 2, cd: 3, desc: '味方全体HP22%回復＋再生(2行動)。' },
    lore: '総力戦の激闘を見届けた白銀の星竜。仲間を想う戦意に応えて舞い降り、不屈の癒しを授ける。'
  }
];

export const PET_MAP = Object.fromEntries(PETS.map((p) => [p.id, p]));
