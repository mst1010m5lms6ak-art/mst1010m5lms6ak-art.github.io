/* 戦いの効果の「形」。一つの板(世界の中の四角)に、計算だけで形を描く。画像は使わない。
   板は 中心(x,y,z) と 二本の腕 U,V(世界の向きと長さ)で置く。だから地面に寝かせた陣は地面の遠近どおりに歪み、
   人のまわりを回る斬撃は、奥の半分が体の後ろ、手前の半分が体の前に来る（前後は gfx.js の奥行きで決まる）。
   画風: 点の格子にそろえ、色は js/mats.js の8段の色(fxW ほか)だけで塗る。ぼかしや、なめらかな色の移り変わりは使わない。
   新しい形を足す時: SHAPES に名前を足し、下の main に同じ番号の if を足す。
   値: t=進み0〜1 a,b,c=形ごとの値 hs=板の半分の大きさ(点) sd=ばらつきの種 lv=色の段0〜7 al=濃さ */
(function () {
  'use strict';
  const SL = window.SL;
  const SHAPES = ['ring', 'zone', 'zoneL', 'sigil', 'area', 'lane', 'slash', 'cut', 'thrust', 'burst', 'cross', 'flame', 'crown', 'pillar', 'dark', 'puff', 'orb', 'arrow', 'bullet', 'dome', 'chev', 'tri', 'crystal', 'zap', 'halo'];
  const SH = {}; SHAPES.forEach((k, i) => { SH[k] = i; });
  const is = k => 'if(sh==' + SH[k] + ')';
  const VX = `layout(location=0) in vec2 a;layout(location=1) in vec4 iO;layout(location=2) in vec4 iX;layout(location=3) in vec4 iY;layout(location=4) in vec4 iP;layout(location=5) in vec4 iQ;
out vec2 vA;out float vW;flat out vec4 vP,vQ;flat out vec3 vS;`;
  const VM = `void main(){vec2 q=a*2.-1.;vA=q;vP=iP;vQ=iQ;vS=vec3(iO.w,iX.w,iY.w);vec3 p=iO.xyz+iX.xyz*q.x+iY.xyz*q.y;vW=1.-p.y*uPj.z;gl_Position=proj(p);}`;
  const FX = `in vec2 vA;in float vW;flat in vec4 vP,vQ;flat in vec3 vS;uniform sampler2D uPal;uniform float uTime,uU;uniform vec4 uHz;out vec4 o;
#define PI 3.14159265
float h1(vec2 p){p=fract(p*vec2(.1031,.1097)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float eo(float x){x=clamp(x,0.,1.);return 1.-(1.-x)*(1.-x);}
void main(){int sh=int(vS.x+.5),pal=int(vS.y+.5);float sd=vS.z,t=vP.x,a=vP.y,b=vP.z,c=vP.w,al=vQ.z,lv=-1.;vec2 hs=vQ.xy;
/* 点の中心の値に直す。一つの点の中は必ず同じ色になる */
vec2 fx=dFdx(vA),fy=dFdy(vA),fc=gl_FragCoord.xy,dp=floor(fc/uU),dc=(dp+.5)*uU-fc,A=vA+fx*dc.x+fy*dc.y;if(abs(A.x)>1.||abs(A.y)>1.)discard;
vec2 P=A*hs,P0=vA*hs;float ux=length(vec2(dFdx(P0.x),dFdy(P0.x)))*uU,uy=length(vec2(dFdx(P0.y),dFdy(P0.y)))*uU,r0=length(vA),ur=length(vec2(dFdx(r0),dFdy(r0)))*uU;ur=min(ur,.5);
float r=length(A),an=atan(A.y,A.x),tq=floor(uTime*12.),B=bay(dp),grain=vn(P*.3+sd*7.)*.72+B*.28,x01=(A.x+1.)*.5,y01=(A.y+1.)*.5;vec2 cs=A/max(r,.001);

/* 走る輪 a:始まりの半径 b:太さ(点) c:ふちの荒れ */
${is('ring')}{float R=mix(a,1.-ur*1.5,eo(t)),th=max(ur*.8,b/hs.x*(1.-t*.75)),d=R-c*(vn(cs*11.+sd*9.)-.3)*th*1.1-r;if(d<-ur*.3||d>th)discard;float u=d/th;if(vn(cs*6.+vec2(sd,u*1.6))<t*1.15-.2+u*.22)discard;lv=d<ur*.85&&th>ur*2.2?1.5:6.2-u*3.4-t*1.4;}
/* 予兆の円。本当に当たる広さ。中心から満ちて、満ちた時に当たる a:満ち具合 b:現れ具合 */
else ${is('zone')}{if(r>1.)discard;float e=(1.-r)/ur;if(e<1.1){lv=0.;al*=.9;}else if(e<3.1)lv=4.+a*1.6;else if(r<a){bool f=(a-r)/ur<1.6;lv=f?5.:2.;al*=f?.85:.34;}else{lv=1.;al*=.2;}al*=b;}
/* 予兆の帯。根もとから満ちる */
else ${is('zoneL')}{float e=min((1.-abs(A.x))*hs.x/ux,(1.-abs(A.y))*hs.y/uy);if(e<1.1){lv=0.;al*=.9;}else if(e<3.1)lv=4.+a*1.6;else{float m=mod(P.x+hs.x-abs(P.y)*-.9,26.);bool ch=m<3.&&abs(A.y)<.55;if(x01<a){bool f=(a-x01)*2.*hs.x/ux<1.6;lv=f?5.:ch?3.6:2.;al*=f?.85:ch?.6:.34;}else{lv=ch?3.:1.;al*=ch?.45:.2;}}al*=b;}
/* 足もとの陣 a:広がり b:消え具合 c:属性(0無 1炎 2水 3風 4光 5闇) */
else ${is('sigil')}{r/=max(a,.02);ur/=max(a,.02);if(r>1.||grain<b*1.1)discard;float e=(1.-r)/ur,g=an+floor(uTime*10.)*.035+sd;vec2 Q=vec2(cos(g),sin(g))*r;int k=int(c+.5);
if(e<1.)lv=1.;else if(e<2.7)lv=5.2;else if(abs(r-.8)<ur*.6)lv=4.4;else if(r>.8&&r<.95&&fract(g*(k==4?16.:12.)/6.2832)<.34)lv=3.6;else if(r<.8){float w=ur*.62;
if(k==0){for(int i=0;i<2;i++){float q=mod(g+float(i)*PI*.25,PI*.5)-PI*.25;if(abs(r*cos(q)-.566)<w)lv=4.6;}if(abs(r-.3)<w)lv=4.;}
else if(k==1){float q=mod(g,PI*2./3.)-PI/3.;if(abs(r*cos(q)-.4)<w)lv=5.;q=mod(g+PI,PI*2./3.)-PI/3.;if(abs(r*cos(q)-.2)<w)lv=5.8;}
else if(k==2){if(abs(r-.56-.08*sin(g*6.))<w)lv=5.;if(abs(r-.3-.05*sin(g*6.+PI))<w)lv=4.2;}
else if(k==3){float f=fract(g/6.2832*3.+r*1.5);if(r>.2&&f<.03+w*.5/max(r,.2))lv=5.;}
else if(k==4){float q=mod(g,PI*.25)-PI*.125;if(r>.3&&abs(r*sin(q))<w)lv=5.4;if(abs(r-.3)<w)lv=5.;}
else{float q=length(Q-vec2(.16,0.));if(abs(r-.56)<w&&q>.44)lv=4.8;if(abs(q-.44)<w&&r<.56)lv=4.8;}}if(lv<0.){lv=.6;al*=.26;}}
/* 地面に広がる範囲技 a:属性 */
else ${is('area')}{if(r>1.)discard;int k=int(a+.5);float F=eo(t*1.15);
if(k==1){float R=F*(.86+.14*vn(cs*5.+sd)),bk=R-.5*(1.-t*.55),u=(r-bk)/(R-bk);if(r>R||u<0.)discard;float n=vn(P*vec2(.13,.17)+vec2(sd*5.,-tq*.35));if(n<.2+(1.-u)*.42+t*.32)discard;lv=1.2+u*4.+n*2.4-t*2.4;}
else if(k==2){for(int i=0;i<3;i++){float R=F-float(i)*.25,w=max(ur,.055*(1.-t*.6)*(1.-float(i)*.22));if(R>.04){float d=abs(r-R-.014*sin(an*9.+float(i)*2.));if(d<w&&vn(cs*7.+float(i)*3.+sd)>t*1.15-.35){lv=max(lv,6.4-float(i)*1.4-d/w*2.6);}}}}
else if(k==3){float f=fract(an/6.2832*4.-r*1.15+t*1.7+sd),q=r/max(F,.01),w=.3*(1.-t)*sin(PI*clamp(q,0.,1.))+.015;if(q>1.||q<.16||f>w)discard;if(grain<t*1.2-.35)discard;lv=2.6+f/w*3.8;}
else if(k==4){float n=16.,z=(an/6.2832+.5)*n+sd*3.,id=mod(floor(z),n),L=F*(.62+.38*h1(vec2(id,sd*9.))),w=(1.-t*.9)*(1.-r/L)*1.35,q=abs(fract(z)-.5)*2.;if(r>L||r<t*.75||q>w)discard;lv=q>w*.72?2.4:6.9-r*2.;}
else if(k==5){float R=max(.02,1.-F*.8),s=fract(an/6.2832*8.+r*1.1+t*1.2+sd),u=(r-R)/.42;if(r<R){if(grain<.34+t*.75)discard;lv=.6+vn(P*.12+sd)*1.6;al*=.85;}else if(u<1.&&s<.46*(1.-u))lv=1.6+(1.-u)*3.;else discard;}
else{float th=.2*(1.-t*.6),R=F-th*.55*vn(cs*7.+sd*9.),u=(R-r)/th;if(u<0.)discard;if(u<1.){if(vn(cs*9.+u)<t*1.15-.25+u*.3)discard;lv=6.2-u*3.8-t*1.4;}else{float z=an/6.2832*30.,id=floor(z);if(h1(vec2(id,sd*9.))<.5||abs(fract(z)-.5)>.26*(1.-t)||r<R*(.45+.3*h1(vec2(id,3.)))||t>.7)discard;lv=3.2;}}if(lv<0.)discard;}
/* 一直線の技 a:属性。根もとから先へ走る */
else ${is('lane')}{int k=int(a+.5);float hd=min(1.,t*3.),tl=max(0.,(t-.3)*1.5);if(x01>hd||x01<tl)discard;float q=(x01-tl)/max(.01,hd-tl),w=sqrt(clamp((hd-x01)*2.*hs.x/hs.y,0.,1.))*smoothstep(0.,.45,q),y=abs(A.y);
if(k==1){float n=vn(vec2(P.x*.09-tq*.9,P.y*.17+sd*9.)),u=y/max(.01,w*(.5+.6*n));if(u>1.||grain<t*.9-.4)discard;lv=1.4+(1.-u)*4.2+n*1.6-t*1.4;}
else if(k==2){float yc=.2*sin(P.x*.08-tq*.7+sd*6.),u=abs(A.y-yc)/max(.01,w*.72);if(u>1.)discard;float s=vn(vec2(P.x*.055-tq*.55,P.y*.2+sd*9.));lv=u>.84?6.6:s>.66?6.:s>.48?4.6:s>.3?3.4:2.6;if(grain<t*1.1-.45)discard;}
else if(k==3){for(int i=0;i<4;i++){float f=float(i),yc=(f-1.5)*.42+.13*sin(P.x*.06+f*2.1-tq*.6),z=fract(x01*1.6-f*.27+sd),d=abs(A.y-yc)*hs.y,h=max(uy*.55,3.4*sin(PI*z/.82)*(1.-t*.55));if(d<h&&z<.82&&yc*yc<w+.1)lv=max(lv,d>h*.7&&h>1.5?1.8:6.4-d*1.2);}}
else if(k==4){float u=y/max(.01,w*.92*(1.-t*.7));if(u<.2)lv=6.9;else if(u<.3)lv=2.6;else if(u<1.){float z=h1(vec2(floor(P.y/3.),sd*9.));if(z<.35||q<z*.8||q>.55+z*.45)discard;lv=q>.4+z*.4?6.:4.6-u*1.6;}else if(abs(y-.86)*hs.y<uy*.6&&t<.55)lv=4.4;}
else if(k==5){float n=vn(vec2(P.x*.16-tq*.4,sd*9.+step(0.,A.y)*5.)),u=y/max(.01,w*(.38+.62*n));if(u>1.||grain<t*1.1-.42)discard;lv=u>.74?4.6:u>.5?2.2:.7;}
else{float id=floor(P.y/5.),z=h1(vec2(id,sd*9.)),u=fract(x01*1.5-z)/.7,v=abs(fract(P.y/5.)-.5)*2.;if(y>w||u>1.||v>1.05*pow(u,.6)*min(1.,(1.-u)*5.))discard;lv=v>.72?2.:2.8+u*4.2-t*1.2;}if(lv<0.)discard;}
/* 弧の斬撃 a:始まりの角 b:振り幅(符号=回る向き) c:太さ(半径に対して)。一枚目でほぼ全形、尾から消える */
else ${is('slash')}{float g=(an-a)*sign(b);g=mod(g+.4,6.2832)-.4;float k=g/abs(b),hd=.62+.38*eo(t*4.),tl=pow(clamp((t-.16)/.84,0.,1.),1.3)*.96;if(k<tl||k>hd||r>1.)discard;float q=(k-tl)/max(.01,hd-tl),th=c*pow(sin(PI*min(1.,.06+q*.9)),.8)*(1.-t*.55),u=(1.-r)/max(th,ur*.8);if(u>1.)discard;if(u>.5&&vn(vec2(k*11.+sd*5.,u*1.6))<u*.42+t*.5-.08)discard;lv=u>.84?1.5:(u<.36?6.9:u<.6?5.3:3.7)-(1.-q)*1.7-t*1.3;}
/* 当たった所の切り傷。細い弓なり b:太さ(点) c:反り */
else ${is('cut')}{float hd=-1.+2.*eo(.5+t*3.5),y=A.y-c*(1.-A.x*A.x)+c*.5,d=abs(y)*hs.y,w=b*pow(max(0.,1.-A.x*A.x),.9)*(1.-eo(t*1.1)*.92);if(A.x>hd||A.x<-1.+max(0.,t-.45)*2.4||d>max(w,.42)+(w>.9?.95:0.))discard;lv=d>max(w,.42)?1.4:(d<w*.5?7.:4.8)-t*1.8;}
/* 突き b:太さ(点)。先が鋭く、尾は後ろから消える */
else ${is('thrust')}{float hd=min(1.,.62+t*2.6),tl=max(0.,(t-.12)*1.12),q=(x01-tl)/max(.01,hd-tl),d=abs(P.y),w=b*pow(max(q,0.),1.3)*min(1.,(hd-x01)*2.*hs.x/(b*3.2));if(q<0.||q>1.)discard;if(d<max(w,.45))lv=(d<w*.46?7.:4.8)-t*1.6;else if(w>1.&&d<w+.95)lv=1.4;else if(t<.6&&abs(d-b-2.6)<.55&&q>.25&&q<.66)lv=3.6;else discard;}
/* 打ち込みの星形 a:とげの数 b:とげの太さ */
else ${is('burst')}{float z=(an/6.2832+.5)*a+sd*5.,id=mod(floor(z),a),f=abs(fract(z)-.5)*2.,L=(.5+.5*h1(vec2(id,sd*17.)))*min(1.,.62+t*2.4),w=(1.-r/L)*b*1.6,cr=.3*(1.-t);if(r<t*1.2-.36)discard;if(r<cr)lv=7.;else if(r<L&&f<w)lv=f/w>.7?1.8:6.9-r/L*2.8-t*1.4;else discard;}
/* 四つ角の光 a:傾き */
else ${is('cross')}{float C=cos(a),S=sin(a);vec2 q=abs(vec2(A.x*C+A.y*S,A.y*C-A.x*S));float v=sqrt(q.x)+sqrt(q.y),z=1.-t*t*.72;if(v>z&&!((q.y*hs.y<.5&&q.x<z*z)||(q.x*hs.x<.5&&q.y<z*z)))discard;lv=v>z*.84?2.:7.4-v*2.4;}
/* 立つ炎 b:1で燃え続ける */
else ${is('flame')}{float en=b>.5?1.:sin(PI*min(1.,t*.88+.2)),n=vn(vec2(P.x*.2+sd*9.,P.y*.16-tq*.5)),sw=sin(P.y*.17-tq*.8+sd*6.)*.2*y01,f=en*pow(max(0.,1.-y01/max(en,.05)),.62)*min(1.,.5+y01*5.)-abs(A.x+sw)+(n-.55)*.7*(.25+y01);if(f<0.||y01>en*1.02)discard;lv=1.3+f*7.6-y01*1.4;}
/* 水はね。王冠の形に立ち、しずくになって落ちる */
else ${is('crown')}{float Y=(A.y+1.)*hs.y,q=.14+t*.86,e=eo(t),ws=clamp(hs.x/21.,.5,1.2);for(int i=0;i<7;i++){float s=(float(i)-3.+(h1(vec2(float(i)+9.,sd*31.))-.5)*1.1)/3.,h=h1(vec2(float(i),sd*13.)),T=max(2.,(.5+.5*h)*(1.-.4*abs(s))*8.*q*(1.-q)*hs.y),x1=s*(.85+.3*h)*hs.x*(.3+.68*e),x0=x1*.42;vec2 tp=vec2(x1*(1.+t*.25),T+t*5.*h);float rr=(1.+1.3*h)*(1.-t*.4)*ws;vec2 d2=vec2(P.x,Y)-tp;if(dot(d2,d2)<rr*rr){lv=d2.x-d2.y<0.?6.8:4.4;continue;}
float k=1.-sqrt(max(0.,1.-Y/T)),w=mix(5.4,.45,k)*(1.-t*.6)*ws,d=P.x-mix(x0,x1,k);if(Y<T&&abs(d)<w&&k>(t-.38)*1.8){float l=d<-w*.3?6.2:d<w*.35?4.4:2.4;lv=max(lv,l);}}float sh2=5.*(1.-t*1.4)*(1.-abs(P.x)/(hs.x*(.3+.6*e)));if(Y<sh2)lv=max(lv,Y>sh2-1.2&&abs(P.x)<hs.x*.3?5.2:3.4);if(lv<0.)discard;}
/* 光の柱 */
else ${is('pillar')}{float w=t<.1?.5+t*4.:pow(1.-(t-.1)/.9,1.4)*.9,x=abs(A.x),Y=(A.y+1.)*hs.y;if(x>w||Y<hs.x*.3*(1.-sqrt(max(0.,1.-x*x/(w*w)))))discard;if(y01>.45&&vn(vec2(P.x*.5+sd*9.,P.y*.05+tq*.2))<(y01-.45)*1.7)discard;lv=x<w*.4?7.:x<w*.7?5.4:x<w*.86?3.6:1.8;}
/* 闇。すじが中心へ吸い込まれ、玉がしぼむ */
else ${is('dark')}{float pu=1.-eo(t)*.62,s=fract(an/6.2832*5.+r*1.2+t*1.5+sd),R=.4*sin(PI*min(1.,t*.95+.12));if(r<R)lv=r>R-ur*1.7?5.4:r>R*.62?1.2:.2;else if(r<pu&&s<.5*(1.-(r-R)/max(.05,pu-R)))lv=1.4+(1.-s*2.)*3.2;else discard;}
/* 煙と土ぼこり */
else ${is('puff')}{float m=-1.;for(int j=0;j<5;j++){float g=float(j)*1.257+sd*6.,q=(.2+.42*eo(t))*(j==0?.2:1.),R=(.42-.05*mod(float(j),2.))*(1.-t*t*.8);vec2 d=A-vec2(cos(g)*q,sin(g)*q*.75+t*.15);float l=length(d);if(l<R)m=max(m,3.2+(R-l)*4.+(d.y-d.x)*2.6);}if(m<0.||grain<t*1.2-.45)discard;lv=m-t*1.2;}
/* 飛ぶ術の玉。尾を引く */
else ${is('orb')}{float R=hs.y*.72,X=P.x-hs.x+hs.y;float d=length(vec2(X,P.y));if(d<R)lv=d<R*.5?7.:d<R*.78?5.6:4.;else if(X<0.){float q=1.+X/(2.*hs.x-hs.y),w=R*pow(max(q,0.),.9)*(.45+.75*vn(vec2(P.x*.22+tq*1.3,P.y*.3+sd)));if(abs(P.y)>w)discard;lv=1.4+q*3.2;}else discard;}
/* 矢 */
else ${is('arrow')}{float d=abs(P.y),e=hs.x-P.x;if(e<4.6&&d<e*.42+.3)lv=6.8;else if(P.x<-hs.x+4.&&P.x>-hs.x+d*.8&&d<1.7)lv=5.6;else if(d<.6)lv=4.6;else if(d<1.6||(e<5.6&&d<e*.42+1.3))lv=1.1;else discard;}
/* 弾 */
else ${is('bullet')}{if(abs(P.y)>max(.6,hs.y*x01))discard;lv=2.4+x01*4.4;}
/* 守りの膜 */
else ${is('dome')}{if(r>1.)discard;float e=(1.-r)/ur;vec2 h=vec2(P.x/9.+40.,P.y/8.+40.);h.x+=mod(floor(h.y),2.)*.5;bool gd=abs(fract(h.x)-.5)>.42||abs(fract(h.y)-.5)>.42;float s=abs(y01-t*1.35);if(grain<(t-.55)*2.2)discard;if(e<1.8)lv=5.8;else if(gd&&s<.24)lv=6.-s*13.;else discard;}
/* 上り・下りの矢じり a:1で上 -1で下 */
else ${is('chev')}{for(int j=0;j<3;j++){float q=-hs.y+(t*1.5-float(j)*.24)*2.*hs.y,d=P.y*a-q+abs(P.x)*.62;if(abs(d)<2.5&&abs(A.x)<1.-float(j)*.16&&q>-hs.y)lv=max(lv,abs(d)>1.4||abs(A.x)>.9-float(j)*.16?1.2:5.4-float(j)*.9);}if(lv<0.||grain<(t-.6)*2.4)discard;}
/* かけら */
else ${is('tri')}{if(abs(A.x)>1.-y01)discard;lv=A.x<-.1?6.4:3.6;}
/* 氷のとげ。体の足もとから立つ a:本数の半分 */
else ${is('crystal')}{float Y=(A.y+1.)*hs.y,g=min(1.,t*4.);for(float j=-2.;j<=2.;j+=1.){if(abs(j)>a)continue;float H=(1.-abs(j)*.24)*(.86+.14*h1(vec2(j+5.,sd)))*g*2.*hs.y,xc=j*hs.x*.34+j*.13*Y,w=hs.x*.21*(1.-Y/max(H,.1));if(Y<H&&abs(P.x-xc)<w)lv=max(lv,P.x-xc<-w*.2?6.4:P.x-xc<w*.4?4.6:3.);}if(lv<0.)discard;}
/* しびれの火花 */
else ${is('zap')}{float s=x01*6.,i=floor(s),y0=(h1(vec2(i,tq+sd))-.5)*1.5,y1=(h1(vec2(i+1.,tq+sd))-.5)*1.5,y=mix(y0,y1,s-i)*sin(PI*x01),d=abs(A.y-y)*hs.y;if(d>1.3*(1.-t)+.3)discard;lv=7.-d*1.6;}
/* 続く間の輪 a:切れ目の数 b:線の割合 c:回り */
else ${is('halo')}{float e=(1.-r)/ur;if(r>1.||e>2.6||fract(an/6.2832*a+c)>b)discard;lv=e<1.?1.4:4.6;}
if(lv<0.)discard;vec3 C=texelFetch(uPal,ivec2(int(clamp(lv,0.,7.)),pal),0).rgb;C=mix(C,uHz.rgb,clamp((vW-1.)*uHz.w,0.,.8)*.6);al=clamp(al,0.,1.);o=vec4(C*al,al);}`;
  SL.FXGL = { SH, VX, VM, FX };
})();
