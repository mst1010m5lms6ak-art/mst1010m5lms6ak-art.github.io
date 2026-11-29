'use strict';

// =========================================================================
// 数値フォーマット（枠溢れ完全防止）＆ 安全なDOM生成ユーティリティ
// innerHTML / outerHTML / insertAdjacentHTML を一切使用しない
// =========================================================================

export function formatNum(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs < 1000) return sign + Math.floor(abs).toString();
  if (abs < 10000) return sign + Math.floor(abs).toLocaleString('en-US');
  if (abs < 1e6) return sign + (abs / 1e3).toFixed(abs < 1e5 ? 1 : 0) + 'K';
  if (abs < 1e9) return sign + (abs / 1e6).toFixed(abs < 1e8 ? 2 : 1) + 'M';
  if (abs < 1e12) return sign + (abs / 1e9).toFixed(abs < 1e11 ? 2 : 1) + 'B';
  if (abs < 1e15) return sign + (abs / 1e12).toFixed(abs < 1e14 ? 2 : 1) + 'T';
  return sign + abs.toExponential(1).replace('+', '');
}

export function formatPct(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '0%';
  return `${Math.round(n)}%`;
}

export function formatDuration(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}時間${m}分`;
  if (m > 0) return `${m}分${sec}秒`;
  return `${sec}秒`;
}

export function clearNode(node) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function el(tag, opts = null, ...children) {
  const node = document.createElement(tag);
  if (opts) {
    if (opts.className) node.className = opts.className;
    if (opts.id) node.id = opts.id;
    if (opts.text !== undefined) node.textContent = String(opts.text);
    if (opts.type) node.type = opts.type;
    if (opts.disabled !== undefined) node.disabled = Boolean(opts.disabled);
    if (opts.placeholder) node.placeholder = opts.placeholder;
    if (opts.value !== undefined) node.value = String(opts.value);
    if (opts.ariaLabel) node.setAttribute('aria-label', opts.ariaLabel);
    if (opts.dataset) {
      for (const [k, v] of Object.entries(opts.dataset)) {
        if (v !== undefined && v !== null) node.dataset[k] = String(v);
      }
    }
    if (opts.on) {
      for (const [evt, fn] of Object.entries(opts.on)) {
        node.addEventListener(evt, fn);
      }
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

// 日付ベース決定論的PRNG（オフライン日替わり法則変異用）
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLocalDaySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
