window.Sloppers.define("ui/screen-battle", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const nav = get("ui/nav-shell");
  const roster = get("data/roster-index");
  const growth = get("data/growth-tables");
  const eqTpl = get("data/equip-templates");
  const coresData = get("data/cores");
  const wbData = get("data/stages-worldboss");
  const mainData = get("data/stages-main");
  const evData = get("data/stages-events");
  const stFx = get("battle/status-effects");
  const engineMod = get("battle/battle-engine");
  const vfxMod = get("battle/vfx-canvas");
  const gaugeMod = get("battle/gauge-animator");
  const lootMod = get("battle/loot-resolver");
  const autoLoopMod = get("battle/auto-loop");
  const plates = get("ui/plate-renderer");

  let topElRef = null;
  let botElRef = null;
  let rafId = null;
  let lastTs = 0;
  let isMounted = false;
  let isPausedHidden = false;

  let currentParams = null;
  let battle = null;
  let autoSession = null;
  let autoLoopEnabled = false;
  let nextRunTimer = null;

  let vfx = null;
  let gaugeTracker = null;
  let stageEl = null;
  let waveLabelEl = null;
  let timelineEl = null;
  let enemyZoneEl = null;
  let allyZoneEl = null;
  let skillPillEl = null;
  let skillHideTimer = null;
  let plateRefs = Object.create(null);

  // 下半分動的更新参照（レイアウトシフト0px）
  let toggleBtnEl = null;
  let metricRunEl = null;
  let metricStabEl = null;
  let metricLootEl = null;
  let liveTab = "status"; // status | feed
  let liveTabStatusBtn = null;
  let liveTabFeedBtn = null;
  let liveBodyEl = null;
  let liveScrollEl = null;
  let liveSyncTimer = 0;

  let finalResultTab = "chars";

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (nextRunTimer) { clearTimeout(nextRunTimer); nextRunTimer = null; }
    if (skillHideTimer) { clearTimeout(skillHideTimer); skillHideTimer = null; }
    if (skillPillEl) skillPillEl.classList.remove("is-show");
  }

  function getPlateRectInStage(uid) {
    const ref = plateRefs[uid];
    if (!ref || !stageEl) return { x: 160, y: 120, w: 60, h: 40 };
    const sr = stageEl.getBoundingClientRect();
    const pr = ref.el.getBoundingClientRect();
    return { x: pr.left - sr.left, y: pr.top - sr.top, w: pr.width, h: pr.height };
  }

  function showSkillBanner(actor, skill) {
    if (!skillPillEl) return;
    const elCol = (C.ELEMENTS[actor.element] && C.ELEMENTS[actor.element].color) || "var(--orn-brass-hi)";
    skillPillEl.style.setProperty("--el-c", elCol);
    skillPillEl.textContent = actor.name + "：" + skill.name;
    skillPillEl.classList.add("is-show");
    if (skillHideTimer) clearTimeout(skillHideTimer);
    skillHideTimer = setTimeout(function () {
      if (skillPillEl) skillPillEl.classList.remove("is-show");
    }, 460);
  }

  function triggerPlateLunge(unit) {
    const ref = plateRefs[unit.uid];
    if (!ref) return;
    const cls = unit.side === "ally" ? "is-acting-ally" : "is-acting-enemy";
    ref.el.classList.add(cls);
    setTimeout(function () {
      if (ref.el) ref.el.classList.remove(cls);
    }, 170);
  }

  function formatTimelineLabel(item) {
    if (item.side === "ally") return item.name;
    return item.isBoss ? "▲ボス" : "●敵" + ((item.slotIdx || 0) + 1);
  }

  function renderTimeline() {
    if (!timelineEl || !battle) return;
    dom.clear(timelineEl);
    const list = battle.predictTimeline();
    for (let i = 0; i < 8; i++) {
      const item = list[i];
      if (!item) {
        timelineEl.appendChild(dom.el("div", "tl-slot", "-"));
        continue;
      }
      const cls = "tl-slot" + (i === 0 ? " is-next" : "") + (item.side === "enemy" ? " is-enemy" : "");
      timelineEl.appendChild(dom.el("div", cls, formatTimelineLabel(item)));
    }
  }

  function rebuildUnitPlates() {
    if (!battle || !enemyZoneEl || !allyZoneEl) return;
    dom.clear(enemyZoneEl);
    dom.clear(allyZoneEl);
    gaugeTracker.clear();
    plateRefs = Object.create(null);

    const st = battle.state;
    const seen = storage.getState().progress.seenEnemies;
    for (const id of st.seenEnemyIds) {
      if (!seen[id]) {
        seen[id] = true;
        storage.scheduleSave();
      }
    }
    const eCnt = Math.max(1, Math.min(4, st.enemies.length));
    const eGrid = dom.el("div", "enemy-grid enemy-grid-" + eCnt);
    for (let i = 0; i < st.enemies.length; i++) {
      const en = st.enemies[i];
      const ref = plates.createBattlePlate(en, eCnt >= 3);
      plateRefs[en.uid] = ref;
      gaugeTracker.register(en.uid, {
        fillEl: ref.hpFill, lagEl: ref.hpLag, textEl: ref.hpTextEl, isInfinite: en.isWorldBoss
      }, en.hp, en.maxHp);
      eGrid.appendChild(ref.el);
    }
    enemyZoneEl.appendChild(eGrid);

    const isWb = st.isWB;
    const aGrid = dom.el("div", isWb ? "ally-grid-8" : "ally-grid-4");
    for (let i = 0; i < st.allies.length; i++) {
      const al = st.allies[i];
      const ref = plates.createBattlePlate(al, isWb);
      plateRefs[al.uid] = ref;
      gaugeTracker.register(al.uid, {
        fillEl: ref.hpFill, lagEl: ref.hpLag, textEl: ref.hpTextEl, isInfinite: false
      }, al.hp, al.maxHp);
      aGrid.appendChild(ref.el);
    }
    allyZoneEl.appendChild(aGrid);
    updateWaveHeader();
    renderTimeline();
    renderLiveBody();
  }

  function updateWaveHeader() {
    if (!waveLabelEl || !battle) return;
    const st = battle.state;
    if (st.isWB) {
      const g = wbData.evaluateGrade(st.wbScore);
      waveLabelEl.textContent = "P" + st.wbPhase + " / " + g.grade + " / " + mf.fmt(st.wbScore);
    } else if (st.isArena) {
      waveLabelEl.textContent = "闘技模擬戦";
    } else {
      waveLabelEl.textContent = "WAVE " + st.wave + "/" + st.maxWaves;
    }
  }

  function renderLiveBody() {
    if (!liveBodyEl || !battle) return;
    const prevTop = liveScrollEl ? liveScrollEl.scrollTop : 0;
    dom.clear(liveBodyEl);

    if (liveTab === "status") {
      // 全ユニットのバフ・デバフ・状態異常フル詳細＋残CT（上50%から溢れる詳細を100%可視化）
      const st = battle.state;
      const groups = [
        { label: "味方状態・残CT", list: st.allies },
        { label: "敵状態・BREAK", list: st.enemies }
      ];
      for (let g = 0; g < groups.length; g++) {
        liveBodyEl.appendChild(dom.el("div", "kv-label", groups[g].label));
        const units = groups[g].list;
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          const card = dom.el("div", "live-unit-card el-" + u.element);
          if (!u.alive) card.style.opacity = "0.42";
          const l1 = dom.el("div", "row-line");
          const ctTxt = u.side === "ally"
            ? "S2:" + (u.cts[1] > 0 ? "CT" + u.cts[1] : "可") + " / S3:" + (u.cts[2] > 0 ? "CT" + u.cts[2] : "可")
            : (u.hasBreak ? "BREAK " + mf.fmt(u.breakGauge) + "/" + mf.fmt(u.breakMax) : "BREAKなし");
          l1.append(
            dom.el("span", "row-meta tnum", u.name + "（HP " + (u.isWorldBoss ? "∞" : mf.fmt(u.hp)) + "）"),
            dom.el("span", "kv-label tnum", ctTxt)
          );
          card.appendChild(l1);

          const details = stFx.getDetailedBadges(u);
          const bw = dom.el("div", "live-badge-wrap");
          if (details.length === 0) {
            bw.appendChild(dom.el("span", "kv-label", "付与効果なし"));
          } else {
            for (let d = 0; d < details.length; d++) {
              bw.appendChild(dom.el("span", "st-badge st-" + details[d].kind, details[d].text));
            }
          }
          card.appendChild(bw);
          liveBodyEl.appendChild(card);
        }
      }
    } else {
      const save = storage.getState();
      const maxLines = save.settings.feedLines || 4;
      let defaultLine = "フルオート戦闘進行中（終了後に通常リザルトへ進みます）";
      if (autoSession) {
        defaultLine = autoLoopEnabled
          ? "自動周回進行中（各戦リザルトなしで連続進行・OFFで最終周）"
          : "最終周を進行中（この戦闘終了後に自動周回・最終リザルトへ進みます）";
      }
      const lines = autoSession && autoSession.session.recentFeed.length > 0
        ? autoSession.session.recentFeed.slice(0, maxLines)
        : [{ text: defaultLine, level: "normal" }];
      const feed = dom.el("div", "panel log-feed");
      for (let i = 0; i < lines.length; i++) {
        const it = lines[i];
        const txt = typeof it === "string" ? it : it.text;
        const lvl = typeof it === "string" ? "normal" : it.level;
        const cls = lvl === "mythic" ? "feed-line feed-line-mythic" : (lvl === "hi" ? "feed-line feed-line-hi" : "feed-line");
        feed.appendChild(dom.el("div", cls, txt));
      }
      liveBodyEl.appendChild(feed);
    }

    if (liveScrollEl) liveScrollEl.scrollTop = prevTop;
  }

  function updateBottomLivePanel() {
    if (!toggleBtnEl) return;
    const save = storage.getState();
    toggleBtnEl.setAttribute("aria-pressed", String(autoLoopEnabled));
    toggleBtnEl.textContent = autoLoopEnabled ? "自動周回 ON" : "自動周回 OFF";
    toggleBtnEl.className = "btn tnum " + (autoLoopEnabled ? "btn-primary" : "");

    const partyPower = growth.computePartyPower(save, currentParams.partyIds);
    const stab = autoSession
      ? autoSession.getStabilityInfo(partyPower, currentParams.recPower)
      : (partyPower >= currentParams.recPower ? { label: "適正", cls: "stat-pos" } : { label: "要注意", cls: "stat-warn" });

    if (metricRunEl) {
      metricRunEl.textContent = autoSession
        ? (battle && battle.state.finished ? autoSession.session.runs + "周終了" :
          autoLoopEnabled ? (autoSession.session.runs + 1) + "周目" : "最終周(" + (autoSession.session.runs + 1) + "周目)")
        : "単発出撃";
    }
    if (metricStabEl) {
      metricStabEl.textContent = stab.label;
      metricStabEl.className = "tnum " + stab.cls;
    }
    if (metricLootEl) {
      metricLootEl.textContent = autoSession
        ? "装備" + autoSession.session.equipsKept.length + " / 売" + autoSession.session.soldCount
        : "通常戦";
    }
    if (liveTabStatusBtn && liveTabFeedBtn) {
      liveTabStatusBtn.classList.toggle("is-active", liveTab === "status");
      liveTabFeedBtn.classList.toggle("is-active", liveTab === "feed");
    }
    renderLiveBody();
  }

  function buildBattleUi() {
    dom.clear(topElRef);
    dom.clear(botElRef);

    // 上50% 戦場縦3段固定
    stageEl = dom.el("div", "battle-stage");
    const hudTop = dom.el("div", "battle-hud-top");
    const metaRow = dom.el("div", "battle-meta-row");
    metaRow.appendChild(dom.el("span", "battle-stage-label", currentParams.stage.name));
    waveLabelEl = dom.el("span", "battle-wave-badge tnum", "");
    metaRow.appendChild(waveLabelEl);
    timelineEl = dom.el("div", "timeline-strip");
    hudTop.append(metaRow, timelineEl);

    enemyZoneEl = dom.el("div", "enemy-zone");
    allyZoneEl = dom.el("div", "");

    const canvas = dom.el("canvas", "vfx-canvas");
    vfx = vfxMod.createVfxLayer(canvas);
    vfx.setDmgSize(storage.getState().settings.dmgSize);

    const bannerWrap = dom.el("div", "battle-skill-banner");
    skillPillEl = dom.el("div", "battle-skill-pill", "");
    bannerWrap.appendChild(skillPillEl);

    stageEl.append(hudTop, enemyZoneEl, allyZoneEl, canvas, bannerWrap);
    topElRef.appendChild(stageEl);

    // 下50% 固定自動周回コントロール（ON/OFFレイアウトシフト0px）＋ 2タブ（戦況・状態一覧 / 速報ログ）
    const ctrlWrap = dom.el("div", "control-bar");
    const ctrl = dom.el("div", "autoloop-panel");
    ctrl.style.width = "100%";
    const head = dom.el("div", "autoloop-head");
    const leftInfo = dom.el("div", "");
    leftInfo.append(
      dom.el("div", "row-title", currentParams.stage.name),
      dom.el("div", "row-meta tnum", "推奨戦力 " + mf.fmt(currentParams.recPower))
    );
    toggleBtnEl = dom.btn("", "btn tnum", function () {
      audio.playSe("tap");
      if (!autoSession) autoSession = autoLoopMod.createSession(currentParams.stage, currentParams.difficulty);
      autoLoopEnabled = !autoLoopEnabled;
      if (!autoLoopEnabled && nextRunTimer !== null) {
        finishSession();
        return;
      }
      updateBottomLivePanel();
    });
    head.append(leftInfo, toggleBtnEl);

    const metrics = dom.el("div", "autoloop-metrics");
    const c1 = dom.el("div", "autoloop-metric-cell");
    metricRunEl = dom.el("span", "tnum", "");
    c1.append(dom.el("span", "autoloop-metric-lbl", "進行状態"), metricRunEl);
    const c2 = dom.el("div", "autoloop-metric-cell");
    metricStabEl = dom.el("span", "tnum", "");
    c2.append(dom.el("span", "autoloop-metric-lbl", "編成安定度"), metricStabEl);
    const c3 = dom.el("div", "autoloop-metric-cell");
    metricLootEl = dom.el("span", "tnum", "");
    c3.append(dom.el("span", "autoloop-metric-lbl", "周回集計"), metricLootEl);
    metrics.append(c1, c2, c3);
    ctrl.append(head, metrics);
    ctrlWrap.appendChild(ctrl);
    botElRef.appendChild(ctrlWrap);

    const subTabs = dom.el("div", "subtab-bar");
    liveTabStatusBtn = dom.btn("戦況・状態一覧", "subtab-btn", function () {
      audio.playSe("tab");
      if (liveTab !== "status") liveScrollEl.scrollTop = 0;
      liveTab = "status";
      updateBottomLivePanel();
    });
    liveTabFeedBtn = dom.btn("周回・戦闘速報", "subtab-btn", function () {
      audio.playSe("tab");
      if (liveTab !== "feed") liveScrollEl.scrollTop = 0;
      liveTab = "feed";
      updateBottomLivePanel();
    });
    subTabs.append(liveTabStatusBtn, liveTabFeedBtn);
    botElRef.appendChild(subTabs);

    liveScrollEl = dom.el("div", "scroll-area");
    liveBodyEl = dom.el("div", "list-stack");
    liveScrollEl.appendChild(liveBodyEl);
    botElRef.appendChild(liveScrollEl);

    const actionBar = dom.el("div", "sticky-action-bar sticky-action-bar-1");
    actionBar.appendChild(dom.btn(currentParams.stage.mode === "wb" ? "スコア確定して終了" : "撤退して終了", "btn btn-danger", function () {
      audio.playSe("tap");
      if (nextRunTimer !== null) {
        finishSession();
        return;
      }
      stopLoop();
      const summary = battle ? battle.retreatFinish() : { victory: false, wbScore: 0, elapsedSec: 0, avgHpRatio: 0, contributions: [] };
      const save = storage.getState();
      let loot = null;
      summary.retreated = !summary.victory;
      if (summary.victory) loot = lootMod.resolveVictoryLoot(save, currentParams.stage, currentParams.difficulty, summary);
      if (autoSession) {
        if (summary.victory) autoSession.recordRun(summary, loot, save);
        showAutoLoopFinalResult(autoSession.session, true);
      } else {
        showSingleResult(summary, loot);
      }
    }));
    botElRef.appendChild(actionBar);

    updateBottomLivePanel();
  }

  function startOneBattleRun() {
    const save = storage.getState();
    battle = engineMod.createBattle({
      saveState: save,
      stage: currentParams.stage,
      difficulty: currentParams.difficulty,
      partyIds: currentParams.partyIds
    });
    gaugeTracker = gaugeMod.createTracker();
    rebuildUnitPlates();
    updateBottomLivePanel();

    const mode = currentParams.stage.mode;
    if (mode === "arena") audio.playBgm("arena");
    else if (mode === "raid" || mode === "wb") audio.playBgm("boss");
    else audio.playBgm("battle");

    lastTs = performance.now();
    rafId = requestAnimationFrame(frameLoop);
  }

  function handleBattleEvents(events) {
    let needTimeline = false;
    let needLive = false;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === "skill") {
        showSkillBanner(ev.actor, ev.skill);
        triggerPlateLunge(ev.actor);
        needTimeline = true;
        needLive = true;
      } else if (ev.type === "hit") {
        vfx.spawnHit(getPlateRectInStage(ev.target.uid), ev.dmgType, ev.attacker.element, ev.damage, ev.crit, ev.elMult);
        gaugeTracker.setTarget(ev.target.uid, ev.target.hp, ev.target.maxHp);
        audio.playSe(ev.crit ? "crit" : (ev.dmgType === "mag" ? "hit_mag" : "hit_phys"));
        if (battle.state.isWB) updateWaveHeader();
        needLive = true;
      } else if (ev.type === "miss") {
        vfx.spawnText(getPlateRectInStage(ev.target.uid), "回避", "#C6CAD4");
      } else if (ev.type === "heal" || ev.type === "revive") {
        vfx.spawnHeal(getPlateRectInStage(ev.target.uid), ev.amount);
        gaugeTracker.setTarget(ev.target.uid, ev.target.hp, ev.target.maxHp);
        audio.playSe("heal");
        needLive = true;
      } else if (ev.type === "buff") {
        vfx.spawnText(getPlateRectInStage(ev.target.uid), ev.label || "強化", "#45D47A");
        audio.playSe("buff");
        needLive = true;
      } else if (ev.type === "debuff" || ev.type === "ailment") {
        const txt = ev.id && C.AILMENTS[ev.id] ? C.AILMENTS[ev.id].name : "弱体";
        vfx.spawnText(getPlateRectInStage(ev.target.uid), txt, "#F0B429");
        audio.playSe("debuff");
        needLive = true;
      } else if (ev.type === "skip") {
        needTimeline = true;
        needLive = true;
      } else if (ev.type === "dot") {
        if (battle.state.isWB) updateWaveHeader();
        vfx.spawnText(getPlateRectInStage(ev.target.uid), ev.label + " -" + mf.fmt(ev.amount), "#F25C54");
        gaugeTracker.setTarget(ev.target.uid, ev.target.hp, ev.target.maxHp);
        needLive = true;
      } else if (ev.type === "break") {
        vfx.spawnBreak(getPlateRectInStage(ev.target.uid));
        audio.playSe("break");
        needTimeline = true;
        needLive = true;
      } else if (ev.type === "ko") {
        audio.playSe("ko");
        needTimeline = true;
        needLive = true;
      } else if (ev.type === "wb_phase") {
        bus.emit("toast", "ボス強化フェーズ P" + ev.phase + " 到達");
        updateWaveHeader();
      } else if (ev.type === "wave") {
        rebuildUnitPlates();
        if (battle.state.wave === battle.state.maxWaves && currentParams.stage.mode !== "arena") {
          audio.playBgm("boss");
        }
        return;
      } else if (ev.type === "finish") {
        onBattleFinished();
        return;
      }
    }
    if (needTimeline) renderTimeline();
    if (needLive && liveTab === "status") renderLiveBody();
  }

  function onBattleFinished() {
    stopLoop();
    const save = storage.getState();
    const summary = battle.getSummary();
    let loot = null;
    if (summary.victory) {
      loot = lootMod.resolveVictoryLoot(save, currentParams.stage, currentParams.difficulty, summary);
      if (loot.charsNew.length > 0 || loot.equipsKept.some(function (e) { return e.rarity === "MR" || e.rarity === "LR"; })) {
        audio.playSe("drop_mythic");
      } else if (loot.equipsKept.some(function (e) { return e.rarity === "UR" || e.rarity === "SSR"; })) {
        audio.playSe("drop_high");
      } else {
        audio.playSe("drop_low");
      }
    }

    if (autoSession) {
      autoSession.recordRun(summary, loot, save);
      updateBottomLivePanel();
      if (autoLoopEnabled) {
        nextRunTimer = setTimeout(function () {
          nextRunTimer = null;
          if (!isMounted || !autoLoopEnabled) return;
          startOneBattleRun();
        }, 450);
        return;
      }
      finishSession();
      return;
    }

    audio.playBgm("result");
    showSingleResult(summary, loot);
  }

  function finishSession() {
    stopLoop();
    autoLoopEnabled = false;
    audio.playSe("loop_done");
    audio.playBgm("result");
    showAutoLoopFinalResult(autoSession.session, true);
  }

  function frameLoop(ts) {
    if (!isMounted || !battle) return;
    if (isPausedHidden) {
      lastTs = ts;
      rafId = requestAnimationFrame(frameLoop);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    const events = battle.step(dt);
    if (events.length > 0) handleBattleEvents(events);
    if (!battle || battle.state.finished) return;

    const st = battle.state;
    for (let i = 0; i < st.allies.length; i++) plates.updateBattlePlateDynamic(plateRefs[st.allies[i].uid], st.allies[i]);
    for (let i = 0; i < st.enemies.length; i++) plates.updateBattlePlateDynamic(plateRefs[st.enemies[i].uid], st.enemies[i]);
    gaugeTracker.update(dt);
    vfx.updateAndRender(dt);

    liveSyncTimer += dt;
    if (liveSyncTimer >= 0.65 && liveTab === "status") {
      liveSyncTimer = 0;
      renderLiveBody();
    }

    rafId = requestAnimationFrame(frameLoop);
  }

  function findNextStage(stage) {
    if (!stage) return null;
    if (stage.mode === "main") {
      const idx = mainData.STAGES.findIndex(function (s) { return s.id === stage.id; });
      if (idx !== -1 && idx + 1 < mainData.STAGES.length) return mainData.STAGES[idx + 1];
    } else if (stage.mode === "event") {
      const sameEv = evData.STAGES.filter(function (s) { return s.eventId === stage.eventId; });
      const idx = sameEv.findIndex(function (s) { return s.id === stage.id; });
      if (idx !== -1 && idx + 1 < sameEv.length) return sameEv[idx + 1];
    }
    return null;
  }

  // 単発出撃・通常リザルト画面（貢献度バーグラフ＋装備ロック＋次ステージ進軍対応）
  function showSingleResult(summary, loot) {
    nav.setNavLocked(false);
    const nextStage = summary.victory ? findNextStage(currentParams.stage) : null;

    function renderSingle(resetScroll) {
      dom.clear(topElRef);
      const top = dom.el("div", "top-preview");
      const head = dom.el("div", "top-head");
      const title = currentParams.stage.mode === "wb"
        ? "ワールドボス 集計完了"
        : (summary.retreated ? "撤退完了" : summary.victory ? "戦闘勝利" : "戦闘敗北");
      head.append(
        dom.el("div", "top-title " + (summary.victory ? "stat-pos" : "stat-neg"), title),
        dom.el("span", "top-sub tnum", mf.fmtDuration(summary.elapsedSec))
      );

      const kv = dom.el("div", "top-kv-grid");
      if (currentParams.stage.mode === "wb") {
        kv.append(
          dom.kvBox("今回スコア", mf.fmt(summary.wbScore), "stat-accent"),
          dom.kvBox("到達グレード", summary.wbGrade ? summary.wbGrade.grade : "C", "stat-pos"),
          dom.kvBox("到達フェーズ", "P" + summary.wbPhase)
        );
      } else {
        kv.append(
          dom.kvBox("ステージ", currentParams.stage.name),
          dom.kvBox("難易度", currentParams.difficulty.name),
          dom.kvBox("残存味方", summary.aliveCnt + " / " + summary.totalAllies)
        );
      }

      // 今回の戦闘におけるキャラ別貢献度バー（与ダメ／回復）
      const contribBox = dom.el("div", "panel-tight contrib-list");
      const contribs = (summary.contributions || []).slice().sort(function (a, b) {
        return (b.dealt + b.healed) - (a.dealt + a.healed);
      });
      contribBox.appendChild(dom.el("div", "kv-label", (contribs.length > 4 ? "貢献上位4人" : "パーティ貢献") + "（与ダメージと回復の合計）"));
      let maxVal = 1;
      for (let i = 0; i < contribs.length; i++) {
        maxVal = Math.max(maxVal, contribs[i].dealt + contribs[i].healed);
      }
      for (let i = 0; i < Math.min(4, contribs.length); i++) {
        const c = contribs[i];
        const row = dom.el("div", "contrib-row");
        const score = c.dealt + c.healed;
        row.append(
          dom.el("span", "", c.name),
          dom.meterBar(score / maxVal, c.healed > c.dealt ? "meter-fill-good" : ""),
          dom.el("span", "tnum", mf.fmt(score))
        );
        contribBox.appendChild(row);
      }

      const curLine = dom.el("div", "panel-tight row-meta tnum");
      if (loot) {
        const parts = [];
        Object.keys(loot.currencies).forEach(function (k) {
          parts.push((C.CURRENCY_INFO[k] ? C.CURRENCY_INFO[k].name : k) + " +" + mf.fmt(loot.currencies[k]));
        });
        Object.keys(loot.materials).forEach(function (k) {
          parts.push((C.MATERIAL_INFO[k] ? C.MATERIAL_INFO[k].name : k) + " +" + mf.fmt(loot.materials[k]));
        });
        curLine.textContent = parts.length ? "獲得：" + parts.join(" ／ ") : "獲得アイテムなし";
      } else {
        curLine.textContent = summary.retreated
          ? "報酬はありません。遭遇した敵は図鑑に記録されます。"
          : "敗北のため獲得なし。編成・成長・装備を整えて再挑戦できます。";
      }

      top.append(head, kv, contribBox, curLine);
      if (loot && loot.charsNew.length > 0) {
        const hl = dom.el("div", "highlight-strip");
        hl.appendChild(dom.el("div", "highlight-title", "新規キャラ加入"));
        loot.charsNew.forEach(function (cn) {
          const ch = roster.BY_ID[cn.charId];
          hl.appendChild(dom.el("div", "row-title", "[" + ch.rarity + "] " + ch.name + "（" + cn.label + "）"));
        });
        top.appendChild(hl);
      }
      topElRef.appendChild(top);

      dom.preserveScroll(botElRef, function () {
        dom.clear(botElRef);
        const scroll = dom.el("div", "scroll-area");
        const list = dom.el("div", "list-stack");
        scroll.appendChild(list);

        if (contribs.length > 4) {
          const detail = dom.el("div", "panel list-stack");
          detail.appendChild(dom.el("div", "row-title", "全員の貢献内訳"));
          for (const c of contribs) {
            detail.appendChild(dom.el("div", "row-meta tnum", c.name + "　与ダメージ " + mf.fmt(c.dealt) + " ／ 回復 " + mf.fmt(c.healed)));
          }
          list.appendChild(detail);
        }
        if (loot) {
          Object.keys(loot.shards).forEach(function (cid) {
            const ch = roster.BY_ID[cid];
            list.appendChild(dom.el("div", "panel-tight row-meta tnum", (ch ? ch.name : cid) + " の欠片 +" + mf.fmt(loot.shards[cid])));
          });
          loot.equipsKept.forEach(function (eq) {
            const ch = roster.BY_ID[eq.charId];
            const row = dom.el("div", "item-row rar-box frame-equip rar-" + eq.rarity);
            const l1 = dom.el("div", "row-line");
            const left = dom.el("div", "row-left");
            left.append(dom.slotIcon(eq.slot), dom.el("span", "row-title", "[" + eq.rarity + "] " + (ch ? ch.name : "") + "・" + eqTpl.getEquipName(eq.charId, eq.slot)));
            l1.append(
              left,
              dom.btn(eq.locked ? "ロック済" : "ロック", "btn btn-compact btn-fixed-lock " + (eq.locked ? "btn-primary" : ""), function () {
                audio.playSe("tap");
                eq.locked = !eq.locked;
                storage.scheduleSave();
                renderSingle(false);
              })
            );
            row.append(l1, dom.el("div", "row-meta", eq.ops.map(eqTpl.formatOp).join(" ／ ")));
            list.appendChild(row);
          });
          loot.cores.forEach(function (ci) {
            const cd = coresData.BY_ID[ci.coreId];
            list.appendChild(dom.el("div", "panel-tight row-meta", "[" + ci.rarity + "コア] " + (cd ? cd.name : ci.coreId)));
          });
          if (loot.equipsSold.some(function (eq) { return eq.reason === "枠上限超過"; })) {
            list.appendChild(dom.el("div", "panel-tight stat-warn", "装備枠が満杯のため超過分を自動売却しました"));
          }
          if (loot.equipsSold.length > 0) {
            list.appendChild(dom.el("div", "panel-tight row-meta tnum", "自動売却：" + loot.equipsSold.length + "件（クレジット +" + mf.fmt(loot.autoSellGold) + " / コア結晶粉 +" + mf.fmt(loot.autoSellDust) + "）"));
          }
          if (list.children.length === 0) {
            list.appendChild(dom.el("div", "panel row-meta", "装備・コアのドロップはありませんでした"));
          }
        }
        botElRef.appendChild(scroll);

        const bar = dom.el("div", nextStage ? "sticky-action-bar sticky-action-bar-3" : "sticky-action-bar");
        if (nextStage) {
          bar.appendChild(dom.btn("次へ(" + nextStage.name + ")", "btn btn-good", function () {
            audio.playSe("confirm");
            currentParams.stage = nextStage;
            bus.emit("stageSelected", { stageId: nextStage.id });
            currentParams.recPower = Math.round(nextStage.recPowerBase * (currentParams.difficulty.scale || 1));
            nav.setNavLocked(true);
            buildBattleUi();
            startOneBattleRun();
          }));
        }
        bar.append(
          dom.btn(nextStage ? "再戦" : "もう一度出撃", "btn btn-primary", function () {
            audio.playSe("confirm");
            nav.setNavLocked(true);
            buildBattleUi();
            startOneBattleRun();
          }),
          dom.btn(nextStage ? "出撃へ戻る" : "出撃画面へ戻る", "btn", function () {
            audio.playSe("tap");
            bus.emit("navigate", { screen: "sortie", params: { mode: currentParams.returnTab } });
          })
        );
        botElRef.appendChild(bar);
      }, Boolean(resetScroll));
    }

    renderSingle(true);
  }

  // 専用「自動周回・最終リザルト画面」（50:50完全別設計・4タブ・スクロール保持対応）
  function showAutoLoopFinalResult(sess, resetScroll) {
    nav.setNavLocked(false);
    dom.clear(topElRef);

    const top = dom.el("div", "top-preview");
    const head = dom.el("div", "top-head");
    head.append(
      dom.el("div", "top-title stat-accent", "自動周回・最終リザルト"),
      dom.el("span", "top-sub tnum", mf.fmtDuration(sess.totalElapsedSec))
    );

    const kv = dom.el("div", "top-kv-grid");
    const avgSec = sess.runs > 0 ? Math.round(sess.totalElapsedSec / sess.runs) : 0;
    kv.append(
      dom.kvBox("総周回数", mf.fmt(sess.runs) + "周（勝" + sess.wins + "/敗" + sess.losses + "）"),
      dom.kvBox("平均時間", avgSec + "秒 / 周"),
      dom.kvBox("装備保管 / 売却", sess.equipsKept.length + " / " + sess.soldCount)
    );

    const curParts = [];
    const totals = Object.assign({}, sess.currencies);
    if (sess.autoSellGold) totals.gold = (totals.gold || 0) + sess.autoSellGold;
    if (sess.autoSellDust) totals.coreDust = (totals.coreDust || 0) + sess.autoSellDust;
    Object.keys(totals).forEach(function (k) {
      curParts.push((C.CURRENCY_INFO[k] ? C.CURRENCY_INFO[k].name : k) + " +" + mf.fmt(totals[k]));
    });
    const curBox = dom.el("div", "panel-tight row-meta tnum", curParts.length ? "通貨合計（売却分含む）：" + curParts.join(" ／ ") : "通貨獲得なし");

    const hl = dom.el("div", "highlight-strip");
    hl.appendChild(dom.el("div", "highlight-title", "激レア・注目獲得ハイライト（" + sess.highlightCount + "件）"));
    const hlList = dom.el("div", "highlight-list");
    if (sess.highlightCount === 0) {
      hlList.appendChild(dom.el("span", "row-meta", "今回の周回ではLR/MR・新規加入なし"));
    } else {
      for (let i = 0; i < Math.min(6, sess.highlightCount); i++) {
        hlList.appendChild(dom.el("span", "st-badge st-buff", sess.highlights[i]));
      }
      if (sess.highlightCount > 6) {
        hlList.appendChild(dom.el("span", "row-meta", "ほか" + (sess.highlightCount - 6) + "件"));
      }
    }
    hl.appendChild(hlList);
    top.append(head, kv, curBox, hl);
    topElRef.appendChild(top);

    dom.preserveScroll(botElRef, function () {
      dom.clear(botElRef);

      const tabBar = dom.el("div", "subtab-bar");
      const tabs = [
        { id: "chars", label: "キャラ・欠片" },
        { id: "equips", label: "獲得装備(" + sess.equipsKept.length + ")" },
        { id: "mats", label: "コア・素材" },
        { id: "sold", label: "自動売却(" + sess.soldCount + ")" }
      ];
      for (let i = 0; i < tabs.length; i++) {
        const t = tabs[i];
        tabBar.appendChild(dom.btn(t.label, "subtab-btn" + (finalResultTab === t.id ? " is-active" : ""), function () {
          audio.playSe("tab");
          finalResultTab = t.id;
          showAutoLoopFinalResult(sess, true);
        }));
      }
      botElRef.appendChild(tabBar);

      const scroll = dom.el("div", "scroll-area");
      const list = dom.el("div", "list-stack");
      scroll.appendChild(list);

      if (finalResultTab === "chars") {
        if (sess.charsNew.length === 0 && sess.charsDup.length === 0 && Object.keys(sess.shards).length === 0) {
          list.appendChild(dom.el("div", "panel row-meta", "今回の周回で獲得したキャラ・欠片はありません"));
        }
        sess.charsNew.forEach(function (cn) {
          const ch = roster.BY_ID[cn.charId];
          list.appendChild(dom.el("div", "item-row rar-box rar-" + ch.rarity, "[新規加入] [" + ch.rarity + "] " + ch.name + "（" + cn.label + "）"));
        });
        sess.charsDup.forEach(function (cd) {
          const ch = roster.BY_ID[cd.charId];
          list.appendChild(dom.el("div", "panel-tight row-meta", "[重複変換] [" + ch.rarity + "] " + ch.name + " → 欠片 +" + cd.shards));
        });
        Object.keys(sess.shards).forEach(function (cid) {
          const ch = roster.BY_ID[cid];
          list.appendChild(dom.el("div", "panel-tight row-meta tnum", (ch ? ch.name : cid) + " の欠片 合計 +" + mf.fmt(sess.shards[cid])));
        });
      } else if (finalResultTab === "equips") {
        if (sess.equipsKept.length === 0) {
          list.appendChild(dom.el("div", "panel row-meta", "保管した獲得装備はありません"));
        }
        const sorted = sess.equipsKept.slice().sort(function (a, b) {
          return (C.RARITIES[b.rarity].rank || 0) - (C.RARITIES[a.rarity].rank || 0);
        });
        for (let i = 0; i < sorted.length; i++) {
          const eq = sorted[i];
          const ch = roster.BY_ID[eq.charId];
          const row = dom.el("div", "item-row rar-box rar-" + eq.rarity);
          const l1 = dom.el("div", "row-line");
          l1.append(
            dom.el("span", "row-title", "[" + eq.rarity + "] " + (ch ? ch.name : "") + "・" + eqTpl.getEquipName(eq.charId, eq.slot)),
            dom.btn(eq.locked ? "ロック済" : "ロック", "btn btn-compact btn-fixed-lock " + (eq.locked ? "btn-primary" : ""), function () {
              audio.playSe("tap");
              eq.locked = !eq.locked;
              storage.scheduleSave();
              showAutoLoopFinalResult(sess, false);
            })
          );
          row.append(l1, dom.el("div", "row-meta", eq.ops.map(eqTpl.formatOp).join(" ／ ")));
          list.appendChild(row);
        }
      } else if (finalResultTab === "mats") {
        sess.cores.forEach(function (ci) {
          const cd = coresData.BY_ID[ci.coreId];
          list.appendChild(dom.el("div", "panel-tight row-meta", "[" + ci.rarity + "コア] " + (cd ? cd.name : ci.coreId)));
        });
        Object.keys(sess.materials).forEach(function (mk) {
          const info = C.MATERIAL_INFO[mk];
          list.appendChild(dom.el("div", "panel-tight row-meta tnum", (info ? info.name : mk) + " ×" + mf.fmt(sess.materials[mk])));
        });
        if (sess.cores.length === 0 && Object.keys(sess.materials).length === 0) {
          list.appendChild(dom.el("div", "panel row-meta", "コア・素材の獲得はありません"));
        }
      } else {
        list.appendChild(dom.el("div", "panel tnum row-title", "自動売却合計：" + mf.fmt(sess.soldCount) + "件 ／ クレジット +" + mf.fmt(sess.autoSellGold) + " ／ コア結晶粉 +" + mf.fmt(sess.autoSellDust)));
        const byRar = sess.soldByRarity;
        if (sess.overflowCount) list.appendChild(dom.el("div", "panel-tight stat-warn", "うち装備枠の超過分 " + mf.fmt(sess.overflowCount) + "件"));
        C.RARITY_LIST.forEach(function (r) {
          if (byRar[r]) list.appendChild(dom.el("div", "panel-tight row-meta tnum", "[" + r + "] 自動売却：" + mf.fmt(byRar[r]) + "件"));
        });
      }
      botElRef.appendChild(scroll);

      const bar = dom.el("div", "sticky-action-bar");
      bar.append(
        dom.btn("同じ条件で再周回", "btn btn-good", function () {
          audio.playSe("confirm");
          nav.setNavLocked(true);
          autoLoopEnabled = true;
          autoSession = autoLoopMod.createSession(currentParams.stage, currentParams.difficulty);
          buildBattleUi();
          startOneBattleRun();
        }),
        dom.btn("出撃画面へ戻る", "btn", function () {
          audio.playSe("tap");
          bus.emit("navigate", { screen: "sortie", params: { mode: currentParams.returnTab } });
        })
      );
      botElRef.appendChild(bar);
    }, Boolean(resetScroll));
  }

  bus.on("visibility", function (hidden) {
    isPausedHidden = Boolean(hidden);
  });

  return {
    mount: function (topEl, botEl, params) {
      topElRef = topEl;
      botElRef = botEl;
      currentParams = params;
      isMounted = true;
      finalResultTab = "chars";
      liveTab = "status";
      autoLoopEnabled = Boolean(params.autoLoop);
      autoSession = autoLoopEnabled ? autoLoopMod.createSession(params.stage, params.difficulty) : null;
      nav.setNavLocked(true);
      buildBattleUi();
      startOneBattleRun();
    },
    unmount: function () {
      isMounted = false;
      stopLoop();
      battle = null;
      vfx = null;
      gaugeTracker = null;
      topElRef = null;
      botElRef = null;
      nav.setNavLocked(false);
    }
  };
});
