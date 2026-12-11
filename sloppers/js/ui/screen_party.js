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
  let expandedCharId = null;

  function switchTab(dir) {
    const idx = TABS.findIndex(function (t) { return t.id === activeTab; });
    const next = (idx + dir + TABS.length) % TABS.length;
    activeTab = TABS[next].id;
    G.Audio.playSe('tap');
    G.Gestures.resetScroll();
    G.UI.renderCurrent();
  }

  function render(body) {
    const st = G.State.get();
    const isWb = activeTab === 'party8';
    const activeParty = G.State.getActiveParty(isWb);

    G.Gestures.setSwipeHandler(switchTab);

    if (expandedCharId && st.ownedChars[expandedCharId]) {
      G.TopStage.renderCharPreview(expandedCharId);
    } else {
      G.Renderer.setMode('camp');
      G.TopStage.renderCampHud();
    }

    // Sub-Tabs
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
    body.appendChild(tabBar);

    if (activeTab !== 'grow') {
      const box = D.el('div', 'rpg-box');
      const head = D.el('div', 'row-between');
      head.appendChild(D.el('div', 'rpg-title', isWb ? 'ワールドボス8人編成（前衛4＋後衛4）' : '通常4人編成'));
      head.appendChild(D.el('span', 'tag-chip is-hi', '戦力 ' + G.Calc.computePartyPower(activeParty)));
      box.appendChild(head);

      const maxSlots = isWb ? 8 : 4;
      const grid = D.el('div', isWb ? 'party-slots-8' : 'party-slots-4');
      for (let i = 0; i < maxSlots; i++) {
        const cid = activeParty[i];
        const def = cid ? G.CHAR_MAP[cid] : null;
        const slot = D.el('button', 'party-slot' + (def ? ' is-filled' : ''));
        slot.type = 'button';
        if (def) {
          if (isWb) slot.appendChild(D.el('div', 'rpg-sub', i < 4 ? '前' + (i + 1) : '後' + (i - 3)));
          slot.appendChild(D.icon(C.ELEMENT_MAP[def.element].icon, 'px-icon-sm'));
          slot.appendChild(D.el('div', '', def.name));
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
          slot.appendChild(D.el('div', 'rpg-sub', isWb ? (i < 4 ? '前' : '後') + '空き' : '空き'));
        }
        grid.appendChild(slot);
      }
      box.appendChild(grid);

      const syns = G.Calc.getActiveSynergies(activeParty);
      const synRow = D.el('div', 'row-inline');
      if (syns.length > 0) {
        for (let i = 0; i < syns.length; i++) synRow.appendChild(D.tagChip(syns[i].name, null, true));
      } else {
        synRow.appendChild(D.el('span', 'rpg-sub', '編成シナジーなし'));
      }
      box.appendChild(synRow);
      body.appendChild(box);
    } else {
      const info = D.el('div', 'rpg-box-alt');
      info.appendChild(D.currencyBar(true));
      info.appendChild(D.el('div', 'rpg-sub', '覚醒ボタンは長押しで連続強化できます（上限10段階）'));
      body.appendChild(info);
    }

    // Element Filter Row (Preserves strict fixed Master Prompt sort order!)
    const fRow = D.el('div', 'filter-row');
    fRow.appendChild(D.btn('全属性', 'is-sm' + (elemFilter === 'all' ? ' is-active' : ''), function () {
      elemFilter = 'all';
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }));
    for (let i = 0; i < C.ELEMENTS.length; i++) {
      const elDef = C.ELEMENTS[i];
      (function (eid) {
        fRow.appendChild(D.btn(elDef.name, 'is-sm' + (elemFilter === eid ? ' is-active' : ''), function () {
          elemFilter = eid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        }, elDef.icon));
      })(elDef.id);
    }
    body.appendChild(fRow);

    // Owned Characters List (Strict Fixed Sort: Rarity -> Element -> Race -> Class!)
    let ownedDefs = Object.keys(st.ownedChars).map(function (id) { return G.CHAR_MAP[id]; }).filter(Boolean);
    if (elemFilter !== 'all') {
      ownedDefs = ownedDefs.filter(function (c) { return c.element === elemFilter; });
    }
    const sorted = G.State.sortCharacters(ownedDefs);

    if (sorted.length === 0) {
      body.appendChild(D.el('div', 'empty-note', '該当する属性の仲間はまだ加入していません。'));
      return;
    }

    const list = D.el('div', 'card-list');
    for (let i = 0; i < sorted.length; i++) {
      const def = sorted[i];
      const own = st.ownedChars[def.id];
      const inParty = activeParty.indexOf(def.id) >= 0;
      const isOpen = expandedCharId === def.id;
      const stats = G.Calc.computeCharStats(def.id, activeParty);

      const card = D.el('div', 'item-card' + (isOpen ? ' is-selected' : '') + (inParty ? ' is-in-party' : ''));
      const row1 = D.el('div', 'row-between');
      const left = D.el('div', 'row-inline');
      left.appendChild(D.rarityBadge(def.rarity));
      left.appendChild(D.icon(C.ELEMENT_MAP[def.element].icon, 'px-icon-sm'));
      left.appendChild(D.el('span', '', def.name));
      left.appendChild(D.el('span', 'rpg-sub', 'Lv.' + own.lv));
      row1.appendChild(left);
      row1.appendChild(D.starStrip(own.awaken));
      card.appendChild(row1);

      const row2 = D.el('div', 'row-between');
      const chips = D.el('div', 'row-inline');
      chips.appendChild(D.tagChip(C.RACE_MAP[def.race].name, C.RACE_MAP[def.race].icon));
      chips.appendChild(D.tagChip(C.CLASS_MAP[def.cls].name, C.CLASS_MAP[def.cls].icon));
      if (inParty && activeTab !== 'grow') chips.appendChild(D.tagChip('編成中', null, true));
      row2.appendChild(chips);
      row2.appendChild(D.el('span', 'rpg-sub', '戦力 ' + stats.power));
      card.appendChild(row2);

      (function (cid) {
        card.addEventListener('click', function () {
          G.Audio.playSe('tap');
          expandedCharId = expandedCharId === cid ? null : cid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
        G.Gestures.bindLongPress(card, function () {
          G.Audio.playSe('tap');
          G.TopStage.renderCharPreview(cid);
          D.toast(G.CHAR_MAP[cid].name + ' をプレビュー表示');
        });
      })(def.id);

      if (isOpen) {
        const drawer = D.el('div', 'detail-drawer');
        drawer.addEventListener('click', function (e) { e.stopPropagation(); });

        // EXP Progress Bar
        const needExp = G.State.expNeededForLv(own.lv);
        const expText = own.lv >= C.MAX_LV ? '最大レベル到達 (Lv.100)' : '経験値 ' + own.exp + ' / ' + needExp + '（次Lvまで ' + Math.max(0, needExp - own.exp) + '）';
        drawer.appendChild(D.el('div', 'rpg-sub', expText));
        const expWrap = D.el('div', 'exp-bar-wrap');
        const expFill = D.el('div', 'exp-bar-fill');
        const ratio = own.lv >= C.MAX_LV ? 1 : Math.min(1, own.exp / Math.max(1, needExp));
        expFill.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
        expWrap.appendChild(expFill);
        drawer.appendChild(expWrap);

        // Stats
        const sGrid = D.el('div', 'stat-grid');
        const pairs = [
          ['HP', stats.hp + (own.grow.hp > 0 ? '(+' + own.grow.hp + ')' : '')],
          ['攻撃', stats.atk + (own.grow.atk > 0 ? '(+' + own.grow.atk + ')' : '')],
          ['魔力', stats.mag + (own.grow.mag > 0 ? '(+' + own.grow.mag + ')' : '')],
          ['防御', stats.def + (own.grow.def > 0 ? '(+' + own.grow.def + ')' : '')],
          ['魔防', stats.mdef + (own.grow.mdef > 0 ? '(+' + own.grow.mdef + ')' : '')],
          ['速度', stats.spd + (own.grow.spd > 0 ? '(+' + own.grow.spd + ')' : '')]
        ];
        for (let p = 0; p < pairs.length; p++) {
          const sr = D.el('div', 'stat-row');
          sr.appendChild(D.el('span', 'rpg-sub', pairs[p][0]));
          sr.appendChild(D.el('span', '', pairs[p][1]));
          sGrid.appendChild(sr);
        }
        drawer.appendChild(sGrid);

        // Equipped Gear 4-Slot Summary
        const eqRow = D.el('div', 'card-grid-2');
        for (let s = 0; s < C.GEAR_SLOTS.length; s++) {
          const sl = C.GEAR_SLOTS[s];
          const gObj = own.gear[sl.id] ? G.State.findGearByUid(own.gear[sl.id]) : null;
          const tpl = gObj ? G.GEAR_TEMPLATE_MAP[gObj.tplId] : null;
          const cell = D.el('div', 'stat-row');
          cell.appendChild(D.el('span', 'rpg-sub', sl.name));
          cell.appendChild(D.el('span', '', tpl ? tpl.name : '未装備'));
          eqRow.appendChild(cell);
        }
        drawer.appendChild(eqRow);

        if (stats.activeSets.length > 0) {
          for (let s = 0; s < stats.activeSets.length; s++) {
            const as = stats.activeSets[s];
            drawer.appendChild(D.tagChip(as.set.name + ' (' + as.pieces + '部位)', null, true));
          }
        }

        // 3 Abilities
        drawer.appendChild(D.el('div', 'rpg-sub', 'アビリティ（3種）'));
        for (let a = 0; a < def.abilities.length; a++) {
          const ab = def.abilities[a];
          drawer.appendChild(D.el('div', 'skill-box', ab.name + '：' + ab.desc));
        }

        // 3 Skills
        drawer.appendChild(D.el('div', 'rpg-sub', '技（強さ 1＜2＜3）'));
        for (let k = 0; k < def.skills.length; k++) {
          const sk = def.skills[k];
          const sb = D.el('div', 'skill-box' + (k === 2 ? ' is-s3' : ''));
          sb.appendChild(D.el('div', '', '技' + (k + 1) + ' ' + sk.name + ' [BP:' + sk.bp + ']'));
          sb.appendChild(D.el('div', 'rpg-sub', sk.desc));
          drawer.appendChild(sb);
        }

        // Action Buttons
        const actRow = D.el('div', 'row-inline');
        if (activeTab !== 'grow') {
          actRow.appendChild(D.btn(inParty ? '編成から外す' : '編成に入れる', inParty ? 'is-danger' : 'is-primary', function () {
            if (!G.State.togglePartyMember(def.id, isWb)) {
              D.toast(inParty ? '最低1人は残す必要があります' : '編成枠がいっぱいです');
            } else {
              G.Audio.playSe('confirm');
              G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
            }
          }));
        } else {
          const shardCost = 5 + own.awaken * 3;
          const goldCost = 300 + own.awaken * 260;
          const label = own.awaken >= C.MAX_AWAKEN
            ? '最大覚醒済み(10/10)'
            : '覚醒 ' + own.awaken + '→' + (own.awaken + 1) + ' (結' + shardCost + '/金' + goldCost + ')';
          const awkBtn = D.el('button', 'px-btn is-primary', label);
          awkBtn.type = 'button';
          if (own.awaken >= C.MAX_AWAKEN) awkBtn.disabled = true;
          G.Gestures.bindHoldRepeat(awkBtn, function () {
            const res = G.State.awakenChar(def.id);
            if (!res.ok) { D.toast(res.msg); return false; }
            G.Audio.playSe('confirm');
            G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
            return res.awaken < C.MAX_AWAKEN;
          });
          actRow.appendChild(awkBtn);
        }
        drawer.appendChild(actRow);
        card.appendChild(drawer);
      }

      list.appendChild(card);
    }
    body.appendChild(list);
  }

  G.ScreenParty = { render };
})(window.G = window.G || {});
