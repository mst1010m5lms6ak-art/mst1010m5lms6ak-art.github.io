/* 異界超越 — Safe DOM builder (ZERO innerHTML), Pixel Bitmap Font, Strict Sorting & Draggable Slim ScrollView */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  // 1. Safe DOM Builder — innerHTML is NEVER used anywhere in this project
  function h(tag, props, children) {
    var el = document.createElement(tag);
    if (props) {
      var keys = Object.keys(props);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], v = props[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'cls') el.className = v;
        else if (k === 'text') el.textContent = String(v);
        else if (k === 'style' && typeof v === 'object') {
          var sk = Object.keys(v);
          for (var j = 0; j < sk.length; j++) el.style[sk[j]] = v[sk[j]];
        } else if (k.indexOf('on') === 0 && typeof v === 'function') {
          el.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'dataset' && typeof v === 'object') {
          var dk = Object.keys(v);
          for (var d = 0; d < dk.length; d++) el.dataset[dk[d]] = String(v[dk[d]]);
        } else if (v === true) {
          el.setAttribute(k, '');
        } else {
          el.setAttribute(k, String(v));
        }
      }
    }
    if (children !== undefined && children !== null) appendChildSafe(el, children);
    return el;
  }

  function appendChildSafe(parent, child) {
    if (child === undefined || child === null || child === false) return;
    if (Array.isArray(child)) {
      for (var i = 0; i < child.length; i++) appendChildSafe(parent, child[i]);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }

  function clearEl(el) {
    while (el && el.firstChild) el.removeChild(el.firstChild);
  }

  // 2. Stars-only Rarity Renderer (STRICT RULE: NEVER show digits like "☆1" or "☆7"!)
  function starsText(n) {
    var c = Math.max(1, Math.min(7, Math.floor(Number(n) || 1)));
    var s = '';
    for (var i = 0; i < c; i++) s += '☆';
    return s;
  }

  function starsEl(n, lg) {
    var c = Math.max(1, Math.min(7, Math.floor(Number(n) || 1)));
    return h('span', {
      cls: 'stars-row' + (lg ? ' stars-row--lg' : '') + (c === 7 ? ' stars-row--max' : ''),
      'aria-label': '星' + c + 'つ',
      text: starsText(c)
    });
  }

  function fmtNum(n) {
    var v = Math.floor(Number(n) || 0);
    return v.toLocaleString('ja-JP');
  }

  function fmtPct(v) {
    return Math.round((Number(v) || 0) * 100) + '%';
  }

  function fmtMult(v) {
    return Math.round((Number(v) || 0) * 100) + '%';
  }

  function fmtDuration(sec) {
    sec = Math.max(0, Math.floor(sec));
    var hr = Math.floor(sec / 3600);
    var mn = Math.floor((sec % 3600) / 60);
    var sc = sec % 60;
    if (hr > 0) return hr + '時間' + mn + '分';
    if (mn > 0) return mn + '分' + sc + '秒';
    return sc + '秒';
  }

  // 3. Asset-Studio Pixel Icon Elements (STRICT 1x 16px / 2x 32px integer scaling — zero fractional blur!)
  function icoEl(col, row, sm) {
    return h('span', {
      cls: 'px-ico' + (sm ? ' px-ico--sm' : ''),
      'aria-hidden': 'true',
      style: { backgroundPosition: (-col * 16) + 'px ' + (-row * 16) + 'px' }
    });
  }

  function tokenIcoEl(col, sm) {
    return h('span', {
      cls: 'tok-ico' + (sm ? ' tok-ico--sm' : ''),
      'aria-hidden': 'true',
      style: { backgroundPosition: (-col * 16) + 'px 0px' }
    });
  }

  function curIcoEl(curId, sm) {
    var ci = IKAI.CONST && IKAI.CONST.CUR_MAP && IKAI.CONST.CUR_MAP[curId];
    if (!ci) return icoEl(6, 3, sm);
    if (ci.sheet === 'token') return tokenIcoEl(ci.ico[0], sm);
    return icoEl(ci.ico[0], ci.ico[1], sm);
  }

  function elIcoEl(elId, sm) {
    var e = IKAI.CONST && IKAI.CONST.EL_MAP && IKAI.CONST.EL_MAP[elId];
    return e ? icoEl(e.ico[0], e.ico[1], sm) : null;
  }

  function raceIcoEl(raceId, sm) {
    var r = IKAI.CONST && IKAI.CONST.RACE_MAP && IKAI.CONST.RACE_MAP[raceId];
    return r ? icoEl(r.ico[0], r.ico[1], sm) : null;
  }

  function clsIcoEl(clsId, sm) {
    var c = IKAI.CONST && IKAI.CONST.CLASS_MAP && IKAI.CONST.CLASS_MAP[clsId];
    return c ? icoEl(c.ico[0], c.ico[1], sm) : null;
  }

  // Text-free unique 16x16 status icon (status_icons.png 144x48 = 9x3, strict integer 16px or 32px!)
  function statusIcoEl(statusId, size) {
    var C = IKAI.CONST;
    var def = (statusId === 'break') ? C.BREAK_STATUS : (C.STATUSES && C.STATUSES[statusId]);
    if (!def || !def.sico) return null;
    var sz = (size === 32) ? 32 : 16;
    var cls = sz === 32 ? 'st-ico st-ico--lg' : 'st-ico';
    return h('span', {
      cls: cls,
      'aria-label': def.name,
      style: { backgroundPosition: (-def.sico[0] * sz) + 'px ' + (-def.sico[1] * sz) + 'px' }
    });
  }

  function equipIconEl(slotIdx, iconIdx, quality) {
    var q = Math.max(0, Math.min(4, quality || 0));
    var col = Math.max(0, Math.min(7, iconIdx || 0));
    var row = Math.max(0, Math.min(3, slotIdx || 0));
    var inner = h('span', {
      cls: 'eq-ico',
      style: { backgroundPosition: (-col * 20) + 'px ' + (-row * 20) + 'px' }
    });
    return h('span', { cls: 'eq-ico-frame eq-ico-frame--q' + q, 'aria-hidden': 'true' }, inner);
  }

  // Pixel-accurate centered & STRICT 1:1 SQUARE sprite thumbnail (including BOSS!)
  // Supports optional 5th arg opts: { animate: 'move'|'idle', fps }
  var activeThumbLoops = [];
  function stopThumbLoops(scopeEl) {
    var keep = [];
    for (var i = 0; i < activeThumbLoops.length; i++) {
      var entry = activeThumbLoops[i];
      var match = !scopeEl || !entry.el || !entry.el.isConnected || scopeEl.contains(entry.el);
      if (match) root.clearInterval(entry.id);
      else keep.push(entry);
    }
    activeThumbLoops = keep;
  }
  function makeUnitThumb(kind, id, extraCls, frame, opts) {
    var clsStr = extraCls || '';
    var w = 44, ht = 44;
    if (clsStr.indexOf('--xxs') >= 0) { w = 26; ht = 26; }
    else if (clsStr.indexOf('--xs') >= 0) { w = 32; ht = 32; }
    else if (clsStr.indexOf('--sm') >= 0) { w = 38; ht = 38; }
    else if (clsStr.indexOf('--xxl') >= 0) { w = 92; ht = 92; }
    else if (clsStr.indexOf('--xl') >= 0) { w = 78; ht = 78; }
    else if (clsStr.indexOf('--boss-lg') >= 0 || clsStr.indexOf('--lg') >= 0) { w = 68; ht = 68; }
    else if (clsStr.indexOf('--boss') >= 0 || kind === 'boss') { w = 52; ht = 52; }
    if (kind === 'boss' && clsStr.indexOf('--boss') < 0) {
      clsStr = (clsStr ? clsStr + ' ' : '') + 'unit-thumb--boss';
    }
    var animMode = (opts && opts.animate) ? opts.animate : null;

    var dpr = Math.min(2, root.devicePixelRatio || 1);
    var cvs = h('canvas', {
      cls: 'unit-thumb' + (clsStr ? ' ' + clsStr : ''),
      width: Math.round(w * dpr),
      height: Math.round(ht * dpr)
    });
    function paint(frOverride) {
      var fr = (frOverride !== undefined) ? frOverride : (frame || 0);
      var rect = IKAI.ASSETS.getSpriteRect(kind, id, fr);
      if (!rect || !rect.img) return;
      // Use exact pre-measured UNION animation bounds so sprites NEVER jitter AND NEVER clip during motion!
      var bnd = (animMode && IKAI.ASSETS.getAnimBounds)
        ? IKAI.ASSETS.getAnimBounds(kind, id, animMode)
        : IKAI.ASSETS.getSpriteBounds(kind, id, animMode ? 0 : fr);
      var c = cvs.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, w, ht);
      var pad = w <= 32 ? 2 : 3;
      var availW = w - pad * 2;
      var availH = ht - pad * 2;
      var bx = bnd.x;
      var by = bnd.y;
      var bw = bnd.w;
      var bh = bnd.h;
      var sc = Math.min(availW / Math.max(1, bw), availH / Math.max(1, bh));
      if (sc > 1.5 && sc < 2 && bw * 1.5 <= availW && bh * 1.5 <= availH) sc = 1.5;
      else if (sc > 1 && sc < 1.35 && bw <= availW && bh <= availH) sc = 1;
      var dw = Math.min(availW, Math.floor(bw * sc));
      var dh = Math.min(availH, Math.floor(bh * sc));
      var dx = Math.round((w - dw) / 2);
      var dy = Math.round((ht - dh) / 2);
      c.drawImage(rect.img, rect.sx + bx, rect.sy + by, bw, bh, dx, dy, dw, dh);
    }
    var seq = null;
    if (animMode === 'move' && kind === 'hero') seq = [4, 5, 6, 7];
    else if (animMode === 'idle' && kind === 'boss') seq = [0, 1, 3, 1];
    else if (animMode === 'idle') seq = [0, 1, 2, 3];
    if (seq) {
      var stepIdx = 0;
      var ms = (opts && opts.fps) ? Math.round(1000 / opts.fps) : (animMode === 'move' ? 165 : 240);
      var startLoop = function () {
        paint(seq[0]);
        var tid = root.setInterval(function () {
          if (!cvs.isConnected) {
            root.clearInterval(tid);
            return;
          }
          stepIdx = (stepIdx + 1) % seq.length;
          paint(seq[stepIdx]);
        }, ms);
        activeThumbLoops.push({ id: tid, el: cvs });
      };
      if (IKAI.ASSETS.isReady()) startLoop();
      else IKAI.ASSETS.onReady(startLoop);
    } else {
      if (IKAI.ASSETS.isReady()) paint();
      else IKAI.ASSETS.onReady(paint);
    }
    return cvs;
  }

  function genderChip(genderId, compact) {
    var gm = IKAI.CONST.GENDER_MAP && IKAI.CONST.GENDER_MAP[genderId || 'u'];
    if (!gm) gm = { id: 'u', name: '不明', color: '#b8c4d9' };
    return h('span', {
      cls: 'tag-chip tag-chip--gender tag-chip--g-' + gm.id,
      style: compact ? { padding: '0 3px', fontSize: '9px' } : null,
      text: gm.name
    });
  }

  function makeRecStrip(heroIds, note, compact) {
    if (!heroIds || !heroIds.length) return null;
    var chips = heroIds.slice(0, compact ? 4 : 6).map(function (hid) {
      var d = IKAI.DATA_HEROES && IKAI.DATA_HEROES.MAP[hid];
      if (!d) return null;
      var owned = Boolean(IKAI.STATE && IKAI.STATE.get() && IKAI.STATE.get().heroes[hid]);
      return h('span', { cls: 'rec-hero-pill' + (owned ? ' is-owned' : '') }, [
        makeUnitThumb('hero', hid, 'unit-thumb--xxs'),
        h('span', { text: d.name })
      ]);
    }).filter(Boolean);
    return h('div', { cls: 'rec-strip' + (compact ? ' is-compact' : '') }, [
      h('div', { cls: 'rec-strip-head' }, [
        h('span', { cls: 'rec-badge', text: 'おすすめ' }),
        note ? h('span', { cls: 'rec-note', text: note }) : null
      ]),
      h('div', { cls: 'rec-hero-row' }, chips)
    ]);
  }

  // 4. Strict Default Sorting (Q6 locked specification)
  function cmpKana(a, b) {
    var ka = a.kana || a.name || '';
    var kb = b.kana || b.name || '';
    if (ka < kb) return -1;
    if (ka > kb) return 1;
    return 0;
  }

  // Heroes: element > race > class > gojuon
  function sortHeroes(list) {
    var C = IKAI.CONST;
    return list.slice().sort(function (a, b) {
      return (C.EL_MAP[a.el].idx - C.EL_MAP[b.el].idx) ||
             (C.RACE_MAP[a.race].idx - C.RACE_MAP[b.race].idx) ||
             (C.CLASS_MAP[a.cls].idx - C.CLASS_MAP[b.cls].idx) ||
             cmpKana(a, b);
    });
  }

  // Enemies + Bosses: normal->boss > element > race > class > gojuon
  function sortFoes(list) {
    var C = IKAI.CONST;
    return list.slice().sort(function (a, b) {
      var ba = a.isBoss ? 1 : 0;
      var bb = b.isBoss ? 1 : 0;
      return (ba - bb) ||
             (C.EL_MAP[a.el].idx - C.EL_MAP[b.el].idx) ||
             (C.RACE_MAP[a.race].idx - C.RACE_MAP[b.race].idx) ||
             (C.CLASS_MAP[a.cls].idx - C.CLASS_MAP[b.cls].idx) ||
             cmpKana(a, b);
    });
  }

  // Equipment Templates: normal->event > slot > dropOrder
  function sortEquipDefs(list) {
    var C = IKAI.CONST;
    return list.slice().sort(function (a, b) {
      var ea = a.isEvent ? 1 : 0;
      var eb = b.isEvent ? 1 : 0;
      return (ea - eb) ||
             (C.SLOT_MAP[a.slot].idx - C.SLOT_MAP[b.slot].idx) ||
             (a.dropOrder - b.dropOrder) ||
             cmpKana(a, b);
    });
  }

  // Equipment Instances: normal->event > slot > dropOrder > stars desc > quality desc > uid
  function sortEquipInsts(list, defMap) {
    var C = IKAI.CONST;
    return list.slice().sort(function (a, b) {
      var da = defMap[a.id], db = defMap[b.id];
      if (!da || !db) return 0;
      var ea = da.isEvent ? 1 : 0, eb = db.isEvent ? 1 : 0;
      return (ea - eb) ||
             (C.SLOT_MAP[da.slot].idx - C.SLOT_MAP[db.slot].idx) ||
             (da.dropOrder - db.dropOrder) ||
             (b.stars - a.stars) ||
             (b.quality - a.quality) ||
             (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0);
    });
  }

  // 5. Self-Authored 5x7 Pixel Bitmap Font (for crisp Canvas battle numbers, BREAK, WAVE, CRIT)
  var GLYPHS = {
    '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,6,8,16,31],
    '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,30,1,1,17,14],
    '6': [14,16,30,17,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14],
    '9': [14,17,17,15,1,1,14],
    'A': [14,17,17,31,17,17,17], 'B': [30,17,17,30,17,17,30], 'C': [14,17,16,16,16,17,14],
    'D': [28,18,17,17,17,18,28], 'E': [31,16,16,30,16,16,31], 'F': [31,16,16,30,16,16,16],
    'G': [14,17,16,23,17,17,15], 'H': [17,17,17,31,17,17,17], 'I': [14,4,4,4,4,4,14],
    'K': [17,18,20,24,20,18,17], 'L': [16,16,16,16,16,16,31], 'M': [17,27,21,21,17,17,17],
    'N': [17,25,21,19,17,17,17], 'O': [14,17,17,17,17,17,14], 'P': [30,17,17,30,16,16,16],
    'R': [30,17,17,30,20,18,17], 'S': [15,16,16,14,1,1,30], 'T': [31,4,4,4,4,4,4],
    'U': [17,17,17,17,17,17,14], 'V': [17,17,17,17,17,10,4], 'W': [17,17,17,21,21,27,17],
    'X': [17,17,10,4,10,17,17], 'Y': [17,17,10,4,4,4,4], 'Z': [31,1,2,4,8,16,31],
    '+': [0,4,4,31,4,4,0], '-': [0,0,0,31,0,0,0], '!': [4,4,4,4,4,0,4],
    '/': [1,2,2,4,8,8,16], ':': [0,4,4,0,4,4,0], '.': [0,0,0,0,0,12,12],
    ',': [0,0,0,0,0,4,8], '%': [25,26,2,4,8,11,19], ' ': [0,0,0,0,0,0,0]
  };

  function drawPixelText(ctx, text, x, y, scale, color, outlineColor, align) {
    var str = String(text).toUpperCase();
    var sc = Math.max(1, Math.round(scale || 1));
    var step = 6 * sc;
    var totalW = str.length * step - sc;
    var ox = Math.round(align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x);
    var oy = Math.round(y);
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      for (var i = 0; i < str.length; i++) {
        var g = GLYPHS[str[i]];
        if (!g) continue;
        var gx = ox + i * step;
        for (var r = 0; r < 7; r++) {
          var row = g[r];
          if (!row) continue;
          for (var c = 0; c < 5; c++) {
            if (row & (16 >> c)) {
              var px = gx + c * sc, py = oy + r * sc;
              ctx.fillRect(px - 1, py, sc + 2, sc);
              ctx.fillRect(px, py - 1, sc, sc + 2);
              ctx.fillRect(px + 1, py + 1, sc, sc);
            }
          }
        }
      }
    }
    ctx.fillStyle = color || '#ffffff';
    for (var i2 = 0; i2 < str.length; i2++) {
      var g2 = GLYPHS[str[i2]];
      if (!g2) continue;
      var gx2 = ox + i2 * step;
      for (var r2 = 0; r2 < 7; r2++) {
        var row2 = g2[r2];
        if (!row2) continue;
        for (var c2 = 0; c2 < 5; c2++) {
          if (row2 & (16 >> c2)) ctx.fillRect(gx2 + c2 * sc, oy + r2 * sc, sc, sc);
        }
      }
    }
    return totalW;
  }

  // 6. Global Scroll Position Memory + Custom iOS Draggable Slim ScrollView
  // Guarantees selecting any item NEVER jumps the list back to top!
  var scrollMem = Object.create(null);

  function rememberScroll(key, val) {
    if (key) scrollMem[key] = Math.max(0, val || 0);
  }

  function getSavedScroll(key) {
    return (key && scrollMem[key]) ? scrollMem[key] : 0;
  }

  function createScrollView(memKey) {
    var wrap = h('div', { cls: 'sv-wrap' });
    var vp = h('div', { cls: 'sv-viewport' });
    var rail = h('div', { cls: 'sv-rail is-empty', 'aria-hidden': 'true' });
    var track = h('div', { cls: 'sv-track' });
    var thumb = h('div', { cls: 'sv-thumb' });
    track.appendChild(thumb);
    rail.appendChild(track);
    wrap.appendChild(vp);
    wrap.appendChild(rail);

    var rafId = 0;
    var dragging = false;
    var startY = 0;
    var startTop = 0;

    function syncThumb() {
      rafId = 0;
      var ch = vp.clientHeight;
      var sh = vp.scrollHeight;
      var maxScroll = sh - ch;
      if (maxScroll <= 2 || ch <= 0) {
        rail.classList.add('is-empty');
        return;
      }
      rail.classList.remove('is-empty');
      var thTrack = track.clientHeight || Math.max(20, ch - 12);
      var thumbH = Math.max(22, Math.round((ch / sh) * thTrack));
      var ratio = Math.max(0, Math.min(1, vp.scrollTop / maxScroll));
      var ty = Math.round(ratio * (thTrack - thumbH));
      thumb.style.height = thumbH + 'px';
      thumb.style.transform = 'translate3d(0,' + ty + 'px,0)';
    }

    function scheduleSync() {
      if (!rafId) rafId = root.requestAnimationFrame(syncThumb);
    }

    vp.addEventListener('scroll', function () {
      if (memKey) scrollMem[memKey] = vp.scrollTop;
      scheduleSync();
    }, { passive: true });

    // Suppress accidental tap when user drags vertically >= 8px on iOS Safari
    var tapStartY = 0, tapStartX = 0, dragged = false;
    vp.addEventListener('pointerdown', function (e) {
      tapStartX = e.clientX; tapStartY = e.clientY; dragged = false;
    }, { passive: true });
    vp.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientY - tapStartY) >= 8 || Math.abs(e.clientX - tapStartX) >= 8) dragged = true;
    }, { passive: true });
    vp.addEventListener('click', function (e) {
      if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; }
    }, true);

    // Draggable slim scrollbar thumb & jump-to-tap on track (iOS compatible via Pointer Events!)
    rail.addEventListener('pointerdown', function (e) {
      var maxScroll = vp.scrollHeight - vp.clientHeight;
      if (maxScroll <= 2) return;
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      rail.classList.add('is-dragging');
      if (rail.setPointerCapture) {
        try { rail.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var rect = track.getBoundingClientRect();
      var thumbRect = thumb.getBoundingClientRect();
      if (e.clientY < thumbRect.top || e.clientY > thumbRect.bottom) {
        var thumbH = thumbRect.height || 24;
        var ratio = Math.max(0, Math.min(1, (e.clientY - rect.top - thumbH / 2) / Math.max(1, rect.height - thumbH)));
        vp.scrollTop = ratio * maxScroll;
        if (memKey) scrollMem[memKey] = vp.scrollTop;
        scheduleSync();
      }
      startY = e.clientY;
      startTop = vp.scrollTop;
    });

    rail.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      e.preventDefault();
      var maxScroll = vp.scrollHeight - vp.clientHeight;
      var thTrack = track.clientHeight || 1;
      var thumbH = thumb.offsetHeight || 24;
      var usable = Math.max(1, thTrack - thumbH);
      var dy = e.clientY - startY;
      vp.scrollTop = Math.max(0, Math.min(maxScroll, startTop + (dy / usable) * maxScroll));
      if (memKey) scrollMem[memKey] = vp.scrollTop;
      scheduleSync();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove('is-dragging');
      if (rail.releasePointerCapture) {
        try { rail.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);

    function restore() {
      var saved = getSavedScroll(memKey);
      // Synchronous restore right after DOM mount prevents 1-frame jump-to-top glitch (e.g. Tower clear!)
      if (saved > 0) vp.scrollTop = saved;
      syncThumb();
      root.requestAnimationFrame(function () {
        if (saved > 0 && Math.abs(vp.scrollTop - saved) > 1) vp.scrollTop = saved;
        syncThumb();
      });
    }

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(scheduleSync);
      ro.observe(vp);
    }

    return {
      el: wrap,
      body: vp,
      sync: scheduleSync,
      restore: restore,
      getTop: function () { return vp.scrollTop; },
      setTop: function (t) { vp.scrollTop = t; if (memKey) scrollMem[memKey] = vp.scrollTop; scheduleSync(); }
    };
  }

  IKAI.UTIL = Object.freeze({
    h: h,
    clearEl: clearEl,
    starsText: starsText,
    starsEl: starsEl,
    fmtNum: fmtNum,
    fmtPct: fmtPct,
    fmtMult: fmtMult,
    fmtDuration: fmtDuration,
    icoEl: icoEl,
    tokenIcoEl: tokenIcoEl,
    curIcoEl: curIcoEl,
    elIcoEl: elIcoEl,
    raceIcoEl: raceIcoEl,
    clsIcoEl: clsIcoEl,
    statusIcoEl: statusIcoEl,
    equipIconEl: equipIconEl,
    makeUnitThumb: makeUnitThumb,
    stopThumbLoops: stopThumbLoops,
    genderChip: genderChip,
    makeRecStrip: makeRecStrip,
    sortHeroes: sortHeroes,
    sortFoes: sortFoes,
    sortEquipDefs: sortEquipDefs,
    sortEquipInsts: sortEquipInsts,
    drawPixelText: drawPixelText,
    createScrollView: createScrollView,
    rememberScroll: rememberScroll,
    getSavedScroll: getSavedScroll
  });
})(window);
