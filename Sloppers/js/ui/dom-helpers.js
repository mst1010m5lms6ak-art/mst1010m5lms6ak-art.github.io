window.Sloppers.define("ui/dom-helpers", function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  // 武器・防具・アクセの自前幾何学SVGアイコン（16×16統一グリッド）
  const SLOT_PATHS = Object.freeze({
    weapon: "M13 2L14 3L8.8 8.2L10.5 9.9L9.1 11.3L7.4 9.6L3.4 13.6L2.4 12.6L6.4 8.6L4.7 6.9L6.1 5.5L7.8 7.2L13 2Z",
    armor:  "M8 1.5L13.5 4V8.2C13.5 11.3 11 13.7 8 14.8C5 13.7 2.5 11.3 2.5 8.2V4L8 1.5ZM8 3.6L4.5 5.2V8.1C4.5 10.2 6.1 12 8 12.8C9.9 12 11.5 10.2 11.5 8.1V5.2L8 3.6Z",
    acc:    "M8 1.5L11 4.5L8 7.5L5 4.5L8 1.5ZM8 6.4A4.2 4.2 0 1 1 8 14.8A4.2 4.2 0 1 1 8 6.4ZM8 8.2A2.4 2.4 0 1 0 8 13A2.4 2.4 0 1 0 8 8.2Z"
  });

  let activeEscHandler = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clear(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function svgIcon(pathD, className, viewBox) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", viewBox || "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    if (className) svg.setAttribute("class", className);
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", pathD);
    p.setAttribute("fill", "currentColor");
    svg.appendChild(p);
    return svg;
  }

  function slotIcon(slot, className) {
    return svgIcon(SLOT_PATHS[slot] || SLOT_PATHS.weapon, className || "slot-crest");
  }

  function onSafeTap(buttonEl, handler) {
    let startX = 0;
    let startY = 0;
    let dragged = false;
    let activePointer = null;

    buttonEl.addEventListener("pointerdown", function (ev) {
      activePointer = ev.pointerId;
      startX = ev.clientX;
      startY = ev.clientY;
      dragged = false;
    }, { passive: true });

    buttonEl.addEventListener("pointermove", function (ev) {
      if (activePointer !== ev.pointerId) return;
      if (Math.abs(ev.clientX - startX) > 10 || Math.abs(ev.clientY - startY) > 10) {
        dragged = true;
      }
    }, { passive: true });

    buttonEl.addEventListener("pointercancel", function () {
      activePointer = null;
      dragged = true;
    });
    buttonEl.addEventListener("pointerup", function () { activePointer = null; });
    buttonEl.addEventListener("click", function (ev) {
      if (dragged && ev.detail !== 0) {
        dragged = false;
        return;
      }
      handler(ev);
    });
  }

  function selectionPill(selected) {
    const pill = el("span", "sel-pill", "選択中");
    if (!selected) {
      pill.style.visibility = "hidden";
      pill.setAttribute("aria-hidden", "true");
    }
    return pill;
  }

  function btn(text, className, onClick, opts) {
    const o = opts || {};
    const b = el("button", className || "btn", text);
    b.type = "button";
    if (o.disabled) b.disabled = true;
    if (o.ariaLabel) b.setAttribute("aria-label", o.ariaLabel);
    if (typeof onClick === "function") onSafeTap(b, onClick);
    return b;
  }

  // テーパード真鍮見出し帯（箱の入れ子を排除した洗練区切り）
  function taperHead(children) {
    const head = el("div", "taper-head");
    const r1 = el("div", "taper-rule");
    const title = el("div", "taper-title");
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) {
        if (typeof children[i] === "string") title.appendChild(document.createTextNode(children[i]));
        else if (children[i]) title.appendChild(children[i]);
      }
    } else if (typeof children === "string") {
      title.textContent = children;
    } else if (children) {
      title.appendChild(children);
    }
    const r2 = el("div", "taper-rule");
    head.append(r1, title, r2);
    return head;
  }

  // 下半分50%限定シートを開くカスタム選択トリガー
  function pickerTrigger(prefixLabel, valueText, onOpen, opts) {
    const o = opts || {};
    const b = el("button", "picker-trigger" + (o.className ? " " + o.className : ""));
    b.type = "button";
    if (o.ariaLabel) b.setAttribute("aria-label", o.ariaLabel);
    if (prefixLabel) {
      b.appendChild(el("span", "picker-trigger-label", prefixLabel));
    }
    b.appendChild(el("span", "picker-trigger-val", valueText));
    if (o.badgeText) {
      b.appendChild(el("span", o.badgeClass || "badge-upgrade", o.badgeText));
    }
    b.appendChild(el("span", "picker-trigger-chev", "▼"));
    onSafeTap(b, function () {
      if (typeof onOpen === "function") onOpen();
    });
    return b;
  }

  let pickerFocus = null;
  function lockBackground(locked) {
    for (const id of ["bot-body", "bottom-nav"]) {
      document.getElementById(id).inert = locked;
    }
  }

  function closeBottomSheet() {
    const root = document.getElementById("picker-sheet-root");
    if (root) {
      root.hidden = true;
      clear(root);
      lockBackground(false);
      if (pickerFocus && pickerFocus.isConnected) pickerFocus.focus({ preventScroll: true });
      pickerFocus = null;
    }
    if (activeEscHandler) {
      window.removeEventListener("keydown", activeEscHandler);
      activeEscHandler = null;
    }
  }

  // 下半分50%（#bot-zone内 #picker-sheet-root）に厳格収容するカスタム選択シート
  function openBottomSheet(cfg) {
    const root = document.getElementById("picker-sheet-root");
    if (!root) return;
    closeBottomSheet();

    pickerFocus = document.activeElement;
    lockBackground(true);
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", cfg.title || "項目を選択");
    const head = el("div", "picker-sheet-head");
    head.append(
      el("span", "picker-sheet-title", cfg.title || "項目を選択"),
      btn("閉じる", "btn btn-compact", function () {
        closeBottomSheet();
        if (typeof cfg.onClose === "function") cfg.onClose();
      })
    );
    root.appendChild(head);

    // シート内切替タブ（所持キャラ／未所持装備保有など）
    if (Array.isArray(cfg.tabs) && cfg.tabs.length > 0) {
      const tBar = el("div", "picker-sheet-tabs");
      for (let i = 0; i < cfg.tabs.length; i++) {
        const t = cfg.tabs[i];
        tBar.appendChild(btn(t.label, "subtab-btn" + (cfg.activeTab === t.id ? " is-active" : ""), function () {
          if (typeof cfg.onTabChange === "function") cfg.onTabChange(t.id);
        }));
      }
      root.appendChild(tBar);
    }

    const body = el("div", "picker-sheet-body");
    const layout = cfg.layout || "list";
    const container = el("div",
      layout === "grid3" ? "picker-grid-3" : (layout === "grid2" ? "picker-grid-2" : "list-stack")
    );
    const isGrid = layout === "grid2" || layout === "grid3";
    const opts = cfg.options || [];

    if (opts.length === 0) {
      container.appendChild(el("div", "panel-tight row-meta", cfg.emptyText || "該当する項目がありません"));
    } else {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < opts.length; i++) {
        const o = opts[i];
        const isSel = String(o.value) === String(cfg.value);
        const cls = "picker-opt" +
          (isGrid ? " picker-opt-tile" : "") +
          (o.element ? " el-stripe el-" + o.element : "") +
          (isSel ? " is-selected" : "");
        const item = btn("", cls, function () {
          if (o.disabled) return;
          closeBottomSheet();
          if (typeof cfg.onSelect === "function") cfg.onSelect(o.value);
        }, { disabled: Boolean(o.disabled) });

        item.setAttribute("aria-pressed", String(isSel));
        if (isGrid) {
          const topLine = el("div", "row-left");
          topLine.style.justifyContent = "center";
          if (o.rarity) topLine.appendChild(rarTag(o.rarity));
          topLine.appendChild(el("span", "row-title", o.label));
          item.appendChild(topLine);
          if (o.sub) item.appendChild(el("span", "row-meta", o.sub));
          item.appendChild(selectionPill(isSel));
        } else {
          const left = el("div", "row-left");
          if (o.rarity) left.appendChild(rarTag(o.rarity));
          if (o.element && cfg.C) left.appendChild(elChip(cfg.C, o.element));
          if (o.slot) left.appendChild(slotIcon(o.slot));
          left.appendChild(el("span", "row-title", o.label));
          if (o.badgeText) left.appendChild(el("span", o.badgeClass || "badge-upgrade", o.badgeText));

          const right = el("div", "row-left");
          if (o.rightText) right.appendChild(el("span", "row-meta tnum", o.rightText));
          right.appendChild(selectionPill(isSel));
          item.append(left, right);
        }
        frag.appendChild(item);
      }
      container.appendChild(frag);
    }

    body.appendChild(container);
    root.appendChild(body);
    root.hidden = false;
    const current = container.querySelector(".is-selected");
    if (current) current.scrollIntoView({ block: "nearest" });
    head.querySelector("button").focus({ preventScroll: true });

    activeEscHandler = function (ev) {
      if (ev.key === "Escape") closeBottomSheet();
    };
    window.addEventListener("keydown", activeEscHandler);
  }

  function rarTag(rarity) {
    return el("span", "rar-tag rar-tag-" + rarity, rarity);
  }

  function elChip(C, elId) {
    const d = C.ELEMENTS[elId] || C.ELEMENTS.void;
    const chip = el("span", "el-chip el-" + d.id);
    chip.append(el("span", "el-chip-mark", d.mark), document.createTextNode(d.name));
    return chip;
  }

  function kvBox(label, value, valClass) {
    const box = el("div", "kv-box");
    box.append(
      el("span", "kv-label", label),
      el("span", "kv-val tnum" + (valClass ? " " + valClass : ""), value)
    );
    return box;
  }

  function meterBar(ratio, fillClass) {
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    const bar = el("div", "meter-bar");
    const fill = el("div", "meter-fill" + (fillClass ? " " + fillClass : ""));
    fill.style.width = (clamped * 100).toFixed(1) + "%";
    bar.appendChild(fill);
    return bar;
  }

  // 全画面共通：タップ再描画時のスクロール位置自動保持（タブ切替時のみreset=true）
  function preserveScroll(botEl, renderFn, reset) {
    const savedTops = [];
    if (!reset && botEl) {
      const prevScrolls = botEl.querySelectorAll(".scroll-area");
      for (let i = 0; i < prevScrolls.length; i++) {
        savedTops.push(prevScrolls[i].scrollTop);
      }
    }
    renderFn();
    if (!reset && botEl && savedTops.length > 0) {
      const nextScrolls = botEl.querySelectorAll(".scroll-area");
      for (let i = 0; i < nextScrolls.length && i < savedTops.length; i++) {
        nextScrolls[i].scrollTop = savedTops[i];
      }
    }
  }

  return {
    el: el,
    clear: clear,
    svgIcon: svgIcon,
    slotIcon: slotIcon,
    onSafeTap: onSafeTap,
    btn: btn,
    selectionPill: selectionPill,
    taperHead: taperHead,
    pickerTrigger: pickerTrigger,
    openBottomSheet: openBottomSheet,
    closeBottomSheet: closeBottomSheet,
    lockBackground: lockBackground,
    rarTag: rarTag,
    elChip: elChip,
    kvBox: kvBox,
    meterBar: meterBar,
    preserveScroll: preserveScroll
  };
});
