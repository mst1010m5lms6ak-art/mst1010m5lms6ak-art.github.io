'use strict';

window.GAME = window.GAME || {};

(function (G) {
  const MODES = [
    { id: 'main',  label: 'メイン' },
    { id: 'event', label: 'イベント' },
    { id: 'arena', label: '闘技場' },
    { id: 'raid',  label: 'レイド' },
    { id: 'wb',    label: 'WB' },
    { id: 'train', label: '鍛錬場' }
  ];

  let curMode = 'main';
  let trainFilter = 'element'; // 'element' | 'race' | 'class'
  let curPrepStage = null;

  function resolveStageFromLast(lq) {
    if (!lq) return G.Stages.buildMainStage(1, 1);
    if (lq.mode === 'event') return G.Stages.buildEventStage(lq.eventId || 'ev1', lq.stageNo || 1);
    if (lq.mode === 'arena') return G.Stages.buildArenaStage(lq.arenaId || 'ar1');
    if (lq.mode === 'raid') return G.Stages.buildRaidStage(lq.raidEl || 0, lq.raidLv || 1);
    if (lq.mode === 'wb') return G.Stages.buildWorldBossStage(lq.wbId || 'wb1');
    if (lq.mode === 'train') return G.Stages.buildTrainingStage(lq.trainId || 'tr_el_0', lq.trainTier || 1);
    return G.Stages.buildMainStage(lq.areaId || 1, lq.stageNo || 1);
  }

  function syncTopForQuest() {
    const st = G.State.get();
    const lq = st.lastQuest;
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const order = document.getElementById('top-order-bar');
    G.DOM.clear(hud);
    detail.classList.add('is-hidden');
    order.classList.add('is-hidden');

    if (curMode === 'main') {
      const area = G.Stages.MAIN_AREAS[(lq.areaId || 1) - 1] || G.Stages.MAIN_AREAS[0];
      G.Guard.setTheme(area.theme);
      G.Renderer.setMode('preview', { unitId: area.boss, clip: 'idle', bg: area.bg });
      hud.appendChild(G.DOM.el('div', 'top-hud-left', `エリア${area.id}・${area.name}`));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', `全10戦・4WAVE`));
    } else if (curMode === 'event') {
      const ev = G.Stages.EVENT_AREAS.find((e) => e.id === lq.eventId) || G.Stages.EVENT_AREAS[0];
      G.Guard.setTheme(ev.theme);
      G.Renderer.setMode('preview', { unitId: ev.boss, clip: 'idle', bg: ev.bg });
      hud.appendChild(G.DOM.el('div', 'top-hud-left', ev.name));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', `${ev.tokenName} ${st.eventTokens[ev.id] || 0}`));
    } else if (curMode === 'arena') {
      G.Guard.setTheme('arena');
      G.Renderer.setMode('preview', { unitId: 'H13', clip: 'idle', bg: 'arena' });
      hud.appendChild(G.DOM.el('div', 'top-hud-left', '烈砂の闘技場（英雄模擬戦）'));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', '4対4'));
    } else if (curMode === 'raid') {
      const rb = G.Stages.RAID_BOSSES[lq.raidEl || 0] || G.Stages.RAID_BOSSES[0];
      G.Guard.setTheme(rb.theme);
      G.Renderer.setMode('preview', { unitId: rb.bossId, clip: 'idle', bg: rb.bg });
      hud.appendChild(G.DOM.el('div', 'top-hud-left', rb.name));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', `Lv.${lq.raidLv || 1} / 10`));
    } else if (curMode === 'wb') {
      const wb = G.Stages.WORLD_BOSSES.find((w) => w.id === lq.wbId) || G.Stages.WORLD_BOSSES[0];
      G.Guard.setTheme(wb.theme);
      G.Renderer.setMode('preview', { unitId: wb.bossId, clip: 'idle', bg: wb.bg });
      hud.appendChild(G.DOM.el('div', 'top-hud-left', wb.name));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', '8人総力戦'));
    } else {
      G.Guard.setTheme('train');
      G.Renderer.setMode('home');
      hud.appendChild(G.DOM.el('div', 'top-hud-left', '鍛錬場（属性・種族・クラス別）'));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', '対象特効＋成長2.2倍'));
    }
  }

  function renderQuest(headerEl, contentEl) {
    const st = G.State.get();
    const lq = st.lastQuest;
    G.DOM.clear(headerEl);

    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', '出撃先選択'));
    const res = G.DOM.el('div', 'res-pills');
    const pGem = G.DOM.el('span', 'res-pill');
    pGem.appendChild(G.DOM.makeIcon('ic_gem', 14));
    pGem.appendChild(G.DOM.el('span', '', String(st.gems)));
    res.appendChild(pGem);
    hbar.appendChild(res);
    headerEl.appendChild(hbar);

    // 6 Mode Tabs
    const tabBar = G.DOM.el('div', 'mode-tabs');
    MODES.forEach((m) => {
      const b = G.DOM.el('button', 'mode-tab' + (curMode === m.id ? ' is-active' : ''), m.label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        curMode = m.id;
        lq.mode = m.id;
        G.State.scheduleSave();
        renderQuest(headerEl, contentEl);
      });
      tabBar.appendChild(b);
    });
    headerEl.appendChild(tabBar);

    G.DOM.renderPreserveScroll(contentEl, (wrap) => {
      if (curMode === 'main') buildMainList(wrap, headerEl, contentEl);
      else if (curMode === 'event') buildEventList(wrap, headerEl, contentEl);
      else if (curMode === 'arena') buildArenaList(wrap);
      else if (curMode === 'raid') buildRaidList(wrap, headerEl, contentEl);
      else if (curMode === 'wb') buildWbList(wrap);
      else buildTrainList(wrap, headerEl, contentEl);
    });

    syncTopForQuest();
    G.Audio.setBgm('home');
  }

  function buildMainList(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const lq = st.lastQuest;
    const areaId = lq.areaId || 1;

    const pills = G.DOM.el('div', 'area-pills');
    G.Stages.MAIN_AREAS.forEach((a) => {
      const b = G.DOM.el('button', 'px-btn px-btn-sm' + (areaId === a.id ? ' is-primary' : ''), `${a.id}.${a.name}`);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        lq.areaId = a.id;
        G.State.scheduleSave();
        renderQuest(headerEl, contentEl);
      });
      pills.appendChild(b);
    });
    wrap.appendChild(pills);

    const list = G.DOM.el('div', 'stage-list');
    for (let sNo = 1; sNo <= 10; sNo++) {
      const stage = G.Stages.buildMainStage(areaId, sNo);
      const cleared = !!st.cleared[stage.key];
      const row = G.DOM.el('div', 'px-card stage-row');
      const info = G.DOM.el('div', 'stage-info');
      info.appendChild(G.DOM.el('div', 'stage-name', `${stage.name} ${cleared ? '【済】' : '【初】'}`));
      info.appendChild(G.DOM.el('div', 'stage-meta', `${stage.subtitle} / 成長目安${stage.growthCap} / 装備:${stage.dropRarities[0]}〜${stage.dropRarities[stage.dropRarities.length - 1]}`));
      row.appendChild(info);
      const btn = G.DOM.el('button', 'px-btn px-btn-sm is-primary', '準備');
      btn.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        lq.mode = 'main'; lq.areaId = areaId; lq.stageNo = sNo;
        G.State.scheduleSave();
        G.Main.openPrep(stage);
      });
      row.appendChild(btn);
      list.appendChild(row);
    }
    wrap.appendChild(list);
  }

  function buildEventList(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const lq = st.lastQuest;
    const evId = lq.eventId || 'ev1';
    const ev = G.Stages.EVENT_AREAS.find((e) => e.id === evId) || G.Stages.EVENT_AREAS[0];

    const pills = G.DOM.el('div', 'subtabs');
    G.Stages.EVENT_AREAS.forEach((e) => {
      const b = G.DOM.el('button', 'subtab-btn' + (ev.id === e.id ? ' is-active' : ''), e.name);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        lq.eventId = e.id;
        G.State.scheduleSave();
        renderQuest(headerEl, contentEl);
      });
      pills.appendChild(b);
    });
    wrap.appendChild(pills);

    // Event Exchange Bar
    const exCard = G.DOM.el('div', 'px-card prep-wrap');
    exCard.appendChild(G.DOM.el('div', 'stage-name', `${ev.tokenName} 所持：${st.eventTokens[ev.id] || 0}（交換所）`));
    const exRow = G.DOM.el('div', 'subtabs');
    [['gems', '星片×200 (80)'], ['shards', '結晶×12 (100)'], ['gear', 'SSR〜MR装備 (140)']].forEach(([k, label]) => {
      const b = G.DOM.el('button', 'px-btn px-btn-sm is-gold', label);
      b.addEventListener('click', () => {
        const res = G.State.exchangeEventReward(ev.id, k);
        if (res.ok) { G.Audio.playSe('confirm'); G.DOM.showToast(res.msg); renderQuest(headerEl, contentEl); }
        else { G.Audio.playSe('cancel'); G.DOM.showToast(res.reason); }
      });
      exRow.appendChild(b);
    });
    exCard.appendChild(exRow);
    wrap.appendChild(exCard);

    const list = G.DOM.el('div', 'stage-list');
    for (let sNo = 1; sNo <= 5; sNo++) {
      const stage = G.Stages.buildEventStage(ev.id, sNo);
      const cleared = !!st.cleared[stage.key];
      const row = G.DOM.el('div', 'px-card stage-row');
      const info = G.DOM.el('div', 'stage-info');
      info.appendChild(G.DOM.el('div', 'stage-name', `${stage.name} ${cleared ? '【済】' : '【初】'}`));
      info.appendChild(G.DOM.el('div', 'stage-meta', `${ev.tokenName}+${stage.tokenReward} / 成長目安${stage.growthCap}`));
      row.appendChild(info);
      const btn = G.DOM.el('button', 'px-btn px-btn-sm is-primary', '準備');
      btn.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        lq.mode = 'event'; lq.eventId = ev.id; lq.stageNo = sNo;
        G.State.scheduleSave();
        G.Main.openPrep(stage);
      });
      row.appendChild(btn);
      list.appendChild(row);
    }
    wrap.appendChild(list);
  }

  function buildArenaList(wrap) {
    const st = G.State.get();
    const list = G.DOM.el('div', 'stage-list');
    G.Stages.ARENA_MATCHES.forEach((a) => {
      const stage = G.Stages.buildArenaStage(a.id);
      const row = G.DOM.el('div', 'px-card stage-row');
      const info = G.DOM.el('div', 'stage-info');
      info.appendChild(G.DOM.el('div', 'stage-name', a.name));
      const names = a.squad.map((id) => G.Roster.HERO_MAP[id].name).join('・');
      info.appendChild(G.DOM.el('div', 'stage-meta', `相手：${names}`));
      info.appendChild(G.DOM.el('div', 'stage-meta', `報酬：闘技場装備(${a.dropRarities[0]}〜${a.dropRarities[a.dropRarities.length - 1]})・星片+${a.gems}`));
      row.appendChild(info);
      const btn = G.DOM.el('button', 'px-btn px-btn-sm is-primary', '準備');
      btn.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        st.lastQuest.mode = 'arena'; st.lastQuest.arenaId = a.id;
        G.State.scheduleSave();
        G.Main.openPrep(stage);
      });
      row.appendChild(btn);
      list.appendChild(row);
    });
    wrap.appendChild(list);
  }

  function buildRaidList(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const lq = st.lastQuest;
    const elIdx = lq.raidEl || 0;
    const lv = lq.raidLv || 1;

    // 6 Element Boss Picker
    const elTabs = G.DOM.el('div', 'mode-tabs');
    G.Stages.RAID_BOSSES.forEach((rb) => {
      const b = G.DOM.el('button', 'mode-tab' + (elIdx === rb.elIdx ? ' is-active' : ''), rb.element);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        lq.raidEl = rb.elIdx;
        G.State.scheduleSave();
        renderQuest(headerEl, contentEl);
      });
      elTabs.appendChild(b);
    });
    wrap.appendChild(elTabs);

    // Level 1..10 Picker + Horizontal Scrub Slider (non-tap gesture!)
    const lvCard = G.DOM.el('div', 'px-card prep-wrap');
    const stage = G.Stages.buildRaidStage(elIdx, lv);
    lvCard.appendChild(G.DOM.el('div', 'stage-name', stage.name));
    lvCard.appendChild(G.DOM.el('div', 'stage-meta', `成長目安${stage.growthCap} / レイド装備：${stage.dropRarities.join('・')} / 星片+${stage.gemReward}`));

    const slider = G.DOM.el('input', 'px-range', null, { type: 'range', min: '1', max: '10', value: String(lv), 'aria-label': 'レイド段階' });
    slider.addEventListener('input', () => {
      lq.raidLv = parseInt(slider.value, 10) || 1;
      renderQuest(headerEl, contentEl);
    });
    lvCard.appendChild(slider);

    const lvGrid = G.DOM.el('div', 'raid-lv-bar');
    for (let i = 1; i <= 10; i++) {
      const b = G.DOM.el('button', 'px-btn px-btn-sm' + (lv === i ? ' is-primary' : ''), 'Lv' + i);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        lq.raidLv = i;
        G.State.scheduleSave();
        renderQuest(headerEl, contentEl);
      });
      lvGrid.appendChild(b);
    }
    lvCard.appendChild(lvGrid);

    const go = G.DOM.el('button', 'px-btn is-primary', `${stage.name} の出撃準備へ`);
    go.addEventListener('click', () => {
      G.Audio.playSe('confirm');
      lq.mode = 'raid';
      G.State.scheduleSave();
      G.Main.openPrep(stage);
    });
    lvCard.appendChild(go);
    wrap.appendChild(lvCard);
  }

  function buildWbList(wrap) {
    const st = G.State.get();
    const list = G.DOM.el('div', 'stage-list');
    G.Stages.WORLD_BOSSES.forEach((wb) => {
      const stage = G.Stages.buildWorldBossStage(wb.id);
      const row = G.DOM.el('div', 'px-card stage-row');
      const info = G.DOM.el('div', 'stage-info');
      info.appendChild(G.DOM.el('div', 'stage-name', wb.name));
      info.appendChild(G.DOM.el('div', 'stage-meta', `前衛4＋後衛4の8人同時出場総力戦 / WB装備(${stage.dropRarities.join('・')})`));
      row.appendChild(info);
      const btn = G.DOM.el('button', 'px-btn px-btn-sm is-gold', '準備');
      btn.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        st.lastQuest.mode = 'wb'; st.lastQuest.wbId = wb.id;
        G.State.scheduleSave();
        G.Main.openPrep(stage);
      });
      row.appendChild(btn);
      list.appendChild(row);
    });
    wrap.appendChild(list);
  }

  function buildTrainList(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const lq = st.lastQuest;
    const tier = lq.trainTier || 1;

    const fBar = G.DOM.el('div', 'subtabs');
    [['element', '属性別(6)'], ['race', '種族別(7)'], ['class', 'クラス別(7)']].forEach(([k, label]) => {
      const b = G.DOM.el('button', 'subtab-btn' + (trainFilter === k ? ' is-active' : ''), label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        trainFilter = k;
        renderQuest(headerEl, contentEl);
      });
      fBar.appendChild(b);
    });
    wrap.appendChild(fBar);

    const tBar = G.DOM.el('div', 'subtabs');
    [[1, '初級(目安460)'], [2, '上級(目安880)'], [3, '極伝(目安1320)']].forEach(([t, label]) => {
      const b = G.DOM.el('button', 'px-btn px-btn-sm' + (tier === t ? ' is-primary' : ''), label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        lq.trainTier = t;
        G.State.scheduleSave();
        renderQuest(headerEl, contentEl);
      });
      tBar.appendChild(b);
    });
    wrap.appendChild(tBar);

    const partyDefs = st.party.map((id) => G.Roster.HERO_MAP[id]).filter(Boolean);
    const list = G.DOM.el('div', 'stage-list');
    G.Stages.TRAINING_LIST.filter((tr) => tr.kind === trainFilter).forEach((tr) => {
      const stage = G.Stages.buildTrainingStage(tr.id, tier);
      const matchCnt = partyDefs.filter((d) =>
        (tr.kind === 'element' && d.element === tr.value) ||
        (tr.kind === 'race' && d.race === tr.value) ||
        (tr.kind === 'class' && d.class === tr.value)
      ).length;
      const row = G.DOM.el('div', 'px-card stage-row');
      const info = G.DOM.el('div', 'stage-info');
      info.appendChild(G.DOM.el('div', 'stage-name', stage.name));
      info.appendChild(G.DOM.el('div', 'stage-meta', `編成内対象：${matchCnt}体 / 結晶+${stage.shardReward}・星片+${stage.gemReward}`));
      row.appendChild(info);
      const btn = G.DOM.el('button', 'px-btn px-btn-sm' + (matchCnt > 0 ? ' is-primary' : ''), matchCnt > 0 ? '準備' : '要対象1体');
      btn.disabled = matchCnt === 0;
      btn.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        lq.mode = 'train'; lq.trainId = tr.id; lq.trainTier = tier;
        G.State.scheduleSave();
        G.Main.openPrep(stage);
      });
      row.appendChild(btn);
      list.appendChild(row);
    });
    wrap.appendChild(list);
  }

  // =========================================================================
  // PRE-BATTLE PREP SCREEN
  // STRICTLY the ONLY place where Auto-Sell is located, plus Auto-Repeat ON/OFF!
  // =========================================================================
  function renderPrep(stageInfo, headerEl, contentEl) {
    curPrepStage = stageInfo;
    const st = G.State.get();
    G.DOM.clear(headerEl);
    G.DOM.clear(contentEl);

    const hbar = G.DOM.el('div', 'header-bar');
    const backBtn = G.DOM.el('button', 'px-btn px-btn-sm', '← 戻る');
    backBtn.addEventListener('click', () => {
      G.Audio.playSe('cancel');
      G.Main.navigate('quest');
    });
    hbar.appendChild(backBtn);
    hbar.appendChild(G.DOM.el('span', 'header-title', '出撃準備'));
    hbar.appendChild(G.DOM.el('span', 'tag-chip', stageInfo.isWorldBoss ? '8人編成' : '4人編成'));
    headerEl.appendChild(hbar);

    // Top half preview
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const order = document.getElementById('top-order-bar');
    G.DOM.clear(hud);
    detail.classList.add('is-hidden');
    order.classList.add('is-hidden');
    hud.appendChild(G.DOM.el('div', 'top-hud-left', stageInfo.name));
    hud.appendChild(G.DOM.el('div', 'top-hud-right', `成長目安 ${stageInfo.growthCap}`));
    G.Guard.setTheme(stageInfo.theme);
    const bossOrLead = stageInfo.waves[stageInfo.waves.length - 1][0];
    G.Renderer.setMode('preview', { unitId: bossOrLead, clip: 'idle', bg: stageInfo.bg });

    const wrap = G.DOM.el('div', 'prep-wrap screen-enter');

    // Stage Info & Party Preview
    const teamIds = stageInfo.isWorldBoss ? st.wbParty.filter(Boolean) : st.party.filter(Boolean);
    const syns = G.State.getActiveSynergies(teamIds);
    const partyCard = G.DOM.el('div', 'px-card prep-wrap');
    const pHead = G.DOM.el('div', 'prep-row');
    pHead.appendChild(G.DOM.el('span', 'stage-name', `出撃編成（${teamIds.length}体・シナジー${syns.length}）`));
    partyCard.appendChild(pHead);

    const miniStrip = G.DOM.el('div', 'unit-row-tags');
    teamIds.forEach((hid) => {
      const def = G.Roster.HERO_MAP[hid];
      const chip = G.DOM.el('span', 'tag-chip');
      chip.appendChild(G.DOM.makeUnitThumb(hid, 18));
      chip.appendChild(G.DOM.el('span', '', def.name));
      miniStrip.appendChild(chip);
    });
    partyCard.appendChild(miniStrip);
    wrap.appendChild(partyCard);

    // Auto-Repeat ON/OFF (Unlimited only — simple & clear!)
    const autoCard = G.DOM.el('div', 'px-card prep-row');
    const autoInfo = G.DOM.el('div', 'stage-info');
    autoInfo.appendChild(G.DOM.el('div', 'stage-name', '自動周回'));
    autoInfo.appendChild(G.DOM.el('div', 'stage-meta', '勝利時に自動で次戦へ進みます（戦闘中OFFで現戦闘後に結果へ）'));
    autoCard.appendChild(autoInfo);
    const autoBtn = G.DOM.el('button', 'px-btn px-btn-sm' + (st.prep.autoRepeat ? ' is-on' : ''), st.prep.autoRepeat ? 'ON（周回中）' : 'OFF');
    autoBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      st.prep.autoRepeat = !st.prep.autoRepeat;
      G.State.scheduleSave();
      renderPrep(stageInfo, headerEl, contentEl);
    });
    autoCard.appendChild(autoBtn);
    wrap.appendChild(autoCard);

    // Auto-Sell Settings (STRICTLY ONLY ON THIS PRE-BATTLE PREP SCREEN!)
    const sellCard = G.DOM.el('div', 'px-card');
    sellCard.appendChild(G.DOM.el('div', 'stage-name', '自動売却（獲得した指定レア装備を即座に金貨化）'));
    const sellGrid = G.DOM.el('div', 'autosell-grid');
    G.Const.RARITIES.forEach((rar) => {
      const on = !!st.prep.autoSell[rar];
      const b = G.DOM.el('button', 'px-btn px-btn-sm' + (on ? ' is-on' : ''), `${rar} ${on ? '売却' : '保管'}`);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        st.prep.autoSell[rar] = !st.prep.autoSell[rar];
        G.State.scheduleSave();
        renderPrep(stageInfo, headerEl, contentEl);
      });
      sellGrid.appendChild(b);
    });
    sellCard.appendChild(sellGrid);
    wrap.appendChild(sellCard);

    // Training condition check
    let canStart = teamIds.length > 0;
    if (stageInfo.mode === 'train') {
      const defs = teamIds.map((id) => G.Roster.HERO_MAP[id]).filter(Boolean);
      const ok = defs.some((d) =>
        (stageInfo.trainKind === 'element' && d.element === stageInfo.trainValue) ||
        (stageInfo.trainKind === 'race' && d.race === stageInfo.trainValue) ||
        (stageInfo.trainKind === 'class' && d.class === stageInfo.trainValue)
      );
      if (!ok) canStart = false;
    }

    // Launch Battle Button
    const startBtn = G.DOM.el('button', 'px-btn is-gold', canStart ? '出撃開始' : '出撃条件を満たしていません');
    startBtn.disabled = !canStart;
    startBtn.addEventListener('click', () => {
      G.Audio.playSe('confirm');
      G.Main.startBattle(stageInfo);
    });
    wrap.appendChild(startBtn);

    contentEl.appendChild(wrap);
  }

  function swipeMode(dir) {
    const idx = MODES.findIndex((m) => m.id === curMode);
    const next = (idx + dir + MODES.length) % MODES.length;
    curMode = MODES[next].id;
    G.State.get().lastQuest.mode = curMode;
    G.Main.refreshCurrent();
  }

  G.UIQuest = {
    renderQuest,
    renderPrep,
    resolveStageFromLast,
    swipeMode,
    getPrepStage: () => curPrepStage
  };
})(window.GAME);
