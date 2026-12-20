window.Sloppers.define("ui/screen-sortie", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const roster = get("data/roster-index");
  const growth = get("data/growth-tables");
  const mainData = get("data/stages-main");
  const evData = get("data/stages-events");
  const raidData = get("data/stages-raid");
  const trainData = get("data/stages-training");
  const wbData = get("data/stages-worldboss");
  const arenaData = get("data/arena-presets");
  const exData = get("data/exchanges");
  const coresData = get("data/cores");
  const schema = get("core/save-schema");
  const plates = get("ui/plate-renderer");
  const rng = get("core/rng");

  const uiState = {
    tab: "main",
    mainChapter: 1,
    mainDiffIdx: 0,
    mainStageId: "m_1_1",
    eventId: "ev_1",
    eventDiffIdx: 0,
    eventStageId: "ev_1_1",
    raidEl: "fire",
    raidStageId: "raid_fire_1",
    trainCat: "rarity",
    trainRestrId: "tr_rarity_N",
    trainStageId: "tr_rarity_N_1",
    wbId: "wb_fire",
    arenaBand: "mid",
    arenaArch: "any",
    arenaOpponents: [],
    arenaSelIdx: 0,
    exchangeShop: "all"
  };

  let topElRef = null;
  let botElRef = null;

  function getActivePartyForMode(save, modeKey, isWb, restriction) {
    if (isWb) {
      const mem = save.parties.modeMemory[modeKey];
      if (mem && mem.some(Boolean)) return mem;
      return save.parties.wbPresets[save.parties.activeWbIdx].ids;
    }
    const mem = save.parties.modeMemory[modeKey];
    if (mem && mem.some(Boolean)) {
      if (!restriction || mem.every(function (id) { return !id || trainData.isCharAllowed(roster.BY_ID[id], restriction); })) {
        return mem;
      }
    }
    return save.parties.normalPresets[save.parties.activeNormalIdx].ids;
  }

  function autoRecommendParty(save, modeKey, isWb, restriction, targetEl) {
    const owned = roster.ALL.filter(function (ch) {
      if (!save.chars[ch.id] || !save.chars[ch.id].owned) return false;
      if (restriction && !trainData.isCharAllowed(ch, restriction)) return false;
      return true;
    });
    owned.sort(function (a, b) {
      const pa = growth.computeCharStats(save, a.id).power * (targetEl ? C.elementMultiplier(a.element, targetEl) : 1);
      const pb = growth.computeCharStats(save, b.id).power * (targetEl ? C.elementMultiplier(b.element, targetEl) : 1);
      return pb - pa;
    });
    const maxSize = isWb ? 8 : 4;
    const picked = [];
    for (let i = 0; i < maxSize; i++) picked.push(owned[i] ? owned[i].id : null);
    save.parties.modeMemory[modeKey] = picked;
    if (!restriction) {
      if (isWb) save.parties.wbPresets[save.parties.activeWbIdx].ids = picked.slice();
      else save.parties.normalPresets[save.parties.activeNormalIdx].ids = picked.slice();
    }
    storage.scheduleSave();
    return picked;
  }

  function getSelectedBattleContext(save) {
    if (uiState.tab === "main") {
      const st = mainData.BY_ID[uiState.mainStageId] || mainData.STAGES[0];
      const diff = mainData.DIFFICULTIES[uiState.mainDiffIdx] || mainData.DIFFICULTIES[0];
      return { stage: st, diff: diff, modeKey: "main", isWb: false, restriction: null, party: getActivePartyForMode(save, "main", false, null), recPower: Math.round(st.recPowerBase * diff.scale) };
    }
    if (uiState.tab === "event") {
      const st = evData.BY_ID[uiState.eventStageId] || evData.STAGES[0];
      const diff = evData.DIFFICULTIES[uiState.eventDiffIdx] || evData.DIFFICULTIES[0];
      return { stage: st, diff: diff, modeKey: "event", isWb: false, restriction: null, party: getActivePartyForMode(save, "event", false, null), recPower: Math.round(st.recPowerBase * diff.scale) };
    }
    if (uiState.tab === "raid") {
      const st = raidData.BY_ID[uiState.raidStageId] || raidData.STAGES[0];
      const modeKey = "raid_" + st.element;
      return { stage: st, diff: { id: "raid", name: "段階" + st.tier, scale: 1, rewardMult: st.rewardMult, dropCharRate: st.dropCharRate, equipTier: st.equipTier }, modeKey: modeKey, isWb: false, restriction: null, party: getActivePartyForMode(save, modeKey, false, null), recPower: st.recPowerBase };
    }
    if (uiState.tab === "training") {
      const st = trainData.BY_ID[uiState.trainStageId] || trainData.STAGES[0];
      const modeKey = "tr_" + st.restriction.id;
      return { stage: st, diff: { id: "tr", name: "段階" + st.tier, scale: 1, rewardMult: st.rewardMult }, modeKey: modeKey, isWb: false, restriction: st.restriction, party: getActivePartyForMode(save, modeKey, false, st.restriction), recPower: st.recPowerBase };
    }
    if (uiState.tab === "wb") {
      const st = wbData.BY_ID[uiState.wbId] || wbData.BOSSES[0];
      const modeKey = "wb_" + st.element;
      return { stage: st, diff: { id: "wb", name: "無限", scale: 1, rewardMult: 1 }, modeKey: modeKey, isWb: true, restriction: null, party: getActivePartyForMode(save, modeKey, true, null), recPower: st.recPowerBase };
    }
    if (uiState.tab === "arena") {
      if (uiState.arenaOpponents.length === 0) {
        const pIds = getActivePartyForMode(save, "arena", false, null);
        uiState.arenaOpponents = arenaData.searchOpponents(growth.computePartyPower(save, pIds), uiState.arenaBand, uiState.arenaArch);
      }
      const opp = uiState.arenaOpponents[uiState.arenaSelIdx] || uiState.arenaOpponents[0];
      return { stage: opp, diff: { id: "arena", name: opp.bandName, scale: 1, rewardMult: 1 }, modeKey: "arena", isWb: false, restriction: null, party: getActivePartyForMode(save, "arena", false, null), recPower: opp.recPowerBase };
    }
    return null;
  }

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");

    if (uiState.tab === "exchange") {
      const head = dom.el("div", "top-head");
      head.append(dom.el("div", "top-title", "統合交換所・保有通貨"), dom.el("span", "top-sub", "専用通貨で確定交換"));
      const curGrid = dom.el("div", "top-kv-grid");
      ["arenaMedal", "raidSeal", "trainMark", "eventToken", "wbCrest", "gold", "reforgeOre", "refineStone", "coreDust"].forEach(function (k) {
        curGrid.appendChild(dom.kvBox(C.CURRENCY_INFO[k].name, mf.fmt(save.currencies[k] || 0)));
      });
      const note = dom.el("div", "panel-tight row-meta", "闘技場・レイド・鍛錬場・イベント・WBの各専用通貨で、交換限定16キャラや精錬/再鍛造素材・MRコアを確定入手できます。");
      wrap.append(head, curGrid, note);
      topElRef.appendChild(wrap);
      return;
    }

    if (uiState.tab === "autosell") {
      const head = dom.el("div", "top-head");
      head.append(dom.el("div", "top-title", "出撃・自動売却フィルタ状態"), dom.el("span", "top-sub tnum", "装備枠 " + mf.fmt(save.equips.length) + " / " + mf.fmt(schema.MAX_EQUIPS)));
      const f = save.autoSell;
      const kv = dom.el("div", "top-kv-grid");
      kv.append(
        dom.kvBox("自動分解ライン", f.maxRarity === "NONE" ? "OFF（全保管）" : f.maxRarity + "以下を分解", f.maxRarity === "NONE" ? "" : "stat-accent"),
        dom.kvBox("未所持キャラ保護", f.protectUnowned ? "保護 ON" : "保護 OFF", f.protectUnowned ? "stat-pos" : "stat-warn"),
        dom.kvBox("1,500枠超過時", "自動で全分解", "stat-pos")
      );
      const usageBox = dom.el("div", "power-compare-bar");
      const uLine = dom.el("div", "row-line");
      uLine.append(dom.el("span", "kv-label", "装備保管枠使用率"), dom.el("span", "kv-val tnum", mf.fmt(save.equips.length) + " / " + mf.fmt(schema.MAX_EQUIPS)));
      usageBox.append(uLine, dom.meterBar(save.equips.length / schema.MAX_EQUIPS, save.equips.length > 1350 ? "meter-fill-warn" : "meter-fill-info"));
      const note = dom.el("div", "panel-tight row-meta", "周回中に条件へ該当した装備はクレジット＋コア結晶粉へ自動分解され、自動周回・最終リザルトの「自動売却」タブへ全件集計されます。");
      wrap.append(head, kv, usageBox, note);
      topElRef.appendChild(wrap);
      return;
    }

    const ctx = getSelectedBattleContext(save);
    if (!ctx) return;

    const head = dom.el("div", "top-head");
    const waveTag = ctx.stage.mode === "main" || ctx.stage.mode === "event" ? "4WAVE / " + ctx.diff.name : (ctx.isWb ? "1WAVE / HP∞" : (ctx.stage.mode === "arena" ? "模擬戦 / BREAKなし" : "1WAVE"));
    const titleLeft = dom.el("div", "row-left");
    if (ctx.stage.element) titleLeft.appendChild(dom.elChip(C, ctx.stage.element));
    titleLeft.appendChild(dom.el("span", "top-title", ctx.stage.name));
    head.append(titleLeft, dom.el("span", "top-sub", waveTag));

    // 視覚的な戦力比較メーター（現在戦力 vs 推奨戦力）
    const partyPower = growth.computePartyPower(save, ctx.party);
    const ratio = partyPower / Math.max(1, ctx.recPower);
    const stabText = ratio >= 1.15 ? "盤石" : (ratio >= 0.90 ? "適正" : "戦力不足");
    const stabCls = ratio >= 1.15 ? "stat-pos" : (ratio >= 0.90 ? "stat-accent" : "stat-warn");
    const meterCls = ratio >= 1.15 ? "meter-fill-good" : (ratio >= 0.90 ? "" : "meter-fill-bad");

    const powBar = dom.el("div", "power-compare-bar");
    const pRow = dom.el("div", "row-line");
    pRow.append(
      dom.el("span", "row-meta tnum", "現在戦力 " + mf.fmt(partyPower) + " / 推奨 " + mf.fmt(ctx.recPower)),
      dom.el("span", "row-meta " + stabCls, "判定：" + stabText)
    );
    powBar.append(pRow, dom.meterBar(Math.min(1, ratio), meterCls));

    // 獲得・制限・WBハイスコア情報
    const infoBox = dom.el("div", "panel-tight list-stack");
    infoBox.style.gap = "2px";
    if (ctx.restriction) {
      const validIds = ctx.party.filter(function (id) { return id && trainData.isCharAllowed(roster.BY_ID[id], ctx.restriction); });
      const ok = validIds.length > 0 && ctx.party.every(function (id) { return !id || trainData.isCharAllowed(roster.BY_ID[id], ctx.restriction); });
      infoBox.appendChild(dom.el("div", "row-meta " + (ok ? "stat-pos" : "stat-neg"), "制限：" + ctx.restriction.ruleText + "（" + (ok ? "適合OK" : "編成不適合") + "）"));
    }
    if (ctx.isWb) {
      const best = save.progress.wbBestScore[ctx.stage.id] || 0;
      infoBox.appendChild(dom.el("div", "row-meta tnum stat-accent", "8人編成・10行動毎フェーズ強化 ／ 自己最高: " + mf.fmt(best)));
    }
    const drops = [];
    if (ctx.stage.firstClearChar && !save.progress.mainCleared[ctx.stage.id]) {
      const fc = roster.BY_ID[ctx.stage.firstClearChar];
      if (fc) drops.push("初回加入:[" + fc.rarity + "]" + fc.name);
    }
    if (ctx.stage.shardChar) {
      const sc = roster.BY_ID[ctx.stage.shardChar];
      if (sc) drops.push("欠片:" + sc.name);
    }
    if (ctx.stage.extremeShardChar && ctx.diff.id === "extreme") {
      const ec = roster.BY_ID[ctx.stage.extremeShardChar];
      if (ec) drops.push("極限欠片:" + ec.name);
    }
    if (ctx.stage.rareDropChar) {
      const rc = roster.BY_ID[ctx.stage.rareDropChar];
      const ratePct = ((ctx.diff.dropCharRate || 0.005) * 100).toFixed(1) + "%";
      if (rc) drops.push("青天井:[" + rc.rarity + "]" + rc.name + "(" + ratePct + ")");
    }
    if (ctx.stage.mode === "arena") {
      drops.push("闘技メダル+" + ctx.stage.medalReward + " / 再鍛造鉱+" + ctx.stage.oreReward);
    } else if (ctx.stage.mode === "raid") {
      drops.push(C.MATERIAL_INFO[ctx.stage.awakeMat].name + " / 属性高レア装備 / 星結晶");
    } else if (ctx.stage.mode === "training") {
      drops.push(C.MATERIAL_INFO[ctx.stage.rewardMat].name + " / 鍛錬印 / 訓練チップ");
    } else if (ctx.stage.mode === "wb") {
      drops.push("極限精錬石 / 限界超越珠 / MR級コア / 討伐紋章");
    } else if (drops.length === 0) {
      drops.push("訓練チップ / 専用装備 / コア / 通貨");
    }
    infoBox.appendChild(dom.el("div", "row-meta", "獲得：" + drops.join("・")));

    // 出撃編成ミニプレート
    const pGrid = dom.el("div", ctx.isWb ? "ally-grid-8" : "ally-grid-4");
    for (let i = 0; i < ctx.party.length; i++) {
      const cid = ctx.party[i];
      if (cid && roster.BY_ID[cid]) {
        const ch = roster.BY_ID[cid];
        const st = growth.computeCharStats(save, cid);
        pGrid.appendChild(plates.createPartyMiniPlate(ch, save.chars[cid], st, ctx.isWb));
      } else {
        const empty = dom.el("div", "panel-tight row-meta", "空き枠");
        empty.style.textAlign = "center";
        pGrid.appendChild(empty);
      }
    }

    wrap.append(head, powBar, infoBox, pGrid);
    topElRef.appendChild(wrap);
  }

  function startBattle(save, autoLoop) {
    const ctx = getSelectedBattleContext(save);
    if (!ctx) return;
    const validIds = ctx.party.filter(Boolean);
    if (validIds.length === 0) {
      audio.playSe("error");
      bus.emit("toast", "出撃できるキャラが編成されていません");
      return;
    }
    if (ctx.restriction) {
      const allOk = validIds.every(function (id) { return trainData.isCharAllowed(roster.BY_ID[id], ctx.restriction); });
      if (!allOk) {
        audio.playSe("error");
        bus.emit("toast", "制限不適合です。「制限おすすめ」で編成してください");
        return;
      }
    }
    save.parties.modeMemory[ctx.modeKey] = ctx.party.slice();
    storage.scheduleSave();
    audio.playSe("confirm");
    bus.emit("navigate", {
      screen: "battle",
      params: {
        stage: ctx.stage,
        difficulty: ctx.diff,
        partyIds: validIds,
        autoLoop: Boolean(autoLoop),
        recPower: ctx.recPower,
        returnTab: uiState.tab
      }
    });
  }

  function renderBot(save) {
    dom.clear(botElRef);

    // 固定1段目：モード切替（2行4列コンパクト）
    const modeBar = dom.el("div", "subtab-bar");
    modeBar.style.display = "grid";
    modeBar.style.gridTemplateColumns = "repeat(4, 1fr)";
    modeBar.style.gridAutoFlow = "row";
    const tabs = [
      { id: "main", label: "メイン" },
      { id: "event", label: "イベント" },
      { id: "arena", label: "闘技場" },
      { id: "raid", label: "レイド" },
      { id: "training", label: "鍛錬場" },
      { id: "wb", label: "Wボス" },
      { id: "exchange", label: "交換所" },
      { id: "autosell", label: "自動売却" }
    ];
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      modeBar.appendChild(dom.btn(t.label, "subtab-btn" + (uiState.tab === t.id ? " is-active" : ""), function () {
        audio.playSe("tab");
        uiState.tab = t.id;
        renderAll(true);
      }));
    }
    botElRef.appendChild(modeBar);

    // 固定2段目：モード固有1行セレクタ（スクロール外なので320pxでもリストが即見える！）
    if (uiState.tab === "main") {
      const bar = dom.el("div", "control-bar");
      const chOpts = mainData.CHAPTERS.map(function (c) { return { value: c.ch, label: c.name }; });
      const chSel = dom.selectBox(chOpts, uiState.mainChapter, function (val) {
        audio.playSe("tap");
        uiState.mainChapter = Number(val);
        const first = mainData.STAGES.find(function (s) { return s.chapter === uiState.mainChapter; });
        if (first) uiState.mainStageId = first.id;
        renderAll(true);
      }, "章を選択");
      chSel.style.flex = "1 1 130px";
      const dOpts = mainData.DIFFICULTIES.map(function (d, idx) { return { value: idx, label: d.name }; });
      const dSel = dom.selectBox(dOpts, uiState.mainDiffIdx, function (val) {
        audio.playSe("tap");
        uiState.mainDiffIdx = Number(val);
        renderAll(false);
      }, "難易度を選択");
      bar.append(chSel, dSel);
      botElRef.appendChild(bar);
    } else if (uiState.tab === "event") {
      const bar = dom.el("div", "control-bar");
      const evSel = dom.selectBox(evData.EVENTS.map(function (e) { return { value: e.id, label: e.name }; }), uiState.eventId, function (val) {
        audio.playSe("tap");
        uiState.eventId = val;
        uiState.eventStageId = val + "_1";
        renderAll(true);
      }, "イベントを選択");
      evSel.style.flex = "1 1 120px";
      const dSel = dom.selectBox(evData.DIFFICULTIES.map(function (d, idx) { return { value: idx, label: d.name }; }), uiState.eventDiffIdx, function (val) {
        audio.playSe("tap");
        uiState.eventDiffIdx = Number(val);
        renderAll(false);
      }, "難易度");
      const exBtn = dom.btn("交換", "btn btn-compact", function () {
        audio.playSe("tab");
        uiState.exchangeShop = "event";
        uiState.tab = "exchange";
        renderAll(true);
      });
      bar.append(evSel, dSel, exBtn);
      botElRef.appendChild(bar);
    } else if (uiState.tab === "arena") {
      const bar = dom.el("div", "control-bar");
      const bSel = dom.selectBox(arenaData.BANDS.map(function (b) { return { value: b.id, label: b.name }; }), uiState.arenaBand, function (val) {
        audio.playSe("tap");
        uiState.arenaBand = val;
        const pp = growth.computePartyPower(save, getActivePartyForMode(save, "arena", false, null));
        uiState.arenaOpponents = arenaData.searchOpponents(pp, uiState.arenaBand, uiState.arenaArch);
        uiState.arenaSelIdx = 0;
        renderAll(true);
      }, "強さ帯");
      const aSel = dom.selectBox(arenaData.ARCHETYPES.map(function (a) { return { value: a.id, label: a.name }; }), uiState.arenaArch, function (val) {
        audio.playSe("tap");
        uiState.arenaArch = val;
        const pp = growth.computePartyPower(save, getActivePartyForMode(save, "arena", false, null));
        uiState.arenaOpponents = arenaData.searchOpponents(pp, uiState.arenaBand, uiState.arenaArch);
        uiState.arenaSelIdx = 0;
        renderAll(true);
      }, "相手傾向");
      const refBtn = dom.btn("検索更新", "btn btn-compact btn-primary", function () {
        audio.playSe("confirm");
        const pp = growth.computePartyPower(save, getActivePartyForMode(save, "arena", false, null));
        uiState.arenaOpponents = arenaData.searchOpponents(pp, uiState.arenaBand, uiState.arenaArch);
        uiState.arenaSelIdx = 0;
        renderAll(true);
      });
      const exBtn = dom.btn("交換", "btn btn-compact", function () {
        audio.playSe("tab");
        uiState.exchangeShop = "arena";
        uiState.tab = "exchange";
        renderAll(true);
      });
      bar.append(bSel, aSel, refBtn, exBtn);
      botElRef.appendChild(bar);
    } else if (uiState.tab === "raid") {
      const bar = dom.el("div", "control-bar");
      const rSel = dom.selectBox(raidData.RAID_BOSSES.map(function (rb) { return { value: rb.el, label: rb.name }; }), uiState.raidEl, function (val) {
        audio.playSe("tap");
        uiState.raidEl = val;
        uiState.raidStageId = "raid_" + val + "_1";
        renderAll(true);
      }, "属性レイド");
      rSel.style.flex = "1 1 150px";
      const exBtn = dom.btn("交換所", "btn btn-compact", function () {
        audio.playSe("tab");
        uiState.exchangeShop = "raid";
        uiState.tab = "exchange";
        renderAll(true);
      });
      bar.append(rSel, exBtn);
      botElRef.appendChild(bar);
    } else if (uiState.tab === "training") {
      const bar = dom.el("div", "control-bar");
      const catSel = dom.selectBox(trainData.CATEGORIES.map(function (c) { return { value: c.id, label: c.name }; }), uiState.trainCat, function (val) {
        audio.playSe("tap");
        uiState.trainCat = val;
        const first = trainData.RESTRICTIONS.find(function (r) { return r.cat === val; });
        if (first) { uiState.trainRestrId = first.id; uiState.trainStageId = first.id + "_1"; }
        renderAll(true);
      }, "制限カテゴリ");
      const rList = trainData.RESTRICTIONS.filter(function (r) { return r.cat === uiState.trainCat; });
      const rSel = dom.selectBox(rList.map(function (r) { return { value: r.id, label: r.name }; }), uiState.trainRestrId, function (val) {
        audio.playSe("tap");
        uiState.trainRestrId = val;
        uiState.trainStageId = val + "_1";
        renderAll(true);
      }, "詳細制限");
      rSel.style.flex = "1 1 100px";
      const recBtn = dom.btn("制限おすすめ", "btn btn-compact btn-good", function () {
        const ctx = getSelectedBattleContext(save);
        const picked = autoRecommendParty(save, ctx.modeKey, false, ctx.restriction, ctx.stage.element);
        if (!picked.some(Boolean)) { audio.playSe("error"); bus.emit("toast", "適合する所持キャラがいません"); }
        else { audio.playSe("confirm"); bus.emit("toast", "制限適合キャラを自動編成しました"); }
        renderAll(false);
      });
      bar.append(catSel, rSel, recBtn);
      botElRef.appendChild(bar);
    } else if (uiState.tab === "wb") {
      const bar = dom.el("div", "control-bar");
      bar.append(
        dom.btn("8人おすすめ編成", "btn btn-compact btn-good", function () {
          const ctx = getSelectedBattleContext(save);
          autoRecommendParty(save, ctx.modeKey, true, null, ctx.stage.element);
          audio.playSe("confirm");
          bus.emit("toast", "WB8人編成を自動最適化しました");
          renderAll(false);
        }),
        dom.btn("WB交換所", "btn btn-compact", function () {
          audio.playSe("tab");
          uiState.exchangeShop = "wb";
          uiState.tab = "exchange";
          renderAll(true);
        })
      );
      botElRef.appendChild(bar);
    } else if (uiState.tab === "exchange") {
      const bar = dom.el("div", "control-bar");
      const sOpts = [{ value: "all", label: "統合交換所（全通貨）" }].concat(exData.SHOPS.map(function (s) {
        return { value: s.id, label: s.name + "（所持:" + mf.fmt(save.currencies[s.currency] || 0) + "）" };
      }));
      const sSel = dom.selectBox(sOpts, uiState.exchangeShop, function (val) {
        audio.playSe("tap");
        uiState.exchangeShop = val;
        renderAll(true);
      }, "交換所切替");
      sSel.style.width = "100%";
      bar.appendChild(sSel);
      botElRef.appendChild(bar);
    }

    // スクロール領域（block要素の中にlist-stackを内包して縦圧縮バグを永久根絶）
    const scroll = dom.el("div", "scroll-area");
    const list = dom.el("div", "list-stack");
    scroll.appendChild(list);

    if (uiState.tab === "exchange") {
      const items = exData.getByShop(uiState.exchangeShop);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const curHave = save.currencies[it.currency] || 0;
        const canBuy = curHave >= it.cost;
        const curName = C.CURRENCY_INFO[it.currency] ? C.CURRENCY_INFO[it.currency].name : it.currency;
        const row = dom.el("div", "item-row");
        const l1 = dom.el("div", "row-line");
        l1.append(
          dom.el("span", "row-title", it.name),
          dom.el("span", "row-meta tnum " + (canBuy ? "stat-accent" : "stat-neg"), curName + " " + mf.fmt(it.cost))
        );
        const l2 = dom.el("div", "row-line");
        l2.append(
          dom.el("span", "row-meta", it.desc),
          dom.btn("交換する", "btn btn-compact " + (canBuy ? "btn-primary" : ""), function () {
            if ((save.currencies[it.currency] || 0) < it.cost) { audio.playSe("error"); return; }
            save.currencies[it.currency] -= it.cost;
            if (it.kind === "char") {
              if (!save.chars[it.charId]) save.chars[it.charId] = schema.createEmptyCharState(false);
              if (!save.chars[it.charId].owned) {
                save.chars[it.charId].owned = true;
                audio.playSe("drop_mythic");
                bus.emit("toast", roster.BY_ID[it.charId].name + " を仲間に迎えました");
              } else {
                save.chars[it.charId].shards += 50;
                audio.playSe("upgrade");
                bus.emit("toast", roster.BY_ID[it.charId].name + " の欠片 ×50 を獲得");
              }
            } else if (it.kind === "currency") {
              save.currencies[it.targetKey] = (save.currencies[it.targetKey] || 0) + it.qty;
              audio.playSe("upgrade");
              bus.emit("toast", it.name + " を交換しました");
            } else if (it.kind === "material") {
              save.materials[it.targetKey] = (save.materials[it.targetKey] || 0) + it.qty;
              audio.playSe("upgrade");
              bus.emit("toast", it.name + " を交換しました");
            } else if (it.kind === "coreBox") {
              const cDef = rng.pick(coresData.ALL);
              if (save.cores.length < schema.MAX_CORES) {
                save.cores.push({ uid: storage.nextUid("co"), coreId: cDef.id, rarity: it.rarity, lv: 1, locked: false });
                audio.playSe("drop_high");
                bus.emit("toast", "[" + it.rarity + "] " + cDef.name + " を獲得");
              } else {
                save.currencies.coreDust += 120;
                bus.emit("toast", "コア上限のためコア結晶粉 +120 へ変換");
              }
            }
            storage.saveNow();
            renderAll(false);
          }, { disabled: !canBuy })
        );
        row.append(l1, l2);
        list.appendChild(row);
      }
      botElRef.appendChild(scroll);
      return;
    }

    if (uiState.tab === "autosell") {
      const f = save.autoSell;
      const p1 = dom.el("div", "panel list-stack");
      p1.appendChild(dom.el("div", "row-title", "自動売却する最大レアリティ"));
      const grid = dom.el("div", "chip-grid");
      [
        { id: "NONE", label: "OFF(全保管)" }, { id: "N", label: "Nのみ" }, { id: "R", label: "R以下" },
        { id: "SR", label: "SR以下" }, { id: "SSR", label: "SSR以下" }, { id: "UR", label: "UR以下" }, { id: "LR", label: "LR以下" }
      ].forEach(function (o) {
        grid.appendChild(dom.btn(o.label, "chip-btn" + (f.maxRarity === o.id ? " is-active" : ""), function () {
          audio.playSe("tap");
          f.maxRarity = o.id;
          storage.scheduleSave();
          renderAll(false);
        }));
      });
      p1.appendChild(grid);

      const p2 = dom.el("div", "panel row-line");
      p2.append(
        dom.el("span", "row-title", "未所持キャラの専用装備は保護"),
        dom.btn(f.protectUnowned ? "保護 ON" : "保護 OFF", "btn btn-compact btn-fixed-lock " + (f.protectUnowned ? "btn-primary" : ""), function () {
          audio.playSe("tap");
          f.protectUnowned = !f.protectUnowned;
          storage.scheduleSave();
          renderAll(false);
        })
      );
      list.append(p1, p2);
      botElRef.appendChild(scroll);
      return;
    }

    if (uiState.tab === "main") {
      const stages = mainData.STAGES.filter(function (s) { return s.chapter === uiState.mainChapter; });
      const diff = mainData.DIFFICULTIES[uiState.mainDiffIdx];
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const cleared = Boolean(save.progress.mainCleared[st.id + "_" + diff.id]);
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (uiState.mainStageId === st.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.mainStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.elChip(C, st.element), dom.el("span", "row-title", st.name));
        if (st.firstClearChar && !save.progress.mainCleared[st.id]) {
          left.appendChild(dom.el("span", "st-badge st-buff", "初回加入"));
        }
        l1.append(left, dom.el("span", "row-meta tnum", (cleared ? "済 / " : "") + "推奨 " + mf.fmt(Math.round(st.recPowerBase * diff.scale))));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "event") {
      const stages = evData.STAGES.filter(function (s) { return s.eventId === uiState.eventId; });
      const diff = evData.DIFFICULTIES[uiState.eventDiffIdx];
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (uiState.eventStageId === st.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.eventStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        l1.append(dom.el("span", "row-title", st.name), dom.el("span", "row-meta tnum", "推奨 " + mf.fmt(Math.round(st.recPowerBase * diff.scale))));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "arena") {
      for (let i = 0; i < uiState.arenaOpponents.length; i++) {
        const opp = uiState.arenaOpponents[i];
        const row = dom.btn("", "item-row" + (uiState.arenaSelIdx === i ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.arenaSelIdx = i;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        l1.append(dom.el("span", "row-title", opp.name + "（" + opp.bandName + "）"), dom.el("span", "row-meta tnum", "戦力 " + mf.fmt(opp.recPowerBase)));
        const names = opp.memberIds.map(function (id) { return roster.BY_ID[id] ? roster.BY_ID[id].name : ""; }).join("・");
        row.append(l1, dom.el("div", "row-meta", "相手編成：" + names));
        list.appendChild(row);
      }
    } else if (uiState.tab === "raid") {
      const stages = raidData.STAGES.filter(function (s) { return s.element === uiState.raidEl; });
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (uiState.raidStageId === st.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.raidStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        l1.append(dom.el("span", "row-title", st.name), dom.el("span", "row-meta tnum", "推奨 " + mf.fmt(st.recPowerBase)));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "training") {
      const stages = trainData.STAGES.filter(function (s) { return s.restriction.id === uiState.trainRestrId; });
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (uiState.trainStageId === st.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.trainStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        l1.append(dom.el("span", "row-title", st.name), dom.el("span", "row-meta tnum", "推奨 " + mf.fmt(st.recPowerBase)));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "wb") {
      for (let i = 0; i < wbData.BOSSES.length; i++) {
        const wb = wbData.BOSSES[i];
        const best = save.progress.wbBestScore[wb.id] || 0;
        const row = dom.btn("", "item-row el-stripe el-" + wb.element + (uiState.wbId === wb.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.wbId = wb.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.elChip(C, wb.element), dom.el("span", "row-title", wb.name));
        l1.append(left, dom.el("span", "row-meta tnum", "最高 " + mf.fmt(best)));
        row.appendChild(l1);
        list.appendChild(row);
      }
    }

    botElRef.appendChild(scroll);

    const actionBar = dom.el("div", "sticky-action-bar");
    actionBar.append(
      dom.btn("単発出撃", "btn btn-primary", function () { startBattle(save, false); }),
      dom.btn("自動周回開始", "btn btn-good", function () { startBattle(save, true); })
    );
    botElRef.appendChild(actionBar);
  }

  function renderAll(resetScroll) {
    const save = storage.getState();
    renderTop(save);
    dom.preserveScroll(botElRef, function () {
      renderBot(save);
    }, Boolean(resetScroll));
  }

  function applyJumpParams(params) {
    if (!params) return;
    if (params.mode) uiState.tab = params.mode;
    if (params.shopId) uiState.exchangeShop = params.shopId;
    if (params.stageId) {
      if (mainData.BY_ID[params.stageId]) {
        uiState.tab = "main";
        uiState.mainChapter = mainData.BY_ID[params.stageId].chapter;
        uiState.mainStageId = params.stageId;
      } else if (evData.BY_ID[params.stageId]) {
        uiState.tab = "event";
        uiState.eventId = evData.BY_ID[params.stageId].eventId;
        uiState.eventStageId = params.stageId;
      } else if (raidData.BY_ID[params.stageId]) {
        uiState.tab = "raid";
        uiState.raidEl = raidData.BY_ID[params.stageId].element;
        uiState.raidStageId = params.stageId;
      }
    }
    if (params.mode === "raid" && params.sub) {
      uiState.raidEl = params.sub;
      uiState.raidStageId = "raid_" + params.sub + "_1";
    }
    if (params.mode === "training" && params.cat) {
      uiState.trainCat = params.cat;
      const found = trainData.RESTRICTIONS.find(function (r) { return r.cat === params.cat && r.key === params.sub; });
      if (found) { uiState.trainRestrId = found.id; uiState.trainStageId = found.id + "_1"; }
    }
  }

  return {
    mount: function (topEl, botEl, params) {
      topElRef = topEl;
      botElRef = botEl;
      applyJumpParams(params);
      renderAll(true);
    },
    unmount: function () {
      topElRef = null;
      botElRef = null;
    }
  };
});
