window.Sloppers.define("data/roster-r", function () {
  "use strict";
  // Rレアリティ 10体（初期2・進行4・欠片4）
  // クラス: wizard×2, priest×2, archer×2, mechanic×1, knight×1, warrior×1, assassin×1
  // 種族: monster×2, fairy×2, beast×2, machine×1, human×1, dragon×1, god×1
  return [
    {
      id: "c_r_01", name: "サエ", rarity: "R", element: "wind", race: "human", cls: "wizard",
      acquire: { type: "initial", label: "初期加入" },
      profile: "旧地下鉄の換気魔導盤を扱う技術術師。",
      passive: { name: "気流循環", stat: "intPct", val: 14, desc: "INT+14% / スキル2のCT軽減効果強化" },
      equipNames: { weapon: "銅線魔導ロッド", armor: "配電コート", acc: "絶縁手袋" },
      skills: [
        { name: "風刃弾", dmgType: "mag", target: "single", ct: 0, mult: 1.12, brk: 22 },
        { name: "真空渦", dmgType: "mag", target: "splash", ct: 2, mult: 1.60, brk: 34, debuffs: [{ stat: "res", pct: 20, turns: 2 }] },
        { name: "暴風ダクト解放", dmgType: "mag", target: "all", ct: 4, mult: 1.92, brk: 40, ailment: { id: "silence", chance: 0.55, turns: 2 } }
      ]
    },
    {
      id: "c_r_02", name: "ルノ", rarity: "R", element: "light", race: "fairy", cls: "priest",
      acquire: { type: "initial", label: "初期加入" },
      profile: "水没書庫の古書を綴じ直す妖精の修復司祭。",
      passive: { name: "綴じ糸の加護", stat: "resPct", val: 14, desc: "RES+14% / 回復対象の状態異常耐性UP" },
      equipNames: { weapon: "製本針の錫杖", armor: "麻布ローブ", acc: "しおり銀片" },
      skills: [
        { name: "綴じ糸返し", dmgType: "mag", target: "single", ct: 0, mult: 1.06, brk: 18 },
        { name: "糊付け応急処置", dmgType: "heal", target: "ally", ct: 2, mult: 0.42, brk: 0, cleanse: 2 },
        { name: "蔵書総補修", dmgType: "heal", target: "allies", ct: 4, mult: 0.34, brk: 0, regen: 2, revive: 0.30 }
      ]
    },
    {
      id: "c_r_03", name: "ドラン", rarity: "R", element: "dark", race: "monster", cls: "archer",
      acquire: { type: "main", stageId: "m_3_6", label: "第3章 3-6初回" },
      profile: "廃坑の暗がりで重クロスボウを構える魔物猟師。",
      passive: { name: "暗視照準", stat: "atkPct", val: 13, desc: "ATK+13% / 毒・出血中の敵へ与ダメ+15%" },
      equipNames: { weapon: "黒鉄重弩", armor: "坑道革マント", acc: "夜光照星" },
      skills: [
        { name: "黒矢射ち", dmgType: "phys", target: "single", ct: 0, mult: 1.12, brk: 26 },
        { name: "毒塗りの二連矢", dmgType: "phys", target: "splash", ct: 2, mult: 1.54, brk: 36, ailment: { id: "poison", chance: 0.7, turns: 2 } },
        { name: "闇貫き重ボルト", dmgType: "phys", target: "single", ct: 4, mult: 2.52, brk: 56 }
      ]
    },
    {
      id: "c_r_04", name: "G-07", rarity: "R", element: "void", race: "machine", cls: "mechanic",
      acquire: { type: "main", stageId: "m_4_3", label: "第4章 4-3初回" },
      profile: "軌道貨物駅の自動牽引ドローンを武装改修した機体。",
      passive: { name: "牽引出力", stat: "defPct", val: 13, desc: "DEF+13% / 味方機械のATK・INT+8%" },
      equipNames: { weapon: "電磁リベット砲", armor: "強化コンテナ装甲", acc: "ジャイロ軸受" },
      skills: [
        { name: "リベット射出", dmgType: "mag", target: "single", ct: 0, mult: 1.10, brk: 24 },
        { name: "防護フィールド展開", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, shieldPct: 18, buffs: [{ stat: "spd", pct: 18, turns: 2 }] },
        { name: "高圧スパーク放電", dmgType: "mag", target: "all", ct: 4, mult: 1.80, brk: 40, ailment: { id: "shock", chance: 0.65, turns: 2 } }
      ]
    },
    {
      id: "c_r_05", name: "ヒナタ", rarity: "R", element: "fire", race: "god", cls: "knight",
      acquire: { type: "main", stageId: "m_4_6", label: "第4章 4-6初回" },
      profile: "太陽炉神殿の門番を務める若き焔神騎士。",
      passive: { name: "日輪の盾", stat: "hpPct", val: 14, desc: "HP+14% / 炎属性味方のDEF+10%" },
      equipNames: { weapon: "陽炎ハルバード", armor: "朱塗り神殿板金", acc: "日時計メダル" },
      skills: [
        { name: "朱槍突き", dmgType: "phys", target: "single", ct: 0, mult: 1.10, brk: 24 },
        { name: "陽炎の壁", dmgType: "phys", target: "self", ct: 2, mult: 0, brk: 0, taunt: 2, shieldPct: 24, buffs: [{ stat: "def", pct: 28, turns: 2 }] },
        { name: "白昼炎槍陣", dmgType: "phys", target: "splash", ct: 4, mult: 2.02, brk: 48, ailment: { id: "burn", chance: 0.75, turns: 2 } }
      ]
    },
    {
      id: "c_r_06", name: "カズマ", rarity: "R", element: "water", race: "monster", cls: "warrior",
      acquire: { type: "main", stageId: "m_5_3", label: "第5章 5-3初回" },
      profile: "氷河の裂け目から現れた角持ちの重剣使い。",
      passive: { name: "凍土の構え", stat: "atkPct", val: 14, desc: "ATK+14% / 凍結中の敵へ会心率+20%" },
      equipNames: { weapon: "氷結晶ブレード", armor: "厚毛皮の胸当て", acc: "氷柱牙の首飾り" },
      skills: [
        { name: "氷刃払い", dmgType: "phys", target: "single", ct: 0, mult: 1.14, brk: 22 },
        { name: "霜柱斬り", dmgType: "phys", target: "splash", ct: 2, mult: 1.62, brk: 34, ailment: { id: "freeze", chance: 0.65, turns: 2 } },
        { name: "氷河断ち", dmgType: "phys", target: "single", ct: 4, mult: 2.58, brk: 50 }
      ]
    },
    {
      id: "c_r_07", name: "キリノ", rarity: "R", element: "wind", race: "fairy", cls: "assassin",
      acquire: { type: "shard", stageId: "m_3_2", label: "欠片解放(3-2)" },
      profile: "霧の路地裏を滑空する妖精の密書運び。",
      passive: { name: "霧隠れ", stat: "spdPct", val: 12, desc: "SPD+12% / 耐性+12" },
      equipNames: { weapon: "薄刃ダガー対", armor: "撥水マント", acc: "霧笛チャーム" },
      skills: [
        { name: "霞切り", dmgType: "phys", target: "single", ct: 0, mult: 1.12, brk: 20 },
        { name: "急所封じ", dmgType: "phys", target: "single", ct: 2, mult: 1.72, brk: 32, ailment: { id: "antiHeal", chance: 0.75, turns: 2 } },
        { name: "旋風連刃", dmgType: "phys", target: "splash", ct: 4, mult: 2.08, brk: 44, ailment: { id: "bleed", chance: 0.7, turns: 2 } }
      ]
    },
    {
      id: "c_r_08", name: "ヤクモ", rarity: "R", element: "light", race: "beast", cls: "archer",
      acquire: { type: "shard", stageId: "m_4_1", label: "欠片解放(4-1)" },
      profile: "雲海の高原を駆ける白狼族の長弓手。",
      passive: { name: "白狼の眼", stat: "crit", val: 12, desc: "会心率+12% / BREAK効率+15%" },
      equipNames: { weapon: "白木ロングボウ", armor: "高原毛皮ベスト", acc: "狼牙の腕輪" },
      skills: [
        { name: "白羽射ち", dmgType: "phys", target: "single", ct: 0, mult: 1.10, brk: 28 },
        { name: "破甲狙撃", dmgType: "phys", target: "single", ct: 2, mult: 1.78, brk: 44, debuffs: [{ stat: "def", pct: 24, turns: 2 }] },
        { name: "閃光流星雨", dmgType: "phys", target: "all", ct: 4, mult: 1.88, brk: 44 }
      ]
    },
    {
      id: "c_r_09", name: "ツムギ", rarity: "R", element: "dark", race: "beast", cls: "wizard",
      acquire: { type: "shard", stageId: "m_4_4", label: "欠片解放(4-4)" },
      profile: "深夜の市場で呪符を織る黒狐族の術師。",
      passive: { name: "夜織の術", stat: "intPct", val: 14, desc: "INT+14% / 状態異常の敵へ与ダメ+12%" },
      equipNames: { weapon: "黒糸の紡錘杖", armor: "夜織の外套", acc: "組紐タリスマン" },
      skills: [
        { name: "呪糸弾", dmgType: "mag", target: "single", ct: 0, mult: 1.12, brk: 20 },
        { name: "黒霧の網", dmgType: "mag", target: "splash", ct: 2, mult: 1.62, brk: 32, ailment: { id: "poison", chance: 0.7, turns: 2 } },
        { name: "深夜の織機", dmgType: "mag", target: "all", ct: 4, mult: 1.96, brk: 38, debuffs: [{ stat: "atk", pct: 20, turns: 2 }] }
      ]
    },
    {
      id: "c_r_10", name: "オルガ", rarity: "R", element: "void", race: "dragon", cls: "priest",
      acquire: { type: "shard", stageId: "m_5_1", label: "欠片解放(5-1)" },
      profile: "古竜墓標で旅人の傷を癒やす銀鱗の巡回医。",
      passive: { name: "竜血の処方", stat: "hpPct", val: 13, desc: "HP+13% / 味方竜種族のHP+10%" },
      equipNames: { weapon: "白磁調合スタッフ", armor: "銀鱗コート", acc: "薬瓶ホルダー" },
      skills: [
        { name: "浄化波", dmgType: "mag", target: "single", ct: 0, mult: 1.08, brk: 20 },
        { name: "竜鱗の癒やし", dmgType: "heal", target: "allies", ct: 3, mult: 0.30, brk: 0, cleanse: 1 },
        { name: "銀翼の祈念", dmgType: "heal", target: "allies", ct: 5, mult: 0.38, brk: 0, buffs: [{ stat: "def", pct: 22, turns: 2 }, { stat: "res", pct: 22, turns: 2 }] }
      ]
    }
  ];
});
