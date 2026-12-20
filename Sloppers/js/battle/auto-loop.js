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
      equipsSold: [],
      autoSellGold: 0,
      autoSellDust: 0,
      cores: [],
      highlights: [],
      recentFeed: []
    };

    function pushFeed(text) {
      session.recentFeed.unshift(text);
      if (session.recentFeed.length > 24) session.recentFeed.length = 24;
    }

    function recordRun(summary, loot) {
      session.runs++;
      session.totalElapsedSec += summary.elapsedSec || 0;
      session.hpRatioSum += summary.avgHpRatio || 0;

      if (!summary.victory) {
        session.losses++;
        pushFeed(session.runs + "周目：敗北（自動再戦継続）");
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
        session.highlights.push(tag);
        pushFeed(session.runs + "周目：" + tag);
      }
      for (let i = 0; i < loot.charsDup.length; i++) {
        const cd = loot.charsDup[i];
        session.charsDup.push(cd);
        const ch = roster.BY_ID[cd.charId];
        const tag = "[重複→欠片50] [" + ch.rarity + "] " + ch.name;
        session.highlights.push(tag);
        pushFeed(session.runs + "周目：" + tag);
      }
      for (let i = 0; i < loot.equipsKept.length; i++) {
        const eq = loot.equipsKept[i];
        session.equipsKept.push(eq);
        const ch = roster.BY_ID[eq.charId];
        const eName = eqTpl.getEquipName(eq.charId, eq.slot);
        if (eq.rarity === "LR" || eq.rarity === "MR") {
          const h = "[" + eq.rarity + "装備] " + (ch ? ch.name : "") + "・" + eName;
          session.highlights.push(h);
          pushFeed(session.runs + "周目：" + h);
        }
      }
      for (let i = 0; i < loot.equipsSold.length; i++) {
        session.equipsSold.push(loot.equipsSold[i]);
      }
      session.autoSellGold += loot.autoSellGold || 0;
      session.autoSellDust += loot.autoSellDust || 0;

      for (let i = 0; i < loot.cores.length; i++) {
        const ci = loot.cores[i];
        session.cores.push(ci);
        const def = coresData.BY_ID[ci.coreId];
        if (ci.rarity === "LR" || ci.rarity === "MR") {
          const h = "[" + ci.rarity + "コア] " + (def ? def.name : ci.coreId);
          session.highlights.push(h);
          pushFeed(session.runs + "周目：" + h);
        }
      }

      if (loot.charsNew.length === 0 && loot.equipsKept.length > 0) {
        const topEq = loot.equipsKept[0];
        const ch = roster.BY_ID[topEq.charId];
        pushFeed(session.runs + "周目勝利：[" + topEq.rarity + "]" + (ch ? ch.name : "") + "専用" + C.SLOT_LABELS[topEq.slot] + " ほか");
      } else if (loot.charsNew.length === 0) {
        pushFeed(session.runs + "周目勝利（自動売却 " + loot.equipsSold.length + "件）");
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
