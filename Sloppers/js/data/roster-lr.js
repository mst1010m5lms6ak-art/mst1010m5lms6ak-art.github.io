window.Sloppers.define("data/roster-lr", function () {
  "use strict";
  // LRレアリティ 10体（欠片2・交換所4・青天井ドロップ4）
  // クラス: warrior×2, assassin×2, archer×2, mechanic×1, wizard×1, priest×1, knight×1
  // 種族: god×2, monster×2, fairy×2, beast×1, machine×1, human×1, dragon×1
  return [
    {
      id: "c_lr_01", name: "ライゴ", rarity: "LR", element: "void", race: "god", cls: "warrior",
      acquire: { type: "shard", stageId: "m_10_3", label: "欠片解放(10-3)" },
      profile: "天界武闘場から降臨した無属性の古武神。",
      passive: { name: "武神の気迫", stat: "atkPct", val: 28, desc: "ATK+28% / 属性不利を受けず全敵へ安定高火力" },
      equipNames: { weapon: "天鋼の大戦斧", armor: "古武神の白金鎧", acc: "闘神の数珠" },
      skills: [
        { name: "剛腕一閃", dmgType: "phys", target: "single", ct: 0, mult: 1.32, brk: 30 },
        { name: "覇気連斬", dmgType: "phys", target: "splash", ct: 2, mult: 2.28, brk: 50, buffs: [{ stat: "atk", pct: 32, turns: 2 }] },
        { name: "無双天裂撃", dmgType: "phys", target: "single", ct: 4, mult: 4.05, brk: 76 }
      ]
    },
    {
      id: "c_lr_02", name: "キサラ", rarity: "LR", element: "fire", race: "monster", cls: "assassin",
      acquire: { type: "shard", stageId: "m_10_5", label: "欠片解放(10-5)" },
      profile: "溶岩帯の高速鉄道を襲撃する紅炎の魔物剣鬼。",
      passive: { name: "紅炎連舞", stat: "crit", val: 20, desc: "会心率+20% / 火傷の敵へ会心ダメ+35%" },
      equipNames: { weapon: "紅炎双太刀", armor: "耐熱黒革コート", acc: "赤熱鎖ペンダント" },
      skills: [
        { name: "炎刃閃", dmgType: "phys", target: "single", ct: 0, mult: 1.30, brk: 28 },
        { name: "灼熱交差斬", dmgType: "phys", target: "splash", ct: 2, mult: 2.22, brk: 48, ailment: { id: "burn", chance: 0.88, turns: 3 } },
        { name: "獄炎七連斬", dmgType: "phys", target: "single", ct: 4, mult: 4.12, brk: 68, ailment: { id: "bleed", chance: 0.9, turns: 2 } }
      ]
    },
    {
      id: "c_lr_03", name: "04式", rarity: "LR", element: "light", race: "machine", cls: "archer",
      acquire: { type: "exchange", currency: "raidSeal", cost: 820, label: "レイド交換所" },
      profile: "衛星軌道からピンポイントで座標を撃ち抜く観測狙撃機。",
      passive: { name: "軌道照準補正", stat: "breakEff", val: 32, desc: "BREAK効率+32% / 命中+25・会心率+14%" },
      equipNames: { weapon: "衛星軌道照準砲", armor: "白金光学外殻", acc: "測距レンズモジュール" },
      skills: [
        { name: "測距レーザー", dmgType: "phys", target: "single", ct: 0, mult: 1.30, brk: 38 },
        { name: "三点座標射撃", dmgType: "phys", target: "splash", ct: 2, mult: 2.24, brk: 60, debuffs: [{ stat: "def", pct: 30, turns: 2 }] },
        { name: "軌道直撃ビーム", dmgType: "phys", target: "all", ct: 4, mult: 2.95, brk: 76 }
      ]
    },
    {
      id: "c_lr_04", name: "トワコ", rarity: "LR", element: "wind", race: "beast", cls: "mechanic",
      acquire: { type: "exchange", currency: "trainMark", cost: 800, label: "鍛錬交換所" },
      profile: "空中造船所の総設計士。風力タービン砲と支援機を操る。",
      passive: { name: "総設計士の采配", stat: "spdPct", val: 20, desc: "SPD+20% / 味方全体のSPD+10%" },
      equipNames: { weapon: "タービン圧縮砲", armor: "空挺整備ジャケット", acc: "設計図ホルダー" },
      skills: [
        { name: "圧縮風弾", dmgType: "mag", target: "single", ct: 0, mult: 1.28, brk: 30 },
        { name: "全機出力同期", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, buffs: [{ stat: "spd", pct: 28, turns: 2 }, { stat: "atk", pct: 30, turns: 2 }, { stat: "int", pct: 30, turns: 2 }] },
        { name: "嵐タービン斉射", dmgType: "mag", target: "all", ct: 4, mult: 2.86, brk: 66, debuffs: [{ stat: "res", pct: 28, turns: 2 }] }
      ]
    },
    {
      id: "c_lr_05", name: "アヤメ", rarity: "LR", element: "water", race: "fairy", cls: "wizard",
      acquire: { type: "exchange", currency: "eventToken", cost: 780, label: "イベント交換所" },
      profile: "氷結湖の底に眠る魔導書庫の筆頭管理者。",
      passive: { name: "氷湖の書庫", stat: "intPct", val: 28, desc: "INT+28% / 水属性味方のスキル3威力+14%" },
      equipNames: { weapon: "氷晶司書の長杖", armor: "蒼藍の司書ローブ", acc: "氷結栞ブローチ" },
      skills: [
        { name: "氷柱弾", dmgType: "mag", target: "single", ct: 0, mult: 1.32, brk: 28 },
        { name: "氷鏡結界撃", dmgType: "mag", target: "splash", ct: 2, mult: 2.30, brk: 48, ailment: { id: "freeze", chance: 0.88, turns: 2 } },
        { name: "永久凍土の奔流", dmgType: "mag", target: "all", ct: 4, mult: 3.08, brk: 64, debuffs: [{ stat: "res", pct: 32, turns: 2 }] }
      ]
    },
    {
      id: "c_lr_06", name: "スバル", rarity: "LR", element: "dark", race: "human", cls: "priest",
      acquire: { type: "exchange", currency: "arenaMedal", cost: 820, label: "闘技交換所" },
      profile: "地下街の闇医療ネットワークを束ねる外科統括医。",
      passive: { name: "闇医の執刀", stat: "resPct", val: 26, desc: "RES+26% / 回復時に味方の会心率+15%(2T)" },
      equipNames: { weapon: "黒銀パルス杖", armor: "深夜外科ロングコート", acc: "銀製バイタル針" },
      skills: [
        { name: "神経パルス", dmgType: "mag", target: "single", ct: 0, mult: 1.26, brk: 24 },
        { name: "緊急バイパス処置", dmgType: "heal", target: "allies", ct: 3, mult: 0.48, brk: 0, cleanse: 3, buffs: [{ stat: "crit", pct: 24, turns: 2 }] },
        { name: "生体完全再構築", dmgType: "heal", target: "allies", ct: 5, mult: 0.64, brk: 0, shieldPct: 24, regen: 3, revive: 0.70 }
      ]
    },
    {
      id: "c_lr_07", name: "ゾルグ", rarity: "LR", element: "void", race: "dragon", cls: "knight",
      acquire: { type: "drop", stageId: "raid_void_5", label: "青天井ドロップ(無レイド)" },
      profile: "軌道エレベーターの基礎杭を護る白鉄の古竜騎士。",
      passive: { name: "基礎杭の威圧", stat: "hpPct", val: 28, desc: "HP+28% / DEF+22%・味方竜の被ダメ-12%" },
      equipNames: { weapon: "軌道杭グレートランス", armor: "白鉄重装竜甲", acc: "耐震ダンパー紋" },
      skills: [
        { name: "杭打ち突き", dmgType: "phys", target: "single", ct: 0, mult: 1.30, brk: 34 },
        { name: "不動基礎陣", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 3, shieldPct: 36, buffs: [{ stat: "def", pct: 40, turns: 2 }, { stat: "res", pct: 32, turns: 2 }] },
        { name: "地殻破砕突進", dmgType: "phys", target: "all", ct: 4, mult: 2.74, brk: 72, ailment: { id: "stun", chance: 0.6, turns: 1 } }
      ]
    },
    {
      id: "c_lr_08", name: "カノン", rarity: "LR", element: "fire", race: "god", cls: "warrior",
      acquire: { type: "drop", stageId: "raid_fire_5", label: "青天井ドロップ(炎レイド)" },
      profile: "熔鉄の神殿で千本の名剣を鍛えた鍛冶神の女傑。",
      passive: { name: "千剣鍛造", stat: "atkPct", val: 28, desc: "ATK+28% / BREAK中の敵へ与ダメ+28%" },
      equipNames: { weapon: "熔鉄神の大剣", armor: "鍛冶神の赤金甲", acc: "金床の刻印環" },
      skills: [
        { name: "赤熱斬", dmgType: "phys", target: "single", ct: 0, mult: 1.32, brk: 30 },
        { name: "鍛冶場連打", dmgType: "phys", target: "splash", ct: 2, mult: 2.34, brk: 54, debuffs: [{ stat: "def", pct: 30, turns: 2 }] },
        { name: "千剣熔解一閃", dmgType: "phys", target: "single", ct: 4, mult: 4.24, brk: 78, ailment: { id: "burn", chance: 0.9, turns: 3 } }
      ]
    },
    {
      id: "c_lr_09", name: "ハクア", rarity: "LR", element: "water", race: "monster", cls: "assassin",
      acquire: { type: "drop", stageId: "ev_4_5", label: "青天井ドロップ(イベント4)" },
      profile: "氷海を泳ぐ深海魔物の短槍使い。静かに急所を貫く。",
      passive: { name: "深海無音", stat: "spdPct", val: 22, desc: "SPD+22% / 会心ダメ+36%" },
      equipNames: { weapon: "氷骨の双短槍", armor: "深海鱗の黒外套", acc: "冷光真珠" },
      skills: [
        { name: "氷槍刺し", dmgType: "phys", target: "single", ct: 0, mult: 1.32, brk: 28 },
        { name: "急冷穿孔", dmgType: "phys", target: "single", ct: 2, mult: 2.38, brk: 48, ailment: { id: "freeze", chance: 0.85, turns: 2 } },
        { name: "海溝連続貫通", dmgType: "phys", target: "single", ct: 4, mult: 4.18, brk: 70 }
      ]
    },
    {
      id: "c_lr_10", name: "イブキ", rarity: "LR", element: "wind", race: "fairy", cls: "archer",
      acquire: { type: "drop", stageId: "ev_5_5", label: "青天井ドロップ(イベント5)" },
      profile: "成層圏のジェット気流を矢に乗せる蒼風の妖精射手。",
      passive: { name: "成層圏気流", stat: "breakEff", val: 30, desc: "BREAK効率+30% / SPD+16%" },
      equipNames: { weapon: "気流増幅リカーブ弓", armor: "成層圏羽織", acc: "風紋ブローチ" },
      skills: [
        { name: "ジェット矢", dmgType: "phys", target: "single", ct: 0, mult: 1.30, brk: 36 },
        { name: "乱気流連射", dmgType: "phys", target: "splash", ct: 2, mult: 2.28, brk: 58, debuffs: [{ stat: "spd", pct: 24, turns: 2 }] },
        { name: "成層圏暴風矢雨", dmgType: "phys", target: "all", ct: 4, mult: 2.98, brk: 74 }
      ]
    }
  ];
});
