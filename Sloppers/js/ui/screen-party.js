window.Sloppers.define("ui/screen-party", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const roster = get("data/roster-index");
  const growth = get("data/growth-tables");
  const plates = get("ui/plate-renderer");

  const uiState = {
    isWb: false,
    selectedSlot: 0,
    filterEl: "all",
    filterCls: "all"
  };

  let topElRef = null;
  let botElRef = null;

  function getActiveIds(save) {
    return uiState.isWb
      ? save.parties.wbPresets[save.parties.activeWbIdx].ids
      : save.parties.normalPresets[save.parties.activeNormalIdx].ids;
  }

  // 編成画面での変更を出撃画面へ即時反映（鍛錬場の個別制限編成のみ保護）
  function syncModeMemory(save) {
    const mem = save.parties.modeMemory;
    if (!mem) return;
    const keys = Object.keys(mem);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (uiState.isWb) {
        if (k.indexOf("wb_") === 0) delete mem[k];
      } else {
        if (k === "main" || k === "event" || k === "arena" || k.indexOf("raid_") === 0) delete mem[k];
      }
    }
  }

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");
    const ids = getActiveIds(save);
    const power = growth.computePartyPower(save, ids);
    const syn = roster.evaluateSynergies(ids);

    const title = uiState.isWb
      ? "WB8人 · " + save.parties.wbPresets[save.parties.activeWbIdx].name
      : "通常4人 · " + save.parties.normalPresets[save.parties.activeNormalIdx].name;
    wrap.appendChild(dom.taperHead([title, dom.el("span", "top-sub tnum", "戦力 " + mf.fmt(power))]));

    const grid = dom.el("div", uiState.isWb ? "ally-grid-8" : "ally-grid-4");
    for (let i = 0; i < ids.length; i++) {
      const cid = ids[i];
      const isSlotSel = i === uiState.selectedSlot;
      if (cid && roster.BY_ID[cid]) {
        const ch = roster.BY_ID[cid];
        const st = growth.computeCharStats(save, cid);
        grid.appendChild(plates.createPartyMiniPlate(ch, save.chars[cid], st, uiState.isWb, isSlotSel));
      } else {
        const empty = dom.el("div", "panel-tight row-meta" + (isSlotSel ? " is-selected" : ""), "枠" + (i + 1) + " 空き");
        empty.style.textAlign = "center";
        grid.appendChild(empty);
      }
    }

    const grow = dom.el("div", "top-grow");
    const synBox = dom.el("div", "panel list-stack");
    synBox.style.gap = "2px";
    synBox.appendChild(dom.el("div", "kv-label stat-teal", "発動シナジー（" + syn.active.length + "件） ／ 編集中：枠" + (uiState.selectedSlot + 1)));
    if (syn.active.length === 0) {
      synBox.appendChild(dom.el("div", "row-meta", "同種族2体・同属性2体・クラス連携・特定ペアで自動発動します"));
    } else {
      for (let i = 0; i < Math.min(3, syn.active.length); i++) {
        synBox.appendChild(dom.el("div", "skill-card-desc stat-pos", "✦ " + syn.active[i].name + "（" + syn.active[i].desc + "）"));
      }
      if (syn.active.length > 3) {
        synBox.appendChild(dom.el("div", "kv-label", "ほか +" + (syn.active.length - 3) + "件発動中"));
      }
    }
    grow.appendChild(synBox);

    wrap.append(grid, grow);
    topElRef.appendChild(wrap);
  }

  function renderBot(save) {
    dom.clear(botElRef);

    // 固定1段目：通常4人 / WB8人 切替
    const modeBar = dom.el("div", "subtab-bar");
    modeBar.append(
      dom.btn("通常4人(8枠)", "subtab-btn" + (!uiState.isWb ? " is-active" : ""), function () {
        audio.playSe("tab");
        uiState.isWb = false;
        uiState.selectedSlot = 0;
        renderAll(true);
      }),
      dom.btn("Wボス8人(4枠)", "subtab-btn" + (uiState.isWb ? " is-active" : ""), function () {
        audio.playSe("tab");
        uiState.isWb = true;
        uiState.selectedSlot = 0;
        renderAll(true);
      })
    );
    botElRef.appendChild(modeBar);

    const ids = getActiveIds(save);
    const presets = uiState.isWb ? save.parties.wbPresets : save.parties.normalPresets;
    const activeIdx = uiState.isWb ? save.parties.activeWbIdx : save.parties.activeNormalIdx;

    // 固定2段目：下半分50%限定カスタムシートトリガー群＋おすすめ＋枠外す
    const ctrl = dom.el("div", "control-bar");
    const pBtn = dom.pickerTrigger("", presets[activeIdx].name, function () {
      audio.playSe("tap");
      dom.openBottomSheet({
        title: uiState.isWb ? "WB編成プリセット（4枠）" : "通常編成プリセット（8枠）",
        layout: "grid2",
        value: activeIdx,
        options: presets.map(function (p, i) {
          const pw = growth.computePartyPower(save, p.ids);
          return { value: i, label: p.name, sub: "戦力 " + mf.fmt(pw) };
        }),
        onSelect: function (val) {
          audio.playSe("confirm");
          if (uiState.isWb) save.parties.activeWbIdx = Number(val);
          else save.parties.activeNormalIdx = Number(val);
          syncModeMemory(save);
          storage.scheduleSave();
          renderAll(false);
        }
      });
    }, { ariaLabel: "プリセット選択" });

    const elLabel = uiState.filterEl === "all" ? "全属性" : C.ELEMENTS[uiState.filterEl].name;
    const elBtn = dom.pickerTrigger("", elLabel, function () {
      audio.playSe("tap");
      dom.openBottomSheet({
        title: "属性で絞り込み",
        layout: "grid3",
        value: uiState.filterEl,
        options: [{ value: "all", label: "全属性" }].concat(C.ELEMENT_LIST.map(function (id) {
          return { value: id, label: C.ELEMENTS[id].mark + " " + C.ELEMENTS[id].name, element: id };
        })),
        onSelect: function (val) {
          audio.playSe("confirm");
          uiState.filterEl = val;
          renderAll(true);
        }
      });
    }, { ariaLabel: "属性絞り込み" });

    const clsLabel = uiState.filterCls === "all" ? "全職" : C.CLASSES[uiState.filterCls].short;
    const clsBtn = dom.pickerTrigger("", clsLabel, function () {
      audio.playSe("tap");
      dom.openBottomSheet({
        title: "クラスで絞り込み",
        layout: "grid2",
        value: uiState.filterCls,
        options: [{ value: "all", label: "全クラス" }].concat(C.CLASS_LIST.map(function (id) {
          return { value: id, label: C.CLASSES[id].name };
        })),
        onSelect: function (val) {
          audio.playSe("confirm");
          uiState.filterCls = val;
          renderAll(true);
        }
      });
    }, { ariaLabel: "クラス絞り込み" });

    const recBtn = dom.btn("おすすめ", "btn btn-compact btn-good", function () {
      const owned = roster.ALL.filter(function (c) { return save.chars[c.id] && save.chars[c.id].owned; });
      owned.sort(function (a, b) { return growth.computeCharStats(save, b.id).power - growth.computeCharStats(save, a.id).power; });
      for (let i = 0; i < ids.length; i++) ids[i] = owned[i] ? owned[i].id : null;
      syncModeMemory(save);
      storage.scheduleSave();
      audio.playSe("confirm");
      bus.emit("toast", "戦力上位で自動編成しました");
      renderAll(false);
    });
    const clrBtn = dom.btn("枠外す", "btn btn-compact btn-danger", function () {
      ids[uiState.selectedSlot] = null;
      syncModeMemory(save);
      storage.scheduleSave();
      audio.playSe("tap");
      renderAll(false);
    });
    ctrl.append(pBtn, elBtn, clsBtn, recBtn, clrBtn);
    botElRef.appendChild(ctrl);

    // 固定3段目：配置先スロット1行（4枠 or 8枠）
    const slotBar = dom.el("div", "subtab-bar");
    for (let i = 0; i < ids.length; i++) {
      const ch = ids[i] ? roster.BY_ID[ids[i]] : null;
      const lbl = uiState.isWb ? String(i + 1) : (i + 1) + ":" + (ch ? ch.name : "空");
      slotBar.appendChild(dom.btn(lbl, "subtab-btn" + (uiState.selectedSlot === i ? " is-active" : ""), function () {
        audio.playSe("tap");
        uiState.selectedSlot = i;
        renderAll(false);
      }));
    }
    botElRef.appendChild(slotBar);

    const scroll = dom.el("div", "scroll-area");
    const owned = roster.ALL.filter(function (c) {
      if (!save.chars[c.id] || !save.chars[c.id].owned) return false;
      if (uiState.filterEl !== "all" && c.element !== uiState.filterEl) return false;
      if (uiState.filterCls !== "all" && c.cls !== uiState.filterCls) return false;
      return true;
    });
    owned.sort(function (a, b) { return growth.computeCharStats(save, b.id).power - growth.computeCharStats(save, a.id).power; });

    const grid = dom.el("div", "char-pick-grid");
    for (let i = 0; i < owned.length; i++) {
      const ch = owned[i];
      const cs = save.chars[ch.id];
      const st = growth.computeCharStats(save, ch.id);
      const inSlot = ids.indexOf(ch.id);
      const card = dom.btn("", "char-pick-card rar-box frame-char rar-" + ch.rarity + " el-stripe el-" + ch.element + (inSlot !== -1 ? " is-selected" : ""), function () {
        audio.playSe("tap");
        const prevSlot = ids.indexOf(ch.id);
        if (prevSlot !== -1) {
          const tmp = ids[uiState.selectedSlot];
          ids[uiState.selectedSlot] = ch.id;
          ids[prevSlot] = tmp;
        } else {
          ids[uiState.selectedSlot] = ch.id;
        }
        if (uiState.selectedSlot < ids.length - 1) uiState.selectedSlot++;
        syncModeMemory(save);
        storage.scheduleSave();
        renderAll(false);
      });
      const r1 = dom.el("div", "plate-head");
      r1.append(dom.rarTag(ch.rarity), dom.elChip(C, ch.element));
      const r2 = dom.el("div", "row-title", ch.name);
      const r3 = dom.el("div", "row-meta tnum", C.CLASSES[ch.cls].short + " Lv" + cs.lv + (inSlot !== -1 ? " [枠" + (inSlot + 1) + "]" : ""));
      const r4 = dom.el("div", "row-meta tnum stat-accent", mf.fmt(st.power));
      card.append(r1, r2, r3, r4);
      grid.appendChild(card);
    }
    scroll.appendChild(grid);
    botElRef.appendChild(scroll);
  }

  function renderAll(resetScroll) {
    const save = storage.getState();
    renderTop(save);
    dom.preserveScroll(botElRef, function () {
      renderBot(save);
    }, Boolean(resetScroll));
  }

  return {
    mount: function (topEl, botEl) {
      topElRef = topEl;
      botElRef = botEl;
      renderAll(true);
    },
    unmount: function () {
      topElRef = null;
      botElRef = null;
    }
  };
});
