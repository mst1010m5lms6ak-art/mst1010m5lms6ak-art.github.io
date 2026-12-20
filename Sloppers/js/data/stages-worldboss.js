window.Sloppers.define("data/stages-worldboss", function () {
  "use strict";

  // ワールドボス：1WAVE、HP無限、8人編成、ターン制限なし、10行動ごとにフェーズ進行強化
  const BOSSES = [
    { id: "wb_fire",  mode: "wb", element: "fire",  name: "WB・赤鉄熔鉱の古竜",   bossId: "b_raid_fire",  baseScale: 2.2, recPowerBase: 120000 },
    { id: "wb_water", mode: "wb", element: "water", name: "WB・氷海要塞リヴァイア", bossId: "b_raid_water", baseScale: 2.2, recPowerBase: 120000 },
    { id: "wb_wind",  mode: "wb", element: "wind",  name: "WB・成層圏の嵐神獣",   bossId: "b_raid_wind",  baseScale: 2.2, recPowerBase: 120000 },
    { id: "wb_light", mode: "wb", element: "light", name: "WB・軌道聖堂の白光機", bossId: "b_raid_light", baseScale: 2.2, recPowerBase: 120000 },
    { id: "wb_dark",  mode: "wb", element: "dark",  name: "WB・深層電脳の黒巨神", bossId: "b_raid_dark",  baseScale: 2.2, recPowerBase: 120000 },
    { id: "wb_void",  mode: "wb", element: "void",  name: "WB・境界解体ドレッド", bossId: "b_raid_void",  baseScale: 2.2, recPowerBase: 120000 }
  ];

  const BY_ID = Object.create(null);
  for (let i = 0; i < BOSSES.length; i++) {
    BOSSES[i].waves = [[BOSSES[i].bossId]];
    BY_ID[BOSSES[i].id] = BOSSES[i];
  }

  // スコア到達グレード報酬（即時報酬）
  const GRADES = [
    { grade: "C",   minScore: 0,           wbCrest: 14,  refineStone: 2,  transcendOrb: 0, coreTier: 1 },
    { grade: "B",   minScore: 150000,      wbCrest: 28,  refineStone: 4,  transcendOrb: 1, coreTier: 2 },
    { grade: "A",   minScore: 500000,      wbCrest: 48,  refineStone: 7,  transcendOrb: 1, coreTier: 3 },
    { grade: "S",   minScore: 1500000,     wbCrest: 78,  refineStone: 12, transcendOrb: 2, coreTier: 4 },
    { grade: "SS",  minScore: 4500000,     wbCrest: 120, refineStone: 18, transcendOrb: 3, coreTier: 5 },
    { grade: "SSS", minScore: 12000000,    wbCrest: 180, refineStone: 28, transcendOrb: 5, coreTier: 6 },
    { grade: "EX",  minScore: 35000000,    wbCrest: 260, refineStone: 42, transcendOrb: 8, coreTier: 6 },
    { grade: "EX+", minScore: 100000000,   wbCrest: 380, refineStone: 64, transcendOrb: 12, coreTier: 6 }
  ];

  function evaluateGrade(score) {
    let best = GRADES[0];
    for (let i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].minScore) best = GRADES[i];
    }
    return best;
  }

  return {
    BOSSES: BOSSES,
    BY_ID: BY_ID,
    GRADES: GRADES,
    evaluateGrade: evaluateGrade
  };
});
