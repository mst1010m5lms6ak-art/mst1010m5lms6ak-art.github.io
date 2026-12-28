/* HD-2D の舞台。立体の地面にドット絵の板を立て、光・影・水・ぼかしを掛けて見せる。
   何がどこにあるかは field.js、誰がどう動くかは walk.js。ここは描くだけ。
   ここにある光は、背景の一部（日の光、雲の影、街灯、水の照り返し）だけ。攻撃の効果は何も描かない。

   軽くする工夫
     ・草木は1枚の絵に詰め、奥から手前の順に並べて置いておく。人と敵の間で区切るだけで、数回で全部描ける
     ・地形は、同じ高さで続くますを横につないでから1回で描く
     ・ぼかしは縦横3分の1の絵で作り、最後に混ぜる
     ・描く細かさに上限（点の数と、画面の倍率の両方）を付け、それでも遅い端末では、測りながら自動で下げる
     ・人と敵のコマは、描いた物を大きな1枚に588コマまで取っておく。同じ動きを2回目に見せる時は、もう描かない
     ・1コマごとに新しい入れ物を作らない（作ると、片付けのたびに画面が引っかかる）
   外部の部品は使わない（WebGL2 だけ）。 */
var Stage = (function () {
  'use strict';
  var PPU = 16;                                                // 1単位 = 16ドット。地面も人も同じ荒さにそろえる
  /* 見下ろす角度、画角（狭いほど端がゆがまない）、横に必ず見える幅、縦に見える高さの下限と上限 */
  var V = { pitch: 28 * Math.PI / 180, fov: 20 * Math.PI / 180, wide: 13.4, low: 15, high: 29 };
  var TALL = 1 / Math.cos(V.pitch), MAXDPR = 2, MAXDOT = 2.1e6, LAMPS = 4;
  var TIMES = {
    day:   { amb: [0.58, 0.63, 0.74], sun: [0.50, 0.45, 0.30], dir: [0.46, -0.34], from: [-0.55, 0.58, 0.60], shadow: 0.40, glow: 0,    self: 0.10, far: [0.62, 0.74, 0.78], water: [0.20, 0.44, 0.56], shine: [0.80, 0.93, 0.95], cloud: 0.34 },
    dusk:  { amb: [0.50, 0.42, 0.56], sun: [0.56, 0.36, 0.17], dir: [1.10, -0.24], from: [-0.88, 0.25, 0.40], shadow: 0.42, glow: 0.4,  self: 0.12, far: [0.80, 0.50, 0.40], water: [0.34, 0.30, 0.46], shine: [1.00, 0.76, 0.50], cloud: 0.25 },
    night: { amb: [0.30, 0.37, 0.60], sun: [0.07, 0.10, 0.17], dir: [0.34, -0.26], from: [-0.55, 0.58, 0.60], shadow: 0.36, glow: 1.9, self: 0.20, far: [0.07, 0.10, 0.20], water: [0.07, 0.14, 0.28], shine: [0.46, 0.60, 0.84], cloud: 0.20 }
  };

  /* どの描き方でも使う、光と霧の式 */
  var LIGHT = 'uniform vec3 amb, sun, far; uniform vec4 lamps[' + LAMPS + ']; uniform float glow, fogZ, clock, cloud; uniform sampler2D nz;' +
    'float shade(vec2 g){ float c = texture(nz, (g + clock * vec2(0.55, 0.18)) / 44.0).r; return 1.0 - cloud * (1.0 - smoothstep(0.40, 0.56, c)); }' +
    'float lamp(vec3 w){ float s = 0.0; for (int i = 0; i < ' + LAMPS + '; i++) { vec3 d = lamps[i].xyz - w; s += lamps[i].w / (1.0 + dot(d, d) * 0.17); } return s * glow; }' +
    'vec3 mist(vec3 c, float z, float a){ return mix(c, far * a, smoothstep(12.0, 42.0, fogZ - z) * 0.80); }';
  /* ドットの境目だけを1画素分なめらかにする。拡大率が半端でもドットの大きさがそろって見える */
  var CRISP = 'vec2 crisp(vec2 q){ vec2 s = floor(q + 0.5); return s + clamp((q - s) / max(fwidth(q), vec2(1e-5)), -0.5, 0.5); }';
  var HEAD = '#version 300 es\nprecision highp float; precision highp int;';

  var LAND_VS = HEAD + 'layout(location=0) in vec3 p; layout(location=1) in vec3 uv; uniform mat4 vp; out vec3 v, w; void main(){ v = uv; w = p; gl_Position = vp * vec4(p, 1.0); }';
  var LAND_FS = HEAD + 'in vec3 v, w; out vec4 o; uniform sampler2D t; uniform vec2 size;' + LIGHT + CRISP +
    'void main(){ vec4 c = texture(t, crisp(v.xy) / size); if (c.a < 0.5) discard; vec3 l = amb + sun * shade(w.xz) * v.z + vec3(1.0, 0.66, 0.30) * lamp(w);' +
    ' o = vec4(mist(min(c.rgb * l * mix(1.0, v.z, 0.5), vec3(1.0)), w.z, 1.0), 1.0); }';

  /* 水。ドットの大きさにそろえてから、流れる筋と、岸の白い縁を描く。v.z が 1 なら滝 */
  var WATER_FS = HEAD + 'in vec3 v, w; out vec4 o; uniform sampler2D shore; uniform vec2 size; uniform vec3 deep, shine;' + LIGHT +
    'void main(){' +
    ' if (v.z > 0.5) { vec2 q = floor(v.xy * 16.0) / 16.0; float s = texture(nz, vec2(q.x * 0.30, q.y * 0.07 + clock * 0.55)).r, e = texture(nz, vec2(q.x * 0.8, clock * 0.4)).r;' +
    '  vec3 c = mix(deep * 1.25, shine, step(0.55, s) * 0.55 + step(0.70, s) * 0.35); if (q.y < 0.35 + e * 0.4) c = shine; o = vec4(mist(c, w.z, 1.0), 0.96); return; }' +
    ' vec2 g = (floor(w.xz * 16.0) + 0.5) / 16.0; float d = texture(shore, g / size).r * 4.0 - 1.0, k = shade(g);' +
    // 水の縁より外は、岸の土の面。地面の下からのぞいて見える
    ' if (d < 0.0) { o = vec4(mist(vec3(0.27, 0.20, 0.15) * (amb + sun * 0.6) * (d < -0.10 ? 1.25 : 0.8), w.z, 1.0), 1.0); return; }' +
    ' float a = texture(nz, vec2(g.x / 7.0 + clock * 0.010, g.y / 2.2 - clock * 0.075)).r, b = texture(nz, vec2(g.x / 4.0 - clock * 0.017, g.y / 1.5 - clock * 0.11 + 0.4)).r;' +
    ' vec3 c = mix(deep * 1.45, deep, smoothstep(0.0, 1.3, d)) * (0.82 + 0.18 * k); float l = a * 0.6 + b * 0.4;' +
    ' c = mix(c, shine, step(0.60, l) * 0.16 + step(0.68, l) * 0.34 * k);' +
    ' float f = 0.10 + 0.07 * sin(clock * 1.3 + a * 9.0); if (d < f) c = mix(c, shine, 0.75); else if (d > f + 0.16 && d < f + 0.24 && b > 0.45) c = mix(c, shine, 0.35);' +
    ' c += vec3(1.0, 0.62, 0.26) * lamp(w) * 0.35; o = vec4(mist(c, w.z, 1.0), 1.0); }';

  /* 立てた板。1枚につき、場所・大きさ・絵の切り取りを1組だけ渡す。mode 0 板 / 1 地面の影 / 2 水に映った姿 */
  var CARD_VS = HEAD + 'layout(location=0) in vec4 at; layout(location=1) in vec4 box; layout(location=2) in vec4 cut; uniform mat4 vp; uniform int mode; uniform vec2 dir, who; uniform float clock, wet, tall, night, aspect; uniform vec4 lamps[' + LAMPS + '];' +
    'out vec2 v; out vec3 w; flat out vec3 base; flat out float self; out float gap, str;' +
    'void main(){ float s = float(gl_VertexID & 1) * 2.0 - 1.0, u = float(gl_VertexID >> 1), y = mix(box.y, box.z, u); str = 1.0; gap = 9.0;' +
    ' v = vec2(mix(cut.x, cut.z, s * 0.5 + 0.5), mix(cut.y, cut.w, u)); vec3 p = at.xyz;' +
    ' float sway = at.w * (1.0 - u) * (sin(clock * 1.25 + at.x * 0.55 + at.z * 0.3) * 0.6 + sin(clock * 2.9 + at.x * 1.7) * 0.4) * 0.11;' +
    ' if (mode == 1) { vec2 d = dir; if (night > 0.0) { float m = 1e9; vec2 b = vec2(0.0); for (int i = 0; i < ' + LAMPS + '; i++) { vec2 q = at.xz - lamps[i].xz; float r = dot(q, q); if (lamps[i].w > 0.0 && r < m) { m = r; b = q; } }' +
    '   float r = max(0.4, sqrt(m)); d = b / r * 0.9; str = 0.25 + 0.75 / (1.0 + m * 0.06); }' +
    // 影の向きが真奥でも幅がつぶれないよう、足元の線を少し傾ける
    '  p += vec3(s * box.x + d.x * y + sway, 0.03, -d.x * d.y * 0.35 * box.x * s + d.y * y); }' +
    ' else { p.x += s * box.x + sway; p.y += y * tall; if (mode == 2) p.y = 2.0 * wet - p.y; }' +
    ' w = p; base = at.xyz; self = box.w; gl_Position = vp * vec4(p, 1.0);' +
    // 自分で光る割合（box.w）が 0 か 2 なら草木や街灯、その間なら人と敵。敵は、人が真後ろに隠れた時だけ全体を薄くする
    ' if (mode == 0) { gl_Position.z -= 0.0012 * gl_Position.w; bool thing = box.w < 0.01 || box.w > 1.5; if (at.z > who.y + 0.3 && at.z < who.y + 9.0) { if (thing) { if (box.y > 1.4 && box.x > 0.6) gap = 0.0; } else if (at.z < who.y + 1.6) str = mix(0.55, 1.0, smoothstep(0.6, 1.1, abs(at.x - who.x))); } }' +
    ' }';
  var CARD_FS = HEAD + 'in vec2 v; in vec3 w; flat in vec3 base; flat in float self; in float gap, str; out vec4 o; uniform sampler2D t, nt; uniform vec2 size, spot; uniform vec3 sunDir, tint; uniform float dark, round, hole; uniform int mode;' + LIGHT + CRISP +
    'void main(){ vec2 q = v; if (mode == 2) q.x += floor(sin(floor(w.y * 16.0) * 0.9 + clock * 2.2) * 0.9 + 0.5);' +
    ' vec4 c = texture(t, crisp(q) / size); if (mode == 1) { if (c.a < 0.5) discard; o = vec4(0.05, 0.04, 0.12, 1.0) * dark * str; return; }' +
    ' if (c.a < 0.03) discard; float ks = 1.0, kl = 1.0;' +
    // 人には面の向きがある。光に向いた面を明るく、背いた面を暗くする。1ドットの中では変えない
    ' if (round > 0.5) { vec3 n = texelFetch(nt, ivec2(clamp(floor(v), vec2(0.0), size - 1.0)), 0).xyz * 2.0 - 1.0; n.y = -n.y; vec3 d = normalize(lamps[0].xyz - w); d = normalize(vec3(d.xy, max(d.z, 0.35)));' +
    '  ks = floor((0.55 + 0.75 * max(0.0, dot(n, sunDir))) * 10.0 + 0.5) / 10.0; kl = floor((0.30 + 1.25 * max(0.0, dot(n, d))) * 7.0 + 0.5) / 7.0; }' +
    ' vec3 l = amb + sun * ks * shade(base.xz) + vec3(1.0, 0.66, 0.30) * lamp(w) * kl; l = mix(l, vec3(1.0), min(self, 1.0) * step(self, 1.5));' +
    // 街灯の窓は、暗くなっても紙の色のまま光る
    ' if (self > 1.5 && c.r > 0.72 && c.r > c.b * 1.2) l = vec3(1.0 + glow * 0.25);' +
    ' vec3 r = mist(min(c.rgb * l, vec3(c.a)), base.z, c.a); float a = str;' +
    ' if (mode == 2) { r = mix(r, tint * c.a, 0.45); a = 0.42; }' +
    // 人の手前に来た木は、人のまわりだけ透かす
    ' else if (gap < 1.0) a = mix(0.16, 1.0, smoothstep(hole * 0.55, hole, distance(gl_FragCoord.xy, spot)));' +
    ' o = vec4(r, c.a) * a; }';

  var FLAT_VS = HEAD + 'layout(location=0) in vec2 p; out vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  var BLUR_FS = HEAD + 'in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 step;' +
    'void main(){ vec3 c = texture(t, v).rgb * 0.227; c += (texture(t, v + step * 1.385).rgb + texture(t, v - step * 1.385).rgb) * 0.316; c += (texture(t, v + step * 3.231).rgb + texture(t, v - step * 3.231).rgb) * 0.0703; o = vec4(c, 1.0); }';
  /* 人の高さの帯はくっきり、上と下へ行くほどぼかす。明るい所は少しにじませ、四隅を落とす */
  var LAST_FS = HEAD + 'in vec2 v; out vec4 o; uniform sampler2D t, soft; uniform float focus;' +
    'void main(){ vec3 a = texture(t, v).rgb, b = texture(soft, v).rgb; float d = v.y - focus, k = d > 0.0 ? smoothstep(0.20, 0.46, d) : smoothstep(0.24, 0.50, -d) * 0.85;' +
    ' vec3 c = mix(a, b, k) + max(b - 0.66, vec3(0.0)) * 0.35; float g = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(g), c, 1.10); vec2 q = v - 0.5; o = vec4(c * (1.0 - dot(q, q) * 0.36), 1.0); }';

  function mul(a, b) {
    var r = new Float32Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k];
    return r;
  }

  /* 起動。準備の進み具合を tell(0〜1) で知らせ、終わったら ready(舞台) を呼ぶ。WebGL2 が無ければ null を返す */
  function start(cv, tell, ready) {
    var gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    function prog(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
      return { p: p, u: u };
    }
    var land = prog(LAND_VS, LAND_FS), pool = prog(LAND_VS, WATER_FS), card = prog(CARD_VS, CARD_FS), blur = prog(FLAT_VS, BLUR_FS), last = prog(FLAT_VS, LAST_FS);
    function tex(w, h, data, o) {
      o = o || {}; var t = { id: gl.createTexture(), w: w, h: h }, f = o.one ? gl.RED : gl.RGBA;
      gl.bindTexture(gl.TEXTURE_2D, t.id); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.canvas);
      if (o.canvas) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.canvas); else gl.texImage2D(gl.TEXTURE_2D, 0, o.one ? gl.R8 : gl.RGBA8, w, h, 0, f, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s, o.turn ? gl.REPEAT : gl.CLAMP_TO_EDGE); });
      return t;
    }
    function use(n, t) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t.id || t); }
    function buffer(a, kind) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, kind || gl.STATIC_DRAW); return b; }

    /* ===== 地形を三角形にする ===== */
    var F = Field, tops = [], walls = [], flats = [], pack = F.pack();
    function quad(list, a, b, c, d) { list.push.apply(list, a.concat(b, c, c, b, d)); }
    (function () {
      var GW = F.GW, T = F.top, C = F.CELL, i, j, k;
      for (j = 0; j < F.GD; j++) for (i = 0; i < GW;) {
        k = (j * GW + i) * 4; var a = T[k], b = T[k + 2], e = i + 1; while (e < GW && T[(j * GW + e) * 4] === a && T[(j * GW + e) * 4 + 2] === b) e++;
        var x0 = i / C, x1 = e / C, z0 = j / C, z1 = z0 + 1 / C, P = PPU;
        quad(tops, [x0, a, z0, x0 * P, z0 * P, 1], [x1, a, z0, x1 * P, z0 * P, 1], [x0, b, z1, x0 * P, z1 * P, 1], [x1, b, z1, x1 * P, z1 * P, 1]); i = e;
      }
      function wall(x0, z0, x1, z1, t0, t1, b0, b1, light) {      // t 上の端、b 下の端
        var u0 = (x0 + z0) * PPU, u1 = u0 + Math.hypot(x1 - x0, z1 - z0) * PPU;
        quad(walls, [x0, t0, z0, u0, 0, light], [x1, t1, z1, u1, 0, light], [x0, b0, z0, u0, (t0 - b0) * PPU, light], [x1, b1, z1, u1, (t1 - b1) * PPU, light]);
      }
      for (j = 0; j < F.GD; j++) for (i = 0; i < GW; i++) {
        k = (j * GW + i) * 4; var x = i / C, z = j / C, s = 1 / C;
        if (j < F.GD - 1 && T[k + 2] - T[k + GW * 4] > 0.02) { var cut = z + s === F.RIDGE && F.waterAt(x + s / 2, z) > 0 ? 0.2 : 0; wall(x, z + s, x + s, z + s, T[k + 2] - cut, T[k + 3] - cut, T[k + GW * 4], T[k + GW * 4 + 1], 0.78); }
        if (i < GW - 1) { var r = k + 4; if (T[k + 1] - T[r] > 0.02 || T[k + 3] - T[r + 2] > 0.02) wall(x + s, z, x + s, z + s, T[k + 1], T[k + 3], T[r], T[r + 2], 0.62); }
        if (i > 0) { var l = k - 4; if (T[k] - T[l + 1] > 0.02 || T[k + 2] - T[l + 3] > 0.02) wall(x, z, x, z + s, T[k], T[k + 2], T[l + 1], T[l + 3], 0.95); }
      }
      /* 橋、飛び石、水草。草木と同じ1枚の絵から切り取る */
      function lay(n, x0, x1, z0, z1, y, light) { var q = pack.at[n]; quad(flats, [x0, y, z0, q[0], q[1], light], [x1, y, z0, q[0] + q[2], q[1], light], [x0, y, z1, q[0], q[1] + q[3], light], [x1, y, z1, q[0] + q[2], q[1] + q[3], light]); }
      function stand(n, x0, x1, z, y1, y0, light) { var q = pack.at[n]; quad(flats, [x0, y1, z, q[0], q[1], light], [x1, y1, z, q[0] + q[2], q[1], light], [x0, y0, z, q[0], q[1] + q[3], light], [x1, y0, z, q[0] + q[2], q[1] + q[3], light]); }
      var B = F.BRIDGE; for (x = B[0]; x < B[1] - 0.01; x += 2) { var w = Math.min(2, B[1] - x); lay('plank', x, x + w, B[2], (B[2] + B[3]) / 2, B[4], 1); lay('plank', x, x + w, (B[2] + B[3]) / 2, B[3], B[4], 1); stand('beam', x, x + w, B[3], B[4], B[4] - 0.42, 0.85); }
      F.stones.forEach(function (p) { lay('slab', p[0] - 0.48, p[0] + 0.48, p[1] - 0.42, p[1] + 0.42, 0.02, 1); });
      for (i = 0; i < 900; i++) { x = 54 + F.hash(i, 1) * 29; z = 62 + F.hash(i, 2) * 14; if (F.waterAt(x, z) > 0.7 && F.noise(x / 2.4, z / 2) > 0.62) lay('pad', x - 0.42, x + 0.42, z - 0.36, z + 0.36, F.WATER + 0.012 + i * 1e-5, 1); }
    })();
    function mesh(list) { var o = { n: list.length / 6, b: buffer(new Float32Array(list)) }; return o; }
    var ground = mesh(tops), cliff = mesh(walls), extra = mesh(flats), pond = (function () {
      var l = [], R = F.RIDGE, c = F.riverX(R), r = F.riverR(R) + 1, y = 2 * F.STEP + F.WATER, W = F.WATER;
      quad(l, [48, W, R, 0, 0, 0], [88, W, R, 0, 0, 0], [48, W, F.D, 0, 0, 0], [88, W, F.D, 0, 0, 0]);
      quad(l, [c - 9, y, 0, 0, 0, 0], [c + 9, y, 0, 0, 0, 0], [c - 9, y, R, 0, 0, 0], [c + 9, y, R, 0, 0, 0]);
      /* 滝。幅は、段の上の川の幅に合わせる */
      var a = c, b = c; while (F.waterAt(a - 0.25, R - 0.3) > 0) a -= 0.25; while (F.waterAt(b + 0.25, R - 0.3) > 0) b += 0.25; a = Math.floor(a * 2) / 2; b = Math.ceil(b * 2) / 2;
      quad(l, [a, y, R + 0.04, a, y - W, 1], [b, y, R + 0.04, b, y - W, 1], [a, W - 0.05, R + 0.14, a, 0, 1], [b, W - 0.05, R + 0.14, b, 0, 1]); return mesh(l);
    })();

    /* ===== 草木を並べておく ===== */
    function cards(list) {
      var a = new Float32Array(list.length * 12);
      list.forEach(function (p, i) { var q = pack.at[p[0]]; a.set([p[1], F.height(p[1], p[2]), p[2], p[3], q[2] / 2 / PPU, q[3] / PPU, 0, p[0] === 'lamp' ? 2 : 0, q[0], q[1], q[0] + q[2], q[1] + q[3]], i * 12); });
      return { n: list.length, b: buffer(a), z: list.map(function (p) { return p[2]; }) };
    }
    var B = F.BRIDGE, rails = []; for (var rx = B[0]; rx < B[1] - 0.1; rx += 2) [[B[2] + 0.05], [B[3] - 0.03]].forEach(function (z) { rails.push(['rail', Math.min(rx, B[1] - 2) + 1, z[0], 0]); });
    var all = F.props.concat(rails).sort(function (a, b) { return a[2] - b[2]; }), green = cards(all), solid = cards(all.filter(function (p) { return p[5]; }));
    var mirror = cards(all.filter(function (p) { return p[0] === 'rail' || pack.at[p[0]][3] > 20 && [[0, 0.6], [0, 1.6], [0, 3], [1.5, 1.5], [-1.5, 1.5]].some(function (o) { return F.waterAt(p[1] + o[0], p[2] + o[1]) > 0; }); }));
    function first(a, z) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < z) lo = m + 1; else hi = m; } return lo; }

    var atlas = tex(0, 0, null, { canvas: pack.canvas }); atlas.w = pack.canvas.width; atlas.h = pack.canvas.height;
    var rough = tex(128, 64, null, { canvas: F.paintCliff(), turn: true }), soil = null;
    var fog = (function () { var a = new Uint8Array(4096), m = function (n) { return ((n % 8) + 8) % 8; }; for (var y = 0; y < 64; y++) for (var x = 0; x < 64; x++) { var s = 0, k = 0; [[8, 0.62], [4, 0.38]].forEach(function (o, e) { var u = x / o[0], v = y / o[0], t = 64 / o[0], i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); function h(a, b) { return F.hash(a % t + e * 40, b % t + 130); } s += ((h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q) * o[1]; }); a[y * 64 + x] = s * 255; } return tex(64, 64, a, { one: true, turn: true }); })();
    var shore = (function () { var a = new Uint8Array(F.FW * F.FD); for (var i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(255, (F.water[i] + 1) / 4 * 255)); return tex(F.FW, F.FD, a, { one: true }); })();

    /* ===== 人の絵の置き場 =====
       使うコマだけをその場で描いて1枚の大きな絵へ書き足し、いっぱいになったら、いちばん長く使っていない所へ上書きする */
    var BS = Pose.SIZE, COLS = 21, ROWS = 28, MOST = 9, colorT = tex(BS.w * COLS, BS.h * ROWS, null), normalT = tex(BS.w * COLS, BS.h * ROWS, null), slots = [], place = {}, tick = 0;
    function cell(ch, clip, i) {
      var k = ch.name + '|' + clip.key + '|' + i, n = place[k]; tick++;
      if (n === undefined) {
        if (slots.length < COLS * ROWS) { n = slots.length; slots.push({}); }
        else { n = 0; for (var s = 1; s < slots.length; s++) if (slots[s].used < slots[n].used) n = s; delete place[slots[n].key]; }
        var c = Pose.steady(ch, clip, i), x = n % COLS * BS.w, y = Math.floor(n / COLS) * BS.h;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        use(0, colorT); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, c.color); use(0, normalT); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, c.normal);
        slots[n].key = k; place[k] = n;
      }
      slots[n].used = tick; return n;
    }
    function forget() { slots = []; place = {}; }
    var one = buffer(new Float32Array(24 * MOST), gl.DYNAMIC_DRAW), full = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

    /* ===== 画面の大きさ ===== */
    var fb = {}, size = [0, 0], scale = 1, cam = { x: F.start[0], y: 0, z: F.start[1], view: 12 };
    function board(name, w, h, deep) {
      var o = fb[name]; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.d) gl.deleteRenderbuffer(o.d); }
      o = fb[name] = { t: tex(w, h, null).id, f: gl.createFramebuffer(), w: w, h: h }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
      if (deep) { o.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, o.d); }
    }
    function resize() {
      var r = Math.min(window.devicePixelRatio || 1, MAXDPR, Math.sqrt(MAXDOT / Math.max(1, cv.clientWidth * cv.clientHeight))) * scale, w = Math.max(2, Math.round(cv.clientWidth * r)), h = Math.max(2, Math.round(cv.clientHeight * r));
      if (w === size[0] && h === size[1]) return;
      cv.width = w; cv.height = h; size = [w, h]; board('main', w, h, true); var bw = Math.ceil(w / 3), bh = Math.ceil(h / 3); board('a', bw, bh); board('b', bw, bh);
    }
    /* 見る場所。端では、地図の外が映らない所で止める */
    function aim(x, y, z) {
      var asp = cv.clientWidth / Math.max(1, cv.clientHeight), h = Math.max(V.low, Math.min(V.high, V.wide / asp)), w = h * asp / 2 + 1; cam.view = h;
      cam.x = w * 2 > F.W ? F.W / 2 : Math.max(w, Math.min(F.W - w, x)); cam.y = y; cam.z = Math.max(16, Math.min(F.D - h / 2 / Math.sin(V.pitch) - 1.5, z)); eye = camera();
    }
    var eye = null;
    function camera() {
      var asp = cv.clientWidth / Math.max(1, cv.clientHeight), f = 1 / Math.tan(V.fov / 2), dist = cam.view / 2 * f, n = Math.max(1, dist - 26), fr = dist + 70;
      var P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]), c = Math.cos(V.pitch), s = Math.sin(V.pitch), ty = cam.y, tz = cam.z;
      return mul(P, new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, -cam.x, -(c * ty - s * tz), -(s * ty + c * tz) - dist, 1]));
    }
    function project(x, y, z) { var m = eye, q = [0, 1, 3].map(function (i) { return m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]; }); return [q[0] / q[2], q[1] / q[2], q[2]]; }
    /* 舞台の中の場所 [横, 地面からの高さ, 奥行き] を、画面の左上から数えた場所に直す。3つ目は、そこでの1ドットの大きさ */
    function screen(p) { var g = F.height(p[0], p[2]), q = project(p[0], g + p[1] * TALL, p[2]); return [(q[0] + 1) / 2 * cv.clientWidth, (1 - q[1]) / 2 * cv.clientHeight, cv.clientWidth / 2 * eye[0] / q[2] / PPU]; }
    /* 画面の場所 → 地面の場所。目から延ばした線を少しずつ進め、地面に当たった所を返す */
    function pick(px, py) {
      var asp = cv.clientWidth / cv.clientHeight, t = Math.tan(V.fov / 2), u = (px / cv.clientWidth * 2 - 1) * t * asp, v = (1 - py / cv.clientHeight * 2) * t, c = Math.cos(V.pitch), s = Math.sin(V.pitch), dist = cam.view / 2 / t;
      var o = [cam.x, cam.y + s * dist, cam.z + c * dist], d = [u, v * c - s, -v * s - c], k = (o[1] - 5) / -d[1], x, z;
      for (var i = 0; i < 400; i++, k += 0.12) { x = o[0] + d[0] * k; z = o[2] + d[2] * k; if (o[1] + d[1] * k <= F.height(x, z)) break; }
      return [Math.max(5.2, Math.min(F.W - 5.2, x)), Math.max(F.RIDGE + 1.2, Math.min(78.8, z))];
    }

    /* ===== 1コマ描く ===== */
    var time = 'day', clock = 0;
    var L = new Float32Array(LAMPS * 4), lampX = 1e9, lampList = F.lamps.slice();
    function lights() {
      if (Math.abs(cam.x - lampX) > 0.5) { lampX = cam.x; lampList.sort(function (a, b) { return Math.abs(a[0] - lampX) - Math.abs(b[0] - lampX); }); }      // 近い順に並べ直すのは、見る場所が動いた時だけ
      for (var i = 0; i < LAMPS; i++) { var p = lampList[i]; if (!p) { L[i * 4 + 3] = 0; continue; } L[i * 4] = p[0]; L[i * 4 + 1] = p[1]; L[i * 4 + 2] = p[2]; L[i * 4 + 3] = Math.max(0, Math.min(1, (26 - Math.abs(p[0] - cam.x)) / 6)); }
    }
    /* 画面に入る人と敵。入れ物は使い回す */
    var data = new Float32Array(24 * MOST), all = [];
    function byDepth(p, q) { return p.z - q.z; }
    function fill(at, p, y, c, foot, glow) { data[at] = p.x; data[at + 1] = y; data[at + 2] = p.z; data[at + 3] = 0; data[at + 4] = BS.w / 2 / PPU; data[at + 5] = (BS.h - foot) / PPU; data[at + 6] = -foot / PPU; data[at + 7] = glow; var u = c % COLS * BS.w, v = Math.floor(c / COLS) * BS.h; data[at + 8] = u; data[at + 9] = v; data[at + 10] = u + BS.w; data[at + 11] = v + BS.h; }
    function common(p, T) {
      gl.useProgram(p.p); var u = p.u;
      gl.uniformMatrix4fv(u.vp, false, eye); gl.uniform3fv(u.amb, T.amb); gl.uniform3fv(u.sun, T.sun); gl.uniform3fv(u.far, T.far); gl.uniform4fv(u.lamps, L); gl.uniform1f(u.glow, T.glow);
      gl.uniform1f(u.fogZ, cam.z); gl.uniform1f(u.clock, clock); gl.uniform1f(u.cloud, T.cloud); gl.uniform1i(u.nz, 3); if (u.t) gl.uniform1i(u.t, 0);
    }
    function shape(m, t) { if (t) { use(0, t); gl.uniform2f(land.u.size, t.w, t.h); } gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    function row(b, from, to) { if (to <= from) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); for (var i = 0; i < 3; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, from * 48 + i * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from); }
    function sheet(t, round) { use(0, t); gl.uniform2f(card.u.size, t.w, t.h); gl.uniform1f(card.u.round, round ? 1 : 0); }

    /* me は { ch, clip, frame, x, y 地面からの高さ, z }。foes は敵の一覧で、書き方は me と同じ。画面に入る物だけを描く */
    function render(me, dt, foes) {
      render.me = me; render.foes = foes; resize(); clock += dt; if (clock > 3600) clock -= 3600; lights();
      var T = TIMES[time], g = F.height(me.x, me.z), foot = BS.h - 1 - Dot.FOOT - BS.oy, half = cam.view / 2 / Math.sin(V.pitch), z0 = cam.z - half * 1.6 - 4, z1 = cam.z + half + 9;
      /* 場所は1ドット単位に丸めない。丸めると、歩くたびに体だけが細かく震えて見える（ドットの境目は CRISP がきれいに保つ） */
      var x = me.x, y = g + me.y, a = green.z, from = first(a, z0), to = first(a, z1), side = cam.view * size[0] / size[1] / 2 + 3;
      /* 奥にいる順に並べ、草木と交互に描く。one の前半が姿、後半が影（地面に置く） */
      all.length = 0; all.push(me); for (var k = 0; foes && k < foes.length && all.length < MOST; k++) { var f = foes[k]; if (Math.abs(f.x - cam.x) < side && f.z > z0 && f.z < z1) all.push(f); }
      all.sort(byDepth); var N = all.length;
      for (k = 0; k < N; k++) { f = all[k]; var c = cell(f.ch, f.clip, f.frame); f.ground = F.height(f.x, f.z); fill(k * 12, f, f.ground + (f.y || 0), c, foot, T.self); fill((N + k) * 12, f, f.ground, c, foot, T.self); }
      gl.bindBuffer(gl.ARRAY_BUFFER, one); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, 24 * N);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb.main.f); gl.viewport(0, 0, size[0], size[1]); gl.stencilMask(255); gl.depthMask(true); gl.clearColor(T.far[0], T.far[1], T.far[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      use(3, fog); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 0); } gl.disableVertexAttribArray(2);

      common(land, T); shape(ground, soil); shape(cliff, rough);
      /* 水。塗った所に印を付け、映った姿はその中だけに描く */
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 128, 128); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      common(pool, T); use(2, shore); gl.uniform1i(pool.u.shore, 2); gl.uniform2f(pool.u.size, F.W, F.D); gl.uniform3fv(pool.u.deep, T.water); gl.uniform3fv(pool.u.shine, T.shine); shape(pond);

      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(2); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 1);
      common(card, T); var u = card.u, s = project(x, y + 1.2 * TALL, me.z);
      gl.uniform1i(u.nt, 1); use(1, normalT); gl.uniform1f(u.wet, F.WATER); gl.uniform1f(u.tall, TALL); gl.uniform2f(u.dir, T.dir[0], T.dir[1]); gl.uniform1f(u.night, T.glow > 1 ? 1 : 0); gl.uniform3fv(u.sunDir, T.from); gl.uniform3fv(u.tint, T.water);
      gl.uniform2f(u.who, x, me.z); gl.uniform2f(u.spot, (s[0] + 1) / 2 * size[0], (s[1] + 1) / 2 * size[1]); gl.uniform1f(u.hole, size[1] / cam.view * 2.3);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.stencilFunc(gl.EQUAL, 128, 128); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.uniform1i(u.mode, 2);
      sheet(atlas); row(mirror.b, first(mirror.z, z0), first(mirror.z, z1)); sheet(colorT, true); all.forEach(function (p, i) { if (p.ground < 1) row(one, i, i + 1); });
      gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);

      gl.disable(gl.BLEND); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 0); gl.disableVertexAttribArray(2); gl.useProgram(land.p); shape(extra, atlas); gl.enable(gl.BLEND);
      /* 影: 同じ絵を地面に寝かせる。重なった所が二重に暗くならないよう、1画素1回だけ塗る */
      gl.enableVertexAttribArray(2); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 1); gl.useProgram(card.p);
      gl.enable(gl.STENCIL_TEST); gl.stencilMask(127); gl.stencilFunc(gl.EQUAL, 0, 127); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.uniform1i(u.mode, 1); gl.uniform1f(u.dark, T.shadow);
      sheet(colorT); row(one, N, 2 * N);
      sheet(atlas); row(solid.b, first(solid.z, z0 + 4), first(solid.z, z1)); gl.disable(gl.STENCIL_TEST); gl.depthMask(true);

      gl.uniform1i(u.mode, 0); all.forEach(function (p, i) { var m = Math.max(from, first(a, p.z)); if (m > from) { sheet(atlas); row(green.b, from, m); from = m; } sheet(colorT, true); row(one, i, i + 1); }); sheet(atlas); row(green.b, from, to);

      /* ぼかし。3分の1の大きさで横と縦に1回ずつ、もう1回重ねて広げる */
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribDivisor(0, 0); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_STENCIL_ATTACHMENT]);
      gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.useProgram(blur.p); gl.uniform1i(blur.u.t, 0); gl.viewport(0, 0, fb.a.w, fb.a.h);
      var px = fb.a.h / 620; [['a', 'main', px, 0], ['b', 'a', 0, px], ['a', 'b', px * 2, 0], ['b', 'a', 0, px * 2]].forEach(function (p) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb[p[0]].f); use(0, fb[p[1]].t); gl.uniform2f(blur.u.step, p[2] / fb.a.w, p[3] / fb.a.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size[0], size[1]); gl.useProgram(last.p); use(0, fb.main.t); use(1, fb.b.t); gl.uniform1i(last.u.t, 0); gl.uniform1i(last.u.soft, 1); gl.uniform1f(last.u.focus, (s[1] + 1) / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /* 遅い端末では、描く細かさを1段ずつ下げる（一番下でも 0.64）。
       ただし、画面がゆっくりなだけで、描く仕事そのものは速く終わっている時がある（電池の節約で、端末の側が回数を減らしている時）。
       その時に細かさを下げても、ぼやけるだけで速くならない。だから、下げる前に1回だけ、描き終わるまでの時間を実際に測る */
    var sum = 0, count = 0, fixed = false, probe = new Uint8Array(4);
    function cost() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe); var t = performance.now(); if (render.me) render(render.me, 0, render.foes); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe); return performance.now() - t; }
    function pace(ms) {
      if (fixed) return; sum += ms; if (++count < 60) return; var a = sum / count; sum = count = 0; if (a < 21) return;
      if (cost() < 11 || scale < 0.7) fixed = true; else scale *= 0.8;
    }

    function again() { sum = count = 0; fixed = false; }
    var api = { render: render, aim: aim, pick: pick, screen: screen, pace: pace, again: again, forget: forget, time: function (t) { time = t; }, info: function () { return { size: size.slice(), scale: scale, cards: green.n, kept: slots.length, triangles: (ground.n + cliff.n + extra.n) / 3 }; } };
    /* 地面を塗る間も画面が固まらないよう、少しずつ進める */
    var paint = new Uint8Array(F.W * F.D * PPU * PPU * 4), job = F.paintGround(paint);
    (function go() {
      var end = performance.now() + 24, r; do r = job.next(); while (!r.done && performance.now() < end);
      if (!r.done) { tell(r.value); setTimeout(go, 0); return; }
      soil = tex(F.W * PPU, F.D * PPU, paint); paint = null; resize(); aim(F.start[0], 1, F.start[1]); tell(1); ready(api);
    })();
    return api;
  }
  return { start: start, V: V };
})();
