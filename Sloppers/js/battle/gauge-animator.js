window.Sloppers.define("battle/gauge-animator", function (get) {
  "use strict";

  const mf = get("core/math-format");

  // 2層追従ぬるぬるゲージ（ReflowゼロのGPU scaleX＋遅延残像ホールド＋同期数値）
  function createTracker() {
    const items = Object.create(null);

    function register(key, domRefs, initialVal, maxVal) {
      items[key] = {
        fillEl: domRefs.fillEl || null,
        lagEl: domRefs.lagEl || null,
        textEl: domRefs.textEl || null,
        curVal: initialVal,
        lagVal: initialVal,
        targetVal: initialVal,
        maxVal: Math.max(1, maxVal || 1),
        holdTimer: 0,
        lastPrinted: -1,
        isInfinite: Boolean(domRefs.isInfinite)
      };
      syncImmediate(key);
    }

    function setTarget(key, val, maxVal) {
      const it = items[key];
      if (!it) return;
      if (maxVal !== undefined) it.maxVal = Math.max(1, maxVal);
      if (val < it.targetVal) {
        it.holdTimer = 0.16; // キビキビテンポに同期した残像ホールド
      }
      it.targetVal = Math.max(0, Math.min(it.maxVal, val));
    }

    function syncImmediate(key) {
      const it = items[key];
      if (!it) return;
      const ratio = it.isInfinite ? 1 : Math.max(0, Math.min(1, it.curVal / it.maxVal));
      const lagRatio = it.isInfinite ? 1 : Math.max(0, Math.min(1, it.lagVal / it.maxVal));
      if (it.fillEl) it.fillEl.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      if (it.lagEl) it.lagEl.style.transform = "scaleX(" + lagRatio.toFixed(4) + ")";
      if (it.textEl && !it.isInfinite) {
        const rounded = Math.round(it.curVal);
        if (rounded !== it.lastPrinted) {
          it.lastPrinted = rounded;
          it.textEl.textContent = mf.fmt(rounded);
        }
      }
    }

    function update(dt) {
      const keys = Object.keys(items);
      for (let i = 0; i < keys.length; i++) {
        const it = items[keys[i]];
        if (it.isInfinite) continue;

        // メインバーは高速イージング追従
        const diff = it.targetVal - it.curVal;
        if (Math.abs(diff) > 0.5) {
          it.curVal += diff * Math.min(1, dt * 16);
        } else {
          it.curVal = it.targetVal;
        }

        // 遅延残像バーはホールド後に滑らか減衰
        if (it.holdTimer > 0) {
          it.holdTimer -= dt;
        } else {
          const lDiff = it.curVal - it.lagVal;
          if (Math.abs(lDiff) > 0.5) {
            it.lagVal += lDiff * Math.min(1, dt * 7.0);
          } else {
            it.lagVal = it.curVal;
          }
        }
        syncImmediate(keys[i]);
      }
    }

    function clear() {
      const keys = Object.keys(items);
      for (let i = 0; i < keys.length; i++) delete items[keys[i]];
    }

    return {
      register: register,
      setTarget: setTarget,
      update: update,
      clear: clear
    };
  }

  return {
    createTracker: createTracker
  };
});
