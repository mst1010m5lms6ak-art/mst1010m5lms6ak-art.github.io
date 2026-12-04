/* 異界超越 — 60fps 低発熱 Canvas2D 描画エンジン v2
   ※ HD-2D風パース水平帯床・空気遠近霧・暖色ビネットをオフスクリーンへ1回焼込（毎フレーム負荷ゼロ）
   ※ alpha:false / DPR上限2 / 固定長オブジェクトプール / shadowBlur禁止 / 全画面フラッシュ禁止 / visibilitychange停止 */
'use strict';

window.IC = window.IC || {};

window.IC.Renderer = (function () {
  let canvas = null;
  let ctx = null;
  let cssW = 390, cssH = 380, dpr = 1;
  let rafId = 0;
  let lastTs = 0;
  let clock = 0;
  let active = false;
  let mode = 'title'; // 'title' | 'battle' | 'diorama' | 'stage_preview' | 'party_diorama'
  let dioramaTheme = 'iron';
  let previewData = null;
  let battleSess = null;
  let battleSpeed = 2;
  let battlePaused = false;
  let battleStepAccum = 0;
  let hitstop = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let lightFx = false;
  let showDmgNum = true;
  let onBattleEndCb = null;
  let onBattleTickCb = null;
  let battleEndNotified = false;
  let lastPortraitFrame = -1;

  // 背景オフスクリーンキャッシュ（毎フレーム gradient 生成を完全排除）
  let bgCache = null;
  let bgCacheKey = '';

  // 固定長オブジェクトプール（GCスパイクゼロ・低発熱）
  const MAX_FX = 28;
  const fxPool = Array.from({ length: MAX_FX }, () => ({ active: false, fx: '', isMagic: false, x: 0, y: 0, t: 0, dur: 0.30, scale: 2 }));

  const MAX_POP = 36;
  const popPool = Array.from({ length: MAX_POP }, () => ({ active: false, text: '', sub: '', color: '#fff', x: 0, y: 0, vy: -30, t: 0, dur: 0.85, big: false }));

  const MAX_PART = 44;
  const partPool = Array.from({ length: MAX_PART }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, size: 2, color: '#f2dc9f', t: 0, dur: 0.6 }));

  const AMBIENT_MOTES = Array.from({ length: 18 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    spd: 0.014 + (i % 4) * 0.005,
    sz: i % 3 === 0 ? 3 : 2,
    ph: i * 1.3
  }));

  function spawnFx(fx, isMagic, x, y, scale) {
    for (let i = 0; i < MAX_FX; i++) {
      if (!fxPool[i].active) {
        const o = fxPool[i];
        o.active = true; o.fx = fx; o.isMagic = isMagic;
        o.x = x; o.y = y; o.t = 0; o.dur = 0.29; o.scale = scale || 2;
        return;
      }
    }
  }

  // 同時ヒットのダメージ数値が重ならないよう縦スタガー補正！
  function spawnPop(text, sub, color, x, y, big) {
    if (!showDmgNum) return;
    let stackShift = 0;
    for (let i = 0; i < MAX_POP; i++) {
      const p = popPool[i];
      if (p.active && p.t < 0.32 && Math.abs(p.x - x) < 38 && Math.abs(p.y - (y - 10 - stackShift)) < 15) {
        stackShift += 15;
      }
    }
    for (let i = 0; i < MAX_POP; i++) {
      if (!popPool[i].active) {
        const o = popPool[i];
        o.active = true; o.text = text; o.sub = sub || ''; o.color = color || '#fff';
        o.x = Math.max(26, Math.min(cssW - 26, x + (Math.random() - 0.5) * 10));
        o.y = Math.max(42, y - 10 - stackShift);
        o.vy = big ? -30 : -24;
        o.t = 0; o.dur = big ? 0.92 : 0.76; o.big = Boolean(big);
        return;
      }
    }
  }

  function spawnBurst(x, y, color, count) {
    if (lightFx) return;
    let made = 0;
    for (let i = 0; i < MAX_PART && made < count; i++) {
      if (!partPool[i].active) {
        const o = partPool[i];
        const a = Math.random() * Math.PI * 2;
        const sp = 24 + Math.random() * 56;
        o.active = true; o.x = x; o.y = y;
        o.vx = Math.cos(a) * sp; o.vy = Math.sin(a) * sp - 18;
        o.size = Math.random() < 0.4 ? 3 : 2;
        o.color = color; o.t = 0; o.dur = 0.34 + Math.random() * 0.22;
        made++;
      }
    }
  }

  function clearPools() {
    for (let i = 0; i < MAX_FX; i++) fxPool[i].active = false;
    for (let i = 0; i < MAX_POP; i++) popPool[i].active = false;
    for (let i = 0; i < MAX_PART; i++) partPool[i].active = false;
  }

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d', { alpha: false });
    resize();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') stop();
      else start();
    });
    start();
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    cssW = Math.max(160, Math.round(rect.width));
    cssH = Math.max(120, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = Math.round(cssW * dpr);
    const nh = Math.round(cssH * dpr);
    if (canvas.width !== nw || canvas.height !== nh) {
      canvas.width = nw;
      canvas.height = nh;
      bgCacheKey = '';
    }
  }

  function setOptions(opts) {
    if (typeof opts.speed === 'number') battleSpeed = opts.speed;
    if (typeof opts.lightFx === 'boolean') lightFx = opts.lightFx;
    if (typeof opts.showDmgNum === 'boolean') showDmgNum = opts.showDmgNum;
  }

  function setMode(newMode, payload) {
    mode = newMode;
    previewData = payload || null;
    if (newMode === 'diorama' || newMode === 'stage_preview' || newMode === 'party_diorama') {
      dioramaTheme = (payload && payload.theme) || 'iron';
    } else if (newMode === 'battle') {
      battleSess = payload.session;
      onBattleEndCb = payload.onEnd || null;
      onBattleTickCb = payload.onTick || null;
      battleEndNotified = Boolean(battleSess && battleSess.finished);
      battlePaused = false;
      battleStepAccum = 0.24;
      clearPools();
    } else if (newMode === 'title') {
      battleSess = null;
      battlePaused = false;
      clearPools();
    }
  }

  function setPaused(p) { battlePaused = Boolean(p); }

  // HD-2D風 空気遠近＋パース付き水平床オフスクリーンキャッシュ（1回だけ描画！）
  function getBgCanvas(themeId) {
    const isTitle = (mode === 'title');
    const key = themeId + '_' + (isTitle ? 'T' : 'G') + '_' + cssW + 'x' + cssH + '_' + (window.IC.Assets.isReady() ? '1' : '0');
    if (bgCache && bgCacheKey === key) return bgCache;
    if (!bgCache) bgCache = document.createElement('canvas');
    bgCache.width = cssW;
    bgCache.height = cssH;
    const b = bgCache.getContext('2d', { alpha: false });
    b.imageSmoothingEnabled = false;

    const paletteMap = {
      iron:    ['#0b101b', '#1b273d', '#3a4b69', '#8ea8cc', '#d4b26e'],
      shrine:  ['#160b10', '#381b21', '#69302e', '#d97a5b', '#f5c76e'],
      steam:   ['#10131c', '#29231d', '#4d3e2b', '#c29e63', '#8cd6e8'],
      grove:   ['#081410', '#163024', '#2a523b', '#76c496', '#e8db89'],
      dune:    ['#181115', '#3e2918', '#6e4a27', '#e6b868', '#fff0b3'],
      frost:   ['#0a1524', '#1a3654', '#315d82', '#a6e0ff', '#eef9ff'],
      abyss:   ['#0d0814', '#241633', '#422859', '#a974cf', '#e88fb0'],
      sanctum: ['#10121e', '#232538', '#42425c', '#c9b88e', '#f5de9c'],
      arena:   ['#18100d', '#3a2419', '#613c26', '#d98f5c', '#f5ce7d'],
      tower:   ['#0b1120', '#1a2744', '#314570', '#8bb6eb', '#f2da8d'],
      raid:    ['#16090d', '#3b161c', '#632428', '#e67948', '#ffe08a'],
      total:   ['#120f0a', '#2e2416', '#544024', '#e3bf6d', '#fff4cc']
    };
    const [skyTop, skyMid, skyHor, hazeCol, starCol] = paletteMap[themeId] || paletteMap.iron;

    const horizonY = Math.round(cssH * (isTitle ? 0.52 : 0.39));
    const g = b.createLinearGradient(0, 0, 0, horizonY);
    g.addColorStop(0, skyTop);
    g.addColorStop(0.62, skyMid);
    g.addColorStop(1, skyHor);
    b.fillStyle = g;
    b.fillRect(0, 0, cssW, horizonY);

    // 控えめな星点（上空のみ）
    b.fillStyle = starCol;
    for (let i = 0; i < 30; i++) {
      const sx = Math.round((i * 97 + themeId.length * 37) % cssW);
      const sy = Math.round(6 + ((i * 53) % Math.max(20, horizonY - 34)));
      b.globalAlpha = (i % 4 === 0) ? 0.62 : 0.24;
      b.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }

    // テーマ別の遠景天体・薄雲帯（中央タイトル紋章を避けて左右オフセット配置）
    const orbX = Math.round(cssW * (isTitle ? 0.82 : (themeId.length % 2 === 0 ? 0.78 : 0.22)));
    const orbY = Math.round(horizonY * 0.34);
    b.globalAlpha = themeId === 'dune' || themeId === 'raid' ? 0.20 : 0.14;
    b.fillStyle = starCol;
    b.beginPath();
    b.arc(orbX, orbY, isTitle ? 16 : 20, 0, Math.PI * 2);
    b.fill();
    b.globalAlpha = 0.09;
    b.beginPath();
    b.arc(orbX, orbY, isTitle ? 26 : 32, 0, Math.PI * 2);
    b.fill();
    // 水平のピクセル薄雲
    b.fillStyle = hazeCol;
    for (let ci = 0; ci < 4; ci++) {
      const cx0 = Math.round(((ci * 113 + themeId.charCodeAt(0) * 19) % (cssW + 60)) - 30);
      const cy0 = Math.round(horizonY * (0.28 + ci * 0.13));
      const cw = 54 + (ci % 3) * 26;
      b.globalAlpha = 0.08 + (ci % 2) * 0.04;
      b.fillRect(cx0, cy0, cw, 4);
      b.fillRect(cx0 + 10, cy0 - 3, cw - 20, 3);
    }
    b.globalAlpha = 1;

    // 遠景の山並みレイヤー1（薄く・空の色に溶ける空気遠近）
    b.fillStyle = skyHor;
    b.globalAlpha = 0.55;
    for (let x = 0; x < cssW; x += 8) {
      const h1 = 16 + Math.round(Math.abs(Math.sin(x * 0.015 + themeId.length * 0.7)) * 26);
      b.fillRect(x, horizonY - h1, 8, h1);
    }
    // 中景の山並みレイヤー2（やや濃く・低く）
    b.fillStyle = skyMid;
    b.globalAlpha = 0.88;
    for (let x = 0; x < cssW; x += 6) {
      const h2 = 8 + Math.round(Math.abs(Math.sin(x * 0.028 + themeId.length * 1.9 + 1.2)) * 16);
      b.fillRect(x, horizonY - h2, 6, h2);
    }
    b.globalAlpha = 1;

    // 遠景モニュメント（左右非対称の脇配置 — 中央のタイトル紋章やボスを絶対に邪魔しない！）
    const bgImg = window.IC.Assets.getImg('bg');
    const bgM = window.IC_ATLAS_META && window.IC_ATLAS_META.bg && window.IC_ATLAS_META.bg.map[themeId];
    if (bgImg && bgM) {
      const mr = bgM.mon;
      const flankXs = isTitle
        ? [Math.round(cssW * 0.06), Math.round(cssW * 0.80)]
        : [Math.round(cssW * 0.04), Math.round(cssW * 0.24), Math.round(cssW * 0.72), Math.round(cssW * 0.88)];
      flankXs.forEach((fx, idx) => {
        const sc = (idx === 0 || idx === flankXs.length - 1) ? 1.55 : 1.15;
        const mw = Math.round(32 * sc), mh = Math.round(48 * sc);
        b.globalAlpha = (idx === 0 || idx === flankXs.length - 1) ? 0.72 : 0.42;
        b.drawImage(bgImg, mr.x, mr.y, mr.w, mr.h, fx, horizonY - mh + 10, mw, mh);
      });
      b.globalAlpha = 1;

      // ★ パース付き水平床バンド描画（左右反転＋明暗ゆらぎで単調反復を排除！）
      const tr = bgM.tile;
      const floorH = cssH - horizonY;
      const seedBase = themeId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0);
      let curY = horizonY;
      let band = 0;
      while (curY < cssH) {
        const t = (curY - horizonY) / Math.max(1, floorH); // 0(奥) -> 1(手前)
        const stripH = Math.max(6, Math.round(8 + t * 24));
        const tileW = Math.round(28 + t * 34);
        const shiftX = ((band * 7 + (band % 2) * 5) % 10) * Math.round(tileW * 0.1);
        let colIdx = 0;
        for (let x = -shiftX; x < cssW; x += tileW) {
          const h = ((seedBase + band * 31 + colIdx * 73) * 2654435761) >>> 24;
          if (h & 1) {
            b.save();
            b.translate(x + tileW, curY);
            b.scale(-1, 1);
            b.drawImage(bgImg, tr.x, tr.y, tr.w, tr.h, 0, 0, tileW, stripH);
            b.restore();
          } else {
            b.drawImage(bgImg, tr.x, tr.y, tr.w, tr.h, x, curY, tileW, stripH);
          }
          // 決定論的な石材トーン揺らぎ（自然な風合い）
          if (h % 5 === 0) {
            b.fillStyle = 'rgba(0,0,0,0.12)';
            b.fillRect(x, curY, tileW, stripH);
          } else if (h % 7 === 0) {
            b.fillStyle = hexToRgba(hazeCol, 0.065);
            b.fillRect(x + 1, curY + 1, Math.max(2, tileW - 2), Math.max(2, stripH - 2));
          }
          // わずかな目地アクセント
          if (h % 11 === 0 && stripH >= 10) {
            b.fillStyle = 'rgba(6,8,14,0.28)';
            b.fillRect(x + (h % Math.max(4, tileW - 6)), curY + 2, 2, Math.max(3, Math.round(stripH * 0.5)));
          }
          colIdx++;
        }
        curY += stripH;
        band++;
      }

      // ★ 12テーマ固有の床面ディテール＆ピクセル環境プロップ（オフスクリーン1回焼込・負荷ゼロ！）
      const midY = horizonY + Math.round(floorH * 0.48);
      if (themeId === 'iron') {
        // 城塞の真鍮象嵌ライン＆目地の小苔
        b.fillStyle = 'rgba(200,161,90,0.16)';
        b.fillRect(0, horizonY + Math.round(floorH * 0.14), cssW, 2);
        b.fillRect(0, horizonY + Math.round(floorH * 0.86), cssW, 2);
        b.fillStyle = 'rgba(84,128,96,0.28)';
        for (let i = 0; i < 14; i++) {
          const px = (i * 67 + 19) % cssW;
          const py = horizonY + 8 + ((i * 43) % Math.max(16, floorH - 16));
          b.fillRect(px, py, 4 + (i % 3) * 2, 2);
        }
      } else if (themeId === 'shrine') {
        // 朱鳥の石畳参道＆散り紅葉
        b.fillStyle = 'rgba(186,62,48,0.12)';
        b.fillRect(Math.round(cssW * 0.32), horizonY, Math.round(cssW * 0.36), floorH);
        b.fillStyle = 'rgba(235,124,68,0.50)';
        for (let i = 0; i < 22; i++) {
          const px = (i * 59 + 11) % cssW;
          const py = horizonY + 4 + ((i * 37) % Math.max(16, floorH - 10));
          b.fillRect(px, py, 3, 2);
          if (i % 3 === 0) b.fillRect(px + 2, py + 1, 2, 2);
        }
      } else if (themeId === 'steam') {
        // 蒸気港の真鍮グレーチング帯＆リベット
        b.fillStyle = 'rgba(200,161,90,0.22)';
        b.fillRect(0, midY - 1, cssW, 3);
        for (let rx = 12; rx < cssW; rx += 28) {
          b.fillRect(rx, midY - 4, 2, 2);
          b.fillRect(rx, midY + 4, 2, 2);
        }
      } else if (themeId === 'grove') {
        // 常世森の木漏れ日・草叢・小花
        for (let i = 0; i < 18; i++) {
          const px = (i * 71 + 13) % cssW;
          const py = horizonY + 6 + ((i * 41) % Math.max(16, floorH - 14));
          b.fillStyle = 'rgba(118,196,150,0.34)';
          b.fillRect(px, py, 5, 2);
          b.fillRect(px + 1, py - 2, 2, 2);
          if (i % 4 === 0) {
            b.fillStyle = 'rgba(244,232,164,0.55)';
            b.fillRect(px + 2, py - 3, 2, 2);
          }
        }
      } else if (themeId === 'dune') {
        // 黄金砂丘の波状風紋
        b.fillStyle = 'rgba(240,198,118,0.16)';
        for (let i = 0; i < 7; i++) {
          const py = horizonY + 12 + i * Math.max(14, Math.round(floorH / 7));
          for (let x = 0; x < cssW; x += 12) {
            b.fillRect(x, py + Math.round(Math.sin(x * 0.04 + i) * 2), 8, 2);
          }
        }
      } else if (themeId === 'frost') {
        // 氷原の亀裂反射＆霜結晶
        b.fillStyle = 'rgba(194,238,255,0.22)';
        for (let i = 0; i < 12; i++) {
          const px = (i * 83 + 21) % cssW;
          const py = horizonY + 10 + ((i * 47) % Math.max(16, floorH - 18));
          b.fillRect(px, py, 10 + (i % 3) * 5, 1);
          b.fillRect(px + 4, py + 1, 2, 3);
        }
      } else if (themeId === 'abyss' || themeId === 'raid') {
        // 深淵の紫晶亀裂／レイドの熔岩脈
        b.fillStyle = themeId === 'raid' ? 'rgba(242,110,58,0.24)' : 'rgba(176,118,224,0.22)';
        for (let i = 0; i < 10; i++) {
          const px = (i * 79 + 17) % cssW;
          const py = horizonY + 12 + ((i * 53) % Math.max(16, floorH - 20));
          b.fillRect(px, py, 12, 2);
          b.fillRect(px + 10, py + 2, 8, 1);
        }
      } else {
        // 聖域・闘技場・尖塔・総力戦：床面の扁平儀礼円環（パース圧縮楕円）
        b.save();
        b.translate(cssW * 0.5, midY);
        b.scale(1, 0.30);
        b.strokeStyle = hexToRgba(starCol, themeId === 'total' ? 0.28 : 0.20);
        b.lineWidth = 2;
        b.beginPath();
        b.arc(0, 0, Math.min(130, cssW * 0.34), 0, Math.PI * 2);
        b.stroke();
        b.lineWidth = 1;
        b.beginPath();
        b.arc(0, 0, Math.min(92, cssW * 0.24), 0, Math.PI * 2);
        b.stroke();
        b.restore();
      }
    } else {
      b.fillStyle = '#18202e';
      b.fillRect(0, horizonY, cssW, cssH - horizonY);
    }

    // 空気遠近の霧帯（Haze band: 空と床の境目を滑らかに溶かしキャラを浮かび上がらせる）
    const haze = b.createLinearGradient(0, horizonY - 22, 0, horizonY + 34);
    haze.addColorStop(0, 'rgba(0,0,0,0)');
    haze.addColorStop(0.48, hexToRgba(hazeCol, 0.24));
    haze.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = haze;
    b.fillRect(0, horizonY - 22, cssW, 56);

    // ほのかな中央床スポット光（HD-2D風の温かみ・非ネオン）
    const spot = b.createRadialGradient(cssW * 0.5, horizonY + (cssH - horizonY) * 0.48, 12, cssW * 0.5, horizonY + (cssH - horizonY) * 0.48, cssW * 0.58);
    spot.addColorStop(0, hexToRgba(starCol, 0.11));
    spot.addColorStop(1, 'rgba(7,9,14,0.46)');
    b.fillStyle = spot;
    b.fillRect(0, horizonY, cssW, cssH - horizonY);

    // 柔らかな四辺ビネット（視線を中央ステージ帯へ集める）
    const vigTop = b.createLinearGradient(0, 0, 0, 32);
    vigTop.addColorStop(0, 'rgba(7,9,14,0.55)');
    vigTop.addColorStop(1, 'rgba(7,9,14,0)');
    b.fillStyle = vigTop;
    b.fillRect(0, 0, cssW, 32);

    const vigBot = b.createLinearGradient(0, cssH - 36, 0, cssH);
    vigBot.addColorStop(0, 'rgba(7,9,14,0)');
    vigBot.addColorStop(1, 'rgba(7,9,14,0.62)');
    b.fillStyle = vigBot;
    b.fillRect(0, cssH - 36, cssW, 36);

    // 繊細な地平線ライン
    b.fillStyle = hexToRgba(hazeCol, 0.35);
    b.fillRect(0, horizonY, cssW, 1);

    bgCacheKey = key;
    return bgCache;
  }

  function hexToRgba(hex, a) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) || 128;
    const g = parseInt(h.slice(2, 4), 16) || 128;
    const bl = parseInt(h.slice(4, 6), 16) || 128;
    return 'rgba(' + r + ',' + g + ',' + bl + ',' + a + ')';
  }

  // 3x3 グリッドの画面座標（中央の余白を広げ、敵味方前衛が詰まりすぎない設計）
  function cellPos(side, cell, isNine, customYTop, customYBot) {
    const row = Math.floor(cell / 3);
    const col = cell % 3;
    const padX = Math.max(30, Math.round(cssW * 0.088));
    const spanX = Math.round(cssW * (isNine ? 0.31 : 0.285));
    const topY = Math.round(cssH * (customYTop || 0.50));
    const botY = Math.round(cssH * (customYBot || 0.82));
    const y = Math.round(topY + (row / 2) * (botY - topY));
    const persp = (1 - row) * 7;
    let x;
    if (side === 'ally') x = Math.round(padX + (col / 2) * spanX + persp);
    else x = Math.round((cssW - padX - spanX) + (col / 2) * spanX - persp);
    return { x, y };
  }

  function unitPos(u, isNine) {
    const base = cellPos(u.side, u.cell, isNine);
    return { x: Math.round(base.x + u.offsetX), y: Math.round(base.y + u.offsetY) };
  }

  function drawAmbientMotes(count, alphaScale) {
    if (lightFx) return;
    ctx.fillStyle = '#f2dc9f';
    for (let i = 0; i < count; i++) {
      const m = AMBIENT_MOTES[i];
      const mx = Math.round(((m.x + Math.sin(clock * 0.4 + m.ph) * 0.025) * cssW + cssW) % cssW);
      const my = Math.round(((m.y - clock * m.spd) % 1 + 1) % 1 * cssH);
      ctx.globalAlpha = (0.20 + 0.22 * Math.sin(clock * 1.7 + m.ph)) * (alphaScale || 1);
      ctx.fillRect(mx, my, m.sz, m.sz);
    }
    ctx.globalAlpha = 1;
  }

  function consumeBattleEvents(sess) {
    while (sess.events.length > 0) {
      const ev = sess.events.shift();
      if (ev.type === 'se') window.IC.Audio.playSe(ev.name);
      else if (ev.type === 'shake') { if (!lightFx) { shakeTime = 0.13; shakeMag = Math.max(shakeMag, ev.mag || 3); } }
      else if (ev.type === 'hitstop') { if (!lightFx) hitstop = Math.max(hitstop, ev.dur || 0.055); }
      else if (ev.type === 'fx') {
        const u = sess.units.find((x) => x.uid === ev.targetUid);
        if (u) {
          const p = unitPos(u, sess.isNine);
          spawnFx(ev.fx, ev.isMagic, p.x, p.y - (u.isBoss ? 24 : 15), u.isBoss ? 2.6 : 1.9);
          spawnBurst(p.x, p.y - 12, ev.fx === 'heal' ? '#7ce8ad' : ev.fx === 'break' ? '#9ee0ff' : '#f2d48a', u.isBoss ? 10 : 6);
        }
      } else if (ev.type === 'popup') {
        const u = sess.units.find((x) => x.uid === ev.targetUid);
        if (u) {
          const p = unitPos(u, sess.isNine);
          spawnPop(ev.text, ev.sub, ev.color, p.x, p.y - (u.isBoss ? 40 : 25), ev.big);
        }
      } else if (ev.type === 'tag') {
        const u = sess.units.find((x) => x.uid === ev.targetUid);
        if (u) {
          const p = unitPos(u, sess.isNine);
          spawnPop(ev.text, '', ev.color, p.x, p.y - (u.isBoss ? 54 : 36), true);
        }
      } else if (ev.type === 'ko') {
        const u = sess.units.find((x) => x.uid === ev.targetUid);
        if (u) {
          const p = unitPos(u, sess.isNine);
          spawnBurst(p.x, p.y - 12, '#ede4d0', 12);
        }
      }
    }
  }

  function drawTitle() {
    ctx.drawImage(getBgCanvas('sanctum'), 0, 0);
    drawAmbientMotes(18, 1.0);

    const cx = Math.round(cssW * 0.5);
    const cy = Math.round(cssH * 0.30);

    // 緩やかに回転する二重真鍮アストロラーベ装飾線
    ctx.strokeStyle = 'rgba(200,161,90,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(60, cssH * 0.20), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242,220,159,0.18)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(72, cssH * 0.24), clock * 0.2, clock * 0.2 + Math.PI * 1.4);
    ctx.stroke();

    const emb = window.IC.Assets.getImg('emblem');
    if (emb) {
      const sz = Math.min(96, Math.round(cssH * 0.28));
      const bob = Math.round(Math.sin(clock * 1.5) * 2.5);
      ctx.drawImage(emb, Math.round(cx - sz / 2), Math.round(cy - sz / 2 + bob), sz, sz);
    }

    // タイトル文字
    const ty = Math.round(cssH * 0.58);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.max(25, Math.min(35, Math.round(cssW * 0.084)));
    ctx.font = '700 ' + fontSize + 'px "Hiragino Mincho ProN", "Yu Mincho", Georgia, serif';
    ctx.fillStyle = '#09070a';
    ctx.fillText('異 界 超 越', cx + 2, ty + 2);
    ctx.fillText('異 界 超 越', cx - 1, ty + 1);
    ctx.fillStyle = '#f7e5b5';
    ctx.fillText('異 界 超 越', cx, ty);

    // 装飾細線
    ctx.fillStyle = 'rgba(200,161,90,0.65)';
    ctx.fillRect(cx - 68, ty + Math.round(fontSize * 0.50), 136, 1);

    ctx.font = '600 11px "Hiragino Mincho ProN", "Yu Mincho", serif';
    ctx.fillStyle = '#d4b26e';
    ctx.fillText('八界交錯の戦術譚', cx, ty + Math.round(fontSize * 0.78));

    // 初期5人のドット絵待機パレード
    const charsImg = window.IC.Assets.getImg('chars');
    const cm = window.IC_ATLAS_META && window.IC_ATLAS_META.chars.map;
    if (charsImg && cm) {
      const lineup = ['c_finn', 'c_hilda', 'c_renato', 'c_akane', 'c_noa'];
      const frame = Math.floor(clock * 2.6) % 2;
      const py = Math.round(cssH * 0.87);
      const step = Math.min(58, Math.round((cssW - 56) / 5));
      const sx0 = Math.round(cx - step * 2);
      lineup.forEach((cid, i) => {
        const r = cm[cid];
        if (!r) return;
        const ux = sx0 + i * step;
        const f = (frame + i) % 2;
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(ux - 14, py + 1, 28, 6);
        ctx.drawImage(charsImg, f * 32, r.y, 32, 32, ux - 26, py - 46, 52, 52);
      });
    }
  }

  // 出撃前：実ステージ床の上で「自軍 vs 敵部隊」が呼吸しながら対峙するライブプレビュー！
  function drawStagePreview() {
    ctx.drawImage(getBgCanvas(dioramaTheme), 0, 0);
    drawAmbientMotes(10, 0.75);
    if (!previewData) return;

    const charsImg = window.IC.Assets.getImg('chars');
    const enemiesImg = window.IC.Assets.getImg('enemies');
    const bossesImg = window.IC.Assets.getImg('bosses');
    const frame = Math.floor(clock * 2.6) % 2;
    const isNine = Boolean(previewData.isNine);

    // 上下の情報カード(.stg-box)高さを実測し、必ず地平線(0.39)以下の地面に接地しつつ敵ラベルが重ならない安全Y帯を算出！
    const horizonPx = Math.round(cssH * 0.39);
    let topRatio = 0.43;
    let botRatio = isNine ? 0.66 : 0.70;
    const ov = document.getElementById('stage-overlay');
    if (ov && ov.children.length >= 2 && cssH > 120) {
      const hdrH = ov.firstElementChild.offsetHeight || 36;
      const ftrH = ov.lastElementChild.offsetHeight || 72;
      const safeTopPx = Math.max(horizonPx + 8, hdrH + 40);
      const safeBotPx = Math.min(Math.round(cssH * 0.74), cssH - ftrH - 22);
      if (safeBotPx > safeTopPx + 34) {
        topRatio = safeTopPx / cssH;
        botRatio = safeBotPx / cssH;
      } else {
        topRatio = (horizonPx + 4) / cssH;
        botRatio = Math.max(topRatio + 0.08, (cssH - ftrH - 18) / cssH);
      }
    }

    // 味方（左側）
    const allies = previewData.allies || [];
    allies.slice().sort((a, b) => Math.floor(a.cell / 3) - Math.floor(b.cell / 3)).forEach((al) => {
      const p = cellPos('ally', al.cell, isNine, topRatio, botRatio);
      const sz = isNine ? 38 : 48;
      const r = window.IC_ATLAS_META.chars.map[al.id];
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(p.x - Math.round(sz * 0.3), p.y - 1, Math.round(sz * 0.6), 5);
      if (charsImg && r) {
        const f = (frame + al.cell) % 2;
        ctx.drawImage(charsImg, f * 32, r.y, 32, 32, Math.round(p.x - sz / 2), Math.round(p.y - sz + 6), sz, sz);
      }
    });

    // 敵（右側・左向き）
    const enemies = previewData.enemies || [];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '700 9px "Hiragino Sans", sans-serif';
    enemies.slice().sort((a, b) => Math.floor(a.cell / 3) - Math.floor(b.cell / 3)).forEach((en) => {
      const p = cellPos('enemy', en.cell, isNine, topRatio, botRatio);
      const isB = Boolean(en.isBoss);
      const sz = isB ? (isNine ? 74 : 84) : (isNine ? 40 : 48);
      ctx.fillStyle = 'rgba(0,0,0,0.46)';
      ctx.fillRect(p.x - Math.round(sz * 0.3), p.y, Math.round(sz * 0.6), isB ? 8 : 5);
      const f = (frame + en.cell) % 2;
      if (en.isChar && charsImg) {
        const r = window.IC_ATLAS_META.chars.map[en.id];
        if (r) {
          ctx.save(); ctx.translate(p.x, 0); ctx.scale(-1, 1);
          ctx.drawImage(charsImg, f * 32, r.y, 32, 32, Math.round(-sz / 2), Math.round(p.y - sz + 6), sz, sz);
          ctx.restore();
        }
      } else if (isB && bossesImg) {
        const r = window.IC_ATLAS_META.bosses.map[en.id];
        if (r) ctx.drawImage(bossesImg, f * 48, r.y, 48, 48, Math.round(p.x - sz / 2), Math.round(p.y - sz + 8), sz, sz);
      } else if (enemiesImg) {
        const r = window.IC_ATLAS_META.enemies.map[en.id];
        if (r) ctx.drawImage(enemiesImg, f * 32, r.y, 32, 32, Math.round(p.x - sz / 2), Math.round(p.y - sz + 6), sz, sz);
      }
      // 敵名称ラベル（控えめに足元表示）
      ctx.fillStyle = '#07090f';
      ctx.fillText(en.name, p.x + 1, p.y + 6);
      ctx.fillStyle = isB ? '#f7e19c' : '#e6decb';
      ctx.fillText(en.name, p.x, p.y + 5);
    });
  }

  // 編成「配置」/「陣形」：実ステージ上の3×3陣形ライブジオラマ（二重グリッドを完全解消！）
  function drawPartyDiorama() {
    ctx.drawImage(getBgCanvas(dioramaTheme), 0, 0);
    drawAmbientMotes(10, 0.7);
    if (!previewData) return;

    const charsImg = window.IC.Assets.getImg('chars');
    const frame = Math.floor(clock * 2.8) % 2;
    const slots = previewData.slots || [];
    const slotMap = new Map(slots.map((s) => [s.cell, s]));
    const cells = previewData.cells || [];
    const selCell = previewData.selCell;
    const isNine = Boolean(previewData.isNine);

    // 3x3を中央へ堂々と展開！
    const padX = Math.round(cssW * 0.16);
    const spanX = cssW - padX * 2;
    const topY = Math.round(cssH * 0.45);
    const botY = Math.round(cssH * 0.80);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const c = row * 3 + col;
        const sl = slotMap.get(c);
        const persp = (1 - row) * 10;
        const x = Math.round(padX + (col / 2) * spanX + (col === 0 ? persp : col === 2 ? -persp : 0));
        const y = Math.round(topY + (row / 2) * (botY - topY));
        const isSel = selCell === c;

        // タイル床プレート
        ctx.fillStyle = isSel ? 'rgba(242,212,107,0.28)' : sl ? 'rgba(200,161,90,0.13)' : 'rgba(10,14,22,0.25)';
        ctx.fillRect(x - 36, y - 8, 72, 18);
        ctx.strokeStyle = isSel ? '#fff0b8' : sl ? 'rgba(200,161,90,0.65)' : 'rgba(90,104,130,0.25)';
        ctx.lineWidth = isSel ? 2 : 1;
        ctx.strokeRect(x - 36, y - 8, 72, 18);

        const cid = cells[c];
        if (cid && charsImg) {
          const ch = window.IC.Characters.get(cid);
          const r = window.IC_ATLAS_META.chars.map[cid];
          const sz = isNine ? 46 : 56;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(x - 16, y - 2, 32, 6);
          if (r) ctx.drawImage(charsImg, ((frame + c) % 2) * 32, r.y, 32, 32, Math.round(x - sz / 2), Math.round(y - sz + 7), sz, sz);
          if (ch) {
            ctx.font = '700 10px "Hiragino Sans", sans-serif';
            ctx.fillStyle = '#07090f';
            ctx.fillText(ch.name + (sl ? ' ' + sl.label : ''), x + 1, y + 4);
            ctx.fillStyle = isSel ? '#fff3b8' : '#efe6d4';
            ctx.fillText(ch.name + (sl ? ' ' + sl.label : ''), x, y + 3);
          }
        } else if (sl) {
          ctx.font = '600 9.5px "Hiragino Sans", sans-serif';
          ctx.fillStyle = '#c8b896';
          ctx.fillText(sl.label, x, y - 3);
        }
      }
    }

    // 前衛・後衛方向ガイド（キャラ頭上と重ならない上部余白へ配置）
    const guideY = Math.max(48, topY - 62);
    ctx.font = '700 9.5px "Hiragino Sans", sans-serif';
    ctx.fillStyle = '#07090f';
    ctx.fillText('◀ 後衛', padX + 1, guideY + 1);
    ctx.fillText('中衛', Math.round(cssW * 0.5) + 1, guideY + 1);
    ctx.fillText('前衛 ▶', cssW - padX + 1, guideY + 1);
    ctx.fillStyle = 'rgba(232,216,182,0.88)';
    ctx.fillText('◀ 後衛', padX, guideY);
    ctx.fillText('中衛', Math.round(cssW * 0.5), guideY);
    ctx.fillText('前衛 ▶', cssW - padX, guideY);
  }

  function drawDiorama() {
    ctx.drawImage(getBgCanvas(dioramaTheme), 0, 0);
    drawAmbientMotes(10, 0.7);
  }

  function drawBattle(dt) {
    const sess = battleSess;
    if (!sess) { drawDiorama(); return; }

    if (!sess.finished && !battlePaused) {
      const interval = battleSpeed === 4 ? 0.13 : battleSpeed === 3 ? 0.22 : battleSpeed === 2 ? 0.36 : 0.60;
      battleStepAccum -= dt;
      if (battleStepAccum <= 0) {
        battleStepAccum = interval;
        window.IC.Battle.stepAction(sess);
        consumeBattleEvents(sess);
        if (window.IC.UIStage && window.IC.UIStage.refreshBattleHud) {
          window.IC.UIStage.refreshBattleHud(sess);
        }
        if (onBattleTickCb) onBattleTickCb(sess);
      }
    } else if (sess.finished && !battleEndNotified) {
      battleEndNotified = true;
      consumeBattleEvents(sess);
      if (onBattleEndCb) onBattleEndCb(sess);
    }

    ctx.save();
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      const sx = Math.round((Math.random() - 0.5) * 2 * shakeMag);
      const sy = Math.round((Math.random() - 0.5) * 2 * shakeMag * 0.7);
      ctx.translate(sx, sy);
    }

    ctx.drawImage(getBgCanvas(sess.bgTheme), 0, 0);
    drawAmbientMotes(8, 0.55);

    // 床タイルマーカー
    for (let c = 0; c < 9; c++) {
      const pa = cellPos('ally', c, sess.isNine);
      ctx.strokeStyle = 'rgba(200,161,90,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(pa.x - 16, pa.y - 4, 32, 10);
      const pe = cellPos('enemy', c, sess.isNine);
      ctx.strokeStyle = 'rgba(220,108,92,0.20)';
      ctx.strokeRect(pe.x - 16, pe.y - 4, 32, 10);
    }

    const sorted = sess.units.slice().sort((a, b) => a.row - b.row || (a.isBoss ? 1 : 0) - (b.isBoss ? 1 : 0));
    const charsImg = window.IC.Assets.getImg('chars');
    const enemiesImg = window.IC.Assets.getImg('enemies');
    const bossesImg = window.IC.Assets.getImg('bosses');
    const iconsImg = window.IC.Assets.getImg('icons');
    const idleCycle = Math.floor(clock * 3.2) % 2;

    for (let i = 0; i < sorted.length; i++) {
      const u = sorted[i];
      if (!u.alive) continue;

      const damp = Math.pow(0.0012, dt);
      u.offsetX *= damp;
      u.offsetY *= damp;
      if (Math.abs(u.offsetX) < 0.2) u.offsetX = 0;
      if (u.hurtFlash > 0) u.hurtFlash = Math.max(0, u.hurtFlash - dt);
      if (sess.finished) {
        u.animState = 'idle'; u.animTimer = 0;
      } else if (u.animTimer > 0) {
        u.animTimer = Math.max(0, u.animTimer - dt);
        u.animState = u.animTimer > 0.21 ? 'windup' : 'strike';
      } else {
        u.animState = 'idle';
      }

      const p = unitPos(u, sess.isNine);
      const frame = u.animState === 'windup' ? 2 : u.animState === 'strike' ? 3 : ((idleCycle + u.cell) % 2);
      const scale = u.isBoss ? (sess.isNine ? 2.0 : 2.15) : (sess.isNine && u.side === 'ally' ? 1.42 : 1.66);
      const sw = u.isBoss ? 48 : 32, sh = sw;
      const dw = Math.round(sw * scale), dh = Math.round(sh * scale);

      // 接地影＋手番リング
      if (!sess.finished && u.uid === sess.activeActorUid) {
        ctx.fillStyle = 'rgba(245,220,130,0.36)';
        ctx.fillRect(Math.round(p.x - (u.isBoss ? 34 : 20)), p.y - 3, u.isBoss ? 68 : 40, u.isBoss ? 12 : 8);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.46)';
      const shW = u.isBoss ? 56 : (sess.isNine ? 26 : 32);
      ctx.fillRect(Math.round(p.x - shW / 2), p.y - 1, shW, u.isBoss ? 9 : 6);

      const breath = (u.animState === 'idle' && u.brokenTurns <= 0 && !u.ccs.stun && !u.ccs.freeze)
        ? Math.sin(clock * 4.0 + u.cell * 0.9) * 1.1 : 0;
      const dx = Math.round(p.x - dw / 2);
      const dy = Math.round(p.y - dh + 6 + (u.animState === 'windup' ? 2 : 0));

      if (u.isCharSprite && charsImg) {
        const mr = window.IC_ATLAS_META.chars.map[u.id];
        if (mr) {
          if (u.side === 'enemy') {
            ctx.save(); ctx.translate(p.x, 0); ctx.scale(-1, 1);
            ctx.drawImage(charsImg, frame * 32, mr.y, 32, 32, Math.round(-dw / 2), dy, dw, Math.round(dh - breath));
            ctx.restore();
          } else {
            ctx.drawImage(charsImg, frame * 32, mr.y, 32, 32, dx, dy, dw, Math.round(dh - breath));
          }
        }
      } else if (u.isBoss && bossesImg) {
        const mr = window.IC_ATLAS_META.bosses.map[u.id];
        if (mr) ctx.drawImage(bossesImg, frame * 48, mr.y, 48, 48, dx, dy, dw, Math.round(dh - breath));
      } else if (enemiesImg) {
        const mr = window.IC_ATLAS_META.enemies.map[u.id];
        if (mr) ctx.drawImage(enemiesImg, frame * 32, mr.y, 32, 32, dx, dy, dw, Math.round(dh - breath));
      }

      if (u.hurtFlash > 0) {
        ctx.strokeStyle = 'rgba(255,244,214,0.72)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x - Math.round(dw * 0.24), dy + 6, Math.round(dw * 0.48), Math.round(dh * 0.6));
      }

      // HP / 障壁 / 防護値バー
      const bw = u.isBoss ? 70 : (sess.isNine ? 30 : 38);
      const bh = u.isBoss ? 6 : 4;
      const bx = Math.round(p.x - bw / 2);
      const by = p.y + (u.isBoss ? 7 : 5);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      const hpR = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
      ctx.fillStyle = u.side === 'ally' ? '#4ec982' : '#d9574e';
      ctx.fillRect(bx, by, Math.round(bw * hpR), bh);
      ctx.fillStyle = u.side === 'ally' ? '#9cf0be' : '#f5a59d';
      ctx.fillRect(bx, by, Math.round(bw * hpR), 1);

      if (u.shield > 0) {
        const shR = Math.min(1, u.shield / Math.max(1, u.maxHp * 0.5));
        ctx.fillStyle = '#f5dc82';
        ctx.fillRect(bx, by - 2, Math.round(bw * shR), 2);
      }

      if (u.isBoss && u.breakMax > 0) {
        const brY = by + bh + 2;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(bx - 1, brY - 1, bw + 2, 5);
        const brR = u.brokenTurns > 0 ? 0 : (u.breakCur / u.breakMax);
        ctx.fillStyle = u.brokenTurns > 0 ? '#f0be59' : '#6dc2f5';
        ctx.fillRect(bx, brY, Math.round(bw * brR), 3);
      }

      const ccKeys = Object.keys(u.ccs);
      if (ccKeys.length > 0 && iconsImg) {
        const showN = Math.min(3, ccKeys.length);
        const cx0 = Math.round(p.x - (showN * 11) / 2);
        for (let ci = 0; ci < showN; ci++) {
          const ir = window.IC_ATLAS_META.icons.map['cc_' + ccKeys[ci]];
          if (ir) ctx.drawImage(iconsImg, ir.x, ir.y, 16, 16, cx0 + ci * 11, dy - 7, 11, 11);
        }
      }
      if (u.guardTurns > 0 && iconsImg) {
        const ir = window.IC_ATLAS_META.icons.map['cl_knight'];
        if (ir) ctx.drawImage(iconsImg, ir.x, ir.y, 16, 16, p.x + Math.round(bw / 2) - 5, dy, 10, 10);
      }
    }

    // VFX アニメーションシート
    const fxP = window.IC.Assets.getImg('fxPhys');
    const fxM = window.IC.Assets.getImg('fxMagic');
    for (let i = 0; i < MAX_FX; i++) {
      const o = fxPool[i];
      if (!o.active) continue;
      o.t += dt * (battleSpeed >= 3 ? 1.5 : 1.0);
      if (o.t >= o.dur) { o.active = false; continue; }
      const f = Math.min(4, Math.floor((o.t / o.dur) * 5));
      const meta = o.isMagic ? window.IC_ATLAS_META.fxMagic.map[o.fx] : window.IC_ATLAS_META.fxPhys.map[o.fx];
      const img = o.isMagic ? fxM : fxP;
      if (img && meta) {
        const sz = Math.round(32 * o.scale);
        ctx.drawImage(img, f * 32, meta.y, 32, 32, Math.round(o.x - sz / 2), Math.round(o.y - sz / 2), sz, sz);
      }
    }

    // パーティクル
    for (let i = 0; i < MAX_PART; i++) {
      const o = partPool[i];
      if (!o.active) continue;
      o.t += dt;
      if (o.t >= o.dur) { o.active = false; continue; }
      o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 90 * dt;
      ctx.globalAlpha = 1 - o.t / o.dur;
      ctx.fillStyle = o.color;
      ctx.fillRect(Math.round(o.x), Math.round(o.y), o.size, o.size);
    }
    ctx.globalAlpha = 1;

    // 縦スタガー済みダメージ数値
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < MAX_POP; i++) {
      const o = popPool[i];
      if (!o.active) continue;
      o.t += dt;
      if (o.t >= o.dur) { o.active = false; continue; }
      o.y += o.vy * dt;
      o.vy *= 0.90;
      const alpha = o.t > o.dur * 0.65 ? (1 - (o.t - o.dur * 0.65) / (o.dur * 0.35)) : 1;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = (o.big ? '800 13px ' : '700 11px ') + 'system-ui, sans-serif';
      const px = Math.round(o.x), py = Math.round(o.y);
      ctx.fillStyle = '#07080d';
      ctx.fillText(o.text, px + 1, py + 1);
      ctx.fillText(o.text, px - 1, py);
      ctx.fillStyle = o.color;
      ctx.fillText(o.text, px, py);
      if (o.sub) {
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.fillStyle = '#07080d';
        ctx.fillText(o.sub, px + 1, py - 11);
        ctx.fillStyle = o.color;
        ctx.fillText(o.sub, px, py - 12);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // 図鑑・キャラ詳細・加入演出の立ち絵台座(.js-anim-sprite)を滑らかサイクル更新
  function tickDomPortraits() {
    const seq = [0, 1, 0, 1, 2, 3];
    const pf = seq[Math.floor(clock * 2.4) % seq.length];
    if (pf === lastPortraitFrame) return;
    lastPortraitFrame = pf;
    const nodes = document.querySelectorAll('.js-anim-sprite');
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      const sz = Number(nd.dataset.sz) || 64;
      const ry = Number(nd.dataset.ry) || 0;
      nd.style.backgroundPosition = '-' + (pf * sz) + 'px -' + ry + 'px';
    }
  }

  function frameLoop(ts) {
    if (!active) return;
    rafId = window.requestAnimationFrame(frameLoop);
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (hitstop > 0) { hitstop = Math.max(0, hitstop - rawDt); return; }
    clock += rawDt;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (mode === 'title') drawTitle();
    else if (mode === 'battle') drawBattle(rawDt);
    else if (mode === 'stage_preview') drawStagePreview();
    else if (mode === 'party_diorama') drawPartyDiorama();
    else drawDiorama();

    tickDomPortraits();
  }

  function start() {
    if (active || !canvas) return;
    active = true; lastTs = 0;
    rafId = window.requestAnimationFrame(frameLoop);
  }

  function stop() {
    active = false;
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
  }

  function forceBgInvalidate() { bgCacheKey = ''; }

  return Object.freeze({ init, resize, setMode, setOptions, setPaused, start, stop, forceBgInvalidate });
})();
