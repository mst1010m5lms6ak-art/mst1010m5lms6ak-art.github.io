(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  var ui = {
    sub: 'party',        // 'party' | 'equip' | 'grow'
    detailPage: 'stats', // 'stats' | 'skills' | 'equips'
    selectedHeroId: 'H01',
    partyMode: '4',      // '4' | '8'
    swapSlotIdx: -1,
    favOnly: false,
    slotFilter: '全て',
    rarFilter: '全',
    selectedEquipUid: null,
    bulkMode: false,
    bulkSet: {},
    synExpanded: false,
    scrollCache: {}
  };

  function makeScrollList(key, idxFn) {
    var wrap = D.el('div', 'scroll-wrap');
    var list = D.el('div', 'scroll-list');
    wrap.appendChild(list);
    var helper = SL.Input.enhanceScrollBox(wrap, list, idxFn ? { getIndexLabel: idxFn } : null);
    return {
      wrap: wrap,
      list: list,
      sync: helper.sync,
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
    SL.UITop.renderHeroDetail(ui.selectedHeroId, { page: ui.detailPage, compareDef: compareDef || null });
  }

  function renderChara(root) {
    D.clear(root);
    ensureHeroSelected();

    // Integrated Sub-Tab Deck (Tap-only! No forced whole-screen swipe!)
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

    if (ui.sub === 'party') renderPartySub(root);
    else if (ui.sub === 'equip') renderEquipSub(root);
    else renderGrowSub(root);
  }

  // =========================================================================
  // SUB 1: PARTY FORMATION (Arrow-less Swipe Presets + Drag/2-Tap Swap + Long-Press Peek!)
  // =========================================================================
  function renderPartySub(root) {
    var st = SL.State.get();
    syncTop(null);

    var is8 = (ui.partyMode === '8');
    var party = is8 ? st.presets8[st.activePreset8] : st.presets4[st.activePreset4];
    var maxSlots = is8 ? 8 : 4;
    var preCnt = is8 ? 3 : 5;
    var curPre = is8 ? st.activePreset8 : st.activePreset4;

    // Mode Switch + Preset Indicator + Favorite Filter
    var pBar = D.el('div', 'sub-strip');
    var mBtns = D.el('div', 'row-gap');
    var b4 = D.el('button', 'chip-btn' + (!is8 ? ' is-active' : ''), '通常4枠');
    var b8 = D.el('button', 'chip-btn' + (is8 ? ' is-active' : ''), 'WB8枠');
    b4.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.partyMode = '4'; ui.swapSlotIdx = -1; renderChara(root); });
    b8.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.partyMode = '8'; ui.swapSlotIdx = -1; renderChara(root); });
    mBtns.appendChild(b4); mBtns.appendChild(b8);
    pBar.appendChild(mBtns);

    pBar.appendChild(D.el('span', 'px-tag is-ready', (is8 ? 'WB枠 ' : '編成枠 ') + (curPre + 1) + '/' + preCnt));

    var favBtn = D.el('button', 'chip-btn' + (ui.favOnly ? ' is-active' : ''), '★推し');
    favBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.favOnly = !ui.favOnly; renderChara(root); });
    pBar.appendChild(favBtn);
    root.appendChild(pBar);

    // Arrow-less Physics-Tracking Swipe Pager wrapping Preset Bar + Synergies (Drag-swap stays active on slots!)
    var pager = D.el('div', 'swipe-pager');
    var track = D.el('div', 'swipe-track col-stack');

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
          topLine.appendChild(D.icon(SL.DataCore.ELEMENT_META[def.element].ico, 0, 'ico-sm'));
          card.appendChild(topLine);
          card.appendChild(D.el('div', 'slot-name', (st.heroes[hid].fav ? '★' : '') + def.name));
          if (!is8) card.appendChild(D.el('div', 'slot-sub', def.job));
        } else {
          card.appendChild(D.el('div', 'txt-muted', '空き' + (idx + 1)));
        }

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
          if (hid) { ui.selectedHeroId = hid; syncTop(null); }
          if (ui.swapSlotIdx === -1) {
            ui.swapSlotIdx = idx;
          } else if (ui.swapSlotIdx === idx) {
            if (hid && party.length > 1) { party.splice(idx, 1); SL.State.scheduleSave(); }
            ui.swapSlotIdx = -1;
          } else {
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
    track.appendChild(slotRow);

    // Synergy Box + Dynamic Capsule Pagination Dots (Swipe across this zone to switch preset 1..5!)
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
      }
    }
    var dots = D.el('div', 'swipe-dots');
    for (var di = 0; di < preCnt; di++) dots.appendChild(D.el('span', 'swipe-dot' + (di === curPre ? ' is-active' : '')));
    synBox.appendChild(dots);
    track.appendChild(synBox);

    pager.appendChild(track);
    root.appendChild(pager);

    SL.Input.bindSwipePager(pager, track, {
      canPrev: function () { return curPre > 0; },
      canNext: function () { return curPre < preCnt - 1; },
      onPrev: function () {
        if (is8) st.activePreset8--; else st.activePreset4--;
        ui.swapSlotIdx = -1;
        SL.State.scheduleSave();
        renderChara(root);
      },
      onNext: function () {
        if (is8) st.activePreset8++; else st.activePreset4++;
        ui.swapSlotIdx = -1;
        SL.State.scheduleSave();
        renderChara(root);
      }
    });

    // Owned Hero List (Strict Sort Order + Live Index Pill + Long-Press Skill Peek!)
    var owned = SL.State.getSortedOwnedHeroes().filter(function (h) {
      return !ui.favOnly || (st.heroes[h.id] && st.heroes[h.id].fav);
    });
    var sc = makeScrollList('chara_party', function (listEl) {
      if (!owned.length) return '';
      var idx = Math.min(owned.length - 1, Math.floor((listEl.scrollTop / Math.max(1, listEl.scrollHeight - listEl.clientHeight)) * owned.length));
      var h = owned[idx];
      return h ? ('[' + h.rarity + '] ' + h.element + ' ' + h.name) : '';
    });

    owned.forEach(function (h) {
      var hs = st.heroes[h.id];
      var inIdx = party.indexOf(h.id);
      var row = D.el('div', 'list-row' + (h.id === ui.selectedHeroId ? ' is-selected' : ''));

      var l = D.el('button', 'row-main');
      l.appendChild(SL.UITop.rarityBadge(h.rarity));
      l.appendChild(SL.UITop.elemTag(h.element));
      l.appendChild(D.el('span', 'txt-bright', (hs.fav ? '★' : '') + h.name));
      l.appendChild(D.el('span', 'txt-sub', h.job + ' ☆' + hs.awaken));
      SL.Input.bindPeek(l,
        function () { SL.UITop.renderHeroDetail(h.id, { page: 'skills', peekLabel: '技覗き見' }); },
        function () { syncTop(null); },
        function () {
          SL.Audio.playSe('tap');
          ui.selectedHeroId = h.id;
          Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          syncTop(null);
        }
      );
      row.appendChild(l);

      var rBtns = D.el('div', 'row-gap');
      var favT = D.el('button', 'chip-btn' + (hs.fav ? ' is-active' : ''), hs.fav ? '★' : '☆');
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
  // SUB 2: EQUIPMENT (1000-Cap Gauge + 2-Row Filter + LR/MR Auto-Protect Toggle + Drag-Select + N..UR 1-Tap Bulk!)
  // =========================================================================
  function renderEquipSub(root) {
    var st = SL.State.get();
    var hs = st.heroes[ui.selectedHeroId];
    var hDef = SL.Units.HERO_BY_ID[ui.selectedHeroId];
    var selInst = ui.selectedEquipUid ? SL.State.getEquipByUid(ui.selectedEquipUid) : null;
    var selDef = selInst ? SL.World.EQUIP_DEF_BY_ID[selInst.defId] : null;
    syncTop(selDef);

    // Row 1: Target Hero + Capacity Gauge (x/1,000) + LR/MR Auto-Protect Toggle + Bulk Sell Button
    var head = D.el('div', 'sub-strip');
    var hBtn = D.el('button', 'chip-btn is-active', hDef.name + ' 切替');
    hBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      var list = SL.State.getSortedOwnedHeroes();
      var idx = list.findIndex(function (x) { return x.id === ui.selectedHeroId; });
      ui.selectedHeroId = list[(idx + 1) % list.length].id;
      renderChara(root);
    });
    head.appendChild(hBtn);

    var capWrap = D.el('div', 'col-stack flex-1');
    var capTop = D.el('div', 'row-between');
    capTop.appendChild(D.el('span', 'txt-sub num-tab', '所持 ' + F.full(st.equips.length) + '/' + F.full(SL.State.MAX_EQUIPS)));
    var capPct = Math.min(100, Math.round((st.equips.length / SL.State.MAX_EQUIPS) * 100));
    capTop.appendChild(D.el('span', capPct >= 90 ? 'txt-bad num-tab' : 'txt-muted num-tab', capPct + '%'));
    capWrap.appendChild(capTop);
    var capBar = D.el('div', 'mini-bar is-thin');
    var capFill = D.el('div', 'mini-fill fill-cap' + (capPct >= 90 ? ' is-warn' : ''));
    capFill.style.width = capPct + '%';
    capBar.appendChild(capFill);
    capWrap.appendChild(capBar);
    head.appendChild(capWrap);

    var bulkBtn = D.el('button', 'px-btn is-sm' + (ui.bulkMode ? ' is-warn' : ''));
    bulkBtn.appendChild(D.icon(9, 5, 'ico-sm'));
    bulkBtn.appendChild(D.txt(ui.bulkMode ? '終了' : '一括売'));
    bulkBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.bulkMode = !ui.bulkMode;
      ui.bulkSet = {};
      renderChara(root);
    });
    head.appendChild(bulkBtn);
    root.appendChild(head);

    // Row 2A: Slot Filter (5 segments)
    var sBar = D.el('div', 'seg-bar seg-5');
    ['全て', '武器', '主防具', '副防具', '装飾品'].forEach(function (sl) {
      var b = D.el('button', 'seg-btn' + (ui.slotFilter === sl ? ' is-active' : ''), sl);
      b.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.slotFilter = sl; renderChara(root); });
      sBar.appendChild(b);
    });
    root.appendChild(sBar);

    // Row 2B: Rarity Filter Chips + LR/MR Auto-Protect Toggle (or Bulk 1-Tap N..UR Selector when in bulkMode!)
    if (ui.bulkMode) {
      var qBulk = D.el('div', 'sub-strip');
      var qRow = D.el('div', 'sub-tabs');
      // 1-Tap Bulk Select up to UR! (Strictly excludes locked & equipped!)
      [['N','N以下'],['R','R以下'],['SR','SR以下'],['SSR','SSR以下'],['UR','UR以下']].forEach(function (opt) {
        var qb = D.el('button', 'chip-btn', opt[1]);
        qb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          var thresh = SL.DataCore.RARITY_IDX[opt[0]]; // MR=0, LR=1, UR=2 .. N=6
          items.forEach(function (it) {
            if (it.locked || it.equippedBy) return;
            var d = SL.World.EQUIP_DEF_BY_ID[it.defId];
            if (d && SL.DataCore.RARITY_IDX[d.rarity] >= thresh) ui.bulkSet[it.uid] = 1;
          });
          renderChara(root);
        });
        qRow.appendChild(qb);
      });
      var clrB = D.el('button', 'chip-btn', '解除');
      clrB.addEventListener('click', function () { SL.Audio.playSe('cancel'); ui.bulkSet = {}; renderChara(root); });
      qRow.appendChild(clrB);
      qBulk.appendChild(qRow);
      root.appendChild(qBulk);
    } else {
      var rStrip = D.el('div', 'sub-strip');
      var rRow = D.el('div', 'sub-tabs');
      ['全', 'MR', 'LR', 'UR', 'SSR', 'SR', 'R', 'N'].forEach(function (rv) {
        var rb = D.el('button', 'chip-btn' + (ui.rarFilter === rv ? ' is-active' : ''), rv);
        rb.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.rarFilter = rv; renderChara(root); });
        rRow.appendChild(rb);
      });
      rStrip.appendChild(rRow);
      root.appendChild(rStrip);

      // LR/MR Auto-Protect Toggle Bar (Compact single row)
      var apRow = D.el('div', 'row-between');
      apRow.appendChild(D.el('span', 'txt-sub', '装備長押しで能力比較／保護トグル'));
      apRow.appendChild(D.toggle('LR/MR自動保護', !!st.autoProtectHigh, function (next) {
        st.autoProtectHigh = next;
        SL.State.scheduleSave();
        SL.App.toast(next ? 'LR/MR装備の獲得時自動保護をONにしました' : 'LR/MR自動保護をOFFにしました');
        renderChara(root);
      }, false));
      root.appendChild(apRow);
    }

    // Strict Sorted Equipment List + Live Index Pill + Drag-to-Select!
    var items = SL.State.getSortedEquips().filter(function (inst) {
      var d = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      if (!d) return false;
      if (ui.slotFilter !== '全て' && d.slot !== ui.slotFilter) return false;
      if (!ui.bulkMode && ui.rarFilter !== '全' && d.rarity !== ui.rarFilter) return false;
      return true;
    });

    var sc = makeScrollList('chara_equip_' + ui.slotFilter + '_' + ui.rarFilter, function (listEl) {
      if (!items.length) return '';
      var idx = Math.min(items.length - 1, Math.floor((listEl.scrollTop / Math.max(1, listEl.scrollHeight - listEl.clientHeight)) * items.length));
      var d = items[idx] ? SL.World.EQUIP_DEF_BY_ID[items[idx].defId] : null;
      return d ? ('[' + d.rarity + '] ' + d.system) : '';
    });

    var rowMap = {};
    items.forEach(function (inst) {
      var def = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      var isEqHere = inst.equippedBy === ui.selectedHeroId;
      var owner = inst.equippedBy ? SL.Units.HERO_BY_ID[inst.equippedBy] : null;
      var checked = !!ui.bulkSet[inst.uid];

      var row = D.el('button', 'list-row' + (inst.uid === ui.selectedEquipUid ? ' is-selected' : '') + (checked ? ' is-marked' : ''), null,
        ui.bulkMode ? { 'data-bulk-uid': inst.uid } : null);
      rowMap[inst.uid] = { row: row, inst: inst };

      var l = D.el('div', 'row-gap');
      if (ui.bulkMode) {
        var markTxt = checked ? '売' : (inst.locked ? '保' : (owner ? '装' : '□'));
        l.appendChild(D.el('span', 'px-tag bulk-mark' + (checked ? ' is-ready' : ''), markTxt));
      }
      if (inst.locked) l.appendChild(D.icon(15, 3, 'ico-sm'));
      l.appendChild(SL.UITop.rarityBadge(def.rarity));
      l.appendChild(D.el('span', 'txt-bright', def.name));
      row.appendChild(l);

      var r = D.el('div', 'row-gap');
      if (owner) r.appendChild(D.el('span', isEqHere ? 'txt-accent' : 'txt-sub', owner.name));
      else r.appendChild(D.el('span', 'txt-muted', def.slot));
      row.appendChild(r);

      if (ui.bulkMode) {
        row.addEventListener('click', function () {
          if (inst.locked || inst.equippedBy) { SL.Audio.playSe('cancel'); SL.App.toast('保護中または装備中は売却できません'); return; }
          SL.Audio.playSe('tap');
          if (ui.bulkSet[inst.uid]) delete ui.bulkSet[inst.uid];
          else ui.bulkSet[inst.uid] = 1;
          syncBulkRow(inst.uid);
          updateEquipFooter();
        });
      } else {
        SL.Input.bindPeek(row,
          function () { SL.UITop.renderEquipCard(def, '【詳細確認】'); },
          function () { syncTop(selDef); },
          function () {
            SL.Audio.playSe('tap');
            ui.selectedEquipUid = inst.uid;
            selInst = inst;
            selDef = def;
            Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
            row.classList.add('is-selected');
            syncTop(def);
            updateEquipFooter();
          }
        );
      }
      sc.list.appendChild(row);
    });

    function syncBulkRow(uid) {
      var rec = rowMap[uid];
      if (!rec) return;
      var ch = !!ui.bulkSet[uid];
      rec.row.classList.toggle('is-marked', ch);
      var mk = rec.row.querySelector('.bulk-mark');
      if (mk) {
        mk.textContent = ch ? '売' : (rec.inst.locked ? '保' : (rec.inst.equippedBy ? '装' : '□'));
        mk.classList.toggle('is-ready', ch);
      }
    }

    if (ui.bulkMode) {
      // Drag-to-Select along left column of equipment list!
      SL.Input.bindDragSelect(sc.list, function (uid, curMode) {
        var rec = rowMap[uid];
        if (!rec || rec.inst.locked || rec.inst.equippedBy) return curMode;
        var nextMark = (curMode === null) ? !ui.bulkSet[uid] : curMode;
        if (nextMark) ui.bulkSet[uid] = 1; else delete ui.bulkSet[uid];
        syncBulkRow(uid);
        updateEquipFooter();
        SL.Audio.playSe('tap');
        return nextMark;
      });
    }

    if (!items.length) sc.list.appendChild(D.el('div', 'px-box txt-muted', '該当する装備がありません'));
    root.appendChild(sc.wrap);
    sc.restore();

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
        foot.appendChild(D.el('span', 'txt-gold num-tab', selUids.length + '件  +' + F.compact(sumG) + '貨 / +' + F.compact(sumM) + '装'));
        var doSell = D.el('button', 'px-btn is-warn', '一括売却', { disabled: selUids.length === 0 });
        doSell.addEventListener('click', function () {
          var res = SL.State.bulkSellEquips(selUids);
          ui.bulkSet = {};
          ui.selectedEquipUid = null;
          SL.Audio.playSe('buff');
          SL.App.toast(res.sold + '件売却：+' + F.full(res.gold) + '貨 / 装備メダル+' + F.full(res.medals));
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
    head.appendChild(D.el('span', 'txt-sub num-tab', '欠片 ' + F.full(hs.shards) + ' / 結晶 ' + F.full(st.currencies.awakenCrystal)));
    root.appendChild(head);

    var tomeStrip = D.el('div', 'tome-strip');
    tomeStrip.appendChild(D.el('span', 'px-tag', 'レア書:' + F.compact(st.currencies.tome_rarity)));
    tomeStrip.appendChild(D.el('span', 'px-tag', '属性書:' + F.compact(st.currencies.tome_element)));
    tomeStrip.appendChild(D.el('span', 'px-tag', '種族書:' + F.compact(st.currencies.tome_race)));
    tomeStrip.appendChild(D.el('span', 'px-tag', '職書:' + F.compact(st.currencies.tome_job)));
    root.appendChild(tomeStrip);

    var sc = makeScrollList('chara_grow');

    var awBox = D.el('div', 'px-box');
    var awCost = SL.State.getAwakenCost(ui.selectedHeroId);
    var awRow = D.el('div', 'row-between');
    var awL = D.el('div', 'col-stack');
    awL.appendChild(D.el('div', 'txt-bright', '覚醒 ' + '★'.repeat(hs.awaken) + (hs.awaken < 5 ? ' → ☆' + (hs.awaken + 1) : '（最大）')));
    var awNote = hs.awaken === 2 ? '次でアビリティ2解放！' : hs.awaken === 4 ? '次でアビリティ3解放！' : hs.awaken >= 5 ? '全アビリティ解放済' : '基礎能力を底上げ';
    awL.appendChild(D.el('div', 'txt-accent', awNote + (awCost ? '（覚醒結晶 ' + awCost + '）' : '')));
    awRow.appendChild(awL);

    var awBtn = D.el('button', 'px-btn is-gold', awCost ? '覚醒する' : '最大', { disabled: !awCost || st.currencies.awakenCrystal < awCost });
    awBtn.addEventListener('click', function () {
      var res = SL.State.doAwaken(ui.selectedHeroId);
      if (res.ok) {
        SL.App.toast(def.name + ' が 覚醒☆' + res.newAwaken + ' に到達！');
        renderChara(root);
        SL.UITop.renderInfoCard('覚醒演出：' + def.name, '☆' + res.newAwaken, [
          { title: res.unlocked ? ('アビリティ解放：' + res.unlocked.name) : '覚醒強化', body: res.unlocked ? res.unlocked.desc : '全基礎パラメータが上昇しました！', cls: 'txt-gold' }
        ], true);
        SL.Renderer.startAwakenAnim(def, res.newAwaken, res.unlocked);
      }
    });
    awRow.appendChild(awBtn);
    awBox.appendChild(awRow);
    sc.list.appendChild(awBox);

    var gBox = D.el('div', 'px-box');
    gBox.appendChild(D.el('div', 'box-ttl', '戦闘ランダム成長 累計上昇値'));
    gBox.appendChild(D.el('div', 'txt-mini num-tab',
      'HP+' + hs.grow.HP + '  ATK+' + hs.grow.ATK + '  DEF+' + hs.grow.DEF +
      '  INT+' + hs.grow.INT + '  RES+' + hs.grow.RES + '  SPD+' + hs.grow.SPD));
    sc.list.appendChild(gBox);

    var TOME_LABELS = { tome_rarity:'レア', tome_element:'属性', tome_race:'種族', tome_job:'職' };
    def.skills.forEach(function (s, si) {
      var sBox = D.el('div', 'px-box');
      var topR = D.el('div', 'row-between');
      topR.appendChild(D.el('span', 'txt-bright num-tab', '技' + (si + 1) + ' ' + s.name + '（Rank ' + hs.skillRanks[si] + '/99）'));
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

      if (s.train) sBox.appendChild(D.el('div', unlocked ? 'train-on' : 'train-off', '追加効果：' + s.train.text));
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
