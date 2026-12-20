window.Sloppers.define("data/roster-ur", function () {
  "use strict";
  // URレアリティ 10体（欠片4・交換所3・青天井ドロップ3）
  // クラス: wizard×2, priest×2, knight×2, warrior×1, assassin×1, archer×1, mechanic×1
  // 種族: machine×2, human×2, dragon×2, god×1, monster×1, fairy×1, beast×1
  return [
    {
      id: "c_ur_01", name: "カスミ", rarity: "UR", element: "water", race: "machine", cls: "wizard",
      acquire: { type: "shard", stageId: "m_9_5", label: "欠片解放(9-5)" },
      profile: "成層圏の気象制御ユニットを魔導演算へ直結した術機。",
      passive: { name: "気象演算", stat: "intPct", val: 22, desc: "INT+22% / 凍結・感電の敵へ与ダメ+22%" },
      equipNames: { weapon: "積乱雲発生ロッド", armor: "耐圧成層圏シェル", acc: "気圧センサ盤" },
      skills: [
        { name: "氷雨弾", dmgType: "mag", target: "single", ct: 0, mult: 1.24, brk: 26 },
        { name: "凍結前線", dmgType: "mag", target: "splash", ct: 2, mult: 2.02, brk: 44, ailment: { id: "freeze", chance: 0.82, turns: 2 } },
        { name: "成層圏豪雨砲", dmgType: "mag", target: "all", ct: 4, mult: 2.68, brk: 56, debuffs: [{ stat: "res", pct: 28, turns: 2 }] }
      ]
    },
    {
      id: "c_ur_02", name: "ハルマ", rarity: "UR", element: "wind", race: "human", cls: "priest",
      acquire: { type: "shard", stageId: "m_10_2", label: "欠片解放(10-2)" },
      profile: "高層医療タワーの救急統括官。風術で戦場全体を巡る。",
      passive: { name: "緊急トリアージ", stat: "spdPct", val: 18, desc: "SPD+18% / 味方HP50%以下で回復量+25%" },
      equipNames: { weapon: "救急循環スタッフ", armor: "医療統括ジャケット", acc: "風向聴診器" },
      skills: [
        { name: "風圧パルス", dmgType: "mag", target: "single", ct: 0, mult: 1.18, brk: 22 },
        { name: "高速巡回処置", dmgType: "heal", target: "allies", ct: 3, mult: 0.40, brk: 0, cleanse: 2, buffs: [{ stat: "spd", pct: 22, turns: 2 }] },
        { name: "全層救命プロトコル", dmgType: "heal", target: "allies", ct: 5, mult: 0.54, brk: 0, regen: 3, revive: 0.55 }
      ]
    },
    {
      id: "c_ur_03", name: "バルト", rarity: "UR", element: "light", race: "dragon", cls: "knight",
      acquire: { type: "shard", stageId: "m_10_4", label: "欠片解放(10-4)" },
      profile: "白亜城塞を単騎で支える黄金鱗の重装竜騎士。",
      passive: { name: "黄金城壁", stat: "defPct", val: 24, desc: "DEF+24% / 味方全体のDEF・RES+12%" },
      equipNames: { weapon: "白亜竜の重戦槍", armor: "黄金鱗の城塞鎧", acc: "城門の鍵紋" },
      skills: [
        { name: "城槍突き", dmgType: "phys", target: "single", ct: 0, mult: 1.22, brk: 30 },
        { name: "黄金防壁展開", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 2, shieldPct: 30, buffs: [{ stat: "def", pct: 34, turns: 2 }, { stat: "res", pct: 28, turns: 2 }] },
        { name: "白亜破城衝", dmgType: "phys", target: "splash", ct: 4, mult: 2.62, brk: 64, debuffs: [{ stat: "atk", pct: 26, turns: 2 }] }
      ]
    },
    {
      id: "c_ur_04", name: "イオリ", rarity: "UR", element: "dark", race: "god", cls: "warrior",
      acquire: { type: "shard", stageId: "m_10_6", label: "欠片解放(10-6)" },
      profile: "境界神域の断罪官。黒鉄の大鎌で空間ごと断ち切る。",
      passive: { name: "断罪の刃", stat: "atkPct", val: 24, desc: "ATK+24% / 攻撃時に与ダメの10%HP吸収" },
      equipNames: { weapon: "黒鉄断罪鎌", armor: "境界神の黒羽織", acc: "天秤分銅の鎖" },
      skills: [
        { name: "黒鎌薙ぎ", dmgType: "phys", target: "single", ct: 0, mult: 1.28, brk: 28 },
        { name: "魂削り連斬", dmgType: "phys", target: "splash", ct: 2, mult: 2.08, brk: 44, ailment: { id: "bleed", chance: 0.85, turns: 2 } },
        { name: "境界断罪斬", dmgType: "phys", target: "single", ct: 4, mult: 3.55, brk: 68, debuffs: [{ stat: "def", pct: 30, turns: 2 }] }
      ]
    },
    {
      id: "c_ur_05", name: "モズ", rarity: "UR", element: "void", race: "monster", cls: "assassin",
      acquire: { type: "exchange", currency: "arenaMedal", cost: 520, label: "闘技交換所" },
      profile: "高層ビル群を音もなく飛び渡る白羽の魔物暗殺者。",
      passive: { name: "急降下必殺", stat: "cdmg", val: 32, desc: "会心ダメ+32% / SPD+14%" },
      equipNames: { weapon: "白羽の双鈎爪", armor: "無音カーボン装束", acc: "風切りリング" },
      skills: [
        { name: "鈎爪突き", dmgType: "phys", target: "single", ct: 0, mult: 1.26, brk: 26 },
        { name: "急所穿ち", dmgType: "phys", target: "single", ct: 2, mult: 2.15, brk: 44, ailment: { id: "antiHeal", chance: 0.85, turns: 2 } },
        { name: "無音急降下斬", dmgType: "phys", target: "single", ct: 4, mult: 3.62, brk: 62 }
      ]
    },
    {
      id: "c_ur_06", name: "ソラト", rarity: "UR", element: "fire", race: "fairy", cls: "archer",
      acquire: { type: "exchange", currency: "raidSeal", cost: 540, label: "レイド交換所" },
      profile: "火山の気流に乗って焼夷矢を降らせる赤羽妖精。",
      passive: { name: "熱気流射撃", stat: "breakEff", val: 26, desc: "BREAK効率+26% / 炎属性味方のATK+12%" },
      equipNames: { weapon: "焼夷複合弓", armor: "赤羽耐熱ベスト", acc: "火打ちリング" },
      skills: [
        { name: "火矢射ち", dmgType: "phys", target: "single", ct: 0, mult: 1.24, brk: 34 },
        { name: "焼夷連射", dmgType: "phys", target: "splash", ct: 2, mult: 2.04, brk: 52, ailment: { id: "burn", chance: 0.82, turns: 2 } },
        { name: "噴火流星矢", dmgType: "phys", target: "all", ct: 4, mult: 2.52, brk: 62 }
      ]
    },
    {
      id: "c_ur_07", name: "M-88", rarity: "UR", element: "water", race: "beast", cls: "mechanic",
      acquire: { type: "exchange", currency: "eventToken", cost: 520, label: "イベント交換所" },
      profile: "強化外骨格を装着した白熊族の重火器メカニック。",
      passive: { name: "重装補助輪", stat: "hpPct", val: 20, desc: "HP+20% / バフ付与時に自身ATK・INT+14%(2T)" },
      equipNames: { weapon: "88式冷却ガトリング", armor: "強化外骨格mk2", acc: "弾薬給弾パック" },
      skills: [
        { name: "冷却弾連射", dmgType: "mag", target: "single", ct: 0, mult: 1.22, brk: 30 },
        { name: "戦術オーバードライブ", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, buffs: [{ stat: "atk", pct: 30, turns: 2 }, { stat: "int", pct: 30, turns: 2 }, { stat: "spd", pct: 20, turns: 2 }] },
        { name: "重装制圧斉射", dmgType: "mag", target: "all", ct: 4, mult: 2.58, brk: 60, debuffs: [{ stat: "def", pct: 26, turns: 2 }] }
      ]
    },
    {
      id: "c_ur_08", name: "ホヅミ", rarity: "UR", element: "wind", race: "machine", cls: "wizard",
      acquire: { type: "drop", stageId: "raid_wind_4", label: "青天井ドロップ(風レイド)" },
      profile: "電脳網の深層で魔術式を並列処理する古式演算機。",
      passive: { name: "並列詠唱", stat: "intPct", val: 24, desc: "INT+24% / 行動速度+12%" },
      equipNames: { weapon: "光演算スタッフ", armor: "放熱フィン外套", acc: "クロック水晶" },
      skills: [
        { name: "風式パルス", dmgType: "mag", target: "single", ct: 0, mult: 1.26, brk: 26 },
        { name: "連鎖電撃網", dmgType: "mag", target: "splash", ct: 2, mult: 2.08, brk: 44, ailment: { id: "shock", chance: 0.85, turns: 2 } },
        { name: "並列大嵐式", dmgType: "mag", target: "all", ct: 4, mult: 2.74, brk: 58, ailment: { id: "silence", chance: 0.72, turns: 2 } }
      ]
    },
    {
      id: "c_ur_09", name: "チトセ", rarity: "UR", element: "light", race: "human", cls: "priest",
      acquire: { type: "drop", stageId: "ev_2_5", label: "青天井ドロップ(イベント2)" },
      profile: "大聖堂と軌道医務室を掛け持ちする白光の首席司祭。",
      passive: { name: "白光の慈愛", stat: "resPct", val: 22, desc: "RES+22% / 味方全体の状態異常耐性+20" },
      equipNames: { weapon: "白光結晶の錫杖", armor: "首席司祭の礼装", acc: "星銀のロケット" },
      skills: [
        { name: "浄光弾", dmgType: "mag", target: "single", ct: 0, mult: 1.20, brk: 22 },
        { name: "聖域ヒール", dmgType: "heal", target: "allies", ct: 3, mult: 0.44, brk: 0, shieldPct: 18, cleanse: 2 },
        { name: "大聖堂の黎明", dmgType: "heal", target: "allies", ct: 5, mult: 0.58, brk: 0, buffs: [{ stat: "atk", pct: 26, turns: 2 }, { stat: "int", pct: 26, turns: 2 }], revive: 0.60 }
      ]
    },
    {
      id: "c_ur_10", name: "タツミ", rarity: "UR", element: "dark", race: "dragon", cls: "knight",
      acquire: { type: "drop", stageId: "m_10_6", label: "青天井ドロップ(第10章)" },
      profile: "終端炉の黒鉄扉を封じる黒鱗の重装竜将。",
      passive: { name: "黒鱗反発", stat: "hpPct", val: 24, desc: "HP+24% / DEF+16%・被弾時攻撃者にATK-12%(1T)" },
      equipNames: { weapon: "黒竜鉄槌槍", armor: "黒曜重竜鎧", acc: "封炉の鉄印" },
      skills: [
        { name: "黒鉄衝", dmgType: "phys", target: "single", ct: 0, mult: 1.24, brk: 30 },
        { name: "終端防壁", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 2, shieldPct: 32, buffs: [{ stat: "def", pct: 36, turns: 2 }] },
        { name: "黒竜震天撃", dmgType: "phys", target: "all", ct: 4, mult: 2.48, brk: 64, debuffs: [{ stat: "atk", pct: 28, turns: 2 }, { stat: "int", pct: 28, turns: 2 }] }
      ]
    }
  ];
});
