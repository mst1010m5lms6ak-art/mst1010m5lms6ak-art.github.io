window.Sloppers.define("ui/app", function (get) {
  "use strict";

  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const bootLoader = get("core/boot-loader");
  const roster = get("data/roster-index");
  const coresData = get("data/cores");
  const nav = get("ui/nav-shell");

  // iOS Safari / PWA standalone のビューポート超過を防ぐ実高同期
  function syncViewportHeight() {
    const vv = window.visualViewport;
    const h = vv && vv.height ? vv.height : window.innerHeight;
    if (h > 200) {
      document.documentElement.style.setProperty("--app-h", h + "px");
      document.documentElement.style.setProperty("--app-top", (vv ? vv.offsetTop : 0) + "px");
    }
  }

  // iPhone ホーム画面用の180×180高精細PNGアイコンをコード生成（外部画像不使用）
  function generateAppleTouchIcon() {
    try {
      const link = document.getElementById("apple-touch-icon-link");
      if (!link) return;
      const cv = document.createElement("canvas");
      cv.width = 180;
      cv.height = 180;
      const c = cv.getContext("2d");
      if (!c) return;
      c.fillStyle = "#06080C";
      c.fillRect(0, 0, 180, 180);

      function poly(pts, fill, stroke, lw) {
        c.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) c.moveTo(pts[i][0], pts[i][1]);
          else c.lineTo(pts[i][0], pts[i][1]);
        }
        c.closePath();
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); }
      }
      poly([[44,18],[136,18],[162,44],[162,136],[136,162],[44,162],[18,136],[18,44]], "#10141D", "#D4A44C", 5);
      poly([[50,28],[130,28],[152,50],[152,130],[130,152],[50,152],[28,130],[28,50]], null, "#42D6B8", 2);
      poly([[90,42],[134,90],[90,138],[46,90]], "#182030", "#F2D28B", 4);
      poly([[90,62],[114,90],[90,118],[66,90]], "#D4A44C", null, 0);
      poly([[90,74],[102,90],[90,106],[78,90]], "#080A0E", null, 0);
      link.href = cv.toDataURL("image/png");
    } catch (e) {}
  }

  // iOS Safari での長押しメニュー・コピー誤発動・ダブルタップ/ピンチ拡大を完全抑止（セーブ欄のみ例外）
  function installMobileGestureGuards() {
    function isSelectable(target) {
      return Boolean(target && target.closest && target.closest(".allow-select, textarea.save-textarea"));
    }

    document.addEventListener("contextmenu", function (ev) {
      if (!isSelectable(ev.target)) ev.preventDefault();
    });

    document.addEventListener("selectstart", function (ev) {
      if (!isSelectable(ev.target)) ev.preventDefault();
    });

    // iOS Safari ピンチ拡大イベント抑止
    document.addEventListener("gesturestart", function (ev) { ev.preventDefault(); }, { passive: false });
    document.addEventListener("gesturechange", function (ev) { ev.preventDefault(); }, { passive: false });

    // ダブルタップ拡大抑止（短時間連打のブラウザズームのみ防ぎ、通常クリック/タップは通す）
    let lastTouchEnd = 0;
    document.addEventListener("touchend", function (ev) {
      const now = Date.now();
      if (now - lastTouchEnd <= 280 && !isSelectable(ev.target)) {
        // ボタン等の連打クリックは壊さず、ズーム起因のデフォルト動作のみ抑止
        if (ev.cancelable && (!ev.target || !ev.target.closest("button, input, textarea"))) {
          ev.preventDefault();
        }
      }
      lastTouchEnd = now;
    }, { passive: false });
  }

  function bootstrap() {
    syncViewportHeight();
    window.addEventListener("resize", syncViewportHeight, { passive: true });
    window.addEventListener("orientationchange", function () {
      setTimeout(syncViewportHeight, 120);
    }, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncViewportHeight, { passive: true });
      window.visualViewport.addEventListener("scroll", syncViewportHeight, { passive: true });
    }

    generateAppleTouchIcon();
    installMobileGestureGuards();

    const save = storage.init(roster.VALID_ID_MAP, coresData.VALID_ID_MAP);
    audio.applySettings(save.settings);

    nav.registerScreen("sortie", get("ui/screen-sortie"));
    nav.registerScreen("battle", get("ui/screen-battle"));
    nav.registerScreen("party", get("ui/screen-party"));
    nav.registerScreen("growth", get("ui/screen-growth"));
    nav.registerScreen("equip", get("ui/screen-equip"));
    nav.registerScreen("dex", get("ui/screen-dex"));
    nav.registerScreen("settings", get("ui/screen-settings"));
    nav.init();

    // iOS Safari / PWA 実機での確実な音声解禁＆復帰（touchend/click/keydown 継続監視・マナーモード厳守）
    function ensureAudioUnlocked() {
      if (!audio.isReady()) {
        audio.unlock();
      }
    }
    window.addEventListener("touchend", ensureAudioUnlocked, { passive: true });
    window.addEventListener("click", ensureAudioUnlocked, { passive: true });
    window.addEventListener("keydown", ensureAudioUnlocked, { passive: true });

    // バックグラウンドタブ／アプリ切替時は低発熱・無音化＆復帰時自動再開
    document.addEventListener("visibilitychange", function () {
      const hidden = Boolean(document.hidden);
      audio.setHidden(hidden);
      bus.emit("visibility", hidden);
      if (hidden) storage.saveNow();
      else syncViewportHeight();
    });

    window.addEventListener("pagehide", function () {
      storage.saveNow();
    });

    // 起動即ホーム（短いローディングもどき演出を挟む）
    nav.navigate("sortie");
    const shell = document.querySelector(".app-shell");
    shell.inert = true;
    bootLoader.run(function () {
      shell.inert = false;
      if (!storage.getStatus().integrityOk) {
        bus.emit("toast", "読込失敗。元データを保護し、自動保存を停止しています");
      } else if (storage.getStatus().writeFailed) {
        bus.emit("toast", "保存できません。設定からセーブ文字列を書き出してください");
      }
      audio.playBgm("hub");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }

  return {
    bootstrap: bootstrap
  };
});
