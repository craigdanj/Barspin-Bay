// One material draws the whole city. uN blends the day finish into the night finish; lamps, wet and rain follow it.
import * as THREE from '../vendor/three.module.min.js';
import { M } from './geo.js';

export const WORLD = 512; // metres covered by the ground shade and light maps
const common = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}
`;
const vertex = `
attribute vec4 aM; attribute vec4 aF;
uniform vec4 uPal[72]; uniform float uTime; uniform mat4 uTexMat;
varying vec3 vW; varying vec3 vN; flat varying vec4 vC; varying vec2 vUv; flat varying vec3 vS; varying vec4 vR;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
  vec3 q=position; mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
  mm=modelMatrix*instanceMatrix;
  #endif
  if(aF.w==22.) q.z+=sin(uTime*7.+modelMatrix[3].x+modelMatrix[3].z)*aF.x*(.9-q.y)*.55;
  vec4 worldPosition=mm*vec4(q,1.);
  if(aF.w==12.){float s=clamp(worldPosition.y-1.,0.,6.)*.018;worldPosition.x+=sin(uTime*1.3+worldPosition.x*.4)*s;worldPosition.z+=cos(uTime*1.1+worldPosition.z*.4)*s;}
  vec3 wn=normalize(mat3(mm)*normal);
  vec3 transformedNormal=normalize((viewMatrix*vec4(wn,0.)).xyz);
  vW=worldPosition.xyz; vN=wn; vC=uPal[int(aM.x+.5)]; vUv=aF.xy; vS=vec3(aF.z,aF.w,aM.x); vR=uTexMat*worldPosition;
  #ifdef USE_INSTANCING
  vS.x=fract(instanceMatrix[3].x*3.7+instanceMatrix[3].z*1.3);
  #endif
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}`;

const fragment = `
layout(location=0) out vec4 oC; uniform vec4 uPal[72];
uniform float uTime,uCut,uCutR,uClip,uReflOn,uN,uL,uWet,uTaps,uFogN,uFogF; uniform vec3 uFocus,uSun,uSunC,uSky,uGnd,uFog,uHeadP,uHeadD; uniform vec4 uCars[6];
uniform sampler2D uAO,uLM,uRefl,uGH;
varying vec3 vW; varying vec3 vN; flat varying vec4 vC; varying vec2 vUv; flat varying vec3 vS; varying vec4 vR;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${common}
float aa(float e,float x){float w=fwidth(x)*.75+1e-5;return smoothstep(e-w,e+w,x);}
float rc(vec2 p,vec2 a,vec2 b){return aa(a.x,p.x)*(1.-aa(b.x,p.x))*aa(a.y,p.y)*(1.-aa(b.y,p.y));}
float bayer(vec2 p){ivec2 i=ivec2(p)&3;float a[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (a[i.y*4+i.x]+.5)/16.;}
vec3 refl(vec2 off){vec2 u=vR.xy/vR.w+off;return texture(uRefl,clamp(u,.002,.998)).rgb;}
void main(){
  float seed=vS.x; int ty=int(vS.y+.5);
  if(uClip>0.&&vW.y<.16) discard;
  if(uCut>0.&&vW.y>uFocus.y+1.1){ // cut away whatever hides the rider
    vec3 ab=uFocus+vec3(0.,.8,0.)-cameraPosition; float t=dot(vW-cameraPosition,ab)/dot(ab,ab);
    if(t<.985){float d=length(vW-(cameraPosition+ab*t)); if(smoothstep(uCutR*.6,uCutR*1.15,d)<bayer(gl_FragCoord.xy))discard;}
  }
  vec3 a=vC.rgb, N=normalize(vN), gN=N; float glow=vC.a, wet=0., spec=0.; vec3 emi=vec3(0.); vec2 w=vW.xz; bool Dy=uN<.995, Nt=uN>.005;
  float px=fwidth(w.x)+fwidth(w.y);
  if(ty==1){ // windows
    vec2 g=vUv/vec2(2.5,3.2),id=floor(g),f=fract(g); float h=h21(id+seed*7.);
    vec2 b=vec2(vUv.x/.62+.5*mod(floor(vUv.y/.24),2.),vUv.y/.24);float bh=h21(floor(b)+seed);a*=1.-.13*step(.8,bh)+.07*step(bh,.1);a*=.94+.12*fbm(vUv*.35+seed);
    float fr=rc(f,vec2(.2,.15),vec2(.8,.86)),win=rc(f,vec2(.25,.2),vec2(.75,.81)),sill=rc(f,vec2(.16,.1),vec2(.84,.16));
    float mul=max(rc(f,vec2(.485,.2),vec2(.515,.81)),rc(f,vec2(.25,.52),vec2(.75,.545)));
    a=mix(a,mix(vec3(.86,.77,.64),vec3(.4,.4,.36),uN),max(fr,sill));
    vec3 gl=mix(vec3(.035,.075,.09),vec3(.42,.5,.48),smoothstep(.1,1.,f.y*.7+f.x*.25+h*.35-.15));gl=mix(gl,vec3(.8,.62,.42),step(.82,h)*.55*step(f.y,.62));gl*=1.-.55*aa(.72,f.y);
    gl=mix(gl,vec3(.012,.022,.026),uN);
    float on=step(.6,h)*step(h11(h*53.),uL);vec3 lc=mix(vec3(1.,.62,.26),vec3(.72,.95,.86),step(.88,h));float cur=.35+.65*smoothstep(.2,.7,f.y);cur*=1.-.6*step(.93,h11(h*91.))*step(abs(f.x-.42),.07);emi+=lc*on*cur*win*(1.-mul)*(.5+.9*h11(h*37.));
    a=mix(a,gl,win*(1.-mul)); a*=1.-.22*(fr-win)*step(.8,f.y);
  } else if(ty==2){ // shop fronts
    vec2 g=vec2(vUv.x/3.4,vUv.y),id=vec2(floor(g.x),0.),f=vec2(fract(g.x),g.y); float h=h21(id+seed);
    vec3 sc=h<.34?vec3(.72,.09,.05):h<.67?vec3(.03,.2,.22):vec3(.85,.45,.05); sc*=1.-.5*uN;
    a=mix(a,sc,aa(3.,f.y)); float door=step(.7,h),win=rc(f,vec2(.07,mix(.6,.12,door)),vec2(.93,2.75)); float mul=rc(f,vec2(.49,.1),vec2(.51,2.75));
    vec3 gl=mix(vec3(.05,.07,.08),vec3(.55,.42,.28),.5*vn(vec2(f.x*7.+h*20.,f.y*2.))); gl=mix(gl,vec3(.02),uN);
    vec3 lc=h>.8?vec3(.6,1.,.9):vec3(1.,.66,.32);float sh=.55+.45*step(.35,fract(f.y*1.6))*step(.3,vn(vec2(f.x*14.+h*50.,floor(f.y*1.6)*5.)));emi+=lc*win*(1.-mul)*sh*1.7*step(h11(h*71.)*.8,uL)*uL;
    a=mix(a,gl,win*(1.-mul));
  } else if(ty==3){ // glass tower
    vec2 g=vUv/vec2(1.7,3.2),id=floor(g),f=fract(g); float h=h21(id+seed),m=1.-rc(f,vec2(.05,.09),vec2(.95,.97)),sk=fbm(vec2(vUv.x*.07+seed,vUv.y*.06));
    vec3 d=mix(vec3(.07,.17,.2),vec3(.8,.62,.45),smoothstep(.42,.95,sk+vUv.y*.006+h*.06));d=mix(d,vec3(.75,.66,.54),m*.8);
    a=mix(d,mix(vec3(.02,.035,.04),vec3(.12),m),uN);float on=step(.52,h21(vec2(floor(id.x/3.),id.y)+seed))*step(h11(h*53.),uL);emi+=mix(vec3(.75,.95,.85),vec3(1.,.7,.36),step(.7,h))*on*(1.-m)*(.18+.6*h*h);
  } else if(ty==5){ // asphalt
    a*=.9+.2*fbm(w*.22);a*=.95+.1*h21(floor(w*14.));float p=vn(w*.13+31.);a*=1.-.12*smoothstep(.62,.64,p);float cr=abs(vn(w*.35)-.5);a*=1.-.18*(1.-smoothstep(.004,.02,cr))*step(.5,vn(w*.09+9.));wet=1.;
  } else if(ty==6){ // pavers
    vec2 g=w/1.3;vec2 f=fract(g);float h=h21(floor(g)),l=1.-rc(f,vec2(.025),vec2(.975));a*=.93+.13*h;a*=1.-.16*l*smoothstep(.2,.03,px);wet=.75;
  } else if(ty==7){ // grass
    float m=vn(w*.12),n=fbm(w*.6);a*=.8+.42*m*.7+.24*n-.08;a=mix(a,a*vec3(1.25,1.12,.7),smoothstep(.45,.8,vn(w*.07+50.))*.7*(1.-uN*.6));a*=.88+.24*h21(floor(w*7.))*smoothstep(.16,.03,px)+.06;wet=.12;
  } else if(ty==8||ty==17){ // concrete slabs and the painted skatepark floor
    vec2 f=fract(w/4.);float l=1.-rc(f,vec2(.008),vec2(.992));
    if(ty==17){ vec3 c1=mix(vec3(.76,.27,.14),vec3(.1,.27,.25),uN),c2=mix(vec3(.88,.5,.13),vec3(.3,.22,.1),uN),c3=mix(vec3(.08,.27,.3),vec3(.14,.14,.13),uN);
      float d1=length(w-vec2(-14.,-14.)),d2=length(w-vec2(-40.,-42.)),d3=length(w-vec2(-54.,-14.));
      a=mix(a,c2,1.-aa(17.,d2));a=mix(a,vC.rgb,1.-aa(14.,d2));a=mix(a,c1,1.-aa(12.2,d2)); a=mix(a,c3,1.-aa(13.,d1));a=mix(a,c2,1.-aa(9.,d1));a=mix(a,c1,1.-aa(5.,d1)); a=mix(a,c1,aa(8.,d3)*(1.-aa(10.5,d3)));a=mix(a,c3,1.-aa(5.,d3)); a*=.86+.28*fbm(w*1.6); }
    a*=.9+.2*fbm(w*.3);a*=1.-.14*l;wet=.7;
  } else if(ty==9){ float q=abs(vN.x)>.2?vW.x:vW.z,l=fract(q*2.6);a*=.9+.2*h11(floor(q*2.6)+3.);a*=1.-.35*(1.-aa(.1,l));
  } else if(ty==10){ a*=.88+.22*fbm(w*.5+seed);float l=fract((w.x+seed)/3.1);a*=1.-.1*(1.-aa(.02,l));wet=.6;
  } else if(ty==11){ float row=floor(vUv.y/.42),f=fract(vUv.y/.42),c=vUv.x/.5+.5*mod(row,2.);a*=.86+.26*h21(vec2(floor(c),row)+seed);a*=1.-.3*smoothstep(.72,1.,f);
  } else if(ty==12){ // leaves
    vec3 p=vW*2.4,n=vec3(vn(p.xy+p.z),vn(p.yz+p.x),vn(p.zx+p.y))-.5;N=normalize(N+n*1.5);a*=.72+.62*vn(p.xz*1.3+p.y);a*=.62+.38*smoothstep(-.6,.8,vN.y);a*=.88+.24*seed;a=mix(a,uPal[${M.court}].rgb,smoothstep(51.,57.,vW.y)*smoothstep(.1,.55,vN.y+.5*vn(p.xz*.5)-.2));
  } else if(ty==16){ // falling water, and the foam where it lands
    if(seed<.5){float x=vUv.x*11.,y=vUv.y,t=uTime,s=vn(vec2(x*1.7,y*.42-t*3.4))*.55+vn(vec2(x*4.3+9.,y*.9-t*5.2))*.45,e=abs(vUv.x-.5)*2.;if(e>.8+.24*vn(vec2(y*.7-t*3.,floor(vUv.x+.5)*9.)))discard;a=mix(mix(vec3(.16,.5,.56),vec3(.05,.2,.23),uN),vec3(.93,.97,.97),smoothstep(.36,.74,s+.2*e));a*=.8+.3*s;}
    else{float n=vn(w*1.7+vec2(uTime*.9,-uTime*.6))*.6+vn(w*4.1-uTime*.8)*.4;if(n<vUv.x*vUv.x*.95-.04)discard;a=vec3(.95,.98,.97);}
    a*=mix(1.,.5,uN);
  } else if(ty==25){ // open country: grass, layered rock where it is steep, snow up high
    float s=length(vN.xz)/max(vN.y,.05),n=fbm(w*.4),y=vW.y+fbm(w*.09)*3.2,k=y/1.55,b=floor(k),f=fract(k),rk=smoothstep(.62,.86,s+(n-.5)*.5);
    a=mix(uPal[${M.grass}].rgb,uPal[${M.grass2}].rgb,smoothstep(.42,.6,vn(w*.05+7.)*.75+n*.25));a*=.8+.3*vn(w*.12)+.24*fbm(w*.6)-.06;a*=.9+.2*h21(floor(w*7.))*smoothstep(.16,.03,px);
    if(rk>0.){float h=h11(b+3.),c=vn(vec2((w.x-w.y)*.9,vW.y*.35)),d=vn(vec2((w.x-w.y)*2.6+b*7.,vW.y*1.4));vec3 r=mix(uPal[${M.stone}].rgb,h<.4?uPal[${M.dirt}].rgb:uPal[${M.concrete}].rgb,.15+.55*h11(b*1.7+9.));r*=.8+.3*c+.16*d;r*=1.-.3*smoothstep(.16,.0,f)-.12*smoothstep(.8,1.,f);r*=1.-.22*smoothstep(.06,.0,abs(c-.5));a=mix(a,r,rk);}
    a=mix(a,uPal[${M.court}].rgb*(.93+.1*n),smoothstep(-1.,1.,vW.y-56.+(vn(w*.05+1.)-.5)*9.+(n-.5)*3.)*(1.-smoothstep(.7,1.,s))); wet=.12;
  } else if(ty==14){ a*=.84+.32*fbm(w*.9);wet=.35;
  } else if(ty==15){ a*=.86+.14*sin(atan(N.x,N.z)*22.+vUv.x*13.);if(gN.y<.5)a*=.92+.16*fbm(vUv*.8+seed+w*.1);
  } else if(ty==20){ a=mix(a,mix(vec3(.95,.86,.72),vec3(.5,.48,.42),uN),step(.5,fract(vUv.x/.9)));
  } else if(ty==21){ vec2 f=vec2(fract(vUv.x/5.),vUv.y);float o=rc(f,vec2(.07,.7),vec2(.93,2.9));a=mix(a,vec3(.05,.045,.05),o);emi+=vec3(.55,.9,.7)*o*.35*smoothstep(.6,2.9,f.y)*uL;
  } else if(ty==23){ wet=.8;a=mix(a,a*.72,smoothstep(.5,.75,fbm(w*2.4))*.55);
  } else if(ty==24){ emi+=vec3(1.,.75,.4)*.7*step(.4,seed)*uL; }
  if(ty==19&&vC.a>1.&&vW.y>3.&&vS.z>29.5&&vS.z<31.5){float r=fract(vW.y*1.4);glow*=.35+.65*step(.2,r)*step(r,.86);}
  if(vS.z==17.&&ty==0){a=mix(a,vec3(.75,.66,.52),(.45*pow(max(N.y,0.),2.)+.12)*(1.-uN));spec=1.-uN;}

  float sh=getShadowMask(), nl=max(dot(N,uSun),0.);
  float gy=vW.y-texture(uGH,w/${WORLD}.+.5).r; // height above the ground here
  float ao=texture(uAO,w/${WORLD}.+.5).r; ao=mix(1.,ao,exp(-max(gy-.1,0.)*.55)); if(ty==12)ao=1.;
  float base=gN.y>.5?1.:mix(.78,1.,smoothstep(0.,3.,gy));

  if(ty==13){ // water
    float r=vUv.x,t=uTime; vec2 q=w*mix(1.9,.9,uN),n=vec2(vn(q+t*.35)-vn(q+vec2(5.2,1.3)-t*.3),vn(q.yx*1.1-t*.32)-vn(q+vec2(9.1,4.)+t*.28));
    vec3 col=mix(mix(vec3(.02,.17,.24),vec3(.09,.5,.47),smoothstep(.3,1.,r*r))*(uSunC*.22*mix(.45,1.,sh)+uSky*.75),vec3(.008,.04,.044),uN);
    vec2 rn=n; if(uWet>.01){vec2 g=w*1.1,id=floor(g);float hh=h21(id),ph=fract(t*.8+hh*7.);vec2 c=fract(g)-.5-(vec2(h11(hh*31.),h11(hh*17.))-.5)*.5;float dd=length(c);rn+=uWet*normalize(c+1e-4)*sin((dd-ph*.5)*40.)*smoothstep(.12,0.,abs(dd-ph*.5))*(1.-ph)*.8;}
    vec3 rf=uReflOn>0.&&abs(vW.y+.4)<.3?refl(rn*mix(vec2(.007,.012),vec2(.018,.03),uN)):mix(mix(uSky,uFog,.3),vec3(.1,.5,.66),.62*(1.-uN)); col=mix(col,rf,mix(.34,.62,uN));
    if(Dy){vec3 V=normalize(cameraPosition-vW),wn=normalize(vec3(n.x*.9,1.,n.y*.9)),H=normalize(V+normalize(vec3(-.2,.75,-.6)));col+=(1.-uN)*(vec3(1.,.8,.5)*pow(max(dot(wn,H),0.),420.)*1.5*smoothstep(.7,.15,px)*sh*smoothstep(.45,.75,vn(w*.16+t*.05))+vec3(.9,.78,.6)*.35*smoothstep(.955,.99,r+.012*sin(t*1.4+w.x*1.7)+.01*vn(w*2.)));}
    if(uL>.01){vec3 lm=texture(uLM,w/${WORLD}.+.5).rgb;col+=lm*lm*.12*uL;}
    oC=vec4(col,1.);return;
  }
  vec3 hemi=mix(uGnd,uSky,gN.y*.5+.5)*ao*base;
  if(ty==12)nl=mix(nl,.5+.5*dot(N,uSun),.45);
  vec3 col=a*(uSunC*nl*sh+hemi)+a*glow*mix(1.4,1.,uN)+emi;
  if(Dy){vec3 V=normalize(cameraPosition-vW);float rim=pow(1.-max(dot(V,N),0.),3.);col+=(1.-uN)*a*uSky*rim*.35;if(spec>0.)col+=uSunC*.35*pow(max(dot(reflect(-uSun,N),V),0.),20.)*sh*spec;}
  if(uL>.01){
    vec3 lm=texture(uLM,(w+gN.xz*1.4)/${WORLD}.+.5).rgb;lm=lm*lm*3.;float fall=exp(-max(gy,0.)*.2)*(gN.y>.5?1.:.8+.35*max(dot(gN,vec3(.5,-.2,.8)),0.));col+=uL*a*lm*fall*mix(.6,1.,ao);
    vec3 hd=vW-uHeadP;float hl=length(hd);vec3 hn=hd/max(hl,.01);float cone=smoothstep(.84,.99,dot(hn,uHeadD))*smoothstep(.6,5.,hl)/(1.+hl*hl*.012)*smoothstep(28.,8.,hl);col+=uL*a*vec3(.92,1.,.9)*cone*1.9*(.3+.7*max(dot(N,-hn),0.));
    if(vW.y<2.5)for(int i=0;i<6;i++){vec4 c=uCars[i];if(c.z==0.&&c.w==0.)continue;vec2 d=w-c.xy-c.zw*2.;float f=dot(d,c.zw),s=abs(dot(d,vec2(-c.w,c.z)));if(f>0.&&f<16.)col+=uL*a*vec3(1.,.95,.78)*smoothstep(1.+f*.24,.1+f*.1,s)*exp(-f*.16)*1.5;float bk=length(w-c.xy+c.zw*3.2);col+=uL*a*vec3(1.,.08,.04)*.8*exp(-bk*bk*.3);}
    float hem=1.-smoothstep(0.,2.4,length(vW-uFocus-vec3(0.,.5,0.)));col+=uL*a*vec3(.5,1.,.8)*hem*.05;
  }
  if(wet>0.&&uWet>.01&&uReflOn>0.&&gN.y>.8&&vW.y<.5&&vW.y>-.1){ // wet ground: puddles, ripples, long soft reflections
    float pud=smoothstep(.42,.66,fbm(w*.17+4.)*.75+vn(w*.6)*.25);vec2 g=w*1.6,id=floor(g);float hh=h21(id),ph=fract(uTime*.9+hh*7.);vec2 c=fract(g)-.5;float dd=length(c),rp=sin((dd-ph*.5)*36.)*smoothstep(.1,0.,abs(dd-ph*.5))*(1.-ph)*step(.55,hh);
    vec3 acc=vec3(0.);float jt=h21(gl_FragCoord.xy),ws=0.;for(int i=0;i<12;i++){if(float(i)>=uTaps)break;float k=(float(i)+jt)/uTaps;vec2 o=vec2((fract(float(i)*.618+jt*.3)-.5)*.010*(1.-pud),-(k*k)*.09*(1.-pud*.85))+normalize(c+1e-4)*rp*.006*pud;acc+=refl(o)*(1.-k*.7);ws+=.65;}
    acc/=ws;float k=uWet*wet*mix(.4,.85,pud);col=col*mix(1.,.62,uWet*wet*pud)+acc*k*.8;
  }
  float fg=smoothstep(uFogN,uFogF,length(cameraPosition-vW));col=mix(col,uFog,fg*.55);
  oC=vec4(col,1.);
}`;

const V3 = () => ({ value: new THREE.Vector3() }), F = v => ({ value: v });
export const shared = {
  uPal: { value: Array.from({ length: 72 }, () => new THREE.Vector4()) }, uTime: F(0), uTexMat: { value: new THREE.Matrix4() }, uCutR: F(4.4), uClip: F(0), uReflOn: F(0), uN: F(0), uL: F(0), uWet: F(0), uTaps: F(8),
  uFocus: V3(), uSun: V3(), uSunC: V3(), uSky: V3(), uGnd: V3(), uFog: V3(), uHeadP: V3(), uHeadD: V3(), uCars: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
  uAO: F(null), uLM: F(null), uRefl: F(null), uGH: F(null), uFogN: F(70), uFogF: F(130)
};
export const material = cut => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, lights: true, side: THREE.DoubleSide, vertexShader: vertex, fragmentShader: fragment, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...shared, uCut: F(cut) } });

/* ---------- finish passes ---------- */
export const quadVert = `void main(){gl_Position=vec4(position.xy,0.,1.);}`;
export const brightFrag = `uniform sampler2D tC;uniform vec2 uRes;uniform float uTh;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes,e=.6/uRes;vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;c+=min(texture(tC,u+k*e).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(uTh,uTh*2.,l),1.);}`;
export const blurFrag = `uniform sampler2D tC;uniform vec2 uRes,uDir;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(tC,u).rgb*.2;float w[5]=float[5](.165,.12,.075,.03,.01);for(int i=0;i<5;i++){vec2 d=uDir*(float(i)*1.6+1.2)/uRes;c+=(texture(tC,u+d).rgb+texture(tC,u-d).rgb)*w[i];}o=vec4(c,1.);}`;
export const finishFrag = `
uniform sampler2D tC,tB,tB2;uniform vec2 uRes;uniform float uTime,uPx,uTilt,uN,uRain,uBoost,uFade;out vec4 o;
${common}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 u=gl_FragCoord.xy/uRes,e=1./uRes; float b=smoothstep(.27,.62,abs(u.y-.48))*uTilt*(1.-uN)*uPx*5.5; vec3 c;
  if(b<.35)c=texture(tC,u).rgb; else {c=vec3(0.);float ws=0.;for(int i=0;i<10;i++){float f=float(i),r=sqrt((f+.5)/10.);vec2 p=vec2(cos(f*2.39996),sin(f*2.39996))*r*b;vec3 s=texture(tC,u+p*e).rgb;float w=1.+dot(s,vec3(.3))*.4;c+=min(s,vec3(5.))*w;ws+=w;}c/=ws;}
  if(uBoost>.01){vec2 d=(u-.5)*uBoost*.028;c=c*.4+texture(tC,u-d*.35).rgb*.3+texture(tC,u-d*.7).rgb*.2+texture(tC,u-d).rgb*.1;}
  c+=texture(tB,u).rgb*mix(.10,.38,uN)+texture(tB2,u).rgb*mix(.09,.34,uN);
  if(uRain>.01)for(int i=0;i<2;i++){float f=float(i);vec2 p=gl_FragCoord.xy/uPx;p=vec2(p.x+p.y*.09,p.y)/(vec2(9.,150.)*(1.+f*.7));p.y+=uTime*(5.5-f*1.4);float col=floor(p.x);p.y+=h11(col+f*70.)*9.;float h=h21(vec2(col,floor(p.y))+f*13.);float s=smoothstep(.10,.0,abs(fract(p.x)-.5))*smoothstep(0.,.5,fract(p.y))*smoothstep(1.,.5,fract(p.y))*step(.86,h);c+=uRain*vec3(.6,.8,.78)*s*(.05-f*.015);}
  c=film(c*mix(.70,1.3,uN));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.125);
  c=mix(mix(c*vec3(.93,.96,1.1),c*vec3(1.03,1.,.95),smoothstep(.08,.6,l)),c+vec3(.004,.012,.013)*(1.-l),uN);
  c*=1.-mix(.384,.55,uN)*dot(u-.5,u-.5); o=vec4(srgb(c)*uFade+(h21(gl_FragCoord.xy)-.5)/160.,1.);
}`;
