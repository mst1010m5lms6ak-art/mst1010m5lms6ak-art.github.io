window.Sloppers.define("ui/app", function (get) {
  "use strict";

  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const bootLoader = get("core/boot-loader");
  const roster = get("data/roster-index");
  const coresData = get("data/cores");
  const nav = get("ui/nav-shell");

  function bootstrap() {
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

    // 初回ユーザー操作でWeb Audioを安全に解禁
    function onFirstGesture() {
      audio.unlock();
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    }
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });

    // バックグラウンドタブ時は低発熱・無音化
    document.addEventListener("visibilitychange", function () {
      const hidden = Boolean(document.hidden);
      audio.setHidden(hidden);
      bus.emit("visibility", hidden);
      if (hidden) storage.saveNow();
    });

    window.addEventListener("pagehide", function () {
      storage.saveNow();
    });

    // 起動即ホーム（短いローディングもどき演出を挟む）
    nav.navigate("sortie");
    bootLoader.run(function () {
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
