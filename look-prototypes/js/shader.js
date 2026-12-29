// One material draws everything. uLook picks the finish: 0 golden hour, 1 zine, 2 after rain.
import * as THREE from '../vendor/three.module.min.js';

const common = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}
`;
export const vertex = `
attribute float aM; attribute vec4 aF;
uniform vec4 uPal[64]; uniform float uTime; uniform mat4 uTexMat;
varying vec3 vW; varying vec3 vN; flat varying vec4 vC; varying vec2 vUv; flat varying vec3 vS; varying vec4 vR;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
  vec3 q=position; mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
  mm=modelMatrix*instanceMatrix;
  #endif
  if(aF.w==22.) q.z+=sin(uTime*7.+aF.z*9.)*aF.x*(.9-q.y)*.55;
  vec4 worldPosition=mm*vec4(q,1.);
  if(aF.w==12.){float s=max(worldPosition.y-1.,0.)*.018;worldPosition.x+=sin(uTime*1.3+worldPosition.x*.4)*s;worldPosition.z+=cos(uTime*1.1+worldPosition.z*.4)*s;}
  vec3 wn=normalize(mat3(mm)*normal);
  vec3 transformedNormal=normalize((viewMatrix*vec4(wn,0.)).xyz);
  vW=worldPosition.xyz; vN=wn; vC=uPal[int(aM+.5)]; vUv=aF.xy; vS=vec3(aF.z,aF.w,aM); vR=uTexMat*worldPosition;
  #ifdef USE_INSTANCING
  vS.x=fract(instanceMatrix[3].x*3.7+instanceMatrix[3].z*1.3);
  #endif
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}`;

export const fragment = `
layout(location=0) out vec4 oC; layout(location=1) out vec4 oI;
uniform int uLook; uniform float uTime,uHero,uCut,uCutR,uClip,uWet,uReflOn; uniform vec3 uFocus,uSun,uSunC,uSky,uGnd,uFog,uHeadP,uHeadD; uniform vec4 uCars[12];
uniform sampler2D uAO,uLM,uRefl; uniform float uFogN,uFogF;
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
float bayer(vec2 p){ivec2 i=ivec2(p)&3;int k=(i.x^i.y)*2+(i.y&1)+((i.x^i.y)>>1)*0;float a[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (a[i.y*4+i.x]+.5)/16.;}
vec3 refl(vec2 off){vec2 u=vR.xy/vR.w+off;return texture(uRefl,clamp(u,.002,.998)).rgb;}
void main(){
  float typ=vS.y,seed=vS.x; int ty=int(typ+.5);
  if(uClip>0.&&vW.y<.16) discard;
  if(uCut>0.&&vW.y>uFocus.y+1.1){
    vec3 ab=uFocus+vec3(0.,.8,0.)-cameraPosition; float t=dot(vW-cameraPosition,ab)/dot(ab,ab);
    if(t<.985){float d=length(vW-(cameraPosition+ab*t));
      if(uLook==1){if(d<uCutR*.95)discard;} else if(smoothstep(uCutR*.6,uCutR*1.15,d)<bayer(gl_FragCoord.xy))discard;}
  }
  vec3 a=vC.rgb, N=normalize(vN), gN=N; float glow=vC.a, wet=0., lineK=1., spec=0.; vec3 emi=vec3(0.);
  bool Z=uLook==1, Nt=uLook==2; vec2 w=vW.xz;
  float px=fwidth(w.x)+fwidth(w.y);
  if(ty==1){ // windows
    vec2 g=vUv/vec2(2.5,3.2),id=floor(g),f=fract(g); float h=h21(id+seed*7.);
    if(!Z){vec2 b=vec2(vUv.x/.62+.5*mod(floor(vUv.y/.24),2.),vUv.y/.24);float bh=h21(floor(b)+seed);a*=1.-.13*step(.8,bh)+.07*step(bh,.1);a*=.94+.12*fbm(vUv*.35+seed);}
    float fr=rc(f,vec2(.2,.15),vec2(.8,.86)),win=rc(f,vec2(.25,.2),vec2(.75,.81)),sill=rc(f,vec2(.16,.1),vec2(.84,.16));
    float mul=max(rc(f,vec2(.485,.2),vec2(.515,.81)),rc(f,vec2(.25,.52),vec2(.75,.545)));
    vec3 fc=Z?vec3(1.):(Nt?vec3(.4,.4,.36):vec3(.86,.77,.64)); a=mix(a,fc,max(fr,sill));
    vec3 gl; if(Z){gl=vec3(.02,.063,.55);gl=mix(gl,vec3(.27,.43,1.),aa(.62,fract((f.x+f.y*.8)*1.1+h)));}
    else if(!Nt){gl=mix(vec3(.035,.075,.09),vec3(.42,.5,.48),smoothstep(.1,1.,f.y*.7+f.x*.25+h*.35-.15));gl=mix(gl,vec3(.8,.62,.42),step(.82,h)*.55*step(f.y,.62));gl*=1.-.55*aa(.72,f.y);}
    else{gl=vec3(.012,.022,.026);float on=step(.6,h);vec3 lc=mix(vec3(1.,.62,.26),vec3(.72,.95,.86),step(.88,h));float cur=.35+.65*smoothstep(.2,.7,f.y);cur*=1.-.6*step(.93,h11(h*91.))*step(abs(f.x-.42),.07);emi+=lc*on*cur*win*(1.-mul)*(.5+.9*h11(h*37.));}
    a=mix(a,gl,win*(1.-mul)); if(!Z)a*=1.-.22*(fr-win)*step(.8,f.y);
  } else if(ty==2){ // shop fronts
    vec2 g=vec2(vUv.x/3.4,vUv.y),id=vec2(floor(g.x),0.),f=vec2(fract(g.x),g.y); float h=h21(id+seed);
    vec3 sc=h<.34?vec3(.72,.09,.05):h<.67?vec3(.03,.2,.22):vec3(.85,.45,.05); if(Z)sc=h<.5?vec3(.05,.14,.82):vec3(1.,.64,.014); if(Nt)sc*=.5;
    a=mix(a,sc,aa(3.,f.y)); float door=step(.7,h),win=rc(f,vec2(.07,mix(.6,.12,door)),vec2(.93,2.75)); float mul=rc(f,vec2(.49,.1),vec2(.51,2.75));
    vec3 gl=Z?vec3(.02,.063,.55):mix(vec3(.05,.07,.08),vec3(.55,.42,.28),.5*vn(vec2(f.x*7.+h*20.,f.y*2.)));
    if(Nt){gl=vec3(.02);vec3 lc=h>.8?vec3(.6,1.,.9):vec3(1.,.66,.32);float sh=.55+.45*step(.35,fract(f.y*1.6))*step(.3,vn(vec2(f.x*14.+h*50.,floor(f.y*1.6)*5.)));emi+=lc*win*(1.-mul)*sh*1.7;}
    if(Z)gl=mix(gl,vec3(.27,.43,1.),aa(.6,fract(f.x*1.4+f.y*.4+h)));
    a=mix(a,gl,win*(1.-mul));
  } else if(ty==3){ // glass tower
    vec2 g=vUv/vec2(1.7,3.2),id=floor(g),f=fract(g); float h=h21(id+seed),m=1.-rc(f,vec2(.05,.09),vec2(.95,.97));
    float sk=fbm(vec2(vUv.x*.07+seed,vUv.y*.06));
    if(Z){a=mix(vec3(.05,.14,.82),vec3(.27,.43,1.),aa(.5,fract((vUv.x+vUv.y)*.055)));a=mix(a,vec3(1.),m);}
    else if(!Nt){a=mix(vec3(.07,.17,.2),vec3(.8,.62,.45),smoothstep(.42,.95,sk+vUv.y*.006+h*.06));a=mix(a,vec3(.75,.66,.54),m*.8);}
    else{a=vec3(.02,.035,.04);float on=step(.52,h21(vec2(floor(id.x/3.),id.y)+seed));emi+=mix(vec3(.75,.95,.85),vec3(1.,.7,.36),step(.7,h))*on*(1.-m)*(.18+.6*h*h);a=mix(a,vec3(.12),m);}
  } else if(ty==5){ // asphalt
    if(!Z){a*=.9+.2*fbm(w*.22);a*=.95+.1*h21(floor(w*14.));float p=vn(w*.13+31.);a*=1.-.12*smoothstep(.62,.64,p);float cr=abs(vn(w*.35)-.5);a*=1.-.18*(1.-smoothstep(.004,.02,cr))*step(.5,vn(w*.09+9.));}
    else a=mix(a,vec3(1.),.25*step(.965,h21(floor(w*2.2)))*step(length(fract(w*2.2)-.5),.3));
    wet=1.;
  } else if(ty==6){ // pavers
    vec2 g=w/1.3;vec2 f=fract(g);float h=h21(floor(g));float l=1.-rc(f,vec2(.025),vec2(.975)); if(!Z){a*=.93+.13*h;a*=1.-.16*l*smoothstep(.2,.03,px);}else a*=1.-.1*l; wet=.75;
  } else if(ty==7){ // grass
    float m=vn(w*.12),n=fbm(w*.6); if(!Z){a*=.8+.42*m*.7+.24*n-.08;a=mix(a,a*vec3(1.25,1.12,.7),smoothstep(.45,.8,vn(w*.07+50.))*.7);a*=.88+.24*h21(floor(w*7.))*smoothstep(.16,.03,px)+.06;}
    else{vec2 g=w*.9;vec2 id=floor(g),f=fract(g)-.5;float h=h21(id);f.x+=(h-.5)*.5;a=mix(a,vec3(.03,.38,.16),step(.62,h)*(1.-aa(.05,abs(f.x-f.y*.35)))*(1.-aa(.2,abs(f.y))));}
    wet=.12;
  } else if(ty==8||ty==17){ // concrete slabs and the painted skatepark floor
    vec2 f=fract(w/4.);float l=1.-rc(f,vec2(.008),vec2(.992));
    if(ty==17){ vec3 c1=Z?vec3(1.,.64,.014):Nt?vec3(.1,.27,.25):vec3(.76,.27,.14),c2=Z?vec3(.27,.43,1.):Nt?vec3(.3,.22,.1):vec3(.88,.5,.13),c3=Z?vec3(.05,.14,.82):Nt?vec3(.14,.14,.13):vec3(.08,.27,.3);
      float d1=length(w-vec2(-14.,-14.)),d2=length(w-vec2(-40.,-42.)),d3=length(w-vec2(-54.,-14.));
      a=mix(a,c2,1.-aa(17.,d2));a=mix(a,vC.rgb,1.-aa(14.,d2));a=mix(a,c1,1.-aa(12.2,d2)); a=mix(a,c3,1.-aa(13.,d1));a=mix(a,c2,1.-aa(9.,d1));a=mix(a,c1,1.-aa(5.,d1)); a=mix(a,c1,aa(8.,d3)*(1.-aa(10.5,d3)));a=mix(a,c3,1.-aa(5.,d3));
      if(!Z)a*=.86+.28*fbm(w*1.6); }
    if(!Z){a*=.9+.2*fbm(w*.3);a*=1.-.14*l;}else a*=1.-.08*l; wet=.7;
  } else if(ty==9){ float k=vUv.y>2.?vUv.y:0.; float l=fract((vW.x+vW.z)*0.+(abs(vN.x)>.2?vW.x:vW.z)*2.6); if(!Z)a*=.9+.2*h11(floor((abs(vN.x)>.2?vW.x:vW.z)*2.6)+3.);a*=1.-(Z?.25:.35)*(1.-aa(.1,l));
  } else if(ty==10){ if(!Z){a*=.88+.22*fbm(w*.5+seed);float l=fract((w.x+seed)/3.1);a*=1.-.1*(1.-aa(.02,l));}wet=.6;
  } else if(ty==11){ // tiled roofs
    float row=floor(vUv.y/.42),f=fract(vUv.y/.42),c=vUv.x/.5+.5*mod(row,2.); if(!Z){a*=.86+.26*h21(vec2(floor(c),row)+seed);a*=1.-.3*smoothstep(.72,1.,f);}else a=mix(a,vec3(1.),.75*(1.-aa(.09,abs(f-.5)))*step(.45,h21(vec2(floor(c*.5),row)+seed)));
  } else if(ty==12){ // leaves
    vec3 p=vW*2.4;vec3 n=vec3(vn(p.xy+p.z),vn(p.yz+p.x),vn(p.zx+p.y))-.5; if(!Z){N=normalize(N+n*1.5);a*=.72+.62*vn(p.xz*1.3+p.y);a*=.62+.38*smoothstep(-.6,.8,vN.y);a*=.88+.24*seed;}
    else{float h=vn(vW.xz*3.2+vW.y*2.);a=mix(a,a*.55+vec3(.0,.02,.0),step(.68,h));}
  } else if(ty==14){ if(!Z)a*=.84+.32*fbm(w*.9);else a*=1.-.12*step(.72,vn(w*3.)); wet=.35;
  } else if(ty==15){ float an=atan(N.x,N.z);a*=.86+.14*sin(an*22.);
  } else if(ty==20){ float s=step(.5,fract(vUv.x/.9));a=mix(a,Z?vec3(1.):vC.rgb*0.+(Nt?vec3(.5,.48,.42):vec3(.95,.86,.72)),s);
  } else if(ty==21){ // car park side
    vec2 f=vec2(fract(vUv.x/5.),vUv.y);float o=rc(f,vec2(.07,1.),vec2(.93,3.2));vec3 dk=Z?vec3(.02,.063,.55):vec3(.05,.045,.05);a=mix(a,dk,o);if(Nt)emi+=vec3(.55,.9,.7)*o*.35*smoothstep(1.,3.2,f.y);
  } else if(ty==23){ lineK=0.;wet=.8; if(!Z)a=mix(a,a*.72,smoothstep(.5,.75,fbm(w*2.4))*.55);
  } else if(ty==24){ if(Nt)emi+=vec3(1.,.75,.4)*.7*step(.4,seed-floor(seed)); }
  if(ty==19&&!Z&&vC.a>1.&&vW.y>3.&&vS.z>29.5&&vS.z<31.5){float r=fract(vW.y*1.4);glow*=.35+.65*step(.2,r)*step(r,.86);}
  if(vS.z==17.&&ty==0){ if(uLook==0)a=mix(a,vec3(.75,.66,.52),.45*pow(max(N.y,0.),2.)+.12);spec=1.; }

  float sh=getShadowMask(), nl=max(dot(N,uSun),0.);
  float ao=texture(uAO,w/256.+.5).r; ao=mix(1.,ao,exp(-max(vW.y-.1,0.)*.55)); if(ty==12)ao=1.;
  float base=gN.y>.5?1.:mix(.78,1.,smoothstep(0.,3.,vW.y));

  if(ty==13){ // water
    float r=vUv.x; float t=uTime; vec2 q=w*(uLook==0?1.9:.9); vec2 n=vec2(vn(q+t*.35)-vn(q+vec2(5.2,1.3)-t*.3),vn(q.yx*1.1-t*.32)-vn(q+vec2(9.1,4.)+t*.28));
    if(Z){ float ln=sin(w.y*2.2+w.x*.6+vn(w*.35+t*.12)*7.);a=mix(a,vec3(.27,.43,1.),smoothstep(.55,.95,r)*step(.5,fract((w.x-w.y)*.5)));a=mix(a,vec3(1.),aa(.93,ln)*step(.55,vn(w*.5+vec2(t*.2,0.))));a=mix(a,vec3(1.),aa(.972+.008*sin(t*2.+w.x),r));oC=vec4(a,1.);oI=vec4(.33,.5,mix(1.,sh,.8),1.);return; }
    vec3 dp=uLook==0?mix(vec3(.02,.17,.24),vec3(.09,.5,.47),smoothstep(.3,1.,r*r)):vec3(.008,.04,.044);
    vec3 col=dp*(uLook==0?(uSunC*.22*mix(.45,1.,sh)+uSky*.75):vec3(1.));
    vec2 rn=n; if(Nt){ vec2 g=w*1.1;vec2 id=floor(g);float hh=h21(id);float ph=fract(t*.8+hh*7.);vec2 c=fract(g)-.5-(vec2(h11(hh*31.),h11(hh*17.))-.5)*.5;float dd=length(c);rn+=normalize(c+1e-4)*sin((dd-ph*.5)*40.)*smoothstep(.12,0.,abs(dd-ph*.5))*(1.-ph)*.8; }
    vec3 rf=uReflOn>0.?refl(rn*(uLook==0?vec2(.007,.012):vec2(.018,.03))):uFog; col=mix(col,rf,uLook==0?.34:.62);
    if(uLook==0){vec3 V=normalize(cameraPosition-vW),wn=normalize(vec3(n.x*.9,1.,n.y*.9)),H=normalize(V+normalize(vec3(-.2,.75,-.6)));col+=vec3(1.,.8,.5)*pow(max(dot(wn,H),0.),420.)*1.5*sh*smoothstep(.45,.75,vn(w*.16+t*.05)); col+=vec3(.9,.78,.6)*.35*smoothstep(.955,.99,r+.012*sin(t*1.4+w.x*1.7)+.01*vn(w*2.));}
    else {vec3 lm=texture(uLM,w/256.+.5).rgb;col+=lm*lm*.12;}
    oC=vec4(col,1.);oI=vec4(0.,.5,1.,1.);return;
  }
  if(Z){ // flat inks; the finish pass adds dots and lines
    float lit=min(sh,smoothstep(.02,.12,dot(gN,uSun))); float side=gN.y>.5?1.:(gN.x>abs(gN.z)?.93:.86); a*=mix(1.,side,.8);
    lit*=mix(.35,1.,smoothstep(.45,.8,ao)); oC=vec4(a,1.); bool act=vS.z>34.5&&vS.z<47.5; if(act)lit=max(lit,.85); oI=vec4(uHero>0.&&ty!=23&&vS.z!=54.?6.:h11(vS.z*1.37+2.),dot(gN,vec3(.31,.47,.17))*.5+.5,lit,act||uHero>0.?0.:lineK); return;
  }
  vec3 hemi=mix(uGnd,uSky,gN.y*.5+.5)*ao*base;
  if(ty==12)nl=mix(nl,.5+.5*dot(N,uSun),.45);
  vec3 col=a*(uSunC*nl*sh+hemi)+a*glow*(uLook==0?1.4:1.)+emi;
  if(uLook==0){ col+=a*uSunC*.10*(1.-sh)*max(-gN.x*0.+gN.y,0.)*0.; vec3 V=normalize(cameraPosition-vW); float rim=pow(1.-max(dot(V,N),0.),3.); col+=a*uSky*rim*.35; if(spec>0.)col+=uSunC*.35*pow(max(dot(reflect(-uSun,N),V),0.),20.)*sh; }
  if(Nt){
    vec3 lm=texture(uLM,(w+gN.xz*1.4)/256.+.5).rgb; lm=lm*lm*3.; float fall=exp(-max(vW.y-uFocus.y*0.,0.)*.2)*(gN.y>.5?1.:.8+.35*max(dot(gN,vec3(.5,-.2,.8)),0.)); col+=a*lm*fall*mix(.6,1.,ao);
    vec3 hd=vW-uHeadP; float hl=length(hd); vec3 hn=hd/max(hl,.01); float cone=smoothstep(.84,.99,dot(hn,uHeadD))*smoothstep(.6,5.,hl)/(1.+hl*hl*.012)*smoothstep(28.,8.,hl); col+=a*vec3(.92,1.,.9)*cone*1.9*(.3+.7*max(dot(N,-hn),0.));
    if(vW.y<2.5)for(int i=0;i<12;i++){vec4 c=uCars[i];if(c.z==0.&&c.w==0.)continue;vec2 d=w-c.xy-c.zw*2.;float f=dot(d,c.zw),s=abs(dot(d,vec2(-c.w,c.z)));if(f>0.&&f<16.)col+=a*vec3(1.,.95,.78)*smoothstep(1.+f*.24,.1+f*.1,s)*exp(-f*.16)*1.5;float bk=length(w-c.xy+c.zw*3.2);col+=a*vec3(1.,.08,.04)*.8*exp(-bk*bk*.3);}
    float hem=1.-smoothstep(0.,2.4,length(vW-uFocus-vec3(0.,.5,0.)));col+=a*vec3(.5,1.,.8)*hem*.05;
    if(wet>0.&&uReflOn>0.&&gN.y>.8&&vW.y<.5&&vW.y>-.1){
      float pud=smoothstep(.42,.66,fbm(w*.17+4.)*.75+vn(w*.6)*.25); vec2 g=w*1.6;vec2 id=floor(g);float hh=h21(id);float ph=fract(uTime*.9+hh*7.);vec2 c=fract(g)-.5;float dd=length(c);float rp=sin((dd-ph*.5)*36.)*smoothstep(.1,0.,abs(dd-ph*.5))*(1.-ph)*step(.55,hh);
      vec3 acc=vec3(0.);float jt=h21(gl_FragCoord.xy);for(int i=0;i<12;i++){float k=(float(i)+jt)/12.;vec2 o=vec2((fract(float(i)*.618+jt*.3)-.5)*.010*(1.-pud),-(k*k)*.09*(1.-pud*.85))+normalize(c+1e-4)*rp*.006*pud;acc+=refl(o)*(1.-k*.7);}
      acc/=7.8; float k=wet*mix(.4,.85,pud); col=col*mix(1.,.62,wet*pud)+acc*k*.8;
    }
  }
  float fg=smoothstep(uFogN,uFogF,length(cameraPosition-vW)); col=mix(col,uFog,fg*.55);
  oC=vec4(col,1.); oI=vec4(0.,.5,sh,1.);
}`;

export const shared = {
  uPal: { value: Array.from({ length: 64 }, () => new THREE.Vector4()) }, uTime: { value: 0 }, uTexMat: { value: new THREE.Matrix4() }, uLook: { value: 0 }, uCutR: { value: 4.6 }, uClip: { value: 0 }, uWet: { value: 0 }, uReflOn: { value: 0 },
  uFocus: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() }, uGnd: { value: new THREE.Vector3() }, uFog: { value: new THREE.Color() },
  uHeadP: { value: new THREE.Vector3() }, uHeadD: { value: new THREE.Vector3(0, 0, 1) }, uCars: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) },
  uAO: { value: null }, uLM: { value: null }, uRefl: { value: null }, uFogN: { value: 70 }, uFogF: { value: 130 }
};
export function material(cut) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, lights: true, side: THREE.DoubleSide, vertexShader: vertex, fragmentShader: fragment, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...shared, uCut: { value: cut }, uHero: { value: 1 - cut } } });
}

/* ---------- finish passes ---------- */
export const quadVert = `void main(){gl_Position=vec4(position.xy,0.,1.);}`;
export const brightFrag = `uniform sampler2D tC;uniform vec2 uRes;uniform float uTh;uniform vec4 uRect;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes;if(u.x<uRect.x||u.y<uRect.y||u.x>uRect.z||u.y>uRect.w){o=vec4(0.,0.,0.,1.);return;}vec2 e=.6/uRes;vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;c+=min(texture(tC,u+k*e).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(uTh,uTh*2.,l),1.);}`;
export const blurFrag = `uniform sampler2D tC;uniform vec2 uRes,uDir;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(tC,u).rgb*.2;float w[5]=float[5](.165,.12,.075,.03,.01);for(int i=0;i<5;i++){vec2 d=uDir*(float(i)*1.6+1.2)/uRes;c+=(texture(tC,u+d).rgb+texture(tC,u-d).rgb)*w[i];}o=vec4(c,1.);}`;
export const finishFrag = `
uniform sampler2D tC,tI,tD,tB,tB2;uniform vec2 uRes,uFocusPx;uniform vec4 uRect;uniform int uLook;uniform float uTime,uPx,uNear,uFar,uTilt;out vec4 o;
${common}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float lz(vec2 u){float z=texture(tD,u).r*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 u=gl_FragCoord.xy/uRes, v=(gl_FragCoord.xy-uRect.xy)/uRect.zw, e=1./uRes;
  if(uLook==1){
    vec2 t=e*uPx*.85; float d=lz(u); vec4 i0=texture(tI,u); float de=0.,ne=0.,ie=0.,mk=i0.a;
    for(int k=0;k<4;k++){vec2 s=k==0?vec2(1,0):k==1?vec2(-1,0):k==2?vec2(0,1):vec2(0,-1);vec4 i=texture(tI,u+s*t);de=max(de,abs(lz(u+s*t*1.3)-d));ne=max(ne,abs(i.g-i0.g));ie=max(ie,abs(i.r-i0.r));mk=min(mk,i.a);}
    float zs=max(1.,d/60.); float me=step(3.,i0.r),h1=0.,h2=0.; if(me<.5)for(int k=0;k<16;k++){float an=float(k)*.3927;vec2 s=vec2(cos(an),sin(an));h1=max(h1,step(3.,texture(tI,u+s*e*uPx*1.7).r));h2=max(h2,step(3.,texture(tI,u+s*e*uPx*4.2).r));h2=max(h2,step(3.,texture(tI,u+s*e*uPx*2.8).r));} de*=1.-me; float ln=max(smoothstep(.35*zs,.8*zs,de),max(smoothstep(.05,.1,ne),smoothstep(.02,.05,ie)*.9)*mk);
    float rough=.75+.5*vn(gl_FragCoord.xy/uPx*.22); ln=smoothstep(.25,.6,ln*rough); ln*=1.-h2;
    vec2 mis=vec2(1.1,-.9)*uPx*e; vec3 c=srgb(texture(tC,u+mis).rgb);
    float lit=texture(tI,u).b, cell=5.2*uPx; mat2 r=mat2(.8,.6,-.6,.8); vec2 g=fract(r*gl_FragCoord.xy/cell)-.5; float rad=(1.-lit)*.60;
    float dt=1.-smoothstep(rad-.09,rad+.09,length(g)); dt*=step(.04,rad);
    if(texture(tD,u).r>=.99999)dt=0.; vec3 ink=c*vec3(.30,.33,.72); c=mix(c,ink,dt*.86);
    float gr=vn(gl_FragCoord.xy/uPx*1.1)*.6+h21(floor(gl_FragCoord.xy/uPx))*.4; float mn=min(c.r,min(c.g,c.b)); c=mix(c,vec3(.965,.95,.905),step(.93,gr)*.5*(1.-mn)); c*=vec3(.985,.975,.94);
    c=mix(c,vec3(.075,.07,.14),ln); c=mix(c,vec3(1.),h2); c=mix(c,vec3(.075,.07,.14),h1); c*=.985+.03*gr; o=vec4(c,1.);return;
  }
  vec3 c;
  if(uLook==0){
    float b=smoothstep(.27,.62,abs(v.y-.48))*uTilt*uPx*5.5; c=vec3(0.);float ws=0.;
    for(int i=0;i<14;i++){float f=float(i),r=sqrt((f+.5)/14.);vec2 p=vec2(cos(f*2.39996),sin(f*2.39996))*r*b;vec3 s=texture(tC,u+p*e).rgb;float w=1.+dot(s,vec3(.3))*.4;c+=min(s,vec3(5.))*w;ws+=w;} c/=ws;
    c+=texture(tB,u).rgb*.10+texture(tB2,u).rgb*.09; c*=.70; c=film(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.13); c=mix(c*vec3(.93,.96,1.1),c*vec3(1.03,1.,.95),smoothstep(.08,.6,l));
    c*=1.-.24*dot(v-.5,v-.5)*1.6; o=vec4(srgb(c)+(h21(gl_FragCoord.xy)-.5)/200.,1.);return;
  }
  c=texture(tC,u).rgb+texture(tB,u).rgb*.38+texture(tB2,u).rgb*.34;
  for(int i=0;i<2;i++){float f=float(i);vec2 p=gl_FragCoord.xy/uPx;p=vec2(p.x+p.y*.09,p.y)/(vec2(9.,150.)*(1.+f*.7));p.y+=uTime*(5.5-f*1.4);float col=floor(p.x);p.y+=h11(col+f*70.)*9.;float h=h21(vec2(col,floor(p.y))+f*13.);float s=smoothstep(.10,.0,abs(fract(p.x)-.5))*smoothstep(0.,.5,fract(p.y))*smoothstep(1.,.5,fract(p.y))*step(.86,h);c+=vec3(.6,.8,.78)*s*(.05-f*.015);}
  c*=1.3; c=film(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c+=vec3(.004,.012,.013)*(1.-l); c*=1.-.55*dot(v-.5,v-.5); o=vec4(srgb(c)+(h21(gl_FragCoord.xy+uTime)-.5)/110.,1.);
}`;
