(function (SL) {
  'use strict';

  var D = SL.DOM;
  var F = SL.Fmt;

  var ui = {
    sub: 'party',        // 'party' | 'equip' | 'grow'
    topFocus: 'party',   // 'party' | 'hero' | 'equip'
    partyTopPage: 0,     // 0: Synergies, 1: Member Power, 2: Balance
    heroDetailPage: 0,   // 0: Abilities, 1: Skills, 2: Equips, 3: Lore
    equipTopMode: 0,     // 0: Hero Equip Compare, 1: Equip Standalone 8-Stats
    selectedHeroId: 'H01',
    partyMode: '4',      // '4' | '8'
    swapSlotIdx: -1,
    favOnly: false,
    filterOpen: false,
    slotFilter: '全て',
    rarFilter: '全',
    selectedEquipUid: null,
    bulkMode: false,
    bulkSet: {},
    cutsceneActive: false,
    heroStripScrollLeft: 0,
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

  function getActivePartyInfo() {
    var st = SL.State.get();
    var is8 = (ui.partyMode === '8');
    var list = is8 ? st.presets8 : st.presets4;
    var cur = is8 ? st.activePreset8 : st.activePreset4;
    return {
      is8: is8,
      presets: list,
      curIdx: cur,
      party: list[cur],
      label: (is8 ? 'WB ' : '編成 ') + (cur + 1) + '/' + list.length
    };
  }

  function syncTop(compareDef) {
    ensureHeroSelected();
    if (ui.sub === 'party' && ui.topFocus === 'party') {
      var pi = getActivePartyInfo();
      SL.UITop.renderPartyDetail(pi.party, { page: ui.partyTopPage, presetLabel: pi.label });
      return;
    }
    if (ui.sub === 'equip' && ui.equipTopMode === 1 && compareDef) {
      SL.UITop.renderEquipCard(compareDef, '', '');
      return;
    }
    SL.UITop.renderHeroDetail(ui.selectedHeroId, {
      page: ui.heroDetailPage,
      compareDef: compareDef || null
    });
  }

  function renderChara(root) {
    D.clear(root);
    ensureHeroSelected();

    // Row 1: Full-Width Uniform 3-Tab Deck (NO variable-width right button -> ZERO tab drift!)
    var subSeg = D.el('div', 'seg-bar seg-3');
    [['party','編成'],['equip','装備'],['grow','育成']].forEach(function (t) {
      var b = D.el('button', 'seg-btn' + (ui.sub === t[0] ? ' is-active' : ''), t[1]);
      b.addEventListener('click', function () {
        SL.Audio.playSe('tab');
        ui.sub = t[0];
        ui.bulkMode = false;
        ui.swapSlotIdx = -1;
        ui.cutsceneActive = false;
        if (ui.sub === 'party') { ui.topFocus = 'party'; ui.partyTopPage = 0; }
        else if (ui.sub === 'equip') { ui.topFocus = 'hero'; ui.heroDetailPage = 2; ui.equipTopMode = 0; }
        else { ui.topFocus = 'hero'; ui.heroDetailPage = 1; }
        renderChara(root);
      });
      subSeg.appendChild(b);
    });
    root.appendChild(subSeg);
    SL.Input.enhanceSlidingBar(subSeg, 'chara_sub');

    if (ui.sub === 'party') renderPartySub(root);
    else if (ui.sub === 'equip') renderEquipSub(root);
    else renderGrowSub(root);
  }

  // =========================================================================
  // SUB 1: PARTY FORMATION (Fixed 74px Slot Dock + True Multi-Slide Carousel + Top Party Detail!)
  // =========================================================================
  function renderPartySub(root) {
    var st = SL.State.get();
    var pi = getActivePartyInfo();
    var is8 = pi.is8;
    var party = pi.party;
    var maxSlots = is8 ? 8 : 4;
    syncTop(null);

    // Row 2: Fixed-height Action Strip (Identical height & alignment across Party/Equip/Grow!)
    var pBar = D.el('div', 'sub-strip');
    var mBtns = D.el('div', 'row-gap');
    var b4 = D.el('button', 'chip-btn' + (!is8 ? ' is-active' : ''), '通常');
    var b8 = D.el('button', 'chip-btn' + (is8 ? ' is-active' : ''), 'WB');
    b4.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.partyMode = '4'; ui.swapSlotIdx = -1; ui.topFocus = 'party'; renderChara(root); });
    b8.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.partyMode = '8'; ui.swapSlotIdx = -1; ui.topFocus = 'party'; renderChara(root); });
    mBtns.appendChild(b4); mBtns.appendChild(b8);
    pBar.appendChild(mBtns);

    var preBadge = D.el('button', 'chip-btn' + (ui.topFocus === 'party' ? ' is-active' : ''), pi.label);
    preBadge.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      if (ui.topFocus === 'party') ui.partyTopPage = (ui.partyTopPage + 1) % 3;
      else { ui.topFocus = 'party'; ui.partyTopPage = 0; }
      syncTop(null);
      renderChara(root);
    });
    pBar.appendChild(preBadge);

    var favBtn = D.el('button', 'chip-btn' + (ui.favOnly ? ' is-active' : ''), '★推し');
    favBtn.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.favOnly = !ui.favOnly; renderChara(root); });
    pBar.appendChild(favBtn);
    root.appendChild(pBar);

    // True Multi-Slide Carousel for Presets (Adjacent preset slides visibly glide in!)
    // Strict 74px height for BOTH 4-hero and 8-hero WB -> ZERO vertical shift!
    var viewport = D.el('div', 'carousel-viewport');
    var track = D.el('div', 'carousel-track');

    pi.presets.forEach(function (slideParty, pIdx) {
      var slide = D.el('div', 'carousel-slide');
      var dock = D.el('div', 'party-slot-dock');
      var slotRow = D.el('div', is8 ? 'party-8-row' : 'party-4-row');

      for (var si = 0; si < maxSlots; si++) {
        (function (idx) {
          var hid = slideParty[idx] || null;
          var def = hid ? SL.Units.HERO_BY_ID[hid] : null;
          var isCurSlide = (pIdx === pi.curIdx);
          var cardAttrs = isCurSlide ? {
            'data-drag-slot': idx,
            'data-drag-filled': def ? '1' : '0',
            'data-drag-label': def ? def.name : ''
          } : null;
          var card = D.el('button', 'slot-card' +
            (isCurSlide && ui.swapSlotIdx === idx ? ' is-swap' : '') +
            (isCurSlide && hid && hid === ui.selectedHeroId && ui.topFocus === 'hero' ? ' is-selected' : ''),
            null, cardAttrs);

          if (def) {
            if (!is8) {
              var topLine = D.el('div', 'row-gap');
              topLine.appendChild(SL.UITop.rarityBadge(def.rarity));
              topLine.appendChild(D.icon(SL.DataCore.ELEMENT_META[def.element].ico, 0, 'ico-sm'));
              card.appendChild(topLine);
              card.appendChild(D.el('div', 'slot-name', (st.heroes[hid].fav ? '★' : '') + def.name));
              card.appendChild(D.el('div', 'slot-sub', def.job));
            } else {
              var wbLine = D.el('div', 'row-gap');
              wbLine.appendChild(D.icon(SL.DataCore.ELEMENT_META[def.element].ico, 0, 'ico-sm'));
              wbLine.appendChild(D.el('span', 'slot-name', def.name));
              card.appendChild(wbLine);
            }
          } else {
            card.appendChild(D.el('div', 'txt-muted', '空き' + (idx + 1)));
          }

          if (isCurSlide) {
            card.addEventListener('click', function () {
              if (viewport.dataset.swiping) return;
              SL.Audio.playSe('tap');
              if (ui.topFocus === 'party') {
                ui.partyTopPage = (ui.partyTopPage + 1) % 3;
              } else {
                ui.topFocus = 'party';
                ui.partyTopPage = 0;
              }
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
                  SL.Audio.playSe('equip');
                  SL.State.scheduleSave();
                }
                ui.swapSlotIdx = -1;
              }
              renderChara(root);
            });
          }
          slotRow.appendChild(card);
        })(si);
      }
      dock.appendChild(slotRow);
      if (pIdx === pi.curIdx) {
        SL.Input.bindMagneticSwap(dock, viewport, {
          onSwap: function (fIdx, tIdx) {
            if (party[fIdx] && party[tIdx]) {
              var tmp = party[fIdx];
              party[fIdx] = party[tIdx];
              party[tIdx] = tmp;
              ui.swapSlotIdx = -1;
              SL.State.scheduleSave();
              SL.App.toast('配置を入れ替えました');
              renderChara(root);
            }
          }
        });
      }
      slide.appendChild(dock);
      track.appendChild(slide);
    });

    viewport.appendChild(track);
    root.appendChild(viewport);

    var dots = D.el('div', 'swipe-dots');
    for (var di = 0; di < pi.presets.length; di++) {
      (function (idx) {
        var dt = D.el('span', 'swipe-dot' + (idx === pi.curIdx ? ' is-active' : ''));
        dt.addEventListener('click', function () {
          if (idx === pi.curIdx) return;
          SL.Audio.playSe('swipe');
          if (is8) st.activePreset8 = idx; else st.activePreset4 = idx;
          ui.swapSlotIdx = -1;
          ui.topFocus = 'party';
          SL.State.scheduleSave();
          renderChara(root);
        });
        dots.appendChild(dt);
      })(di);
    }
    root.appendChild(dots);

    SL.Input.bindCarouselPager(viewport, track, {
      count: pi.presets.length,
      index: pi.curIdx,
      onChange: function (ni) {
        if (is8) st.activePreset8 = ni; else st.activePreset4 = ni;
        ui.swapSlotIdx = -1;
        ui.topFocus = 'party';
        SL.State.scheduleSave();
        renderChara(root);
      }
    });

    // Owned Hero List (Fixed-width centered Rarity & Element + Same-Row Tap Detail Cycle!)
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
      var row = D.el('div', 'list-row' + (h.id === ui.selectedHeroId && ui.topFocus === 'hero' ? ' is-selected' : ''));

      var l = D.el('button', 'row-main');
      l.appendChild(SL.UITop.rarityBadge(h.rarity, true));
      l.appendChild(SL.UITop.elemTag(h.element, true));
      l.appendChild(D.el('span', 'txt-bright', (hs.fav ? '★' : '') + h.name));
      l.appendChild(D.el('span', 'txt-sub', '☆' + hs.awaken));
      SL.Input.bindRadialMenu(l, function () {
        return [
          { label: '技を見る', cls: 'is-gold', onSelect: function () {
            SL.Audio.playSe('tap'); ui.topFocus = 'hero'; ui.selectedHeroId = h.id; ui.heroDetailPage = 1;
            Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
            row.classList.add('is-selected'); syncTop(null);
          }},
          { label: '装備へ', cls: 'is-primary', onSelect: function () {
            SL.Audio.playSe('tab'); ui.selectedHeroId = h.id; ui.sub = 'equip'; ui.topFocus = 'hero'; ui.heroDetailPage = 2; ui.equipTopMode = 0; renderChara(root);
          }},
          { label: '育成へ', onSelect: function () {
            SL.Audio.playSe('tab'); ui.selectedHeroId = h.id; ui.sub = 'grow'; ui.topFocus = 'hero'; ui.heroDetailPage = 1; renderChara(root);
          }},
          { label: hs.fav ? '推し解除' : '★推し', onSelect: function () {
            SL.Audio.playSe('tap'); hs.fav = !hs.fav; SL.State.scheduleSave(); renderChara(root);
          }}
        ];
      }, function () {
        SL.Audio.playSe('tap');
        if (ui.topFocus === 'hero' && ui.selectedHeroId === h.id) {
          ui.heroDetailPage = (ui.heroDetailPage + 1) % 4;
        } else {
          ui.topFocus = 'hero';
          ui.selectedHeroId = h.id;
          ui.heroDetailPage = 0;
        }
        Array.prototype.forEach.call(sc.list.children, function (c) { c.classList.remove('is-selected'); });
        row.classList.add('is-selected');
        syncTop(null);
      });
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
        ui.topFocus = 'party';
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

  // Shared Horizontal Scrollable Character Strip for Equip & Grow (Replaces old single "切替" cycle button!)
  function buildHeroHorizontalStrip(root, onHeroPicked) {
    var owned = SL.State.getSortedOwnedHeroes();
    var st = SL.State.get();
    var strip = D.el('div', 'hero-hscroll');
    owned.forEach(function (h) {
      var isAct = h.id === ui.selectedHeroId;
      var chip = D.el('button', 'hero-chip' + (isAct ? ' is-active' : ''));
      var em = SL.DataCore.ELEMENT_META[h.element];
      if (em) chip.appendChild(D.icon(em.ico, 0, 'ico-sm'));
      chip.appendChild(D.el('span', '', (st.heroes[h.id] && st.heroes[h.id].fav ? '★' : '') + h.name));
      chip.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.heroStripScrollLeft = strip.scrollLeft;
        ui.cutsceneActive = false;
        if (ui.selectedHeroId === h.id) {
          ui.heroDetailPage = (ui.heroDetailPage + 1) % 4;
          ui.equipTopMode = 0;
          syncTop(null);
        } else {
          ui.selectedHeroId = h.id;
          ui.equipTopMode = 0;
          if (onHeroPicked) onHeroPicked(h.id);
          renderChara(root);
        }
      });
      strip.appendChild(chip);
    });
    strip.addEventListener('scroll', function () { ui.heroStripScrollLeft = strip.scrollLeft; }, { passive: true });
    requestAnimationFrame(function () { strip.scrollLeft = ui.heroStripScrollLeft; });
    return strip;
  }

  // =========================================================================
  // SUB 2: EQUIPMENT (Horizontal Hero Strip + Capacity Gauge + Collapsible Filter Drawer!)
  // =========================================================================
  function renderEquipSub(root) {
    var st = SL.State.get();
    var hs = st.heroes[ui.selectedHeroId];
    var selInst = ui.selectedEquipUid ? SL.State.getEquipByUid(ui.selectedEquipUid) : null;
    var selDef = selInst ? SL.World.EQUIP_DEF_BY_ID[selInst.defId] : null;
    syncTop(selDef);

    // Row 2: Horizontal Scrollable Owned Character Strip (NO 切替 button!)
    root.appendChild(buildHeroHorizontalStrip(root));

    // Row 3: Capacity Gauge + Filter Drawer Toggle + Bulk Sell
    var head = D.el('div', 'sub-strip');

    var capWrap = D.el('div', 'col-stack flex-1');
    var capPct = Math.min(100, Math.round((st.equips.length / SL.State.MAX_EQUIPS) * 100));
    var capTop = D.el('div', 'row-between');
    capTop.appendChild(D.el('span', 'txt-sub num-tab', F.full(st.equips.length) + '/' + F.full(SL.State.MAX_EQUIPS)));
    capTop.appendChild(D.el('span', capPct >= 90 ? 'txt-bad num-tab' : 'txt-muted num-tab', capPct + '%'));
    capWrap.appendChild(capTop);
    var capBar = D.el('div', 'mini-bar is-thin');
    var capFill = D.el('div', 'mini-fill fill-cap' + (capPct >= 90 ? ' is-warn' : ''));
    capFill.style.width = capPct + '%';
    capBar.appendChild(capFill);
    capWrap.appendChild(capBar);
    head.appendChild(capWrap);

    var activeFltCount = (ui.slotFilter !== '全て' ? 1 : 0) + (ui.rarFilter !== '全' ? 1 : 0);
    var isFiltered = activeFltCount > 0;
    var fltWrap = null;
    if (!ui.bulkMode) {
      var fltBtn = D.el('button', 'chip-btn' + (ui.filterOpen || isFiltered ? ' is-active' : ''));
      fltBtn.appendChild(D.icon(8, 5, 'ico-sm'));
      fltBtn.appendChild(D.txt('絞込'));
      if (isFiltered) fltBtn.appendChild(D.el('span', 'flt-badge', String(activeFltCount)));
      fltBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.filterOpen = !ui.filterOpen;
        fltBtn.classList.toggle('is-active', ui.filterOpen || isFiltered);
        if (fltWrap) fltWrap.classList.toggle('is-open', ui.filterOpen);
      });
      head.appendChild(fltBtn);
    }

    var bulkBtn = D.el('button', 'px-btn is-sm' + (ui.bulkMode ? ' is-warn' : ''));
    bulkBtn.appendChild(D.icon(9, 5, 'ico-sm'));
    bulkBtn.appendChild(D.txt(ui.bulkMode ? '終了' : '一括売'));
    bulkBtn.addEventListener('click', function () {
      SL.Audio.playSe('tap');
      ui.bulkMode = !ui.bulkMode;
      ui.filterOpen = false;
      ui.bulkSet = {};
      renderChara(root);
    });
    head.appendChild(bulkBtn);
    root.appendChild(head);

    // Filtered items list
    var items = SL.State.getSortedEquips().filter(function (inst) {
      var d = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      if (!d) return false;
      if (ui.slotFilter !== '全て' && d.slot !== ui.slotFilter) return false;
      if (!ui.bulkMode && ui.rarFilter !== '全' && d.rarity !== ui.rarFilter) return false;
      return true;
    });

    // Optional Collapsible Filter Drawer (Slot + Rarity + LR/MR Auto-Protect!) or Bulk Quick Bar
    if (ui.bulkMode) {
      var qRow = D.el('div', 'sub-tabs is-scroll-x');
      [['N','N以下'],['R','R以下'],['SR','SR以下'],['SSR','SSR以下'],['UR','UR以下']].forEach(function (opt) {
        var qb = D.el('button', 'chip-btn', opt[1]);
        qb.addEventListener('click', function () {
          SL.Audio.playSe('tap');
          var thresh = SL.DataCore.RARITY_IDX[opt[0]];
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
      root.appendChild(qRow);
    } else {
      // Smooth Animated Accordion Filter Drawer (GPU grid-template-rows expand/collapse!)
      fltWrap = D.el('div', 'filter-drawer-wrap' + (ui.filterOpen ? ' is-open' : ''));
      var drawer = D.el('div', 'filter-drawer');
      var sBar = D.el('div', 'seg-bar seg-5');
      ['全て', '武器', '主防具', '副防具', '装飾品'].forEach(function (sl) {
        var b = D.el('button', 'seg-btn' + (ui.slotFilter === sl ? ' is-active' : ''), sl);
        b.addEventListener('click', function () { SL.Audio.playSe('tab'); ui.slotFilter = sl; renderChara(root); });
        sBar.appendChild(b);
      });
      drawer.appendChild(sBar);
      SL.Input.enhanceSlidingBar(sBar, 'equip_slot');

      var rRow = D.el('div', 'sub-tabs is-scroll-x');
      ['全', 'MR', 'LR', 'UR', 'SSR', 'SR', 'R', 'N'].forEach(function (rv) {
        var rb = D.el('button', 'chip-btn' + (ui.rarFilter === rv ? ' is-active' : ''), rv);
        rb.addEventListener('click', function () { SL.Audio.playSe('tap'); ui.rarFilter = rv; renderChara(root); });
        rRow.appendChild(rb);
      });
      drawer.appendChild(rRow);

      var apRow = D.el('div', 'row-between');
      apRow.appendChild(D.toggle('LR/MR自動保護', !!st.autoProtectHigh, function (next) {
        st.autoProtectHigh = next;
        SL.State.scheduleSave();
        SL.App.toast(next ? 'LR/MR自動保護をONにしました' : 'LR/MR自動保護をOFFにしました');
        renderChara(root);
      }, false));
      var rstF = D.el('button', 'chip-btn', 'リセット');
      rstF.addEventListener('click', function () {
        SL.Audio.playSe('cancel');
        ui.slotFilter = '全て';
        ui.rarFilter = '全';
        renderChara(root);
      });
      apRow.appendChild(rstF);
      drawer.appendChild(apRow);
      fltWrap.appendChild(drawer);
      root.appendChild(fltWrap);
    }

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
      l.appendChild(SL.UITop.rarityBadge(def.rarity, true));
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
        sc.list.appendChild(row);
      } else {
        // Contextual Left/Right Swipe-to-Action Wrapper (Right: Lock/Unlock, Left: Equip/Unequip) + Thumb Radial Menu!
        var swWrap = D.el('div', 'swipe-row-wrap');
        var actBg = D.el('div', 'swipe-row-bg');
        actBg.appendChild(D.el('span', 'swipe-act-l', inst.locked ? '保護解除' : '保護'));
        actBg.appendChild(D.el('span', 'swipe-act-r', isEqHere ? '外す' : '装備する'));
        swWrap.appendChild(actBg);
        row.classList.add('swipe-row-front');
        swWrap.appendChild(row);

        SL.Input.bindSwipeRow(swWrap, row, {
          onSwipeRight: function () {
            var nowLocked = !inst.locked;
            SL.State.toggleLockEquip(inst.uid);
            SL.Audio.playSe(nowLocked ? 'toggle_on' : 'toggle_off');
            SL.App.toast(nowLocked ? (def.name + ' を保護しました') : (def.name + ' の保護を解除しました'));
            renderChara(root);
          },
          onSwipeLeft: function () {
            if (isEqHere) {
              SL.State.unequipSlot(ui.selectedHeroId, def.slot);
              SL.Audio.playSe('cancel');
              SL.App.toast(def.name + ' を外しました');
            } else {
              SL.State.equipItem(ui.selectedHeroId, inst.uid);
              SL.Audio.playSe('equip');
              SL.App.toast(def.name + ' を装備しました');
            }
            ui.selectedEquipUid = inst.uid;
            renderChara(root);
          }
        });

        SL.Input.bindRadialMenu(row, function () {
          return [
            { label: isEqHere ? '外す' : '装備する', cls: 'is-primary', onSelect: function () {
              if (isEqHere) { SL.State.unequipSlot(ui.selectedHeroId, def.slot); SL.Audio.playSe('cancel'); }
              else { SL.State.equipItem(ui.selectedHeroId, inst.uid); SL.Audio.playSe('equip'); }
              ui.selectedEquipUid = inst.uid; renderChara(root);
            }},
            { label: inst.locked ? '保護解除' : '保護', cls: 'is-gold', onSelect: function () {
              SL.State.toggleLockEquip(inst.uid);
              SL.Audio.playSe(!inst.locked ? 'toggle_off' : 'toggle_on');
              renderChara(root);
            }},
            { label: '装備能力', onSelect: function () {
              SL.Audio.playSe('tap'); ui.selectedEquipUid = inst.uid; ui.equipTopMode = 1; selInst = inst; selDef = def; syncTop(def); updateEquipFooter();
            }}
          ];
        }, function () {
          SL.Audio.playSe('tap');
          if (ui.selectedEquipUid === inst.uid) {
            ui.equipTopMode = (ui.equipTopMode + 1) % 2;
          } else {
            ui.selectedEquipUid = inst.uid;
            ui.equipTopMode = 0;
          }
          selInst = inst;
          selDef = def;
          Array.prototype.forEach.call(sc.list.querySelectorAll('.list-row'), function (c) { c.classList.remove('is-selected'); });
          row.classList.add('is-selected');
          syncTop(def);
          updateEquipFooter();
        });
        sc.list.appendChild(swWrap);
      }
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
        var sumWrap = D.el('div', 'row-gap');
        sumWrap.appendChild(D.el('span', 'txt-bright num-tab', selUids.length + '件'));
        sumWrap.appendChild(D.curSpan(4, '+' + F.compact(sumG), 'txt-gold'));
        sumWrap.appendChild(D.curSpan(5, '+' + F.compact(sumM), 'txt-accent'));
        foot.appendChild(sumWrap);
        var doSell = D.el('button', 'px-btn is-warn', '一括売却', { disabled: selUids.length === 0 });
        doSell.addEventListener('click', function () {
          var res = SL.State.bulkSellEquips(selUids);
          ui.bulkSet = {};
          ui.selectedEquipUid = null;
          SL.Audio.playSe('sell');
          SL.App.toast(res.sold + '件売却：+' + F.full(res.gold) + ' / 装備メダル +' + F.full(res.medals));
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
        SL.Audio.playSe('equip');
        SL.State.equipItem(ui.selectedHeroId, curInst.uid);
        renderChara(root);
      });
      foot.appendChild(eqBtn);
    }
    updateEquipFooter();
    root.appendChild(foot);
  }

  // =========================================================================
  // SUB 3: GROWTH (Horizontal Hero Strip + Repurposed Pull-Down Awakening Lever + Tome Mastery!)
  // =========================================================================
  function renderGrowSub(root) {
    var st = SL.State.get();
    var hs = st.heroes[ui.selectedHeroId];
    var def = SL.Units.HERO_BY_ID[ui.selectedHeroId];
    if (!ui.cutsceneActive) syncTop(null);

    // Row 2: Horizontal Scrollable Owned Character Strip (NO 切替 button!)
    root.appendChild(buildHeroHorizontalStrip(root));

    // Row 3: Compact Resource Strip (Shards + Awaken Crystal + 4 Tomes)
    var head = D.el('div', 'sub-strip');
    var curInfo = D.el('div', 'row-gap');
    curInfo.appendChild(D.el('span', 'txt-bright num-tab', def.name));
    curInfo.appendChild(D.el('span', 'txt-sub num-tab', '欠片 ' + F.full(hs.shards)));
    curInfo.appendChild(D.curSpan(12, F.full(st.currencies.awakenCrystal), 'txt-gold'));
    head.appendChild(curInfo);
    head.appendChild(D.el('span', 'txt-gold', '★'.repeat(hs.awaken)));
    root.appendChild(head);

    var tomeStrip = D.el('div', 'tome-strip');
    tomeStrip.appendChild(D.el('span', 'px-tag', 'レア書 ' + F.compact(st.currencies.tome_rarity)));
    tomeStrip.appendChild(D.el('span', 'px-tag', '属性書 ' + F.compact(st.currencies.tome_element)));
    tomeStrip.appendChild(D.el('span', 'px-tag', '種族書 ' + F.compact(st.currencies.tome_race)));
    tomeStrip.appendChild(D.el('span', 'px-tag', '職書 ' + F.compact(st.currencies.tome_job)));
    root.appendChild(tomeStrip);

    var sc = makeScrollList('chara_grow');

    if (ui.cutsceneActive) {
      var skipBar = D.el('div', 'px-box row-between');
      skipBar.appendChild(D.el('span', 'txt-gold', '解放中'));
      var skipB = D.el('button', 'px-btn is-sm is-gold', '閉じる');
      skipB.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        if (!SL.Renderer.skipCutsceneAnim()) {
          ui.cutsceneActive = false;
          renderChara(root);
        }
      });
      skipBar.appendChild(skipB);
      sc.list.appendChild(skipBar);
    }

    // Awakening Panel with Repurposed Tactile Pull-Down Breakthrough Lever!
    var awBox = D.el('div', 'px-box');
    var awCost = SL.State.getAwakenCost(ui.selectedHeroId);
    var awHead = D.el('div', 'row-between');
    awHead.appendChild(D.el('span', 'txt-bright', '覚醒 ' + '★'.repeat(hs.awaken) + (hs.awaken < 5 ? ' → ☆' + (hs.awaken + 1) : '（最大）')));
    var awNote = hs.awaken === 2 ? '次でアビリティ2解放' : hs.awaken === 4 ? '次でアビリティ3解放' : hs.awaken >= 5 ? '全アビリティ解放済' : '基礎能力を底上げ';
    awHead.appendChild(D.el('span', 'txt-accent', awNote));
    awBox.appendChild(awHead);

    if (awCost) {
      var canAw = st.currencies.awakenCrystal >= awCost;
      var gate = D.el('div', 'pull-gate-zone' + (canAw ? '' : ' is-disabled'));
      var gHead = D.el('div', 'pull-gate-head');
      var gKnob = D.el('div', 'pull-gate-knob');
      var gLbl = D.el('span', '', canAw ? ('▼ 下へ引いて覚醒 ☆' + (hs.awaken + 1) + ' 突破') : ('覚醒結晶不足（必要 ' + awCost + '）'));
      gKnob.appendChild(D.icon(12, 3, 'ico-sm'));
      gKnob.appendChild(gLbl);
      gHead.appendChild(gKnob);
      gHead.appendChild(D.curSpan(12, String(awCost), canAw ? 'txt-gold' : 'txt-muted'));
      gate.appendChild(gHead);
      var gBar = D.el('div', 'pull-gate-bar');
      var gFill = D.el('div', 'pull-gate-fill');
      gBar.appendChild(gFill);
      gate.appendChild(gBar);
      awBox.appendChild(gate);

      SL.Input.bindPullAction(gate, {
        threshold: 48,
        fillEl: gFill,
        knobEl: gKnob,
        labelEl: gLbl,
        idleText: canAw ? ('▼ 下へ引いて覚醒 ☆' + (hs.awaken + 1) + ' 突破') : ('覚醒結晶不足（必要 ' + awCost + '）'),
        pullingText: '限界突破チャージ中… ',
        armedText: '★ 離して覚醒を解放！',
        canPull: function () { return canAw; },
        onTrigger: function () {
          var res = SL.State.doAwaken(ui.selectedHeroId);
          if (res.ok) {
            ui.cutsceneActive = true;
            SL.App.toast(def.name + ' が 覚醒☆' + res.newAwaken + ' に到達！');
            renderChara(root);
            SL.UITop.renderInfoCard('覚醒到達：' + def.name, '☆' + res.newAwaken, [
              { title: res.unlocked ? ('新アビリティ解放：' + res.unlocked.name) : '覚醒強化', body: res.unlocked ? res.unlocked.desc : '全基礎パラメータが大きく上昇しました！', cls: 'txt-gold', accent: 'gold' }
            ], true);
            SL.Renderer.startAwakenAnim(def, res.newAwaken, res.unlocked);
          }
        }
      });
    } else {
      awBox.appendChild(D.el('div', 'txt-gold', '★ 最大覚醒 ☆5 到達済'));
    }
    sc.list.appendChild(awBox);

    var TOME_LABELS = { tome_rarity:'レア', tome_element:'属性', tome_race:'種族', tome_job:'職' };
    def.skills.forEach(function (s, si) {
      var sBox = D.el('div', 'px-box');
      var topR = D.el('div', 'row-between');
      var ttlBtn = D.el('button', 'row-main');
      ttlBtn.appendChild(D.el('span', 'px-tag is-ready', '技' + (si + 1)));
      ttlBtn.appendChild(D.el('span', 'txt-bright num-tab', s.name + '  Rk' + hs.skillRanks[si]));
      ttlBtn.addEventListener('click', function () {
        SL.Audio.playSe('tap');
        ui.cutsceneActive = false;
        ui.heroDetailPage = (ui.heroDetailPage === 1) ? 0 : 1;
        syncTop(null);
      });
      topR.appendChild(ttlBtn);

      var unlocked = !!hs.trained[si];
      var cost = SL.State.getTrainSkillCost(si);
      var canPay = !unlocked && Object.keys(cost).every(function (k) { return (st.currencies[k] || 0) >= cost[k]; });
      var tBtn = D.el('button', 'px-btn is-sm' + (unlocked ? ' is-accent' : ' is-primary'), unlocked ? '習得済' : '書で習得', { disabled: unlocked || !canPay });
      tBtn.addEventListener('click', function () {
        var r = SL.State.doTrainSkill(ui.selectedHeroId, si);
        if (r.ok) {
          ui.cutsceneActive = true;
          SL.App.toast('技' + (si + 1) + ' に固有追加効果を習得！');
          renderChara(root);
          SL.UITop.renderInfoCard('鍛錬習得：' + def.name, '技' + (si + 1), [
            { title: s.name + ' — 新規追加効果', body: s.train ? s.train.text : '', cls: 'train-on', accent: 'accent' }
          ], true);
          SL.Renderer.startTrainAnim(def, si, s);
        }
      });
      topR.appendChild(tBtn);
      sBox.appendChild(topR);

      if (s.train) sBox.appendChild(D.el('div', unlocked ? 'train-on' : 'train-off', (unlocked ? '★' : '') + s.train.text));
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
