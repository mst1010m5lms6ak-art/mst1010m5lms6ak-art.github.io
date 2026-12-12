'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // Unified "キャラ" Tab integrating Party Formation + Growth/Awakening + Gear/Bulk-Sell!
  let subTab = 'party'; // 'party' | 'growth' | 'gear'
  let lastRenderedSubTab = 'party';
  let partyMode = 'normal'; // 'normal' (4) | 'wb' (8)
  let selectedSlotIdx = 0;
  let selectedHeroId = null;
  let gearHeroId = null;
  let selectedGearUid = null;
  let showBulkSell = false;
  const bulkFilter = { N: true, R: true, SR: false, SSR: false, UR: false, LR: false, MR: false };
  let bulkCat = 'ALL';

  function getOwnedSortedHeroes() {
    const st = G.State.get();
    return G.Roster.SORTED_HEROES.filter((h) => !!st.heroes[h.id]);
  }

  function syncTopPreview() {
    const st = G.State.get();
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const order = document.getElementById('top-order-bar');
    G.DOM.clear(hud);
    order.classList.add('is-hidden');

    if (subTab === 'gear' && selectedGearUid) {
      const g = G.State.getGearByUid(selectedGearUid);
      if (g) {
        const previewId = gearHeroId || st.party[0];
        if (previewId) G.Renderer.setMode('preview', { unitId: previewId, clip: 'idle', bg: 'area1', detailOpen: true });
        renderGearTopDetail(detail, g);
        detail.classList.remove('is-hidden');
        hud.appendChild(G.DOM.el('div', 'top-hud-left', `装備詳細：${g.name}`));
        hud.appendChild(G.DOM.el('div', 'top-hud-right', `${g.category}・${g.slot}`));
        return;
      }
    }

    const previewId = subTab === 'growth' ? selectedHeroId
      : subTab === 'gear' ? (gearHeroId || st.party[0])
      : (partyMode === 'wb' ? st.wbParty[selectedSlotIdx] : st.party[selectedSlotIdx]);

    if (previewId && st.heroes[previewId]) {
      const def = G.Roster.HERO_MAP[previewId];
      const showDetail = subTab === 'growth' && !!selectedHeroId;
      G.Guard.setTheme(G.Const.ELEMENT_THEMES[G.Const.ELEMENT_IDX[def.element]] || 'fantasy');
      G.Renderer.setMode('preview', { unitId: previewId, clip: 'idle', bg: 'area1', detailOpen: showDetail });
      hud.appendChild(G.DOM.el('div', 'top-hud-left', `${def.name}（${def.element}/${def.race}/${def.class}）`));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', `覚醒 ${st.heroes[previewId].awaken}/5`));
      if (showDetail) {
        G.UIHome.renderHeroTopDetail(detail, selectedHeroId);
        detail.classList.remove('is-hidden');
      } else {
        detail.classList.add('is-hidden');
      }
    } else {
      detail.classList.add('is-hidden');
      G.Guard.setTheme('fantasy');
      G.Renderer.setMode('home');
      hud.appendChild(G.DOM.el('div', 'top-hud-left', 'キャラ管理（編成・育成・装備）'));
      hud.appendChild(G.DOM.el('div', 'top-hud-right', `所持 ${Object.keys(st.heroes).length}体`));
    }
  }

  function renderGearTopDetail(container, g) {
    G.DOM.clear(container);
    const setDef = G.GearData.SET_MAP[g.setId];
    const head = G.DOM.el('div', 'detail-top-head');
    const left = G.DOM.el('div', 'unit-row-tags');
    left.appendChild(G.DOM.makeIcon(g.icon, 18));
    left.appendChild(G.DOM.makeRarityBadge(g.rarity));
    left.appendChild(G.DOM.el('span', 'detail-name', g.name));
    head.appendChild(left);
    head.appendChild(G.DOM.el('span', 'tag-chip', g.locked ? '保護中' : g.areaLabel));
    container.appendChild(head);

    const lbl = { hp: 'HP', patk: '物攻', matk: '魔攻', pdef: '物防', mdef: '魔防', spd: '速度', luck: '運' };
    const statRow = G.DOM.el('div', 'detail-grid-4');
    Object.keys(g.stats).forEach((k) => {
      const cell = G.DOM.el('div', 'stat-cell');
      cell.appendChild(G.DOM.el('span', 'stat-k', lbl[k] || k));
      cell.appendChild(G.DOM.el('span', 'stat-v', '+' + g.stats[k]));
      statRow.appendChild(cell);
    });
    container.appendChild(statRow);

    if (setDef) {
      const sBox = G.DOM.el('div', 'skill-mini-box');
      sBox.appendChild(G.DOM.el('div', 'skill-mini-title', `セット：${setDef.name}`));
      sBox.appendChild(G.DOM.el('div', '', `2部位：${setDef.set2.desc} ／ 4部位：${setDef.set4.desc}`));
      container.appendChild(sBox);
    }

    // 4 Option Slots (Clean prepared empty frames — ZERO "coming soon" placeholder text!)
    const optGrid = G.DOM.el('div', 'opt-slots-4');
    for (let i = 0; i < 4; i++) {
      const cell = G.DOM.el('div', 'opt-slot-empty');
      cell.appendChild(G.DOM.el('span', '', `刻印枠 ${i + 1}`));
      cell.appendChild(G.DOM.el('span', '', '◇ —'));
      optGrid.appendChild(cell);
    }
    container.appendChild(optGrid);
  }

  function render(headerEl, contentEl) {
    const st = G.State.get();
    if (!gearHeroId || !st.heroes[gearHeroId]) gearHeroId = st.party[0] || Object.keys(st.heroes)[0];

    G.DOM.clear(headerEl);
    const hbar = G.DOM.el('div', 'header-bar');
    hbar.appendChild(G.DOM.el('span', 'header-title', 'キャラ'));
    const res = G.DOM.el('div', 'res-pills');
    const pSh = G.DOM.el('span', 'res-pill');
    pSh.appendChild(G.DOM.makeIcon('ic_star', 14));
    pSh.appendChild(G.DOM.el('span', '', String(st.shards)));
    const pGold = G.DOM.el('span', 'res-pill');
    pGold.appendChild(G.DOM.makeIcon('ic_coin', 14));
    pGold.appendChild(G.DOM.el('span', '', String(st.gold)));
    res.appendChild(pSh);
    res.appendChild(pGold);
    hbar.appendChild(res);
    headerEl.appendChild(hbar);

    // 3 Sub-tabs inside unified "キャラ" tab (also swipeable!)
    const tabs = G.DOM.el('div', 'subtabs');
    [['party', '編成'], ['growth', '育成'], ['gear', '装備']].forEach(([k, label]) => {
      const b = G.DOM.el('button', 'subtab-btn' + (subTab === k ? ' is-active' : ''), label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        subTab = k;
        render(headerEl, contentEl);
      });
      tabs.appendChild(b);
    });
    headerEl.appendChild(tabs);

    // Reset scrollTop ONLY when switching to a DIFFERENT sub-tab; preserve exact scrollTop inside same tab!
    const changedTab = lastRenderedSubTab !== subTab;
    lastRenderedSubTab = subTab;
    if (changedTab) contentEl.scrollTop = 0;

    G.DOM.renderPreserveScroll(contentEl, (wrap) => {
      if (subTab === 'party') buildPartyView(wrap, headerEl, contentEl);
      else if (subTab === 'growth') buildGrowthView(wrap, headerEl, contentEl);
      else buildGearView(wrap, headerEl, contentEl);
    });

    syncTopPreview();
    G.Audio.setBgm('home');
  }

  function buildPartyView(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const mTabs = G.DOM.el('div', 'subtabs');
    [['normal', '通常編成（4人）'], ['wb', 'ワールドボス編成（8人）']].forEach(([k, label]) => {
      const b = G.DOM.el('button', 'px-btn px-btn-sm' + (partyMode === k ? ' is-primary' : ''), label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        partyMode = k;
        selectedSlotIdx = 0;
        render(headerEl, contentEl);
      });
      mTabs.appendChild(b);
    });
    wrap.appendChild(mTabs);

    const arr = partyMode === 'wb' ? st.wbParty : st.party;
    const maxSlots = partyMode === 'wb' ? 8 : 4;
    const slotsGrid = G.DOM.el('div', partyMode === 'wb' ? 'party-slots-8' : 'party-slots-4');
    for (let i = 0; i < maxSlots; i++) {
      const hid = arr[i];
      const tile = G.DOM.el('div', 'slot-tile' + (selectedSlotIdx === i ? ' is-selected' : ''));
      const posLabel = partyMode === 'wb' ? (i < 4 ? `前${i + 1}` : `後${i - 3}`) : `枠${i + 1}`;
      tile.appendChild(G.DOM.el('span', 'stat-k', posLabel));
      if (hid && G.Roster.HERO_MAP[hid]) {
        tile.appendChild(G.DOM.makeUnitThumb(hid, 30));
        tile.appendChild(G.DOM.el('div', 'home-member-name', G.Roster.HERO_MAP[hid].name));
      } else {
        tile.appendChild(G.DOM.el('span', 'stat-k', '空き'));
      }
      tile.addEventListener('click', () => {
        G.Audio.playSe('tap');
        selectedSlotIdx = i;
        render(headerEl, contentEl);
      });
      slotsGrid.appendChild(tile);
    }
    wrap.appendChild(slotsGrid);

    // Active Synergies for this team
    const syns = G.State.getActiveSynergies(arr);
    const synBox = G.DOM.el('div', 'syn-bar');
    synBox.appendChild(G.DOM.el('span', 'skill-mini-title', `シナジー(${syns.length})：`));
    if (!syns.length) synBox.appendChild(G.DOM.el('span', 'stat-k', 'なし'));
    else syns.forEach((syn) => synBox.appendChild(G.DOM.el('span', 'tag-chip', `${syn.name} ${syn.desc}`)));
    wrap.appendChild(synBox);

    // Owned Hero Roster (Strictly Sorted: Rarity -> Element -> Race -> Class!)
    const grid = G.DOM.el('div', 'roster-grid');
    getOwnedSortedHeroes().forEach((def) => {
      const inIdx = arr.indexOf(def.id);
      const card = G.DOM.el('div', 'px-card unit-row-card' + (inIdx >= 0 ? ' is-selected' : ''));
      card.appendChild(G.DOM.makeUnitThumb(def.id, 34));
      const info = G.DOM.el('div', 'unit-row-info');
      info.appendChild(G.DOM.el('div', 'unit-row-name', def.name));
      const tags = G.DOM.el('div', 'unit-row-tags');
      tags.appendChild(G.DOM.makeRarityBadge(def.rarity));
      tags.appendChild(G.DOM.makeIcon('el_' + G.Const.ELEMENT_IDX[def.element], 12));
      tags.appendChild(G.DOM.el('span', 'tag-chip', inIdx >= 0 ? `編成中(${inIdx + 1})` : def.class));
      info.appendChild(tags);
      card.appendChild(info);
      card.addEventListener('click', () => {
        G.Audio.playSe('confirm');
        if (inIdx === selectedSlotIdx) {
          // Cannot remove last remaining member
          if (arr.filter(Boolean).length > 1) arr[selectedSlotIdx] = null;
        } else if (inIdx >= 0) {
          // Swap positions
          const tmp = arr[selectedSlotIdx];
          arr[selectedSlotIdx] = def.id;
          arr[inIdx] = tmp;
        } else {
          arr[selectedSlotIdx] = def.id;
        }
        G.State.scheduleSave();
        render(headerEl, contentEl);
      });
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
  }

  function buildGrowthView(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const list = getOwnedSortedHeroes();
    const grid = G.DOM.el('div', 'stage-list');

    list.forEach((def) => {
      const h = st.heroes[def.id];
      const isSel = selectedHeroId === def.id;
      const card = G.DOM.el('div', 'px-card prep-wrap' + (isSel ? ' is-selected' : ''));

      const topRow = G.DOM.el('div', 'unit-row-card');
      topRow.appendChild(G.DOM.makeUnitThumb(def.id, 38));
      const info = G.DOM.el('div', 'unit-row-info');
      info.appendChild(G.DOM.el('div', 'unit-row-name', def.name));
      const tags = G.DOM.el('div', 'unit-row-tags');
      tags.appendChild(G.DOM.makeRarityBadge(def.rarity));
      tags.appendChild(G.DOM.makeIcon('el_' + G.Const.ELEMENT_IDX[def.element], 13));
      tags.appendChild(G.DOM.el('span', 'tag-chip', def.race));
      tags.appendChild(G.DOM.el('span', 'tag-chip', def.class));
      tags.appendChild(G.DOM.el('span', 'tag-chip', `覚醒 ${h.awaken}/5`));
      info.appendChild(tags);
      topRow.appendChild(info);

      // Re-tap toggles top-half detailed preview (NO "close detail" button!)
      topRow.addEventListener('click', () => {
        G.Audio.playSe('tap');
        selectedHeroId = isSel ? null : def.id;
        render(headerEl, contentEl);
      });
      card.appendChild(topRow);

      if (isSel) {
        const chk = G.State.canAwaken(def.id);
        const growRow = G.DOM.el('div', 'prep-row');
        const gInfo = G.DOM.el('span', 'stage-meta', `成長合計 HP+${h.growth.hp} 物攻+${h.growth.patk} 魔攻+${h.growth.matk} 速+${h.growth.spd} ／ 技熟練 ${h.mastery.join('/')}`);
        growRow.appendChild(gInfo);
        const awkBtn = G.DOM.el('button', 'px-btn px-btn-sm' + (chk.ok ? ' is-gold' : ''),
          h.awaken >= 5 ? '最大覚醒' : `覚醒 (結晶${chk.shardCost}・金貨${chk.goldCost})`);
        awkBtn.disabled = !chk.ok;
        awkBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const r = G.State.doAwaken(def.id);
          if (r.ok) {
            G.Audio.playSe('summon_high');
            G.DOM.showToast(`${def.name} が覚醒 ${r.awaken} になりました！`);
            render(headerEl, contentEl);
          }
        });
        growRow.appendChild(awkBtn);
        card.appendChild(growRow);
        requestAnimationFrame(() => {
          if (card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
        });
      }
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
  }

  function buildGearView(wrap, headerEl, contentEl) {
    const st = G.State.get();
    const owned = getOwnedSortedHeroes();
    const h = st.heroes[gearHeroId];
    const hDef = G.Roster.HERO_MAP[gearHeroId];

    // Hero Selector + Bulk Sell Toggle
    const topBar = G.DOM.el('div', 'prep-row');
    const heroSwitch = G.DOM.el('div', 'unit-row-tags');
    const idx = owned.findIndex((x) => x.id === gearHeroId);
    const prevH = G.DOM.el('button', 'px-btn px-btn-sm', '◀');
    prevH.addEventListener('click', () => {
      G.Audio.playSe('tap');
      gearHeroId = owned[(idx - 1 + owned.length) % owned.length].id;
      render(headerEl, contentEl);
    });
    const nextH = G.DOM.el('button', 'px-btn px-btn-sm', '▶');
    nextH.addEventListener('click', () => {
      G.Audio.playSe('tap');
      gearHeroId = owned[(idx + 1) % owned.length].id;
      render(headerEl, contentEl);
    });
    heroSwitch.appendChild(prevH);
    heroSwitch.appendChild(G.DOM.makeUnitThumb(gearHeroId, 24));
    heroSwitch.appendChild(G.DOM.el('span', 'stage-name', hDef.name));
    heroSwitch.appendChild(nextH);
    topBar.appendChild(heroSwitch);

    const rightActs = G.DOM.el('div', 'unit-row-tags');
    const autoEqBtn = G.DOM.el('button', 'px-btn px-btn-sm is-primary', 'おまかせ');
    autoEqBtn.addEventListener('click', () => {
      const cnt = G.State.autoEquipHero(gearHeroId);
      if (cnt > 0) {
        G.Audio.playSe('confirm');
        G.DOM.showToast(`${hDef.name} へ適性装備を装着しました`);
        render(headerEl, contentEl);
      } else {
        G.Audio.playSe('tap');
        G.DOM.showToast('すでに最適な装備を装着中です');
      }
    });
    rightActs.appendChild(autoEqBtn);

    const bulkBtn = G.DOM.el('button', 'px-btn px-btn-sm' + (showBulkSell ? ' is-danger' : ''), showBulkSell ? '一括売却終了' : '一括売却');
    bulkBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      showBulkSell = !showBulkSell;
      render(headerEl, contentEl);
    });
    rightActs.appendChild(bulkBtn);
    topBar.appendChild(rightActs);
    wrap.appendChild(topBar);

    // Equipped 4 Slots & Active Set Effects
    const eqGrid = G.DOM.el('div', 'party-slots-4');
    G.Const.GEAR_SLOT_KEYS.forEach((sk, si) => {
      const uid = h.gear[sk];
      const g = G.State.getGearByUid(uid);
      const tile = G.DOM.el('div', 'slot-tile' + (g && selectedGearUid === g.uid ? ' is-selected' : ''));
      tile.appendChild(G.DOM.el('span', 'stat-k', G.Const.GEAR_SLOTS[si]));
      if (g) {
        tile.appendChild(G.DOM.makeIcon(g.icon, 20));
        tile.appendChild(G.DOM.makeRarityBadge(g.rarity));
        tile.appendChild(G.DOM.el('div', 'home-member-name', g.setName));
      } else {
        tile.appendChild(G.DOM.el('span', 'stat-k', '未装備'));
      }
      tile.addEventListener('click', () => {
        if (!g) return;
        G.Audio.playSe('tap');
        selectedGearUid = (selectedGearUid === g.uid) ? null : g.uid;
        render(headerEl, contentEl);
      });
      eqGrid.appendChild(tile);
    });
    wrap.appendChild(eqGrid);

    const stats = G.State.computeHeroStats(gearHeroId, [], false);
    if (stats.activeSets.length) {
      const sBar = G.DOM.el('div', 'syn-bar');
      sBar.appendChild(G.DOM.el('span', 'skill-mini-title', 'セット効果：'));
      stats.activeSets.forEach((s) => sBar.appendChild(G.DOM.el('span', 'tag-chip', `${s.name}(${s.count}) ${s.desc}`)));
      wrap.appendChild(sBar);
    }

    // Bulk Sell Panel (Optional toggle inside Gear sub-tab — NOT Auto-Sell!)
    if (showBulkSell) {
      const bCard = G.DOM.el('div', 'px-card prep-wrap');
      bCard.appendChild(G.DOM.el('div', 'stage-name', '一括売却（未装備かつ未保護の装備をまとめて売却）'));
      const rGrid = G.DOM.el('div', 'autosell-grid');
      G.Const.RARITIES.forEach((r) => {
        const b = G.DOM.el('button', 'px-btn px-btn-sm' + (bulkFilter[r] ? ' is-danger' : ''), r);
        b.addEventListener('click', () => {
          G.Audio.playSe('tap');
          bulkFilter[r] = !bulkFilter[r];
          render(headerEl, contentEl);
        });
        rGrid.appendChild(b);
      });
      bCard.appendChild(rGrid);

      const cBar = G.DOM.el('div', 'subtabs');
      [['ALL', '全種'], ['一般', '一般'], ['イベント', '祭事'], ['レイド', 'レイド'], ['闘技場', '闘技'], ['ワールドボス', 'WB']].forEach(([cat, lbl]) => {
        const b = G.DOM.el('button', 'mode-tab' + (bulkCat === cat ? ' is-active' : ''), lbl);
        b.addEventListener('click', () => {
          G.Audio.playSe('tap');
          bulkCat = cat;
          render(headerEl, contentEl);
        });
        cBar.appendChild(b);
      });
      bCard.appendChild(cBar);

      const execBtn = G.DOM.el('button', 'px-btn is-danger', '条件に一致する装備を一括売却');
      execBtn.addEventListener('click', () => {
        const r = G.State.bulkSellGear(bulkFilter, bulkCat);
        if (r.count > 0) {
          G.Audio.playSe('confirm');
          G.DOM.showToast(`${r.count}個を売却し、金貨 +${r.gold} 獲得！`);
          selectedGearUid = null;
          render(headerEl, contentEl);
        } else {
          G.Audio.playSe('cancel');
          G.DOM.showToast('該当する売却可能な装備がありません');
        }
      });
      bCard.appendChild(execBtn);
      wrap.appendChild(bCard);
    }

    // Strictly Sorted Inventory List (Category -> Rarity -> Slot -> Drop Area Order)
    const sortedInv = st.inventory.slice().sort(G.Const.compareGear);
    const invHead = G.DOM.el('div', 'stage-meta', `所持装備 ${sortedInv.length}/260（長押しで保護切替・再タップで詳細解除）`);
    wrap.appendChild(invHead);

    const gList = G.DOM.el('div', 'gear-list');
    if (sortedInv.length === 0) {
      gList.appendChild(G.DOM.el('div', 'empty-note', '所持している装備はありません'));
    }
    sortedInv.forEach((g) => {
      const ownerId = G.State.getEquippedOwner(g.uid);
      const isEquippedByCur = ownerId === gearHeroId;
      const isSel = selectedGearUid === g.uid;
      const row = G.DOM.el('div', 'px-card gear-item-row' + (isSel ? ' is-selected' : ''));

      const left = G.DOM.el('div', 'unit-row-card');
      left.appendChild(G.DOM.makeIcon(g.icon, 24));
      const info = G.DOM.el('div', 'unit-row-info');
      info.appendChild(G.DOM.el('div', 'unit-row-name', (g.locked ? '【保護】' : '') + g.name));
      const tags = G.DOM.el('div', 'unit-row-tags');
      tags.appendChild(G.DOM.makeRarityBadge(g.rarity));
      tags.appendChild(G.DOM.el('span', 'tag-chip', g.category));
      tags.appendChild(G.DOM.el('span', 'tag-chip', g.slot));
      if (ownerId) tags.appendChild(G.DOM.el('span', 'tag-chip', `${G.Roster.HERO_MAP[ownerId].name}装備中`));
      info.appendChild(tags);
      left.appendChild(info);
      row.appendChild(left);

      const actBtns = G.DOM.el('div', 'unit-row-tags');
      const eqBtn = G.DOM.el('button', 'px-btn px-btn-sm' + (isEquippedByCur ? '' : ' is-primary'), isEquippedByCur ? '外す' : '装備');
      eqBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        G.Audio.playSe('confirm');
        G.State.equipGear(gearHeroId, g.uid);
        render(headerEl, contentEl);
      });
      actBtns.appendChild(eqBtn);

      if (isSel && !ownerId && !g.locked) {
        const sellOne = G.DOM.el('button', 'px-btn px-btn-sm is-danger', `売(${G.Const.GEAR_SELL_GOLD[g.rarity]})`);
        sellOne.addEventListener('click', (e) => {
          e.stopPropagation();
          const r = G.State.sellSingleGear(g.uid);
          if (r.ok) {
            G.Audio.playSe('confirm');
            G.DOM.showToast(`金貨 +${r.gold}`);
            selectedGearUid = null;
            render(headerEl, contentEl);
          }
        });
        actBtns.appendChild(sellOne);
      }
      row.appendChild(actBtns);

      // Non-tap Gesture: Long-press (400ms) toggles Gear Lock! Short tap toggles top detail!
      G.Guard.bindLongPress(left, () => {
        const locked = G.State.toggleGearLock(g.uid);
        G.Audio.playSe('tap');
        G.DOM.showToast(locked ? `${g.name} を保護しました` : `${g.name} の保護を解除しました`);
        render(headerEl, contentEl);
      }, () => {
        G.Audio.playSe('tap');
        selectedGearUid = isSel ? null : g.uid;
        render(headerEl, contentEl);
      });

      gList.appendChild(row);
    });
    wrap.appendChild(gList);
  }

  function swipeSubTab(dir) {
    const order = ['party', 'growth', 'gear'];
    const i = order.indexOf(subTab);
    subTab = order[(i + dir + order.length) % order.length];
    G.Main.refreshCurrent();
  }

  G.UIChara = {
    render,
    swipeSubTab
  };
})(window.GAME);
