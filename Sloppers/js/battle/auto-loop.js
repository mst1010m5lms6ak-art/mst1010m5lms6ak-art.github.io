window.Sloppers.define("battle/auto-loop", function (get) {
  "use strict";

  const C = get("data/constants");
  const roster = get("data/roster-index");
  const coresData = get("data/cores");
  const eqTpl = get("data/equip-templates");

  // 制限なし自動周回セッション（敗北時も継続・OFF判定で現在戦が最終周→専用最終リザルトへ）
  function createSession(stage, diff) {
    const session = {
      active: true,
      stage: stage,
      difficulty: diff,
      startedAt: Date.now(),
      runs: 0,
      wins: 0,
      losses: 0,
      totalElapsedSec: 0,
      hpRatioSum: 0,
      currencies: {},
      materials: {},
      shards: {},
      charsNew: [],
      charsDup: [],
      equipsKept: [],
      soldCount: 0,
      soldByRarity: {},
      overflowCount: 0,
      autoSellGold: 0,
      autoSellDust: 0,
      cores: [],
      highlights: [],
      highlightCount: 0,
      recentFeed: []
    };

    function addHighlight(text) {
      session.highlightCount++;
      session.highlights.unshift(text);
      if (session.highlights.length > 6) session.highlights.pop();
    }

    function pushFeed(text, level) {
      session.recentFeed.unshift({ text: text, level: level || "normal" });
      if (session.recentFeed.length > 24) session.recentFeed.length = 24;
    }

    function recordRun(summary, loot, saveState) {
      session.runs++;
      session.totalElapsedSec += summary.elapsedSec || 0;
      session.hpRatioSum += summary.avgHpRatio || 0;

      if (!summary.victory) {
        session.losses++;
        pushFeed(session.runs + "周目：敗北（自動再戦継続）", "normal");
        return;
      }

      session.wins++;
      if (!loot) return;

      const ck = Object.keys(loot.currencies);
      for (let i = 0; i < ck.length; i++) {
        session.currencies[ck[i]] = (session.currencies[ck[i]] || 0) + loot.currencies[ck[i]];
      }
      const mk = Object.keys(loot.materials);
      for (let i = 0; i < mk.length; i++) {
        session.materials[mk[i]] = (session.materials[mk[i]] || 0) + loot.materials[mk[i]];
      }
      const sk = Object.keys(loot.shards);
      for (let i = 0; i < sk.length; i++) {
        session.shards[sk[i]] = (session.shards[sk[i]] || 0) + loot.shards[sk[i]];
      }

      for (let i = 0; i < loot.charsNew.length; i++) {
        const cn = loot.charsNew[i];
        session.charsNew.push(cn);
        const ch = roster.BY_ID[cn.charId];
        const tag = "[新規加入] [" + ch.rarity + "] " + ch.name;
        addHighlight(tag);
        pushFeed(session.runs + "周目：" + tag, "mythic");
      }
      for (let i = 0; i < loot.charsDup.length; i++) {
        const cd = loot.charsDup[i];
        const prior = session.charsDup.find(function (item) { return item.charId === cd.charId; });
        if (prior) prior.shards += cd.shards;
        else session.charsDup.push({ charId: cd.charId, shards: cd.shards });
        const ch = roster.BY_ID[cd.charId];
        const tag = "[重複→欠片50] [" + ch.rarity + "] " + ch.name;
        addHighlight(tag);
        pushFeed(session.runs + "周目：" + tag, "hi");
      }

      let loggedSpecialEq = false;
      for (let i = 0; i < loot.equipsKept.length; i++) {
        const eq = loot.equipsKept[i];
        session.equipsKept.push(eq);
        const ch = roster.BY_ID[eq.charId];
        const eName = eqTpl.getEquipName(eq.charId, eq.slot);
        const isUnowned = Boolean(saveState && (!saveState.chars[eq.charId] || !saveState.chars[eq.charId].owned));
        const unownedTag = isUnowned ? "[未所持専用] " : "";
        if (eq.rarity === "LR" || eq.rarity === "MR") {
          const h = unownedTag + "[" + eq.rarity + "装備] " + (ch ? ch.name : "") + "・" + eName;
          addHighlight(h);
          pushFeed(session.runs + "周目：" + h, "mythic");
          loggedSpecialEq = true;
        } else if (eq.rarity === "SSR" || eq.rarity === "UR" || isUnowned) {
          pushFeed(session.runs + "周目：" + unownedTag + "[" + eq.rarity + "装備] " + (ch ? ch.name : "") + "・" + eName, "hi");
          loggedSpecialEq = true;
        }
      }
      for (let i = 0; i < loot.equipsSold.length; i++) {
        const sold = loot.equipsSold[i];
        session.soldCount++;
        if (sold.reason === "枠上限超過") session.overflowCount++;
        session.soldByRarity[sold.rarity] = (session.soldByRarity[sold.rarity] || 0) + 1;
      }
      if (loot.equipsSold.some(function (item) { return item.reason === "枠上限超過"; })) {
        pushFeed(session.runs + "周目：装備枠が満杯のため超過分を自動売却", "hi");
      }
      session.autoSellGold += loot.autoSellGold || 0;
      session.autoSellDust += loot.autoSellDust || 0;

      for (let i = 0; i < loot.cores.length; i++) {
        const ci = loot.cores[i];
        session.cores.push(ci);
        const def = coresData.BY_ID[ci.coreId];
        if (ci.rarity === "LR" || ci.rarity === "MR") {
          const h = "[" + ci.rarity + "コア] " + (def ? def.name : ci.coreId);
          addHighlight(h);
          pushFeed(session.runs + "周目：" + h, "mythic");
        } else if (ci.rarity === "SSR" || ci.rarity === "UR") {
          pushFeed(session.runs + "周目：[" + ci.rarity + "コア] " + (def ? def.name : ci.coreId), "hi");
        }
      }

      if (loot.charsNew.length === 0 && !loggedSpecialEq) {
        if (loot.equipsKept.length > 0) {
          const topEq = loot.equipsKept[0];
          const ch = roster.BY_ID[topEq.charId];
          pushFeed(session.runs + "周目勝利：[" + topEq.rarity + "]" + (ch ? ch.name : "") + "専用" + C.SLOT_LABELS[topEq.slot] + " ほか", "normal");
        } else {
          pushFeed(session.runs + "周目勝利（自動売却 " + loot.equipsSold.length + "件）", "normal");
        }
      }
    }

    function getStabilityInfo(partyPower, recPower) {
      if (session.runs === 0) {
        if (partyPower >= recPower * 1.15) return { label: "余裕", cls: "stat-pos" };
        if (partyPower >= recPower * 0.88) return { label: "適正", cls: "stat-accent" };
        return { label: "要注意", cls: "stat-warn" };
      }
      const winRate = session.wins / session.runs;
      const avgHp = session.hpRatioSum / session.runs;
      if (winRate >= 0.98 && avgHp >= 0.65) return { label: "盤石", cls: "stat-pos" };
      if (winRate >= 0.85) return { label: "安定", cls: "stat-pos" };
      if (winRate >= 0.50) return { label: "不安定", cls: "stat-warn" };
      return { label: "戦力不足", cls: "stat-neg" };
    }

    return {
      session: session,
      recordRun: recordRun,
      getStabilityInfo: getStabilityInfo
    };
  }

  return {
    createSession: createSession
  };
});
