window.Sloppers.define("data/cores", function () {
  "use strict";

  // 特殊効果コア 36種（サブOPとは別枠で専用装備へ装着・着脱無料）
  const CORES = [
    { id: "core_01", name: "開幕防壁コア",     effect: "startShield",  baseVal: 14, unit: "%", desc: "戦闘開始時に最大HP割合のシールド展開" },
    { id: "core_02", name: "砕破加速コア",     effect: "breakCt",      baseVal: 1,  unit: "T", desc: "敵をBREAKした時に自身のスキルCT短縮" },
    { id: "core_03", name: "異常追撃コア",     effect: "ailmentDmg",   baseVal: 16, unit: "%", desc: "状態異常の敵へ与えるダメージ増加" },
    { id: "core_04", name: "吸血循環コア",     effect: "lifesteal",    baseVal: 8,  unit: "%", desc: "与ダメージの一部を自身のHPとして吸収" },
    { id: "core_05", name: "反撃回路コア",     effect: "counter",      baseVal: 35, unit: "%", desc: "被弾時に一定確率でスキル1相当の反撃" },
    { id: "core_06", name: "初動加速コア",     effect: "startAtb",     baseVal: 22, unit: "%", desc: "戦闘開始時の行動ゲージを前進させる" },
    { id: "core_07", name: "砕氷共振コア",     effect: "breakDmg",     baseVal: 20, unit: "%", desc: "BREAK中の敵へ与えるダメージ増加" },
    { id: "core_08", name: "切り札増幅コア",   effect: "skill3Boost",  baseVal: 18, unit: "%", desc: "スキル3のダメージ・回復効果を増幅" },
    { id: "core_09", name: "貫通穿孔コア",     effect: "defPen",       baseVal: 15, unit: "%", desc: "物理・魔法攻撃時に対象のDEF/RESを一部無視" },
    { id: "core_10", name: "撃破加速コア",     effect: "killAtb",      baseVal: 30, unit: "%", desc: "敵を撃破した時に自身の行動ゲージ前進" },
    { id: "core_11", name: "会心駆動コア",     effect: "critAtb",      baseVal: 12, unit: "%", desc: "会心発生時に自身の行動ゲージ前進" },
    { id: "core_12", name: "治癒増幅コア",     effect: "healOut",      baseVal: 18, unit: "%", desc: "自身が与えるHP回復量を増幅" },
    { id: "core_13", name: "被治癒強化コア",   effect: "healIn",       baseVal: 20, unit: "%", desc: "自身が受けるHP回復量を増加" },
    { id: "core_14", name: "背水出力コア",     effect: "lowHpDmg",     baseVal: 28, unit: "%", desc: "自身のHPが減るほど与ダメージが上昇" },
    { id: "core_15", name: "満タン強撃コア",   effect: "fullHpDmg",    baseVal: 18, unit: "%", desc: "自身のHP80%以上の時に与ダメージ増加" },
    { id: "core_16", name: "炎属性増幅コア",   effect: "elFireDmg",    baseVal: 16, unit: "%", desc: "炎属性スキルの与ダメージ増加" },
    { id: "core_17", name: "水属性増幅コア",   effect: "elWaterDmg",   baseVal: 16, unit: "%", desc: "水属性スキルの与ダメージ増加" },
    { id: "core_18", name: "風属性増幅コア",   effect: "elWindDmg",    baseVal: 16, unit: "%", desc: "風属性スキルの与ダメージ増加" },
    { id: "core_19", name: "光属性増幅コア",   effect: "elLightDmg",   baseVal: 16, unit: "%", desc: "光属性スキルの与ダメージ増加" },
    { id: "core_20", name: "闇属性増幅コア",   effect: "elDarkDmg",    baseVal: 16, unit: "%", desc: "闇属性スキルの与ダメージ増加" },
    { id: "core_21", name: "無属性安定コア",   effect: "elVoidDmg",    baseVal: 18, unit: "%", desc: "無属性スキルの与ダメージ増加" },
    { id: "core_22", name: "重装甲軽減コア",   effect: "dmgReduce",    baseVal: 10, unit: "%", desc: "受けるすべてのダメージを割合軽減" },
    { id: "core_23", name: "異常耐性隔壁コア", effect: "ailmentRes",   baseVal: 24, unit: "%", desc: "状態異常の付与を一定確率で無効化" },
    { id: "core_24", name: "異常付与増幅コア", effect: "ailmentHit",   baseVal: 20, unit: "%", desc: "状態異常の付与成功率を上昇" },
    { id: "core_25", name: "破砕集中コア",     effect: "breakPower",   baseVal: 22, unit: "%", desc: "全スキルのBREAK削り数値を増加" },
    { id: "core_26", name: "毎行動再生コア",   effect: "turnRegen",    baseVal: 5,  unit: "%", desc: "自身の行動開始時に最大HP割合を回復" },
    { id: "core_27", name: "致死回避保険コア", effect: "guts",         baseVal: 1,  unit: "回", desc: "戦闘中1度だけ致死ダメージをHP1で耐える" },
    { id: "core_28", name: "単体特化照準コア", effect: "singleBoost",  baseVal: 16, unit: "%", desc: "単体対象スキルの与ダメージ増加" },
    { id: "core_29", name: "範囲拡散砲コア",   effect: "aoeBoost",     baseVal: 15, unit: "%", desc: "範囲・全体スキルの与ダメージ増加" },
    { id: "core_30", name: "スキル2循環コア",  effect: "skill2Boost",  baseVal: 20, unit: "%", desc: "スキル2のダメージ・支援効果を増幅" },
    { id: "core_31", name: "挑発堅守コア",     effect: "tauntMit",     baseVal: 16, unit: "%", desc: "挑発状態の時に被ダメージ軽減" },
    { id: "core_32", name: "弱点特効回路コア", effect: "weakBoost",    baseVal: 20, unit: "%", desc: "属性有利攻撃時のダメージ倍率を上乗せ" },
    { id: "core_33", name: "ボス特効照準コア", effect: "bossDmg",      baseVal: 18, unit: "%", desc: "ボス・レイド・WBへの与ダメージ増加" },
    { id: "core_34", name: "連戦継戦コア",     effect: "waveHeal",     baseVal: 14, unit: "%", desc: "WAVE切替時に自身のHPを割合回復" },
    { id: "core_35", name: "会心極限コア",     effect: "critDmgAdd",   baseVal: 24, unit: "%", desc: "会心発生時のダメージ倍率を加算" },
    { id: "core_36", name: "高速演算コア",     effect: "spdFlatPct",   baseVal: 10, unit: "%", desc: "戦闘中の行動速度を常時割合上昇" }
  ];

  const BY_ID = Object.create(null);
  const VALID_ID_MAP = Object.create(null);
  for (let i = 0; i < CORES.length; i++) {
    BY_ID[CORES[i].id] = CORES[i];
    VALID_ID_MAP[CORES[i].id] = true;
  }

  const RARITY_MULT = { N: 0.75, R: 0.90, SR: 1.05, SSR: 1.25, UR: 1.50, LR: 1.80, MR: 2.20 };

  function getCoreEffectiveValue(coreInstance) {
    if (!coreInstance) return 0;
    const def = BY_ID[coreInstance.coreId];
    if (!def) return 0;
    if (def.effect === "breakCt" || def.effect === "guts") {
      return def.baseVal + (coreInstance.rarity === "MR" && coreInstance.lv >= 10 ? 1 : 0);
    }
    const rMult = RARITY_MULT[coreInstance.rarity] || 1;
    const lvMult = 1 + ((coreInstance.lv || 1) - 1) * 0.08;
    return Math.round(def.baseVal * rMult * lvMult);
  }

  function formatCoreEffect(coreInstance) {
    const def = BY_ID[coreInstance.coreId];
    if (!def) return "";
    const val = getCoreEffectiveValue(coreInstance);
    return def.desc + "（効果量: " + val + def.unit + "）";
  }

  return {
    ALL: CORES,
    BY_ID: BY_ID,
    VALID_ID_MAP: VALID_ID_MAP,
    getCoreEffectiveValue: getCoreEffectiveValue,
    formatCoreEffect: formatCoreEffect
  };
});
