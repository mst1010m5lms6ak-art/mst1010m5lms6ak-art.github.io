// 敵35種以上・本編6領域30ステージ・覇者討伐8体×3難度（HP50%フェーズ移行）・制約試練12種・五柱5連戦・模擬計測3種
import { deepFreeze } from '../security/sanitize.js';

export const ENEMIES = deepFreeze({
  // --- 領域1：紅蓮機鋼域（炎×機械） ---
  e_steam_hound: {
    id: 'e_steam_hound', name: '蒸気猟機', element: 'fire', race: 'machine', role: 'dealer',
    stats: { hp: 920, atk: 122, def: 68, spd: 96 },
    skills: [{ name: '熱風噛み', cd: 5.5, mult: 1.35, target: 'ally', status: { id: 'burn', chance: 0.5, dur: 4 } }],
    lore: '紅蓮機鋼域の配管を巡回する自律蒸気猟犬。噛みつきと同時に高圧蒸気を噴射する。',
  },
  e_slag_golem: {
    id: 'e_slag_golem', name: '溶鉄巨兵', element: 'fire', race: 'machine', role: 'tank',
    stats: { hp: 1480, atk: 112, def: 118, spd: 76 },
    skills: [{ name: '熔鉄装甲', cd: 6.5, mult: 0.9, target: 'ally', selfShieldPct: 0.16, selfBuff: [{ id: 'def_up', dur: 5 }] }],
    lore: '炉心の残滓を黒鉄枠に固めた重機兵。厚い熔鉄盾で後衛機を庇い続ける。',
  },
  e_ash_imp: {
    id: 'e_ash_imp', name: '灰燼の妖魔', element: 'fire', race: 'monster', role: 'debuffer',
    stats: { hp: 980, atk: 130, def: 64, spd: 104 },
    skills: [{ name: '灰塵撒き', cd: 5.8, mult: 1.1, target: 'all_allies', status: { id: 'def_down', chance: 0.65, dur: 5 } }],
    lore: '煙突の煤から生まれた炎魔。視界と装甲を蝕む熱い灰をばら撒く。',
  },
  e_boss_furnace: {
    id: 'e_boss_furnace', name: '紅蓮炉心長', element: 'fire', race: 'machine', role: 'dealer', isBoss: true,
    stats: { hp: 4600, atk: 196, def: 128, spd: 94 },
    skills: [
      { name: '火炎噴射', cd: 5.0, mult: 1.3, target: 'all_allies', status: { id: 'burn', chance: 0.7, dur: 5 } },
      { name: '臨界熔解砲', cd: 10.5, castSec: 3.2, mult: 2.35, target: 'all_allies', status: { id: 'burn', chance: 1.0, dur: 6 } },
    ],
    gimmick: '3.2秒の臨界熔解砲詠唱あり。CCでブレイク阻止が可能。',
    lore: '紅蓮機鋼域の第一炉を統括する大型監督機兵。高熱の臨界砲は詠唱中に崩すのが定石。',
  },

  // --- 領域2：蒼穹星海廊（水×妖精） ---
  e_tide_sprite: {
    id: 'e_tide_sprite', name: '硝子潮精', element: 'water', race: 'fairy', role: 'healer',
    stats: { hp: 1320, atk: 144, def: 82, spd: 108 },
    skills: [{ name: '潮の癒やし', cd: 6.2, mult: 0, target: 'all_enemies_self', healPct: 0.12 }],
    lore: '星海廊の潮溜まりに棲む硝子羽の妖精。傷ついた仲間を波紋で癒やす。',
  },
  e_coral_drake: {
    id: 'e_coral_drake', name: '珊瑚水竜', element: 'water', race: 'dragon', role: 'debuffer',
    stats: { hp: 1950, atk: 162, def: 112, spd: 94 },
    skills: [{ name: '水圧浸食', cd: 5.8, mult: 1.35, target: 'ally', status: { id: 'erode', chance: 0.75, dur: 6 } }],
    lore: '結晶珊瑚を背負う中型の水竜。高圧の水弾で標的を内側から浸食する。',
  },
  e_frost_knight: {
    id: 'e_frost_knight', name: '蒼氷衛兵', element: 'water', race: 'human', role: 'tank',
    stats: { hp: 2180, atk: 152, def: 138, spd: 88 },
    skills: [{ name: '氷槍突き', cd: 5.5, mult: 1.4, target: 'ally', status: { id: 'slow', chance: 0.7, dur: 5 } }],
    lore: '凍てついた硝子回廊を巡回する無言の衛兵。槍先が触れると動きが鈍る。',
  },
  e_boss_siren: {
    id: 'e_boss_siren', name: '星海歌姫セイレーン', element: 'water', race: 'fairy', role: 'cc', isBoss: true,
    stats: { hp: 8200, atk: 248, def: 146, spd: 106 },
    skills: [
      { name: '凍てつく旋律', cd: 5.2, mult: 1.25, target: 'all_allies', status: { id: 'slow', chance: 0.75, dur: 5 } },
      { name: '深海氷結独唱', cd: 10.0, castSec: 3.0, mult: 2.2, target: 'all_allies', status: { id: 'freeze', chance: 0.85, dur: 2.4 } },
    ],
    gimmick: '全体凍結の詠唱技を持つ。浄化かCCブレイクが有効。',
    lore: '星海廊の中央ドームで響き渡る歌声を紡ぐ妖精王女。美しい独唱は聴く者の刻を凍らせる。',
  },

  // --- 領域3：翠嵐古樹塔（風×獣・人間） ---
  e_wind_wolf: {
    id: 'e_wind_wolf', name: '旋風狼', element: 'wind', race: 'beast', role: 'dealer',
    stats: { hp: 2240, atk: 226, def: 108, spd: 124 },
    skills: [{ name: '裂風爪', cd: 4.6, mult: 1.5, target: 'ally', selfBuff: [{ id: 'spd_up', dur: 4 }] }],
    lore: '古樹塔の風上を駆ける俊敏な野狼。加速しながら連続で牙を振るう。',
  },
  e_turbine_sentry: {
    id: 'e_turbine_sentry', name: '風車哨戒兵', element: 'wind', race: 'human', role: 'buffer',
    stats: { hp: 2560, atk: 198, def: 132, spd: 112 },
    skills: [{ name: '追い風号令', cd: 6.0, mult: 0, target: 'all_enemies_self', buff: [{ id: 'spd_up', dur: 5 }, { id: 'atk_up', dur: 5 }] }],
    lore: '巨大風車機関を管理する哨戒隊長。敵味方問わず風向を自在に操る。',
  },
  e_thorn_sylph: {
    id: 'e_thorn_sylph', name: '茨風の精', element: 'wind', race: 'fairy', role: 'debuffer',
    stats: { hp: 2180, atk: 210, def: 116, spd: 118 },
    skills: [{ name: '毒茨旋風', cd: 5.5, mult: 1.3, target: 'all_allies', status: { id: 'poison', chance: 0.7, dur: 5 } }],
    lore: '古樹の毒茨を纏って舞う荒々しい風精。細かな棘を風に乗せて浴びせる。',
  },
  e_boss_griffin: {
    id: 'e_boss_griffin', name: '古樹嵐獣グリフォン', element: 'wind', race: 'beast', role: 'dealer', isBoss: true,
    stats: { hp: 13400, atk: 318, def: 176, spd: 122 },
    skills: [
      { name: '嵐翼連斬', cd: 4.8, mult: 1.55, target: 'ally', selfBuff: [{ id: 'evade', dur: 4 }] },
      { name: '天翔暴風域', cd: 9.8, castSec: 2.9, mult: 2.45, target: 'all_allies', status: { id: 'stun', chance: 0.6, dur: 1.8 } },
    ],
    gimmick: '高速度＆回避持ち。炎属性と確実な挑発・ブレイクで迎撃せよ。',
    lore: '古樹塔の頂に巣を構える巨大な嵐獣。一羽ばたきで風車群の回転を逆転させるほどの暴風を起こす。',
  },

  // --- 領域4：白銀聖律殿（光×神） ---
  e_silver_warden: {
    id: 'e_silver_warden', name: '白銀律兵', element: 'light', race: 'god', role: 'tank',
    stats: { hp: 3680, atk: 246, def: 210, spd: 96 },
    skills: [{ name: '聖盾の戒め', cd: 6.0, mult: 1.2, target: 'ally', selfShieldPct: 0.2, selfBuff: [{ id: 'def_up', dur: 6 }] }],
    lore: '聖律殿の回廊を歩む白銀の神兵。厚い光盾を絶えず再生する。',
  },
  e_prism_cherub: {
    id: 'e_prism_cherub', name: '光輪使徒', element: 'light', race: 'god', role: 'healer',
    stats: { hp: 3120, atk: 262, def: 164, spd: 112 },
    skills: [{ name: '聖光賛歌', cd: 6.0, mult: 0, target: 'all_enemies_self', healPct: 0.14, buff: [{ id: 'atk_up', dur: 5 }] }],
    lore: '幾重もの幾何光輪を携える小使徒。癒やしと祝福で周囲の敵を強化する。',
  },
  e_judge_automaton: {
    id: 'e_judge_automaton', name: '審判光機', element: 'light', race: 'machine', role: 'dealer',
    stats: { hp: 3250, atk: 298, def: 178, spd: 108 },
    skills: [{ name: '収束審判線', cd: 5.2, mult: 1.75, target: 'ally', ignoreDef: 0.3 }],
    lore: '聖律殿に配備された光線砲塔。高い防御貫通力で前衛の装甲を穿つ。',
  },
  e_boss_seraph: {
    id: 'e_boss_seraph', name: '白銀熾天使メタトロン', element: 'light', race: 'god', role: 'buffer', isBoss: true,
    stats: { hp: 20500, atk: 386, def: 228, spd: 112 },
    skills: [
      { name: '聖律の天盾', cd: 6.4, mult: 1.25, target: 'all_allies', selfShieldPct: 0.14, selfBuff: [{ id: 'atk_up', dur: 6 }, { id: 'def_up', dur: 6 }] },
      { name: '極光浄化審判', cd: 10.2, castSec: 3.0, mult: 2.6, target: 'all_allies', status: { id: 'vuln', chance: 0.85, dur: 6 } },
    ],
    gimmick: '聖盾＋自己バフを頻繁に展開。バフ解除（ゼノン等）と闇属性が刺さる。',
    lore: '白銀聖律殿の玉座を護る六翼の幾何熾天使。清廉な光盾の裏から一切の妥協なき審判を下す。',
  },

  // --- 領域5：冥淵竜骸界（闇×竜・魔物） ---
  e_bone_wyvern: {
    id: 'e_bone_wyvern', name: '竜骸飛竜', element: 'dark', race: 'dragon', role: 'dealer',
    stats: { hp: 4480, atk: 356, def: 192, spd: 116 },
    skills: [{ name: '冥骨裂き', cd: 5.0, mult: 1.65, target: 'ally', status: { id: 'vuln', chance: 0.75, dur: 5 } }],
    lore: '冥淵に転がる古竜の骸へ魔導回路が宿った飛竜。鋭い骨翼で防御を裂く。',
  },
  e_curse_wraith: {
    id: 'e_curse_wraith', name: '呪印亡霊', element: 'dark', race: 'monster', role: 'debuffer',
    stats: { hp: 3980, atk: 342, def: 168, spd: 118 },
    skills: [{ name: '腐敗の囁き', cd: 5.5, mult: 1.3, target: 'all_allies', status: [{ id: 'poison', chance: 0.8, dur: 6 }, { id: 'anti_heal', chance: 0.65, dur: 5 }] }],
    lore: '禁書の切れ端から這い出た呪いの霧。毒と回復阻害で部隊をじわじわ削る。',
  },
  e_shadow_panther: {
    id: 'e_shadow_panther', name: '冥獣クロヒョウ', element: 'dark', race: 'beast', role: 'dealer',
    stats: { hp: 4120, atk: 378, def: 166, spd: 128 },
    skills: [{ name: '闇牙強襲', cd: 4.8, mult: 1.75, target: 'ally', drain: 0.25 }],
    lore: '竜骸の陰から音もなく襲いかかる闇獣。吸血牙で自らを修復しながら連撃する。',
  },
  e_boss_necrodragon: {
    id: 'e_boss_necrodragon', name: '冥淵骸竜アビス', element: 'dark', race: 'dragon', role: 'debuffer', isBoss: true,
    stats: { hp: 31000, atk: 462, def: 248, spd: 114 },
    skills: [
      { name: '冥炎瘴気', cd: 5.5, mult: 1.45, target: 'all_allies', status: [{ id: 'poison', chance: 0.85, dur: 6 }, { id: 'def_down', chance: 0.75, dur: 6 }] },
      { name: '深淵滅界息', cd: 10.0, castSec: 3.1, mult: 2.8, target: 'all_allies', status: [{ id: 'anti_heal', chance: 0.9, dur: 6 }, { id: 'vuln', chance: 0.9, dur: 6 }] },
    ],
    gimmick: '毒・回復阻害・防御低下の猛攻。浄化ヒーラーまたは重シールド＆光属性で対抗。',
    lore: '冥淵竜骸界の底に横たわる巨大な骸竜王。息を吸うだけで周囲の生命力を毒へ変質させる。',
  },

  // --- 領域6：零式虚空枢（無×全種族混在） ---
  e_null_cube: {
    id: 'e_null_cube', name: '零式立方機', element: 'none', race: 'machine', role: 'cc',
    stats: { hp: 5600, atk: 410, def: 254, spd: 116 },
    skills: [{ name: '空間停止鎖', cd: 5.8, mult: 1.5, target: 'ally', status: { id: 'silence', chance: 0.8, dur: 3.0 } }],
    lore: '虚空枢を浮遊する純白の幾何立方体。対象の技を沈黙させて連携を狂わせる。',
  },
  e_void_chimera: {
    id: 'e_void_chimera', name: '虚空混成獣', element: 'none', race: 'monster', role: 'dealer',
    stats: { hp: 5900, atk: 448, def: 228, spd: 124 },
    skills: [{ name: '因果裂断', cd: 5.0, mult: 1.85, target: 'ally', ignoreDef: 0.3 }],
    lore: '複数の世界の断片が融合して生まれた異形獣。属性の弱点を持たない。',
  },
  e_chrono_apostle: {
    id: 'e_chrono_apostle', name: '時律代行者', element: 'none', race: 'god', role: 'buffer',
    stats: { hp: 5400, atk: 405, def: 236, spd: 122 },
    skills: [{ name: '刻の調律', cd: 6.0, mult: 1.2, target: 'all_allies', selfBuff: [{ id: 'spd_up', dur: 6 }, { id: 'atk_up', dur: 6 }] }],
    lore: '虚空枢の中枢を守る無属性の神使。敵陣の速度を引き上げ続ける。',
  },
  e_boss_zero_core: {
    id: 'e_boss_zero_core', name: '零式虚空天体儀', element: 'none', race: 'machine', role: 'cc', isBoss: true,
    stats: { hp: 46000, atk: 545, def: 288, spd: 120 },
    skills: [
      { name: '法則解体波', cd: 5.8, mult: 1.55, target: 'all_allies', status: [{ id: 'def_down', chance: 0.8, dur: 6 }, { id: 'slow', chance: 0.8, dur: 5 }] },
      { name: '零式終端観測', cd: 10.2, castSec: 3.2, mult: 3.1, target: 'all_allies', ignoreDef: 0.35, status: { id: 'timestop', chance: 0.75, dur: 2.0 } },
    ],
    gimmick: '無属性・高貫通・時止詠唱。ブレイクと総合シナジーが問われる本編最終関門。',
    lore: 'すべての領域の星図を演算し続ける巨大な黒鉄の天体儀。資格なき観測者を空間ごと消去する。',
  },

  // --- 覇者討伐（ギミック特化8体：HP50%フェーズ移行！） ---
  overlord_valga: {
    id: 'overlord_valga', name: '紅蓮機神ヴァルガ', element: 'fire', race: 'machine', role: 'tank', isBoss: true, isOverlord: true,
    stats: { hp: 38000, atk: 430, def: 320, spd: 104 },
    skills: [
      { name: '熔鉄火炎波', cd: 5.2, mult: 1.45, target: 'all_allies', status: { id: 'burn', chance: 0.9, dur: 6 } },
      { name: '神炉爆熱解放', cd: 9.8, castSec: 3.2, mult: 2.65, target: 'all_allies', status: { id: 'burn', chance: 1.0, dur: 7 } },
    ],
    phase2: { name: '過熱炉心臨界', desc: '攻撃+30%・防御+25%・毎行動で全味方に火傷付与', atkMult: 1.3, defMult: 1.25, auraBurn: true },
    gimmick: 'HP50%で「過熱炉心臨界」へ移行。高防御＆火傷連打に対し水属性・破甲・浄化が特効！',
    lore: '機鋼域の最深部に封印されていた炎の機神。半壊しても炉心を暴走させ、周囲一帯を溶岩炉へと変える。',
  },
  overlord_regnas: {
    id: 'overlord_regnas', name: '深淵氷竜レグナス', element: 'water', race: 'dragon', role: 'cc', isBoss: true, isOverlord: true,
    stats: { hp: 42000, atk: 455, def: 260, spd: 112 },
    skills: [
      { name: '極寒ブレス', cd: 5.4, mult: 1.45, target: 'all_allies', status: [{ id: 'slow', chance: 0.9, dur: 6 }, { id: 'erode', chance: 0.85, dur: 6 }] },
      { name: '絶対零度詠唱', cd: 9.2, castSec: 3.4, mult: 2.85, target: 'all_allies', status: { id: 'freeze', chance: 1.0, dur: 3.0 } },
    ],
    phase2: { name: '氷河期顕現', desc: '詠唱頻度上昇・速度+22%・毎秒味方へ浸食圧', spdMult: 1.22, castSpeedMult: 1.2 },
    gimmick: 'HP50%で「氷河期顕現」。絶対零度詠唱をCCブレイクで確実に阻止せよ！',
    lore: '星海廊の海溝ごと凍らせた太古の氷竜。息吹を止めるには詠唱の瞬間に鎖か雷で砕くしかない。',
  },
  overlord_garuda: {
    id: 'overlord_garuda', name: '翠嵐の双翼ガルダ', element: 'wind', race: 'beast', role: 'dealer', isBoss: true, isOverlord: true,
    stats: { hp: 40000, atk: 490, def: 220, spd: 136 },
    skills: [
      { name: '真空双刃', cd: 4.4, mult: 1.7, target: 'ally', selfBuff: [{ id: 'evade', dur: 5 }, { id: 'spd_up', dur: 5 }] },
      { name: '千刃大竜巻', cd: 9.5, castSec: 2.8, mult: 2.75, target: 'all_allies', status: { id: 'vuln', chance: 0.85, dur: 6 } },
    ],
    phase2: { name: '音速分身陣', desc: '速度+28%・常時見切強化・連続追撃', spdMult: 1.28, atkMult: 1.2 },
    gimmick: 'HP50%で「音速分身陣」。超高速連撃に対し挑発反撃タンクと炎・デバフ減速が有効！',
    lore: '古樹塔の上空を支配する伝説の嵐鳥。視認できぬ速さで急降下し、無防備な後衛を切り裂く。',
  },
  overlord_astra: {
    id: 'overlord_astra', name: '白銀律法神アストラ', element: 'light', race: 'god', role: 'buffer', isBoss: true, isOverlord: true,
    stats: { hp: 46000, atk: 468, def: 295, spd: 114 },
    skills: [
      { name: '白銀律法盾', cd: 5.8, mult: 1.35, target: 'all_allies', selfShieldPct: 0.16, selfBuff: [{ id: 'atk_up', dur: 7 }, { id: 'def_up', dur: 7 }] },
      { name: '聖律裁定光', cd: 9.6, castSec: 3.1, mult: 2.9, target: 'all_allies', ignoreDef: 0.3 },
    ],
    phase2: { name: '絶対聖律宣告', desc: '巨大聖盾展開・全能力+25%・バフ多重化', atkMult: 1.25, defMult: 1.2, phaseShield: 0.22 },
    gimmick: 'HP50%で巨大聖盾＆バフ多重化。バフ解除（ゼノン）＋貫通/破盾（アポロ/ノクス）が鍵！',
    lore: '白銀の幾何学法則そのものが意志を持った律法神。幾重もの聖盾と強化を剥がさねば刃は通らない。',
  },
  overlord_mord: {
    id: 'overlord_mord', name: '冥淵の呪王モルド', element: 'dark', race: 'monster', role: 'debuffer', isBoss: true, isOverlord: true,
    stats: { hp: 48000, atk: 485, def: 255, spd: 118 },
    skills: [
      { name: '冥界瘴気波', cd: 5.2, mult: 1.5, target: 'all_allies', status: [{ id: 'poison', chance: 0.95, dur: 7 }, { id: 'anti_heal', chance: 0.95, dur: 7 }] },
      { name: '万呪崩壊儀式', cd: 9.8, castSec: 3.2, mult: 2.95, target: 'all_allies', status: [{ id: 'vuln', chance: 1.0, dur: 7 }, { id: 'def_down', chance: 1.0, dur: 7 }] },
    ],
    phase2: { name: '深淵呪詛開花', desc: '味方回復効果大幅阻害・攻撃+30%・毒強化', atkMult: 1.3, auraAntiHeal: true },
    gimmick: 'HP50%で常時回復阻害域！回復頼みは危険、シールド軸（ガルド/ソリス/逆転の天秤）＋光属性で挑め！',
    lore: '死霊と禁書の残滓が王冠を象った呪詛の王。癒やしの光を腐らせる瘴気を纏う。',
  },
  overlord_kaiser: {
    id: 'overlord_kaiser', name: '鋼鉄の百足機カイザー', element: 'none', race: 'machine', role: 'tank', isBoss: true, isOverlord: true,
    stats: { hp: 52000, atk: 505, def: 310, spd: 112 },
    skills: [
      { name: '多節砲斉射', cd: 5.4, mult: 1.55, target: 'all_allies', status: { id: 'def_down', chance: 0.85, dur: 6 } },
      { name: '連結修復プロトコル', cd: 10.0, castSec: 3.0, mult: 2.6, target: 'all_allies', selfHealPct: 0.12 },
    ],
    phase2: { name: '全節暴走駆動', desc: '速度+25%・攻撃+25%・連続砲撃', spdMult: 1.25, atkMult: 1.25 },
    gimmick: '修復詠唱をCCブレイクまたは治阻で止め、貫通・継続ダメで重装甲を削り切れ！',
    lore: '百の炉心節を連結した超巨大掘削戦艦。一節が壊れても即座に連結修復を行う。',
  },
  overlord_titania: {
    id: 'overlord_titania', name: '万象の幻妖ティターニア', element: 'wind', race: 'fairy', role: 'cc', isBoss: true, isOverlord: true,
    stats: { hp: 54000, atk: 520, def: 270, spd: 128 },
    skills: [
      { name: '六界幻惑舞', cd: 5.0, mult: 1.55, target: 'all_allies', status: [{ id: 'silence', chance: 0.75, dur: 2.5 }, { id: 'atk_down', chance: 0.85, dur: 6 }] },
      { name: '万象反転の夜', cd: 9.6, castSec: 3.1, mult: 3.05, target: 'all_allies', status: { id: 'stun', chance: 0.8, dur: 2.0 } },
    ],
    phase2: { name: '万象乱舞・属性変転', desc: '全能力+25%・属性シフト＆異常耐性上昇', atkMult: 1.25, spdMult: 1.2, elemShift: true },
    gimmick: 'HP50%で周期的に属性変化！無属性軸（クロノ/セラ/ゼノン/オルガ）や混成宿縁が輝く！',
    lore: '六つの世界の境界を遊ぶ幻惑の妖精女王。羽の色が変わるたび法則そのものが書き換わる。',
  },
  overlord_omega: {
    id: 'overlord_omega', name: '終焉の黒竜オメガ', element: 'dark', race: 'dragon', role: 'dealer', isBoss: true, isOverlord: true,
    stats: { hp: 68000, atk: 590, def: 325, spd: 124 },
    skills: [
      { name: '終焉の黒炎', cd: 5.0, mult: 1.75, target: 'all_allies', status: [{ id: 'burn', chance: 0.9, dur: 6 }, { id: 'vuln', chance: 0.9, dur: 6 }] },
      { name: '星界崩壊ノヴァ', cd: 9.5, castSec: 3.2, mult: 3.45, target: 'all_allies', ignoreDef: 0.35, selfShieldPct: 0.14 },
    ],
    phase2: { name: '零界龍覚醒', desc: '攻撃+32%・速度+22%・聖盾展開・全ギミック複合', atkMult: 1.32, spdMult: 1.22, phaseShield: 0.2 },
    gimmick: '最終覇者。詠唱ブレイク・シールド・浄化・貫通・宿縁シナジーのすべてを結集して撃破せよ！',
    lore: '星図の外縁から飛来した終焉の黒竜。神話も機械も焼き尽くす圧倒的威容を誇る真の頂点。',
  },

  // --- 五柱の儀（固定5連戦専用・強敵5柱） ---
  pillar_1: {
    id: 'pillar_1', name: '第一柱・紅蓮の門番', element: 'fire', race: 'dragon', role: 'tank', isBoss: true,
    stats: { hp: 24000, atk: 360, def: 240, spd: 102 },
    skills: [{ name: '門番の業火', cd: 5.6, mult: 1.5, target: 'all_allies', status: { id: 'burn', chance: 0.85, dur: 6 } }],
    lore: '五柱の儀の第一関門を司る炎竜の門番。挑む者の耐久力をまず検める。',
  },
  pillar_2: {
    id: 'pillar_2', name: '第二柱・蒼氷の測者', element: 'water', race: 'machine', role: 'cc', isBoss: true,
    stats: { hp: 26000, atk: 385, def: 235, spd: 114 },
    skills: [{ name: '氷結測量波', cd: 6.0, castSec: 2.8, mult: 2.1, target: 'all_allies', status: { id: 'freeze', chance: 0.8, dur: 2.2 } }],
    lore: '五柱の儀の第二関門。精密な氷結波で編成の耐性とCC対策を試す。',
  },
  pillar_3: {
    id: 'pillar_3', name: '第三柱・翠嵐の狩手', element: 'wind', race: 'beast', role: 'dealer', isBoss: true,
    stats: { hp: 28000, atk: 430, def: 210, spd: 132 },
    skills: [{ name: '迅嵐連襲', cd: 4.5, mult: 1.85, target: 'ally', selfBuff: [{ id: 'evade', dur: 4 }] }],
    lore: '五柱の儀の第三関門。消耗した前衛へ容赦なき高速連撃を浴びせる。',
  },
  pillar_4: {
    id: 'pillar_4', name: '第四柱・白銀の裁官', element: 'light', race: 'god', role: 'buffer', isBoss: true,
    stats: { hp: 31000, atk: 445, def: 265, spd: 116 },
    skills: [{ name: '聖盾審判', cd: 5.8, mult: 1.65, target: 'all_allies', selfShieldPct: 0.18, selfBuff: [{ id: 'def_up', dur: 6 }] }],
    lore: '五柱の儀の第四関門。重厚な聖盾とバフで長期戦の継戦力を試す。',
  },
  pillar_5: {
    id: 'pillar_5', name: '第五柱・虚無の王座', element: 'none', race: 'god', role: 'dealer', isBoss: true,
    stats: { hp: 42000, atk: 515, def: 285, spd: 122 },
    skills: [
      { name: '虚空律動', cd: 5.2, mult: 1.65, target: 'all_allies', status: { id: 'vuln', chance: 0.9, dur: 6 } },
      { name: '五柱終極裁定', cd: 9.5, castSec: 3.1, mult: 3.1, target: 'all_allies', ignoreDef: 0.35 },
    ],
    phase2: { name: '虚無玉座開放', desc: '全能力+25%・終極裁定加速', atkMult: 1.25, spdMult: 1.18 },
    lore: '五柱の儀の最終試練。連戦の果てに残された編成の真価を問う無属性の玉座。',
  },

  // --- 模擬計測室（30秒DPS計測ターゲット） ---
  dummy_single: {
    id: 'dummy_single', name: '計測機・単体零号', element: 'none', race: 'machine', role: 'tank', isDummy: true,
    stats: { hp: 9999999, atk: 120, def: 150, spd: 90 },
    skills: [{ name: '応答脈動', cd: 6.0, mult: 1.0, target: 'ally' }],
    lore: '単体火力と回転率を30秒間正確に計測するための無属性試験機。',
  },
  dummy_multi: {
    id: 'dummy_multi', name: '計測機・群隊式', element: 'none', race: 'machine', role: 'tank', isDummy: true,
    stats: { hp: 9999999, atk: 95, def: 130, spd: 90 },
    skills: [{ name: '群隊脈動', cd: 6.5, mult: 0.85, target: 'ally' }],
    lore: '範囲火力・連鎖起爆の性能を3体同時で検証する試験機群。',
  },
  dummy_caster: {
    id: 'dummy_caster', name: '計測機・詠唱試験型', element: 'none', race: 'machine', role: 'cc', isDummy: true,
    stats: { hp: 9999999, atk: 140, def: 160, spd: 100 },
    skills: [{ name: '模擬大技詠唱', cd: 7.0, castSec: 3.2, mult: 1.4, target: 'all_allies' }],
    lore: '定期的な詠唱を発動し、CCブレイク編成の効率と安定性を計測する試験機。',
  },
});

// 本編6領域（各5ステージ＝計30ステージ：初期戦力18,000基準から10〜18秒の観戦＆育成手応えがある黄金カーブ）
export const REALMS = deepFreeze([
  {
    id: 'realm_1', name: '紅蓮機鋼域', short: '紅蓮', theme: '炎×機械', element: 'fire', color: '#E84A27',
    stages: [
      { id: '1-1', name: '1-1 蒸気門', power: 16000, scale: 3.4, enemies: ['e_steam_hound', 'e_steam_hound'], reward: { crystal: 80, gold: 260, exp: 200, dropTier: 1 } },
      { id: '1-2', name: '1-2 溶鉄路', power: 19500, scale: 3.9, enemies: ['e_slag_golem', 'e_steam_hound'], reward: { crystal: 90, gold: 320, exp: 250, dropTier: 1 } },
      { id: '1-3', name: '1-3 煤煙炉', power: 23000, scale: 4.3, enemies: ['e_slag_golem', 'e_ash_imp', 'e_steam_hound'], reward: { crystal: 100, gold: 380, exp: 310, dropTier: 1 } },
      { id: '1-4', name: '1-4 鍛造回廊', power: 27000, scale: 4.7, enemies: ['e_slag_golem', 'e_slag_golem', 'e_ash_imp'], reward: { crystal: 110, gold: 450, exp: 370, dropTier: 2 } },
      { id: '1-5', name: '1-5 第一炉心殿', power: 32000, scale: 3.3, enemies: ['e_boss_furnace', 'e_ash_imp'], isBoss: true, firstSeal: 4, unlockAbility: 'ga_purify', reward: { crystal: 240, gold: 700, exp: 540, dropTier: 2, uniqueChance: 0.16 } },
    ],
  },
  {
    id: 'realm_2', name: '蒼穹星海廊', short: '蒼穹', theme: '水×妖精', element: 'water', color: '#3898B8',
    stages: [
      { id: '2-1', name: '2-1 硝子桟橋', power: 36000, scale: 3.4, enemies: ['e_frost_knight', 'e_tide_sprite'], reward: { crystal: 100, gold: 520, exp: 420, dropTier: 2 } },
      { id: '2-2', name: '2-2 珊瑚水路', power: 41000, scale: 3.8, enemies: ['e_frost_knight', 'e_coral_drake', 'e_tide_sprite'], reward: { crystal: 110, gold: 600, exp: 490, dropTier: 2 } },
      { id: '2-3', name: '2-3 氷鏡回廊', power: 46000, scale: 4.1, enemies: ['e_coral_drake', 'e_coral_drake', 'e_tide_sprite'], reward: { crystal: 120, gold: 680, exp: 560, dropTier: 2 } },
      { id: '2-4', name: '2-4 蒼潮の間', power: 52000, scale: 4.4, enemies: ['e_frost_knight', 'e_frost_knight', 'e_coral_drake', 'e_tide_sprite'], reward: { crystal: 130, gold: 770, exp: 640, dropTier: 3 } },
      { id: '2-5', name: '2-5 星海音楽堂', power: 59000, scale: 3.2, enemies: ['e_boss_siren', 'e_frost_knight'], isBoss: true, firstSeal: 5, unlockAbility: 'ga_vampire', unlockTattoo: 'tat_glass_prism', reward: { crystal: 280, gold: 1060, exp: 840, dropTier: 3, uniqueChance: 0.2 } },
    ],
  },
  {
    id: 'realm_3', name: '翠嵐古樹塔', short: '翠嵐', theme: '風×獣・人間', element: 'wind', color: '#4EBD8A',
    stages: [
      { id: '3-1', name: '3-1 風車下層', power: 65000, scale: 3.5, enemies: ['e_wind_wolf', 'e_turbine_sentry'], reward: { crystal: 120, gold: 880, exp: 720, dropTier: 3 } },
      { id: '3-2', name: '3-2 茨の螺旋', power: 72000, scale: 3.8, enemies: ['e_wind_wolf', 'e_thorn_sylph', 'e_turbine_sentry'], reward: { crystal: 130, gold: 1000, exp: 820, dropTier: 3 } },
      { id: '3-3', name: '3-3 疾風歯車層', power: 80000, scale: 4.1, enemies: ['e_wind_wolf', 'e_wind_wolf', 'e_thorn_sylph'], reward: { crystal: 140, gold: 1120, exp: 920, dropTier: 3 } },
      { id: '3-4', name: '3-4 雲海展望橋', power: 88000, scale: 4.4, enemies: ['e_turbine_sentry', 'e_wind_wolf', 'e_wind_wolf', 'e_thorn_sylph'], reward: { crystal: 150, gold: 1280, exp: 1040, dropTier: 4 } },
      { id: '3-5', name: '3-5 古樹頂上巣', power: 98000, scale: 3.3, enemies: ['e_boss_griffin', 'e_turbine_sentry'], isBoss: true, firstSeal: 6, unlockAbility: 'ga_breaker', unlockTattoo: 'tat_twin_wedge', reward: { crystal: 320, gold: 1750, exp: 1360, dropTier: 4, uniqueChance: 0.24 } },
    ],
  },
  {
    id: 'realm_4', name: '白銀聖律殿', short: '白銀', theme: '光×神', element: 'light', color: '#F2C96B',
    stages: [
      { id: '4-1', name: '4-1 白銀列柱', power: 108000, scale: 3.4, enemies: ['e_silver_warden', 'e_prism_cherub'], reward: { crystal: 140, gold: 1480, exp: 1180, dropTier: 4 } },
      { id: '4-2', name: '4-2 審判回廊', power: 118000, scale: 3.7, enemies: ['e_silver_warden', 'e_judge_automaton', 'e_prism_cherub'], reward: { crystal: 150, gold: 1660, exp: 1320, dropTier: 4 } },
      { id: '4-3', name: '4-3 光輪書庫', power: 128000, scale: 4.0, enemies: ['e_judge_automaton', 'e_judge_automaton', 'e_prism_cherub'], reward: { crystal: 160, gold: 1840, exp: 1480, dropTier: 4 } },
      { id: '4-4', name: '4-4 聖典の祭壇', power: 140000, scale: 4.3, enemies: ['e_silver_warden', 'e_silver_warden', 'e_judge_automaton', 'e_prism_cherub'], reward: { crystal: 170, gold: 2060, exp: 1660, dropTier: 5 } },
      { id: '4-5', name: '4-5 白銀至聖所', power: 155000, scale: 3.3, enemies: ['e_boss_seraph', 'e_silver_warden'], isBoss: true, firstSeal: 6, unlockAbility: 'ga_ult_surge', reward: { crystal: 380, gold: 2800, exp: 2150, dropTier: 5, uniqueChance: 0.28 } },
    ],
  },
  {
    id: 'realm_5', name: '冥淵竜骸界', short: '冥淵', theme: '闇×竜・魔物', element: 'dark', color: '#9D62E8',
    stages: [
      { id: '5-1', name: '5-1 竜骨の谷', power: 168000, scale: 3.4, enemies: ['e_bone_wyvern', 'e_curse_wraith'], reward: { crystal: 160, gold: 2350, exp: 1880, dropTier: 5 } },
      { id: '5-2', name: '5-2 瘴気坑道', power: 182000, scale: 3.7, enemies: ['e_bone_wyvern', 'e_shadow_panther', 'e_curse_wraith'], reward: { crystal: 170, gold: 2600, exp: 2080, dropTier: 5 } },
      { id: '5-3', name: '5-3 禁呪の墓標', power: 196000, scale: 4.0, enemies: ['e_shadow_panther', 'e_shadow_panther', 'e_curse_wraith'], reward: { crystal: 180, gold: 2880, exp: 2320, dropTier: 5 } },
      { id: '5-4', name: '5-4 黒翼の断崖', power: 212000, scale: 4.3, enemies: ['e_bone_wyvern', 'e_bone_wyvern', 'e_shadow_panther', 'e_curse_wraith'], reward: { crystal: 190, gold: 3200, exp: 2560, dropTier: 6 } },
      { id: '5-5', name: '5-5 冥淵竜玉座', power: 230000, scale: 3.4, enemies: ['e_boss_necrodragon', 'e_curse_wraith'], isBoss: true, firstSeal: 8, reward: { crystal: 440, gold: 4200, exp: 3200, dropTier: 6, uniqueChance: 0.32 } },
    ],
  },
  {
    id: 'realm_6', name: '零式虚空枢', short: '虚空', theme: '無×全種族混在', element: 'none', color: '#D8D0C0',
    stages: [
      { id: '6-1', name: '6-1 観測外縁', power: 248000, scale: 3.5, enemies: ['e_null_cube', 'e_void_chimera'], reward: { crystal: 180, gold: 3600, exp: 2880, dropTier: 6 } },
      { id: '6-2', name: '6-2 因果回廊', power: 268000, scale: 3.8, enemies: ['e_null_cube', 'e_void_chimera', 'e_chrono_apostle'], reward: { crystal: 190, gold: 3980, exp: 3180, dropTier: 6 } },
      { id: '6-3', name: '6-3 星図演算層', power: 290000, scale: 4.1, enemies: ['e_void_chimera', 'e_void_chimera', 'e_chrono_apostle'], reward: { crystal: 200, gold: 4380, exp: 3500, dropTier: 6 } },
      { id: '6-4', name: '6-4 零律防壁', power: 315000, scale: 4.4, enemies: ['e_null_cube', 'e_null_cube', 'e_void_chimera', 'e_chrono_apostle'], reward: { crystal: 220, gold: 4850, exp: 3900, dropTier: 7 } },
      { id: '6-5', name: '6-5 中枢天体儀', power: 350000, scale: 3.6, enemies: ['e_boss_zero_core', 'e_chrono_apostle'], isBoss: true, firstSeal: 10, reward: { crystal: 600, gold: 6500, exp: 5000, dropTier: 7, uniqueChance: 0.4 } },
    ],
  },
]);

// 覇者討伐（8体 × 3難度［通常/苛烈/極限］＝24戦）
export const OVERLORD_TIERS = deepFreeze([
  { id: 'normal', name: '通常', scale: 2.2, rewardMult: 1.0, uniqueChance: 0.35 },
  { id: 'fierce', name: '苛烈', scale: 3.4, rewardMult: 1.75, uniqueChance: 0.55 },
  { id: 'extreme', name: '極限', scale: 5.0, rewardMult: 2.8, uniqueChance: 0.8 },
]);

export const OVERLORDS = deepFreeze([
  { id: 'ov_valga', enemyId: 'overlord_valga', minions: ['e_slag_golem'], dropUniques: ['u_furnace_core', 'u_martyr_plate'], dropCrest: 'crest_inferno', unlockAbility: 'ga_dot_lord' },
  { id: 'ov_regnas', enemyId: 'overlord_regnas', minions: ['e_coral_drake'], dropUniques: ['u_frost_prism', 'u_scale_invert'], dropCrest: 'crest_glacier', unlockTattoo: 'tat_gale_flash' },
  { id: 'ov_garuda', enemyId: 'overlord_garuda', minions: ['e_wind_wolf'], dropUniques: ['u_phantom_cloak', 'u_echo_pendulum'], dropCrest: 'crest_zero', unlockTattoo: 'tat_beast_contract' },
  { id: 'ov_astra', enemyId: 'overlord_astra', minions: ['e_silver_warden'], dropUniques: ['u_solar_halo', 'u_astral_grimoire'], dropCrest: 'crest_astral', unlockAbility: 'ga_last_stand' },
  { id: 'ov_mord', enemyId: 'overlord_mord', minions: ['e_curse_wraith'], dropUniques: ['u_blood_chalice', 'u_venom_vial'], dropCrest: 'crest_abyss' },
  { id: 'ov_kaiser', enemyId: 'overlord_kaiser', minions: ['e_null_cube', 'e_null_cube'], dropUniques: ['u_aegis_clock', 'u_thunder_coil'], dropCrest: 'crest_mecha' },
  { id: 'ov_titania', enemyId: 'overlord_titania', minions: ['e_thorn_sylph'], dropUniques: ['u_twin_resonator', 'u_void_compass'], dropCrest: 'crest_astral' },
  { id: 'ov_omega', enemyId: 'overlord_omega', minions: ['e_bone_wyvern'], dropUniques: ['u_zero_chain', 'u_execution_edge'], dropCrest: 'crest_zero' },
]);

// 制約試練（全12種の縛り攻略パズル）
export const TRIALS = deepFreeze([
  { id: 'tr_fire', name: '紅蓮単色試練', ruleText: '炎属性のみで編成', rule: { onlyElement: 'fire' }, scale: 1.0, enemies: ['e_boss_griffin', 'e_wind_wolf'], reward: { crystal: 350, seals: 4, unlockAbility: 'ga_thorns' } },
  { id: 'tr_water', name: '蒼氷単色試練', ruleText: '水属性のみで編成', rule: { onlyElement: 'water' }, scale: 1.0, enemies: ['e_boss_furnace', 'e_slag_golem'], reward: { crystal: 350, seals: 4, unlockAbility: 'ga_medic' } },
  { id: 'tr_wind', name: '翠嵐単色試練', ruleText: '風属性のみで編成', rule: { onlyElement: 'wind' }, scale: 1.15, enemies: ['e_boss_siren', 'e_coral_drake'], reward: { crystal: 380, seals: 4, unlockAbility: 'ga_execute' } },
  { id: 'tr_light_dark', name: '光闇交錯試練', ruleText: '光または闇属性のみで編成', rule: { onlyElements: ['light', 'dark'] }, scale: 1.2, enemies: ['e_boss_seraph', 'e_curse_wraith'], reward: { crystal: 420, seals: 5, unlockAbility: 'ga_rainbow' } },
  { id: 'tr_none', name: '零律無属試練', ruleText: '無属性のみで編成', rule: { onlyElement: 'none' }, scale: 1.15, enemies: ['e_boss_zero_core'], reward: { crystal: 450, seals: 5, unlockTattoo: 'tat_plague_rose' } },
  { id: 'tr_mech_god', name: '機神同盟試練', ruleText: '機械または神種族のみで編成', rule: { onlyRaces: ['machine', 'god'] }, scale: 1.25, enemies: ['e_boss_necrodragon', 'e_null_cube'], reward: { crystal: 450, seals: 5, unlockTattoo: 'tat_sanctum_wing' } },
  { id: 'tr_wild', name: '竜獣咆哮試練', ruleText: '竜または獣種族のみで編成', rule: { onlyRaces: ['dragon', 'beast'] }, scale: 1.2, enemies: ['e_boss_griffin', 'e_bone_wyvern'], reward: { crystal: 420, seals: 5, unlockAbility: 'ga_pet_bond' } },
  { id: 'tr_no_heal', name: '無癒背水試練', ruleText: 'ヒーラー禁止で撃破', rule: { banRole: 'healer' }, scale: 1.15, enemies: ['overlord_mord'], reward: { crystal: 480, seals: 6 } },
  { id: 'tr_no_tank', name: '無盾速攻試練', ruleText: 'タンク禁止で撃破', rule: { banRole: 'tank' }, scale: 1.15, enemies: ['overlord_garuda'], reward: { crystal: 480, seals: 6 } },
  { id: 'tr_duo', name: '双星精鋭試練', ruleText: '2人以下で編成し撃破', rule: { maxUnits: 2 }, scale: 0.95, enemies: ['e_boss_seraph'], reward: { crystal: 550, seals: 7 } },
  { id: 'tr_speed30', name: '三十秒決着試練', ruleText: '30秒以内に完全撃破', rule: { timeLimit: 30 }, scale: 1.1, enemies: ['overlord_valga'], reward: { crystal: 550, seals: 7 } },
  { id: 'tr_nodeath', name: '完全無欠試練', ruleText: '味方の戦闘不能0で撃破', rule: { noDeath: true }, scale: 1.3, enemies: ['overlord_omega'], reward: { crystal: 750, seals: 10 } },
]);

// 五柱の儀（固定5連戦・無限ではない！）
export const FIVE_PILLARS = deepFreeze({
  id: 'five_pillars',
  name: '五柱の儀',
  waves: [
    { wave: 1, name: '第一柱', enemies: ['pillar_1', 'e_ash_imp'] },
    { wave: 2, name: '第二柱', enemies: ['pillar_2', 'e_tide_sprite'] },
    { wave: 3, name: '第三柱', enemies: ['pillar_3', 'e_wind_wolf'] },
    { wave: 4, name: '第四柱', enemies: ['pillar_4', 'e_prism_cherub'] },
    { wave: 5, name: '第五柱', enemies: ['pillar_5'] },
  ],
  reward: { crystal: 900, seals: 12, gold: 12000, unlockAbility: 'ga_overload', unlockTattoo: 'tat_void_eye' },
});

// 模擬計測室（30秒DPS計測）
export const SIMULATIONS = deepFreeze([
  { id: 'sim_single', name: '単体DPS計測(30秒)', enemies: ['dummy_single'], duration: 30 },
  { id: 'sim_multi', name: '群隊3体計測(30秒)', enemies: ['dummy_multi', 'dummy_multi', 'dummy_multi'], duration: 30 },
  { id: 'sim_cast', name: '詠唱ブレイク計測(30秒)', enemies: ['dummy_caster'], duration: 30 },
]);
