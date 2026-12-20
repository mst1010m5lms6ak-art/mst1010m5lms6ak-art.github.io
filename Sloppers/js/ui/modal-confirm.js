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

    const title = dom.el("div", "modal-title", opts.title || "確認");
    const body = dom.el("div", "modal-body", opts.body || "");
    const actions = dom.el("div", "modal-actions");

    function close() {
      root.hidden = true;
      dom.clear(root);
      if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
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

    actions.append(cancelBtn, okBtn);
    card.append(title, body, actions);
    root.appendChild(card);
    root.hidden = false;
    cancelBtn.focus();
  }

  return {
    open: open
  };
});
