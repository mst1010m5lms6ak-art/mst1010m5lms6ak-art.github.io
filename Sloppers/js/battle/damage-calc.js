window.Sloppers.define("battle/damage-calc", function (get) {
  "use strict";

  const C = get("data/constants");
  const stFx = get("battle/status-effects");
  const rng = get("core/rng");

  function getCoreSum(unit, effectName) {
    if (!unit || !unit.cores) return 0;
    let total = 0;
    for (let i = 0; i < unit.cores.length; i++) {
      if (unit.cores[i].effect === effectName) total += unit.cores[i].val;
    }
    return total;
  }

  // 乗算型・明快ダメージ計算（物理ATK対DEF・魔法INT対RES）
  function computeAttack(attacker, defender, skill, skillIdx, skillLv, options) {
    const opts = options || {};
    const isMag = skill.dmgType === "mag";

    // 命中チェック（暗闇時は-30%）
    let hitChance = (attacker.acc || 100) - (defender.eva || 10) * 0.35;
    if (attacker.ailments.blind > 0) hitChance -= 30;
    hitChance = Math.max(35, Math.min(100, hitChance));
    if (!opts.guaranteedHit && rng.next() * 100 > hitChance) {
      return { missed: true, damage: 0, crit: false, elMult: 1, breakDmg: 0 };
    }

    const offBase = isMag ? attacker.int : attacker.atk;
    const defBase = isMag ? defender.res : defender.def;
    const offEff = offBase * stFx.getStatModifier(attacker, isMag ? "int" : "atk");
    const defPenPct = Math.min(60, getCoreSum(attacker, "defPen"));
    const defEff = defBase * stFx.getStatModifier(defender, isMag ? "res" : "def") * (1 - defPenPct / 100);

    // 乗算防御軽減：攻撃 / (攻撃 + 防御 * 0.72)
    const mitigation = offEff / (offEff + Math.max(1, defEff) * 0.72);
    const lvScale = 1 + ((skillLv || 1) - 1) * 0.08;
    let skillMult = (skill.mult || 1.0) * lvScale;

    // 極限精錬・コアによるスキル倍率補正
    let dmgMod = 1 + (attacker.refineSkillBonus || 0) / 100;
    if (skillIdx === 1) dmgMod += getCoreSum(attacker, "skill2Boost") / 100;
    if (skillIdx === 2) dmgMod += (attacker.skill3Dmg || 0) / 100;
    if (skill.target === "single") dmgMod += getCoreSum(attacker, "singleBoost") / 100;
    if (skill.target === "splash" || skill.target === "all") dmgMod += getCoreSum(attacker, "aoeBoost") / 100;

    // 属性相性
    let elMult = C.elementMultiplier(attacker.element, defender.element);
    if (elMult > 1) elMult += getCoreSum(attacker, "weakBoost") / 100;
    const elCoreKey = {
      fire: "elFireDmg", water: "elWaterDmg", wind: "elWindDmg",
      light: "elLightDmg", dark: "elDarkDmg", void: "elVoidDmg"
    }[attacker.element];
    if (elCoreKey) dmgMod += getCoreSum(attacker, elCoreKey) / 100;

    // 状態異常・HP条件・ボス特効
    if (stFx.hasAnyAilment(defender)) dmgMod += getCoreSum(attacker, "ailmentDmg") / 100;
    if (defender.isBoss) dmgMod += getCoreSum(attacker, "bossDmg") / 100;
    const hpRatio = attacker.hp / Math.max(1, attacker.maxHp);
    if (hpRatio >= 0.8) dmgMod += getCoreSum(attacker, "fullHpDmg") / 100;
    const lowHpCore = getCoreSum(attacker, "lowHpDmg");
    if (lowHpCore > 0) dmgMod += (1 - hpRatio) * (lowHpCore / 100);

    // 被ダメージ側状態補正（BREAK 1.5倍・凍結+12%・感電+18%・軽減コア）
    let takenMod = 1.0;
    if (defender.isBroken) {
      takenMod *= 1.5 + getCoreSum(attacker, "breakDmg") / 100;
    }
    if (defender.ailments.freeze > 0) takenMod *= 1.12;
    if (defender.ailments.shock > 0) takenMod *= 1.18;

    let reducePct = getCoreSum(defender, "dmgReduce");
    if (defender.tauntTurns > 0) reducePct += getCoreSum(defender, "tauntMit");
    takenMod *= Math.max(0.35, 1 - reducePct / 100);

    // 会心判定
    let critRate = (attacker.crit || 10) + (attacker.buffs.crit ? attacker.buffs.crit.pct : 0);
    const isCrit = opts.forceCrit ? true : (opts.noCrit ? false : (rng.next() * 100 < critRate));
    const critMult = isCrit ? Math.max(1.5, (attacker.cdmg || 150) / 100) : 1.0;

    const variance = opts.expectedOnly ? 1.0 : rng.rangeFloat(0.95, 1.05);
    const rawDamage = offEff * 1.45 * mitigation * skillMult * elMult * dmgMod * takenMod * critMult * variance;
    const finalDamage = Math.max(1, Math.round(rawDamage));

    // BREAK削り計算
    let breakDmg = 0;
    if (defender.hasBreak && !defender.isBroken && (skill.brk || 0) > 0) {
      const brkBase = skill.brk * (1 + ((skillLv || 1) - 1) * 0.04);
      const brkEff = 1 + (attacker.breakEff || 0) / 100;
      const elBrk = elMult > 1 ? 1.45 : (elMult < 1 ? 0.75 : 1.0);
      breakDmg = Math.max(1, Math.round(brkBase * brkEff * elBrk));
    }

    return {
      missed: false,
      damage: finalDamage,
      crit: isCrit,
      elMult: elMult,
      breakDmg: breakDmg
    };
  }

  function computeHeal(healer, target, skill, skillLv) {
    const lvScale = 1 + ((skillLv || 1) - 1) * 0.08;
    const outMod = 1 + getCoreSum(healer, "healOut") / 100;
    const inMod = 1 + getCoreSum(target, "healIn") / 100;
    const antiMod = target.ailments.antiHeal > 0 ? 0.5 : 1.0;
    const intBonus = Math.round(healer.int * 1.1 * lvScale);
    const pctPart = Math.round(target.maxHp * (skill.mult || 0.25) * lvScale);
    return Math.max(1, Math.round((pctPart + intBonus * 0.35) * outMod * inMod * antiMod));
  }

  function tryApplyAilment(attacker, defender, ailmentSpec) {
    if (!ailmentSpec) return false;
    const hitBonus = getCoreSum(attacker, "ailmentHit") / 100;
    const resPenalty = (getCoreSum(defender, "ailmentRes") + (defender.eva || 0) * 0.4) / 100;
    const chance = Math.max(0.15, Math.min(0.98, ailmentSpec.chance + hitBonus - resPenalty));
    if (rng.next() < chance) {
      return stFx.applyAilment(defender, ailmentSpec.id, ailmentSpec.turns);
    }
    return false;
  }

  return {
    getCoreSum: getCoreSum,
    computeAttack: computeAttack,
    computeHeal: computeHeal,
    tryApplyAilment: tryApplyAilment
  };
});
