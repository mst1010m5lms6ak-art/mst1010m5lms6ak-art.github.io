window.Sloppers.define("ui/screen-sortie", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const roster = get("data/roster-index");
  const enemiesData = get("data/enemies");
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

  function getWeaknessHint(elId) {
    if (elId === "fire") return "水有利 +35%";
    if (elId === "water") return "風有利 +35%";
    if (elId === "wind") return "炎有利 +35%";
    if (elId === "light") return "闇有利 +35%";
    if (elId === "dark") return "光有利 +35%";
    return "無属性等倍";
  }

  function collectStageEnemies(stage) {
    const out = [];
    const seen = Object.create(null);
    if (stage.mode === "arena" && Array.isArray(stage.memberIds)) {
      for (let i = 0; i < stage.memberIds.length; i++) {
        const ch = roster.BY_ID[stage.memberIds[i]];
        if (ch) out.push(ch);
      }
      return out;
    }
    if (Array.isArray(stage.waves)) {
      for (let w = 0; w < stage.waves.length; w++) {
        const wave = stage.waves[w];
        for (let i = 0; i < wave.length; i++) {
          const eid = wave[i];
          if (seen[eid]) continue;
          seen[eid] = true;
          const en = enemiesData.BY_ID[eid];
          if (en) out.push(en);
        }
      }
    }
    return out;
  }

  let previewObserver = null;

  function enemyEffects(enemy) {
    return Array.from(new Set((enemy.skills || []).map(function (skill) {
      return skill.ailment && C.AILMENTS[skill.ailment.id];
    }).filter(Boolean).map(function (effect) { return effect.name; })));
  }

  function showBriefing(save) {
    const ctx = getSelectedBattleContext(save);
    const syn = roster.evaluateSynergies(ctx.party.filter(Boolean));
    const lines = ["全員に適用 ／ シナジー " + syn.active.length + "件"];
    syn.active.forEach(function (s) { lines.push("◆ " + s.name, s.desc); });
    if (!syn.active.length) lines.push("同じ属性か種族の仲間を2人編成すると発動します。");
    lines.push("", "敵ごとの相性");
    collectStageEnemies(ctx.stage).forEach(function (e) {
      const effects = enemyEffects(e);
      lines.push("◆ " + e.name + "（" + C.ELEMENTS[e.element].name + "） " + getWeaknessHint(e.element),
        [e.breakMax ? "BREAK " + e.breakMax : "BREAKなし", effects.join("・")].filter(Boolean).join(" ／ "));
    });
    lines.push("", "主な報酬", rewardPreview(save, ctx).join(" ／ "), "専用装備は全210種から均等に抽選");
    get("ui/modal-confirm").open({ title: ctx.stage.name + " ／ 作戦詳細",
      body: lines.join("\n"), readOnly: true, cancelLabel: "閉じる" });
  }

  // 表示領域に応じて詳細行を減らす。全件は下段の作戦詳細で確認できる。
  function fitPreview(wrap) {
    wrap.classList.remove("dense", "compact", "minimal");
    const rows = Array.from(wrap.querySelectorAll(".syn-entry"));
    const more = wrap.querySelector(".syn-more");
    const over = function () { return wrap.scrollHeight > wrap.clientHeight; };
    rows.forEach(function (row) { row.hidden = false; });
    more.hidden = true;
    if (over()) wrap.classList.add("dense");
    for (let i = rows.length - 1; i >= 0 && over(); i--) {
      rows[i].hidden = true;
      more.hidden = false;
      more.textContent = "作戦詳細で残り" + (rows.length - i) + "件を確認";
    }
    if (over()) wrap.classList.add("compact");
    if (over()) wrap.classList.add("minimal");
  }

  function rewardPreview(save, ctx) {
    const drops = [];
    if (ctx.stage.firstClearChar && !save.progress.mainCleared[ctx.stage.id]) {
      const fc = roster.BY_ID[ctx.stage.firstClearChar];
      if (fc) drops.push("初回:[" + fc.rarity + "]" + fc.name);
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
      if (rc) drops.push("加入:[" + rc.rarity + "]" + rc.name + "(" + ratePct + ")");
    }
    if (ctx.stage.mode === "arena") {
      drops.push("メダル+" + ctx.stage.medalReward + " / 鉱+" + ctx.stage.oreReward + " / 専用装備×1");
    } else if (ctx.stage.mode === "raid") {
      drops.push(C.MATERIAL_INFO[ctx.stage.awakeMat].name + " / 星結晶 / 全210種装備");
    } else if (ctx.stage.mode === "training") {
      drops.push(C.MATERIAL_INFO[ctx.stage.rewardMat].name + " / 鍛錬印 / チップ");
    } else if (ctx.stage.mode === "wb") {
      drops.push("精錬石・超越珠・コア・紋章");
    } else {
      const r = get("battle/loot-resolver").stageRewards(ctx.stage, ctx.diff);
      if (r.expChip) drops.push("訓練チップ×" + r.expChip);
      if (r.limitCore) drops.push("上限突破核×" + r.limitCore);
      if (r.eventToken) drops.push("イベント証×" + r.eventToken, "戦術教本×" + r.skillBook);
      drops.push(mf.fmt(r.gold) + "クレジット");
    }

    return drops;
  }

  function renderTop(save) {
    if (previewObserver) previewObserver.disconnect();
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");

    if (uiState.tab === "exchange") {
      wrap.appendChild(dom.taperHead(["統合交換所・保有通貨"]));
      const curGrid = dom.el("div", "top-kv-grid");
      ["arenaMedal", "raidSeal", "trainMark", "eventToken", "wbCrest", "gold", "reforgeOre", "refineStone", "coreDust"].forEach(function (k) {
        curGrid.appendChild(dom.kvBox(C.CURRENCY_INFO[k].name, mf.fmt(save.currencies[k] || 0)));
      });
      const grow = dom.el("div", "top-grow");
      grow.appendChild(dom.el("div", "panel row-meta", "各モード専用通貨で交換限定16キャラ・極限精錬石・限界超越珠・再鍛造鉱・MR級コアを確定入手できます。所持済みキャラは自動で欠片50個に変換されます。"));
      wrap.append(curGrid, grow);
      topElRef.appendChild(wrap);
      return;
    }

    if (uiState.tab === "autosell") {
      wrap.appendChild(dom.taperHead(["自動売却フィルタ状態"]));
      const f = save.autoSell;
      const kv = dom.el("div", "top-kv-grid");
      kv.append(
        dom.kvBox("自動分解ライン", f.maxRarity === "NONE" ? "OFF（全保管）" : f.maxRarity + "以下を分解", f.maxRarity === "NONE" ? "" : "stat-accent"),
        dom.kvBox("未所持キャラ保護", f.protectUnowned ? "保護 ON" : "保護 OFF", f.protectUnowned ? "stat-pos" : "stat-warn"),
        dom.kvBox("1,500枠超過時", "自動で全分解", "stat-teal")
      );
      const grow = dom.el("div", "top-grow");
      const usageBox = dom.el("div", "settings-meter-box");
      const uLine = dom.el("div", "row-line");
      uLine.append(dom.el("span", "kv-label", "装備保管枠使用率"), dom.el("span", "kv-val tnum", mf.fmt(save.equips.length) + " / " + mf.fmt(schema.MAX_EQUIPS)));
      usageBox.append(uLine, dom.meterBar(save.equips.length / schema.MAX_EQUIPS, save.equips.length > 1350 ? "meter-fill-warn" : "meter-fill-teal"));
      const note = dom.el("div", "panel row-meta", "全210種の専用装備が全モード均等ドロップします。未所持キャラ保護をONにすると、未加入キャラの専用装備は空き枠があれば保管されます。満杯時は保護設定にかかわらず超過分を自動売却します。");
      grow.append(usageBox, note);
      wrap.append(kv, grow);
      topElRef.appendChild(wrap);
      return;
    }

    const ctx = getSelectedBattleContext(save);
    if (!ctx) return;

    wrap.classList.add("sortie-preview");
    const waveTag = ctx.stage.mode === "main" || ctx.stage.mode === "event"
      ? "4WAVE · " + ctx.diff.name
      : (ctx.isWb ? "1WAVE · HP∞" : (ctx.stage.mode === "arena" ? "模擬戦 · BREAKなし" : "1WAVE"));
    const titleNodes = [];
    if (ctx.stage.element) titleNodes.push(dom.elChip(C, ctx.stage.element));
    titleNodes.push(ctx.stage.name + " · " + waveTag);
    wrap.appendChild(dom.taperHead(titleNodes));

    // 戦術インテル2列ブロック（左：戦力比＋判定、右：目玉ドロップ）
    const partyPower = growth.computePartyPower(save, ctx.party);
    const ratio = partyPower / Math.max(1, ctx.recPower);
    const stabText = ratio >= 1.15 ? "盤石" : (ratio >= 0.90 ? "適正" : "戦力不足");
    const stabCls = ratio >= 1.15 ? "stat-pos" : (ratio >= 0.90 ? "stat-accent" : "stat-warn");
    const meterCls = ratio >= 1.15 ? "meter-fill-good" : (ratio >= 0.90 ? "" : "meter-fill-bad");

    const intelGrid = dom.el("div", "intel-grid");

    const powBlock = dom.el("div", "intel-block");
    const pHead = dom.el("div", "row-line");
    pHead.append(
      dom.el("span", "kv-label tnum", "戦力 " + mf.fmt(partyPower) + " / " + mf.fmt(ctx.recPower)),
      dom.el("span", "kv-label " + stabCls, stabText)
    );
    powBlock.append(pHead, dom.meterBar(Math.min(1, ratio), meterCls));
    if (ctx.stage.element) {
      powBlock.appendChild(dom.el("div", "kv-label stat-teal", "相性：" + getWeaknessHint(ctx.stage.element)));
    }

    const drops = rewardPreview(save, ctx);
    const dropBlock = dom.el("div", "intel-block intel-block-teal");
    dropBlock.append(
      dom.el("div", "kv-label", "主な報酬"),
      dom.el("div", "skill-card-desc", drops.join("・"))
    );
    intelGrid.append(powBlock, dropBlock);

    // 出現敵・ボス構成インテル（縦長iPhone 14の空洞を実益ある敵情報で埋める）
    const enemyStrip = dom.el("div", "enemy-intel-strip");
    if (ctx.restriction) {
      const validIds = ctx.party.filter(function (id) { return id && trainData.isCharAllowed(roster.BY_ID[id], ctx.restriction); });
      const ok = validIds.length > 0 && ctx.party.every(function (id) { return !id || trainData.isCharAllowed(roster.BY_ID[id], ctx.restriction); });
      enemyStrip.appendChild(dom.el("div", "row-meta " + (ok ? "stat-pos" : "stat-neg"), "制限規約：" + ctx.restriction.ruleText + "（" + (ok ? "適合OK" : "編成不適合") + "）"));
    }
    if (ctx.isWb) {
      const best = save.progress.wbBestScore[ctx.stage.id] || 0;
      enemyStrip.appendChild(dom.el("div", "row-meta tnum stat-accent", "8人編成・10行動毎フェーズ強化 ／ 自己最高スコア：" + mf.fmt(best)));
    }
    const enemyList = collectStageEnemies(ctx.stage);
    const eRow = dom.el("div", "enemy-tag-row");
    eRow.appendChild(dom.el("span", "kv-label", ctx.stage.mode === "arena" ? "相手編成：" : "出現敵"));
    for (let i = 0; i < Math.min(5, enemyList.length); i++) {
      const e = enemyList[i];
      const mark = (C.ELEMENTS[e.element] && C.ELEMENTS[e.element].mark) || "";
      const lbl = (e.isBoss ? "BOSS " : "") + mark + e.name;
      eRow.appendChild(dom.el("span", "enemy-intel-tag" + (e.isBoss ? " enemy-intel-tag-boss" : ""), lbl));
    }
    enemyStrip.appendChild(eRow);

    const hazards = Array.from(new Set(enemyList.flatMap(enemyEffects)));
    if (hazards.length) {
      enemyStrip.appendChild(dom.el("div", "enemy-hazards", "状態異常　" + hazards.join("・")));
    }

    const syn = roster.evaluateSynergies(ctx.party.filter(Boolean));
    const synStrip = dom.el("div", "syn-strip");
    synStrip.appendChild(dom.el("div", "syn-count", "発動シナジー　" + syn.active.length + "件"));
    if (!syn.active.length) synStrip.appendChild(dom.el("div", "row-meta", "同属性・同種族の仲間2人で発動"));
    syn.active.forEach(function (s) {
      const row = dom.el("div", "syn-entry");
      row.append(dom.el("span", "", s.name), dom.el("span", "stat-pos tnum", s.desc.split("全員").pop()));
      synStrip.appendChild(row);
    });
    synStrip.appendChild(dom.el("div", "syn-more"));

    // 出撃編成ミニプレート（新4種別×7レアリティ枠）
    const pAnchor = dom.el("div", "top-party-anchor");
    const pGrid = dom.el("div", ctx.isWb ? "ally-grid-8" : "ally-grid-4");
    for (let i = 0; i < ctx.party.length; i++) {
      const cid = ctx.party[i];
      if (cid && roster.BY_ID[cid]) {
        const ch = roster.BY_ID[cid];
        const st = growth.computeCharStats(save, cid);
        pGrid.appendChild(plates.createPartyMiniPlate(ch, save.chars[cid], st, ctx.isWb, false));
      } else {
        const empty = dom.el("div", "panel-tight row-meta", "空き枠");
        empty.style.textAlign = "center";
        pGrid.appendChild(empty);
      }
    }
    pAnchor.appendChild(pGrid);

    wrap.append(intelGrid, enemyStrip, synStrip, pAnchor);
    topElRef.appendChild(wrap);
    fitPreview(wrap);
    if (typeof ResizeObserver !== "undefined") {
      previewObserver = new ResizeObserver(function () { fitPreview(wrap); });
      previewObserver.observe(wrap);
    }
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

    // 固定1段目：モード切替（2行4列・非選択枠引き算）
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

    // 固定2段目：下半分50%厳格限定カスタム選択トリガー
    if (uiState.tab === "main") {
      const bar = dom.el("div", "control-bar");
      const curCh = mainData.CHAPTERS.find(function (c) { return c.ch === uiState.mainChapter; }) || mainData.CHAPTERS[0];
      const curDiff = mainData.DIFFICULTIES[uiState.mainDiffIdx] || mainData.DIFFICULTIES[0];
      const chBtn = dom.pickerTrigger("", curCh.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "章を選択（全10章）",
          layout: "list",
          C: C,
          value: uiState.mainChapter,
          options: mainData.CHAPTERS.map(function (c) {
            return { value: c.ch, label: c.name, element: c.el, rightText: "全" + c.stages + "戦" };
          }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.mainChapter = Number(val);
            const first = mainData.STAGES.find(function (s) { return s.chapter === uiState.mainChapter; });
            if (first) uiState.mainStageId = first.id;
            renderAll(true);
          }
        });
      }, { ariaLabel: "章を選択" });
      chBtn.style.flex = "1 1 130px";

      const dBtn = dom.pickerTrigger("", curDiff.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "難易度を選択",
          layout: "grid3",
          value: uiState.mainDiffIdx,
          options: mainData.DIFFICULTIES.map(function (d, idx) {
            return { value: idx, label: d.name, sub: "報酬×" + d.rewardMult };
          }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.mainDiffIdx = Number(val);
            renderAll(false);
          }
        });
      }, { ariaLabel: "難易度を選択" });

      bar.append(chBtn, dBtn);
      botElRef.appendChild(bar);

    } else if (uiState.tab === "event") {
      const bar = dom.el("div", "control-bar");
      const curEv = evData.EVENTS.find(function (e) { return e.id === uiState.eventId; }) || evData.EVENTS[0];
      const curDiff = evData.DIFFICULTIES[uiState.eventDiffIdx] || evData.DIFFICULTIES[0];
      const evBtn = dom.pickerTrigger("", curEv.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "イベントを選択",
          layout: "list",
          C: C,
          value: uiState.eventId,
          options: evData.EVENTS.map(function (e) {
            return { value: e.id, label: e.name, element: e.el, rightText: "4WAVE" };
          }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.eventId = val;
            uiState.eventStageId = val + "_1";
            renderAll(true);
          }
        });
      }, { ariaLabel: "イベントを選択" });
      evBtn.style.flex = "1 1 120px";

      const dBtn = dom.pickerTrigger("", curDiff.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "イベント難易度",
          layout: "grid3",
          value: uiState.eventDiffIdx,
          options: evData.DIFFICULTIES.map(function (d, idx) {
            return { value: idx, label: d.name, sub: "報酬×" + d.rewardMult };
          }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.eventDiffIdx = Number(val);
            renderAll(false);
          }
        });
      }, { ariaLabel: "難易度を選択" });

      const exBtn = dom.btn("交換", "btn btn-compact", function () {
        audio.playSe("tab");
        uiState.exchangeShop = "event";
        uiState.tab = "exchange";
        renderAll(true);
      });
      bar.append(evBtn, dBtn, exBtn);
      botElRef.appendChild(bar);

    } else if (uiState.tab === "arena") {
      const bar = dom.el("div", "control-bar");
      const curBand = arenaData.BANDS.find(function (b) { return b.id === uiState.arenaBand; }) || arenaData.BANDS[0];
      const curArch = arenaData.ARCHETYPES.find(function (a) { return a.id === uiState.arenaArch; }) || arenaData.ARCHETYPES[0];

      const bBtn = dom.pickerTrigger("", curBand.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "対戦相手の強さ帯",
          layout: "grid3",
          value: uiState.arenaBand,
          options: arenaData.BANDS.map(function (b) { return { value: b.id, label: b.name }; }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.arenaBand = val;
            const pp = growth.computePartyPower(save, getActivePartyForMode(save, "arena", false, null));
            uiState.arenaOpponents = arenaData.searchOpponents(pp, uiState.arenaBand, uiState.arenaArch);
            uiState.arenaSelIdx = 0;
            renderAll(true);
          }
        });
      }, { ariaLabel: "強さ帯を選択" });

      const aBtn = dom.pickerTrigger("", curArch.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "対戦相手の戦術傾向",
          layout: "grid2",
          value: uiState.arenaArch,
          options: arenaData.ARCHETYPES.map(function (a) { return { value: a.id, label: a.name }; }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.arenaArch = val;
            const pp = growth.computePartyPower(save, getActivePartyForMode(save, "arena", false, null));
            uiState.arenaOpponents = arenaData.searchOpponents(pp, uiState.arenaBand, uiState.arenaArch);
            uiState.arenaSelIdx = 0;
            renderAll(true);
          }
        });
      }, { ariaLabel: "相手傾向を選択" });
      aBtn.style.flex = "1 1 82px";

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
      bar.append(bBtn, aBtn, refBtn, exBtn);
      botElRef.appendChild(bar);

    } else if (uiState.tab === "raid") {
      const bar = dom.el("div", "control-bar");
      const curRaid = raidData.RAID_BOSSES.find(function (rb) { return rb.el === uiState.raidEl; }) || raidData.RAID_BOSSES[0];
      const rBtn = dom.pickerTrigger("", curRaid.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "属性レイドボスを選択（6属性）",
          layout: "list",
          C: C,
          value: uiState.raidEl,
          options: raidData.RAID_BOSSES.map(function (rb) {
            return { value: rb.el, label: rb.name, element: rb.el, rightText: C.ELEMENTS[rb.el].name + "属性" };
          }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.raidEl = val;
            uiState.raidStageId = "raid_" + val + "_1";
            renderAll(true);
          }
        });
      }, { ariaLabel: "属性レイドを選択" });
      rBtn.style.flex = "1 1 150px";

      const exBtn = dom.btn("交換所", "btn btn-compact", function () {
        audio.playSe("tab");
        uiState.exchangeShop = "raid";
        uiState.tab = "exchange";
        renderAll(true);
      });
      bar.append(rBtn, exBtn);
      botElRef.appendChild(bar);

    } else if (uiState.tab === "training") {
      const bar = dom.el("div", "control-bar");
      const curCat = trainData.CATEGORIES.find(function (c) { return c.id === uiState.trainCat; }) || trainData.CATEGORIES[0];
      const rList = trainData.RESTRICTIONS.filter(function (r) { return r.cat === uiState.trainCat; });
      const curRestr = rList.find(function (r) { return r.id === uiState.trainRestrId; }) || rList[0];

      const catBtn = dom.pickerTrigger("", curCat.name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "鍛錬場カテゴリ（4種）",
          layout: "grid2",
          value: uiState.trainCat,
          options: trainData.CATEGORIES.map(function (c) { return { value: c.id, label: c.name }; }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.trainCat = val;
            const first = trainData.RESTRICTIONS.find(function (r) { return r.cat === val; });
            if (first) { uiState.trainRestrId = first.id; uiState.trainStageId = first.id + "_1"; }
            renderAll(true);
          }
        });
      }, { ariaLabel: "制限カテゴリを選択" });

      const rBtn = dom.pickerTrigger("", curRestr ? curRestr.name : "", function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: curCat.name + "の詳細制限",
          layout: "grid2",
          value: uiState.trainRestrId,
          options: rList.map(function (r) { return { value: r.id, label: r.name, sub: r.ruleText }; }),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.trainRestrId = val;
            uiState.trainStageId = val + "_1";
            renderAll(true);
          }
        });
      }, { ariaLabel: "詳細制限を選択" });
      rBtn.style.flex = "1 1 95px";

      const recBtn = dom.btn("制限おすすめ", "btn btn-compact btn-good", function () {
        const ctx = getSelectedBattleContext(save);
        const picked = autoRecommendParty(save, ctx.modeKey, false, ctx.restriction, ctx.stage.element);
        if (!picked.some(Boolean)) { audio.playSe("error"); bus.emit("toast", "適合する所持キャラがいません"); }
        else { audio.playSe("confirm"); bus.emit("toast", "制限適合キャラを自動編成しました"); }
        renderAll(false);
      });
      bar.append(catBtn, rBtn, recBtn);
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
      const curShop = exData.SHOPS.find(function (s) { return s.id === uiState.exchangeShop; });
      const curLabel = curShop
        ? curShop.name + "（所持:" + mf.fmt(save.currencies[curShop.currency] || 0) + "）"
        : "統合交換所（全通貨）";
      const sBtn = dom.pickerTrigger("", curLabel, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "交換所を切り替え",
          layout: "list",
          value: uiState.exchangeShop,
          options: [{ value: "all", label: "統合交換所（全通貨）", rightText: "全品表示" }].concat(exData.SHOPS.map(function (s) {
            return { value: s.id, label: s.name, rightText: "所持 " + mf.fmt(save.currencies[s.currency] || 0) };
          })),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.exchangeShop = val;
            renderAll(true);
          }
        });
      }, { ariaLabel: "交換所切替" });
      sBtn.style.width = "100%";
      bar.appendChild(sBtn);
      botElRef.appendChild(bar);
    }

    const scroll = dom.el("div", "scroll-area");
    const list = dom.el("div", "list-stack");
    scroll.appendChild(list);

    if (uiState.tab === "exchange") {
      const items = exData.getByShop(uiState.exchangeShop);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const curHave = save.currencies[it.currency] || 0;
        const full = it.kind === "coreBox" && save.cores.length >= schema.MAX_CORES;
        const canBuy = !full && curHave >= it.cost;
        const curName = C.CURRENCY_INFO[it.currency] ? C.CURRENCY_INFO[it.currency].name : it.currency;
        const ch = it.kind === "char" ? roster.BY_ID[it.charId] : null;
        const isOwnedChar = Boolean(ch && save.chars[ch.id] && save.chars[ch.id].owned);

        const row = dom.el("div", "item-row" + (ch ? " el-stripe el-" + ch.element : ""));
        if (ch) row.dataset.exchangeChar = ch.id;
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.appendChild(dom.el("span", "row-title", it.name));
        if (ch) {
          left.appendChild(dom.el("span", isOwnedChar ? "badge-owned" : "badge-new", isOwnedChar ? "所持済→欠片+50" : "未所持・新規加入"));
        }
        l1.append(
          left,
          dom.el("span", "row-meta tnum " + (canBuy ? "stat-accent" : "stat-neg"), curName + " " + mf.fmt(it.cost))
        );
        const l2 = dom.el("div", "row-line");
        l2.append(
          dom.el("span", "row-meta", it.desc),
          dom.btn(full ? "コア満杯" : "交換する", "btn btn-compact " + (canBuy ? "btn-primary" : ""), function () {
            if ((it.kind === "coreBox" && save.cores.length >= schema.MAX_CORES) || (save.currencies[it.currency] || 0) < it.cost) { audio.playSe("error"); return; }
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
              save.cores.push({ uid: storage.nextUid("co"), coreId: cDef.id, rarity: it.rarity, lv: 1, locked: false });
              audio.playSe("drop_high");
              bus.emit("toast", "[" + it.rarity + "] " + cDef.name + " を獲得");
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
        const isSel = uiState.mainStageId === st.id;
        const cleared = Boolean(save.progress.mainCleared[st.id + "_" + diff.id]);
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.mainStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.elChip(C, st.element), dom.el("span", "row-title", st.name));
        if (st.firstClearChar && !save.progress.mainCleared[st.id]) {
          left.appendChild(dom.el("span", "badge-new", "初回加入"));
        }
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum", (cleared ? "済 / " : "") + "推奨 " + mf.fmt(Math.round(st.recPowerBase * diff.scale))));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "event") {
      const stages = evData.STAGES.filter(function (s) { return s.eventId === uiState.eventId; });
      const diff = evData.DIFFICULTIES[uiState.eventDiffIdx];
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const isSel = uiState.eventStageId === st.id;
        const cleared = save.progress.eventCleared[st.id + "_" + diff.id];
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.eventStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.appendChild(dom.el("span", "row-title", st.name));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum", (cleared ? "済 / " : "") + "推奨 " + mf.fmt(Math.round(st.recPowerBase * diff.scale))));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "arena") {
      for (let i = 0; i < uiState.arenaOpponents.length; i++) {
        const opp = uiState.arenaOpponents[i];
        const isSel = uiState.arenaSelIdx === i;
        const row = dom.btn("", "item-row" + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.arenaSelIdx = i;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.appendChild(dom.el("span", "row-title", opp.name + "（" + opp.bandName + "）"));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum", "戦力 " + mf.fmt(opp.recPowerBase)));
        const names = opp.memberIds.map(function (id) { return roster.BY_ID[id] ? roster.BY_ID[id].name : ""; }).join("・");
        row.append(l1, dom.el("div", "row-meta", "相手編成：" + names));
        list.appendChild(row);
      }
    } else if (uiState.tab === "raid") {
      const stages = raidData.STAGES.filter(function (s) { return s.element === uiState.raidEl; });
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const isSel = uiState.raidStageId === st.id;
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.raidStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.appendChild(dom.el("span", "row-title", st.name));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum", (save.progress.raidCleared[st.id] || save.progress.trainingCleared[st.id] ? "済 / " : "") + "推奨 " + mf.fmt(st.recPowerBase)));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "training") {
      const stages = trainData.STAGES.filter(function (s) { return s.restriction.id === uiState.trainRestrId; });
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        const isSel = uiState.trainStageId === st.id;
        const row = dom.btn("", "item-row el-stripe el-" + st.element + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.trainStageId = st.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.appendChild(dom.el("span", "row-title", st.name));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum", (save.progress.raidCleared[st.id] || save.progress.trainingCleared[st.id] ? "済 / " : "") + "推奨 " + mf.fmt(st.recPowerBase)));
        row.appendChild(l1);
        list.appendChild(row);
      }
    } else if (uiState.tab === "wb") {
      for (let i = 0; i < wbData.BOSSES.length; i++) {
        const wb = wbData.BOSSES[i];
        const isSel = uiState.wbId === wb.id;
        const best = save.progress.wbBestScore[wb.id] || 0;
        const row = dom.btn("", "item-row el-stripe el-" + wb.element + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.wbId = wb.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.elChip(C, wb.element), dom.el("span", "row-title", wb.name));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum", "最高 " + mf.fmt(best)));
        row.appendChild(l1);
        list.appendChild(row);
      }
    }

    botElRef.appendChild(scroll);

    const actionBar = dom.el("div", "sticky-action-bar sticky-action-bar-3");
    actionBar.append(
      dom.btn("作戦詳細", "btn", function () { showBriefing(save); }),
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

  bus.on("stageSelected", applyJumpParams);

  function applyJumpParams(params) {
    if (!params) return;
    if (params.mode) uiState.tab = params.mode;
    if (params.shopId) uiState.exchangeShop = params.shopId;
    if (params.stageId) {
      if (mainData.BY_ID[params.stageId]) {
        uiState.tab = "main";
        uiState.mainChapter = mainData.BY_ID[params.stageId].chapter;
        uiState.mainStageId = params.stageId;
        if (params.charId && mainData.BY_ID[params.stageId].extremeShardChar === params.charId) {
          uiState.mainDiffIdx = mainData.DIFFICULTIES.findIndex(function (d) { return d.id === "extreme"; });
        }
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
      const selected = uiState.tab === "exchange" && params && params.charId
        ? Array.from(botEl.querySelectorAll("[data-exchange-char]")).find(function (row) {
          return row.dataset.exchangeChar === params.charId;
        })
        : botEl.querySelector(".scroll-area .item-row.is-selected");
      if (selected) selected.scrollIntoView({ block: "nearest" });
    },
    unmount: function () {
      if (previewObserver) previewObserver.disconnect();
      previewObserver = null;
      topElRef = null;
      botElRef = null;
    }
  };
});
