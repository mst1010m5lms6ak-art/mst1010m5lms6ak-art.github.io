window.Sloppers.define("data/exchanges", function (get) {
  "use strict";

  const roster = get("data/roster-index");

  // 各モード専用交換所＋統合交換所（交換限定16キャラ＋各種強化/精錬素材）
  const SHOPS = Object.freeze([
    { id: "arena",    name: "闘技交換所",   currency: "arenaMedal" },
    { id: "raid",     name: "レイド交換所", currency: "raidSeal" },
    { id: "training", name: "鍛錬交換所",   currency: "trainMark" },
    { id: "event",    name: "イベント交換所", currency: "eventToken" },
    { id: "wb",       name: "WB交換所",     currency: "wbCrest" }
  ]);

  const ITEMS = [];

  // 交換所限定16キャラを自動登録
  const CURRENCY_TO_SHOP = {
    arenaMedal: "arena",
    raidSeal: "raid",
    trainMark: "training",
    eventToken: "event",
    wbCrest: "wb"
  };

  for (let i = 0; i < roster.ALL.length; i++) {
    const ch = roster.ALL[i];
    if (ch.acquire && ch.acquire.type === "exchange") {
      const shopId = CURRENCY_TO_SHOP[ch.acquire.currency] || "arena";
      ITEMS.push({
        id: "ex_char_" + ch.id,
        shopId: shopId,
        currency: ch.acquire.currency,
        cost: ch.acquire.cost,
        kind: "char",
        charId: ch.id,
        name: "[" + ch.rarity + "] " + ch.name + "（確定解放）",
        desc: "未所持時は本体加入／所持済み時は欠片50個に変換",
        limit: 0
      });
    }
  }

  // 各モード特化の実用アイテム群
  const EXTRA = [
    { id: "ex_arena_ore",   shopId: "arena",    currency: "arenaMedal", cost: 25,  kind: "currency", targetKey: "reforgeOre",  qty: 10,  name: "再鍛造鉱 ×10",     desc: "専用装備のサブOP数値厳選に使用" },
    { id: "ex_arena_book",  shopId: "arena",    currency: "arenaMedal", cost: 30,  kind: "material", targetKey: "skillBook",   qty: 12,  name: "戦術教本 ×12",     desc: "スキル1〜3の強化に使用" },
    { id: "ex_raid_star",   shopId: "raid",     currency: "raidSeal",   cost: 35,  kind: "material", targetKey: "starCrystal", qty: 10,  name: "星昇格結晶 ×10",   desc: "★1→★7星昇格に使用" },
    { id: "ex_raid_limit",  shopId: "raid",     currency: "raidSeal",   cost: 30,  kind: "material", targetKey: "limitCore",   qty: 8,   name: "上限突破核 ×8",    desc: "レベル上限突破に使用" },
    { id: "ex_train_exp",   shopId: "training", currency: "trainMark",  cost: 20,  kind: "material", targetKey: "expChip",     qty: 60,  name: "訓練チップ ×60",   desc: "キャラレベル強化に使用" },
    { id: "ex_train_dust",  shopId: "training", currency: "trainMark",  cost: 28,  kind: "currency", targetKey: "coreDust",    qty: 40,  name: "コア結晶粉 ×40",   desc: "コア強化に使用" },
    { id: "ex_ev_core_ssr", shopId: "event",    currency: "eventToken", cost: 120, kind: "coreBox",  rarity: "SSR",           qty: 1,   name: "SSRランダムコア ×1", desc: "SSR品質の戦術コアを1個獲得" },
    { id: "ex_ev_book",     shopId: "event",    currency: "eventToken", cost: 25,  kind: "material", targetKey: "skillBook",   qty: 15,  name: "戦術教本 ×15",     desc: "スキル強化に使用" },
    { id: "ex_wb_refine",   shopId: "wb",       currency: "wbCrest",    cost: 40,  kind: "currency", targetKey: "refineStone", qty: 10,  name: "極限精錬石 ×10",   desc: "専用装備の極限精錬(+1〜+10)に使用" },
    { id: "ex_wb_trans",    shopId: "wb",       currency: "wbCrest",    cost: 55,  kind: "material", targetKey: "transcendOrb",qty: 5,   name: "限界超越珠 ×5",    desc: "Lv上限を超える青天井の限界超越に使用" },
    { id: "ex_wb_core_mr",  shopId: "wb",       currency: "wbCrest",    cost: 240, kind: "coreBox",  rarity: "MR",            qty: 1,   name: "MRランダムコア ×1", desc: "最高品質MRの戦術コアを1個獲得" }
  ];

  for (let i = 0; i < EXTRA.length; i++) ITEMS.push(EXTRA[i]);

  function getByShop(shopId) {
    if (shopId === "all") return ITEMS;
    return ITEMS.filter(function (it) { return it.shopId === shopId; });
  }

  return {
    SHOPS: SHOPS,
    ITEMS: ITEMS,
    getByShop: getByShop
  };
});
