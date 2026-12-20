window.Sloppers.define("core/rng", function () {
  "use strict";

  function createRng(seed) {
    let state = (seed >>> 0) || 0x13579bdf;
    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      rangeInt: function (min, max) {
        return min + Math.floor(next() * (max - min + 1));
      },
      rangeFloat: function (min, max) {
        return min + next() * (max - min);
      },
      pick: function (arr) {
        if (!arr || arr.length === 0) return null;
        return arr[Math.floor(next() * arr.length)];
      },
      chance: function (prob) {
        return next() < prob;
      }
    };
  }

  const defaultRng = createRng((Date.now() ^ 0x5bf03635) >>> 0);

  return {
    createRng: createRng,
    next: defaultRng.next,
    rangeInt: defaultRng.rangeInt,
    rangeFloat: defaultRng.rangeFloat,
    pick: defaultRng.pick,
    chance: defaultRng.chance
  };
});
