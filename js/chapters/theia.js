import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {NOISE} from '../glsl.js';
import {planetSet} from '../planet.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const HIT=13.6; // chapter time of contact
const IMP=V(.50,.42,.76).normalize(); // contact point on Earth
// Debris on ballistic arcs that settle into a ring, then sweep up into the Moon.
function debris(eng,n,sizeMul,seed){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const r=rng(seed),a=new Float32Array(n*4),b=new Float32Array(n*4);for(let i=0;i<n*4;i++){a[i]=r();b[i]=r()}g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aR',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=n;
 const u={uA:{value:0},uSettle:{value:0},uMoonP:{value:V(3,0,0)},uSweep:{value:0},uCool:{value:0},uImpD:{value:IMP.clone()},uSunDir:eng.U.uSunDir,uRes:eng.U.uRes,uSz:{value:sizeMul},uOn:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.NormalBlending,vertexShader:NOISE+`attribute vec4 aS,aR;varying vec2 vQ;varying vec4 vC;uniform float uA,uSettle,uSweep,uCool,uSz,uOn;uniform vec3 uImpD,uMoonP,uSunDir;uniform vec2 uRes;
  void main(){vec3 up=uImpD;vec3 sd=normalize(cross(vec3(0,1,0),up)),v=cross(up,sd);float a=(aS.x-.5)*3.0+ (aS.x>.5?.35:-.35);float el=mix(.12,1.25,pow(aS.y,1.6));float sp=mix(.55,1.55,aS.z*aS.z);
   vec3 dir=normalize(up*sin(el)+(sd*cos(a)+v*sin(a)*.9)*cos(el));
   // early phase: decelerating ballistic flight around the planet
   float tt=uA;float rad=1.0+sp*2.1*(1.-exp(-tt*.42*sp))*(.35+el*.75);float ang=tt*.16*sp*(1.3-el*.5);vec3 ax=normalize(cross(up,dir)+1e-4);float c=cos(ang),s=sin(ang);vec3 d0=normalize(mix(up,dir,clamp(tt*.55*sp,0.,1.)*.96));d0=d0*c+cross(ax,d0)*s+ax*dot(ax,d0)*(1.-c);float fall=step(sp,.72)*smoothstep(3.5,8.,tt);vec3 p=d0*mix(rad,.97,fall);
   // late phase: orbiting ring
   float R=mix(1.75,3.7,pow(aR.x,.8));float w=uA*.42*pow(R/2.,-1.5)+aR.y*6.2832;vec3 q=vec3(cos(w)*R,(aR.z-.5)*.16*(1.-uSettle*.7),sin(w)*R);float tilt=.16;q.yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*q.yz;p=mix(p,q,smoothstep(0.,1.,clamp(uSettle*1.5-aR.w*.5,0.,1.)));
   float sw=smoothstep(0.,1.,clamp(uSweep*1.6-aS.w*.6,0.,1.))*step(2.0,R);p=mix(p,uMoonP+normalize(aR.xyz-.5)*.12,sw);float die=1.-smoothstep(.86,1.,sw);if(R<2.0)die*=1.-smoothstep(.45,.95,uSweep+aR.w*.2);
   vec4 vp=viewMatrix*vec4(p,1.);vQ=position.xy;float sz=mix(.0014,.0085,pow(aR.w,9.))*uSz*(1.+1.2*exp(-uA*.9));float px=sz*projectionMatrix[1][1]*uRes.y*.5/max(-vp.z,.01);float k=max(px,.85)/px;sz*=k;vp.xy+=position.xy*sz;gl_Position=projectionMatrix*vp;
   float heat=clamp(1.18-uCool*(.75+aS.w*.6)-(1.-exp(-uA*.35))*.42-aR.x*.25,0.,1.4);float sh=1.;{float b=dot(p,uSunDir);if(b<0.&&length(p-uSunDir*b)<1.)sh=.04;}
   vec3 hot=vec3(1.,.21,.03)*heat*heat*2.4+vec3(1.,.60,.26)*pow(max(heat-.72,0.)*2.,3.)*2.4;vec3 rock=vec3(.36,.30,.25)*sh*1.15;vC=vec4(hot+rock*(1.-clamp(heat,0.,1.)*.6),uOn*die*(1.-fall*smoothstep(6.,9.,tt))/min(k*k,6.));if(vC.a<=.002)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 vQ;varying vec4 vC;void main(){float an=atan(vQ.y,vQ.x);float r=dot(vQ,vQ)*(1.+.35*sin(an*3.+vC.r*40.)+.2*sin(an*5.+vC.g*90.));if(r>1.)discard;gl_FragColor=vec4(vC.rgb*(.45+.8*(1.-r)),vC.a*smoothstep(1.,.6,r));}`});
 const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=10;me.userData.u=u;return me}
export default {id:'theia',title:'The Collision',date:'4.5 billion years ago',period:'Hadean Eon',ma:[4510,4490],toff:60,
 sets:{a:async c=>{const s=planetSet(c.e,{sunDir:V(.45,.30,.84).normalize(),sunCol:[3.4,3.2,3],state:{molten:.40,crust:1,ocean:0,land:0,cloudAmt:0,ice:2,atmo:.35,glow:.3,veg:0,b2Molten:.10},grade:{exp:.60,bloom:.7,vig:.6}});
  s.d1=debris(c.e,64000,1,3);s.d2=debris(c.e,1400,2.0,8);s.scene.add(s.d1,s.d2);
  s.update=(t,u,cam)=>{const S=s.S,p=s.pu;const R2=.53;const k=t-HIT;S.rotY=t*.02;
   if(k<0){const d=1+R2+Math.pow(-k,1.18)*.30;const q=IMP.clone().multiplyScalar(d).add(V(-.35,.12,-.5).multiplyScalar(-k*.10));p.uB2.value.set(q.x,q.y,q.z,R2);S.b2Molten=lerp(.55,.12,smooth(0,3.5,-k));S.molten=lerp(.62,.38,smooth(0,5,-k));}
   else if(t<23.6){const pen=clamp(k/2.4);const q=IMP.clone().multiplyScalar(lerp(1+R2,.55,ease(pen)));p.uB2.value.set(q.x,q.y,q.z,pen<1?R2*(1-pen*.25):0);S.b2Molten=1;S.molten=lerp(.7,1,smooth(0,2,k))}
   else{ // the newborn Moon gathers itself from the ring
    const m=smooth(24.6,31,t);const a=.55+(t-24)*.045;const mp=V(Math.cos(a)*3.9,.32,Math.sin(a)*3.9);p.uB2.value.set(mp.x,mp.y,mp.z,.27*Math.cbrt(m)+1e-4);S.b2Molten=lerp(1.,.42,smooth(27,32,t));for(const d of[s.d1,s.d2])d.userData.u.uMoonP.value.copy(mp);S.molten=lerp(.92,.55,smooth(24,32,t))}
   p.uImp.value.set(IMP.x,IMP.y,IMP.z,k>-.4?Math.min(1,(k+.4)*1.6)*(1-smooth(5,10,k)):0);p.uImp2.value.set(Math.max(k,0)*.34,.24+Math.max(k,0)*.10,1.,0);
   for(const d of[s.d1,s.d2]){const q=d.userData.u;q.uOn.value=k>0?1:0;q.uA.value=Math.max(0,t<23.6?k:k+3);q.uSettle.value=t<23.6?smooth(6,14,k)*.6:1;q.uSweep.value=smooth(24.4,32.5,t);q.uCool.value=t<23.6?smooth(0,12,k)*.45:lerp(.42,.95,smooth(24,32,t))}
   s.grade.exp=.60*(1+2.4*Math.exp(-Math.pow((k-.35)/.30,2))+.1*smooth(0,.4,k)*(1-smooth(.4,4,k)))};return s}},
 shots:[
  {set:'a',dur:8.2,diss:1.4,cam:move([[0,[-2.5,.30,1.5],[.45,.22,.35],34],[1,[-2.15,.42,1.9],[.55,.30,.5],34]],{ease:'lin'})},
  {set:'a',dur:4.2,cam:move([[0,[-1.9,.10,4.6],[.62,.62,.95],40],[1,[-1.75,.16,4.2],[.60,.58,.9],40]],{ease:'lin'})},
  {set:'a',dur:3.6,cam:move([[0,[2.35,.75,-.15],[.60,.52,.86],36],[1,[2.65,.95,-.30],[.55,.50,.80],38]],{ease:'lin',shake:.006,freq:3})},
  {set:'a',dur:7.6,cam:move([[0,[1.0,.75,4.6],[.35,.25,.2],40],[1,[2.6,1.35,5.2],[.1,.10,0],42]],{ease:'out'})},
  {set:'a',dur:8.4,diss:1.4,fadeOut:.8,cam:move([[0,[4.6,1.1,4.1],[.9,.05,.5],38],[1,[5.2,.62,2.9],[1.5,.12,1.0],36]],{ease:'lin'})},
 ]};
