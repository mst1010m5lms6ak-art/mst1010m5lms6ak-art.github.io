(function (G) {
  'use strict';

  const C = G.CONST;

  function getUnlocks() {
    const cleared = G.State.get().progress.mainCleared;
    return {
      main: true,
      training: cleared >= 10,   // Area 1 clear
      arena: cleared >= 10,      // Area 1 clear
      event: cleared >= 20,      // Area 2 clear
      raid: cleared >= 30,       // Area 3 clear
      wb: cleared >= 40          // Area 4 clear
    };
  }

  function scaleEnemy(enemyDef, lv, extraHpMult, extraAtkMult) {
    const f = 1 + Math.max(0, lv - 1) * 0.052;
    const hpM = extraHpMult || 1;
    const atkM = extraAtkMult || 1;
    return {
      defId: enemyDef.id,
      name: enemyDef.name,
      sprite: enemyDef.sprite,
      useCharAtlas: false,
      isBoss: !!enemyDef.isBoss,
      rarity: enemyDef.rarity,
      element: enemyDef.element,
      race: enemyDef.race,
      cls: enemyDef.cls,
      maxHp: Math.round(enemyDef.base.hp * f * hpM),
      atk: Math.round(enemyDef.base.atk * f * atkM),
      mag: Math.round(enemyDef.base.mag * f * atkM),
      def: Math.round(enemyDef.base.def * (1 + Math.max(0, lv - 1) * 0.036)),
      mdef: Math.round(enemyDef.base.mdef * (1 + Math.max(0, lv - 1) * 0.036)),
      spd: Math.round(enemyDef.base.spd * (1 + Math.max(0, lv - 1) * 0.006)),
      breakMax: enemyDef.breakMax || 90,
      abilities: enemyDef.abilities || [],
      skills: enemyDef.skills || [],
      wbRule: enemyDef.wbRule || null
    };
  }

  function scaleArenaHero(charId, lv) {
    const ch = G.CHAR_MAP[charId];
    const f = 1 + Math.max(0, lv - 1) * 0.045;
    return {
      defId: ch.id,
      name: ch.name,
      sprite: ch.sprite,
      useCharAtlas: true,
      isBoss: false,
      rarity: ch.rarity,
      element: ch.element,
      race: ch.race,
      cls: ch.cls,
      maxHp: Math.round(ch.base.hp * f * 1.15),
      atk: Math.round(ch.base.atk * f * 0.92),
      mag: Math.round(ch.base.mag * f * 0.92),
      def: Math.round(ch.base.def * f * 0.85),
      mdef: Math.round(ch.base.mdef * f * 0.85),
      spd: Math.round(ch.base.spd * (1 + Math.max(0, lv - 1) * 0.006)),
      breakMax: 110,
      abilities: ch.abilities,
      skills: ch.skills,
      wbRule: null
    };
  }

  function buildEncounter(req) {
    if (req.mode === 'main') {
      const area = G.STAGES.MAIN_AREAS[req.area - 1] || G.STAGES.MAIN_AREAS[0];
      const st = Math.max(1, Math.min(10, req.stage || 1));
      const lv = area.recLv + (st - 1) * 2;
      const waves = [];
      for (let w = 0; w < 4; w++) {
        if (w === 3 && st === 10) {
          waves.push([scaleEnemy(G.ENEMY_MAP[area.bossId], lv + 2, 1.0, 1.0)]);
        } else if (w === 3 && st === 5) {
          waves.push([
            scaleEnemy(G.ENEMY_MAP[area.mobs[0]], lv + 1, 1.15, 1.0),
            scaleEnemy(G.ENEMY_MAP[area.mobs[1]], lv + 1, 1.15, 1.0),
            scaleEnemy(G.ENEMY_MAP[area.mobs[2]], lv + 1, 1.15, 1.0)
          ]);
        } else {
          const count = w === 0 ? 2 : 3;
          const list = [];
          for (let i = 0; i < count; i++) {
            const mId = area.mobs[(w + i + st) % area.mobs.length];
            list.push(scaleEnemy(G.ENEMY_MAP[mId], lv, 0.92, 0.92));
          }
          waves.push(list);
        }
      }
      return {
        mode: 'main',
        title: area.id + '-' + st + ' ' + area.name.split('：')[1],
        theme: area.theme,
        isWb: false,
        lv: lv,
        area: area.id,
        stage: st,
        waves: waves,
        req: req
      };
    }

    if (req.mode === 'event') {
      const ev = G.STAGES.EVENTS.find(function (e) { return e.id === req.eventId; }) || G.STAGES.EVENTS[0];
      const idx = Math.max(0, Math.min(ev.stages.length - 1, (req.stage || 1) - 1));
      const stInfo = ev.stages[idx];
      const waves = [];
      for (let w = 0; w < 4; w++) {
        if (w === 3) {
          waves.push([scaleEnemy(G.ENEMY_MAP[ev.bossId], stInfo.lv + 2, 1.1, 1.0)]);
        } else {
          const list = [];
          for (let i = 0; i < 3; i++) {
            list.push(scaleEnemy(G.ENEMY_MAP[ev.mobs[(w + i) % ev.mobs.length]], stInfo.lv, 0.95, 0.95));
          }
          waves.push(list);
        }
      }
      return {
        mode: 'event',
        title: ev.name + '：' + stInfo.name,
        theme: ev.theme,
        isWb: false,
        lv: stInfo.lv,
        eventId: ev.id,
        stage: idx + 1,
        waves: waves,
        req: req
      };
    }

    if (req.mode === 'arena') {
      const rInfo = G.STAGES.ARENA_RANKS.find(function (r) { return r.rank === req.rank; }) || G.STAGES.ARENA_RANKS[0];
      const wave = rInfo.party.map(function (cid) { return scaleArenaHero(cid, rInfo.lv); });
      return {
        mode: 'arena',
        title: '大闘技場 ' + rInfo.name,
        theme: 'arena',
        isWb: false,
        lv: rInfo.lv,
        rank: rInfo.rank,
        waves: [wave],
        req: req
      };
    }

    if (req.mode === 'raid') {
      const rInfo = G.STAGES.RAIDS.find(function (r) { return r.id === req.raidId; }) || G.STAGES.RAIDS[0];
      const rLv = Math.max(1, Math.min(10, req.raidLv || 1));
      const lv = 24 + (rLv - 1) * 8;
      const boss = scaleEnemy(G.ENEMY_MAP[rInfo.bossId], lv, 0.85 + rLv * 0.14, 0.90 + rLv * 0.06);
      return {
        mode: 'raid',
        title: rInfo.name + ' Lv.' + rLv,
        theme: 'raid',
        isWb: false,
        lv: lv,
        raidId: rInfo.id,
        raidElement: rInfo.element,
        raidLv: rLv,
        waves: [[boss]],
        req: req
      };
    }

    if (req.mode === 'wb') {
      const wb = G.STAGES.WORLD_BOSSES.find(function (w) { return w.id === req.wbId; }) || G.STAGES.WORLD_BOSSES[0];
      const boss = scaleEnemy(G.ENEMY_MAP[wb.bossId], 65, 1.0, 1.0);
      return {
        mode: 'wb',
        title: wb.name,
        theme: 'raid',
        isWb: true,
        lv: 65,
        wbId: wb.id,
        wbRule: boss.wbRule,
        waves: [[boss]],
        req: req
      };
    }

    // Training Grounds (20 Categories x 3 Tiers: 初級/中級/上級)
    const tier = Math.max(1, Math.min(3, req.tier || 1));
    const lv = tier === 1 ? 10 : tier === 2 ? 34 : 62;
    const mobs = ['en_golem_arc', 'en_cyber_hound', 'en_frost_spirit', 'en_mecha_trooper', 'en_star_wyvern', 'en_astral_knight'];
    const waves = [];
    for (let w = 0; w < 3; w++) {
      waves.push([
        scaleEnemy(G.ENEMY_MAP[mobs[(w * 2) % mobs.length]], lv, 0.85, 0.85),
        scaleEnemy(G.ENEMY_MAP[mobs[(w * 2 + 1) % mobs.length]], lv, 0.85, 0.85),
        scaleEnemy(G.ENEMY_MAP[mobs[(w * 2 + 2) % mobs.length]], lv, 0.85, 0.85)
      ]);
    }
    return {
      mode: 'training',
      title: (req.trainingName || '鍛錬場') + (tier === 1 ? '(初級)' : tier === 2 ? '(中級)' : '(上級)'),
      theme: 'arena',
      isWb: false,
      lv: lv,
      filterType: req.filterType,
      filterVal: req.filterVal,
      waves: waves,
      req: req
    };
  }

  function rollGearRarity(lv, mode) {
    const r = Math.random();
    const bonus = (mode === 'wb' ? 0.24 : mode === 'raid' ? 0.16 : mode === 'arena' ? 0.14 : mode === 'event' ? 0.10 : 0) + lv * 0.0028;
    const score = r + bonus;
    if (score > 1.15) return 'MR';
    if (score > 1.04) return 'LR';
    if (score > 0.90) return 'UR';
    if (score > 0.72) return 'SSR';
    if (score > 0.48) return 'SR';
    if (score > 0.24) return 'R';
    return 'N';
  }

  function grantVictoryRewards(encounter, partyIds) {
    const st = G.State.get();
    const lv = encounter.lv || 1;
    const gold = Math.round(140 + lv * 26 + (encounter.mode === 'wb' ? 1200 : encounter.mode === 'raid' ? 500 : 0));
    const baseExp = Math.round(75 + lv * 24 + (encounter.mode === 'training' ? 120 : 0));
    const mats = Math.max(2, Math.round(2 + lv * 0.16 + (encounter.mode === 'training' ? 4 : 0)));
    let gems = 0;
    let tokens = 0;
    let firstClear = false;

    st.gold += gold;
    st.mats += mats;

    // Update progression & first-clear Gem bonuses
    if (encounter.mode === 'main') {
      const stageNum = (encounter.area - 1) * 10 + encounter.stage;
      if (stageNum > st.progress.mainCleared) {
        st.progress.mainCleared = stageNum;
        gems = encounter.stage === 10 ? 300 : 80;
        firstClear = true;
      }
    } else if (encounter.mode === 'event') {
      tokens = 25 + encounter.stage * 18;
      st.eventTokens[encounter.eventId] = (st.eventTokens[encounter.eventId] || 0) + tokens;
      if (encounter.stage > (st.progress.eventCleared[encounter.eventId] || 0)) {
        st.progress.eventCleared[encounter.eventId] = encounter.stage;
        gems = 120;
        firstClear = true;
      }
    } else if (encounter.mode === 'arena') {
      if (encounter.rank < st.progress.arenaRank) {
        st.progress.arenaRank = encounter.rank;
        gems = 220;
        firstClear = true;
      }
    } else if (encounter.mode === 'raid') {
      if (encounter.raidLv > (st.progress.raidCleared[encounter.raidElement] || 0)) {
        st.progress.raidCleared[encounter.raidElement] = encounter.raidLv;
        gems = 150;
        firstClear = true;
      }
    } else if (encounter.mode === 'wb') {
      if (!st.progress.wbCleared[encounter.wbId]) {
        st.progress.wbCleared[encounter.wbId] = true;
        gems = 400;
        firstClear = true;
      }
    }
    st.gems += gems;

    // EXP + SaGa-style direct post-battle stat growth (NO "ピコン!" popup!)
    const growthLogs = [];
    for (let i = 0; i < partyIds.length; i++) {
      const cid = partyIds[i];
      const def = G.CHAR_MAP[cid];
      const owned = st.ownedChars[cid];
      if (!def || !owned) continue;

      let mult = 1;
      if (encounter.mode === 'training' && encounter.filterType && def[encounter.filterType] === encounter.filterVal) {
        mult = 2;
      }
      const lvUp = G.State.addExpToChar(cid, baseExp * mult);

      const statGains = [];
      const chance = Math.min(0.85, (0.36 + lv * 0.004) * mult);
      if (Math.random() < chance) { const g = 8 + Math.floor(Math.random() * 14); owned.grow.hp += g; statGains.push('HP+' + g); }
      if (Math.random() < chance * 0.7) { const g = 1 + Math.floor(Math.random() * 3); owned.grow.atk += g; statGains.push('攻+' + g); }
      if (Math.random() < chance * 0.7) { const g = 1 + Math.floor(Math.random() * 3); owned.grow.mag += g; statGains.push('魔+' + g); }
      if (Math.random() < chance * 0.6) { const g = 1 + Math.floor(Math.random() * 2); owned.grow.def += g; statGains.push('防+' + g); }
      if (Math.random() < chance * 0.5) { const g = 1 + Math.floor(Math.random() * 2); owned.grow.mdef += g; statGains.push('魔防+' + g); }
      if (Math.random() < chance * 0.35) { owned.grow.spd += 1; statGains.push('速+1'); }

      if (lvUp > 0 || statGains.length > 0) {
        growthLogs.push({ name: def.name, lvUp: lvUp, lv: owned.lv, gains: statGains });
      }
    }

    // Equipment Drops + Auto-Sell
    let pool = [];
    if (encounter.mode === 'main') {
      const prefix = 'eq_a' + encounter.area + '_';
      pool = G.GEAR_TEMPLATES.filter(function (t) { return t.id.indexOf(prefix) === 0; });
    } else if (encounter.mode === 'event') {
      pool = G.GEAR_TEMPLATES.filter(function (t) { return t.tier === 'event'; });
    } else if (encounter.mode === 'raid') {
      pool = G.GEAR_TEMPLATES.filter(function (t) { return t.tier === 'raid'; });
    } else if (encounter.mode === 'arena') {
      pool = G.GEAR_TEMPLATES.filter(function (t) { return t.tier === 'arena'; });
    } else if (encounter.mode === 'wb') {
      pool = G.GEAR_TEMPLATES.filter(function (t) { return t.tier === 'wb'; });
    } else {
      const areaCap = Math.max(1, Math.min(6, Math.floor(st.progress.mainCleared / 10) + 1));
      pool = G.GEAR_TEMPLATES.filter(function (t) { return t.tier === 'normal' && t.dropAreaOrder <= areaCap; });
    }

    const dropCount = encounter.mode === 'wb' ? 3 : encounter.mode === 'raid' ? 2 : (Math.random() < 0.85 ? 1 : 2);
    const drops = [];
    let autoSoldCount = 0;
    let autoSoldGold = 0;

    for (let i = 0; i < dropCount && pool.length > 0; i++) {
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      const rarity = rollGearRarity(lv, encounter.mode);
      const res = G.State.addLootGear(tpl.id, rarity, true);
      if (res) {
        if (res.sold) {
          autoSoldCount++;
          autoSoldGold += res.gold;
        } else {
          drops.push({ name: tpl.name, rarity: rarity, slot: tpl.slot });
        }
      }
    }

    G.State.scheduleSave();
    return {
      victory: true,
      gold: gold,
      exp: baseExp,
      mats: mats,
      gems: gems,
      tokens: tokens,
      firstClear: firstClear,
      drops: drops,
      autoSoldCount: autoSoldCount,
      autoSoldGold: autoSoldGold,
      growthLogs: growthLogs
    };
  }

  G.Content = {
    getUnlocks,
    buildEncounter,
    grantVictoryRewards
  };
})(window.G = window.G || {});
