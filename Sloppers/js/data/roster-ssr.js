window.Sloppers.define("data/roster-ssr", function () {
  "use strict";
  // SSRレアリティ 10体（進行2・欠片4・交換所3・青天井ドロップ1）
  // クラス: mechanic×2, assassin×2, archer×1, wizard×1, priest×1, knight×1, warrior×2
  // 種族: human×2, fairy×2, beast×2, machine×1, dragon×1, god×1, monster×1
  return [
    {
      id: "c_ssr_01", name: "ミオ", rarity: "SSR", element: "water", race: "human", cls: "mechanic",
      acquire: { type: "main", stageId: "m_8_3", label: "第8章 8-3初回" },
      profile: "路地裏の湯沸かし屋。熱湯ボイラーを戦術兵器に改造した。",
      passive: { name: "循環バルブ", stat: "intPct", val: 18, desc: "INT+18% / 味方全体のBREAK効率+10%" },
      equipNames: { weapon: "銅管ボイラー砲", armor: "防水耐熱ツナギ", acc: "真鍮圧力弁" },
      skills: [
        { name: "銅管スイング", dmgType: "mag", target: "single", ct: 0, mult: 1.18, brk: 26 },
        { name: "熱湯循環バルブ", dmgType: "heal", target: "allies", ct: 3, mult: 0.30, brk: 0, buffs: [{ stat: "spd", pct: 24, turns: 2 }, { stat: "atk", pct: 20, turns: 2 }] },
        { name: "ボイラー全開放", dmgType: "mag", target: "all", ct: 4, mult: 2.28, brk: 50, ailment: { id: "burn", chance: 0.75, turns: 2 } }
      ]
    },
    {
      id: "c_ssr_02", name: "マヒル", rarity: "SSR", element: "dark", race: "fairy", cls: "assassin",
      acquire: { type: "main", stageId: "m_9_3", label: "第9章 9-3初回" },
      profile: "旧サーバー神殿のセキュリティをすり抜ける闇妖精。",
      passive: { name: "バックドア", stat: "spdPct", val: 16, desc: "SPD+16% / 会心ダメ+24%" },
      equipNames: { weapon: "暗黒データ双刃", armor: "暗号織りフード", acc: "鍵型トークン" },
      skills: [
        { name: "データ裂き", dmgType: "phys", target: "single", ct: 0, mult: 1.20, brk: 24 },
        { name: "脆弱性突き", dmgType: "phys", target: "single", ct: 2, mult: 1.92, brk: 40, debuffs: [{ stat: "def", pct: 28, turns: 2 }] },
        { name: "強制終了刃", dmgType: "phys", target: "single", ct: 4, mult: 3.10, brk: 56, ailment: { id: "silence", chance: 0.8, turns: 2 } }
      ]
    },
    {
      id: "c_ssr_03", name: "レンヤ", rarity: "SSR", element: "void", race: "beast", cls: "archer",
      acquire: { type: "shard", stageId: "m_7_4", label: "欠片解放(7-4)" },
      profile: "砂漠の廃衛星から部品を削り出す銀狐族の狙撃手。",
      passive: { name: "無風弾道", stat: "atkPct", val: 18, desc: "ATK+18% / 命中+15・BREAK効率+20%" },
      equipNames: { weapon: "衛星廃材レール弓", armor: "砂塵防風マント", acc: "風向羽ピン" },
      skills: [
        { name: "高速針射撃", dmgType: "phys", target: "single", ct: 0, mult: 1.18, brk: 30 },
        { name: "三連破甲矢", dmgType: "phys", target: "splash", ct: 2, mult: 1.84, brk: 48 },
        { name: "衛星残骸スナイプ", dmgType: "phys", target: "single", ct: 4, mult: 3.05, brk: 68 }
      ]
    },
    {
      id: "c_ssr_04", name: "ユキネ", rarity: "SSR", element: "fire", race: "machine", cls: "wizard",
      acquire: { type: "shard", stageId: "m_8_1", label: "欠片解放(8-1)" },
      profile: "氷雪地帯用の暖房炉を魔導砲へ転用した自律人形。",
      passive: { name: "炉心過熱", stat: "intPct", val: 20, desc: "INT+20% / スキル3威力+15%" },
      equipNames: { weapon: "赤熱サーマル杖", armor: "白雪セラミック外装", acc: "熱電対リング" },
      skills: [
        { name: "熱線弾", dmgType: "mag", target: "single", ct: 0, mult: 1.20, brk: 24 },
        { name: "高温対流陣", dmgType: "mag", target: "splash", ct: 2, mult: 1.86, brk: 38, ailment: { id: "burn", chance: 0.82, turns: 2 } },
        { name: "白銀融解炉砲", dmgType: "mag", target: "all", ct: 5, mult: 2.48, brk: 52, debuffs: [{ stat: "res", pct: 26, turns: 2 }] }
      ]
    },
    {
      id: "c_ssr_05", name: "アオバ", rarity: "SSR", element: "water", race: "human", cls: "priest",
      acquire: { type: "shard", stageId: "m_8_5", label: "欠片解放(8-5)" },
      profile: "白磁診療所の筆頭治療士。水術とナノ医療を併用する。",
      passive: { name: "白磁の処置", stat: "resPct", val: 18, desc: "RES+18% / 味方全体の回復量+14%" },
      equipNames: { weapon: "白磁ナノ杖", armor: "診療所白衣コート", acc: "脈拍モニタ腕輪" },
      skills: [
        { name: "清流パルス", dmgType: "mag", target: "single", ct: 0, mult: 1.14, brk: 20 },
        { name: "集中再生処置", dmgType: "heal", target: "ally", ct: 2, mult: 0.52, brk: 0, cleanse: 3, shieldPct: 16 },
        { name: "白磁全面復旧", dmgType: "heal", target: "allies", ct: 4, mult: 0.44, brk: 0, regen: 3, revive: 0.45 }
      ]
    },
    {
      id: "c_ssr_06", name: "テツオ", rarity: "SSR", element: "wind", race: "dragon", cls: "knight",
      acquire: { type: "shard", stageId: "m_9_1", label: "欠片解放(9-1)" },
      profile: "風力発電塔の支柱を片手で振るう老練な翠竜騎士。",
      passive: { name: "鉄柱の構え", stat: "defPct", val: 20, desc: "DEF+20% / HP+12%・反撃耐性強化" },
      equipNames: { weapon: "風車鉄柱ランス", armor: "重鉄板竜鎧", acc: "ボルト留め紋章" },
      skills: [
        { name: "鉄柱突き", dmgType: "phys", target: "single", ct: 0, mult: 1.18, brk: 28 },
        { name: "鉄壁号令", dmgType: "phys", target: "allies", ct: 3, mult: 0, brk: 0, taunt: 2, shieldPct: 26, buffs: [{ stat: "def", pct: 32, turns: 2 }] },
        { name: "暴風鉄柱砕き", dmgType: "phys", target: "splash", ct: 4, mult: 2.38, brk: 58, debuffs: [{ stat: "atk", pct: 25, turns: 2 }] }
      ]
    },
    {
      id: "c_ssr_07", name: "カグラ", rarity: "SSR", element: "light", race: "god", cls: "warrior",
      acquire: { type: "exchange", currency: "raidSeal", cost: 340, label: "レイド交換所" },
      profile: "古神殿の祭具大太刀を振るう雷光の戦神。",
      passive: { name: "神楽の太刀筋", stat: "atkPct", val: 19, desc: "ATK+19% / 会心発生時にBREAK削り+15%" },
      equipNames: { weapon: "雷光大太刀", armor: "金糸神楽鎧", acc: "鈴鳴り腕飾り" },
      skills: [
        { name: "雷光払い", dmgType: "phys", target: "single", ct: 0, mult: 1.22, brk: 26 },
        { name: "稲妻二段斬", dmgType: "phys", target: "splash", ct: 2, mult: 1.88, brk: 40, ailment: { id: "shock", chance: 0.78, turns: 2 } },
        { name: "天鼓一閃斬", dmgType: "phys", target: "single", ct: 4, mult: 3.15, brk: 62 }
      ]
    },
    {
      id: "c_ssr_08", name: "クロベエ", rarity: "SSR", element: "dark", race: "monster", cls: "assassin",
      acquire: { type: "exchange", currency: "eventToken", cost: 320, label: "イベント交換所" },
      profile: "電飾街の質屋を守る黒装束の魔物番頭。",
      passive: { name: "担保回収", stat: "crit", val: 16, desc: "会心率+16% / HP30%以下の敵へ与ダメ+30%" },
      equipNames: { weapon: "黒鉄算盤刃", armor: "質屋番頭羽織", acc: "帳簿封印印" },
      skills: [
        { name: "値踏み突き", dmgType: "phys", target: "single", ct: 0, mult: 1.22, brk: 24 },
        { name: "担保回収連撃", dmgType: "phys", target: "single", ct: 2, mult: 1.98, brk: 38, ailment: { id: "bleed", chance: 0.8, turns: 2 } },
        { name: "利息全額精算", dmgType: "phys", target: "single", ct: 4, mult: 3.22, brk: 56, ailment: { id: "antiHeal", chance: 0.85, turns: 2 } }
      ]
    },
    {
      id: "c_ssr_09", name: "ラズリ", rarity: "SSR", element: "fire", race: "beast", cls: "mechanic",
      acquire: { type: "exchange", currency: "trainMark", cost: 360, label: "鍛錬交換所" },
      profile: "鉱山掘削機を自在に操る赤狐族の爆破技師。",
      passive: { name: "鉱脈探査", stat: "breakEff", val: 22, desc: "BREAK効率+22% / 味方獣種族のATK+12%" },
      equipNames: { weapon: "削岩レーザー砲", armor: "耐熱鉱山ジャケット", acc: "起爆スイッチ" },
      skills: [
        { name: "熱線ドリル", dmgType: "mag", target: "single", ct: 0, mult: 1.18, brk: 28 },
        { name: "出力同調", dmgType: "mag", target: "allies", ct: 3, mult: 0, brk: 0, buffs: [{ stat: "atk", pct: 26, turns: 2 }, { stat: "crit", pct: 20, turns: 2 }] },
        { name: "鉱脈発破キャノン", dmgType: "mag", target: "all", ct: 4, mult: 2.34, brk: 56, debuffs: [{ stat: "def", pct: 24, turns: 2 }] }
      ]
    },
    {
      id: "c_ssr_10", name: "ハガネ", rarity: "SSR", element: "void", race: "fairy", cls: "archer",
      acquire: { type: "drop", stageId: "ev_1_5", label: "青天井ドロップ(イベント1)" },
      profile: "自販機横の鉄塊を重弩へ鍛え上げた怪力妖精の狙撃手。",
      passive: { name: "鉄塊ボルト", stat: "atkPct", val: 20, desc: "ATK+20% / BREAK中の敵へ与ダメ+22%" },
      equipNames: { weapon: "無銘の圧延重弩", armor: "鉄板エプロン羽衣", acc: "硬貨リング" },
      skills: [
        { name: "鉄塊矢射ち", dmgType: "phys", target: "single", ct: 0, mult: 1.24, brk: 32 },
        { name: "横薙ぎ散弾矢", dmgType: "phys", target: "splash", ct: 2, mult: 1.94, brk: 48 },
        { name: "百貫鉄塊ボルト", dmgType: "phys", target: "single", ct: 4, mult: 3.32, brk: 70, ailment: { id: "stun", chance: 0.55, turns: 1 } }
      ]
    }
  ];
});
