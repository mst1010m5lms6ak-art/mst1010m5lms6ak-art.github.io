window.Sloppers.define("ui/screen-equip", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const nav = get("ui/nav-shell");
  const roster = get("data/roster-index");
  const eqTpl = get("data/equip-templates");
  const coresData = get("data/cores");
  const schema = get("core/save-schema");
  const modal = get("ui/modal-confirm");
  const vlist = get("ui/virtual-list");

  const CORE_MAX_LV = 30;

  // 鍛造を完全廃止し5サブタブ（着脱 / OP厳選 / 精錬 / コア / 売却）へ集約
  const uiState = {
    subtab: "equip", // equip | reforge | refine | core | bulk
    charId: "c_n_01",
    pickerTab: "owned", // owned | unowned
    slot: "weapon",
    selectedUid: null,
    eqPager: { page: 0 },
    corePager: { page: 0 },
    bulkRarities: { N: true, R: true, SR: false, SSR: false, UR: false, LR: false, MR: false },
    bulkSlot: "all"
  };

  let topElRef = null;
  let botElRef = null;

  function selectChar(save, cid) {
    uiState.charId = cid;
    if (save.chars[cid] && save.chars[cid].owned) {
      nav.setSharedCharId(cid);
    }
    const cs = save.chars[cid];
    const eqId = cs && cs.equipIds ? cs.equipIds[uiState.slot] : null;
    if (eqId) {
      uiState.selectedUid = eqId;
    } else {
      const first = save.equips.find(function (e) { return e.charId === cid && e.slot === uiState.slot; });
      uiState.selectedUid = first ? first.uid : null;
    }
    uiState.eqPager.page = 0;
  }

  function findEquip(save, uid) {
    if (!uid) return null;
    for (let i = 0; i < save.equips.length; i++) {
      if (save.equips[i].uid === uid) return save.equips[i];
    }
    return null;
  }

  function findCore(save, uid) {
    if (!uid) return null;
    for (let i = 0; i < save.cores.length; i++) {
      if (save.cores[i].uid === uid) return save.cores[i];
    }
    return null;
  }

  function isEquipEquipped(save, uid) {
    const keys = Object.keys(save.chars);
    for (let i = 0; i < keys.length; i++) {
      const ids = save.chars[keys[i]].equipIds;
      if (ids && (ids.weapon === uid || ids.armor === uid || ids.acc === uid)) return true;
    }
    return false;
  }

  function scoreEquip(eq) {
    if (!eq) return -1;
    const rank = (C.RARITIES[eq.rarity] && C.RARITIES[eq.rarity].rank) || 0;
    const st = eqTpl.computeEquipStats(eq);
    const statSum = (st.hp || 0) * 0.14 + (st.atk || 0) + (st.int || 0) + (st.def || 0) + (st.res || 0) + (st.spd || 0) * 5 + (st.crit || 0) * 6;
    return rank * 10000 + (eq.refine || 0) * 400 + (eq.lv || 1) * 35 + statSum;
  }

  function hasUpgradeForSlot(save, charId, slot) {
    const cs = save.chars[charId];
    if (!cs || !cs.owned) return false;
    const cur = cs.equipIds ? findEquip(save, cs.equipIds[slot]) : null;
    const curScore = scoreEquip(cur);
    for (let i = 0; i < save.equips.length; i++) {
      const e = save.equips[i];
      if (e.charId === charId && e.slot === slot && (!cur || e.uid !== cur.uid)) {
        if (scoreEquip(e) > curScore) return true;
      }
    }
    return false;
  }

  function hasUpgradeForChar(save, charId) {
    return hasUpgradeForSlot(save, charId, "weapon") || hasUpgradeForSlot(save, charId, "armor") || hasUpgradeForSlot(save, charId, "acc");
  }

  function getBulkTargets(save) {
    const targets = [];
    const byRar = Object.create(null);
    let sumGold = 0;
    let sumDust = 0;
    for (let i = 0; i < save.equips.length; i++) {
      const eq = save.equips[i];
      if (eq.locked) continue;
      if (isEquipEquipped(save, eq.uid)) continue;
      if (!uiState.bulkRarities[eq.rarity]) continue;
      if (uiState.bulkSlot !== "all" && eq.slot !== uiState.bulkSlot) continue;
      targets.push(eq);
      byRar[eq.rarity] = (byRar[eq.rarity] || 0) + 1;
      sumGold += C.RARITIES[eq.rarity].sellGold || 100;
      sumDust += C.RARITIES[eq.rarity].sellDust || 2;
    }
    return { targets: targets, byRar: byRar, sumGold: sumGold, sumDust: sumDust };
  }

  function calcOpRatio(op, rarity) {
    const rng = eqTpl.getOpRange(op.stat, rarity);
    const span = Math.max(0.1, rng.max - rng.min);
    return Math.max(0, Math.min(1, (op.val - rng.min) / span));
  }

  function renderSingleEquipCard(save, eq, isEquippedNow) {
    const card = dom.el("div", "compare-card rar-box frame-equip rar-" + eq.rarity);
    const st = eqTpl.computeEquipStats(eq);
    const eqName = eqTpl.getEquipName(eq.charId, eq.slot);

    const hRow = dom.el("div", "row-line");
    const left = dom.el("div", "row-left");
    left.append(dom.slotIcon(eq.slot), dom.rarTag(eq.rarity), dom.el("span", "row-title", eqName));
    const badgeTxt = (isEquippedNow ? "装着中" : "未装着") + (eq.locked ? "・ロック" : "");
    hRow.append(left, dom.el("span", "row-meta tnum " + (isEquippedNow ? "stat-pos" : ""), "Lv" + eq.lv + " +" + eq.refine + " " + badgeTxt));

    const statWrap = dom.el("div", "stat-inline-list");
    const showStats = ["hp", "atk", "int", "def", "res", "spd", "crit", "acc", "eva"];
    for (let i = 0; i < showStats.length; i++) {
      const k = showStats[i];
      const v = st[k] || 0;
      if (v === 0) continue;
      statWrap.appendChild(dom.el("span", "row-meta tnum", C.STAT_LABELS[k] + " +" + mf.fmt(v)));
    }

    const coreInst = findCore(save, eq.coreUid);
    const coreDef = coreInst ? coresData.BY_ID[coreInst.coreId] : null;
    const coreTxt = coreDef
      ? "コア：[" + coreInst.rarity + "] " + coreDef.name + " Lv" + coreInst.lv + "（" + coresData.getCoreEffectiveValue(coreInst) + coreDef.unit + "）"
      : "コア：未装着（着脱無料）";
    const coreLine = dom.el("div", "row-meta stat-teal", coreTxt);

    const opArea = dom.el("div", "op-top-grid");
    if (eq.ops && eq.ops.length > 0) {
      for (let i = 0; i < eq.ops.length; i++) {
        const op = eq.ops[i];
        const ratio = calcOpRatio(op, eq.rarity);
        const item = dom.el("div", "op-top-item");
        item.append(
          dom.el("div", "skill-card-desc tnum", (op.locked ? "[鎖]" : "") + eqTpl.formatOp(op)),
          dom.meterBar(ratio, ratio >= 0.8 ? "meter-fill-good" : (ratio >= 0.45 ? "meter-fill-teal" : ""))
        );
        opArea.appendChild(item);
      }
    } else {
      opArea.appendChild(dom.el("div", "skill-card-desc", "追加OPなし"));
    }

    card.append(hRow, statWrap, coreLine, opArea);
    return card;
  }

  function renderCompareCardTop(save, eq, heading, baseCompare) {
    if (!eq) {
      const empty = dom.el("div", "compare-card panel-tight");
      empty.append(dom.el("div", "kv-label", heading), dom.el("div", "row-meta", "未装備"));
      return empty;
    }
    const card = dom.el("div", "compare-card rar-box frame-equip rar-" + eq.rarity);
    const st = eqTpl.computeEquipStats(eq);
    const baseSt = baseCompare ? eqTpl.computeEquipStats(baseCompare) : null;
    const eqName = eqTpl.getEquipName(eq.charId, eq.slot);

    card.append(
      dom.el("div", "kv-label tnum", heading + " [" + eq.rarity + "] Lv" + eq.lv + " +" + eq.refine),
      dom.el("div", "row-title", eqName)
    );

    const statWrap = dom.el("div", "stat-inline-list");
    const showStats = ["hp", "atk", "int", "def", "res", "spd", "crit"];
    for (let i = 0; i < showStats.length; i++) {
      const k = showStats[i];
      const v = st[k] || 0;
      const bv = baseSt ? (baseSt[k] || 0) : v;
      if (v === 0 && bv === 0) continue;
      const diff = v - bv;
      const diffTxt = baseSt && diff !== 0 ? "(" + mf.fmtSigned(diff) + ")" : "";
      const cls = diff > 0 ? "stat-pos" : (diff < 0 ? "stat-neg" : "");
      statWrap.appendChild(dom.el("span", "skill-card-desc tnum " + cls, C.STAT_LABELS[k] + " " + mf.fmt(v) + diffTxt));
    }
    card.appendChild(statWrap);

    const coreInst = findCore(save, eq.coreUid);
    const coreDef = coreInst ? coresData.BY_ID[coreInst.coreId] : null;
    card.appendChild(dom.el("div", "skill-card-desc stat-teal", "コア：" + (coreDef ? "[" + coreInst.rarity + "]" + coreDef.name : "なし")));

    if (eq.ops && eq.ops.length > 0) {
      const opText = eq.ops.map(function (o) { return (o.locked ? "[鎖]" : "") + eqTpl.formatOp(o); }).join(" / ");
      card.appendChild(dom.el("div", "skill-card-desc tnum", opText));
    }
    return card;
  }

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");

    if (uiState.subtab === "bulk") {
      const bulk = getBulkTargets(save);
      wrap.appendChild(dom.taperHead(["一括売却プレビュー", dom.el("span", "top-sub tnum", mf.fmt(save.equips.length) + "/" + mf.fmt(schema.MAX_EQUIPS))]));

      const capBox = dom.el("div", "settings-meter-box");
      const capHead = dom.el("div", "row-line");
      capHead.append(
        dom.el("span", "kv-label", "装備保管枠の使用状況"),
        dom.el("span", "row-meta tnum", Math.round((save.equips.length / schema.MAX_EQUIPS) * 100) + "%")
      );
      capBox.append(capHead, dom.meterBar(save.equips.length / schema.MAX_EQUIPS, save.equips.length > 1300 ? "meter-fill-warn" : "meter-fill-teal"));

      const kv = dom.el("div", "top-kv-grid");
      kv.append(
        dom.kvBox("売却対象", mf.fmt(bulk.targets.length) + "件", bulk.targets.length > 0 ? "stat-warn" : ""),
        dom.kvBox("獲得クレジット", "+" + mf.fmt(bulk.sumGold), "stat-pos"),
        dom.kvBox("獲得コア結晶粉", "+" + mf.fmt(bulk.sumDust), "stat-accent")
      );

      const parts = [];
      for (let i = 0; i < C.RARITY_LIST.length; i++) {
        const r = C.RARITY_LIST[i];
        if (bulk.byRar[r]) parts.push(r + ":" + bulk.byRar[r] + "件");
      }
      const grow = dom.el("div", "top-grow");
      grow.append(
        dom.el("div", "panel row-meta tnum", parts.length > 0 ? "対象内訳：" + parts.join(" ／ ") : "条件に一致する売却可能品はありません"),
        dom.el("div", "panel-tight row-meta", "保護規約：装着中・ロック済み装備は自動除外。装着コアは自動で外れて保護されます。")
      );

      wrap.append(capBox, kv, grow);
      topElRef.appendChild(wrap);
      return;
    }

    const ch = roster.BY_ID[uiState.charId] || roster.ALL[0];
    const cs = save.chars[ch.id];
    const isOwnedChar = Boolean(cs && cs.owned);

    wrap.appendChild(dom.taperHead([
      dom.rarTag(ch.rarity),
      dom.elChip(C, ch.element),
      ch.name + (isOwnedChar ? "" : "(未所持)") + "・専用" + C.SLOT_LABELS[uiState.slot],
      dom.el("span", "top-sub tnum", mf.fmt(save.equips.length) + "/" + mf.fmt(schema.MAX_EQUIPS))
    ]));

    const curUid = isOwnedChar && cs.equipIds ? cs.equipIds[uiState.slot] : null;
    const curEq = findEquip(save, curUid);
    const rawSel = findEquip(save, uiState.selectedUid);
    const selEq = (rawSel && rawSel.charId === ch.id && rawSel.slot === uiState.slot) ? rawSel : curEq;

    const isComparing = Boolean(curEq && selEq && curEq.uid !== selEq.uid);

    if (isComparing) {
      const comp = dom.el("div", "compare-grid");
      comp.append(
        renderCompareCardTop(save, curEq, "装着中", null),
        renderCompareCardTop(save, selEq, "選択候補", curEq)
      );
      wrap.appendChild(comp);
    } else if (selEq) {
      const comp = dom.el("div", "compare-grid compare-grid-single");
      comp.appendChild(renderSingleEquipCard(save, selEq, Boolean(curEq && curEq.uid === selEq.uid)));
      wrap.appendChild(comp);
    } else {
      const wCnt = save.equips.filter(function (e) { return e.charId === ch.id && e.slot === "weapon"; }).length;
      const aCnt = save.equips.filter(function (e) { return e.charId === ch.id && e.slot === "armor"; }).length;
      const acCnt = save.equips.filter(function (e) { return e.charId === ch.id && e.slot === "acc"; }).length;
      const grow = dom.el("div", "top-grow");
      const emptyBox = dom.el("div", "panel list-stack");
      emptyBox.append(
        dom.el("div", "row-title", eqTpl.getEquipName(ch.id, uiState.slot) + "（未所持）"),
        dom.el("div", "row-meta tnum", ch.name + "の専用装備所持数：武器 " + wCnt + " ／ 防具 " + aCnt + " ／ アクセ " + acCnt),
        dom.el("div", "row-meta", "専用装備は全モード（メイン・イベント・レイド・鍛錬場・WB）の完全均等ドロップで獲得できます。")
      );
      grow.appendChild(emptyBox);
      wrap.appendChild(grow);
    }

    // 対象キャラの3部位装着サマリ（縦長iPhone 14での空洞を解消し3部位全体を一望）
    const slotSum = dom.el("div", "top-kv-grid");
    ["weapon", "armor", "acc"].forEach(function (sl) {
      const uid = isOwnedChar && cs.equipIds ? cs.equipIds[sl] : null;
      const eq = findEquip(save, uid);
      const bagCnt = save.equips.filter(function (e) { return e.charId === ch.id && e.slot === sl; }).length;
      const txt = eq ? ("[" + eq.rarity + "] Lv" + eq.lv + " +" + eq.refine) : ("未装着(" + bagCnt + ")");
      const box = dom.kvBox(C.SLOT_LABELS[sl] + (sl === uiState.slot ? "◀" : ""), txt, eq ? "stat-accent" : "");
      if (sl === uiState.slot) box.style.borderLeftColor = "var(--orn-brass-hi)";
      slotSum.appendChild(box);
    });
    wrap.appendChild(slotSum);

    const refineLine = selEq
      ? eqTpl.getRefinePassiveText(selEq)
      : "専用装備は極限精錬+5/+10で固有パッシブが大きく覚醒します";
    wrap.appendChild(dom.el("div", "panel-tight row-meta stat-accent", refineLine));
    topElRef.appendChild(wrap);
  }

  function openEquipCharSheet(save) {
    const eqCounts = Object.create(null);
    for (let i = 0; i < save.equips.length; i++) {
      const cid = save.equips[i].charId;
      eqCounts[cid] = (eqCounts[cid] || 0) + 1;
    }

    function openForTab(tabId) {
      uiState.pickerTab = tabId;
      const ownedList = roster.ALL.filter(function (c) { return save.chars[c.id] && save.chars[c.id].owned; });
      const unownedWithEq = roster.ALL.filter(function (c) {
        return (!save.chars[c.id] || !save.chars[c.id].owned) && (eqCounts[c.id] || 0) > 0;
      });
      const list = tabId === "owned" ? ownedList : unownedWithEq;

      dom.openBottomSheet({
        title: "装備対象キャラを選択",
        tabs: [
          { id: "owned", label: "所持キャラ(" + ownedList.length + ")" },
          { id: "unowned", label: "未所持・装備有(" + unownedWithEq.length + ")" }
        ],
        activeTab: tabId,
        onTabChange: function (nextTab) {
          audio.playSe("tab");
          openForTab(nextTab);
        },
        layout: "list",
        C: C,
        value: uiState.charId,
        emptyText: "未所持キャラ用の専用装備はまだ保管されていません",
        options: list.map(function (c) {
          const cnt = eqCounts[c.id] || 0;
          const up = tabId === "owned" && hasUpgradeForChar(save, c.id);
          return {
            value: c.id,
            label: c.name,
            rarity: c.rarity,
            element: c.element,
            badgeText: up ? "↑更新可" : "",
            badgeClass: "badge-upgrade",
            rightText: "装備 " + cnt + "件"
          };
        }),
        onSelect: function (val) {
          audio.playSe("confirm");
          selectChar(save, val);
          renderAll(true);
        }
      });
    }

    openForTab(uiState.pickerTab);
  }

  function renderBot(save) {
    dom.clear(botElRef);

    // 固定1段目：1行5列サブタブ（鍛造完全廃止）
    const tabBar = dom.el("div", "subtab-bar");
    const tabs = [
      { id: "equip",   label: "着脱" },
      { id: "reforge", label: "OP厳選" },
      { id: "refine",  label: "精錬" },
      { id: "core",    label: "コア" },
      { id: "bulk",    label: "売却" }
    ];
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      tabBar.appendChild(dom.btn(t.label, "subtab-btn" + (uiState.subtab === t.id ? " is-active" : ""), function () {
        audio.playSe("tab");
        uiState.subtab = t.id;
        renderAll(true);
      }));
    }
    botElRef.appendChild(tabBar);

    const cs = save.chars[uiState.charId];
    const isOwnedChar = Boolean(cs && cs.owned);

    // 固定2段目：下半分50%限定カスタムキャラシートトリガー＋◀▶＋部位3ボタン（更新可バッジ付き）
    if (uiState.subtab !== "bulk") {
      const eqCounts = Object.create(null);
      for (let i = 0; i < save.equips.length; i++) {
        const cid = save.equips[i].charId;
        eqCounts[cid] = (eqCounts[cid] || 0) + 1;
      }
      const cyclePool = roster.ALL.filter(function (c) {
        return (save.chars[c.id] && save.chars[c.id].owned) || (eqCounts[c.id] || 0) > 0;
      });
      const curIdx = Math.max(0, cyclePool.findIndex(function (c) { return c.id === uiState.charId; }));
      const curCh = roster.BY_ID[uiState.charId] || roster.ALL[0];
      const charUp = hasUpgradeForChar(save, curCh.id);

      const bar = dom.el("div", "control-bar");
      const prevB = dom.btn("◀", "btn btn-compact", function () {
        audio.playSe("tap");
        const nextIdx = (curIdx - 1 + cyclePool.length) % cyclePool.length;
        selectChar(save, cyclePool[nextIdx].id);
        renderAll(true);
      }, { ariaLabel: "前のキャラ" });

      const cBtn = dom.pickerTrigger("", "[" + curCh.rarity + "] " + curCh.name + (isOwnedChar ? "" : "(未)") + "（" + (eqCounts[curCh.id] || 0) + "）", function () {
        audio.playSe("tap");
        uiState.pickerTab = isOwnedChar ? "owned" : "unowned";
        openEquipCharSheet(save);
      }, {
        ariaLabel: "装備対象キャラ選択",
        badgeText: charUp ? "↑更新" : "",
        badgeClass: "badge-upgrade"
      });
      cBtn.style.flex = "1 1 115px";

      const nextB = dom.btn("▶", "btn btn-compact", function () {
        audio.playSe("tap");
        const nextIdx = (curIdx + 1) % cyclePool.length;
        selectChar(save, cyclePool[nextIdx].id);
        renderAll(true);
      }, { ariaLabel: "次のキャラ" });

      bar.append(prevB, cBtn, nextB);

      const slots = [
        { id: "weapon", label: "武器" },
        { id: "armor",  label: "防具" },
        { id: "acc",    label: "アクセ" }
      ];
      for (let i = 0; i < slots.length; i++) {
        const sl = slots[i];
        const up = hasUpgradeForSlot(save, uiState.charId, sl.id);
        bar.appendChild(dom.btn(sl.label + (up ? "↑" : ""), "chip-btn" + (uiState.slot === sl.id ? " is-active" : ""), function () {
          audio.playSe("tap");
          uiState.slot = sl.id;
          const eqId = isOwnedChar && cs.equipIds ? cs.equipIds[sl.id] : null;
          if (eqId) {
            uiState.selectedUid = eqId;
          } else {
            const first = save.equips.find(function (e) { return e.charId === uiState.charId && e.slot === sl.id; });
            uiState.selectedUid = first ? first.uid : null;
          }
          uiState.eqPager.page = 0;
          renderAll(true);
        }));
      }
      botElRef.appendChild(bar);
    }

    const scroll = dom.el("div", "scroll-area");
    const stack = dom.el("div", "list-stack");
    scroll.appendChild(stack);

    const rawSel = findEquip(save, uiState.selectedUid);
    const activeEq = (rawSel && rawSel.charId === uiState.charId && rawSel.slot === uiState.slot)
      ? rawSel
      : (isOwnedChar && cs.equipIds ? findEquip(save, cs.equipIds[uiState.slot]) : null);

    if (uiState.subtab === "equip") {
      if (activeEq) {
        const isEq = isOwnedChar && cs.equipIds[uiState.slot] === activeEq.uid;
        const lvCost = Math.round(350 * activeEq.lv * (C.RARITIES[activeEq.rarity].equipMult || 1));
        const canLv = activeEq.lv < 50 && save.currencies.gold >= lvCost;
        const ctrl = dom.el("div", "panel row-line");
        ctrl.append(
          isOwnedChar
            ? dom.btn(isEq ? "外す" : "装備する", "btn btn-compact btn-primary btn-fixed-lock", function () {
                cs.equipIds[uiState.slot] = isEq ? null : activeEq.uid;
                storage.scheduleSave();
                audio.playSe("confirm");
                renderAll(false);
              })
            : dom.el("span", "badge-owned", "未所持キャラ(加入後装着可)"),
          dom.btn(activeEq.lv >= 50 ? "Lv最大" : "Lv+1(" + mf.fmt(lvCost) + ")", "btn btn-compact btn-good", function () {
            if (!canLv) { audio.playSe("error"); return; }
            save.currencies.gold -= lvCost;
            activeEq.lv++;
            storage.scheduleSave();
            audio.playSe("upgrade");
            renderAll(false);
          }, { disabled: !canLv }),
          dom.btn(activeEq.locked ? "ロック済" : "ロック", "btn btn-compact btn-fixed-lock " + (activeEq.locked ? "btn-primary" : ""), function () {
            activeEq.locked = !activeEq.locked;
            storage.scheduleSave();
            audio.playSe("tap");
            renderAll(false);
          })
        );
        stack.appendChild(ctrl);
      }

      const eqList = save.equips.filter(function (e) { return e.charId === uiState.charId && e.slot === uiState.slot; });
      eqList.sort(function (a, b) {
        const aEq = isOwnedChar && cs.equipIds[uiState.slot] === a.uid ? 1 : 0;
        const bEq = isOwnedChar && cs.equipIds[uiState.slot] === b.uid ? 1 : 0;
        return (bEq - aEq) || (C.RARITIES[b.rarity].rank - C.RARITIES[a.rarity].rank) || (b.lv - a.lv);
      });

      const listWrap = dom.el("div", "list-stack");
      vlist.renderChunkedList(listWrap, eqList, function (eq) {
        const isEq = isOwnedChar && cs.equipIds[uiState.slot] === eq.uid;
        const isSel = Boolean(activeEq && activeEq.uid === eq.uid);
        const row = dom.btn("", "item-row rar-box frame-equip rar-" + eq.rarity + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.selectedUid = eq.uid;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        const eqName = eqTpl.getEquipName(eq.charId, eq.slot);
        const coreInst = findCore(save, eq.coreUid);
        const coreDef = coreInst ? coresData.BY_ID[coreInst.coreId] : null;
        left.append(
          dom.slotIcon(eq.slot),
          dom.rarTag(eq.rarity),
          dom.el("span", "row-title", eqName + " Lv" + eq.lv + " +" + eq.refine + (isEq ? " [装着中]" : "") + (eq.locked ? " [鎖]" : ""))
        );
        if (isSel) left.appendChild(dom.el("span", "sel-pill", "選択中"));
        l1.append(left, dom.el("span", "row-meta tnum", (coreDef ? "コア有・" : "") + eq.ops.length + "OP"));
        row.append(l1, dom.el("div", "row-meta tnum", eq.ops.map(eqTpl.formatOp).join(" ／ ")));
        return row;
      }, {
        get page() { return uiState.eqPager.page; },
        set page(v) { uiState.eqPager.page = v; },
        onPageChange: function () { renderAll(true); }
      }, 30);
      stack.appendChild(listWrap);

    } else if (uiState.subtab === "reforge") {
      if (!activeEq) {
        stack.appendChild(dom.el("div", "panel row-meta", "厳選する専用装備を先にドロップ獲得・選択してください"));
      } else {
        const lockedCount = activeEq.ops.filter(function (o) { return o.locked; }).length;
        const oreCost = 4 + (C.RARITIES[activeEq.rarity].rank || 0) * 2;
        const shardCost = lockedCount * 5;
        const haveShards = cs ? (cs.shards || 0) : 0;
        const canRoll = activeEq.ops.length > 0 && save.currencies.reforgeOre >= oreCost && haveShards >= shardCost;

        const info = dom.el("div", "panel list-stack");
        info.append(
          dom.el("div", "row-title", "OP数値厳選（内容はドロップ固有・数値のみ再抽選）"),
          dom.el("div", "row-meta tnum", "再鍛造鉱 " + oreCost + "（所持 " + mf.fmt(save.currencies.reforgeOre) + "） ／ 欠片ロック " + shardCost + "（所持 " + mf.fmt(haveShards) + "）")
        );

        for (let i = 0; i < activeEq.ops.length; i++) {
          const op = activeEq.ops[i];
          const rngInfo = eqTpl.getOpRange(op.stat, activeEq.rarity);
          const ratio = calcOpRatio(op, activeEq.rarity);
          const opBox = dom.el("div", "panel-tight list-stack");
          const r = dom.el("div", "row-line");
          r.append(
            dom.el("span", "row-meta tnum", eqTpl.formatOp(op) + "（" + rngInfo.min + "〜" + rngInfo.max + (rngInfo.isPct ? "%" : "") + "）"),
            dom.btn(op.locked ? "ロック中" : "欠片ロック", "btn btn-compact btn-fixed-lock " + (op.locked ? "btn-primary" : ""), function () {
              if (!op.locked && lockedCount >= 3) {
                audio.playSe("error");
                bus.emit("toast", "OPロックは最大3枠までです");
                return;
              }
              op.locked = !op.locked;
              storage.scheduleSave();
              audio.playSe("tap");
              renderAll(false);
            })
          );
          opBox.append(r, dom.meterBar(ratio, ratio >= 0.8 ? "meter-fill-good" : (ratio >= 0.45 ? "meter-fill-teal" : "")));
          info.appendChild(opBox);
        }

        const act = dom.el("div", "row-line");
        act.append(
          dom.btn("OP数値を再鍛造", "btn btn-primary", function () {
            if (!canRoll) { audio.playSe("error"); return; }
            save.currencies.reforgeOre -= oreCost;
            if (shardCost > 0 && cs) cs.shards -= shardCost;
            for (let i = 0; i < activeEq.ops.length; i++) {
              if (!activeEq.ops[i].locked) {
                activeEq.ops[i].val = eqTpl.rollOpValue(activeEq.ops[i].stat, activeEq.rarity);
              }
            }
            storage.scheduleSave();
            audio.playSe("upgrade");
            bus.emit("toast", "OP数値を再鍛造しました");
            renderAll(false);
          }, { disabled: !canRoll }),
          dom.btn("鉱石入手(闘技場)", "btn btn-compact", function () {
            bus.emit("navigate", { screen: "sortie", params: { mode: "arena" } });
          })
        );
        info.appendChild(act);
        stack.appendChild(info);
      }

    } else if (uiState.subtab === "refine") {
      if (!activeEq) {
        stack.appendChild(dom.el("div", "panel row-meta", "精錬する専用装備を選択してください"));
      } else {
        const nextRef = activeEq.refine + 1;
        const stoneCost = Math.round(nextRef * 3);
        const goldCost = Math.round(nextRef * 3000);
        const canRef = activeEq.refine < 10 && save.currencies.refineStone >= stoneCost && save.currencies.gold >= goldCost;
        const box = dom.el("div", "panel list-stack");
        box.append(
          dom.el("div", "row-title tnum", "極限精錬 +" + activeEq.refine + " / +10"),
          dom.meterBar(activeEq.refine / 10, "meter-fill-good"),
          dom.el("div", "row-meta", eqTpl.getRefinePassiveText(activeEq)),
          dom.el("div", "row-meta tnum", activeEq.refine >= 10
            ? "極限精錬完了済み"
            : "必要：極限精錬石 " + stoneCost + "（所持 " + mf.fmt(save.currencies.refineStone) + "） ／ クレジット " + mf.fmt(goldCost))
        );
        const r = dom.el("div", "row-line");
        r.append(
          dom.btn("極限精錬を実行", "btn btn-primary", function () {
            if (!canRef) { audio.playSe("error"); return; }
            save.currencies.refineStone -= stoneCost;
            save.currencies.gold -= goldCost;
            activeEq.refine++;
            storage.saveNow();
            audio.playSe("drop_high");
            bus.emit("toast", "極限精錬 +" + activeEq.refine + " 到達");
            renderAll(false);
          }, { disabled: !canRef }),
          dom.btn("精錬石入手(WB)", "btn btn-compact", function () {
            bus.emit("navigate", { screen: "sortie", params: { mode: "wb" } });
          })
        );
        box.appendChild(r);
        stack.appendChild(box);
      }

    } else if (uiState.subtab === "core") {
      if (!activeEq) {
        stack.appendChild(dom.el("div", "panel row-meta", "コアを装着する専用装備を選択してください"));
      } else {
        const curCore = findCore(save, activeEq.coreUid);
        const headBox = dom.el("div", "panel row-line");
        headBox.append(
          dom.el("span", "row-meta", "現在コア：" + (curCore ? "[" + curCore.rarity + "] " + coresData.BY_ID[curCore.coreId].name + " Lv" + curCore.lv + "/" + CORE_MAX_LV : "なし")),
          dom.btn("外す(無料)", "btn btn-compact btn-fixed-lock", function () {
            activeEq.coreUid = null;
            storage.scheduleSave();
            audio.playSe("tap");
            renderAll(false);
          }, { disabled: !curCore })
        );
        stack.appendChild(headBox);

        const usedCoreMap = Object.create(null);
        for (let i = 0; i < save.equips.length; i++) {
          if (save.equips[i].coreUid) usedCoreMap[save.equips[i].coreUid] = save.equips[i].uid;
        }

        const cWrap = dom.el("div", "list-stack");
        const sortedCores = save.cores.slice().sort(function (a, b) {
          const aHere = usedCoreMap[a.uid] === activeEq.uid ? 1 : 0;
          const bHere = usedCoreMap[b.uid] === activeEq.uid ? 1 : 0;
          return (bHere - aHere) || (C.RARITIES[b.rarity].rank - C.RARITIES[a.rarity].rank) || (b.lv - a.lv);
        });
        vlist.renderChunkedList(cWrap, sortedCores, function (ci) {
          const def = coresData.BY_ID[ci.coreId];
          const mountedOn = usedCoreMap[ci.uid];
          const isHere = mountedOn === activeEq.uid;
          const upDust = ci.lv * 12;
          const canUp = ci.lv < CORE_MAX_LV && save.currencies.coreDust >= upDust;
          const row = dom.el("div", "item-row rar-box frame-equip rar-" + ci.rarity + (isHere ? " is-selected" : ""));
          const l1 = dom.el("div", "row-line");
          l1.append(
            dom.el("span", "row-title", "[" + ci.rarity + "] " + (def ? def.name : ci.coreId) + " Lv" + ci.lv + "/" + CORE_MAX_LV + (isHere ? " [装着中]" : (mountedOn ? " [他装備中]" : ""))),
            dom.el("span", "row-meta tnum", "結晶粉:" + mf.fmt(save.currencies.coreDust))
          );
          const l2 = dom.el("div", "row-meta", coresData.formatCoreEffect(ci));
          const l3 = dom.el("div", "row-line");
          l3.append(
            dom.btn(isHere ? "解除" : "装着(無料)", "btn btn-compact btn-primary btn-fixed-lock", function () {
              if (isHere) {
                activeEq.coreUid = null;
              } else {
                if (mountedOn) {
                  const prevEq = findEquip(save, mountedOn);
                  if (prevEq) prevEq.coreUid = null;
                }
                activeEq.coreUid = ci.uid;
              }
              storage.scheduleSave();
              audio.playSe("confirm");
              renderAll(false);
            }),
            dom.btn(ci.lv >= CORE_MAX_LV ? "Lv最大" : "強化(粉" + upDust + ")", "btn btn-compact btn-good", function () {
              if (!canUp) { audio.playSe("error"); return; }
              save.currencies.coreDust -= upDust;
              ci.lv++;
              storage.scheduleSave();
              audio.playSe("upgrade");
              renderAll(false);
            }, { disabled: !canUp }),
            dom.btn("分解", "btn btn-compact btn-danger", function () {
              if (mountedOn) {
                audio.playSe("error");
                bus.emit("toast", "装着中のコアは分解できません");
                return;
              }
              const idx = save.cores.indexOf(ci);
              if (idx !== -1) {
                save.cores.splice(idx, 1);
                const gain = (C.RARITIES[ci.rarity].sellDust || 4) * 2;
                save.currencies.coreDust += gain;
                storage.scheduleSave();
                audio.playSe("tap");
                bus.emit("toast", "コア結晶粉 +" + gain);
                renderAll(false);
              }
            })
          );
          row.append(l1, l2, l3);
          return row;
        }, {
          get page() { return uiState.corePager.page; },
          set page(v) { uiState.corePager.page = v; },
          onPageChange: function () { renderAll(true); }
        }, 30);
        stack.appendChild(cWrap);
      }

    } else if (uiState.subtab === "bulk") {
      const bulk = getBulkTargets(save);
      const p1 = dom.el("div", "panel list-stack");
      p1.appendChild(dom.el("div", "row-title", "対象レアリティ（装備中・ロック品は自動除外）"));
      const rGrid = dom.el("div", "chip-grid");
      C.RARITY_LIST.forEach(function (r) {
        rGrid.appendChild(dom.btn(r, "chip-btn" + (uiState.bulkRarities[r] ? " is-active" : ""), function () {
          audio.playSe("tap");
          uiState.bulkRarities[r] = !uiState.bulkRarities[r];
          renderAll(false);
        }));
      });
      p1.appendChild(rGrid);

      p1.appendChild(dom.el("div", "row-title", "対象部位"));
      const sGrid = dom.el("div", "chip-grid");
      [{ id: "all", l: "全部位" }, { id: "weapon", l: "武器" }, { id: "armor", l: "防具" }, { id: "acc", l: "アクセ" }].forEach(function (sl) {
        sGrid.appendChild(dom.btn(sl.l, "chip-btn" + (uiState.bulkSlot === sl.id ? " is-active" : ""), function () {
          audio.playSe("tap");
          uiState.bulkSlot = sl.id;
          renderAll(false);
        }));
      });
      p1.appendChild(sGrid);
      stack.appendChild(p1);

      botElRef.appendChild(scroll);

      const sticky = dom.el("div", "sticky-action-bar sticky-action-bar-1");
      sticky.appendChild(dom.btn("条件に合う装備を一括売却（" + mf.fmt(bulk.targets.length) + "件）", "btn btn-danger", function () {
        if (bulk.targets.length === 0) return;
        modal.open({
          title: "装備の一括売却確認",
          body: bulk.targets.length + "件の専用装備を分解・売却します。\nクレジット +" + mf.fmt(bulk.sumGold) + "\nコア結晶粉 +" + mf.fmt(bulk.sumDust) + "\n（装着中コアは自動で外れて保護されます）",
          okLabel: "売却を実行",
          danger: true,
          onConfirm: function () {
            const delSet = Object.create(null);
            bulk.targets.forEach(function (t) { delSet[t.uid] = true; });
            save.equips = save.equips.filter(function (eq) { return !delSet[eq.uid]; });
            save.currencies.gold += bulk.sumGold;
            save.currencies.coreDust += bulk.sumDust;
            if (uiState.selectedUid && delSet[uiState.selectedUid]) uiState.selectedUid = null;
            storage.saveNow();
            bus.emit("toast", bulk.targets.length + "件を一括売却しました");
            renderAll(false);
          }
        });
      }, { disabled: bulk.targets.length === 0 }));
      botElRef.appendChild(sticky);
      return;
    }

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
      const save = storage.getState();
      const shared = nav.getSharedCharId();
      if (shared && roster.BY_ID[shared] && ((save.chars[shared] && save.chars[shared].owned) || save.equips.some(function (e) { return e.charId === shared; }))) {
        selectChar(save, shared);
      } else {
        selectChar(save, "c_n_01");
      }
      renderAll(true);
    },
    unmount: function () {
      topElRef = null;
      botElRef = null;
    }
  };
});
