window.Sloppers.define("data/stages-raid", function () {
  "use strict";

  // レイド：1WAVE・ボス1体・6属性分×各6段階
  const RAID_BOSSES = [
    { el: "fire",  name: "炎レイド・赤鉄熔鉱の古竜",   bossId: "b_raid_fire",  rareDropChar: "c_lr_08", minStageForDrop: 4, awakeMat: "awake_fire"  },
    { el: "water", name: "水レイド・氷海要塞リヴァイア", bossId: "b_raid_water", rareDropChar: "c_mr_10", minStageForDrop: 5, awakeMat: "awake_water" },
    { el: "wind",  name: "風レイド・成層圏の嵐神獣",   bossId: "b_raid_wind",  rareDropChar: "c_ur_08", minStageForDrop: 3, awakeMat: "awake_wind"  },
    { el: "light", name: "光レイド・軌道聖堂の白光機", bossId: "b_raid_light", rareDropChar: "c_mr_07", minStageForDrop: 5, awakeMat: "awake_light" },
    { el: "dark",  name: "闇レイド・深層電脳の黒巨神", bossId: "b_raid_dark",  rareDropChar: "c_mr_08", minStageForDrop: 5, awakeMat: "awake_dark"  },
    { el: "void",  name: "無レイド・境界解体ドレッド", bossId: "b_raid_void",  rareDropChar: "c_lr_07", minStageForDrop: 4, awakeMat: "awake_void"  }
  ];

  const TIERS = [
    { tier: 1, label: "段階I",   scale: 0.75, recPower: 14000,  rewardMult: 1.0, equipTier: 1, dropCharRate: 0.004 },
    { tier: 2, label: "段階II",  scale: 1.35, recPower: 36000,  rewardMult: 1.7, equipTier: 2, dropCharRate: 0.006 },
    { tier: 3, label: "段階III", scale: 2.50, recPower: 84000,  rewardMult: 2.8, equipTier: 3, dropCharRate: 0.009 },
    { tier: 4, label: "段階IV",  scale: 4.80, recPower: 185000, rewardMult: 4.5, equipTier: 4, dropCharRate: 0.012 },
    { tier: 5, label: "段階V",   scale: 9.20, recPower: 420000, rewardMult: 7.2, equipTier: 5, dropCharRate: 0.016 },
    { tier: 6, label: "段階VI",  scale: 18.0, recPower: 920000, rewardMult: 12.0, equipTier: 6, dropCharRate: 0.020 }
  ];

  const STAGES = [];
  const BY_ID = Object.create(null);

  for (let ri = 0; ri < RAID_BOSSES.length; ri++) {
    const rb = RAID_BOSSES[ri];
    for (let ti = 0; ti < TIERS.length; ti++) {
      const t = TIERS[ti];
      const id = "raid_" + rb.el + "_" + t.tier;
      const st = {
        id: id,
        mode: "raid",
        element: rb.el,
        tier: t.tier,
        name: rb.name + " " + t.label,
        waves: [[rb.bossId]],
        baseScale: t.scale,
        recPowerBase: t.recPower,
        rewardMult: t.rewardMult,
        equipTier: t.equipTier,
        awakeMat: rb.awakeMat,
        rareDropChar: t.tier >= rb.minStageForDrop ? rb.rareDropChar : null,
        dropCharRate: t.dropCharRate
      };
      STAGES.push(st);
      BY_ID[id] = st;
    }
  }

  return {
    RAID_BOSSES: RAID_BOSSES,
    TIERS: TIERS,
    STAGES: STAGES,
    BY_ID: BY_ID
  };
});
