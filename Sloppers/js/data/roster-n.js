window.Sloppers.define("data/roster-n", function () {
  "use strict";
  // Nレアリティ 10体（初期2・進行4・欠片4）
  // クラス: knight×2, warrior×2, assassin×2, archer×1, mechanic×1, wizard×1, priest×1
  // 種族: human×2, dragon×2, god×2, monster×1, fairy×1, beast×1, machine×1
  return [
    {
      id: "c_n_01", name: "タカギ", rarity: "N", element: "fire", race: "human", cls: "knight",
      acquire: { type: "initial", label: "初期加入" },
      profile: "高炉第3区画の現場番。耐熱鉄板を盾に前線を支える。",
      passive: { name: "炉前慣れ", stat: "defPct", val: 12, desc: "DEF+12% / 挑発中の被ダメージ-10%" },
      equipNames: { weapon: "鋳鉄スラグ棒", armor: "耐熱溶接エプロン", acc: "炉温計バッジ" },
      skills: [
        { name: "鉄板打ち", dmgType: "phys", target: "single", ct: 0, mult: 1.05, brk: 22 },
        { name: "炉前仁王", dmgType: "phys", target: "self", ct: 2, mult: 0, brk: 0, taunt: 2, shieldPct: 20, buffs: [{ stat: "def", pct: 25, turns: 2 }] },
        { name: "熱鉄突貫", dmgType: "phys", target: "splash", ct: 4, mult: 1.85, brk: 42, ailment: { id: "burn", chance: 0.65, turns: 2 } }
      ]
    },
    {
      id: "c_n_02", name: "ゲンジ", rarity: "N", element: "water", race: "dragon", cls: "warrior",
      acquire: { type: "initial", label: "初期加入" },
      profile: "港湾造船所の竜族工員。重鉄管を一振りで振り抜く。",
      passive: { name: "潮風の剛腕", stat: "atkPct", val: 12, desc: "ATK+12% / 水属性スキル威力+8%" },
      equipNames: { weapon: "造船用リベット大槌", armor: "防水鱗外套", acc: "真鍮ホイッスル" },
      skills: [
        { name: "鉄管振り", dmgType: "phys", target: "single", ct: 0, mult: 1.12, brk: 20 },
        { name: "飛沫斬り", dmgType: "phys", target: "splash", ct: 2, mult: 1.50, brk: 30, debuffs: [{ stat: "def", pct: 18, turns: 2 }] },
        { name: "波割り強打", dmgType: "phys", target: "single", ct: 4, mult: 2.35, brk: 48 }
      ]
    },
    {
      id: "c_n_03", name: "クロハ", rarity: "N", element: "wind", race: "god", cls: "assassin",
      acquire: { type: "main", stageId: "m_1_3", label: "第1章 1-3初回" },
      profile: "古い社に居着く下位風神。足音も立てず背後を突く。",
      passive: { name: "つむじ歩法", stat: "spdPct", val: 10, desc: "SPD+10% / 会心率+8%" },
      equipNames: { weapon: "風切りの白刃", armor: "神域の軽装衣", acc: "鈴なしの御守り" },
      skills: [
        { name: "疾風突き", dmgType: "phys", target: "single", ct: 0, mult: 1.10, brk: 18 },
        { name: "かまいたち連", dmgType: "phys", target: "single", ct: 2, mult: 1.65, brk: 28, ailment: { id: "bleed", chance: 0.7, turns: 2 } },
        { name: "神風一閃", dmgType: "phys", target: "single", ct: 4, mult: 2.40, brk: 42, buffs: [{ stat: "spd", pct: 20, turns: 2 }] }
      ]
    },
    {
      id: "c_n_04", name: "ハヤテ", rarity: "N", element: "light", race: "monster", cls: "archer",
      acquire: { type: "main", stageId: "m_1_6", label: "第1章 1-6初回" },
      profile: "廃塔の上から光矢を飛ばす魔物見張り番。",
      passive: { name: "高所照準", stat: "breakEff", val: 15, desc: "BREAK効率+15% / 命中+10" },
      equipNames: { weapon: "反射板複合弓", armor: "塔守りの革ベスト", acc: "単眼鏡クリップ" },
      skills: [
        { name: "光矢射ち", dmgType: "phys", target: "single", ct: 0, mult: 1.08, brk: 26 },
        { name: "散光三連射", dmgType: "phys", target: "splash", ct: 2, mult: 1.48, brk: 36, ailment: { id: "blind", chance: 0.55, turns: 2 } },
        { name: "閃光貫通矢", dmgType: "phys", target: "all", ct: 4, mult: 1.72, brk: 40 }
      ]
    },
    {
      id: "c_n_05", name: "B-12", rarity: "N", element: "dark", race: "fairy", cls: "mechanic",
      acquire: { type: "main", stageId: "m_2_3", label: "第2章 2-3初回" },
      profile: "配電室に住み着いた妖精と旧式整備ユニットの合体機。",
      passive: { name: "予備回路", stat: "intPct", val: 10, desc: "INT+10% / 機械・妖精の味方SPD+5%" },
      equipNames: { weapon: "絶縁スパナ杖", armor: "鉛配線ジャケット", acc: "ヒューズ束" },
      skills: [
        { name: "静電スパーク", dmgType: "mag", target: "single", ct: 0, mult: 1.06, brk: 20 },
        { name: "電圧ブースター", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, buffs: [{ stat: "atk", pct: 20, turns: 2 }, { stat: "int", pct: 20, turns: 2 }] },
        { name: "漏電サージ", dmgType: "mag", target: "all", ct: 4, mult: 1.68, brk: 34, ailment: { id: "shock", chance: 0.65, turns: 2 } }
      ]
    },
    {
      id: "c_n_06", name: "ソメヤ", rarity: "N", element: "void", race: "beast", cls: "wizard",
      acquire: { type: "main", stageId: "m_2_6", label: "第2章 2-6初回" },
      profile: "染色工房で魔導インクを調合する獣人の術師。",
      passive: { name: "顔料調合", stat: "intPct", val: 12, desc: "INT+12% / 状態異常付与率+10%" },
      equipNames: { weapon: "顔料攪拌ロッド", armor: "染物師の前掛け", acc: "色見本リング" },
      skills: [
        { name: "魔インク弾", dmgType: "mag", target: "single", ct: 0, mult: 1.10, brk: 20 },
        { name: "溶剤飛沫", dmgType: "mag", target: "splash", ct: 2, mult: 1.52, brk: 28, debuffs: [{ stat: "res", pct: 20, turns: 2 }] },
        { name: "無彩の奔流", dmgType: "mag", target: "all", ct: 4, mult: 1.82, brk: 36 }
      ]
    },
    {
      id: "c_n_07", name: "コハル", rarity: "N", element: "fire", race: "machine", cls: "priest",
      acquire: { type: "shard", stageId: "m_1_4", label: "欠片解放(1-4)" },
      profile: "移動式野戦診療ポッドに搭載された看護ユニット。",
      passive: { name: "応急点検", stat: "resPct", val: 12, desc: "RES+12% / 回復スキル効果+10%" },
      equipNames: { weapon: "温熱治療プローブ", armor: "白塗り鋼板シェル", acc: "救急ランプ" },
      skills: [
        { name: "赤外照射", dmgType: "mag", target: "single", ct: 0, mult: 1.02, brk: 18 },
        { name: "緊急修復液", dmgType: "heal", target: "ally", ct: 2, mult: 0.36, brk: 0, cleanse: 1 },
        { name: "野戦総処置", dmgType: "heal", target: "allies", ct: 4, mult: 0.28, brk: 0, buffs: [{ stat: "def", pct: 18, turns: 2 }] }
      ]
    },
    {
      id: "c_n_08", name: "バルド", rarity: "N", element: "water", race: "machine", cls: "knight",
      acquire: { type: "shard", stageId: "m_2_2", label: "欠片解放(2-2)" },
      profile: "地下貯水路の水門を守る旧式重装甲警備フレーム。",
      passive: { name: "水門の守り", stat: "hpPct", val: 12, desc: "HP+12% / 戦闘開始時に最大HP12%シールド" },
      equipNames: { weapon: "水門鍵の戦棍", armor: "青銅リベット鎧", acc: "防水マント留め" },
      skills: [
        { name: "戦棍打ち", dmgType: "phys", target: "single", ct: 0, mult: 1.06, brk: 24 },
        { name: "防波陣形", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, shieldPct: 16, buffs: [{ stat: "res", pct: 22, turns: 2 }] },
        { name: "濁流押し", dmgType: "phys", target: "splash", ct: 4, mult: 1.78, brk: 40, debuffs: [{ stat: "atk", pct: 18, turns: 2 }] }
      ]
    },
    {
      id: "c_n_09", name: "トビオ", rarity: "N", element: "wind", race: "dragon", cls: "warrior",
      acquire: { type: "shard", stageId: "m_3_1", label: "欠片解放(3-1)" },
      profile: "風力塔の羽根修理を請け負う若い翼竜の剣士。",
      passive: { name: "上昇気流", stat: "spdPct", val: 10, desc: "SPD+10% / ATK+8%" },
      equipNames: { weapon: "軽量アルミ大剣", armor: "ハーネス付き革鎧", acc: "風速計ペンダント" },
      skills: [
        { name: "風切り斬", dmgType: "phys", target: "single", ct: 0, mult: 1.12, brk: 20 },
        { name: "突風薙ぎ", dmgType: "phys", target: "splash", ct: 2, mult: 1.56, brk: 32 },
        { name: "竜巻急降下", dmgType: "phys", target: "single", ct: 4, mult: 2.38, brk: 46, buffs: [{ stat: "spd", pct: 18, turns: 2 }] }
      ]
    },
    {
      id: "c_n_10", name: "スズカ", rarity: "N", element: "light", race: "god", cls: "assassin",
      acquire: { type: "shard", stageId: "m_3_4", label: "欠片解放(3-4)" },
      profile: "電脳神殿の検閲端末を巡回する白装束の刺客。",
      passive: { name: "白光抜刀", stat: "crit", val: 10, desc: "会心率+10% / 闇属性への与ダメージ+12%" },
      equipNames: { weapon: "光学短刀", armor: "白銀メッシュ装束", acc: "認証コード札" },
      skills: [
        { name: "光刃突き", dmgType: "phys", target: "single", ct: 0, mult: 1.10, brk: 20 },
        { name: "盲目閃撃", dmgType: "phys", target: "single", ct: 2, mult: 1.68, brk: 30, ailment: { id: "blind", chance: 0.7, turns: 2 } },
        { name: "裁断レイザー", dmgType: "phys", target: "single", ct: 4, mult: 2.44, brk: 44 }
      ]
    }
  ];
});
