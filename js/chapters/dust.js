import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng} from '../film.js';
import {NOISE} from '../glsl.js';
import {newSet,mat,imesh} from '../engine.js';
import {planetSet} from '../planet.js';
import {rockGeo} from '../flora.js';
import {setInstances} from '../terrain.js';
import {drift,fountain} from '../fx.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// The solar nebula: a dusty, rotating disc lit from its centre. Units: 1 = 1 astronomical unit or so.
const DISC=NOISE+`varying vec2 vUv;precision highp sampler3D;uniform sampler3D tNoise3;uniform mat4 uInvVP2;uniform vec3 uCam;uniform float uT,uGain,uSunK;
float dens(vec3 p,out float r){r=length(p.xz);if(r<.18||r>9.)return 0.;float h=.018+.035*pow(r,1.22);float v=p.y/h;if(abs(v)>3.2)return 0.;
 float a=atan(p.z,p.x);float w=uT*.055*pow(r,-1.5);float ca=cos(w),sa=sin(w);vec2 q=mat2(ca,-sa,sa,ca)*p.xz;
 float gap=1.-.86*exp(-pow((r-1.02)/.055,2.))-.8*exp(-pow((r-2.35)/.13,2.))-.7*exp(-pow((r-4.3)/.24,2.));
 float ln=vnoise2(vec2(r*26.,1.))*.5+vnoise2(vec2(r*70.,7.))*.35+.3;
 float sp=a*2.+log(r)*5.5-uT*.02;float arm=.75+.45*sin(sp);
 vec3 n=vec3(q*.55,p.y*2.2);float t=texture(tNoise3,n).a*.55+texture(tNoise3,n*3.1).r*.35+texture(tNoise3,n*8.3).g*.22;
 float d=exp(-v*v*.9)*gap*ln*arm*pow(smoothstep(.34,.86,t),1.35)*3.;return d*pow(r,-.55)*smoothstep(.18,.34,r)*smoothstep(9.,5.,r);}
vec3 starsF(vec3 d){vec3 col=vec3(0);for(int k=0;k<3;k++){float sc=110.+float(k)*130.;vec3 p=d*sc;vec3 i=floor(p);vec3 h=hash33(i+float(k)*17.);vec3 q=i+.5+(h-.5)*.7;float r=length(cross(d,normalize(q)))*sc;float b=pow(h.x,30.)*(k==0?6.:2.2);col+=mix(vec3(1.,.72,.45),vec3(.6,.78,1.35),h.y)*b*exp(-r*r*90.);}
 float n=fbm3(d*2.6+3.),n2=fbm3(d*7.);col+=pow(n,3.)*vec3(.10,.045,.075)*.5+pow(max(n2*n,0.),2.)*vec3(.03,.05,.09);return col;}
void main(){vec4 A=uInvVP2*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(A.xyz/A.w-uCam);vec3 o=uCam;vec3 L=vec3(0);float T=1.;
 // march only through the slab that holds the disc
 float H=1.9;float t0=0.,t1=26.;if(abs(d.y)>1e-4){float a=(-H-o.y)/d.y,b=(H-o.y)/d.y;t0=max(min(a,b),0.);t1=min(max(a,b),26.);}
 const int N=84;float jit=ign(gl_FragCoord.xy);float t=t0;for(int i=0;i<N;i++){vec3 p=o+d*(t+.0);float r;float hh=.02+.04*pow(max(length(p.xz),.2),1.22);float st=clamp(max(abs(p.y)-hh*3.,0.)*.6/max(abs(d.y),.12)+hh*.55,.012,.6)*(i==0?jit+.05:1.);p=o+d*(t+st*.5);if(t>t1)break;float de=dens(p,r);
  if(de>.001){float od=de*st*4.6;float tr=exp(-od);float mu=dot(d,normalize(p));float ph=.35+1.6*pow(max(mu,0.),4.);float R=length(p);float shade=exp(-max(r-.3,0.)*.18)*mix(.55,1.,smoothstep(.0,2.2,abs(p.y)/(.018+.035*pow(r,1.22))));
   vec3 c=mix(vec3(1.,.44,.14),vec3(1.,.62,.36),smoothstep(.2,1.4,r));c=mix(c,vec3(.36,.38,.60),smoothstep(1.6,5.5,r));vec3 S=c*ph*shade*2.6/(R*R*.55+.10);S+=vec3(1.,.25,.05)*.9*exp(-r*3.2);
   L+=T*(1.-tr)*S;T*=tr;if(T<.01)break;}
  t+=st;}
 vec3 bg=starsF(d);vec3 sd=normalize(-o);float mu=dot(d,sd);float ds=length(o);float ang=.05/ds;float q=acos(clamp(mu,-1.,1.));vec3 sun=vec3(1.,.80,.52)*uSunK*(smoothstep(ang,ang*.86,q)*90.+3.2*exp(-q*ds*5.5)+.55*exp(-q*ds*1.4)+.05*exp(-q*3.));
 vec3 c=(bg+sun)*T+L*uGain+sun*(1.-T)*.12;gl_FragColor=vec4(min(c,vec3(400.)),1.);}`;
function discMesh(eng){const u={tNoise3:eng.U.tNoise3,uInvVP2:{value:new THREE.Matrix4()},uCam:{value:V()},uT:eng.U.uT,uGain:{value:1},uSunK:{value:1}};const m=new THREE.ShaderMaterial({vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:DISC,uniforms:u,depthTest:false,depthWrite:false});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=-1000;return{q,u}}
export function asteroidMat(e,o={}){return mat(e,{key:'ast'+(o.k||''),params:{roughness:.95},noise:false,uniforms:{uHot:{value:o.hot??0}},vHead:'varying vec3 vRn;varying float vId;',vert:`vRn=normal;vId=0.;
  #ifdef USE_INSTANCING
   vId=instanceMatrix[3].x*3.1+instanceMatrix[3].z;
  #endif`,fHead:'varying vec3 vRn;varying float vId;uniform float uHot;float aH;',color:`{vec3 p=vOP*2.2+vId;float n=fbm6(p*1.6);vec2 cr=voro(p*1.9);float c1=smoothstep(.30,.0,cr.x);vec2 cr2=voro(p*5.3);float c2=smoothstep(.34,.0,cr2.x);float fw=length(fwidth(p));aH=fbm3(p*1.6)*1.1-c1*.42-c2*.12*(1.-smoothstep(.04,.14,fw))+fbm3(p*8.)*.13*(1.-smoothstep(.03,.12,fw));vec3 c=mix(vec3(.075,.064,.056),vec3(.19,.165,.14),n);c*=.75+.5*fbm3(p*9.);diffuseColor.rgb=c;}`,
  normal:`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(aH)*r1+dFdy(aH)*r2)*BK;normal=normalize(abs(det)*normal-g);}`.replace('BK',(o.bump??.055).toFixed(3)),
  emissive:`{float k=pow(1.-abs(fbm6(vOP*3.+vId)*2.-1.),9.);totalEmissiveRadiance+=vec3(1.,.24,.04)*k*uHot*3.;}`})}
export default {id:'dust',title:'Dust',date:'4.6 billion years ago',period:'Birth of the Solar System',ma:[4567,4540],toff:200,
 sets:{
  disc:async c=>{const s=newSet({mode:'space',near:.01,far:60,sun:false,grade:{exp:.62,bloom:.9,vig:.6,sat:1.12},blur:.4});s.sunDir=V(0,1,0);const d=discMesh(c.e);s.scene.add(d.q);s.preRender=(e,C)=>{d.u.uCam.value.copy(C.position);const m=new THREE.Matrix4().multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);d.u.uInvVP2.value.copy(m.invert())};s.d=d;return s},
  belt:async c=>{const s=newSet({mode:'space',near:.02,far:60,shadowSize:1.6,grade:{exp:.62,bloom:.8,vig:.6},blur:.5});const d=discMesh(c.e);s.scene.add(d.q);d.u.uGain.value=.42;
   // looking sunward from ~1 AU; rocks are in a small local frame around the camera
   const O=V(1.35,.030,.25);s.preRender=(e,C)=>{d.u.uCam.value.copy(C.position).multiplyScalar(.0016).add(O);const m=new THREE.Matrix4().multiplyMatrices(C.projectionMatrix,new THREE.Matrix4().copy(C.matrixWorldInverse).setPosition(0,0,0));const inv=m.invert();const T=new THREE.Matrix4().makeTranslation(d.u.uCam.value.x,d.u.uCam.value.y,d.u.uCam.value.z);d.u.uInvVP2.value.copy(T.multiply(inv))};
   s.sunDir=V(-.42,.62,-.66).normalize();s.sunCol=[9,7.2,5];s.sunLight.color.setRGB(11,8.4,5.6);c.e.constEnv(s,[.42,.33,.27],[.22,.17,.15]);
   const r=rng(11),m=asteroidMat(c.e),R=[];s.ims=[1,2,3].map(k=>{const n=k===1?26:110;const im=imesh(rockGeo(k*7,k===1?5:3),m,n);im.count=n;for(let i=0;i<n;i++){const near=k===1;const a={im,i,p:V((r()-.5)*(near?16:26),(r()-.5)*(near?4.2:8),(r()-.5)*(near?16:26)),ax:V(r()-.5,r()-.5,r()-.5).normalize(),w:(r()-.5)*(near?.22:.6),s:near?lerp(.25,1.1,Math.pow(r(),2.2)):lerp(.02,.16,Math.pow(r(),2.5)),v:V((r()-.5)*.10,(r()-.5)*.03,(r()-.5)*.10),sq:V(1,.7+r()*.4,.75+r()*.35)};R.push(a)}s.scene.add(im);return im});
   s.scene.add(drift(c.e,{n:2600,box:[9,5,9],size:.0065,turb:.12,tf:.1,vel:[.05,.0,.03],col:[1,.8,.6],lit:1,op:.8,minPx:.9}));s.scene.add(drift(c.e,{n:500,box:[14,7,14],size:.09,turb:.2,tf:.06,col:[.55,.36,.25],lit:1,op:.05,seed:9}));
   const q=new THREE.Quaternion(),M=new THREE.Matrix4(),P=V(),S=V();s.update=t=>{for(const a of R){P.copy(a.p).addScaledVector(a.v,t);q.setFromAxisAngle(a.ax,a.w*t+a.i);S.copy(a.sq).multiplyScalar(a.s);a.im.setMatrixAt(a.i,M.compose(P,q,S))}s.ims.forEach(i=>i.instanceMatrix.needsUpdate=true)};return s},
  proto:async c=>{const s=planetSet(c.e,{sunDir:V(.82,.22,-.35).normalize(),sunCol:[4,3.6,3],state:{molten:.62,crust:1,ocean:0,land:0,cloudAmt:0,ice:2,atmo:.0,veg:0,sunK:1.2},grade:{exp:.62,bloom:.8,vig:.6}});
   c.e.constEnv(s,[.03,.025,.03],[.25,.08,.02]);const r=rng(5),m=asteroidMat(c.e,{k:'h',hot:.4,bump:.02});const n=70,im=imesh(rockGeo(9,3),m,n,{cast:false,receive:false});im.count=n;s.scene.add(im);const R=Array.from({length:n},()=>({d:V(r()-.5,(r()-.5)*.7,r()-.5).normalize(),t:r()*9,sp:.16+r()*.16,s:lerp(.006,.034,Math.pow(r(),3)),ax:V(r()-.5,r()-.5,r()-.5).normalize(),w:r()*2,off:V(r()-.5,r()-.5,r()-.5).multiplyScalar(.8)}));
   s.scene.add(drift(c.e,{n:900,box:[5,3,5],size:.0022,turb:.02,col:[1,.75,.5],lit:1,op:.8,minPx:.8}));
   s.rk={R,im,q:new THREE.Quaternion(),M:new THREE.Matrix4(),P:V(),S:V()};s.update=t=>{const k=s.rk;k.R.forEach((a,i)=>{const life=9,u=((t+a.t)%life)/life;const d=1+(1-u)*a.sp*14;k.P.copy(a.d).multiplyScalar(d).addScaledVector(a.off,(1-u));k.q.setFromAxisAngle(a.ax,a.w*t);k.S.setScalar(d<1.004?1e-5:a.s);k.im.setMatrixAt(i,k.M.compose(k.P,k.q,k.S))});k.im.instanceMatrix.needsUpdate=true;s.S.rotY=t*.012};return s},
 },
 shots:[
  {set:'disc',dur:17,fadeIn:4.5,cam:move([[0,[-1.6,4.4,6.6],[0,-.35,0],36],[.5,[.6,1.7,4.6],[0,-.12,0],38],[1,[1.62,.20,2.2],[-.35,.02,-.2],44]],{ease:'io'})},
  {set:'belt',dur:10,diss:1.8,cam:move([[0,[3.2,.35,2.2],[-4,.35,.3],36,6],[1,[1.2,.15,1.6],[-4.6,.10,.0],36,5]],{aper:.006,ease:'lin'})},
  {set:'proto',dur:11,diss:1.5,cam:move([[0,[-.9,.35,3.4],[.15,0,0],36],[1,[-.35,.62,1.62],[.32,.42,0],40]],{ease:'io'})},
 ]};
