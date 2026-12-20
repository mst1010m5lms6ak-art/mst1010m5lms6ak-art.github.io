window.Sloppers.define("ui/modal-confirm", function (get) {
  "use strict";

  const dom = get("ui/dom-helpers");
  const audio = get("core/audio-engine");

  function open(opts) {
    const root = document.getElementById("modal-root");
    if (!root) return;
    dom.clear(root);

    const prevFocus = document.activeElement;
    const card = dom.el("div", "modal-card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-label", opts.title || "確認");
    dom.lockBackground(true);
    card.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        close();
      }
    });

    const title = dom.el("div", "modal-title", opts.title || "確認");
    const body = dom.el("div", "modal-body", opts.body || "");
    const actions = dom.el("div", "modal-actions");

    function close() {
      root.hidden = true;
      dom.clear(root);
      dom.lockBackground(false);
      if (prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
    }

    const cancelBtn = dom.btn(opts.cancelLabel || "キャンセル", "btn", function () {
      audio.playSe("tap");
      close();
    });
    const okBtn = dom.btn(opts.okLabel || "実行", opts.danger ? "btn btn-danger" : "btn btn-primary", function () {
      audio.playSe("confirm");
      close();
      if (typeof opts.onConfirm === "function") opts.onConfirm();
    });

    if (opts.readOnly) {
      card.classList.add("briefing");
      body.classList.add("scroll-area");
      body.tabIndex = 0;
      actions.append(cancelBtn);
    } else {
      actions.append(cancelBtn, okBtn);
    }
    card.append(title, body, actions);
    root.appendChild(card);
    root.hidden = false;
    cancelBtn.focus({ preventScroll: true });
  }

  return {
    open: open
  };
});
