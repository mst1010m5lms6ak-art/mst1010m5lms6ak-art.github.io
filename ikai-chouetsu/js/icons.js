'use strict';

// =========================================================================
// 統一幾何学SVGアイコンファクトリ（16x16, 1.4px線幅統一）
// キャライラストゼロ・AI画像ゼロ・innerHTMLゼロ（createElementNSのみ）
// =========================================================================

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_SHAPES = {
  // 資源
  crystal: [
    ['polygon', { points: '8,1 14,6 8,15 2,6' }],
    ['line', { x1: '2', y1: '6', x2: '14', y2: '6' }],
    ['line', { x1: '8', y1: '1', x2: '8', y2: '15' }]
  ],
  dust: [
    ['polygon', { points: '8,1 10,6 15,8 10,10 8,15 6,10 1,8 6,6' }]
  ],
  core: [
    ['circle', { cx: '8', cy: '8', r: '5.5' }],
    ['polygon', { points: '8,4 12,8 8,12 4,8' }]
  ],
  // メインタブ6種
  tactics: [
    ['polygon', { points: '8,2 14,8 8,14 2,8' }],
    ['line', { x1: '8', y1: '5', x2: '8', y2: '11' }],
    ['line', { x1: '5', y1: '8', x2: '11', y2: '8' }]
  ],
  party: [
    ['rect', { x: '2', y: '2', width: '5', height: '5' }],
    ['rect', { x: '9', y: '2', width: '5', height: '5' }],
    ['rect', { x: '2', y: '9', width: '5', height: '5' }],
    ['rect', { x: '9', y: '9', width: '5', height: '5' }]
  ],
  relics: [
    ['polygon', { points: '3,13 11,3 13,5 5,13' }],
    ['line', { x1: '2', y1: '10', x2: '6', y2: '14' }]
  ],
  circuits: [
    ['rect', { x: '5', y: '5', width: '6', height: '6' }],
    ['line', { x1: '8', y1: '1', x2: '8', y2: '5' }],
    ['line', { x1: '8', y1: '11', x2: '8', y2: '15' }],
    ['line', { x1: '1', y1: '8', x2: '5', y2: '8' }],
    ['line', { x1: '11', y1: '8', x2: '15', y2: '8' }]
  ],
  explore: [
    ['circle', { cx: '8', cy: '8', r: '6' }],
    ['polygon', { points: '8,3.5 10,8 8,12.5 6,8' }]
  ],
  archive: [
    ['rect', { x: '3', y: '2', width: '10', height: '12' }],
    ['line', { x1: '6', y1: '5.5', x2: '10', y2: '5.5' }],
    ['line', { x1: '6', y1: '8.5', x2: '10', y2: '8.5' }],
    ['line', { x1: '6', y1: '11.5', x2: '9', y2: '11.5' }]
  ],
  menu: [
    ['line', { x1: '2', y1: '4', x2: '14', y2: '4' }],
    ['line', { x1: '2', y1: '8', x2: '14', y2: '8' }],
    ['line', { x1: '2', y1: '12', x2: '14', y2: '12' }]
  ],
  grip: [
    ['line', { x1: '4', y1: '4.5', x2: '12', y2: '4.5' }],
    ['line', { x1: '4', y1: '8', x2: '12', y2: '8' }],
    ['line', { x1: '4', y1: '11.5', x2: '12', y2: '11.5' }]
  ],
  lock: [
    ['rect', { x: '4', y: '7', width: '8', height: '7' }],
    ['path', { d: 'M5.5 7 V5 A2.5 2.5 0 0 1 10.5 5 V7' }]
  ],
  unlock: [
    ['rect', { x: '4', y: '7', width: '8', height: '7' }],
    ['path', { d: 'M5.5 7 V5 A2.5 2.5 0 0 1 10.5 4.2' }]
  ],
  shield: [
    ['polygon', { points: '8,1.5 13.5,4 12.5,10 8,14.5 3.5,10 2.5,4' }]
  ],
  bolt: [
    ['polygon', { points: '9,1.5 3.5,9 8,9 7,14.5 12.5,7 8,7' }]
  ]
};

export function createIcon(name, size = 14) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.4');
  svg.setAttribute('stroke-linecap', 'square');
  svg.setAttribute('stroke-linejoin', 'miter');
  svg.setAttribute('aria-hidden', 'true');

  const shapes = ICON_SHAPES[name] || ICON_SHAPES.tactics;
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    svg.appendChild(node);
  }
  return svg;
}
