window.Sloppers.define("data/stages-main", function () {
  "use strict";

  // メイン10章（計64ステージ × 標準/高難度/極限＝192段階、全ステージ4WAVE）
  const CHAPTERS = [
    { ch: 1,  name: "第1章・赤錆の連絡橋",       stages: 6, el: "fire",  pool: ["e_fire_1", "e_fire_2", "e_void_1", "e_dark_1"],  boss: "b_ch1" },
    { ch: 2,  name: "第2章・第7製鉄高炉区画",    stages: 6, el: "fire",  pool: ["e_fire_2", "e_fire_3", "e_fire_4", "e_void_2"],  boss: "b_ch2" },
    { ch: 3,  name: "第3章・水没アーカイブ駅",    stages: 6, el: "water", pool: ["e_water_1", "e_water_2", "e_water_3", "e_void_1"], boss: "b_ch3" },
    { ch: 4,  name: "第4章・風力塔カザミ尾根",    stages: 6, el: "wind",  pool: ["e_wind_1", "e_wind_2", "e_wind_3", "e_wind_4"],   boss: "b_ch4" },
    { ch: 5,  name: "第5章・電飾市場と白磁院",  stages: 6, el: "light", pool: ["e_light_1", "e_light_2", "e_light_3", "e_dark_1"], boss: "b_ch5" },
    { ch: 6,  name: "第6章・軌道エレベーター埠頭", stages: 6, el: "void",  pool: ["e_void_1", "e_void_2", "e_void_4", "e_light_2"],  boss: "b_ch6" },
    { ch: 7,  name: "第7章・塩湖の古竜墓標",      stages: 7, el: "water", pool: ["e_water_3", "e_water_4", "e_water_5", "e_fire_4"], boss: "b_ch7" },
    { ch: 8,  name: "第8章・深夜配電網と旧神殿",  stages: 7, el: "dark",  pool: ["e_dark_2", "e_dark_3", "e_dark_4", "e_dark_5"],   boss: "b_ch8" },
    { ch: 9,  name: "第9章・成層圏第0造船廠",     stages: 7, el: "light", pool: ["e_light_2", "e_light_4", "e_light_5", "e_void_4"], boss: "b_ch9" },
    { ch: 10, name: "第10章・境界処分場・終端炉", stages: 7, el: "void",  pool: ["e_void_2", "e_void_3", "e_void_5", "e_dark_5", "e_fire_5"], boss: "b_ch10" }
  ];

  // 初回進行報酬キャラ（14体）
  const FIRST_CLEAR_CHAR = {
    m_1_3: "c_n_03",
    m_1_6: "c_n_04",
    m_2_3: "c_n_05",
    m_2_6: "c_n_06",
    m_3_6: "c_r_03",
    m_4_3: "c_r_04",
    m_4_6: "c_r_05",
    m_5_3: "c_r_06",
    m_5_6: "c_sr_01",
    m_6_3: "c_sr_02",
    m_6_6: "c_sr_03",
    m_7_3: "c_sr_04",
    m_8_3: "c_ssr_01",
    m_9_3: "c_ssr_02"
  };

  // 欠片ドロップ担当ステージ（24体）
  const SHARD_DROP_MAP = {
    m_1_4: "c_n_07", m_2_2: "c_n_08", m_3_1: "c_n_09", m_3_4: "c_n_10",
    m_3_2: "c_r_07", m_4_1: "c_r_08", m_4_4: "c_r_09", m_5_1: "c_r_10",
    m_5_4: "c_sr_05", m_6_1: "c_sr_06", m_6_4: "c_sr_07", m_7_1: "c_sr_08",
    m_7_4: "c_ssr_03", m_8_1: "c_ssr_04", m_8_5: "c_ssr_05", m_9_1: "c_ssr_06",
    m_9_5: "c_ur_01", m_10_2: "c_ur_02", m_10_4: "c_ur_03", m_10_6: "c_ur_04",
    m_10_3: "c_lr_01", m_10_5: "c_lr_02"
  };

  // 極限難易度で追加欠片（MR欠片2体）
  const EXTREME_SHARD_MAP = {
    m_10_4: "c_mr_02",
    m_10_6: "c_mr_01"
  };

  // メイン青天井ドロップ限定キャラ
  const RARE_DROP_CHAR = {
    m_10_6: "c_ur_10"
  };

  const DIFFICULTIES = Object.freeze([
    { id: "normal",  name: "標準",   scale: 1.0,  rewardMult: 1.0, dropCharRate: 0.004, equipTier: 0 },
    { id: "hard",    name: "高難度", scale: 2.8,  rewardMult: 2.2, dropCharRate: 0.010, equipTier: 2 },
    { id: "extreme", name: "極限",   scale: 7.5,  rewardMult: 4.8, dropCharRate: 0.018, equipTier: 4 }
  ]);

  const STAGES = [];
  const BY_ID = Object.create(null);

  for (let ci = 0; ci < CHAPTERS.length; ci++) {
    const ch = CHAPTERS[ci];
    for (let si = 1; si <= ch.stages; si++) {
      const id = "m_" + ch.ch + "_" + si;
      const idx = ci * 6.4 + si;
      const isBossStage = si === ch.stages || si === 3;
      const powerBase = Math.round(3200 * Math.pow(1.24, idx - 1));
      const enemyScale = Number((0.42 * Math.pow(1.16, idx - 1)).toFixed(3));
      const p = ch.pool;
      const waves = [
        [p[0], p[1 % p.length], p[2 % p.length]],
        [p[1 % p.length], p[2 % p.length], p[3 % p.length]],
        [p[0], p[2 % p.length], p[3 % p.length], p[4] || p[1 % p.length]],
        isBossStage
          ? [p[0], ch.boss, p[1 % p.length]]
          : [p[0], p[1 % p.length], p[2 % p.length], p[3 % p.length]]
      ];
      const st = {
        id: id,
        mode: "main",
        chapter: ch.ch,
        chapterName: ch.name,
        stageNo: si,
        name: ch.ch + "-" + si + (si === ch.stages ? " [章ボス]" : ""),
        element: ch.el,
        waves: waves,
        baseScale: enemyScale,
        recPowerBase: powerBase,
        firstClearChar: FIRST_CLEAR_CHAR[id] || null,
        shardChar: SHARD_DROP_MAP[id] || null,
        extremeShardChar: EXTREME_SHARD_MAP[id] || null,
        rareDropChar: RARE_DROP_CHAR[id] || null
      };
      STAGES.push(st);
      BY_ID[id] = st;
    }
  }

  return {
    CHAPTERS: CHAPTERS,
    DIFFICULTIES: DIFFICULTIES,
    STAGES: STAGES,
    BY_ID: BY_ID
  };
});
