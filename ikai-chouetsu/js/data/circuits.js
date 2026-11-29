'use strict';

// =========================================================================
// 戦術回路（刻印チップ）全24種
// 各キャラの3回路スロットへドラッグ＆ドロップで自在に組み替え可能
// =========================================================================

export const CIRCUIT_DEFS = [
  { id: 'c_first_strike', name: '先制クロック', aspect: 'cyber', tag: '開戦', desc: '開戦時の行動ゲージ+35%', effect: { startAtb: 35 } },
  { id: 'c_double_pulse', name: '連撃回路', aspect: 'cyber', tag: '追撃', desc: '通常攻撃時に24%で追撃発動', effect: { extraHitChance: 0.24 } },
  { id: 'c_armor_pierce', name: '穿孔演算', aspect: 'cyber', tag: '貫通', desc: '敵の防御を22%無視して攻撃', effect: { defIgnore: 0.22 } },
  { id: 'c_weak_scan', name: '弱点走査', aspect: 'cyber', tag: '解析', desc: '攻撃時に35%で弱点看破を付与', effect: { applyMark: 0.35 } },
  { id: 'c_overclock', name: '限界加速', aspect: 'cyber', tag: '速度', desc: '速度+18%・被ダメ+6%', effect: { spdPct: 18, dmgTakenPct: 6 } },
  { id: 'c_crit_lens', name: '精密照準', aspect: 'cyber', tag: '会心', desc: '会心率+16%・会心倍率+20%', effect: { critRate: 16, critDmg: 20 } },

  { id: 'c_counter_seal', name: '反撃霊符', aspect: 'spirit', tag: '反撃', desc: '被弾時に30%で反撃を実行', effect: { counterChance: 0.30 } },
  { id: 'c_spirit_ward', name: '結界展開', aspect: 'spirit', tag: '障壁', desc: '開戦時に最大HP22%の障壁を展開', effect: { startShieldPct: 22 } },
  { id: 'c_chain_bond', name: '連係の楔', aspect: 'spirit', tag: '連係', desc: '味方の攻撃時に14%で連係追撃', effect: { assistChance: 0.14 } },
  { id: 'c_purify_bell', name: '清浄鈴音', aspect: 'spirit', tag: '浄化', desc: '行動開始時に自身の弱体を1つ解除', effect: { selfCleanse: true } },
  { id: 'c_iron_torii', name: '不動鳥居', aspect: 'spirit', tag: '防御', desc: '防御+22%・被ダメ-10%', effect: { defPct: 22, dmgRedPct: 10 } },
  { id: 'c_regen_charm', name: '生気循環符', aspect: 'spirit', tag: '回復', desc: '行動ごとに最大HPの6%を自動回復', effect: { turnHealPct: 6 } },

  { id: 'c_curse_spread', name: '呪印拡散', aspect: 'arcane', tag: '呪印', desc: '攻撃時に40%で呪印を付与', effect: { applyCurse: 0.40 } },
  { id: 'c_vamp_fang', name: '吸血秘儀', aspect: 'arcane', tag: '吸収', desc: '与ダメージの14%をHP回復', effect: { lifesteal: 0.14 } },
  { id: 'c_berserk_blood', name: '背水臨界', aspect: 'arcane', tag: '背水', desc: '減少HP割合に応じて攻撃最大+45%', effect: { berserkMax: 0.45 } },
  { id: 'c_execute_seal', name: '処刑刻印', aspect: 'arcane', tag: '追討', desc: 'HP40%以下の敵へ与ダメ+32%', effect: { executePct: 32 } },
  { id: 'c_dark_echo', name: '深淵残響', aspect: 'arcane', tag: '奥義', desc: '奥義ダメージ+26%', effect: { ultDmgPct: 26 } },
  { id: 'c_undying', name: '不屈の契約', aspect: 'arcane', tag: '生存', desc: '1戦闘に1回、致死ダメをHP20%で耐える', effect: { guts: true } },

  { id: 'c_full_charge', name: '星核充填', aspect: 'astral', tag: '臨界', desc: '開戦時の臨界ゲージ+45%', effect: { startUlt: 45 } },
  { id: 'c_chrono_flow', name: '時空圧縮', aspect: 'astral', tag: '加速', desc: '臨界ゲージ獲得効率+30%', effect: { ultGainPct: 30 } },
  { id: 'c_star_mirror', name: '星鏡反射', aspect: 'astral', tag: '反射', desc: '被ダメージの22%を攻撃者へ反射', effect: { reflectPct: 22 } },
  { id: 'c_team_aura', name: '星律鼓舞', aspect: 'astral', tag: '全体', desc: '自身攻撃+14%・味方全体速度+5%', effect: { atkPct: 14, teamSpdPct: 5 } },
  { id: 'c_shield_surge', name: '障壁増幅', aspect: 'astral', tag: '障壁', desc: '障壁保持中の与ダメージ+24%', effect: { shieldedAtkPct: 24 } },
  { id: 'c_nova_core', name: '万象星核', aspect: 'astral', tag: '総合', desc: 'HP+14%・攻撃+14%・防御+14%', effect: { hpPct: 14, atkPct: 14, defPct: 14 } }
];

export const CIRCUIT_MAP = Object.fromEntries(CIRCUIT_DEFS.map((c) => [c.id, c]));
