window.Sloppers.define("battle/status-effects", function (get) {
  "use strict";

  const C = get("data/constants");

  const COMPACT_AIL = Object.freeze({
    burn: "火", freeze: "凍", shock: "電", poison: "毒",
    bleed: "血", blind: "闇", silence: "黙", stun: "気", antiHeal: "阻"
  });
  const SHORT_STAT = Object.freeze({
    atk: "攻", def: "防", int: "魔", res: "抵", spd: "速", crit: "会"
  });

  function applyBuff(unit, stat, pct, turns) {
    if (!unit || !unit.alive) return;
    const cur = unit.buffs[stat];
    if (!cur || pct >= cur.pct) {
      unit.buffs[stat] = { pct: pct, turns: turns };
    } else {
      cur.turns = Math.max(cur.turns, turns);
    }
  }

  function applyDebuff(unit, stat, pct, turns) {
    if (!unit || !unit.alive) return;
    const cur = unit.debuffs[stat];
    if (!cur || pct >= cur.pct) {
      unit.debuffs[stat] = { pct: pct, turns: turns };
    } else {
      cur.turns = Math.max(cur.turns, turns);
    }
  }

  function applyAilment(unit, id, turns) {
    if (!unit || !unit.alive || !C.AILMENTS[id]) return false;
    if (id === "stun" && unit.recovering) return false;
    const cur = unit.ailments[id] || 0;
    unit.ailments[id] = Math.max(cur, turns);
    return true;
  }

  function cleanseAilments(unit, count) {
    if (!unit || !unit.alive || !count) return 0;
    let removed = 0;
    const keys = Object.keys(unit.ailments);
    for (let i = 0; i < keys.length && removed < count; i++) {
      if (unit.ailments[keys[i]] > 0) {
        delete unit.ailments[keys[i]];
        removed++;
      }
    }
    if (removed < count) {
      const dKeys = Object.keys(unit.debuffs);
      for (let i = 0; i < dKeys.length && removed < count; i++) {
        delete unit.debuffs[dKeys[i]];
        removed++;
      }
    }
    return removed;
  }

  function getStatModifier(unit, stat) {
    let pct = 0;
    if (unit.buffs[stat]) pct += unit.buffs[stat].pct;
    if (unit.debuffs[stat]) pct -= unit.debuffs[stat].pct;
    if (stat === "spd" && unit.ailments.freeze > 0) pct -= 25;
    return Math.max(0.35, 1 + pct / 100);
  }

  function hasAnyAilment(unit) {
    const keys = Object.keys(unit.ailments);
    for (let i = 0; i < keys.length; i++) {
      if (unit.ailments[keys[i]] > 0) return true;
    }
    return false;
  }

  function countAilments(unit) {
    let c = 0;
    const keys = Object.keys(unit.ailments);
    for (let i = 0; i < keys.length; i++) {
      if (unit.ailments[keys[i]] > 0) c++;
    }
    return c;
  }

  function tickEndOfTurn(unit) {
    const events = [];
    if (!unit || !unit.alive) return events;

    const refHp = unit.dotRefHp || unit.maxHp;
    if (unit.regenTurns > 0) {
      const baseHeal = Math.round(refHp * 0.08);
      const healAmt = unit.ailments.antiHeal > 0 ? Math.round(baseHeal * 0.5) : baseHeal;
      unit.hp = Math.min(unit.maxHp, unit.hp + healAmt);
      events.push({ type: "heal", amount: healAmt, label: "再生" });
      unit.regenTurns--;
    }

    if (unit.ailments.burn > 0) {
      events.push({ type: "dot", id: "burn", amount: Math.max(1, Math.round(refHp * 0.06)), label: "火傷" });
    }
    if (unit.ailments.poison > 0) {
      events.push({ type: "dot", id: "poison", amount: Math.max(1, Math.round(refHp * 0.07)), label: "毒" });
    }

    const bKeys = Object.keys(unit.buffs);
    for (let i = 0; i < bKeys.length; i++) {
      unit.buffs[bKeys[i]].turns--;
      if (unit.buffs[bKeys[i]].turns <= 0) delete unit.buffs[bKeys[i]];
    }
    const dKeys = Object.keys(unit.debuffs);
    for (let i = 0; i < dKeys.length; i++) {
      unit.debuffs[dKeys[i]].turns--;
      if (unit.debuffs[dKeys[i]].turns <= 0) delete unit.debuffs[dKeys[i]];
    }
    const aKeys = Object.keys(unit.ailments);
    for (let i = 0; i < aKeys.length; i++) {
      unit.ailments[aKeys[i]]--;
      if (unit.ailments[aKeys[i]] <= 0) delete unit.ailments[aKeys[i]];
    }
    if (unit.tauntTurns > 0) unit.tauntTurns--;
    if (unit.breakStunTurns > 0) {
      unit.breakStunTurns--;
      if (unit.breakStunTurns <= 0) {
        unit.isBroken = false;
        unit.breakGauge = unit.breakMax;
      }
    }
    return events;
  }

  // 上50%プレート用：最大2文字固定の絶対はみ出さない記号ピル
  function getDisplayBadges(unit) {
    const out = [];
    if (unit.isBroken) out.push({ text: "破", kind: "ailment" });

    const aKeys = Object.keys(unit.ailments);
    for (let i = 0; i < aKeys.length; i++) {
      if (unit.ailments[aKeys[i]] > 0) {
        out.push({ text: (COMPACT_AIL[aKeys[i]] || "異") + unit.ailments[aKeys[i]], kind: "ailment" });
      }
    }
    if (unit.tauntTurns > 0) out.push({ text: "挑" + unit.tauntTurns, kind: "buff" });
    if (unit.shield > 0) out.push({ text: "盾", kind: "buff" });
    if (unit.regenTurns > 0) out.push({ text: "再" + unit.regenTurns, kind: "buff" });

    const bKeys = Object.keys(unit.buffs);
    for (let i = 0; i < bKeys.length; i++) {
      out.push({ text: (SHORT_STAT[bKeys[i]] || "強") + "↑", kind: "buff" });
    }
    const dKeys = Object.keys(unit.debuffs);
    for (let i = 0; i < dKeys.length; i++) {
      out.push({ text: (SHORT_STAT[dKeys[i]] || "弱") + "↓", kind: "debuff" });
    }
    return out;
  }

  // 下50%「戦況・状態一覧」用：フルテキスト＋倍率＋残ターン完全詳細
  function getDetailedBadges(unit) {
    const out = [];
    if (unit.recovering) out.push({ text: "次の行動までBREAK・スタン無効", kind: "buff" });
    if (unit.isBroken) out.push({ text: "BREAK(被ダメ1.5倍・行動不能)", kind: "ailment" });
    if (unit.tauntTurns > 0) out.push({ text: "挑発(" + unit.tauntTurns + "T)", kind: "buff" });
    if (unit.shield > 0) out.push({ text: "シールド(" + Math.round(unit.shield).toLocaleString("en-US") + ")", kind: "buff" });
    if (unit.regenTurns > 0) out.push({ text: "継続回復(" + unit.regenTurns + "T)", kind: "buff" });

    const aKeys = Object.keys(unit.ailments);
    for (let i = 0; i < aKeys.length; i++) {
      const def = C.AILMENTS[aKeys[i]];
      if (def && unit.ailments[aKeys[i]] > 0) {
        out.push({ text: def.name + "(" + unit.ailments[aKeys[i]] + "T)", kind: "ailment" });
      }
    }
    const bKeys = Object.keys(unit.buffs);
    for (let i = 0; i < bKeys.length; i++) {
      const b = unit.buffs[bKeys[i]];
      out.push({ text: (C.STAT_LABELS[bKeys[i]] || bKeys[i]) + "+" + b.pct + "%(" + b.turns + "T)", kind: "buff" });
    }
    const dKeys = Object.keys(unit.debuffs);
    for (let i = 0; i < dKeys.length; i++) {
      const d = unit.debuffs[dKeys[i]];
      out.push({ text: (C.STAT_LABELS[dKeys[i]] || dKeys[i]) + "-" + d.pct + "%(" + d.turns + "T)", kind: "debuff" });
    }
    return out;
  }

  return {
    applyBuff: applyBuff,
    applyDebuff: applyDebuff,
    applyAilment: applyAilment,
    cleanseAilments: cleanseAilments,
    getStatModifier: getStatModifier,
    hasAnyAilment: hasAnyAilment,
    countAilments: countAilments,
    tickEndOfTurn: tickEndOfTurn,
    getDisplayBadges: getDisplayBadges,
    getDetailedBadges: getDetailedBadges
  };
});
