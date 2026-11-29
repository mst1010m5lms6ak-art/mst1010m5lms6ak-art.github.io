// 属性6・種族7・ロール6・ナビ5の手組み幾何SVGアイコンビルダー（画像生成アイコン一切不使用）
import { svgEl } from '../security/sanitize.js';
import { ELEMENT_MAP, ROLE_MAP } from '../config/constants.js';

export function createElementIcon(elementId, size = 14) {
  const def = ELEMENT_MAP[elementId] || ELEMENT_MAP.none;
  const c = def.color;
  const shapes = [];

  if (elementId === 'fire') {
    shapes.push(
      svgEl('polygon', { points: '12,2 21,19 3,19', fill: 'none', stroke: c, 'stroke-width': '2' }),
      svgEl('polygon', { points: '12,7 16.5,16 7.5,16', fill: c })
    );
  } else if (elementId === 'water') {
    shapes.push(
      svgEl('polygon', { points: '12,22 21,5 3,5', fill: 'none', stroke: c, 'stroke-width': '2' }),
      svgEl('line', { x1: '7', y1: '10', x2: '17', y2: '10', stroke: c, 'stroke-width': '2' }),
      svgEl('circle', { cx: '12', cy: '15', r: '2.2', fill: c })
    );
  } else if (elementId === 'wind') {
    shapes.push(
      svgEl('circle', { cx: '12', cy: '12', r: '8', fill: 'none', stroke: c, 'stroke-width': '1.8', 'stroke-dasharray': '12 5' }),
      svgEl('path', { d: 'M6 12 Q12 4 18 12 Q12 20 6 12', fill: 'none', stroke: c, 'stroke-width': '1.8' }),
      svgEl('circle', { cx: '12', cy: '12', r: '2.3', fill: c })
    );
  } else if (elementId === 'light') {
    shapes.push(
      svgEl('polygon', { points: '12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9', fill: c }),
      svgEl('circle', { cx: '12', cy: '12', r: '3', fill: '#121110' })
    );
  } else if (elementId === 'dark') {
    shapes.push(
      svgEl('circle', { cx: '12', cy: '12', r: '8.5', fill: c }),
      svgEl('circle', { cx: '15', cy: '10', r: '6', fill: '#121110' }),
      svgEl('circle', { cx: '12', cy: '12', r: '8.5', fill: 'none', stroke: '#EFECE4', 'stroke-width': '1' })
    );
  } else {
    shapes.push(
      svgEl('circle', { cx: '12', cy: '12', r: '8.5', fill: 'none', stroke: c, 'stroke-width': '1.8' }),
      svgEl('polygon', { points: '12,5 19,12 12,19 5,12', fill: 'none', stroke: c, 'stroke-width': '1.8' }),
      svgEl('circle', { cx: '12', cy: '12', r: '2', fill: '#D93829' })
    );
  }

  return svgEl('svg', {
    viewBox: '0 0 24 24',
    width: String(size),
    height: String(size),
    class: 'svg-icon-inline',
    'aria-hidden': 'true',
  }, shapes);
}

export function createRoleIcon(roleId, size = 13) {
  const def = ROLE_MAP[roleId] || ROLE_MAP.dealer;
  const c = def.color;
  const shapes = [];

  if (roleId === 'tank') {
    shapes.push(
      svgEl('polygon', { points: '12,2 20,6 19,15 12,22 5,15 4,6', fill: 'none', stroke: c, 'stroke-width': '2' }),
      svgEl('line', { x1: '12', y1: '6', x2: '12', y2: '18', stroke: c, 'stroke-width': '2' })
    );
  } else if (roleId === 'dealer') {
    shapes.push(
      svgEl('line', { x1: '4', y1: '20', x2: '20', y2: '4', stroke: c, 'stroke-width': '2.4' }),
      svgEl('line', { x1: '20', y1: '20', x2: '4', y2: '4', stroke: c, 'stroke-width': '2.4' }),
      svgEl('polygon', { points: '12,7 17,12 12,17 7,12', fill: c })
    );
  } else if (roleId === 'buffer') {
    shapes.push(
      svgEl('polyline', { points: '5,15 12,8 19,15', fill: 'none', stroke: c, 'stroke-width': '2.2' }),
      svgEl('polyline', { points: '5,20 12,13 19,20', fill: 'none', stroke: c, 'stroke-width': '2.2' })
    );
  } else if (roleId === 'debuffer') {
    shapes.push(
      svgEl('polyline', { points: '5,6 12,13 19,6', fill: 'none', stroke: c, 'stroke-width': '2.2' }),
      svgEl('polyline', { points: '5,12 12,19 19,12', fill: 'none', stroke: c, 'stroke-width': '2.2' })
    );
  } else if (roleId === 'cc') {
    shapes.push(
      svgEl('rect', { x: '6', y: '6', width: '12', height: '12', fill: 'none', stroke: c, 'stroke-width': '2', transform: 'rotate(45 12 12)' }),
      svgEl('line', { x1: '3', y1: '12', x2: '21', y2: '12', stroke: c, 'stroke-width': '2' })
    );
  } else {
    shapes.push(
      svgEl('path', { d: 'M12 4 V20 M4 12 H20', stroke: c, 'stroke-width': '3' }),
      svgEl('circle', { cx: '12', cy: '12', r: '9', fill: 'none', stroke: c, 'stroke-width': '1.4' })
    );
  }

  return svgEl('svg', {
    viewBox: '0 0 24 24',
    width: String(size),
    height: String(size),
    class: 'svg-icon-inline',
    'aria-hidden': 'true',
  }, shapes);
}

export function createNavIcon(tabId, size = 14) {
  const c = 'currentColor';
  const shapes = [];
  if (tabId === 'battle') {
    shapes.push(
      svgEl('polygon', { points: '12,2 21,12 12,22 3,12', fill: 'none', stroke: c, 'stroke-width': '2' }),
      svgEl('circle', { cx: '12', cy: '12', r: '3', fill: c })
    );
  } else if (tabId === 'char') {
    shapes.push(
      svgEl('polygon', { points: '12,3 20,8 20,16 12,21 4,16 4,8', fill: 'none', stroke: c, 'stroke-width': '2' }),
      svgEl('polygon', { points: '12,7 16,12 12,17 8,12', fill: c })
    );
  } else if (tabId === 'forge') {
    shapes.push(
      svgEl('circle', { cx: '12', cy: '12', r: '7.5', fill: 'none', stroke: c, 'stroke-width': '2', 'stroke-dasharray': '6 3' }),
      svgEl('rect', { x: '9', y: '9', width: '6', height: '6', fill: c, transform: 'rotate(45 12 12)' })
    );
  } else if (tabId === 'summon') {
    shapes.push(
      svgEl('polygon', { points: '12,2 14.8,9.2 22,12 14.8,14.8 12,22 9.2,14.8 2,12 9.2,9.2', fill: 'none', stroke: c, 'stroke-width': '1.8' }),
      svgEl('circle', { cx: '12', cy: '12', r: '2.5', fill: c })
    );
  } else {
    shapes.push(
      svgEl('rect', { x: '4', y: '3', width: '16', height: '18', fill: 'none', stroke: c, 'stroke-width': '2' }),
      svgEl('line', { x1: '8', y1: '8', x2: '16', y2: '8', stroke: c, 'stroke-width': '1.8' }),
      svgEl('line', { x1: '8', y1: '12', x2: '16', y2: '12', stroke: c, 'stroke-width': '1.8' }),
      svgEl('line', { x1: '8', y1: '16', x2: '13', y2: '16', stroke: c, 'stroke-width': '1.8' })
    );
  }
  return svgEl('svg', {
    viewBox: '0 0 24 24',
    width: String(size),
    height: String(size),
    class: 'svg-icon-inline',
    'aria-hidden': 'true',
  }, shapes);
}
