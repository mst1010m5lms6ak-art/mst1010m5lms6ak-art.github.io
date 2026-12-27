/* 上半分を描く。WebGL2。順番: 影の型 → 地面 → 建物 → 地面の効果 → 絵 → 立体の効果 → 粒 → 光 → 光のにじみ → 合成 → 文字と計器。画面のぼかしは使わない
   座標はすべて「点」。左上が(0,0)。1点は端末の k 画素、描く面は 1点 = u 画素で持ち、残りは CSS で拡大する
   遠近: 土地の点(X,Y)と高さZは、w = 1+(cy-Y)*p、横 = 中央+(X-cx)/w、縦 = base+(Y-cy)*q/w-Z/w で画面の点に移す。奥ほど小さく狭まる。
   前後の順は、絵の足もと、壁や屋根は点ごとの w を比べて決める（奥の物は手前の物に隠れる） */
(function () {
  'use strict';
  const SL = window.SL, H0 = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2D;\n';
  const VI = H0 + `layout(location=0) in vec2 a;layout(location=1) in vec4 iR;layout(location=2) in vec4 iU;layout(location=3) in vec4 iC;layout(location=4) in vec4 iE;
uniform vec2 uView;uniform int uPass;out vec2 vA;flat out vec4 vR,vU,vC,vE;
void main(){vec2 p=iR.xy+a*iR.zw;if(uPass==1){float h=iC.y-p.y;p=vec2(p.x+h*iC.z,iC.y-h*iC.w);}vA=a;vR=iR;vU=iU;vC=iC;vE=iE;vec2 s=p/uView*2.-1.;gl_Position=vec4(s.x,-s.y,iE.w>0.?1.-.5/iE.w:-1.,1);}`;
  const BAY = `const float B4[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);float bay(vec2 p){ivec2 q=ivec2(p)&3;return (B4[q.y*4+q.x]+.5)/16.;}`;
  /* iU:[u,v,層,旗] 旗=反転+種類*2。種類 0:絵 1:塗り 2:輪 3:光の玉 4:帯 5:札 6:数字  iC:色と混ぜる量(影では足もとと傾き) iE:[濃さ,光る強さ,縮めた割合の逆数(絵)か太さ(輪・帯),奥行き w（0なら一番手前）] */
  const FI = H0 + `in vec2 vA;flat in vec4 vR,vU,vC,vE;uniform sampler2DArray uAtl;uniform sampler2D uPal,uLab;uniform float uTime,uU;uniform int uPass;uniform vec4 uHz;out vec4 o;` + BAY + `
void main(){int fl=int(vU.w+.5),md=fl>>1;vec2 A=vA;if((fl&1)==1)A.x=1.-A.x;vec2 dp=floor(gl_FragCoord.xy/uU);
if(md==0||md==6){float zs=vE.z>0.?vE.z:1.;vec2 sz=floor(vR.zw*zs+.5),aq=A*sz;ivec2 q=ivec2(clamp(floor(aq),vec2(0),sz-1.));ivec2 o0=ivec2(vU.xy);int ly=int(vU.z+.5);
vec2 t=texelFetch(uAtl,ivec3(o0+q,ly),0).rg*255.;int g=int(t.g+.5),id=int(t.r+.5)+((g>>3)<<8);if(id==0)discard;if(vE.x<.999&&bay(gl_FragCoord.xy)>vE.x)discard;
if(uPass==1){o=vec4(1);return;}vec4 c=texelFetch(uPal,ivec2(g&7,id),0);
/* 縮めて描く時は、一画素に入る四つの点の色をならす。動いてもちらつかない */
if(zs>1.02&&uPass==0){vec2 e=vec2(zs)/uU*.28;vec3 m=vec3(0);float n=0.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(-e.x,-e.y*.4):i==1?vec2(e.x*.4,-e.y):i==2?vec2(e.x,e.y*.4):vec2(-e.x*.4,e.y);ivec2 q2=ivec2(clamp(floor(aq+d),vec2(0),sz-1.));vec2 t2=texelFetch(uAtl,ivec3(o0+q2,ly),0).rg*255.;int g2=int(t2.g+.5),i2=int(t2.r+.5)+((g2>>3)<<8);if(i2>0){m+=texelFetch(uPal,ivec2(g2&7,i2),0).rgb;n+=1.;}}if(n>0.)c.rgb=m/n;}
if(md==6){if((g&7)>3)c.rgb=vC.rgb*((g&7)>5?1.:.86);o=vec4(c.rgb,uPass==2?1.:max(vE.y,0.));return;}c.rgb=mix(c.rgb,vC.rgb,vC.a);if(uPass==0&&vE.w>0.)c.rgb=mix(c.rgb,uHz.rgb,clamp((vE.w-1.)*uHz.w,0.,.8)*(1.-c.a));o=vec4(c.rgb,uPass==2?1.:max(c.a,vE.y));return;}
if(md==1){if(vE.x<.999&&bay(dp)>vE.x)discard;o=vec4(vC.rgb,uPass==2?1.:vE.y);if(uPass==1)o=vec4(1);return;}
vec2 q=uPass==1?(floor(A*vR.zw)+.5)/vR.zw*2.-1.:A*2.-1.;float r=length(q);
if(uPass==1){if(r>1.)discard;o=vec4(1);return;}
float dm=(bay(gl_FragCoord.xy)-.5)/48.;
if(md==2){float f=max(0.,1.-abs(r-1.+vE.z)/max(.01,vE.z));f=clamp(f*f*(3.-2.*f)+dm,0.,1.)*vC.a;o=vec4(vC.rgb*f,f*vE.y);return;}
if(md==3){float f=max(0.,1.-r);f=clamp(f*f*(3.-2.*f)*f+dm,0.,1.)*vC.a;o=vec4(vC.rgb*f,f*vE.y);return;}
if(md==4){float f=pow(max(0.,1.-abs(q.y)),vE.z)*smoothstep(1.,.55,abs(q.x));f=clamp(f+dm,0.,1.)*vC.a;o=vec4(vC.rgb*f,f*vE.y);return;}
if(md==5){vec4 c=texelFetch(uLab,ivec2(vU.xy+A*vR.zw*uU),0);c*=vE.x;if(c.a<.02)discard;o=c;return;}
if(md==7){o=vec4(texelFetch(uLab,ivec2(vU.xy+A*vR.zw),0).rgb,1);return;}discard;}`;
  /* 地面と建物の頂点。uPj:[注目点の横, 縦, p, q] uBs:[画面の中央, 注目点の高さ] */
  const PJ = `uniform vec4 uPj;uniform vec2 uBs,uView;vec4 proj(vec3 g){float w=1.-g.y*uPj.z;vec2 s=(vec2(uBs.x*w+g.x,uBs.y*w+g.y*uPj.w-g.z))/uView*2.;return vec4(s.x-w,w-s.y,w-.5,w);}`;
  const VQ = H0 + `layout(location=0) in vec2 a;uniform vec4 uRect;out vec2 vL;out float vW;` + PJ + `void main(){vL=a*uRect.zw;vec2 g=uRect.xy+vL-uPj.xy;vW=1.-g.y*uPj.z;gl_Position=proj(vec3(g,0));}`;
  const SHA = `float shade(){vec2 q=gl_FragCoord.xy/uRes,e=1.45/uView;return (texture(uSh,q).r*3.+texture(uSh,q+vec2(e.x,0)).r+texture(uSh,q-vec2(e.x,0)).r+texture(uSh,q+vec2(0,e.y)).r+texture(uSh,q-vec2(0,e.y)).r+(texture(uSh,q+e).r+texture(uSh,q-e).r+texture(uSh,q+vec2(e.x,-e.y)).r+texture(uSh,q+vec2(-e.x,e.y)).r)*.5)/9.;}`;
  /* 地面。256四方の区画をそのまま置く。水のゆらぎ、光る所、きらめきだけをここで動かす */
  const FG = H0 + `in vec2 vL;in float vW;uniform vec2 uView,uOrg,uRes;uniform vec4 uHz;uniform sampler2D uT,uSh;uniform float uTime,uShK;uniform vec4 uRect;uniform vec3 uWat;out vec4 o;` + SHA + `
void main(){vec2 fx=dFdx(vL),fy=dFdy(vL);ivec2 p=clamp(ivec2(floor(vL)),ivec2(0),ivec2(255));vec4 t=texelFetch(uT,p,0);float a=t.a*255.;vec2 w=vec2(p)+uOrg;vec3 c=t.rgb;float e=0.;
/* 奥は一画素に何点も入るので、六か所の色をならす */
c=vec3(0);for(int i=0;i<6;i++){float k=(float(i)+.5)/6.-.5;vec2 d=vL+fy*k+fx*(fract(float(i)*.382+.2)-.5);c+=texelFetch(uT,clamp(ivec2(floor(d)),ivec2(0),ivec2(255)),0).rgb;}c/=6.;
if(a<120.){int dx=int(floor(sin(w.y*.42+uTime*1.5)*1.25+.5));ivec2 q=ivec2(clamp(p.x+dx,0,255),p.y);vec4 t2=texelFetch(uT,q,0);if(t2.a*255.<120.)c=mix(t2.rgb,c,.5);float k=sin(w.x*.15+w.y*.55+uTime*.9+sin(w.x*.05-uTime*.5)*2.2)+sin(w.y*.33-uTime*.6+w.x*.07);c+=uWat*(step(1.5,k)+step(1.12,k)*.4);}
else if(a<195.){e=.62+.12*sin(uTime*2.+w.x*.06+w.y*.04);}
else if(a<240.){float k=sin(w.x*.9+w.y*.6)*sin(w.x*.23-w.y*.71);e=step(.93,k*(.75+.25*sin(uTime*1.6+w.x*.1)))*.7;c+=e*.4;}
c*=mix(vec3(1),vec3(.38,.4,.58),shade()*uShK*(1.-e));c=mix(c,uHz.rgb,clamp((vW-1.)*uHz.w,0.,.8)*(1.-e));o=vec4(c,e);}`;
  /* 建物の面。vA:濃さ。薄い時は点の抜けで描く */
  const VH_ = H0 + `layout(location=0) in vec3 a;layout(location=1) in vec3 b;out vec2 vT;out float vW;flat out float vA;` + PJ + `void main(){vT=b.xy;vA=b.z;vW=1.-a.y*uPj.z;gl_Position=proj(a);}`;
  const FH = H0 + `in vec2 vT;in float vW;flat in float vA;uniform sampler2D uT;uniform vec4 uHz;uniform float uU;out vec4 o;` + BAY + `
void main(){vec4 t=texelFetch(uT,ivec2(floor(vT)),0);if(t.a<.1)discard;if(vA<.999&&bay(gl_FragCoord.xy)>vA)discard;vec2 fx=dFdx(vT)*.3,fy=dFdy(vT)*.3;vec3 c=vec3(0);float n=0.,e=0.;for(int i=0;i<4;i++){vec2 d=i==0?-fx-fy*.4:i==1?fx*.4-fy:i==2?fx+fy*.4:fy-fx*.4;vec4 q=texelFetch(uT,ivec2(floor(vT+d)),0);if(q.a>.1){c+=q.rgb;e+=q.a<.8?1.:0.;n+=1.;}}if(n<1.){c=t.rgb;n=1.;}c/=n;e=e/n*.66;
c=mix(c,uHz.rgb,clamp((vW-1.)*uHz.w,0.,.8)*(1.-e*.7));o=vec4(c,e);}`;
  const FL = H0 + `in vec2 vA;flat in vec4 vC;flat in vec4 vR,vU,vE;out vec4 o;void main(){vec2 q=vA*2.-1.;float d=dot(q,q);if(d>1.)discard;float f=(1.-d);o=vec4(vC.rgb*f*f*.45,1);}`;
  const VF = H0 + `layout(location=0) in vec2 a;void main(){gl_Position=vec4(a*2.-1.,0,1);}`;
  const FD = H0 + `uniform sampler2D uS;uniform vec2 uOut;uniform int uGl;out vec4 o;void main(){vec2 v=gl_FragCoord.xy/uOut,e=.25/uOut;vec4 a=texture(uS,v+vec2(-e.x,-e.y)),b=texture(uS,v+vec2(e.x,-e.y)),c=texture(uS,v+vec2(-e.x,e.y)),d=texture(uS,v+e);if(uGl==1)o=vec4((a.rgb*a.a+b.rgb*b.a+c.rgb*c.a+d.rgb*d.a)*.25,1);else o=(a+b+c+d)*.25;}`;
  const FB = H0 + `uniform sampler2D uS;uniform vec2 uOut,uDir;out vec4 o;void main(){vec2 v=gl_FragCoord.xy/uOut,e=uDir/uOut;o=texture(uS,v)*.227+(texture(uS,v+e*1.38)+texture(uS,v-e*1.38))*.316+(texture(uS,v+e*3.23)+texture(uS,v-e*3.23))*.0705;}`;
  const FC = H0 + `uniform sampler2D uS,uGw,uL,uN;uniform vec2 uRes,uView;uniform vec3 uAmb,uFog,uSun,uGr;uniform vec4 uP,uQ,uPj;uniform vec2 uBs;uniform float uTime,uU;out vec4 o;
void main(){vec2 v=gl_FragCoord.xy/uRes;vec4 s=texelFetch(uS,ivec2(gl_FragCoord.xy),0);float t=1.-v.y;vec3 c=s.rgb;float e=s.a;
/* HD-2D遠近ソフトフォーカス。主役がいる中景(t=0.24〜0.90)は一切ぼかさず、遠景の奥と最手前の端だけわずかに柔らかくする */
float bf=(smoothstep(.24,0.,t)*.55+smoothstep(.90,1.,t)*.32)*step(.01,uP.x);
if(bf>.002){vec2 ep=vec2(1.35+bf*.8)/uRes;vec3 bl=(texture(uS,v+vec2(ep.x,0.)).rgb+texture(uS,v-vec2(ep.x,0.)).rgb+texture(uS,v+vec2(0.,ep.y)).rgb+texture(uS,v-vec2(0.,ep.y)).rgb)*.25;c=mix(c,bl,bf*.58);}
vec2 d=floor(vec2(v.x,t)*uView);/* 画面の点から土地の点へ戻す。雲の影や霧も奥へ狭まる */float up=uBs.y-d.y,D=up/max(.05,uPj.w-up*uPj.z);vec2 w=vec2(uPj.x+(d.x-uBs.x)*(1.+D*uPj.z),uPj.y-D);vec3 li=texture(uL,v).rgb*2.2;li/=1.+max(0.,max(li.r,max(li.g,li.b))-.55)*1.25;vec3 L=uAmb+li*clamp(1.4-dot(uAmb,vec3(.34)),.3,1.);if(uP.w>0.){float n=texture(uN,(w+vec2(-uTime*9.,uTime*3.))*vec2(.0016,.0026)).r;L*=1.-uP.w*smoothstep(.5,.6,n)+uP.w*.5*smoothstep(.42,.3,n);}
L*=1.-uQ.w;/* 手前は濃く、奥は明るい空気の色へ近づける */L*=mix(1.05,.92,smoothstep(.64,1.,t));c*=mix(L,vec3(1),e);vec3 gw=texture(uGw,v).rgb*uQ.y;gw/=1.+max(0.,max(gw.r,max(gw.g,gw.b))-.22)*2.4;c+=gw*(1.-.52*dot(c,vec3(.3,.59,.11)));
if(uP.z>0.){float n=texture(uN,(w+vec2(uTime*6.,uTime*1.4))*vec2(.0035,.0075)).r*.6+texture(uN,(w-vec2(uTime*4.,0))*vec2(.009,.019)).r*.4;c=mix(c,uFog,clamp(uP.z*(.25+1.5*max(0.,n-.35))*mix(1.35,.5,t),0.,.8));}
float fa=pow(1.-t,1.65)*uP.x;c=mix(c,mix(uFog*max(.55,dot(uAmb,vec3(.34))),vec3(dot(c,vec3(.3,.59,.11)))*uFog*1.25,.45),fa*(1.-e));
if(uQ.x>0.){float q=d.x*.9+d.y*.62;float r=smoothstep(.35,1.,sin(q*.043+sin(q*.019+uTime*.11)*1.8+uTime*.09))*(1.-t*.85);c+=uSun*r*uQ.x;}
float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,uQ.z);c=mix(c*uGr,c,.35+.65*g);vec2 z=v-.5;c*=1.-dot(z,z)*.38;o=vec4(c,1);}`;

  SL.Gfx = function (cv) {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) return null;
    const P = {}, PAGE = 1024, LAY = SL.PAGES || 20, LW = 1024, LH = 1024; let atl, palT, labT, noiT, houT, vao, vbo, quad, vaoH, vboH, vaoX, vboX, rt = {}, lost = false;
    const g = { gl, k: 1, u: 1, W: 0, H: 0, VW: 0, VH: 0, time: 0, frames: {}, chunks: {}, onlost: null };
    const mk = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
    const tex = (w, h, d, f, lin, rep) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f === 'r' ? gl.R8 : gl.RGBA8, w, h, 0, f === 'r' ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, d); const q = lin ? gl.LINEAR : gl.NEAREST, r = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, q], [gl.TEXTURE_MAG_FILTER, q], [gl.TEXTURE_WRAP_S, r], [gl.TEXTURE_WRAP_T, r]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
    const target = (w, h, lin) => { const t = tex(w, h, null, 0, lin), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const bind = (n, t, arr) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t); };

    /* ---- 絵の置き場。1024四方の紙を何枚か持ち、棚詰めで並べる ---- */
    let pages; const wipePages = () => { pages = []; for (let i = 0; i < LAY; i++) pages.push({ grp: null, shelves: [], y: 0 }); };
    function place(grp, w, h) { for (let i = 0; i < LAY; i++) { const p = pages[i]; if (p.grp !== null && p.grp !== grp) continue; for (const s of p.shelves) if (h <= s.h && h > s.h * 0.62 && s.x + w <= PAGE) { const r = [s.x, s.y, i]; s.x += w; return r; } const sh = Math.min(PAGE, Math.ceil(h / 8) * 8); if (p.y + sh <= PAGE) { p.grp = grp; const s = { x: w, y: p.y, h: sh }; p.shelves.push(s); p.y += sh; return [0, s.y, i]; } } return null; }
    g.put = (grp, key, L) => { const out = []; bind(0, atl, 1); for (const f of L) { const q = place(grp, f.w, f.h); if (!q) return false; gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, q[0], q[1], q[2], f.w, f.h, 1, gl.RG, gl.UNSIGNED_BYTE, f.data); out.push({ u: q[0], v: q[1], l: q[2], x: f.x, y: f.y, w: f.w, h: f.h }); } g.frames[key] = out; return true; };
    g.free = grp => { for (const p of pages) if (p.grp === grp) { p.grp = null; p.shelves = []; p.y = 0; } };
    /* 建物の絵の置き場。色をそのまま持つ一枚の紙で、地域が替わるたびに空にする */
    const HP = 2048; let hs = [], hy = 0; g.houseClear = () => { hs = []; hy = 0; };
    g.house = L => { const out = []; bind(0, houT); for (const f of L) { let s = null; for (const q of hs) if (f.h + 1 <= q.h && f.h + 1 > q.h * 0.6 && q.x + f.w + 1 <= HP && (!s || q.h < s.h)) s = q; if (!s) { if (hy + f.h + 1 > HP) return null; s = { x: 0, y: hy, h: f.h + 1 }; hs.push(s); hy += f.h + 1; } gl.texSubImage2D(gl.TEXTURE_2D, 0, s.x, s.y, f.w, f.h, gl.RGBA, gl.UNSIGNED_BYTE, f.rgba); out.push([s.x, s.y, f.w, f.h]); s.x += f.w + 1; } return out; }; g.houseUsed = () => hy / HP;
    g.used = () => pages.filter(p => p.grp !== null).length;

    /* ---- 札。端末の書体で文字を書いて絵にする ---- */
    const lc = document.createElement('canvas'), lx = lc.getContext('2d', { willReadFrequently: true }); /* 読み戻しが速い形。false にすると札を作るたびに一コマ止まる */ let slots = [], labs = {}, tick = 0; lc.width = 512; lc.height = 64;
    const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Noto Sans JP",sans-serif';
    const resetLabs = () => { labs = {}; slots = []; const hh = 18 * g.u; for (let y = 0; y + hh <= LH - 64; y += hh) for (let x = 0; x + 256 <= LW; x += 256) slots.push({ x, y, t: -1, k: '' }); };
    const STY = { sign: ['14,18,27', '#f2ead8'], red: ['124,38,28', '#fff2e2'], cream: ['14,18,27', '#ffe3a0'], dark: ['14,18,27', '#d5ccb8'] };
    g.label = (text, sty, size) => {
      const key = sty + size + text, o = labs[key]; if (o) { o.s.t = ++tick; return o; } if (!slots.length) resetLabs(); const u = g.u, fs = (size || 9) * u; lx.font = '700 ' + fs + 'px ' + FONT; const st = STY[sty], pad = st ? 9 * u : 2 * u, mw = 256 - pad * 2, tw = Math.ceil(lx.measureText(text).width), w = Math.min(256, Math.max(8, Math.min(tw, mw) + pad * 2)), h = Math.min(18 * u, Math.ceil(fs * 1.25) + (st ? 5 * u : 3 * u));
      let s = slots[0]; for (const q of slots) if (q.t < s.t) s = q; if (s.k) delete labs[s.k]; s.k = key; s.t = ++tick; lx.clearRect(0, 0, 256, 18 * u + 2); lx.textBaseline = 'middle'; lx.textAlign = 'center';
      if (st) { /* 両端へ消える平らな帯 */ const q = lx.createLinearGradient(0, 0, w, 0), e = Math.min(0.3, 9 * u / w); for (const [p, a] of [[0, 0], [e, 0.84], [1 - e, 0.84], [1, 0]]) q.addColorStop(p, 'rgba(' + st[0] + ',' + a + ')'); lx.fillStyle = q; lx.fillRect(0, 0, w, h); lx.fillStyle = st[1]; lx.fillText(text, w / 2, h / 2 + u * 0.4, mw); }
      else { lx.lineJoin = 'round'; lx.lineWidth = 2.2 * u; lx.strokeStyle = '#15131c'; lx.strokeText(text, w / 2, h / 2 + u * 0.4, mw); lx.fillStyle = sty === 'gold' ? '#ffd772' : sty === 'pale' ? '#cfd6d8' : '#fffaf0'; lx.fillText(text, w / 2, h / 2 + u * 0.4, mw); }
      bind(1, labT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, s.x, s.y, gl.RGBA, gl.UNSIGNED_BYTE, lx.getImageData(0, 0, w, h)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return labs[key] = { x: s.x, y: s.y, w: w / u, h: h / u, s };
    };

    /* 小さな地図。札の紙のいちばん下の64行を空けてあり、一点を一画素のまま載せる */
    g.mapPut = (d, w, h) => { bind(1, labT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, LH - 64, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); };
    g.mapDraw = (x, y, w, h) => push(B.ov, snap(x), snap(y), w, h, 0, LH - 64, 0, 14, 0, 0, 0, 0, 1, 0, 0, 0);

    /* ---- まとめ描き ---- */
    const batch = n => ({ a: new Float32Array(n * 16), n: 0, cap: n }), B = { sh: batch(900), spr: batch(1700), si: batch(40), add: batch(700), pt: batch(900), li: batch(200), ov: batch(1400) }; g.B = B;
    const push = (b, x, y, w, h, u, v, l, fl, r, gg, bb, m, al, gw, sw, sp) => { if (b.n >= b.cap) return; const i = b.n++ * 16, a = b.a; a[i] = x; a[i + 1] = y; a[i + 2] = w; a[i + 3] = h; a[i + 4] = u; a[i + 5] = v; a[i + 6] = l; a[i + 7] = fl; a[i + 8] = r; a[i + 9] = gg; a[i + 10] = bb; a[i + 11] = m; a[i + 12] = al; a[i + 13] = gw; a[i + 14] = sw; a[i + 15] = sp; }; g.push = push;
    const flush = b => { if (!b.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.a, 0, b.n * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); };
    const snap = v => Math.round(v * g.u) / g.u; g.snap = snap;
    /* 絵を一枚置く。x,y:足もと fl:反転 o:{al,tint,mix,glow,add,ov,s:縮尺,w:奥行き} */
    g.spr = (f, ox, oy, x, y, fl, o) => { if (!f) return; const s = o && o.s || 1, X = snap(x) + (fl ? ox - f.x - f.w : f.x - ox) * s, Y = snap(y) + (f.y - oy) * s, w = f.w * s, h = f.h * s; if (X > g.VW || Y > g.VH || X + w < 0 || Y + h < 0) return; const t = o && o.tint, b = o && o.ov ? B.ov : o && o.si ? B.si : o && o.add ? B.add : B.spr; push(b, X, Y, w, h, f.u, f.v, f.l, fl ? 1 : 0, t ? t[0] : 0, t ? t[1] : 0, t ? t[2] : 0, t ? o.mix : 0, o && o.al !== undefined ? o.al : 1, o && o.glow || 0, 1 / s, o && o.w || 0); };
    g.shadow = (f, ox, oy, x, y, fl, sk, ft, al, s) => { if (!f) return; s = s || 1; const X = snap(x) + (fl ? ox - f.x - f.w : f.x - ox) * s, Y = snap(y) + (f.y - oy) * s, w = f.w * s, h = f.h * s; if (X > g.VW + 90 || Y > g.VH + 90 || X + w < -90 || Y + h < -20) return; push(B.sh, X, Y, w, h, f.u, f.v, f.l, fl ? 1 : 0, x, y, sk, ft, al === undefined ? 1 : al, 0, 1 / s, 0); };
    g.disc = (x, y, w, h) => push(B.sh, x - w / 2, y - h / 2, w, h, 0, 0, 0, 6, x, y + h / 2, 0, 1, 1, 0, 0, 0);
    g.box = (x, y, w, h, c, al, gw, ov, d) => push(ov ? B.ov : B.spr, x, y, w, h, 0, 0, 0, 2, c[0], c[1], c[2], 1, al === undefined ? 1 : al, gw || 0, 0, d || 0);
    g.ring = (x, y, w, h, c, al, th, d) => push(B.add, x - w / 2, y - h / 2, w, h, 0, 0, 0, 4, c[0], c[1], c[2], al, 1, 0.8, th || 0.12, d || 0);
    g.glow = (x, y, w, h, c, al) => push(B.add, x - w / 2, y - h / 2, w, h, 0, 0, 0, 6, c[0], c[1], c[2], al, 1, 0.7, 0, 0);
    g.beam = (x, y, w, h, c, al, pw) => push(B.add, x - w / 2, y - h / 2, w, h, 0, 0, 0, 8, c[0], c[1], c[2], al, 1, 0.8, pw || 1.5, 0);
    g.light = (x, y, r, c, m) => { m = m === undefined ? 1 : m; if (x < -r || y < -r || x > g.VW + r || y > g.VH + r) return; push(B.li, x - r, y - r * 0.8, r * 2, r * 1.6, 0, 0, 0, 0, c[0] * m, c[1] * m, c[2] * m, 1, 1, 0, 0, 0); };
    g.lab = (L, x, y, al) => push(B.ov, snap(x), snap(y), L.w, L.h, L.x, L.y, 0, 10, 0, 0, 0, 0, al === undefined ? 1 : al, 0, 0, 0);
    g.glyph = (f, x, y, c, al) => { if (f) push(B.ov, snap(x) + f.x, snap(y) + f.y, f.w, f.h, f.u, f.v, f.l, 12, c[0], c[1], c[2], 1, al === undefined ? 1 : al, 0, 0, 0); };

    /* 建物の面を溜める。p:左上,右上,左下,右下の[横,奥(手前が正),高さ]（注目点から） r:絵の場所 */
    const HV = new Float32Array(2600 * 36); let hn = 0; const vtx = (p, i, u, v, al) => { HV[hn++] = p[i]; HV[hn++] = p[i + 1]; HV[hn++] = p[i + 2]; HV[hn++] = u; HV[hn++] = v; HV[hn++] = al; };
    g.wall = (q, dx, dy, r, al) => { if (hn + 36 > HV.length) return; for (let i = 0; i < 12; i += 3) { TMP[i] = q[i] + dx; TMP[i + 1] = dy - q[i + 1]; TMP[i + 2] = q[i + 2]; } const u0 = r[0], v0 = r[1], u1 = u0 + r[2] - 0.01, v1 = v0 + r[3] - 0.01; vtx(TMP, 0, u0, v0, al); vtx(TMP, 3, u1, v0, al); vtx(TMP, 6, u0, v1, al); vtx(TMP, 6, u0, v1, al); vtx(TMP, 3, u1, v0, al); vtx(TMP, 9, u1, v1, al); }; const TMP = new Float32Array(12); g.walls = () => hn / 36;
    const min1 = v => v > 1 ? 1 : v;
    /* 効果の板(js/fxgl.js)。lay 0:地面に貼る(人より先) 1:立体(人の後。奥行きで前後が決まる) x,y,z:中心(注目点から) U,V:二本の腕 hx,hy:大きさ(点) */
    const FXN = 20, fxB = [{ a: new Float32Array(160 * FXN), n: 0, cap: 160 }, { a: new Float32Array(320 * FXN), n: 0, cap: 320 }]; g.fxB = fxB;
    g.plate = (lay, sh, pal, x, y, z, ux, uy, uz, vx, vy, vz, hx, hy, t, a, b, c, sd, al) => { const q = fxB[lay]; if (q.n >= q.cap) return; const i = q.n++ * FXN, d = q.a; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = sh; d[i + 4] = ux; d[i + 5] = uy; d[i + 6] = uz; d[i + 7] = pal; d[i + 8] = vx; d[i + 9] = vy; d[i + 10] = vz; d[i + 11] = sd; d[i + 12] = t; d[i + 13] = a; d[i + 14] = b; d[i + 15] = c; d[i + 16] = hx; d[i + 17] = hy; d[i + 18] = al; d[i + 19] = 0; };
    /* 粒の一点。効果の板より後に描く */
    g.dot = (x, y, w, h, c, gw, d) => push(B.pt, x, y, w, h, 0, 0, 0, 2, c[0], c[1], c[2], 1, 1, gw, 0, d);

    const init = () => {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); wipePages(); g.frames = {}; g.chunks = {}; labs = {}; rt = {};
      P.spr = mk(VI, FI); P.gr = mk(VQ, FG); P.ho = mk(VH_, FH); P.li = mk(VI, FL); P.dn = mk(VF, FD); P.bl = mk(VF, FB); P.co = mk(VF, FC); P.fx = mk(H0 + SL.FXGL.VX + PJ + SL.FXGL.VM, H0 + BAY + SL.FXGL.FX);
      vao = gl.createVertexArray(); gl.bindVertexArray(vao); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, 1700 * 64, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
      vaoH = gl.createVertexArray(); gl.bindVertexArray(vaoH); vboH = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboH); gl.bufferData(gl.ARRAY_BUFFER, HV.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } 
      vaoX = gl.createVertexArray(); gl.bindVertexArray(vaoX); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); vboX = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboX); gl.bufferData(gl.ARRAY_BUFFER, 320 * FXN * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, FXN * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
      gl.bindVertexArray(vao); houT = tex(HP, HP, null); g.houseClear();
      atl = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atl); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RG8, PAGE, PAGE, LAY); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
      const nm = SL.mats.length, pd = new Uint8Array(8 * nm * 4); SL.mats.forEach((m, i) => { if (m) for (let l = 0; l < 8; l++) { const j = (i * 8 + l) * 4; pd[j] = m.ramp[l][0]; pd[j + 1] = m.ramp[l][1]; pd[j + 2] = m.ramp[l][2]; pd[j + 3] = Math.min(1, m.em) * 255; } }); palT = tex(8, nm, pd);
      const N = 128, nd = new Uint8Array(N * N), rn = new Float32Array(N * N); for (let i = 0; i < N * N; i++) rn[i] = SL.land.h2(i % N, i / N | 0, 5); const at = (x, y, s) => { const n = N / s, i = Math.floor(x / s), j = Math.floor(y / s); let a = x / s - i, b = y / s - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (p, r) => rn[((r % n) * N + p % n) + s * 7 % N]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) nd[y * N + x] = 255 * (at(x, y, 32) * 0.5 + at(x, y, 16) * 0.28 + at(x, y, 8) * 0.15 + at(x, y, 4) * 0.07); noiT = tex(N, N, nd, 'r', 1, 1); labT = tex(LW, LH, null); resetLabs();
    };
    g.resize = (cw, ch, dpr) => {
      const dw = Math.max(1, Math.round(cw * dpr)), dh = Math.max(1, Math.round(ch * dpr)); let k = Math.max(1, Math.round(dw / 292)); if (k === 5) k = dw / 5 > 260 ? 5 : 4; if (k > 4 && k % 2) k--; /* 横向きなどで高さが足りない時は、点を小さくして景色を広く取る */ k = Math.max(1, Math.min(k, Math.floor(dh / 170))); const u = k <= 3 ? k : 2, VW = Math.ceil(dw / k), VH = Math.ceil(dh / k); if (g.k === k && g.VW === VW && g.VH === VH && rt.s) return;
      g.k = k; g.u = u; g.VW = VW; g.VH = VH; g.W = VW * u; g.H = VH * u; cv.width = g.W; cv.height = g.H; cv.style.width = VW * k / dpr + 'px'; cv.style.height = VH * k / dpr + 'px'; for (const n in rt) { gl.deleteTexture(rt[n].t); gl.deleteFramebuffer(rt[n].f); if (rt[n].z) gl.deleteRenderbuffer(rt[n].z); }
      const bw = Math.ceil(VW / 2), bh = Math.ceil(VH / 2), lw = Math.ceil(VW / 4), lh = Math.ceil(VH / 4); rt = { s: target(g.W, g.H, 1), m: target(VW, VH, 1), l: target(lw, lh, 1), g0: target(bw, bh, 1), g1: target(bw, bh, 1) }; { const z = rt.s.z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, g.W, g.H); gl.bindFramebuffer(gl.FRAMEBUFFER, rt.s.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); } lc.width = 256; lc.height = 18 * u + 2; resetLabs();
    };
    g.chunk = (key, rgba) => { g.chunks[key] = tex(256, 256, rgba); }; g.drop = key => { gl.deleteTexture(g.chunks[key]); delete g.chunks[key]; };
    let pj = { x: 0, y: 0, p: 0, q: 1, b: 0 }; const haze = [0, 0, 0, 0];
    const use = q => { gl.useProgram(q.p); if (q.u.uView) gl.uniform2f(q.u.uView, g.VW, g.VH); if (q.u.uTime) gl.uniform1f(q.u.uTime, g.time % 3600); if (q.u.uU) gl.uniform1f(q.u.uU, g.u); if (q.u.uRes) gl.uniform2f(q.u.uRes, g.W, g.H); if (q.u.uPj) { gl.uniform4f(q.u.uPj, pj.x, pj.y, pj.p, pj.q); gl.uniform2f(q.u.uBs, g.VW / 2, pj.b); } if (q.u.uHz) gl.uniform4fv(q.u.uHz, haze); return q.u; };
    const sprites = (b, pass) => { const u = use(P.spr); gl.uniform1i(u.uAtl, 0); gl.uniform1i(u.uPal, 2); gl.uniform1i(u.uLab, 1); gl.uniform1i(u.uPass, pass); bind(0, atl, 1); bind(1, labT); bind(2, palT); flush(b); };
    /* 効果の板を描く。色は 1-濃さ で重ね、光る強さ(夜でも暗くならない割合)は EM */
    const EM = 0.62, plates = q => { if (!q.n) return; const u = use(P.fx); gl.bindVertexArray(vaoX); gl.bindBuffer(gl.ARRAY_BUFFER, vboX); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.a, 0, q.n * FXN); bind(2, palT); gl.uniform1i(u.uPal, 2); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, EM); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.n); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(vao); };
    const into = q => { gl.bindFramebuffer(gl.FRAMEBUFFER, q ? q.f : null); gl.viewport(0, 0, q ? q.w : g.W, q ? q.h : g.H); };
    g.clear = () => { for (const k in B) B[k].n = 0; hn = 0; fxB[0].n = fxB[1].n = 0; };
    /* e: 空気の設定。V: 見る所と遠近 {x,y,p,q,b}。無ければ平らに描く（召喚の部屋）。tiles の x,y は V と同じ座標 */
    g.render = (e, V, tiles) => {
      if (lost || !rt.s) return; pj = V || { x: g.VW / 2, y: 0, p: 0, q: 1, b: 0 }; for (let i = 0; i < 3; i++) haze[i] = min1(e.fog[i] / Math.max(0.5, e.amb[i] * 0.94)); haze[3] = V ? e.haze || 0 : 0; const hz = V && hn; gl.bindVertexArray(vao); gl.disable(gl.BLEND);
      into(rt.m); gl.uniform1f(use(P.spr).uU, 1); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (e.shadow > 0) { const u = P.spr.u; gl.uniform1i(u.uAtl, 0); gl.uniform1i(u.uPal, 2); gl.uniform1i(u.uLab, 1); gl.uniform1i(u.uPass, 1); bind(0, atl, 1); bind(1, labT); bind(2, palT); flush(B.sh); }
      into(rt.s); const lm = Math.max(0.28, (e.amb[0] + e.amb[1] + e.amb[2]) * 0.28), vc = e.void || [e.fog[0] * lm, e.fog[1] * lm, e.fog[2] * lm]; gl.clearColor(vc[0], vc[1], vc[2], 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      { const u = use(P.gr); gl.uniform1i(u.uT, 0); gl.uniform1i(u.uSh, 2); bind(2, rt.m.t); gl.uniform1f(u.uShK, e.shadow); gl.uniform3fv(u.uWat, e.water); for (const t of tiles) { bind(0, t.t); gl.uniform4f(u.uRect, t.x, t.y, 256, 256); gl.uniform2f(u.uOrg, t.wx, t.wy); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      if (hz) { const u = use(P.ho); gl.bindVertexArray(vaoH); gl.bindBuffer(gl.ARRAY_BUFFER, vboH); gl.bufferSubData(gl.ARRAY_BUFFER, 0, HV, 0, hn); bind(0, houT); gl.uniform1i(u.uT, 0); gl.drawArrays(gl.TRIANGLES, 0, hn / 6); gl.bindVertexArray(vao);
        /* 建物の裏にいる人と敵は、壁の上へ単色の影絵で見せる。体は壁に隠れたままなので、屋根に乗っているようには見えない */
        if (B.si.n) { gl.depthFunc(gl.GREATER); gl.depthMask(false); sprites(B.si, 0); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); } }
      plates(fxB[0]); sprites(B.spr, 0); plates(fxB[1]); if (B.pt.n) sprites(B.pt, 0); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); sprites(B.add, 0); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
      into(rt.l); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); { const u = use(P.li); gl.uniform1i(u.uPass, 0); flush(B.li); } gl.disable(gl.BLEND);
      /* 光る物のにじみ */
      for (const [a, b, gw, n] of [['g0', 'g1', 1, 2]]) { into(rt[a]); let u = use(P.dn); bind(0, rt.s.t); gl.uniform1i(u.uS, 0); gl.uniform2f(u.uOut, rt[a].w, rt[a].h); gl.uniform1i(u.uGl, gw); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); u = use(P.bl); gl.uniform1i(u.uS, 0); gl.uniform2f(u.uOut, rt[a].w, rt[a].h); for (let i = 0; i < n; i++) { const s = 1 + i * 1.6; into(rt[b]); bind(0, rt[a].t); gl.uniform2f(u.uDir, s, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); into(rt[a]); bind(0, rt[b].t); gl.uniform2f(u.uDir, 0, s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      into(null); { const u = use(P.co); bind(0, rt.s.t); bind(2, rt.g0.t); bind(3, rt.l.t); bind(4, noiT); gl.uniform1i(u.uS, 0); gl.uniform1i(u.uGw, 2); gl.uniform1i(u.uL, 3); gl.uniform1i(u.uN, 4); gl.uniform2f(u.uRes, g.W, g.H); gl.uniform3fv(u.uAmb, e.amb); gl.uniform3fv(u.uFog, e.fog); gl.uniform3fv(u.uSun, e.sun); gl.uniform3fv(u.uGr, e.grade); gl.uniform4f(u.uP, e.far, 0, e.mist, e.cloud); gl.uniform4f(u.uQ, e.ray, e.bloom, e.sat, e.dim || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (B.ov.n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); sprites(B.ov, 2); gl.disable(gl.BLEND); }
    };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => { lost = false; const w = g.VW; init(); g.VW = 0; if (g.onlost) g.onlost(w); });
    init(); return g;
  };
})();
