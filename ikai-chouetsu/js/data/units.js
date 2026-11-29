'use strict';

// =========================================================================
// 登場キャラクター全12名（全員カタカナ名・3〜4文字・省略ゼロ）
// 最初から8名が編成可能、残4名は契約（星屑）または層到達で解放
// =========================================================================

export const STANCES = [
  { id: 'balanced', name: '均衡', desc: '攻守と臨界蓄積の標準運用', atkMul: 1.0, defMul: 1.0, spdMul: 1.0, ultMul: 1.0 },
  { id: 'assault', name: '攻勢', desc: '攻撃+18%・速度+10%・防御-14%', atkMul: 1.18, defMul: 0.86, spdMul: 1.10, ultMul: 1.05 },
  { id: 'bastion', name: '鉄壁', desc: '防御+26%・被ダメ軽減・攻撃-10%', atkMul: 0.90, defMul: 1.26, spdMul: 0.96, ultMul: 1.12 },
  { id: 'chain', name: '連鎖', desc: '臨界獲得+25%・連係発動強化', atkMul: 1.04, defMul: 0.95, spdMul: 1.08, ultMul: 1.25 }
];

export const AI_MODES = [
  { id: 'focus_low', name: '弱敵追撃', desc: '残りHP割合が低い敵を狙う' },
  { id: 'focus_high', name: '強敵制圧', desc: 'HPが高い敵やボスを優先攻撃' },
  { id: 'focus_mark', name: '看破優先', desc: '弱体・看破状態の敵を優先攻撃' },
  { id: 'support', name: '味方援護', desc: '防御・回復・支援行動を重視' }
];

export const UNIT_DEFS = [
  {
    id: 'kagura',
    name: 'カグラ',
    aspect: 'spirit',
    role: '反撃剣士',
    prefPos: 'front',
    starter: true,
    unlockCost: 0,
    base: { hp: 460, atk: 54, def: 34, spd: 102, crit: 14 },
    skillName: '朱符一閃',
    skillDesc: '斬撃ダメージ＋自身に霊符障壁',
    ultName: '八重桜結界',
    ultDesc: '敵全体に霊式斬撃＋味方全体へ障壁＆反撃付与',
    passive: '被弾時に38%で朱符反撃を即時発動',
    archetype: 'counter_tank'
  },
  {
    id: 'zeros',
    name: 'ゼロス',
    aspect: 'cyber',
    role: '連撃機兵',
    prefPos: 'front',
    starter: true,
    unlockCost: 0,
    base: { hp: 410, atk: 62, def: 28, spd: 116, crit: 20 },
    skillName: '過負荷連刃',
    skillDesc: '2回連続斬撃＋確率で装甲破砕',
    ultName: '臨界クロック解放',
    ultDesc: '単体へ4連撃＋自身を過負荷状態（速度＆攻撃増）',
    passive: '攻撃3回ごとに自動で追加追撃が発生',
    archetype: 'multi_striker'
  },
  {
    id: 'noel',
    name: 'ノエル',
    aspect: 'astral',
    role: '時空術師',
    prefPos: 'back',
    starter: true,
    unlockCost: 0,
    base: { hp: 370, atk: 44, def: 26, spd: 112, crit: 10 },
    skillName: '星環加速',
    skillDesc: '敵攻撃＋最も行動が遅い味方のゲージ+26%',
    ultName: '天球クロノス',
    ultDesc: '味方全体へ厚い星律障壁＋行動ゲージ+35%',
    passive: '開戦時に味方全体の初期行動ゲージ+20%',
    archetype: 'haste_support'
  },
  {
    id: 'val',
    name: 'ヴァル',
    aspect: 'arcane',
    role: '呪印導師',
    prefPos: 'back',
    starter: true,
    unlockCost: 0,
    base: { hp: 360, atk: 64, def: 22, spd: 104, crit: 16 },
    skillName: '紅蝕の呪印',
    skillDesc: '敵に呪印を刻印し継続ダメージを蓄積',
    ultName: '深淵起爆礼典',
    ultDesc: '敵全体へ呪印数に応じた大爆発＋自身HP吸収',
    passive: '呪印を持つ敵への与ダメージ+24%',
    archetype: 'curse_caster'
  },
  {
    id: 'reina',
    name: 'レイナ',
    aspect: 'cyber',
    role: '狙撃解析',
    prefPos: 'back',
    starter: true,
    unlockCost: 0,
    base: { hp: 335, atk: 70, def: 20, spd: 118, crit: 28 },
    skillName: '精密穿孔弾',
    skillDesc: '防御35%無視射撃＋敵に弱点看破を付与',
    ultName: '軌道収束砲',
    ultDesc: '最高HP敵へ超高倍率必中会心の一撃',
    passive: '弱点看破中の敵を攻撃時、会心ダメージ+40%',
    archetype: 'sniper'
  },
  {
    id: 'tsubaki',
    name: 'ツバキ',
    aspect: 'spirit',
    role: '結界巫女',
    prefPos: 'back',
    starter: true,
    unlockCost: 0,
    base: { hp: 400, atk: 46, def: 29, spd: 106, crit: 12 },
    skillName: '癒霊の舞符',
    skillDesc: '最も傷ついた味方を回復し弱体を1つ浄化',
    ultName: '神楽大祓',
    ultDesc: '味方全体大回復＋攻撃上昇＋追撃連係を誘発',
    passive: '味方HPが50%未満になると自動で緊急霊符回復',
    archetype: 'healer'
  },
  {
    id: 'olga',
    name: 'オルガ',
    aspect: 'arcane',
    role: '血晶騎士',
    prefPos: 'front',
    starter: true,
    unlockCost: 0,
    base: { hp: 510, atk: 56, def: 36, spd: 95, crit: 14 },
    skillName: '血晶断罪',
    skillDesc: '攻撃ダメージの35%を自身のHPとして吸収',
    ultName: '紅蓮の契約盾',
    ultDesc: '敵全体強打＋自身の減少HP比例で威力増加＆再生',
    passive: '被弾ごとに自身の臨界ゲージ+12%',
    archetype: 'drain_tank'
  },
  {
    id: 'shion',
    name: 'シオン',
    aspect: 'astral',
    role: '星詠み',
    prefPos: 'back',
    starter: true,
    unlockCost: 0,
    base: { hp: 350, atk: 60, def: 23, spd: 110, crit: 18 },
    skillName: '星屑共鳴波',
    skillDesc: '敵2体へ星律ダメージ＋味方1体の臨界+15%',
    ultName: '銀河連環収束',
    ultDesc: '敵全体へ星律大砲撃＋全味方の臨界+25%',
    passive: '味方が奥義を発動すると星屑追撃を自動発射',
    archetype: 'resonance_mage'
  },
  // 契約（星屑）で早期に解放可能な追加4名
  {
    id: 'mikoto',
    name: 'ミコト',
    aspect: 'spirit',
    role: '式神使い',
    prefPos: 'back',
    starter: false,
    unlockCost: 220,
    base: { hp: 380, atk: 65, def: 24, spd: 114, crit: 20 },
    skillName: '双式神連舞',
    skillDesc: '2体攻撃＋ランダムな味方に追撃連係を付与',
    ultName: '白狐百式陣',
    ultDesc: '敵全体連打＋味方全体の次の攻撃を2連撃化',
    passive: '味方攻撃時に24%の確率で式神が自動追撃',
    archetype: 'chain_summoner'
  },
  {
    id: 'chloe',
    name: 'クロエ',
    aspect: 'cyber',
    role: '電磁制圧',
    prefPos: 'front',
    starter: false,
    unlockCost: 340,
    base: { hp: 455, atk: 58, def: 33, spd: 112, crit: 16 },
    skillName: 'アーク衝撃波',
    skillDesc: '敵の行動ゲージ-20%＋確率で感電（麻痺）',
    ultName: '電磁ドーム展開',
    ultDesc: '敵全体へ感電付与＋味方全員に導電障壁',
    passive: '障壁維持中は防御+25%＆反射ダメージ発生',
    archetype: 'shock_guard'
  },
  {
    id: 'ares',
    name: 'アレス',
    aspect: 'astral',
    role: '星剣闘士',
    prefPos: 'front',
    starter: false,
    unlockCost: 480,
    base: { hp: 470, atk: 72, def: 31, spd: 108, crit: 24 },
    skillName: '流星両断',
    skillDesc: '会心率+25%の重斬撃＋自身へ攻撃上昇',
    ultName: '超新星断界斬',
    ultDesc: '敵全体へ防御貫通の星剣大斬撃',
    passive: '会心発生ごとに自身の攻撃+6%（最大5重複）',
    archetype: 'crit_bruiser'
  },
  {
    id: 'lilith',
    name: 'リリス',
    aspect: 'arcane',
    role: '夜霧の魔女',
    prefPos: 'back',
    starter: false,
    unlockCost: 650,
    base: { hp: 365, atk: 76, def: 22, spd: 115, crit: 22 },
    skillName: '蝕霧の審判',
    skillDesc: '敵全体へ呪印＆防御低下を同時付与',
    ultName: '終焉の月蝕',
    ultDesc: '敵全体へ特大秘儀＋敵の弱体総数×22%追撃',
    passive: '敵撃破時に味方全体のHP10%＆臨界+18%回復',
    archetype: 'eclipse_witch'
  }
];

export const UNIT_MAP = Object.fromEntries(UNIT_DEFS.map((u) => [u.id, u]));
