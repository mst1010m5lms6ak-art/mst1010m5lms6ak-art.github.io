'use strict';

window.GAME = window.GAME || {};

(function (G) {
  const BANNERS = [
    { id: 'standard', label: '常設召喚', desc: '全24体の仲間が登場（10連はSR以上1枠確定）', theme: 'sky' },
    { id: 'el_0', label: '炎召喚', desc: '炎属性の仲間が出現率大幅上昇', theme: 'fire' },
    { id: 'el_1', label: '水召喚', desc: '水属性の仲間が出現率大幅上昇', theme: 'water' },
    { id: 'el_2', label: '風召喚', desc: '風属性の仲間が出現率大幅上昇', theme: 'wind' },
    { id: 'el_3', label: '光召喚', desc: '光属性の仲間が出現率大幅上昇', theme: 'light' },
    { id: 'el_4', label: '闇召喚', desc: '闇属性の仲間が出現率大幅上昇', theme: 'dark' },
    { id: 'el_5', label: '無召喚', desc: '無属性の仲間が出現率大幅上昇', theme: 'null' }
  ];

  let curBanner = 'standard';
  let lastResults = null;
  let playingCinema = false;

  function render(headerEl, contentEl) {
    const st = G.State.get();
    const banner = BANNERS.find((b) => b.id === curBanner) || BANNERS[0];

    G.DOM.clear(headerEl);
    G.DOM.clear(contentEl);

    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', '星界召喚'));
    const res = G.DOM.el('div', 'res-pills');
    const pGem = G.DOM.el('span', 'res-pill');
    pGem.appendChild(G.DOM.makeIcon('ic_gem', 14));
    pGem.appendChild(G.DOM.el('span', '', String(st.gems)));
    const pPity = G.DOM.el('span', 'res-pill', `天井 ${st.pity}/50`);
    res.appendChild(pGem);
    res.appendChild(pPity);
    hbar.appendChild(res);
    headerEl.appendChild(hbar);

    // Top half HUD
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const order = document.getElementById('top-order-bar');
    detail.classList.add('is-hidden');
    order.classList.add('is-hidden');
    G.DOM.clear(hud);
    hud.appendChild(G.DOM.el('div', 'top-hud-left', banner.label));
    hud.appendChild(G.DOM.el('div', 'top-hud-right', `所持仲間 ${Object.keys(st.heroes).length}/${G.Roster.HEROES.length}`));

    G.Guard.setTheme(banner.theme);
    if (!playingCinema) {
      const showcaseId = lastResults && lastResults.length
        ? lastResults[0].hero.id
        : (curBanner.startsWith('el_')
            ? G.Roster.HEROES.find((h) => h.element === G.Const.ELEMENTS[parseInt(curBanner.slice(3), 10)]).id
            : 'H16');
      G.Renderer.setMode('preview', { unitId: showcaseId, clip: 'idle', bg: 'wb' });
      G.Audio.setBgm('summon');
    }

    const wrap = G.DOM.el('div', 'summon-panel screen-enter');

    // Banner Selector Pills
    const bGrid = G.DOM.el('div', 'banner-pills');
    BANNERS.forEach((b) => {
      const btn = G.DOM.el('button', 'px-btn px-btn-sm' + (curBanner === b.id ? ' is-primary' : ''), b.label.replace('召喚', ''));
      btn.disabled = playingCinema;
      btn.addEventListener('click', () => {
        G.Audio.playSe('tap');
        curBanner = b.id;
        lastResults = null;
        render(headerEl, contentEl);
      });
      bGrid.appendChild(btn);
    });
    wrap.appendChild(bGrid);

    // Banner Description + Rates
    const infoCard = G.DOM.el('div', 'px-card');
    infoCard.appendChild(G.DOM.el('div', 'stage-name', `${banner.label} — ${banner.desc}`));
    infoCard.appendChild(G.DOM.el('div', 'stage-meta', '提供割合：MR 2% / LR 4% / UR 8% / SSR 14% / SR 22% / R 26% / N 24%（重複時は覚醒の結晶へ自動変換）'));
    wrap.appendChild(infoCard);

    // Summon Action Buttons (1x & 10x)
    const acts = G.DOM.el('div', 'summon-actions');
    const b1 = G.DOM.el('button', 'px-btn is-primary', '1回召喚（星片100）');
    b1.disabled = playingCinema || st.gems < 100;
    b1.addEventListener('click', () => triggerSummon(1, headerEl, contentEl));

    const b10 = G.DOM.el('button', 'px-btn is-gold', '10連召喚（星片1000）');
    b10.disabled = playingCinema || st.gems < 1000;
    b10.addEventListener('click', () => triggerSummon(10, headerEl, contentEl));

    acts.appendChild(b1);
    acts.appendChild(b10);
    wrap.appendChild(acts);

    // Pity Exchange Button
    const pityBtn = G.DOM.el('button', 'px-btn px-btn-sm' + (st.pity >= 50 ? ' is-gold' : ''),
      st.pity >= 50 ? `天井交換する（${st.pity}/50・任意キャラ獲得）` : `天井交換まであと ${Math.max(0, 50 - st.pity)} 回`);
    pityBtn.disabled = playingCinema || st.pity < 50;
    pityBtn.addEventListener('click', () => openPityModal(headerEl, contentEl));
    wrap.appendChild(pityBtn);

    // Summon Results Display
    if (playingCinema) {
      wrap.appendChild(G.DOM.el('div', 'empty-note', '星盤を起動中…'));
    } else if (lastResults && lastResults.length) {
      const rCard = G.DOM.el('div', 'px-card');
      rCard.appendChild(G.DOM.el('div', 'skill-mini-title', `召喚結果（${lastResults.length}回）`));
      const rGrid = G.DOM.el('div', 'summon-results-grid');
      lastResults.forEach((it) => {
        const row = G.DOM.el('div', 'px-card unit-row-card');
        row.appendChild(G.DOM.makeUnitThumb(it.hero.id, 32));
        const inf = G.DOM.el('div', 'unit-row-info');
        inf.appendChild(G.DOM.el('div', 'unit-row-name', it.hero.name));
        const tags = G.DOM.el('div', 'unit-row-tags');
        tags.appendChild(G.DOM.makeRarityBadge(it.hero.rarity));
        tags.appendChild(G.DOM.el('span', 'tag-chip', it.isNew ? '新加入！' : `結晶+${it.shardsGained}`));
        inf.appendChild(tags);
        row.appendChild(inf);
        rGrid.appendChild(row);
      });
      rCard.appendChild(rGrid);
      wrap.appendChild(rCard);
    }

    contentEl.appendChild(wrap);
  }

  function triggerSummon(count, headerEl, contentEl) {
    const r = G.State.doSummon(curBanner, count);
    if (!r.ok) {
      G.Audio.playSe('cancel');
      G.DOM.showToast(r.reason);
      return;
    }
    playingCinema = true;
    lastResults = null;
    render(headerEl, contentEl);

    G.Renderer.startSummonCinema(r.results, () => {
      playingCinema = false;
      lastResults = r.results;
      render(headerEl, contentEl);
    });
  }

  function openPityModal(headerEl, contentEl) {
    G.Audio.playSe('confirm');
    G.DOM.showModal((box, close) => {
      box.appendChild(G.DOM.el('div', 'header-title', '天井交換（好きな仲間を1体獲得）'));
      const grid = G.DOM.el('div', 'roster-grid');
      G.Roster.SORTED_HEROES.forEach((h) => {
        const owned = !!G.State.get().heroes[h.id];
        const card = G.DOM.el('div', 'px-card unit-row-card');
        card.appendChild(G.DOM.makeUnitThumb(h.id, 30));
        const info = G.DOM.el('div', 'unit-row-info');
        info.appendChild(G.DOM.el('div', 'unit-row-name', h.name));
        const tags = G.DOM.el('div', 'unit-row-tags');
        tags.appendChild(G.DOM.makeRarityBadge(h.rarity));
        tags.appendChild(G.DOM.el('span', 'tag-chip', owned ? '所持済' : '未所持'));
        info.appendChild(tags);
        card.appendChild(info);
        card.addEventListener('click', () => {
          const ex = G.State.exchangePity(h.id);
          if (ex.ok) {
            G.Audio.playSe('summon_high');
            G.DOM.showToast(ex.isNew ? `${h.name} を仲間に迎えました！` : `${h.name} 交換：結晶+${ex.shardsGained}`);
            close();
            render(headerEl, contentEl);
          }
        });
        grid.appendChild(card);
      });
      box.appendChild(grid);
      const cancelBtn = G.DOM.el('button', 'px-btn px-btn-sm', '戻る');
      cancelBtn.addEventListener('click', () => { G.Audio.playSe('cancel'); close(); });
      box.appendChild(cancelBtn);
    });
  }

  G.UISummon = {
    render
  };
})(window.GAME);
