(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // プロシージャルSVG紋章＆計器ビルダー（キャライラスト・AI画像生成ゼロ）
  function buildCharEmblem(charDef, sizeClass) {
    const S = NS.Security.svgEl;
    const realm = NS.Config.REALMS[charDef.realm] || NS.Config.REALMS.tech;
    const col = (charDef.emblem && charDef.emblem.accent) || realm.color;
    const outer = (charDef.emblem && charDef.emblem.outer) || realm.motif;
    const inner = (charDef.emblem && charDef.emblem.inner) || 'star4';
    const spokes = (charDef.emblem && charDef.emblem.spokes) || 6;

    const children = [
      S('circle', { cx: 50, cy: 50, r: 44, fill: 'none', stroke: col, 'stroke-width': 1.2, opacity: 0.3 })
    ];

    if (outer === 'hex') {
      children.push(S('polygon', { points: '50,6 88,28 88,72 50,94 12,72 12,28', fill: 'none', stroke: col, 'stroke-width': 3.2 }));
      children.push(S('polygon', { points: '50,16 79,33 79,67 50,84 21,67 21,33', fill: 'none', stroke: col, 'stroke-width': 1.2, opacity: 0.65 }));
    } else if (outer === 'circle') {
      children.push(S('circle', { cx: 50, cy: 50, r: 42, fill: 'none', stroke: col, 'stroke-width': 3 }));
      children.push(S('circle', { cx: 50, cy: 50, r: 34, fill: 'none', stroke: col, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
    } else if (outer === 'diamond') {
      children.push(S('polygon', { points: '50,4 96,50 50,96 4,50', fill: 'none', stroke: col, 'stroke-width': 3.2 }));
      children.push(S('rect', { x: 24, y: 24, width: 52, height: 52, fill: 'none', stroke: col, 'stroke-width': 1.4, opacity: 0.7 }));
    } else {
      children.push(S('polygon', { points: '50,5 91,34 75,88 25,88 9,34', fill: 'none', stroke: col, 'stroke-width': 3.2 }));
      children.push(S('polygon', { points: '50,90 85,28 15,28', fill: 'none', stroke: col, 'stroke-width': 1.4, opacity: 0.7 }));
    }

    for (let i = 0; i < spokes; i++) {
      const a = (i * Math.PI * 2) / spokes;
      children.push(S('line', {
        x1: (50 + Math.cos(a) * 20).toFixed(1), y1: (50 + Math.sin(a) * 20).toFixed(1),
        x2: (50 + Math.cos(a) * 32).toFixed(1), y2: (50 + Math.sin(a) * 32).toFixed(1),
        stroke: col, 'stroke-width': 1.3, opacity: 0.55
      }));
    }

    if (inner === 'clock' || inner === 'astrolabe') {
      children.push(S('circle', { cx: 50, cy: 50, r: 16, fill: 'none', stroke: col, 'stroke-width': 2.2 }));
      children.push(S('polyline', { points: '50,37 50,50 61,55', fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    } else if (inner === 'shield' || inner === 'gem') {
      children.push(S('polygon', { points: '50,24 72,38 64,72 50,80 36,72 28,38', fill: 'none', stroke: col, 'stroke-width': 2.6 }));
    } else if (inner === 'torii' || inner === 'talisman') {
      children.push(S('line', { x1: 28, y1: 36, x2: 72, y2: 36, stroke: col, 'stroke-width': 3 }));
      children.push(S('line', { x1: 34, y1: 45, x2: 66, y2: 45, stroke: col, 'stroke-width': 2 }));
      children.push(S('line', { x1: 38, y1: 36, x2: 38, y2: 72, stroke: col, 'stroke-width': 2.6 }));
      children.push(S('line', { x1: 62, y1: 36, x2: 62, y2: 72, stroke: col, 'stroke-width': 2.6 }));
    } else if (inner === 'eye' || inner === 'eclipse') {
      children.push(S('path', { d: 'M22,50 Q50,24 78,50 Q50,76 22,50 Z', fill: 'none', stroke: col, 'stroke-width': 2.5 }));
      children.push(S('circle', { cx: 50, cy: 50, r: 8, fill: col }));
    } else if (inner === 'lightning' || inner === 'flame') {
      children.push(S('polygon', { points: '54,22 34,53 49,53 45,78 66,46 51,46', fill: col, opacity: 0.9 }));
    } else {
      children.push(S('polygon', { points: '50,26 62,50 50,74 38,50', fill: col, opacity: 0.85 }));
      children.push(S('circle', { cx: 50, cy: 50, r: 18, fill: 'none', stroke: col, 'stroke-width': 1.8 }));
    }

    return S('svg', { viewBox: '0 0 100 100', class: sizeClass || 'emblem-svg', 'aria-hidden': 'true' }, children);
  }

  // 遺物専用プロシージャル幾何学SVG
  function buildRelicEmblem(relic) {
    const S = NS.Security.svgEl;
    const rar = NS.Relics.RARITIES[(relic && relic.tier ? relic.tier : 1) - 1];
    const col = rar.color;
    const slot = relic ? relic.slot : 0;
    const children = [
      S('circle', { cx: 50, cy: 50, r: 44, fill: 'none', stroke: col, 'stroke-width': 1.4, 'stroke-dasharray': '4 4', opacity: 0.55 })
    ];
    if (slot === 0) {
      // 武装核：鋭角菱形＋交差刃
      children.push(S('polygon', { points: '50,8 82,50 50,92 18,50', fill: 'none', stroke: col, 'stroke-width': 3 }));
      children.push(S('line', { x1: 24, y1: 24, x2: 76, y2: 76, stroke: col, 'stroke-width': 2.4 }));
      children.push(S('line', { x1: 76, y1: 24, x2: 24, y2: 76, stroke: col, 'stroke-width': 2.4 }));
      children.push(S('circle', { cx: 50, cy: 50, r: 10, fill: col }));
    } else if (slot === 1) {
      // 紋章器：六角星辰陣
      children.push(S('polygon', { points: '50,10 85,30 85,70 50,90 15,70 15,30', fill: 'none', stroke: col, 'stroke-width': 2.8 }));
      children.push(S('polygon', { points: '50,18 78,66 22,66', fill: 'none', stroke: col, 'stroke-width': 1.8 }));
      children.push(S('polygon', { points: '50,82 78,34 22,34', fill: 'none', stroke: col, 'stroke-width': 1.8 }));
    } else {
      // 界域晶：八面結晶プリズム
      children.push(S('polygon', { points: '50,8 78,32 72,78 50,92 28,78 22,32', fill: 'none', stroke: col, 'stroke-width': 3 }));
      children.push(S('polygon', { points: '50,24 66,50 50,76 34,50', fill: col, opacity: 0.78 }));
    }
    return S('svg', { viewBox: '0 0 100 100', class: 'ctx-emblem-svg', 'aria-hidden': 'true' }, children);
  }

  // 6角ステータスレーダーチャートSVG（プロシージャル描画）
  function buildRadarChart(values6, accentColor) {
    const S = NS.Security.svgEl;
    const cx = 60, cy = 54, maxR = 38;
    const children = [];

    function ringPoints(r) {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
        pts.push((cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1));
      }
      return pts.join(' ');
    }

    // 外枠・中枠・軸線
    children.push(S('polygon', { points: ringPoints(maxR), fill: 'none', stroke: accentColor, 'stroke-width': 1, opacity: 0.35 }));
    children.push(S('polygon', { points: ringPoints(maxR * 0.66), fill: 'none', stroke: accentColor, 'stroke-width': 0.8, opacity: 0.25 }));
    children.push(S('polygon', { points: ringPoints(maxR * 0.33), fill: 'none', stroke: accentColor, 'stroke-width': 0.8, opacity: 0.2 }));
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      children.push(S('line', {
        x1: cx, y1: cy,
        x2: (cx + Math.cos(a) * maxR).toFixed(1),
        y2: (cy + Math.sin(a) * maxR).toFixed(1),
        stroke: accentColor, 'stroke-width': 0.8, opacity: 0.25
      }));
    }

    // データポリゴン
    const dPts = [];
    for (let i = 0; i < 6; i++) {
      const v = Math.max(0.15, Math.min(1, values6[i] || 0.2));
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const px = cx + Math.cos(a) * maxR * v;
      const py = cy + Math.sin(a) * maxR * v;
      dPts.push(px.toFixed(1) + ',' + py.toFixed(1));
      children.push(S('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 2.3, fill: accentColor }));
    }
    children.push(S('polygon', {
      points: dPts.join(' '),
      fill: accentColor,
      opacity: 0.28,
      stroke: accentColor,
      'stroke-width': 1.8
    }));
    children.push(S('polygon', {
      points: dPts.join(' '),
      fill: 'none',
      stroke: accentColor,
      'stroke-width': 1.8
    }));

    return S('svg', { viewBox: '0 0 120 108', class: 'ctx-radar-svg', 'aria-hidden': 'true' }, children);
  }

  // 二重円弧ラジアルゲージSVG（図鑑総合収集率など）
  function buildRadialGauge(ratio, color) {
    const S = NS.Security.svgEl;
    const r = 34;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(1, ratio || 0));
    const dash = (c * pct).toFixed(1) + ' ' + c.toFixed(1);
    return S('svg', { viewBox: '0 0 92 92', width: 74, height: 74, 'aria-hidden': 'true' }, [
      S('circle', { cx: 46, cy: 46, r: 41, fill: 'none', stroke: color, 'stroke-width': 1, 'stroke-dasharray': '3 4', opacity: 0.45 }),
      S('circle', { cx: 46, cy: 46, r: r, fill: 'none', stroke: color, 'stroke-width': 6, opacity: 0.16 }),
      S('circle', {
        cx: 46, cy: 46, r: r, fill: 'none', stroke: color, 'stroke-width': 6,
        'stroke-dasharray': dash, 'stroke-linecap': 'butt', transform: 'rotate(-90 46 46)'
      }),
      S('circle', { cx: 46, cy: 46, r: 24, fill: 'none', stroke: color, 'stroke-width': 1, opacity: 0.3 })
    ]);
  }

  function buildTitleCrest() {
    const S = NS.Security.svgEl;
    return S('svg', { viewBox: '0 0 120 120', width: 78, height: 78, 'aria-hidden': 'true' }, [
      S('polygon', { points: '60,6 108,33 108,87 60,114 12,87 12,33', fill: 'none', stroke: '#38e8ff', 'stroke-width': 2.2 }),
      S('circle', { cx: 60, cy: 60, r: 40, fill: 'none', stroke: '#e6b85c', 'stroke-width': 1.8, 'stroke-dasharray': '7 5' }),
      S('polygon', { points: '60,16 104,60 60,104 16,60', fill: 'none', stroke: '#ff4757', 'stroke-width': 2 }),
      S('polygon', { points: '60,28 88,78 32,78', fill: 'none', stroke: '#b36bff', 'stroke-width': 2 }),
      S('circle', { cx: 60, cy: 60, r: 10, fill: '#e6b85c' })
    ]);
  }

  NS.SvgEmblem = Object.freeze({
    buildCharEmblem,
    buildRelicEmblem,
    buildRadarChart,
    buildRadialGauge,
    buildTitleCrest
  });
})(window);
