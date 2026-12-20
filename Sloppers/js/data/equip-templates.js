window.Sloppers.define("data/equip-templates", function (get) {
  "use strict";

  const C = get("data/constants");
  const roster = get("data/roster-index");
  const rng = get("core/rng");

  // 専用装備サブOPプール（内容はドロップ直掘り抽選、数値のみ再鍛造可、最大3枠をキャラ欠片でロック）
  const SUB_OP_POOL = [
    { stat: "hp",        isPct: true,  min: 4,  max: 14 },
    { stat: "atk",       isPct: true,  min: 4,  max: 15 },
    { stat: "def",       isPct: true,  min: 4,  max: 14 },
    { stat: "int",       isPct: true,  min: 4,  max: 15 },
    { stat: "res",       isPct: true,  min: 4,  max: 14 },
    { stat: "spd",       isPct: false, min: 3,  max: 14 },
    { stat: "crit",      isPct: true,  min: 3,  max: 12 },
    { stat: "cdmg",      isPct: true,  min: 6,  max: 24 },
    { stat: "acc",       isPct: false, min: 4,  max: 16 },
    { stat: "eva",       isPct: false, min: 4,  max: 16 },
    { stat: "breakEff",  isPct: true,  min: 5,  max: 18 },
    { stat: "skill3Dmg", isPct: true,  min: 5,  max: 18 }
  ];

  const OP_BY_STAT = Object.create(null);
  for (let i = 0; i < SUB_OP_POOL.length; i++) {
    OP_BY_STAT[SUB_OP_POOL[i].stat] = SUB_OP_POOL[i];
  }

  const OP_COUNT_BY_RARITY = { N: 1, R: 2, SR: 2, SSR: 3, UR: 3, LR: 4, MR: 4 };
  const OP_SCALE_BY_RARITY = { N: 0.70, R: 0.85, SR: 1.00, SSR: 1.18, UR: 1.38, LR: 1.62, MR: 1.92 };

  function getEquipName(charId, slot) {
    const ch = roster.BY_ID[charId];
    if (!ch || !ch.equipNames) return "専用装備";
    return ch.equipNames[slot] || "専用装備";
  }

  function rollOpValue(stat, rarity) {
    const def = OP_BY_STAT[stat] || SUB_OP_POOL[0];
    const sc = OP_SCALE_BY_RARITY[rarity] || 1;
    const raw = rng.rangeFloat(def.min * sc, def.max * sc);
    return Math.max(1, Math.round(raw * 10) / 10);
  }

  function getOpRange(stat, rarity) {
    const def = OP_BY_STAT[stat] || SUB_OP_POOL[0];
    const sc = OP_SCALE_BY_RARITY[rarity] || 1;
    return {
      min: Math.max(1, Math.round(def.min * sc * 10) / 10),
      max: Math.max(1, Math.round(def.max * sc * 10) / 10),
      isPct: def.isPct
    };
  }

  function createEquipInstance(uid, charId, slot, rarity) {
    const count = OP_COUNT_BY_RARITY[rarity] || 2;
    const ops = [];
    const used = Object.create(null);
    let guard = 0;
    while (ops.length < count && guard < 30) {
      guard++;
      const pick = rng.pick(SUB_OP_POOL);
      if (pick && !used[pick.stat]) {
        used[pick.stat] = true;
        ops.push({ stat: pick.stat, val: rollOpValue(pick.stat, rarity), locked: false });
      }
    }
    return {
      uid: uid,
      charId: charId,
      slot: slot,
      rarity: rarity,
      lv: 1,
      refine: 0,
      ops: ops,
      coreUid: null,
      locked: false
    };
  }

  // 専用装備の基礎ステータス算出（極限精錬 +1〜+10 で大幅強化、低レアキャラ専用ほど大化け補正）
  function computeEquipStats(eq) {
    const ch = roster.BY_ID[eq.charId];
    const cls = ch ? C.CLASSES[ch.cls] : C.CLASSES.warrior;
    const rEquip = C.RARITIES[eq.rarity] || C.RARITIES.N;
    const rChar = ch ? (C.RARITIES[ch.rarity] || C.RARITIES.N) : C.RARITIES.N;

    const lvScale = 1 + (eq.lv - 1) * 0.14;
    const refineScale = 1 + (eq.refine || 0) * (0.12 + rChar.refineBoost * 0.16);
    const mult = rEquip.equipMult * lvScale * refineScale;

    const stats = { hp: 0, atk: 0, def: 0, int: 0, res: 0, spd: 0, crit: 0, cdmg: 0, acc: 0, eva: 0, breakEff: 0, skill3Dmg: 0 };
    if (eq.slot === "weapon") {
      if (cls.dmgType === "mag") {
        stats.int = Math.round(135 * mult);
        stats.atk = Math.round(45 * mult);
      } else {
        stats.atk = Math.round(135 * mult);
        stats.int = Math.round(45 * mult);
      }
      stats.crit = Math.round(2 + rEquip.rank * 1.4 + (eq.refine || 0) * 0.6);
    } else if (eq.slot === "armor") {
      stats.hp = Math.round(880 * mult);
      stats.def = Math.round(92 * mult);
      stats.res = Math.round(88 * mult);
    } else {
      stats.hp = Math.round(420 * mult);
      stats.spd = Math.round(6 + rEquip.rank * 2.5 + eq.lv * 0.35 + (eq.refine || 0) * 1.4);
      stats.acc = Math.round(4 + rEquip.rank * 1.5);
      stats.eva = Math.round(4 + rEquip.rank * 1.5);
    }

    return stats;
  }

  // 極限精錬 +5 固有パッシブ解放 / +10 極限強化テキスト
  function getRefinePassiveText(eq) {
    const ch = roster.BY_ID[eq.charId];
    const rChar = ch ? (C.RARITIES[ch.rarity] || C.RARITIES.N) : C.RARITIES.N;
    const baseBonus = Math.round(14 + rChar.refineBoost * 45);
    const fullBonus = Math.round(baseBonus * 1.9);
    const slotText = eq.slot === "weapon"
      ? "全スキル倍率+" + (eq.refine >= 10 ? fullBonus : baseBonus) + "%"
      : (eq.slot === "armor"
        ? "最大HP・DEF・RES+" + (eq.refine >= 10 ? fullBonus : baseBonus) + "%"
        : "SPD+" + Math.round((eq.refine >= 10 ? 18 : 10) + rChar.refineBoost * 15) + "% / BREAK効率+" + (eq.refine >= 10 ? 28 : 16) + "%");
    if (eq.refine >= 10) return "[極限+10完成] " + slotText;
    if (eq.refine >= 5) return "[+5解放済] " + slotText;
    return "[+5で解放] " + slotText;
  }

  function formatOp(op) {
    const def = OP_BY_STAT[op.stat];
    const lbl = C.STAT_LABELS[op.stat] || op.stat;
    return lbl + " +" + op.val + (def && def.isPct ? "%" : "");
  }

  return {
    SUB_OP_POOL: SUB_OP_POOL,
    OP_BY_STAT: OP_BY_STAT,
    getEquipName: getEquipName,
    rollOpValue: rollOpValue,
    getOpRange: getOpRange,
    createEquipInstance: createEquipInstance,
    computeEquipStats: computeEquipStats,
    getRefinePassiveText: getRefinePassiveText,
    formatOp: formatOp
  };
});
