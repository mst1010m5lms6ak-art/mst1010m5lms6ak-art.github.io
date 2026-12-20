window.Sloppers.define("ui/dom-helpers", function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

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

  function onSafeTap(buttonEl, handler) {
    let startX = 0;
    let startY = 0;
    let dragged = false;

    buttonEl.addEventListener("pointerdown", function (ev) {
      startX = ev.clientX;
      startY = ev.clientY;
      dragged = false;
    }, { passive: true });

    buttonEl.addEventListener("pointermove", function (ev) {
      if (Math.abs(ev.clientX - startX) > 10 || Math.abs(ev.clientY - startY) > 10) {
        dragged = true;
      }
    }, { passive: true });

    buttonEl.addEventListener("click", function (ev) {
      if (dragged) {
        dragged = false;
        return;
      }
      handler(ev);
    });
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

  function selectBox(options, value, onChange, ariaLabel) {
    const sel = el("select", "ui-select");
    if (ariaLabel) sel.setAttribute("aria-label", ariaLabel);
    for (let i = 0; i < options.length; i++) {
      const o = options[i];
      const opt = el("option", "", o.label);
      opt.value = String(o.value);
      if (String(o.value) === String(value)) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", function () {
      if (typeof onChange === "function") onChange(sel.value);
    });
    return sel;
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
    let savedTops = [];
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
    onSafeTap: onSafeTap,
    btn: btn,
    selectBox: selectBox,
    rarTag: rarTag,
    elChip: elChip,
    kvBox: kvBox,
    meterBar: meterBar,
    preserveScroll: preserveScroll
  };
});
