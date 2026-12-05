/* 異界超越 — Entry Point (NO title screen: launches straight into live infinite-scroll full-auto battle!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  function boot() {
    Promise.all([
      IKAI.ASSETS.preload(),
      IKAI.STATE.load()
    ]).then(function (results) {
      var loadStatus = results[1];
      var st = IKAI.STATE.get();

      IKAI.SHELL.init();
      IKAI.BATTLE_BAR.render();

      // Start immediately on last farmed stage (or 1-1 for fresh travelers) — NO title screen!
      var firstStage = IKAI.DATA_WORLD.STAGE_MAP[st.progress.lastFarmStageId] || IKAI.DATA_WORLD.NORMAL_STAGES[0];
      IKAI.ENGINE.startStage(firstStage);
      IKAI.RENDERER.init();

      if (loadStatus === 'ROLLBACK_OK') {
        IKAI.SHELL.toast('旅の記録を直前の控えから安全に復旧しました', 3200);
      } else if (loadStatus === 'FUTURE_PROTECTED') {
        IKAI.SHELL.toast('より新しい版の記録を保護しています', 3600);
      } else if (IKAI.STATE.getPendingOffline()) {
        IKAI.SHELL.toast('休止中の帰還報酬が届いています！', 3000);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
