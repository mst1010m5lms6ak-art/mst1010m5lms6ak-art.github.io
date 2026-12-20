window.Sloppers.define("data/arena-presets", function (get) {
  "use strict";

  const roster = get("data/roster-index");
  const rng = get("core/rng");

  // 闘技場：対戦相手検索型模擬戦（BREAKなし）
  const BANDS = [
    { id: "low",    name: "初級帯", powerMult: 0.72, medalBase: 16, oreBase: 4 },
    { id: "mid",    name: "標準帯", powerMult: 1.00, medalBase: 28, oreBase: 7 },
    { id: "high",   name: "強豪帯", powerMult: 1.38, medalBase: 46, oreBase: 12 },
    { id: "master", name: "精鋭帯", powerMult: 1.90, medalBase: 76, oreBase: 20 },
    { id: "apex",   name: "無差別帯", powerMult: 2.75, medalBase: 124, oreBase: 32 }
  ];

  const ARCHETYPES = [
    { id: "any",      name: "指定なし",   filter: null },
    { id: "rush",     name: "高速速攻隊", filter: function (c) { return c.cls === "assassin" || c.cls === "archer" || c.element === "wind"; } },
    { id: "fortress", name: "重装耐久隊", filter: function (c) { return c.cls === "knight" || c.cls === "priest" || c.race === "dragon"; } },
    { id: "magic",    name: "魔導工学隊", filter: function (c) { return c.cls === "wizard" || c.cls === "mechanic"; } },
    { id: "ailment",  name: "状態異常隊", filter: function (c) { return c.skills.some(function (s) { return Boolean(s.ailment); }); } },
    { id: "machine",  name: "機械同期隊", filter: function (c) { return c.race === "machine" || c.cls === "mechanic"; } }
  ];

  const SQUAD_PREFIX = ["第1分隊", "第4軌道班", "赤錆組", "白磁警備", "塩湖偵察", "深夜配電班", "高炉保安", "カザミ空挺", "禁書管理班", "境界巡回隊", "鉄屑連合", "無差別試験隊"];

  // 実際の4人の能力値から、指定戦力以下となる最高の育成段階を探す。
  function makeTeam(ids, lv) {
    const rank = Math.min(10, 1 + Math.floor(lv / 15));
    const chars = {};
    ids.forEach(function (id) {
      chars[id] = {
        owned: true, lv: lv, capTier: Math.min(5, Math.floor(lv / 20)),
        transcend: Math.max(0, Math.floor((lv - 100) / 5)),
        star: Math.min(7, 1 + Math.floor(lv / 25)),
        awake: Math.min(10, Math.floor(lv / 18)),
        skills: [rank, rank, rank], board: [], equipIds: {}
      };
    });
    return { chars: chars, classMastery: {}, equips: [], cores: [] };
  }

  function matchPower(ids, target) {
    const growth = get("data/growth-tables");
    let low = 1;
    let high = 240;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (growth.computePartyPower(makeTeam(ids, mid), ids) <= target) low = mid;
      else high = mid - 1;
    }
    const team = makeTeam(ids, low);
    const base = growth.computePartyPower(team, ids);
    // Lv1未満の初級帯と上限を超える編成にも対応。会心ダメージは基準値からの差だけ補正。
    const scale = target / Math.max(1, base);
    let power = 0;
    const stats = ids.map(function (id) {
      const st = growth.computeCharStats(team, id);
      ["hp", "atk", "int", "def", "res", "spd"].forEach(function (key) {
        st[key] = Math.max(key === "spd" ? 20 : 1, Math.round(st[key] * scale));
      });
      st.crit = Math.min(100, Math.round(st.crit * scale));
      st.cdmg = 150 + Math.round((st.cdmg - 150) * scale);
      st.power = growth.statPower(st, roster.BY_ID[id].cls);
      power += st.power;
      return st;
    });
    return { team: team, stats: stats, power: power };
  }

  function searchOpponents(playerPower, bandId, archId) {
    const band = BANDS.find(function (b) { return b.id === bandId; }) || BANDS[1];
    const arch = ARCHETYPES.find(function (a) { return a.id === archId; }) || ARCHETYPES[0];
    const basePool = arch.filter ? roster.ALL.filter(arch.filter) : roster.ALL;
    const pool = basePool.length >= 4 ? basePool : roster.ALL;
    const results = [];

    for (let k = 0; k < 4; k++) {
      const picked = [];
      const used = Object.create(null);
      let guard = 0;
      while (picked.length < 4 && guard < 40) {
        guard++;
        const cand = rng.pick(pool);
        if (cand && !used[cand.id]) {
          used[cand.id] = true;
          picked.push(cand);
        }
      }
      const jitter = rng.rangeFloat(0.90, 1.12);
      const targetPower = Math.max(4500, Math.round((playerPower || 12000) * band.powerMult * jitter));
      const memberIds = picked.map(function (c) { return c.id; });
      const match = matchPower(memberIds, targetPower);
      results.push({
        id: "arena_" + Date.now().toString(36) + "_" + k,
        mode: "arena",
        name: rng.pick(SQUAD_PREFIX) + "・" + (k + 1) + "番隊",
        bandId: band.id,
        bandName: band.name,
        archName: arch.name,
        recPowerBase: match.power,
        team: match.team,
        enemyStats: match.stats,
        medalReward: Math.round(band.medalBase * jitter),
        oreReward: Math.round(band.oreBase * jitter),
        memberIds: memberIds
      });
    }
    return results;
  }

  return {
    BANDS: BANDS,
    ARCHETYPES: ARCHETYPES,
    searchOpponents: searchOpponents
  };
});
