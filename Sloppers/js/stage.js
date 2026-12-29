/* HD-2D の舞台。立体の地面にドット絵の板を立て、光・影・水・ぼかしを掛けて見せる。ここは描くだけ。
   大地は daichi.js が持つ区画（32×32）ごとに描く。誰がどう動くかは tabi.js、技の光は kouka.js。

   軽くする工夫
     ・草木は1枚の絵に詰め、見えている区画の分を奥から手前へ並べて、1つの束にして置いておく。区画が増減した時だけ並べ直す
     ・ぼかしは縦横3分の1の絵で作り、最後に混ぜる
     ・描く細かさに上限を付け、それでも遅い端末では、測りながら自動で下げる
     ・人と敵のコマは、描いた物を大きな1枚に取っておく。敵の色ちがいは、同じ絵の色だけを回して見せる
     ・1コマごとに新しい入れ物を作らない
   場所の数字が大きくなると、画面の計算が荒くなる。だから、924 ごとに区切った原点（org）から数え直した数だけを渡す */
var Stage = (function () {
  'use strict';
  var HERE = document.currentScript && document.currentScript.src.replace(/[^\/]*$/, '');
  var PPU = 16, C = Chiri.C, SPAN = 924, PAD = C + 2;
  /* 見下ろす角度、画角、横に必ず見える幅、縦に見える高さの下限と上限 */
  var V = { pitch: 28 * Math.PI / 180, fov: 20 * Math.PI / 180, wide: 15.2, low: 15.6, high: 24 };
  var TALL = 1 / Math.cos(V.pitch), MAXDPR = 2, MAXDOT = 1.3e6, LAMPS = 4, HERO = 9;
  var TIMES = [
    { amb: [0.44, 0.50, 0.64], sun: [0.68, 0.60, 0.40], dir: [0.62, -0.46], from: [-0.55, 0.58, 0.60], shadow: 0.44, glow: 0.05, self: 0.10, far: [0.60, 0.76, 0.84], wet: 1.0, shine: [0.80, 0.95, 0.96], cloud: 0.30, beam: [1.00, 0.94, 0.70, 0.20], low: [-0.012, 0.000, 0.020], gain: [1.05, 1.02, 0.97] },
    { amb: [0.42, 0.39, 0.55], sun: [0.66, 0.50, 0.31], dir: [1.25, -0.34], from: [-0.88, 0.25, 0.40], shadow: 0.46, glow: 0.8, self: 0.12, far: [0.90, 0.58, 0.44], wet: 0.9, shine: [1.00, 0.78, 0.52], cloud: 0.22, beam: [1.00, 0.66, 0.32, 0.26], low: [0.010, -0.006, 0.026], gain: [1.04, 1.00, 0.96] },
    { amb: [0.27, 0.35, 0.58], sun: [0.15, 0.20, 0.31], dir: [0.50, -0.40], from: [-0.55, 0.58, 0.60], shadow: 0.36, glow: 2.1, self: 0.26, far: [0.08, 0.12, 0.26], wet: 0.42, shine: [0.46, 0.62, 0.90], cloud: 0.18, beam: [0.50, 0.68, 1.00, 0.10], low: [-0.004, 0.000, 0.024], gain: [1.00, 1.01, 1.08] }
  ];
  /* 地方ごとの空気。amb・sun は明るさに掛ける色、far は遠くの色とその強さ、glow は明かりの足し分 */
  var AIRS = [
    { amb: [1, 1, 1], sun: [1, 1, 1], far: [0.6, 0.76, 0.84, 0], glow: 0 },
    { amb: [1.04, 1.04, 1.02], sun: [1.10, 1.08, 1.0], far: [0.66, 0.84, 0.92, 0.4], glow: 0 },
    { amb: [1.06, 1.0, 0.98], sun: [1.08, 1.0, 0.94], far: [0.92, 0.78, 0.76, 0.35], glow: 0.1 },
    { amb: [0.98, 1.02, 0.96], sun: [1.02, 1.0, 0.9], far: [0.74, 0.80, 0.72, 0.5], glow: 0.2 },
    { amb: [0.94, 0.98, 1.06], sun: [0.86, 0.88, 0.94], far: [0.86, 0.91, 0.97, 0.7], glow: 0.35 },
    { amb: [0.72, 0.86, 0.90], sun: [0.36, 0.40, 0.42], far: [0.20, 0.31, 0.35, 0.86], glow: 1.5 },
    { amb: [1.04, 0.98, 0.90], sun: [1.20, 1.10, 0.96], far: [0.93, 0.79, 0.58, 0.7], glow: 0 },
    { amb: [1.05, 0.99, 1.01], sun: [1.02, 0.98, 0.96], far: [0.97, 0.82, 0.80, 0.6], glow: 0.35 },
    { amb: [0.96, 0.82, 0.76], sun: [0.74, 0.54, 0.44], far: [0.36, 0.20, 0.17, 0.85], glow: 1.3 },
    { amb: [0.96, 0.99, 0.98], sun: [0.98, 0.94, 0.84], far: [0.72, 0.74, 0.70, 0.6], glow: 0.4 },
    { amb: [0.80, 0.78, 1.0], sun: [0.40, 0.44, 0.62], far: [0.17, 0.15, 0.30, 0.9], glow: 1.4 },
    { amb: [0.78, 0.82, 0.96], sun: [1.12, 1.12, 1.16], far: [0.05, 0.06, 0.12, 0.95], glow: 0.6 }
  ];

  /* どの描き方でも使う、光と霧の式。場所は org からの長さ */
  var LIGHT = 'uniform vec3 amb, sun, far, tw; uniform vec4 lamps[' + LAMPS + ']; uniform float glow, fogZ, clock, cloud; uniform sampler2D nz;' +
    'float shade(vec2 g){ float c = texture(nz, (g + clock * vec2(0.55, 0.18)) / 44.0).r; return 1.0 - cloud * (1.0 - smoothstep(0.40, 0.56, c)); }' +
    'float lamp(vec3 w){ float s = 0.0; for (int i = 0; i < ' + LAMPS + '; i++) { vec3 d = lamps[i].xyz - w; s += lamps[i].w / (1.0 + dot(d, d) * 0.17); } s *= glow; return s / (1.0 + s * 0.38); }' +
    'vec3 mist(vec3 c, float z, float a){ return mix(c, far * a, smoothstep(8.0, 34.0, fogZ - z) * 0.86); }';
  var LAMPC = 'vec3(1.0, 0.68, 0.34)';
  var CRISP = 'vec2 crisp(vec2 q){ vec2 s = floor(q + 0.5); return s + clamp((q - s) / max(fwidth(q), vec2(1e-5)), -0.5, 0.5); }';
  var HEAD = '#version 300 es\nprecision highp float; precision highp int;';

  var LAND_VS = HEAD + 'layout(location=0) in vec3 p; layout(location=1) in vec3 uv; uniform mat4 vp; uniform vec2 at; out vec3 v, w; out vec2 g; void main(){ v = uv; g = p.xz; w = p + vec3(at.x, 0.0, at.y); gl_Position = vp * vec4(w, 1.0); }';
  var LAND_FS = HEAD + 'in vec3 v, w; in vec2 g; out vec4 o; uniform sampler2D t, lm; uniform vec2 size; uniform vec3 spots[' + HERO + ']; uniform float hole, grain;' + LIGHT + CRISP +
    'vec2 lit(vec2 g){ vec4 q = texture(lm, (g + 1.0) / ' + PAD + '.0); return vec2(dot(q.rgb, tw), q.a); }' +
    'void main(){ if (hole > 0.0) { float m = 9.0; for (int i = 0; i < ' + HERO + '; i++) if (w.z > spots[i].z + 0.3) m = min(m, distance(gl_FragCoord.xy, spots[i].xy) / hole); ivec2 e = ivec2(gl_FragCoord.xy / grain) & 1; float a = mix(0.10, 1.0, smoothstep(0.55, 1.0, m)); if (a < (float((e.x ^ e.y) * 2 + e.y) + 0.5) / 4.0) discard; }' +
    ' vec4 c = texture(t, crisp(v.xy) / size); if (c.a < 0.5) discard; vec3 n = normalize(cross(dFdx(w), dFdy(w)) + vec3(0.0, 1e-6, 0.0)); vec2 q = lit(g + (abs(n.y) < 0.8 ? n.xz * 0.35 : vec2(0.0))); if (n.y < 0.5) q = max(q, vec2(0.22, 0.80)); vec3 l = amb * q.g * mix(1.0, v.z, 0.7) + sun * shade(w.xz) * q.r * v.z + ' + LAMPC + ' * lamp(w);' +
    // 光の強さが 1.5 を超える面は、窓や看板。地面の絵の濃さが 0.745 の所は、溶けた岩。どちらも自分で光る
    ' if (v.z > 1.5) l = vec3(0.92 + min(glow, 2.0) * 0.16); if (abs(c.a - 0.745) < 0.03) l = vec3(1.12);' +
    ' o = vec4(mist(min(c.rgb * l, vec3(1.15)), w.z, 1.0), 1.0); }';

  /* 水。色は区画ごとに、地方の色を混ぜて頂点に持たせてある。赤が 1 を超える所は、溶けた岩の川 */
  var WATER_FS = HEAD + 'in vec3 v, w; in vec2 g; out vec4 o; uniform sampler2D shore, lm; uniform vec3 shine; uniform float wet;' + LIGHT +
    'void main(){ vec2 k2 = (floor(g * 16.0) + 0.5) / 16.0, gg = w.xz + k2 - g; float d = texture(shore, (k2 + 1.0) / ' + PAD + '.0).r * 4.0 - 1.0; vec4 ql = texture(lm, (k2 + 1.0) / ' + PAD + '.0); vec2 qq = vec2(dot(ql.rgb, tw), ql.a); float k = shade(gg) * qq.r, hot = smoothstep(0.9, 1.3, v.r);' +
    ' vec3 deep = v * mix(wet, 1.0, hot);' +
    ' if (d < 0.0) { o = vec4(mist(vec3(0.27, 0.20, 0.15) * mix(vec3(1.0), v * 2.2, 0.3) * (amb + sun * 0.6) * (d < -0.10 ? 1.25 : 0.8), w.z, 1.0), 1.0); return; }' +
    ' float s = mix(1.0, 0.3, hot), a = texture(nz, vec2(gg.x / 7.0 + clock * 0.010 * s, gg.y / 2.2 - clock * 0.075 * s)).r, b = texture(nz, vec2(gg.x / 4.0 - clock * 0.017 * s, gg.y / 1.5 - clock * 0.11 * s + 0.4)).r;' +
    ' vec3 c = mix(deep * 1.7, deep, smoothstep(0.0, 1.6, d)) * (0.66 + 0.34 * k) * mix(0.8, 1.0, qq.g); float l = a * 0.6 + b * 0.4; vec3 sh = mix(shine, v * 1.5 + 0.25, 0.42);' +
    ' c = mix(c, sh, step(0.58, l) * 0.13 + step(0.66, l) * 0.42 * (0.25 + 0.75 * k));' +
    ' float f = 0.10 + 0.07 * sin(clock * 1.3 + a * 9.0); if (d < f) c = mix(c, sh, 0.75); else if (d > f + 0.16 && d < f + 0.24 && b > 0.45) c = mix(c, sh, 0.35);' +
    ' c += ' + LAMPC + ' * lamp(w) * 0.35; vec3 h = l < 0.40 ? vec3(0.26, 0.09, 0.07) : l < 0.46 ? vec3(0.62, 0.17, 0.07) : l < 0.60 ? vec3(0.95, 0.40, 0.11) : vec3(1.0, 0.68, 0.26); c = mix(c, h, hot); o = vec4(mist(c, w.z, 1.0), 1.0); }';

  /* 立てた板。1枚につき、場所・大きさ・絵の切り取り・光・色を1組だけ渡す。mode 0 板 / 1 地面の影 / 2 水に映った姿 */
  var CARD_VS = HEAD + 'layout(location=0) in vec4 at; layout(location=1) in vec4 box; layout(location=2) in vec4 cut; layout(location=3) in vec4 sky; layout(location=4) in vec4 dye; uniform mat4 vp; uniform int mode; uniform vec3 tw; uniform vec2 dir; uniform float clock, wet, tall, night, front; uniform vec4 lamps[' + LAMPS + '];' +
    'out vec2 v; out vec3 w; flat out vec3 base; flat out float self; flat out vec2 lt; flat out float side; flat out vec4 tone; out float gap, str;' +
    'void main(){ tone = dye; side = cut.z < cut.x ? -1.0 : 1.0; float s = float(gl_VertexID & 1) * 2.0 - 1.0, u = float(gl_VertexID >> 1), y = mix(box.y, box.z, u); str = 1.0; gap = 9.0;' +
    ' v = vec2(mix(cut.x, cut.z, s * 0.5 + 0.5), mix(cut.y, cut.w, u)); vec3 p = at.xyz;' +
    ' bool who = box.w > 0.01 && box.w < 1.5; float wide = s * box.x + (who ? at.w : 0.0), sway = who ? 0.0 : at.w * (1.0 - u) * (sin(clock * 1.25 + at.x * 0.55 + at.z * 0.3) * 0.6 + sin(clock * 2.9 + at.x * 1.7) * 0.4) * 0.11;' +
    ' if (mode == 1) { vec2 d = dir; if (night > 0.0) { float m = 1e9; vec2 b = vec2(0.0); for (int i = 0; i < ' + LAMPS + '; i++) { vec2 q = at.xz - lamps[i].xz; float r = dot(q, q); if (lamps[i].w > 0.0 && r < m) { m = r; b = q; } }' +
    '   if (m < 90.0) { float r = max(0.4, sqrt(m)); d = mix(dir, b / r * 0.9, night); str = mix(1.0, 0.25 + 0.75 / (1.0 + m * 0.06), night); } }' +
    '  p += vec3(wide + d.x * y + sway, 0.03, -d.x * d.y * 0.35 * wide + d.y * y); }' +
    ' else { p.x += wide + sway; p.y += y * tall; if (mode == 2) p.y = 2.0 * wet - p.y; }' +
    ' w = p; base = at.xyz; self = box.w; gl_Position = vp * vec4(p, 1.0); lt = vec2(dot(sky.xyz, tw), sky.w); if (who) lt = vec2(mix(0.30, 1.0, lt.x), mix(0.86, 1.0, lt.y));' +
    ' if (mode == 0) { gl_Position.z -= 0.0012 * gl_Position.w; if (!who && box.y > 1.4 && box.x > 0.5 && at.z > front) gap = 0.0; } }';
  var CARD_FS = HEAD + 'in vec2 v; in vec3 w; flat in vec3 base; flat in float self; flat in vec2 lt; flat in float side; flat in vec4 tone; in float gap, str; out vec4 o; uniform sampler2D t, nt; uniform vec2 size; uniform vec3 spots[' + HERO + ']; uniform vec3 sunDir, tint; uniform float dark, round, hole; uniform int mode;' + LIGHT + CRISP +
    /* 色を回す。tone は [色相 0〜1, あざやかさ, 明るさ, 状態の色 -1〜1（負が赤、正が青）] */
    'vec3 dyed(vec3 c){ if (tone.x != 0.0 || tone.y != 1.0) { float a = tone.x * 6.28318, s = sin(a), k = cos(a), g = dot(c, vec3(0.3333)); vec3 e = c - g; vec3 r = e * k + cross(vec3(0.57735), e) * s; c = max(vec3(0.0), g + r * tone.y); } c *= tone.z; if (tone.w > 0.0) c = mix(c, vec3(0.55, 0.80, 1.0) * (0.35 + dot(c, vec3(0.33))), tone.w); if (tone.w < 0.0) c = mix(c, vec3(1.0, 0.45, 0.25) * (0.35 + dot(c, vec3(0.33))), -tone.w); return c; }' +
    'void main(){ vec2 q = v; if (mode == 2) q.x += floor(sin(floor(w.y * 16.0) * 0.9 + clock * 2.2) * 0.9 + 0.5);' +
    ' vec4 c = texture(t, crisp(q) / size); if (mode == 1) { if (c.a < 0.5) discard; o = vec4(0.05, 0.04, 0.12, 1.0) * dark * str; return; }' +
    ' if (c.a < 0.03) discard; float ks = 1.0, kl = 1.0;' +
    ' if (round > 0.5) { c.rgb = dyed(c.rgb); c.rgb = min(c.rgb, vec3(c.a)); vec2 e = texelFetch(nt, ivec2(clamp(floor(v), vec2(0.0), size - 1.0)), 0).xy * 2.0 - 1.0; vec3 n = vec3(e.x * side, -e.y, sqrt(max(0.0, 1.0 - dot(e, e)))); vec3 d = normalize(lamps[0].xyz - w); d = normalize(vec3(d.xy, max(d.z, 0.35)));' +
    '  ks = floor((0.55 + 0.75 * max(0.0, dot(n, sunDir))) * 10.0 + 0.5) / 10.0; kl = floor((0.30 + 1.25 * max(0.0, dot(n, d))) * 7.0 + 0.5) / 7.0; }' +
    ' vec3 l = amb * lt.y * (round > 0.5 ? 1.16 : 1.0) + sun * ks * lt.x * shade(base.xz) * (round > 0.5 ? 1.0 : mix(0.72, 1.12, smoothstep(0.0, 4.0, w.y - base.y))) + ' + LAMPC + ' * lamp(w) * kl; l = mix(l, vec3(1.0), min(self, 1.0) * step(self, 1.5));' +
    ' vec3 r = mist(min(c.rgb * l, vec3(c.a * 1.12)), base.z, c.a); float a = str;' +
    ' if (mode == 2) { r = mix(r, tint * c.a, 0.45); a = 0.42; }' +
    ' else if (gap < 1.0) { float m = 9.0; for (int i = 0; i < ' + HERO + '; i++) if (base.z > spots[i].z + 0.3) m = min(m, distance(gl_FragCoord.xy, spots[i].xy) / hole); a = mix(0.18, 1.0, smoothstep(0.55, 1.0, m)); }' +
    ' o = vec4(r, c.a) * a; }';

  var FLAT_VS = HEAD + 'layout(location=0) in vec2 p; out vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  var BLUR_FS = HEAD + 'in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 step;' +
    'void main(){ vec3 c = texture(t, v).rgb * 0.227; c += (texture(t, v + step * 1.385).rgb + texture(t, v - step * 1.385).rgb) * 0.316; c += (texture(t, v + step * 3.231).rgb + texture(t, v - step * 3.231).rgb) * 0.0703; o = vec4(c, 1.0); }';
  /* 空気。木もれ日の筋と、滝の霧。v.z が 0 なら光の筋、1 なら霧。ここにあるのは背景の一部で、攻撃の効果ではない */
  var AIR_FS = HEAD + 'in vec3 v, w; out vec4 o; uniform vec4 beam; uniform float clock; uniform sampler2D nz; uniform vec3 amb; uniform vec2 at;' +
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
        try { var m = new Worker(K.url('js/ekaki.js')); m.onmessage = function (e) { hear(n, e.data); }; m.onerror = function (e) { console.warn('絵を描く係が1人止まりました', e.message); lose(n); }; men[n] = m; } catch (e) { men[n] = null; }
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


  /* 起動。終わったら ready(舞台) を呼ぶ。WebGL2 が無ければ null を返す */
  function start(cv, tell, ready) {
    var gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
    function prog(vs, fs) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p: p, u: u };
    }
    var land = prog(LAND_VS, LAND_FS), pool = prog(LAND_VS, WATER_FS), card = prog(CARD_VS, CARD_FS), blur = prog(FLAT_VS, BLUR_FS), last = prog(FLAT_VS, LAST_FS), air = prog(LAND_VS, AIR_FS);
    function tex(w, h, data, o) {
      o = o || {}; var t = { id: gl.createTexture(), w: w, h: h }, f = o.one ? gl.RED : o.two ? gl.RG : gl.RGBA; gl.bindTexture(gl.TEXTURE_2D, t.id); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texStorage2D(gl.TEXTURE_2D, 1, o.one ? gl.R8 : o.two ? gl.RG8 : gl.RGBA8, w, h); if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, f, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s, o.turn ? gl.REPEAT : gl.CLAMP_TO_EDGE); }); return t;
    }
    function use(n, t) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t.id || t); }
    function buffer(a, kind) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, kind || gl.STATIC_DRAW); return b; }
    function first(a, z) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < z) lo = m + 1; else hi = m; } return lo; }

    /* ===== 区画を受け取る ===== */
    var F = Daichi, atlas = tex(Keshiki.SIZE, Keshiki.SIZE, null), rough = null, dirty = true, org = [0, 0], seen = [];
    F.hooks.page = function (n, d) { var o = Keshiki.origin(n); for (var i = 0; i < d.length; i += 4) if (!d[i + 3]) d[i] = d[i + 1] = d[i + 2] = 0; use(0, atlas); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, o[0], o[1], Keshiki.SIDE, Keshiki.SIDE, gl.RGBA, gl.UNSIGNED_BYTE, d); };
    F.hooks.cliffs = function (d) { rough = tex(256, 128 * 12, d, { turn: true }); };
    function mesh(a) { return { n: a.length / 6, b: a.length ? buffer(a) : null }; }
    F.hooks.chunk = function (c) {
      c.gl = { soil: tex(C * PPU, C * PPU, new Uint8Array(c.soil.buffer)), light: tex(c.span, c.span, c.light), shore: tex(c.span, c.span, c.shore, { one: true }), ground: mesh(c.ground), walls: mesh(c.walls), pond: mesh(c.pond), low: mesh(c.low.list), high: mesh(c.high.list), airs: mesh(c.airs) };
      c.soil = c.shore = c.ground = c.walls = c.pond = c.airs = c.low.list = c.high.list = null; dirty = true;
    };
    F.hooks.drop = function (c) { var g = c.gl; if (!g) return; [g.soil, g.light, g.shore].forEach(function (t) { gl.deleteTexture(t.id); }); [g.ground, g.walls, g.pond, g.low, g.high, g.airs].forEach(function (m) { if (m.b) gl.deleteBuffer(m.b); }); c.gl = null; dirty = true; };
    /* 見えている区画の草木を、奥から手前へ1つに並べ直す */
    var ROW = 64, green = { n: 0, b: null, z: [] }, solid = { n: 0, b: null, z: [] }, mirror = { n: 0, b: null, z: [] }, room = {}, lampList = [], near = '';
    function merge(list, name, out, low) {
      var total = 0, heads = [], i, n = 0; list.forEach(function (c) { var a = c[name], m = a.length / 16; if (m) { heads.push({ a: a, i: 0, n: m, x: c.x0 - org[0], z: c.z0 - org[1] }); total += m; } });
      var q = out === mirror ? 'mirror' : name, A = room[q]; if (!A || A.length < total * 16) A = room[q] = new Float32Array(Math.ceil(total * 1.3 + 200) * 16); out.z = []; if (!heads.length) { out.n = 0; return; }
      while (heads.length) { var b = 0, bz = 1e18; for (i = 0; i < heads.length; i++) { var h = heads[i], z = h.a[h.i * 16 + 2] + h.z; if (z < bz) { bz = z; b = i; } } h = heads[b]; i = h.i * 16; if (!low || h.a[i + 1] < 0.6) { var o = n * 16; for (var k = 0; k < 16; k++) A[o + k] = h.a[i + k]; A[o] += h.x; A[o + 2] += h.z; out.z.push(bz); n++; } if (++h.i >= h.n) heads.splice(b, 1); }
      out.n = n; if (!out.b) out.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, out.b); if ((out.room || 0) < A.length) { gl.bufferData(gl.ARRAY_BUFFER, A.byteLength, gl.DYNAMIC_DRAW); out.room = A.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, A, 0, n * 16);
    }
    function sort() {
      var a0 = Math.floor((cam.x - 13) / C), a1 = Math.floor((cam.x + 13) / C), b0 = Math.floor((cam.z - 40) / C), b1 = Math.floor((cam.z + 24) / C), ox = Math.round(cam.x / SPAN) * SPAN, oz = Math.round(cam.z / SPAN) * SPAN, k = [a0, a1, b0, b1, ox, oz].join(); if (!dirty && k === near) return; near = k; dirty = false; org[0] = ox; org[1] = oz; seen = []; lampList = [];
      for (var j = b0; j <= b1; j++) for (var i = a0; i <= a1; i++) { var c = F.all.get(i + ',' + j); if (c && c.gl) { seen.push(c); c.lamps.forEach(function (l) { lampList.push(l); }); } }
      merge(seen, 'cards', green); merge(seen, 'solids', solid); merge(seen, 'solids', mirror, true); lampX = 1e9;
    }
    var fog = (function () { var a = new Uint8Array(4096); for (var y = 0; y < 64; y++) for (var x = 0; x < 64; x++) { var s = 0; [[8, 0.62], [4, 0.38]].forEach(function (o, e) { var u = x / o[0], v = y / o[0], t = 64 / o[0], i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); function h(a, b) { return K.hash(a % t + e * 40, b % t + 130); } s += ((h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q) * o[1]; }); a[y * 64 + x] = s * 255; } return tex(64, 64, a, { one: true, turn: true }); })();

    /* ===== 人の絵の置き場 =====
       使うコマだけをその場で描いて1枚の大きな絵へ書き足し、いっぱいになったら、いちばん長く使っていない所へ上書きする */
    var BS = Pose.SIZE, SHEET = 4032, DEEP = 4096, MOST = 28, colorT = tex(SHEET, DEEP, null), normalT = tex(SHEET, DEEP, null, { two: true }), slots = [], place = {}, tick = 0, late = 0, drawn = 0;
    /* 置き場は、大きさの違う棚に分ける。1コマごとに、絵のある範囲だけを切り取って（まわりに1ドットの余白）、入る中で一番小さいますに置く。切り取った場所（ox, oy）は、ますに覚えておき、貼る時に元の位置へ戻す。
       数は、全員の全部のコマの大きさを数えて決めた。人は、体だけのコマの半分近くが 24×40 に入る。敵（k は 2。ドットが人の半分の大きさ）は、5種の絵がほぼ全部入る数。
       棚の広さが足りないと、描いた絵がすぐ捨てられて描き直しになり、動きが粗く見える。人や敵を足したら、info() の shelves（使った数/ますの数）と late を見る */
    var TOP = 0; function shelf(w, h, rows, k) { var c = Math.floor(SHEET / w), P = { list: [], w: w, h: h, k: k || 1, cols: c, top: TOP, max: c * rows }; TOP += h * rows; if (TOP > DEEP) throw Error('置き場の棚がはみ出した ' + TOP); return P; }
    var PEOPLE = [shelf(24, 40, 16), shelf(32, 40, 8), shelf(40, 40, 6), shelf(56, 48, 13), shelf(BS.w, BS.h, 3)],
      FOES = [shelf(84, 50, 14, 2), shelf(112, 60, 10, 2), shelf(162, 122, 5, 2)], home = {};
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
    var STEP = 20, one = buffer(new Float32Array(STEP * 2 * MOST), gl.DYNAMIC_DRAW), full = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

    /* ===== 画面の大きさ ===== */
    var fb = {}, size = [0, 0], scale = 1, cam = { x: Chiri.start.x, y: 1, z: Chiri.start.z, view: 12, near: 1, far: 100 }, eye = null, box = [1, 1];
    function board(name, w, h, deep) {
      var o = fb[name]; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.d) gl.deleteTexture(o.d); }
      o = fb[name] = { t: tex(w, h, null).id, f: gl.createFramebuffer(), w: w, h: h }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
      if (deep) { o.d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH24_STENCIL8, w, h); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, o.d, 0); }
    }
    /* 画面の大きさは、変わった時だけ測る。毎コマ測ると、画面の並べ直しが起きて遅くなる */
    function measure() { box = [Math.max(1, cv.clientWidth), Math.max(1, cv.clientHeight)]; resize(); }
    function resize() {
      var r = Math.min(window.devicePixelRatio || 1, MAXDPR, Math.sqrt(MAXDOT / (box[0] * box[1]))) * scale, w = Math.max(2, Math.round(box[0] * r)), h = Math.max(2, Math.round(box[1] * r)); if (w === size[0] && h === size[1]) return;
      cv.width = w; cv.height = h; size = [w, h]; board('main', w, h, true); var bw = Math.ceil(w / 3), bh = Math.ceil(h / 3); board('a', bw, bh); board('b', bw, bh);
    }
    function aim(x, y, z) { var asp = box[0] / box[1]; cam.view = Math.max(V.low, Math.min(V.high, V.wide / asp)); cam.x = x; cam.y = y; cam.z = z; }
    function camera() {
      var asp = box[0] / box[1], f = 1 / Math.tan(V.fov / 2), dist = cam.view / 2 * f, n = Math.max(1, dist - 26), fr = dist + 60; cam.near = n; cam.far = fr;
      var P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]), c = Math.cos(V.pitch), s = Math.sin(V.pitch), ty = cam.y, tz = cam.z - org[1];
      return mul(P, new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, -(cam.x - org[0]), -(c * ty - s * tz), -(s * ty + c * tz) - dist, 1]));
    }
    function project(x, y, z, out) { var m = eye, w; x -= org[0]; z -= org[1]; w = m[3] * x + m[7] * y + m[11] * z + m[15]; out[0] = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w; out[1] = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w; out[2] = w; return out; }

    /* ===== 空気 ===== 時刻の混ぜ具合 tw と、地方の混ぜ具合を、少しずつ変える。急に切り替わらない */
    var clock = 0, tw = new Float32Array([1, 0, 0]), airNow = AIRS.map(function (_, i) { return i === 0 ? 1 : 0; }), T = { amb: [0, 0, 0], sun: [0, 0, 0], far: [0, 0, 0], shine: [0, 0, 0], low: [0, 0, 0], gain: [0, 0, 0], beam: [0, 0, 0, 0], from: [0, 0, 0], dir: [0, 0] }, tint = [0, 0, 0], VEC = ['amb', 'sun', 'far', 'shine', 'low', 'gain', 'beam', 'from', 'dir'], NUM = ['shadow', 'glow', 'self', 'wet', 'cloud'];
    function hour(a, b, c) { tw[0] = a; tw[1] = b; tw[2] = c; }
    function mood(dt) {
      VEC.forEach(function (k) { for (var i = 0; i < T[k].length; i++) T[k][i] = TIMES[0][k][i] * tw[0] + TIMES[1][k][i] * tw[1] + TIMES[2][k][i] * tw[2]; }); NUM.forEach(function (k) { T[k] = TIMES[0][k] * tw[0] + TIMES[1][k] * tw[1] + TIMES[2][k] * tw[2]; });
      var m = Chiri.mixAt(cam.x, cam.z), e = dt > 0 ? 1 - Math.pow(0.25, dt) : 1, a = [0, 0, 0], s = [0, 0, 0], f = [0, 0, 0], fw = 0, g = 0, i, k;
      for (i = 0; i < 12; i++) { var want = (m[0] === i ? 1 - m[2] : 0) + (m[1] === i ? m[2] : 0); airNow[i] += (want - airNow[i]) * e; var w = airNow[i], q = AIRS[i]; if (w < 0.001) continue; g += q.glow * w; fw += q.far[3] * w; for (k = 0; k < 3; k++) { a[k] += q.amb[k] * w; s[k] += q.sun[k] * w; f[k] += q.far[k] * w; } }
      var night = 1 - tw[2] * 0.62; for (k = 0; k < 3; k++) { T.amb[k] *= a[k]; T.sun[k] *= s[k]; T.far[k] += (f[k] * (0.35 + 0.65 * night) - T.far[k]) * fw; } T.glow = Math.max(T.glow, g * (0.75 + tw[2] * 0.7)); T.land = m[0];
    }

    /* ===== 1コマ描く ===== */
    var L = new Float32Array(LAMPS * 4), lampX = 1e9, lampZ = 1e9, data = new Float32Array(STEP * 2 * MOST), all = [], heads = new Float32Array(HERO * 3), sky = [1, 1, 1, 1], pt = [0, 0, 0], layers = { world: [], top: [] }, PLAIN = [0, 1, 1, 0];
    function off(a) { var x = a[0] - lampX, z = a[2] - lampZ; return Math.sqrt(x * x + z * z); }
    function lights() {
      if (Math.abs(cam.x - lampX) + Math.abs(cam.z - lampZ) > 0.5) { lampX = cam.x; lampZ = cam.z; lampList.sort(function (a, b) { return off(a) - off(b); }); }
      var end = lampList[LAMPS] ? off(lampList[LAMPS]) : 99; for (var i = 0; i < LAMPS; i++) { var p = lampList[i]; if (!p) { L[i * 4 + 3] = 0; L[i * 4] = 1e4; continue; } L[i * 4] = p[0] - org[0]; L[i * 4 + 1] = p[1]; L[i * 4 + 2] = p[2] - org[1]; L[i * 4 + 3] = Math.max(0, Math.min(1, (end - off(p)) / 3, (26 - off(p)) / 6)); }
    }
    function byDepth(p, q) { return p.z - q.z; }
    /* p.big は大きさ（2 なら、1ドットが人と同じ大きさになる）、p.dye は色 */
    function fill(at, p, y, c, foot, glow) {
      var s = slots[c], u = PPU * s.k / (p.big || 1), f = p.big ? foot * p.big : foot, d = p.dye || PLAIN; data[at] = p.x - org[0]; data[at + 1] = y; data[at + 2] = p.z - org[1]; data[at + 3] = s.ox / u; data[at + 4] = s.w / 2 / u; data[at + 5] = s.oy / u - f / PPU; data[at + 6] = (s.oy - s.h) / u - f / PPU; data[at + 7] = p.lit || glow; data[at + 8] = s.x; data[at + 9] = s.y; data[at + 10] = s.x + s.w; data[at + 11] = s.y + s.h;
      if (turn(p.ch, p.clip)) { data[at + 3] = -s.ox / u; data[at + 8] = s.x + s.w; data[at + 10] = s.x; } data[at + 12] = sky[0]; data[at + 13] = sky[1]; data[at + 14] = sky[2]; data[at + 15] = sky[3]; data[at + 16] = d[0]; data[at + 17] = d[1]; data[at + 18] = d[2]; data[at + 19] = d[3];
    }
    function common(p) { gl.useProgram(p.p); var u = p.u; gl.uniformMatrix4fv(u.vp, false, eye); gl.uniform3fv(u.amb, T.amb); gl.uniform3fv(u.sun, T.sun); gl.uniform3fv(u.far, T.far); gl.uniform3fv(u.tw, tw); gl.uniform4fv(u.lamps, L); gl.uniform1f(u.glow, T.glow); gl.uniform1f(u.fogZ, cam.z - org[1]); gl.uniform1f(u.clock, clock); gl.uniform1f(u.cloud, T.cloud); gl.uniform1i(u.nz, 3); if (u.lm) gl.uniform1i(u.lm, 4); if (u.t) gl.uniform1i(u.t, 0); }
    function tri(m, a, n) { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, a, n); }
    function shift(p, c) { gl.uniform2f(p.u.at, c.x0 - org[0], c.z0 - org[1]); }
    function solids(m, k, z0, z1) { if (!m.n) return; var a = k.from[first(k.z, z0)], b = k.from[first(k.z, z1)]; if (b > a) tri(m, a, b - a); }
    function row(b, step, from, to) { if (to <= from) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); for (var i = 0; i < 4; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, step, from * step + i * 16); if (step > ROW) { gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, step, from * step + 64); } else { gl.disableVertexAttribArray(4); gl.vertexAttrib4f(4, 0, 1, 1, 0); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from); }
    function sheet(t, round) { use(0, t); gl.uniform2f(card.u.size, t.w, t.h); gl.uniform1f(card.u.round, round ? 1 : 0); }
    function mode3() { for (var i = 0; i < 5; i++) gl.vertexAttribDivisor(i, 0); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); for (i = 2; i < 5; i++) gl.disableVertexAttribArray(i); }
    function mode4() { for (var i = 0; i < 5; i++) gl.vertexAttribDivisor(i, 1); for (i = 0; i < 4; i++) gl.enableVertexAttribArray(i); }

    /* list は人と敵の一覧。1人は { ch, clip, frame, x, y 地面からの高さ, z, big, dye }。at は見る場所の真ん中 { x, z } */
    function render(list, at, dt) {
      render.list = list; render.at = at; spent = 0; urgent.length = 0; take(); clock += dt; if (clock > 3600) clock -= 3600; sort(); eye = camera(); mood(dt); lights();
      var foot = BS.h - 1 - Dot.FOOT - BS.oy, half = cam.view / 2 / Math.sin(V.pitch), cz = cam.z - org[1], z0 = cz - half * 1.6 - 6, z1 = cz + half + 9, a = green.z, from = first(a, z0), to = first(a, z1), side = cam.view * size[0] / size[1] / 2 + 3, i, k, f;
      all.length = 0; for (k = 0; k < list.length && all.length < MOST; k++) { f = list[k]; if (Math.abs(f.x - cam.x) < side && f.z - org[1] > z0 && f.z - org[1] < z1) all.push(f); }
      all.sort(byDepth); var N = all.length;
      for (k = 0; k < N; k++) { f = all[k]; var c = cell(f.ch, f.clip, f.frame, f); f.ground = F.height(f.x, f.z); F.light(f.x, f.z, sky); fill(k * STEP, f, f.ground + (f.y || 0) * (f.big || 1), c, foot, T.self); fill((N + k) * STEP, f, f.ground, c, foot, T.self); }
      urgent.sort(function (a, b) { return a[4] - b[4]; }); feed(); gl.bindBuffer(gl.ARRAY_BUFFER, one); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, STEP * 2 * N);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb.main.f); gl.viewport(0, 0, size[0], size[1]); gl.stencilMask(255); gl.depthMask(true); gl.clearColor(T.far[0], T.far[1], T.far[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      use(3, fog); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); mode3();
      /* 手前の区画から描くと、隠れる所を塗らずに済む */
      common(land); gl.uniform1f(land.u.hole, 0); var n = seen.length, w = C + 1; function shown(c) { var x = c.x0 - cam.x, z = c.z0 - org[1]; return x < side && x + w > -side && z < z1 && z + w > z0; }
      for (k = n - 1; k >= 0; k--) if (shown(seen[k])) { c = seen[k]; shift(land, c); use(4, c.gl.light); use(0, c.gl.soil); gl.uniform2f(land.u.size, C * PPU, C * PPU); if (c.gl.ground.n) tri(c.gl.ground, 0, c.gl.ground.n); if (c.gl.walls.n && rough) { use(0, rough); gl.uniform2f(land.u.size, rough.w, rough.h); tri(c.gl.walls, 0, c.gl.walls.n); } }
      /* 水。塗った所に印を付け、映った姿はその中だけに描く */
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 128, 128); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); common(pool); gl.uniform1i(pool.u.shore, 2); gl.uniform3fv(pool.u.shine, T.shine); gl.uniform1f(pool.u.wet, T.wet); var any = false;
      for (k = 0; k < n; k++) if (seen[k].gl.pond.n && shown(seen[k])) { c = seen[k]; any = true; shift(pool, c); use(4, c.gl.light); use(2, c.gl.shore); tri(c.gl.pond, 0, c.gl.pond.n); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); mode4(); common(card); var u = card.u;
      /* 味方の、画面の中の場所。手前の木を、そのまわりだけ透かす */
      heads.fill(-9999); var hn = 0; for (k = 0; k < N; k++) { f = all[k]; if (f.ch.monster || hn >= HERO) continue; project(f.x, f.ground + 1.1 * TALL, f.z, pt); heads[hn * 3] = (pt[0] + 1) / 2 * size[0]; heads[hn * 3 + 1] = (pt[1] + 1) / 2 * size[1]; heads[hn * 3 + 2] = f.z - org[1]; hn++; } for (k = hn; k < HERO; k++) heads[k * 3 + 2] = 9999;
      var focus = project(at.x, F.height(at.x, at.z) + 1, at.z, pt)[2], hole = size[1] / cam.view * 1.9; tint[0] = T.far[0] * 0.3; tint[1] = T.far[1] * 0.4; tint[2] = T.far[2] * 0.5;
      gl.uniform1i(u.nt, 1); use(1, normalT); gl.uniform1f(u.wet, Chiri.WATER); gl.uniform1f(u.tall, TALL); gl.uniform2f(u.dir, T.dir[0], T.dir[1]); gl.uniform1f(u.night, Math.max(0, Math.min(1, T.glow - 0.9))); gl.uniform3fv(u.sunDir, T.from); gl.uniform3fv(u.tint, tint); gl.uniform1f(u.front, at.z - org[1] - 6); gl.uniform3fv(u.spots, heads); gl.uniform1f(u.hole, hole);
      if (any) { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.stencilFunc(gl.EQUAL, 128, 128); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.uniform1i(u.mode, 2); sheet(atlas); row(mirror.b, ROW, first(mirror.z, z0), first(mirror.z, z1)); sheet(colorT, true); for (k = 0; k < N; k++) if (all[k].ground < 0.6) row(one, STEP * 4, k, k + 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); }
      gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); mode3(); gl.useProgram(land.p); use(0, atlas); gl.uniform2f(land.u.size, atlas.w, atlas.h); gl.uniform3fv(land.u.spots, heads); gl.uniform1f(land.u.grain, Math.max(1, Math.round(size[1] / 420)));
      for (k = 0; k < n; k++) if (shown(seen[k])) { c = seen[k]; if (!c.gl.low.n && !c.gl.high.n) continue; shift(land, c); use(4, c.gl.light); var dz = c.z0 - org[1]; gl.uniform1f(land.u.hole, 0); solids(c.gl.low, c.low, z0 - dz, z1 - dz); gl.uniform1f(land.u.hole, hole); solids(c.gl.high, c.high, z0 - dz, z1 - dz); }
      /* 影: 同じ絵を地面に寝かせる。重なった所が二重に暗くならないよう、1画素1回だけ塗る */
      gl.enable(gl.BLEND); mode4(); gl.useProgram(card.p); gl.enable(gl.STENCIL_TEST); gl.stencilMask(127); gl.stencilFunc(gl.EQUAL, 0, 127); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.uniform1i(u.mode, 1); gl.uniform1f(u.dark, T.shadow); sheet(colorT); row(one, STEP * 4, N, 2 * N); sheet(atlas); row(solid.b, ROW, first(solid.z, z0 + 4), first(solid.z, z1)); gl.disable(gl.STENCIL_TEST); gl.depthMask(true);
      gl.uniform1i(u.mode, 0); for (k = 0; k < N; k++) { var m = Math.max(from, first(a, all[k].z - org[1])); if (m > from) { sheet(atlas); row(green.b, ROW, from, m); from = m; } sheet(colorT, true); row(one, STEP * 4, k, k + 1); } sheet(atlas); row(green.b, ROW, from, to);
      /* 空気。光は足すだけ、霧はうすく重ねる */
      gl.depthMask(false); mode3(); gl.useProgram(air.p); gl.uniformMatrix4fv(air.u.vp, false, eye); gl.uniform4fv(air.u.beam, T.beam); gl.uniform3fv(air.u.amb, T.amb); gl.uniform1f(air.u.clock, clock); gl.uniform1i(air.u.nz, 3); for (k = 0; k < n; k++) if (seen[k].gl.airs.n && shown(seen[k])) { gl.uniform2f(air.u.at, seen[k].x0 - org[0], seen[k].z0 - org[1]); tri(seen[k].gl.airs, 0, seen[k].gl.airs.n); }
      for (k = 0; k < layers.world.length; k++) layers.world[k](api, dt); gl.depthMask(true);
      /* ぼかし。3分の1の大きさで横と縦に1回ずつ、もう1回重ねて広げる */
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); mode3(); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.useProgram(blur.p); gl.uniform1i(blur.u.t, 0); gl.viewport(0, 0, fb.a.w, fb.a.h);
      var px = fb.a.h / 420; pass('a', 'main', px, 0); pass('b', 'a', 0, px); pass('a', 'b', px * 2, 0); pass('b', 'a', 0, px * 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size[0], size[1]); gl.useProgram(last.p); use(0, fb.main.t); use(1, fb.b.t); gl.uniform1i(last.u.t, 0); gl.uniform1i(last.u.soft, 1); gl.uniform1i(last.u.deep, 2); use(2, fb.main.d); gl.uniform2f(last.u.lens, cam.near, cam.far); gl.uniform1f(last.u.focus, focus); gl.uniform3fv(last.u.low, T.low); gl.uniform3fv(last.u.gain, T.gain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (layers.top.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (k = 0; k < layers.top.length; k++) layers.top[k](api, dt); gl.disable(gl.BLEND); }
      /* 使い終わった奥行きの絵は、すぐ捨てる。残すと、スマホの絵の仕組みでは余計な書き出しが起きて熱くなる */
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb.main.f); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_STENCIL_ATTACHMENT, gl.COLOR_ATTACHMENT0]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function pass(to, src, x, y) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb[to].f); use(0, fb[src].t); gl.uniform2f(blur.u.step, x / fb.a.w, y / fb.a.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    /* 遅い端末では、描く細かさを1段ずつ下げる（一番下でも 0.64）。電池の節約で画面の回数だけが減っている時は、下げない */
    var sum = 0, count = 0, fixed = false, probe = new Uint8Array(4);
    function cost() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe); var t = performance.now(); if (render.list) render(render.list, render.at, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe); return performance.now() - t; }
    function pace(ms) { if (fixed) return; sum += ms; if (++count < 90) return; var a = sum / count; sum = count = 0; if (a < 21) return; if (cost() < 11 || scale < 0.7) fixed = true; else { scale *= 0.8; resize(); } }
    function again() { sum = count = 0; fixed = false; }
    var api = { gl: gl, prog: prog, tex: tex, use: use, buffer: buffer, render: render, aim: aim, measure: measure, project: project, hour: hour, tw: tw, layers: layers, pace: pace, again: again, forget: forget, ahead: ahead, lanes: Crew.lanes, make: Crew.make, cam: cam, org: org, TALL: TALL, PPU: PPU, get eye() { return eye; }, get size() { return size; }, get box() { return box; }, get air() { return T; }, get clock() { return clock; }, fog: fog,
      info: function () { return { size: size.slice(), scale: scale, cards: green.n, chunks: seen.length, kept: slots.length, shelves: PEOPLE.concat(FOES).map(function (P) { return P.list.length + '/' + P.max; }), crew: Crew.lanes(), drawn: drawn, late: late, lost: gl.isContextLost() }; } };
    measure(); aim(cam.x, 1, cam.z); ready(api); return api;
  }
  return { start: start, prepare: Crew.prepare, waiting: Crew.waiting, painting: Crew.painting, V: V, TALL: TALL };
})();
