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

  const upperView = createUpperView(upperEl, store);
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

  // 5. On-demand 60fps compositor loop (zero idle CPU/GPU draw, pauses when hidden)
  let rafId = 0;
  let lastFrameAt = 0;
  let lastLogicCheckAt = 0;

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function frame(now) {
    rafId = 0;
    if (document.hidden) return;

    const dt = lastFrameAt ? Math.min(64, now - lastFrameAt) : 16.67;
    lastFrameAt = now;

    // Poll expedition step timestamps at ~10Hz (every 100ms) while bars animate at 60fps
    let runsActive = false;
    if (now - lastLogicCheckAt >= 100) {
      lastLogicCheckAt = now;
      runsActive = store.tickRuns(Date.now());
    } else {
      runsActive = store.getState().runs.some((r) => r && r.status === 'running');
    }

    const animating = upperView.animateFrame(dt);

    if (runsActive || animating) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function ensureLoop() {
    if (document.hidden || rafId) return;
    lastFrameAt = 0;
    lastLogicCheckAt = 0;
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
    } else {
      store.tickRuns(Date.now());
      upperView.render('full');
      lowerView.render('full');
      ensureLoop();
    }
  });

  ensureLoop();
}

bootstrap();
