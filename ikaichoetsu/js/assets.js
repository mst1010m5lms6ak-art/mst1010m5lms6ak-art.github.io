/* 異界超越 — asset-studio 自作アトラス読込・アイコンDOM生成ヘルパー */
'use strict';

window.IC = window.IC || {};

window.IC.Assets = (function () {
  const images = new Map();
  let ready = false;

  function loadImage(key, src) {
    return new Promise(function (resolve) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = function () { images.set(key, img); resolve(true); };
      img.onerror = function () { resolve(false); };
      img.src = src;
    });
  }

  function preloadAll() {
    const M = window.IC_ATLAS_META;
    if (!M) return Promise.resolve(false);
    const list = [
      ['chars', M.chars.file],
      ['enemies', M.enemies.file],
      ['bosses', M.bosses.file],
      ['equip', M.equip.file],
      ['icons', M.icons.file],
      ['relics', M.relics.file],
      ['fxPhys', M.fxPhys.file],
      ['fxMagic', M.fxMagic.file],
      ['bg', M.bg.file],
      ['emblem', M.emblem.file]
    ];
    return Promise.all(list.map(function (pair) { return loadImage(pair[0], pair[1]); }))
      .then(function () { ready = true; return true; });
  }

  function getImg(key) {
    return images.get(key) || null;
  }

  function isReady() { return ready; }

  // CSS background-position で鮮明な整数倍ドット絵アイコン DOM を生成（Canvas乱立せず超軽量・低発熱！）
  function makeAtlasIcon(atlasKey, itemId, displayPx) {
    const M = window.IC_ATLAS_META && window.IC_ATLAS_META[atlasKey];
    const span = document.createElement('span');
    span.className = 'ico-atlas';
    span.setAttribute('aria-hidden', 'true');
    const size = displayPx || 16;
    span.style.width = size + 'px';
    span.style.height = size + 'px';
    if (!M || !M.map || !M.map[itemId]) return span;
    const r = M.map[itemId];
    const sx = size / r.w;
    const sy = size / r.h;
    span.style.backgroundImage = 'url("' + M.file + '")';
    span.style.backgroundSize = Math.round(M.w * sx) + 'px ' + Math.round(M.h * sy) + 'px';
    span.style.backgroundPosition = '-' + Math.round(r.x * sx) + 'px -' + Math.round(r.y * sy) + 'px';
    return span;
  }

  function icon(id, size) {
    return makeAtlasIcon('icons', id, size || 16);
  }

  function equipIcon(id, size) {
    return makeAtlasIcon('equip', id, size || 24);
  }

  function relicIcon(id, size) {
    return makeAtlasIcon('relics', id, size || 20);
  }

  function charThumb(id, size, frame) {
    const M = window.IC_ATLAS_META && window.IC_ATLAS_META.chars;
    const span = document.createElement('span');
    span.className = 'ico-atlas';
    span.setAttribute('aria-hidden', 'true');
    const sz = size || 32;
    span.style.width = sz + 'px';
    span.style.height = sz + 'px';
    if (!M || !M.map || !M.map[id]) return span;
    const r = M.map[id];
    const f = frame || 0;
    const s = sz / r.w;
    span.style.backgroundImage = 'url("' + M.file + '")';
    span.style.backgroundSize = Math.round(M.w * s) + 'px ' + Math.round(M.h * s) + 'px';
    span.style.backgroundPosition = '-' + Math.round(f * r.w * s) + 'px -' + Math.round(r.y * s) + 'px';
    return span;
  }

  function enemyThumb(id, size, isBoss, frame) {
    const key = isBoss ? 'bosses' : 'enemies';
    const M = window.IC_ATLAS_META && window.IC_ATLAS_META[key];
    const span = document.createElement('span');
    span.className = 'ico-atlas';
    span.setAttribute('aria-hidden', 'true');
    const sz = size || 32;
    span.style.width = sz + 'px';
    span.style.height = sz + 'px';
    if (!M || !M.map || !M.map[id]) return span;
    const r = M.map[id];
    const f = frame || 0;
    const s = sz / r.w;
    span.style.backgroundImage = 'url("' + M.file + '")';
    span.style.backgroundSize = Math.round(M.w * s) + 'px ' + Math.round(M.h * s) + 'px';
    span.style.backgroundPosition = '-' + Math.round(f * r.w * s) + 'px -' + Math.round(r.y * s) + 'px';
    return span;
  }

  return Object.freeze({
    preloadAll,
    getImg,
    isReady,
    icon,
    equipIcon,
    relicIcon,
    charThumb,
    enemyThumb
  });
})();
