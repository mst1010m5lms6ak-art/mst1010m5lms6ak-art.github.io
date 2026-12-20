window.Sloppers.define("data/roster-mr", function () {
  "use strict";
  // MRレアリティ 10体（欠片2・交換所4・青天井ドロップ4）
  // クラス: mechanic×2, wizard×2, priest×2, knight×1, warrior×1, assassin×1, archer×1
  // 種族: beast×2, machine×2, human×2, dragon×1, god×1, monster×1, fairy×1
  return [
    {
      id: "c_mr_01", name: "V-00", rarity: "MR", element: "light", race: "beast", cls: "mechanic",
      acquire: { type: "shard", stageId: "m_10_6", label: "欠片解放(10-6極限)" },
      profile: "第0造船廠の試作零号外骨格を纏う白獅子族の総技師長。",
      passive: { name: "零号出力統合", stat: "intPct", val: 32, desc: "INT+32% / 味方全体のATK・INT+14%・BREAK効率+15%" },
      equipNames: { weapon: "零号光子プラズマ砲", armor: "試作零号白金外骨格", acc: "統合出力コア盤" },
      skills: [
        { name: "光子パルス砲", dmgType: "mag", target: "single", ct: 0, mult: 1.38, brk: 36 },
        { name: "零号戦術展開", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, shieldPct: 28, buffs: [{ stat: "atk", pct: 36, turns: 2 }, { stat: "int", pct: 36, turns: 2 }, { stat: "spd", pct: 28, turns: 2 }] },
        { name: "光子艦隊斉射", dmgType: "mag", target: "all", ct: 4, mult: 3.45, brk: 82, debuffs: [{ stat: "def", pct: 34, turns: 2 }, { stat: "res", pct: 34, turns: 2 }] }
      ]
    },
    {
      id: "c_mr_02", name: "ツクヨ", rarity: "MR", element: "dark", race: "machine", cls: "wizard",
      acquire: { type: "shard", stageId: "m_10_4", label: "欠片解放(10-4極限)" },
      profile: "月面旧サーバー群の演算核を宿す黒磁の魔導演算姫。",
      passive: { name: "月面演算核", stat: "intPct", val: 34, desc: "INT+34% / スキル3発動時に敵全体RES-18%(2T)" },
      equipNames: { weapon: "黒磁量子ロッド", armor: "月面反射装甲ドレス", acc: "重力同期リング" },
      skills: [
        { name: "黒磁量子弾", dmgType: "mag", target: "single", ct: 0, mult: 1.40, brk: 32 },
        { name: "重力井戸展開", dmgType: "mag", target: "splash", ct: 2, mult: 2.58, brk: 56, ailment: { id: "silence", chance: 0.9, turns: 2 } },
        { name: "月蝕オーバーフロー", dmgType: "mag", target: "all", ct: 4, mult: 3.68, brk: 78, debuffs: [{ stat: "res", pct: 36, turns: 2 }] }
      ]
    },
    {
      id: "c_mr_03", name: "ミノリ", rarity: "MR", element: "void", race: "human", cls: "priest",
      acquire: { type: "exchange", currency: "wbCrest", cost: 900, label: "WB交換所" },
      profile: "全文明の医療規格を統合した境界都市の大司祭長。",
      passive: { name: "境界大祝福", stat: "resPct", val: 32, desc: "RES+32% / 味方全体の最大HP+15%・回復量+20%" },
      equipNames: { weapon: "白金統合錫杖", armor: "大司祭長の白銀外套", acc: "再生の紋章盤" },
      skills: [
        { name: "調律波動", dmgType: "mag", target: "single", ct: 0, mult: 1.32, brk: 26 },
        { name: "完全修復フィールド", dmgType: "heal", target: "allies", ct: 3, mult: 0.56, brk: 0, cleanse: 4, shieldPct: 26 },
        { name: "万象再起の祈り", dmgType: "heal", target: "allies", ct: 5, mult: 0.78, brk: 0, regen: 3, revive: 0.85, buffs: [{ stat: "atk", pct: 32, turns: 2 }, { stat: "int", pct: 32, turns: 2 }] }
      ]
    },
    {
      id: "c_mr_04", name: "オウガ", rarity: "MR", element: "fire", race: "dragon", cls: "knight",
      acquire: { type: "exchange", currency: "wbCrest", cost: 950, label: "WB交換所" },
      profile: "火山城塞を丸ごと背負うと謳われる紅蓮の古竜王騎士。",
      passive: { name: "熔岩城塞", stat: "defPct", val: 34, desc: "DEF+34% / HP+24%・挑発中の味方全体被ダメ-18%" },
      equipNames: { weapon: "紅蓮竜王の大戦槍", armor: "火山鉄板竜王鎧", acc: "竜王の炉心印" },
      skills: [
        { name: "竜王槍衝", dmgType: "phys", target: "single", ct: 0, mult: 1.38, brk: 38 },
        { name: "紅蓮絶対防壁", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 3, shieldPct: 42, buffs: [{ stat: "def", pct: 45, turns: 3 }, { stat: "res", pct: 38, turns: 3 }] },
        { name: "熔鉄圧延・天衝", dmgType: "phys", target: "all", ct: 4, mult: 3.25, brk: 88, ailment: { id: "burn", chance: 0.92, turns: 3 } }
      ]
    },
    {
      id: "c_mr_05", name: "ヌイ", rarity: "MR", element: "water", race: "god", cls: "warrior",
      acquire: { type: "exchange", currency: "wbCrest", cost: 950, label: "WB交換所" },
      profile: "潮汐と星海を裁く蒼神の双刀使い。一太刀で波を割る。",
      passive: { name: "蒼海の剣神", stat: "atkPct", val: 34, desc: "ATK+34% / 会心率+18%・BREAK中の敵へ与ダメ+35%" },
      equipNames: { weapon: "蒼神の潮割双刀", armor: "海神の白金戦装束", acc: "潮汐の勾玉" },
      skills: [
        { name: "波刃斬", dmgType: "phys", target: "single", ct: 0, mult: 1.42, brk: 34 },
        { name: "蒼嵐連続斬", dmgType: "phys", target: "splash", ct: 2, mult: 2.62, brk: 60, debuffs: [{ stat: "def", pct: 34, turns: 2 }] },
        { name: "大海断層・双閃", dmgType: "phys", target: "single", ct: 4, mult: 4.85, brk: 90 }
      ]
    },
    {
      id: "c_mr_06", name: "ヤタ", rarity: "MR", element: "wind", race: "monster", cls: "assassin",
      acquire: { type: "exchange", currency: "wbCrest", cost: 900, label: "WB交換所" },
      profile: "嵐の成層圏を制する三脚烏の魔物剣豪。",
      passive: { name: "三羽の迅雷", stat: "spdPct", val: 26, desc: "SPD+26% / 会心ダメ+45%・確定先制加速" },
      equipNames: { weapon: "嵐烏の黒羽刀", armor: "暴風耐圧外套", acc: "三連風紋環" },
      skills: [
        { name: "迅雷抜き", dmgType: "phys", target: "single", ct: 0, mult: 1.40, brk: 32 },
        { name: "三連風切", dmgType: "phys", target: "single", ct: 2, mult: 2.68, brk: 56, ailment: { id: "shock", chance: 0.9, turns: 2 } },
        { name: "成層圏一刀両断", dmgType: "phys", target: "single", ct: 4, mult: 4.92, brk: 82, ailment: { id: "bleed", chance: 0.92, turns: 3 } }
      ]
    },
    {
      id: "c_mr_07", name: "ヒスイ", rarity: "MR", element: "light", race: "fairy", cls: "archer",
      acquire: { type: "drop", stageId: "raid_light_6", label: "青天井ドロップ(光レイド)" },
      profile: "翡翠の古塔から光の軌道弓を放つ大妖精の狙撃長。",
      passive: { name: "翡翠貫通眼", stat: "breakEff", val: 38, desc: "BREAK効率+38% / 味方全体の会心ダメ+20%" },
      equipNames: { weapon: "翡翠結晶の天弓", armor: "白光羽の狙撃外套", acc: "翡翠照準プリズム" },
      skills: [
        { name: "翡翠光矢", dmgType: "phys", target: "single", ct: 0, mult: 1.38, brk: 42 },
        { name: "貫通五連星", dmgType: "phys", target: "splash", ct: 2, mult: 2.58, brk: 70, debuffs: [{ stat: "def", pct: 32, turns: 2 }] },
        { name: "天頂翡翠レーザー", dmgType: "phys", target: "all", ct: 4, mult: 3.52, brk: 92 }
      ]
    },
    {
      id: "c_mr_08", name: "X-77", rarity: "MR", element: "dark", race: "beast", cls: "mechanic",
      acquire: { type: "drop", stageId: "raid_dark_6", label: "青天井ドロップ(闇レイド)" },
      profile: "第77試験工廠が極秘建造した黒狼装甲の戦術砲撃機。",
      passive: { name: "第77試験出力", stat: "atkPct", val: 30, desc: "ATK+30% / INT+30%・状態異常の敵へ与ダメ+30%" },
      equipNames: { weapon: "77式重力レール砲", armor: "黒狼試験装甲", acc: "暗黒冷却パック" },
      skills: [
        { name: "重力散弾", dmgType: "mag", target: "single", ct: 0, mult: 1.38, brk: 36 },
        { name: "広域ジャミング展開", dmgType: "mag", target: "all", ct: 3, mult: 2.22, brk: 56, debuffs: [{ stat: "atk", pct: 32, turns: 2 }, { stat: "def", pct: 32, turns: 2 }], ailment: { id: "poison", chance: 0.85, turns: 3 } },
        { name: "77式ブラックキャノン", dmgType: "mag", target: "all", ct: 4, mult: 3.62, brk: 86 }
      ]
    },
    {
      id: "c_mr_09", name: "アマツ", rarity: "MR", element: "void", race: "machine", cls: "wizard",
      acquire: { type: "drop", stageId: "ev_6_5", label: "青天井ドロップ(イベント6)" },
      profile: "成層圏ドック全体を演算空間へ変える無属性の大魔導機。",
      passive: { name: "全領域演算", stat: "intPct", val: 36, desc: "INT+36% / スキル3威力+22%・属性相性無視安定" },
      equipNames: { weapon: "軌道演算リング杖", armor: "無垢白金フレーム", acc: "無限クロック盤" },
      skills: [
        { name: "無属性収束弾", dmgType: "mag", target: "single", ct: 0, mult: 1.42, brk: 34 },
        { name: "空間圧壊フィールド", dmgType: "mag", target: "splash", ct: 2, mult: 2.64, brk: 60, debuffs: [{ stat: "res", pct: 35, turns: 2 }] },
        { name: "境界演算・終端砲", dmgType: "mag", target: "all", ct: 4, mult: 3.78, brk: 84 }
      ]
    },
    {
      id: "c_mr_10", name: "コトハ", rarity: "MR", element: "fire", race: "human", cls: "priest",
      acquire: { type: "drop", stageId: "raid_water_6", label: "青天井ドロップ(水レイド)" },
      profile: "古の言霊と最新医療ドローンを束ねる紅衣の大神官。",
      passive: { name: "言霊の灯火", stat: "resPct", val: 34, desc: "RES+34% / 味方全体のSPD+12%・火傷無効支援" },
      equipNames: { weapon: "紅灯言霊の杖", armor: "紅白大礼装", acc: "灯火の護符盤" },
      skills: [
        { name: "灯火波動", dmgType: "mag", target: "single", ct: 0, mult: 1.34, brk: 28 },
        { name: "紅蓮再生陣", dmgType: "heal", target: "allies", ct: 3, mult: 0.58, brk: 0, cleanse: 4, buffs: [{ stat: "atk", pct: 34, turns: 2 }, { stat: "int", pct: 34, turns: 2 }] },
        { name: "不滅の灯火宣言", dmgType: "heal", target: "allies", ct: 5, mult: 0.80, brk: 0, shieldPct: 30, regen: 3, revive: 0.90 }
      ]
    }
  ];
});
