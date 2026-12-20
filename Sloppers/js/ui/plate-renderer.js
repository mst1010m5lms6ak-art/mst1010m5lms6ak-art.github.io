window.Sloppers.define("ui/plate-renderer", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const stFx = get("battle/status-effects");

  // 戦術ユニットプレート（横並び完全整列・状態ピル固定等分グリッドで横はみ出し0.0px保証）
  function createBattlePlate(unit, compact) {
    const isAlly = unit.side === "ally";
    const plate = dom.el("div", "unit-plate rar-box rar-" + unit.rarity + " el-" + unit.element + (compact ? " unit-plate-compact" : ""));
    plate.dataset.uid = unit.uid;
    plate.style.borderLeftColor = (C.ELEMENTS[unit.element] && C.ELEMENTS[unit.element].color) || "var(--border-main)";

    const head = dom.el("div", "plate-head");
    const left = dom.el("div", "row-left");
    left.appendChild(dom.rarTag(unit.rarity));
    const clsDef = C.CLASSES[unit.cls];
    if (clsDef) left.appendChild(dom.svgIcon(clsDef.svgPath, "class-crest"));
    const elDef = C.ELEMENTS[unit.element] || C.ELEMENTS.void;
    const elMark = dom.el("span", "el-chip-mark", elDef.mark);
    elMark.style.fontSize = "10px";
    elMark.style.fontWeight = "900";
    head.append(left, elMark);

    const nameRow = dom.el("div", "plate-name-box" + (!isAlly && !unit.isBoss ? " plate-name-box-enemy" : ""));
    const nameEl = dom.el("div", "plate-name", unit.name);
    const hpTextEl = dom.el("div", "plate-hp-text tnum", unit.isWorldBoss ? "HP ∞" : mf.fmt(unit.hp));
    nameRow.append(nameEl);
    if (!compact && (unit.isBoss || !isAlly)) {
      nameRow.append(hpTextEl);
    }

    const hpTrack = dom.el("div", "gauge-track" + (unit.isBoss ? " gauge-track-lg" : ""));
    const hpLag = dom.el("div", "gauge-lag");
    const hpFill = dom.el("div", "gauge-fill " + (isAlly ? "gauge-hp-ally" : "gauge-hp-enemy"));
    hpTrack.append(hpLag, hpFill);

    const atbTrack = dom.el("div", "gauge-track gauge-track-sm");
    const atbFill = dom.el("div", "gauge-fill gauge-atb");
    atbFill.style.transform = "scaleX(" + Math.min(1, unit.atb / 100).toFixed(3) + ")";
    atbTrack.append(atbFill);

    plate.append(head, nameRow);
    if (isAlly || compact) {
      plate.append(hpTextEl);
    }
    plate.append(hpTrack);

    let breakFill = null;
    let breakTextEl = null;
    if (unit.hasBreak) {
      const brkRow = dom.el("div", "plate-break-row");
      const brkLbl = dom.el("span", "plate-break-lbl", "BRK");
      const brkTrack = dom.el("div", "gauge-track gauge-track-sm");
      breakFill = dom.el("div", "gauge-fill gauge-break");
      breakFill.style.transform = "scaleX(1)";
      brkTrack.appendChild(breakFill);
      breakTextEl = dom.el("span", "plate-break-lbl tnum", mf.fmt(unit.breakGauge));
      brkRow.append(brkLbl, brkTrack, breakTextEl);
      plate.append(brkRow);
    }

    plate.append(atbTrack);

    const maxSlots = unit.isBoss ? 6 : 3;
    const statusRow = dom.el("div", "plate-status-row" + (unit.isBoss ? " plate-status-row-boss" : ""));
    plate.append(statusRow);

    return {
      el: plate,
      hpFill: hpFill,
      hpLag: hpLag,
      hpTextEl: hpTextEl,
      atbFill: atbFill,
      breakFill: breakFill,
      breakTextEl: breakTextEl,
      statusRow: statusRow,
      maxSlots: maxSlots,
      lastBadgeSig: ""
    };
  }

  function updateBattlePlateDynamic(ref, unit) {
    if (!ref || !unit) return;
    ref.el.classList.toggle("is-dead", !unit.alive);
    ref.el.classList.toggle("is-broken", Boolean(unit.isBroken));
    ref.atbFill.style.transform = "scaleX(" + Math.max(0, Math.min(1, unit.atb / 100)).toFixed(3) + ")";

    if (unit.hasBreak && ref.breakFill) {
      const ratio = unit.breakMax > 0 ? Math.max(0, Math.min(1, unit.breakGauge / unit.breakMax)) : 0;
      ref.breakFill.style.transform = "scaleX(" + ratio.toFixed(3) + ")";
      if (ref.breakTextEl) {
        ref.breakTextEl.textContent = unit.isBroken ? "破" : mf.fmt(unit.breakGauge);
      }
    }

    // 固定スロット数（通常3枠・ボス6枠）へ厳密収容し超過は最終枠へ +N 表示 → 横はみ出し絶対0px
    const badges = stFx.getDisplayBadges(unit);
    const cap = ref.maxSlots || 3;
    const showList = [];
    if (badges.length <= cap) {
      for (let i = 0; i < badges.length; i++) showList.push(badges[i]);
    } else {
      for (let i = 0; i < cap - 1; i++) showList.push(badges[i]);
      showList.push({ text: "+" + (badges.length - (cap - 1)), kind: "more" });
    }

    let sig = "";
    for (let i = 0; i < showList.length; i++) sig += showList[i].text + ":" + showList[i].kind + "|";

    if (sig !== ref.lastBadgeSig) {
      ref.lastBadgeSig = sig;
      dom.clear(ref.statusRow);
      for (let i = 0; i < showList.length; i++) {
        const b = showList[i];
        ref.statusRow.appendChild(dom.el("span", "st-badge st-" + b.kind, b.text));
      }
    }
  }

  function createPartyMiniPlate(charDef, charState, stats, compact) {
    const card = dom.el("div", "unit-plate rar-box rar-" + charDef.rarity + " el-" + charDef.element + (compact ? " unit-plate-compact" : ""));
    card.style.borderLeftColor = (C.ELEMENTS[charDef.element] && C.ELEMENTS[charDef.element].color) || "var(--border-main)";

    const head = dom.el("div", "plate-head");
    const left = dom.el("div", "row-left");
    left.appendChild(dom.rarTag(charDef.rarity));
    const clsDef = C.CLASSES[charDef.cls];
    if (clsDef) left.appendChild(dom.svgIcon(clsDef.svgPath, "class-crest"));
    const elDef = C.ELEMENTS[charDef.element] || C.ELEMENTS.void;
    const mark = dom.el("span", "el-chip-mark", elDef.mark);
    mark.style.fontSize = "10px";
    head.append(left, mark);

    const nm = dom.el("div", "plate-name", charDef.name);
    const meta = dom.el("div", "plate-hp-text tnum", "Lv" + (charState ? charState.lv : 1) + " ★" + (charState ? charState.star : 1));
    const pow = dom.el("div", "plate-hp-text tnum stat-accent", stats ? mf.fmt(stats.power) : "0");
    card.append(head, nm, meta, pow);
    return card;
  }

  return {
    createBattlePlate: createBattlePlate,
    updateBattlePlateDynamic: updateBattlePlateDynamic,
    createPartyMiniPlate: createPartyMiniPlate
  };
});
