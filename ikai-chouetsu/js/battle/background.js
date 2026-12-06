/* 異界超越 — HD-2D Style Seamless 4-Layer Parallax Backgrounds + Lightweight Ambient Particles
 * Zero harsh dashed sky seams, atmospheric perspective + horizon haze, rounded layered foliage canopies,
 * organic non-striped ground roads desaturated for peak foreground sprite & gauge readability! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var PALETTES = {
    frontier:     { sky: ['#1a2c4f', '#3c689e', '#86b2d4'], sun: '#fff4c9', far: '#395b80', mid: '#234a3e', midHi: '#3d7a5c', gnd: '#2b3d30', road: '#595042', roadHi: '#6b604f', roadDk: '#474034', prop: 'trees', amb: 'leaf' },
    crimson:      { sky: ['#22122b', '#6d263b', '#cf6e4e'], sun: '#ffd885', far: '#4d273c', mid: '#451d2b', midHi: '#9e3232', gnd: '#302328', road: '#4d4145', roadHi: '#5e5055', roadDk: '#3c3236', prop: 'torii', amb: 'ember' },
    steam:        { sky: ['#18202e', '#36465c', '#7a7266'], sun: '#ffe3a8', far: '#363f52', mid: '#323a4a', midHi: '#8a663e', gnd: '#272c36', road: '#424754', roadHi: '#525866', roadDk: '#343842', prop: 'pipes', amb: 'steam' },
    glacier:      { sky: ['#12223b', '#2b5582', '#8ac4de'], sun: '#ebfcff', far: '#477299', mid: '#3d6f96', midHi: '#9ad6ed', gnd: '#436987', road: '#769cb5', roadHi: '#8fb4cc', roadDk: '#5f8299', prop: 'crystals', amb: 'snow' },
    desert:       { sky: ['#241630', '#823c31', '#d99857'], sun: '#ffe896', far: '#6e3d38', mid: '#6e422e', midHi: '#b87d44', gnd: '#6b4d30', road: '#8c6943', roadHi: '#9e7a52', roadDk: '#735535', prop: 'pillars', amb: 'dust' },
    astral:       { sky: ['#0b1024', '#1c2952', '#425e99'], sun: '#fff9cc', far: '#233261', mid: '#243563', midHi: '#c9a853', gnd: '#1c2540', road: '#364161', roadHi: '#455278', roadDk: '#29324d', prop: 'stars', amb: 'star' },
    ev_spring:    { sky: ['#232245', '#5b487d', '#deb2c2'], sun: '#fff5de', far: '#5c4e7a', mid: '#6e4560', midHi: '#eb9eb5', gnd: '#2f4537', road: '#695c51', roadHi: '#7a6c60', roadDk: '#544940', prop: 'sakura', amb: 'sakura' },
    ev_summer:    { sky: ['#143f70', '#297cb8', '#89cde6'], sun: '#fff5a6', far: '#2c76ab', mid: '#2287a8', midHi: '#7adcd6', gnd: '#8c774d', road: '#a89262', roadHi: '#bda673', roadDk: '#8f7b50', prop: 'palms', amb: 'spark' },
    ev_autumn:    { sky: ['#181029', '#422054', '#a34831'], sun: '#ffe678', far: '#3a1f4c', mid: '#3b1f47', midHi: '#c9682a', gnd: '#2b202e', road: '#473642', roadHi: '#574351', roadDk: '#382a34', prop: 'lanterns', amb: 'ember' },
    ev_winter:    { sky: ['#0e1830', '#1d3661', '#547aa8'], sun: '#fff8d6', far: '#2a4369', mid: '#264263', midHi: '#c7dff2', gnd: '#536c85', road: '#7b94ad', roadHi: '#91abc4', roadDk: '#647b91', prop: 'pines', amb: 'snow' },
    ev_school:    { sky: ['#1d3d6e', '#467dbd', '#9dc2e0'], sun: '#fff9d1', far: '#527094', mid: '#4b596e', midHi: '#cfc3b0', gnd: '#365238', road: '#5d6470', roadHi: '#6e7685', roadDk: '#4b515c', prop: 'school', amb: 'sakura' },
    ev_martial:   { sky: ['#221916', '#6e3723', '#c98547'], sun: '#ffec94', far: '#5c3324', mid: '#5e3523', midHi: '#ba9761', gnd: '#523b28', road: '#785d40', roadHi: '#8a6c4c', roadDk: '#614b33', prop: 'banners', amb: 'dust' },
    ev_onsen:     { sky: ['#151c2e', '#2e4663', '#7f9cb0'], sun: '#fff1c7', far: '#354b63', mid: '#364859', midHi: '#cedde6', gnd: '#353e47', road: '#544b42', roadHi: '#63594f', roadDk: '#423b34', prop: 'onsen', amb: 'steam' },
    ev_thief:     { sky: ['#0b0c1c', '#1f1a40', '#442e63'], sun: '#f5edff', far: '#241e47', mid: '#231c42', midHi: '#bf9b4b', gnd: '#1b192b', road: '#312f45', roadHi: '#3e3c57', roadDk: '#242236', prop: 'clock', amb: 'star' },
    tower_1:      { sky: ['#0c1c30', '#1a3d63', '#4276a1'], sun: '#b5f0ff', far: '#214569', mid: '#204569', midHi: '#62b3d4', gnd: '#1b3042', road: '#304c66', roadHi: '#3c5e7d', roadDk: '#243a4f', prop: 'pillars', amb: 'spark' },
    tower_2:      { sky: ['#22110f', '#542119', '#994628'], sun: '#ffbf66', far: '#471e18', mid: '#4d231a', midHi: '#c48141', gnd: '#2e1d1a', road: '#4a2f28', roadHi: '#593931', roadDk: '#3b241f', prop: 'pipes', amb: 'ember' },
    tower_3:      { sky: ['#0b0814', '#201333', '#472157'], sun: '#e08cff', far: '#24163b', mid: '#28183d', midHi: '#8e48b5', gnd: '#191226', road: '#2c203d', roadHi: '#38294f', roadDk: '#21182e', prop: 'crystals', amb: 'star' },
    raid_fire:    { sky: ['#1c0808', '#541310', '#b3381b'], sun: '#ffd266', far: '#42120f', mid: '#471510', midHi: '#e66526', gnd: '#261312', road: '#42201c', roadHi: '#522823', roadDk: '#331815', prop: 'crystals', amb: 'ember' },
    raid_water:   { sky: ['#061524', '#0f3857', '#267294'], sun: '#8ff5ff', far: '#11334d', mid: '#12405c', midHi: '#4ebfd1', gnd: '#0e2636', road: '#1c4259', roadHi: '#24526e', roadDk: '#143142', prop: 'pillars', amb: 'spark' },
    raid_wind:    { sky: ['#0a2019', '#1a4f40', '#489978'], sun: '#c4ffe0', far: '#1b4739', mid: '#1c5442', midHi: '#6ed9a2', gnd: '#163028', road: '#2b5245', roadHi: '#366354', roadDk: '#203d33', prop: 'trees', amb: 'leaf' },
    raid_light:   { sky: ['#1c1910', '#544723', '#a89045'], sun: '#ffffe0', far: '#4a3f20', mid: '#4f4220', midHi: '#e8d278', gnd: '#332d1f', road: '#544c35', roadHi: '#665c41', roadDk: '#423c29', prop: 'stars', amb: 'star' },
    raid_dark:    { sky: ['#070510', '#1b0f30', '#421b54'], sun: '#d96bff', far: '#201238', mid: '#211236', midHi: '#9e44cf', gnd: '#140e1f', road: '#261a38', roadHi: '#32224a', roadDk: '#1b1229', prop: 'pillars', amb: 'star' },
    raid_neutral: { sky: ['#10141e', '#283042', '#525e78'], sun: '#f2f6ff', far: '#283042', mid: '#2c354a', midHi: '#aebad1', gnd: '#1f2533', road: '#3a4254', roadHi: '#475166', roadDk: '#2c3342', prop: 'stars', amb: 'spark' },
    assault_phys: { sky: ['#101f33', '#284c78', '#6da8cf'], sun: '#e0f8ff', far: '#2d4c73', mid: '#2f5680', midHi: '#93cce8', gnd: '#20354d', road: '#3a597a', roadHi: '#476b91', roadDk: '#2d455e', prop: 'crystals', amb: 'spark' },
    assault_mag:  { sky: ['#14161d', '#2e3340', '#5c524e'], sun: '#ffbf75', far: '#2e323d', mid: '#343947', midHi: '#9e583b', gnd: '#23262e', road: '#3d414d', roadHi: '#4b505e', roadDk: '#30333d', prop: 'pipes', amb: 'ember' },
    assault_cc:   { sky: ['#0a1917', '#1a3d38', '#3a7567'], sun: '#b8ffdf', far: '#1b3b36', mid: '#1f4740', midHi: '#6ad9ad', gnd: '#162b27', road: '#294a43', roadHi: '#345c53', roadDk: '#1e3631', prop: 'banners', amb: 'leaf' },
    arena:        { sky: ['#181529', '#452e4a', '#965646'], sun: '#ffe6a3', far: '#402c47', mid: '#423042', midHi: '#c49b4b', gnd: '#382f2b', road: '#5e5046', roadHi: '#6e5e52', roadDk: '#4a3f37', prop: 'banners', amb: 'dust' }
  };

  var TILE_W = 240;
  var MID_W = 480; // Wide 480px panorama layer so buildings/landmarks NEVER visibly repeat side-by-side inside 380px viewport!
  var cache = Object.create(null);

  // Maps all 27 themes to 16 bespoke Asset Studio v2.3.0 seamless ground strips (240x96 each in ground_tiles_atlas.png)
  var GROUND_IDX = {
    frontier: 0, crimson: 1, steam: 2, glacier: 3, desert: 4, astral: 5,
    ev_spring: 6, ev_summer: 7, ev_autumn: 8, ev_winter: 9,
    ev_school: 10, ev_martial: 11, ev_onsen: 12, ev_thief: 13,
    tower_1: 3, tower_2: 14, tower_3: 13,
    raid_fire: 14, raid_water: 15, raid_wind: 0, raid_light: 5, raid_dark: 14, raid_neutral: 15,
    assault_phys: 15, assault_mag: 2, assault_cc: 11, arena: 11
  };

  function hexRgb(col) {
    if (col && col.charAt(0) === '#') {
      var n = parseInt(col.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var m = col && col.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    return m ? [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)] : [0, 0, 0];
  }
  function toHex2(v) {
    var c = Math.max(0, Math.min(255, v | 0));
    return (c < 16 ? '0' : '') + c.toString(16);
  }
  function mixHex(a, b, t) {
    var ca = hexRgb(a), cb = hexRgb(b);
    var r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
    var g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
    var bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
    return '#' + toHex2(r) + toHex2(g) + toHex2(bl);
  }
  function fillEll(ctx, cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      var ny = (y - cy) / Math.max(0.5, ry);
      if (ny * ny > 1) continue;
      var dx = Math.floor(rx * Math.sqrt(1 - ny * ny));
      ctx.fillRect(Math.round(cx - dx), y, dx * 2 + 1, 1);
    }
  }
  function wrapEll(ctx, cx, cy, rx, ry, col, span) {
    var w = span || TILE_W;
    fillEll(ctx, cx, cy, rx, ry, col);
    if (cx - rx < 0) fillEll(ctx, cx + w, cy, rx, ry, col);
    if (cx + rx >= w) fillEll(ctx, cx - w, cy, rx, ry, col);
  }
  function paintCanopy(ctx, cx, cy, rx, ry, dk, mid, hi, span) {
    var w = span || MID_W;
    // Organic sculpted pixel foliage cluster with scalloped leaf tufts & highlight dapple (ZERO flat rectangle trees!)
    wrapEll(ctx, cx + 2, cy + 2, rx, ry * 0.88, dk, w);
    wrapEll(ctx, cx - rx * 0.52, cy + 2, rx * 0.58, ry * 0.66, dk, w);
    wrapEll(ctx, cx + rx * 0.52, cy + 2, rx * 0.56, ry * 0.62, dk, w);
    wrapEll(ctx, cx, cy - ry * 0.14, rx * 0.72, ry * 0.76, dk, w);
    wrapEll(ctx, cx, cy, rx * 0.90, ry * 0.78, mid, w);
    wrapEll(ctx, cx - rx * 0.44, cy - 1, rx * 0.50, ry * 0.56, mid, w);
    wrapEll(ctx, cx + rx * 0.44, cy, rx * 0.46, ry * 0.50, mid, w);
    wrapEll(ctx, cx - rx * 0.08, cy - ry * 0.30, rx * 0.54, ry * 0.50, mid, w);
    wrapEll(ctx, cx - rx * 0.28, cy - ry * 0.38, rx * 0.48, ry * 0.34, hi, w);
    wrapEll(ctx, cx + rx * 0.16, cy - ry * 0.28, rx * 0.32, ry * 0.24, hi, w);
    wrapEll(ctx, cx - rx * 0.54, cy - ry * 0.12, rx * 0.22, ry * 0.20, hi, w);
    // Crisp dark leaf underside notches for classic HD-2D texture
    ctx.fillStyle = dk;
    ctx.fillRect(Math.round(cx - rx * 0.22), Math.round(cy + ry * 0.18), 3, 2);
    ctx.fillRect(Math.round(cx + rx * 0.18), Math.round(cy + ry * 0.10), 3, 2);
    ctx.fillStyle = hi;
    ctx.fillRect(Math.round(cx - rx * 0.38), Math.round(cy - ry * 0.48), 2, 2);
    ctx.fillRect(Math.round(cx + rx * 0.04), Math.round(cy - ry * 0.42), 2, 1);
  }

  function buildThemeCache(theme, h) {
    var gImg = IKAI.ASSETS && IKAI.ASSETS.images && IKAI.ASSETS.images.ground_tiles;
    var hasGT = Boolean(gImg && gImg.width >= 240);
    var key = theme + '@' + h + (hasGT ? '@gt' : '');
    if (cache[key]) return cache[key];
    var p = PALETTES[theme] || PALETTES.frontier;
    // v3.4: slightly raised horizon/roadTop so ALL 4-unit rows run squarely inside the paved road with clean bar clearance!
    var horizon = Math.floor(h * 0.48);
    var roadTop = Math.floor(h * 0.52);

    // 1. Smooth 16-band interpolated sky gradient (NO harsh dashed horizontal seams!)
    var skyC = document.createElement('canvas');
    skyC.width = TILE_W; skyC.height = h;
    var sc = skyC.getContext('2d');
    var bands = 16;
    var bh = Math.ceil(horizon / bands);
    for (var b = 0; b < bands; b++) {
      var t = b / (bands - 1);
      sc.fillStyle = t < 0.5 ? mixHex(p.sky[0], p.sky[1], t * 2) : mixHex(p.sky[1], p.sky[2], (t - 0.5) * 2);
      sc.fillRect(0, b * bh, TILE_W, bh + 1);
    }
    // Soft stars in upper sky only
    var isBright = (theme === 'ev_school' || theme === 'ev_summer' || theme === 'glacier');
    if (!isBright) {
      for (var st = 0; st < 20; st++) {
        sc.fillStyle = st % 3 === 0 ? 'rgba(255,248,220,0.75)' : 'rgba(255,248,220,0.38)';
        var sx = (st * 41 + 11) % TILE_W;
        var sy = (st * 17 + 5) % Math.max(18, Math.floor(horizon * 0.55));
        sc.fillRect(sx, sy, (st % 7 === 0) ? 2 : 1, 1);
      }
    }
    // Soft distant pixel clouds baked into sky
    var clCol = mixHex(p.sky[2], '#ffffff', 0.28);
    var clSh = mixHex(p.sky[1], p.sky[2], 0.55);
    var clouds = [[36, 42, 22, 5], [128, 34, 28, 6], [202, 48, 20, 4]];
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci];
      wrapEll(sc, cl[0], cl[1] + 2, cl[2], cl[3] * 0.75, clSh);
      wrapEll(sc, cl[0] - 4, cl[1], cl[2] * 0.82, cl[3], clCol);
      wrapEll(sc, cl[0] + 6, cl[1] - 1, cl[2] * 0.55, cl[3] * 0.85, clCol);
    }
    // Soft transition embankment between midground horizon and natural 2.5D road top
    var seamH = Math.max(2, roadTop - horizon + 2);
    for (var sy2 = 0; sy2 < seamH; sy2++) {
      var st2 = sy2 / Math.max(1, seamH - 1);
      sc.fillStyle = mixHex(mixHex(p.mid, p.far, 0.35), p.gnd, st2);
      sc.fillRect(0, horizon + sy2, TILE_W, 1);
    }
    sc.fillStyle = p.gnd;
    sc.fillRect(0, roadTop, TILE_W, h - roadTop);

    // 2. Far parallax layer: two atmospheric-perspective ridge lines + horizon haze band!
    var farC = document.createElement('canvas');
    farC.width = TILE_W; farC.height = h;
    var fc = farC.getContext('2d');
    var ultraFar = mixHex(p.far, p.sky[2], 0.54);
    var midFar = mixHex(p.far, p.sky[2], 0.26);
    var farLit = mixHex(midFar, p.sun, 0.16);
    // Ultra-far soft peaks (seamless at x=0 and x=240)
    for (var x = 0; x < TILE_W; x++) {
      var a = (x / TILE_W) * Math.PI * 2;
      var h1 = Math.round(24 + Math.sin(a * 2 + 0.4) * 11 + Math.cos(a * 3 - 0.6) * 7 + Math.sin(a * 5) * 3);
      fc.fillStyle = ultraFar;
      fc.fillRect(x, horizon - h1, 1, h1 + 2);
    }
    // Secondary mountain ridge with subtle smooth sunlit slopes (no harsh diagonal stray lines!)
    for (var x2 = 0; x2 < TILE_W; x2++) {
      var a2 = (x2 / TILE_W) * Math.PI * 2;
      var h2 = Math.round(16 + Math.sin(a2 * 3 + 1.8) * 8 + Math.cos(a2 * 4 + 0.3) * 5);
      var slope = Math.cos(a2 * 3 + 1.8) * 3 - Math.sin(a2 * 4 + 0.3) * 2;
      fc.fillStyle = midFar;
      fc.fillRect(x2, horizon - h2, 1, h2 + 4);
      if (slope > 1.35) {
        fc.fillStyle = mixHex(midFar, farLit, 0.55);
        fc.fillRect(x2, horizon - h2, 1, 2);
      }
    }
    // Gentle atmospheric haze along mountain base
    fc.fillStyle = mixHex(p.sky[2], p.far, 0.35);
    fc.globalAlpha = 0.28;
    fc.fillRect(0, horizon - 5, TILE_W, 7);
    fc.globalAlpha = 1;

    // 3. Mid parallax layer: wide 480px non-repeating sculpted theme panorama
    var midC = document.createElement('canvas');
    midC.width = MID_W; midC.height = h;
    var mc = midC.getContext('2d');
    drawMidProps(mc, p, horizon);

    // 4. Bespoke seamless ground strip from Asset Studio v2.3.0 Map Editor (ground_tiles_atlas.png, 16 variants!)
    var gndC = document.createElement('canvas');
    gndC.width = TILE_W; gndC.height = h - roadTop;
    var gc = gndC.getContext('2d');
    var gh = gndC.height;
    gc.imageSmoothingEnabled = false;
    if (hasGT) {
      var gi = Object.prototype.hasOwnProperty.call(GROUND_IDX, theme) ? GROUND_IDX[theme] : 0;
      gc.drawImage(gImg, 0, gi * 96, 240, 96, 0, 0, TILE_W, gh);
      // Ultra-light atmospheric veil so v3.3 natural 2.5D depth roads stay crisp while sprites pop cleanly!
      gc.fillStyle = p.roadDk;
      gc.globalAlpha = 0.06;
      gc.fillRect(0, 0, TILE_W, gh);
      // Gentle ground-horizon contact blending at very top 3px of road strip
      gc.fillStyle = mixHex(p.sky[2], p.far, 0.45);
      gc.globalAlpha = 0.16;
      gc.fillRect(0, 0, TILE_W, 2);
      gc.globalAlpha = 1;
    } else {
      var grassHi = mixHex(p.gnd, p.midHi, 0.28);
      gc.fillStyle = p.gnd;
      gc.fillRect(0, 0, TILE_W, gh);
      gc.fillStyle = p.roadDk;
      gc.fillRect(0, 7, TILE_W, Math.max(36, gh - 16));
      gc.fillStyle = p.road;
      gc.fillRect(0, 9, TILE_W, Math.max(32, gh - 20));
      gc.fillStyle = grassHi;
      for (var gx = 0; gx < TILE_W; gx += 8) gc.fillRect(gx, 2, 2, 3);
    }

    var entry = { sky: skyC, far: farC, mid: midC, gnd: gndC, p: p, horizon: horizon, roadTop: roadTop };
    var cKeys = Object.keys(cache);
    if (cKeys.length > 10) delete cache[cKeys[0]];
    cache[key] = entry;
    return entry;
  }

  function drawMidProps(mc, p, hy) {
    var k;
    var trk = '#3b2b24', trkHi = '#543f35';
    var midDk = mixHex(p.mid, '#0c101a', 0.35);
    var litCap = mixHex(p.midHi, p.sun, 0.25);

    // Subtle rolling low bush strip behind every outdoor scene to unify horizon (full 480px panorama)
    for (k = 0; k < 20; k++) {
      wrapEll(mc, k * 24 + 12, hy + 1, 16, 6 + ((k * 5) % 4) * 2, midDk, MID_W);
      wrapEll(mc, k * 24 + 9, hy - 1, 11, 4 + ((k * 3) % 3) * 1.5, p.mid, MID_W);
    }

    if (p.prop === 'torii') {
      // Non-repeating 480px castle town: Grand vermilion torii + white-plaster machiya + lantern shrine + varied maple trees!
      var mTrees = [[22, 14, 18], [156, 17, 22], [308, 13, 16], [438, 18, 22]];
      for (k = 0; k < mTrees.length; k++) {
        var mt = mTrees[k];
        mc.fillStyle = trk; mc.fillRect(mt[0] - 2, hy - mt[2], 5, mt[2] + 2);
        mc.fillStyle = trkHi; mc.fillRect(mt[0] - 1, hy - mt[2], 2, mt[2]);
        paintCanopy(mc, mt[0], hy - mt[2] - 7, mt[1], Math.round(mt[1] * 0.72), midDk, p.mid, p.midHi, MID_W);
      }
      // Grand Torii (left)
      var tx = 66;
      mc.fillStyle = '#241418';
      mc.fillRect(tx - 1, hy - 37, 7, 39); mc.fillRect(tx + 37, hy - 37, 7, 39);
      mc.fillStyle = p.midHi;
      mc.fillRect(tx, hy - 36, 5, 38); mc.fillRect(tx + 38, hy - 36, 5, 38);
      mc.fillRect(tx - 9, hy - 39, 61, 4); mc.fillRect(tx - 5, hy - 29, 53, 3);
      mc.fillStyle = '#1e1118';
      mc.fillRect(tx - 12, hy - 41, 67, 2);
      mc.fillRect(tx + 19, hy - 35, 5, 6);
      mc.fillStyle = '#e8c468'; mc.fillRect(tx + 20, hy - 34, 3, 4);
      // White-walled Castle-Town Storehouses (center-right)
      mc.fillStyle = '#332028'; mc.fillRect(198, hy - 30, 82, 32);
      mc.fillStyle = '#d9c7b8'; mc.fillRect(202, hy - 26, 74, 26);
      mc.fillStyle = '#472a30'; mc.fillRect(202, hy - 10, 74, 10);
      mc.fillStyle = '#261a24';
      mc.beginPath(); mc.moveTo(192, hy - 27); mc.lineTo(239, hy - 42); mc.lineTo(286, hy - 27); mc.fill();
      mc.fillStyle = '#f2cc70';
      mc.fillRect(212, hy - 21, 10, 7); mc.fillRect(234, hy - 21, 10, 7); mc.fillRect(256, hy - 21, 10, 7);
      // Small secondary torii & stone lantern (far right)
      mc.fillStyle = '#7a6c6e'; mc.fillRect(334, hy - 16, 4, 18); mc.fillRect(331, hy - 19, 10, 4);
      mc.fillStyle = '#ffe082'; mc.fillRect(334, hy - 18, 4, 2);
      var tx2 = 362;
      mc.fillStyle = p.midHi;
      mc.fillRect(tx2, hy - 28, 4, 30); mc.fillRect(tx2 + 28, hy - 28, 4, 30);
      mc.fillRect(tx2 - 6, hy - 31, 44, 3); mc.fillRect(tx2 - 3, hy - 23, 38, 2);
    } else if (p.prop === 'pipes') {
      mc.fillStyle = midDk; mc.fillRect(0, hy - 13, MID_W, 5);
      mc.fillStyle = p.midHi; mc.fillRect(0, hy - 12, MID_W, 2);
      var pHeights = [30, 44, 26, 38, 48, 28, 40, 32];
      for (k = 0; k < 8; k++) {
        var px = k * 60 + 10 + (k % 3) * 4;
        var ph = pHeights[k];
        if (k === 2 || k === 6) {
          // Brass pressure tank & crane silhouette for variety!
          mc.fillStyle = midDk; mc.fillRect(px - 6, hy - 26, 28, 28);
          mc.fillStyle = p.mid; mc.fillRect(px - 4, hy - 24, 24, 26);
          mc.fillStyle = p.midHi; mc.fillRect(px - 4, hy - 18, 24, 3); mc.fillRect(px - 4, hy - 8, 24, 2);
          wrapEll(mc, px + 8, hy - 25, 11, 5, p.mid, MID_W);
          continue;
        }
        mc.fillStyle = midDk; mc.fillRect(px - 1, hy - ph, 13, ph + 2);
        mc.fillStyle = p.mid; mc.fillRect(px, hy - ph, 11, ph + 2);
        mc.fillStyle = p.midHi;
        mc.fillRect(px + 2, hy - ph + 4, 3, ph - 6);
        mc.fillRect(px - 3, hy - ph, 17, 4);
        mc.fillRect(px - 2, hy - Math.round(ph * 0.5), 15, 3);
        wrapEll(mc, px + 6, hy - ph - 6, 7 + (k % 2) * 2, 4, 'rgba(218,224,235,0.42)', MID_W);
        wrapEll(mc, px + 11, hy - ph - 10, 5, 3, 'rgba(235,240,248,0.28)', MID_W);
      }
    } else if (p.prop === 'crystals') {
      var cSpec = [[16,24,7],[52,38,9],[94,20,6],[132,33,8],[178,42,10],[220,25,7],[262,36,8],[306,22,6],[344,44,10],[392,29,7],[436,35,9]];
      for (k = 0; k < cSpec.length; k++) {
        var cx = cSpec[k][0], ch = cSpec[k][1], cw = cSpec[k][2];
        mc.fillStyle = midDk;
        mc.beginPath(); mc.moveTo(cx - cw, hy + 2); mc.lineTo(cx, hy - ch); mc.lineTo(cx + cw + 1, hy + 2); mc.fill();
        mc.fillStyle = p.mid;
        mc.beginPath(); mc.moveTo(cx - cw + 2, hy + 2); mc.lineTo(cx, hy - ch); mc.lineTo(cx + 3, hy + 2); mc.fill();
        mc.fillStyle = p.midHi;
        mc.beginPath(); mc.moveTo(cx - cw + 3, hy + 2); mc.lineTo(cx, hy - ch); mc.lineTo(cx, hy + 2); mc.fill();
      }
    } else if (p.prop === 'pillars') {
      // Ruined colonnade with lintel arch + varied intact & broken pillars
      mc.fillStyle = midDk; mc.fillRect(14, hy - 42, 78, 5);
      mc.fillStyle = p.midHi; mc.fillRect(16, hy - 41, 74, 2);
      var pXs = [18, 76, 138, 198, 258, 318, 376, 434];
      var pHs = [38, 38, 22, 36, 16, 40, 27, 34];
      for (k = 0; k < pXs.length; k++) {
        var lx = pXs[k], ph2 = pHs[k];
        mc.fillStyle = midDk; mc.fillRect(lx - 1, hy - ph2, 14, ph2 + 2);
        mc.fillStyle = p.mid; mc.fillRect(lx, hy - ph2, 11, ph2 + 2);
        mc.fillStyle = p.midHi; mc.fillRect(lx + 2, hy - ph2 + 3, 3, Math.max(4, ph2 - 5));
        mc.fillRect(lx - 3, hy - 3, 18, 4);
        if (ph2 >= 34) mc.fillRect(lx - 3, hy - ph2 - 2, 18, 4);
      }
    } else if (p.prop === 'school') {
      // Hoshigaoka Academy 480px non-repeating panorama:
      // [Left] Main Clock-Tower Building + rooftop safety fence + entrance canopy
      // [Center] Courtyard grand sakura tree + walkway arch + notice board
      // [Right] Vaulted-roof Gymnasium + utility pole + stone school gate + smaller sakura tree!
      // 1) Low brick perimeter wall & hedge line
      mc.fillStyle = '#5c4b42'; mc.fillRect(0, hy - 7, MID_W, 9);
      mc.fillStyle = '#786256'; mc.fillRect(0, hy - 7, MID_W, 2);
      // 2) Main Building (x=14..152)
      mc.fillStyle = midDk; mc.fillRect(14, hy - 40, 140, 42);
      mc.fillStyle = p.midHi; mc.fillRect(16, hy - 38, 136, 40);
      mc.fillStyle = mixHex(p.midHi, '#ffffff', 0.28); mc.fillRect(16, hy - 37, 136, 2);
      mc.fillStyle = p.mid; mc.fillRect(12, hy - 43, 144, 5);
      // Rooftop fence rails
      mc.fillStyle = '#758599'; mc.fillRect(16, hy - 46, 56, 1); mc.fillRect(96, hy - 46, 56, 1);
      for (var rf = 18; rf <= 150; rf += 8) {
        if (rf > 70 && rf < 96) continue;
        mc.fillRect(rf, hy - 46, 1, 3);
      }
      // Classroom windows (2 floors, crisp sky reflection)
      for (var w = 0; w < 6; w++) {
        var wx = 24 + w * 21;
        mc.fillStyle = '#315780';
        mc.fillRect(wx, hy - 32, 13, 10);
        mc.fillStyle = '#8cc5f0'; mc.fillRect(wx + 1, hy - 31, 4, 4); mc.fillRect(wx + 6, hy - 31, 2, 2);
        mc.fillStyle = '#b8ad9c'; mc.fillRect(wx - 1, hy - 22, 15, 1);
        if (w !== 2 && w !== 3) {
          mc.fillStyle = '#315780'; mc.fillRect(wx, hy - 17, 13, 10);
          mc.fillStyle = '#8cc5f0'; mc.fillRect(wx + 1, hy - 16, 4, 4);
        }
      }
      // Entrance canopy & glass doors
      mc.fillStyle = '#2d4563'; mc.fillRect(68, hy - 15, 32, 15);
      mc.fillStyle = '#7eb2de'; mc.fillRect(72, hy - 13, 9, 12); mc.fillRect(87, hy - 13, 9, 12);
      mc.fillStyle = '#475569'; mc.fillRect(63, hy - 18, 42, 3);
      // Clock tower gable
      mc.fillStyle = midDk; mc.fillRect(73, hy - 54, 22, 12);
      mc.fillStyle = p.mid; mc.fillRect(74, hy - 53, 20, 11);
      mc.beginPath(); mc.moveTo(71, hy - 53); mc.lineTo(84, hy - 60); mc.lineTo(97, hy - 53); mc.fill();
      fillEll(mc, 84, hy - 47, 5.2, 5.2, '#f2cf66');
      fillEll(mc, 84, hy - 47, 3.6, 3.6, '#fffcf2');
      mc.fillStyle = '#1f2838'; mc.fillRect(83, hy - 50, 1, 3); mc.fillRect(83, hy - 47, 3, 1);

      // 3) Grand Courtyard Sakura (x=196) + covered walkway (x=218..252) + wooden notice board
      mc.fillStyle = '#5c6b7d'; mc.fillRect(154, hy - 16, 116, 2); // slim skywalk behind tree
      mc.fillStyle = '#455161'; mc.fillRect(172, hy - 14, 2, 14); mc.fillRect(232, hy - 14, 2, 14);
      mc.fillStyle = trk; mc.fillRect(191, hy - 22, 7, 24);
      mc.fillRect(186, hy - 24, 6, 3); mc.fillRect(196, hy - 25, 6, 3); // branched limbs!
      mc.fillStyle = trkHi; mc.fillRect(192, hy - 22, 2, 22);
      paintCanopy(mc, 194, hy - 32, 22, 13, '#8a4c64', '#e396b0', '#ffdfea', MID_W);
      // Courtyard green bench & notice board
      mc.fillStyle = '#4f3a2c'; mc.fillRect(238, hy - 15, 2, 15); mc.fillRect(252, hy - 15, 2, 15);
      mc.fillStyle = '#335c46'; mc.fillRect(236, hy - 17, 20, 9);
      mc.fillStyle = '#f5eedc'; mc.fillRect(238, hy - 15, 6, 5); mc.fillRect(247, hy - 14, 5, 4);

      // 4) Vaulted-Roof Gymnasium (x=270..366) — totally distinct silhouette from Main Building!
      mc.fillStyle = midDk; mc.fillRect(270, hy - 29, 98, 31);
      mc.fillStyle = '#bfc2bd'; mc.fillRect(272, hy - 27, 94, 29);
      mc.fillStyle = '#9aa19e'; mc.fillRect(272, hy - 12, 94, 12);
      // Curved barrel roof
      mc.fillStyle = '#3d5469';
      for (var gx = 0; gx < 102; gx++) {
        var gn = (gx - 51) / 51;
        var gh = Math.round(11 * Math.sqrt(Math.max(0, 1 - gn * gn)));
        mc.fillRect(268 + gx, hy - 28 - gh, 1, gh + 2);
      }
      mc.fillStyle = '#5f7c96'; mc.fillRect(284, hy - 37, 70, 2);
      // High clerestory gym windows
      for (var gw = 0; gw < 5; gw++) {
        mc.fillStyle = '#3b648c'; mc.fillRect(280 + gw * 17, hy - 24, 11, 6);
        mc.fillStyle = '#9fd1f5'; mc.fillRect(281 + gw * 17, hy - 23, 4, 2);
      }
      mc.fillStyle = '#4f5d6b'; mc.fillRect(309, hy - 11, 20, 11);

      // 5) Stone School Gate + Utility Pole + Secondary Sakura (x=384..468)
      mc.fillStyle = '#474f5c'; mc.fillRect(382, hy - 50, 2, 52); mc.fillRect(376, hy - 46, 14, 2);
      mc.fillStyle = '#9c9286'; mc.fillRect(398, hy - 19, 8, 21); mc.fillRect(426, hy - 19, 8, 21);
      mc.fillStyle = '#f0cf6e'; mc.fillRect(400, hy - 16, 4, 4); // brass school plaque
      mc.fillStyle = '#3c4654'; mc.fillRect(406, hy - 14, 20, 1); mc.fillRect(406, hy - 8, 20, 1);
      mc.fillStyle = trk; mc.fillRect(452, hy - 17, 5, 19);
      mc.fillStyle = trkHi; mc.fillRect(453, hy - 17, 2, 17);
      paintCanopy(mc, 454, hy - 25, 16, 10, '#8a4c64', '#e8a2b8', '#ffe4ee', MID_W);
    } else if (p.prop === 'sakura') {
      var sPos = [[24,20,21],[82,16,17],[142,22,23],[204,15,16],[262,21,22],[326,17,19],[388,23,22],[446,16,18]];
      for (k = 0; k < sPos.length; k++) {
        var sx = sPos[k][0], sr = sPos[k][1], sth = sPos[k][2];
        mc.fillStyle = trk; mc.fillRect(sx - 3, hy - sth, 6, sth + 2);
        mc.fillStyle = trkHi; mc.fillRect(sx - 2, hy - sth, 2, sth);
        paintCanopy(mc, sx, hy - sth - 8, sr, Math.round(sr * 0.65), '#693c57', '#d989a6', '#ffdbe8', MID_W);
      }
    } else if (p.prop === 'palms') {
      mc.fillStyle = '#1b739c'; mc.fillRect(0, hy - 8, MID_W, 10);
      mc.fillStyle = 'rgba(205,248,255,0.55)';
      for (k = 0; k < 16; k++) mc.fillRect(k * 30 + (k % 3) * 5, hy - 5, 14 + (k % 2) * 5, 1);
      // Distant sailboat on right half for non-repeating horizon charm!
      mc.fillStyle = '#6e4326'; mc.fillRect(298, hy - 9, 14, 3);
      mc.fillStyle = '#fff9eb';
      mc.beginPath(); mc.moveTo(305, hy - 21); mc.lineTo(305, hy - 10); mc.lineTo(312, hy - 10); mc.fill();
      var pArr = [26, 118, 214, 344, 428];
      for (k = 0; k < pArr.length; k++) {
        var bx2 = pArr[k];
        var segs = 7 + (k % 3);
        var lean = (k % 2 === 0) ? 1 : -1;
        for (var seg = 0; seg < segs; seg++) {
          mc.fillStyle = seg % 2 ? '#6e4c30' : '#573b24';
          mc.fillRect(bx2 + Math.round(Math.sin(seg * 0.35) * 3 * lean), hy - seg * 4 - 4, 5, 5);
        }
        var topX = bx2 + 2 + lean * 2, topY = hy - segs * 4 - 3;
        wrapEll(mc, topX - 11, topY + 2, 11, 3, '#216b49', MID_W);
        wrapEll(mc, topX + 12, topY + 2, 11, 3, '#216b49', MID_W);
        wrapEll(mc, topX - 8, topY - 2, 9, 3, '#399e6b', MID_W);
        wrapEll(mc, topX + 8, topY - 2, 9, 3, '#399e6b', MID_W);
        wrapEll(mc, topX, topY - 5, 8, 3, '#5bc48a', MID_W);
      }
    } else if (p.prop === 'clock') {
      // Non-repeating 480px moonlit phantom thief skyline: Grand Clock Tower + Mansard Museum + Gas Lamps + Twin Spires!
      var kx = 54;
      mc.fillStyle = midDk; mc.fillRect(kx - 2, hy - 48, 40, 50);
      mc.fillStyle = p.mid; mc.fillRect(kx, hy - 46, 36, 48);
      mc.beginPath(); mc.moveTo(kx - 5, hy - 46); mc.lineTo(kx + 18, hy - 64); mc.lineTo(kx + 41, hy - 46); mc.fill();
      fillEll(mc, kx + 18, hy - 29, 10, 10, p.midHi);
      fillEll(mc, kx + 18, hy - 29, 7.2, 7.2, '#191430');
      mc.fillStyle = '#ffe89e'; mc.fillRect(kx + 17, hy - 35, 2, 7); mc.fillRect(kx + 17, hy - 29, 5, 1);
      // Mansard-roof Grand Museum (center)
      mc.fillStyle = midDk; mc.fillRect(156, hy - 31, 112, 33);
      mc.fillStyle = p.mid; mc.fillRect(158, hy - 29, 108, 31);
      mc.fillStyle = '#181330';
      mc.beginPath(); mc.moveTo(152, hy - 29); mc.lineTo(166, hy - 40); mc.lineTo(258, hy - 40); mc.lineTo(272, hy - 29); mc.fill();
      mc.fillStyle = '#f2d37a';
      for (var mw = 0; mw < 5; mw++) mc.fillRect(168 + mw * 20, hy - 22, 8, 12);
      // Gothic cathedral twin spires (right)
      mc.fillStyle = midDk; mc.fillRect(334, hy - 38, 64, 40);
      mc.fillStyle = p.mid; mc.fillRect(336, hy - 36, 60, 38);
      mc.beginPath(); mc.moveTo(334, hy - 36); mc.lineTo(346, hy - 56); mc.lineTo(358, hy - 36); mc.fill();
      mc.beginPath(); mc.moveTo(374, hy - 36); mc.lineTo(386, hy - 56); mc.lineTo(398, hy - 36); mc.fill();
      fillEll(mc, 366, hy - 22, 6, 6, p.midHi);
      // Gas streetlamps
      var lamps = [122, 298, 434];
      for (k = 0; k < lamps.length; k++) {
        mc.fillStyle = '#18142b'; mc.fillRect(lamps[k], hy - 24, 2, 26);
        fillEll(mc, lamps[k] + 1, hy - 25, 3, 3, '#ffe89e');
      }
    } else if (p.prop === 'lanterns') {
      for (k = 0; k < 8; k++) {
        paintCanopy(mc, k * 60 + 24 + (k % 2) * 8, hy - 19 - (k % 3) * 3, 16 + (k % 2) * 4, 11, midDk, p.mid, mixHex(p.mid, p.midHi, 0.35), MID_W);
      }
      for (k = 0; k < 9; k++) {
        var lx2 = k * 53 + 18;
        mc.fillStyle = '#291a26'; mc.fillRect(lx2 + 3, hy - 28 - (k % 2) * 4, 2, 34);
        fillEll(mc, lx2 + 4, hy - 29 - (k % 2) * 4, 5, 6, '#e67c2c');
        fillEll(mc, lx2 + 3, hy - 30 - (k % 2) * 4, 2.5, 3.5, '#fff099');
      }
    } else if (p.prop === 'onsen') {
      // Non-repeating 480px hot-spring village: Main ryokan + bamboo open-air bath + pine + smaller tea inn!
      mc.fillStyle = '#473328'; mc.fillRect(20, hy - 30, 74, 32);
      mc.fillStyle = '#2b2220';
      mc.beginPath(); mc.moveTo(12, hy - 29); mc.lineTo(57, hy - 43); mc.lineTo(102, hy - 29); mc.fill();
      mc.fillStyle = '#f2cf7e';
      mc.fillRect(30, hy - 22, 12, 9); mc.fillRect(51, hy - 22, 12, 9); mc.fillRect(72, hy - 22, 12, 9);
      mc.fillStyle = '#9e382e'; mc.fillRect(46, hy - 10, 22, 7); // noren curtain
      // Bamboo fence open-air bath with rising steam
      mc.fillStyle = '#756642'; mc.fillRect(128, hy - 13, 86, 15);
      mc.fillStyle = '#52472d';
      for (var bf = 132; bf < 212; bf += 6) mc.fillRect(bf, hy - 13, 1, 15);
      wrapEll(mc, 152, hy - 19, 14, 7, 'rgba(220,236,248,0.45)', MID_W);
      wrapEll(mc, 182, hy - 24, 16, 8, 'rgba(220,236,248,0.38)', MID_W);
      // Pine tree
      mc.fillStyle = trk; mc.fillRect(246, hy - 22, 6, 24);
      paintCanopy(mc, 249, hy - 28, 17, 10, '#1f362d', '#2f5446', '#4c7a67', MID_W);
      // Two-story annex inn
      mc.fillStyle = '#4f3a2e'; mc.fillRect(298, hy - 36, 58, 38);
      mc.fillStyle = '#2b2220';
      mc.beginPath(); mc.moveTo(292, hy - 35); mc.lineTo(327, hy - 47); mc.lineTo(362, hy - 35); mc.fill();
      mc.fillRect(294, hy - 19, 66, 3);
      mc.fillStyle = '#f5d484';
      mc.fillRect(308, hy - 29, 11, 8); mc.fillRect(334, hy - 29, 11, 8);
      mc.fillRect(308, hy - 13, 11, 8); mc.fillRect(334, hy - 13, 11, 8);
      // Wooden steam chimney & boulder
      wrapEll(mc, 412, hy - 18, 15, 7, 'rgba(220,236,248,0.40)', MID_W);
      mc.fillStyle = '#473328'; mc.fillRect(436, hy - 26, 12, 28);
    } else if (p.prop === 'banners') {
      for (k = 0; k < 9; k++) {
        var fx = k * 53 + 14;
        var tall = (k % 3 === 1) ? 42 : 34;
        mc.fillStyle = trk; mc.fillRect(fx, hy - tall, 3, tall + 2);
        mc.fillStyle = k % 2 ? p.midHi : mixHex(p.midHi, p.sun, 0.22);
        mc.fillRect(fx + 3, hy - tall + 2, 14, 20);
        mc.fillStyle = p.mid; mc.fillRect(fx + 6, hy - tall + 8, 8, 8);
        mc.fillStyle = litCap; mc.fillRect(fx + 3, hy - tall + 2, 14, 2);
      }
    } else if (p.prop === 'stars') {
      for (k = 0; k < 8; k++) {
        var ax = k * 60 + 20 + (k % 2) * 8;
        var ah = 30 + (k % 3) * 8;
        mc.fillStyle = midDk; mc.fillRect(ax - 1, hy - ah, 10, ah + 2);
        mc.fillStyle = p.mid; mc.fillRect(ax, hy - ah + 1, 8, ah + 1);
        mc.fillStyle = p.midHi; mc.fillRect(ax - 3, hy - ah - 1, 14, 3);
        fillEll(mc, ax + 4, hy - ah - 10, 4 + (k % 2), 4 + (k % 2), p.midHi);
        fillEll(mc, ax + 4, hy - ah - 10, 2, 2, p.sun);
      }
    } else if (p.prop === 'pines') {
      for (k = 0; k < 11; k++) {
        var px2 = k * 43 + 18;
        var hOff = (k % 3) * 4;
        mc.fillStyle = trk; mc.fillRect(px2 - 2, hy - 10, 4, 12);
        for (var tier = 0; tier < 3; tier++) {
          var tw = 15 + (k % 2) * 2 - tier * 3, ty = hy - 10 - tier * (8 + Math.floor(hOff / 3));
          mc.fillStyle = tier === 2 ? p.midHi : p.mid;
          mc.beginPath(); mc.moveTo(px2 - tw, ty); mc.lineTo(px2, ty - 12 - (k % 2) * 2); mc.lineTo(px2 + tw, ty); mc.fill();
          mc.fillStyle = '#e0f0ff';
          mc.beginPath(); mc.moveTo(px2 - tw * 0.55, ty - 6); mc.lineTo(px2, ty - 12 - (k % 2) * 2); mc.lineTo(px2 + tw * 0.35, ty - 7); mc.fill();
        }
      }
    } else {
      // Frontier / Wind 480px varied rounded pixel forest + distant wooden signpost & stone cairn!
      mc.fillStyle = '#524034'; mc.fillRect(218, hy - 17, 2, 19); mc.fillRect(212, hy - 15, 14, 4);
      var fTrees = [[22,16,18],[68,13,14],[118,19,21],[168,14,16],[258,18,22],[306,13,15],[354,17,19],[402,20,23],[452,14,16]];
      for (k = 0; k < fTrees.length; k++) {
        var rx = fTrees[k][0], rad = fTrees[k][1], th2 = fTrees[k][2];
        mc.fillStyle = trk; mc.fillRect(rx - 3, hy - th2, 6, th2 + 2);
        mc.fillStyle = trkHi; mc.fillRect(rx - 2, hy - th2, 2, th2);
        paintCanopy(mc, rx, hy - th2 - Math.round(rad * 0.45), rad, Math.round(rad * 0.72), midDk, p.mid, p.midHi, MID_W);
        wrapEll(mc, rx - Math.round(rad * 0.25), hy - th2 - Math.round(rad * 0.74), Math.round(rad * 0.34), 3, litCap, MID_W);
      }
    }
  }

  // === v3.4: Dedicated 12-Unit Wide-Depth 2.5D Total Assault Arena Cache ===
  function isAssaultTheme(theme) {
    return theme === 'assault_phys' || theme === 'assault_mag' || theme === 'assault_cc';
  }

  function drawAssaultMid(mc, theme, p, hy) {
    var w = MID_W;
    var wallDk = mixHex(p.mid, '#090c14', 0.48);
    var wallMd = mixHex(p.mid, p.far, 0.25);
    var wallHi = mixHex(p.midHi, '#ffffff', 0.16);
    var trimCol = theme === 'assault_mag' ? '#d99e44' : (theme === 'assault_cc' ? '#7ce6b5' : '#9ee6ff');
    var glowCol = theme === 'assault_mag' ? '#ff9f40' : (theme === 'assault_cc' ? '#a6ffd6' : '#ccf6ff');

    // Distant grand colosseum arch wall spanning the entire 480px panorama
    var archSpan = 60;
    for (var ax = 0; ax < w; ax += archSpan) {
      // Main bastion pillar
      mc.fillStyle = wallDk;
      mc.fillRect(ax, hy - 34, 14, 36);
      mc.fillStyle = wallMd;
      mc.fillRect(ax + 1, hy - 33, 10, 35);
      mc.fillStyle = wallHi;
      mc.fillRect(ax + 1, hy - 33, 2, 33);
      // Pillar capital cap
      mc.fillStyle = wallHi;
      mc.fillRect(ax - 2, hy - 36, 18, 3);
      mc.fillStyle = wallDk;
      mc.fillRect(ax - 2, hy - 33, 18, 1);

      // Connecting vaulted archway curtain wall
      mc.fillStyle = wallDk;
      mc.fillRect(ax + 14, hy - 22, archSpan - 14, 24);
      mc.fillStyle = wallMd;
      mc.fillRect(ax + 14, hy - 20, archSpan - 14, 18);
      // Recessed gothic/colosseum arch opening
      var rx = ax + 21, rw = archSpan - 28;
      mc.fillStyle = mixHex(p.sky[2], p.far, 0.62);
      mc.fillRect(rx, hy - 15, rw, 15);
      fillEll(mc, rx + rw * 0.5, hy - 14, rw * 0.48, 6, mixHex(p.sky[2], p.far, 0.62));

      if (theme === 'assault_phys') {
        // Soaring Glacier Crystal Spires flanking every other bastion + frost braziers
        if ((ax / archSpan) % 2 === 0) {
          mc.fillStyle = '#366da3';
          mc.beginPath();
          mc.moveTo(ax + 1, hy - 36); mc.lineTo(ax + 7, hy - 64); mc.lineTo(ax + 13, hy - 36);
          mc.closePath(); mc.fill();
          mc.fillStyle = '#8ad6f5';
          mc.beginPath();
          mc.moveTo(ax + 2, hy - 36); mc.lineTo(ax + 7, hy - 64); mc.lineTo(ax + 7, hy - 36);
          mc.closePath(); mc.fill();
          mc.fillStyle = '#e8fbff';
          mc.fillRect(ax + 6, hy - 60, 1, 14);
        } else {
          // Glowing frost-fire brazier & royal ice banner
          mc.fillStyle = '#5c7c9e'; mc.fillRect(ax + 4, hy - 40, 6, 4);
          mc.fillStyle = glowCol; mc.fillRect(ax + 5, hy - 44, 4, 4);
          mc.fillStyle = '#ffffff'; mc.fillRect(ax + 6, hy - 43, 2, 2);
          mc.fillStyle = '#25528a'; mc.fillRect(ax + 4, hy - 29, 6, 16);
          mc.fillStyle = trimCol; mc.fillRect(ax + 6, hy - 26, 2, 10);
        }
      } else if (theme === 'assault_mag') {
        // Grand Brass Steam Foundry: giant gear-wheel silhouettes + smokestacks + furnace glows
        if ((ax / archSpan) % 2 === 0) {
          var gx = ax + 37, gy = hy - 28;
          wrapEll(mc, gx, gy, 15, 15, '#2b2833', w);
          wrapEll(mc, gx, gy, 12, 12, '#694a2d', w);
          wrapEll(mc, gx, gy, 7, 7, mixHex(p.sky[2], p.far, 0.52), w);
          mc.fillStyle = '#a8743c';
          mc.fillRect(gx - 1, gy - 12, 2, 24);
          mc.fillRect(gx - 12, gy - 1, 24, 2);
          // Tall brass foundry smokestack
          mc.fillStyle = '#332e38'; mc.fillRect(ax + 3, hy - 60, 8, 24);
          mc.fillStyle = '#735a45'; mc.fillRect(ax + 4, hy - 60, 3, 24);
          mc.fillStyle = trimCol; mc.fillRect(ax + 2, hy - 61, 10, 2);
          mc.fillRect(ax + 2, hy - 48, 10, 2);
        } else {
          // Glowing furnace slit & copper overhead pipe
          mc.fillStyle = '#592014'; mc.fillRect(ax + 4, hy - 28, 6, 14);
          mc.fillStyle = glowCol; mc.fillRect(ax + 5, hy - 26, 4, 10);
          mc.fillStyle = '#fff0a8'; mc.fillRect(ax + 6, hy - 24, 2, 6);
        }
        mc.fillStyle = '#7a5233'; mc.fillRect(ax, hy - 24, archSpan, 2);
        mc.fillStyle = trimCol; mc.fillRect(ax, hy - 24, archSpan, 1);
      } else {
        // Ancient Wind Sanctuary: towering rune monoliths & fluttering emerald war pennants
        if ((ax / archSpan) % 2 === 0) {
          mc.fillStyle = '#1b4039';
          mc.fillRect(ax + 3, hy - 58, 8, 22);
          mc.fillStyle = '#357363';
          mc.fillRect(ax + 4, hy - 58, 3, 22);
          mc.fillStyle = glowCol;
          mc.fillRect(ax + 6, hy - 52, 2, 3);
          mc.fillRect(ax + 6, hy - 46, 2, 5);
          mc.fillStyle = '#e8fff5';
          mc.fillRect(ax + 6, hy - 51, 1, 1);
        } else {
          // Tall wind banner standard
          mc.fillStyle = '#b8a878'; mc.fillRect(ax + 6, hy - 54, 2, 18);
          mc.fillStyle = '#1f7058';
          mc.beginPath();
          mc.moveTo(ax + 8, hy - 53); mc.lineTo(ax + 26, hy - 49); mc.lineTo(ax + 21, hy - 44); mc.lineTo(ax + 8, hy - 42);
          mc.closePath(); mc.fill();
          mc.fillStyle = trimCol;
          mc.fillRect(ax + 9, hy - 48, 11, 2);
        }
      }
    }

    // Crisp low arena parapet wall separating stands from the grand 12-unit floor
    mc.fillStyle = wallDk;
    mc.fillRect(0, hy - 4, w, 14);
    mc.fillStyle = mixHex(p.roadHi, wallMd, 0.45);
    mc.fillRect(0, hy - 3, w, 3);
    mc.fillStyle = trimCol;
    mc.globalAlpha = 0.45;
    mc.fillRect(0, hy - 2, w, 1);
    mc.globalAlpha = 1;
    // Regular parapet battlement notches & glowing floor-level rune sconces
    for (var bx = 0; bx < w; bx += 24) {
      mc.fillStyle = wallDk;
      mc.fillRect(bx, hy + 1, 2, 8);
      if (bx % 48 === 12) {
        mc.fillStyle = glowCol;
        mc.globalAlpha = 0.65;
        mc.fillRect(bx + 6, hy + 3, 4, 2);
        mc.globalAlpha = 1;
      }
    }
  }

  function buildAssaultCache(theme, w, h) {
    var key = 'as@' + theme + '@' + w + 'x' + h;
    if (cache[key]) return cache[key];
    var p = PALETTES[theme] || PALETTES.assault_phys;
    // Elevated horizon -> massive 63% vertical floor depth dedicated to 12-hero staggered battles!
    var horizon = Math.floor(h * 0.34);
    var arenaTop = Math.floor(h * 0.37);
    var fh = h - arenaTop;

    // 1. Sky canvas (smooth 16-band gradient + high stars + soft clouds)
    var skyC = document.createElement('canvas');
    skyC.width = TILE_W; skyC.height = arenaTop + 4;
    var sc = skyC.getContext('2d');
    var bands = 16;
    var bh = Math.ceil((arenaTop + 2) / bands);
    for (var b = 0; b < bands; b++) {
      var bt = b / (bands - 1);
      sc.fillStyle = bt < 0.5 ? mixHex(p.sky[0], p.sky[1], bt * 2) : mixHex(p.sky[1], p.sky[2], (bt - 0.5) * 2);
      sc.fillRect(0, b * bh, TILE_W, bh + 1);
    }
    for (var st = 0; st < 18; st++) {
      sc.fillStyle = st % 3 === 0 ? 'rgba(255,248,225,0.72)' : 'rgba(255,248,225,0.34)';
      sc.fillRect((st * 43 + 7) % TILE_W, (st * 13 + 4) % Math.max(14, Math.floor(horizon * 0.68)), (st % 5 === 0) ? 2 : 1, 1);
    }
    var clCol = mixHex(p.sky[2], '#ffffff', 0.24);
    var clouds = [[42, 34, 22, 4], [148, 28, 26, 5], [210, 40, 18, 3]];
    for (var ci = 0; ci < clouds.length; ci++) {
      wrapEll(sc, clouds[ci][0], clouds[ci][1], clouds[ci][2], clouds[ci][3], clCol);
    }

    // 2. Far mountain silhouette
    var farC = document.createElement('canvas');
    farC.width = TILE_W; farC.height = arenaTop + 4;
    var fc = farC.getContext('2d');
    var ultraFar = mixHex(p.far, p.sky[2], 0.48);
    var midFar = mixHex(p.far, p.sky[2], 0.20);
    for (var x = 0; x < TILE_W; x++) {
      var a = (x / TILE_W) * Math.PI * 2;
      var h1 = Math.round(28 + Math.sin(a * 2 + 0.5) * 12 + Math.cos(a * 3 - 0.4) * 7);
      fc.fillStyle = ultraFar;
      fc.fillRect(x, horizon - h1, 1, h1 + 8);
      var h2 = Math.round(18 + Math.sin(a * 3 + 1.9) * 7 + Math.cos(a * 5) * 4);
      fc.fillStyle = midFar;
      fc.fillRect(x, horizon - h2, 1, h2 + 8);
    }

    // 3. Mid grand colosseum panorama (480px non-repeating)
    var midC = document.createElement('canvas');
    midC.width = MID_W; midC.height = arenaTop + 12;
    drawAssaultMid(midC.getContext('2d'), theme, p, horizon);

    // 4. Dedicated Full-Width 1-Point Perspective 2.5D Grand Arena Floor!
    var floorC = document.createElement('canvas');
    floorC.width = w; floorC.height = fh;
    var gc = floorC.getContext('2d');
    var accent = theme === 'assault_mag' ? '#f0a648' : (theme === 'assault_cc' ? '#6be8b2' : '#7ad8ff');
    var farFloor = mixHex(p.road, p.sky[2], 0.24);
    var midFloor = p.road;
    var nearFloor = mixHex(p.roadDk, '#0b101a', 0.22);

    // Smooth atmospheric perspective vertical floor gradient (desaturated bright-hazy far -> crisp rich near!)
    for (var fy = 0; fy < fh; fy++) {
      var ft = fy / Math.max(1, fh - 1);
      var fCol = ft < 0.45 ? mixHex(farFloor, midFloor, ft / 0.45) : mixHex(midFloor, nearFloor, (ft - 0.45) / 0.55);
      gc.fillStyle = fCol;
      gc.fillRect(0, fy, w, 1);
    }

    // Subtle horizontal stone slab perspective bands (quadratic spacing -> genuine 2.5D receding depth!)
    var rowLines = 11;
    var rowYs = [];
    for (var ri = 0; ri <= rowLines; ri++) {
      rowYs.push(Math.round(Math.pow(ri / rowLines, 1.68) * (fh - 1)));
    }
    // Gentle alternating tonal depth bands (very soft 0.04 alpha, NEVER noisy stripes!)
    for (var rb = 0; rb < rowLines; rb++) {
      if (rb % 2 === 1) {
        gc.fillStyle = '#080c16';
        gc.globalAlpha = 0.055;
        gc.fillRect(0, rowYs[rb], w, Math.max(1, rowYs[rb + 1] - rowYs[rb]));
      }
    }
    // Crisp horizontal perspective grout seams + soft sunlit bevel edge
    for (var rl = 1; rl < rowLines; rl++) {
      var ly = rowYs[rl];
      var depthAl = 0.14 + (rl / rowLines) * 0.22;
      gc.fillStyle = mixHex(p.roadDk, '#050810', 0.55);
      gc.globalAlpha = depthAl;
      gc.fillRect(0, ly, w, 1);
      gc.fillStyle = mixHex(p.roadHi, '#ffffff', 0.22);
      gc.globalAlpha = depthAl * 0.48;
      gc.fillRect(0, ly + 1, w, 1);
    }

    // Subtle 1-point converging perspective floor lines radiating from vanishing point!
    var vpX = w * 0.55;
    var vpY = -Math.round(h * 0.26);
    gc.strokeStyle = mixHex(p.roadDk, '#060912', 0.52);
    gc.lineWidth = 1;
    for (var ci2 = -7; ci2 <= 7; ci2++) {
      var bxBot = vpX + ci2 * 52;
      var tTop = (0 - vpY) / (fh - vpY);
      var bxTop = vpX + (bxBot - vpX) * tTop;
      gc.globalAlpha = Math.abs(ci2) <= 2 ? 0.14 : 0.20;
      gc.beginPath();
      gc.moveTo(Math.round(bxTop) + 0.5, 0);
      gc.lineTo(Math.round(bxBot) + 0.5, fh);
      gc.stroke();
    }
    gc.globalAlpha = 1;

    // Subtle 3-rank allied tactical formation lane trims (left half x=14..234)
    var rankFracs = [0.22, 0.55, 0.87];
    for (var rk = 0; rk < rankFracs.length; rk++) {
      var rY = Math.round(fh * rankFracs[rk]);
      var inset = (2 - rk) * 10;
      gc.fillStyle = accent;
      gc.globalAlpha = 0.08 + rk * 0.025;
      gc.fillRect(14 + inset, rY, 214 - inset * 1.2, 2);
      gc.globalAlpha = 0.16;
      gc.fillRect(228 - inset * 0.2, rY - 1, 4, 4);
    }
    // Center duel boundary inlaid line (subtle perspective diagonal dividing 12 allies & BOSS)
    gc.strokeStyle = accent;
    gc.globalAlpha = 0.24;
    gc.lineWidth = 1.5;
    gc.beginPath();
    gc.moveTo(Math.round(w * 0.59), 4);
    gc.lineTo(Math.round(w * 0.65), fh - 4);
    gc.stroke();
    gc.globalAlpha = 1;

    // Grand foreshortened elliptical BOSS Sanctum Ring on right half!
    var bossCx = 316;
    var bossCy = Math.round(h * 0.80) - arenaTop;
    gc.save();
    gc.fillStyle = mixHex(p.roadDk, '#080b14', 0.45);
    gc.globalAlpha = 0.42;
    gc.beginPath();
    gc.ellipse(bossCx, bossCy, 56, 20, 0, 0, Math.PI * 2);
    gc.fill();
    gc.strokeStyle = accent;
    gc.globalAlpha = 0.42;
    gc.lineWidth = 1.8;
    gc.beginPath();
    gc.ellipse(bossCx, bossCy, 54, 19, 0, 0, Math.PI * 2);
    gc.stroke();
    gc.globalAlpha = 0.24;
    gc.lineWidth = 1;
    gc.beginPath();
    gc.ellipse(bossCx, bossCy, 41, 14, 0, 0, Math.PI * 2);
    gc.stroke();
    // 8 foreshortened radial engraved sanctum ticks
    for (var rt = 0; rt < 8; rt++) {
      var ra = (rt / 8) * Math.PI * 2;
      gc.beginPath();
      gc.moveTo(bossCx + Math.cos(ra) * 41, bossCy + Math.sin(ra) * 14);
      gc.lineTo(bossCx + Math.cos(ra) * 54, bossCy + Math.sin(ra) * 19);
      gc.stroke();
    }
    gc.restore();

    // Subtle organic stone speckles near foreground (zero noisy grid)
    gc.fillStyle = mixHex(p.roadHi, '#ffffff', 0.18);
    for (var sp = 0; sp < 42; sp++) {
      var spx = (sp * 67 + 19) % w;
      var spy = 12 + Math.floor(Math.pow(((sp * 37) % 100) / 100, 1.3) * (fh - 18));
      gc.globalAlpha = 0.08 + (spy / fh) * 0.09;
      gc.fillRect(spx, spy, (sp % 3 === 0) ? 4 : 2, 1);
    }

    // Cast shadow from far parapet wall + horizon atmospheric haze blend
    for (var sh = 0; sh < 12; sh++) {
      gc.fillStyle = '#070a12';
      gc.globalAlpha = (1 - sh / 12) * 0.34;
      gc.fillRect(0, sh, w, 1);
    }
    // Crisp foreground bottom stone curb lip
    gc.fillStyle = mixHex(p.roadDk, '#050810', 0.6);
    gc.globalAlpha = 0.55;
    gc.fillRect(0, fh - 4, w, 4);
    gc.fillStyle = accent;
    gc.globalAlpha = 0.22;
    gc.fillRect(0, fh - 4, w, 1);
    gc.globalAlpha = 1;

    var entry = { sky: skyC, far: farC, mid: midC, floor: floorC, p: p, horizon: horizon, arenaTop: arenaTop, isAssault: true };
    var cKeys = Object.keys(cache);
    if (cKeys.length > 10) delete cache[cKeys[0]];
    cache[key] = entry;
    return entry;
  }

  function render(ctx, w, h, theme, scrollX) {
    var x;
    ctx.imageSmoothingEnabled = false;
    if (isAssaultTheme(theme)) {
      var ac = buildAssaultCache(theme, w, h);
      for (x = 0; x < w; x += TILE_W) ctx.drawImage(ac.sky, x, 0);
      var aSunX = Math.floor(w * 0.78), aSunY = Math.floor(ac.horizon * 0.42);
      ctx.globalAlpha = 0.16; fillEll(ctx, aSunX, aSunY, 22, 22, ac.p.sun);
      ctx.globalAlpha = 0.30; fillEll(ctx, aSunX, aSunY, 15, 15, ac.p.sun);
      ctx.globalAlpha = 1;    fillEll(ctx, aSunX, aSunY, 9, 9, ac.p.sun);
      var aOffFar = -((Math.floor(scrollX * 0.10) % TILE_W + TILE_W) % TILE_W);
      for (x = aOffFar; x < w; x += TILE_W) ctx.drawImage(ac.far, x, 0);
      var aOffMid = -((Math.floor(scrollX * 0.25) % MID_W + MID_W) % MID_W);
      for (x = aOffMid; x < w; x += MID_W) ctx.drawImage(ac.mid, x, 0);
      ctx.drawImage(ac.floor, 0, ac.arenaTop);
      return;
    }

    var c = buildThemeCache(theme, h);
    for (x = 0; x < w; x += TILE_W) ctx.drawImage(c.sky, x, 0);
    // Warm double-halo sun / moon disc
    var sunX = Math.floor(w * 0.76), sunY = Math.floor(c.horizon * 0.36);
    ctx.globalAlpha = 0.16;
    fillEll(ctx, sunX, sunY, 20, 20, c.p.sun);
    ctx.globalAlpha = 0.30;
    fillEll(ctx, sunX, sunY, 14, 14, c.p.sun);
    ctx.globalAlpha = 1;
    fillEll(ctx, sunX, sunY, 9, 9, c.p.sun);

    var offFar = -((Math.floor(scrollX * 0.16) % TILE_W + TILE_W) % TILE_W);
    for (x = offFar; x < w; x += TILE_W) ctx.drawImage(c.far, x, 0);

    var offMid = -((Math.floor(scrollX * 0.42) % MID_W + MID_W) % MID_W);
    for (x = offMid; x < w; x += MID_W) ctx.drawImage(c.mid, x, 0);

    var offGnd = -((Math.floor(scrollX) % TILE_W + TILE_W) % TILE_W);
    for (x = offGnd; x < w; x += TILE_W) ctx.drawImage(c.gnd, x, c.roadTop);
  }

  // Zero-allocation deterministic ambient weather particles (petals, snow, embers, steam, stars)
  function renderAmbient(ctx, w, h, theme, ts, isEco) {
    var p = PALETTES[theme] || PALETTES.frontier;
    var kind = p.amb;
    if (!kind) return;
    var count = isEco ? 7 : 14;
    var t = ts * 0.001;
    for (var i = 0; i < count; i++) {
      var seed = i * 97.3 + 13.7;
      var px, py, sz = 2, col = '#ffffff', al = 0.55;
      if (kind === 'sakura') {
        px = ((seed * 19 - t * (16 + (i % 4) * 5) + Math.sin(t * 2 + i) * 10) % w + w) % w;
        py = ((seed * 11 + t * (14 + (i % 3) * 4)) % (h - 24)) + 16;
        col = i % 2 ? '#ffd6e5' : '#f5a6c0'; sz = i % 3 === 0 ? 3 : 2; al = 0.72;
      } else if (kind === 'snow') {
        px = ((seed * 23 - t * 9 + Math.sin(t * 1.4 + i) * 8) % w + w) % w;
        py = ((seed * 13 + t * (18 + (i % 4) * 4)) % (h - 16)) + 10;
        col = '#eef8ff'; sz = i % 4 === 0 ? 2 : 1; al = 0.65;
      } else if (kind === 'ember') {
        px = ((seed * 17 + Math.sin(t * 2.5 + i) * 12) % w + w) % w;
        py = h - 18 - (((seed * 9 + t * (20 + (i % 5) * 5)) % (h * 0.72)));
        col = i % 2 ? '#ff9938' : '#ffe678'; sz = 2; al = 0.68;
      } else if (kind === 'steam') {
        px = ((seed * 21 + Math.sin(t * 0.9 + i) * 9) % w + w) % w;
        py = h - 22 - (((seed * 7 + t * (10 + (i % 3) * 3)) % (h * 0.55)));
        col = '#e6f2fa'; sz = 4; al = 0.16;
      } else if (kind === 'leaf') {
        px = ((seed * 29 - t * (22 + (i % 3) * 7)) % w + w) % w;
        py = ((seed * 15 + Math.sin(t * 2.2 + i) * 8 + t * 8) % (h * 0.7)) + 28;
        col = i % 2 ? '#8ce8a8' : '#d6f5a3'; sz = 2; al = 0.45;
      } else if (kind === 'dust') {
        px = ((seed * 31 - t * (28 + (i % 4) * 6)) % w + w) % w;
        py = ((seed * 13 + Math.sin(t + i) * 4) % (h * 0.55)) + h * 0.35;
        col = '#f2d9a6'; sz = 2; al = 0.32;
      } else {
        // star / spark gentle twinkle
        px = (seed * 37) % w;
        py = 28 + ((seed * 19) % (h * 0.55));
        al = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.8 + i));
        col = kind === 'star' ? '#fff4b8' : '#b8f5ff';
        sz = (i % 3 === 0) ? 2 : 1;
      }
      ctx.globalAlpha = al;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  IKAI.BG = Object.freeze({ render: render, renderAmbient: renderAmbient });
})(window);
