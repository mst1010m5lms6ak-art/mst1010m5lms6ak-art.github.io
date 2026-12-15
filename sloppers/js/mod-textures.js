/* ==========================================================================
   Module 8: Procedural Textures, Noise, Dithering, All 26 Blend Modes & SVG FX
   Zero external images — 100% pure Canvas 2D / CSS / SVG math
   ========================================================================== */
(function () {
  'use strict';

  const BAYER2 = [[0,2],[3,1]];
  const BAYER4 = [
    [0,8,2,10],
    [12,4,14,6],
    [3,11,1,9],
    [15,7,13,5]
  ];
  const BAYER8 = [
    [0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],
    [12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],
    [3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],
    [15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]
  ];

  /* Verified MDN complete list of all 26 Canvas globalCompositeOperation modes */
  const CANVAS_BLEND_MODES = [
    { mode: 'source-over', note: '標準の上書き描画' },
    { mode: 'lighter', note: '加算合成（炎・光・魔法弾の発光）' },
    { mode: 'multiply', note: '乗算（影・暗闇・紙質感合成）' },
    { mode: 'screen', note: 'スクリーン（眩しい光・レンズ効果）' },
    { mode: 'overlay', note: 'オーバーレイ（明暗コントラスト強調）' },
    { mode: 'darken', note: '比較（暗）' },
    { mode: 'lighten', note: '比較（明）' },
    { mode: 'color-dodge', note: '覆い焼き（強い光沢）' },
    { mode: 'color-burn', note: '焼き込み（深い影）' },
    { mode: 'hard-light', note: 'ハードライト' },
    { mode: 'soft-light', note: 'ソフトライト' },
    { mode: 'difference', note: '差の絶対値（反転・グリッチ）' },
    { mode: 'exclusion', note: '除外（弱い反転）' },
    { mode: 'hue', note: '色相のみ置換' },
    { mode: 'saturation', note: '彩度のみ置換' },
    { mode: 'color', note: '色相＋彩度置換（色変えキャラ）' },
    { mode: 'luminosity', note: '輝度のみ置換' },
    { mode: 'source-in', note: '重なり部だけ新図形（シルエット塗り）' },
    { mode: 'source-out', note: '非重なり部だけ新図形' },
    { mode: 'source-atop', note: '既存図形の上だけ描画（キャラ影付け）' },
    { mode: 'destination-over', note: '背面へ描画（背景後から追加）' },
    { mode: 'destination-in', note: 'マスク切り抜き（円形視界等）' },
    { mode: 'destination-out', note: 'くり抜き（破壊可能地形・穴開け）' },
    { mode: 'destination-atop', note: '新図形領域のみ既存を残す' },
    { mode: 'xor', note: '重なり部を透明抜く' },
    { mode: 'copy', note: '既存を消して新図形のみ' }
  ];

  const CSS_BLENDS = [
    'normal','multiply','screen','overlay','darken','lighten','color-dodge',
    'color-burn','hard-light','soft-light','difference','exclusion','hue',
    'saturation','color','luminosity','plus-darker','plus-lighter'
  ];

  /* Deterministic hash for tileable procedural noise */
  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function tileValueNoise(x, y, period, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y0 = ((iy % period) + period) % period;
    const y1 = (y0 + 1) % period;
    const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed);
    const c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function tileWorley(x, y, period, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    let minD = 9;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = ((ix + dx) % period + period) % period;
        const cy = ((iy + dy) % period + period) % period;
        const px = dx + hash2(cx, cy, seed * 3 + 1) - fx;
        const py = dy + hash2(cx, cy, seed * 7 + 2) - fy;
        const d = Math.hypot(px, py);
        if (d < minD) minD = d;
      }
    }
    return Math.min(1, minD);
  }

  GCA.registerModule({
    id: 'textures',
    num: '08',
    group: 'extra',
    label: '質感・ディザ＆合成',
    shortLabel: '質感・合成',
    desc: 'ノイズ/シームレス・Bayerディザ・全26合成モード＆SVGフィルタ',

    mount(panel) {
      let tab = 'noise';

      panel.innerHTML = GCA.headerHTML(
        'MODULE 08 / PROCEDURAL TEXTURES, DITHERING, BLEND MODES & SVG FILTERS',
        '質感・ノイズ・ディザリング＆合成モードラボ（画像素材完全ゼロ）',
        'コードだけでシームレスな地形質感・Bayer/Floyd-Steinbergディザリング・CRT/LCD後処理・MDN全26種のCanvas合成モード・CSSブレンド・SVGフィルターを実体験できます。',
        ['シームレス質感8種', 'Bayer 2/4/8+誤差拡散', 'Canvas合成 全26種', 'SVGフィルター5種']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'free',
        'ノイズ・ディザリング・全26合成モード・SVGフィルターはすべて自由利用＆改造OK',
        '1970〜90年代の公知アルゴリズム（Perlin / Worley / Bayer / Floyd-Steinberg）とW3C標準仕様のみを使用しており、自由に改変・商用利用できます。',
        [{ label: '詳細 → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }]
      ));

      const tabs = GCA.el('div', { className: 'subtabs' });
      [
        ['noise', '① ノイズ＆シームレス質感（2×2確認）'],
        ['dither', '② ディザリング＆CRT/LCD後処理'],
        ['blend', '③ Canvas全26合成モード・CSSブレンド・SVGフィルタ']
      ].forEach(([id, lbl]) => {
        const b = GCA.el('button', { type: 'button', className: 'subtab' + (id === tab ? ' active' : ''), text: lbl });
        b.dataset.ttab = id;
        b.addEventListener('click', () => {
          tab = id;
          tabs.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x.dataset.ttab === id));
          renderTab();
        });
        tabs.appendChild(b);
      });
      panel.appendChild(tabs);

      const body = GCA.el('div');
      panel.appendChild(body);

      /* ---------- TAB 1: Procedural Seamless Noise & Patterns ---------- */
      function renderNoiseTab() {
        const st = { type: 'fbm', seed: 12, scale: 6, octaves: 4, map: 'terrain' };
        const sec = GCA.el('section', { className: 'section-block' });
        sec.innerHTML = `
          <div class="control-bar">
            <div class="ctrl-group">
              <label class="ctrl-label">生成アルゴリズム</label>
              <select id="tx-type" class="ctrl-select">
                <option value="fbm">fBm フラクタルノイズ（地形・雲）</option>
                <option value="value">Value 補間ノイズ</option>
                <option value="worley">Worley セルラー（水面・石畳・溶岩）</option>
                <option value="brick">タイルレンガ壁</option>
                <option value="grass">ドット芝生タイル</option>
                <option value="water">ドット水面タイル</option>
                <option value="paper">和紙・グレイン質感</option>
                <option value="halftone">網点ハーフトーン</option>
              </select>
            </div>
            <div class="ctrl-group">
              <label class="ctrl-label">配色マッピング</label>
              <select id="tx-map" class="ctrl-select">
                <option value="terrain">地形（海→砂→草→岩→雪）</option>
                <option value="mono">グレースケール（ハイトマップ）</option>
                <option value="lava">溶岩（黒→赤→橙→黄）</option>
                <option value="gb">レトロ携帯機 4階調オリーブ</option>
              </select>
            </div>
            <div class="ctrl-group"><label class="ctrl-label">シード <span id="tx-sd-v" class="mono">12</span></label><input id="tx-sd" class="ctrl-range" type="range" min="1" max="99" value="12" style="width:78px"></div>
            <div class="ctrl-group"><label class="ctrl-label">分割数 <span id="tx-sc-v" class="mono">6</span></label><input id="tx-sc" class="ctrl-range" type="range" min="2" max="16" value="6" style="width:78px"></div>
            <div class="ctrl-group"><label class="ctrl-label">オクターブ <span id="tx-oc-v" class="mono">4</span></label><input id="tx-oc" class="ctrl-range" type="range" min="1" max="5" value="4" style="width:68px"></div>
            <button type="button" class="btn btn-sm btn-info" id="tx-copy">開発名＆設定コピー</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start">
            <div>
              <div style="font-size:12px;font-weight:800;margin-bottom:4px">単一タイル（128×128）</div>
              <canvas id="tx-single" class="pixel-canvas" width="128" height="128" style="width:192px;height:192px;border:1.5px solid var(--border-strong)"></canvas>
            </div>
            <div>
              <div style="font-size:12px;font-weight:800;margin-bottom:4px">2×2 シームレス継ぎ目確認（境目が消えるか検証）</div>
              <canvas id="tx-tiled" class="pixel-canvas" width="256" height="256" style="width:256px;height:256px;border:1.5px solid var(--border-strong)"></canvas>
            </div>
          </div>
        `;
        body.appendChild(sec);

        const c1 = sec.querySelector('#tx-single'), ctx1 = c1.getContext('2d');
        const c2 = sec.querySelector('#tx-tiled'), ctx2 = c2.getContext('2d');

        function colorize(v, mode) {
          v = Math.max(0, Math.min(1, v));
          if (mode === 'mono') { const g = Math.round(v * 255); return [g, g, g]; }
          if (mode === 'gb') return v < 0.25 ? [15,56,15] : v < 0.5 ? [48,98,48] : v < 0.75 ? [139,172,15] : [155,188,15];
          if (mode === 'lava') return v < 0.35 ? [28,20,22] : v < 0.62 ? [168,38,28] : v < 0.84 ? [232,126,38] : [252,226,112];
          // terrain
          if (v < 0.36) return [42, 96, 138];
          if (v < 0.45) return [214, 192, 138];
          if (v < 0.72) return [84, 134, 68];
          if (v < 0.87) return [116, 114, 110];
          return [238, 236, 228];
        }

        function redraw() {
          const W = 128, H = 128;
          const img = ctx1.createImageData(W, H);
          const d = img.data;
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const u = x / W, v = y / H;
              let val = 0;
              if (st.type === 'value') {
                val = tileValueNoise(u * st.scale, v * st.scale, st.scale, st.seed);
              } else if (st.type === 'fbm') {
                let amp = 0.5, sum = 0, norm = 0, p = st.scale;
                for (let o = 0; o < st.octaves; o++) {
                  sum += amp * tileValueNoise(u * p, v * p, p, st.seed + o * 17);
                  norm += amp; amp *= 0.5; p *= 2;
                }
                val = sum / norm;
              } else if (st.type === 'worley') {
                val = tileWorley(u * st.scale, v * st.scale, st.scale, st.seed);
              } else if (st.type === 'brick') {
                const bh = 16, bw = 32;
                const row = Math.floor(y / bh);
                const bx = (x + (row % 2) * (bw / 2)) % bw;
                const by = y % bh;
                const mortar = bx < 2 || by < 2;
                const n = hash2(Math.floor(x / 2), Math.floor(y / 2), st.seed) * 0.14;
                val = mortar ? 0.22 : 0.62 + n;
              } else if (st.type === 'grass') {
                const gx = Math.floor(x / 4), gy = Math.floor(y / 4);
                const r = hash2(gx, gy, st.seed);
                val = r > 0.82 ? 0.68 : r > 0.4 ? 0.56 : 0.49;
              } else if (st.type === 'water') {
                const wave = Math.sin(u * Math.PI * 2 * st.scale + Math.sin(v * Math.PI * 2 * 2) * 1.4) * 0.5 + 0.5;
                val = 0.12 + wave * 0.24;
              } else if (st.type === 'paper') {
                const fine = hash2(x, y, st.seed) * 0.22;
                const base = tileValueNoise(u * 4, v * 4, 4, st.seed) * 0.2;
                val = 0.66 + fine + base;
              } else { // halftone
                const step = Math.max(4, Math.floor(24 / Math.max(1, st.scale / 3)));
                const dx = (x % step) - step / 2, dy = (y % step) - step / 2;
                const dist = Math.hypot(dx, dy) / (step * 0.65);
                const grad = 0.3 + 0.6 * v;
                val = dist < grad ? 0.18 : 0.92;
              }
              const [r, g, b] = colorize(val, st.map);
              const idx = (y * W + x) * 4;
              d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = 255;
            }
          }
          ctx1.putImageData(img, 0, 0);
          ctx2.drawImage(c1, 0, 0); ctx2.drawImage(c1, 128, 0);
          ctx2.drawImage(c1, 0, 128); ctx2.drawImage(c1, 128, 128);
        }

        sec.querySelector('#tx-type').addEventListener('change', (e) => { st.type = e.target.value; redraw(); });
        sec.querySelector('#tx-map').addEventListener('change', (e) => { st.map = e.target.value; redraw(); });
        sec.querySelector('#tx-sd').addEventListener('input', (e) => { st.seed = Number(e.target.value); sec.querySelector('#tx-sd-v').textContent = e.target.value; redraw(); });
        sec.querySelector('#tx-sc').addEventListener('input', (e) => { st.scale = Number(e.target.value); sec.querySelector('#tx-sc-v').textContent = e.target.value; redraw(); });
        sec.querySelector('#tx-oc').addEventListener('input', (e) => { st.octaves = Number(e.target.value); sec.querySelector('#tx-oc-v').textContent = e.target.value; redraw(); });
        sec.querySelector('#tx-copy').addEventListener('click', () => GCA.copyText(`procedural-texture: ${st.type} (seed=${st.seed}, scale=${st.scale}, oct=${st.octaves}, map=${st.map})`, st.type));
        redraw();
      }

      /* ---------- TAB 2: Dithering & Retro Post-Process ---------- */
      function renderDitherTab() {
        const st = { algo: 'bayer4', levels: 4, crt: false, lcd: false, vig: false };
        const sec = GCA.el('section', { className: 'section-block' });
        sec.innerHTML = `
          <div class="control-bar">
            <div class="ctrl-group">
              <label class="ctrl-label">ディザ方式</label>
              <select id="dt-algo" class="ctrl-select">
                <option value="none">量子化のみ（Nearest・ディザなし）</option>
                <option value="bayer2">Bayer 2×2 規則ディザ</option>
                <option value="bayer4" selected>Bayer 4×4 規則ディザ（王道レトロ）</option>
                <option value="bayer8">Bayer 8×8 規則ディザ（滑らか）</option>
                <option value="floyd">Floyd-Steinberg 誤差拡散</option>
              </select>
            </div>
            <div class="ctrl-group">
              <label class="ctrl-label">階調数 <span id="dt-lv-v" class="mono">4</span>色</label>
              <input id="dt-lv" class="ctrl-range" type="range" min="2" max="8" value="4" style="width:82px">
            </div>
            <label class="ctrl-label"><input type="checkbox" id="dt-crt"> CRT走査線</label>
            <label class="ctrl-label"><input type="checkbox" id="dt-lcd"> LCD格子</label>
            <label class="ctrl-label"><input type="checkbox" id="dt-vig"> ビネット</label>
            <button type="button" class="btn btn-sm btn-info" id="dt-copy">Bayer 4×4行列コピー</button>
          </div>
          <div style="display:flex;justify-content:center">
            <div id="dt-wrap" class="retro-overlay-wrap">
              <canvas id="dt-cv" class="pixel-canvas" width="240" height="150" style="width:min(480px,100%);height:auto"></canvas>
            </div>
          </div>
        `;
        body.appendChild(sec);
        const cv = sec.querySelector('#dt-cv'), ctx = cv.getContext('2d');
        const wrap = sec.querySelector('#dt-wrap');

        function renderScene() {
          const W = cv.width, H = cv.height;
          // Source smooth sunlit gradient + shaded sphere + mountain silhouette
          const src = new Float32Array(W * H);
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              let lum = 0.18 + (1 - y / H) * 0.62;
              // Shaded sphere
              const dx = x - 115, dy = y - 68, r = 44;
              const d2 = dx * dx + dy * dy;
              if (d2 < r * r) {
                const nz = Math.sqrt(r * r - d2) / r;
                const nx = dx / r, ny = dy / r;
                const lit = Math.max(0, nx * -0.5 + ny * -0.55 + nz * 0.67);
                lum = 0.1 + lit * 0.9;
              } else if (y > 102 + Math.sin(x * 0.045) * 14) {
                lum = 0.25 + ((y - 100) / 60) * 0.2;
              }
              src[y * W + x] = Math.max(0, Math.min(1, lum));
            }
          }

          const out = new Float32Array(src);
          const N = st.levels - 1;
          if (st.algo === 'floyd') {
            for (let y = 0; y < H; y++) {
              for (let x = 0; x < W; x++) {
                const i = y * W + x;
                const oldV = out[i];
                const newV = Math.round(oldV * N) / N;
                out[i] = newV;
                const err = oldV - newV;
                if (x + 1 < W) out[i + 1] += err * 7 / 16;
                if (y + 1 < H) {
                  if (x > 0) out[i + W - 1] += err * 3 / 16;
                  out[i + W] += err * 5 / 16;
                  if (x + 1 < W) out[i + W + 1] += err * 1 / 16;
                }
              }
            }
          } else {
            const mat = st.algo === 'bayer2' ? BAYER2 : st.algo === 'bayer4' ? BAYER4 : st.algo === 'bayer8' ? BAYER8 : null;
            const sz = mat ? mat.length : 1;
            const div = sz * sz;
            for (let y = 0; y < H; y++) {
              for (let x = 0; x < W; x++) {
                const i = y * W + x;
                let v = out[i];
                if (mat) {
                  const thr = (mat[y % sz][x % sz] + 0.5) / div - 0.5;
                  v = Math.max(0, Math.min(1, v + thr / N));
                }
                out[i] = Math.round(v * N) / N;
              }
            }
          }

          const img = ctx.createImageData(W, H);
          const d = img.data;
          // Warm ink-to-cream ramp (zero AI-slop)
          for (let i = 0; i < W * H; i++) {
            const t = out[i];
            d[i * 4]     = Math.round(24 + t * 218);
            d[i * 4 + 1] = Math.round(30 + t * 204);
            d[i * 4 + 2] = Math.round(36 + t * 170);
            d[i * 4 + 3] = 255;
          }
          ctx.putImageData(img, 0, 0);
          wrap.className = 'retro-overlay-wrap' + (st.crt ? ' retro-crt' : '') + (st.lcd ? ' retro-lcd' : '') + (st.vig ? ' retro-vignette' : '');
        }

        sec.querySelector('#dt-algo').addEventListener('change', (e) => { st.algo = e.target.value; renderScene(); });
        sec.querySelector('#dt-lv').addEventListener('input', (e) => { st.levels = Number(e.target.value); sec.querySelector('#dt-lv-v').textContent = e.target.value; renderScene(); });
        sec.querySelector('#dt-crt').addEventListener('change', (e) => { st.crt = e.target.checked; renderScene(); });
        sec.querySelector('#dt-lcd').addEventListener('change', (e) => { st.lcd = e.target.checked; renderScene(); });
        sec.querySelector('#dt-vig').addEventListener('change', (e) => { st.vig = e.target.checked; renderScene(); });
        sec.querySelector('#dt-copy').addEventListener('click', () => GCA.copyText(`const BAYER4 = ${JSON.stringify(BAYER4)};`, 'BAYER4 Matrix'));
        renderScene();
      }

      /* ---------- TAB 3: All 26 Canvas Blend Modes + CSS Blend + SVG Filters ---------- */
      function renderBlendTab() {
        /* 1) Canvas 26 globalCompositeOperation */
        const sec1 = GCA.el('section', { className: 'section-block' });
        sec1.innerHTML = `<div class="section-title"><span>Canvas 2D <code>globalCompositeOperation</code> 全26モード完全比較</span><span class="muted-sm">青矩形（既存）の上に橙円（新規描画）を合成</span></div>`;
        const grid = GCA.el('div', { className: 'card-grid-compact' });
        CANVAS_BLEND_MODES.forEach((b) => {
          const card = GCA.el('div', { className: 'spec-card' });
          card.innerHTML = `
            <div class="spec-card-head"><div><span class="dev-id" style="margin:0">${b.mode}</span></div></div>
            <div class="spec-card-body" style="padding:8px">
              <canvas width="136" height="72" style="width:100%;height:auto;border:1px solid var(--border-light);background:repeating-conic-gradient(#ddd 0 25%,#f5f5f5 0 50%) 0/12px 12px"></canvas>
              <p class="muted-sm" style="margin-top:5px;font-size:11px">${GCA.esc(b.note)}</p>
            </div>
            <div class="spec-card-actions">
              <button type="button" class="btn btn-sm" data-cm>名称コピー</button>
            </div>
          `;
          const cv = card.querySelector('canvas'), ctx = cv.getContext('2d');
          ctx.fillStyle = '#2B6EA3';
          ctx.fillRect(18, 12, 62, 46);
          ctx.globalCompositeOperation = b.mode;
          ctx.fillStyle = '#E06B2E';
          ctx.beginPath(); ctx.arc(84, 38, 25, 0, Math.PI * 2); ctx.fill();
          card.querySelector('[data-cm]').addEventListener('click', () => GCA.copyText(`ctx.globalCompositeOperation = '${b.mode}';`, b.mode));
          grid.appendChild(card);
        });
        sec1.appendChild(grid);
        body.appendChild(sec1);

        /* 2) SVG Filters Live Switcher */
        const sec2 = GCA.el('section', { className: 'section-block' });
        sec2.innerHTML = `
          <div class="section-title"><span>SVG フィルター（<code>filter: url(#id)</code>）実戦エフェクト5種</span></div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">
            <div id="svg-fx-target" style="padding:14px 20px;background:#2C5978;border:2px solid #17191E;color:#FFF1E8;font-weight:800;font-size:18px;letter-spacing:0.06em">GAME SPRITE &amp; TEXT</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px" id="svg-fx-btns"></div>
          </div>
          <div class="muted-sm" style="margin-top:8px">CSS <code>mix-blend-mode</code> 全18キーワード: <code>${CSS_BLENDS.join(', ')}</code></div>
        `;
        const fxList = [
          { id: 'none', label: 'フィルターなし', filter: 'none' },
          { id: 'water', label: '水中ゆらめき (feTurbulence+Displacement)', filter: 'url(#fx-water)' },
          { id: 'heat', label: '陽炎・熱気歪み', filter: 'url(#fx-heat)' },
          { id: 'outline', label: 'ドット縁取り (feMorphology)', filter: 'url(#fx-outline)' },
          { id: 'posterize', label: '減色ポスタライズ (feComponentTransfer)', filter: 'url(#fx-posterize)' },
          { id: 'sepia', label: '回想セピア (feColorMatrix)', filter: 'url(#fx-sepia-vintage)' }
        ];
        const target = sec2.querySelector('#svg-fx-target');
        const bHost = sec2.querySelector('#svg-fx-btns');
        fxList.forEach((f, i) => {
          const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (i === 0 ? ' btn-primary' : ''), text: f.label });
          b.addEventListener('click', () => {
            target.style.filter = f.filter;
            bHost.querySelectorAll('button').forEach((x) => x.classList.remove('btn-primary'));
            b.classList.add('btn-primary');
          });
          bHost.appendChild(b);
        });
        body.appendChild(sec2);
      }

      function renderTab() {
        body.innerHTML = '';
        if (tab === 'noise') renderNoiseTab();
        else if (tab === 'dither') renderDitherTab();
        else renderBlendTab();
      }

      renderTab();

      GCA.registerSearchItems('textures', [
        { title: 'プロシージャルノイズ＆シームレス質感', devName: 'procedural-texture: perlin-fbm-worley', keywords: 'ノイズ テクスチャ 質感 シームレス レンガ 芝', onSelect: () => tabs.querySelector('[data-ttab="noise"]').click() },
        { title: 'Bayer 2×2/4×4/8×8 & Floyd-Steinberg ディザリング', devName: 'dithering: bayer-floyd-crt-lcd', keywords: 'ディザリング bayer CRT 走査線 LCD', onSelect: () => tabs.querySelector('[data-ttab="dither"]').click() },
        { title: 'Canvas globalCompositeOperation 全26合成モード', devName: 'canvas-2d: globalCompositeOperation', keywords: '合成 ブレンド lighter multiply screen SVG filter', onSelect: () => tabs.querySelector('[data-ttab="blend"]').click() }
      ]);
    }
  });
})();
