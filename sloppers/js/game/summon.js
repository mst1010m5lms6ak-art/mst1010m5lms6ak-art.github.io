(function (G) {
  'use strict';

  const COST_1 = 300;
  const COST_10 = 2700;

  // Buy-to-play friendly rates across all 7 rarities (MR..N)
  const WEIGHTS = [
    { r: 'MR',  w: 3 },
    { r: 'LR',  w: 6 },
    { r: 'UR',  w: 11 },
    { r: 'SSR', w: 18 },
    { r: 'SR',  w: 24 },
    { r: 'R',   w: 20 },
    { r: 'N',   w: 18 }
  ];

  function pickRarity(minSr) {
    const pool = minSr ? WEIGHTS.slice(0, 5) : WEIGHTS;
    let total = 0;
    for (let i = 0; i < pool.length; i++) total += pool[i].w;
    let roll = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].w;
      if (roll <= 0) return pool[i].r;
    }
    return pool[pool.length - 1].r;
  }

  function rollOne(minSr) {
    const rar = pickRarity(minSr);
    let cands = G.CHARACTERS.filter(function (c) { return c.rarity === rar; });
    if (cands.length === 0) cands = G.CHARACTERS;
    const picked = cands[Math.floor(Math.random() * cands.length)];
    const res = G.State.unlockOrDupeChar(picked.id);
    return Object.assign({ def: picked }, res);
  }

  function pull(count) {
    if (G.State.isBattleLocked()) return { ok: false, msg: '戦闘中は召喚できません' };
    const st = G.State.get();
    const cost = count === 10 ? COST_10 : COST_1;
    if (st.gems < cost) return { ok: false, msg: '星結晶が不足しています（必要: ' + cost + '）' };

    st.gems -= cost;
    const results = [];
    for (let i = 0; i < count; i++) {
      results.push(rollOne(count === 10 && i === 9));
    }
    G.State.scheduleSave();
    G.Audio.playSe('summon_charge');
    return { ok: true, results: results };
  }

  G.Summon = {
    COST_1,
    COST_10,
    pull
  };
})(window.G = window.G || {});
