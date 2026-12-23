import * as THREE from 'three';
import {NOISE,ATMO,LUTMAP} from './glsl.js';

// ---- shader-chunk hooks -------------------------------------------------
// SUNVIS: extra visibility for the key light (terrain self-shadow, caustics...)
// TRANSLUCENT: light coming through leaves, membranes and thin skin.
{
 const C=THREE.ShaderChunk;
 C.lights_fragment_begin=C.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
   #ifdef SUNVIS
    directLight.color *= SUNVIS;
   #endif`);
 // after the directional loop's RE_Direct (second occurrence order: point, spot, dir)
 const i=C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
 let a=C.lights_fragment_begin.slice(0,i),b=C.lights_fragment_begin.slice(i);
 b=b.replace('RE_Direct( directLight,',`
   #ifdef TRANSLUCENT
   { float bl=max(0.,dot(-geometryNormal,directLight.direction)); float fw=pow(max(0.,dot(-geometryViewDir,directLight.direction)),6.);
     reflectedLight.directDiffuse += directLight.color*(TRANSLUCENT)*(bl*.55+fw*1.6+.08); }
   #endif
   RE_Direct( directLight,`);
 C.lights_fragment_begin=a+b;
}

const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const ease=t=>t*t*t*(t*(t*6-15)+10);
export const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// ---- CPU copy of the atmosphere, for light colours -----------------------
const RG=6360e3,RT=6440e3,HR=8000,HM=1200;
export class Atmosphere{
 constructor(o={}){this.ray=new THREE.Vector3(...(o.ray||[5.8e-6,13.5e-6,33.1e-6]));this.mie=o.mie??4e-6;this.mieAbs=new THREE.Vector3(...(o.mieAbs||[0,0,0]));this.ozone=o.ozone??1;this.sunE=new THREE.Vector3(...(o.sunE||[20,20,20]));}
 _exit(p,d,r){const b=p.dot(d),c=p.dot(p)-r*r;return -b+Math.sqrt(Math.max(b*b-c,0))}
 _od(p,d,n,out){const t=this._exit(p,d,RT),ds=t/n,q=V3();out[0]=out[1]=out[2]=0;for(let i=0;i<n;i++){q.copy(d).multiplyScalar((i+.5)*ds).add(p);const h=Math.max(q.length()-RG,0);out[0]+=Math.exp(-h/HR)*ds;out[1]+=Math.exp(-h/HM)*ds;out[2]+=Math.max(0,1-Math.abs(h-25e3)/15e3)*ds;}return out}
 _ext(o){const f=(r,a,z)=>Math.exp(-(r*o[0]+this.mie*(1.1+a)*o[1]+this.ozone*z*o[2]));return[f(this.ray.x,this.mieAbs.x,.65e-6),f(this.ray.y,this.mieAbs.y,1.881e-6),f(this.ray.z,this.mieAbs.z,.085e-6)]}
 sunColor(sun){const p=V3(0,RG+300,0),b=p.dot(sun),cl=Math.sqrt(Math.max(p.dot(p)-b*b,0));let v=1;if(b<0)v=smooth(RG-45e3,RG+4e3,cl);const e=this._ext(this._od(p,sun,24,[]));return e.map((x,i)=>x*v*this.sunE.getComponent(i))}
 radiance(d,sun,n=12){const o=V3(0,RG+300,0);if(d.y<0.0)d=V3(d.x,0.002,d.z).normalize();const t1=this._exit(o,d,RT),ds=t1/n,mu=d.dot(sun),pr=.0597*(1+mu*mu),g=.78,pm=(1-g*g)/(12.566*Math.pow(Math.max(1+g*g-2*g*mu,1e-4),1.5));
  const od=[0,0,0],s=[],L=[0,0,0],p=V3();for(let i=0;i<n;i++){p.copy(d).multiplyScalar((i+.5)*ds).add(o);const h=Math.max(p.length()-RG,0),r=Math.exp(-h/HR)*ds,m=Math.exp(-h/HM)*ds,z=Math.max(0,1-Math.abs(h-25e3)/15e3)*ds;
   od[0]+=r*.5;od[1]+=m*.5;od[2]+=z*.5;const b=p.dot(sun);let sh=1;if(b<0){const q=Math.sqrt(Math.max(p.dot(p)-b*b,0));sh=smooth(RG-40e3,RG,q)}
   this._od(p,sun,5,s);const T=this._ext([od[0]+s[0],od[1]+s[1],od[2]+s[2]]);
   for(let k=0;k<3;k++){const R=this.ray.getComponent(k);L[k]+=T[k]*sh*(R*r*(pr+.027)+this.mie*m*(pm+.027))*this.sunE.getComponent(k)}
   od[0]+=r*.5;od[1]+=m*.5;od[2]+=z*.5}
  return L}
}

const FSV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`;
const tri=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));return g})();

function upEnv(d,W,H){const w=128,h=64,o=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x+.5)/w*W-.5,v=clamp((y+.5)/h*H-.5,0,H-1);const x0=Math.floor(u),fx=u-x0,y0=Math.min(Math.floor(v),H-2),fy=v-y0;const a=(y0*W+((x0+W)%W))*4,b=(y0*W+((x0+1)%W))*4,c=a+W*4,e=b+W*4,k=(y*w+x)*4;for(let i=0;i<4;i++)o[k+i]=lerp(lerp(d[a+i],d[b+i],fx),lerp(d[c+i],d[e+i],fx),fy)}
 const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.LinearSRGBColorSpace;t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t}
export class Engine{
 constructor(canvas,q){
  this.canvas=canvas;
  const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});
  r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=true;r.autoClear=false;r.info.autoReset=true;
  this.aniso=Math.min(8,r.capabilities.getMaxAnisotropy());
  this.q=Object.assign({msaa:4,cloud:.5,vol:.5,volSteps:20,cloudSteps:36,shadow:2048,dof:1,dens:1},q);
  this.U={ // uniforms shared across world materials
   uT:{value:0},uSunDir:{value:V3(0,1,0)},uSunCol:{value:V3(1,1,1)},tLut:{value:null},tNoise3:{value:null},uWind:{value:new THREE.Vector2(1,.3)},uCaustic:{value:0},uWaterY:{value:0},uRes:{value:new THREE.Vector2()},tSky:{value:null},uWet:{value:0},tDepthS:{value:null},uNF:{value:new THREE.Vector2(.1,1e4)},uPFog:{value:new THREE.Vector4()},uWAbsP:{value:V3()}};
  this.fsScene=new THREE.Scene();this.fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.fsMesh=new THREE.Mesh(tri);this.fsMesh.frustumCulled=false;this.fsScene.add(this.fsMesh);
  this.pm=new THREE.PMREMGenerator(r);
  this._initNoise();this._initPasses();
 }
 fs(frag,uniforms,defines={}){return new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader:'precision highp float;precision highp sampler3D;varying vec2 vUv;\n'+frag,uniforms,defines,depthTest:false,depthWrite:false,toneMapped:false})}
 draw(mat,target,clear=false){this.fsMesh.material=mat;this.r.setRenderTarget(target);if(clear)this.r.clear();this.r.render(this.fsScene,this.fsCam)}
 rt(w,h,o={}){return new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),Object.assign({type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false},o))}
 _initNoise(){ // tiling Perlin-Worley volume, generated once on the GPU
  const N=this.q.noiseN||64;const rt=this.noise3=new THREE.WebGL3DRenderTarget(N,N,N,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
  const t=rt.texture;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;
  const m=this.fs(NOISE+`uniform float uZ;
   vec3 h33(vec3 p,float n){return hash33(mod(p,n)+7.);}
   float worley(vec3 x,float n){x*=n;vec3 p=floor(x),f=fract(x);float d=1.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k);vec3 r=g+h33(p+g,n)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
   float gn(vec3 x,float n){x*=n;vec3 i=floor(x),f=fract(x);vec3 u=f*f*f*(f*(f*6.-15.)+10.);float s=0.;float v[8];int c=0;for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int l=0;l<2;l++){vec3 o=vec3(l,j,k);v[c++]=dot(h33(i+o,n)*2.-1.,f-o);}
    return mix(mix(mix(v[0],v[1],u.x),mix(v[2],v[3],u.x),u.y),mix(mix(v[4],v[5],u.x),mix(v[6],v[7],u.x),u.y),u.z);}
   void main(){vec3 p=vec3(vUv,uZ);float per=0.,a=.5;float n=4.;for(int i=0;i<4;i++){per+=a*gn(p,n);n*=2.;a*=.55;}per=per*.9+.5;
    float w1=worley(p,4.),w2=worley(p,8.),w3=worley(p,16.);float wf=w1*.625+w2*.25+w3*.125;
    float pw=clamp((per-(1.-wf)*-1.*0.-(wf-1.))/(1.-(wf-1.)),0.,1.);pw=clamp(mix(per,1.,0.)-(1.-wf)*.55+.28,0.,1.);
    gl_FragColor=vec4(pw,w2*.625+w3*.375,w3*.6+worley(p,24.)*.4,per);}`,{uZ:{value:0}});
  for(let i=0;i<N;i++){m.uniforms.uZ.value=(i+.5)/N;this.fsMesh.material=m;this.r.setRenderTarget(rt,i);this.r.render(this.fsScene,this.fsCam)}
  this.r.setRenderTarget(null);m.dispose();this.U.tNoise3.value=t;
 }
 atmoU(){return{uRay:{value:V3()},uMie:{value:0},uMieAbs:{value:V3()},uOzone:{value:1},uSunE:{value:V3()}}}
 setAtmo(u,a){u.uRay.value.copy(a.ray);u.uMie.value=a.mie;u.uMieAbs.value.copy(a.mieAbs);u.uOzone.value=a.ozone;u.uSunE.value.copy(a.sunE)}
 _initPasses(){
  const U=this.U;
  this.rtLut=this.rt(160,96);U.tLut.value=this.rtLut.texture;
  this.mLut=this.fs(ATMO+`uniform vec3 uSunDir;void main(){float az=vUv.x*3.14159265;float v=vUv.y*2.-1.;float el=sign(v)*v*v*1.5707963;vec3 o=vec3(0.,RG+300.,0.);
   vec3 s=vec3(cos(asin(clamp(uSunDir.y,-1.,1.))),uSunDir.y,0.);vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));if(d.y<0.){float k=-d.y;d.y=.002;d=normalize(d);}
   gl_FragColor=vec4(scatter(o,d,s,1e9,20),1.);}`,Object.assign(this.atmoU(),{uSunDir:U.uSunDir}));
  // --- sky with volumetric clouds, stars and a moon ---
  this.mSky=this.fs(NOISE+LUTMAP+`
   uniform sampler2D tLut;uniform sampler3D tNoise3;uniform vec3 uSunDir,uSunCol,uCamPos,uAmb;uniform mat4 uInvVP;uniform float uT;
   uniform vec4 uCloud;   // coverage, density, base height, thickness
   uniform vec4 uCloud2;  // scale, cirrus, speed, cloudTime
   uniform vec3 uCloudTint;uniform float uStars,uSunDisc,uFlash;uniform vec4 uMoon;uniform vec3 uMoonLit;uniform sampler2D tMoon;uniform float uCloudFade,uStarRot;
   uniform vec3 uSkyAdd;uniform vec4 uStarNew; // direction + brightness of the incoming asteroid
   vec3 lut(vec3 d){return texture2D(tLut,dirToLut(d,uSunDir)).rgb;}
   float dens(vec3 p,bool hi){float h=(p.y-uCloud.z)/uCloud.w;if(h<0.||h>1.)return 0.;vec3 q=p/uCloud2.x;q.xz+=uCloud2.w*vec2(.6,.25);
    float cov=texture(tNoise3,vec3(q.xz*.13,.37+uCloud2.w*.003)).a*.6+texture(tNoise3,vec3(q.xz*.41+.3,.71)).a*.4;
    cov=smoothstep(1.-uCloud.x-.18,1.-uCloud.x+.22,cov);if(cov<=0.)return 0.;
    float prof=smoothstep(0.,.12,h)*smoothstep(1.,.25+.35*cov,h);
    float b=texture(tNoise3,q*vec3(.55,.75,.55)).r;float d=b-(1.-cov*prof);if(d<=0.)return 0.;
    if(hi){vec4 n=texture(tNoise3,q*2.7+vec3(0.,-uCloud2.w*.4,0.));float e=mix(n.g,1.-n.g,sat(h*3.));d-=e*.22*(1.-d);float e2=texture(tNoise3,q*8.1).b;d-=e2*.07;}
    return max(d,0.)*uCloud.y;}
   vec3 stars(vec3 d){float c=cos(uStarRot),s=sin(uStarRot);d.xy=mat2(c,-s,s,c)*d.xy;vec3 col=vec3(0);for(int k=0;k<3;k++){float sc=90.+float(k)*110.;vec3 p=d*sc;vec3 i=floor(p);vec3 h=hash33(i+float(k)*17.);vec3 q=i+.5+(h-.5)*.7;float r=length(cross(d,normalize(q)))*sc;
     float b=pow(h.x,40.)*(k==0?7.:2.6);vec3 tint=mix(vec3(1.,.75,.5),vec3(.65,.8,1.3),h.y);col+=tint*b*exp(-r*r*120.);}
    float mw=exp(-pow(dot(d,normalize(vec3(.35,.5,-.8)))*3.2,2.));float n=fbm3(d*4.);float n2=fbm3(d*11.+3.);col+=mw*(.5+n)*vec3(.034,.036,.05)*smoothstep(.25,.75,n2+n*.4);return col;}
   void main(){vec4 a=uInvVP*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCamPos);
    vec3 sky=lut(d);float T=1.;
    vec3 sp=vec3(0.);
    if(uStars>0.){sp+=stars(d)*uStars*smoothstep(-.02,.12,d.y);}
    if(uMoon.w>0.){vec3 m=normalize(uMoon.xyz);float c=dot(d,m);vec3 u=normalize(cross(vec3(0,1,0),m)),v=cross(m,u);vec2 q=vec2(dot(d,u),dot(d,v))/uMoon.w;float r2=dot(q,q);if(c>0.&&r2<1.){vec3 n=u*q.x+v*q.y-m*sqrt(1.-r2);float l=max(dot(n,normalize(uMoonLit)),0.);
      vec3 tx=texture2D(tMoon,vec2(.5+q.x*.24,.5+q.y*.48)).rgb;float edge=smoothstep(1.,.985,r2);sp=mix(sp,tx*tx*l*2.6*vec3(1.,.96,.9)+.0015,edge);}}
    float mu=dot(d,uSunDir);
    vec3 disc=uSunCol*uSunDisc*(smoothstep(.99994,.999975,mu)*60.+exp((mu-1.)*2600.)*2.2+exp((mu-1.)*160.)*.12);
    if(uStarNew.w>0.){float c=dot(d,normalize(uStarNew.xyz));sp+=vec3(1.,.93,.82)*uStarNew.w*(exp((c-1.)*900000.)*18.+exp((c-1.)*60000.)*.8+exp((c-1.)*2500.)*.05);}
    vec3 col=sky+sp+disc+uSkyAdd*(1.-.55*sat(d.y));
    // cirrus veil
    if(uCloud2.y>0.&&d.y>.01){vec2 q=d.xz/(d.y+.12);float n=fbm2(vec2(q.x*1.2+q.y*.4,q.y*3.4)+uCloud2.w*.02);float n2=fbm2(q*vec2(5.,16.)*.5+7.);float c=smoothstep(.45,.95,n+.28*n2)*uCloud2.y*smoothstep(.01,.2,d.y);
     vec3 cl=lut(normalize(vec3(uSunDir.x,.2,uSunDir.z)))*.6+uSunCol*(.035+.16*pow(max(mu,0.),6.));col=mix(col,cl*1.15,c*.62);}
    // volumetric layer
    if(uCloud.x>0.){float y0=uCloud.z,y1=uCloud.z+uCloud.w;float ta,tb;float cy=uCamPos.y;
     // gentle earth curvature so clouds sink into the horizon
     float dy=max(d.y+ .012,1e-4);
     if(cy<y0){ta=(y0-cy)/dy;tb=(y1-cy)/dy;}else if(cy>y1){float dn=min(d.y,-1e-4);ta=(y1-cy)/dn;tb=(y0-cy)/dn;}else{ta=0.;tb=d.y>0.?(y1-cy)/max(d.y,1e-3):(y0-cy)/min(d.y,-1e-3);}
     bool ok=cy<y0?d.y>-.01:(cy>y1?d.y<0.:true);
     if(ok&&ta<uCloudFade*2.){tb=min(tb,ta+uCloud.w*7.);int N=CSTEPS;float ds=(tb-ta)/float(N);float t=ta+ds*ign(gl_FragCoord.xy);vec3 L=vec3(0);
      float ph=mix(hg2(mu,.75),hg2(mu,-.15),.35)*3.2;
      float fd=exp(-ta/uCloudFade);
      for(int i=0;i<N;i++){vec3 p=uCamPos+d*t;p.y=cy+t*(cy<y0?dy:d.y);float de=dens(p,true);if(de>.002){
        float od=0.;float ls=uCloud.w*.09;vec3 q=p;for(int j=0;j<5;j++){q+=uSunDir*ls;od+=dens(q,false)*ls;ls*=1.7;}
        float k=.055;float beer=exp(-od*k)+.28*exp(-od*k*.22);float pow_=1.-exp(-de*60.);
        float h=sat((p.y-y0)/uCloud.w);
        vec3 S=uSunCol*beer*ph*mix(1.,pow_,.5)+uAmb*(.35+.65*h)+vec3(.8,.9,1.2)*uFlash*exp(-length(p.xz-uCamPos.xz-vec2(1500.,-6000.))/4500.);
        float st=exp(-de*ds*.075);L+=T*(1.-st)*S*uCloudTint;T*=st;if(T<.01)break;}
       t+=ds;}
      vec3 hz=lut(normalize(vec3(d.x,max(d.y,.02),d.z)));
      col=mix(col,mix(hz,col*T+L,fd)*1.,1.);if(fd<1.)col=col;
     }}
    gl_FragColor=vec4(min(col,vec3(4000.)),1.);}`.replace('vec3 lut(vec3 d)','float hg2(float c,float g){return (1.-g*g)/(12.566*pow(max(1.+g*g-2.*g*c,1e-4),1.5));}\n   vec3 lut(vec3 d)'),
   {tLut:U.tLut,tNoise3:U.tNoise3,uSunDir:U.uSunDir,uSunCol:U.uSunCol,uCamPos:{value:V3()},uAmb:{value:V3()},uInvVP:{value:new THREE.Matrix4()},uT:U.uT,uCloud:{value:new THREE.Vector4()},uCloud2:{value:new THREE.Vector4(2000,0,1,0)},uCloudTint:{value:V3(1,1,1)},uStars:{value:0},uSunDisc:{value:1},uFlash:{value:0},uMoon:{value:new THREE.Vector4()},uMoonLit:{value:V3(1,0,0)},tMoon:{value:null},uCloudFade:{value:30000},uStarRot:{value:0},uStarNew:{value:new THREE.Vector4()},uSkyAdd:{value:V3()}},{CSTEPS:this.q.cloudSteps});
  // sky as scene backdrop
  this.skyMesh=new THREE.Mesh(tri,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:FSV,fragmentShader:`uniform sampler2D tSky;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tSky,vUv).rgb,1.);}`,uniforms:{tSky:U.tSky}}));
  this.skyMesh.frustumCulled=false;this.skyMesh.renderOrder=-1e6;
  const D=`uniform sampler2D tDepth;uniform mat4 uInvVP;uniform vec3 uCamPos;vec3 wpos(vec2 uv,float z){vec4 a=uInvVP*vec4(vec3(uv,z)*2.-1.,1.);return a.xyz/a.w;}`;
  // --- volumetric light: sun shafts through the shadow map, or sea-light under water ---
  this.mVol=this.fs(NOISE+D+`
#include <packing>
   uniform sampler2D tShadow;uniform mat4 uShadowM;uniform vec3 uSunDir,uSunCol;uniform vec4 uVol;/*density,g,heightFalloff,maxDist*/uniform float uT,uMode,uWaterY,uHasShadow,uVolBase;uniform sampler3D tNoise3;uniform vec3 uWAbs,uVolTint;uniform float uRayStr;
   float vis(vec3 p){if(uHasShadow<.5)return 1.;vec4 s=uShadowM*vec4(p,1.);s.xyz/=s.w;if(any(lessThan(s.xyz,vec3(0.)))||any(greaterThan(s.xyz,vec3(1.))))return 1.;return step(s.z-.0015,unpackRGBAToDepth(texture2D(tShadow,s.xy)));}
   float hg2(float c,float g){return (1.-g*g)/(12.566*pow(max(1.+g*g-2.*g*c,1e-4),1.5));}
   float shafts(vec3 p){vec3 s=p+uSunDir*((uWaterY-p.y)/max(uSunDir.y,.15));vec2 q=s.xz*.12;float a=vnoise2(q*1.0+vec2(uT*.10,uT*.05)),b=vnoise2(q*2.3-vec2(uT*.13,-uT*.07)+3.);float c=vnoise2(q*.35+uT*.02);return pow(sat(a*b*1.9+c*.25),2.6)*3.2;}
   void main(){float z=texture2D(tDepth,vUv).r;vec3 P=wpos(vUv,z);vec3 v=P-uCamPos;float dist=length(v);vec3 d=v/dist;float far=min(dist,uVol.w);
    const int N=VSTEPS;float ds=far/float(N);float t=ds*ign(gl_FragCoord.xy+3.);vec3 L=vec3(0);float T=1.;float mu=dot(d,uSunDir);
    if(uMode<.5){float ph=hg2(mu,uVol.y)*2.2+.05;for(int i=0;i<N;i++){vec3 p=uCamPos+d*t;float n=texture(tNoise3,p*vec3(.012,.03,.012)+vec3(uT*.01,0.,uT*.006)).a;float de=uVol.x*exp(-max(p.y-uVolBase,0.)*uVol.z)*smoothstep(.25,.75,n)*1.6;float st=exp(-de*ds);
      L+=T*(1.-st)*(uSunCol*ph*vis(p))*uVolTint;T*=st;t+=ds;}
     gl_FragColor=vec4(L,T);}
    else{for(int i=0;i<N;i++){vec3 p=uCamPos+d*t;float dep=max(uWaterY-p.y,0.);vec3 att=exp(-uWAbs*(t+dep*.6));float s=shafts(p)*vis(p)*exp(-dep*.012);L+=att*s*ds*uSunCol*uVolTint;t+=ds;}
     gl_FragColor=vec4(L*uRayStr*.004*(.25+2.5*pow(max(mu,0.),3.)),1.);}
   }`,{tDepth:{value:null},uInvVP:{value:new THREE.Matrix4()},uCamPos:{value:V3()},tShadow:{value:null},uShadowM:{value:new THREE.Matrix4()},uSunDir:U.uSunDir,uSunCol:U.uSunCol,uVol:{value:new THREE.Vector4(0,.7,.02,200)},uT:U.uT,uMode:{value:0},uWaterY:U.uWaterY,uHasShadow:{value:0},uVolBase:{value:0},tNoise3:U.tNoise3,uWAbs:{value:V3()},uVolTint:{value:V3(1,1,1)},uRayStr:{value:1}},{VSTEPS:this.q.volSteps});
  this.mBlur=this.fs(`uniform sampler2D tMap,tDepth;uniform vec2 uDir;uniform float uNear,uFar;float lz(vec2 u){float z=texture2D(tDepth,u).r*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
   void main(){float c=lz(vUv);vec4 s=vec4(0);float w=0.;for(int i=-4;i<=4;i++){vec2 u=vUv+uDir*float(i);float k=exp(-float(i*i)*.12)/(1.+abs(lz(u)-c)/(c*.06+.02));s+=texture2D(tMap,u)*k;w+=k;}gl_FragColor=s/w;}`,{tMap:{value:null},tDepth:{value:null},uDir:{value:new THREE.Vector2()},uNear:{value:.1},uFar:{value:1e4}});
  // --- fog, aerial perspective, camera motion blur ---
  this.mComp=this.fs(NOISE+LUTMAP+D+`uniform sampler2D tScene,tVol,tLut;uniform mat4 uPrevVP;uniform vec3 uSunDir,uSunCol,uFogTint;uniform vec4 uFog;/*density,heightFalloff,base,max*/uniform float uMode,uBlur,uHasLut,uWaterY,uT,uFogSun;uniform vec3 uWAbs,uWCol,uWDeep,uFogCol;uniform float uHasVol,uFogOver;
   void main(){float z=texture2D(tDepth,vUv).r;vec3 P=wpos(vUv,z);vec3 v=P-uCamPos;float dist=length(v);vec3 d=v/dist;
    vec3 c;if(uBlur>0.){vec4 pp=uPrevVP*vec4(P,1.);vec2 pu=pp.xy/pp.w*.5+.5;vec2 vel=(vUv-pu)*uBlur;float m=length(vel);vel*=min(1.,.03/max(m,1e-5));float j=ign(gl_FragCoord.xy)-.5;c=vec3(0);for(int i=0;i<7;i++){float k=(float(i)+j)/6.-.5;c+=min(texture2D(tScene,vUv+vel*k).rgb,vec3(300.));}c/=7.;}else c=texture2D(tScene,vUv).rgb;
    if(uMode<.5){ // air
     if(uFog.x>0.&&z<1.){float a=uFog.y,y0=uCamPos.y-uFog.z;float k=a*d.y*dist;float od=uFog.x*exp(-max(y0,-50.)*a)*dist*(abs(k)<1e-3?1.:(1.-exp(-k))/k);od=min(od,uFog.w);float T=exp(-od);
      vec3 fd=normalize(vec3(d.x,max(d.y,.03),d.z));vec3 fc=uHasLut>.5?texture2D(tLut,dirToLut(fd,uSunDir)).rgb*uFogTint:uFogCol;fc=mix(fc,uFogCol,uFogOver);
      fc+=uSunCol*uFogSun*pow(max(dot(d,uSunDir),0.),8.);
      c=c*T+fc*(1.-T);}
     if(uHasVol>.5){vec4 vo=texture2D(tVol,vUv);c=c*mix(1.,vo.a,z<1.?1.:1.)+vo.rgb;}
    }else if(uMode<1.5){ // water
     float dep=max(uWaterY-uCamPos.y,0.);vec3 T=exp(-uWAbs*dist);float up=sat(d.y*.5+.5);vec3 fc=mix(uWDeep,uWCol,pow(up,1.6));fc+=uWCol*pow(max(dot(d,uSunDir),0.),5.)*.9;
     c=c*T+fc*(1.-T);if(uHasVol>.5)c+=texture2D(tVol,vUv).rgb;}
    gl_FragColor=vec4(max(c,vec3(0.)),1.);}`,{tScene:{value:null},tDepth:{value:null},tVol:{value:null},tLut:U.tLut,uInvVP:{value:new THREE.Matrix4()},uPrevVP:{value:new THREE.Matrix4()},uCamPos:{value:V3()},uSunDir:U.uSunDir,uSunCol:U.uSunCol,uFog:{value:new THREE.Vector4(0,.002,0,20)},uFogOver:{value:0},uFogTint:{value:V3(1,1,1)},uFogCol:{value:V3()},uMode:{value:0},uBlur:{value:.5},uHasLut:{value:1},uWaterY:U.uWaterY,uT:U.uT,uFogSun:{value:0},uWAbs:{value:V3()},uWCol:{value:V3()},uWDeep:{value:V3()},uHasVol:{value:0}});
  // --- depth of field ---
  const COC=`uniform float uNear,uFar,uFocus,uAper,uH;float lz(float z){z=z*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}float coc(float z){float d=lz(z);return clamp(uAper*(d-uFocus)/d,-1.,1.);}`;
  const dofU={tMap:{value:null},tDepth:{value:null},uNear:{value:.1},uFar:{value:1e4},uFocus:{value:10},uAper:{value:0},uH:{value:1},uPx:{value:new THREE.Vector2()},tDof:{value:null}};
  this.dofU=dofU;
  this.mDofPre=this.fs(COC+`uniform sampler2D tMap,tDepth;uniform vec2 uPx;void main(){vec3 c=vec3(0);float w=0.;float k=0.;for(int i=0;i<4;i++){vec2 u=vUv+(vec2(i&1,i>>1)-.5)*uPx;vec3 s=min(texture2D(tMap,u).rgb,vec3(120.));float g=1./(1.+dot(s,vec3(.3)));c+=s*g;w+=g;float q=coc(texture2D(tDepth,u).r);if(i==0||q<k)k=q;}gl_FragColor=vec4(c/w,k);}`,dofU);
  this.mDof=this.fs(`uniform sampler2D tDof;uniform vec2 uPx;uniform float uH;void main(){vec4 c0=texture2D(tDof,vUv);float R=uH;float cs=abs(c0.a)*R;vec3 col=c0.rgb;float tot=1.;float r=.9;float a=0.;
    for(int i=0;i<DTAPS;i++){a+=2.39996;vec2 u=vUv+vec2(cos(a),sin(a))*uPx*r;vec4 s=texture2D(tDof,u);float ss=abs(s.a)*R;if(s.a>c0.a)ss=clamp(ss,0.,cs*2.);float m=smoothstep(r-.7,r+.7,ss);col+=mix(col/tot,s.rgb,m);tot+=1.;r+=RSC/r;if(r>R)break;}
    gl_FragColor=vec4(col/tot,c0.a);}`,dofU,{DTAPS:72,RSC:'.95'});
  this.mDofMix=this.fs(COC+`uniform sampler2D tMap,tDof,tDepth;void main(){vec3 a=texture2D(tMap,vUv).rgb;vec4 b=texture2D(tDof,vUv);float k=max(abs(coc(texture2D(tDepth,vUv).r)),b.a<0.?abs(b.a):0.)*uH;gl_FragColor=vec4(mix(a,b.rgb,smoothstep(.35,1.6,k)),1.);}`,dofU);
  // --- bloom ---
  this.mDown=this.fs(`uniform sampler2D tMap;uniform vec2 uPx;uniform float uFirst;vec3 s(vec2 o){return min(texture2D(tMap,vUv+o*uPx).rgb,vec3(200.));}float k(vec3 c){return uFirst>.5?1./(1.+max(c.r,max(c.g,c.b))):1.;}
   void main(){vec3 a=s(vec2(-1,-1)),b=s(vec2(1,-1)),c=s(vec2(-1,1)),d=s(vec2(1,1)),e=s(vec2(0));vec3 f=s(vec2(-2,0)),g=s(vec2(2,0)),h=s(vec2(0,-2)),i=s(vec2(0,2));
    float w=0.;vec3 o=vec3(0);
    #define A(x,q) {float z=(q)*k(x);o+=x*z;w+=z;}
    A(a,.15)A(b,.15)A(c,.15)A(d,.15)A(e,.16)A(f,.06)A(g,.06)A(h,.06)A(i,.06)
    gl_FragColor=vec4(o/w,1.);}`,{tMap:{value:null},uPx:{value:new THREE.Vector2()},uFirst:{value:0}});
  this.mUp=this.fs(`uniform sampler2D tMap;uniform vec2 uPx;uniform float uK;void main(){vec3 o=vec3(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float w=(2.-abs(float(i)))*(2.-abs(float(j)))/16.;o+=w*texture2D(tMap,vUv+vec2(i,j)*uPx).rgb;}gl_FragColor=vec4(o*uK,1.);}`,{tMap:{value:null},uPx:{value:new THREE.Vector2()},uK:{value:1}});
  this.mUp.blending=THREE.AdditiveBlending;this.mUp.transparent=true;
  this.mSoft=this.fs(`uniform sampler2D tMap;uniform vec2 uPx;void main(){vec3 c=texture2D(tMap,vUv).rgb;vec3 s=c*2.;float w=2.;float l=dot(c,vec3(.33));for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){if(i==0&&j==0)continue;vec3 a=texture2D(tMap,vUv+vec2(i,j)*uPx).rgb;float la=dot(a,vec3(.33));float k=1./(1.+abs(la-l)*3./(l+.02));s+=a*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{tMap:{value:null},uPx:{value:new THREE.Vector2()}});
  // --- grade ---
  this.mFinal=this.fs(NOISE+`uniform sampler2D tMap,tBloom;uniform float uExp,uBloom,uVig,uCA,uGrain,uT,uSat,uCon,uFade,uAlpha;uniform vec3 uLift,uGain,uFadeCol;uniform vec2 uRes;uniform vec4 uHaze;uniform float uShake;
   vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
    v=m*v;v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;}
   vec3 agxE(vec3 v){const mat3 m=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return max(m*v,0.);}
   void main(){vec2 uv=vUv;
    if(uHaze.x>0.){float n=vnoise(vec3(uv*vec2(uRes.x/uRes.y,1.)*uHaze.y+vec2(0.,-uT*uHaze.z),uT*.7));float n2=vnoise(vec3(uv*vec2(uRes.x/uRes.y,1.)*uHaze.y*1.3+vec2(4.,-uT*uHaze.z),uT*.7+9.));uv+=(vec2(n,n2)-.5)*uHaze.x*smoothstep(uHaze.w,0.,vUv.y);}
    vec2 q=uv-.5;float r2=dot(q*vec2(1.,.8),q*vec2(1.,.8));vec2 o=q*r2*uCA;
    vec3 c=vec3(texture2D(tMap,uv-o).r,texture2D(tMap,uv).g,texture2D(tMap,uv+o).b);
    vec3 b=texture2D(tBloom,uv).rgb;c=mix(c,b,uBloom);
    c*=uExp;c*=1.-uVig*smoothstep(.05,.62,r2*1.6);
    c=c*uGain;c=agx(c);
    float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*uSat;c=(c-.42)*uCon+.42;c+=uLift*(1.-c)*(1.-c);
    c=agxE(c);c=pow(max(c,0.),vec3(2.2));
    c=mix(1.055*pow(max(c,0.),vec3(1./2.4))-.055,c*12.92,step(c,vec3(.0031308)));
    float g=hash12(gl_FragCoord.xy+floor(uT*24.)*vec2(17.3,9.1))+hash12(gl_FragCoord.yx+floor(uT*24.)*vec2(7.7,31.3))-1.;float lum=dot(c,vec3(.33));c+=g*uGrain*(1.-lum*.7);
    c=mix(c,uFadeCol,uFade);
    gl_FragColor=vec4(clamp(c,0.,1.),uAlpha);}`,{tMap:{value:null},tBloom:{value:null},uExp:{value:1},uBloom:{value:.06},uVig:{value:.5},uCA:{value:.012},uGrain:{value:.035},uT:U.uT,uSat:{value:1.12},uCon:{value:1.12},uFade:{value:0},uFadeCol:{value:V3()},uAlpha:{value:1},uLift:{value:V3()},uGain:{value:V3(1,1,1)},uRes:{value:new THREE.Vector2()},uHaze:{value:new THREE.Vector4()},uShake:{value:0}});
  this.mFinal.transparent=true;
  this.camera=new THREE.PerspectiveCamera(40,2.39,.1,2e4);this.prevVP=new THREE.Matrix4();
 }
 setSize(w,h){ // internal render size
  w=Math.max(64,w|0);h=Math.max(32,h|0);if(this.w===w&&this.h===h&&!this._dirty)return;this._dirty=false;this.w=w;this.h=h;
  const old=[this.rtScene,this.rtSky,this.rtSky2,this.rtVol,this.rtVol2,this.rtA,this.rtB,this.rtD1,this.rtD2,...(this.mips||[])];old.forEach(x=>{if(x){x.depthTexture?.dispose();x.dispose()}});
  const q=this.q;
  const dt=new THREE.DepthTexture(w,h);dt.type=THREE.UnsignedIntType;dt.format=THREE.DepthFormat;dt.minFilter=dt.magFilter=THREE.NearestFilter;
  this.rtScene=this.rt(w,h,{depthBuffer:true,depthTexture:dt,samples:q.msaa});
  this.rtSky=this.rt(w*q.cloud,h*q.cloud);this.rtSky2=this.rt(w*q.cloud,h*q.cloud);this.U.tSky.value=this.rtSky.texture;
  this.rtVol=this.rt(w*q.vol,h*q.vol);this.rtVol2=this.rt(w*q.vol,h*q.vol);
  this.rtA=this.rt(w,h);this.rtB=this.rt(w,h);this.rtD1=this.rt(w/2,h/2);this.rtD2=this.rt(w/2,h/2);
  this.mips=[];let mw=w/2,mh=h/2;for(let i=0;i<7&&mh>4;i++){this.mips.push(this.rt(mw,mh));mw/=2;mh/=2}
  this.U.uRes.value.set(w,h);
 }
 // Light the set from its own sky: key light colour, ambient, reflections.
 lightFromSky(set){
  const s=set.sky,a=s.atmo,sd=s.sun;
  this.U.uSunDir.value.copy(sd);
  const sc=a.sunColor(sd);const k=s.sunScale??1;this.U.uSunCol.value.set(sc[0]*k,sc[1]*k,sc[2]*k);
  const cov=s.cloud?clamp((s.cloud[0]-.45)*1.7,0,1)*clamp(s.cloud[1],0,1):0;
  const key=1-cov*.93;
  if(set.sunLight){set.sunLight.color.setRGB(sc[0]*k,sc[1]*k,sc[2]*k).multiplyScalar((s.keyMul??1)*key);set.sunLight.intensity=1;if(set.keyCol)set.sunLight.color.setRGB(...set.keyCol)}
  const hash=`${sd.x.toFixed(3)},${sd.y.toFixed(3)},${sd.z.toFixed(3)},${a.mie},${a.ray.x},${a.sunE.x},${cov.toFixed(2)},${(s.envMul??1).toFixed(2)},${s.ground||''},${s.ambAdd||''}`;
  if(set._envHash!==hash){
   const last=set._envSun,moved=!last||last.angleTo(sd)>.02||set._envCov===undefined||Math.abs(set._envCov-cov)>.04||set._envHash?.split(',').slice(3).join()!==hash.split(',').slice(3).join();
   if(moved){set._envSun=sd.clone();set._envCov=cov;
   const W=32,H=16,data=new Float32Array(W*H*4),d=V3(),g=s.ground||[.25,.22,.18],up=a.radiance(V3(.0,1,.0),sd,8),amb=[0,0,0];
   const gl=[0,1,2].map(i=>(sc[i]*k*.32*key*Math.max(sd.y,0)+up[i])*g[i]);const add=s.ambAdd||[0,0,0];
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const th=(y+.5)/H*Math.PI,ph=((x+.5)/W-.5)*2*Math.PI;d.set(Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th));let L;const row=H-1-y;
    if(d.y>-.02){L=a.radiance(d,sd,8);const gy=(L[0]+L[1]+L[2])/3;L=L.map((v,i)=>lerp(v,gy*1.25+up[i]*.2,cov*.8)+add[i])}else L=gl.map((v,i)=>v+add[i]*.4);
    const w=Math.sin(th);for(let i=0;i<3;i++){data[(row*W+x)*4+i]=L[i];if(d.y>0)amb[i]+=L[i]*w*d.y}data[(row*W+x)*4+3]=1}
   const n=W*H*.32;s.amb=amb.map(v=>v/n);
   const tx=upEnv(data,W,H);
   const env=this.pm.fromEquirectangular(tx);tx.dispose();set._env?.dispose();set._env=env;set.scene.environment=env.texture;}
   set._envHash=hash}
  set.scene.environmentIntensity=(s.envMul??1);
 }
 constEnv(set,top,bot){const k=[...top,...bot].map(v=>v.toFixed(3)).join();if(set._envHash===k)return;set._envHash=k;const W=16,H=8,data=new Float32Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=y/(H-1);for(let i=0;i<3;i++)data[(y*W+x)*4+i]=lerp(bot[i],top[i],u*u*(3-2*u));data[(y*W+x)*4+3]=1}
  const tx=upEnv(data,W,H);const env=this.pm.fromEquirectangular(tx);tx.dispose();set._env?.dispose();set._env=env;set.scene.environment=env.texture;}
 // Render one shot to `out` (null = canvas).
 // compile everything the post chain needs while the title is up
 async precompile(){const ms=[];for(const k of Object.keys(this))if(this[k]?.isShaderMaterial)ms.push(this[k]);const sc=new THREE.Scene();ms.forEach(m=>{const x=new THREE.Mesh(tri,m);x.frustumCulled=false;sc.add(x)});await this.r.compileAsync(sc,this.fsCam).catch(()=>{});return ms.length}
 // give a set the lights and environment it will be drawn with, so the right shader variants are compiled
 prep(set){try{if(set.sky)this.lightFromSky(set);if(set.sunLight)set.sunLight.castShadow=set.shadows!==false;if(!set.sky&&!set.scene.environment)set.preRender?.(this,this.camera)}catch(e){}if(set.sky&&this.skyMesh.parent!==set.scene){/* added at draw time */}}
 render(set,cam,prev,t,out,opt={}){
  const r=this.r,U=this.U,q=this.q,C=this.camera;
  U.uT.value=t;const near=cam.near??set.near??.1,far=cam.far??set.far??2e4;
  C.near=near;C.far=far;C.aspect=this.w/this.h;
  const nk=C.aspect<1.78?1+(1.78/C.aspect-1)*.72:1;const setCam=c=>{C.fov=nk===1?c.fov:2*Math.atan(Math.tan(c.fov*.00872665)*nk)*57.29578;C.position.copy(c.pos);C.up.set(0,1,0);C.lookAt(c.look);if(c.roll)C.rotateZ(c.roll);C.updateProjectionMatrix();C.updateMatrixWorld()};
  const VP=new THREE.Matrix4();if(prev){setCam(prev);this.prevVP.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse)}
  setCam(cam);VP.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);const inv=VP.clone().invert();
  if(!prev)this.prevVP.copy(VP);
  U.uCaustic.value=set.caustic||0;U.uWaterY.value=set.waterY??-1e5;
  const sky=set.sky;
  if(sky){this.lightFromSky(set);this.setAtmo(this.mLut.uniforms,sky.atmo);this.draw(this.mLut,this.rtLut);
   const u=this.mSky.uniforms;u.uCamPos.value.copy(C.position);u.uInvVP.value.copy(inv);const c=sky.cloud;if(c)u.uCloud.value.set(...c);else u.uCloud.value.set(0,0,0,1);
   u.uCloud2.value.set(sky.cloudScale??2600,sky.cirrus??0,1,(sky.cloudTime??t*.004)+(sky.cloudSeed??0));u.uAmb.value.set(...(sky.amb||[0,0,0])).multiplyScalar(.9);u.uCloudTint.value.set(...(sky.cloudTint||[1,1,1]));
   u.uStars.value=sky.stars??0;u.uSunDisc.value=sky.disc??1;u.uFlash.value=sky.flash??0;u.uCloudFade.value=sky.cloudFade??26000;u.uStarRot.value=sky.starRot??0;
   if(sky.moon){u.uMoon.value.set(...sky.moon);u.uMoonLit.value.set(...(sky.moonLit||[1,.3,.2]));u.tMoon.value=set.moonTex}else u.uMoon.value.w=0;
   u.uSkyAdd.value.set(...(sky.add||[0,0,0]));if(sky.star)u.uStarNew.value.set(...sky.star);else u.uStarNew.value.w=0;
   this.draw(this.mSky,this.rtSky2);this.mSoft.uniforms.tMap.value=this.rtSky2.texture;this.mSoft.uniforms.uPx.value.set(1/this.rtSky.width,1/this.rtSky.height);this.draw(this.mSoft,this.rtSky);
   if(this.skyMesh.parent!==set.scene)set.scene.add(this.skyMesh);
  }else{if(this.skyMesh.parent)this.skyMesh.parent.remove(this.skyMesh);if(set.sunDir){U.uSunDir.value.copy(set.sunDir);U.uSunCol.value.set(...(set.sunCol||[1,1,1]))}}
  const sl=set.sunLight;
  if(sl){const sd=set.keyDir||U.uSunDir.value,c=cam.shadowCenter||set.shadowCenter||cam.look,s=cam.shadowSize??set.shadowSize??60;
   const sc=sl.shadow.camera;sl.castShadow=set.shadows!==false;if(sl.shadow.mapSize.x!==q.shadow){sl.shadow.mapSize.set(q.shadow,q.shadow);sl.shadow.map?.dispose();sl.shadow.map=null}
   sc.left=sc.bottom=-s;sc.right=sc.top=s;sc.near=1;sc.far=s*8;sl.shadow.bias=-.0004;sl.shadow.normalBias=s*.0009;
   // snap to texels to keep shadows from crawling
   const tx=2*s/q.shadow;const rt=V3().crossVectors(V3(0,1,0),sd).normalize(),up=V3().crossVectors(sd,rt);const a=Math.round(c.dot(rt)/tx)*tx,b=Math.round(c.dot(up)/tx)*tx,e=c.dot(sd);const cc=V3().addScaledVector(rt,a).addScaledVector(up,b).addScaledVector(sd,e);
   sl.target.position.copy(cc);sl.position.copy(cc).addScaledVector(sd,s*4);sl.target.updateMatrixWorld();sl.updateMatrixWorld();sc.updateProjectionMatrix();
  }
  set.preRender?.(this,C);
  r.setRenderTarget(this.rtScene);r.setClearColor(0,1);r.clear(true,true,false);r.render(set.scene,C);
  // volumetrics
  const D=this.rtScene.depthTexture;let hasVol=0;const vol=cam.vol??set.vol;
  if(vol){hasVol=1;const u=this.mVol.uniforms;u.tDepth.value=D;u.uInvVP.value.copy(inv);u.uCamPos.value.copy(C.position);u.uVol.value.set(vol.density??.01,vol.g??.7,vol.falloff??.03,vol.max??200);u.uVolBase.value=vol.base??0;u.uVolTint.value.set(...(vol.tint||[1,1,1])).multiplyScalar(vol.gain??1);
   u.uMode.value=set.mode==='water'?1:0;u.uHasShadow.value=sl?.castShadow&&sl.shadow.map?1:0;if(sl?.shadow.map){u.tShadow.value=sl.shadow.map.texture;u.uShadowM.value.copy(sl.shadow.matrix)}
   if(set.water)u.uWAbs.value.set(...set.water.abs);u.uRayStr.value=vol.rays??1;
   this.draw(this.mVol,this.rtVol);const b=this.mBlur.uniforms;b.tDepth.value=D;b.uNear.value=near;b.uFar.value=far;b.tMap.value=this.rtVol.texture;b.uDir.value.set(1/this.rtVol.width,0);this.draw(this.mBlur,this.rtVol2);b.tMap.value=this.rtVol2.texture;b.uDir.value.set(0,1/this.rtVol.height);this.draw(this.mBlur,this.rtVol)}
  // compose
  {const u=this.mComp.uniforms,f=set.fog||{};u.tScene.value=this.rtScene.texture;u.tDepth.value=D;u.tVol.value=this.rtVol.texture;u.uHasVol.value=hasVol;u.uInvVP.value.copy(inv);u.uPrevVP.value.copy(this.prevVP);u.uCamPos.value.copy(C.position);
   u.uMode.value=set.mode==='water'?1:set.mode==='space'?2:0;u.uFog.value.set(cam.fog??f.density??0,f.falloff??.002,f.base??0,f.max??20);u.uFogTint.value.set(...(f.tint||[1,1,1]));u.uFogSun.value=f.sun??0;u.uFogOver.value=f.over??0;u.uHasLut.value=sky?1:0;u.uFogCol.value.set(...(f.color||[0,0,0]));u.uBlur.value=opt.noBlur?0:(cam.blur??set.blur??.5);
   if(set.water){u.uWAbs.value.set(...set.water.abs);u.uWCol.value.set(...set.water.col);u.uWDeep.value.set(...set.water.deep)}
   this.draw(this.mComp,this.rtA)}
  // particles, smoke and membranes go on top of the fogged image, tested against scene depth in their own shaders
  U.tDepthS.value=D;U.uNF.value.set(near,far);{const f=set.fog||{};if(set.mode==='water'){U.uPFog.value.set(0,0,0,1);U.uWAbsP.value.set(...set.water.abs)}else U.uPFog.value.set(set.mode==='space'?0:(cam.fog??f.density??0),f.falloff??.002,f.base??0,0)}
  C.layers.set(1);r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rtA);r.render(set.scene,C);r.shadowMap.autoUpdate=true;C.layers.set(0);
  let cur=this.rtA;
  const ap=cam.aper??0;
  if(ap>0&&q.dof){const u=this.dofU;u.tMap.value=cur.texture;u.tDepth.value=D;u.uNear.value=near;u.uFar.value=far;u.uFocus.value=cam.focus??cam.pos.distanceTo(cam.look);u.uAper.value=ap;u.uH.value=clamp(this.h*.5*.032,4,18);u.uPx.value.set(1/this.w,1/this.h);
   this.draw(this.mDofPre,this.rtD1);u.tDof.value=this.rtD1.texture;u.uPx.value.set(1/this.rtD1.width,1/this.rtD1.height);this.draw(this.mDof,this.rtD2);u.tDof.value=this.rtD2.texture;this.draw(this.mDofMix,this.rtB);cur=this.rtB}
  // bloom
  {const d=this.mDown.uniforms;let src=cur.texture,sw=this.w,sh=this.h;this.mips.forEach((m,i)=>{d.tMap.value=src;d.uPx.value.set(1/sw,1/sh);d.uFirst.value=i===0?1:0;this.draw(this.mDown,m);src=m.texture;sw=m.width;sh=m.height});
   const u=this.mUp.uniforms;for(let i=this.mips.length-1;i>0;i--){u.tMap.value=this.mips[i].texture;u.uPx.value.set(1/this.mips[i].width,1/this.mips[i].height);u.uK.value=.85;this.draw(this.mUp,this.mips[i-1])}}
  const g=Object.assign({},set.grade,cam.grade),u=this.mFinal.uniforms;u.tMap.value=cur.texture;u.tBloom.value=this.mips[0].texture;u.uExp.value=g.exp??1;u.uBloom.value=(g.bloom??.05)*.2;u.uVig.value=g.vig??.55;u.uCA.value=g.ca??.01;u.uGrain.value=g.grain??.03;u.uSat.value=g.sat??1.1;u.uCon.value=g.con??1.1;u.uLift.value.set(...(g.lift||[0,0,0]));u.uGain.value.set(...(g.gain||[1,1,1]));u.uHaze.value.set(...(g.haze||[0,1,1,1]));u.uRes.value.set(this.w,this.h);
  u.uFade.value=opt.fade??0;u.uFadeCol.value.set(...(opt.fadeCol||[0,0,0]));u.uAlpha.value=opt.alpha??1;
  this.mFinal.blending=(opt.alpha??1)<1?THREE.NormalBlending:THREE.NoBlending;
  this.draw(this.mFinal,out||null);
 }
}

// ---- material helper: standard PBR with injected GLSL --------------------
export function mat(eng,o={}){
 const Cls=o.physical?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
 const m=new Cls(o.params||{});const un=Object.assign({},eng.U,o.uniforms||{});
 m.defines=Object.assign({},m.defines,o.defines||{});if(o.sunvis)m.defines.SUNVIS=o.sunvis;if(o.trans)m.defines.TRANSLUCENT=o.trans;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,un);
  const head=`uniform float uT;uniform vec3 uSunDir;uniform vec3 uSunCol;uniform vec2 uWind;uniform float uCaustic;uniform float uWaterY;uniform float uWet;\n`;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+head+'varying vec3 vWP;varying vec3 vOP;\n'+(o.noise===false?'':NOISE)+(o.vHead||''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;\n'+(o.vert||''))
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(o.vNormal||''))
   .replace('#include <project_vertex>',`#include <project_vertex>
    {vec4 wp_=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     wp_=instanceMatrix*wp_;
    #endif
    vWP=(modelMatrix*wp_).xyz;}
    `+(o.vPost||''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+head+'varying vec3 vWP;varying vec3 vOP;\n'+NOISE+`
    float causticF(vec3 p){if(uCaustic<=0.)return 1.;vec3 s=p+uSunDir*((uWaterY-p.y)/max(uSunDir.y,.2));vec2 q=s.xz*.55;float c=0.;vec2 w=q;for(int i=0;i<3;i++){float t=uT*(.55+.1*float(i));vec2 g=w*(1.+.6*float(i))+vec2(t*.3,-t*.22);vec2 v=voro2(g+.35*sin(w.yx*1.7+t));c+=pow(1.-min(v.y-v.x,1.),9.)*(1.2-.25*float(i));w=RM2*w;}
     float dep=max(uWaterY-p.y,0.);return 1.+uCaustic*(c-.55)*exp(-dep*.045);}
   `+(o.fHead||''))
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(o.color||''))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.rough||''))
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(o.metal||''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.normal||''))
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(o.emissive||''))
   .replace('#include <opaque_fragment>',(o.out||'')+'\n#include <opaque_fragment>');
  if(o.patch)o.patch(s);
 };
 const key=JSON.stringify([o.key,o.vHead,o.vert,o.vNormal,o.vPost,o.fHead,o.color,o.rough,o.metal,o.normal,o.emissive,o.out,o.sunvis,o.trans]);
 let h=0;for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);const hs=h+'_'+key.length;
 m.customProgramCacheKey=()=>hs;
 // matching depth material so swaying plants and skinned details cast correct shadows
 if(o.vert||o.vHead){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:m.side,alphaTest:m.alphaTest,alphaMap:null,map:m.map});
  d.onBeforeCompile=s=>{Object.assign(s.uniforms,un);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nuniform float uT;uniform vec3 uSunDir;uniform vec3 uSunCol;uniform vec2 uWind;uniform float uCaustic;uniform float uWaterY;uniform float uWet;varying vec3 vWP;varying vec3 vOP;\n`+(o.noise===false?'':NOISE)+(o.vHead||'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;\n#ifndef HAS_NORMAL_\nvec3 objectNormal=normal;\n#endif\n'+(o.vert||''))};
  d.customProgramCacheKey=()=>'d'+hs;m.userData.depth=d}
 return m;
}
export function mesh(g,m,o={}){const x=new THREE.Mesh(g,m);x.castShadow=o.cast??true;x.receiveShadow=o.receive??true;if(m.userData?.depth)x.customDepthMaterial=m.userData.depth;if(o.noCull)x.frustumCulled=false;return x}
export function imesh(g,m,n,o={}){const x=new THREE.InstancedMesh(g,m,n);x.castShadow=o.cast??true;x.receiveShadow=o.receive??true;if(m.userData?.depth)x.customDepthMaterial=m.userData.depth;x.frustumCulled=false;return x}
export function newSet(o={}){const scene=new THREE.Scene();const set=Object.assign({scene},o);if(o.sun!==false){set.sunLight=new THREE.DirectionalLight(0xffffff,1);set.sunLight.layers.enableAll();scene.add(set.sunLight,set.sunLight.target)}return set}
