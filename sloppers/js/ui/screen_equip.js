(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  const TABS = [
    { id: 'list', label: '装備一覧・強化' },
    { id: 'sell', label: '一括売却' }
  ];

  let activeTab = 'list';
  let targetCharId = 'rev';
  let slotFilter = 'all';
  let expandedUid = null;
  let bulkMaxRar = 'R';
  let bulkOnlyNormal = true;

  function switchTab(dir) {
    const idx = TABS.findIndex(function (t) { return t.id === activeTab; });
    activeTab = TABS[(idx + dir + TABS.length) % TABS.length].id;
    G.Audio.playSe('tap');
    G.Gestures.resetScroll();
    G.UI.renderCurrent();
  }

  function render(body) {
    const st = G.State.get();
    if (!st.ownedChars[targetCharId]) targetCharId = Object.keys(st.ownedChars)[0] || 'rev';
    G.Gestures.setSwipeHandler(switchTab);

    const selGear = expandedUid ? G.State.findGearByUid(expandedUid) : null;
    if (selGear) {
      G.TopStage.renderGearPreview(selGear);
    } else {
      G.TopStage.renderCharPreview(targetCharId);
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

    // Always-visible Currency & Bag Balance Bar
    const balBox = D.el('div', 'rpg-box-alt');
    const balRow = D.el('div', 'row-between');
    balRow.appendChild(D.currencyBar(false));
    balRow.appendChild(D.el('span', 'rpg-sub', '所持 ' + st.gearBag.length + '/220'));
    balBox.appendChild(balRow);
    body.appendChild(balBox);

    if (activeTab === 'sell') {
      renderBulkSell(body);
      return;
    }

    // Compact Character Picker (Scales cleanly up to all 30 characters!) + Auto-Equip Best
    const charBox = D.el('div', 'rpg-box');
    const cHead = D.el('div', 'row-between');
    cHead.appendChild(D.el('div', 'rpg-title', '装備対象キャラ'));
    cHead.appendChild(D.btn('おまかせ装備', 'is-sm is-primary', function () {
      const n = G.State.autoEquipBest(targetCharId);
      if (n > 0) {
        G.Audio.playSe('confirm');
        D.toast(G.CHAR_MAP[targetCharId].name + ' に最強装備を ' + n + ' 部位装着しました');
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
      } else {
        D.toast('現在すでに最適な装備を装着中です');
      }
    }));
    charBox.appendChild(cHead);

    const ownedDefs = G.State.sortCharacters(Object.keys(st.ownedChars).map(function (id) { return G.CHAR_MAP[id]; }));
    const sel = D.el('select', 'compact-select');
    for (let i = 0; i < ownedDefs.length; i++) {
      const ch = ownedDefs[i];
      const ownObj = st.ownedChars[ch.id];
      const opt = D.el('option', '', '[' + ch.rarity + '] ' + ch.name + ' (Lv.' + ownObj.lv + ' / ' + C.ELEMENT_MAP[ch.element].name + '・' + C.CLASS_MAP[ch.cls].name + ')');
      opt.value = ch.id;
      if (ch.id === targetCharId) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', function () {
      targetCharId = sel.value;
      expandedUid = null;
      G.Audio.playSe('tap');
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    });
    charBox.appendChild(sel);

    // Current 4 Equipped Slots + Active Set Effects
    const own = st.ownedChars[targetCharId];
    const slotRow = D.el('div', 'card-grid-2');
    for (let i = 0; i < C.GEAR_SLOTS.length; i++) {
      const sl = C.GEAR_SLOTS[i];
      const uid = own.gear[sl.id];
      const item = uid ? G.State.findGearByUid(uid) : null;
      const tpl = item ? G.GEAR_TEMPLATE_MAP[item.tplId] : null;
      const pill = D.el('div', 'stat-row');
      const left = D.el('span', 'row-inline');
      left.appendChild(D.icon(sl.icon, 'px-icon-sm'));
      left.appendChild(D.el('span', 'rpg-sub', sl.name));
      pill.appendChild(left);
      pill.appendChild(D.el('span', '', tpl ? tpl.name + (item.lv > 0 ? '+' + item.lv : '') : '未装備'));
      slotRow.appendChild(pill);
    }
    charBox.appendChild(D.el('div', 'divider-line'));
    charBox.appendChild(slotRow);

    const sets = G.Calc.getActiveGearSets(own);
    if (sets.length > 0) {
      const sRow = D.el('div', 'row-inline');
      for (let i = 0; i < sets.length; i++) {
        sRow.appendChild(D.tagChip(sets[i].set.name + ' ' + sets[i].pieces + '部位発動', null, true));
      }
      charBox.appendChild(sRow);
    }
    body.appendChild(charBox);

    // Slot Filter Row (Preserves exact Master Prompt sort order!)
    const fRow = D.el('div', 'filter-row');
    fRow.appendChild(D.btn('全部位', 'is-sm' + (slotFilter === 'all' ? ' is-active' : ''), function () {
      slotFilter = 'all';
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }));
    for (let i = 0; i < C.GEAR_SLOTS.length; i++) {
      const sl = C.GEAR_SLOTS[i];
      (function (sid) {
        fRow.appendChild(D.btn(sl.name, 'is-sm' + (slotFilter === sid ? ' is-active' : ''), function () {
          slotFilter = sid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        }, sl.icon));
      })(sl.id);
    }
    body.appendChild(fRow);

    // Sorted Equipment Bag (Strict Fixed Sort: Tier -> Rarity -> Slot -> Earliest Drop Area!)
    let sorted = G.State.sortEquipment(st.gearBag);
    if (slotFilter !== 'all') {
      sorted = sorted.filter(function (g) {
        const t = G.GEAR_TEMPLATE_MAP[g.tplId];
        return t && t.slot === slotFilter;
      });
    }
    if (sorted.length === 0) {
      body.appendChild(D.el('div', 'empty-note', '該当する装備はありません。出撃して装備を集めよう。'));
      return;
    }

    const list = D.el('div', 'card-list');
    for (let i = 0; i < sorted.length; i++) {
      const g = sorted[i];
      const tpl = G.GEAR_TEMPLATE_MAP[g.tplId];
      if (!tpl) continue;
      const ownerId = G.State.getGearOwner(g.uid);
      const isMine = ownerId === targetCharId;
      const isOpen = expandedUid === g.uid;
      const gs = G.Calc.getGearStats(g);
      const setDef = G.GEAR_SET_MAP[tpl.setId];

      const card = D.el('div', 'item-card' + (isOpen ? ' is-selected' : '') + (isMine ? ' is-in-party' : ''));
      const r1 = D.el('div', 'row-between');
      const l1 = D.el('div', 'row-inline');
      l1.appendChild(D.rarityBadge(g.rarity));
      l1.appendChild(D.icon(C.GEAR_SLOT_MAP[tpl.slot].icon, 'px-icon-sm'));
      l1.appendChild(D.el('span', '', tpl.name + (g.lv > 0 ? ' +' + g.lv : '')));
      r1.appendChild(l1);

      const r1Right = D.el('div', 'row-inline');
      if (g.locked) r1Right.appendChild(D.icon('ico_lock', 'px-icon-sm'));
      if (ownerId) r1Right.appendChild(D.tagChip(G.CHAR_MAP[ownerId].name + '装備', null, isMine));
      r1.appendChild(r1Right);
      card.appendChild(r1);

      const r2 = D.el('div', 'row-between');
      const chips = D.el('div', 'row-inline');
      chips.appendChild(D.tagChip(C.GEAR_TIER_MAP[tpl.tier].name));
      chips.appendChild(D.tagChip(tpl.dropLabel));
      r2.appendChild(chips);

      const statParts = [];
      if (gs.hp) statParts.push('HP+' + gs.hp);
      if (gs.atk) statParts.push('攻+' + gs.atk);
      if (gs.mag) statParts.push('魔+' + gs.mag);
      if (gs.def) statParts.push('防+' + gs.def);
      if (gs.mdef) statParts.push('魔防+' + gs.mdef);
      if (gs.spd) statParts.push('速+' + gs.spd);
      r2.appendChild(D.el('span', 'rpg-sub', statParts.join(' ')));
      card.appendChild(r2);

      (function (uid, itemRef) {
        card.addEventListener('click', function () {
          G.Audio.playSe('tap');
          expandedUid = expandedUid === uid ? null : uid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
        G.Gestures.bindLongPress(card, function () {
          G.Audio.playSe('tap');
          G.TopStage.renderGearPreview(itemRef);
          D.toast(G.GEAR_TEMPLATE_MAP[itemRef.tplId].name + ' をプレビュー表示');
        });
      })(g.uid, g);

      if (isOpen) {
        const drawer = D.el('div', 'detail-drawer');
        drawer.addEventListener('click', function (e) { e.stopPropagation(); });

        if (setDef) {
          drawer.appendChild(D.el('div', 'rpg-sub', 'セット：' + setDef.name + '（' + setDef.p2.label + ' ／ ' + setDef.p4.label + '）'));
        }
        drawer.appendChild(D.el('div', 'rpg-sub', 'オプション枠（4枠）'));
        drawer.appendChild(D.optionSocketsRow(g.options));

        const actRow = D.el('div', 'row-inline');
        actRow.appendChild(D.btn(isMine ? '装備を外す' : G.CHAR_MAP[targetCharId].name + 'に装備', isMine ? '' : 'is-primary', function () {
          G.State.equipGear(targetCharId, g.uid);
          G.Audio.playSe('confirm');
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        }));

        const goldCost = 140 + g.lv * 120;
        const matCost = 2 + Math.floor(g.lv / 2);
        const enhBtn = D.el('button', 'px-btn', g.lv >= 15 ? '強化最大(+15)' : '強化(金' + goldCost + '/鉱' + matCost + ')');
        enhBtn.type = 'button';
        if (g.lv >= 15) enhBtn.disabled = true;
        G.Gestures.bindHoldRepeat(enhBtn, function () {
          const res = G.State.enhanceGear(g.uid);
          if (!res.ok) { D.toast(res.msg); return false; }
          G.Audio.playSe('confirm');
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
          return res.lv < 15;
        });
        actRow.appendChild(enhBtn);

        actRow.appendChild(D.btn(g.locked ? 'ロック解除' : '保護ロック', 'is-sm', function () {
          G.State.toggleGearLock(g.uid);
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        }, 'ico_lock'));

        if (!ownerId && !g.locked) {
          const sellPrice = C.RARITY_MAP[g.rarity].sell + g.lv * 45;
          actRow.appendChild(D.btn('売却(+' + sellPrice + ')', 'is-sm is-danger', function () {
            const res = G.State.sellSingleGear(g.uid);
            if (res.ok) {
              expandedUid = null;
              D.toast('金貨 +' + res.gold + ' で売却しました');
              G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
            }
          }));
        }
        drawer.appendChild(actRow);
        card.appendChild(drawer);
      }

      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderBulkSell(body) {
    const st = G.State.get();
    const box = D.el('div', 'rpg-box');
    box.appendChild(D.el('div', 'rpg-title', '不要装備の一括売却'));
    box.appendChild(D.el('div', 'rpg-sub', '装備中および保護ロック中の装備は自動で除外されます。'));

    const rarRow = D.el('div', 'row-inline');
    rarRow.appendChild(D.el('span', 'rpg-sub', '対象レア上限：'));
    ['N', 'R', 'SR', 'SSR'].forEach(function (r) {
      rarRow.appendChild(D.btn(r + '以下', 'is-sm' + (bulkMaxRar === r ? ' is-active' : ''), function () {
        bulkMaxRar = r;
        G.UI.renderCurrent();
      }));
    });
    box.appendChild(rarRow);

    const tierRow = D.el('div', 'row-inline');
    tierRow.appendChild(D.el('span', 'rpg-sub', '対象種別：'));
    tierRow.appendChild(D.btn('一般装備のみ', 'is-sm' + (bulkOnlyNormal ? ' is-active' : ''), function () {
      bulkOnlyNormal = true;
      G.UI.renderCurrent();
    }));
    tierRow.appendChild(D.btn('全装備種別', 'is-sm' + (!bulkOnlyNormal ? ' is-active' : ''), function () {
      bulkOnlyNormal = false;
      G.UI.renderCurrent();
    }));
    box.appendChild(tierRow);

    const maxOrder = C.RARITY_MAP[bulkMaxRar].order;
    let count = 0;
    let totalGold = 0;
    for (let i = 0; i < st.gearBag.length; i++) {
      const g = st.gearBag[i];
      const tpl = G.GEAR_TEMPLATE_MAP[g.tplId];
      if (g.locked || G.State.getGearOwner(g.uid)) continue;
      if (bulkOnlyNormal && tpl.tier !== 'normal') continue;
      if (C.RARITY_MAP[g.rarity].order >= maxOrder) {
        count++;
        totalGold += C.RARITY_MAP[g.rarity].sell + g.lv * 45;
      }
    }

    box.appendChild(D.el('div', 'divider-line'));
    box.appendChild(D.el('div', '', '売却対象：' + count + '個 ／ 獲得予定金貨：' + totalGold));

    const execBtn = D.btn('一括売却を実行', 'is-danger', function () {
      const res = G.State.bulkSellGear(bulkMaxRar, bulkOnlyNormal);
      if (res.count === 0) {
        D.toast('条件に一致する売却対象がありません');
      } else {
        G.Audio.playSe('confirm');
        D.toast(res.count + '個売却して金貨 +' + res.gold + ' を獲得！');
        G.UI.renderCurrent();
      }
    });
    if (count === 0) execBtn.disabled = true;
    box.appendChild(execBtn);
    body.appendChild(box);
  }

  G.ScreenEquip = { render };
})(window.G = window.G || {});
