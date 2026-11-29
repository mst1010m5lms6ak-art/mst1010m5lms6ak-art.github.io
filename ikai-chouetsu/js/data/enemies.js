'use strict';

import { seededRandom, getLocalDaySeed } from '../format.js';

// =========================================================================
// 領域（全5固有層 + 第6層以降の無限深淵回廊）＆ 敵性体24種（特徴・出現層完備）
// =========================================================================

export const REALM_DEFS = [
  {
    layer: 1,
    name: 'ネオン鳥居街',
    theme: '機工 × 霊式',
    aspect: 'cyber',
    desc: '蛍光鳥居と電子回廊が交錯する初層の境界街区。',
    enemies: ['e_drone', 'e_lantern', 'e_ronin', 'e_hound'],
    boss: 'b_torii_warden',
    basePower: 1.0,
    crystalMul: 1.0,
    dustMul: 1.0
  },
  {
    layer: 2,
    name: '銀鐘の大聖堂',
    theme: '秘儀 × 星律',
    aspect: 'arcane',
    desc: '星図ステンドグラスと呪鐘が響く静謐な聖域。',
    enemies: ['e_bell_garg', 'e_choir_wisp', 'e_templar', 'e_censor'],
    boss: 'b_cathedral_archon',
    basePower: 1.85,
    crystalMul: 1.7,
    dustMul: 1.5
  },
  {
    layer: 3,
    name: '朱塗りの演算回廊',
    theme: '霊式 × 機工',
    aspect: 'spirit',
    desc: '千本柱の内部に高速量子炉が脈動する朱の迷宮。',
    enemies: ['e_fox_mech', 'e_talisman_turret', 'e_oni_frame', 'e_cipher_monk'],
    boss: 'b_shogun_core',
    basePower: 3.3,
    crystalMul: 2.8,
    dustMul: 2.4
  },
  {
    layer: 4,
    name: '星蝕の時計塔',
    theme: '星律 × 秘儀',
    aspect: 'astral',
    desc: '逆回転する巨大歯車と蝕の星光が交わる高塔。',
    enemies: ['e_pendulum', 'e_chrono_knight', 'e_eclipse_eye', 'e_star_weaver'],
    boss: 'b_horologium',
    basePower: 5.9,
    crystalMul: 4.8,
    dustMul: 4.0
  },
  {
    layer: 5,
    name: '虚白の境界回廊',
    theme: '四位相混在',
    aspect: 'astral',
    desc: '四つの法則が極限まで濃縮された白銀の終端回廊。',
    enemies: ['e_prism_sentinel', 'e_void_scribe', 'e_cyber_miko', 'e_astral_reaper'],
    boss: 'b_nexus_sovereign',
    basePower: 10.6,
    crystalMul: 8.2,
    dustMul: 6.8
  }
];

export const ENEMY_DEFS = {
  e_drone: { id: 'e_drone', layer: 1, name: '警邏ドローン', aspect: 'cyber', hp: 165, atk: 24, def: 12, spd: 96, skill: 'パルス掃射', trait: '素早い単発射撃で牽制する偵察機' },
  e_lantern: { id: 'e_lantern', layer: 1, name: '提灯ゴースト', aspect: 'spirit', hp: 185, atk: 22, def: 14, spd: 88, skill: '鬼火刻印', trait: '霊火を纏い安定した耐久を持つ怪異' },
  e_ronin: { id: 'e_ronin', layer: 1, name: '機甲ロウニン', aspect: 'cyber', hp: 230, atk: 30, def: 18, spd: 92, skill: '電圧抜刀', trait: '高威力の近接抜刀を放つ機工剣士' },
  e_hound: { id: 'e_hound', layer: 1, name: '狛犬オートマタ', aspect: 'spirit', hp: 210, atk: 27, def: 17, spd: 102, skill: '双牙連撃', trait: '高速行動で前衛へ噛みつく守護機' },
  b_torii_warden: { id: 'b_torii_warden', layer: 1, name: '雷門の守護機', aspect: 'cyber', isBoss: true, hp: 780, atk: 42, def: 25, spd: 98, skill: '雷鳥居障壁', ult: '超高圧・千本雷', trait: '障壁を纏い全体雷撃を放つ第1層領域主' },

  e_bell_garg: { id: 'e_bell_garg', layer: 2, name: '鐘楼ガーゴイル', aspect: 'arcane', hp: 235, atk: 29, def: 21, spd: 88, skill: '石鐘強打', trait: '硬い石装甲で粘り強く戦う守護像' },
  e_choir_wisp: { id: 'e_choir_wisp', layer: 2, name: '聖歌ウィスプ', aspect: 'astral', hp: 195, atk: 27, def: 15, spd: 104, skill: '共鳴唱和', trait: '軽快な速度で星律波動を放つ霊体' },
  e_templar: { id: 'e_templar', layer: 2, name: '銀盾テンプラー', aspect: 'astral', hp: 275, atk: 28, def: 26, spd: 84, skill: '星盾防壁', trait: '高防御を誇るため穿孔や呪印が有効' },
  e_censor: { id: 'e_censor', layer: 2, name: '呪香の審問官', aspect: 'arcane', hp: 215, atk: 34, def: 16, spd: 96, skill: '黒煙の呪印', trait: '高い攻撃力で前衛を削る秘儀術師' },
  b_cathedral_archon: { id: 'b_cathedral_archon', layer: 2, name: '銀鐘の大司教', aspect: 'arcane', isBoss: true, hp: 900, atk: 46, def: 27, spd: 96, skill: '星蝕の祈り', ult: '大聖堂・鎮魂鐘', trait: '全体鎮魂鐘で削り切る第2層領域主' },

  e_fox_mech: { id: 'e_fox_mech', layer: 3, name: '鋼狐ユニット', aspect: 'spirit', hp: 225, atk: 34, def: 17, spd: 112, skill: '狐火レーザー', trait: '高速度で先手を取る霊式機兵' },
  e_talisman_turret: { id: 'e_talisman_turret', layer: 3, name: '霊符砲台', aspect: 'cyber', hp: 250, atk: 36, def: 22, spd: 86, skill: '連装呪砲', trait: '高火力かつ堅牢な固定霊砲台' },
  e_oni_frame: { id: 'e_oni_frame', layer: 3, name: '鬼神フレーム', aspect: 'spirit', hp: 315, atk: 38, def: 25, spd: 88, skill: '金剛粉砕', trait: '圧倒的HPと重撃を備える重装甲機' },
  e_cipher_monk: { id: 'e_cipher_monk', layer: 3, name: '暗号修行僧', aspect: 'cyber', hp: 240, atk: 31, def: 20, spd: 104, skill: '回路撹乱', trait: '均衡の取れた高速暗号術の使い手' },
  b_shogun_core: { id: 'b_shogun_core', layer: 3, name: '朱鎧の大将軍', aspect: 'spirit', isBoss: true, hp: 1040, atk: 52, def: 31, spd: 100, skill: '鬼火連装刃', ult: '演算・大天狗斬', trait: '重厚な装甲と全体斬撃を放つ第3層領域主' },

  e_pendulum: { id: 'e_pendulum', layer: 4, name: '振子カッター', aspect: 'astral', hp: 250, atk: 39, def: 19, spd: 114, skill: '刻限切断', trait: '高速かつ高火力な時空刃の機械' },
  e_chrono_knight: { id: 'e_chrono_knight', layer: 4, name: '時律の騎士', aspect: 'astral', hp: 310, atk: 36, def: 28, spd: 94, skill: '時空防壁', trait: '極めて堅い防御を持つ時計塔の衛士' },
  e_eclipse_eye: { id: 'e_eclipse_eye', layer: 4, name: '星蝕の魔眼', aspect: 'arcane', hp: 245, atk: 42, def: 18, spd: 106, skill: '虚無凝視', trait: '防御貫通級の重秘儀を放つ魔眼' },
  e_star_weaver: { id: 'e_star_weaver', layer: 4, name: '星糸の織手', aspect: 'astral', hp: 265, atk: 35, def: 21, spd: 108, skill: '軌道拘束', trait: '素早いテンポで戦線を圧迫する星術体' },
  b_horologium: { id: 'b_horologium', layer: 4, name: '逆転時計の番人', aspect: 'astral', isBoss: true, hp: 1160, atk: 56, def: 34, spd: 108, skill: '針戻し回復', ult: '零時・星蝕崩壊', trait: '高速全体崩壊技を操る第4層領域主' },

  e_prism_sentinel: { id: 'e_prism_sentinel', layer: 5, name: '稜鏡センチネル', aspect: 'cyber', hp: 300, atk: 42, def: 26, spd: 104, skill: '分光ビーム', trait: '全方位バランス型の精鋭機工兵' },
  e_void_scribe: { id: 'e_void_scribe', layer: 5, name: '虚白の書記官', aspect: 'arcane', hp: 270, atk: 45, def: 22, spd: 108, skill: '法則書換', trait: '高出力秘儀で前衛を崩壊させる書記官' },
  e_cyber_miko: { id: 'e_cyber_miko', layer: 5, name: '電脳の巫女影', aspect: 'spirit', hp: 280, atk: 43, def: 24, spd: 112, skill: '双界神楽', trait: '霊式と機工を操る高速精鋭影' },
  e_astral_reaper: { id: 'e_astral_reaper', layer: 5, name: '星界リーパー', aspect: 'astral', hp: 295, atk: 48, def: 21, spd: 116, skill: '星間刈取', trait: '最速級の猛攻を仕掛ける刈取体' },
  b_nexus_sovereign: { id: 'b_nexus_sovereign', layer: 5, name: '境界の調停者', aspect: 'arcane', isBoss: true, hp: 1380, atk: 62, def: 38, spd: 110, skill: '四位相反転', ult: '万象収束ノヴァ', trait: '四位相の頂点に君臨する終端の領域主' }
};

export const ENEMY_LIST = Object.values(ENEMY_DEFS);

export const DAILY_MUTATORS = [
  { id: 'm_overclock', name: '高速演算日', desc: '全速度+15%・霊晶獲得+25%', spdPct: 15, crystalBonus: 0.25 },
  { id: 'm_bloodmoon', name: '紅月共鳴日', desc: '会心率+12%・星屑獲得+25%', critRate: 12, dustBonus: 0.25 },
  { id: 'm_aegis', name: '霊壁高揚日', desc: '開戦障壁+18%・遺物発見+20%', startShieldPct: 18, dropBonus: 0.2 },
  { id: 'm_burst', name: '星律臨界日', desc: '臨界蓄積+25%・領域主異核+1', ultGainPct: 25, coreBonus: 1 },
  { id: 'm_prism', name: '万象祝福日', desc: '全攻撃+12%・全報酬+18%', atkPct: 12, crystalBonus: 0.18, dustBonus: 0.18 }
];

export function getTodayMutator() {
  const rng = seededRandom(getLocalDaySeed() ^ 0x9e3779b9);
  return DAILY_MUTATORS[Math.floor(rng() * DAILY_MUTATORS.length)];
}

export function getRealmInfo(layer) {
  if (layer <= REALM_DEFS.length) return REALM_DEFS[layer - 1];
  const extra = layer - REALM_DEFS.length;
  const template = REALM_DEFS[(extra - 1) % REALM_DEFS.length];
  const scale = Math.pow(1.48, extra);
  return {
    layer,
    name: `深淵回廊・${extra}区`,
    theme: `深層変異（${template.theme}）`,
    aspect: template.aspect,
    desc: `法則が極限変異した深層の第${extra}区画。高レア遺物の宝庫。`,
    enemies: template.enemies,
    boss: template.boss,
    basePower: Number((10.6 * scale).toFixed(2)),
    crystalMul: Number((8.2 * Math.pow(1.36, extra)).toFixed(2)),
    dustMul: Number((6.8 * Math.pow(1.34, extra)).toFixed(2)),
    isEndless: true
  };
}
