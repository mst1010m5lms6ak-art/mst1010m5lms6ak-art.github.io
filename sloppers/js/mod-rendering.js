/* ==========================================================================
   Module 3: Rendering Methods Gallery (All 13 Zero-Library Web API Methods)
   Focused 60fps interactive stage (auto-pauses off-tab, saves WebGL contexts)
   ========================================================================== */
(function () {
  'use strict';

  const METHODS = [
    {
      id: 'canvas2d-tilemap',
      name: 'Canvas 2D タイルマップ＆整数ドット描画',
      devName: 'canvas-2d: tilemap-pixelated',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPUラスタ（軽量）',
      mobileCost: '低',
      genres: '2D RPG / アクション / パズル / ローグライク',
      desc: '2次元配列マップをカメラ座標オフセットで切り出し、image-rendering: pixelated でドットを滲ませず描画する2Dゲームの王道方式。',
      hint: 'キャンバス上をドラッグでカメラ移動',
      code: `ctx.imageSmoothingEnabled = false;\nfor (let y=0; y<rows; y++) {\n  for (let x=0; x<cols; x++) {\n    drawTile(ctx, map[y][x], x*16 - camX, y*16 - camY);\n  }\n}`
    },
    {
      id: 'canvas2d-isometric',
      name: 'Canvas 2D アイソメトリック 2:1（クォータービュー）',
      devName: 'canvas-2d: isometric-2to1-zsort',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPUラスタ（軽量）',
      mobileCost: '低〜中',
      genres: 'SRPG / 街づくり / 経営シム / ハクスラ',
      desc: '格子座標(x,y,z)を sx=(x-y)*(tw/2), sy=(x+y)*(th/2)-z に変換し、(x+y)昇順（画家アルゴリズム）で立体地形を描画します。',
      hint: 'タイルをタップ/クリックすると高さが上昇・循環します',
      code: `const sx = originX + (gx - gy) * (TILE_W / 2);\nconst sy = originY + (gx + gy) * (TILE_H / 2) - height * 12;\n// 描画順は (gx + gy) の昇順で奥から手前へ`
    },
    {
      id: 'canvas2d-raycasting',
      name: 'Canvas 2D DDA レイキャスティング（擬似3D迷路）',
      devName: 'canvas-2d: dda-raycasting-2.5d',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPUラスタ（中）',
      mobileCost: '中',
      genres: 'ダンジョンRPG / レトロ一人称探索',
      desc: '画面の各縦列ごとに2Dグリッドへレイを飛ばし（DDA法）、壁までの補正距離から縦スライス高さを算出する90年代式擬似3D。',
      hint: 'ドラッグ左右で視点旋回・上下で前進後退（または下のボタン）',
      code: `// 各列xのレイ方向を計算し、グリッド境界をDDAでステップ\nconst perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;\nconst lineH = Math.floor(screenH / perpWallDist);\nctx.fillRect(x, (screenH - lineH) / 2, 1, lineH);`
    },
    {
      id: 'canvas2d-mode7',
      name: 'Canvas 2D Mode 7（水平線付き擬似3D路面）',
      devName: 'canvas-2d: mode7-scanline-affine',
      api: 'Canvas 2D ImageData',
      gpu: 'CPUピクセル操作',
      mobileCost: '中',
      genres: 'レトロレース / ワールドマップ飛行 / 疑似3Dシューティング',
      desc: '水平線下の各走査線(y)から逆投影でワールド座標(u,v)を求め、テクスチャを1ピクセルずつサンプリングするSFC風の地面描画。',
      hint: 'ドラッグ左右でステアリング旋回、スライダーで視点高度・速度変更',
      code: `for (let y = horizon; y < h; y++) {\n  const z = camHeight / (y - horizon + 1);\n  const u = camX + (cosA * z - sinA * rx * z);\n  const v = camY + (sinA * z + cosA * rx * z);\n  sampleFloor(u, v);\n}`
    },
    {
      id: 'canvas2d-imagedata',
      name: 'Canvas 2D ImageData ソフトピクセル描画（メタボール）',
      devName: 'canvas-2d: imagedata-pixel-buffer',
      api: 'ImageData / Uint32Array',
      gpu: 'CPUソフトウェア',
      mobileCost: '中',
      genres: 'レトロエフェクト / 水・溶岩 / 破壊可能地形',
      desc: 'ctx.createImageData() のRGBA配列へ直接書き込む方式。WebGLなしでメタボール、炎、波紋、サンドボックス砂落ち等を表現できます。',
      hint: 'スライダーで解像度・しきい値・階調数を調整',
      code: `const img = ctx.createImageData(w, h);\nconst d = img.data;\nfor (let i = 0; i < d.length; i += 4) {\n  d[i] = r; d[i+1] = g; d[i+2] = b; d[i+3] = 255;\n}\nctx.putImageData(img, 0, 0);`
    },
    {
      id: 'canvas2d-lighting',
      name: 'Canvas 2D 2Dレイキャスト照明＆パーティクル合成',
      devName: 'canvas-2d: 2d-shadow-light-particles',
      api: 'Canvas 2D + globalCompositeOperation',
      gpu: 'CPU/合成アクセラ',
      mobileCost: '低〜中',
      genres: 'ステルス / 見下ろしホラー / ダンジョン探索',
      desc: '遮蔽物(柱)の背後へリアルタイムで影を落とし、radialGradientと globalCompositeOperation="lighter" で明かりと火の粉を合成。',
      hint: 'キャンバス上をマウス/指で動かすと光源位置が追従します',
      code: `ctx.globalCompositeOperation = 'lighter';\nconst g = ctx.createRadialGradient(lx, ly, 4, lx, ly, radius);\ng.addColorStop(0, 'rgba(255,210,130,0.9)');\ng.addColorStop(1, 'rgba(255,140,40,0)');`
    },
    {
      id: 'webgl2-sdf2d',
      name: 'WebGL 2 生GLSL 2Dシェーダー＆距離関数（SDF）',
      devName: 'webgl2: raw-glsl-2d-sdf',
      api: 'WebGL2RenderingContext (GLSL ES 3.00)',
      gpu: 'GPU並列実行（高速）',
      mobileCost: '低',
      genres: '2Dポストプロセス / 魔法陣 / 地形等高線 / CRT表現',
      desc: '外部ライブラリ一切なしでWebGL 2シェーダーをコンパイル。フラグメントシェーダーで2D距離関数(smin滑らか合成)と等高線を60fps描画。',
      hint: 'マウス/指で2つ目のSDFオーブを動かし融合を体感',
      code: `// GLSL ES 3.00 Fragment Shader\nfloat smin(float a, float b, float k) {\n  float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0);\n  return mix(b, a, h) - k*h*(1.0-h);\n}`
    },
    {
      id: 'webgl2-lowpoly3d',
      name: 'WebGL 2 生GLSL ローポリ3Dラスタライズ',
      devName: 'webgl2: raw-glsl-lowpoly-3d',
      api: 'WebGL2RenderingContext',
      gpu: 'GPU 3Dパイプライン',
      mobileCost: '低',
      genres: 'ローポリ3D / PS1風アクション / ボードゲーム立体駒',
      desc: 'Three.js等を使わず自前の透視投影行列＋法線拡散光だけで立体メッシュを描画。頂点バッファ・深度テスト・背面カリングの基本形。',
      hint: 'ドラッグで3Dモデルを自由回転',
      code: `gl.enable(gl.DEPTH_TEST);\ngl.bindVertexArray(vao);\ngl.uniformMatrix4fv(uMVP, false, mvpMatrix);\ngl.drawArrays(gl.TRIANGLES, 0, vertexCount);`
    },
    {
      id: 'webgl2-raymarching',
      name: 'WebGL 2 3Dレイマーチング（空間SDF）',
      devName: 'webgl2: raw-glsl-3d-raymarching',
      api: 'WebGL2RenderingContext (GLSL ES 3.00)',
      gpu: 'GPUフラグメント',
      mobileCost: '中〜高',
      genres: '演出背景 / 幾何学パズル / 特殊シェーダー世界',
      desc: 'ポリゴン頂点ゼロ！1枚の全画面矩形上でレイを距離関数に沿って前進させ、トーラスと球体の3D造形・法線・ソフト陰影を描画。',
      hint: 'ドラッグでカメラ周回、スライダーでステップ精度調整',
      code: `float t = 0.0;\nfor (int i = 0; i < 64; i++) {\n  float d = mapScene(ro + rd * t);\n  if (d < 0.002 || t > 20.0) break;\n  t += d;\n}`
    },
    {
      id: 'webgpu-wgsl',
      name: 'WebGPU（WGSL シェーダー／自動フォールバック）',
      devName: 'webgpu: wgsl-render-pipeline',
      api: 'navigator.gpu / WGSL',
      gpu: '次世代GPU API',
      mobileCost: '低（対応端末）',
      genres: '次世代3D / 大規模パーティクル / Compute Shader',
      desc: 'navigator.gpu の有無を自動判定し、対応環境では本物のWGSLパイプラインで実描画、未対応時は同等シェーダーのプレビュー＋WGSL仕様を表示。',
      hint: '環境判定ステータスとWGSLシェーダー実装を確認できます',
      code: `const adapter = await navigator.gpu.requestAdapter();\nconst device = await adapter.requestDevice();\nconst ctx = canvas.getContext('webgpu');\nctx.configure({ device, format: navigator.gpu.getPreferredCanvasFormat() });`
    },
    {
      id: 'svg-vector-filter',
      name: 'Inline SVG ベクター＋リアルタイムフィルター',
      devName: 'svg: inline-vector-feturbulence',
      api: 'SVG DOM + <feTurbulence>/<feDisplacementMap>',
      gpu: 'ブラウザ合成エンジン',
      mobileCost: '低（少要素時）',
      genres: 'パズル / ボードゲーム / 絵本調UI / 水面・熱気演出',
      desc: '解像度に依存せず常に輪郭がシャープ。SVGの図形要素へ直接クリックイベントを貼れ、フィルターで水中ゆらめきや縁取りも可能。',
      hint: 'スライダーで水中歪みスケールと周波数をリアルタイム変更',
      code: `<filter id="water">\n  <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" result="n"/>\n  <feDisplacementMap in="SourceGraphic" in2="n" scale="8"/>\n</filter>`
    },
    {
      id: 'dom-css3d',
      name: 'DOM + CSS 3D Transform（立体キューブ＆カード）',
      devName: 'dom-css: transform-3d-preserve',
      api: 'CSS perspective / transform-style: preserve-3d',
      gpu: 'ブラウザ合成レイヤー',
      mobileCost: '極低',
      genres: 'カードゲーム / サイコロ / 立体UIメニュー / 2.5D本',
      desc: '通常のHTML要素を3D空間に配置して回転・奥行き表現を行う方式。文字の可読性やDOMボタン操作をそのまま3D化できる強みがあります。',
      hint: 'ドラッグで立体サイコロキューブを自由回転',
      code: `.scene { perspective: 720px; }\n.cube  { transform-style: preserve-3d; transform: rotateX(var(--rx)) rotateY(var(--ry)); }\n.face  { position: absolute; inset: 0; }`
    },
    {
      id: 'ascii-braille-grid',
      name: 'ASCII / モノスペース / 点字（Braille）グリッド描画',
      devName: 'text-grid: ascii-braille-renderer',
      api: 'Monospace <pre> / Unicode U+2800..28FF',
      gpu: '不要（テキスト描画）',
      mobileCost: '極低',
      genres: 'ローグライク / ハッキング端末 / 省電力テキスト3D',
      desc: '輝度ランプ文字列「 .:-=+*#%@」または8ドット点字文字（1文字=2×4ドット）で立体トーラスをリアルタイム描画する超軽量方式。',
      hint: '下の切替で「ASCII文字モード」と「高解像点字(Braille)モード」を比較',
      code: `const RAMP = ' .:-=+*#%@';\nconst ch = RAMP[Math.floor(lum * (RAMP.length - 1))];\n// 点字モード: 2x4サブピクセルを U+2800 + bitmask で1文字化`
    },
    {
      id: 'canvas2d-shadowcasting',
      name: 'Canvas 2D ローグライク視界（Shadowcasting FOV & 霧）',
      devName: 'canvas-2d: roguelike-fov-fog',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPUグリッド計算（極軽）',
      mobileCost: '極低',
      genres: 'ローグライク / 潜入ステルス / 迷宮探索',
      desc: 'ダンジョン格子上で視線レイ／視界計算を行い、現在視界内（明）・既探索の霧（暗）・未探索（黒）の3状態を描き分けます。',
      hint: 'キャンバス上をタップまたはドラッグして探索者を移動させると視界が開けます',
      code: `// グリッド視界判定（ブレゼンハム/シャドウキャスト）\nfor (let a = 0; a < 180; a++) {\n  castRay(player.x, player.y, a * Math.PI / 90, radius, (gx, gy) => {\n    visible[gy][gx] = true; explored[gy][gx] = true;\n    return map[gy][gx] === 0;\n  });\n}`
    },
    {
      id: 'canvas2d-outrun-road',
      name: 'Canvas 2D OutRun式 擬似3Dカーブ＆起伏道路',
      devName: 'canvas-2d: outrun-pseudo3d-road',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPU台形描画（軽量）',
      mobileCost: '低',
      genres: 'アーケードレース / エンドレスランナー / 擬似3D飛行',
      desc: '道路を奥行きセグメントに分割し、カメラ距離による1/zスケールとカーブ・坂道オフセットで台形を奥から重ねる80年代名作手法。',
      hint: 'キャンバス上を左右ドラッグで車線変更、スライダーで走行速度・カーブ強度調整',
      code: `const scale = cameraDepth / (seg.z - camZ);\nconst sx = halfW + scale * (worldX - camX) * halfW;\nconst sy = halfH - scale * (worldY - camY) * halfH;\nconst sw = scale * roadWidth * halfW;`
    },
    {
      id: 'canvas2d-hex-astar',
      name: 'Canvas 2D 六角形ヘックス盤面＆A*最短経路探索',
      devName: 'canvas-2d: hex-cube-astar',
      api: 'Canvas 2D (Red Blob Cube Coords)',
      gpu: 'CPUグラフ計算（極軽）',
      mobileCost: '極低',
      genres: '戦略SLG / タクティクスSRPG / ボードゲーム / タワーディフェンス',
      desc: 'q+r+s=0 のキューブ座標変換（Pointy-Top）とヒューリスティック距離 max(|dq|,|dr|,|ds|) によるA*最短経路探索のリアルタイム実演。',
      hint: '任意の六角マスをタップ/クリックすると壁を置いたり撤去でき、最短経路が即再計算されます',
      code: `// Red Blob Pointy-Top Hex <-> Pixel\nconst x = size * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);\nconst y = size * (1.5 * r);\nconst dist = Math.max(Math.abs(a.q-b.q), Math.abs(a.r-b.r), Math.abs(a.s-b.s));`
    },
    {
      id: 'canvas2d-verlet-ik',
      name: 'Canvas 2D Verlet物理ロープ＆2ボーンIK関節アニメ',
      devName: 'canvas-2d: verlet-rope-2bone-ik',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPU物理・解析幾何',
      mobileCost: '極低',
      genres: '2Dアクション（マント/鎖/鞭）/ プロシージャル歩行キャラ',
      desc: '速度を保持せず前フレーム座標差分で動くVerlet積分ロープと、余弦定理で目標点へ関節を曲げる2ボーン解析IKを同時体験。',
      hint: 'キャンバス上をマウス/指で動かすとロープ先端と2関節アームがリアルタイム追従します',
      code: `// 2-Bone Analytical IK (Law of Cosines)\nconst cosA = (l1*l1 + d*d - l2*l2) / (2 * l1 * d);\nconst elbowAng = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, cosA)));`
    },
    {
      id: 'canvas2d-marching-squares',
      name: 'Canvas 2D Marching Squares 等高線・有機地形境界',
      devName: 'canvas-2d: marching-squares-isoline',
      api: 'CanvasRenderingContext2D',
      gpu: 'CPU 16ケース補間',
      mobileCost: '低',
      genres: '洞窟自動生成 / 破壊可能2D地形 / 地形マップ等高線',
      desc: '2×2格子の4頂点から4bit（0〜15の16ケース）を判定し、辺上の線形補間で滑らかな有機輪郭線を抽出するプロシージャル境界描画。',
      hint: 'スライダーでしきい値(Isovalue)と格子粗さを変えて輪郭変化を確認',
      code: `const idx = (tl>iso?8:0) | (tr>iso?4:0) | (br>iso?2:0) | (bl>iso?1:0);\n// 4辺の補間点 (t=(iso-v0)/(v1-v0)) を16ケース表で線分接続`
    }
  ];

  /* Helper: Compile WebGL2 Program */
  function createGLProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('GLSL error:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    return prog;
  }

  /* Matrix helpers for raw WebGL2 3D */
  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }
  function mat4RotY(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
  }
  function mat4RotX(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]);
  }
  function mat4Translate(x, y, z) {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
  }

  /* Build faceted low-poly gem / octahedron+pillar geometry (pos + normal + color) */
  function buildLowPolyMesh() {
    const verts = [];
    const pushTri = (a, b, c, col) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      [a, b, c].forEach((p) => verts.push(p[0], p[1], p[2], nx, ny, nz, col[0], col[1], col[2]));
    };
    const pushQuad = (a, b, c, d, col) => { pushTri(a, b, c, col); pushTri(a, c, d, col); };
    // Stepped stone tower + roof
    const addBox = (cx, cy, cz, sx, sy, sz, col) => {
      const x0 = cx - sx, x1 = cx + sx, y0 = cy - sy, y1 = cy + sy, z0 = cz - sz, z1 = cz + sz;
      pushQuad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1], col); // front
      pushQuad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0], col); // back
      pushQuad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0], col); // top
      pushQuad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1], col); // bottom
      pushQuad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1], col); // right
      pushQuad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0], col); // left
    };
    addBox(0, -0.75, 0, 1.05, 0.2, 1.05, [0.42, 0.56, 0.36]); // grass base
    addBox(0, -0.1, 0, 0.58, 0.52, 0.58, [0.82, 0.78, 0.69]); // stone keep
    // Pyramid roof
    const top = [0, 1.15, 0];
    const r0 = [-0.72, 0.42, 0.72], r1 = [0.72, 0.42, 0.72], r2 = [0.72, 0.42, -0.72], r3 = [-0.72, 0.42, -0.72];
    const roofCol = [0.76, 0.25, 0.19];
    pushTri(r0, r1, top, roofCol);
    pushTri(r1, r2, top, roofCol);
    pushTri(r2, r3, top, roofCol);
    pushTri(r3, r0, top, roofCol);
    // Floating beacon crystal
    const cTop = [0.85, 0.9, 0.4], cBot = [0.85, 0.35, 0.4];
    const m0 = [0.68, 0.62, 0.4], m1 = [0.85, 0.62, 0.57], m2 = [1.02, 0.62, 0.4], m3 = [0.85, 0.62, 0.23];
    const gold = [0.94, 0.72, 0.22];
    pushTri(m0, m1, cTop, gold); pushTri(m1, m2, cTop, gold); pushTri(m2, m3, cTop, gold); pushTri(m3, m0, cTop, gold);
    pushTri(m1, m0, cBot, gold); pushTri(m2, m1, cBot, gold); pushTri(m3, m2, cBot, gold); pushTri(m0, m3, cBot, gold);
    return new Float32Array(verts);
  }

  GCA.registerModule({
    id: 'rendering',
    num: '03',
    group: 'core',
    label: '使用可能な描画方式',
    shortLabel: '描画方式',
    desc: 'Canvas2D・WebGL2生GLSL・WebGPU・Hex/A*・FOV・IK等 全18方式',

    mount(panel) {
      let currentId = METHODS[0].id;
      let activeCleanup = null;
      let fpsFrames = 0;
      let fpsAccum = 0;
      let fpsValue = 60;

      panel.innerHTML = GCA.headerHTML(
        'MODULE 03 / NATIVE WEB RENDERING PIPELINES',
        '使用可能な描画方式ギャラリー（全18方式・外部ライブラリ完全ゼロ）',
        'ブラウザ標準APIだけで実現できる全18種の描画・空間アルゴリズム（Tilemap・Isometric・Raycasting・Mode7・WebGL2・WebGPU・FOV・OutRun道路・Hex/A*・Verlet/IK・Marching Squares等）を60fps大画面ステージで体験できます。',
        ['全18方式収録', '生WebGL2 / WebGPU', 'Hex/A*・FOV・IK追加', '最小コード付き']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'free',
        '全18描画方式はそのまま利用も自由改造もOK',
        'すべてブラウザ標準Web API（Canvas 2D / WebGL 2 / WebGPU / SVG / CSS 3D）と古典・公知の数学アルゴリズムのみで構成されており、商用ゲームでも自由に利用・改造できます。',
        [{ label: '全監査表を見る → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }]
      ));

      const layout = GCA.el('div', { className: 'render-layout' });
      const selector = GCA.el('div', { className: 'render-selector' });
      const stageCol = GCA.el('div', { style: 'min-width:0' });
      layout.append(selector, stageCol);
      panel.appendChild(layout);

      const stageWrap = GCA.el('div', { className: 'stage-wrap' });
      stageWrap.innerHTML = `
        <div class="stage-hud-bar">
          <div>
            <div style="font-weight:800;font-size:15px" id="rnd-title"></div>
            <span class="dev-id" id="rnd-dev"></span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            ${GCA.safetyBadgeHTML('free', 'そのまま＆改造OK')}
            <span class="stat-chip" id="rnd-fps">60 FPS</span>
            <span class="stat-chip" id="rnd-cost"></span>
            <button type="button" class="btn btn-sm" id="rnd-copy-name">名称コピー</button>
            <button type="button" class="btn btn-sm btn-info" id="rnd-copy-code">コードコピー</button>
            <span id="rnd-pin-slot"></span>
          </div>
        </div>
        <div class="stage-canvas-host" id="rnd-host"></div>
        <div class="stage-params" id="rnd-params"></div>
        <div style="padding:12px 14px;border-top:1px solid var(--border-light)">
          <p id="rnd-desc" style="margin:0 0 6px;font-size:13px"></p>
          <p id="rnd-hint" class="muted-sm" style="margin-bottom:10px"></p>
          <pre id="rnd-code" class="code-box"></pre>
        </div>
      `;
      stageCol.appendChild(stageWrap);

      /* Full 13-Method Comparison Reference Table */
      const cmpSec = GCA.el('section', { className: 'section-block', style: 'margin-top:16px' });
      cmpSec.innerHTML = `
        <div class="section-title"><span>全18方式 選定早見表（外部ライブラリなし）</span><span class="muted-sm">行クリックでステージ切替</span></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>名称</th><th>開発用ID</th><th>標準API</th><th>処理主体</th><th>スマホ負荷</th><th>向くジャンル</th></tr></thead>
            <tbody id="rnd-cmp-tbody"></tbody>
          </table>
        </div>
      `;
      panel.appendChild(cmpSec);

      const cmpTbody = cmpSec.querySelector('#rnd-cmp-tbody');
      METHODS.forEach((m, idx) => {
        const btn = GCA.el('button', { type: 'button', className: 'render-pick' + (idx === 0 ? ' active' : '') });
        btn.dataset.rid = m.id;
        btn.innerHTML = `<span class="render-pick-title">${String(idx + 1).padStart(2, '0')}. ${GCA.esc(m.name)}</span><span class="render-pick-sub">${GCA.esc(m.devName)}</span>`;
        btn.addEventListener('click', () => selectMethod(m.id));
        selector.appendChild(btn);

        const tr = GCA.el('tr', { style: 'cursor:pointer' });
        tr.innerHTML = `<td><strong>${GCA.esc(m.name)}</strong></td><td><code>${GCA.esc(m.devName)}</code></td><td>${GCA.esc(m.api)}</td><td>${GCA.esc(m.gpu)}</td><td>${GCA.esc(m.mobileCost)}</td><td>${GCA.esc(m.genres)}</td>`;
        tr.addEventListener('click', () => {
          selectMethod(m.id);
          stageWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        cmpTbody.appendChild(tr);
      });

      const host = stageWrap.querySelector('#rnd-host');
      const paramsEl = stageWrap.querySelector('#rnd-params');
      const fpsEl = stageWrap.querySelector('#rnd-fps');

      function teardownCurrent() {
        GCA.unregisterLoop('rendering', 'stage');
        if (activeCleanup) {
          try { activeCleanup(); } catch (e) {}
          activeCleanup = null;
        }
        host.innerHTML = '';
        paramsEl.innerHTML = '';
      }

      function addSlider(label, min, max, step, val, onChange) {
        const wrap = GCA.el('div', { className: 'ctrl-group' });
        const span = GCA.el('span', { className: 'mono', text: String(val) });
        const lbl = GCA.el('label', { className: 'ctrl-label' });
        lbl.append(label + ' ', span);
        const inp = GCA.el('input', { type: 'range', className: 'ctrl-range', min, max, step, value: val });
        inp.addEventListener('input', () => {
          span.textContent = inp.value;
          onChange(Number(inp.value));
        });
        wrap.append(lbl, inp);
        paramsEl.appendChild(wrap);
        return inp;
      }

      function startLoop(fn) {
        fpsFrames = 0;
        fpsAccum = 0;
        GCA.registerLoop('rendering', 'stage', (dt, t) => {
          fpsFrames++;
          fpsAccum += dt;
          if (fpsAccum >= 0.35) {
            fpsValue = Math.round(fpsFrames / fpsAccum);
            fpsEl.textContent = fpsValue + ' FPS';
            fpsFrames = 0;
            fpsAccum = 0;
          }
          fn(dt, t);
        });
      }

      /* ====================================================================
         Individual Demo Builders (All 13 Methods)
         ==================================================================== */
      function runTilemap() {
        const cv = GCA.el('canvas', { className: 'pixel-canvas', width: 256, height: 160, style: 'width:100%;max-width:640px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const map = [
          '222222222222222222222222',
          '200001100000033330000002',
          '200401100500033330040002',
          '200001100000003300000002',
          '211111111110000000400502',
          '200000000110066600000002',
          '200400500110067600000002',
          '200000000110066600400002',
          '233300000111111111100002',
          '233330000000000001100002',
          '233300040005000001104002',
          '222222222222222222222222'
        ];
        let camX = 32, camY = 16, speed = 26, drag = null;
        addSlider('スクロール速度', 0, 80, 2, speed, (v) => speed = v);

        cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: camX, cy: camY }; });
        const onMove = (e) => {
          if (!drag) return;
          camX = Math.max(0, Math.min(128, drag.cx - (e.clientX - drag.x) * 0.5));
          camY = Math.max(0, Math.min(32, drag.cy - (e.clientY - drag.y) * 0.5));
        };
        const onUp = () => { drag = null; };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        activeCleanup = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };

        startLoop((dt, t) => {
          if (!drag && speed > 0) camX = 64 + Math.sin(t * speed * 0.025) * 56;
          ctx.fillStyle = '#233022';
          ctx.fillRect(0, 0, cv.width, cv.height);
          const T = 16;
          for (let r = 0; r < map.length; r++) {
            for (let c = 0; c < map[r].length; c++) {
              const id = map[r][c];
              const x = Math.floor(c * T - camX);
              const y = Math.floor(r * T - camY);
              if (x < -T || x > cv.width || y < -T || y > cv.height) continue;
              if (id === '0') { // grass
                ctx.fillStyle = (r + c) % 2 === 0 ? '#5C8A47' : '#537F40';
                ctx.fillRect(x, y, T, T);
                ctx.fillStyle = '#73A657';
                ctx.fillRect(x + 3, y + 4, 2, 2);
              } else if (id === '1') { // dirt road
                ctx.fillStyle = '#C9A875';
                ctx.fillRect(x, y, T, T);
                ctx.fillStyle = '#B4915E';
                ctx.fillRect(x + 2, y + 11, 3, 2);
              } else if (id === '2') { // wall
                ctx.fillStyle = '#4A4E59';
                ctx.fillRect(x, y, T, T);
                ctx.fillStyle = '#6A707F';
                ctx.fillRect(x + 1, y + 1, T - 2, 6);
              } else if (id === '3') { // animated water
                ctx.fillStyle = '#2F6E9E';
                ctx.fillRect(x, y, T, T);
                const wave = Math.floor(t * 4 + r) % 4;
                ctx.fillStyle = '#78B6DB';
                ctx.fillRect(x + 2 + wave, y + 5, 6, 2);
              } else if (id === '4') { // tree
                ctx.fillStyle = '#537F40'; ctx.fillRect(x, y, T, T);
                ctx.fillStyle = '#5E3B22'; ctx.fillRect(x + 6, y + 10, 4, 6);
                ctx.fillStyle = '#275933'; ctx.fillRect(x + 2, y + 2, 12, 9);
                ctx.fillStyle = '#3F8248'; ctx.fillRect(x + 4, y + 1, 8, 5);
              } else if (id === '5') { // flower/gem
                ctx.fillStyle = '#5C8A47'; ctx.fillRect(x, y, T, T);
                ctx.fillStyle = '#F2C14E'; ctx.fillRect(x + 6, y + 6, 4, 4);
              } else if (id === '6' || id === '7') { // house roof/door
                ctx.fillStyle = '#A83A2B'; ctx.fillRect(x, y, T, T);
                if (id === '7') { ctx.fillStyle = '#2D2118'; ctx.fillRect(x + 5, y + 6, 6, 10); }
              }
            }
          }
          // Hero sprite in center
          const px = 122, py = 74 + Math.round(Math.sin(t * 7) * 1.5);
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + 2, py + 14, 10, 3);
          ctx.fillStyle = '#1D2B53'; ctx.fillRect(px + 2, py + 6, 10, 8);
          ctx.fillStyle = '#FFCCAA'; ctx.fillRect(px + 3, py, 8, 6);
          ctx.fillStyle = '#C83E2B'; ctx.fillRect(px + 2, py - 2, 10, 3);
        });
      }

      function runIsometric() {
        const cv = GCA.el('canvas', { width: 580, height: 360, style: 'width:100%;max-width:580px;height:auto;cursor:pointer' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const N = 8;
        const heights = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => {
          const d = Math.hypot(r - 3.5, c - 3.5);
          return d < 1.8 ? 3 : d < 3.1 ? 2 : 1;
        }));
        let hover = { r: -1, c: -1 };
        let tileW = 54, tileH = 27;
        addSlider('タイル幅', 38, 68, 2, tileW, (v) => { tileW = v; tileH = Math.round(v / 2); });

        function screenToGrid(mx, my) {
          const ox = cv.width / 2, oy = 96;
          let best = null;
          for (let r = N - 1; r >= 0; r--) {
            for (let c = N - 1; c >= 0; c--) {
              const h = heights[r][c] * 14;
              const sx = ox + (c - r) * (tileW / 2);
              const sy = oy + (c + r) * (tileH / 2) - h;
              const dx = Math.abs(mx - sx) / (tileW / 2);
              const dy = Math.abs(my - sy) / (tileH / 2);
              if (dx + dy <= 1.05) { best = { r, c }; break; }
            }
            if (best) break;
          }
          return best;
        }

        cv.addEventListener('pointermove', (e) => {
          const rc = cv.getBoundingClientRect();
          const mx = (e.clientX - rc.left) * (cv.width / rc.width);
          const my = (e.clientY - rc.top) * (cv.height / rc.height);
          hover = screenToGrid(mx, my) || { r: -1, c: -1 };
        });
        cv.addEventListener('pointerdown', (e) => {
          const rc = cv.getBoundingClientRect();
          const mx = (e.clientX - rc.left) * (cv.width / rc.width);
          const my = (e.clientY - rc.top) * (cv.height / rc.height);
          const hit = screenToGrid(mx, my);
          if (hit) heights[hit.r][hit.c] = (heights[hit.r][hit.c] % 4) + 1;
        });

        startLoop((dt, t) => {
          ctx.fillStyle = '#1C232B';
          ctx.fillRect(0, 0, cv.width, cv.height);
          const ox = cv.width / 2, oy = 96;
          for (let r = 0; r < N; r++) {
            for (let c = 0; c < N; c++) {
              const lv = heights[r][c];
              const bh = lv * 14;
              const sx = ox + (c - r) * (tileW / 2);
              const sy = oy + (c + r) * (tileH / 2) - bh;
              const isHov = hover.r === r && hover.c === c;
              const topCol = isHov ? '#E89B35' : lv >= 3 ? '#B4B9BE' : lv === 2 ? '#6E9B55' : '#3C7DA3';
              const leftCol = isHov ? '#B8741E' : lv >= 3 ? '#808791' : lv === 2 ? '#4D6E3C' : '#2A5975';
              const rightCol = isHov ? '#8C5410' : lv >= 3 ? '#5E646E' : lv === 2 ? '#3A542D' : '#1F445B';

              // Left wall
              ctx.fillStyle = leftCol;
              ctx.beginPath();
              ctx.moveTo(sx - tileW / 2, sy);
              ctx.lineTo(sx, sy + tileH / 2);
              ctx.lineTo(sx, sy + tileH / 2 + bh + 12);
              ctx.lineTo(sx - tileW / 2, sy + bh + 12);
              ctx.closePath(); ctx.fill();
              // Right wall
              ctx.fillStyle = rightCol;
              ctx.beginPath();
              ctx.moveTo(sx + tileW / 2, sy);
              ctx.lineTo(sx, sy + tileH / 2);
              ctx.lineTo(sx, sy + tileH / 2 + bh + 12);
              ctx.lineTo(sx + tileW / 2, sy + bh + 12);
              ctx.closePath(); ctx.fill();
              // Top diamond
              ctx.fillStyle = topCol;
              ctx.beginPath();
              ctx.moveTo(sx, sy - tileH / 2);
              ctx.lineTo(sx + tileW / 2, sy);
              ctx.lineTo(sx, sy + tileH / 2);
              ctx.lineTo(sx - tileW / 2, sy);
              ctx.closePath(); ctx.fill();
              ctx.strokeStyle = 'rgba(0,0,0,0.35)';
              ctx.stroke();

              // Animated pawn on center tile
              if (r === 3 && c === 3) {
                const bob = Math.sin(t * 4) * 3;
                ctx.fillStyle = '#C83E2B';
                ctx.beginPath();
                ctx.arc(sx, sy - 14 + bob, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FFF1E8';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.lineWidth = 1;
              }
            }
          }
        });
      }

      function runRaycasting() {
        const cv = GCA.el('canvas', { width: 480, height: 300, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const map = [
          [1,1,1,1,1,1,1,1,1,1],
          [1,0,0,0,0,0,2,0,0,1],
          [1,0,3,3,0,0,2,0,0,1],
          [1,0,3,0,0,0,0,0,2,1],
          [1,0,0,0,0,2,0,0,0,1],
          [1,0,0,0,0,2,0,3,0,1],
          [1,0,1,0,0,0,0,3,0,1],
          [1,1,1,1,1,1,1,1,1,1]
        ];
        const p = { x: 2.2, y: 4.5, ang: 0.25 };
        let fov = 66, autoTurn = 1, drag = null;
        addSlider('視野角 FOV', 45, 95, 1, fov, (v) => fov = v);
        const bL = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '← 左旋回' });
        const bF = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '↑ 前進' });
        const bR = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '→ 右旋回' });
        const bA = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: '自動巡回 ON/OFF' });
        const moveStep = (dist) => {
          const nx = p.x + Math.cos(p.ang) * dist, ny = p.y + Math.sin(p.ang) * dist;
          if (map[Math.floor(ny)] && map[Math.floor(ny)][Math.floor(nx)] === 0) { p.x = nx; p.y = ny; }
        };
        bL.addEventListener('click', () => { autoTurn = 0; p.ang -= 0.28; });
        bR.addEventListener('click', () => { autoTurn = 0; p.ang += 0.28; });
        bF.addEventListener('click', () => { autoTurn = 0; moveStep(0.35); });
        bA.addEventListener('click', () => { autoTurn = autoTurn ? 0 : 1; });
        paramsEl.append(bL, bF, bR, bA);

        cv.addEventListener('pointerdown', (e) => { autoTurn = 0; drag = { x: e.clientX, y: e.clientY }; });
        const onMove = (e) => {
          if (!drag) return;
          p.ang += (e.clientX - drag.x) * 0.008;
          moveStep(-(e.clientY - drag.y) * 0.015);
          drag = { x: e.clientX, y: e.clientY };
        };
        const onUp = () => { drag = null; };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        activeCleanup = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };

        const wallCols = { 1: [168, 72, 58], 2: [65, 118, 152], 3: [188, 146, 72] };
        startLoop((dt) => {
          if (autoTurn) p.ang += dt * 0.45;
          const W = cv.width, H = cv.height;
          ctx.fillStyle = '#252B34'; ctx.fillRect(0, 0, W, H / 2);
          ctx.fillStyle = '#3A352C'; ctx.fillRect(0, H / 2, W, H / 2);

          const fovRad = fov * Math.PI / 180;
          const cols = 160;
          const colW = W / cols;
          for (let i = 0; i < cols; i++) {
            const rayAng = p.ang - fovRad / 2 + (i / cols) * fovRad;
            const rdx = Math.cos(rayAng), rdy = Math.sin(rayAng);
            let mx = Math.floor(p.x), my = Math.floor(p.y);
            const ddx = Math.abs(1 / (rdx || 1e-6)), ddy = Math.abs(1 / (rdy || 1e-6));
            let sx, sy, sdx, sdy;
            if (rdx < 0) { sx = -1; sdx = (p.x - mx) * ddx; } else { sx = 1; sdx = (mx + 1 - p.x) * ddx; }
            if (rdy < 0) { sy = -1; sdy = (p.y - my) * ddy; } else { sy = 1; sdy = (my + 1 - p.y) * ddy; }
            let hit = 0, side = 0, guard = 0;
            while (!hit && guard++ < 32) {
              if (sdx < sdy) { sdx += ddx; mx += sx; side = 0; } else { sdy += ddy; my += sy; side = 1; }
              if (map[my] && map[my][mx] > 0) hit = map[my][mx];
            }
            const rawDist = side === 0 ? sdx - ddx : sdy - ddy;
            const perp = Math.max(0.1, rawDist * Math.cos(rayAng - p.ang));
            const lineH = Math.min(H * 1.4, H / perp);
            const base = wallCols[hit] || [160, 160, 160];
            const shade = Math.max(0.22, (side ? 0.72 : 1) / (1 + perp * 0.16));
            ctx.fillStyle = `rgb(${Math.round(base[0]*shade)},${Math.round(base[1]*shade)},${Math.round(base[2]*shade)})`;
            ctx.fillRect(i * colW, (H - lineH) / 2, Math.ceil(colW), lineH);
          }

          // Mini-map top-left
          const ms = 10;
          ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 8, map[0].length * ms + 4, map.length * ms + 4);
          for (let r = 0; r < map.length; r++) {
            for (let c = 0; c < map[r].length; c++) {
              ctx.fillStyle = map[r][c] ? '#D5CEC0' : '#232830';
              ctx.fillRect(10 + c * ms, 10 + r * ms, ms - 1, ms - 1);
            }
          }
          ctx.fillStyle = '#E04D36';
          ctx.fillRect(10 + p.x * ms - 2, 10 + p.y * ms - 2, 5, 5);
          ctx.strokeStyle = '#F2C14E';
          ctx.beginPath();
          ctx.moveTo(10 + p.x * ms, 10 + p.y * ms);
          ctx.lineTo(10 + (p.x + Math.cos(p.ang) * 1.2) * ms, 10 + (p.y + Math.sin(p.ang) * 1.2) * ms);
          ctx.stroke();
        });
      }

      function runMode7() {
        const W = 240, H = 150;
        const cv = GCA.el('canvas', { className: 'pixel-canvas', width: W, height: H, style: 'width:100%;max-width:600px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const img = ctx.createImageData(W, H);
        const d = img.data;
        let camX = 0, camY = 0, ang = 0, speed = 2.4, camH = 38, steer = 0;
        addSlider('走行速度', 0, 6, 0.2, speed, (v) => speed = v);
        addSlider('カメラ高度', 16, 70, 2, camH, (v) => camH = v);

        cv.addEventListener('pointermove', (e) => {
          if (e.buttons) {
            const rc = cv.getBoundingClientRect();
            steer = ((e.clientX - rc.left) / rc.width - 0.5) * 2.2;
          }
        });
        cv.addEventListener('pointerup', () => { steer = 0; });

        startLoop((dt, t) => {
          ang += (steer !== 0 ? steer : Math.sin(t * 0.7) * 0.45) * dt;
          camX += Math.cos(ang) * speed * dt * 16;
          camY += Math.sin(ang) * speed * dt * 16;
          const horizon = 56;
          const cosA = Math.cos(ang), sinA = Math.sin(ang);

          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const idx = (y * W + x) * 4;
              if (y < horizon) {
                const k = y / horizon;
                d[idx] = Math.round(78 + k * 90);
                d[idx + 1] = Math.round(126 + k * 70);
                d[idx + 2] = Math.round(176 + k * 45);
                d[idx + 3] = 255;
              } else {
                const dy = (y - horizon) + 1;
                const dist = (camH * 42) / dy;
                const rx = (x - W / 2) / (W / 2);
                const wx = camX + (cosA * dist - sinA * rx * dist);
                const wy = camY + (sinA * dist + cosA * rx * dist);
                const fog = Math.min(1, dy / (H - horizon) * 1.45);
                const tx = ((Math.floor(wx / 16) % 2) + 2) % 2;
                const ty = ((Math.floor(wy / 16) % 2) + 2) % 2;
                const trackBand = Math.abs(Math.sin(wy * 0.035) * 40 - (wx % 120));
                let r, g, b;
                if (trackBand < 16) { // asphalt road
                  r = 72; g = 75; b = 82;
                  if (trackBand > 13) { r = (tx ^ ty) ? 208 : 235; g = (tx ^ ty) ? 56 : 232; b = (tx ^ ty) ? 48 : 225; }
                } else { // grass checkerboard
                  const chk = tx ^ ty;
                  r = chk ? 86 : 68; g = chk ? 138 : 114; b = chk ? 62 : 52;
                }
                d[idx] = Math.round(r * fog + 168 * (1 - fog));
                d[idx + 1] = Math.round(g * fog + 196 * (1 - fog));
                d[idx + 2] = Math.round(b * fog + 220 * (1 - fog));
                d[idx + 3] = 255;
              }
            }
          }
          ctx.putImageData(img, 0, 0);
        });
      }

      function runImageData() {
        const W = 180, H = 112;
        const cv = GCA.el('canvas', { className: 'pixel-canvas', width: W, height: H, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const img = ctx.createImageData(W, H);
        const d = img.data;
        let bands = 5, radius = 26;
        addSlider('ポスタライズ階調', 2, 12, 1, bands, (v) => bands = v);
        addSlider('メタボール半径', 14, 40, 2, radius, (v) => radius = v);

        const pal = [[26,28,44],[51,60,87],[59,93,201],[65,166,246],[239,125,87],[255,205,117],[244,244,244]];
        startLoop((dt, t) => {
          const blobs = [
            [W * 0.5 + Math.cos(t * 1.1) * 48, H * 0.5 + Math.sin(t * 1.4) * 28],
            [W * 0.5 + Math.sin(t * 0.9) * 52, H * 0.5 + Math.cos(t * 1.3) * 32],
            [W * 0.5 + Math.cos(t * 1.7 + 1) * 38, H * 0.5 + Math.sin(t * 0.8 + 2) * 24],
            [W * 0.5 - Math.cos(t * 1.2) * 44, H * 0.5 - Math.sin(t * 1.5) * 22]
          ];
          const r2 = radius * radius;
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              let sum = 0;
              for (let k = 0; k < 4; k++) {
                const dx = x - blobs[k][0], dy = y - blobs[k][1];
                sum += r2 / (dx * dx + dy * dy + 1);
              }
              const norm = Math.min(0.999, sum * 0.36);
              const q = Math.floor(norm * bands) / Math.max(1, bands - 1);
              const pi = Math.min(pal.length - 1, Math.floor(q * (pal.length - 1)));
              const idx = (y * W + x) * 4;
              d[idx] = pal[pi][0]; d[idx + 1] = pal[pi][1]; d[idx + 2] = pal[pi][2]; d[idx + 3] = 255;
            }
          }
          ctx.putImageData(img, 0, 0);
        });
      }

      function runLighting2D() {
        const cv = GCA.el('canvas', { width: 560, height: 340, style: 'width:100%;max-width:580px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const light = { x: 280, y: 170 };
        let radius = 230, auto = true;
        addSlider('光到達半径', 100, 340, 10, radius, (v) => radius = v);

        const boxes = [
          { x: 110, y: 80, w: 54, h: 54 },
          { x: 370, y: 75, w: 72, h: 40 },
          { x: 165, y: 215, w: 80, h: 36 },
          { x: 375, y: 205, w: 48, h: 68 }
        ];
        const sparks = Array.from({ length: 34 }, () => ({ x: 280, y: 170, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 45, life: Math.random() }));

        cv.addEventListener('pointermove', (e) => {
          const rc = cv.getBoundingClientRect();
          light.x = (e.clientX - rc.left) * (cv.width / rc.width);
          light.y = (e.clientY - rc.top) * (cv.height / rc.height);
          auto = false;
        });

        startLoop((dt, t) => {
          if (auto) {
            light.x = 280 + Math.cos(t * 0.9) * 110;
            light.y = 170 + Math.sin(t * 1.2) * 55;
          }
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#1B2028';
          ctx.fillRect(0, 0, cv.width, cv.height);
          // Floor grid
          ctx.strokeStyle = '#2A313D';
          for (let x = 0; x < cv.width; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); ctx.stroke(); }
          for (let y = 0; y < cv.height; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); }

          // Radial warm torch light
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createRadialGradient(light.x, light.y, 6, light.x, light.y, radius);
          grad.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
          grad.addColorStop(0.45, 'rgba(224, 126, 46, 0.45)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, cv.width, cv.height);

          // Cast hard shadows behind pillars
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = 'rgba(10, 12, 16, 0.92)';
          boxes.forEach((b) => {
            const pts = [[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];
            for (let i = 0; i < 4; i++) {
              const p1 = pts[i], p2 = pts[(i + 1) % 4];
              const d1x = p1[0] - light.x, d1y = p1[1] - light.y;
              const d2x = p2[0] - light.x, d2y = p2[1] - light.y;
              ctx.beginPath();
              ctx.moveTo(p1[0], p1[1]);
              ctx.lineTo(p2[0], p2[1]);
              ctx.lineTo(p2[0] + d2x * 12, p2[1] + d2y * 12);
              ctx.lineTo(p1[0] + d1x * 12, p1[1] + d1y * 12);
              ctx.closePath();
              ctx.fill();
            }
          });

          // Draw pillar tops
          boxes.forEach((b) => {
            ctx.fillStyle = '#535B69'; ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.strokeStyle = '#8992A3'; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
          });

          // Additive sparks
          ctx.globalCompositeOperation = 'lighter';
          sparks.forEach((s) => {
            s.life -= dt * 1.1;
            if (s.life <= 0) {
              s.x = light.x + (Math.random() - 0.5) * 10;
              s.y = light.y + (Math.random() - 0.5) * 10;
              s.vx = (Math.random() - 0.5) * 44;
              s.vy = -18 - Math.random() * 52;
              s.life = 0.6 + Math.random() * 0.5;
            }
            s.x += s.vx * dt; s.y += s.vy * dt;
            ctx.fillStyle = `rgba(255, 196, 92, ${s.life})`;
            ctx.fillRect(s.x, s.y, 3, 3);
          });
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#FFF5DC';
          ctx.beginPath(); ctx.arc(light.x, light.y, 6, 0, Math.PI * 2); ctx.fill();
        });
      }

      function runWebGL2SDF() {
        const cv = GCA.el('canvas', { width: 520, height: 320, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const gl = cv.getContext('webgl2');
        if (!gl) {
          host.innerHTML = '<div style="color:#fff;padding:24px">このブラウザでは WebGL 2 コンテキストを取得できませんでした。</div>';
          return;
        }
        const vs = `#version 300 es
          void main() {
            vec2 p[3] = vec2[](vec2(-1,-1), vec2(3,-1), vec2(-1,3));
            gl_Position = vec4(p[gl_VertexID], 0.0, 1.0);
          }`;
        const fs = `#version 300 es
          precision highp float;
          uniform vec2 u_res;
          uniform vec2 u_mouse;
          uniform float u_time;
          uniform float u_smooth;
          out vec4 fragColor;
          float sdBox(vec2 p, vec2 b) { vec2 d = abs(p)-b; return length(max(d,0.0)) + min(max(d.x,d.y),0.0); }
          float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b,a,h) - k*h*(1.0-h); }
          void main() {
            vec2 uv = (gl_FragCoord.xy - 0.5*u_res) / u_res.y;
            float a = u_time * 0.7;
            mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
            float d1 = sdBox(rot * (uv + vec2(0.24, 0.0)), vec2(0.16, 0.16)) - 0.03;
            float d2 = length(uv - u_mouse) - 0.17;
            float d = smin(d1, d2, u_smooth);
            vec3 col = (d > 0.0) ? vec3(0.14, 0.24, 0.34) : vec3(0.84, 0.34, 0.20);
            col *= 1.0 - exp(-9.0 * abs(d));
            col *= 0.86 + 0.14 * cos(110.0 * d - u_time * 3.0);
            col = mix(col, vec3(0.98, 0.95, 0.88), 1.0 - smoothstep(0.0, 0.008, abs(d)));
            fragColor = vec4(col, 1.0);
          }`;
        const prog = createGLProgram(gl, vs, fs);
        const uRes = gl.getUniformLocation(prog, 'u_res');
        const uMouse = gl.getUniformLocation(prog, 'u_mouse');
        const uTime = gl.getUniformLocation(prog, 'u_time');
        const uSmooth = gl.getUniformLocation(prog, 'u_smooth');
        let mx = 0.24, my = 0.0, smooth = 0.18, manual = false;
        addSlider('SDF融合度(smin)', 0.01, 0.35, 0.01, smooth, (v) => smooth = v);
        cv.addEventListener('pointermove', (e) => {
          const rc = cv.getBoundingClientRect();
          mx = ((e.clientX - rc.left) / rc.width - 0.5) * (cv.width / cv.height);
          my = -((e.clientY - rc.top) / rc.height - 0.5);
          manual = true;
        });

        activeCleanup = () => { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); };
        startLoop((dt, t) => {
          if (!manual) { mx = 0.22 + Math.cos(t * 1.1) * 0.22; my = Math.sin(t * 1.4) * 0.14; }
          gl.viewport(0, 0, cv.width, cv.height);
          gl.useProgram(prog);
          gl.uniform2f(uRes, cv.width, cv.height);
          gl.uniform2f(uMouse, mx, my);
          gl.uniform1f(uTime, t);
          gl.uniform1f(uSmooth, smooth);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        });
      }

      function runWebGL2LowPoly() {
        const cv = GCA.el('canvas', { width: 520, height: 340, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const gl = cv.getContext('webgl2');
        if (!gl) { host.innerHTML = '<div style="color:#fff;padding:24px">WebGL 2 未対応</div>'; return; }
        const vs = `#version 300 es
          layout(location=0) in vec3 aPos;
          layout(location=1) in vec3 aNor;
          layout(location=2) in vec3 aCol;
          uniform mat4 uMVP;
          uniform mat4 uModel;
          out vec3 vNor;
          out vec3 vCol;
          void main() {
            vNor = mat3(uModel) * aNor;
            vCol = aCol;
            gl_Position = uMVP * vec4(aPos, 1.0);
          }`;
        const fs = `#version 300 es
          precision highp float;
          in vec3 vNor;
          in vec3 vCol;
          out vec4 fragColor;
          void main() {
            vec3 L = normalize(vec3(0.6, 0.9, 0.7));
            float diff = max(dot(normalize(vNor), L), 0.0);
            vec3 col = vCol * (0.34 + 0.74 * diff);
            fragColor = vec4(col, 1.0);
          }`;
        const prog = createGLProgram(gl, vs, fs);
        const mesh = buildLowPolyMesh();
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);
        const uMVP = gl.getUniformLocation(prog, 'uMVP');
        const uModel = gl.getUniformLocation(prog, 'uModel');

        let rotY = 0.5, rotX = 0.32, spin = 0.7, drag = null;
        addSlider('自動回転速度', 0, 2.5, 0.1, spin, (v) => spin = v);
        cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
        const onMove = (e) => {
          if (!drag) return;
          rotY += (e.clientX - drag.x) * 0.01;
          rotX = Math.max(-1.1, Math.min(1.1, rotX + (e.clientY - drag.y) * 0.01));
          drag = { x: e.clientX, y: e.clientY };
        };
        const onUp = () => { drag = null; };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        activeCleanup = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
        };

        startLoop((dt) => {
          if (!drag) rotY += dt * spin;
          gl.viewport(0, 0, cv.width, cv.height);
          gl.enable(gl.DEPTH_TEST);
          gl.clearColor(0.11, 0.13, 0.16, 1.0);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          const proj = mat4Perspective(48 * Math.PI / 180, cv.width / cv.height, 0.1, 30);
          const view = mat4Translate(0, -0.1, -3.5);
          const model = mat4Mul(mat4RotX(rotX), mat4RotY(rotY));
          const mvp = mat4Mul(mat4Mul(proj, view), model);
          gl.useProgram(prog);
          gl.uniformMatrix4fv(uMVP, false, mvp);
          gl.uniformMatrix4fv(uModel, false, model);
          gl.bindVertexArray(vao);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 9);
        });
      }

      function runWebGL2Raymarch() {
        const cv = GCA.el('canvas', { width: 440, height: 280, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const gl = cv.getContext('webgl2');
        if (!gl) { host.innerHTML = '<div style="color:#fff;padding:24px">WebGL 2 未対応</div>'; return; }
        const vs = `#version 300 es
          void main() {
            vec2 p[3] = vec2[](vec2(-1,-1), vec2(3,-1), vec2(-1,3));
            gl_Position = vec4(p[gl_VertexID], 0.0, 1.0);
          }`;
        const fs = `#version 300 es
          precision highp float;
          uniform vec2 u_res;
          uniform float u_time;
          uniform float u_yaw;
          out vec4 fragColor;
          float sdTorus(vec3 p, vec2 t) { vec2 q = vec2(length(p.xz)-t.x, p.y); return length(q)-t.y; }
          float map(vec3 p) {
            float floorD = p.y + 0.9;
            float a = u_time * 0.8;
            vec3 q = p - vec3(0.0, 0.05, 0.0);
            q.xy = mat2(cos(a),-sin(a),sin(a),cos(a)) * q.xy;
            float tor = sdTorus(q, vec2(0.58, 0.2));
            float sph = length(p - vec3(sin(u_time)*0.55, 0.05, cos(u_time)*0.55)) - 0.26;
            return min(floorD, min(tor, sph));
          }
          vec3 calcNormal(vec3 p) {
            vec2 e = vec2(0.002, 0.0);
            return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx)));
          }
          void main() {
            vec2 uv = (gl_FragCoord.xy - 0.5*u_res) / u_res.y;
            float ang = u_yaw;
            vec3 ro = vec3(sin(ang)*2.7, 0.75, cos(ang)*2.7);
            vec3 fw = normalize(-ro);
            vec3 rt = normalize(cross(fw, vec3(0,1,0)));
            vec3 up = cross(rt, fw);
            vec3 rd = normalize(fw + uv.x*rt + uv.y*up);
            float t = 0.0;
            for (int i = 0; i < 64; i++) {
              float d = map(ro + rd*t);
              if (d < 0.002 || t > 18.0) break;
              t += d;
            }
            vec3 col = vec3(0.12, 0.15, 0.19);
            if (t < 18.0) {
              vec3 pos = ro + rd*t;
              vec3 n = calcNormal(pos);
              vec3 ld = normalize(vec3(0.6, 0.9, 0.4));
              float diff = max(dot(n, ld), 0.0);
              vec3 base = pos.y < -0.88 ? vec3(0.32 + 0.12*mod(floor(pos.x*2.0)+floor(pos.z*2.0),2.0)) : vec3(0.84, 0.54, 0.24);
              col = base * (0.28 + 0.78 * diff);
              col = mix(col, vec3(0.12, 0.15, 0.19), clamp(t/16.0, 0.0, 1.0));
            }
            fragColor = vec4(col, 1.0);
          }`;
        const prog = createGLProgram(gl, vs, fs);
        const uRes = gl.getUniformLocation(prog, 'u_res');
        const uTime = gl.getUniformLocation(prog, 'u_time');
        const uYaw = gl.getUniformLocation(prog, 'u_yaw');
        let yaw = 0.5, drag = null;
        cv.addEventListener('pointerdown', (e) => { drag = e.clientX; });
        const onMove = (e) => { if (drag !== null) { yaw += (e.clientX - drag) * 0.01; drag = e.clientX; } };
        const onUp = () => { drag = null; };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        activeCleanup = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
        };

        startLoop((dt, t) => {
          if (drag === null) yaw += dt * 0.3;
          gl.viewport(0, 0, cv.width, cv.height);
          gl.useProgram(prog);
          gl.uniform2f(uRes, cv.width, cv.height);
          gl.uniform1f(uTime, t);
          gl.uniform1f(uYaw, yaw);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        });
      }

      function runWebGPU() {
        const cv = GCA.el('canvas', { width: 480, height: 300, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const statusBadge = GCA.el('span', { className: 'pill pill-warn', text: 'WebGPU 初期化チェック中...' });
        paramsEl.appendChild(statusBadge);
        let disposed = false;

        const runFallback = (reason) => {
          if (disposed) return;
          statusBadge.textContent = 'WebGPUフォールバック動作 (' + reason + ')';
          const ctx = cv.getContext('2d');
          startLoop((dt, t) => {
            ctx.fillStyle = '#161B22'; ctx.fillRect(0, 0, cv.width, cv.height);
            for (let y = 0; y < cv.height; y += 8) {
              for (let x = 0; x < cv.width; x += 8) {
                const v = Math.sin(x * 0.03 + t * 2) * Math.cos(y * 0.03 - t * 1.4);
                const c = v > 0.15 ? '#DF8B3B' : v > -0.2 ? '#345B7A' : '#1B2735';
                ctx.fillStyle = c;
                ctx.fillRect(x, y, 7, 7);
              }
            }
            ctx.fillStyle = 'rgba(20,23,29,0.82)'; ctx.fillRect(14, 14, 285, 48);
            ctx.fillStyle = '#FFF1E8'; ctx.font = 'bold 12px monospace';
            ctx.fillText('WGSL SHADER PREVIEW (2D FALLBACK)', 24, 34);
            ctx.fillStyle = '#F2C14E'; ctx.fillText('file:// 等でWebGPU非活性時の安全表示', 24, 52);
          });
        };

        activeCleanup = () => { disposed = true; };

        if (!navigator.gpu) {
          runFallback('navigator.gpu 未対応');
          return;
        }
        navigator.gpu.requestAdapter().then((adapter) => {
          if (!adapter || disposed) { runFallback('Adapter取得不可'); return; }
          return adapter.requestDevice().then((device) => {
            if (disposed) return;
            const ctx = cv.getContext('webgpu');
            if (!ctx) { runFallback('webgpu context不可'); return; }
            const format = navigator.gpu.getPreferredCanvasFormat();
            ctx.configure({ device, format, alphaMode: 'opaque' });
            const wgsl = `
              struct U { t: f32, pad: f32 };
              @group(0) @binding(0) var<uniform> u: U;
              @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
                var p = array<vec2f,3>(vec2f(-1,-1), vec2f(3,-1), vec2f(-1,3));
                return vec4f(p[i], 0.0, 1.0);
              }
              @fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
                let uv = pos.xy / vec2f(480.0, 300.0);
                let wave = sin(uv.x * 16.0 + u.t * 2.5) * cos(uv.y * 12.0 - u.t * 1.8);
                let c = select(vec3f(0.14, 0.25, 0.36), vec3f(0.86, 0.52, 0.22), wave > 0.1);
                return vec4f(c, 1.0);
              }`;
            const mod = device.createShaderModule({ code: wgsl });
            const pipe = device.createRenderPipeline({
              layout: 'auto',
              vertex: { module: mod, entryPoint: 'vs' },
              fragment: { module: mod, entryPoint: 'fs', targets: [{ format }] }
            });
            const uBuf = device.createBuffer({ size: 8, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
            const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uBuf } }] });
            statusBadge.className = 'pill pill-ok';
            statusBadge.textContent = 'WebGPU 実機WGSLパイプライン稼働中';
            startLoop((dt, t) => {
              device.queue.writeBuffer(uBuf, 0, new Float32Array([t, 0]));
              const enc = device.createCommandEncoder();
              const pass = enc.beginRenderPass({
                colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.1, g: 0.1, b: 0.1, a: 1 } }]
              });
              pass.setPipeline(pipe);
              pass.setBindGroup(0, bg);
              pass.draw(3);
              pass.end();
              device.queue.submit([enc.finish()]);
            });
          });
        }).catch(() => runFallback('初期化例外'));
      }

      function runSVGVector() {
        let scale = 8, freq = 0.025;
        host.innerHTML = `
          <svg id="rnd-svg-demo" viewBox="0 0 420 260" style="width:100%;max-width:520px;height:auto;background:#203647">
            <g filter="url(#fx-water)">
              <rect x="0" y="0" width="420" height="260" fill="#234863"/>
              <circle cx="110" cy="88" r="44" fill="#E89D3C" stroke="#FFF1E8" stroke-width="3"/>
              <polygon points="180,220 260,65 340,220" fill="#467C5B" stroke="#FFF1E8" stroke-width="3"/>
              <rect x="52" y="160" width="316" height="58" fill="#182C3D" stroke="#A7D2E8" stroke-width="2"/>
              <text x="210" y="196" text-anchor="middle" fill="#FFF1E8" font-family="monospace" font-weight="800" font-size="20">SVG FILTER: WATER WAVE</text>
            </g>
          </svg>
        `;
        const turb = document.getElementById('fx-water-turb');
        const disp = document.getElementById('fx-water-disp');
        addSlider('歪み強度(scale)', 0, 24, 1, scale, (v) => { scale = v; if (disp) disp.setAttribute('scale', String(v)); });
        addSlider('ノイズ周波数', 0.005, 0.08, 0.005, freq, (v) => { freq = v; });

        startLoop((dt, t) => {
          if (turb) {
            const fy = (freq + Math.sin(t * 2.2) * 0.006).toFixed(4);
            turb.setAttribute('baseFrequency', `${freq.toFixed(4)} ${fy}`);
          }
        });
      }

      function runCSS3D() {
        let rx = -22, ry = 32, spin = 28, drag = null;
        host.innerHTML = `
          <div class="css3d-scene">
            <div class="css3d-cube" id="rnd-cube">
              <div class="css3d-face" style="background:#C83E2B;transform:translateZ(68px)"><span>FRONT</span><small>1</small></div>
              <div class="css3d-face" style="background:#1F5582;transform:rotateY(180deg) translateZ(68px)"><span>BACK</span><small>6</small></div>
              <div class="css3d-face" style="background:#2E6B47;transform:rotateY(90deg) translateZ(68px)"><span>RIGHT</span><small>3</small></div>
              <div class="css3d-face" style="background:#9C6715;transform:rotateY(-90deg) translateZ(68px)"><span>LEFT</span><small>4</small></div>
              <div class="css3d-face" style="background:#4B4453;transform:rotateX(90deg) translateZ(68px)"><span>TOP</span><small>2</small></div>
              <div class="css3d-face" style="background:#2F3640;transform:rotateX(-90deg) translateZ(68px)"><span>BOTTOM</span><small>5</small></div>
            </div>
          </div>
        `;
        const cube = host.querySelector('#rnd-cube');
        addSlider('自動回転', 0, 90, 2, spin, (v) => spin = v);

        host.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
        const onMove = (e) => {
          if (!drag) return;
          ry += (e.clientX - drag.x) * 0.7;
          rx -= (e.clientY - drag.y) * 0.7;
          drag = { x: e.clientX, y: e.clientY };
        };
        const onUp = () => { drag = null; };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        activeCleanup = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };

        startLoop((dt) => {
          if (!drag) ry += spin * dt;
          cube.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
        });
      }

      function runASCII() {
        const pre = GCA.el('pre', { className: 'ascii-pre' });
        host.appendChild(pre);
        let mode = 'ascii'; // ascii | braille
        const bA = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-primary', text: 'ASCII輝度モード' });
        const bB = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '点字(Braille 2x4高密度)モード' });
        bA.addEventListener('click', () => { mode = 'ascii'; bA.classList.add('btn-primary'); bB.classList.remove('btn-primary'); });
        bB.addEventListener('click', () => { mode = 'braille'; bB.classList.add('btn-primary'); bA.classList.remove('btn-primary'); });
        paramsEl.append(bA, bB);

        const RAMP = ' .:-=+*#%@';
        const W = 56, H = 26;
        startLoop((dt, t) => {
          const A = t * 1.1, B = t * 0.7;
          const cosA = Math.cos(A), sinA = Math.sin(A), cosB = Math.cos(B), sinB = Math.sin(B);
          if (mode === 'ascii') {
            const zbuf = new Float32Array(W * H);
            const out = new Array(W * H).fill(' ');
            for (let th = 0; th < 6.28; th += 0.14) {
              const ct = Math.cos(th), st = Math.sin(th);
              for (let ph = 0; ph < 6.28; ph += 0.06) {
                const cp = Math.cos(ph), sp = Math.sin(ph);
                const cx = 2 + ct, cy = st;
                const x = cx * (cosB * cp + sinA * sinB * sp) - cy * cosA * sinB;
                const y = cx * (sinB * cp - sinA * cosB * sp) + cy * cosA * cosB;
                const z = 5 + cosA * cx * sp + cy * sinA;
                const ooz = 1 / z;
                const xp = Math.floor(W / 2 + 28 * ooz * x);
                const yp = Math.floor(H / 2 - 14 * ooz * y);
                const L = cp * ct * sinB - cosA * ct * sp - sinA * st + cosB * (cosA * st - ct * sinA * sp);
                if (xp >= 0 && xp < W && yp >= 0 && yp < H && ooz > zbuf[yp * W + xp]) {
                  zbuf[yp * W + xp] = ooz;
                  const li = Math.max(0, Math.min(RAMP.length - 1, Math.floor((L + 1) * 4.5)));
                  out[yp * W + xp] = RAMP[li];
                }
              }
            }
            let txt = '';
            for (let r = 0; r < H; r++) txt += out.slice(r * W, (r + 1) * W).join('') + '\n';
            pre.textContent = txt;
          } else {
            // Braille 2x4 subpixel canvas
            const bw = W * 2, bh = H * 4;
            const grid = new Uint8Array(bw * bh);
            for (let th = 0; th < 6.28; th += 0.08) {
              const ct = Math.cos(th), st = Math.sin(th);
              for (let ph = 0; ph < 6.28; ph += 0.04) {
                const cp = Math.cos(ph), sp = Math.sin(ph);
                const cx = 2 + ct, cy = st;
                const x = cx * (cosB * cp + sinA * sinB * sp) - cy * cosA * sinB;
                const y = cx * (sinB * cp - sinA * cosB * sp) + cy * cosA * cosB;
                const z = 5 + cosA * cx * sp + cy * sinA;
                const ooz = 1 / z;
                const xp = Math.floor(bw / 2 + 56 * ooz * x);
                const yp = Math.floor(bh / 2 - 52 * ooz * y);
                if (xp >= 0 && xp < bw && yp >= 0 && yp < bh) grid[yp * bw + xp] = 1;
              }
            }
            const bitMap = [[0,0,1],[0,1,2],[0,2,4],[1,0,8],[1,1,16],[1,2,32],[0,3,64],[1,3,128]];
            let txt = '';
            for (let cy = 0; cy < H; cy++) {
              for (let cx = 0; cx < W; cx++) {
                let code = 0x2800;
                for (let k = 0; k < 8; k++) {
                  const [dx, dy, bit] = bitMap[k];
                  if (grid[(cy * 4 + dy) * bw + (cx * 2 + dx)]) code |= bit;
                }
                txt += String.fromCharCode(code);
              }
              txt += '\n';
            }
            pre.textContent = txt;
          }
        });
      }

      function runShadowcasting() {
        const cv = GCA.el('canvas', { width: 520, height: 320, style: 'width:100%;max-width:560px;height:auto;cursor:pointer' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const cols = 26, rows = 16, T = 20;
        const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
          if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) return 1;
          if ((c === 8 && r > 2 && r < 12 && r !== 7) || (c === 17 && r > 4 && r < 14 && r !== 9)) return 1;
          if ((r === 6 && c > 8 && c < 14) || (r === 11 && c > 12 && c < 17)) return 1;
          return 0;
        }));
        const explored = Array.from({ length: rows }, () => Array(cols).fill(false));
        const p = { x: 4, y: 8 };
        let radius = 8;
        addSlider('視界半径', 4, 13, 1, radius, (v) => radius = v);
        const bRst = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '霧をリセット' });
        bRst.addEventListener('click', () => { for (let r = 0; r < rows; r++) explored[r].fill(false); });
        paramsEl.appendChild(bRst);

        const moveToEvt = (e) => {
          const rc = cv.getBoundingClientRect();
          const gx = Math.floor(((e.clientX - rc.left) * (cv.width / rc.width)) / T);
          const gy = Math.floor(((e.clientY - rc.top) * (cv.height / rc.height)) / T);
          if (grid[gy] && grid[gy][gx] === 0) { p.x = gx; p.y = gy; }
        };
        cv.addEventListener('pointerdown', moveToEvt);
        cv.addEventListener('pointermove', (e) => { if (e.buttons) moveToEvt(e); });

        startLoop(() => {
          const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
          vis[p.y][p.x] = true; explored[p.y][p.x] = true;
          for (let a = 0; a < 240; a++) {
            const ang = (a / 240) * Math.PI * 2;
            const dx = Math.cos(ang), dy = Math.sin(ang);
            for (let s = 0.25; s <= radius; s += 0.3) {
              const gx = Math.floor(p.x + 0.5 + dx * s);
              const gy = Math.floor(p.y + 0.5 + dy * s);
              if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) break;
              vis[gy][gx] = true; explored[gy][gx] = true;
              if (grid[gy][gx] === 1) break;
            }
          }
          ctx.fillStyle = '#0D1014'; ctx.fillRect(0, 0, cv.width, cv.height);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              if (!explored[r][c]) continue;
              const isWall = grid[r][c] === 1;
              if (vis[r][c]) {
                const dist = Math.hypot(c - p.x, r - p.y);
                const k = Math.max(0.35, 1 - dist / (radius + 1));
                ctx.fillStyle = isWall ? `rgb(${Math.round(138*k)},${Math.round(126*k)},${Math.round(108*k)})` : `rgb(${Math.round(86*k)},${Math.round(108*k)},${Math.round(88*k)})`;
              } else {
                ctx.fillStyle = isWall ? '#2B2F36' : '#1A2026';
              }
              ctx.fillRect(c * T, r * T, T - 1, T - 1);
            }
          }
          ctx.fillStyle = '#F2C14E';
          ctx.beginPath(); ctx.arc(p.x * T + T / 2, p.y * T + T / 2, 6, 0, Math.PI * 2); ctx.fill();
        });
      }

      function runOutRunRoad() {
        const cv = GCA.el('canvas', { width: 540, height: 320, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        let pos = 0, playerX = 0, speed = 260, curveAmp = 1.6;
        addSlider('走行速度', 60, 520, 20, speed, (v) => speed = v);
        addSlider('カーブ強度', 0, 3, 0.2, curveAmp, (v) => curveAmp = v);
        cv.addEventListener('pointermove', (e) => {
          if (e.buttons) {
            const rc = cv.getBoundingClientRect();
            playerX = (((e.clientX - rc.left) / rc.width) - 0.5) * 2.2;
          }
        });

        startLoop((dt, t) => {
          pos += speed * dt;
          const W = cv.width, H = cv.height, horizon = 128;
          // Sky + distant mountains
          ctx.fillStyle = '#6D9CC2'; ctx.fillRect(0, 0, W, horizon);
          ctx.fillStyle = '#4A6E59';
          for (let i = 0; i < 6; i++) {
            const mx = ((i * 120 - (pos * 0.04) % 120) + 120) % (W + 120) - 60;
            ctx.beginPath(); ctx.moveTo(mx - 70, horizon); ctx.lineTo(mx, horizon - 44); ctx.lineTo(mx + 70, horizon); ctx.fill();
          }
          ctx.fillStyle = '#4E7A44'; ctx.fillRect(0, horizon, W, H - horizon);

          const N = 46, segLen = 28;
          const baseIdx = Math.floor(pos / segLen);
          const frac = (pos % segLen) / segLen;
          let curveX = 0, dCurve = 0;
          const pts = [];
          for (let n = 0; n < N; n++) {
            const idx = baseIdx + n;
            const segCurve = Math.sin(idx * 0.09) * curveAmp;
            const hill = Math.sin(idx * 0.14) * 24;
            dCurve += segCurve * 0.06;
            curveX += dCurve;
            const z = (n + 1 - frac) * 1.0;
            const sc = 1 / (z * 0.14 + 0.22);
            const sx = W / 2 + (curveX - playerX * 14) * sc * 9;
            const sy = horizon + (18 + hill * 0.22) * sc * 2.6;
            const rw = 52 * sc;
            pts.push({ sx, sy, rw, idx });
          }
          for (let n = N - 1; n > 0; n--) {
            const p1 = pts[n], p2 = pts[n - 1];
            if (p2.sy <= p1.sy) continue;
            const alt = Math.floor(p1.idx / 2) % 2 === 0;
            // Grass band
            ctx.fillStyle = alt ? '#568549' : '#4A753F';
            ctx.fillRect(0, p1.sy, W, p2.sy - p1.sy + 1);
            // Rumble shoulder
            const drawTrap = (x1, w1, x2, w2, col) => {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(x1 - w1, p1.sy); ctx.lineTo(x1 + w1, p1.sy);
              ctx.lineTo(x2 + w2, p2.sy); ctx.lineTo(x2 - w2, p2.sy);
              ctx.closePath(); ctx.fill();
            };
            drawTrap(p1.sx, p1.rw * 1.18, p2.sx, p2.rw * 1.18, alt ? '#C83E2B' : '#F4F1E8');
            drawTrap(p1.sx, p1.rw, p2.sx, p2.rw, alt ? '#4D525B' : '#434851');
            if (alt) drawTrap(p1.sx, p1.rw * 0.06, p2.sx, p2.rw * 0.06, '#F4F1E8');
          }
          // Player car silhouette at bottom center
          const cx = W / 2, cy = H - 38;
          ctx.fillStyle = '#C83E2B'; ctx.fillRect(cx - 28, cy, 56, 22);
          ctx.fillStyle = '#232830'; ctx.fillRect(cx - 20, cy - 10, 40, 11);
          ctx.fillStyle = '#F2C14E'; ctx.fillRect(cx - 24, cy + 8, 9, 6); ctx.fillRect(cx + 15, cy + 8, 9, 6);
        });
      }

      function runHexAStar() {
        const cv = GCA.el('canvas', { width: 540, height: 340, style: 'width:100%;max-width:560px;height:auto;cursor:pointer' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const R = 4, size = 26, ox = 270, oy = 170;
        const SQRT3 = Math.sqrt(3);
        const dirs = [[1,0,-1],[1,-1,0],[0,-1,1],[-1,0,1],[-1,1,0],[0,1,-1]];
        const key = (q, r) => q + ',' + r;
        const walls = new Set(['0,0','0,-1','0,1','1,-1','-1,1']);
        const start = { q: -3, r: 1, s: 2 }, goal = { q: 3, r: -1, s: -2 };

        const hexToPix = (q, r) => ({ x: ox + size * (SQRT3 * q + (SQRT3 / 2) * r), y: oy + size * (1.5 * r) });
        const pixToHex = (px, py) => {
          const x = (px - ox) / size, y = (py - oy) / size;
          const fq = (SQRT3 / 3) * x - (1 / 3) * y, fr = (2 / 3) * y, fs = -fq - fr;
          let q = Math.round(fq), r = Math.round(fr), s = Math.round(fs);
          const dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s - fs);
          if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s; else s = -q - r;
          return { q, r, s };
        };
        const inRange = (q, r, s) => Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) <= R;

        function computeAStar() {
          const open = [start];
          const came = new Map();
          const gScore = new Map([[key(start.q, start.r), 0]]);
          const fScore = new Map([[key(start.q, start.r), Math.max(Math.abs(start.q-goal.q), Math.abs(start.r-goal.r), Math.abs(start.s-goal.s))]]);
          while (open.length) {
            open.sort((a, b) => (fScore.get(key(a.q, a.r)) ?? 1e9) - (fScore.get(key(b.q, b.r)) ?? 1e9));
            const cur = open.shift();
            if (cur.q === goal.q && cur.r === goal.r) {
              const path = [];
              let ck = key(cur.q, cur.r);
              while (ck) {
                const [pq, pr] = ck.split(',').map(Number);
                path.push({ q: pq, r: pr });
                ck = came.get(ck);
              }
              return path.reverse();
            }
            const curK = key(cur.q, cur.r);
            const curG = gScore.get(curK);
            for (let i = 0; i < 6; i++) {
              const nq = cur.q + dirs[i][0], nr = cur.r + dirs[i][1], ns = cur.s + dirs[i][2];
              const nk = key(nq, nr);
              if (!inRange(nq, nr, ns) || walls.has(nk)) continue;
              const tent = curG + 1;
              if (tent < (gScore.get(nk) ?? 1e9)) {
                came.set(nk, curK);
                gScore.set(nk, tent);
                const h = Math.max(Math.abs(nq-goal.q), Math.abs(nr-goal.r), Math.abs(ns-goal.s));
                fScore.set(nk, tent + h);
                if (!open.some((o) => o.q === nq && o.r === nr)) open.push({ q: nq, r: nr, s: ns });
              }
            }
          }
          return [];
        }

        let path = computeAStar();
        const bClr = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '壁を全撤去' });
        bClr.addEventListener('click', () => { walls.clear(); path = computeAStar(); });
        paramsEl.appendChild(bClr);

        cv.addEventListener('pointerdown', (e) => {
          const rc = cv.getBoundingClientRect();
          const h = pixToHex((e.clientX - rc.left) * (cv.width / rc.width), (e.clientY - rc.top) * (cv.height / rc.height));
          if (!inRange(h.q, h.r, h.s)) return;
          if ((h.q === start.q && h.r === start.r) || (h.q === goal.q && h.r === goal.r)) return;
          const k = key(h.q, h.r);
          if (walls.has(k)) walls.delete(k); else walls.add(k);
          path = computeAStar();
        });

        startLoop(() => {
          ctx.fillStyle = '#19212A'; ctx.fillRect(0, 0, cv.width, cv.height);
          const pathSet = new Set(path.map((p) => key(p.q, p.r)));
          for (let q = -R; q <= R; q++) {
            for (let r = -R; r <= R; r++) {
              const s = -q - r;
              if (!inRange(q, r, s)) continue;
              const { x, y } = hexToPix(q, r);
              const k = key(q, r);
              ctx.beginPath();
              for (let i = 0; i < 6; i++) {
                const ang = (60 * i - 30) * Math.PI / 180;
                const vx = x + (size - 1.5) * Math.cos(ang), vy = y + (size - 1.5) * Math.sin(ang);
                if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
              }
              ctx.closePath();
              if (q === start.q && r === start.r) ctx.fillStyle = '#2B78C5';
              else if (q === goal.q && r === goal.r) ctx.fillStyle = '#C83E2B';
              else if (walls.has(k)) ctx.fillStyle = '#535B66';
              else if (pathSet.has(k)) ctx.fillStyle = '#E0A134';
              else ctx.fillStyle = '#2A3945';
              ctx.fill();
              ctx.strokeStyle = '#10151B'; ctx.lineWidth = 1.5; ctx.stroke();
            }
          }
          // Path polyline
          if (path.length > 1) {
            ctx.strokeStyle = '#FFF5DC'; ctx.lineWidth = 3;
            ctx.beginPath();
            path.forEach((p, i) => {
              const pt = hexToPix(p.q, p.r);
              if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
            });
            ctx.stroke();
          }
          ctx.fillStyle = '#FFF1E8'; ctx.font = 'bold 12px monospace';
          ctx.fillText(`A* PATH STEPS: ${path.length ? path.length - 1 : 'NO ROUTE'} (青=開始 / 赤=目標 / タップで壁切替)`, 14, 24);
        });
      }

      function runVerletIK() {
        const cv = GCA.el('canvas', { width: 540, height: 320, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        const pts = Array.from({ length: 14 }, (_, i) => ({ x: 150, y: 60 + i * 14, ox: 150, oy: 60 + i * 14, pin: i === 0 }));
        const target = { x: 420, y: 170 };
        let gravity = 520, manual = false;
        addSlider('ロープ重力', 100, 900, 40, gravity, (v) => gravity = v);

        cv.addEventListener('pointermove', (e) => {
          const rc = cv.getBoundingClientRect();
          const mx = (e.clientX - rc.left) * (cv.width / rc.width);
          const my = (e.clientY - rc.top) * (cv.height / rc.height);
          target.x = mx; target.y = my;
          if (e.buttons) { pts[0].x = Math.min(260, Math.max(40, mx)); pts[0].y = Math.min(200, Math.max(30, my)); }
          manual = true;
        });

        startLoop((dt, t) => {
          if (!manual) {
            pts[0].x = 140 + Math.sin(t * 2.1) * 48;
            target.x = 395 + Math.cos(t * 1.8) * 65;
            target.y = 175 + Math.sin(t * 2.4) * 55;
          }
          // Verlet integration
          for (let i = 1; i < pts.length; i++) {
            const p = pts[i];
            const vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985;
            p.ox = p.x; p.oy = p.y;
            p.x += vx; p.y += vy + gravity * dt * dt;
          }
          for (let iter = 0; iter < 6; iter++) {
            for (let i = 0; i < pts.length - 1; i++) {
              const a = pts[i], b = pts[i + 1];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d = Math.hypot(dx, dy) || 1;
              const diff = (15 - d) / d;
              if (!a.pin) { a.x -= dx * diff * 0.5; a.y -= dy * diff * 0.5; }
              b.x += dx * diff * (a.pin ? 1 : 0.5); b.y += dy * diff * (a.pin ? 1 : 0.5);
            }
          }

          ctx.fillStyle = '#181E26'; ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.strokeStyle = '#2B3440'; ctx.beginPath(); ctx.moveTo(270, 0); ctx.lineTo(270, cv.height); ctx.stroke();

          // Draw Verlet rope left
          ctx.strokeStyle = '#E69F3E'; ctx.lineWidth = 4;
          ctx.beginPath();
          pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
          ctx.stroke();
          pts.forEach((p, i) => {
            ctx.fillStyle = i === 0 ? '#C83E2B' : '#FFF1E8';
            ctx.beginPath(); ctx.arc(p.x, p.y, i === 0 ? 6 : 3.2, 0, Math.PI * 2); ctx.fill();
          });

          // Draw 2-Bone Analytical IK right
          const rx = 340, ry = 165, l1 = 82, l2 = 76;
          const tx = Math.max(290, target.x), ty = target.y;
          let dx = tx - rx, dy = ty - ry;
          let dist = Math.hypot(dx, dy);
          dist = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - 0.5, dist));
          const baseAng = Math.atan2(dy, dx);
          const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
          const jointAng = baseAng - Math.acos(Math.max(-1, Math.min(1, cosA)));
          const jx = rx + Math.cos(jointAng) * l1, jy = ry + Math.sin(jointAng) * l1;
          const ex = rx + Math.cos(baseAng) * dist, ey = ry + Math.sin(baseAng) * dist;

          ctx.strokeStyle = '#62B87A'; ctx.lineWidth = 8; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(jx, jy); ctx.lineTo(ex, ey); ctx.stroke();
          [[rx,ry,'#FFF1E8'],[jx,jy,'#F2C14E'],[ex,ey,'#C83E2B']].forEach(([x,y,c]) => {
            ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
          });
          ctx.fillStyle = '#D5CEC0'; ctx.font = 'bold 12px monospace';
          ctx.fillText('VERLET ROPE (左)', 16, 24);
          ctx.fillText('2-BONE ANALYTICAL IK (右)', 286, 24);
        });
      }

      function runMarchingSquares() {
        const cv = GCA.el('canvas', { width: 520, height: 320, style: 'width:100%;max-width:560px;height:auto' });
        host.appendChild(cv);
        const ctx = cv.getContext('2d');
        let cell = 16, iso = 0.0;
        addSlider('格子サイズ', 10, 26, 2, cell, (v) => cell = v);
        addSlider('しきい値(iso)', -0.6, 0.6, 0.05, iso, (v) => iso = v);

        const CASES = [
          [], [[3,2]], [[2,1]], [[3,1]], [[0,1]], [[0,3],[1,2]], [[0,2]], [[0,3]],
          [[0,3]], [[0,2]], [[0,1],[2,3]], [[0,1]], [[3,1]], [[2,1]], [[3,2]], []
        ];

        startLoop((dt, t) => {
          const cols = Math.floor(cv.width / cell), rows = Math.floor(cv.height / cell);
          const field = [];
          for (let r = 0; r <= rows; r++) {
            const row = [];
            for (let c = 0; c <= cols; c++) {
              const x = c * 0.22, y = r * 0.22;
              const v = Math.sin(x + t * 0.9) * Math.cos(y - t * 0.6) + 0.55 * Math.sin(x * 0.6 - y * 0.8 + t * 0.7);
              row.push(v);
            }
            field.push(row);
          }
          ctx.fillStyle = '#19222B'; ctx.fillRect(0, 0, cv.width, cv.height);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const tl = field[r][c], tr = field[r][c + 1], br = field[r + 1][c + 1], bl = field[r + 1][c];
              if ((tl + tr + br + bl) * 0.25 > iso) {
                ctx.fillStyle = 'rgba(72, 128, 92, 0.42)';
                ctx.fillRect(c * cell, r * cell, cell, cell);
              }
              const idx = (tl > iso ? 8 : 0) | (tr > iso ? 4 : 0) | (br > iso ? 2 : 0) | (bl > iso ? 1 : 0);
              const segs = CASES[idx];
              if (!segs.length) continue;
              const lerp = (a, b) => Math.max(0, Math.min(1, (iso - a) / ((b - a) || 1e-5)));
              const edgePt = (e) => {
                const x = c * cell, y = r * cell;
                if (e === 0) return [x + lerp(tl, tr) * cell, y];
                if (e === 1) return [x + cell, y + lerp(tr, br) * cell];
                if (e === 2) return [x + lerp(bl, br) * cell, y + cell];
                return [x, y + lerp(tl, bl) * cell];
              };
              ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2;
              segs.forEach(([e1, e2]) => {
                const p1 = edgePt(e1), p2 = edgePt(e2);
                ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
              });
            }
          }
        });
      }

      const RUNNERS = {
        'canvas2d-tilemap': runTilemap,
        'canvas2d-isometric': runIsometric,
        'canvas2d-raycasting': runRaycasting,
        'canvas2d-mode7': runMode7,
        'canvas2d-imagedata': runImageData,
        'canvas2d-lighting': runLighting2D,
        'webgl2-sdf2d': runWebGL2SDF,
        'webgl2-lowpoly3d': runWebGL2LowPoly,
        'webgl2-raymarching': runWebGL2Raymarch,
        'webgpu-wgsl': runWebGPU,
        'svg-vector-filter': runSVGVector,
        'dom-css3d': runCSS3D,
        'ascii-braille-grid': runASCII,
        'canvas2d-shadowcasting': runShadowcasting,
        'canvas2d-outrun-road': runOutRunRoad,
        'canvas2d-hex-astar': runHexAStar,
        'canvas2d-verlet-ik': runVerletIK,
        'canvas2d-marching-squares': runMarchingSquares
      };

      function selectMethod(id) {
        teardownCurrent();
        currentId = id;
        const m = METHODS.find((x) => x.id === id) || METHODS[0];
        selector.querySelectorAll('.render-pick').forEach((b) => b.classList.toggle('active', b.dataset.rid === m.id));
        stageWrap.querySelector('#rnd-title').textContent = m.name;
        stageWrap.querySelector('#rnd-dev').textContent = m.devName;
        stageWrap.querySelector('#rnd-cost').textContent = `${m.api} / 負荷:${m.mobileCost}`;
        stageWrap.querySelector('#rnd-desc').textContent = `${m.desc}（向くジャンル: ${m.genres}）`;
        stageWrap.querySelector('#rnd-hint').textContent = '操作ヒント: ' + m.hint;
        stageWrap.querySelector('#rnd-code').textContent = m.code;

        stageWrap.querySelector('#rnd-copy-name').onclick = () => GCA.copyText(m.devName, m.devName);
        stageWrap.querySelector('#rnd-copy-code').onclick = () => GCA.copyText(m.code, m.name + ' コード');
        const pinSlot = stageWrap.querySelector('#rnd-pin-slot');
        pinSlot.innerHTML = '';
        pinSlot.appendChild(GCA.makePinButton({
          key: 'render:' + m.id, category: '描画方式', title: m.name, devName: m.devName, note: m.api + ' / ' + m.genres
        }));

        if (RUNNERS[m.id]) RUNNERS[m.id]();
      }

      selectMethod(METHODS[0].id);

      GCA.registerSearchItems('rendering', METHODS.map((m) => ({
        title: m.name,
        devName: m.devName,
        keywords: m.api + ' ' + m.genres + ' ' + m.desc + ' 描画 レンダリング',
        onSelect: () => selectMethod(m.id)
      })));
    }
  });
})();
