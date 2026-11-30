// Unified Stroke-Weight Custom SVG Iconography & Heraldic Crest Generator (v2 Overhaul)
// ZERO Inline Style Attributes (100% Strict CSP Compliant!), ZERO OS Emojis, ZERO Character Illustrations.
// Rich Role Silhouettes, Equipment Pedestal Watermarks, Labeled Sacred Veins SVG, Tutorial Diagrams!

import { ELEMENT_META } from '../config/constants.js';
import { SACRED_VEINS } from '../data/progression.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, children = []) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c) n.appendChild(c);
  }
  return n;
}

const ICON_PATHS = {
  battle: [['path', { d: 'M5 19L19 5M14 5h5v5M5 5l6 6M13 13l6 6M5 19h4v-4' }]],
  roster: [
    ['polygon', { points: '12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5' }],
    ['circle', { cx: '12', cy: '10', r: '2.4' }],
    ['path', { d: 'M8 16.5c1.1-2 2.4-2.8 4-2.8s2.9.8 4 2.8' }]
  ],
  summon: [
    ['circle', { cx: '12', cy: '12', r: '8.5' }],
    ['polygon', { points: '12,4.5 14.2,9.8 19.5,12 14.2,14.2 12,19.5 9.8,14.2 4.5,12 9.8,9.8' }]
  ],
  codex: [
    ['path', { d: 'M4.5 5.5h6.5a2 2 0 0 1 2 2v11.5a1.5 1.5 0 0 0-1.5-1.5H4.5z' }],
    ['path', { d: 'M19.5 5.5H13a2 2 0 0 0-2 2v11.5a1.5 1.5 0 0 1 1.5-1.5h7z' }]
  ],
  settings: [
    ['circle', { cx: '12', cy: '12', r: '3' }],
    ['path', { d: 'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1' }]
  ],
  lock: [
    ['rect', { x: '6', y: '11', width: '12', height: '9', rx: '1.5' }],
    ['path', { d: 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3' }]
  ],
  filter: [['polygon', { points: '4,5 20,5 14,12.5 14,19 10,17 10,12.5' }]],
  replay: [
    ['path', { d: 'M6 9a6.5 6.5 0 1 1 .5 6' }],
    ['polyline', { points: '6,5 6,9.5 10.5,9.5' }],
    ['polygon', { points: '11,9.5 15.5,12 11,14.5', fill: 'currentColor' }]
  ],
  weapon: [
    ['path', { d: 'M14.5 4.5L19.5 4.5L19.5 9.5L9.5 19.5L4.5 14.5Z' }],
    ['path', { d: 'M6 18L4 20M11 8L16 13' }]
  ],
  armor: [
    ['path', { d: 'M12 3L19 6V12.5C19 16.8 15.8 19.6 12 21C8.2 19.6 5 16.8 5 12.5V6L12 3Z' }],
    ['line', { x1: '12', y1: '6', x2: '12', y2: '17' }]
  ],
  accessory: [
    ['circle', { cx: '12', cy: '13', r: '6' }],
    ['polygon', { points: '12,3 15,7 12,9.5 9,7' }]
  ]
};

export function makeIcon(name, size = 16, strokeWidth = 1.7) {
  const defs = ICON_PATHS[name] || ICON_PATHS.battle;
  const children = defs.map(([tag, attrs]) => svgEl(tag, attrs));
  return svgEl('svg', {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true'
  }, children);
}

// Element geometric emblem SVG
export function makeElementGlyph(elementId, size = 13) {
  const color = (ELEMENT_META[elementId] || ELEMENT_META.none).color;
  let shapes = [];
  if (elementId === 'fire') {
    shapes = [
      svgEl('polygon', { points: '12,3 19,14 12,21 5,14', fill: color, opacity: '0.28' }),
      svgEl('polygon', { points: '12,4 18,14 12,20 6,14', stroke: color })
    ];
  } else if (elementId === 'water') {
    shapes = [svgEl('path', { d: 'M12 3C8 9 6 12.5 6 15a6 6 0 0 0 12 0c0-2.5-2-6-6-12z', fill: color, opacity: '0.28', stroke: color })];
  } else if (elementId === 'wind') {
    shapes = [svgEl('path', { d: 'M4 9h11a3 3 0 1 0-3-3M4 14h14a2.5 2.5 0 1 1-2.5 2.5M4 18h8', stroke: color })];
  } else if (elementId === 'light') {
    shapes = [svgEl('polygon', { points: '12,2.5 14.5,9.5 21.5,12 14.5,14.5 12,21.5 9.5,14.5 2.5,12 9.5,9.5', fill: color, opacity: '0.32', stroke: color })];
  } else if (elementId === 'dark') {
    shapes = [svgEl('path', { d: 'M16.5 4.5a8 8 0 1 0 3 13 6.2 6.2 0 1 1-3-13z', fill: color, opacity: '0.35', stroke: color })];
  } else {
    shapes = [
      svgEl('polygon', { points: '12,4 20,12 12,20 4,12', stroke: color }),
      svgEl('circle', { cx: '12', cy: '12', r: '2.5', fill: color })
    ];
  }
  return svgEl('svg', {
    viewBox: '0 0 24 24', width: size, height: size,
    fill: 'none', 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'aria-hidden': 'true'
  }, shapes);
}

// Role Silhouette Motif inside Heraldic Crest (visually distinguishes Tank/Dealer/Buffer/Debuffer/CC/Healer/Pet!)
function roleMotifShapes(role, color, isBoss) {
  if (isBoss) {
    return [
      svgEl('path', { d: 'M10 15L14 18L20 9L26 18L30 15L28 26H12Z', fill: color, opacity: '0.35', stroke: '#f2e2bc', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: '20', cy: '19', r: '2.2', fill: '#f2e2bc' })
    ];
  }
  if (role === 'tank') {
    return [
      svgEl('path', { d: 'M20 9L29 12.5V20.5C29 25.5 24.8 29 20 31C15.2 29 11 25.5 11 20.5V12.5Z', fill: color, opacity: '0.28', stroke: color, 'stroke-width': 1.4 }),
      svgEl('line', { x1: '20', y1: '12', x2: '20', y2: '27', stroke: '#f2e2bc', 'stroke-width': 1.1, opacity: '0.8' })
    ];
  }
  if (role === 'dealer') {
    return [
      svgEl('path', { d: 'M11 28L27 12M23 11L28 11L28 16M13 12L27 26', stroke: color, 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
      svgEl('polygon', { points: '20,14 25,19 20,24 15,19', fill: color, opacity: '0.32' })
    ];
  }
  if (role === 'buffer') {
    return [
      svgEl('polygon', { points: '20,8 28,17 23,17 23,29 17,29 17,17 12,17', fill: color, opacity: '0.32', stroke: color, 'stroke-width': 1.3 })
    ];
  }
  if (role === 'debuffer') {
    return [
      svgEl('polygon', { points: '20,30 28,20 23,20 23,10 17,10 17,20 12,20', fill: color, opacity: '0.30', stroke: color, 'stroke-width': 1.3 }),
      svgEl('circle', { cx: '20', cy: '15', r: '2', fill: '#f2e2bc' })
    ];
  }
  if (role === 'cc') {
    return [
      svgEl('circle', { cx: '20', cy: '19', r: '8.5', stroke: color, 'stroke-width': 1.4, 'stroke-dasharray': '4 2.5' }),
      svgEl('polygon', { points: '20,13 26,19 20,25 14,19', fill: color, opacity: '0.38', stroke: '#f2e2bc', 'stroke-width': 1.1 })
    ];
  }
  if (role === 'healer') {
    return [
      svgEl('path', { d: 'M17 10H23V16H29V22H23V28H17V22H11V16H17Z', fill: color, opacity: '0.32', stroke: color, 'stroke-width': 1.3 })
    ];
  }
  // Pet geometric companion star
  return [
    svgEl('polygon', { points: '20,9 23.5,16 30.5,19.5 23.5,23 20,30 16.5,23 9.5,19.5 16.5,16', fill: color, opacity: '0.34', stroke: color, 'stroke-width': 1.3 })
  ];
}

const RARITY_STROKE = {
  UR: '#d95d4a',
  SSR: '#d6a449',
  SR: '#5a8ec9',
  R: '#589e82',
  N: '#8f897e'
};

// Race-Specific Outer Heraldic Frame Shapes (7 completely distinct silhouettes for collection richness!)
function raceFrameShapes(race, frameColor, isBoss) {
  const sw = isBoss ? 1.8 : 1.25;
  if (race === 'dragon') {
    return [
      svgEl('polygon', { points: '20,2 34,7 38,20 33,34 20,38 7,34 2,20 6,7', stroke: frameColor, 'stroke-width': sw }),
      svgEl('path', { d: 'M5 10L11 5M35 10L29 5M5 30L11 35M35 30L29 35', stroke: '#dfc082', 'stroke-width': 1.1 })
    ];
  }
  if (race === 'god') {
    return [
      svgEl('circle', { cx: '20', cy: '20', r: '17.5', stroke: frameColor, 'stroke-width': sw }),
      svgEl('polygon', { points: '20,2 23,7 20,10 17,7', fill: '#dfc082' }),
      svgEl('circle', { cx: '20', cy: '20', r: '14', stroke: '#dfc082', 'stroke-width': 0.7, 'stroke-dasharray': '3 3' })
    ];
  }
  if (race === 'monster') {
    return [
      svgEl('polygon', { points: '20,1.5 38.5,20 20,38.5 1.5,20', stroke: frameColor, 'stroke-width': sw }),
      svgEl('polygon', { points: '8,8 32,8 32,32 8,32', stroke: frameColor, 'stroke-width': 0.75, opacity: '0.55' })
    ];
  }
  if (race === 'fairy') {
    return [
      svgEl('path', { d: 'M20 3 C29 3 37 11 37 20 C37 29 29 37 20 37 C11 37 3 29 3 20 C3 11 11 3 20 3 Z', stroke: frameColor, 'stroke-width': sw }),
      svgEl('path', { d: 'M20 5 Q28 12 20 20 Q12 12 20 5 M20 35 Q28 28 20 20 Q12 28 20 35', stroke: '#dfc082', 'stroke-width': 0.65, opacity: '0.55' })
    ];
  }
  if (race === 'beast') {
    return [
      svgEl('polygon', { points: '6,3 34,3 37,16 30,36 20,38.5 10,36 3,16', stroke: frameColor, 'stroke-width': sw }),
      svgEl('path', { d: 'M8 7L13 12M32 7L27 12', stroke: frameColor, 'stroke-width': 1.2 })
    ];
  }
  if (race === 'machine') {
    return [
      svgEl('polygon', { points: '11,2.5 29,2.5 37.5,20 29,37.5 11,37.5 2.5,20', stroke: frameColor, 'stroke-width': sw }),
      svgEl('rect', { x: '7', y: '7', width: '26', height: '26', stroke: '#b89352', 'stroke-width': 0.7, opacity: '0.5' })
    ];
  }
  // Human: classic chamfered royal octagon
  return [
    svgEl('polygon', { points: '8,2 32,2 38,8 38,32 32,38 8,38 2,32 2,8', stroke: frameColor, 'stroke-width': sw }),
    svgEl('polygon', { points: '11,5 29,5 35,11 35,29 29,35 11,35 5,29 5,11', stroke: '#b89352', 'stroke-width': 0.65, opacity: '0.5' })
  ];
}

// Deterministic per-entity unique filigree accent (each character/pet gets its own visual signature!)
function uniqueEntityAccent(entity, elColor) {
  const str = String(entity.id || entity.name || '');
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  const variant = h % 4;
  const out = [];
  if (variant === 0) {
    out.push(svgEl('circle', { cx: '7', cy: '7', r: '1.6', fill: elColor }), svgEl('circle', { cx: '33', cy: '7', r: '1.6', fill: elColor }));
  } else if (variant === 1) {
    out.push(svgEl('polygon', { points: '20,3 22.5,5.5 20,8 17.5,5.5', fill: elColor }));
  } else if (variant === 2) {
    out.push(svgEl('line', { x1: '4', y1: '20', x2: '8', y2: '20', stroke: elColor, 'stroke-width': 1.5 }), svgEl('line', { x1: '32', y1: '20', x2: '36', y2: '20', stroke: elColor, 'stroke-width': 1.5 }));
  } else {
    out.push(svgEl('polygon', { points: '6,33 9,30 9,34', fill: elColor }), svgEl('polygon', { points: '34,7 31,10 31,6', fill: elColor }));
  }
  if (entity.rarity === 'UR' || entity.rarity === 'SSR') {
    out.push(svgEl('path', { d: 'M14 6.5L17 8.5L20 4.5L23 8.5L26 6.5', stroke: entity.rarity === 'UR' ? '#f2cf78' : '#dfc082', 'stroke-width': 1.25 }));
  }
  return out;
}

export function makeCrestSigil(entity, large = false) {
  const wrap = document.createElement('div');
  wrap.className = `sigil-badge${large ? ' is-lg' : ''}`;
  const elColor = (ELEMENT_META[entity.element] || ELEMENT_META.none).color;
  const frameColor = entity.isBoss
    ? '#e36559'
    : entity.rarity
      ? (RARITY_STROKE[entity.rarity] || '#8f8d87')
      : '#7a643b';
  wrap.style.borderColor = frameColor;

  const size = large ? 48 : 32;
  const svg = svgEl('svg', {
    viewBox: '0 0 40 40',
    width: size,
    height: size,
    fill: 'none',
    'aria-hidden': 'true'
  }, [
    ...raceFrameShapes(entity.race, frameColor, entity.isBoss),
    ...uniqueEntityAccent(entity, elColor),
    ...roleMotifShapes(entity.role, elColor, entity.isBoss)
  ]);

  wrap.appendChild(svg);
  return wrap;
}

// Multiverse Crossing Title Emblem (Clockwork Gear + Astral Orbit + Arcana Star + Relic Core; 100% CSP Safe)
export function makeTitleCrest() {
  const gearTicks = [];
  for (let i = 0; i < 12; i++) {
    const rad = (Math.PI * 2 * i) / 12;
    const x1 = (64 + Math.cos(rad) * 53).toFixed(1);
    const y1 = (64 + Math.sin(rad) * 53).toFixed(1);
    const x2 = (64 + Math.cos(rad) * 59).toFixed(1);
    const y2 = (64 + Math.sin(rad) * 59).toFixed(1);
    gearTicks.push(svgEl('line', { x1, y1, x2, y2, stroke: i % 3 === 0 ? '#e2c484' : '#7b93b0', 'stroke-width': i % 3 === 0 ? 1.8 : 1.1 }));
  }
  const outer = svgEl('g', { class: 'anim-ritual-cw svg-origin-64' }, [
    svgEl('circle', { cx: '64', cy: '64', r: '53', stroke: '#7b93b0', 'stroke-width': 1.2, 'stroke-dasharray': '10 4' }),
    svgEl('polygon', { points: '64,13 100,28 115,64 100,100 64,115 28,100 13,64 28,28', stroke: '#7a643b', 'stroke-width': 1.1 }),
    ...gearTicks
  ]);
  const inner = svgEl('g', { class: 'anim-ritual-ccw svg-origin-64' }, [
    svgEl('circle', { cx: '64', cy: '64', r: '40', stroke: '#e2c484', 'stroke-width': 1.15 }),
    svgEl('polygon', { points: '64,21 73,53 107,64 73,75 64,107 55,75 21,64 55,53', stroke: '#e2c484', fill: 'rgba(190,152,84,0.12)', 'stroke-width': 1.2 }),
    svgEl('polygon', { points: '64,30 94,82 34,82', stroke: '#adc4de', 'stroke-width': 0.85, opacity: '0.72' }),
    svgEl('polygon', { points: '64,98 94,46 34,46', stroke: '#adc4de', 'stroke-width': 0.85, opacity: '0.72' })
  ]);
  const core = svgEl('g', {}, [
    svgEl('polygon', { points: '64,45 83,64 64,83 45,64', fill: 'rgba(188,69,59,0.42)', stroke: '#f3e4c0', 'stroke-width': 1.5 }),
    svgEl('circle', { cx: '64', cy: '64', r: '6.5', fill: '#e2c484' }),
    svgEl('circle', { cx: '64', cy: '64', r: '2.5', fill: '#adc4de' })
  ]);
  return svgEl('svg', { viewBox: '0 0 128 128', width: 120, height: 120, fill: 'none', 'aria-hidden': 'true' }, [outer, inner, core]);
}

// Summon Ritual Geometric Circle (100% CSP Safe — uses CSS class svg-origin-80)
export function makeSummonCircle(color = '#dfc082', active = false) {
  const ring1 = svgEl('g', { class: 'anim-ritual-cw svg-origin-80' }, [
    svgEl('circle', { cx: '80', cy: '80', r: '68', stroke: color, 'stroke-width': active ? 2.4 : 1.4, 'stroke-dasharray': '10 5' }),
    svgEl('polygon', { points: '80,16 125,35 144,80 125,125 80,144 35,125 16,80 35,35', stroke: color, 'stroke-width': 1.1, opacity: '0.72' })
  ]);
  const ring2 = svgEl('g', { class: 'anim-ritual-ccw svg-origin-80' }, [
    svgEl('circle', { cx: '80', cy: '80', r: '50', stroke: '#b89352', 'stroke-width': 1.2 }),
    svgEl('polygon', { points: '80,30 123,105 37,105', stroke: color, 'stroke-width': 1.3, opacity: '0.86' }),
    svgEl('polygon', { points: '80,130 123,55 37,55', stroke: color, 'stroke-width': 1.3, opacity: '0.86' })
  ]);
  const gem = svgEl('polygon', {
    points: '80,56 104,80 80,104 56,80',
    fill: active ? color : 'rgba(184,147,82,0.22)',
    stroke: '#f2e2bc',
    'stroke-width': 1.8
  });
  return svgEl('svg', { viewBox: '0 0 160 160', width: 118, height: 118, fill: 'none', 'aria-hidden': 'true' }, [ring1, ring2, gem]);
}

// Sacred Veins (聖脈) Constellation Visual Diagram WITH Clear Branch Labels!
export function makeVeinsDiagram(unlockedIds = []) {
  const unlocked = new Set(unlockedIds);
  const children = [];
  const yRows = [22, 54, 86];

  SACRED_VEINS.branches.forEach((branch, bIdx) => {
    const y = yRows[bIdx];
    const lbl = svgEl('text', {
      x: 4, y: y + 4, fill: branch.color, 'font-size': '10.5', 'font-weight': '700'
    });
    lbl.textContent = branch.name;
    children.push(lbl);

    children.push(svgEl('line', { x1: 58, y1: y, x2: 300, y2: y, stroke: '#3a342c', 'stroke-width': 2 }));
    branch.nodes.forEach((node, nIdx) => {
      const x = 68 + nIdx * 56;
      const isOpen = unlocked.has(node.id);
      if (nIdx > 0 && isOpen) {
        children.push(svgEl('line', { x1: x - 56, y1: y, x2: x, y2: y, stroke: branch.color, 'stroke-width': 2.6 }));
      }
      if (node.keystone) {
        children.push(svgEl('polygon', {
          points: `${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`,
          fill: isOpen ? branch.color : '#171412',
          stroke: isOpen ? '#f2e2bc' : '#5e564a',
          'stroke-width': 1.6
        }));
      } else {
        children.push(svgEl('circle', {
          cx: x, cy: y, r: 7,
          fill: isOpen ? branch.color : '#171412',
          stroke: isOpen ? '#f2e2bc' : '#5e564a',
          'stroke-width': 1.4
        }));
      }
    });
  });

  return svgEl('svg', { viewBox: '0 0 320 106', width: '100%', height: 96, fill: 'none', 'aria-hidden': 'true' }, children);
}

// Seven Gates (扉Ⅰ〜Ⅶ) Visual Archway Diagram
export function makeGatesDiagram(currentGate = 0) {
  const romans = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ'];
  const children = [
    svgEl('line', { x1: 22, y1: 42, x2: 298, y2: 42, stroke: '#4f3f24', 'stroke-width': 2 })
  ];
  for (let i = 0; i < 7; i++) {
    const x = 28 + i * 44;
    const isOpen = i < currentGate;
    const isNext = i === currentGate;
    if (i > 0 && isOpen) {
      children.push(svgEl('line', { x1: x - 44, y1: 42, x2: x, y2: 42, stroke: '#dfc082', 'stroke-width': 2.6 }));
    }
    children.push(svgEl('path', {
      d: `M${x - 13} 58 V36 A13 13 0 0 1 ${x + 13} 36 V58 Z`,
      fill: isOpen ? 'rgba(184,147,82,0.34)' : isNext ? 'rgba(184,66,55,0.22)' : '#141210',
      stroke: isOpen ? '#f2e2bc' : isNext ? '#e06154' : '#57524a',
      'stroke-width': isOpen || isNext ? 1.8 : 1.1
    }));
    const t = svgEl('text', {
      x, y: 46, 'text-anchor': 'middle',
      fill: isOpen ? '#f2e2bc' : isNext ? '#ffd3cb' : '#8c8170',
      'font-size': '11', 'font-weight': '700'
    });
    t.textContent = romans[i];
    children.push(t);
  }
  return svgEl('svg', { viewBox: '0 0 320 70', width: '100%', height: 64, fill: 'none', 'aria-hidden': 'true' }, children);
}

// Custom Schematic Diagrams for the 4-Step Tutorial Upper Preview (Zero Empty Space!)
export function makeTutorialDiagram(stepIndex) {
  const shapes = [];
  if (stepIndex === 0) {
    // Split viewing + lower thumb control schematic
    shapes.push(
      svgEl('rect', { x: 112, y: 6, width: 96, height: 84, rx: 8, stroke: '#b89352', 'stroke-width': 1.5, fill: '#151311' }),
      svgEl('rect', { x: 118, y: 12, width: 84, height: 34, fill: 'rgba(184,147,82,0.14)', stroke: '#786037' }),
      svgEl('line', { x1: 114, y1: 50, x2: 206, y2: 50, stroke: '#dfc082', 'stroke-width': 1.6 }),
      svgEl('rect', { x: 118, y: 54, width: 84, height: 30, fill: 'rgba(184,66,55,0.20)', stroke: '#e06154' })
    );
    const t1 = svgEl('text', { x: 160, y: 32, 'text-anchor': 'middle', fill: '#f3e4c0', 'font-size': '10' });
    t1.textContent = '状況・詳細';
    const t2 = svgEl('text', { x: 160, y: 72, 'text-anchor': 'middle', fill: '#ffd3cb', 'font-size': '10', 'font-weight': '700' });
    t2.textContent = '片手操作盤';
    shapes.push(t1, t2);
  } else if (stepIndex === 1) {
    // Utility AI + Doctrine + ATB battle cycle
    const labels = ['戦術方針', '行動ゲージ', '最適技発動'];
    labels.forEach((lbl, i) => {
      const x = 18 + i * 102;
      shapes.push(svgEl('rect', { x, y: 28, width: 84, height: 36, rx: 3, fill: '#1d1915', stroke: i === 2 ? '#e06154' : '#b89352', 'stroke-width': 1.3 }));
      const t = svgEl('text', { x: x + 42, y: 50, 'text-anchor': 'middle', fill: '#f2e2bc', 'font-size': '10.5', 'font-weight': '700' });
      t.textContent = lbl;
      shapes.push(t);
      if (i < 2) {
        shapes.push(svgEl('path', { d: `M${x + 87} 46 H${x + 99} M${x + 95} 42 L${x + 99} 46 L${x + 95} 50`, stroke: '#dfc082', 'stroke-width': 1.5 }));
      }
    });
  } else if (stepIndex === 2) {
    // 7 Gates & 5 Growth Systems emblem
    return makeGatesDiagram(4);
  } else {
    // 6 PvE modes hex constellation
    const modes = ['通常', '塔Ⅰ-Ⅴ', 'レイド', '闘技場', '訓練場', '総力戦'];
    modes.forEach((m, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 20 + col * 98;
      const y = 12 + row * 42;
      shapes.push(svgEl('rect', { x, y, width: 86, height: 32, rx: 3, fill: '#1d1915', stroke: '#b89352', 'stroke-width': 1.2 }));
      const t = svgEl('text', { x: x + 43, y: y + 20, 'text-anchor': 'middle', fill: '#f2e2bc', 'font-size': '11', 'font-weight': '700' });
      t.textContent = m;
      shapes.push(t);
    });
  }
  return svgEl('svg', { viewBox: '0 0 320 94', width: '100%', height: 86, fill: 'none', 'aria-hidden': 'true' }, shapes);
}
