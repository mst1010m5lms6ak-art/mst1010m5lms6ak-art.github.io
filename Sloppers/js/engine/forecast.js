'use strict';

import { createExpeditionRun, advanceExpeditionTo } from './combat.js';

/* Plays the same trip a handful of times on throwaway copies and counts how often it is cleared.
   One trial per timer turn, so the screen never waits for it. Nothing here touches the save. */
const TRIALS = 12;
const TRIAL_SPAN_MS = 3_600_000;
const CACHE_LIMIT = 60;

export function createForecaster(onReady) {
  const cache = new Map();
  let current = null;
  let timer = 0;

  function keyOf(squadIdx, dungeonId, state) {
    const members = state.squads[squadIdx].map((id) => {
      const a = id && state.adventurers[id];
      if (!a) return '-';
      return [id, a.level, a.awaken, a.skillLv, a.equip.weapon, a.equip.armor, a.equip.accessory,
        a.bookUids.join(','), Object.keys(a.disabledSkills).sort().join(',')].join('/');
    });
    return `${dungeonId}|${members.join('|')}`;
  }

  function step() {
    timer = 0;
    const job = current;
    if (!job) return;
    const start = Date.now() + job.done * 7919;
    const run = createExpeditionRun(job.squadIdx, job.dungeonId, job.members, job.state, start);
    if (run) {
      advanceExpeditionTo(run, start + TRIAL_SPAN_MS);
      if (run.result === 'clear') job.clears += 1;
    }
    job.done += 1;
    if (job.done < TRIALS) {
      timer = setTimeout(step, 0);
      return;
    }
    current = null;
    if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
    cache.set(job.key, Math.round((job.clears / TRIALS) * 10) * 10);
    onReady();
  }

  return {
    /* Percentage in tens, or null while it is still being worked out */
    get(squadIdx, dungeonId, state) {
      const key = keyOf(squadIdx, dungeonId, state);
      if (cache.has(key)) return cache.get(key);
      if (!current || current.key !== key) {
        current = { key, squadIdx, dungeonId, state, members: state.squads[squadIdx].slice(), done: 0, clears: 0 };
        if (!timer) timer = setTimeout(step, 60);
      }
      return null;
    },
    cancel() {
      current = null;
    }
  };
}

export function forecastLabel(pct) {
  if (pct === null) return { text: '見込み 計算中', cls: '' };
  if (pct >= 90) return { text: `踏破見込み ${pct}%`, cls: '' };
  if (pct >= 40) return { text: `踏破見込み ${pct}%`, cls: ' is-mid' };
  return { text: pct === 0 ? '踏破見込み ほぼ無し' : `踏破見込み ${pct}%`, cls: ' is-boss' };
}
