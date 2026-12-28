/* HD-2D の舞台。立体の地面にドット絵の板を立て、光・影・水・ぼかしを掛けて見せる。
   何がどこにあるかは field.js、誰がどう動くかは butai.js。ここは描くだけ。
   ここにある光は、背景の一部（日の光、雲の影、街灯、水の照り返し）だけ。攻撃の効果は何も描かない。

   軽くする工夫
     ・草木は1枚の絵に詰め、奥から手前の順に並べて置いておく。人と敵の間で区切るだけで、数回で全部描ける
     ・地形は、同じ高さで続くますを横につないでから1回で描く
     ・ぼかしは縦横3分の1の絵で作り、最後に混ぜる
     ・描く細かさに上限（点の数と、画面の倍率の両方）を付け、それでも遅い端末では、測りながら自動で下げる
     ・人と敵のコマは、描いた物を大きな1枚に取っておく。同じ動きを2回目に見せる時は、もう描かない
     ・1コマごとに新しい入れ物を作らない（作ると、片付けのたびに画面が引っかかる）
   外部の部品は使わない（WebGL2 だけ）。 */
var Stage = (function () {
  'use strict';
  var HERE = document.currentScript && document.currentScript.src.replace(/[^\/]*$/, '');      // このファイルのある所。描く係を呼ぶ時に使う
  var PPU = 16;                                                // 1単位 = 16ドット。地面も人も同じ荒さにそろえる
  /* 見下ろす角度、画角（狭いほど端がゆがまない）、横に必ず見える幅、縦に見える高さの下限と上限 */
  var V = { pitch: 28 * Math.PI / 180, fov: 20 * Math.PI / 180, wide: 15.6, low: 16.4, high: 31 };
  var TALL = 1 / Math.cos(V.pitch), MAXDPR = 2, MAXDOT = 2.1e6, LAMPS = 4, HERO = 9;
  var TIMES = {
    day:   { amb: [0.44, 0.50, 0.64], sun: [0.68, 0.60, 0.40], dir: [0.62, -0.46], from: [-0.55, 0.58, 0.60], shadow: 0.44, glow: 0,    self: 0.10, far: [0.60, 0.76, 0.84], water: [0.12, 0.38, 0.48], shine: [0.80, 0.95, 0.96], cloud: 0.30, beam: [1.00, 0.94, 0.70, 0.20], low: [-0.012, 0.000, 0.020], gain: [1.05, 1.02, 0.97] },
    dusk:  { amb: [0.42, 0.39, 0.55], sun: [0.66, 0.50, 0.31], dir: [1.25, -0.34], from: [-0.88, 0.25, 0.40], shadow: 0.46, glow: 0.7,  self: 0.12, far: [0.90, 0.58, 0.44], water: [0.26, 0.24, 0.42], shine: [1.00, 0.78, 0.52], cloud: 0.22, beam: [1.00, 0.66, 0.32, 0.26], low: [0.010, -0.006, 0.026], gain: [1.04, 1.00, 0.96] },
    night: { amb: [0.22, 0.30, 0.54], sun: [0.13, 0.18, 0.28], dir: [0.50, -0.40], from: [-0.55, 0.58, 0.60], shadow: 0.36, glow: 2.1,  self: 0.22, far: [0.07, 0.11, 0.24], water: [0.04, 0.10, 0.24], shine: [0.46, 0.62, 0.90], cloud: 0.18, beam: [0.50, 0.68, 1.00, 0.10], low: [-0.004, 0.000, 0.024], gain: [0.98, 1.00, 1.08] }
  };

  /* どの描き方でも使う、光と霧の式 */
  var LIGHT = 'uniform vec3 amb, sun, far; uniform vec4 lamps[' + LAMPS + ']; uniform float glow, fogZ, clock, cloud; uniform sampler2D nz, lm; uniform vec2 area;' +
    'vec2 lit(vec2 g){ return texture(lm, g / area).rg; }' +
    'float shade(vec2 g){ float c = texture(nz, (g + clock * vec2(0.55, 0.18)) / 44.0).r; return 1.0 - cloud * (1.0 - smoothstep(0.40, 0.56, c)); }' +
    'float lamp(vec3 w){ float s = 0.0; for (int i = 0; i < ' + LAMPS + '; i++) { vec3 d = lamps[i].xyz - w; s += lamps[i].w / (1.0 + dot(d, d) * 0.17); } s *= glow; return s / (1.0 + s * 0.38); }' +
    'vec3 mist(vec3 c, float z, float a){ return mix(c, far * a, smoothstep(9.0, 40.0, fogZ - z) * 0.72); }';
  /* ドットの境目だけを1画素分なめらかにする。拡大率が半端でもドットの大きさがそろって見える */
  var CRISP = 'vec2 crisp(vec2 q){ vec2 s = floor(q + 0.5); return s + clamp((q - s) / max(fwidth(q), vec2(1e-5)), -0.5, 0.5); }';
  var HEAD = '#version 300 es\nprecision highp float; precision highp int;';

  var LAND_VS = HEAD + 'layout(location=0) in vec3 p; layout(location=1) in vec3 uv; uniform mat4 vp; out vec3 v, w; void main(){ v = uv; w = p; gl_Position = vp * vec4(p, 1.0); }';
  var LAND_FS = HEAD + 'in vec3 v, w; out vec4 o; uniform sampler2D t; uniform vec2 size; uniform vec3 spots[' + HERO + ']; uniform float hole, grain;' + LIGHT + CRISP +
    // 人の手前に来た背の高い立体は、その人のまわりだけ、網目に抜く
    'void main(){ if (hole > 0.0) { float m = 9.0; for (int i = 0; i < ' + HERO + '; i++) if (w.z > spots[i].z + 0.3) m = min(m, distance(gl_FragCoord.xy, spots[i].xy) / hole); ivec2 e = ivec2(gl_FragCoord.xy / grain) & 1; float a = mix(0.10, 1.0, smoothstep(0.55, 1.0, m)); if (a < (float((e.x ^ e.y) * 2 + e.y) + 0.5) / 4.0) discard; }' +
    ' vec4 c = texture(t, crisp(v.xy) / size); if (c.a < 0.5) discard; vec3 n = normalize(cross(dFdx(w), dFdy(w)) + vec3(0.0, 1e-6, 0.0)); vec2 q = lit(w.xz + (abs(n.y) < 0.8 ? n.xz * 0.35 : vec2(0.0))); if (n.y < 0.5) q = max(q, vec2(0.22, 0.80)); vec3 l = amb * q.g * mix(1.0, v.z, 0.7) + sun * shade(w.xz) * q.r * v.z + vec3(1.0, 0.66, 0.30) * lamp(w);' +
    // 光の強さが 1.5 を超える面は、街灯の窓。自分で光る
    ' if (v.z > 1.5) l = vec3(1.0 + glow * 0.25);' +
    ' o = vec4(mist(min(c.rgb * l, vec3(1.15)), w.z, 1.0), 1.0); }';

  /* 水。ドットの大きさにそろえてから、流れる筋と、岸の白い縁を描く。v.z が 1 なら滝 */
  var WATER_FS = HEAD + 'in vec3 v, w; out vec4 o; uniform sampler2D shore; uniform vec2 size, falls; uniform vec3 deep, shine;' + LIGHT +
    'void main(){' +
    ' if (v.z > 0.5) { vec2 q = floor(v.xy * 16.0) / 16.0; float s = texture(nz, vec2(q.x * 0.30, q.y * 0.07 + clock * 0.55)).r, e = texture(nz, vec2(q.x * 0.8, clock * 0.4)).r;' +
    '  vec3 c = mix(deep * 1.7, shine, step(0.44, s) * 0.34 + step(0.55, s) * 0.34 + step(0.68, s) * 0.28); if (q.y < 0.5 + e * 0.9) c = shine; c *= amb * 0.9 + sun * 0.75; o = vec4(mist(c, w.z, 1.0), 0.97); return; }' +
    ' vec2 g = (floor(w.xz * 16.0) + 0.5) / 16.0; float d = texture(shore, g / size).r * 4.0 - 1.0; vec2 qq = lit(g); float k = shade(g) * qq.r;' +
    // 水の縁より外は、岸の土の面。地面の下からのぞいて見える
    ' if (d < 0.0) { o = vec4(mist(vec3(0.27, 0.20, 0.15) * (amb + sun * 0.6) * (d < -0.10 ? 1.25 : 0.8), w.z, 1.0), 1.0); return; }' +
    ' float a = texture(nz, vec2(g.x / 7.0 + clock * 0.010, g.y / 2.2 - clock * 0.075)).r, b = texture(nz, vec2(g.x / 4.0 - clock * 0.017, g.y / 1.5 - clock * 0.11 + 0.4)).r;' +
    ' vec3 c = mix(deep * 1.7, deep, smoothstep(0.0, 1.6, d)) * (0.66 + 0.34 * k) * mix(0.8, 1.0, qq.g); float l = a * 0.6 + b * 0.4;' +
    // 滝の下は、落ちた水で白く泡立つ
    ' for (int i = 0; i < 2; i++) { float r = g.y - (i == 0 ? falls.x : falls.y); if (r > 0.0 && r < 3.2) l += (1.0 - r / 3.2) * 0.42 * step(0.42, texture(nz, vec2(g.x / 3.0, g.y / 2.0 - clock * 0.5)).r); }' +
    ' c = mix(c, shine, step(0.58, l) * 0.13 + step(0.66, l) * 0.42 * (0.25 + 0.75 * k));' +
    ' float f = 0.10 + 0.07 * sin(clock * 1.3 + a * 9.0); if (d < f) c = mix(c, shine, 0.75); else if (d > f + 0.16 && d < f + 0.24 && b > 0.45) c = mix(c, shine, 0.35);' +
    ' c += vec3(1.0, 0.62, 0.26) * lamp(w) * 0.35; o = vec4(mist(c, w.z, 1.0), 1.0); }';

  /* 立てた板。1枚につき、場所・大きさ・絵の切り取りを1組だけ渡す。mode 0 板 / 1 地面の影 / 2 水に映った姿 */
  var CARD_VS = HEAD + 'layout(location=0) in vec4 at; layout(location=1) in vec4 box; layout(location=2) in vec4 cut; uniform mat4 vp; uniform int mode; uniform sampler2D lm; uniform vec2 dir, area; uniform float clock, wet, tall, night, front; uniform vec4 lamps[' + LAMPS + '];' +
    'out vec2 v; out vec3 w; flat out vec3 base; flat out float self; flat out vec2 lt; flat out float side; out float gap, str;' +
    'void main(){ side = cut.z < cut.x ? -1.0 : 1.0; float s = float(gl_VertexID & 1) * 2.0 - 1.0, u = float(gl_VertexID >> 1), y = mix(box.y, box.z, u); str = 1.0; gap = 9.0;' +
    ' v = vec2(mix(cut.x, cut.z, s * 0.5 + 0.5), mix(cut.y, cut.w, u)); vec3 p = at.xyz;' +
    // at.w は、草木なら揺れの大きさ、人と敵なら絵を横へずらす長さ（置き場の余白を切り詰めた分）
    ' bool who = box.w > 0.01 && box.w < 1.5; float wide = s * box.x + (who ? at.w : 0.0), sway = who ? 0.0 : at.w * (1.0 - u) * (sin(clock * 1.25 + at.x * 0.55 + at.z * 0.3) * 0.6 + sin(clock * 2.9 + at.x * 1.7) * 0.4) * 0.11;' +
    ' if (mode == 1) { vec2 d = dir; if (night > 0.0) { float m = 1e9; vec2 b = vec2(0.0); for (int i = 0; i < ' + LAMPS + '; i++) { vec2 q = at.xz - lamps[i].xz; float r = dot(q, q); if (lamps[i].w > 0.0 && r < m) { m = r; b = q; } }' +
    '   float r = max(0.4, sqrt(m)); d = b / r * 0.9; str = 0.25 + 0.75 / (1.0 + m * 0.06); }' +
    // 影の向きが真奥でも幅がつぶれないよう、足元の線を少し傾ける
    '  p += vec3(wide + d.x * y + sway, 0.03, -d.x * d.y * 0.35 * wide + d.y * y); }' +
    ' else { p.x += wide + sway; p.y += y * tall; if (mode == 2) p.y = 2.0 * wet - p.y; }' +
    ' w = p; base = at.xyz; self = box.w; gl_Position = vp * vec4(p, 1.0);' +
    // 足元の、日の当たり方。大きな木は、自分の作る影で暗くならないようにする
    ' lt = textureLod(lm, (at.xz + vec2(0.0, 0.2)) / area, 0.0).rg; if (box.w > 0.01 && box.w < 1.5) lt = vec2(mix(0.30, 1.0, lt.x), mix(0.86, 1.0, lt.y)); else if (box.y > 1.7) lt = vec2(mix(0.62, 1.0, lt.x), 1.0);' +
    // 自分で光る割合（box.w）が 0 か 2 なら草木や街灯、その間なら人と敵
    ' if (mode == 0) { gl_Position.z -= 0.0012 * gl_Position.w; if ((box.w < 0.01 || box.w > 1.5) && box.y > 1.4 && box.x > 0.5 && at.z > front) gap = 0.0; }' +
    ' }';
  var CARD_FS = HEAD + 'in vec2 v; in vec3 w; flat in vec3 base; flat in float self; flat in vec2 lt; flat in float side; in float gap, str; out vec4 o; uniform sampler2D t, nt; uniform vec2 size; uniform vec3 spots[' + HERO + ']; uniform vec3 sunDir, tint; uniform float dark, round, hole; uniform int mode;' + LIGHT + CRISP +
    'void main(){ vec2 q = v; if (mode == 2) q.x += floor(sin(floor(w.y * 16.0) * 0.9 + clock * 2.2) * 0.9 + 0.5);' +
    ' vec4 c = texture(t, crisp(q) / size); if (mode == 1) { if (c.a < 0.5) discard; o = vec4(0.05, 0.04, 0.12, 1.0) * dark * str; return; }' +
    ' if (c.a < 0.03) discard; float ks = 1.0, kl = 1.0;' +
    // 人には面の向きがある。光に向いた面を明るく、背いた面を暗くする。1ドットの中では変えない
    ' if (round > 0.5) { vec2 e = texelFetch(nt, ivec2(clamp(floor(v), vec2(0.0), size - 1.0)), 0).xy * 2.0 - 1.0; vec3 n = vec3(e.x * side, -e.y, sqrt(max(0.0, 1.0 - dot(e, e)))); vec3 d = normalize(lamps[0].xyz - w); d = normalize(vec3(d.xy, max(d.z, 0.35)));' +
    '  ks = floor((0.55 + 0.75 * max(0.0, dot(n, sunDir))) * 10.0 + 0.5) / 10.0; kl = floor((0.30 + 1.25 * max(0.0, dot(n, d))) * 7.0 + 0.5) / 7.0; }' +
    ' vec3 l = amb * lt.y * (round > 0.5 ? 1.16 : 1.0) + sun * ks * lt.x * shade(base.xz) * (round > 0.5 ? 1.0 : mix(0.72, 1.12, smoothstep(0.0, 4.0, w.y - base.y))) + vec3(1.0, 0.66, 0.30) * lamp(w) * kl; l = mix(l, vec3(1.0), min(self, 1.0) * step(self, 1.5));' +
    // 街灯の窓は、暗くなっても紙の色のまま光る
    ' if (self > 1.5 && c.r > 0.72 && c.r > c.b * 1.2) l = vec3(1.0 + glow * 0.25);' +
    ' vec3 r = mist(min(c.rgb * l, vec3(c.a * 1.12)), base.z, c.a); float a = str;' +
    ' if (mode == 2) { r = mix(r, tint * c.a, 0.45); a = 0.42; }' +
    // 誰かの手前に来た木は、その人のまわりだけ透かす。spots は [画面の x, y, その人の z]
    ' else if (gap < 1.0) { float m = 9.0; for (int i = 0; i < ' + HERO + '; i++) if (base.z > spots[i].z + 0.3) m = min(m, distance(gl_FragCoord.xy, spots[i].xy) / hole); a = mix(0.18, 1.0, smoothstep(0.55, 1.0, m)); }' +
    ' o = vec4(r, c.a) * a; }';

  var FLAT_VS = HEAD + 'layout(location=0) in vec2 p; out vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  var BLUR_FS = HEAD + 'in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 step;' +
    'void main(){ vec3 c = texture(t, v).rgb * 0.227; c += (texture(t, v + step * 1.385).rgb + texture(t, v - step * 1.385).rgb) * 0.316; c += (texture(t, v + step * 3.231).rgb + texture(t, v - step * 3.231).rgb) * 0.0703; o = vec4(c, 1.0); }';
  /* 空気。木もれ日の筋と、滝の霧。v.z が 0 なら光の筋、1 なら霧。ここにあるのは背景の一部で、攻撃の効果ではない */
  var AIR_FS = HEAD + 'in vec3 v, w; out vec4 o; uniform vec4 beam; uniform float clock; uniform sampler2D nz; uniform vec3 amb;' +
    'void main(){ vec2 g = floor(w.xy * 16.0) / 16.0; if (v.z > 0.5) { float n = texture(nz, vec2(g.x / 5.0 + clock * 0.03, g.y / 4.0 - clock * 0.05 + w.z)).r * 0.6 + texture(nz, vec2(g.x / 2.4 - clock * 0.05, g.y / 2.0 - clock * 0.09)).r * 0.4;' +
    '  float e = 1.0 - length((v.xy - vec2(0.5, 0.62)) * vec2(2.0, 1.9)); float a = floor(clamp(e * 1.4, 0.0, 1.0) * smoothstep(0.30, 0.72, n) * 5.0) / 5.0; o = vec4((amb * 0.7 + beam.rgb * 0.5) * a * 0.62, a * 0.42); return; }' +
    ' float n = texture(nz, vec2(v.x * 0.31 + w.z * 0.13, clock * 0.012)).r, a = smoothstep(0.0, 0.25, v.x) * smoothstep(1.0, 0.75, v.x) * smoothstep(1.0, 0.25, v.y) * smoothstep(0.0, 0.12, v.y) * smoothstep(0.30, 0.62, n) * v.z * 2.5;' +
    ' o = vec4(beam.rgb * beam.a * a, 0.0); }';
  /* 仕上げ。
     1. ぼけは、画面の上下ではなく、人からの奥行きの差で決める。手前の草も奥の山もぼけ、人のいる帯だけがくっきりする（ミニチュアの写真に見える）
     2. 明るい所を少しにじませる  3. 明暗の差を少し強め、暗い所は青へ、明るい所は日の色へ寄せる  4. 四隅を落とす */
  var LAST_FS = HEAD + 'in vec2 v; out vec4 o; uniform sampler2D t, soft, deep; uniform vec2 lens; uniform vec3 low, gain; uniform float focus;' +
    'void main(){ vec3 a = texture(t, v).rgb, b = texture(soft, v).rgb; float z = texture(deep, v).r, e = lens.x * lens.y / (lens.y - z * (lens.y - lens.x)), d = e - focus;' +
    ' float k = d > 0.0 ? smoothstep(6.5, 21.0, d) : smoothstep(5.0, 11.0, -d) * 0.95; vec3 c = mix(a, b, k) + max(b - 0.60, vec3(0.0)) * 0.55;' +
    ' c = c * gain + low; c = clamp(c, 0.0, 1.4); c = c * (1.0 + c * 0.10) / (1.0 + c * 0.16); vec3 s = c * c * (3.0 - 2.0 * min(c, vec3(1.0))); c = mix(c, s, 0.34); float g = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(g), c, 1.12);' +
    ' vec2 q = (v - 0.5) * vec2(1.0, 0.9); o = vec4(c * (1.0 - smoothstep(0.10, 0.62, dot(q, q) * 1.5) * 0.62), 1.0); }';

  function mul(a, b) {
    var r = new Float32Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k];
    return r;
  }

  /* ===== 描く係 =====
     画面とは別の所で動く係（ekaki.js）を呼び、動きを作る事と、絵を描く事を頼む。men は [絵の係, 動きの係, もう1人の絵の係]。3人目は、計算の速い端末（6つ以上同時に計算できる）だけ。
     1つの動きは、1人がまとめて描く（desk）。前後のコマの下描きを使い回せるので、手分けして交互に描くより、ずっと速い。
     呼べない時（直接ダブルクリックで開いた時など）は、men が空のまま。その時は、舞台が自分で作って描く */
  var Crew = (function () {
    var men = [], load = [0, 0, 0], busy = [0, 0, 0], owe = {}, made = {}, desk = {}, flying = {}, came = [], book = [], sent = 0, hired = false, C;      // load 頼んである絵の数、busy 頼んである動きの数、owe 人ごとの、まだできていない動きの数
    /* 動きの大きい物は、全部のコマ（1秒60コマ）を見せる。ゆっくりな物（待機、短いつなぎ、敵が倒れる・起きる）だけ、1つおきにして置き場を空ける。
       steady は前後のコマも下描きするので、全部のコマを描いても、描く手間はほとんど増えない */
    var FULL = { walk: 1, run: 1, attack: 1, crit: 1, hurt: 1, move: 1 };
    function step(clip) { return FULL[clip.name] ? 1 : 2; }
    function thin(clip, i) { return i - i % step(clip); }
    /* 左向きの絵は、右向きの絵の裏返し。だから右向きの1枚だけを描き、左を向いている時は、切り取る左右を逆にして貼る（fill）。描く数も置き場も半分で済む。
       左向きの髪（ch.left）を別に描く人だけは、左向きも描く */
    function turn(ch, clip) { return !ch.left && /\|left$/.test(clip.key); }
    function keyOf(ch, clip, i) { return ch.name + '|' + (turn(ch, clip) ? clip.name + '|right' : clip.key) + '|' + i; }
    function clipOf(k) { return k.replace(/\|\d+$/, ''); }
    function free(n) { return men[n] && !(n === 1 && busy[1]); }
    function lanes() { var c = 0; for (var n = 0; n < 3; n++) if (free(n)) c++; return c; }
    function who(c) { var d = desk[c], b = 0; if (d && d.n && free(d.at)) return d.at; for (var n = 1; n < 3; n++) if (free(n) && load[n] < load[b]) b = n; desk[c] = { at: b, n: d ? d.n : 0 }; return b; }
    function hire() {
      if (hired) return; hired = true; if (!HERE || !/^https?:/.test(location.protocol)) return;
      for (var n = 0; n < (navigator.hardwareConcurrency >= 6 ? 3 : 2); n++) (function (n) {
        try { var m = new Worker(HERE + 'ekaki.js'); m.onmessage = function (e) { hear(n, e.data); }; m.onerror = function (e) { console.warn('絵を描く係が1人止まりました', e.message); lose(n); }; men[n] = m; } catch (e) { men[n] = null; }
      })(n);
      if (!men[0]) men = [];
    }
    /* 係が1人止まった時は、頼んだ物を全部忘れて、残りの係で頼み直す。絵の係がいなくなったら、舞台が自分で描く */
    function lose(n) { men[n] = null; if (!men[0]) { men.forEach(function (m) { if (m) m.terminate(); }); men = []; } load = [0, 0, 0]; busy = [0, 0, 0]; owe = {}; made = {}; desk = {}; flying = {}; book = []; sent = 0; }
    function hear(n, d) {
      if (d.clip) { if (busy[n] > 0) busy[n]--; if (owe[d.who] > 0) owe[d.who]--; Motion.give(CHARAS.filter(function (c) { return c.name === d.who; })[0], d.name, d.clip); men.forEach(function (m, j) { if (m && j !== n) m.postMessage(d); }); }      // できた動きは、自分でも覚え、ほかの係にも渡す
      else { if (flying[d.key] === 1) { sent--; load[n]--; var c = desk[clipOf(d.key)]; if (c && c.n) c.n--; } flying[d.key] = 2; came.push(d); if (C.more) C.more(); }
      read();
    }
    function ask(ch, clip, i, k) { flying[k] = 1; sent++; var c = clipOf(k), n = who(c); desk[c].n++; load[n]++; men[n].postMessage({ key: k, who: ch.name, name: clip.name, dir: turn(ch, clip) ? 'right' : clip.key.split('|')[1], i: i, st: step(clip) }); }
    function order(n, ch, name) { var k = ch.name + '|' + name; if (made[k] || Motion.has(ch, name)) return; made[k] = 1; busy[n]++; owe[ch.name] = (owe[ch.name] || 0) + 1; men[n].postMessage({ make: true, who: ch.name, name: name }); }
    /* 前もって頼む。list の人の、names の動きを、係で手分けして作り、できたら paint の絵も描き始める。野原を作っている間に済ませておくと、早く始められる。
       them は敵の動き。初めて出る敵をその場で描くと、画面が一瞬止まる（竜は1枚で30ミリ秒かかる）ので、出てくる絵だけは先に描いておく */
    function prepare(list, names, paint, them) {
      hire(); if (!men[0]) return; var on = men.map(function (m, i) { return m ? i : -1; }).filter(function (i) { return i >= 0; });
      list.forEach(function (ch, i) { names.forEach(function (n) { order(on[i % on.length], ch, n); }); }); (paint || []).forEach(function (n) { list.forEach(function (ch) { book.push([ch, n, 0]); }); });
      (them || []).forEach(function (n) { TEKI.forEach(function (t) { Motion.get(t, n, 'right'); book.push([t, n, 0]); }); });
    }
    /* 先に描く分を頼む。係の数だけの動きを並べて、それぞれの係に6枚ずつ持たせる。1つの動きずつ頼むと、1人に集まって、ほかの係が待つ */
    function read() {
      for (var j = 0, idle = 0, wide; book.length && idle < (wide = Math.min(lanes(), book.length)); j++) {
        var n = j % wide, q = book[n]; if (!Motion.has(q[0], q[1])) { idle++; continue; }
        var c = Motion.get(q[0], q[1], 'right'), k = keyOf(q[0], c, q[2]); if (load[who(clipOf(k))] >= 6) { idle++; continue; }
        idle = 0; if (!flying[k]) ask(q[0], c, q[2], k); q[2] += step(c); if (q[2] >= c.frames.length) book.splice(n, 1);
      }
    }
    return C = {
      hire: hire, prepare: prepare, lanes: lanes, ask: ask, step: step, thin: thin, turn: turn, keyOf: keyOf, clipOf: clipOf, more: null,
      get on() { return !!men[0]; }, get sent() { return sent; }, flying: function (k) { return flying[k]; },
      waiting: function (ch) { return owe[ch.name] > 0; }, painting: function () { return book.length > 0; },
      /* 描けた絵を全部受け取る */
      take: function (put) { if (!came.length) return; var l = came; came = []; l.forEach(function (d) { delete flying[d.key]; put(d); }); },
      /* 動きを1つ作る。もうできていれば true。係がいない時は、ms の間だけ自分で作る */
      make: function (ch, name, ms) { if (Motion.has(ch, name)) return true; if (!men[1]) return !!Motion.get(ch, name, 'right', ms); order(1, ch, name); return false; }
    };
  })();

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
    var land = prog(LAND_VS, LAND_FS), pool = prog(LAND_VS, WATER_FS), card = prog(CARD_VS, CARD_FS), blur = prog(FLAT_VS, BLUR_FS), last = prog(FLAT_VS, LAST_FS), air = prog(LAND_VS, AIR_FS);
    function tex(w, h, data, o) {
      o = o || {}; var t = { id: gl.createTexture(), w: w, h: h }, f = o.one ? gl.RED : o.two ? gl.RG : gl.RGBA;
      gl.bindTexture(gl.TEXTURE_2D, t.id); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.canvas);
      if (o.canvas) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.canvas); else gl.texImage2D(gl.TEXTURE_2D, 0, o.one ? gl.R8 : o.two ? gl.RG8 : gl.RGBA8, w, h, 0, f, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s, o.turn ? gl.REPEAT : gl.CLAMP_TO_EDGE); });
      return t;
    }
    function use(n, t) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t.id || t); }
    function buffer(a, kind) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, kind || gl.STATIC_DRAW); return b; }

    /* ===== 地形を三角形にする ===== */
    var F = Field, tops = [], walls = [], flats = [], airs = [], pack = F.pack(), rigid = Rittai.build(pack.at, TALL);
    function quad(list, a, b, c, d) { list.push.apply(list, a.concat(b, c, c, b, d)); }
    (function () {
      var GW = F.GW, T = F.top, C = F.CELL, i, j, k;
      for (j = 0; j < F.GD; j++) for (i = 0; i < GW;) {
        k = (j * GW + i) * 4; var a = T[k], b = T[k + 2], e = i + 1; while (e < GW && T[(j * GW + e) * 4] === a && T[(j * GW + e) * 4 + 2] === b) e++;
        var x0 = i / C, x1 = e / C, z0 = j / C, z1 = z0 + 1 / C, P = PPU;
        quad(tops, [x0, a, z0, x0 * P, z0 * P, 1], [x1, a, z0, x1 * P, z0 * P, 1], [x0, b, z1, x0 * P, z1 * P, 1], [x1, b, z1, x1 * P, z1 * P, 1]); i = e;
      }
      function wall(x0, z0, x1, z1, t0, t1, b0, b1, light, built) {      // t 上の端、b 下の端。下へ行くほど暗くする。built なら石積み
        var u0 = (x0 + z0) * PPU, u1 = u0 + Math.hypot(x1 - x0, z1 - z0) * PPU, v = built ? 128.5 : 0, dark = Math.max(0.52, 1 - (t0 - b0) * 0.17) * light;
        quad(walls, [x0, t0, z0, u0, v, light], [x1, t1, z1, u1, v, light], [x0, b0, z0, u0, v + (t0 - b0) * PPU, dark], [x1, b1, z1, u1, v + (t1 - b1) * PPU, dark]);
      }
      for (j = 0; j < F.GD; j++) for (i = 0; i < GW; i++) {
        k = (j * GW + i) * 4; var x = i / C, z = j / C, s = 1 / C, built = F.built(x + s / 2, z + s);
        if (j < F.GD - 1 && T[k + 2] - T[k + GW * 4] > 0.02) {
          var fall = F.FALLS.indexOf(z + s) >= 0 && F.waterAt(x + s / 2, z) > 0, cut = fall ? 0.2 : 0, rise = T[k + 2] - T[k + GW * 4]; wall(x, z + s, x + s, z + s, T[k + 2] - cut, T[k + 3] - cut, T[k + GW * 4], T[k + GW * 4 + 1], 0.96, built);
          /* 崖の縁から垂れる草。まっすぐな線を隠す */
          if (rise > 0.9 && !fall && z > 3 && (!built || F.hash(i >> 2, j + 5) > 0.55)) { var n = ['hangA', 'hangB', 'hangC'][Math.floor(F.hash(i >> 2, j + 17) * 2.99)], q = pack.at[n], o = q[0] + (i & 3) * 8, y1 = T[k + 2] + 0.02, y0 = y1 - q[3] / PPU; quad(flats, [x, y1, z + s + 0.05, o, q[1], 0.98], [x + s, y1, z + s + 0.05, o + 8, q[1], 0.98], [x, y0, z + s + 0.05, o, q[1] + q[3], 0.98], [x + s, y0, z + s + 0.05, o + 8, q[1] + q[3], 0.98]); }
        }
        if (i < GW - 1) { var r = k + 4; if (T[k + 1] - T[r] > 0.02 || T[k + 3] - T[r + 2] > 0.02) wall(x + s, z, x + s, z + s, T[k + 1], T[k + 3], T[r], T[r + 2], 0.46, built); }
        if (i > 0) { var l = k - 4; if (T[k] - T[l + 1] > 0.02 || T[k + 2] - T[l + 3] > 0.02) wall(x, z, x, z + s, T[k], T[k + 2], T[l + 1], T[l + 3], 0.99, built); }
      }
      /* 橋、飛び石、水草。草木と同じ1枚の絵から切り取る */
      function lay(n, x0, x1, z0, z1, y, light) { var q = pack.at[n]; quad(flats, [x0, y, z0, q[0], q[1], light], [x1, y, z0, q[0] + q[2], q[1], light], [x0, y, z1, q[0], q[1] + q[3], light], [x1, y, z1, q[0] + q[2], q[1] + q[3], light]); }
      F.BRIDGES.forEach(function (B, n) { for (x = B[0]; x < B[1] - 0.01; x += 2) { var w = Math.min(2, B[1] - x); for (var z = B[2]; z < B[3] - 0.01; z += 2) lay(B[1] - B[0] < 4 ? 'plankX' : 'plank', x, x + w, z, Math.min(B[3], z + 2), B[4], 1); } });
      for (i = 0; i < 1500; i++) { x = 80 + F.hash(i, 1) * 40; z = 62 + F.hash(i, 2) * 15; if (F.waterAt(x, z) > 0.7 && !F.bridge(x, z) && F.noise(x / 2.4, z / 2) > 0.60) lay('pad', x - 0.42, x + 0.42, z - 0.36, z + 0.36, F.WATER + 0.012 + i * 1e-5, 1); }
    })();
    function mesh(list) { var o = { n: list.length / 6, b: buffer(new Float32Array(list)) }; return o; }
    var ground = mesh(tops), cliff = mesh(walls), extra = mesh(flats), works = mesh(rigid.works), low = mesh(rigid.low.list), high = mesh(rigid.high.list), pond = (function () {
      var l = [], W = F.WATER, z, end = F.FALLS[F.FALLS.length - 1];
      quad(l, [46, W, end, 0, 0, 0], [126, W, end, 0, 0, 0], [46, W, F.D, 0, 0, 0], [126, W, F.D, 0, 0, 0]);
      for (z = 0; z < end; z++) { var y = F.base(z) + W, a = F.riverX(z), b = F.riverX(z + 1), r = F.riverR(z) + 1.2; quad(l, [a - r, y, z, 0, 0, 0], [a + r, y, z, 0, 0, 0], [b - r, y, z + 1, 0, 0, 0], [b + r, y, z + 1, 0, 0, 0]); }
      /* 滝。幅は、段の上の川の幅に合わせる。水面から水面まで落ちる */
      F.FALLS.forEach(function (R) {
        var c = F.riverX(R), a = c, b = c, hi = F.base(R - 1) + W, lo = F.base(R) + W; while (F.waterAt(a - 0.25, R - 0.3) > 0) a -= 0.25; while (F.waterAt(b + 0.25, R - 0.3) > 0) b += 0.25; a = Math.floor(a * 2) / 2; b = Math.ceil(b * 2) / 2;
        quad(l, [a, hi, R + 0.04, a, hi - lo, 1], [b, hi, R + 0.04, b, hi - lo, 1], [a, lo - 0.05, R + 0.16, a, 0, 1], [b, lo - 0.05, R + 0.16, b, 0, 1]);
        for (var i = 0; i < 4; i++) { var w = 2.6 + i * 0.5, x = c + (F.hash(i, 81) - 0.5) * 3, q = R + 0.5 + i * 0.55, top = lo + 2.6 + F.hash(i, 82) * 1.2; quad(airs, [x - w, top, q, 0, 0, 1], [x + w, top, q, 1, 0, 1], [x - w, lo, q, 0, 1, 1], [x + w, lo, q, 1, 1, 1]); }
      });
      return mesh(l);
    })();
    /* 木もれ日。上から下へ、右へ少し傾いた筋 */
    F.beams.forEach(function (b) { var y = F.height(b[0], b[1]), s = b[4] * 0.4; for (var i = 0; i < 2; i++) { var x = b[0] + (i - 0.5) * b[2] * 0.9, w = b[2] * (0.32 + i * 0.12), z = b[1] + i * 0.5; quad(airs, [x - w - 3.6, y + b[3], z, 0, 0, s], [x + w * 0.6 - 3.6, y + b[3], z, 1, 0, s], [x - w, y, z, 0, 1, s], [x + w, y, z, 1, 1, s]); } });
    airs = mesh(airs);

    /* ===== 草木を並べておく ===== */
    function cards(list) {
      var a = new Float32Array(list.length * 12);
      list.forEach(function (p, i) { var q = pack.at[p[0]]; a.set([p[1], F.height(p[1], p[2]) + (p[6] || 0) * TALL, p[2], p[3], q[2] / 2 / PPU, q[3] / PPU, 0, p[0] === 'lamp' ? 2 : 0, q[0], q[1], q[0] + q[2], q[1] + q[3]], i * 12); });
      return { n: list.length, b: buffer(a), z: list.map(function (p) { return p[2]; }) };
    }
    var rails = []; F.BRIDGES.forEach(function (B) { if (B[1] - B[0] < 4) return; for (var rx = B[0]; rx < B[1] - 0.1; rx += 2) [[B[2] + 0.05], [B[3] - 0.03]].forEach(function (z) { rails.push(['rail', Math.min(rx, B[1] - 2) + 1, z[0], 0]); }); });
    /* 木の葉は、奥行きの違う板に分ける。[絵, 横, 高さ, 奥行き]。前と後ろのかたまりが少しずつずれて動き、厚みが見える */
    var LEAVES = { oak: [['cOak', 0.75, 2.9, -0.7], ['cOak', -0.6, 1.8, 0.55]], elm: [['cElm', -0.6, 2.5, -0.6], ['cElm', 0.5, 1.6, 0.5]], ash: [['cAsh', 0.8, 3.0, -0.7], ['cAsh', -0.55, 2.0, 0.6]], gold: [['cGold', -0.7, 2.6, -0.6], ['cGold', 0.5, 1.65, 0.5]], amber: [['cAmber', 0.6, 2.3, -0.6], ['cAmber', -0.5, 1.45, 0.5]],
      great: [['greatC', 0, 0, 0], ['cGreat', -2.6, 5.0, -1.5], ['cGreat', 2.4, 5.6, -1.7], ['cGreat', -1.9, 3.5, 1.0], ['cGreat', 2.3, 3.9, 0.8]], blossom: [['blossomC', 0, 0, 0], ['cBlossom', 1.7, 3.2, -1.0], ['cBlossom', -1.8, 2.2, 0.7], ['cBlossom', 1.5, 2.5, 0.8]] };
    var plants = []; F.props.forEach(function (p) { if (!rigid.shown(p[0])) plants.push(p); (LEAVES[p[0]] || []).forEach(function (l, i) { var s = F.hash(Math.round(p[1] * 7), i + 3) > 0.5 && l[3] ? -1 : 1; plants.push([l[0], p[1] + l[1] * s, p[2] + l[3], p[3], 0, false, l[2] + (l[3] ? (F.hash(i + 5, Math.round(p[2] * 9)) - 0.5) * 0.7 : 0)]); }); }); plants.sort(function (a, b) { return a[2] - b[2]; });
    var all = F.props.concat(rails).sort(function (a, b) { return a[2] - b[2]; }), green = cards(plants), solid = cards(all.filter(function (p) { return p[5]; }));
    var mirror = cards(all.filter(function (p) { return p[0] === 'rail' && p[2] > F.FALLS[1] || pack.at[p[0]][3] > 20 && [[0, 0.6], [0, 1.6], [0, 3], [1.5, 1.5], [-1.5, 1.5]].some(function (o) { return p[2] > F.FALLS[1] && F.height(p[1], p[2]) < 1 && F.waterAt(p[1] + o[0], p[2] + o[1]) > 0; }); }));
    function first(a, z) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < z) lo = m + 1; else hi = m; } return lo; }

    var atlas = tex(0, 0, null, { canvas: pack.canvas }); atlas.w = pack.canvas.width; atlas.h = pack.canvas.height;
    var rough = tex(256, 256, null, { canvas: F.paintCliff(), turn: true }), soil = null;
    var fog = (function () { var a = new Uint8Array(4096), m = function (n) { return ((n % 8) + 8) % 8; }; for (var y = 0; y < 64; y++) for (var x = 0; x < 64; x++) { var s = 0, k = 0; [[8, 0.62], [4, 0.38]].forEach(function (o, e) { var u = x / o[0], v = y / o[0], t = 64 / o[0], i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); function h(a, b) { return F.hash(a % t + e * 40, b % t + 130); } s += ((h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q) * o[1]; }); a[y * 64 + x] = s * 255; } return tex(64, 64, a, { one: true, turn: true }); })();
    var shore = (function () { var a = new Uint8Array(F.FW * F.FD); for (var i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(255, (F.water[i] + 1) / 4 * 255)); return tex(F.FW, F.FD, a, { one: true }); })();
    var sunny = {}, bright = null;                               // 時刻ごとの、光の地図。1度作ったら取っておく
    function dawn(t) { bright = sunny[t] || (sunny[t] = tex(F.FW, F.FD, F.bake(TIMES[t].dir))); }

    /* ===== 人の絵の置き場 =====
       使うコマだけをその場で描いて1枚の大きな絵へ書き足し、いっぱいになったら、いちばん長く使っていない所へ上書きする */
    var BS = Pose.SIZE, SHEET = 4032, DEEP = 6144, MOST = 20, colorT = tex(SHEET, DEEP, null), normalT = tex(SHEET, DEEP, null, { two: true }), slots = [], place = {}, tick = 0, late = 0, drawn = 0;
    /* 置き場は、大きさの違う棚に分ける。1コマごとに、絵のある範囲だけを切り取って（まわりに1ドットの余白）、入る中で一番小さいますに置く。切り取った場所（ox, oy）は、ますに覚えておき、貼る時に元の位置へ戻す。
       数は、全員の全部のコマの大きさを数えて決めた。人は、体だけのコマの半分近くが 24×40 に入る。敵（k は 2。ドットが人の半分の大きさ）は、5種の絵がほぼ全部入る数。
       棚の広さが足りないと、描いた絵がすぐ捨てられて描き直しになり、動きが粗く見える。人や敵を足したら、info() の shelves（使った数/ますの数）と late を見る */
    var TOP = 0; function shelf(w, h, rows, k) { var c = Math.floor(SHEET / w), P = { list: [], w: w, h: h, k: k || 1, cols: c, top: TOP, max: c * rows }; TOP += h * rows; if (TOP > DEEP) throw Error('置き場の棚がはみ出した ' + TOP); return P; }
    var PEOPLE = [shelf(24, 40, 16), shelf(32, 40, 8), shelf(40, 40, 6), shelf(56, 48, 13), shelf(BS.w, BS.h, 3)],
      FOES = [shelf(84, 50, 6, 2), shelf(84, 84, 7, 2), shelf(84, 104, 6, 2), shelf(104, 92, 8, 2), shelf(122, 92, 3, 2), shelf(138, 114, 10, 2), shelf(162, 122, 3, 2)], home = {};
    function bounds(im) {                                     // 絵のある範囲 [左, 上, 幅, 高さ]
      var v = new Uint32Array(im.data.buffer, im.data.byteOffset, im.width * im.height), W = im.width, H = im.height, l = W, r = -1, t = -1, b = -1, x, y, i;
      for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) if (v[i]) { if (t < 0) t = y; b = y; if (x < l) l = x; if (x > r) r = x; }
      return r < 0 ? [0, 0, 1, 1] : [l, t, r - l + 1, b - t + 1];
    }
    var spent = 0, BUDGET = 5;                                  // 自分で描く時、1回の画面で使ってよい時間（ミリ秒）
    var hand = false, FLY = 7, urgent = [], turn = Crew.turn, thin = Crew.thin, keyOf = Crew.keyOf; Crew.hire(); hand = Crew.on;      // FLY は、係1人に1度に頼んでおく数。急ぎの物（今と、すぐ後のコマ）を先に、空いていれば、先の分も頼む
    function feed() { while (Crew.on && Crew.sent < FLY * Crew.lanes() && urgent.length) { var q = urgent.shift(); if (place[q[3]] === undefined && !Crew.flying(q[3])) Crew.ask(q[0], q[1], q[2], q[3]); } }
    Crew.more = function () { if (Crew.sent < 4 * Crew.lanes()) feed(); };
    /* 1コマを置き場に置く。空きが無ければ、一番長く使っていない所へ */
    function put(k, color, normal) {
      var W = color.width, H = color.height, S = W > BS.w ? FOES : PEOPLE, B = bounds(color), P = S[0], s; for (s = 1; s < S.length && (B[2] + 2 > P.w || B[3] + 2 > P.h); s++) P = S[s];
      var L = P.list, n = slots.length, w = P.w, h = P.h, sx = Math.max(0, Math.min(W - w, B[0] - 1)), sy = Math.max(0, Math.min(H - h, B[1] - 1)), x, y;
      if (L.length < P.max) { slots.push({ x: L.length % P.cols * w, y: P.top + Math.floor(L.length / P.cols) * h, w: w, h: h, k: P.k }); L.push(n); }
      else { n = L[0]; for (s = 1; s < L.length; s++) if (slots[L[s]].used < slots[n].used) n = L[s]; delete place[slots[n].key]; }
      var im = color, nm = normal; home[Crew.clipOf(k)] = P; if (w !== W) { im = new ImageData(w, h); nm = new Uint8Array(w * h * 2); for (y = 0; y < h; y++) { var a = ((y + sy) * W + sx); im.data.set(color.data.subarray(a * 4, (a + w) * 4), y * w * 4); nm.set(normal.subarray(a * 2, (a + w) * 2), y * w * 2); } }
      x = slots[n].x; y = slots[n].y; use(0, colorT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); use(0, normalT); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RG, gl.UNSIGNED_BYTE, nm);
      slots[n].key = k; slots[n].used = tick; slots[n].ox = sx + w / 2 - W / 2; slots[n].oy = H - sy; place[k] = n; drawn++; return n;
    }
    function take() { hand = Crew.on; Crew.take(function (c) { if (place[c.key] === undefined) put(c.key, new ImageData(new Uint8ClampedArray(c.color), BS.w * Math.sqrt(c.color.byteLength / 4 / BS.w / BS.h)), new Uint8Array(c.normal)); }); }
    function self(ch, clip, i, k) { var t = performance.now(), c = Pose.steady(ch, turn(ch, clip) ? Motion.get(ch, clip.name, 'right') : clip, i, Crew.step(clip)), m = c.normal.data, rg = new Uint8Array(m.length / 2); for (var a = 0, b = 0; a < m.length; a += 4) { rg[b++] = m[a]; rg[b++] = m[a + 1]; } var n = put(k, c.color, rg); spent += performance.now() - t; return n; }
    /* p は人か敵。まだ描けていないコマの時は、1つ前のコマをもう1回だけ見せて、待つ */
    function cell(ch, clip, i, p) {
      i = thin(clip, i); var k = keyOf(ch, clip, i), n = place[k]; tick++;
      if (hand && p) for (var j = 0, a = i, st = Crew.step(clip), m = clip.frames.length; j < 18 / st; j++) { var q = keyOf(ch, clip, a); if (place[q] === undefined && !Crew.flying(q)) urgent.push([ch, clip, a, q, j]); a = thin(clip, clip.loop ? (a + st) % m : Math.min(a + st, m - 1)); }      // これから使うコマも、一緒に頼んでおく
      if (n === undefined) { if (p && (hand || spent > BUDGET) && slots[p.slot] && slots[p.slot].key === p.slotKey) { slots[p.slot].used = tick; late++; return p.slot; } n = self(ch, clip, i, k); }
      slots[n].used = tick; if (p) { p.slot = n; p.slotKey = k; } return n;
    }
    function filled(P) { return P.list.length >= P.max * 0.94; }
    /* 手の空いた時に、これから使うコマを1つ描いておく。今は忙しければ false（後でもう1度頼む） */
    function ahead(ch, clip, i) {
      take(); var k = keyOf(ch, clip, i); if (thin(clip, i) !== i || place[k] !== undefined || Crew.flying(k) || filled(home[Crew.clipOf(k)] || PEOPLE[0])) return true;
      if (!hand) { self(ch, clip, i, k); return true; } if (Crew.sent >= 5 * Crew.lanes() || urgent.length) return false; Crew.ask(ch, clip, i, k); return true;
    }
    function forget() { slots = []; place = {}; PEOPLE.concat(FOES).forEach(function (P) { P.list = []; }); home = {}; }
    var one = buffer(new Float32Array(24 * MOST), gl.DYNAMIC_DRAW), full = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

    /* ===== 画面の大きさ ===== */
    var fb = {}, size = [0, 0], scale = 1, cam = { x: F.start[0], y: 0, z: F.start[1], view: 12, near: 1, far: 100 };
    function board(name, w, h, deep) {
      var o = fb[name]; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.d) gl.deleteTexture(o.d); }
      o = fb[name] = { t: tex(w, h, null).id, f: gl.createFramebuffer(), w: w, h: h }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
      if (deep) {      // 奥行きも絵として取っておく。仕上げで、ぼけの強さを決めるのに読む
        o.d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH24_STENCIL8, w, h);
        [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, o.d, 0);
      }
    }
    function resize() {
      var r = Math.min(window.devicePixelRatio || 1, MAXDPR, Math.sqrt(MAXDOT / Math.max(1, cv.clientWidth * cv.clientHeight))) * scale, w = Math.max(2, Math.round(cv.clientWidth * r)), h = Math.max(2, Math.round(cv.clientHeight * r));
      if (w === size[0] && h === size[1]) return;
      cv.width = w; cv.height = h; size = [w, h]; board('main', w, h, true); var bw = Math.ceil(w / 3), bh = Math.ceil(h / 3); board('a', bw, bh); board('b', bw, bh);
    }
    /* 見る場所。端では、地図の外が映らない所で止める */
    function aim(x, y, z) {
      var asp = cv.clientWidth / Math.max(1, cv.clientHeight), h = Math.max(V.low, Math.min(V.high, V.wide / asp)), w = h * asp / 2 + 1; cam.view = h;
      cam.x = w * 2 > F.W ? F.W / 2 : Math.max(w, Math.min(F.W - w, x)); cam.y = y; cam.z = Math.max(20, Math.min(F.D - h / 2 / Math.sin(V.pitch) - 1.5, z)); eye = camera();
    }
    var eye = null;
    function camera() {
      var asp = cv.clientWidth / Math.max(1, cv.clientHeight), f = 1 / Math.tan(V.fov / 2), dist = cam.view / 2 * f, n = Math.max(1, dist - 26), fr = dist + 70; cam.near = n; cam.far = fr;
      var P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]), c = Math.cos(V.pitch), s = Math.sin(V.pitch), ty = cam.y, tz = cam.z;
      return mul(P, new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, -cam.x, -(c * ty - s * tz), -(s * ty + c * tz) - dist, 1]));
    }
    function project(x, y, z) { var m = eye, q = [0, 1, 3].map(function (i) { return m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]; }); return [q[0] / q[2], q[1] / q[2], q[2]]; }
    /* 舞台の中の場所 [横, 地面からの高さ, 奥行き] を、画面の左上から数えた場所に直す。3つ目は、そこでの1ドットの大きさ */
    function screen(p) { var g = F.height(p[0], p[2]), q = project(p[0], g + p[1] * TALL, p[2]); return [(q[0] + 1) / 2 * cv.clientWidth, (1 - q[1]) / 2 * cv.clientHeight, cv.clientWidth / 2 * eye[0] / q[2] / PPU]; }
    /* 画面の場所 → 地面の場所。目から延ばした線を少しずつ進め、地面に当たった所を返す */
    function pick(px, py) {
      var asp = cv.clientWidth / cv.clientHeight, t = Math.tan(V.fov / 2), u = (px / cv.clientWidth * 2 - 1) * t * asp, v = (1 - py / cv.clientHeight * 2) * t, c = Math.cos(V.pitch), s = Math.sin(V.pitch), dist = cam.view / 2 / t;
      var o = [cam.x, cam.y + s * dist, cam.z + c * dist], d = [u, v * c - s, -v * s - c], k = (o[1] - 6) / -d[1], x, z;
      for (var i = 0; i < 500; i++, k += 0.12) { x = o[0] + d[0] * k; z = o[2] + d[2] * k; if (o[1] + d[1] * k <= F.height(x, z)) break; }
      return [Math.max(5.2, Math.min(F.W - 5.2, x)), Math.max(15.2, Math.min(76.8, z))];
    }

    /* ===== 1コマ描く ===== */
    var time = 'day', clock = 0;
    var L = new Float32Array(LAMPS * 4), lampX = 1e9, lampZ = 1e9, lampList = F.lamps.slice();
    function off(a) { return Math.hypot(a[0] - lampX, a[2] - lampZ); }
    function lights() {
      if (Math.abs(cam.x - lampX) + Math.abs(cam.z - lampZ) > 0.5) { lampX = cam.x; lampZ = cam.z; lampList.sort(function (a, b) { return off(a) - off(b); }); }      // 近い順に並べ直すのは、見る場所が動いた時だけ
      for (var i = 0; i < LAMPS; i++) { var p = lampList[i], last = lampList[LAMPS] ? off(lampList[LAMPS]) : 99; L[i * 4] = p[0]; L[i * 4 + 1] = p[1]; L[i * 4 + 2] = p[2]; L[i * 4 + 3] = Math.max(0, Math.min(1, (last - off(p)) / 3)); }      // 次に近い明かりと入れ替わる所では、0 になっている。だから、急に消えない
    }
    /* 画面に入る人と敵。入れ物は使い回す */
    var data = new Float32Array(24 * MOST), all = [];
    function byDepth(p, q) { return p.z - q.z; }
    function fill(at, p, y, c, foot, glow) { data[at] = p.x; data[at + 1] = y; data[at + 2] = p.z; var s = slots[c], u = PPU * s.k; data[at + 3] = s.ox / u; data[at + 4] = s.w / 2 / u; data[at + 5] = s.oy / u - foot / PPU; data[at + 6] = (s.oy - s.h) / u - foot / PPU; data[at + 7] = glow; data[at + 8] = s.x; data[at + 9] = s.y; data[at + 10] = s.x + s.w; data[at + 11] = s.y + s.h; if (turn(p.ch, p.clip)) { data[at + 3] = -s.ox / u; data[at + 8] = s.x + s.w; data[at + 10] = s.x; } }
    function common(p, T) {
      gl.useProgram(p.p); var u = p.u;
      gl.uniformMatrix4fv(u.vp, false, eye); gl.uniform3fv(u.amb, T.amb); gl.uniform3fv(u.sun, T.sun); gl.uniform3fv(u.far, T.far); gl.uniform4fv(u.lamps, L); gl.uniform1f(u.glow, T.glow);
      gl.uniform1f(u.fogZ, cam.z); gl.uniform1f(u.clock, clock); gl.uniform1f(u.cloud, T.cloud); gl.uniform1i(u.nz, 3); gl.uniform1i(u.lm, 4); gl.uniform2f(u.area, F.W, F.D); if (u.t) gl.uniform1i(u.t, 0);
    }
    function shape(m, t) { if (t) { use(0, t); gl.uniform2f(land.u.size, t.w, t.h); } gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    function solids(m, k, z0, z1) { var a = k.from[first(k.z, z0)], b = k.from[first(k.z, z1)]; if (b <= a) return; gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, a, b - a); }
    function row(b, from, to) { if (to <= from) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); for (var i = 0; i < 3; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, from * 48 + i * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from); }
    function sheet(t, round) { use(0, t); gl.uniform2f(card.u.size, t.w, t.h); gl.uniform1f(card.u.round, round ? 1 : 0); }

    /* list は人と敵の一覧。1人は { ch, clip, frame, x, y 地面からの高さ, z }。at は見る場所の真ん中 { x, z }。画面に入る物だけを描く */
    var heads = new Float32Array(HERO * 3);
    function render(list, at, dt) {
      render.list = list; render.at = at; resize(); spent = 0; urgent.length = 0; take(); if (!bright) dawn(time); clock += dt; if (clock > 3600) clock -= 3600; lights();
      var T = TIMES[time], foot = BS.h - 1 - Dot.FOOT - BS.oy, half = cam.view / 2 / Math.sin(V.pitch), z0 = cam.z - half * 1.6 - 4, z1 = cam.z + half + 9;
      /* 場所は1ドット単位に丸めない。丸めると、歩くたびに体だけが細かく震えて見える（ドットの境目は CRISP がきれいに保つ） */
      var a = green.z, from = first(a, z0), to = first(a, z1), side = cam.view * size[0] / size[1] / 2 + 3;
      /* 奥にいる順に並べ、草木と交互に描く。one の前半が姿、後半が影（地面に置く） */
      all.length = 0; for (var k = 0; k < list.length && all.length < MOST; k++) { var f = list[k]; if (Math.abs(f.x - cam.x) < side && f.z > z0 && f.z < z1) all.push(f); }
      all.sort(byDepth); var N = all.length;
      for (k = 0; k < N; k++) { f = all[k]; var c = cell(f.ch, f.clip, f.frame, f); f.ground = F.tread(f.x, f.z); fill(k * 12, f, f.ground + (f.y || 0), c, foot, T.self); fill((N + k) * 12, f, f.ground, c, foot, T.self); }
      urgent.sort(function (a, b) { return a[4] - b[4]; }); feed(); gl.bindBuffer(gl.ARRAY_BUFFER, one); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, 24 * N);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb.main.f); gl.viewport(0, 0, size[0], size[1]); gl.stencilMask(255); gl.depthMask(true); gl.clearColor(T.far[0], T.far[1], T.far[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      use(3, fog); use(4, bright); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 0); } gl.disableVertexAttribArray(2);

      common(land, T); shape(ground, soil); shape(cliff, rough);
      /* 水。塗った所に印を付け、映った姿はその中だけに描く */
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 128, 128); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      common(pool, T); use(2, shore); gl.uniform1i(pool.u.shore, 2); gl.uniform2f(pool.u.size, F.W, F.D); gl.uniform3fv(pool.u.deep, T.water); gl.uniform3fv(pool.u.shine, T.shine); gl.uniform2f(pool.u.falls, F.FALLS[0], F.FALLS[1]); shape(pond);

      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(2); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 1);
      common(card, T); var u = card.u;
      /* 味方の、画面の中の場所。手前の木を、そのまわりだけ透かす */
      heads.fill(-9999); var hn = 0; all.forEach(function (p) { if (p.ch.monster || hn >= HERO) return; var s = project(p.x, p.ground + 1.1 * TALL, p.z); heads[hn * 3] = (s[0] + 1) / 2 * size[0]; heads[hn * 3 + 1] = (s[1] + 1) / 2 * size[1]; heads[hn * 3 + 2] = p.z; hn++; });
      for (k = hn; k < HERO; k++) heads[k * 3 + 2] = 9999; var focus = project(at.x, F.height(at.x, at.z) + 1, at.z)[2];
      gl.uniform1i(u.nt, 1); use(1, normalT); gl.uniform1f(u.wet, F.WATER); gl.uniform1f(u.tall, TALL); gl.uniform2f(u.dir, T.dir[0], T.dir[1]); gl.uniform1f(u.night, T.glow > 1 ? 1 : 0); gl.uniform3fv(u.sunDir, T.from); gl.uniform3fv(u.tint, T.water);
      gl.uniform1f(u.front, at.z - 6); gl.uniform3fv(u.spots, heads); gl.uniform1f(u.hole, size[1] / cam.view * 1.9);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.stencilFunc(gl.EQUAL, 128, 128); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.uniform1i(u.mode, 2);
      sheet(atlas); row(mirror.b, first(mirror.z, z0), first(mirror.z, z1)); sheet(colorT, true); all.forEach(function (p, i) { if (p.ground < 1) row(one, i, i + 1); });
      gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);

      gl.disable(gl.BLEND); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 0); gl.disableVertexAttribArray(2); gl.useProgram(land.p); shape(extra, atlas);
      /* 立体。画面に入る奥行きの分だけを描く */
      shape(works, atlas); solids(low, rigid.low, z0, z1); gl.uniform3fv(land.u.spots, heads); gl.uniform1f(land.u.hole, size[1] / cam.view * 1.9); gl.uniform1f(land.u.grain, Math.max(1, Math.round(size[1] / 620))); solids(high, rigid.high, z0, z1); gl.uniform1f(land.u.hole, 0); gl.enable(gl.BLEND);
      /* 影: 同じ絵を地面に寝かせる。重なった所が二重に暗くならないよう、1画素1回だけ塗る */
      gl.enableVertexAttribArray(2); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 1); gl.useProgram(card.p);
      gl.enable(gl.STENCIL_TEST); gl.stencilMask(127); gl.stencilFunc(gl.EQUAL, 0, 127); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.uniform1i(u.mode, 1); gl.uniform1f(u.dark, T.shadow);
      sheet(colorT); row(one, N, 2 * N);
      sheet(atlas); row(solid.b, first(solid.z, z0 + 4), first(solid.z, z1)); gl.disable(gl.STENCIL_TEST); gl.depthMask(true);

      gl.uniform1i(u.mode, 0); all.forEach(function (p, i) { var m = Math.max(from, first(a, p.z)); if (m > from) { sheet(atlas); row(green.b, from, m); from = m; } sheet(colorT, true); row(one, i, i + 1); }); sheet(atlas); row(green.b, from, to);
      /* 空気。光は足すだけ、霧はうすく重ねる。奥行きは調べるが、書きこまない */
      gl.depthMask(false); for (i = 0; i < 3; i++) gl.vertexAttribDivisor(i, 0); gl.disableVertexAttribArray(2); gl.useProgram(air.p); gl.uniformMatrix4fv(air.u.vp, false, eye); gl.uniform4fv(air.u.beam, T.beam); gl.uniform3fv(air.u.amb, T.amb); gl.uniform1f(air.u.clock, clock); gl.uniform1i(air.u.nz, 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, airs.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, airs.n); gl.depthMask(true);

      /* ぼかし。3分の1の大きさで横と縦に1回ずつ、もう1回重ねて広げる */
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribDivisor(0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.useProgram(blur.p); gl.uniform1i(blur.u.t, 0); gl.viewport(0, 0, fb.a.w, fb.a.h);
      var px = fb.a.h / 620; [['a', 'main', px, 0], ['b', 'a', 0, px], ['a', 'b', px * 2, 0], ['b', 'a', 0, px * 2]].forEach(function (p) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb[p[0]].f); use(0, fb[p[1]].t); gl.uniform2f(blur.u.step, p[2] / fb.a.w, p[3] / fb.a.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size[0], size[1]); gl.useProgram(last.p); use(0, fb.main.t); use(1, fb.b.t); gl.uniform1i(last.u.t, 0); gl.uniform1i(last.u.soft, 1); gl.uniform1i(last.u.deep, 2); use(2, fb.main.d); gl.uniform2f(last.u.lens, cam.near, cam.far); gl.uniform1f(last.u.focus, focus); gl.uniform3fv(last.u.low, T.low); gl.uniform3fv(last.u.gain, T.gain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /* 遅い端末では、描く細かさを1段ずつ下げる（一番下でも 0.64）。
       ただし、画面がゆっくりなだけで、描く仕事そのものは速く終わっている時がある（電池の節約で、端末の側が回数を減らしている時）。
       その時に細かさを下げても、ぼやけるだけで速くならない。だから、下げる前に1回だけ、描き終わるまでの時間を実際に測る */
    var sum = 0, count = 0, fixed = false, probe = new Uint8Array(4);
    function cost() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe); var t = performance.now(); if (render.list) render(render.list, render.at, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe); return performance.now() - t; }
    function pace(ms) {
      if (fixed) return; sum += ms; if (++count < 60) return; var a = sum / count; sum = count = 0; if (a < 21) return;
      if (cost() < 11 || scale < 0.7) fixed = true; else scale *= 0.8;
    }

    function again() { sum = count = 0; fixed = false; }
    var api = { render: render, aim: aim, pick: pick, screen: screen, pace: pace, again: again, forget: forget, ahead: ahead, lanes: Crew.lanes, make: Crew.make, time: function (t) { time = t; dawn(t); }, info: function () { return { size: size.slice(), scale: scale, cards: green.n, kept: slots.length, shelves: PEOPLE.concat(FOES).map(function (P) { return P.list.length + '/' + P.max; }), crew: Crew.lanes(), drawn: drawn, late: late, sent: Crew.sent, alone: !hand, spent: spent, seen: all.length, triangles: (ground.n + cliff.n + extra.n) / 3 }; } };
    /* 地面を塗る間も画面が固まらないよう、少しずつ進める */
    var paint = new Uint8Array(F.W * F.D * PPU * PPU * 4), job = F.paintGround(paint);
    (function go() {
      var end = performance.now() + 24, r; do r = job.next(); while (!r.done && performance.now() < end);
      if (!r.done) { tell(r.value); setTimeout(go, 0); return; }
      soil = tex(F.W * PPU, F.D * PPU, paint); paint = null; resize(); aim(F.start[0], 1, F.start[1]); tell(1); ready(api);
    })();
    return api;
  }
  return { start: start, prepare: Crew.prepare, waiting: Crew.waiting, painting: Crew.painting, V: V };
})();
