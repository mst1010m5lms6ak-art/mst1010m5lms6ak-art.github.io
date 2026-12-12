'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let deckRefs = null;

  function renderBattle(headerEl, contentEl) {
    const b = G.Battle.get();
    if (!b) return;
    G.DOM.clear(headerEl);
    G.DOM.clear(contentEl);

    // Header bar shows Stage + Wave + WB/Auto info (no party/gear editing buttons during battle!)
    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', b.stage.name));
    const rightTxt = b.stage.isWorldBoss
      ? `残り行動 ${b.wbActionsLeft} / 累計 ${b.wbTotalDamage}`
      : `WAVE ${b.waveIdx + 1}/${b.waveTotal}` + (b.autoRepeat ? `・周回${b.session.runs + 1}` : '');
    const statusChip = G.DOM.el('span', 'tag-chip', rightTxt);
    hbar.appendChild(statusChip);
    headerEl.appendChild(hbar);

    const deck = G.DOM.el('div', 'battle-deck');

    // 1. Primary Enemy / Boss Bar (HP + BREAK + Statuses)
    const enemyBox = G.DOM.el('div', 'battle-enemy-bar');
    deck.appendChild(enemyBox);

    // 2. Hero Party Cards (4 units, or Front 4 / Back 4 toggle for World Boss 8-unit total war!)
    const partyWrap = G.DOM.el('div', 'battle-party-grid');
    deck.appendChild(partyWrap);

    // 3. Fixed 2-line Combat Log Box (strict 36px height — ZERO layout shift!)
    const logBox = G.DOM.el('div', 'battle-log-box');
    deck.appendChild(logBox);

    // 4. Thumb Control Bar (Speed 1x/2x/3x, Auto-Repeat OFF if active, WB Front/Back toggle if WB, Retreat)
    const ctrlBar = G.DOM.el('div', 'battle-controls');

    const spdBtn = G.DOM.el('button', 'px-btn px-btn-sm is-primary', `速度 ${b.speed}倍`);
    spdBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      const next = b.speed === 1 ? 2 : b.speed === 2 ? 3 : 1;
      G.Battle.setSpeed(next);
      spdBtn.textContent = `速度 ${next}倍`;
    });
    ctrlBar.appendChild(spdBtn);

    if (b.stage.isWorldBoss && b.heroes.length > 4) {
      const wbBtn = G.DOM.el('button', 'px-btn px-btn-sm', b.wbPage === 0 ? '表示：前衛4' : '表示：後衛4');
      wbBtn.addEventListener('click', () => {
        G.Audio.playSe('tap');
        G.Battle.setWbPage(b.wbPage === 0 ? 1 : 0);
        wbBtn.textContent = b.wbPage === 0 ? '表示：前衛4' : '表示：後衛4';
        syncLiveBars();
      });
      ctrlBar.appendChild(wbBtn);
    }

    if (b.autoRepeat) {
      const offBtn = G.DOM.el('button', 'px-btn px-btn-sm is-on', '自動周回OFF');
      offBtn.addEventListener('click', () => {
        G.Audio.playSe('cancel');
        G.Battle.toggleAutoRepeatOff();
        offBtn.textContent = 'この戦闘で終了';
        offBtn.classList.remove('is-on');
        offBtn.disabled = true;
      });
      ctrlBar.appendChild(offBtn);
    }

    const retBtn = G.DOM.el('button', 'px-btn px-btn-sm is-danger', '撤退');
    retBtn.addEventListener('click', () => {
      G.Audio.playSe('cancel');
      G.Battle.retreat();
    });
    ctrlBar.appendChild(retBtn);
    deck.appendChild(ctrlBar);

    contentEl.appendChild(deck);
    deckRefs = { statusChip, enemyBox, partyWrap, logBox };
    syncLiveBars();
  }

  function syncLiveBars() {
    const b = G.Battle.get();
    if (!b || !deckRefs) return;

    // Top HUD & Pixel Portrait Action Order Bar (view-only)
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const orderBar = document.getElementById('top-order-bar');
    detail.classList.add('is-hidden');
    orderBar.classList.remove('is-hidden');

    G.DOM.clear(hud);
    hud.appendChild(G.DOM.el('div', 'top-hud-left', b.stage.name));
    const waveText = b.stage.isWorldBoss
      ? `残り${b.wbActionsLeft}行動 / 総ダメ ${b.wbTotalDamage}`
      : `WAVE ${b.waveIdx + 1}/${b.waveTotal}` + (b.autoRepeat ? ` / ${b.session.runs + 1}周目` : '');
    hud.appendChild(G.DOM.el('div', 'top-hud-right', waveText));
    deckRefs.statusChip.textContent = waveText;

    // Action Order Bar with pixel portraits
    G.DOM.clear(orderBar);
    orderBar.appendChild(G.DOM.el('span', 'order-label', '行動順'));
    const ord = G.Battle.getActionOrder(9);
    for (let i = 0; i < ord.length; i++) {
      const it = ord[i];
      const slot = G.DOM.el('div', 'order-slot ' + (it.u.side === 'hero' ? 'is-hero' : 'is-enemy') + (it.isNow ? ' is-now' : ''));
      slot.appendChild(G.DOM.makeUnitThumb(it.u.id, 20));
      orderBar.appendChild(slot);
    }

    // Enemy / Boss Summary
    G.DOM.clear(deckRefs.enemyBox);
    const liveEnemies = b.enemies.filter((e) => e.hp > 0);
    const mainEnemy = liveEnemies.find((e) => e.isBoss) || liveEnemies[0] || b.enemies[0];
    if (mainEnemy) {
      const top = G.DOM.el('div', 'battle-enemy-top');
      const nameSpan = G.DOM.el('span', 'unit-row-tags');
      nameSpan.appendChild(G.DOM.makeIcon('el_' + G.Const.ELEMENT_IDX[mainEnemy.element], 14));
      nameSpan.appendChild(G.DOM.el('span', '', `${mainEnemy.name}（残敵${liveEnemies.length}）`));
      if (mainEnemy.brokenTurns > 0) {
        nameSpan.appendChild(G.DOM.el('span', 'rar-badge rar-SSR', 'BREAK'));
      }
      Object.keys(mainEnemy.buffs).slice(0, 2).forEach((k) => {
        const bd = G.Const.BUFF_DEFS[k];
        if (bd) nameSpan.appendChild(G.DOM.makeIcon(bd.icon, 11));
      });
      Object.keys(mainEnemy.statuses).slice(0, 3).forEach((k) => {
        const sd = G.Const.STATUS_DEFS[k];
        if (sd) nameSpan.appendChild(G.DOM.makeIcon(sd.icon, 11));
      });
      top.appendChild(nameSpan);
      const hpPct = Math.round((mainEnemy.hp / mainEnemy.maxHp) * 100);
      top.appendChild(G.DOM.el('span', 'stat-v', `HP ${mainEnemy.hp}/${mainEnemy.maxHp} (${hpPct}%)`));
      deckRefs.enemyBox.appendChild(top);

      const meters = G.DOM.el('div', 'battle-meters-2');
      meters.appendChild(G.DOM.makeMeter(hpPct, 'meter-hp-lo'));
      const brkPct = mainEnemy.brkMax > 0
        ? (mainEnemy.brokenTurns > 0 ? 0 : Math.round((mainEnemy.brk / mainEnemy.brkMax) * 100))
        : 0;
      const brkWrap = G.DOM.el('div', '');
      brkWrap.appendChild(G.DOM.makeMeter(brkPct, 'meter-brk'));
      meters.appendChild(brkWrap);
      deckRefs.enemyBox.appendChild(meters);
    }

    // Party 4-unit status deck (or current 4 of WB 8)
    G.DOM.clear(deckRefs.partyWrap);
    const sliceStart = b.stage.isWorldBoss ? b.wbPage * 4 : 0;
    const shownHeroes = b.heroes.slice(sliceStart, sliceStart + 4);
    shownHeroes.forEach((h) => {
      const isActing = b.activeAction && b.activeAction.actor === h;
      const card = G.DOM.el('div', 'battle-unit-card' + (isActing ? ' is-acting' : '') + (h.hp <= 0 ? ' is-down' : ''));
      const head = G.DOM.el('div', 'b-unit-head');
      const nl = G.DOM.el('span', 'unit-row-tags');
      nl.appendChild(G.DOM.makeIcon('el_' + G.Const.ELEMENT_IDX[h.element], 12));
      nl.appendChild(G.DOM.el('span', '', h.name));
      head.appendChild(nl);
      head.appendChild(G.DOM.el('span', 'stat-v', `${h.hp}/${h.maxHp}`));
      card.appendChild(head);

      const hpPct = (h.hp / h.maxHp) * 100;
      card.appendChild(G.DOM.makeMeter(hpPct, hpPct < 30 ? 'meter-hp-lo' : 'meter-hp'));
      card.appendChild(G.DOM.makeMeter(h.atb, 'meter-atb'));

      // Skill 1/2/3 CT Pills
      const ctStrip = G.DOM.el('div', 'ct-strip');
      for (let si = 0; si < 3; si++) {
        const rem = h.cts[si] || 0;
        const p = G.DOM.el('div', 'ct-pill' + (rem === 0 ? ' is-ready' : ''), rem === 0 ? `技${si + 1}:可` : `技${si + 1}:${rem}`);
        ctStrip.appendChild(p);
      }
      card.appendChild(ctStrip);

      // Active buffs & statuses compact indicators
      const bKeys = Object.keys(h.buffs);
      const sKeys = Object.keys(h.statuses);
      if (bKeys.length || sKeys.length) {
        const tagRow = G.DOM.el('div', 'unit-row-tags');
        bKeys.slice(0, 3).forEach((k) => {
          const def = G.Const.BUFF_DEFS[k];
          if (def) tagRow.appendChild(G.DOM.makeIcon(def.icon, 11));
        });
        sKeys.slice(0, 3).forEach((k) => {
          const def = G.Const.STATUS_DEFS[k];
          if (def) tagRow.appendChild(G.DOM.makeIcon(def.icon, 11));
        });
        card.appendChild(tagRow);
      }
      deckRefs.partyWrap.appendChild(card);
    });

    // Fixed 2-line Combat Log
    G.DOM.clear(deckRefs.logBox);
    b.logs.forEach((line) => {
      deckRefs.logBox.appendChild(G.DOM.el('div', '', line));
    });
  }

  // =========================================================================
  // RESULT SCREEN (Growth Gains + Drops + Auto-Sold Summary + Cumulative Runs)
  // =========================================================================
  function renderResult(res, headerEl, contentEl) {
    deckRefs = null;
    G.DOM.clear(headerEl);
    G.DOM.clear(contentEl);

    const hud = document.getElementById('top-hud');
    const orderBar = document.getElementById('top-order-bar');
    orderBar.classList.add('is-hidden');
    G.DOM.clear(hud);
    hud.appendChild(G.DOM.el('div', 'top-hud-left', res.stage.name));
    hud.appendChild(G.DOM.el('div', 'top-hud-right', res.isWin ? '戦闘勝利' : (res.outcome === 'retreat' ? '撤退' : '敗北')));

    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', '戦闘結果'));
    hbar.appendChild(G.DOM.el('span', 'tag-chip', `累計 ${res.session.runs} 戦`));
    headerEl.appendChild(hbar);

    const box = G.DOM.el('div', 'result-box screen-enter');

    const titleTxt = res.outcome === 'victory' ? '勝利！'
      : res.outcome === 'score_end' ? `総力戦終了（総与ダメ ${res.wbTotalDamage}）`
      : res.outcome === 'retreat' ? '戦場から撤退しました'
      : '敗北…編成や装備を見直そう';
    const banner = G.DOM.el('div', 'result-banner');
    banner.appendChild(G.DOM.el('span', '', titleTxt));
    if (res.firstClearBonus > 0) banner.appendChild(G.DOM.el('span', 'tag-chip', `初回星片+${res.firstClearBonus}`));
    box.appendChild(banner);

    // Rewards Summary
    const ses = res.session;
    const rew = G.DOM.el('div', 'px-card');
    const rewTags = G.DOM.el('div', 'unit-row-tags');
    rewTags.appendChild(G.DOM.el('span', 'tag-chip', `金貨 +${ses.gold}`));
    rewTags.appendChild(G.DOM.el('span', 'tag-chip', `星片 +${ses.gems}`));
    if (ses.shards > 0) rewTags.appendChild(G.DOM.el('span', 'tag-chip', `覚醒の結晶 +${ses.shards}`));
    if (ses.tokens > 0) rewTags.appendChild(G.DOM.el('span', 'tag-chip', `イベント通貨 +${ses.tokens}`));
    if (ses.autoSoldCount > 0) rewTags.appendChild(G.DOM.el('span', 'tag-chip', `自動売却 ${ses.autoSoldCount}個 (+${ses.autoSoldGold}金貨)`));
    rew.appendChild(rewTags);
    box.appendChild(rew);

    // Post-Battle Stat Growth Report (Romancing SaGa RS feel — NO Lv!)
    const growthKeys = Object.keys(ses.growth);
    if (growthKeys.length > 0) {
      const gCard = G.DOM.el('div', 'px-card');
      gCard.appendChild(G.DOM.el('div', 'skill-mini-title', '能力成長'));
      const gList = G.DOM.el('div', 'growth-list');
      const lbl = { hp: 'HP', patk: '物攻', matk: '魔攻', pdef: '物防', mdef: '魔防', spd: '速', luck: '運' };
      growthKeys.forEach((hid) => {
        const gr = ses.growth[hid];
        const parts = Object.keys(gr.gains).map((k) => `${lbl[k]}+${gr.gains[k]}`).join(' ');
        gList.appendChild(G.DOM.el('div', 'skill-mini-box', `${gr.name}：${parts}`));
      });
      gCard.appendChild(gList);
      box.appendChild(gCard);
    }

    // Dropped Gear List
    if (ses.drops.length > 0) {
      const dCard = G.DOM.el('div', 'px-card');
      dCard.appendChild(G.DOM.el('div', 'skill-mini-title', `獲得装備（${ses.drops.length}点）`));
      const dTags = G.DOM.el('div', 'unit-row-tags');
      ses.drops.slice(0, 12).forEach((g) => {
        const chip = G.DOM.el('span', 'tag-chip');
        chip.appendChild(G.DOM.makeRarityBadge(g.rarity));
        chip.appendChild(G.DOM.el('span', '', g.name));
        dTags.appendChild(chip);
      });
      dCard.appendChild(dTags);
      box.appendChild(dCard);
    }

    // Action Buttons (unique purposes, zero duplicates — includes 1-tap Next Stage on victory!)
    const acts = G.DOM.el('div', 'battle-controls');
    const nextStage = res.isWin ? G.Stages.getNextStage(res.stage) : null;
    if (nextStage) {
      const nextBtn = G.DOM.el('button', 'px-btn is-gold', '次の戦場へ');
      nextBtn.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        const lq = G.State.get().lastQuest;
        if (nextStage.mode === 'main') { lq.areaId = nextStage.areaId; lq.stageNo = nextStage.stageNo; }
        else if (nextStage.mode === 'event') { lq.eventId = nextStage.eventId; lq.stageNo = nextStage.stageNo; }
        else if (nextStage.mode === 'raid') { lq.raidLv = nextStage.raidLv; }
        else if (nextStage.mode === 'train') { lq.trainTier = nextStage.tier; }
        G.State.scheduleSave();
        G.Main.openPrep(nextStage);
      });
      acts.appendChild(nextBtn);
    }
    const reBtn = G.DOM.el('button', 'px-btn' + (nextStage ? ' is-primary' : ' is-gold'), '再出撃');
    reBtn.addEventListener('click', () => {
      G.Audio.playSe('confirm');
      G.Main.startBattle(res.stage);
    });
    const prepBtn = G.DOM.el('button', 'px-btn', '出撃準備');
    prepBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      G.Main.openPrep(res.stage);
    });
    const homeBtn = G.DOM.el('button', 'px-btn', 'ホーム');
    homeBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      G.Main.navigate('home');
    });
    acts.appendChild(reBtn);
    acts.appendChild(prepBtn);
    acts.appendChild(homeBtn);
    box.appendChild(acts);

    contentEl.appendChild(box);
    G.Renderer.setMode('home');
    G.Audio.setBgm('home');
  }

  G.UIBattle = {
    renderBattle,
    syncLiveBars,
    renderResult
  };
})(window.GAME);
