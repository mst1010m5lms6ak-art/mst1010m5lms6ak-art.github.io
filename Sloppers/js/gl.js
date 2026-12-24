'use strict';
/* 描画エンジン(WebGL2)。立体の地形+板状のドット絵+焼き込みの光+ぼかしと光のにじみ */
(() => {
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec2 u; layout(location=2) in vec2 l; layout(location=3) in vec4 c;
  uniform mat4 M; uniform vec2 F; uniform float A; out vec2 U; out vec2 L; out vec4 C; out float f; out vec3 W;
  void main(){ gl_Position=M*vec4(p,1.); U=u; if(A>=0. && c.a<.9) U.x+=A; L=l; C=c; if(A>=0.) C.a=1.; f=clamp((gl_Position.w-F.x)/(F.y-F.x),0.,1.); f*=f; W=p; }`;
  const FS = `#version 300 es
  precision mediump float; precision highp sampler2D; in highp vec2 U; in highp vec2 L; in vec4 C; in float f; in highp vec3 W; out vec4 o;
  uniform sampler2D T; uniform sampler2D K; uniform vec2 S; uniform vec3 G; uniform vec3 D; uniform highp vec4 P[4]; uniform vec3 Q[4]; uniform highp vec4 H; uniform highp vec2 J;
  void main(){
    /* 主役の手前に立つ物を網目に抜く */
    if(H.z>0. && W.z>J.x && W.y>J.y){ float d=distance(gl_FragCoord.xy,H.xy)/H.z; if(d<1.){ vec2 n=floor(gl_FragCoord.xy/H.w); float a=mod(n.x+n.y,2.), b=mod(n.x,2.); if(a<.5 || (d<.72 && b<.5)) discard; } }
    float add = L.x<-900. ? L.y : 0.;
    if(U.x<0.){ vec2 q=(U+2.)*2.-1.; float d=dot(q,q); if(d>1.) discard; float a=1.-sqrt(d); a=a*a*(3.-2.*a)*C.a; o=vec4(C.rgb*a,a*(1.-add)); return; }
    vec4 t=texture(T,U); if(t.a<.3) discard; bool e=t.a<.9; vec3 k=vec3(1.);
    if(!e && L.x>-900.){ k=texture(K,L*S).rgb*2.; for(int i=0;i<4;i++){ if(P[i].w>0.){ float d=distance(W,P[i].xyz)/P[i].w; if(d<1.){ d=1.-d; k+=Q[i]*d*d; } } } k*=D; }
    vec3 r=t.rgb*C.rgb*k; if(e && L.x>-900.) r*=1.12; r=mix(r,G,L.x>-900.?f:0.); o=vec4(r*C.a,C.a*(1.-add)); }`;
  const VP = `#version 300 es
  out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const FB = `#version 300 es
  precision mediump float; in vec2 v; out vec4 o; uniform sampler2D T; uniform vec2 d; uniform float m;
  void main(){ if(m<.5){ o=.25*(texture(T,v+d*vec2(-1.,-1.))+texture(T,v+d*vec2(1.,-1.))+texture(T,v+d*vec2(-1.,1.))+texture(T,v+d*vec2(1.,1.))); return; }
    o=texture(T,v)*.227; o+=(texture(T,v+d*1.385)+texture(T,v-d*1.385))*.316; o+=(texture(T,v+d*3.23)+texture(T,v-d*3.23))*.0703; }`;
  const FC = `#version 300 es
  precision highp float; in vec2 v; out vec4 o; uniform sampler2D T; uniform sampler2D B; uniform vec2 z; uniform vec2 y; uniform vec4 d; uniform vec2 b; uniform vec3 g; uniform vec3 l; uniform float w; uniform vec2 r; uniform vec3 wc;
  /* 小さく描いた絵を、ドットの角を保ったまま広げる */
  void main(){ vec2 p=v*z, e0=fract(p)-.5, r0=max(vec2(0.),.5-.5/y); vec3 c=texture(T,(floor(p)+.5+(e0-clamp(e0,-r0,r0))*y)/z).rgb, s=texture(B,v).rgb; float Y=1.-v.y; float a=max(smoothstep(d.x,d.y,d.z-Y), smoothstep(d.x,d.y+.1,Y-d.z-.12))*d.w;
    c=mix(c,s,a); vec3 h=max(s-b.x,0.); c+=h*b.y; c=c*g+l; c=mix(c,c*c*(3.-2.*c),.32); vec2 q=v-.5; c*=1.-dot(q,q)*.42;
    if(w>0.){ vec2 n=floor(v*r/6.); float z=mod(n.x+n.y,2.)<.5? fract(n.x*.0625+.03) : fract(1.-n.y*.0625); float t=clamp((w*1.25-z*.25-(mod(n.x+n.y,2.)<.5?v.x:1.-v.x)*.0)/1.,0.,1.); vec2 e=abs(fract(v*r/6.)-.5); if(max(e.x,e.y)<t*.62*step(.001,t)) c=wc; }
    o=vec4(c,1.); }`;
  const MAXQ = 5200, ST = 32;
  const R = G.gl = { ok: false, scale: 2, cam: { x: 0, y: 0, z: 0, pitch: .66, dist: 17, fov: .5 }, fog: [.5, .5, .5], fogR: [20, 40], grade: [1, 1, 1], lift: [0, 0, 0], bloom: [.62, .9], dof: [.16, .5, .6, 1], dim: [1, 1, 1], hole: null, wipe: 0, wipeC: [.09, .1, .13], lights: [], tx: 2, mode: 'f' };
  let gl, cv, prog, blurP, compP, tex, vaoS, vboS, ibo, fS, fA, fB, sets = {}, zone = null, M = new Float32Array(16);
  const buf = new ArrayBuffer(MAXQ * 4 * ST), F = new Float32Array(buf), B = new Uint8Array(buf);
  let nq = 0, nOpaque = 0, phase = 0; const blendQ = new ArrayBuffer(MAXQ * 4 * ST), BF = new Float32Array(blendQ), BB = new Uint8Array(blendQ); let nb = 0;
  const lp = new Float32Array(16), lc = new Float32Array(12);

  const mk = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const attribs = () => { gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, ST, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, ST, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, ST, 20); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, ST, 28); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); };
  const target = (w, h, depth) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let r = null; if (depth) { r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); } return { t, f, r, w, h }; };
  const drop = x => { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); if (x.r) gl.deleteRenderbuffer(x.r); } };

  function build() {
    prog = mk(VS, FS); blurP = mk(VP, FB); compP = mk(VP, FC);
    const maxQ = 200000, id = new Uint32Array(maxQ * 6); for (let i = 0, k = 0; i < maxQ; i++) { const v = i * 4; id[k++] = v; id[k++] = v + 1; id[k++] = v + 2; id[k++] = v; id[k++] = v + 2; id[k++] = v + 3; }
    ibo = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, id, gl.STATIC_DRAW);
    vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS); vboS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboS); gl.bufferData(gl.ARRAY_BUFFER, MAXQ * 4 * ST, gl.DYNAMIC_DRAW); attribs(); gl.bindVertexArray(null);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, G.atlas.w, G.atlas.h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); G.atlas.full = true;
    sets = {}; R.resize(true);
  }
  function flushAtlas() {
    const a = G.atlas; if (!a.full && !a.dirty.length) return; gl.bindTexture(gl.TEXTURE_2D, tex);
    if (a.full) { const h = Math.min(a.h, a.sy + a.row + 2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, a.w, h, gl.RGBA, gl.UNSIGNED_BYTE, a.data); a.full = false; }
    else { gl.pixelStorei(gl.UNPACK_ROW_LENGTH, a.w); for (const [x, y, w, h] of a.dirty) { gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a.data); } gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
    a.dirty.length = 0;
  }
  R.init = canvas => {
    cv = canvas; gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) return false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); R.ok = false; });
    cv.addEventListener('webglcontextrestored', () => { zones.forEach(z => { z.gpu = null; }); build(); R.ok = true; });
    build(); R.ok = true; return true;
  };
  const zones = new Set();
  R.resize = force => {
    const w0 = cv.clientWidth || 390, h0 = cv.clientHeight || 420; R.scale = Math.min(window.devicePixelRatio || 1, 2); if (w0 * h0 * R.scale * R.scale > 1500000) R.scale = Math.sqrt(1500000 / (w0 * h0));
    const w = Math.max(2, Math.round(w0 * R.scale)), h = Math.max(2, Math.round(h0 * R.scale)); if (!force && cv.width === w && cv.height === h) return; cv.width = w; cv.height = h; R.w = w; R.h = h; R.cw = w0; R.ch = h0;
    /* 1ドットを画面の何pxで見せるか。人物も地面も建物も同じ大きさのドットで描き、最後に広げる */
    const T = Math.max(1, Math.round(Math.min(w0 / 195, h0 / 205) * 4) / 4); R.txs = { f: T, b: T * .875 };
    for (const k in sets) sets[k].forEach(drop); sets = {}; for (const k in R.txs) { const a = target(Math.round(w0 * R.pp / R.txs[k]), Math.round(h0 * R.pp / R.txs[k]), true), b = target(a.w >> 1, a.h >> 1), c = target(a.w >> 1, a.h >> 1); sets[k] = [a, b, c]; } R.frame(R.mode);
  };
  /* 歩く場面(f)と戦闘(b)でドットの大きさを切り替える。戻り値はちょうど等倍になるカメラの距離 */
  R.pp = 2; R.frame = m => { R.mode = m; R.tx = R.txs[m]; [fS, fA, fB] = sets[m]; return R.ch / (2 * Math.tan(R.cam.fov / 2) * 16 * R.tx); };

  /* 地形をGPUへ送る */
  R.useZone = z => { zone = z; };
  R.freeZone = z => { zones.delete(z); if (z.gpu && gl) { gl.deleteBuffer(z.gpu.vbo); gl.deleteVertexArray(z.gpu.vao); gl.deleteTexture(z.gpu.light); z.gpu = null; } if (zone === z) zone = null; };
  function upload(z) {
    for (let i = 0; i < 9 && gl.getError(); i++); const g = z.gpu = {}; zones.add(z); g.vao = gl.createVertexArray(); gl.bindVertexArray(g.vao); g.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); gl.bufferData(gl.ARRAY_BUFFER, z.mesh.data, gl.STATIC_DRAW); attribs(); gl.bindVertexArray(null);
    g.light = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, g.light); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, z.lm.w, z.lm.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, z.lm.d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    /* 端末のメモリが足りずに送れなかった時は、次のコマでもう一度送る */
    if (gl.getError() && (z.retry = (z.retry || 0) + 1) < 30) { gl.deleteBuffer(g.vbo); gl.deleteVertexArray(g.vao); gl.deleteTexture(g.light); z.gpu = null; return false; } return true;
  }

  /* カメラ */
  let camP = [0, 0, 0], sinP = 0, cosP = 1; R.vs = 1;
  function matrix() {
    const c = R.cam; sinP = Math.sin(c.pitch); cosP = Math.cos(c.pitch); R.vs = 1 / Math.max(.6, cosP); /* 細かい揺れを防ぐため、カメラをドットの格子に合わせる */ const gs = 16 * R.pp, cx = Math.round(c.x * gs) / gs, qy = cosP * c.y - sinP * c.z, cy = c.y + (Math.round(qy * gs) / gs - qy) / cosP; camP = [cx, cy + sinP * c.dist, c.z + cosP * c.dist];
    const f = 1 / Math.tan(c.fov / 2), as = R.cw / R.ch, n = 4, fr = 160, a = (fr + n) / (n - fr), b = 2 * fr * n / (n - fr), oy = c.oy || 0;
    /* 視点行列(横軸x、上軸、奥軸) */
    const tx = -camP[0], ty = -(cosP * camP[1] - sinP * camP[2]), tz = -(sinP * camP[1] + cosP * camP[2]); const X = f / as, Y = f;
    M[0] = X; M[4] = 0; M[8] = 0; M[12] = X * tx; M[1] = 0; M[5] = Y * cosP - oy * sinP; M[9] = -Y * sinP - oy * cosP; M[13] = Y * ty - oy * tz; M[2] = 0; M[6] = a * sinP; M[10] = a * cosP; M[14] = a * tz + b; M[3] = 0; M[7] = -sinP; M[11] = -cosP; M[15] = -tz;
  }
  /* 世界の座標→画面(CSSピクセル) */
  R.project = (x, y, z, out) => { const w = M[7] * y + M[11] * z + M[15]; out[0] = ((M[0] * x + M[12]) / w * .5 + .5) * R.cw; out[1] = (.5 - (M[5] * y + M[9] * z + M[13]) / w * .5) * R.ch; out[2] = w; return out; };
  /* 見えている地面の範囲: 横の半分、奥、手前 */
  R.view = () => { const c = R.cam, h = Math.sin(c.pitch) * c.dist, z = c.z + Math.cos(c.pitch) * c.dist, a = c.pitch - c.fov / 2, b = c.pitch + c.fov / 2, D = h / Math.sin(Math.max(.12, a)); return { w: D * Math.tan(c.fov / 2) * R.cw / R.ch, z0: z - h / Math.tan(Math.max(.12, a)), z1: z - h / Math.tan(b) }; };
  R.begin = () => { R.hole = null; nq = 0; nb = 0; R.lights.length = 0; matrix(); };

  const put = (f, b, i, x, y, z, u, v, lx, ly, r, g, bl, a) => { const k = i * 8; f[k] = x; f[k + 1] = y; f[k + 2] = z; f[k + 3] = u; f[k + 4] = v; f[k + 5] = lx; f[k + 6] = ly; const q = i * ST + 28; b[q] = r; b[q + 1] = g; b[q + 2] = bl; b[q + 3] = a; };
  /* 立った板。足元が(x,y,z)。大きさは絵の画素/16 */
  R.spr = (name, x, y, z, o) => {
    const r = typeof name === 'string' ? G.atlas.get(name) : name, s = o && o.s || 1, w = r.w / 32 * s * (o && o.sx || 1), h = r.h / 16 * s * R.vs * (o && o.sy || 1), t = o && o.t, a = o && o.a != null ? o.a : 1, ft = (o && o.ft || 0) / 16 * s * R.vs, lit = !(o && o.unlit);
    const U = o && o.flip ? r.U : r.u, V = o && o.flip ? r.u : r.U, cr = t ? t[0] * 255 : 255, cg = t ? t[1] * 255 : 255, cb = t ? t[2] * 255 : 255, bl = a < .995, f = bl ? BF : F, b = bl ? BB : B; let n = bl ? nb : nq; if (n >= MAXQ) return; const i = n * 4, y0 = y - ft, y1 = y0 + h, k = (o && o.lean || 0), lz = o && o.lz != null ? o.lz : z + .1, lx = lit ? 0 : -999, ca = a * 255;
    put(f, b, i, x - w + k, y1, z, U, r.v, lit ? x - w * .5 : -999, lit ? lz : 0, cr, cg, cb, ca); put(f, b, i + 1, x + w + k, y1, z, V, r.v, lit ? x + w * .5 : -999, lit ? lz : 0, cr, cg, cb, ca); put(f, b, i + 2, x + w, y0, z, V, r.V, lit ? x + w * .5 : -999, lit ? lz : 0, cr, cg, cb, ca); put(f, b, i + 3, x - w, y0, z, U, r.V, lit ? x - w * .5 : -999, lit ? lz : 0, cr, cg, cb, ca);
    if (bl) nb++; else nq++;
  };
  /* 効果用の板。中心が(x,y,z)、回転できる。add=1で光を足す */
  R.fx = (name, x, y, z, w, h, rot, c, a, add) => {
    if (nb >= MAXQ || a <= .004) return; const r = name ? G.atlas.get(name) : null, co = Math.cos(rot || 0), si = Math.sin(rot || 0), i = nb * 4, vs = R.vs, u0 = r ? r.u : -2, u1 = r ? r.U : -1, v0 = r ? r.v : -2, v1 = r ? r.V : -1; w *= .5; h *= .5;
    const q = [-w, h, w, h, w, -h, -w, -h]; const uv = [u0, v0, u1, v0, u1, v1, u0, v1];
    for (let k = 0; k < 4; k++) { const X = q[k * 2], Y = q[k * 2 + 1]; put(BF, BB, i + k, x + X * co - Y * si, y + (X * si + Y * co) * vs, z, uv[k * 2], uv[k * 2 + 1], -999, add ? 1 : 0, c[0] * 255, c[1] * 255, c[2] * 255, a * 255); } nb++;
  };
  R.glow = (x, y, z, rad, c, a) => R.fx(null, x, y, z, rad * 2, rad * 2, 0, c, a, 1);
  /* 地面に貼る板 */
  R.floor = (name, x, y, z, w, d, c, a, add, rot) => {
    if (nb >= MAXQ || a <= .004) return; const r = name ? G.atlas.get(name) : null, i = nb * 4, u0 = r ? r.u : -2, u1 = r ? r.U : -1, v0 = r ? r.v : -2, v1 = r ? r.V : -1, co = Math.cos(rot || 0), si = Math.sin(rot || 0); w *= .5; d *= .5; const q = [-1, -1, 1, -1, 1, 1, -1, 1], uv = [u0, v0, u1, v0, u1, v1, u0, v1];
    for (let k = 0; k < 4; k++) { const X = q[k * 2], Z = q[k * 2 + 1]; put(BF, BB, i + k, x + (X * co - Z * si) * w, y + .03, z + (X * si + Z * co) * d, uv[k * 2], uv[k * 2 + 1], -999, add ? 1 : 0, c[0] * 255, c[1] * 255, c[2] * 255, a * 255); } nb++;
  };
  const DARK = [.05, .05, .09]; R.shadow = (x, y, z, r, a) => R.floor(null, x, y, z, r * 2, r * 1.25, DARK, a, 0);
  R.light = (x, y, z, r, c, k = 1) => { if (R.lights.length < 4) R.lights.push([x, y, z, r, c[0] * k, c[1] * k, c[2] * k]); };

  R.end = time => {
    if (!R.ok || gl.isContextLost()) return; if (zone && !zone.gpu && !upload(zone)) return; flushAtlas();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fS.f); gl.viewport(0, 0, fS.w, fS.h); gl.clearColor(R.fog[0], R.fog[1], R.fog[2], 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.useProgram(prog.p); const u = prog.u; gl.uniformMatrix4fv(u.M, false, M); gl.uniform2f(u.F, R.fogR[0], R.fogR[1]); gl.uniform3fv(u.G, R.fog); gl.uniform3fv(u.D, R.dim); gl.uniform1i(u.T, 0); gl.uniform1i(u.K, 1);
    lp.fill(0); lc.fill(0); R.lights.forEach((l, i) => { lp.set([l[0], l[1], l[2], l[3]], i * 4); lc.set([l[4], l[5], l[6]], i * 3); }); gl.uniform4fv(u.P, lp); gl.uniform3fv(u.Q, lc);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, zone ? zone.gpu.light : tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const ho = R.hole; if (ho) { const q = R.project(ho[0], ho[1] + 1.2, ho[2], []); const k = R.pp / R.tx; gl.uniform4f(u.H, q[0] * k, (R.ch - q[1]) * k, 23 * R.pp, R.pp); gl.uniform2f(u.J, ho[2] + .35, ho[1] + .55); } else gl.uniform4f(u.H, 0, 0, 0, 1);
    if (zone) {
      gl.uniform2f(u.S, 1 / zone.W, 1 / zone.H); gl.uniform1f(u.A, (Math.floor(time * 3) % 4) * 17 / G.atlas.w); gl.bindVertexArray(zone.gpu.vao); const c = R.cam, v = R.view(), vw = v.w + 3, z0 = v.z0 - 2, z1 = v.z1 + 12;
      let s = -1, e = 0; for (const k of zone.mesh.chunks) { const vis = k.x1 > c.x - vw && k.x0 < c.x + vw && k.z1 > z0 && k.z0 < z1 && k.n; if (vis && s >= 0 && k.o === e) { e = k.o + k.n; continue; } if (s >= 0) { gl.drawElements(gl.TRIANGLES, (e - s) * 6, gl.UNSIGNED_INT, s * 24); s = -1; } if (vis) { s = k.o; e = k.o + k.n; } } if (s >= 0) gl.drawElements(gl.TRIANGLES, (e - s) * 6, gl.UNSIGNED_INT, s * 24);
    }
    gl.uniform4f(u.H, 0, 0, 0, 1); gl.uniform1f(u.A, -1); gl.bindVertexArray(vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, vboS);
    /* 影などを先に描くため、不透明の板の前に分けて送る */
    if (nq) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.subarray(0, nq * 32)); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_INT, 0); }
    if (nb) { gl.bufferData(gl.ARRAY_BUFFER, MAXQ * 4 * ST, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BF.subarray(0, nb * 32)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, nb * 6, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND); }
    /* 後処理 */
    gl.disable(gl.DEPTH_TEST); gl.useProgram(blurP.p); gl.uniform1i(blurP.u.T, 0); const pass = (src, dst, x, y, m) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(blurP.u.d, x, y); gl.uniform1f(blurP.u.m, m); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(fS, fA, 1 / fS.w, 1 / fS.h, 0); pass(fA, fB, 1 / fA.w, 0, 1); pass(fB, fA, 0, 1 / fA.h, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.w, R.h); gl.useProgram(compP.p); const q = compP.u; gl.uniform1i(q.T, 0); gl.uniform1i(q.B, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fA.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fS.t);
    gl.uniform2f(q.z, fS.w, fS.h); gl.uniform2f(q.y, R.w / fS.w, R.h / fS.h); gl.uniform4fv(q.d, R.dof); gl.uniform2fv(q.b, R.bloom); gl.uniform3fv(q.g, R.grade); gl.uniform3fv(q.l, R.lift); gl.uniform1f(q.w, R.wipe); gl.uniform2f(q.r, R.cw, R.ch); gl.uniform3fv(q.wc, R.wipeC); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  };
  R.stats = () => ({ nq, nb, w: R.w, h: R.h });
})();
