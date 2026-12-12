'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let selectedHeroId = null;

  function renderTopOverlay() {
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const order = document.getElementById('top-order-bar');
    G.DOM.clear(hud);
    order.classList.add('is-hidden');

    const st = G.State.get();
    const areaId = (st.lastQuest && st.lastQuest.areaId) || 1;
    const area = G.Stages.MAIN_AREAS[areaId - 1] || G.Stages.MAIN_AREAS[0];
    hud.appendChild(G.DOM.el('div', 'top-hud-left', `拠点・${area.name}`));
    hud.appendChild(G.DOM.el('div', 'top-hud-right', `仲間 ${Object.keys(st.heroes).length} / ${G.Roster.HEROES.length}`));

    if (selectedHeroId && st.heroes[selectedHeroId]) {
      renderHeroTopDetail(detail, selectedHeroId);
      detail.classList.remove('is-hidden');
      const def = G.Roster.HERO_MAP[selectedHeroId];
      G.Guard.setTheme(G.Const.ELEMENT_THEMES[G.Const.ELEMENT_IDX[def.element]] || 'fantasy');
      G.Renderer.setMode('preview', { unitId: selectedHeroId, clip: 'idle', bg: area.bg, detailOpen: true });
    } else {
      detail.classList.add('is-hidden');
      G.Guard.setTheme(area.theme);
      G.Renderer.setMode('home');
    }
  }

  function renderHeroTopDetail(container, heroId) {
    G.DOM.clear(container);
    const def = G.Roster.HERO_MAP[heroId];
    const h = G.State.get().heroes[heroId];
    const syns = G.State.getActiveSynergies(G.State.get().party);
    const stats = G.State.computeHeroStats(heroId, syns, false);

    const head = G.DOM.el('div', 'detail-top-head');
    const left = G.DOM.el('div', 'unit-row-tags');
    left.appendChild(G.DOM.makeRarityBadge(def.rarity));
    left.appendChild(G.DOM.makeIcon('el_' + G.Const.ELEMENT_IDX[def.element], 13));
    left.appendChild(G.DOM.el('span', 'detail-name', def.name));
    head.appendChild(left);
    head.appendChild(G.DOM.el('span', 'tag-chip', `${def.race}/${def.class} 覚醒${h.awaken}`));
    container.appendChild(head);

    if (def.lore) {
      container.appendChild(G.DOM.el('div', 'detail-lore', def.lore));
    }

    const grid = G.DOM.el('div', 'detail-grid-4');
    [['HP', stats.hp], ['物攻', stats.patk], ['魔攻', stats.matk], ['物防', stats.pdef],
     ['魔防', stats.mdef], ['速度', stats.spd], ['運', stats.luck], ['セット', stats.activeSets.length + '発動']].forEach(([k, v]) => {
      const cell = G.DOM.el('div', 'stat-cell');
      cell.appendChild(G.DOM.el('span', 'stat-k', k));
      cell.appendChild(G.DOM.el('span', 'stat-v', v));
      grid.appendChild(cell);
    });
    container.appendChild(grid);

    const skBox = G.DOM.el('div', 'skill-mini-box');
    const skTxt = def.skills.map((sk, i) => `技${i + 1}:${sk.name}(熟${h.mastery[i]})`).join(' ／ ');
    skBox.appendChild(G.DOM.el('div', 'skill-mini-title', skTxt));
    container.appendChild(skBox);
  }

  function render(headerEl, contentEl) {
    G.DOM.clear(headerEl);
    G.DOM.clear(contentEl);

    const st = G.State.get();
    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', '旅団拠点'));
    const res = G.DOM.el('div', 'res-pills');
    const pGem = G.DOM.el('span', 'res-pill');
    pGem.appendChild(G.DOM.makeIcon('ic_gem', 14));
    pGem.appendChild(G.DOM.el('span', '', String(st.gems)));
    const pGold = G.DOM.el('span', 'res-pill');
    pGold.appendChild(G.DOM.makeIcon('ic_coin', 14));
    pGold.appendChild(G.DOM.el('span', '', String(st.gold)));
    const pShard = G.DOM.el('span', 'res-pill');
    pShard.appendChild(G.DOM.makeIcon('ic_star', 14));
    pShard.appendChild(G.DOM.el('span', '', String(st.shards)));
    res.appendChild(pGem);
    res.appendChild(pGold);
    res.appendChild(pShard);
    hbar.appendChild(res);
    headerEl.appendChild(hbar);

    const wrap = G.DOM.el('div', 'home-grid screen-enter');

    // Active 4-Hero Party Strip (re-tap toggles detail view on top half — NO close button!)
    const strip = G.DOM.el('div', 'home-party-strip');
    st.party.forEach((hid) => {
      const def = G.Roster.HERO_MAP[hid];
      const h = st.heroes[hid];
      if (!def || !h) return;
      const card = G.DOM.el('div', 'home-member-card' + (selectedHeroId === hid ? ' is-selected' : ''));
      card.appendChild(G.DOM.makeRarityBadge(def.rarity));
      card.appendChild(G.DOM.makeUnitThumb(hid, 38));
      card.appendChild(G.DOM.el('div', 'home-member-name', def.name));
      card.appendChild(G.DOM.el('div', 'tag-chip', `${def.element}・覚醒${h.awaken}`));
      card.addEventListener('click', () => {
        G.Audio.playSe('tap');
        selectedHeroId = (selectedHeroId === hid) ? null : hid;
        renderTopOverlay();
        render(headerEl, contentEl);
      });
      strip.appendChild(card);
    });
    wrap.appendChild(strip);

    // Active Synergies Display
    const syns = G.State.getActiveSynergies(st.party);
    const synBox = G.DOM.el('div', 'syn-bar');
    synBox.appendChild(G.DOM.el('span', 'skill-mini-title', '発動シナジー：'));
    if (syns.length === 0) {
      synBox.appendChild(G.DOM.el('span', 'stat-k', '編成の組み合わせで発動'));
    } else {
      syns.forEach((syn) => {
        synBox.appendChild(G.DOM.el('span', 'tag-chip', `${syn.name}（${syn.desc}）`));
      });
    }
    wrap.appendChild(synBox);

    // Quick-Launch Card to Last Quest Prep (Single unique purpose button — no duplicate nav buttons!)
    const lq = st.lastQuest || { mode: 'main', areaId: 1, stageNo: 1 };
    const quickStage = G.UIQuest.resolveStageFromLast(lq);
    const quickCard = G.DOM.el('div', 'px-card stage-row');
    const qInfo = G.DOM.el('div', 'stage-info');
    qInfo.appendChild(G.DOM.el('div', 'stage-name', `直前の戦場：${quickStage.name}`));
    qInfo.appendChild(G.DOM.el('div', 'stage-meta', `${quickStage.subtitle} / 成長目安 ${quickStage.growthCap}`));
    quickCard.appendChild(qInfo);
    const goBtn = G.DOM.el('button', 'px-btn is-primary', '出撃準備');
    goBtn.addEventListener('click', () => {
      G.Audio.playSe('confirm');
      selectedHeroId = null;
      G.Main.openPrep(quickStage);
    });
    quickCard.appendChild(goBtn);
    wrap.appendChild(quickCard);

    // Concise guidance note (zero meta words!)
    const tip = G.DOM.el('div', 'px-card');
    tip.appendChild(G.DOM.el('div', 'stage-meta', '仲間カードをタップすると詳細確認（再タップで解除）。編成・育成・装備は「キャラ」から行えます。'));
    wrap.appendChild(tip);

    contentEl.appendChild(wrap);
    renderTopOverlay();
    G.Audio.setBgm('home');
  }

  function resetSelection() { selectedHeroId = null; }

  G.UIHome = {
    render,
    renderHeroTopDetail,
    resetSelection
  };
})(window.GAME);
