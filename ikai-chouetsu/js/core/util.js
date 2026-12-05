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

  // 3. Asset-Studio Pixel Icon Elements
  function icoEl(col, row, sm) {
    var size = sm ? 12 : 16;
    return h('span', {
      cls: 'px-ico' + (sm ? ' px-ico--sm' : ''),
      'aria-hidden': 'true',
      style: { backgroundPosition: (-col * size) + 'px ' + (-row * size) + 'px' }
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

  function makeUnitThumb(kind, id, extraCls, frame) {
    var w = kind === 'boss' ? 64 : (extraCls && extraCls.indexOf('--lg') >= 0 ? 72 : (extraCls && extraCls.indexOf('--xs') >= 0 ? 32 : 44));
    var ht = kind === 'boss' ? 54 : w;
    var cvs = h('canvas', { cls: 'unit-thumb' + (extraCls ? ' ' + extraCls : ''), width: w, height: ht });
    function paint() {
      var rect = IKAI.ASSETS.getSpriteRect(kind, id, frame || 0);
      if (!rect || !rect.img) return;
      var c = cvs.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, w, ht);
      var pad = 2;
      var sc = Math.min((w - pad * 2) / rect.sw, (ht - pad * 2) / rect.sh);
      if (sc >= 1) sc = Math.floor(sc * 2) / 2;
      var dw = Math.round(rect.sw * sc);
      var dh = Math.round(rect.sh * sc);
      var dx = Math.floor((w - dw) / 2);
      var dy = Math.floor((ht - dh) / 2);
      c.drawImage(rect.img, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
    }
    if (IKAI.ASSETS.isReady()) paint();
    else IKAI.ASSETS.onReady(paint);
    return cvs;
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
      root.requestAnimationFrame(function () {
        if (saved > 0) vp.scrollTop = saved;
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
    equipIconEl: equipIconEl,
    makeUnitThumb: makeUnitThumb,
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
