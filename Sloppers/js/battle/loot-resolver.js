window.Sloppers.define("battle/loot-resolver", function (get) {
  "use strict";

  const C = get("data/constants");
  const schema = get("core/save-schema");
  const storage = get("core/storage");
  const roster = get("data/roster-index");
  const eqTpl = get("data/equip-templates");
  const coresData = get("data/cores");
  const rng = get("core/rng");

  const RARITY_RANK = { NONE: -1, N: 0, R: 1, SR: 2, SSR: 3, UR: 4, LR: 5, MR: 6 };

  function rollRarity(tier) {
    const t = Math.max(0, Math.min(6, tier || 0));
    const r = rng.next();
    // 段階が上がるほど高レア率が向上しつつハクスラ上振れあり
    const weights = [
      [0.45, 0.33, 0.16, 0.05, 0.008, 0.002, 0.000],
      [0.24, 0.34, 0.26, 0.12, 0.032, 0.007, 0.001],
      [0.10, 0.22, 0.30, 0.24, 0.105, 0.030, 0.005],
      [0.03, 0.10, 0.22, 0.32, 0.220, 0.090, 0.020],
      [0.00, 0.04, 0.12, 0.26, 0.320, 0.200, 0.060],
      [0.00, 0.00, 0.05, 0.18, 0.320, 0.300, 0.150],
      [0.00, 0.00, 0.00, 0.10, 0.260, 0.380, 0.260]
    ][t];
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i];
      if (r <= acc) return C.RARITY_LIST[i];
    }
    return C.RARITY_LIST[Math.min(6, t)];
  }

  function grantCharOrShards(saveState, charId, lootLog, sourceLabel) {
    if (!roster.BY_ID[charId]) return;
    if (!saveState.chars[charId]) {
      saveState.chars[charId] = schema.createEmptyCharState(false);
    }
    const cs = saveState.chars[charId];
    if (!cs.owned) {
      cs.owned = true;
      lootLog.charsNew.push({ charId: charId, label: sourceLabel });
    } else {
      cs.shards += 50;
      lootLog.shards[charId] = (lootLog.shards[charId] || 0) + 50;
      lootLog.charsDup.push({ charId: charId, shards: 50, label: sourceLabel });
    }
  }

  function shouldAutoSellEquip(saveState, eq) {
    // 1,500枠超過時はすべて自動売却（Round 13 確定）
    if (saveState.equips.length >= schema.MAX_EQUIPS) {
      return { sell: true, reason: "枠上限超過" };
    }
    const filter = saveState.autoSell || { maxRarity: "NONE", protectUnowned: true };
    const limitRank = RARITY_RANK[filter.maxRarity];
    if (limitRank === undefined || limitRank < 0) return { sell: false };
    const eqRank = RARITY_RANK[eq.rarity] || 0;
    if (eqRank > limitRank) return { sell: false };
    if (filter.protectUnowned && (!saveState.chars[eq.charId] || !saveState.chars[eq.charId].owned)) {
      return { sell: false };
    }
    return { sell: true, reason: "自動売却フィルタ" };
  }

  function stageRewards(stage, diff) {
    const mult = diff.rewardMult || 1;
    if (stage.mode === "main") {
      return {
        gold: Math.round((450 + stage.chapter * 240) * mult),
        expChip: Math.max(2, Math.round((3 + stage.chapter * 1.4) * mult)),
        limitCore: stage.stageNo >= 4 || diff.id !== "normal"
          ? Math.max(1, Math.round(stage.chapter * 0.4 * mult)) : 0
      };
    }
    if (stage.mode === "event") {
      return {
        eventToken: Math.round((24 + stage.stageNo * 8) * mult),
        gold: Math.round(700 * mult),
        skillBook: Math.max(2, Math.round(3 * mult))
      };
    }
    return {};
  }

  function resolveVictoryLoot(saveState, stage, diff, summary) {
    const loot = {
      currencies: {},
      materials: {},
      shards: {},
      charsNew: [],
      charsDup: [],
      equipsKept: [],
      equipsSold: [],
      autoSellGold: 0,
      autoSellDust: 0,
      cores: [],
      wbGrade: summary.wbGrade || null,
      wbScore: summary.wbScore || 0
    };

    function addCur(k, n) {
      if (n <= 0) return;
      saveState.currencies[k] = (saveState.currencies[k] || 0) + n;
      loot.currencies[k] = (loot.currencies[k] || 0) + n;
    }

    function addMat(k, n) {
      if (n <= 0) return;
      saveState.materials[k] = (saveState.materials[k] || 0) + n;
      loot.materials[k] = (loot.materials[k] || 0) + n;
    }

    function dropEquip(charIdPool, tier, count) {
      const slots = ["weapon", "armor", "acc"];
      for (let i = 0; i < count; i++) {
        const cid = rng.pick(charIdPool) || "c_n_01";
        const slot = rng.pick(slots);
        const rar = rollRarity(tier);
        const uid = storage.nextUid("eq");
        const eq = eqTpl.createEquipInstance(uid, cid, slot, rar);
        const chk = shouldAutoSellEquip(saveState, eq);
        if (chk.sell) {
          const rd = C.RARITIES[eq.rarity] || C.RARITIES.N;
          saveState.currencies.gold += rd.sellGold;
          saveState.currencies.coreDust += rd.sellDust;
          loot.autoSellGold += rd.sellGold;
          loot.autoSellDust += rd.sellDust;
          loot.equipsSold.push({ charId: eq.charId, slot: eq.slot, rarity: eq.rarity, reason: chk.reason });
        } else {
          saveState.equips.push(eq);
          loot.equipsKept.push(eq);
        }
      }
    }

    function dropCore(tier, count) {
      for (let i = 0; i < count; i++) {
        const cDef = rng.pick(coresData.ALL);
        const rar = rollRarity(tier);
        if (saveState.cores.length >= schema.MAX_CORES) {
          const rd = C.RARITIES[rar] || C.RARITIES.N;
          addCur("coreDust", rd.sellDust * 2);
          continue;
        }
        const ci = { uid: storage.nextUid("co"), coreId: cDef.id, rarity: rar, lv: 1, locked: false };
        saveState.cores.push(ci);
        loot.cores.push(ci);
      }
    }

    // 完全フラット全210種（全70体×3部位）均等ドロップ（鍛造廃止後の純粋ハクスラ仕様）
    const allIds = roster.ALL.map(function (c) { return c.id; });
    const eqPool = allIds;
    const rewards = stageRewards(stage, diff || { id: "normal" });
    const rMult = (diff && diff.rewardMult) || stage.rewardMult || 1;

    // 遭遇敵を図鑑登録
    if (Array.isArray(summary.seenEnemyIds)) {
      for (let i = 0; i < summary.seenEnemyIds.length; i++) {
        saveState.progress.seenEnemies[summary.seenEnemyIds[i]] = true;
      }
    }

    if (stage.mode === "main") {
      const clearKey = stage.id + "_" + (diff ? diff.id : "normal");
      const firstTime = !saveState.progress.mainCleared[stage.id];
      saveState.progress.mainCleared[stage.id] = true;
      saveState.progress.mainCleared[clearKey] = true;

      addCur("gold", rewards.gold);
      addMat("expChip", rewards.expChip);
      if (rewards.limitCore) addMat("limitCore", rewards.limitCore);
      if (firstTime && stage.firstClearChar) {
        grantCharOrShards(saveState, stage.firstClearChar, loot, "初回進行報酬");
      }
      if (stage.shardChar && rng.chance(0.68)) {
        const qty = Math.max(1, Math.round(2 * rMult));
        if (!saveState.chars[stage.shardChar]) saveState.chars[stage.shardChar] = schema.createEmptyCharState(false);
        saveState.chars[stage.shardChar].shards += qty;
        loot.shards[stage.shardChar] = (loot.shards[stage.shardChar] || 0) + qty;
      }
      if (diff && diff.id === "extreme" && stage.extremeShardChar && rng.chance(0.55)) {
        if (!saveState.chars[stage.extremeShardChar]) saveState.chars[stage.extremeShardChar] = schema.createEmptyCharState(false);
        saveState.chars[stage.extremeShardChar].shards += 2;
        loot.shards[stage.extremeShardChar] = (loot.shards[stage.extremeShardChar] || 0) + 2;
      }
      if (stage.rareDropChar && rng.chance(diff.dropCharRate || 0.004)) {
        grantCharOrShards(saveState, stage.rareDropChar, loot, "青天井ドロップ");
      }
      const eqTier = Math.min(6, Math.floor(stage.chapter / 2.4) + (diff ? diff.equipTier : 0));
      dropEquip(eqPool, eqTier, rng.chance(0.55) ? 2 : 1);
      if (rng.chance(0.22)) dropCore(Math.max(0, eqTier - 1), 1);

    } else if (stage.mode === "event") {
      saveState.progress.eventCleared[stage.id] = true;
      saveState.progress.eventCleared[stage.id + "_" + diff.id] = true;
      addCur("eventToken", rewards.eventToken);
      addCur("gold", rewards.gold);
      addMat("skillBook", rewards.skillBook);
      if (stage.rareDropChar && rng.chance(diff.dropCharRate || 0.005)) {
        grantCharOrShards(saveState, stage.rareDropChar, loot, "青天井ドロップ");
      }
      const eqTier = Math.min(6, 1 + (diff ? diff.equipTier : 0));
      dropEquip(eqPool, eqTier, 2);
      if (rng.chance(0.45)) dropCore(eqTier, 1);

    } else if (stage.mode === "raid") {
      saveState.progress.raidCleared[stage.id] = true;
      addCur("raidSeal", Math.round(28 * rMult));
      addCur("gold", Math.round(800 * rMult));
      addMat(stage.awakeMat, Math.max(2, Math.round(3 * rMult)));
      addMat("starCrystal", Math.max(1, Math.round(1.5 * rMult)));
      // 専用装備は全70体×3部位（210種）完全フラット均等ドロップ
      dropEquip(eqPool, stage.equipTier || 2, 2);
      if (stage.rareDropChar && rng.chance(stage.dropCharRate || 0.008)) {
        grantCharOrShards(saveState, stage.rareDropChar, loot, "青天井ドロップ");
      }
      if (rng.chance(0.35)) dropCore(stage.equipTier || 2, 1);

    } else if (stage.mode === "training") {
      saveState.progress.trainingCleared[stage.id] = true;
      addCur("trainMark", Math.round(24 * rMult));
      addCur("gold", Math.round(600 * rMult));
      addMat(stage.rewardMat, Math.max(2, Math.round(3 * rMult)));
      addMat("expChip", Math.max(3, Math.round(4 * rMult)));
      dropEquip(eqPool, Math.min(6, stage.tier), 1);

    } else if (stage.mode === "arena") {
      addCur("arenaMedal", stage.medalReward || 24);
      addCur("reforgeOre", stage.oreReward || 6);
      addCur("gold", Math.round((stage.medalReward || 24) * 35));
      dropEquip(eqPool, 2, 1);
      if (rng.chance(0.4)) dropCore(2, 1);

    } else if (stage.mode === "wb") {
      const g = summary.wbGrade;
      const prev = saveState.progress.wbBestScore[stage.id] || 0;
      if (summary.wbScore > prev) {
        saveState.progress.wbBestScore[stage.id] = summary.wbScore;
      }
      if (g) {
        addCur("wbCrest", g.wbCrest);
        addCur("refineStone", g.refineStone);
        addMat("transcendOrb", g.transcendOrb);
        addCur("gold", g.wbCrest * 50);
        dropCore(g.coreTier, g.coreTier >= 5 ? 2 : 1);
        dropEquip(eqPool, g.coreTier, 2);
      }
    }

    storage.scheduleSave();
    return loot;
  }

  return {
    stageRewards: stageRewards,
    resolveVictoryLoot: resolveVictoryLoot,
    rollRarity: rollRarity
  };
});
