(function (SL) {
  'use strict';

  var D = SL.DOM;

  var ui = {
    sub: 'party',        // 'party' | 'equip' | 'grow'
    detailPage: 'stats', // 'stats' | 'skills' | 'equips'
    selectedHeroId: 'H01',
    partyMode: '4',      // '4' | '8'
    swapSlotIdx: -1,
    favOnly: false,
    // Equip sub-state
    slotFilter: '全て',
    selectedEquipUid: null,
    bulkMode: false,
    bulkSet: {},
    synExpanded: false,
    scrollCache: {}
  };

  function makeScrollList(key) {
    var wrap = D.el('div', 'scroll-wrap');
    var list = D.el('div', 'scroll-list');
    wrap.appendChild(list);
    var helper = SL.Input.enhanceScrollBox(wrap, list);
    return {
      wrap: wrap,
      list: list,
      restore: function () {
        if (ui.scrollCache[key]) list.scrollTop = ui.scrollCache[key];
        list.addEventListener('scroll', function () { ui.scrollCache[key] = list.scrollTop; }, { passive: true });
        requestAnimationFrame(helper.sync);
      }
    };
  }

  function ensureHeroSelected() {
    var st = SL.State.get();
    if (!st.heroes[ui.selectedHeroId]) {
      var list = SL.State.getSortedOwnedHeroes();
      ui.selectedHeroId = list.length ? list[0].id : 'H01';
    }
  }

  function syncTop(compareDef) {
    ensureHeroSelected();
    var def = SL.Units.HERO_BY_ID[ui.selectedHeroId];
    // Strictly respect ui.detailPage so the top view NEVER desyncs from the 「表示:」 toggle button!
    SL.Renderer.setScene({ mode: 'unit', bgSheet: 'special', bgIdx: 3, unitDef: def, unitAnim: 'idle' });
    SL.UITop.renderHeroDetail(ui.selectedHeroId, { page: ui.detailPage, compareDef: compareDef || null });
  }

  function renderChara(root) {
    D.clear(root);
    ensureHeroSelected();

    // Integrated Sub-Tab Bar (編成 / 装備 / 育成) + Top Detail Page Cycle + Favorite Toggle
    var topBar = D.el('div', 'sub-strip');
    var subSeg = D.el('div', 'seg-bar seg-3 flex-1');
    [['party','編成'],['equip','装備'],['grow','育成']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.sub === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.sub = t[0];
        ui.bulkMode = false;
        ui.swapSlotIdx = -1;
        if (ui.sub === 'equip') ui.detailPage = 'equips';
        else if (ui.sub === 'grow') ui.detailPage = 'skills';
        else ui.detailPage = 'stats';
        renderChara(root);
      });
      subSeg.appendChild(b);
    });
    topBar.appendChild(subSeg);

    var pgBtn = D.el('button', 'px-btn is-sm', ui.detailPage === 'stats' ? '表示:能力' : ui.detailPage === 'skills' ? '表示:技' : '表示:装備');
    pgBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.detailPage = ui.detailPage === 'stats' ? 'skills' : ui.detailPage === 'skills' ? 'equips' : 'stats';
      pgBtn.textContent = ui.detailPage === 'stats' ? '表示:能力' : ui.detailPage === 'skills' ? '表示:技' : '表示:装備';
      syncTop(null);
    });
    topBar.appendChild(pgBtn);
    root.appendChild(topBar);

    SL.Input.bindSwipeX(root,
      function () {
        var order = ['party', 'equip', 'grow'];
        var idx = order.indexOf(ui.sub);
        if (idx < 2) { ui.sub = order[idx + 1]; renderChara(root); }
      },
      function () {
        var order = ['party', 'equip', 'grow'];
        var idx = order.indexOf(ui.sub);
        if (idx > 0) { ui.sub = order[idx - 1]; renderChara(root); }
      }
    );

    if (ui.sub === 'party') renderPartySub(root);
    else if (ui.sub === 'equip') renderEquipSub(root);
    else renderGrowSub(root);
  }

  // =========================================================================
  // SUB 1: PARTY FORMATION (4-Hero 5 Presets & WB 8-Hero 3 Presets + Drag/Swap + 1-More Synergy!)
  // =========================================================================
  function renderPartySub(root) {
    var st = SL.State.get();
    syncTop(null);

    var is8 = (ui.partyMode === '8');
    var party = is8 ? st.presets8[st.activePreset8] : st.presets4[st.activePreset4];
    var maxSlots = is8 ? 8 : 4;

    // Mode + Preset Bar
    var pBar = D.el('div', 'sub-strip');
    var mBtns = D.el('div', 'row-gap');
    var b4 = D.el('button', 'chip-btn' + (!is8 ? ' is-active' : ''), '通常4枠');
    var b8 = D.el('button', 'chip-btn' + (is8 ? ' is-active' : ''), 'WB8枠');
    b4.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.partyMode = '4'; ui.swapSlotIdx = -1; renderChara(root); });
    b8.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.partyMode = '8'; ui.swapSlotIdx = -1; renderChara(root); });
    mBtns.appendChild(b4); mBtns.appendChild(b8);
    pBar.appendChild(mBtns);

    var preTabs = D.el('div', 'row-gap');
    var preCnt = is8 ? 3 : 5;
    for (var pi = 0; pi < preCnt; pi++) {
      (function (idx) {
        var cur = is8 ? st.activePreset8 : st.activePreset4;
        var pb = D.el('button', 'chip-btn' + (cur === idx ? ' is-active' : ''), String(idx + 1));
        pb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (is8) st.activePreset8 = idx; else st.activePreset4 = idx;
          ui.swapSlotIdx = -1;
          SL.State.scheduleSave();
          renderChara(root);
        });
        preTabs.appendChild(pb);
      })(pi);
    }
    pBar.appendChild(preTabs);

    var favBtn = D.el('button', 'chip-btn' + (ui.favOnly ? ' is-active' : ''), '★推し');
    favBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.favOnly = !ui.favOnly; renderChara(root); });
    pBar.appendChild(favBtn);
    root.appendChild(pBar);

    // Party Slots (Supports Drag & Swap AND 2-Tap Swap + Long Press focus!)
    var slotRow = D.el('div', is8 ? 'party-8-row' : 'party-4-row');
    var dragFrom = -1;
    for (var si = 0; si < maxSlots; si++) {
      (function (idx) {
        var hid = party[idx] || null;
        var def = hid ? SL.Units.HERO_BY_ID[hid] : null;
        var card = D.el('button', 'slot-card' + (ui.swapSlotIdx === idx ? ' is-swap' : '') + (hid === ui.selectedHeroId ? ' is-selected' : ''), null, { 'data-drag-slot': idx });
        if (def) {
          var topLine = D.el('div', 'row-gap');
          topLine.appendChild(SL.UITop.rarityBadge(def.rarity));
          topLine.appendChild(D.icon(SL.DataCore.ELEMENT_META[def.element].ico, 0));
          card.appendChild(topLine);
          card.appendChild(D.el('div', 'slot-name', (st.heroes[hid].fav ? '★' : '') + def.name));
          if (!is8) {
            // Full un-truncated class name (ZERO mid-word clipping!)
            card.appendChild(D.el('div', 'slot-sub', def.job));
          }
        } else {
          card.appendChild(D.el('div', 'txt-muted', '空き' + (idx + 1)));
        }

        // Pointer drag-swap across slots
        card.addEventListener('pointerdown', function () { dragFrom = idx; });
        card.addEventListener('pointerup', function (e) {
          var targetEl = document.elementFromPoint(e.clientX, e.clientY);
          var dropCard = targetEl && targetEl.closest ? targetEl.closest('[data-drag-slot]') : null;
          if (dropCard && dragFrom >= 0) {
            var toIdx = parseInt(dropCard.getAttribute('data-drag-slot'), 10);
            if (!isNaN(toIdx) && toIdx !== dragFrom && party[dragFrom] && party[toIdx]) {
              var tmp = party[dragFrom];
              party[dragFrom] = party[toIdx];
              party[toIdx] = tmp;
              dragFrom = -1;
              ui.swapSlotIdx = -1;
              SL.Audio.playSe('swipe');
              SL.State.scheduleSave();
              renderChara(root);
              return;
            }
          }
          dragFrom = -1;
        });

        card.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          if (hid) {
            ui.selectedHeroId = hid;
            syncTop(null);
          }
          if (ui.swapSlotIdx === -1) {
            ui.swapSlotIdx = idx;
          } else if (ui.swapSlotIdx === idx) {
            // Second tap removes if > 1 member in party
            if (hid && party.length > 1) {
              party.splice(idx, 1);
              SL.State.scheduleSave();
            }
            ui.swapSlotIdx = -1;
          } else {
            // Swap two slots
            if (party[ui.swapSlotIdx] && party[idx]) {
              var t = party[ui.swapSlotIdx];
              party[ui.swapSlotIdx] = party[idx];
              party[idx] = t;
              SL.State.scheduleSave();
            }
            ui.swapSlotIdx = -1;
          }
          renderChara(root);
        });
        slotRow.appendChild(card);
      })(si);
    }
    root.appendChild(slotRow);

    // Active Synergies + "あと1人で発動！" Preview Box (Compact collapsible in WB8 for iPhone SE scroll comfort!)
    var pDefs = party.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var syn = SL.DataCore.evalSynergies(pDefs);
    var synBox = D.el('div', 'px-box syn-strip');
    if (is8 && !ui.synExpanded) {
      var sRow = D.el('div', 'row-between');
      sRow.appendChild(D.el('span', 'txt-accent', '発動シナジー ' + syn.active.length + '件' + (syn.near.length ? (' / あと1人:' + syn.near[0].syn.name) : '')));
      var expBtn = D.el('button', 'chip-btn', '詳細');
      expBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.synExpanded = true; renderChara(root); });
      sRow.appendChild(expBtn);
      synBox.appendChild(sRow);
    } else {
      var activeTxt = syn.active.length ? syn.active.map(function (s) { return s.name; }).join(' / ') : 'なし';
      if (is8) {
        var sHead = D.el('div', 'row-between');
        sHead.appendChild(D.el('span', 'txt-accent', '発動(' + syn.active.length + ')'));
        var colBtn = D.el('button', 'chip-btn', '畳む');
        colBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.synExpanded = false; renderChara(root); });
        sHead.appendChild(colBtn);
        synBox.appendChild(sHead);
        synBox.appendChild(D.el('div', 'txt-sub', activeTxt));
      } else {
        synBox.appendChild(D.el('div', 'txt-accent', '発動(' + syn.active.length + ')：' + activeTxt));
      }
      if (syn.near.length) {
        var n1 = syn.near[0];
        synBox.appendChild(D.el('div', 'txt-gold', 'あと1人予告：' + n1.syn.name + '（' + n1.hint + '）'));
      } else if (!is8) {
        synBox.appendChild(D.el('div', 'txt-muted', 'スロットをドラッグまたは2回タップで入替・外す'));
      }
    }
    root.appendChild(synBox);

    // Owned Hero List (Strict Sort Order: MR->N, Elem, Race, Class; scrollTop preserved!)
    var sc = makeScrollList('chara_party');
    var owned = SL.State.getSortedOwnedHeroes().filter(function (h) {
      return !ui.favOnly || (st.heroes[h.id] && st.heroes[h.id].fav);
    });
    owned.forEach(function (h) {
      var hs = st.heroes[h.id];
      var inIdx = party.indexOf(h.id);
      var row = D.el('div', 'list-row is-div' + (h.id === ui.selectedHeroId ? ' is-selected' : ''));

      var l = D.el('button', 'row-main');
      l.appendChild(SL.UITop.rarityBadge(h.rarity));
      l.appendChild(SL.UITop.elemTag(h.element));
      l.appendChild(D.el('span', 'txt-bright', (hs.fav ? '★' : '') + h.name));
      l.appendChild(D.el('span', 'txt-sub', h.race + '/' + h.job + ' ☆' + hs.awaken));
      l.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.selectedHeroId = h.id;
        Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
        row.classList.add('is-selected');
        syncTop(null);
      });
      row.appendChild(l);

      var rBtns = D.el('div', 'row-gap');
      var favT = D.el('button', 'chip-btn' + (hs.fav ? ' is-gold' : ''), hs.fav ? '★' : '☆');
      favT.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        hs.fav = !hs.fav;
        SL.State.scheduleSave();
        renderChara(root);
      });
      rBtns.appendChild(favT);

      var toggleBtn = D.el('button', 'px-btn is-sm' + (inIdx >= 0 ? ' is-accent' : ''), inIdx >= 0 ? '編成中' : '編入');
      toggleBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        if (inIdx >= 0) {
          if (party.length > 1) party.splice(inIdx, 1);
          else { SL.App.toast('最低1体は編成が必要です'); return; }
        } else {
          if (ui.swapSlotIdx >= 0 && ui.swapSlotIdx < maxSlots) {
            party[ui.swapSlotIdx] = h.id;
            ui.swapSlotIdx = -1;
          } else if (party.length < maxSlots) {
            party.push(h.id);
          } else {
            party[maxSlots - 1] = h.id;
          }
        }
        ui.selectedHeroId = h.id;
        SL.State.scheduleSave();
        renderChara(root);
      });
      rBtns.appendChild(toggleBtn);
      row.appendChild(rBtns);
      sc.list.appendChild(row);
    });
    root.appendChild(sc.wrap);
    sc.restore();
  }

  // =========================================================================
  // SUB 2: EQUIPMENT (Equip/Unequip + Lock + Real-time Diff + Bulk Sell [Gold+EquipMedal]!)
  // =========================================================================
  function renderEquipSub(root) {
    var st = SL.State.get();
    var hs = st.heroes[ui.selectedHeroId];
    var hDef = SL.Units.HERO_BY_ID[ui.selectedHeroId];
    var selInst = ui.selectedEquipUid ? SL.State.getEquipByUid(ui.selectedEquipUid) : null;
    var selDef = selInst ? SL.World.EQUIP_DEF_BY_ID[selInst.defId] : null;
    syncTop(selDef);

    // Hero Selector + Inventory Cap (X/1000) + Bulk Sell Toggle
    var head = D.el('div', 'sub-strip');
    var hBtn = D.el('button', 'chip-btn is-active', '対象：' + hDef.name + ' 切替');
    hBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      var list = SL.State.getSortedOwnedHeroes();
      var idx = list.findIndex(function (x) { return x.id === ui.selectedHeroId; });
      ui.selectedHeroId = list[(idx + 1) % list.length].id;
      renderChara(root);
    });
    head.appendChild(hBtn);

    head.appendChild(D.el('span', 'txt-sub', '枠 ' + st.equips.length + '/' + SL.State.MAX_EQUIPS));

    var bulkBtn = D.el('button', 'px-btn is-sm' + (ui.bulkMode ? ' is-warn' : ''), ui.bulkMode ? '売却終了' : '一括売却');
    bulkBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.bulkMode = !ui.bulkMode;
      ui.bulkSet = {};
      renderChara(root);
    });
    head.appendChild(bulkBtn);
    root.appendChild(head);

    // Slot Filter + 1-Tap Unequip Bar
    var sBar = D.el('div', 'seg-bar seg-5');
    ['全て', '武器', '主防具', '副防具', '装飾品'].forEach(function (sl) {
      var b = D.el('button', 'seg-btn' + (ui.slotFilter === sl ? ' is-active' : ''), sl);
      b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.slotFilter = sl; renderChara(root); });
      sBar.appendChild(b);
    });
    root.appendChild(sBar);

    // Strict Sorted Equipment List (System -> Rarity MR..N -> Slot -> DropOrder; scrollTop preserved!)
    var sc = makeScrollList('chara_equip_' + ui.slotFilter);
    var items = SL.State.getSortedEquips().filter(function (inst) {
      var d = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      return ui.slotFilter === '全て' || d.slot === ui.slotFilter;
    });

    items.forEach(function (inst) {
      var def = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      var isEqHere = inst.equippedBy === ui.selectedHeroId;
      var owner = inst.equippedBy ? SL.Units.HERO_BY_ID[inst.equippedBy] : null;
      var checked = !!ui.bulkSet[inst.uid];

      var row = D.el('button', 'list-row' + (inst.uid === ui.selectedEquipUid ? ' is-selected' : '') + (checked ? ' is-marked' : ''));
      var l = D.el('div', 'row-gap');
      if (ui.bulkMode) {
        var markTxt = checked ? '売' : (inst.locked ? '保' : (owner ? '装' : '□'));
        l.appendChild(D.el('span', 'px-tag' + (checked ? ' is-ready' : ''), markTxt));
      }
      l.appendChild(SL.UITop.rarityBadge(def.rarity));
      l.appendChild(D.el('span', 'txt-bright', (inst.locked ? '[保]' : '') + def.name));
      row.appendChild(l);

      var r = D.el('div', 'row-gap');
      if (owner) r.appendChild(D.el('span', isEqHere ? 'txt-accent' : 'txt-sub', owner.name));
      else r.appendChild(D.el('span', 'txt-muted', def.slot));
      row.appendChild(r);

      row.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        if (ui.bulkMode) {
          if (inst.locked || inst.equippedBy) { SL.App.toast('保護中または装備中は売却できません'); return; }
          if (ui.bulkSet[inst.uid]) delete ui.bulkSet[inst.uid];
          else ui.bulkSet[inst.uid] = 1;
          renderChara(root);
          return;
        }
        ui.selectedEquipUid = inst.uid;
        Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
        row.classList.add('is-selected');
        syncTop(def);
        updateEquipFooter();
      });
      sc.list.appendChild(row);
    });
    if (!items.length) sc.list.appendChild(D.el('div', 'px-box txt-muted', '該当する装備がありません'));
    root.appendChild(sc.wrap);
    sc.restore();

    // Fixed Action Footer (Zero Layout Shift!)
    var foot = D.el('div', 'action-foot');
    function updateEquipFooter() {
      D.clear(foot);
      if (ui.bulkMode) {
        var selUids = Object.keys(ui.bulkSet);
        var sumG = 0, sumM = 0;
        selUids.forEach(function (u) {
          var inst = SL.State.getEquipByUid(u);
          var d = inst ? SL.World.EQUIP_DEF_BY_ID[inst.defId] : null;
          if (d) { sumG += SL.DataCore.RARITY_META[d.rarity].sellGold; sumM += SL.DataCore.RARITY_META[d.rarity].sellMedal; }
        });
        var selAll = D.el('button', 'px-btn is-sm', '未装備全選択');
        selAll.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          items.forEach(function (it) { if (!it.locked && !it.equippedBy) ui.bulkSet[it.uid] = 1; });
          renderChara(root);
        });
        foot.appendChild(selAll);
        foot.appendChild(D.el('span', 'txt-gold', selUids.length + '件 +' + sumG + '貨 +' + sumM + '装'));
        var doSell = D.el('button', 'px-btn is-warn', '一括売却', { disabled: selUids.length === 0 });
        doSell.addEventListener('click', function () {
          var res = SL.State.bulkSellEquips(selUids);
          ui.bulkSet = {};
          ui.selectedEquipUid = null;
          SL.Audio.playSe('buff');
          SL.App.toast(res.sold + '件売却：+' + res.gold + '貨 / 装備メダル+' + res.medals);
          renderChara(root);
        });
        foot.appendChild(doSell);
        return;
      }

      var curInst = ui.selectedEquipUid ? SL.State.getEquipByUid(ui.selectedEquipUid) : null;
      var curDef = curInst ? SL.World.EQUIP_DEF_BY_ID[curInst.defId] : null;
      var isHere = !!(curInst && curInst.equippedBy === ui.selectedHeroId);

      var lockBtn = D.el('button', 'px-btn is-sm', curInst && curInst.locked ? '保護解除' : '保護', { disabled: !curInst });
      lockBtn.addEventListener('click', function () {
        if (!curInst) return;
        SL.Audio.playSe('tap');
        SL.State.toggleLockEquip(curInst.uid);
        renderChara(root);
      });
      foot.appendChild(lockBtn);

      var uneqBtn = D.el('button', 'px-btn is-sm', '部位外す', { disabled: !(curDef && hs.equips[curDef.slot]) });
      uneqBtn.addEventListener('click', function () {
        if (!curDef) return;
        SL.Audio.playSe('cancel');
        SL.State.unequipSlot(ui.selectedHeroId, curDef.slot);
        renderChara(root);
      });
      foot.appendChild(uneqBtn);

      var eqBtn = D.el('button', 'px-btn is-primary', isHere ? '装着中' : '装備する', { disabled: !curInst || isHere });
      eqBtn.addEventListener('click', function () {
        if (!curInst) return;
        SL.Audio.playSe('buff');
        SL.State.equipItem(ui.selectedHeroId, curInst.uid);
        renderChara(root);
      });
      foot.appendChild(eqBtn);
    }
    updateEquipFooter();
    root.appendChild(foot);
  }

  // =========================================================================
  // SUB 3: GROWTH (Awaken ☆1-5 Cutscene + Skill Ranks 1-99 + 4 Training Tomes + Shards!)
  // =========================================================================
  function renderGrowSub(root) {
    var st = SL.State.get();
    var hs = st.heroes[ui.selectedHeroId];
    var def = SL.Units.HERO_BY_ID[ui.selectedHeroId];
    syncTop(null);

    // Hero Switcher + Shards + 4 Tomes Strip
    var head = D.el('div', 'sub-strip');
    var hBtn = D.el('button', 'chip-btn is-active', def.name + ' 切替');
    hBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      var list = SL.State.getSortedOwnedHeroes();
      var idx = list.findIndex(function (x) { return x.id === ui.selectedHeroId; });
      ui.selectedHeroId = list[(idx + 1) % list.length].id;
      renderChara(root);
    });
    head.appendChild(hBtn);
    head.appendChild(D.el('span', 'txt-sub', '欠片 ' + hs.shards + ' / 結晶 ' + st.currencies.awakenCrystal));
    root.appendChild(head);

    var tomeStrip = D.el('div', 'tome-strip');
    tomeStrip.appendChild(D.el('span', 'px-tag', 'レア書:' + st.currencies.tome_rarity));
    tomeStrip.appendChild(D.el('span', 'px-tag', '属性書:' + st.currencies.tome_element));
    tomeStrip.appendChild(D.el('span', 'px-tag', '種族書:' + st.currencies.tome_race));
    tomeStrip.appendChild(D.el('span', 'px-tag', '職書:' + st.currencies.tome_job));
    root.appendChild(tomeStrip);

    var sc = makeScrollList('chara_grow');

    // Box 1: Awakening ☆1 -> ☆5 (☆☆☆ unlocks Ab2, ☆☆☆☆☆ unlocks Ab3, Serene Cutscene!)
    var awBox = D.el('div', 'px-box');
    var awCost = SL.State.getAwakenCost(ui.selectedHeroId);
    var awRow = D.el('div', 'row-between');
    var awL = D.el('div', 'col-stack');
    awL.appendChild(D.el('div', 'txt-bright', '覚醒 ' + '☆'.repeat(hs.awaken) + (hs.awaken < 5 ? ' → ☆' + (hs.awaken + 1) : '（最大）')));
    var awNote = hs.awaken === 2 ? '次でアビリティ2解放！' : hs.awaken === 4 ? '次でアビリティ3解放！' : hs.awaken >= 5 ? '全アビリティ解放済' : '基礎能力を底上げ';
    awL.appendChild(D.el('div', 'txt-accent', awNote + (awCost ? '（覚醒結晶 ' + awCost + '）' : '')));
    awRow.appendChild(awL);

    var awBtn = D.el('button', 'px-btn is-gold', awCost ? '覚醒する' : '最大', { disabled: !awCost || st.currencies.awakenCrystal < awCost });
    awBtn.addEventListener('click', function () {
      var res = SL.State.doAwaken(ui.selectedHeroId);
      if (res.ok) {
        SL.Renderer.startAwakenAnim(def, res.newAwaken, res.unlocked);
        SL.UITop.renderHeroDetail(ui.selectedHeroId, { page: 'stats' });
        SL.App.toast(def.name + ' が 覚醒☆' + res.newAwaken + ' に到達！');
        renderChara(root);
        // Re-trigger awaken cutscene after renderChara reset scene to unit
        SL.Renderer.startAwakenAnim(def, res.newAwaken, res.unlocked);
      }
    });
    awRow.appendChild(awBtn);
    awBox.appendChild(awRow);
    sc.list.appendChild(awBox);

    // Box 2: Random Growth Accumulated Values
    var gBox = D.el('div', 'px-box');
    gBox.appendChild(D.el('div', 'box-ttl', '戦闘ランダム成長 累計上昇値'));
    gBox.appendChild(D.el('div', 'txt-mini',
      'HP+' + hs.grow.HP + '  ATK+' + hs.grow.ATK + '  DEF+' + hs.grow.DEF +
      '  INT+' + hs.grow.INT + '  RES+' + hs.grow.RES + '  SPD+' + hs.grow.SPD));
    sc.list.appendChild(gBox);

    // Box 3: 3 Skills — Skill Rank (1..99) + Unique Training Tome Effect Unlock!
    var TOME_LABELS = { tome_rarity:'レア', tome_element:'属性', tome_race:'種族', tome_job:'職' };
    def.skills.forEach(function (s, si) {
      var sBox = D.el('div', 'px-box');
      var topR = D.el('div', 'row-between');
      topR.appendChild(D.el('span', 'txt-bright', '技' + (si + 1) + ' ' + s.name + '（Rank ' + hs.skillRanks[si] + '/99）'));
      var unlocked = !!hs.trained[si];
      var cost = SL.State.getTrainSkillCost(si);
      var canPay = !unlocked && Object.keys(cost).every(function (k) { return (st.currencies[k] || 0) >= cost[k]; });
      var tBtn = D.el('button', 'px-btn is-sm' + (unlocked ? ' is-accent' : ' is-primary'), unlocked ? '習得済' : '書で追加', { disabled: unlocked || !canPay });
      tBtn.addEventListener('click', function () {
        var r = SL.State.doTrainSkill(ui.selectedHeroId, si);
        if (r.ok) {
          SL.Audio.playSe('buff');
          SL.App.toast('技' + (si + 1) + ' に固有追加効果を習得！');
          renderChara(root);
        }
      });
      topR.appendChild(tBtn);
      sBox.appendChild(topR);

      if (s.train) {
        sBox.appendChild(D.el('div', unlocked ? 'train-on' : 'train-off', '追加効果：' + s.train.text));
      }
      if (!unlocked) {
        var costStr = Object.keys(cost).map(function (k) { return TOME_LABELS[k] + '書×' + cost[k]; }).join(' + ');
        sBox.appendChild(D.el('div', 'txt-muted', '必要：' + costStr));
      }
      sc.list.appendChild(sBox);
    });

    root.appendChild(sc.wrap);
    sc.restore();
  }

  SL.ScreensB = {
    renderChara: renderChara,
    selectHero: function (hid) { ui.selectedHeroId = hid; }
  };
})(window.SL = window.SL || {});
