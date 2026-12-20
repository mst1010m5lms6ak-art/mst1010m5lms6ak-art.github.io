window.Sloppers.define("core/boot-loader", function () {
  "use strict";

  const STEPS = [
    { p: 0.24, label: "戦術データ展開中 24%" },
    { p: 0.56, label: "ユニット規格照合中 56%" },
    { p: 0.84, label: "音響モジュール準備中 84%" },
    { p: 1.0,  label: "起動完了 100%" }
  ];

  function run(onReady) {
    const overlay = document.getElementById("boot-overlay");
    const fill = document.getElementById("boot-bar-fill");
    const status = document.getElementById("boot-status");
    if (!overlay || !fill || !status) {
      if (typeof onReady === "function") onReady();
      return;
    }

    let finished = false;
    let progress = 0;
    const durationMs = 760;
    const startTs = performance.now();

    function finish() {
      if (finished) return;
      finished = true;
      fill.style.transform = "scaleX(1)";
      status.textContent = "起動完了 100%";
      overlay.classList.add("is-done");
      setTimeout(function () {
        overlay.hidden = true;
      }, 240);
      if (typeof onReady === "function") onReady();
    }

    overlay.addEventListener("click", finish, { once: true });

    function frame(now) {
      if (finished) return;
      const t = Math.min(1, (now - startTs) / durationMs);
      progress = 1 - Math.pow(1 - t, 3);
      fill.style.transform = "scaleX(" + progress.toFixed(4) + ")";

      let text = STEPS[0].label;
      for (let i = 0; i < STEPS.length; i++) {
        if (progress >= STEPS[i].p * 0.85) text = STEPS[i].label;
      }
      status.textContent = text;

      if (t >= 1) {
        finish();
      } else {
        requestAnimationFrame(frame);
      }
    }

    requestAnimationFrame(frame);
  }

  return {
    run: run
  };
});
