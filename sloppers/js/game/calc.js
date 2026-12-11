(function (G) {
  'use strict';

  const C = G.CONST;

  function getActiveSynergies(charIds) {
    const defs = [];
    for (let i = 0; i < charIds.length; i++) {
      const ch = G.CHAR_MAP[charIds[i]];
      if (ch) defs.push(ch);
    }
    const active = [];
    for (let i = 0; i < G.SYNERGIES.length; i++) {
      if (G.SYNERGIES[i].check(defs)) active.push(G.SYNERGIES[i]);
    }
    return active;
  }

  function getGearStats(gearItem) {
    const out = { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0 };
    if (!gearItem) return out;
    const tpl = G.GEAR_TEMPLATE_MAP[gearItem.tplId];
    if (!tpl) return out;
    const rMult = C.RARITY_MAP[gearItem.rarity].mult;
    const lvMult = 1 + (gearItem.lv || 0) * 0.10;
    const keys = Object.keys(tpl.stats);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      out[k] = Math.round(tpl.stats[k] * rMult * lvMult);
    }
    return out;
  }

  function getActiveGearSets(ownedChar) {
    const counts = Object.create(null);
    const slots = ['weapon', 'main_armor', 'sub_armor', 'accessory'];
    for (let i = 0; i < slots.length; i++) {
      const uid = ownedChar.gear[slots[i]];
      if (!uid) continue;
      const item = G.State.findGearByUid(uid);
      if (!item) continue;
      const tpl = G.GEAR_TEMPLATE_MAP[item.tplId];
      if (!tpl || !tpl.setId) continue;
      counts[tpl.setId] = (counts[tpl.setId] || 0) + 1;
    }
    const active = [];
    const ids = Object.keys(counts);
    for (let i = 0; i < ids.length; i++) {
      const sid = ids[i];
      const setDef = G.GEAR_SET_MAP[sid];
      if (!setDef) continue;
      if (counts[sid] >= 2) active.push({ set: setDef, pieces: counts[sid] });
    }
    return active;
  }

  function applyPctBonus(pct, key, val) {
    if (!key || !val) return;
    if (key === 'allPct') {
      pct.hp += val; pct.atk += val; pct.mag += val;
      pct.def += val; pct.mdef += val; pct.spd += val * 0.6;
    } else if (key === 'hpPct') pct.hp += val;
    else if (key === 'atkPct') pct.atk += val;
    else if (key === 'magPct') pct.mag += val;
    else if (key === 'defPct') pct.def += val;
    else if (key === 'mdefPct') pct.mdef += val;
    else if (key === 'spdPct') pct.spd += val;
  }

  function computeCharStats(charId, partyIds) {
    const def = G.CHAR_MAP[charId];
    const owned = G.State.get().ownedChars[charId];
    if (!def) return null;

    const awaken = owned ? owned.awaken : 0;
    const grow = owned ? owned.grow : { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0 };
    const rMult = C.RARITY_MAP[def.rarity].mult;
    // Level does NOT raise stats directly; power grows via post-battle stat growth, gear, sets, awakening & synergies!
    const awkFactor = 1 + awaken * 0.085;
    const baseMult = rMult * awkFactor;

    const flat = {
      hp: Math.round(def.base.hp * baseMult) + grow.hp,
      atk: Math.round(def.base.atk * baseMult) + grow.atk,
      mag: Math.round(def.base.mag * baseMult) + grow.mag,
      def: Math.round(def.base.def * baseMult) + grow.def,
      mdef: Math.round(def.base.mdef * baseMult) + grow.mdef,
      spd: Math.round(def.base.spd * (1 + awaken * 0.025)) + grow.spd
    };

    const pct = { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0 };
    const passives = {
      startBp: 0, elemUp: 0, multiUp: 0, dmgCut: 0, breakUp: 0,
      critUp: 0.10, breakDmg: 0, healUp: 0, bpRegen: 0
    };

    // Equipment flat + Set bonuses
    let activeSets = [];
    if (owned) {
      ['weapon', 'main_armor', 'sub_armor', 'accessory'].forEach(function (sl) {
        const uid = owned.gear[sl];
        if (!uid) return;
        const gs = getGearStats(G.State.findGearByUid(uid));
        flat.hp += gs.hp; flat.atk += gs.atk; flat.mag += gs.mag;
        flat.def += gs.def; flat.mdef += gs.mdef; flat.spd += gs.spd;
      });
      activeSets = getActiveGearSets(owned);
      for (let i = 0; i < activeSets.length; i++) {
        const st = activeSets[i].set;
        applyPctBonus(pct, st.p2.stat, st.p2.val);
        applyPctBonus(pct, st.p2.stat2, st.p2.val2);
        if (activeSets[i].pieces >= 4) {
          applyPctBonus(pct, st.p4.stat, st.p4.val);
          applyPctBonus(pct, st.p4.stat2, st.p4.val2);
        }
      }
    }

    // Own Abilities
    for (let i = 0; i < def.abilities.length; i++) {
      const ab = def.abilities[i];
      if (ab.type === 'start_bp') passives.startBp += ab.val;
      else if (ab.type === 'elem_up') passives.elemUp += ab.val;
      else if (ab.type === 'multi_up') passives.multiUp += ab.val;
      else if (ab.type === 'dmg_cut') passives.dmgCut += ab.val;
      else if (ab.type === 'break_up') passives.breakUp += ab.val;
      else if (ab.type === 'crit_up') passives.critUp += ab.val;
      else if (ab.type === 'break_dmg') passives.breakDmg += ab.val;
      else if (ab.type === 'heal_up') passives.healUp += ab.val;
      else if (ab.type === 'bp_regen') passives.bpRegen += ab.val;
      else if (ab.type === 'atk_up_pct') pct.atk += ab.val;
      else if (ab.type === 'mag_up_pct') pct.mag += ab.val;
      else if (ab.type === 'spd_up_pct') pct.spd += ab.val;
    }

    // Party-wide abilities & Party Synergies
    if (Array.isArray(partyIds) && partyIds.length > 0) {
      for (let i = 0; i < partyIds.length; i++) {
        const allyDef = G.CHAR_MAP[partyIds[i]];
        if (!allyDef) continue;
        for (let j = 0; j < allyDef.abilities.length; j++) {
          const ab = allyDef.abilities[j];
          if (ab.type === 'party_def') { pct.def += ab.val; pct.mdef += ab.val; }
          else if (ab.type === 'party_atk') { pct.atk += ab.val; pct.mag += ab.val; }
          else if (ab.type === 'party_spd') { pct.spd += ab.val; }
        }
      }
      const syns = getActiveSynergies(partyIds);
      for (let i = 0; i < syns.length; i++) {
        const b = syns[i].bonus;
        if (b.hpPct) pct.hp += b.hpPct;
        if (b.atkPct) pct.atk += b.atkPct;
        if (b.magPct) pct.mag += b.magPct;
        if (b.defPct) pct.def += b.defPct;
        if (b.mdefPct) pct.mdef += b.mdefPct;
        if (b.spdPct) pct.spd += b.spdPct;
      }
    }

    const finalStats = {
      hp: Math.max(100, Math.round(flat.hp * (1 + pct.hp))),
      atk: Math.max(20, Math.round(flat.atk * (1 + pct.atk))),
      mag: Math.max(20, Math.round(flat.mag * (1 + pct.mag))),
      def: Math.max(15, Math.round(flat.def * (1 + pct.def))),
      mdef: Math.max(15, Math.round(flat.mdef * (1 + pct.mdef))),
      spd: Math.max(40, Math.round(flat.spd * (1 + pct.spd))),
      passives: passives,
      activeSets: activeSets
    };
    finalStats.power = Math.round(finalStats.hp * 0.25 + finalStats.atk * 2.2 + finalStats.mag * 2.2 + finalStats.def * 1.4 + finalStats.mdef * 1.4 + finalStats.spd * 2.0);
    return finalStats;
  }

  function computePartyPower(partyIds) {
    let total = 0;
    for (let i = 0; i < partyIds.length; i++) {
      const s = computeCharStats(partyIds[i], partyIds);
      if (s) total += s.power;
    }
    return total;
  }

  function computeDamage(attacker, target, skill, wbRule) {
    const isMagic = skill.dmgType === 'magic';
    let off = isMagic ? attacker.mag : attacker.atk;
    let def = isMagic ? target.mdef : target.def;

    if (attacker.statuses.atk_up > 0) off *= 1.25;
    if (attacker.statuses.atk_down > 0) off *= 0.78;
    if (target.statuses.def_up > 0) def *= 1.25;
    if (target.statuses.def_down > 0) def *= 0.75;

    // Smooth JRPG damage curve (responsive at Lv.1 and Lv.100!)
    let raw = (off * 2.15 * skill.power) * (100 / (100 + def * 0.72));
    const elMult = C.elemMult(skill.elem || attacker.element, target.element);
    raw *= elMult;

    if (attacker.passives) {
      raw *= (1 + (attacker.passives.elemUp || 0));
      if (skill.hits >= 2) raw *= (1 + (attacker.passives.multiUp || 0));
      if (target.broken > 0) raw *= (1 + (attacker.passives.breakDmg || 0));
    }

    if (target.broken > 0) raw *= 1.50;
    if (target.passives && target.passives.dmgCut) raw *= (1 - Math.min(0.45, target.passives.dmgCut));

    // World Boss rule modifier (only on damage dealt TO the World Boss)
    if (target.side === 'enemy' && wbRule) {
      if (wbRule === 'physical') raw *= isMagic ? 0.65 : 1.35;
      else if (wbRule === 'magical') raw *= isMagic ? 1.35 : 0.65;
      else if (wbRule === 'aoe') {
        const isWide = skill.target === 'area2' || skill.target === 'area3' || skill.target === 'all' || skill.target === 'all_ally_and_enemy';
        raw *= isWide ? 1.40 : 0.75;
      }
    }

    const critRate = (attacker.passives && attacker.passives.critUp) || 0.10;
    const isCrit = Math.random() < critRate;
    if (isCrit) raw *= 1.45;

    const variance = 0.94 + Math.random() * 0.12;
    const total = Math.max(12, Math.round(raw * variance));
    return { total: total, isCrit: isCrit, elMult: elMult };
  }

  function computeHeal(caster, target, skill) {
    const ratio = skill.heal || 0.25;
    let amt = target.maxHp * ratio + caster.mag * 0.75;
    if (caster.passives && caster.passives.healUp) amt *= (1 + caster.passives.healUp);
    return Math.max(40, Math.round(amt));
  }

  G.Calc = {
    getActiveSynergies,
    getGearStats,
    getActiveGearSets,
    computeCharStats,
    computePartyPower,
    computeDamage,
    computeHeal
  };
})(window.G = window.G || {});
