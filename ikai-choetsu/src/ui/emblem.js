// 立ち絵イラスト＆画像生成アイコン不使用：純SVG幾何学クレスト生成器
import { ELEMENT_MAP, RARITY_MAP } from '../config/constants.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function addRaceMotif(svg, race, color) {
  switch (race) {
    case 'human': // 羅針盤クロス
      svg.appendChild(svgEl('line', { x1: 32, y1: 12, x2: 32, y2: 52, stroke: color, 'stroke-width': 1.4, opacity: 0.45 }));
      svg.appendChild(svgEl('line', { x1: 12, y1: 32, x2: 52, y2: 32, stroke: color, 'stroke-width': 1.4, opacity: 0.45 }));
      break;
    case 'dragon': // 竜翼シェブロン
      svg.appendChild(svgEl('polyline', { points: '12,24 22,16 32,24 42,16 52,24', fill: 'none', stroke: color, 'stroke-width': 1.8, opacity: 0.6 }));
      svg.appendChild(svgEl('polyline', { points: '14,44 32,52 50,44', fill: 'none', stroke: color, 'stroke-width': 1.6, opacity: 0.5 }));
      break;
    case 'god': // 後光リング
      svg.appendChild(svgEl('circle', { cx: 32, cy: 32, r: 21, fill: 'none', stroke: color, 'stroke-width': 1.2, 'stroke-dasharray': '3 3', opacity: 0.65 }));
      break;
    case 'demon': // 双角クレセント
      svg.appendChild(svgEl('path', { d: 'M16,18 Q24,10 26,22 M48,18 Q40,10 38,22', fill: 'none', stroke: color, 'stroke-width': 2, opacity: 0.65 }));
      break;
    case 'fairy': // 四葉星
      svg.appendChild(svgEl('polygon', { points: '32,12 37,27 52,32 37,37 32,52 27,37 12,32 27,27', fill: 'none', stroke: color, 'stroke-width': 1.2, opacity: 0.5 }));
      break;
    case 'beast': // 三本爪痕
      svg.appendChild(svgEl('line', { x1: 16, y1: 18, x2: 26, y2: 46, stroke: color, 'stroke-width': 1.6, opacity: 0.45 }));
      svg.appendChild(svgEl('line', { x1: 38, y1: 18, x2: 48, y2: 46, stroke: color, 'stroke-width': 1.6, opacity: 0.45 }));
      break;
    case 'machine': // 六角歯車フレーム
      svg.appendChild(svgEl('polygon', { points: '32,12 49,22 49,42 32,52 15,42 15,22', fill: 'none', stroke: color, 'stroke-width': 1.5, opacity: 0.55 }));
      break;
    default:
      break;
  }
}

function addRoleGlyph(svg, role, stroke) {
  switch (role) {
    case 'tank': // 盾
      svg.appendChild(svgEl('polygon', { points: '32,18 44,23 42,38 32,47 22,38 20,23', fill: 'none', stroke, 'stroke-width': 2.4 }));
      svg.appendChild(svgEl('line', { x1: 32, y1: 21, x2: 32, y2: 44, stroke, 'stroke-width': 1.6 }));
      break;
    case 'dealer': // 交差双刃
      svg.appendChild(svgEl('line', { x1: 20, y1: 44, x2: 44, y2: 20, stroke, 'stroke-width': 2.6 }));
      svg.appendChild(svgEl('line', { x1: 44, y1: 44, x2: 20, y2: 20, stroke, 'stroke-width': 2.6 }));
      svg.appendChild(svgEl('polygon', { points: '32,16 36,24 32,28 28,24', fill: stroke }));
      break;
    case 'buffer': // 昇華矢・旗印
      svg.appendChild(svgEl('polyline', { points: '20,38 32,20 44,38', fill: 'none', stroke, 'stroke-width': 2.6 }));
      svg.appendChild(svgEl('polyline', { points: '24,45 32,33 40,45', fill: 'none', stroke, 'stroke-width': 2 }));
      break;
    case 'debuffer': // 呪印の瞳
      svg.appendChild(svgEl('path', { d: 'M17,32 Q32,18 47,32 Q32,46 17,32 Z', fill: 'none', stroke, 'stroke-width': 2.2 }));
      svg.appendChild(svgEl('polygon', { points: '32,26 36,32 32,38 28,32', fill: stroke }));
      break;
    case 'cc': // 拘束鎖ダイヤ
      svg.appendChild(svgEl('polygon', { points: '32,17 45,32 32,47 19,32', fill: 'none', stroke, 'stroke-width': 2.2 }));
      svg.appendChild(svgEl('rect', { x: 27, y: 27, width: 10, height: 10, fill: stroke }));
      break;
    case 'healer': // 聖十字
      svg.appendChild(svgEl('line', { x1: 32, y1: 18, x2: 32, y2: 46, stroke, 'stroke-width': 3.2 }));
      svg.appendChild(svgEl('line', { x1: 18, y1: 32, x2: 46, y2: 32, stroke, 'stroke-width': 3.2 }));
      break;
    default: // ペット・汎用：星核
      svg.appendChild(svgEl('polygon', { points: '32,18 37,29 48,32 37,35 32,46 27,35 16,32 27,29', fill: stroke }));
      break;
  }
}

export function createUnitEmblem({ element = 'none', race = 'human', role = null, rarity = null, isBoss = false, size = 40 }) {
  const elDef = ELEMENT_MAP[element] || ELEMENT_MAP.none;
  const rarColor = isBoss ? '#e04f47' : (rarity ? (RARITY_MAP[rarity]?.color || '#d4af68') : '#8f96a3');

  const svg = svgEl('svg', {
    viewBox: '0 0 64 64',
    width: size,
    height: size,
    class: 'unit-emblem',
    'aria-hidden': 'true'
  });

  // 背景面取りベース
  svg.appendChild(svgEl('polygon', {
    points: '8,2 56,2 62,8 62,56 56,62 8,62 2,56 2,8',
    fill: '#131722',
    stroke: rarColor,
    'stroke-width': rarity === 'UR' || isBoss ? 2.6 : 1.8
  }));

  // 属性内側ダイヤ
  svg.appendChild(svgEl('polygon', {
    points: '32,6 58,32 32,58 6,32',
    fill: elDef.dim,
    stroke: elDef.color,
    'stroke-width': 1.2,
    opacity: 0.85
  }));

  // UR / Boss の二重角装飾
  if (rarity === 'UR' || rarity === 'SSR' || isBoss) {
    svg.appendChild(svgEl('polygon', {
      points: '32,2 36,8 28,8',
      fill: rarColor
    }));
    svg.appendChild(svgEl('polygon', {
      points: '32,62 36,56 28,56',
      fill: rarColor
    }));
  }

  addRaceMotif(svg, race, elDef.color);
  addRoleGlyph(svg, role, '#ebe6da');

  return svg;
}

export function createEquipEmblem(slot, qualityColor, size = 30) {
  const svg = svgEl('svg', { viewBox: '0 0 40 40', width: size, height: size, class: 'equip-emblem', 'aria-hidden': 'true' });
  svg.appendChild(svgEl('polygon', {
    points: '6,2 34,2 38,6 38,34 34,38 6,38 2,34 2,6',
    fill: '#141824',
    stroke: qualityColor,
    'stroke-width': 2
  }));
  if (slot === 'weapon') {
    svg.appendChild(svgEl('line', { x1: 11, y1: 29, x2: 29, y2: 11, stroke: '#ebe6da', 'stroke-width': 2.6 }));
    svg.appendChild(svgEl('line', { x1: 13, y1: 21, x2: 19, y2: 27, stroke: qualityColor, 'stroke-width': 2.4 }));
  } else if (slot === 'armor') {
    svg.appendChild(svgEl('polygon', { points: '20,9 30,14 28,27 20,32 12,27 10,14', fill: 'none', stroke: '#ebe6da', 'stroke-width': 2.2 }));
    svg.appendChild(svgEl('line', { x1: 20, y1: 12, x2: 20, y2: 29, stroke: qualityColor, 'stroke-width': 1.6 }));
  } else {
    svg.appendChild(svgEl('circle', { cx: 20, cy: 20, r: 9, fill: 'none', stroke: '#ebe6da', 'stroke-width': 2.2 }));
    svg.appendChild(svgEl('polygon', { points: '20,14 24,20 20,26 16,20', fill: qualityColor }));
  }
  return svg;
}

// 5軸ステータス SVG レーダーチャート（HP / ATK / DEF / SPD / 会心）
export function createStatRadarSvg({ hp = 1000, atk = 150, def = 100, spd = 110, crit = 15 }, color = '#d4af68', size = 104) {
  const svg = svgEl('svg', { viewBox: '0 0 120 120', width: size, height: size, class: 'stat-radar', 'aria-hidden': 'true' });
  const cx = 60, cy = 62, R = 38;
  const axes = [
    { label: 'HP', v: Math.min(1, hp / 2600) },
    { label: 'ATK', v: Math.min(1, atk / 340) },
    { label: '会心', v: Math.min(1, crit / 45) },
    { label: 'SPD', v: Math.min(1, spd / 170) },
    { label: 'DEF', v: Math.min(1, def / 260) }
  ];
  const pt = (idx, rad) => {
    const a = -Math.PI / 2 + (Math.PI * 2 * idx) / 5;
    return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
  };

  // 同心五角グリッド（3層）
  for (const frac of [0.33, 0.66, 1.0]) {
    const pts = axes.map((_, i) => pt(i, R * frac).map((n) => n.toFixed(1)).join(',')).join(' ');
    svg.appendChild(svgEl('polygon', { points: pts, fill: 'none', stroke: '#2c3549', 'stroke-width': frac === 1 ? 1.2 : 0.8 }));
  }
  // 軸線＆頂点ラベル
  axes.forEach((ax, i) => {
    const [x2, y2] = pt(i, R);
    svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: x2.toFixed(1), y2: y2.toFixed(1), stroke: '#2c3549', 'stroke-width': 0.8 }));
    const [lx, ly] = pt(i, R + 12);
    const t = svgEl('text', { x: lx.toFixed(1), y: (ly + 3).toFixed(1), fill: '#b6b1a4', 'font-size': 8.5, 'text-anchor': 'middle', 'font-family': 'DotGothic16, monospace' });
    t.textContent = ax.label;
    svg.appendChild(t);
  });
  // 実データ多角形
  const dataPts = axes.map((ax, i) => pt(i, Math.max(7, R * Math.max(0.18, ax.v))).map((n) => n.toFixed(1)).join(',')).join(' ');
  svg.appendChild(svgEl('polygon', { points: dataPts, fill: color, 'fill-opacity': 0.28, stroke: color, 'stroke-width': 1.8 }));
  axes.forEach((ax, i) => {
    const [dx, dy] = pt(i, Math.max(7, R * Math.max(0.18, ax.v)));
    svg.appendChild(svgEl('circle', { cx: dx.toFixed(1), cy: dy.toFixed(1), r: 2.3, fill: '#ebe6da', stroke: color, 'stroke-width': 1 }));
  });
  return svg;
}
