(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  const TABS = [
    { id: 'party4', label: '4人編成' },
    { id: 'party8', label: '8人WB編成' },
    { id: 'grow',   label: '育成・覚醒' }
  ];

  let activeTab = 'party4';
  let elemFilter = 'all';
  let selectedCharId = null;

  function switchTab(dir) {
    const idx = TABS.findIndex(function (t) { return t.id === activeTab; });
    const next = (idx + dir + TABS.length) % TABS.length;
    activeTab = TABS[next].id;
    G.Audio.playSe('tap');
    G.Gestures.resetScroll();
    G.UI.renderCurrent();
  }

  function render(body, pinned) {
    const st = G.State.get();
    const isWb = activeTab === 'party8';
    const activeParty = G.State.getActiveParty(isWb);
    const pin = pinned || body;

    G.Gestures.setSwipeHandler(switchTab);

    // Top Zone holds ALL heavy read-only info (full character sheet OR active synergies!) -> slashes bottom scroll!
    if (selectedCharId && st.ownedChars[selectedCharId]) {
      G.TopStage.renderCharPreview(selectedCharId, { partyIds: activeParty });
    } else {
      G.Renderer.setMode('camp');
      G.TopStage.renderCampHud({ partyIds: activeParty });
    }

    // === NON-SCROLLING PINNED CONTROLS (Always visible even at bottom of character list!) ===
    const tabBar = D.el('div', 'sub-tabs');
    for (let i = 0; i < TABS.length; i++) {
      const t = TABS[i];
      const b = D.el('button', 'sub-tab' + (activeTab === t.id ? ' is-active' : ''), t.label);
      b.type = 'button';
      (function (tid) {
        b.addEventListener('click', function () {
          G.Audio.playSe('tap');
          activeTab = tid;
          G.Gestures.resetScroll();
          G.UI.renderCurrent();
        });
      })(t.id);
      tabBar.appendChild(b);
    }
    pin.appendChild(tabBar);

    // Compact Fixed Formation Slots (stays visible while scrolling down!)
    if (activeTab !== 'grow') {
      const box = D.el('div', 'rpg-box');
      const head = D.el('div', 'row-between box-head-gap');
      head.appendChild(D.el('div', 'rpg-title', isWb ? 'WB8人編成（タップ解除）' : '4人編成（タップ解除）'));
      const syns = G.Calc.getActiveSynergies(activeParty);
      head.appendChild(D.el('span', 'tag-chip is-hi', 'シナ' + syns.length + ' / 戦力' + G.Calc.computePartyPower(activeParty)));
      box.appendChild(head);

      const maxSlots = isWb ? 8 : 4;
      const grid = D.el('div', (isWb ? 'party-slots-8' : 'party-slots-4') + ' is-slim');
      for (let i = 0; i < maxSlots; i++) {
        const cid = activeParty[i];
        const def = cid ? G.CHAR_MAP[cid] : null;
        const slot = D.el('button', 'party-slot' + (def ? ' is-filled' : '') + (selectedCharId === cid ? ' is-active' : ''));
        slot.type = 'button';
        if (def) {
          slot.appendChild(D.icon(C.ELEMENT_MAP[def.element].icon, 'px-icon-sm'));
          slot.appendChild(D.el('span', '', def.name));
          (function (id) {
            slot.addEventListener('click', function () {
              G.Audio.playSe('cancel');
              if (!G.State.togglePartyMember(id, isWb)) {
                D.toast('最低1人は編成に残してください');
              } else {
                G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
              }
            });
          })(cid);
        } else {
          slot.appendChild(D.el('span', 'rpg-sub', isWb ? (i < 4 ? '前空' : '後空') : '空き'));
        }
        grid.appendChild(slot);
      }
      box.appendChild(grid);
      pin.appendChild(box);
    }

    // Pinned Action Strip for Selected Character (Always within thumb reach!)
    if (selectedCharId && st.ownedChars[selectedCharId]) {
      const sDef = G.CHAR_MAP[selectedCharId];
      const sOwn = st.ownedChars[selectedCharId];
      const inP = activeParty.indexOf(selectedCharId) >= 0;
      const strip = D.el('div', 'action-strip-box');
      const r1 = D.el('div', 'row-between');
      const l = D.el('span', 'row-inline');
      l.appendChild(D.rarityBadge(sDef.rarity));
      l.appendChild(D.el('span', 'txt-hi', sDef.name));
      l.appendChild(D.el('span', 'rpg-sub', '覚醒' + sOwn.awaken + '/10'));
      r1.appendChild(l);

      if (activeTab !== 'grow') {
        r1.appendChild(D.btn(inP ? '編成から外す' : '編成に入れる', 'is-sm ' + (inP ? 'is-danger' : 'is-primary'), function () {
          if (!G.State.togglePartyMember(sDef.id, isWb)) {
            D.toast(inP ? '最低1人は残す必要があります' : '編成枠がいっぱいです');
          } else {
            G.Audio.playSe('confirm');
            G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
          }
        }));
      } else {
        const shardCost = 5 + sOwn.awaken * 3;
        const goldCost = 300 + sOwn.awaken * 260;
        const label = sOwn.awaken >= C.MAX_AWAKEN
          ? '最大覚醒(10/10)'
          : '覚醒(長押し 結' + shardCost + '/金' + goldCost + ')';
        const awkBtn = D.el('button', 'px-btn is-sm is-primary', label);
        awkBtn.type = 'button';
        if (sOwn.awaken >= C.MAX_AWAKEN) awkBtn.disabled = true;
        G.Gestures.bindHoldRepeat(awkBtn, function () {
          const res = G.State.awakenChar(sDef.id);
          if (!res.ok) { D.toast(res.msg); return false; }
          G.Audio.playSe('enhance');
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
          return res.awaken < C.MAX_AWAKEN;
        });
        r1.appendChild(awkBtn);
      }
      strip.appendChild(r1);
      pin.appendChild(strip);
    }

    // Pinned Compact Element Filter Row
    const fRow = D.el('div', 'filter-row');
    fRow.appendChild(D.btn('全', 'is-sm' + (elemFilter === 'all' ? ' is-active' : ''), function () {
      elemFilter = 'all';
      G.Gestures.resetScroll();
      G.UI.renderCurrent();
    }));
    for (let i = 0; i < C.ELEMENTS.length; i++) {
      const elDef = C.ELEMENTS[i];
      (function (eid) {
        fRow.appendChild(D.btn(elDef.name, 'is-sm' + (elemFilter === eid ? ' is-active' : ''), function () {
          elemFilter = eid;
          G.Gestures.resetScroll();
          G.UI.renderCurrent();
        }, elDef.icon));
      })(elDef.id);
    }
    pin.appendChild(fRow);

    // Compact 2-Column Character Grid (Strict Fixed Sort: Rarity -> Element -> Race -> Class!)
    let ownedDefs = Object.keys(st.ownedChars).map(function (id) { return G.CHAR_MAP[id]; }).filter(Boolean);
    if (elemFilter !== 'all') {
      ownedDefs = ownedDefs.filter(function (c) { return c.element === elemFilter; });
    }
    const sorted = G.State.sortCharacters(ownedDefs);

    if (sorted.length === 0) {
      body.appendChild(D.el('div', 'empty-note', '該当する属性の仲間はまだ加入していません。'));
      return;
    }

    const gridList = D.el('div', 'card-grid-2');
    for (let i = 0; i < sorted.length; i++) {
      const def = sorted[i];
      const own = st.ownedChars[def.id];
      const inParty = activeParty.indexOf(def.id) >= 0;
      const isSel = selectedCharId === def.id;
      const stats = G.Calc.computeCharStats(def.id, activeParty);

      const card = D.el('button', 'item-card compact-card' + (isSel ? ' is-selected' : '') + (inParty ? ' is-in-party' : ''));
      card.type = 'button';
      const row1 = D.el('div', 'row-between');
      const left = D.el('span', 'row-inline');
      left.appendChild(D.rarityBadge(def.rarity));
      left.appendChild(D.icon(C.ELEMENT_MAP[def.element].icon, 'px-icon-sm'));
      left.appendChild(D.el('span', '', def.name));
      row1.appendChild(left);
      if (inParty && activeTab !== 'grow') row1.appendChild(D.el('span', 'txt-hi', '編'));
      card.appendChild(row1);

      const row2 = D.el('div', 'row-between');
      row2.appendChild(D.el('span', 'rpg-sub', C.CLASS_MAP[def.cls].name));
      row2.appendChild(D.el('span', 'rpg-sub', '戦力' + stats.power));
      card.appendChild(row2);

      (function (cid) {
        card.addEventListener('click', function () {
          G.Audio.playSe('tap');
          selectedCharId = selectedCharId === cid ? null : cid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
        G.Gestures.bindLongPress(card, function () {
          G.Audio.playSe('tap');
          G.TopStage.renderCharPreview(cid, { partyIds: activeParty });
        });
      })(def.id);

      gridList.appendChild(card);
    }
    body.appendChild(gridList);
  }

  G.ScreenParty = { render };
})(window.G = window.G || {});
