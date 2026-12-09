'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  // =========================================================================
  // SHARED STAT / SET / SYNERGY CALCULATOR (Single Source of Truth!)
  // =========================================================================
  function getActiveSynergies(partyIds) {
    const partyDefs = partyIds.map((id) => G.UNITS.HERO_MAP.get(id)).filter(Boolean);
    return G.UNITS.SYNERGIES.filter((syn) => syn.check(partyDefs));
  }

  function getHeroSetCounts(save, heroId) {
    const hSave = save.heroes[heroId];
    const invMap = new Map(save.inventory.map((it) => [it.uid, it]));
    const counts = new Map();
    if (!hSave) return counts;
    for (const slot of G.CONFIG.EQUIP_SLOTS) {
      const uid = hSave.equips[slot.id];
      if (!uid) continue;
      const item = invMap.get(uid);
      if (!item) continue;
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(item.tplId);
      if (!tpl || !tpl.setId) continue;
      counts.set(tpl.setId, (counts.get(tpl.setId) || 0) + 1);
    }
    return counts;
  }

  function mergeBonus(acc, b) {
    if (!b) return;
    for (const [k, v] of Object.entries(b)) {
      if (k === 'dmgTakenMult') acc.dmgTakenMult *= v;
      else acc[k] = (acc[k] || 0) + v;
    }
  }

  function computeHeroBuild(save, heroId, partyIds) {
    const def = G.UNITS.HERO_MAP.get(heroId);
    const hSave = save.heroes[heroId];
    const invMap = new Map(save.inventory.map((it) => [it.uid, it]));
    const base = { ...hSave.stats };
    const flatEquip = { hp: 0, atk: 0, matk: 0, def: 0, mdef: 0, spd: 0 };

    for (const slot of G.CONFIG.EQUIP_SLOTS) {
      const uid = hSave.equips[slot.id];
      if (!uid) continue;
      const item = invMap.get(uid);
      if (!item) continue;
      const es = G.WORLD.getEquipStats(item.tplId, item.quality);
      for (const k of G.CONFIG.STAT_KEYS) flatEquip[k] += es[k] || 0;
    }

    const mods = {
      hpPct: 0, atkPct: 0, matkPct: 0, defPct: 0, mdefPct: 0, spdPct: 0,
      critAdd: 0, critDmgAdd: 0, elemAdvAdd: 0, breakMultAdd: 0, breakBonusAdd: 0,
      statusChanceAdd: 0, healMultAdd: 0, allElemResAdd: 0, physDmgAdd: 0, magDmgAdd: 0,
      allDmgAdd: 0, regenPct: 0, dmgTakenMult: 1.0
    };

    const setCounts = getHeroSetCounts(save, heroId);
    const activeSets = [];
    for (const [setId, cnt] of setCounts.entries()) {
      const sDef = G.WORLD.SET_MAP.get(setId);
      if (!sDef) continue;
      if (cnt >= 2) { mergeBonus(mods, sDef.bonus2); activeSets.push({ set: sDef, count: cnt, tier: cnt >= 4 ? 4 : 2 }); }
      if (cnt >= 4) { mergeBonus(mods, sDef.bonus4); }
    }

    const activeSyns = partyIds && partyIds.includes(heroId) ? getActiveSynergies(partyIds) : [];
    for (const syn of activeSyns) mergeBonus(mods, syn.bonus);

    for (const ab of (def.abilities || [])) {
      if (ab.passive) mergeBonus(mods, ab.passive);
    }

    const finalStats = {};
    for (const k of G.CONFIG.STAT_KEYS) {
      const pct = mods[`${k}Pct`] || 0;
      finalStats[k] = Math.max(1, Math.round((base[k] + flatEquip[k]) * (1 + pct)));
    }

    const elemRes = {};
    for (const el of G.CONFIG.ELEMENTS) {
      elemRes[el.id] = (def.elemRes[el.id] || 0) + mods.allElemResAdd;
    }
    const statusRes = { ...(def.statusRes || {}) };

    return {
      def,
      baseStats: base,
      equipStats: flatEquip,
      stats: finalStats,
      mods,
      elemRes,
      statusRes,
      activeSets,
      activeSyns,
      power: G.CONFIG.calcUnitPower(finalStats)
    };
  }

  function computePartyPower(save, partyIds) {
    let sum = 0;
    for (const hid of partyIds) sum += computeHeroBuild(save, hid, partyIds).power;
    return sum;
  }

  // =========================================================================
  // BATTLE UNIT CREATION
  // =========================================================================
  function makeAllyUnit(save, heroId, slotIdx, partyIds) {
    const build = computeHeroBuild(save, heroId, partyIds);
    const def = build.def;
    return {
      uid: `ally_${heroId}`,
      id: heroId,
      isAlly: true,
      isBoss: false,
      slotIdx,
      name: def.name,
      element: def.element,
      races: def.races,
      classId: def.classId,
      gender: def.gender || 'unknown',
      abilities: def.abilities || [],
      spriteKey: def.spriteKey,
      def,
      stats: { ...build.stats },
      mods: { ...build.mods },
      elemRes: { ...build.elemRes },
      statusRes: { ...build.statusRes },
      hp: build.stats.hp,
      maxHp: build.stats.hp,
      displayHp: build.stats.hp,
      ghostHp: build.stats.hp,
      barrier: 0,
      breakVal: 100,
      breakMax: 100,
      broken: false,
      breakTurnsLeft: 0,
      gauge: 120 + slotIdx * 45 + build.stats.spd * 2,
      displayGauge: 120 + slotIdx * 45 + build.stats.spd * 2,
      skillCts: def.skills.map((sk) => sk.initCt || 0),
      statuses: [], // { id, turns, casterAtk }
      buffs: [],    // { stat, value, turns }
      ccCounts: {},
      alive: true,
      // Animation / presentation state (updated by renderer)
      x: 0, y: 0, baseX: 0, baseY: 0,
      animState: 'idle', animTime: slotIdx * 0.23,
      hitstop: 0, recoilX: 0, tintColor: null, tintAlpha: 0,
      dissolve: 0, jellyScaleY: 1, jellyVel: 0,
      // Telemetry
      telemetry: { dmgDealt: 0, dmgTaken: 0, healing: 0, breakDealt: 0, actions: 0 }
    };
  }

  function makeEnemyUnit(spawnSpec, stage, slotIdx, totalInWave, waveIdx) {
    const def = G.UNITS.ENEMY_MAP.get(spawnSpec.enemyId);
    const p = spawnSpec.power;
    const w = def.statWeights;
    const isBoss = Boolean(def.isBoss);
    const areaTier = stage.areaId - 1;
    const hpScale = 1 + areaTier * 0.14;
    const hpBase = (isBoss ? (p * 18.5 + 370) : (p * 7.8 + 100)) * hpScale;
    const stats = {
      hp:   Math.round(hpBase * w.hp),
      atk:  Math.round((p * 1.05 + 8) * w.atk),
      matk: Math.round((p * 1.05 + 8) * w.matk),
      def:  Math.round((p * 0.90 + 6) * w.def),
      mdef: Math.round((p * 0.90 + 6) * w.mdef),
      spd:  Math.round((13 + Math.min(p, 260) * 0.40) * w.spd)
    };
    const breakMax = Math.round(def.breakMaxBase + areaTier * (isBoss ? 34 : 10) + stage.stageNum * (isBoss ? 4 : 1));
    const suffix = !isBoss && totalInWave > 1 ? String.fromCharCode(65 + slotIdx) : '';

    return {
      uid: `enemy_w${waveIdx}_${slotIdx}_${def.id}`,
      id: def.id,
      isAlly: false,
      isBoss,
      slotIdx,
      name: suffix ? `${def.name}${suffix}` : def.name,
      element: def.element,
      races: def.races,
      classId: def.classId,
      gender: def.gender || 'unknown',
      abilities: def.abilities || [],
      bossEnraged: false,
      spriteKey: def.spriteKey,
      def,
      stats,
      mods: {
        critAdd: 0, critDmgAdd: 0, elemAdvAdd: 0, breakMultAdd: 0, breakBonusAdd: 0,
        statusChanceAdd: 0, healMultAdd: 0, physDmgAdd: 0, magDmgAdd: 0,
        allDmgAdd: 0, regenPct: 0, dmgTakenMult: 1.0
      },
      elemRes: { ...def.elemRes },
      statusRes: { ...(def.statusRes || {}) },
      hp: stats.hp,
      maxHp: stats.hp,
      displayHp: stats.hp,
      ghostHp: stats.hp,
      barrier: 0,
      breakVal: breakMax,
      breakMax,
      displayBreak: breakMax,
      broken: false,
      breakTurnsLeft: 0,
      gauge: isBoss ? 260 : (80 + slotIdx * 55),
      displayGauge: isBoss ? 260 : (80 + slotIdx * 55),
      skillCts: def.skills.map((sk) => (sk.tier === 3 ? 2 : sk.tier === 2 ? 1 : 0)),
      statuses: [],
      buffs: [],
      ccCounts: {},
      alive: true,
      x: 0, y: 0, baseX: 0, baseY: 0, enterOffsetX: 160,
      animState: 'idle', animTime: slotIdx * 0.37,
      hitstop: 0, recoilX: 0, tintColor: null, tintAlpha: 0,
      dissolve: 0, jellyScaleY: 1, jellyVel: 0,
      telemetry: { dmgDealt: 0, dmgTaken: 0, healing: 0, breakDealt: 0, actions: 0 }
    };
  }

  // =========================================================================
  // BUFF / STATUS HELPERS
  // =========================================================================
  function getBuffMod(unit, statUpKey, statDownKey) {
    let m = 1.0;
    for (const b of unit.buffs) {
      if (b.stat === statUpKey) m += b.value;
      if (b.stat === statDownKey) m -= b.value;
    }
    if (statUpKey === 'atkUp' && hasStatus(unit, 'burn')) m -= 0.10;
    return Math.max(0.45, m);
  }

  function hasStatus(unit, id) {
    return unit.statuses.some((s) => s.id === id);
  }

  function hasBuff(unit, stat) {
    return unit.buffs.some((b) => b.stat === stat);
  }

  function addBuff(unit, stat, value, turns) {
    const ex = unit.buffs.find((b) => b.stat === stat);
    if (ex) {
      ex.value = Math.max(ex.value, value);
      ex.turns = Math.max(ex.turns, turns);
    } else {
      unit.buffs.push({ stat, value, turns });
    }
  }

  function tickBuffsAndStatuses(unit) {
    for (let i = unit.buffs.length - 1; i >= 0; i--) {
      unit.buffs[i].turns--;
      if (unit.buffs[i].turns <= 0) unit.buffs.splice(i, 1);
    }
    for (let i = unit.statuses.length - 1; i >= 0; i--) {
      unit.statuses[i].turns--;
      if (unit.statuses[i].turns <= 0) unit.statuses.splice(i, 1);
    }
  }

  function getEffSpd(unit) {
    return Math.max(4, unit.stats.spd * getBuffMod(unit, 'spdUp', 'spdDown'));
  }

  // =========================================================================
  // LOGGING & POPUP HELPERS
  // =========================================================================
  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function setActionFeed(battle, category, text, meta) {
    battle.actionFeedSeq++;
    battle.actionFeed = {
      id: battle.actionFeedSeq,
      wave: battle.waveIdx + 1,
      category,
      text,
      meta: meta || null
    };
  }

  function pushEvent(battle, ev) {
    battle.events.push(ev);
  }

  // =========================================================================
  // TURN-ORDER FORECAST (Exact non-mutating simulation for next 6 turns!)
  // =========================================================================
  function forecastTurnOrder(battle, count) {
    const alive = [...battle.allies, ...battle.enemies].filter((u) => u.alive);
    if (!alive.length) return [];
    const sim = alive.map((u) => ({
      unit: u,
      gauge: u.gauge,
      spd: getEffSpd(u)
    }));
    const out = [];
    if (battle.activeAction && battle.activeAction.actor && battle.activeAction.actor.alive) {
      out.push({ unit: battle.activeAction.actor, isNow: true });
    }
    while (out.length < count) {
      let best = null;
      let bestTime = Infinity;
      for (const s of sim) {
        const rem = Math.max(0, 1000 - s.gauge);
        const dt = rem / s.spd;
        if (dt < bestTime) { bestTime = dt; best = s; }
      }
      if (!best) break;
      for (const s of sim) s.gauge += s.spd * bestTime;
      best.gauge -= 1000;
      out.push({ unit: best.unit, isNow: false });
    }
    return out;
  }

  // =========================================================================
  // BATTLE CREATION & WAVE SPAWNING
  // =========================================================================
  function createBattle(save, stageId, options) {
    const stage = G.WORLD.STAGE_MAP.get(stageId) || G.WORLD.STAGES[0];
    const area = G.WORLD.AREA_MAP.get(stage.areaId);
    const allies = save.party.map((hid, idx) => makeAllyUnit(save, hid, idx, save.party));
    const activeSyns = getActiveSynergies(save.party);

    const battle = {
      stage,
      area,
      phase: 'travel', // 'travel' | 'combat' | 'victory' | 'defeat'
      waveIdx: 0,
      travelTimer: 1.60,
      travelDuration: 1.60,
      scrollPos: 0,
      scrollSpeed: 105,
      fadeInAlpha: options && options.seamless ? 0.42 : 0,
      elapsed: 0,
      combatElapsed: 0,
      speed: (options && options.speed) || save.settings.battleSpeed || 1,
      autoRepeat: Boolean(options && options.autoRepeat),
      stopAfterThisBattle: false,
      cutInMode: save.settings.cutInMode === 'off' ? 'off' : 'on',
      allies,
      enemies: [],
      activeAction: null,
      cutIn: null,
      actionFeed: null,
      actionFeedSeq: 0,
      events: [], // consumed by renderer every tick
      discoveredEnemies: new Set(),
      discoveredStatuses: new Set(),
      discoveredSynergies: new Set(activeSyns.map((s) => s.id)),
      result: null,
      resultRevealDelay: 0,
      repeatCountdown: 0,
      runCount: (options && options.runCount) || 1
    };

    // Start-of-battle passive abilities (Cedric self barrier, Lucian team barrier, Veil opening gauge +30%)
    for (const a of allies) {
      if (a.id === 'cedric') {
        a.barrier = Math.max(a.barrier, Math.round(a.stats.def * 1.20));
      } else if (a.id === 'lucian') {
        const bAmt = Math.round(a.stats.mdef * 0.70);
        for (const al of allies) al.barrier = Math.max(al.barrier, bAmt);
      } else if (a.id === 'veil') {
        a.gauge = Math.min(1000, a.gauge + 300);
      }
    }

    const synSummary = activeSyns.length ? `シナジー${activeSyns.length}件` : 'シナジーなし';
    setActionFeed(battle, 'sys', `${stage.name} 出撃（${synSummary}）`, { kind: 'sys', text: `${stage.name} 出撃（${synSummary}）` });
    spawnWave(battle, 0, true);
    return battle;
  }

  function spawnWave(battle, waveIdx, initial) {
    battle.waveIdx = waveIdx;
    const specs = battle.stage.waves[waveIdx] || [];
    battle.enemies = specs.map((sp, idx) => {
      const e = makeEnemyUnit(sp, battle.stage, idx, specs.length, waveIdx);
      e.enterOffsetX = 190;
      battle.discoveredEnemies.add(e.id);
      return e;
    });
    battle.phase = 'travel';
    battle.travelDuration = initial ? 1.60 : 2.40;
    battle.travelTimer = battle.travelDuration;
    battle.activeAction = null;
    battle.cutIn = null;

    // Between waves, heroes catch breath slightly and keep CT momentum
    if (!initial) {
      for (const a of battle.allies) {
        if (!a.alive) continue;
        a.gauge = Math.min(820, a.gauge * 0.55 + 220);
        const recover = Math.round(a.maxHp * 0.08);
        a.hp = Math.min(a.maxHp, a.hp + recover);
      }
    }

    // WAVE-start abilities (Shizuku: First Arrow Speed UP, Sora: Tailwind Speed UP all allies)
    for (const a of battle.allies) {
      if (!a.alive) continue;
      if (a.id === 'shizuku') {
        addBuff(a, 'spdUp', 0.15, 2);
      } else if (a.id === 'sora') {
        for (const al of battle.allies) {
          if (al.alive) addBuff(al, 'spdUp', 0.12, 2);
        }
      }
    }

    const isBossWave = battle.enemies.some((e) => e.isBoss);
    if (isBossWave) {
      setActionFeed(battle, 'break', `BOSS ${battle.enemies[0].name} 出現`, { kind: 'wave', isBoss: true, text: `BOSS「${battle.enemies[0].name}」出現` });
      G.AUDIO.playBgm('boss');
    } else {
      const countTxt = battle.enemies.length > 1 ? `敵${battle.enemies.length}体` : battle.enemies[0].name;
      setActionFeed(battle, 'sys', `WAVE${waveIdx + 1} ${countTxt}と遭遇`, { kind: 'wave', isBoss: false, text: `WAVE ${waveIdx + 1}/${battle.stage.wavesCount} ${countTxt}と遭遇` });
      G.AUDIO.playBgm('battle');
    }
  }

  // =========================================================================
  // FULL-AUTO SKILL & TARGET SELECTION AI
  // =========================================================================
  function chooseSkill(actor, battle) {
    const skills = actor.def.skills;
    const silenced = hasStatus(actor, 'silence');
    if (silenced) return { skill: skills[0], idx: 0 };

    if (!actor.isAlly) {
      // Enemy / Boss AI: prefer highest-tier ready skill
      for (let i = skills.length - 1; i >= 0; i--) {
        if ((actor.skillCts[i] || 0) <= 0) return { skill: skills[i], idx: i };
      }
      return { skill: skills[0], idx: 0 };
    }

    const livingAllies = battle.allies.filter((u) => u.alive);
    const livingEnemies = battle.enemies.filter((u) => u.alive);
    const minAllyHpRatio = Math.min(...livingAllies.map((u) => u.hp / u.maxHp));
    const anyAllyStatus = livingAllies.some((u) => u.statuses.length > 0);
    const s3Ready = skills[2] && actor.skillCts[2] <= 0;
    const s2Ready = skills[1] && actor.skillCts[1] <= 0;

    // Priests (Haruka & Serina): smart heal/cleanse priority
    if (actor.id === 'haruka') {
      if (s2Ready && (minAllyHpRatio < 0.72 || anyAllyStatus)) return { skill: skills[1], idx: 1 };
      if (s3Ready && (livingEnemies.length >= 2 || minAllyHpRatio < 0.88 || livingEnemies.some((e) => e.isBoss))) {
        return { skill: skills[2], idx: 2 };
      }
      return { skill: skills[0], idx: 0 };
    }
    if (actor.id === 'serina') {
      if (s3Ready && (minAllyHpRatio < 0.76 || anyAllyStatus || livingEnemies.some((e) => e.isBoss))) {
        return { skill: skills[2], idx: 2 };
      }
      if (s2Ready && (minAllyHpRatio < 0.84 || anyAllyStatus)) return { skill: skills[1], idx: 1 };
      return { skill: skills[0], idx: 0 };
    }

    // Taunt Knights (Cedric, Baldo, Varga): keep barrier & taunt active before offensive burst
    if (actor.id === 'cedric' || actor.id === 'baldo' || actor.id === 'varga') {
      const needsGuard = !hasBuff(actor, 'taunt') && (minAllyHpRatio < 0.88 || livingEnemies.some((e) => e.isBoss) || battle.combatElapsed < 4);
      if (s2Ready && needsGuard) return { skill: skills[1], idx: 1 };
      if (s3Ready) return { skill: skills[2], idx: 2 };
      if (s2Ready && minAllyHpRatio < 0.80) return { skill: skills[1], idx: 1 };
      return { skill: skills[0], idx: 0 };
    }
    if (actor.id === 'lucian') {
      const noBarrier = livingAllies.filter((u) => u.barrier <= 0).length >= 2;
      if (s2Ready && noBarrier && (minAllyHpRatio < 0.86 || livingEnemies.some((e) => e.isBoss))) {
        return { skill: skills[1], idx: 1 };
      }
    }

    // General smart DPS/Breaker: S3 -> S2 -> S1
    if (s3Ready) return { skill: skills[2], idx: 2 };
    if (s2Ready) return { skill: skills[1], idx: 1 };
    return { skill: skills[0], idx: 0 };
  }

  function chooseTargets(actor, skill, battle) {
    if (skill.scope === 'self') return [actor];
    if (skill.scope === 'allyAll') return battle.allies.filter((u) => u.alive);
    const foes = (actor.isAlly ? battle.enemies : battle.allies).filter((u) => u.alive);
    if (!foes.length) return [];

    if (skill.scope === 'all') return foes;

    // Respect taunt when enemy attacks heroes
    let primary = null;
    if (!actor.isAlly) {
      const taunter = foes.find((u) => hasBuff(u, 'taunt'));
      if (taunter) primary = taunter;
    }

    if (!primary) {
      // Score foes: prioritize broken enemies for burst or highest element advantage / boss / low HP finish
      const scored = foes.map((f) => {
        let sc = 0;
        if (f.isBoss) sc += 30;
        if (f.broken) sc += 25;
        if (actor.isAlly) {
          const em = G.CONFIG.getElementMultiplier(actor.element, f.element);
          if (em > 1) sc += 18;
          if (em < 1) sc -= 10;
        }
        sc += (1 - f.hp / f.maxHp) * 14;
        return { f, sc };
      }).sort((a, b) => b.sc - a.sc);
      primary = scored[0].f;
    }

    if (skill.scope === 'single' || skill.maxTargets <= 1) return [primary];
    const rest = foes.filter((f) => f !== primary);
    return [primary, ...rest.slice(0, skill.maxTargets - 1)];
  }

  // =========================================================================
  // DAMAGE, BREAK, CC & SUPPORT EFFECT EXECUTION
  // =========================================================================
  function resolveHit(battle, actor, skill, target, hitIdx, isLastHit) {
    if (!target.alive) return;

    // Blind accuracy check (30% miss)
    if (hasStatus(actor, 'blind') && Math.random() < 0.30) {
      pushEvent(battle, { type: 'popup', unit: target, text: 'MISS', color: '#c4b8a8', size: 'sm' });
      if (isLastHit) {
        setActionFeed(battle, actor.isAlly ? 'ally' : 'enemy', `${actor.name} ${skill.name} → ${target.name} 回避`, {
          kind: 'miss', elem: actor.element, actor: actor.name, skill: skill.name, targetLabel: target.name
        });
      }
      return;
    }

    const isMag = skill.dmgType === 'mag';
    let atkRaw = isMag
      ? actor.stats.matk * getBuffMod(actor, 'matkUp', 'atkDown')
      : actor.stats.atk * getBuffMod(actor, 'atkUp', 'atkDown');
    let defRaw = isMag
      ? target.stats.mdef * getBuffMod(target, 'mdefUp', 'mdefDown')
      : target.stats.def * getBuffMod(target, 'defUp', 'defDown');

    // Team Aura Abilities: Cedric taunt (+12% ally phys DEF) & Baldo taunt (+10% ally phys ATK)
    const cedricTaunting = battle.allies.some((u) => u.alive && u.id === 'cedric' && u.buffs.some((b) => b.stat === 'taunt'));
    if (!isMag && target.isAlly && cedricTaunting) {
      defRaw *= 1.12;
    }
    const baldoTaunting = battle.allies.some((u) => u.alive && u.id === 'baldo' && u.buffs.some((b) => b.stat === 'taunt'));
    if (!isMag && actor.isAlly && baldoTaunting) {
      atkRaw *= 1.10;
    }

    const critRate = 0.10 + (actor.mods.critAdd || 0);
    const isCrit = Math.random() < critRate;
    const critMult = isCrit ? (1.45 + (actor.mods.critDmgAdd || 0)) : 1.0;

    let defIgnore = skill.defIgnore || 0;
    if (actor.id === 'borg' && skill.scope === 'single') defIgnore += 0.12;
    if (actor.id === 'veil' && isCrit) defIgnore += 0.18;
    const effDef = Math.max(0, defRaw * Math.max(0, 1 - defIgnore));
    const K = 22 + battle.stage.questBase * 0.78;
    const defMit = K / (effDef + K);

    let elemMult = G.CONFIG.getElementMultiplier(actor.element, target.element);
    if (elemMult > 1.0) elemMult += (actor.mods.elemAdvAdd || 0);
    const res = target.elemRes[actor.element] || 0;
    const resMult = res >= 0 ? (1 / (1 + res * 0.008)) : (1 + (-res) * 0.006);

    let dmgBonus = 1.0 + (actor.mods.allDmgAdd || 0) + (isMag ? (actor.mods.magDmgAdd || 0) : (actor.mods.physDmgAdd || 0));
    if (target.broken) dmgBonus *= (G.CONFIG.BREAK_DMG_BONUS + (actor.mods.breakBonusAdd || 0));
    if (hasStatus(target, 'freeze') && (!isMag || actor.element === 'fire')) dmgBonus *= 1.20;
    if (hasStatus(target, 'bleed')) dmgBonus *= 1.20;

    // Offensive conditional Hero Abilities
    if (actor.id === 'shizuku' && target.statuses.length > 0) dmgBonus *= 1.18;
    if (actor.id === 'aria' && skill.scope === 'single') dmgBonus *= 1.15;
    if (actor.id === 'claris' && skill.scope === 'all') dmgBonus *= 1.14;
    if (actor.id === 'claris' && (hasStatus(target, 'poison') || hasStatus(target, 'silence'))) dmgBonus *= 1.16;
    if (actor.id === 'kagura' && hasStatus(target, 'burn')) dmgBonus *= 1.22;
    if (actor.id === 'minato' && target.buffs.some((b) => b.stat.endsWith('Down'))) dmgBonus *= 1.18;
    if (actor.id === 'lucian' && target.broken) dmgBonus *= 1.25;
    if (actor.id === 'crow' && !isMag && actor.hp <= actor.maxHp * 0.60) dmgBonus *= 1.24;
    if (actor.id === 'baldo' && hasBuff(actor, 'taunt')) dmgBonus *= 1.20;
    if (actor.id === 'felis') {
      const aSpd = actor.stats.spd * getBuffMod(actor, 'spdUp', 'spdDown');
      const tSpd = target.stats.spd * getBuffMod(target, 'spdUp', 'spdDown');
      if (aSpd > tSpd) dmgBonus *= 1.20;
    }
    if (actor.id === 'nox' && target.hp <= target.maxHp * 0.50) dmgBonus *= 1.24;

    // Defensive conditional Hero Abilities (Cedric: <=50% HP -18% dmg taken)
    let dmgTakenMult = target.mods.dmgTakenMult;
    if (target.id === 'cedric' && target.hp <= target.maxHp * 0.5) dmgTakenMult *= 0.82;

    const variance = 0.95 + Math.random() * 0.10;
    let dmg = Math.max(1, Math.round(atkRaw * skill.mult * 2.15 * defMit * elemMult * resMult * critMult * dmgBonus * dmgTakenMult * variance));

    // Absorb with barrier first
    let absorbed = 0;
    if (target.barrier > 0) {
      absorbed = Math.min(target.barrier, dmg);
      target.barrier -= absorbed;
      dmg -= absorbed;
    }

    target.hp = Math.max(0, target.hp - dmg);
    actor.telemetry.dmgDealt += (dmg + absorbed);
    target.telemetry.dmgTaken += dmg;

    // Post-hit Hero Ability triggers: Kagura crit gauge, Lilith status lifesteal, Varga hit counter-boost
    if (actor.id === 'kagura' && isCrit && isLastHit && actor.alive) {
      actor.gauge = Math.min(1000, actor.gauge + 120);
      pushEvent(battle, { type: 'popup', unit: actor, text: '加速+12%', color: '#ffb652', size: 'sm', offsetY: -16 });
    }
    if (actor.id === 'lilith' && target.statuses.length > 0 && dmg > 0 && actor.alive) {
      const drain = Math.max(1, Math.round(dmg * 0.12));
      actor.hp = Math.min(actor.maxHp, actor.hp + drain);
      actor.telemetry.healing += drain;
      if (isLastHit) pushEvent(battle, { type: 'popup', unit: actor, text: `+${drain}`, color: '#d499ff', size: 'sm', offsetY: -12 });
    }
    if (target.id === 'varga' && target.alive && isLastHit && (dmg + absorbed) > 0) {
      addBuff(target, 'atkUp', 0.15, 2);
      target.gauge = Math.min(1000, target.gauge + 100);
      pushEvent(battle, { type: 'popup', unit: target, text: '反響+10%', color: '#f2c46b', size: 'sm', offsetY: -16 });
    }

    // Trigger expressive non-hit-sprite visual feedback
    target.hitstop = isCrit ? 0.055 : 0.038;
    target.recoilX = target.isAlly ? -10 : 10;
    target.tintColor = elemMult > 1 ? '#ffe49e' : '#ffffff';
    target.tintAlpha = 0.72;
    if (!target.isAlly) {
      target.jellyVel = -11; // squishy jelly compression impulse!
    }

    G.AUDIO.playSe(isCrit ? 'hitCrit' : (isMag ? 'hitMag' : 'hitPhys'));

    // Concise classic RPG damage popups (natural position, clean visual hierarchy!)
    const hitOffY = -(hitIdx % 3) * 11;
    if (absorbed > 0 && dmg === 0) {
      pushEvent(battle, { type: 'popup', unit: target, text: 'GUARD', color: '#82d4ff', size: 'sm', offsetY: hitOffY });
    } else if (isCrit) {
      pushEvent(battle, { type: 'popup', unit: target, text: `${dmg}!`, color: '#ffe470', size: 'xl', offsetY: hitOffY });
      if (hitIdx === 0) {
        pushEvent(battle, { type: 'popup', unit: target, text: 'CRIT', color: '#fff2b0', size: 'xs', offsetY: hitOffY - 17, noJitter: true });
      }
    } else if (elemMult > 1.05) {
      pushEvent(battle, { type: 'popup', unit: target, text: String(dmg), color: '#ffaa52', size: 'lg', offsetY: hitOffY });
      if (hitIdx === 0) {
        pushEvent(battle, { type: 'popup', unit: target, text: 'WEAK', color: '#ffd596', size: 'xs', offsetY: hitOffY - 15, noJitter: true });
      }
    } else if (elemMult < 0.95) {
      pushEvent(battle, { type: 'popup', unit: target, text: String(dmg), color: '#b4c2d4', size: 'sm', offsetY: hitOffY });
    } else {
      pushEvent(battle, { type: 'popup', unit: target, text: String(dmg), color: target.isAlly ? '#f5786e' : '#fff5e0', size: 'md', offsetY: hitOffY });
    }

    // BREAK Gauge Damage (heroes break enemies!)
    let brokeNow = false;
    if (actor.isAlly && !target.isAlly && target.alive && !target.broken && skill.breakPower > 0) {
      let brkPerHit = (skill.breakPower / Math.max(1, skill.hits)) * (1 + (actor.mods.breakMultAdd || 0)) * (elemMult > 1 ? 1.25 : 1.0);
      if (actor.id === 'ren' && (skill.hits || 1) >= 2) brkPerHit *= 1.18;
      if (actor.id === 'borg' && skill.scope === 'single') brkPerHit *= 1.25;
      brokeNow = applyBreakDamage(battle, actor, target, brkPerHit);
    }

    // Status & Debuff procs on final hit (or normalized per hit, rolled cleanly on final hit for crisp logs)
    const notes = [];
    const iconIds = [];
    if (brokeNow) {
      notes.push('BREAK!');
      iconIds.push(G.CONFIG.BUFF_ICON_MAP.breakState);
    }

    if (isLastHit && target.alive && skill.effects) {
      for (const eff of skill.effects) {
        if (eff.type === 'status') {
          const resPct = (target.statusRes[eff.id] || 0) / 100;
          const cedricBurnAdd = (actor.id === 'cedric' && eff.id === 'burn' && cedricTaunting) ? 0.15 : 0;
          const chance = Math.max(0.05, Math.min(0.98, (eff.chance + (actor.mods.statusChanceAdd || 0) + cedricBurnAdd) * (1 - resPct)));
          if (Math.random() < chance) {
            const stDef = G.CONFIG.STATUS_MAP.get(eff.id);
            battle.discoveredStatuses.add(eff.id);
            if (target.isBoss && stDef && stDef.isCC && !target.broken) {
              // Boss Dual-Mode CC: converts hard CC into heavy BREAK gauge shred with diminishing returns!
              const prevCount = target.ccCounts[eff.id] || 0;
              const dim = prevCount === 0 ? 1.0 : (prevCount === 1 ? 0.5 : 0.25);
              target.ccCounts[eff.id] = prevCount + 1;
              const extraBreak = stDef.ccPower * dim * (1 + (actor.mods.breakMultAdd || 0));
              const bNow = applyBreakDamage(battle, actor, target, extraBreak);
              if (eff.id === 'delay') target.gauge = Math.max(0, target.gauge - 180);
              notes.push(bNow ? `${stDef.name}→BREAK!` : `${stDef.name}→体勢削り`);
              iconIds.push(G.CONFIG.BUFF_ICON_MAP.breakState);
              pushEvent(battle, { type: 'popup', unit: target, text: `BREAK -${Math.round(extraBreak)}`, color: '#ffd466', size: 'sm', offsetY: -18 });
            } else {
              if (eff.id === 'delay') {
                target.gauge = Math.max(0, target.gauge - 350);
                notes.push('遅延');
              } else {
                const ex = target.statuses.find((s) => s.id === eff.id);
                if (ex) ex.turns = Math.max(ex.turns, eff.turns);
                else target.statuses.push({ id: eff.id, turns: eff.turns, casterAtk: Math.max(actor.stats.atk, actor.stats.matk) });
                notes.push(`${stDef.name}`);
              }
              if (stDef) iconIds.push(stDef.iconIdx);
              G.AUDIO.playSe('status');
              pushEvent(battle, { type: 'popup', unit: target, text: stDef.name, color: stDef.color, size: 'sm', offsetY: -18 });
            }
          }
        } else if (eff.type === 'debuff') {
          addBuff(target, eff.stat, eff.value, eff.turns);
          notes.push(G.CONFIG.BUFF_LABELS[eff.stat] || eff.stat);
          const bi = G.CONFIG.BUFF_ICON_MAP[eff.stat];
          if (bi !== undefined) iconIds.push(bi);
          // Ability: Minato '水圧ロックオン' — extra +10 BREAK shred when applying spdDown
          if (actor.id === 'minato' && eff.stat === 'spdDown' && !target.isAlly && target.alive && !target.broken) {
            const bExtra = applyBreakDamage(battle, actor, target, 10);
            if (bExtra) notes.push('BREAK!');
          }
        }
      }
    }

    if (target.hp <= 0 && target.alive) {
      target.alive = false;
      target.dissolve = 0.01;
      target.statuses = [];
      target.buffs = [];
      notes.push('撃破');
      pushEvent(battle, { type: 'ko', unit: target });
      // Ability: Crow '冥鉄の反骨' — heal 12% max HP on KO
      if (actor.id === 'crow' && actor.alive) {
        const kHeal = Math.max(1, Math.round(actor.maxHp * 0.12));
        actor.hp = Math.min(actor.maxHp, actor.hp + kHeal);
        actor.telemetry.healing += kHeal;
        pushEvent(battle, { type: 'popup', unit: actor, text: `+${kHeal}`, color: '#d499ff', size: 'sm', offsetY: -14 });
      }
    } else if (target.isBoss && target.alive && !target.bossEnraged && target.hp < target.maxHp * 0.5) {
      // Unique HP < 50% phase triggers per Area Boss!
      target.bossEnraged = true;
      if (target.id === 'boss_crimson_dragon') {
        addBuff(target, 'atkUp', 0.18, 3);
        addBuff(target, 'matkUp', 0.18, 3);
        pushEvent(battle, { type: 'popup', unit: target, text: '古竜咆哮！', color: '#ff9654', size: 'sm', offsetY: -26 });
      } else if (target.id === 'boss_mist_spirit') {
        target.barrier = Math.max(target.barrier, Math.round(target.stats.mdef * 1.20));
        addBuff(target, 'spdUp', 0.15, 2);
        pushEvent(battle, { type: 'popup', unit: target, text: '霧面結界！', color: '#82dfff', size: 'sm', offsetY: -26 });
      } else if (target.id === 'boss_masked_sage') {
        addBuff(target, 'matkUp', 0.22, 3);
        pushEvent(battle, { type: 'popup', unit: target, text: '禁呪解放！', color: '#d499ff', size: 'sm', offsetY: -26 });
      } else if (target.id === 'boss_steam_colossus') {
        addBuff(target, 'defUp', 0.25, 3);
        addBuff(target, 'atkUp', 0.18, 3);
        pushEvent(battle, { type: 'popup', unit: target, text: '過圧炉心！', color: '#9cf5bd', size: 'sm', offsetY: -26 });
      } else if (target.id === 'boss_astral_god') {
        addBuff(target, 'atkUp', 0.18, 3);
        addBuff(target, 'matkUp', 0.18, 3);
        addBuff(target, 'spdUp', 0.18, 3);
        target.barrier = Math.max(target.barrier, Math.round(target.stats.mdef * 1.00));
        pushEvent(battle, { type: 'popup', unit: target, text: '星辰覚醒！', color: '#fff099', size: 'sm', offsetY: -26 });
      } else {
        addBuff(target, 'spdUp', 0.15, 2);
        pushEvent(battle, { type: 'popup', unit: target, text: '弾性加速！', color: '#ffd466', size: 'sm', offsetY: -26 });
      }
    }

    // Track per-action summary for strict 1-action-1-line compact combat log
    const act = battle.activeAction;
    if (act) {
      const rec = act.hitSummary.get(target.uid) || {
        name: target.name, totalDmg: 0, hits: 0, notes: [], icons: [], isCrit: false, adv: 0, ko: false
      };
      rec.totalDmg += dmg;
      rec.hits++;
      if (isCrit) rec.isCrit = true;
      if (elemMult > 1.05) rec.adv = 1;
      else if (elemMult < 0.95 && rec.adv === 0) rec.adv = -1;
      if (!target.alive) rec.ko = true;
      for (const n of notes) if (!rec.notes.includes(n)) rec.notes.push(n);
      for (const ic of iconIds) if (!rec.icons.includes(ic)) rec.icons.push(ic);
      act.hitSummary.set(target.uid, rec);
    }
  }

  function applyBreakDamage(battle, actor, target, amount) {
    if (target.broken || !target.alive) return false;
    const amt = Math.max(1, amount);
    target.breakVal = Math.max(0, target.breakVal - amt);
    actor.telemetry.breakDealt += Math.round(amt);
    if (target.breakVal <= 0) {
      target.broken = true;
      target.breakTurnsLeft = target.isBoss ? 2 : 1;
      target.gauge = Math.max(0, target.gauge - 450);
      target.ccCounts = {};
      G.AUDIO.playSe('break');
      pushEvent(battle, { type: 'break', unit: target });
      pushEvent(battle, { type: 'popup', unit: target, text: 'BREAK!', color: '#ffe066', size: 'xl', offsetY: -22 });
      setActionFeed(battle, 'break', `${target.name} BREAK（被ダメ+40%）`, {
        kind: 'break', elem: target.element, targetLabel: target.name, icons: [G.CONFIG.BUFF_ICON_MAP.breakState]
      });
      // Ability: Ren '義腕オーバーブースト' — +35% gauge & +15% ATK on BREAK
      if (actor && actor.alive && actor.id === 'ren') {
        actor.gauge = Math.min(1000, actor.gauge + 350);
        addBuff(actor, 'atkUp', 0.15, 2);
        pushEvent(battle, { type: 'popup', unit: actor, text: '加速+35%', color: '#ffe570', size: 'sm', offsetY: -18 });
      }
      return true;
    }
    return false;
  }

  function resolveSupportEffects(battle, actor, skill, targets) {
    if (!skill.effects) return;
    const logs = [];
    const icons = [];
    let healVal = 0;
    let barrierVal = 0;
    let cleanseVal = 0;
    let targetLabel = '';
    for (const eff of skill.effects) {
      if (eff.type === 'heal' || eff.type === 'allyHeal') {
        const recipients = eff.type === 'allyHeal' ? battle.allies.filter((u) => u.alive) : targets;
        const baseVal = actor.stats[eff.scale || 'matk'] * eff.mult * (1 + (actor.mods.healMultAdd || 0));
        let maxHealed = 0;
        for (const r of recipients) {
          const bleedMult = hasStatus(r, 'bleed') ? 0.60 : 1.0;
          const amount = Math.max(1, Math.round(baseVal * bleedMult));
          const real = Math.min(r.maxHp - r.hp, amount);
          r.hp += real;
          actor.telemetry.healing += amount;
          if (amount > maxHealed) maxHealed = amount;
          pushEvent(battle, { type: 'popup', unit: r, text: `+${amount}`, color: '#6ee8a8', size: 'md' });
        }
        G.AUDIO.playSe('heal');
        healVal = Math.max(healVal, maxHealed);
        targetLabel = recipients.length > 1 ? `味方${recipients.length}体` : (recipients[0]?.name || '味方');
        logs.push(`回復+${maxHealed}`);
      } else if (eff.type === 'healLowest') {
        const living = battle.allies.filter((u) => u.alive).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
        if (living.length) {
          const r = living[0];
          const bleedMult = hasStatus(r, 'bleed') ? 0.60 : 1.0;
          const amount = Math.max(1, Math.round(actor.stats[eff.scale || 'matk'] * eff.mult * (1 + (actor.mods.healMultAdd || 0)) * bleedMult));
          r.hp = Math.min(r.maxHp, r.hp + amount);
          actor.telemetry.healing += amount;
          G.AUDIO.playSe('heal');
          pushEvent(battle, { type: 'popup', unit: r, text: `+${amount}`, color: '#6ee8a8', size: 'sm', offsetY: -12 });
          healVal = Math.max(healVal, amount);
          targetLabel = r.name;
          logs.push(`${r.name}+${amount}`);
        }
      } else if (eff.type === 'cleanse') {
        let cleared = 0;
        for (const r of targets) {
          let rCleared = 0;
          for (let c = 0; c < (eff.count || 1) && r.statuses.length > 0; c++) {
            r.statuses.shift();
            cleared++;
            rCleared++;
          }
          // Ability: Haruka '清らかな追い風' — +15% action gauge to cleansed allies
          if (rCleared > 0 && actor.id === 'haruka' && r.alive) {
            r.gauge = Math.min(1000, r.gauge + 150);
            pushEvent(battle, { type: 'popup', unit: r, text: '加速+15%', color: '#82f0be', size: 'sm', offsetY: -18 });
          }
        }
        if (cleared > 0) {
          cleanseVal += cleared;
          logs.push(`解除${cleared}`);
        }
      } else if (eff.type === 'barrier') {
        const amt = Math.round(actor.stats[eff.scale || 'def'] * eff.mult * 2.1);
        for (const r of targets) {
          r.barrier = Math.max(r.barrier, amt);
          actor.telemetry.healing += Math.round(amt * 0.5);
          pushEvent(battle, { type: 'popup', unit: r, text: `+${amt}`, color: '#82d4ff', size: 'sm', offsetY: -6 });
        }
        G.AUDIO.playSe('buff');
        barrierVal = Math.max(barrierVal, amt);
        if (!targetLabel) targetLabel = targets.length > 1 ? `味方${targets.length}体` : (targets[0]?.name || actor.name);
        if (!icons.includes(G.CONFIG.BUFF_ICON_MAP.barrier)) icons.push(G.CONFIG.BUFF_ICON_MAP.barrier);
        logs.push(`障壁+${amt}`);
      } else if (eff.type === 'buff' || eff.type === 'allyBuff') {
        const recipients = eff.type === 'allyBuff' ? battle.allies.filter((u) => u.alive) : targets;
        for (const r of recipients) addBuff(r, eff.stat, eff.value, eff.turns);
        G.AUDIO.playSe('buff');
        if (!targetLabel) targetLabel = recipients.length > 1 ? `味方${recipients.length}体` : (recipients[0]?.name || actor.name);
        const bi = G.CONFIG.BUFF_ICON_MAP[eff.stat];
        if (bi !== undefined && !icons.includes(bi)) icons.push(bi);
        logs.push(G.CONFIG.BUFF_LABELS[eff.stat] || eff.stat);
      } else if (eff.type === 'selfBuff') {
        addBuff(actor, eff.stat, eff.value, eff.turns);
        G.AUDIO.playSe('buff');
        if (!targetLabel) targetLabel = actor.name;
        const bi = G.CONFIG.BUFF_ICON_MAP[eff.stat];
        if (bi !== undefined && !icons.includes(bi)) icons.push(bi);
        logs.push(G.CONFIG.BUFF_LABELS[eff.stat] || eff.stat);
      }
    }
    if (healVal > 0 && actor.id === 'serina' && actor.alive) {
      // Ability: Serina '蒼波の守護輪' — healing grants all allies barrier = MDEF x 45%
      const sBar = Math.round(actor.stats.mdef * 0.45);
      for (const al of battle.allies) {
        if (al.alive) al.barrier = Math.max(al.barrier, sBar);
      }
      if (!icons.includes(G.CONFIG.BUFF_ICON_MAP.barrier)) icons.push(G.CONFIG.BUFF_ICON_MAP.barrier);
      logs.push(`守護輪+${sBar}`);
    }
    if (logs.length) {
      const valTxt = healVal > 0 ? `+${healVal}` : (barrierVal > 0 ? `障壁+${barrierVal}` : (cleanseVal > 0 ? `解除${cleanseVal}` : '強化'));
      setActionFeed(battle, 'heal', `${actor.name} ${skill.name} → ${targetLabel || '味方'} ${logs.join(' ')}`, {
        kind: 'sup', elem: actor.element, actor: actor.name, skill: skill.name,
        targetLabel: targetLabel || '味方', valueText: valTxt, icons
      });
    }
  }

  // =========================================================================
  // PICK VFX KEY DYNAMICALLY BY TARGET COUNT (Skill 3 Multi-Pattern!)
  // =========================================================================
  function resolveSkillVfxKey(skill, targetCount) {
    if (skill.vfxKeyByCount) {
      const clamped = Math.max(1, targetCount);
      if (skill.vfxKeyByCount[clamped]) return skill.vfxKeyByCount[clamped];
      const keys = Object.keys(skill.vfxKeyByCount).map(Number).sort((a, b) => a - b);
      return skill.vfxKeyByCount[keys[keys.length - 1]];
    }
    return skill.vfxKey || 'vfx_elem_none';
  }

  // =========================================================================
  // MAIN SIMULATION STEP (Called at 60fps with clamped dt)
  // =========================================================================
  function stepBattle(battle, rawDt) {
    const dt = Math.min(rawDt, 0.05);
    const spdDt = dt * battle.speed;
    if (battle.phase !== 'victory' && battle.phase !== 'defeat') {
      battle.elapsed += dt;
    }
    if (battle.fadeInAlpha > 0) {
      battle.fadeInAlpha = Math.max(0, battle.fadeInAlpha - dt * 1.9);
    }

    // Smoothly decay visual hitstop, recoil, tint, dissolve, smooth gauges & jelly physics
    const allUnits = [...battle.allies, ...battle.enemies];
    for (const u of allUnits) {
      if (u.hitstop > 0) u.hitstop = Math.max(0, u.hitstop - dt);
      if (Math.abs(u.recoilX) > 0.1) u.recoilX *= Math.pow(0.0005, dt);
      else u.recoilX = 0;
      if (u.tintAlpha > 0) u.tintAlpha = Math.max(0, u.tintAlpha - dt * 4.5);
      if (!u.alive && u.dissolve > 0 && u.dissolve < 1) {
        u.dissolve = Math.min(1, u.dissolve + dt * 2.2);
      }
      // Smooth HP / Ghost HP / Break / Action Gauge lerp (60fps silky smooth everywhere!)
      u.displayHp += (u.hp - u.displayHp) * Math.min(1, dt * 12);
      if (u.ghostHp > u.hp) u.ghostHp += (u.hp - u.ghostHp) * Math.min(1, dt * 3.5);
      else u.ghostHp = u.hp;
      const targetGauge = Math.max(0, Math.min(1000, u.gauge));
      if (u.displayGauge === undefined) u.displayGauge = targetGauge;
      u.displayGauge += (targetGauge - u.displayGauge) * Math.min(1, dt * 18);
      if (!u.isAlly) {
        if (u.displayBreak === undefined) u.displayBreak = u.breakVal;
        u.displayBreak += (u.breakVal - u.displayBreak) * Math.min(1, dt * 12);
      }
      // Elastic jelly spring physics on slimes
      if (!u.isAlly) {
        const force = (1 - u.jellyScaleY) * 280 - u.jellyVel * 18;
        u.jellyVel += force * dt;
        u.jellyScaleY = Math.max(0.72, Math.min(1.28, u.jellyScaleY + u.jellyVel * dt));
      }
      if (u.hitstop <= 0) {
        if (battle.phase === 'travel' && u.isAlly) {
          const travelRate = battle.speed === 1 ? 1.0 : (battle.speed === 2 ? 1.35 : 1.60);
          const strideRate = Math.max(0.25, (battle.scrollSpeed / 115) * travelRate);
          u.animTime += dt * strideRate;
        } else {
          u.animTime += dt;
        }
      }
    }

    // Phase 1: WAVE TRAVEL (Horizontal parallax scrolling with comfortable pacing before enemies slide in!)
    if (battle.phase === 'travel') {
      const travelRate = battle.speed === 1 ? 1.0 : (battle.speed === 2 ? 1.35 : 1.60);
      const trDt = dt * travelRate;
      battle.travelTimer -= trDt;
      const tNorm = Math.max(0, battle.travelTimer / battle.travelDuration);
      const targetSpeed = tNorm > 0.22 ? 115 : (115 * (tNorm / 0.22));
      battle.scrollSpeed += (targetSpeed - battle.scrollSpeed) * Math.min(1, dt * 10);
      battle.scrollPos += battle.scrollSpeed * trDt;

      for (const a of battle.allies) a.animState = a.alive ? 'move' : 'idle';
      // Enemies remain off-screen during initial travel, then slide smoothly into place in the latter 60%
      const enterProgress = tNorm > 0.60 ? 1.0 : (tNorm / 0.60);
      const easeOut = enterProgress * enterProgress;
      for (const e of battle.enemies) {
        e.enterOffsetX = Math.max(0, easeOut * 190);
      }

      if (battle.travelTimer <= 0) {
        battle.phase = 'combat';
        battle.scrollSpeed = 0; // MANDATORY: Field STOPS completely during combat!
        for (const a of battle.allies) a.animState = 'idle';
        for (const e of battle.enemies) e.enterOffsetX = 0;
      }
      return;
    }

    // Phase 3: VICTORY / DEFEAT
    if (battle.phase === 'victory' || battle.phase === 'defeat') {
      if (battle.resultRevealDelay > 0) {
        battle.resultRevealDelay = Math.max(0, battle.resultRevealDelay - dt);
      }
      if (battle.phase === 'victory' && battle.autoRepeat && battle.repeatCountdown > 0) {
        battle.repeatCountdown = Math.max(0, battle.repeatCountdown - dt);
      }
      return;
    }

    // Phase 2: COMBAT (Parallax strictly frozen at 0!)
    battle.scrollSpeed = 0;
    battle.combatElapsed += spdDt;

    const living = allUnits.filter((u) => u.alive);
    const tickStep = spdDt * 24;

    // Active single-unit action in progress (ZERO simultaneous attacks!)
    // Non-acting units CONTINUE filling their action gauges smoothly during regular motion (paused only during Skill-3 cut-in)
    if (battle.activeAction) {
      if (battle.activeAction.phase !== 'cutin') {
        const curActor = battle.activeAction.actor;
        for (const u of living) {
          if (u === curActor) continue;
          u.gauge = Math.min(1250, u.gauge + getEffSpd(u) * tickStep);
        }
      }
      stepActiveAction(battle, spdDt, dt);
      return;
    }

    // Check WAVE clear or defeat before next gauge tick
    if (checkWaveResolution(battle)) return;

    // Pick ready unit or tick gauges smoothly until ONE living unit reaches >= 1000
    if (!living.length) return;
    let readyUnit = null;
    let highest = 999.999;
    for (const u of living) {
      if (u.gauge >= 1000 && u.gauge > highest) {
        highest = u.gauge;
        readyUnit = u;
      }
    }
    if (!readyUnit) {
      for (const u of living) {
        u.gauge += getEffSpd(u) * tickStep;
        if (u.gauge >= 1000 && u.gauge > highest) {
          highest = u.gauge;
          readyUnit = u;
        }
      }
    }

    if (readyUnit) {
      readyUnit.gauge = Math.max(0, readyUnit.gauge - 1000);
      beginUnitTurn(battle, readyUnit);
    }
  }

  function beginUnitTurn(battle, actor) {
    // 1. Recover from BREAK if enemy's punish window finished
    if (!actor.isAlly && actor.broken) {
      actor.breakTurnsLeft--;
      if (actor.breakTurnsLeft <= 0) {
        actor.broken = false;
        actor.breakVal = actor.breakMax;
        setActionFeed(battle, 'sys', `${actor.name} 体勢復帰`, { kind: 'sys', text: `${actor.name} 体勢復帰` });
      }
    }

    // 2. Regen (Set 4-piece) & Haruka turn-start passive heal ('風精霊の加護')
    if (actor.alive && actor.mods.regenPct > 0 && actor.hp < actor.maxHp) {
      const heal = Math.max(1, Math.round(actor.maxHp * actor.mods.regenPct));
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      actor.telemetry.healing += heal;
      pushEvent(battle, { type: 'popup', unit: actor, text: `+${heal}`, color: '#6ee8a8', size: 'sm' });
    }
    if (actor.alive && actor.id === 'haruka') {
      const injured = battle.allies.filter((u) => u.alive && u.hp < u.maxHp).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      if (injured.length) {
        const tgt = injured[0];
        const bleedMult = hasStatus(tgt, 'bleed') ? 0.60 : 1.0;
        const healAmt = Math.max(1, Math.round(actor.stats.matk * 0.45 * (1 + (actor.mods.healMultAdd || 0)) * bleedMult));
        tgt.hp = Math.min(tgt.maxHp, tgt.hp + healAmt);
        actor.telemetry.healing += healAmt;
        pushEvent(battle, { type: 'popup', unit: tgt, text: `+${healAmt}`, color: '#78f2b4', size: 'sm', offsetY: -10 });
      }
    }
    if (actor.alive && actor.id === 'garon') {
      // Ability: Garon '隊商の灯火' — heal 6% max HP + cleanse 1 stat debuff on own turn start
      if (actor.hp < actor.maxHp) {
        const gHeal = Math.max(1, Math.round(actor.maxHp * 0.06));
        actor.hp = Math.min(actor.maxHp, actor.hp + gHeal);
        actor.telemetry.healing += gHeal;
        pushEvent(battle, { type: 'popup', unit: actor, text: `+${gHeal}`, color: '#82f0be', size: 'sm', offsetY: -10 });
      }
      const dIdx = actor.buffs.findIndex((b) => b.stat.endsWith('Down'));
      if (dIdx >= 0) actor.buffs.splice(dIdx, 1);
    }

    // 3. DoT ticks (Burn & Poison)
    for (const st of [...actor.statuses]) {
      if (!actor.alive) break;
      if (st.id === 'burn') {
        const dmg = Math.max(1, Math.round(actor.maxHp * 0.06 + (st.casterAtk || 10) * 0.45));
        actor.hp = Math.max(0, actor.hp - dmg);
        pushEvent(battle, { type: 'popup', unit: actor, text: `火傷 ${dmg}`, color: '#ff8547', size: 'sm' });
        setActionFeed(battle, 'sys', `${actor.name} 火傷 -${dmg}`, { kind: 'dot', iconIdx: 21, targetLabel: actor.name, label: '火傷', value: dmg });
      } else if (st.id === 'poison') {
        const ratio = actor.isBoss ? 0.035 : 0.07;
        const dmg = Math.max(1, Math.round(actor.maxHp * ratio));
        actor.hp = Math.max(0, actor.hp - dmg);
        pushEvent(battle, { type: 'popup', unit: actor, text: `猛毒 ${dmg}`, color: '#c482ff', size: 'sm' });
        setActionFeed(battle, 'sys', `${actor.name} 猛毒 -${dmg}`, { kind: 'dot', iconIdx: 22, targetLabel: actor.name, label: '猛毒', value: dmg });
      }
      if (actor.hp <= 0) {
        actor.alive = false;
        actor.dissolve = 0.01;
        pushEvent(battle, { type: 'ko', unit: actor });
        setActionFeed(battle, 'sys', `${actor.name} 状態異常で撃破`, { kind: 'sys', text: `${actor.name} 継続ダメで撃破` });
      }
    }

    if (!actor.alive) {
      checkWaveResolution(battle);
      return;
    }

    // 4. Stun / Freeze skip turn
    const hardCC = actor.statuses.find((s) => s.id === 'stun' || s.id === 'freeze');
    if (hardCC) {
      const stDef = G.CONFIG.STATUS_MAP.get(hardCC.id);
      pushEvent(battle, { type: 'popup', unit: actor, text: `${stDef.name}`, color: stDef.color, size: 'sm' });
      setActionFeed(battle, 'sys', `${actor.name} ${stDef.name}で行動不能`, { kind: 'cc', iconIdx: stDef.iconIdx, targetLabel: actor.name, label: stDef.name });
      tickBuffsAndStatuses(actor);
      return;
    }

    // 5. Decrement skill CTs and pick skill + targets
    for (let i = 0; i < actor.skillCts.length; i++) {
      if (actor.skillCts[i] > 0) actor.skillCts[i]--;
    }

    const { skill, idx } = chooseSkill(actor, battle);
    const targets = chooseTargets(actor, skill, battle);
    if (!targets.length) return;

    actor.skillCts[idx] = skill.ct || 0;
    actor.telemetry.actions++;

    const wantCutIn = actor.isAlly && skill.tier === 3 && battle.cutInMode !== 'off';
    const cutInDur = 0.50;

    battle.activeAction = {
      actor,
      skill,
      targets,
      vfxKey: resolveSkillVfxKey(skill, targets.length),
      phase: wantCutIn ? 'cutin' : 'windup',
      timer: wantCutIn ? cutInDur : 0.22,
      hitsFired: 0,
      totalHits: Math.max(1, skill.hits || 1),
      hitInterval: 0.14,
      hitSummary: new Map()
    };

    // Broadcast live skill callout immediately to both Canvas overhead tag & top 1-line action ticker!
    const initTargetLabel = targets.length > 1
      ? `${skill.dmgType === 'support' ? '味方' : (actor.isAlly ? '敵' : '味方')}${targets.length}体`
      : targets[0].name;
    setActionFeed(
      battle,
      skill.dmgType === 'support' ? 'heal' : (actor.isAlly ? 'ally' : 'enemy'),
      `${actor.name} ${skill.name}`,
      {
        kind: 'cast',
        elem: actor.element,
        actor: actor.name,
        skill: skill.name,
        targetLabel: initTargetLabel,
        valueText: ''
      }
    );
    pushEvent(battle, {
      type: 'skillTag',
      unit: actor,
      text: skill.name,
      isAlly: actor.isAlly,
      isSupport: skill.dmgType === 'support',
      elem: actor.element
    });

    if (wantCutIn) {
      battle.cutIn = {
        heroDef: actor.def,
        skillName: skill.name,
        progress: 0,
        duration: cutInDur
      };
      G.AUDIO.playSe('cutIn');
    } else {
      actor.animState = 'attack';
      actor.animTime = 0;
    }
  }

  function stepActiveAction(battle, spdDt, rawDt) {
    const act = battle.activeAction;
    if (!act) return;

    if (act.phase === 'cutin') {
      battle.cutIn.progress += rawDt / battle.cutIn.duration;
      if (battle.cutIn.progress >= 1) {
        battle.cutIn = null;
        act.phase = 'windup';
        act.timer = 0.18;
        act.actor.animState = 'attack';
        act.actor.animTime = 0;
      }
      return;
    }

    act.timer -= spdDt;
    if (act.phase === 'windup') {
      if (act.timer <= 0) {
        act.phase = 'impact';
        act.timer = 0;
        if (act.skill.dmgType === 'support') {
          resolveSupportEffects(battle, act.actor, act.skill, act.targets);
          pushEvent(battle, { type: 'vfx', vfxKey: act.vfxKey, targets: act.targets, scope: act.skill.scope });
          act.phase = 'settle';
          act.timer = 0.28;
        }
      }
      return;
    }

    if (act.phase === 'impact') {
      if (act.timer <= 0) {
        const hitIdx = act.hitsFired;
        const isLast = (hitIdx === act.totalHits - 1);
        const livingTargets = act.targets.filter((t) => t.alive);
        if (livingTargets.length > 0) {
          if (hitIdx === 0 || act.skill.scope === 'single') {
            pushEvent(battle, {
              type: 'vfx',
              vfxKey: act.vfxKey,
              targets: livingTargets,
              scope: act.skill.scope,
              hitIdx
            });
          }
          for (const t of livingTargets) {
            resolveHit(battle, act.actor, act.skill, t, hitIdx, isLast);
          }
        }
        act.hitsFired++;
        if (act.hitsFired >= act.totalHits) {
          // Emit strict 1-action 1-line aggregated compact log (zero truncation, zero mid-wrap clipping!)
          const recs = Array.from(act.hitSummary.values());
          if (recs.length) {
            let totalDmg = 0;
            let maxHits = 0;
            let anyCrit = false;
            let adv = 0;
            let koCount = 0;
            const icons = [];
            for (const rec of recs) {
              totalDmg += rec.totalDmg;
              if (rec.hits > maxHits) maxHits = rec.hits;
              if (rec.isCrit) anyCrit = true;
              if (rec.adv > 0) adv = 1;
              else if (rec.adv < 0 && adv === 0) adv = -1;
              if (rec.ko) koCount++;
              for (const ic of rec.icons) if (!icons.includes(ic)) icons.push(ic);
            }
            const targetLabel = recs.length > 1
              ? `${act.actor.isAlly ? '敵' : '味方'}${recs.length}体`
              : recs[0].name;
            const valLabel = recs.length > 1 ? `計${totalDmg}` : String(totalDmg);
            setActionFeed(
              battle,
              act.actor.isAlly ? 'ally' : 'enemy',
              `${act.actor.name} ${act.skill.name} → ${targetLabel} ${valLabel}`,
              {
                kind: 'atk',
                elem: act.actor.element,
                actor: act.actor.name,
                skill: act.skill.name,
                targetLabel,
                valueText: valLabel,
                hits: maxHits,
                isCrit: anyCrit,
                adv,
                koCount,
                icons: icons.slice(0, 3)
              }
            );
          }
          // Secondary support effects on offensive skills (e.g. Haruka S1/S3, Ren S2)
          if (act.skill.effects && act.skill.effects.some((e) => ['healLowest', 'allyHeal', 'allyBuff', 'selfBuff'].includes(e.type))) {
            resolveSupportEffects(battle, act.actor, act.skill, act.targets);
          }
          act.phase = 'settle';
          act.timer = 0.26;
        } else {
          act.timer = act.hitInterval;
        }
      }
      return;
    }

    if (act.phase === 'settle') {
      if (act.timer <= 0) {
        act.actor.animState = 'idle';
        tickBuffsAndStatuses(act.actor);
        battle.activeAction = null;
        checkWaveResolution(battle);
      }
    }
  }

  function checkWaveResolution(battle) {
    const alliesAlive = battle.allies.some((u) => u.alive);
    if (!alliesAlive) {
      battle.phase = 'defeat';
      battle.autoRepeat = false;
      battle.activeAction = null;
      battle.cutIn = null;
      G.AUDIO.playSe('defeat');
      setActionFeed(battle, 'enemy', '敗北… 編成や装備を整えて再挑戦', { kind: 'sys', text: '敗北… 編成や装備を整えて再挑戦' });
      return true;
    }

    const enemiesAlive = battle.enemies.some((u) => u.alive);
    if (!enemiesAlive) {
      if (battle.waveIdx + 1 < battle.stage.wavesCount) {
        spawnWave(battle, battle.waveIdx + 1, false);
        return true;
      }
      battle.phase = 'victory';
      battle.activeAction = null;
      battle.cutIn = null;
      G.AUDIO.playSe('victory');
      setActionFeed(battle, 'break', `${battle.stage.name} クリア！`, { kind: 'wave', isBoss: true, text: `★ ${battle.stage.name} クリア！` });
      return true;
    }
    return false;
  }

  // =========================================================================
  // POST-BATTLE VICTORY REWARDS (Stat-Ups, Otherworld Medals, Drops + Safe Auto-Sell)
  // =========================================================================
  function applyBattleVictoryRewards(save, battle) {
    if (battle.result) return battle.result;
    const stage = battle.stage;

    // 1. Mark stage cleared & update Encyclopedia discoveries (zero stat buffs!)
    save.clearedStages[stage.id] = (save.clearedStages[stage.id] || 0) + 1;
    const addUniq = (arr, set) => {
      for (const v of set) if (!arr.includes(v)) arr.push(v);
    };
    addUniq(save.encyclopedia.enemies, battle.discoveredEnemies);
    addUniq(save.encyclopedia.statuses, battle.discoveredStatuses);
    addUniq(save.encyclopedia.synergies, battle.discoveredSynergies);

    // 2. Random Stat-Up rolls per active hero (capped per stage, diminishing chance near cap!)
    const statUps = [];
    for (const hid of save.party) {
      const hDef = G.UNITS.HERO_MAP.get(hid);
      const hSave = save.heroes[hid];
      const caps = G.CONFIG.getHeroStageCaps(hDef, stage.areaId, stage.stageNum);
      const gains = [];
      for (const k of G.CONFIG.STAT_KEYS) {
        const gap = caps[k] - hSave.stats[k];
        if (gap <= 0) continue;
        const chance = G.CONFIG.getStatUpChance(gap, k === 'hp');
        if (Math.random() < chance) {
          const inc = k === 'hp' ? Math.min(gap, 1 + Math.floor(Math.random() * 6)) : 1;
          hSave.stats[k] += inc;
          gains.push({ stat: k, label: G.CONFIG.STAT_LABELS[k], inc, val: hSave.stats[k], cap: caps[k] });
        }
      }
      if (gains.length) {
        statUps.push({ heroId: hid, name: hDef.name, gains });
        const allyUnit = battle.allies.find((a) => a.id === hid);
        if (allyUnit) pushEvent(battle, { type: 'statUp', unit: allyUnit, gains });
      }
    }
    if (statUps.length) G.AUDIO.playSe('statUp');

    // 3. Otherworld Medals (異界メダル)
    const otherworldMedals = stage.medalMin + Math.floor(Math.random() * (stage.medalMax - stage.medalMin + 1));
    save.otherworldMedals += otherworldMedals;

    // 4. Equipment Drop + Safe Auto-Sell (-> 装備メダル)
    const dropsKept = [];
    const dropsSold = [];
    let equipMedalsEarned = 0;
    const rolls = stage.isBossStage ? (Math.random() < 0.35 ? 2 : 1) : (Math.random() < 0.70 ? 1 : 0);
    const maxSellOrder = G.CONFIG.QUALITY_MAP.get(save.autoSell.maxQuality)?.order ?? 0;

    function rollStageQuality(weights) {
      const order = ['UR', 'SSR', 'SR', 'R', 'N'];
      let total = 0;
      for (const k of order) total += (weights[k] || 0);
      let r = Math.random() * total;
      for (const k of order) {
        r -= (weights[k] || 0);
        if (r <= 0) return k;
      }
      return 'N';
    }

    for (let r = 0; r < rolls; r++) {
      if (!stage.dropPool.length) break;
      const tplId = stage.dropPool[Math.floor(Math.random() * stage.dropPool.length)];
      const qId = stage.qualityWeights ? rollStageQuality(stage.qualityWeights) : 'N';
      const tpl = G.WORLD.EQUIP_TPL_MAP.get(tplId);
      const qDef = G.CONFIG.QUALITY_MAP.get(qId);
      if (!tpl || !qDef) continue;

      if (!save.encyclopedia.equips.includes(tplId)) save.encyclopedia.equips.push(tplId);

      // Safe Auto-Sell: UR is ALWAYS protected; inventory cap 380 safeguard
      const shouldAutoSell = save.autoSell.enabled && qId !== 'UR' && qDef.order <= maxSellOrder;
      if (shouldAutoSell || save.inventory.length >= 380) {
        save.equipMedals += qDef.sellMedal;
        equipMedalsEarned += qDef.sellMedal;
        dropsSold.push({ tplId, name: tpl.name, quality: qId, medals: qDef.sellMedal });
      } else {
        const uid = `eq_${save.nextEquipSeq++}`;
        const item = { uid, tplId, quality: qId, locked: qId === 'UR' };
        save.inventory.push(item);
        dropsKept.push({ uid, tplId, name: tpl.name, quality: qId });
      }
    }

    battle.result = {
      statUps,
      otherworldMedals,
      dropsKept,
      dropsSold,
      equipMedalsEarned
    };
    if (battle.autoRepeat) {
      if (battle.stopAfterThisBattle) {
        battle.autoRepeat = false;
        battle.repeatCountdown = 0;
        battle.resultRevealDelay = statUps.length ? 1.05 : 0.45;
      } else {
        battle.repeatCountdown = 1.0;
        battle.resultRevealDelay = 0;
      }
    } else {
      battle.resultRevealDelay = statUps.length ? 1.05 : 0.45;
    }

    G.SECURITY.saveGame(save);
    return battle.result;
  }

  // Growth Headroom helper for Stage Select UI (成長余地：大 / 中 / 小 / 上限)
  function getStageGrowthHeadroom(save, stage) {
    let totalNormGap = 0;
    let count = 0;
    for (const hid of save.party) {
      const hDef = G.UNITS.HERO_MAP.get(hid);
      const hSave = save.heroes[hid];
      const caps = G.CONFIG.getHeroStageCaps(hDef, stage.areaId, stage.stageNum);
      for (const k of G.CONFIG.STAT_KEYS) {
        const gap = Math.max(0, caps[k] - hSave.stats[k]);
        totalNormGap += k === 'hp' ? gap / 10 : gap;
        count++;
      }
    }
    const avg = count ? totalNormGap / count : 0;
    if (avg <= 0.15) return { label: '上限', tone: 'muted' };
    if (avg < 3.0) return { label: '小', tone: 'info' };
    if (avg < 8.0) return { label: '中', tone: 'warn' };
    return { label: '大', tone: 'ok' };
  }

  G.BATTLE = Object.freeze({
    getActiveSynergies,
    getHeroSetCounts,
    computeHeroBuild,
    computePartyPower,
    forecastTurnOrder,
    createBattle,
    stepBattle,
    applyBattleVictoryRewards,
    getStageGrowthHeadroom
  });
})(window.SLOPPERS);
