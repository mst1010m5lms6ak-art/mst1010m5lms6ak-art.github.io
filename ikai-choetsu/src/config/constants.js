// ゲーム全域のマスター定数・属性相性・4段ソート規則・結界陣・宿縁・枷・作戦AI
import { deepFreeze } from '../security/sanitize.js';

export const ELEMENTS = deepFreeze([
  { id: 'fire', name: '炎', color: '#E84A27', core: '#FFE4B5', order: 0 },
  { id: 'water', name: '水', color: '#3898B8', core: '#E0F7FA', order: 1 },
  { id: 'wind', name: '風', color: '#4EBD8A', core: '#E8FFF3', order: 2 },
  { id: 'light', name: '光', color: '#F2C96B', core: '#FFFDF0', order: 3 },
  { id: 'dark', name: '闇', color: '#9D62E8', core: '#EDE0FF', order: 4 },
  { id: 'none', name: '無', color: '#D8D0C0', core: '#FFFFFF', order: 5 },
]);

export const ELEMENT_MAP = deepFreeze(
  Object.fromEntries(ELEMENTS.map((e) => [e.id, e]))
);

export const RACES = deepFreeze([
  { id: 'human', name: '人間', order: 0, synergy2: '全能力+6%', synergy3: '奥義速度+18%・全能力+10%', synergy4: '全能力+16%・会心率+12%' },
  { id: 'dragon', name: '竜', order: 1, synergy2: '攻撃+10%・HP+8%', synergy3: '攻撃+16%・貫通+12%', synergy4: '攻撃+24%・奥義威力+20%' },
  { id: 'god', name: '神', order: 2, synergy2: '回復/盾+12%', synergy3: '被ダメ-10%・異常耐性+20%', synergy4: '全与ダメ+15%・毎秒再生3%' },
  { id: 'monster', name: '魔物', order: 3, synergy2: '異常命中+18%', synergy3: 'デバフ特効+18%', synergy4: 'デバフ特効+32%・吸血+8%' },
  { id: 'fairy', name: '妖精', order: 4, synergy2: '速度+8%', synergy3: '速度+14%・CT短縮10%', synergy4: '速度+20%・バフ効果+25%' },
  { id: 'beast', name: '獣', order: 5, synergy2: '会心率+8%', synergy3: '会心率+14%・会心ダメ+20%', synergy4: '会心率+20%・吸血+12%' },
  { id: 'machine', name: '機械', order: 6, synergy2: '防御+14%', synergy3: '開始時シールド18%', synergy4: '貫通+18%・開始時シールド30%' },
]);

export const RACE_MAP = deepFreeze(
  Object.fromEntries(RACES.map((r) => [r.id, r]))
);

export const ROLES = deepFreeze([
  { id: 'tank', name: 'タンク', short: '盾', color: '#58A6D8', order: 0 },
  { id: 'dealer', name: 'ディーラー', short: '刃', color: '#E85D4A', order: 1 },
  { id: 'buffer', name: 'バッファー', short: '鼓', color: '#E8B84B', order: 2 },
  { id: 'debuffer', name: 'デバッファー', short: '蝕', color: '#C85AD8', order: 3 },
  { id: 'cc', name: 'CC', short: '縛', color: '#837CE8', order: 4 },
  { id: 'healer', name: 'ヒーラー', short: '癒', color: '#4EC28F', order: 5 },
]);

export const ROLE_MAP = deepFreeze(
  Object.fromEntries(ROLES.map((r) => [r.id, r]))
);

export const RARITIES = deepFreeze([
  { id: 'common', name: '並', color: '#A39B8F', mult: 1.0, opCount: 1, scrap: 8 },
  { id: 'good', name: '良', color: '#58A88C', mult: 1.25, opCount: 2, scrap: 18 },
  { id: 'rare', name: '希', color: '#5898D8', mult: 1.55, opCount: 3, scrap: 40 },
  { id: 'epic', name: '極', color: '#B46EE8', mult: 1.95, opCount: 3, scrap: 90 },
  { id: 'myth', name: '神', color: '#E8B84B', mult: 2.45, opCount: 4, scrap: 200 },
]);

export const RARITY_MAP = deepFreeze(
  Object.fromEntries(RARITIES.map((r) => [r.id, r]))
);

/**
 * 属性相性倍率を返す
 * 炎 > 風 > 水 > 炎 / 光 ⇔ 闇 / 無は相性変動なし
 */
export function getElementRelation(attackerElem, defenderElem) {
  if (attackerElem === 'none' || defenderElem === 'none') {
    return { dmgMult: 1.0, takenMult: 1.0, tag: 'neutral' };
  }
  if (
    (attackerElem === 'fire' && defenderElem === 'wind') ||
    (attackerElem === 'wind' && defenderElem === 'water') ||
    (attackerElem === 'water' && defenderElem === 'fire')
  ) {
    return { dmgMult: 1.3, takenMult: 0.85, tag: 'advantage' };
  }
  if (
    (attackerElem === 'wind' && defenderElem === 'fire') ||
    (attackerElem === 'water' && defenderElem === 'wind') ||
    (attackerElem === 'fire' && defenderElem === 'water')
  ) {
    return { dmgMult: 0.8, takenMult: 1.15, tag: 'disadvantage' };
  }
  if (
    (attackerElem === 'light' && defenderElem === 'dark') ||
    (attackerElem === 'dark' && defenderElem === 'light')
  ) {
    return { dmgMult: 1.25, takenMult: 1.25, tag: 'mutual' };
  }
  return { dmgMult: 1.0, takenMult: 1.0, tag: 'neutral' };
}

// 厳密な五十音順比較（カタカナ濁点・半濁点も日本語ロケールで自然整列）
const JA_COLLATOR = new Intl.Collator('ja', { sensitivity: 'variant' });

/**
 * 必須ルール：属性順 → 種族順 → ロール順 → 五十音順 の厳密4段ソート
 */
export function compareCharacters(a, b) {
  const ea = ELEMENT_MAP[a.element]?.order ?? 99;
  const eb = ELEMENT_MAP[b.element]?.order ?? 99;
  if (ea !== eb) return ea - eb;

  const ra = RACE_MAP[a.race]?.order ?? 99;
  const rb = RACE_MAP[b.race]?.order ?? 99;
  if (ra !== rb) return ra - rb;

  const roa = ROLE_MAP[a.role]?.order ?? 99;
  const rob = ROLE_MAP[b.role]?.order ?? 99;
  if (roa !== rob) return roa - rob;

  return JA_COLLATOR.compare(a.name, b.name);
}

// 結界陣（陣形全6種）
export const FORMATIONS = deepFreeze([
  {
    id: 'balanced',
    name: '標準陣',
    desc: '前衛の被ダメ-8%・ヘイト上昇、後衛の攻撃+8%・速度+5%。癖のない均衡配置。',
    effects: { frontDmgCut: 0.08, frontThreat: 1.5, backAtkPct: 0.08, backSpdPct: 0.05 },
  },
  {
    id: 'iron_wedge',
    name: '鉄壁楔陣',
    desc: '前衛の被ダメ-20%・ヘイト大幅上昇。後衛の与ダメ+15%・貫通+10%。',
    effects: { frontDmgCut: 0.2, frontThreat: 2.3, backDmgPct: 0.15, backPen: 0.1 },
  },
  {
    id: 'astral_ring',
    name: '星輪共鳴陣',
    desc: '属性・種族・宿縁シナジー効果を強化し、全員の奥義ゲージ獲得+22%。',
    effects: { allUltRate: 0.22, synergyBoost: 1.35, allSpdPct: 0.05 },
  },
  {
    id: 'gale_assault',
    name: '疾風突撃陣',
    desc: '開幕15秒間、全員の速度+28%・与ダメ+20%（代わりに被ダメ+10%）。速攻特化。',
    effects: { openingSec: 15, openingSpd: 0.28, openingDmg: 0.2, allTakenAdd: 0.1 },
  },
  {
    id: 'curse_siege',
    name: '呪縛包囲陣',
    desc: '全員の状態異常命中+28%。敵の弱体1種につき全員の与ダメ+5%（最大+30%）。',
    effects: { allAcc: 0.28, debuffScalePer: 0.05 },
  },
  {
    id: 'sanctuary',
    name: '不滅聖域陣',
    desc: '全員の回復量・シールド量+25%。HP35%以下で自動再生（毎秒最大HPの3.5%）。',
    effects: { allHealShield: 0.25, lowHpRegen: 0.035 },
  },
]);

export const FORMATION_MAP = deepFreeze(
  Object.fromEntries(FORMATIONS.map((f) => [f.id, f]))
);

// 宿縁（特定キャラ組み合わせシナジー・全10種）
export const BONDS = deepFreeze([
  {
    id: 'crimson_azure',
    name: '紅蓮と蒼雫の誓い',
    members: ['cain', 'celes'],
    minCount: 2,
    summary: '回復時に対象の次撃が必中会心＆爆燃威力+25%',
    effects: { healCritBuff: true, igniteMult: 0.25 },
    lore: '焦土の戦線で刃を振るうカインと、その背後で蒼き雫を紡ぐセレス。滅びと癒やしの両極が呼吸を合わせた瞬間、戦場に燃え残る火種は蒼炎へと昇華する。',
  },
  {
    id: 'tri_dragons',
    name: '三竜覇界',
    members: ['igna', 'levia', 'drag'],
    minCount: 2,
    summary: '竜族2体以上で奥義獲得+25%・被ダメ-12%（3体で効果1.5倍）',
    effects: { dragonUlt: 0.25, dragonCut: 0.12 },
    lore: '熔岩・深海・冥淵の三界を統べた古竜たちの共振。鱗が鳴り合うだけで大気が軋み、凡百の敵意は近づく前に砕け散る。',
  },
  {
    id: 'zero_machine',
    name: '零式機鋼連環',
    members: ['vulcan', 'gard', 'apollo', 'zenon'],
    minCount: 2,
    summary: '機械2体以上でスキル発動ごとに他機械のCT-0.45秒（最大-0.9秒）',
    effects: { mechChainCd: 0.45 },
    lore: '旧文明の設計局が遺した四体の自律機兵。互いに演算帯域を直結させることで、単独稼働時を遥かに凌ぐ連鎖砲撃網を構築する。',
  },
  {
    id: 'silver_decree',
    name: '白銀神律',
    members: ['arte', 'solis', 'chrono'],
    minCount: 2,
    summary: '神族2体以上で開幕全体聖盾14%＆異常耐性+30%',
    effects: { godShield: 0.14, godRes: 0.3 },
    lore: '裁定・守護・時律の三柱が同時に顕現するとき、戦場には白銀の律法圏が敷かれ、不当な呪詛と暴虐を退ける。',
  },
  {
    id: 'abyss_twin',
    name: '冥淵の双影',
    members: ['nox', 'vera'],
    minCount: 2,
    summary: '弱体持続+2.0秒＆ノクスの弱体特効+35%',
    effects: { debuffExt: 2.0, noxBonus: 0.35 },
    lore: '呪詛を撒く魔女ヴェラと、綻びを刈り取る処刑者ノクス。ヴェラが刻んだ死印の数を数えるように、ノクスの鎌は確実に命脈を断つ。',
  },
  {
    id: 'astral_waltz',
    name: '星霊輪舞',
    members: ['flare', 'luna', 'sylph', 'lumi'],
    minCount: 2,
    summary: '妖精2体以上でバフ効果+22%・全員の初期行動ゲージ+20%',
    effects: { fairyBuffBoost: 0.22, startAtb: 20 },
    lore: '火・氷・風・星の四妖精が織り成す円舞。軽やかな羽音が重なるほど時の流れが緩み、味方陣営だけが一段速い刻を歩み始める。',
  },
  {
    id: 'wild_roar',
    name: '野生の咆哮',
    members: ['rion', 'fen', 'olga'],
    minCount: 2,
    summary: '獣族2体以上で会心率+16%・HP55%以下で吸血+14%',
    effects: { beastCrit: 0.16, beastLowDrain: 0.14 },
    lore: '白狼・黒豹・巨熊の三獣が群れを成すとき、傷を負うほど闘争本能は研ぎ澄まされ、牙の一閃がそのまま生命力へと還る。',
  },
  {
    id: 'human_wisdom',
    name: '人の英知',
    members: ['cain', 'zepha', 'sera', 'celes'],
    minCount: 2,
    summary: '人間2体以上でブレイク時間+1.5秒＆陣形ボーナス強化',
    effects: { breakExt: 1.5, allAtkPct: 0.1 },
    lore: '神の権能も竜の鱗も持たぬ人間たちが、戦術・連携・不屈の意志を束ねた証。敵の隙を見逃さぬ連携が格上の覇者をも打ち倒す。',
  },
  {
    id: 'causal_analysis',
    name: '因果解析',
    members: ['chrono', 'zenon'],
    minCount: 2,
    summary: '敵バフ解除またはブレイク時、味方全体の行動ゲージ+18%',
    effects: { dispelAtb: 18 },
    lore: '時を視る神と法則を解く機械。敵の強化構造を丸裸にした瞬間、二者の解析結果が味方全員へ同時配信され、次の好機を強制的に手繰り寄せる。',
  },
  {
    id: 'eclipse_duality',
    name: '光闇双極',
    members: ['apollo', 'nox'],
    minCount: 2,
    summary: '光闇の相互弱点による被ダメ増を無効化し、与ダメ+28%',
    effects: { negateLightDarkTaken: true, lightDarkDmg: 0.28 },
    lore: '極光砲と冥影鎌。本来相容れぬ光と闇が背中を預け合うことで、相反する波動が互いの弱点を相殺し、純粋な破壊力のみが敵へ降り注ぐ。',
  },
]);

// キャラ別作戦AI（全5種）
export const AI_STRATEGIES = deepFreeze([
  { id: 'standard', name: '標準連携', desc: '役割に応じてバランス良く技と奥義を使用' },
  { id: 'all_out', name: '全力攻勢', desc: '攻撃技と奥義を最優先しHP残量が最も低い敵を狙う' },
  { id: 'weakness', name: '弱点集中', desc: '有利属性またはブレイク中の敵を最優先で集中攻撃' },
  { id: 'disrupt', name: '妨害優先', desc: '詠唱中の敵へCC・バフ解除・デバフを最優先投入' },
  { id: 'support', name: '守護支援', desc: '味方のHP低下や状態異常への回復・聖盾・強化を最優先' },
]);

export const AI_STRATEGY_MAP = deepFreeze(
  Object.fromEntries(AI_STRATEGIES.map((a) => [a.id, a]))
);

// 任意リスク報酬「枷（かせ）」8種スイッチ（有限固定）
export const SHACKLES = deepFreeze([
  { id: 'enemy_hp', name: '堅牢の枷', desc: '敵HP +45%', rewardPct: 20, mod: { enemyHpMult: 1.45 } },
  { id: 'enemy_atk', name: '猛攻の枷', desc: '敵攻撃 +30%', rewardPct: 25, mod: { enemyAtkMult: 1.3 } },
  { id: 'enemy_spd', name: '迅速の枷', desc: '敵速度 +22%', rewardPct: 20, mod: { enemySpdMult: 1.22 } },
  { id: 'heal_cut', name: '枯渇の枷', desc: '味方回復量 -35%', rewardPct: 25, mod: { allyHealMult: 0.65 } },
  { id: 'fast_cast', name: '急詠の枷', desc: '敵の詠唱時間 -25%', rewardPct: 25, mod: { enemyCastMult: 0.75 } },
  { id: 'time_45', name: '刻限の枷', desc: '戦闘制限時間 45秒', rewardPct: 30, mod: { timeLimit: 45 } },
  { id: 'max_3', name: '精鋭の枷', desc: '出撃上限 3人以下', rewardPct: 35, mod: { maxUnits: 3 } },
  { id: 'no_revive', name: '背水の枷', desc: '被ダメ+20% / 与ダメ+10%', rewardPct: 20, mod: { allyTakenMult: 1.2, allyDmgMult: 1.1 } },
]);

// 状態異常・バフ定義（上半分リアルタイム表示＆戦闘計算で共通使用）
export const STATUS_DEFS = deepFreeze({
  burn: { id: 'burn', name: '火傷', short: '火', kind: 'debuff', color: '#E84A27', maxStack: 5 },
  poison: { id: 'poison', name: '毒', short: '毒', kind: 'debuff', color: '#9D62E8', maxStack: 5 },
  erode: { id: 'erode', name: '浸食', short: '浸', kind: 'debuff', color: '#3898B8', maxStack: 3 },
  def_down: { id: 'def_down', name: '破甲', short: '破', kind: 'debuff', color: '#D97729', maxStack: 3 },
  atk_down: { id: 'atk_down', name: '弱体', short: '弱', kind: 'debuff', color: '#8C7A6B', maxStack: 2 },
  vuln: { id: 'vuln', name: '被増', short: '脆', kind: 'debuff', color: '#D93829', maxStack: 3 },
  anti_heal: { id: 'anti_heal', name: '治阻', short: '阻', kind: 'debuff', color: '#A83258', maxStack: 1 },
  slow: { id: 'slow', name: '減速', short: '遅', kind: 'debuff', color: '#4B88A8', maxStack: 2 },
  stun: { id: 'stun', name: '気絶', short: '絶', kind: 'cc', color: '#F2C96B', maxStack: 1 },
  freeze: { id: 'freeze', name: '凍結', short: '凍', kind: 'cc', color: '#78D6F0', maxStack: 1 },
  silence: { id: 'silence', name: '沈黙', short: '黙', kind: 'cc', color: '#9888E8', maxStack: 1 },
  timestop: { id: 'timestop', name: '時止', short: '時', kind: 'cc', color: '#EFECE4', maxStack: 1 },
  broken: { id: 'broken', name: '崩壊', short: '崩', kind: 'cc', color: '#D93829', maxStack: 1 },

  atk_up: { id: 'atk_up', name: '攻昂', short: '攻', kind: 'buff', color: '#E86A3A', maxStack: 3 },
  def_up: { id: 'def_up', name: '堅守', short: '堅', kind: 'buff', color: '#58A6D8', maxStack: 3 },
  spd_up: { id: 'spd_up', name: '加速', short: '速', kind: 'buff', color: '#4EBD8A', maxStack: 3 },
  crit_up: { id: 'crit_up', name: '鋭眼', short: '会', kind: 'buff', color: '#F2C96B', maxStack: 2 },
  regen: { id: 'regen', name: '再生', short: '再', kind: 'buff', color: '#4EC28F', maxStack: 3 },
  taunt: { id: 'taunt', name: '挑発', short: '挑', kind: 'buff', color: '#D93829', maxStack: 1 },
  evade: { id: 'evade', name: '見切', short: '避', kind: 'buff', color: '#7EE0B5', maxStack: 2 },
  revive: { id: 'revive', name: '不屈', short: '屈', kind: 'buff', color: '#FFF2B2', maxStack: 1 },
});

export const GAME_LIMITS = deepFreeze({
  MAX_LEVEL: 60,
  MAX_AWAKEN: 5,
  MAX_RELIC_LEVEL: 10,
  MAX_EQUIP_LEVEL: 20,
  MAX_SOUL_RANK: 10,
  MAX_PRESETS: 5,
  PITY_COUNT: 50,
  SUMMON_SINGLE_COST: 100,
  SUMMON_TEN_COST: 900,
  SCOUT_COST: 10,
  MAX_INVENTORY_EQUIP: 120,
  MAX_INVENTORY_ENGRAVE: 90,
  MAX_INVENTORY_CREST: 90,
  MAX_LOG_ENTRIES: 180,
  OFFLINE_MAX_SECONDS: 43200, // 最大12時間ストック
});
