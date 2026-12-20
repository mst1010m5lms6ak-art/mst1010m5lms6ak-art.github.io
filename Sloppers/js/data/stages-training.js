window.Sloppers.define("data/stages-training", function (get) {
  "use strict";

  const C = get("data/constants");

  // 鍛錬場：1WAVE、全27制限（7レアリティ＋6属性＋7種族＋7クラス）× 各5段階
  const CATEGORIES = Object.freeze([
    { id: "rarity",  name: "レアリティ制限" },
    { id: "element", name: "属性制限" },
    { id: "race",    name: "種族制限" },
    { id: "class",   name: "クラス制限" }
  ]);

  const ENEMY_BY_EL = {
    fire:  ["e_fire_1", "e_fire_3", "e_fire_4"],
    water: ["e_water_1", "e_water_3", "e_water_4"],
    wind:  ["e_wind_1", "e_wind_3", "e_wind_5"],
    light: ["e_light_1", "e_light_2", "e_light_5"],
    dark:  ["e_dark_2", "e_dark_3", "e_dark_5"],
    void:  ["e_void_1", "e_void_2", "e_void_5"]
  };

  const RESTRICTIONS = [];

  // 7レアリティ制限
  for (let i = 0; i < C.RARITY_LIST.length; i++) {
    const r = C.RARITY_LIST[i];
    RESTRICTIONS.push({
      id: "tr_rarity_" + r,
      cat: "rarity",
      key: r,
      name: r + "限定鍛錬",
      ruleText: "基礎レアリティ「" + r + "」のみ出撃可",
      element: C.ELEMENT_LIST[i % 6],
      rewardMat: "starCrystal",
      enemies: ENEMY_BY_EL[C.ELEMENT_LIST[i % 6]]
    });
  }

  // 6属性制限
  for (let i = 0; i < C.ELEMENT_LIST.length; i++) {
    const elId = C.ELEMENT_LIST[i];
    const elObj = C.ELEMENTS[elId];
    RESTRICTIONS.push({
      id: "tr_element_" + elId,
      cat: "element",
      key: elId,
      name: elObj.name + "属性限定鍛錬",
      ruleText: "「" + elObj.name + "」属性キャラのみ出撃可",
      element: elObj.strong || elId,
      rewardMat: "awake_" + elId,
      enemies: ENEMY_BY_EL[elObj.strong || elId]
    });
  }

  // 7種族制限
  for (let i = 0; i < C.RACE_LIST.length; i++) {
    const raceId = C.RACE_LIST[i];
    const rObj = C.RACES[raceId];
    RESTRICTIONS.push({
      id: "tr_race_" + raceId,
      cat: "race",
      key: raceId,
      name: rObj.name + "種族限定鍛錬",
      ruleText: "種族「" + rObj.name + "」のみ出撃可",
      element: C.ELEMENT_LIST[(i + 2) % 6],
      rewardMat: "board_" + raceId,
      enemies: ENEMY_BY_EL[C.ELEMENT_LIST[(i + 2) % 6]]
    });
  }

  // 7クラス制限
  for (let i = 0; i < C.CLASS_LIST.length; i++) {
    const clsId = C.CLASS_LIST[i];
    const clsObj = C.CLASSES[clsId];
    RESTRICTIONS.push({
      id: "tr_class_" + clsId,
      cat: "class",
      key: clsId,
      name: clsObj.name + "限定鍛錬",
      ruleText: "クラス「" + clsObj.name + "」のみ出撃可",
      element: C.ELEMENT_LIST[(i + 4) % 6],
      rewardMat: "mastery_" + clsId,
      enemies: ENEMY_BY_EL[C.ELEMENT_LIST[(i + 4) % 6]]
    });
  }

  const TIERS = [
    { tier: 1, label: "初級", scale: 0.55, recPower: 8000,   rewardMult: 1.0 },
    { tier: 2, label: "中級", scale: 1.20, recPower: 26000,  rewardMult: 1.8 },
    { tier: 3, label: "上級", scale: 2.60, recPower: 72000,  rewardMult: 3.1 },
    { tier: 4, label: "特級", scale: 5.40, recPower: 180000, rewardMult: 5.2 },
    { tier: 5, label: "極級", scale: 11.0, recPower: 440000, rewardMult: 9.0 }
  ];

  const STAGES = [];
  const BY_ID = Object.create(null);

  for (let i = 0; i < RESTRICTIONS.length; i++) {
    const r = RESTRICTIONS[i];
    for (let ti = 0; ti < TIERS.length; ti++) {
      const t = TIERS[ti];
      const id = r.id + "_" + t.tier;
      const st = {
        id: id,
        mode: "training",
        restriction: r,
        cat: r.cat,
        key: r.key,
        tier: t.tier,
        name: r.name + "・" + t.label,
        element: r.element,
        waves: [r.enemies.slice()],
        baseScale: t.scale,
        recPowerBase: t.recPower,
        rewardMult: t.rewardMult,
        rewardMat: r.rewardMat
      };
      STAGES.push(st);
      BY_ID[id] = st;
    }
  }

  function isCharAllowed(charDef, restriction) {
    if (!charDef || !restriction) return false;
    if (restriction.cat === "rarity") return charDef.rarity === restriction.key;
    if (restriction.cat === "element") return charDef.element === restriction.key;
    if (restriction.cat === "race") return charDef.race === restriction.key;
    if (restriction.cat === "class") return charDef.cls === restriction.key;
    return true;
  }

  return {
    CATEGORIES: CATEGORIES,
    RESTRICTIONS: RESTRICTIONS,
    TIERS: TIERS,
    STAGES: STAGES,
    BY_ID: BY_ID,
    isCharAllowed: isCharAllowed
  };
});
