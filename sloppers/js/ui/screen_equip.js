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
  let selectedUid = null;
  let bulkMaxRar = 'R';
  let bulkOnlyNormal = true;

  function switchTab(dir) {
    const idx = TABS.findIndex(function (t) { return t.id === activeTab; });
    activeTab = TABS[(idx + dir + TABS.length) % TABS.length].id;
    G.Audio.playSe('tap');
    G.Gestures.resetScroll();
    G.UI.renderCurrent();
  }

  function render(body, pinned) {
    const st = G.State.get();
    if (!st.ownedChars[targetCharId]) targetCharId = Object.keys(st.ownedChars)[0] || 'rev';
    const pin = pinned || body;
    G.Gestures.setSwipeHandler(switchTab);

    // Top Zone shows Currency, Target Char Sprite, 4 Equipped Slots + Sets, OR Selected Gear Stats & Diff!
    const selGear = selectedUid ? G.State.findGearByUid(selectedUid) : null;
    if (!selGear) selectedUid = null;
    G.TopStage.renderEquipOverview(targetCharId, selGear);

    // === NON-SCROLLING PINNED CONTROLS (Always visible even at bottom of gear bag!) ===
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

    if (activeTab === 'sell') {
      renderBulkSell(body);
      return;
    }

    // Ultra-Compact Single-Row Character Picker + Auto-Equip Best (Pinned!)
    const pickerRow = D.el('div', 'inline-picker-row');
    const ownedDefs = G.State.sortCharacters(Object.keys(st.ownedChars).map(function (id) { return G.CHAR_MAP[id]; }));
    const sel = D.el('select', 'compact-select');
    for (let i = 0; i < ownedDefs.length; i++) {
      const ch = ownedDefs[i];
      const ownObj = st.ownedChars[ch.id];
      const opt = D.el('option', '', '[' + ch.rarity + '] ' + ch.name + ' (' + C.ELEMENT_MAP[ch.element].name + '・' + C.CLASS_MAP[ch.cls].name + ' Lv.' + ownObj.lv + ')');
      opt.value = ch.id;
      if (ch.id === targetCharId) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', function () {
      targetCharId = sel.value;
      selectedUid = null;
      G.Audio.playSe('tap');
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    });
    pickerRow.appendChild(sel);
    pickerRow.appendChild(D.btn('おまかせ', 'is-sm is-primary', function () {
      const n = G.State.autoEquipBest(targetCharId);
      if (n > 0) {
        G.Audio.playSe('equip');
        D.toast(G.CHAR_MAP[targetCharId].name + ' に最強装備を ' + n + ' 部位装着');
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
      } else {
        D.toast('現在すでに最適な装備を装着中です');
      }
    }));
    pin.appendChild(pickerRow);

    // Pinned Action Strip for Selected Gear (Always accessible regardless of scroll position!)
    if (selGear) {
      const sTpl = G.GEAR_TEMPLATE_MAP[selGear.tplId];
      const ownerId = G.State.getGearOwner(selGear.uid);
      const isMine = ownerId === targetCharId;
      const strip = D.el('div', 'action-strip-box');
      const actRow = D.el('div', 'row-inline');

      actRow.appendChild(D.btn(isMine ? '外す' : '装備', 'is-sm ' + (isMine ? '' : 'is-primary'), function () {
        G.State.equipGear(targetCharId, selGear.uid);
        G.Audio.playSe('equip');
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
      }));

      const goldCost = 140 + selGear.lv * 120;
      const matCost = 2 + Math.floor(selGear.lv / 2);
      const enhBtn = D.el('button', 'px-btn is-sm', selGear.lv >= 15 ? '最大(+15)' : '強化(金' + goldCost + '/鉱' + matCost + ')');
      enhBtn.type = 'button';
      if (selGear.lv >= 15) enhBtn.disabled = true;
      G.Gestures.bindHoldRepeat(enhBtn, function () {
        const res = G.State.enhanceGear(selGear.uid);
        if (!res.ok) { D.toast(res.msg); return false; }
        G.Audio.playSe('enhance');
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        return res.lv < 15;
      });
      actRow.appendChild(enhBtn);

      actRow.appendChild(D.btn(selGear.locked ? '解除' : 'ロック', 'is-sm', function () {
        G.State.toggleGearLock(selGear.uid);
        G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
      }, 'ico_lock'));

      if (!ownerId && !selGear.locked) {
        const sellPrice = C.RARITY_MAP[selGear.rarity].sell + selGear.lv * 45;
        actRow.appendChild(D.btn('売却+' + sellPrice, 'is-sm is-danger', function () {
          const res = G.State.sellSingleGear(selGear.uid);
          if (res.ok) {
            selectedUid = null;
            D.toast('金貨 +' + res.gold + ' で売却');
            G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
          }
        }));
      }
      if (sTpl) {
        strip.appendChild(D.el('div', 'rpg-sub', '選択：' + sTpl.name + (selGear.lv > 0 ? ' +' + selGear.lv : '') + '（再タップ解除）'));
      }
      strip.appendChild(actRow);
      pin.appendChild(strip);
    }

    // Pinned Slot Filter Row
    const fRow = D.el('div', 'filter-row');
    fRow.appendChild(D.btn('全', 'is-sm' + (slotFilter === 'all' ? ' is-active' : ''), function () {
      slotFilter = 'all';
      G.Gestures.resetScroll();
      G.UI.renderCurrent();
    }));
    for (let i = 0; i < C.GEAR_SLOTS.length; i++) {
      const sl = C.GEAR_SLOTS[i];
      (function (sid) {
        fRow.appendChild(D.btn(sl.name, 'is-sm' + (slotFilter === sid ? ' is-active' : ''), function () {
          slotFilter = sid;
          G.Gestures.resetScroll();
          G.UI.renderCurrent();
        }, sl.icon));
      })(sl.id);
    }
    pin.appendChild(fRow);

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
      const isSel = selectedUid === g.uid;
      const gs = G.Calc.getGearStats(g);

      const card = D.el('button', 'item-card compact-card' + (isSel ? ' is-selected' : '') + (isMine ? ' is-in-party' : ''));
      card.type = 'button';
      const r1 = D.el('div', 'row-between');
      const l1 = D.el('span', 'row-inline');
      l1.appendChild(D.rarityBadge(g.rarity));
      l1.appendChild(D.icon(C.GEAR_SLOT_MAP[tpl.slot].icon, 'px-icon-sm'));
      l1.appendChild(D.el('span', '', tpl.name + (g.lv > 0 ? ' +' + g.lv : '')));
      r1.appendChild(l1);

      const r1Right = D.el('span', 'row-inline');
      if (g.locked) r1Right.appendChild(D.icon('ico_lock', 'px-icon-sm'));
      if (ownerId) r1Right.appendChild(D.tagChip(G.CHAR_MAP[ownerId].name, null, isMine));
      r1.appendChild(r1Right);
      card.appendChild(r1);

      const r2 = D.el('div', 'row-between');
      r2.appendChild(D.el('span', 'rpg-sub', tpl.dropLabel));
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
          selectedUid = selectedUid === uid ? null : uid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
        G.Gestures.bindLongPress(card, function () {
          G.Audio.playSe('tap');
          G.TopStage.renderEquipOverview(targetCharId, itemRef);
        });
      })(g.uid, g);

      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderBulkSell(body) {
    const st = G.State.get();
    const box = D.el('div', 'rpg-box anim-pop-in');
    box.appendChild(D.el('div', 'rpg-title', '不要装備の一括売却'));
    box.appendChild(D.el('div', 'rpg-sub', '装備中・ロック中の装備は自動で除外されます。'));

    const rarRow = D.el('div', 'row-inline');
    rarRow.appendChild(D.el('span', 'rpg-sub', '上限：'));
    ['N', 'R', 'SR', 'SSR'].forEach(function (r) {
      rarRow.appendChild(D.btn(r + '以下', 'is-sm' + (bulkMaxRar === r ? ' is-active' : ''), function () {
        bulkMaxRar = r;
        G.UI.renderCurrent();
      }));
    });
    box.appendChild(rarRow);

    const tierRow = D.el('div', 'row-inline');
    tierRow.appendChild(D.el('span', 'rpg-sub', '種別：'));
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
    box.appendChild(D.el('div', '', '対象：' + count + '個 ／ 獲得金貨：' + totalGold));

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
