(function (G) {
  'use strict';

  let rafId = 0;
  let lastTs = 0;
  let lowPowerAccum = 0;
  let highFps = false;

  function setHighFps(flag) {
    highFps = !!flag;
  }

  function tick(ts) {
    rafId = 0;
    if (document.hidden) return;
    if (!lastTs) lastTs = ts;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    const dt = Math.max(0.001, Math.min(0.05, rawDt));

    if (G.Battle && G.Battle.isRunning()) {
      highFps = true;
      G.Battle.step(dt);
      if (G.Renderer) G.Renderer.renderFrame(dt);
      if (G.ScreenBattle && G.ScreenBattle.syncGaugesFrame) G.ScreenBattle.syncGaugesFrame();
    } else if (highFps) {
      if (G.Renderer) G.Renderer.renderFrame(dt);
      if (G.ScreenSummon && G.ScreenSummon.onAnimTick) G.ScreenSummon.onAnimTick();
    } else {
      // Thermal-friendly 20fps idle animation on menu screens (zero overheating!)
      lowPowerAccum += dt;
      if (lowPowerAccum >= 0.05) {
        if (G.Renderer) G.Renderer.renderFrame(lowPowerAccum);
        lowPowerAccum = 0;
      }
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (rafId || document.hidden) return;
    lastTs = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function init() {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });
    start();
  }

  G.Loop = { init, start, stop, setHighFps };
})(window.G = window.G || {});
