// Yalnız geliştirme: doku reçeteleri. `npm run bake` bunları public/tex/*.webp olarak pişirir, oyun hazır dosyaları yükler.
import * as THREE from 'three';
const LIB = `
precision highp float; varying vec2 vUv; uniform vec3 uCol; uniform float uSeed;
float h1(vec2 p,vec2 per){p=mod(p,per)+uSeed*17.3;vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p,vec2 per){return vec2(h1(p,per),h1(p+57.,per));}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,per),h1(i+vec2(1,0),per),f.x),mix(h1(i+vec2(0,1),per),h1(i+vec2(1,1),per),f.x),f.y);}
float fbm(vec2 p,vec2 per,int o){float a=.5,s=0.,n=0.;for(int i=0;i<8;i++){if(i>=o)break;s+=a*vn(p,per);n+=a;a*=.52;p*=2.;per*=2.;p+=per*.37;}return s/n;}
float crack(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);vec2 mg,mr;float md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h2(i+g,per)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}md=8.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),r=g+h2(i+g,per)-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return md;}
float cellId(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);float md=8.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h2(i+g,per)-f;float d=dot(r,r);if(d<md){md=d;id=h1(i+g+9.,per);}}return id;}
vec3 plasterC(vec2 u,vec2 P,vec2 per,out float hh,out float ro){
  float big=fbm(P*1.,per,6),mid=fbm(P*4.+3.,per*4.,5),fin=fbm(P*32.,per*32.,3);
  vec3 c=mix(vec3(.30,.255,.165),vec3(.52,.455,.32),smoothstep(.25,.75,big));
  c=mix(c,vec3(.40,.40,.30),smoothstep(.5,.75,mid)*.5); c*=.82+.36*mid; c*=.92+.16*fin;
  float drip=vn(vec2(P.x*9.,P.y*.5+2.),vec2(per.x*9.,per.y))*vn(vec2(P.x*31.,P.y*.3),vec2(per.x*31.,per.y)); c=mix(c,vec3(.12,.085,.045),smoothstep(.32,.75,drip)*smoothstep(.1,1.,u.y)*.75);
  hh=.5+.08*(mid-.5)+.03*fin; ro=.86+.1*mid;
  float cr=crack(P*1.5+vec2(fbm(P*3.,per*3.,4),fbm(P*3.+7.,per*3.,4))*.9,per*1.5); float cm=smoothstep(.45,.62,fbm(P*1.+11.,per,3)); float ck=(1.-smoothstep(0.,.022,cr))*cm; c*=1.-.75*ck; hh-=.14*ck;
  float edge=smoothstep(.35,0.,u.y)*.13+smoothstep(.8,1.,u.y)*.09;
  float pe=fbm(P*1.6+21.,per*1.6*5./5.,7)+edge; float pk=smoothstep(.665,.672,pe),rim=smoothstep(.645,.668,pe)*(1.-pk);
  vec3 under=mix(vec3(.17,.12,.075),vec3(.30,.235,.17),fbm(P*vec2(3.,24.),per*vec2(3.,24.),4)); float la=fract(u.y*46.); float lath=smoothstep(.0,.1,la)*smoothstep(1.,.86,la); under*=mix(.22,1.,lath)*(.7+.5*fin);
  c=mix(c,vec3(.62,.57,.45),rim*.6); c=mix(c,under,pk); hh=mix(hh+rim*.05,.22+.1*lath,pk); ro=mix(ro,.95,pk);
  c*=mix(.38,1.,smoothstep(0.,.2,u.y+.12*(mid-.5))); c*=mix(.5,1.,smoothstep(1.,.86,u.y+.14*(big-.5))); return c; }
void surf(vec2 u,out vec3 c,out float hh,out float ro){
  c=uCol;hh=.5;ro=.8;
#if KIND==0
  c=plasterC(u,u*vec2(8,4),vec2(8,4),hh,ro);
#elif KIND==1 // duvar kâğıdı
  vec2 per=vec2(8,4),P=u*per; vec2 g=u*vec2(16.,8.); g.y+=mod(floor(g.x),2.)*.5; vec2 q=fract(g)-.5; float a=abs(q.x),r=length(q*vec2(1.25,.9)),t=atan(q.y,a);
  float m=smoothstep(.02,.0,abs(r-.30-.07*cos(t*5.))-.016); m=max(m,smoothstep(.02,.0,r-.11-.05*cos(t*8.))); m=max(m,smoothstep(.02,0.,abs(a-.10-.09*sin(q.y*11.))-.013)*step(.2,abs(q.y))); m=max(m,smoothstep(.02,0.,length(vec2(a,abs(q.y))-vec2(.34,.34))-.05));
  float big=fbm(P,per,6),mid=fbm(P*4.,per*4.,5),fin=vn(u*vec2(900,450),vec2(900,450)); c=mix(uCol*.62,uCol*1.35+.02,m*(.55+.45*mid)); c*=.75+.5*big; c=mix(c,vec3(.33,.26,.14)*(.5+big),smoothstep(.45,.8,mid)*.55);
  hh=.62+.05*m+.02*fin; ro=mix(.82,.6,m); float seam=abs(fract(u.x*12.)-.5); c*=mix(.55,1.,smoothstep(.0,.012,.5-seam));
  float drip=vn(vec2(P.x*7.,P.y*.4),vec2(per.x*7.,per.y)); c=mix(c,vec3(.10,.07,.035),smoothstep(.62,.95,drip)*smoothstep(.2,1.,u.y)*.8);
  float pe=fbm(P*vec2(1.6,1.)*1.25+31.,per*vec2(1.6,1.)*1.25,7)+smoothstep(.7,1.,u.y)*.12+smoothstep(.2,0.,u.y)*.08; float pk=smoothstep(.638,.643,pe),rim=smoothstep(.61,.64,pe)*(1.-pk); float h2_,r2; vec3 pc=plasterC(u,P+vec2(2.,0.),per,h2_,r2);
  c=mix(c,c*.6+vec3(.16,.13,.08),rim*.8); hh+=rim*.12; c=mix(c,pc,pk); hh=mix(hh,h2_*.8,pk); ro=mix(ro,r2,pk); c*=mix(.4,1.,smoothstep(0.,.2,u.y+.1*mid)); c*=mix(.5,1.,smoothstep(1.,.85,u.y));
#elif KIND==2 // fayans + üstte sıva
  vec2 per=vec2(8,4),P=u*per; float h_,r_; vec3 pc=plasterC(u,P,per,h_,r_); vec2 g=u*vec2(40.,20.); g.x+=mod(floor(g.y),2.)*.5; vec2 id=floor(g),q=abs(fract(g)-.5); float e=max(q.x,q.y); float gr=smoothstep(.45,.475,e); float rnd=h1(id,vec2(40,20)); float big=fbm(P*2.,per*2.,6);
  c=vec3(.50,.51,.44)*(.75+.4*rnd); c=mix(c,vec3(.20,.13,.06),smoothstep(.45,.8,big)*.8); float cr=crack(P*5.+big*2.,per*5.); c*=1.-.7*(1.-smoothstep(0.,.02,cr))*step(.62,rnd); c=mix(c,vec3(.05,.04,.03),gr); hh=.7-.2*gr+.03*rnd; ro=mix(.22+.4*smoothstep(.4,.7,big),.95,gr);
  float gone=step(.9,rnd)*step(.4,big)+step(.55,u.y); gone=clamp(gone,0.,1.); c=mix(c,pc*mix(1.,.6,step(u.y,.55)),gone); hh=mix(hh,h_*.6,gone); ro=mix(ro,r_,gone); float tr=step(.55,u.y)*step(u.y,.575); c=mix(c,vec3(.05,.07,.06),tr); hh=mix(hh,.85,tr); ro=mix(ro,.3,tr);
#elif KIND==3 // ahşap zemin (tahtalar v boyunca)
  float n=20.,x=u.x*n,i=floor(x),f=fract(x),off=h1(vec2(i,3.),vec2(n,99.)); float yy=u.y*2.+off,j=floor(yy),fy=fract(yy); float id=h1(vec2(i,mod(j,2.)+7.),vec2(n,99.)); vec2 per=vec2(8,8),P=u*per;
  float gr=fbm(vec2(u.x*160.+id*40.,u.y*6.+id*9.),vec2(1e4),5),ring=sin((gr*9.+u.x*90.)*3.)*.5+.5; c=mix(vec3(.075,.042,.022),vec3(.23,.135,.072),gr)*(.55+.75*id); c*=.8+.25*ring; float big=fbm(P,per,6); c=mix(c,vec3(.15,.13,.105),smoothstep(.42,.75,big)*.65); c*=.8+.4*vn(u*vec2(700,90),vec2(700,90));
  float gap=max(smoothstep(.465,.49,abs(f-.5)),smoothstep(.494,.499,abs(fy-.5))); c*=1.-.92*gap; hh=.6+.1*(id-.5)+.1*gr-.45*gap-.05*smoothstep(.3,.5,abs(f-.5)); ro=mix(.42,.8,smoothstep(.35,.65,big))+.12*gr; float sc=smoothstep(.75,.95,vn(vec2(u.x*300.,u.y*5.),vec2(300,5))); c=mix(c,c*1.7,sc*.4);
#elif KIND==4 // koyu mobilya ahşabı
  vec2 per=vec2(4,4); float w=fbm(u*vec2(3,1.),vec2(3,1),3); float gr=fbm(vec2(u.x*50.+w*7.,u.y*3.),vec2(1e4),5); float ring=pow(.5+.5*sin((u.x*26.+w*13.+gr*2.)*3.14),2.); c=mix(vec3(.30,.27,.24),vec3(.95,.85,.72),gr*.7+.3*ring); float big=fbm(u*per*2.,per*2.,5); c*=.6+.6*big; float s=smoothstep(.8,.97,vn(vec2(u.x*170.,u.y*7.),vec2(170,7))); c=mix(c,vec3(.9,.8,.65),s*.3); hh=.5+.07*gr+.03*ring-.06*s; ro=.36+.35*big;
#elif KIND==5 // kumaş
  vec2 g=u*160.; float w=sin(g.x*6.283)*sin(g.y*6.283); float big=fbm(u*6.,vec2(6),6); c=vec3(.85)*(.5+.75*big); c*=.85+.15*w; c=mix(c,vec3(.32,.24,.15),smoothstep(.52,.72,fbm(u*4.+5.,vec2(4),6))*.6); hh=.5+.08*w+.25*fbm(u*9.,vec2(9),4); ro=.97;
#elif KIND==6 // paslı metal
  float big=fbm(u*5.,vec2(5),7),f=fbm(u*40.,vec2(40),4); float r=smoothstep(.43,.58,big); c=mix(vec3(.75,.74,.72)*(.7+.4*f),vec3(.42,.19,.075)*(.4+1.1*f),r); hh=.5+.2*r*f-.05*r; ro=mix(.42,.95,r);
#elif KIND==7 // taş zemin
  vec2 g=u*5.; float cr=crack(g,vec2(5)),id=cellId(g,vec2(5)); float f=fbm(u*24.,vec2(24),6),big=fbm(u*4.,vec2(4),5); c=mix(vec3(.13,.12,.105),vec3(.26,.245,.21),f)*(.7+.5*id); c*=.6+.7*big; float e=1.-smoothstep(.01,.05,cr); c*=1.-.75*e; hh=.6+.18*f-.4*e+.07*id; ro=mix(.92,.35,smoothstep(.55,.7,big));
#elif KIND==8 // damalı fayans zemin
  vec2 g=u*8.; vec2 id=floor(g),q=abs(fract(g)-.5); float ck=mod(id.x+id.y,2.),rnd=h1(id,vec2(8)); float e=smoothstep(.478,.492,max(q.x,q.y)); float big=fbm(u*5.,vec2(5),7); c=mix(vec3(.03,.032,.03),vec3(.40,.385,.32),ck)*(.75+.4*rnd); c=mix(c,vec3(.13,.095,.055),smoothstep(.42,.7,big)*.8); float cr=(1.-smoothstep(0.,.02,crack(u*13.+big,vec2(13))))*step(.55,rnd); c*=1.-.7*cr; c=mix(c,vec3(.02),e); hh=.6-.3*e-.1*cr+.04*rnd; ro=mix(.2,.75,smoothstep(.35,.65,big));
#elif KIND==9 // tavan
  vec2 per=vec2(4),P=u*per; float big=fbm(P,per,6),f=fbm(P*12.,per*12.,4); c=mix(vec3(.24,.21,.155),vec3(.44,.40,.31),big)*(.8+.3*f); float st=fbm(P*1.+9.,per,6); float rg=smoothstep(.5,.56,st)-smoothstep(.56,.7,st)*.6; c=mix(c,vec3(.13,.085,.04),rg*.8); float cr=crack(P*1.5+fbm(P*4.,per*4.,4),per*1.5); float k=(1.-smoothstep(0.,.018,cr)); c*=1.-.7*k; float pe=smoothstep(.66,.667,fbm(P*2.+4.,per*2.,7)); c=mix(c,vec3(.10,.075,.05),pe); hh=.5+.05*f-.2*k-.25*pe; ro=.94;
#elif KIND==10 // yol halısı: u enine
  float x=abs(u.x-.5)*2.; float big=fbm(u*vec2(3,4),vec2(3,4),6),f=vn(u*vec2(220,440),vec2(220,440)); vec2 q=abs(fract(u*vec2(3.,6.)+vec2(.0,0.))-.5); float d=q.x+q.y; float m=smoothstep(.03,.0,abs(d-.36)-.03)+smoothstep(.03,0.,d-.13); m+=smoothstep(.03,0.,abs(length(q)-.24)-.018);
  c=mix(vec3(.17,.022,.018),vec3(.27,.17,.075),clamp(m,0.,1.)*step(x,.74)); float b=smoothstep(.76,.77,x)*smoothstep(.95,.94,x); float zz=step(.5,fract(u.y*30.+x*3.)); c=mix(c,mix(vec3(.24,.16,.07),vec3(.03,.025,.03),zz),b); c=mix(c,vec3(.10,.012,.012),step(.95,x)); c*=.55+.8*big; c=mix(c,vec3(.13,.10,.07),smoothstep(.48,.72,big)*.7+.25*smoothstep(.5,.0,x)); c*=.65+.6*f; hh=.4+.3*f+.1*big; ro=1.;
#elif KIND==11 // oda halısı
  vec2 p=abs(u-.5)*2.; float e=max(p.x,p.y); float big=fbm(u*5.,vec2(5),6),f=vn(u*460.,vec2(460)); vec2 q=abs(fract(u*7.)-.5); float d=q.x+q.y; float m=smoothstep(.04,0.,abs(d-.33)-.04)+smoothstep(.03,0.,length(q)-.09); float r=length((u-.5)*vec2(2.)),t=atan(u.y-.5,u.x-.5); float md=.42+.07*cos(t*8.);
  c=mix(uCol,uCol*.35+vec3(.16,.11,.05),clamp(m,0.,1.)); c=mix(c,vec3(.035,.035,.055),smoothstep(.02,0.,r-md)); c=mix(c,vec3(.25,.17,.08),smoothstep(.02,0.,abs(r-md)-.02)+smoothstep(.02,0.,r-.12-.06*cos(t*6.))); c=mix(c,vec3(.04,.03,.035),smoothstep(.8,.81,e)); c=mix(c,vec3(.23,.15,.07),smoothstep(.8,.81,e)*step(.55,vn(u*50.,vec2(50)))); c=mix(c,uCol*.5,step(.95,e)); c*=.5+.8*big; c=mix(c,vec3(.11,.09,.065),smoothstep(.5,.75,big)*.8); c*=.65+.6*f; hh=.4+.3*f; ro=1.;
#elif KIND==12 // kar
  float big=fbm(u*4.,vec2(4),6),mid=fbm(u*14.+3.,vec2(14),5),f=vn(u*420.,vec2(420)); c=mix(vec3(.50,.56,.66),vec3(.80,.84,.90),smoothstep(.25,.7,big)); c*=.9+.16*mid; c+=step(.93,h1(floor(u*512.),vec2(512)))*.12; float tw=smoothstep(.985,.995,h1(floor(u*170.),vec2(170))); c=mix(c,vec3(.14,.10,.07),tw*.8); hh=.5+.42*big+.16*mid+.035*f; ro=mix(.62,.95,mid);
#elif KIND==13 // ağaç kabuğu
  vec2 q=vec2(u.x*9.,u.y*3.); q.x+=(fbm(u*vec2(4,4),vec2(4),4)-.5)*1.6; float cr=crack(q,vec2(9,3)),f=fbm(u*vec2(30,9),vec2(30,9),5); float e=1.-smoothstep(.0,.16,cr); c=mix(vec3(.16,.125,.095),vec3(.34,.29,.24),f); c*=1.-.8*e; c=mix(c,vec3(.24,.28,.18),smoothstep(.55,.8,fbm(u*5.,vec2(5),5))*.5); hh=.6+.2*f-.5*e; ro=.95;
#elif KIND==14 // kütük duvar
  float n=11.,y=u.y*n,j=floor(y),fy=fract(y)-.5; float rd=sqrt(max(0.,1.-fy*fy*4.)); float id=h1(vec2(j,3.),vec2(99)); float gr=fbm(vec2(u.x*14.+id*30.,u.y*170.),vec2(1e4),5),big=fbm(u*vec2(8,4),vec2(8,4),6); c=mix(vec3(.12,.072,.04),vec3(.36,.235,.14),gr)*(.6+.6*id); c*=.55+.75*big; float ck=smoothstep(.0,.03,abs(fy+(fbm(vec2(u.x*9.,j),vec2(1e4),4)-.5)*.5)); c*=mix(.35,1.,ck); c*=.18+.82*pow(rd,.6); c=mix(c,vec3(.42,.38,.30)*(.6+.6*gr),smoothstep(.47,.495,abs(fy))*.5); hh=.2+.6*rd+.08*gr-.12*(1.-ck); ro=.85;
#elif KIND==15 // kaya
  vec2 P=u*vec2(8,4),per=vec2(8,4); float a=fbm(P,per,7),b=fbm(P*3.+a*2.,per*3.,6); float cr=crack(P*1.5+a*1.6,per*1.5),c2=crack(P*4.+b*1.4,per*4.); float e=1.-smoothstep(0.,.05,cr),e2=1.-smoothstep(0.,.05,c2); c=mix(vec3(.085,.08,.08),vec3(.27,.25,.235),b)*(.55+.8*a); c*=(1.-.6*e)*(1.-.3*e2); float v=smoothstep(.02,.0,abs(fbm(P*1.3+9.,per*1.3*10./13.*1.3,6)-.5)-.012); c=mix(c,vec3(.012,.011,.013),v*.95); hh=.35+.75*a+.3*b-.3*e-.08*e2; ro=mix(.93,.3,max(v,smoothstep(.55,.72,a)*.7));
#elif KIND==16 // çakıl zemin
  float cr=crack(u*34.,vec2(34)),id=cellId(u*34.,vec2(34)),c2=crack(u*80.,vec2(80)),i2=cellId(u*80.,vec2(80)),big=fbm(u*4.,vec2(4),6); float up=step(.55,id); float hs=smoothstep(0.,.3,mix(c2,cr,up)); c=mix(vec3(.10,.09,.08),vec3(.27,.25,.225),mix(i2,id,up)); c*=.25+.85*hs; c*=.55+.8*big; c=mix(c,vec3(.02,.019,.02),smoothstep(.5,.66,fbm(u*7.+5.,vec2(7),5))*.75); hh=.3+.35*hs*(.5+.5*up)+.35*big; ro=mix(.92,.35,smoothstep(.55,.72,big));
#elif KIND==17 // yığma taş duvar
  vec2 g=u*vec2(14.,8.); float j=floor(g.y); g.x+=mod(j,2.)*.5+h1(vec2(0.,j),vec2(1,8))*.3; vec2 id=vec2(mod(floor(g.x),14.),j),q=abs(fract(g)-.5); q+=(fbm(u*vec2(40,20),vec2(40,20),4)-.5)*.09; float e=smoothstep(.40,.47,max(q.x,q.y)),rnd=h1(id,vec2(14,8)),f=fbm(u*vec2(48,24),vec2(48,24),5),big=fbm(u*vec2(8,4),vec2(8,4),6); c=mix(vec3(.20,.19,.17),vec3(.40,.375,.32),f)*(.6+.6*rnd); c=mix(c,vec3(.13,.12,.10),e); c*=.55+.75*big; c=mix(c,vec3(.10,.12,.07),smoothstep(.55,.8,fbm(u*vec2(16,8)+3.,vec2(16,8),5))*.5); hh=.65+.16*f-.42*e+.1*rnd; ro=.93; c*=mix(.4,1.,smoothstep(0.,.18,u.y));
#endif
}`;
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bakeGeo = new THREE.PlaneGeometry(2, 2);
let nrm = null;
// Renk+yükseklik ve pürüzlülük tek geçişte (MRT); normal, yükseklikten ikinci ucuz geçişte çıkar.
export function prepare(kind, w, h, col = [1, 1, 1], strength = 1, seed = 0) {
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uCol: { value: new THREE.Vector3(...col) }, uSeed: { value: seed } }, vertexShader: VS.replace('varying', 'out'), fragmentShader: `#define KIND ${kind}\n${LIB.replace('varying', 'in')}\nlayout(location=0) out vec4 oA;layout(location=1) out vec4 oB;void main(){vec3 c;float a,b;surf(vUv,c,a,b);oA=vec4(max(c,0.),a);oB=vec4(1.,clamp(b,0.,1.),0.,1.);}`, depthTest: false });
  const scene = new THREE.Scene(); scene.add(new THREE.Mesh(bakeGeo, mat)); return { scene, mat, w, h, strength };
}
const RT = (w, h, type, count, an) => new THREE.WebGLRenderTarget(w, h, { type, count, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: an });
export function bake(R, j, an) {
  const { w, h } = j, A = RT(w, h, THREE.HalfFloatType, 2, an), B = RT(w, h, THREE.UnsignedByteType, 1, an), old = R.getRenderTarget(); R.setRenderTarget(A); R.render(j.scene, bakeCam); j.mat.dispose();
  if (!nrm) { nrm = new THREE.Scene(); nrm.add(new THREE.Mesh(bakeGeo, new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, uPx: { value: new THREE.Vector2() }, uS: { value: 1 } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv;uniform sampler2D t;uniform vec2 uPx;uniform float uS;void main(){vec2 x=vec2(uPx.x,0.),y=vec2(0.,uPx.y);vec3 n=normalize(vec3((textureLod(t,vUv-x,0.).a-textureLod(t,vUv+x,0.).a)*uS*9.,(textureLod(t,vUv-y,0.).a-textureLod(t,vUv+y,0.).a)*uS*9.,1.));gl_FragColor=vec4(n*.5+.5,1.);}' }))); }
  const u = nrm.children[0].material.uniforms; u.t.value = A.textures[0]; u.uPx.value.set(1 / w, 1 / h); u.uS.value = j.strength; R.setRenderTarget(B); R.render(nrm, bakeCam); R.setRenderTarget(old); return { map: A.textures[0], roughnessMap: A.textures[1], normalMap: B.texture };
}
export const bakeCamera = bakeCam;

export const RECIPES = [['plaster', 0, 2048, 1024, [1, 1, 1], 1, 0], ['paperRed', 1, 2048, 1024, [.20, .045, .035], .8, 1], ['paperGreen', 1, 2048, 1024, [.075, .11, .06], .8, 2], ['paperBlue', 1, 2048, 1024, [.085, .10, .125], .8, 3], ['tile', 2, 2048, 1024, [1, 1, 1], .8, 0],
  ['wood', 3, 1024, 1024, [1, 1, 1], 1, 0], ['stone', 7, 1024, 1024, [1, 1, 1], 1, 0], ['tileFloor', 8, 1024, 1024, [1, 1, 1], .7, 0], ['ceil', 9, 1024, 1024, [1, 1, 1], 1, 0], ['oak', 4, 512, 512, [1, 1, 1], .7, 0], ['cloth', 5, 512, 512, [1, 1, 1], .8, 0], ['metal', 6, 512, 512, [1, 1, 1], .8, 0], ['runner', 10, 512, 1024, [1, 1, 1], .5, 0], ['rugA', 11, 1024, 1024, [.17, .025, .02], .5, 1], ['rugB', 11, 1024, 1024, [.03, .055, .075], .5, 2],
  ['snow', 12, 1024, 1024, [1, 1, 1], .7, 0], ['bark', 13, 512, 1024, [1, 1, 1], 1, 0], ['logs', 14, 2048, 1024, [1, 1, 1], 1, 0], ['rock', 15, 2048, 1024, [1, 1, 1], 1.1, 0], ['gravel', 16, 1024, 1024, [1, 1, 1], 1, 0], ['stoneIn', 17, 2048, 1024, [1, 1, 1], 1, 0]];
export async function exportAll(R, only) {
  const out = {}; const cp = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, uG: { value: 0 } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv;uniform sampler2D t;uniform float uG;void main(){vec3 c=texture2D(t,vUv).rgb;if(uG>.5)c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}' }), sc = new THREE.Scene(); sc.add(new THREE.Mesh(bakeGeo, cp));
  for (const [k, kind, w, h, col, st, seed] of RECIPES.filter(r => !only || only.includes(r[0]))) { const m = bake(R, prepare(kind, w, h, col, st, seed), 1); for (const [n, t, g, d, q] of [['c', m.map, 1, 1, .84], ['n', m.normalMap, 0, 1, .86], ['r', m.roughnessMap, 0, 2, .8]]) { const W = w / d, H = h / d, rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }); cp.uniforms.t.value = t; cp.uniforms.uG.value = g; R.setRenderTarget(rt); R.render(sc, bakeCam); const px = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(null); rt.dispose(); const c = document.createElement('canvas'); c.width = W; c.height = H; const im = new ImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray(y * W * 4, (y + 1) * W * 4), (H - 1 - y) * W * 4); c.getContext('2d').putImageData(im, 0, 0); out[k + '_' + n] = c.toDataURL('image/webp', q).split(',')[1]; } }
  return out;
}
