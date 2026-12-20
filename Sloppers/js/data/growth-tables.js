window.Sloppers.define("data/growth-tables", function (get) {
  "use strict";

  const C = get("data/constants");
  const roster = get("data/roster-index");
  const eqTpl = get("data/equip-templates");
  const coreData = get("data/cores");

  // 潜在ボード 12ノード（属性・種族・クラス特化）
  const BOARD_NODES = Object.freeze([
    { idx: 0,  label: "HP+8%",       stat: "hpPct",    val: 8 },
    { idx: 1,  label: "ATK+8%",      stat: "atkPct",   val: 8 },
    { idx: 2,  label: "INT+8%",      stat: "intPct",   val: 8 },
    { idx: 3,  label: "DEF+8%",      stat: "defPct",   val: 8 },
    { idx: 4,  label: "RES+8%",      stat: "resPct",   val: 8 },
    { idx: 5,  label: "SPD+6%",      stat: "spdPct",   val: 6 },
    { idx: 6,  label: "会心率+6%",   stat: "crit",     val: 6 },
    { idx: 7,  label: "会心ダメ+12%",stat: "cdmg",     val: 12 },
    { idx: 8,  label: "命中+10",     stat: "acc",      val: 10 },
    { idx: 9,  label: "耐性+10",     stat: "eva",      val: 10 },
    { idx: 10, label: "BREAK効率+12%",stat: "breakEff",val: 12 },
    { idx: 11, label: "S3威力+12%",  stat: "skill3Dmg",val: 12 }
  ]);

  function getMaxLv(charState) {
    return 50 + (charState.capTier || 0) * 10 + (charState.transcend || 0) * 5;
  }

  function getLevelUpCost(charDef, charState) {
    const r = C.RARITIES[charDef.rarity] || C.RARITIES.N;
    const lv = charState.lv || 1;
    return {
      expChip: Math.max(1, Math.round((2 + lv * 0.45) * r.costMult)),
      gold: Math.max(80, Math.round((120 + lv * 45) * r.costMult))
    };
  }

  function getCapBreakCost(charDef, charState) {
    const r = C.RARITIES[charDef.rarity] || C.RARITIES.N;
    const nextTier = (charState.capTier || 0) + 1;
    return {
      limitCore: Math.max(2, Math.round(nextTier * 3 * r.costMult)),
      gold: Math.round(nextTier * 2400 * r.costMult)
    };
  }

  function getTranscendCost(charDef, charState) {
    const next = (charState.transcend || 0) + 1;
    return {
      transcendOrb: Math.max(1, Math.round(1 + next * 0.8)),
      gold: Math.round(next * 8500)
    };
  }

  function getStarUpCost(charDef, charState) {
    const r = C.RARITIES[charDef.rarity] || C.RARITIES.N;
    const nextStar = (charState.star || 1) + 1;
    return {
      shards: Math.round(nextStar * 10 * r.costMult),
      starCrystal: Math.max(2, Math.round(nextStar * 4 * r.costMult)),
      gold: Math.round(nextStar * 3200 * r.costMult)
    };
  }

  function getAwakeCost(charDef, charState) {
    const r = C.RARITIES[charDef.rarity] || C.RARITIES.N;
    const nextAwake = (charState.awake || 0) + 1;
    return {
      awakeMatKey: "awake_" + charDef.element,
      awakeQty: Math.max(2, Math.round(nextAwake * 3 * r.costMult)),
      gold: Math.round(nextAwake * 2600 * r.costMult)
    };
  }

  function getSkillUpCost(charDef, currentLv) {
    const r = C.RARITIES[charDef.rarity] || C.RARITIES.N;
    return {
      skillBook: Math.max(1, Math.round(currentLv * 2.5 * r.costMult)),
      gold: Math.round(currentLv * 1800 * r.costMult)
    };
  }

  function getBoardNodeCost(charDef, nodeIdx) {
    const r = C.RARITIES[charDef.rarity] || C.RARITIES.N;
    return {
      matKey: "board_" + charDef.race,
      qty: Math.max(2, Math.round((3 + Math.floor(nodeIdx / 3) * 2) * r.costMult)),
      gold: Math.round((1600 + nodeIdx * 500) * r.costMult)
    };
  }

  function getMasteryUpCost(clsId, currentLv) {
    const next = (currentLv || 0) + 1;
    return {
      matKey: "mastery_" + clsId,
      qty: Math.max(2, Math.round(2 + next * 1.4)),
      gold: Math.round(2200 * next)
    };
  }

  // 全6軸（Lv/上限/超越・星昇格/覚醒・潜在ボード・クラス熟練・専用装備/OP/極限精錬・コア）合算ステータス算出
  function computeCharStats(saveState, charId, overrideCharState) {
    const def = roster.BY_ID[charId];
    if (!def) return null;
    const cs = overrideCharState || (saveState && saveState.chars && saveState.chars[charId]) || {
      lv: 1, capTier: 0, transcend: 0, star: 1, awake: 0, skills: [1, 1, 1], board: [], equipIds: {}
    };
    const cls = C.CLASSES[def.cls];
    const race = C.RACES[def.race];
    const rar = C.RARITIES[def.rarity];

    const lv = cs.lv || 1;
    // Lv・限界超越・星昇格・覚醒によるスケーリング（中インフレ→超インフレ対応）
    const lvFactor = 1 + (lv - 1) * 0.095 + Math.pow(Math.max(0, lv - 50), 1.28) * 0.035;
    const starFactor = 1 + ((cs.star || 1) - 1) * (0.14 + (6 - rar.rank) * 0.015);
    const awakeFactor = 1 + (cs.awake || 0) * 0.085;
    const masteryLv = (saveState && saveState.classMastery && saveState.classMastery[def.cls]) || 0;
    const masteryFactor = 1 + masteryLv * 0.03;

    const totalBaseMult = rar.mult * lvFactor * starFactor * awakeFactor * masteryFactor;

    const flat = {
      hp: Math.round(cls.base.hp * race.mod.hp * totalBaseMult),
      atk: Math.round(cls.base.atk * race.mod.atk * totalBaseMult),
      def: Math.round(cls.base.def * race.mod.def * totalBaseMult),
      int: Math.round(cls.base.int * race.mod.int * totalBaseMult),
      res: Math.round(cls.base.res * race.mod.res * totalBaseMult),
      spd: Math.round(cls.base.spd * race.mod.spd * (1 + (lv - 1) * 0.004 + (cs.awake || 0) * 0.015)),
      crit: cls.base.crit + (cs.star - 1) * 1.5,
      cdmg: cls.base.cdmg + (cs.awake || 0) * 3,
      acc: cls.base.acc + Math.floor(lv * 0.2),
      eva: cls.base.eva + Math.floor(lv * 0.15),
      breakEff: 0,
      skill3Dmg: 0
    };

    const pct = { hp: 0, atk: 0, def: 0, int: 0, res: 0, spd: 0 };

    // 固有パッシブ反映
    if (def.passive) {
      const ps = def.passive.stat;
      if (ps === "hpPct") pct.hp += def.passive.val;
      else if (ps === "atkPct") pct.atk += def.passive.val;
      else if (ps === "defPct") pct.def += def.passive.val;
      else if (ps === "intPct") pct.int += def.passive.val;
      else if (ps === "resPct") pct.res += def.passive.val;
      else if (ps === "spdPct") pct.spd += def.passive.val;
      else if (flat[ps] !== undefined) flat[ps] += def.passive.val;
    }

    // 潜在ボード12ノード反映
    if (Array.isArray(cs.board)) {
      for (let i = 0; i < BOARD_NODES.length; i++) {
        if (!cs.board[i]) continue;
        const n = BOARD_NODES[i];
        if (n.stat === "hpPct") pct.hp += n.val;
        else if (n.stat === "atkPct") pct.atk += n.val;
        else if (n.stat === "defPct") pct.def += n.val;
        else if (n.stat === "intPct") pct.int += n.val;
        else if (n.stat === "resPct") pct.res += n.val;
        else if (n.stat === "spdPct") pct.spd += n.val;
        else if (flat[n.stat] !== undefined) flat[n.stat] += n.val;
      }
    }

    // 専用装備3部位・サブOP・極限精錬・装着コア反映
    const equippedCores = [];
    let refineSkillBonus = 0;
    const eqMap = Object.create(null);
    if (saveState && Array.isArray(saveState.equips)) {
      for (let i = 0; i < saveState.equips.length; i++) {
        eqMap[saveState.equips[i].uid] = saveState.equips[i];
      }
    }
    const coreMap = Object.create(null);
    if (saveState && Array.isArray(saveState.cores)) {
      for (let i = 0; i < saveState.cores.length; i++) {
        coreMap[saveState.cores[i].uid] = saveState.cores[i];
      }
    }

    const slots = ["weapon", "armor", "acc"];
    for (let s = 0; s < slots.length; s++) {
      const uid = cs.equipIds && cs.equipIds[slots[s]];
      const eq = uid ? eqMap[uid] : null;
      if (!eq) continue;
      const es = eqTpl.computeEquipStats(eq);
      flat.hp += es.hp;
      flat.atk += es.atk;
      flat.def += es.def;
      flat.int += es.int;
      flat.res += es.res;
      flat.spd += es.spd;
      flat.crit += es.crit;
      flat.acc += es.acc;
      flat.eva += es.eva;

      if (Array.isArray(eq.ops)) {
        for (let oi = 0; oi < eq.ops.length; oi++) {
          const op = eq.ops[oi];
          const opDef = eqTpl.OP_BY_STAT[op.stat];
          if (opDef && opDef.isPct && pct[op.stat] !== undefined) {
            pct[op.stat] += op.val;
          } else if (flat[op.stat] !== undefined) {
            flat[op.stat] += op.val;
          }
        }
      }

      // 極限精錬 +5 / +10 固有効果
      if (eq.refine >= 5) {
        const baseB = 14 + rar.refineBoost * 45;
        const val = eq.refine >= 10 ? baseB * 1.9 : baseB;
        if (eq.slot === "weapon") refineSkillBonus += val;
        else if (eq.slot === "armor") { pct.hp += val; pct.def += val; pct.res += val; }
        else { pct.spd += (eq.refine >= 10 ? 18 : 10) + rar.refineBoost * 15; flat.breakEff += eq.refine >= 10 ? 28 : 16; }
      }

      if (eq.coreUid && coreMap[eq.coreUid]) {
        const ci = coreMap[eq.coreUid];
        const cDef = coreData.BY_ID[ci.coreId];
        if (cDef) {
          const cv = coreData.getCoreEffectiveValue(ci);
          equippedCores.push({ effect: cDef.effect, val: cv, name: cDef.name, rarity: ci.rarity });
          if (cDef.effect === "spdFlatPct") pct.spd += cv;
          if (cDef.effect === "breakPower") flat.breakEff += cv;
          if (cDef.effect === "critDmgAdd") flat.cdmg += cv;
          if (cDef.effect === "skill3Boost") flat.skill3Dmg += cv;
        }
      }
    }

    const out = {
      hp: Math.max(100, Math.round(flat.hp * (1 + pct.hp / 100))),
      atk: Math.max(10, Math.round(flat.atk * (1 + pct.atk / 100))),
      def: Math.max(10, Math.round(flat.def * (1 + pct.def / 100))),
      int: Math.max(10, Math.round(flat.int * (1 + pct.int / 100))),
      res: Math.max(10, Math.round(flat.res * (1 + pct.res / 100))),
      spd: Math.max(40, Math.round(flat.spd * (1 + pct.spd / 100))),
      crit: Math.min(100, Math.round(flat.crit)),
      cdmg: Math.round(flat.cdmg),
      acc: Math.round(flat.acc),
      eva: Math.round(flat.eva),
      breakEff: Math.round(flat.breakEff),
      skill3Dmg: Math.round(flat.skill3Dmg),
      refineSkillBonus: Math.round(refineSkillBonus),
      cores: equippedCores
    };

    out.power = statPower(out, def.cls);
    return out;
  }

  function statPower(out, classId) {
    const offStat = C.CLASSES[classId].dmgType === "mag" ? out.int : out.atk;
    return Math.round(
      out.hp * 0.24 + offStat * 3.8 + (out.def + out.res) * 1.45 + out.spd * 12 + out.crit * 25 + (out.cdmg - 150) * 10
    );
  }

  function computePartyPower(saveState, ids) {
    let sum = 0;
    for (let i = 0; i < ids.length; i++) {
      if (!ids[i]) continue;
      const st = computeCharStats(saveState, ids[i]);
      if (st) sum += st.power;
    }
    return sum;
  }

  return {
    BOARD_NODES: BOARD_NODES,
    getMaxLv: getMaxLv,
    getLevelUpCost: getLevelUpCost,
    getCapBreakCost: getCapBreakCost,
    getTranscendCost: getTranscendCost,
    getStarUpCost: getStarUpCost,
    getAwakeCost: getAwakeCost,
    getSkillUpCost: getSkillUpCost,
    getBoardNodeCost: getBoardNodeCost,
    getMasteryUpCost: getMasteryUpCost,
    computeCharStats: computeCharStats,
    statPower: statPower,
    computePartyPower: computePartyPower
  };
});
