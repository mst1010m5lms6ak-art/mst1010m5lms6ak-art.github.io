'use strict';

import { detectEmbeddedFrame } from './security.js';
import { installMobileGuards } from './dom.js';
import { loadSavedState } from './engine/storage.js';
import { createStore } from './state/store.js';
import { createUpperView } from './ui/upperView.js';
import { createLowerView } from './ui/lowerView.js';

async function bootstrap() {
  // 1. Clickjacking protection (lock UI when framed by another origin/site)
  if (detectEmbeddedFrame()) {
    const lock = document.getElementById('frameLock');
    const shell = document.getElementById('appShell');
    if (lock) lock.hidden = false;
    if (shell) shell.hidden = true;
    return;
  }

  // 2. Register same-origin scoped Service Worker
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }

  // 3. Install iOS Safari / PWA touch, double-tap, selection & safe-area guards
  installMobileGuards();

  // 4. Load verified save data (HMAC-SHA256 + schema validation + backup slot fallback)
  const { state, integrity } = await loadSavedState();
  const store = createStore(state, integrity);

  const upperEl = document.getElementById('upperHalf');
  const lowerBodyEl = document.getElementById('lowerBody');
  const navGridEl = document.getElementById('navGrid');

  const upperView = createUpperView(upperEl, document.getElementById('tripFill'), store);
  const lowerView = createLowerView(lowerBodyEl, navGridEl, store);

  function applyBodySettings() {
    const s = store.getState().settings;
    document.body.classList.toggle('font-large', Boolean(s.fontLarge));
    document.body.classList.toggle('reduce-motion', Boolean(s.reduceMotion));
  }

  // Catch up any active runs for time elapsed while closed
  store.tickRuns(Date.now());
  applyBodySettings();
  upperView.render('full');
  lowerView.render('full');

  // 5. Frames are drawn only while a bar is actually moving. In between, a slow timer keeps the squads going.
  const IDLE_CHECK_MS = 200;
  let rafId = 0;
  let timerId = 0;
  let lastFrameAt = 0;
  let lastLogicCheckAt = 0;

  function stopLoop() {
    cancelAnimationFrame(rafId);
    clearTimeout(timerId);
    rafId = 0;
    timerId = 0;
  }

  function frame(now) {
    rafId = 0;
    if (document.hidden) return;

    const dt = lastFrameAt ? Math.min(64, now - lastFrameAt) : 16.67;
    lastFrameAt = now;

    if (now - lastLogicCheckAt >= 100) {
      lastLogicCheckAt = now;
      store.tickRuns(Date.now());
      upperView.tickClock();
    }

    const moving = upperView.animateFrame(dt);
    if (rafId || timerId) return; // an update during this frame already asked for the next one
    if (moving) {
      rafId = requestAnimationFrame(frame);
    } else if (store.getState().runs.some((r) => r && r.status === 'running')) {
      timerId = setTimeout(ensureLoop, IDLE_CHECK_MS);
    }
  }

  function ensureLoop() {
    clearTimeout(timerId);
    timerId = 0;
    if (document.hidden || rafId) return;
    lastFrameAt = 0;
    rafId = requestAnimationFrame(frame);
  }

  store.subscribe((kind) => {
    applyBodySettings();
    upperView.render(kind);
    lowerView.render(kind);
    ensureLoop();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
      store.saveNow();
    } else {
      store.tickRuns(Date.now());
      upperView.render('full');
      lowerView.render('full');
      ensureLoop();
    }
  });

  window.addEventListener('pagehide', () => store.saveNow());

  // Ask the browser not to clear the save when storage runs low
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  ensureLoop();
}

bootstrap();
