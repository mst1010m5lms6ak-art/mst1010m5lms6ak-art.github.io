window.Sloppers.define("data/roster-sr", function () {
  "use strict";
  // SRレアリティ 10体（進行4・欠片4・交換所2）
  // クラス: priest×1, knight×2, warrior×2, assassin×1, archer×1, mechanic×2, wizard×1
  // 種族: dragon×2, god×2, monster×2, fairy×1, beast×1, machine×1, human×1
  return [
    {
      id: "c_sr_01", name: "ミコト", rarity: "SR", element: "fire", race: "dragon", cls: "priest",
      acquire: { type: "main", stageId: "m_5_6", label: "第5章 5-6初回" },
      profile: "温泉発電所と神殿を兼任する紅竜の祈祷師。",
      passive: { name: "湯けむりの恵み", stat: "resPct", val: 15, desc: "RES+15% / 回復時に味方ATK+10%(1T)" },
      equipNames: { weapon: "紅玉の湯杓杖", armor: "朱絹の巫女服", acc: "硫黄結晶の根付" },
      skills: [
        { name: "火の粉払い", dmgType: "mag", target: "single", ct: 0, mult: 1.12, brk: 20 },
        { name: "温熱再生術", dmgType: "heal", target: "allies", ct: 3, mult: 0.34, brk: 0, regen: 2 },
        { name: "紅蓮の祝福", dmgType: "heal", target: "allies", ct: 5, mult: 0.44, brk: 0, cleanse: 2, buffs: [{ stat: "atk", pct: 24, turns: 2 }] }
      ]
    },
    {
      id: "c_sr_02", name: "ゴウ", rarity: "SR", element: "water", race: "god", cls: "knight",
      acquire: { type: "main", stageId: "m_6_3", label: "第6章 6-3初回" },
      profile: "海神の防波堤を背負う巨漢の重装甲神官騎士。",
      passive: { name: "鉄壁の海神", stat: "defPct", val: 16, desc: "DEF+16% / 被弾時にHP4%自己回復" },
      equipNames: { weapon: "錨鎖メイス", armor: "深海鋼の重鎧", acc: "潮汐の羅針盤" },
      skills: [
        { name: "重錨打ち", dmgType: "phys", target: "single", ct: 0, mult: 1.14, brk: 26 },
        { name: "防波の号令", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 2, shieldPct: 22, buffs: [{ stat: "def", pct: 28, turns: 2 }] },
        { name: "大渦破砕撃", dmgType: "phys", target: "splash", ct: 4, mult: 2.18, brk: 52, ailment: { id: "freeze", chance: 0.65, turns: 2 } }
      ]
    },
    {
      id: "c_sr_03", name: "ライカ", rarity: "SR", element: "wind", race: "monster", cls: "warrior",
      acquire: { type: "main", stageId: "m_6_6", label: "第6章 6-6初回" },
      profile: "雷雲の尾根を駆ける双斧の魔物傭兵。",
      passive: { name: "雷獣の勢い", stat: "atkPct", val: 16, desc: "ATK+16% / 敵撃破時にSPD+15%(2T)" },
      equipNames: { weapon: "双刃ストーム斧", armor: "絶縁革アーマー", acc: "避雷針ピアス" },
      skills: [
        { name: "双斧連撃", dmgType: "phys", target: "single", ct: 0, mult: 1.18, brk: 24 },
        { name: "疾風断ち", dmgType: "phys", target: "splash", ct: 2, mult: 1.72, brk: 36, ailment: { id: "shock", chance: 0.65, turns: 2 } },
        { name: "雷鳴旋回斬", dmgType: "phys", target: "all", ct: 4, mult: 2.08, brk: 46 }
      ]
    },
    {
      id: "c_sr_04", name: "トウマ", rarity: "SR", element: "light", race: "fairy", cls: "assassin",
      acquire: { type: "main", stageId: "m_7_3", label: "第7章 7-3初回" },
      profile: "電飾市場の裏路地を跳ぶ電脳妖精の刃使い。",
      passive: { name: "配線切断", stat: "crit", val: 14, desc: "会心率+14% / 沈黙・暗闇の敵へ与ダメ+18%" },
      equipNames: { weapon: "光ファイバー短剣", armor: "蓄光ステルス衣", acc: "信号ジャマー" },
      skills: [
        { name: "走査斬り", dmgType: "phys", target: "single", ct: 0, mult: 1.16, brk: 22 },
        { name: "回路遮断撃", dmgType: "phys", target: "single", ct: 2, mult: 1.82, brk: 36, ailment: { id: "silence", chance: 0.75, turns: 2 } },
        { name: "光速三連断", dmgType: "phys", target: "single", ct: 4, mult: 2.74, brk: 50 }
      ]
    },
    {
      id: "c_sr_05", name: "K-44", rarity: "SR", element: "dark", race: "beast", cls: "archer",
      acquire: { type: "shard", stageId: "m_5_4", label: "欠片解放(5-4)" },
      profile: "義眼スコープを装備した黒豹族の狙撃手。",
      passive: { name: "精密測距", stat: "cdmg", val: 22, desc: "会心ダメ+22% / BREAK効率+18%" },
      equipNames: { weapon: "44式磁力狙撃銃", armor: "黒豹迷彩ケープ", acc: "測距スコープ" },
      skills: [
        { name: "単発狙撃", dmgType: "phys", target: "single", ct: 0, mult: 1.15, brk: 28 },
        { name: "徹甲バースト", dmgType: "phys", target: "single", ct: 2, mult: 1.88, brk: 48, debuffs: [{ stat: "def", pct: 25, turns: 2 }] },
        { name: "暗夜零距離砲", dmgType: "phys", target: "splash", ct: 4, mult: 2.28, brk: 56 }
      ]
    },
    {
      id: "c_sr_06", name: "ナギサ", rarity: "SR", element: "void", race: "machine", cls: "mechanic",
      acquire: { type: "shard", stageId: "m_6_1", label: "欠片解放(6-1)" },
      profile: "軌道ドックの戦術管制を担う自律支援フレーム。",
      passive: { name: "管制リンク", stat: "spdPct", val: 14, desc: "SPD+14% / 味方全体の命中+10" },
      equipNames: { weapon: "管制レーザー杖", armor: "軽量チタン外殻", acc: "戦術リレー盤" },
      skills: [
        { name: "照準パルス", dmgType: "mag", target: "single", ct: 0, mult: 1.12, brk: 24 },
        { name: "クロック加速", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, buffs: [{ stat: "spd", pct: 24, turns: 2 }, { stat: "crit", pct: 18, turns: 2 }] },
        { name: "広域制圧ビーム", dmgType: "mag", target: "all", ct: 4, mult: 1.96, brk: 44, debuffs: [{ stat: "def", pct: 20, turns: 2 }] }
      ]
    },
    {
      id: "c_sr_07", name: "フェル", rarity: "SR", element: "fire", race: "human", cls: "wizard",
      acquire: { type: "shard", stageId: "m_6_4", label: "欠片解放(6-4)" },
      profile: "王立魔導学院の火薬科を飛び出した炎術師。",
      passive: { name: "高熱燃焼", stat: "intPct", val: 16, desc: "INT+16% / 火傷の敵へ与ダメ+20%" },
      equipNames: { weapon: "紅蓮火薬杖", armor: "耐火学院ローブ", acc: "発火石ブローチ" },
      skills: [
        { name: "火球投げ", dmgType: "mag", target: "single", ct: 0, mult: 1.16, brk: 22 },
        { name: "延焼ブラスト", dmgType: "mag", target: "splash", ct: 2, mult: 1.74, brk: 36, ailment: { id: "burn", chance: 0.8, turns: 2 } },
        { name: "紅蓮炉心爆撃", dmgType: "mag", target: "all", ct: 4, mult: 2.16, brk: 44, debuffs: [{ stat: "res", pct: 22, turns: 2 }] }
      ]
    },
    {
      id: "c_sr_08", name: "サヤカ", rarity: "SR", element: "water", race: "dragon", cls: "mechanic",
      acquire: { type: "shard", stageId: "m_7_1", label: "欠片解放(7-1)" },
      profile: "冷却水パイプと竜の冷気を繋いだ冷却技師。",
      passive: { name: "過冷却回路", stat: "resPct", val: 15, desc: "RES+15% / 水属性味方のINT+10%" },
      equipNames: { weapon: "液体窒素ノズル", armor: "防寒竜鱗コート", acc: "圧力計バンド" },
      skills: [
        { name: "冷気噴射", dmgType: "mag", target: "single", ct: 0, mult: 1.12, brk: 24 },
        { name: "冷却バリア", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, shieldPct: 20, buffs: [{ stat: "int", pct: 22, turns: 2 }] },
        { name: "絶対零度パージ", dmgType: "mag", target: "all", ct: 5, mult: 2.02, brk: 44, ailment: { id: "freeze", chance: 0.72, turns: 2 } }
      ]
    },
    {
      id: "c_sr_09", name: "ガルド", rarity: "SR", element: "wind", race: "god", cls: "knight",
      acquire: { type: "exchange", currency: "trainMark", cost: 220, label: "鍛錬交換所" },
      profile: "天空城塞の回廊を千年守り続ける嵐神の重騎士。",
      passive: { name: "嵐城の誓い", stat: "hpPct", val: 16, desc: "HP+16% / 味方全体の被ダメージ-6%" },
      equipNames: { weapon: "嵐神の重槍", armor: "白銀嵐鎧", acc: "城塞紋の指輪" },
      skills: [
        { name: "嵐槍突き", dmgType: "phys", target: "single", ct: 0, mult: 1.14, brk: 26 },
        { name: "旋風守護陣", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 2, buffs: [{ stat: "def", pct: 26, turns: 2 }, { stat: "spd", pct: 16, turns: 2 }] },
        { name: "天嵐破陣撃", dmgType: "phys", target: "splash", ct: 4, mult: 2.22, brk: 54, ailment: { id: "stun", chance: 0.45, turns: 1 } }
      ]
    },
    {
      id: "c_sr_10", name: "ユヅキ", rarity: "SR", element: "light", race: "monster", cls: "warrior",
      acquire: { type: "exchange", currency: "arenaMedal", cost: 240, label: "闘技交換所" },
      profile: "闘技場の地下道で鍛え上げた双角の剣闘士。",
      passive: { name: "闘志高揚", stat: "atkPct", val: 16, desc: "ATK+16% / HP50%以下で与ダメ+22%" },
      equipNames: { weapon: "白光大剣", armor: "闘士の肩当て鎧", acc: "勝者の鎖腕輪" },
      skills: [
        { name: "閃光一文字", dmgType: "phys", target: "single", ct: 0, mult: 1.18, brk: 24 },
        { name: "闘気解放", dmgType: "phys", target: "single", ct: 2, mult: 1.78, brk: 36, buffs: [{ stat: "atk", pct: 26, turns: 2 }] },
        { name: "白光連斬衝", dmgType: "phys", target: "single", ct: 4, mult: 2.84, brk: 54 }
      ]
    }
  ];
});
