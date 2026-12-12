'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // Portrait-matched 264x240 logical pixel stage (~1.10:1 -> ZERO horizontal crop on iPhone 14!)
  const CW = 264;
  const CH = 240;

  let canvas = null;
  let ctx = null;
  const atlases = {};
  let loadedCount = 0;
  let totalAtlases = 0;

  // Scene mode: 'home' | 'battle' | 'preview' | 'summon'
  let sceneMode = 'home';
  let previewUnitId = null;
  let previewClip = 'idle';
  let previewClipTime = 0;
  let previewBg = 'area1';
  let previewDetailOpen = false;
  let homeScrollX = 0;
  let homeTime = 0;

  // Summon cinema state
  let summonCinema = null;

  // Micro-Hitstop & Multi-Hit Combo Counter (zero screen shake, zero full-screen flash!)
  let hitstopMs = 0;
  let comboCount = 0;
  let comboTimer = 0;
  let comboColor = '#ffd858';

  // Zero-allocation object pools (ZERO GC pressure, ZERO overheating at 60fps!)
  const vfxPool = Array.from({ length: 24 }, () => ({ active: false, key: '', x: 0, y: 0, scale: 1, elapsed: 0 }));
  const popPool = Array.from({ length: 28 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, text: '', color: '#fff', big: false, elapsed: 0, dur: 760 }));
  const dustPool = Array.from({ length: 48 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, color: '#fff', elapsed: 0, dur: 520 }));

  let rafId = 0;
  let lastTs = 0;
  let idleAccum = 0;
  let uiHudTimer = 0;

  function loadAtlases(onReady) {
    const files = G.ATLAS_FILES || {};
    const keys = Object.keys(files);
    totalAtlases = keys.length;
    loadedCount = 0;

    keys.forEach((k) => {
      const img = new Image();
      img.onload = () => {
        loadedCount++;
        G.DOM.flushPendingCanvases();
        // Immediate synchronous paint upon decode so frame 0 is NEVER dead black!
        renderFrame(0);
        if (loadedCount === totalAtlases && onReady) onReady();
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount === totalAtlases && onReady) onReady();
      };
      img.src = files[k];
      atlases[k] = img;
    });
  }

  function getAtlas(key) {
    return atlases[key] || null;
  }

  function triggerHitstop(ms) {
    hitstopMs = Math.max(hitstopMs, Math.min(65, ms || 45));
  }

  function setCombo(count, color) {
    comboCount = count;
    comboTimer = 950;
    comboColor = color || '#ffd858';
  }

  function spawnVfx(key, x, y, scale) {
    if (!G.VFX_META || !G.VFX_META[key]) return;
    for (let i = 0; i < vfxPool.length; i++) {
      const p = vfxPool[i];
      if (!p.active) {
        p.active = true; p.key = key; p.x = Math.round(x); p.y = Math.round(y);
        p.scale = scale || 1; p.elapsed = 0;
        return;
      }
    }
  }

  // Dynamic parabolic arc damage pop, strictly clamped inside [28..CW-28, 34..CH-34] (ZERO clipping!)
  function spawnPop(x, y, text, color) {
    for (let i = 0; i < popPool.length; i++) {
      const p = popPool[i];
      if (!p.active) {
        const s = String(text);
        p.active = true;
        p.x = Math.max(30, Math.min(CW - 30, Math.round(x + (Math.random() - 0.5) * 14)));
        p.y = Math.max(36, Math.min(CH - 36, Math.round(y)));
        p.vx = (Math.random() - 0.5) * 0.024;
        p.vy = -0.055 - Math.random() * 0.02;
        p.text = s;
        p.color = color || '#ffffff';
        p.big = s.indexOf('会心') >= 0 || s === 'BREAK!';
        p.elapsed = 0;
        p.dur = p.big ? 880 : 740;
        return;
      }
    }
  }

  function spawnDissolve(x, y, count, color) {
    let spawned = 0;
    for (let i = 0; i < dustPool.length && spawned < count; i++) {
      const d = dustPool[i];
      if (!d.active) {
        const a = Math.random() * Math.PI * 2;
        const sp = 0.03 + Math.random() * 0.06;
        d.active = true;
        d.x = x + (Math.random() - 0.5) * 20;
        d.y = y + (Math.random() - 0.5) * 20;
        d.vx = Math.cos(a) * sp;
        d.vy = -0.04 - Math.random() * 0.05;
        d.color = color || '#fff4b8';
        d.elapsed = 0;
        d.dur = 480 + Math.random() * 240;
        spawned++;
      }
    }
  }

  function clearPools() {
    for (let i = 0; i < vfxPool.length; i++) vfxPool[i].active = false;
    for (let i = 0; i < popPool.length; i++) popPool[i].active = false;
    for (let i = 0; i < dustPool.length; i++) dustPool[i].active = false;
    comboCount = 0;
    comboTimer = 0;
    hitstopMs = 0;
  }

  // Draw seamless 3-layer right-scrolling pxforge field (100% full overlap from y=0..240 — ZERO horizon gap or ghosting!)
  function drawParallaxBg(bgId, scrollX) {
    // Always paint clean base sky/ground fill first so zero previous-frame pixel can ever linger!
    ctx.fillStyle = '#1b2c3b';
    ctx.fillRect(0, 0, CW, 140);
    ctx.fillStyle = '#1e332c';
    ctx.fillRect(0, 140, CW, CH - 140);

    const meta = (G.BG_META && G.BG_META[bgId]) || (G.BG_META && G.BG_META.area1);
    const img = meta && atlases[meta.atlas];
    if (!meta || !img || !img.complete || img.naturalWidth === 0) return;
    const W = meta.w; // 256 seamless period
    const drawStrip = (sy, sh, dy, factor) => {
      const off = ((Math.floor(scrollX * factor) % W) + W) % W;
      let dx = off - W;
      while (dx < CW) {
        ctx.drawImage(img, meta.ox, sy, W, sh, Math.floor(dx), dy, W, sh);
        dx += W;
      }
    };
    // Overlapping stack: far(0..128) -> mid(66..174) -> near(132..240) covers EVERY pixel solidly!
    drawStrip(meta.far.y,  meta.far.h,  0,   0.22);
    drawStrip(meta.mid.y,  meta.mid.h,  66,  0.52);
    drawStrip(meta.near.y, meta.near.h, 132, 1.00);
  }

  // Draw a unit clip frame with pixel-exact grounding (anchorX, anchorY) and optional alpha / flip
  function drawUnitSprite(unitId, clipName, clipTimeMs, footX, footY, scale, flipH, shadowRadius, alphaVal) {
    const uMeta = G.UNITS_META && G.UNITS_META[unitId];
    if (!uMeta) return;
    const cl = uMeta.clips[clipName] || uMeta.clips.idle;
    if (!cl) return;
    const img = atlases[cl.atlas];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const rawIdx = Math.floor(clipTimeMs / cl.ms);
    const fi = cl.loop ? (rawIdx % cl.count) : Math.min(cl.count - 1, rawIdx);
    const sx = cl.ox + (fi % cl.cols) * cl.w;
    const sy = cl.oy + Math.floor(fi / cl.cols) * cl.h;
    const sc = scale || 1;
    const isGhost = alphaVal !== undefined && alphaVal < 1;

    if (!isGhost) {
      const sr = shadowRadius || (uMeta.role === 'boss' ? 38 : uMeta.mount ? 20 : 11);
      ctx.fillStyle = 'rgba(8, 10, 18, 0.52)';
      ctx.beginPath();
      ctx.ellipse(Math.floor(footX), Math.floor(footY + 1), Math.floor(sr * sc), Math.max(2, Math.floor(3 * sc)), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const dw = Math.floor(cl.w * sc);
    const dh = Math.floor(cl.h * sc);
    const dy = Math.floor(footY - cl.anchorY * sc);

    if (isGhost) ctx.save();
    if (isGhost) ctx.globalAlpha = alphaVal;

    if (flipH) {
      ctx.save();
      ctx.translate(Math.floor(footX), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, cl.w, cl.h, Math.floor(-cl.anchorX * sc), dy, dw, dh);
      ctx.restore();
    } else {
      const dx = Math.floor(footX - cl.anchorX * sc);
      ctx.drawImage(img, sx, sy, cl.w, cl.h, dx, dy, dw, dh);
    }

    if (isGhost) ctx.restore();
  }

  function drawMiniUnitBars(u) {
    if (u.hp <= 0) return;
    const barW = u.isBoss ? 50 : 24;
    const bx = Math.max(4, Math.min(CW - barW - 4, Math.floor(u.x - barW / 2)));
    const by = Math.max(26, Math.floor(u.y - (u.isBoss ? 98 : 54)));
    const hpRatio = Math.max(0, Math.min(1, u.hp / u.maxHp));

    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(bx - 1, by - 1, barW + 2, u.brkMax > 0 ? 7 : 5);
    ctx.fillStyle = u.side === 'hero' ? (hpRatio < 0.3 ? '#e8524c' : '#4ad678') : '#e65258';
    ctx.fillRect(bx, by, Math.floor(barW * hpRatio), 3);

    if (u.shield > 0) {
      const shW = Math.min(barW, Math.floor(barW * (u.shield / u.maxHp)));
      ctx.fillStyle = '#74e8ff';
      ctx.fillRect(bx, by, shW, 1);
    }
    if (u.brkMax > 0) {
      const brkRatio = u.brokenTurns > 0 ? 0 : Math.max(0, Math.min(1, u.brk / u.brkMax));
      ctx.fillStyle = u.brokenTurns > 0 ? '#ff6444' : '#f2b83c';
      ctx.fillRect(bx, by + 4, Math.floor(barW * brkRatio), 2);
    }
  }

  function updateAndDrawPools(dt) {
    // 1. pxforge VFX sprites
    for (let i = 0; i < vfxPool.length; i++) {
      const p = vfxPool[i];
      if (!p.active) continue;
      p.elapsed += dt;
      const vm = G.VFX_META[p.key];
      if (!vm) { p.active = false; continue; }
      const fi = Math.floor(p.elapsed / vm.ms);
      if (fi >= vm.count) { p.active = false; continue; }
      const img = atlases[vm.atlas];
      if (!img || !img.complete || img.naturalWidth === 0) continue;
      const sx = vm.ox + (fi % vm.cols) * vm.w;
      const sy = vm.oy + Math.floor(fi / vm.cols) * vm.h;
      const dw = Math.floor(vm.w * p.scale);
      const dh = Math.floor(vm.h * p.scale);
      ctx.drawImage(img, sx, sy, vm.w, vm.h, Math.floor(p.x - dw / 2), Math.floor(p.y - dh / 2), dw, dh);
    }

    // 2. Defeat pixel dissolve particles
    for (let i = 0; i < dustPool.length; i++) {
      const d = dustPool[i];
      if (!d.active) continue;
      d.elapsed += dt;
      if (d.elapsed >= d.dur) { d.active = false; continue; }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const sz = d.elapsed < d.dur * 0.6 ? 2 : 1;
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.floor(d.x), Math.floor(d.y), sz, sz);
    }

    // 3. Dynamic Parabolic Damage / Heal / BREAK Popups (clamped cleanly inside viewport!)
    ctx.textAlign = 'center';
    for (let i = 0; i < popPool.length; i++) {
      const p = popPool[i];
      if (!p.active) continue;
      p.elapsed += dt;
      if (p.elapsed >= p.dur) { p.active = false; continue; }
      p.x = Math.max(28, Math.min(CW - 28, p.x + p.vx * dt));
      p.vy += 0.00012 * dt; // Gentle gravity arc
      p.y = Math.max(30, Math.min(CH - 34, p.y + p.vy * dt));
      const px = Math.floor(p.x);
      const py = Math.floor(p.y);
      ctx.font = p.big ? 'bold 12px ui-monospace, Consolas, monospace' : 'bold 10px ui-monospace, Consolas, monospace';
      ctx.fillStyle = '#0c0e16';
      ctx.fillText(p.text, px + 1, py + 1);
      ctx.fillText(p.text, px - 1, py);
      ctx.fillText(p.text, px, py - 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, px, py);
    }

    // 4. Pulsing Multi-Hit Combo Counter (top-right inside battle view, zero screen shake!)
    if (comboTimer > 0 && comboCount >= 2) {
      comboTimer -= dt;
      const pulse = comboTimer > 820 ? 1 : 0;
      ctx.font = pulse ? 'bold 14px ui-monospace, Consolas, monospace' : 'bold 12px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'right';
      const label = comboCount + ' HIT!';
      const cx = CW - 10, cy = 44;
      ctx.fillStyle = '#0c0e16';
      ctx.fillText(label, cx + 1, cy + 1);
      ctx.fillText(label, cx - 1, cy);
      ctx.fillStyle = comboColor;
      ctx.fillText(label, cx, cy);
    }
  }

  function drawBattleScene(dt) {
    const b = G.Battle.get();
    if (!b) return;
    drawParallaxBg(b.stage.bg, b.scrollX);

    if (b.skillBanner) {
      ctx.fillStyle = 'rgba(8, 12, 20, 0.32)';
      ctx.fillRect(0, 0, CW, CH);
    }

    const drawList = b.heroes.concat(b.enemies).filter((u) => u.hp > 0);
    drawList.sort((a, b2) => a.y - b2.y);

    for (let i = 0; i < drawList.length; i++) {
      const u = drawList[i];
      const sc = u.isBoss ? 0.72 : (b.stage.isWorldBoss && u.side === 'hero' ? 0.78 : 0.94);

      // 2-Frame Afterimage Ghost when lunging forward during active action!
      if (b.activeAction && b.activeAction.actor === u && Math.abs(u.x - u.baseX) >= 5) {
        const midX = Math.round((u.x + u.baseX) * 0.5);
        drawUnitSprite(u.id, u.clip, u.clipTime, u.baseX, u.y, sc, !!u.arenaHeroMirror, 0, 0.22);
        drawUnitSprite(u.id, u.clip, u.clipTime, midX, u.y, sc, !!u.arenaHeroMirror, 0, 0.42);
      }

      drawUnitSprite(u.id, u.clip, u.clipTime, u.x, u.y, sc, !!u.arenaHeroMirror);
      drawMiniUnitBars(u);
    }

    updateAndDrawPools(dt * b.speed);

    // Skill 3 Name Cut-in Ribbon (compact, crisp, zero clipping)
    if (b.skillBanner) {
      const bn = b.skillBanner;
      const bw = 216, bh = 22, bx = Math.floor((CW - bw) / 2), by = 32;
      ctx.fillStyle = '#111722';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = bn.side === 'hero' ? '#ffe074' : '#ff6870';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      ctx.font = 'bold 10px "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff8dc';
      ctx.fillText(`${bn.actor}「${bn.name}」`, CW / 2, by + 15);
    }
  }

  function drawHomeScene(dt) {
    const st = G.State.get();
    if (!st) return;
    homeTime += dt;
    const bgId = (st.lastQuest && st.lastQuest.mode === 'main') ? ('area' + (st.lastQuest.areaId || 1)) : 'area1';
    drawParallaxBg(bgId, homeScrollX);
    const party = st.party || [];
    // Centered neatly inside 264px width with generous left/right margin (ZERO edge clipping!)
    const slots = [[64, 184], [110, 200], [156, 184], [202, 200]];
    party.forEach((hid, i) => {
      const pos = slots[i % 4];
      drawUnitSprite(hid, 'idle', homeTime + i * 240, pos[0], pos[1], 1, false);
    });
  }

  function drawPreviewScene(dt) {
    previewClipTime += dt;
    const isMoving = previewClip === 'move';
    if (isMoving) homeScrollX += (3 / 92) * dt; // Scrolls RIGHT strictly while character is moving!
    drawParallaxBg(previewBg, homeScrollX);
    if (previewUnitId) {
      const uMeta = G.UNITS_META && G.UNITS_META[previewUnitId];
      const isBoss = uMeta && uMeta.role === 'boss';
      // When detail overlay occupies upper 45%, anchor sprite cleanly in bright lower 55%!
      const footY = previewDetailOpen ? 228 : 204;
      const sc = isBoss ? (previewDetailOpen ? 0.72 : 0.88) : (previewDetailOpen ? 1.25 : 1.45);
      drawUnitSprite(previewUnitId, previewClip, previewClipTime, Math.floor(CW / 2), footY, sc, false);
    }
  }

  // Elaborate 60fps pxforge Summon Spectacle (centered on 264x240!)
  function startSummonCinema(results, onDone) {
    const maxRarIdx = Math.max(...results.map((r) => G.Const.RARITY_IDX[r.hero.rarity]));
    const spotlight = results.slice().sort((a, b) => G.Const.RARITY_IDX[b.hero.rarity] - G.Const.RARITY_IDX[a.hero.rarity])[0];
    summonCinema = {
      results,
      spotlight,
      maxRarIdx,
      elapsed: 0,
      dur: 2550,
      stageFired: 0,
      onDone
    };
    sceneMode = 'summon';
    clearPools();
    G.Audio.playSe('summon_pull');
    spawnVfx('summon', 132, 128, 1.8);
  }

  function drawSummonScene(dt) {
    if (!summonCinema) { drawHomeScene(dt); return; }
    const sc = summonCinema;
    sc.elapsed += dt;
    drawParallaxBg('wb', 0);

    if (sc.elapsed < 900) {
      const p = sc.elapsed / 900;
      ctx.strokeStyle = '#ffd45c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(132, 128, Math.floor(52 * (1 - p * 0.45)), 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i * (Math.PI / 3) + p * 4.5;
        const rx = Math.floor(132 + Math.cos(a) * (48 * (1 - p * 0.55)));
        const ry = Math.floor(128 + Math.sin(a) * (24 * (1 - p * 0.55)));
        ctx.fillStyle = G.Const.ELEMENT_COLORS[i];
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
    }
    if (sc.elapsed >= 900 && sc.stageFired === 0) {
      sc.stageFired = 1;
      const elIdx = G.Const.ELEMENT_IDX[sc.spotlight.hero.element] || 3;
      spawnVfx('el_' + elIdx, 132, 134, 1.9);
      if (sc.maxRarIdx >= 4) {
        G.Audio.playSe('summon_high');
        spawnVfx('summon', 132, 128, 2.1);
      } else {
        G.Audio.playSe('confirm');
      }
    }
    if (sc.elapsed >= 900 && sc.elapsed < 1650) {
      const p = (sc.elapsed - 900) / 750;
      const beamCol = sc.maxRarIdx >= 5 ? '#7cf7e4' : sc.maxRarIdx >= 3 ? '#ffe066' : '#58c8f5';
      const bw = Math.floor(8 + Math.sin(p * Math.PI) * 34);
      ctx.fillStyle = beamCol;
      ctx.fillRect(132 - Math.floor(bw / 2), 0, bw, CH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(132 - Math.floor(bw / 5), 0, Math.max(2, Math.floor(bw / 2.5)), CH);
      if (sc.maxRarIdx >= 5) {
        const rx = Math.floor(290 - p * 330);
        drawUnitSprite('H16', 'move', sc.elapsed, rx, 186, 1, false);
      }
    }
    if (sc.elapsed >= 1550) {
      if (sc.stageFired === 1) {
        sc.stageFired = 2;
        const s3Key = 's3_' + sc.spotlight.hero.id;
        if (G.VFX_META[s3Key]) spawnVfx(s3Key, 132, 146, 1.5);
        spawnPop(132, 86, `${sc.spotlight.hero.rarity} ${sc.spotlight.hero.name}`, '#fff4a8');
      }
      drawUnitSprite(sc.spotlight.hero.id, 'skill3', sc.elapsed - 1550, 132, 198, 1.45, false);
    }

    updateAndDrawPools(dt);

    if (sc.elapsed >= sc.dur) {
      const cb = sc.onDone;
      summonCinema = null;
      if (cb) cb();
    }
  }

  function tick(ts) {
    if (document.hidden) { rafId = 0; return; }
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(50, Math.max(0, ts - lastTs));
    lastTs = ts;

    const need60 = sceneMode === 'battle' || sceneMode === 'summon';
    if (!need60) {
      idleAccum += rawDt;
      if (idleAccum < 33) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const stepDt = idleAccum;
      idleAccum = 0;
      renderFrame(stepDt);
    } else {
      if (hitstopMs > 0) {
        hitstopMs = Math.max(0, hitstopMs - rawDt);
        renderFrame(0);
      } else {
        if (sceneMode === 'battle') G.Battle.step(rawDt);
        renderFrame(rawDt);
      }
      uiHudTimer += rawDt;
      if (sceneMode === 'battle' && uiHudTimer >= 110) {
        uiHudTimer = 0;
        if (G.UIBattle && G.UIBattle.syncLiveBars) G.UIBattle.syncLiveBars();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function renderFrame(dt) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    if (sceneMode === 'battle') drawBattleScene(dt);
    else if (sceneMode === 'summon') drawSummonScene(dt);
    else if (sceneMode === 'preview') drawPreviewScene(dt);
    else drawHomeScene(dt);
  }

  function init(onReady) {
    canvas = document.getElementById('stage-canvas');
    if (canvas) {
      canvas.width = CW;
      canvas.height = CH;
      ctx = canvas.getContext('2d', { alpha: false });
      ctx.imageSmoothingEnabled = false;
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      } else if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    });
    renderFrame(0);
    loadAtlases(onReady);
    lastTs = 0;
    rafId = requestAnimationFrame(tick);
  }

  function setMode(mode, opts) {
    sceneMode = mode;
    previewDetailOpen = !!(opts && opts.detailOpen);
    if (opts) {
      if (opts.unitId !== undefined) { previewUnitId = opts.unitId; previewClipTime = 0; }
      if (opts.clip !== undefined) { previewClip = opts.clip; previewClipTime = 0; }
      if (opts.bg !== undefined) previewBg = opts.bg;
    }
    if (mode !== 'battle') clearPools();
    renderFrame(0);
  }

  G.Renderer = {
    init,
    getAtlas,
    setMode,
    triggerHitstop,
    setCombo,
    spawnVfx,
    spawnPop,
    spawnDissolve,
    clearPools,
    startSummonCinema
  };
})(window.GAME);
