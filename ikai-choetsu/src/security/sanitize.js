// 安全なDOM/SVG生成・プロトタイプ汚染防止・不変凍結ユーティリティ

const SVG_NS = 'http://www.w3.org/2000/svg';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_SVG_TAGS = new Set([
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line',
]);
const ALLOWED_SVG_ATTRS = new Set([
  'viewBox', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-opacity',
  'fill-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray',
  'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'points', 'transform', 'class', 'aria-hidden',
]);

/**
 * オブジェクトを再帰的に凍結し、実行時のマスターデータ改ざんを防止する
 */
export function deepFreeze(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val && typeof val === 'object' && !Object.isFrozen(val)) {
      deepFreeze(val);
    }
  }
  return obj;
}

/**
 * プロトタイプ汚染キーを除去しながらJSONを安全にパースする
 */
export function safeJsonParse(raw, maxLen = 600000) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > maxLen) {
    throw new Error('INVALID_PAYLOAD_SIZE');
  }
  const parsed = JSON.parse(raw, (key, value) => {
    if (FORBIDDEN_KEYS.has(key)) return undefined;
    return value;
  });
  return stripDangerousKeys(parsed);
}

export function stripDangerousKeys(value, depth = 0) {
  if (depth > 20 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }
  const clean = Object.create(null);
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return Object.assign({}, clean);
}

/**
 * 数値を安全範囲にクランプする
 */
export function clampInt(val, min, max, fallback = min) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

export function clampNum(val, min, max, fallback = min) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

/**
 * XSSを構造的に防ぐ安全なHTML要素生成（innerHTML不使用）
 */
export function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.id) node.id = options.id;
  if (options.text !== undefined && options.text !== null) {
    node.textContent = String(options.text);
  }
  if (options.type && (tag === 'button' || tag === 'input')) {
    node.type = options.type;
  }
  if (options.disabled !== undefined) node.disabled = Boolean(options.disabled);
  if (options.title) node.title = String(options.title);
  if (options.attrs) {
    for (const [k, v] of Object.entries(options.attrs)) {
      if (k.toLowerCase().startsWith('on')) continue;
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
  }
  if (options.dataset) {
    for (const [k, v] of Object.entries(options.dataset)) {
      if (v !== undefined && v !== null) node.dataset[k] = String(v);
    }
  }
  if (options.style) {
    for (const [k, v] of Object.entries(options.style)) {
      if (v !== undefined && v !== null) node.style[k] = String(v);
    }
  }
  if (options.on) {
    for (const [evt, fn] of Object.entries(options.on)) {
      if (typeof fn === 'function') node.addEventListener(evt, fn);
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else if (child instanceof Node) {
      node.appendChild(child);
    }
  }
  return node;
}

/**
 * ホワイトリスト検証付きの安全なSVG要素生成
 */
export function svgEl(tag, attrs = {}, children = []) {
  if (!ALLOWED_SVG_TAGS.has(tag)) {
    throw new Error(`DISALLOWED_SVG_TAG:${tag}`);
  }
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (!ALLOWED_SVG_ATTRS.has(k)) continue;
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child instanceof Node) node.appendChild(child);
  }
  return node;
}

/**
 * コンテナの中身を安全に全消去する
 */
export function clearNode(node) {
  while (node && node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

/**
 * 大きな数値をはみ出しゼロのコンパクト表記に変換（例：124500 -> 12.4万）
 */
export function formatCompact(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(abs >= 1e9 ? 1 : 2)}億`;
  if (abs >= 1e4) return `${sign}${(abs / 1e4).toFixed(abs >= 1e6 ? 0 : 1)}万`;
  return `${sign}${Math.round(abs).toLocaleString('ja-JP')}`;
}

export function formatExact(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('ja-JP');
}
