window.Sloppers.define("ui/nav-shell", function (get) {
  "use strict";

  const dom = get("ui/dom-helpers");
  const bus = get("core/event-bus");
  const audio = get("core/audio-engine");

  // 自前インライン幾何学SVGアイコン（16×16統一グリッド・外部素材不使用）
  const NAV_ITEMS = Object.freeze([
    { id: "sortie",   label: "出撃", icon: "M13 2L14 3L8.8 8.2L10.5 9.9L9.1 11.3L7.4 9.6L3.4 13.6L2.4 12.6L6.4 8.6L4.7 6.9L6.1 5.5L7.8 7.2L13 2Z" },
    { id: "party",    label: "編成", icon: "M2 2H7V7H2V2ZM9 2H14V7H9V2ZM2 9H7V14H2V9ZM9 9H14V14H9V9Z" },
    { id: "growth",   label: "成長", icon: "M8 2L13.5 8H10V14H6V8H2.5L8 2Z" },
    { id: "equip",    label: "装備", icon: "M8 1.5L13.5 4V8.2C13.5 11.3 11 13.7 8 14.8C5 13.7 2.5 11.3 2.5 8.2V4L8 1.5ZM8 3.6L4.5 5.2V8.1C4.5 10.2 6.1 12 8 12.8C9.9 12 11.5 10.2 11.5 8.1V5.2L8 3.6Z" },
    { id: "dex",      label: "図鑑", icon: "M2 2.5H7.2C8 2.5 8.6 3 8.8 3.7C9 3 9.6 2.5 10.4 2.5H14V13H10.2C9.3 13 8.6 13.4 8 14C7.4 13.4 6.7 13 5.8 13H2V2.5ZM3.8 4.3V11.2H5.8C6.6 11.2 7.2 11.4 7.8 11.8V4.8C7.5 4.5 7.1 4.3 6.6 4.3H3.8ZM12.2 4.3H10.4C9.9 4.3 9.5 4.5 9.2 4.8V11.8C9.8 11.4 10.4 11.2 11.2 11.2H12.2V4.3Z" },
    { id: "settings", label: "設定", icon: "M6.7 1.5H9.3L9.8 3.4C10.3 3.6 10.8 3.9 11.2 4.2L13 3.6L14.3 5.8L12.8 7.1C12.9 7.4 12.9 7.7 12.9 8C12.9 8.3 12.9 8.6 12.8 8.9L14.3 10.2L13 12.4L11.2 11.8C10.8 12.1 10.3 12.4 9.8 12.6L9.3 14.5H6.7L6.2 12.6C5.7 12.4 5.2 12.1 4.8 11.8L3 12.4L1.7 10.2L3.2 8.9C3.1 8.6 3.1 8.3 3.1 8C3.1 7.7 3.1 7.4 3.2 7.1L1.7 5.8L3 3.6L4.8 4.2C5.2 3.9 5.7 3.6 6.2 3.4L6.7 1.5ZM8 5.6A2.4 2.4 0 1 0 8 10.4A2.4 2.4 0 1 0 8 5.6Z" }
  ]);

  let currentScreenId = "sortie";
  let navLocked = false;
  let sharedCharId = "c_n_01"; // 成長↔装備 間の直前キャラ自動引き継ぎ
  let screens = Object.create(null);
  let navButtons = Object.create(null);

  function registerScreen(id, controller) {
    screens[id] = controller;
  }

  function showToast(msg) {
    const region = document.getElementById("toast-region");
    if (!region) return;
    const item = dom.el("div", "toast-item", msg);
    region.appendChild(item);
    while (region.children.length > 2) {
      region.removeChild(region.firstChild);
    }
    setTimeout(function () {
      if (item.parentNode === region) region.removeChild(item);
    }, 2200);
  }

  function setNavLocked(locked) {
    navLocked = Boolean(locked);
    const keys = Object.keys(navButtons);
    for (let i = 0; i < keys.length; i++) {
      navButtons[keys[i]].disabled = navLocked;
    }
  }

  function renderNavBar() {
    const nav = document.getElementById("bottom-nav");
    if (!nav) return;
    dom.clear(nav);
    navButtons = Object.create(null);

    for (let i = 0; i < NAV_ITEMS.length; i++) {
      const it = NAV_ITEMS[i];
      const b = dom.btn("", "nav-btn" + (currentScreenId === it.id ? " is-active" : ""), function () {
        if (navLocked) return;
        audio.playSe("tab");
        navigate(it.id);
      }, { ariaLabel: it.label });
      b.append(
        dom.svgIcon(it.icon, "nav-icon"),
        dom.el("span", "", it.label)
      );
      b.disabled = navLocked;
      navButtons[it.id] = b;
      nav.appendChild(b);
    }
  }

  function navigate(screenId, params) {
    if (!screens[screenId]) return;
    dom.closeBottomSheet();
    const modalRoot = document.getElementById("modal-root");
    if (modalRoot) {
      modalRoot.hidden = true;
      dom.clear(modalRoot);
    }
    const prev = screens[currentScreenId];
    if (prev && typeof prev.unmount === "function") {
      prev.unmount();
    }
    currentScreenId = screenId;
    const keys = Object.keys(navButtons);
    for (let i = 0; i < keys.length; i++) {
      navButtons[keys[i]].classList.toggle("is-active", keys[i] === screenId);
    }
    const topEl = document.getElementById("top-zone");
    const botEl = document.getElementById("bot-body");
    dom.clear(topEl);
    dom.clear(botEl);

    if (screenId !== "battle") {
      audio.playBgm("hub");
      setNavLocked(false);
    }
    screens[screenId].mount(topEl, botEl, params || {});
  }

  function init() {
    renderNavBar();
    bus.on("toast", showToast);
    bus.on("navigate", function (ev) {
      if (ev && ev.screen) navigate(ev.screen, ev.params);
    });
  }

  return {
    init: init,
    registerScreen: registerScreen,
    navigate: navigate,
    setNavLocked: setNavLocked,
    showToast: showToast,
    getSharedCharId: function () { return sharedCharId; },
    setSharedCharId: function (id) { if (id) sharedCharId = id; },
    getCurrentScreen: function () { return currentScreenId; }
  };
});
