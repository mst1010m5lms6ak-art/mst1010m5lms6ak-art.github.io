window.Sloppers.define("data/stages-events", function () {
  "use strict";

  // 常設イベント6種（各5ステージ × 3難易度、全4WAVE、時間・曜日制限なし）
  const EVENTS = [
    { id: "ev_1", name: "深夜の自販機防衛戦",   el: "void",  pool: ["e_void_1", "e_dark_1", "e_fire_1"],   boss: "b_ev1", rareDropChar: "c_ssr_10", basePow: 12000 },
    { id: "ev_2", name: "鉄屑オークション強襲", el: "fire",  pool: ["e_fire_2", "e_fire_3", "e_void_2"],   boss: "b_ev2", rareDropChar: "c_ur_09",  basePow: 24000 },
    { id: "ev_3", name: "旧型衛星の落下予告",   el: "light", pool: ["e_light_2", "e_void_4", "e_light_1"], boss: "b_ev3", rareDropChar: null,       basePow: 42000 },
    { id: "ev_4", name: "湯気と雷の温泉発電所", el: "water", pool: ["e_water_3", "e_water_4", "e_wind_4"], boss: "b_ev4", rareDropChar: "c_lr_09",  basePow: 68000 },
    { id: "ev_5", name: "禁書庫の棚卸し騒動",   el: "dark",  pool: ["e_dark_2", "e_dark_3", "e_light_3"],  boss: "b_ev5", rareDropChar: "c_lr_10",  basePow: 105000 },
    { id: "ev_6", name: "無差別模擬戦特区",     el: "wind",  pool: ["e_wind_3", "e_wind_5", "e_void_3"],   boss: "b_ev6", rareDropChar: "c_mr_09",  basePow: 165000 }
  ];

  const DIFFICULTIES = Object.freeze([
    { id: "normal",  name: "標準",   scale: 1.0, rewardMult: 1.0, dropCharRate: 0.004, equipTier: 1 },
    { id: "hard",    name: "高難度", scale: 2.5, rewardMult: 2.2, dropCharRate: 0.010, equipTier: 3 },
    { id: "extreme", name: "極限",   scale: 6.2, rewardMult: 4.5, dropCharRate: 0.018, equipTier: 5 }
  ]);

  const STAGES = [];
  const BY_ID = Object.create(null);

  for (let ei = 0; ei < EVENTS.length; ei++) {
    const ev = EVENTS[ei];
    for (let si = 1; si <= 5; si++) {
      const id = ev.id + "_" + si;
      const p = ev.pool;
      const isBoss = si === 5 || si === 3;
      const scale = Number((0.95 * Math.pow(1.42, ei) * Math.pow(1.18, si - 1)).toFixed(3));
      const recPower = Math.round(ev.basePow * Math.pow(1.26, si - 1));
      const waves = [
        [p[0], p[1], p[2]],
        [p[1], p[2], p[0]],
        [p[0], p[1], p[2], p[0]],
        isBoss ? [p[0], ev.boss, p[2]] : [p[0], p[1], p[2], p[1]]
      ];
      const st = {
        id: id,
        mode: "event",
        eventId: ev.id,
        eventName: ev.name,
        stageNo: si,
        name: ev.name + " " + si + (si === 5 ? " [ボス]" : ""),
        element: ev.el,
        waves: waves,
        baseScale: scale,
        recPowerBase: recPower,
        rareDropChar: si === 5 ? ev.rareDropChar : null
      };
      STAGES.push(st);
      BY_ID[id] = st;
    }
  }

  return {
    EVENTS: EVENTS,
    DIFFICULTIES: DIFFICULTIES,
    STAGES: STAGES,
    BY_ID: BY_ID
  };
});
