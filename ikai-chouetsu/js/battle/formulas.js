/* 異界超越 — Level-less RPG Combat Math & Stat Aggregation (division defense, narrow SPD, fixed quality traits) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var C = IKAI.CONST;

  function addMods(dst, src) {
    if (!src) return;
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], v = src[k];
      if (k === 'elDmg' && v && typeof v === 'object') {
        var ek = Object.keys(v);
        for (var j = 0; j < ek.length; j++) dst.elDmg[ek[j]] = (dst.elDmg[ek[j]] || 0) + v[ek[j]];
      } else if (typeof v === 'number') {
        dst[k] = (dst[k] || 0) + v;
      } else if (typeof v === 'boolean' && v) {
        dst[k] = true;
      }
    }
  }

  function calcEquipStats(inst) {
    var def = IKAI.DATA_EQUIP.MAP[inst.id];
    if (!def) return { flat: {}, pct: {} };
    var q = C.QUALITIES[inst.quality] || C.QUALITIES[0];
    var sm = C.STAR_MULT[inst.stars] || 1;
    var factor = q.mult * sm;
    var flat = { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0, crit: 0, brk: 0, hit: 0 };
    var b = def.base;
    if (b.hp)   flat.hp   = Math.round(b.hp * factor);
    if (b.atk)  flat.atk  = Math.round(b.atk * factor);
    if (b.mag)  flat.mag  = Math.round(b.mag * factor);
    if (b.def)  flat.def  = Math.round(b.def * factor);
    if (b.mdef) flat.mdef = Math.round(b.mdef * factor);
    // SPD scales conservatively so speed stays inside healthy narrow band!
    if (b.spd)  flat.spd  = Math.round(b.spd * (0.9 + (inst.stars - 1) * 0.08));
    if (b.crit) flat.crit = +(b.crit * (0.9 + (inst.stars - 1) * 0.06)).toFixed(3);
    if (b.brk)  flat.brk  = b.brk;

    var pct = {};
    if (q.bonus) {
      if (q.bonus.spd) flat.spd += q.bonus.spd;
      if (q.bonus.crit) flat.crit += q.bonus.crit;
      if (q.bonus.brk) flat.brk += q.bonus.brk;
      if (q.bonus.hit) pct.statusHit = (pct.statusHit || 0) + q.bonus.hit;
      ['hpPct', 'atkPct', 'magPct', 'defPct', 'mdefPct'].forEach(function (pk) {
        if (q.bonus[pk]) pct[pk] = q.bonus[pk];
      });
    }
    return { flat: flat, pct: pct };
  }

  function calcHeroStats(st, heroId, slotIdx, activeSynergies, override) {
    var def = IKAI.DATA_HEROES.MAP[heroId];
    var own = override || (st && st.heroes && st.heroes[heroId]);
    var stars = own ? own.stars : def.initStars;
    var sm = C.STAR_MULT[stars] || 1;

    var hp   = def.base.hp * sm;
    var atk  = def.base.atk * sm;
    var mag  = def.base.mag * sm;
    var defV = def.base.def * sm;
    var mdef = def.base.mdef * sm;
    // Narrow SPD scaling by star (+2 per star max) prevents turn-steal lockouts
    var spd  = def.base.spd + (stars - 1) * 2;
    var crit = def.base.crit;
    var brk  = def.base.brk;

    var mods = {
      hpPct: 0, atkPct: 0, magPct: 0, defPct: 0, mdefPct: 0,
      spd: 0, crit: 0, critDmg: 0.50, brk: 0,
      statusHit: 0, statusRes: 0, healPct: 0, dmgPct: 0,
      takenReduce: 0, pen: 0, startShieldPct: 0, startAvCut: 0,
      vsBreakBonus: 0, vsDebuffedBonus: 0, selfRegenPct: 0,
      s3MultAdd: 0, s2CtRed: 0, s2BrkAdd: 0, healAddRegen: false,
      elDmg: Object.create(null)
    };

    // Equipment + Set counts (supports both bag UID strings AND inline opponent gear objects!)
    var setCounts = Object.create(null);
    var activeSets = [];
    if (own && own.equip) {
      var slots = ['weapon', 'armor', 'acc1', 'acc2'];
      for (var i = 0; i < 4; i++) {
        var entry = own.equip[slots[i]];
        if (!entry) continue;
        var inst = (typeof entry === 'object') ? entry : (st && st.bag ? findBag(st.bag, entry) : null);
        if (!inst) continue;
        var eDef = IKAI.DATA_EQUIP.MAP[inst.id];
        if (!eDef) continue;
        var es = calcEquipStats(inst);
        hp   += es.flat.hp;
        atk  += es.flat.atk;
        mag  += es.flat.mag;
        defV += es.flat.def;
        mdef += es.flat.mdef;
        spd  += es.flat.spd;
        crit += es.flat.crit;
        brk  += es.flat.brk;
        addMods(mods, es.pct);
        setCounts[eDef.setId] = (setCounts[eDef.setId] || 0) + 1;
      }
      var sks = Object.keys(setCounts);
      for (var s = 0; s < sks.length; s++) {
        var sid = sks[s], cnt = setCounts[sid];
        var sDef = IKAI.DATA_EQUIP.SET_MAP[sid];
        if (!sDef) continue;
        if (cnt >= 2) { addMods(mods, sDef.s2.stat); activeSets.push({ name: sDef.name, pieces: cnt >= 4 ? 4 : 2, desc: cnt >= 4 ? (sDef.s2.desc + ' / ' + sDef.s4.desc) : sDef.s2.desc }); }
        if (cnt >= 4) { addMods(mods, sDef.s4.stat); }
      }
    }

    // ☆7 Ability Tree nodes
    if (own && stars >= 7 && Array.isArray(own.tree) && def.trees) {
      for (var b = 0; b < def.trees.length; b++) {
        var nodes = def.trees[b].nodes;
        for (var n = 0; n < nodes.length; n++) {
          if (own.tree.indexOf(nodes[n].id) >= 0) {
            if (nodes[n].stat) addMods(mods, nodes[n].stat);
            if (nodes[n].mod) addMods(mods, nodes[n].mod);
          }
        }
      }
    }

    // Inherent class aggro weight (formations removed so sprites never overlap)
    var clsDef = C.CLASS_MAP[def.cls];
    var hate = clsDef && clsDef.hate ? clsDef.hate : 25;
    var rowPos = (def.cls === 'knight' || def.cls === 'warrior' || def.cls === 'mechanic') ? 'front' : 'back';

    // Active Party Synergies
    if (activeSynergies) {
      for (var y = 0; y < activeSynergies.length; y++) addMods(mods, activeSynergies[y].stat);
    }

    // Inherent ability flat stats
    var ab = def.ability && def.ability.eff;
    if (ab) {
      if (ab.pen) mods.pen += ab.pen;
      if (ab.crit) mods.crit += ab.crit;
      if (ab.critDmg) mods.critDmg += ab.critDmg;
      if (ab.spdPct) mods.spd += Math.round(def.base.spd * ab.spdPct);
      if (ab.statusHit) mods.statusHit += ab.statusHit;
      if (ab.startAvCut) mods.startAvCut += ab.startAvCut;
      if (ab.vsBreakBonus) mods.vsBreakBonus += ab.vsBreakBonus;
      if (ab.brkBonusFlat) mods.brk += ab.brkBonusFlat;
      if (ab.debuffDmgBonus) mods.vsDebuffedBonus += ab.debuffDmgBonus;
    }

    var finalHp   = Math.max(100, Math.round(hp * (1 + mods.hpPct)));
    var finalAtk  = Math.max(20, Math.round(atk * (1 + mods.atkPct)));
    var finalMag  = Math.max(20, Math.round(mag * (1 + mods.magPct)));
    var finalDef  = Math.max(15, Math.round(defV * (1 + mods.defPct)));
    var finalMdef = Math.max(15, Math.round(mdef * (1 + mods.mdefPct)));
    var finalSpd  = Math.max(70, Math.min(185, Math.round(spd + mods.spd)));
    var finalCrit = Math.max(0.02, Math.min(0.85, crit + mods.crit));

    return {
      hp: finalHp, atk: finalAtk, mag: finalMag, def: finalDef, mdef: finalMdef,
      spd: finalSpd, crit: finalCrit, critDmg: 1 + mods.critDmg,
      brk: brk + mods.brk, hate: hate, pos: rowPos,
      stars: stars, mods: mods, activeSets: activeSets,
      res: def.res || {}
    };
  }

  function findBag(bag, uid) {
    for (var i = 0; i < bag.length; i++) if (bag[i].uid === uid) return bag[i];
    return null;
  }

  function calcUnitPower(stat) {
    return Math.round(
      stat.hp * 0.28 +
      Math.max(stat.atk, stat.mag) * 2.4 +
      Math.min(stat.atk, stat.mag) * 0.4 +
      (stat.def + stat.mdef) * 1.15 +
      stat.spd * 2.6 +
      stat.crit * 500 +
      stat.brk * 35
    );
  }

  function calcTeamPower(st, heroIds) {
    var ids = (heroIds || []).filter(function (id) { return Boolean(id && IKAI.DATA_HEROES.MAP[id]); });
    if (!ids.length) return 0;
    var defs = ids.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    var total = 0;
    for (var i = 0; i < ids.length; i++) {
      total += calcUnitPower(calcHeroStats(st, ids[i], i, syns));
    }
    return total;
  }

  function calcPartyPower(st) {
    return calcTeamPower(st, st ? st.party : []);
  }

  function calcAssaultTotalPower(st) {
    if (!st || !Array.isArray(st.assaultTeam)) return 0;
    return calcTeamPower(st, st.assaultTeam);
  }

  function calcRawArenaPower(members) {
    var defs = members.map(function (m) { return IKAI.DATA_HEROES.MAP[m.id]; }).filter(Boolean);
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    var total = 0;
    for (var i = 0; i < members.length; i++) {
      var stObj = calcHeroStats(null, members[i].id, i, syns, { stars: members[i].stars, equip: members[i].equip || {}, tree: members[i].tree || [] });
      total += calcUnitPower(stObj);
    }
    return total;
  }

  // Recommended combat power for any stage (calibrated against auto-battle simulator win curves!)
  function calcStageRecPower(stage) {
    if (!stage) return 0;
    if (stage.mode === 'arena' && stage.arenaMatch) return stage.arenaMatch.power;
    if (stage.mode === 'assault') return 26000; // 3-team (4x3) total benchmark
    var waves = stage.waves || [];
    var peak = 0;
    for (var w = 0; w < waves.length; w++) {
      var wv = waves[w];
      var wSum = 0;
      for (var k = 0; k < wv.foes.length; k++) {
        var fid = wv.foes[k];
        var fDef = wv.isBossWave ? IKAI.DATA_BOSSES.MAP[fid] : IKAI.DATA_ENEMIES.MAP[fid];
        if (!fDef) continue;
        var fs = calcFoeStats(fDef, stage.stars, stage.scaleMult, stage.mode, stage.assaultId);
        // Bosses have deep HP pools; weight offensive/defensive power + dampened HP so rec aligns with real clear power
        var hpTerm = fDef.isBoss ? (Math.pow(fs.hp, 0.72) * 3.1) : (fs.hp * 0.115);
        var atkTerm = Math.max(fs.atk, fs.mag) * (fDef.isBoss ? 3.8 : 2.3);
        var defTerm = (fs.def + fs.mdef) * (fDef.isBoss ? 1.8 : 1.0);
        wSum += hpTerm + atkTerm + defTerm + fs.spd * 2.2;
      }
      if (wv.isBossWave) {
        wSum *= (stage.mode === 'raid' ? 1.24 : (stage.mode === 'tower' && stage.isMajorBoss ? 1.22 : 1.12));
      }
      if (wSum > peak) peak = wSum;
    }
    var waveFactor = 1 + Math.max(0, waves.length - 1) * 0.04;
    // Calibrated against live 375x812 playtest & auto-battle simulator (1-1 ~3.5k, ev_school BOSS ~9.6k, 6-5 ~23.5k, Raid III ~31k)
    var scaled = Math.pow(Math.max(100, peak * waveFactor), 0.65) * 24.5;
    var rec = Math.round(scaled / 100) * 100;
    return Math.max(3000, rec);
  }

  function powerCompareMeta(myPow, recPow) {
    if (!recPow || recPow <= 0) return { label: '適正', cls: 'txt-gold' };
    var r = myPow / recPow;
    if (r >= 1.25) return { label: '余裕', cls: 'txt-ok' };
    if (r >= 0.92) return { label: '適正', cls: 'txt-gold' };
    if (r >= 0.72) return { label: '激戦', cls: 'txt-warn' };
    return { label: '危険', cls: 'txt-bad' };
  }

  function calcFoeStats(def, stageStars, scaleMult, mode, assaultId) {
    var sm = C.STAR_MULT[Math.max(1, Math.min(7, stageStars || 1))] || 1;
    var sc = scaleMult || 1;
    var m = mode || def.cat || 'normal';
    var isAssault = (m === 'assault' && def.isBoss);
    var isRaid = (m === 'raid' && def.isBoss);
    var isTowerBoss = (m === 'tower' && def.isBoss);
    // Normalize curated 5 raid-tier bosses when deployed in normal / event / tower / assault modes!
    var baseHp = def.base.hp;
    var baseAtk = def.base.atk;
    var baseMag = def.base.mag;
    var baseDef = def.base.def;
    var baseMdef = def.base.mdef;
    var shield = def.base.shield || (def.isBoss ? 12 : 4);
    if (def.isBoss && def.cat === 'raid') {
      if (isAssault) {
        baseAtk = Math.round(baseAtk * 0.72);
        baseMag = Math.round(baseMag * 0.72);
        baseDef = assaultId === 'as_mag' ? 148 : 82;
        baseMdef = assaultId === 'as_phys' ? 148 : 82;
        shield = 14;
      } else if (isTowerBoss) {
        baseHp = Math.round(baseHp * 0.46);
        shield = 14;
      } else if (!isRaid) {
        baseHp = Math.round(baseHp * 0.30);
        baseAtk = Math.round(baseAtk * 0.86);
        baseMag = Math.round(baseMag * 0.86);
        baseDef = Math.round(baseDef * 0.88);
        baseMdef = Math.round(baseMdef * 0.88);
        shield = Math.min(13, Math.max(10, Math.round(shield * 0.64)));
      }
    }
    // Smooth curve from brisk starter 1-1 (~0.75) up to thrilling ☆7 endgame bosses
    var eff = sm * Math.pow(sc, 1.18) * (def.isBoss ? 1.12 : 0.78);
    var hpMul = isRaid ? 1.75 : (isTowerBoss ? 1.45 : (def.isBoss ? 1.15 : 1.00));
    var atkMul = isAssault ? 1.42 : (isRaid ? 0.92 : (isTowerBoss ? 0.86 : (def.isBoss ? 0.98 : 0.78)));
    var defMul = isAssault ? 1.32 : (isRaid ? 1.00 : (def.isBoss ? 0.92 : 0.75));
    return {
      hp: isAssault ? 9999999 : Math.max(180, Math.round(baseHp * eff * hpMul)),
      atk: Math.max(24, Math.round(baseAtk * eff * atkMul)),
      mag: Math.max(24, Math.round(baseMag * eff * atkMul)),
      def: Math.max(16, Math.round(baseDef * (isAssault ? 1.45 : eff * defMul))),
      mdef: Math.max(16, Math.round(baseMdef * (isAssault ? 1.45 : eff * defMul))),
      spd: Math.max(78, Math.min(168, Math.round(def.base.spd + (stageStars - 1) * 2.5))),
      crit: def.base.crit || 0.09,
      critDmg: def.isBoss ? 1.48 : 1.38,
      shield: shield,
      res: def.res || {}
    };
  }

  function getEffSpd(u) {
    var mul = 1.0;
    if (u.hasStatus('spdUp')) mul += 0.22;
    if (u.hasStatus('bind'))  mul -= 0.28;
    if (u.hasStatus('frost')) mul -= 0.14;
    mul = Math.max(0.55, Math.min(1.60, mul)); // Hard SPD band clamp (-45% .. +60%)
    return Math.max(45, u.spd * mul);
  }

  function baseAV(spd) {
    return 10000 / Math.max(45, spd);
  }

  // Scale-invariant division defense formula (fair for multi-hit & single-hit alike!)
  function computeDamage(attacker, target, skill, opts) {
    var isMag = skill.dmgType === 'mag';
    var atkStat = isMag ? attacker.mag : attacker.atk;
    if (isMag && attacker.hasStatus('magUp')) atkStat *= 1.25;
    if (!isMag && attacker.hasStatus('atkUp')) atkStat *= 1.25;
    if (attacker.rampStacks > 0 && isMag && attacker.abEff && attacker.abEff.rampMagPct) {
      atkStat *= (1 + attacker.rampStacks * attacker.abEff.rampMagPct);
    }
    if (skill.defScale) atkStat += attacker.def * skill.defScale;
    if (attacker.assaultEsc) atkStat *= attacker.assaultEsc;

    var defStat = isMag ? target.mdef : target.def;
    if (opts && opts.hasKaitoAura) defStat *= 1.10;
    if (target.hasStatus('defUp')) defStat *= 1.28;
    if (isMag && target.hasStatus('mbreak')) defStat *= 0.72;
    if (!isMag && target.hasStatus('dbreak')) defStat *= 0.72;

    var pen = ((attacker.mods && attacker.mods.pen) || 0) + (skill.pen || 0);
    if (skill.scope === 'single' && attacker.abEff && attacker.abEff.singlePen) pen += attacker.abEff.singlePen;
    if (isMag && attacker.abEff && attacker.abEff.magPen) pen += attacker.abEff.magPen;
    pen = Math.min(0.65, Math.max(0, pen));
    defStat = Math.max(1, defStat * (1 - pen));

    var mult = (skill.mult || 1) + (opts && opts.isS3 && attacker.mods ? (attacker.mods.s3MultAdd || 0) : 0);
    var perHitMult = mult / Math.max(1, skill.hits || 1);
    var denom = Math.max(1, atkStat + defStat * 0.85);
    var baseDmg = atkStat * perHitMult * (atkStat / denom);

    // Element advantage + target resistance (clamped [-0.50, 0.75])
    var elM = C.elemMult(attacker.el, target.el);
    var rawRes = (target.res && target.res[attacker.el]) || 0;
    var resClamped = Math.max(-0.50, Math.min(0.75, rawRes));
    var dmg = baseDmg * elM * (1 - resClamped);

    // Contextual bonuses
    var bonus = 1 + (attacker.mods ? (attacker.mods.dmgPct || 0) : 0);
    if (attacker.mods && attacker.mods.elDmg && attacker.mods.elDmg[attacker.el]) bonus += attacker.mods.elDmg[attacker.el];
    if (attacker.abEff) {
      var ae = attacker.abEff;
      if (ae.bonusVs && target.hasStatus(ae.bonusVs)) bonus += ae.dmgBonus || 0;
      else if (ae.bonusVs2 && target.hasStatus(ae.bonusVs2)) bonus += ae.dmgBonus || 0;
      if (ae.burnDmgBonus && target.hasStatus('burn')) bonus += ae.burnDmgBonus;
      if (ae.perDebuffDmg) bonus += Math.min(0.35, target.countNegative() * ae.perDebuffDmg);
      if (ae.vsBuffedBonus && target.countPositive() > 0) bonus += ae.vsBuffedBonus;
    }
    if (attacker.mods && attacker.mods.vsDebuffedBonus && target.countNegative() > 0) bonus += attacker.mods.vsDebuffedBonus;
    if (skill.vsStatusBonus && target.hasStatus(skill.vsStatusBonus.id)) bonus *= skill.vsStatusBonus.mult;

    // BREAK (+50% dmg!) & debuffs
    if (target.broken) bonus *= (1.50 + (attacker.mods ? (attacker.mods.vsBreakBonus || 0) : 0));
    if (target.hasStatus('vuln')) bonus *= 1.22;
    if (!isMag && target.hasStatus('freeze')) bonus *= 1.15;
    if (attacker.hasStatus('weaken')) bonus *= 0.80;

    // Defensive reduction
    var taken = 1 - Math.min(0.45, target.mods ? (target.mods.takenReduce || 0) : 0);
    if (!isMag && target.abEff && target.abEff.physReduce) taken *= (1 - target.abEff.physReduce);
    if (target.hasStatus('regen') && opts && opts.hasYunoAura) taken *= 0.94;

    // Blind glance check
    var glanced = attacker.hasStatus('blind') && Math.random() < 0.35;
    if (glanced) dmg *= 0.55;

    // Crit check
    var critRate = attacker.crit + (attacker.hasStatus('critUp') ? 0.18 : 0) + (opts && opts.hasLuminaAura ? 0.08 : 0);
    if ((skill.hits || 1) >= 2 && attacker.abEff && attacker.abEff.multiCrit) critRate += attacker.abEff.multiCrit;
    var critDmg = attacker.critDmg + (attacker.hasStatus('critUp') ? 0.20 : 0);
    if (attacker.abEff && attacker.abEff.burnCritBoost && target.hasStatus('burn')) {
      critRate += attacker.abEff.burnCritBoost;
      critDmg += attacker.abEff.burnCritBoost;
    }
    var isCrit = !glanced && Math.random() < Math.min(0.92, critRate);
    if (isCrit) dmg *= critDmg;

    var rand = 0.96 + Math.random() * 0.08;
    var rawOut = dmg * bonus * taken * rand;
    var out = Number.isFinite(rawOut) ? Math.max(1, Math.round(rawOut)) : 1;
    return { dmg: out, isCrit: isCrit, elM: elM, glanced: glanced };
  }

  IKAI.FORMULAS = Object.freeze({
    calcEquipStats: calcEquipStats,
    calcHeroStats: calcHeroStats,
    calcUnitPower: calcUnitPower,
    calcTeamPower: calcTeamPower,
    calcPartyPower: calcPartyPower,
    calcAssaultTotalPower: calcAssaultTotalPower,
    calcRawArenaPower: calcRawArenaPower,
    calcStageRecPower: calcStageRecPower,
    powerCompareMeta: powerCompareMeta,
    calcFoeStats: calcFoeStats,
    getEffSpd: getEffSpd,
    baseAV: baseAV,
    computeDamage: computeDamage
  });
})(window);
