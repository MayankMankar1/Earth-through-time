import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {Atmosphere,newSet,mat,imesh,mesh} from '../engine.js';
import {seaSet,seabed} from '../sea.js';
import {terrain,setInstances} from '../terrain.js';
import {water} from '../water.js';
import {V,fb,vn,sun,scatter,at} from '../kit.js';
import {drift,fountain} from '../fx.js';
import {spawn} from '../species.js';
import {shoal} from './cambrian.js';
import {flora,plant,rocks} from '../flora.js';
import {GAIT} from '../gait.js';
const sn=Math.sin,cs=Math.cos;
// river margin: water to the left, a mud bank rising toward +x
const BANK={h:(x,z)=>{const c=x+.75-1.2*sn(z*.12)-.9*fb(z*.12+4,2,3);return -.34+smooth(-3.6,5.2,c)*.92+smooth(4,40,c)*3.5-smooth(-2,-16,c)*1.9+(fb(x*.5,z*.5,4)-.5)*.16+(fb(x*2.6,z*2.6,3)-.5)*.045},size:400,ox:0,oz:0,normal(x,z,e=.15){return V(-(this.h(x+e,z)-this.h(x-e,z)),2*e,-(this.h(x,z+e)-this.h(x,z-e))).normalize()}};
export const crawl=(r,ph,o={})=>{const w=ph*6.2832,A=o.amp??1;r.pos('body',0,.012+.010*sn(w*2)*A+(o.lift||0),0);r.rot('body',.06*sn(w)*A,.10*sn(w)*A,(o.pitch||0));r.rot('neck',0,-.10*sn(w)*A+(o.yaw||0)*.5,(o.neck||0));r.rot('head',0,-.10*sn(w)*A+(o.yaw||0)*.5,(o.head||0));r.rot('jaw',0,0,-(o.jaw||0));r.rot('b1',0,-.17*sn(w-.5)*A,0);r.rot('b2',0,-.24*sn(w-1.2)*A,0);r.rot('b3',0,-.32*sn(w-1.9)*A,0);
  for(const[q,g,p]of[['L',1,0],['R',-1,Math.PI]]){const s=sn(w+p),up=Math.max(0,cs(w+p));r.rot('arm_'+q,g*(-.10+.34*up)*A,g*(.52*s)*A,0);r.rot('fore_'+q,g*(.12-.16*up)*A,g*.22*s*A,0);r.rot('ray_'+q,g*(.05+.25*up)*A,g*.18*s*A,0);const s2=sn(w+p+2.4),u2=Math.max(0,cs(w+p+2.4));r.rot('pel_'+q,g*.25*u2*A,g*.42*s2*A,0);r.rot('pray_'+q,g*.2*u2*A,g*.2*s2*A,0)}};
export default {id:'devonian',title:'The Age of Fishes',date:'375 million years ago',period:'Devonian Period',ma:[385,370],toff:30,
 sets:{
  open:async c=>{const s=seaSet(c.e,{waterY:24,sun:V(-.28,.86,-.42),abs:[.075,.021,.013],col:[.024,.165,.245],deep:[.0015,.020,.040],key:[5.4,6.4,6.2],sunCol:[4.6,5.8,5.8],surfCol:[1.6,3.2,3.5],envTop:[.34,.62,.72],envBot:[.10,.17,.19],rays:1.0,volMax:90,shadowSize:9,caustic:.65,grade:{exp:.74,bloom:.65,vig:.66,con:1.15}});
   const F=seabed(1.6,.4);const L=await c.layers([{t:'sand',scale:3,tint:[.8,.76,.66]},{t:'scree',scale:4,tint:[.6,.58,.5]}]);const T=terrain(c.e,{...F,h:(x,z)=>F.h(x,z)-2.5},{layers:L,near:30,far:119,cx:0,cz:0,n:200,nNear:300,nFar:500,key:'dev',weights:'w.y=smoothstep(.45,.6,nz2);w.x=1.-w.y;'});s.scene.add(T);
   s.d=await spawn(c.e,'dunk');s.scene.add(s.d.obj);s.d2=await spawn(c.e,'dunk',{mat:s.d.mesh.material});s.scene.add(s.d2.obj);
   const N=620;s.sh=await shoal(c.e,N,{back:[.045,.075,.085],belly:[.68,.74,.74]});s.scene.add(s.sh);const r=rng(8);s.f=Array.from({length:N},()=>{const a=r()*6.283,b=Math.acos(2*r()-1),q=Math.cbrt(r());return{o:V(cs(a)*Math.sin(b)*q*4.2,Math.cos(b)*q*1.9,sn(a)*Math.sin(b)*q*2.6),k:r()*9,s:.42+r()*.24}});
   s.scene.add(drift(c.e,{n:3400,box:[18,10,18],size:.010,vel:[.06,-.03,.03],turb:.3,tf:.25,col:[.55,.80,.85],op:.75,minPx:.85}));s.bub=fountain(c.e,{n:160,pos:[0,0,0],speed:1.2,cone:1.2,g:-1.6,drag:.8,life:2.6,size:.022,c0:[1.2,1.6,1.7],c1:[1.2,1.6,1.7],op:.7,t0:1e9,streak:0,turb:.2});s.scene.add(s.bub);
   const cA=new THREE.CatmullRomCurve3([V(-15,4.2,-15),V(-7,3.5,-7.5),V(-1.6,2.95,-1.6),V(1.5,2.9,.55),V(4.8,3.3,1.6),V(11,4.8,-1),V(20,6,-6)]);
   const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=V(),S=V(),D=V(),fw=V(1,0,0),dp=V();
   const pose=(o,cv,k,t,f,jaw,sc)=>{const p=cv.getPoint(clamp(k)),d=cv.getTangent(clamp(k)),d2=cv.getTangent(clamp(k+.05));const turn=d.x*d2.z-d.z*d2.x;o.obj.position.copy(p);o.obj.rotation.set(-turn*.9,Math.atan2(-d.z,d.x),Math.asin(clamp(d.y,-1,1)),'YZX');o.obj.scale.setScalar(sc);GAIT.swim(o,t*f,.17,['body','b1','b2','b3','tail'],{g:[.12,.45,.85,1.35,1.9],lag:.7});o.rot('head',0,.02,jaw*.34);o.rot('jaw',0,0,-jaw*.62);for(const q of['L','R']){const g=q==='L'?1:-1;o.rot('pec_'+q,g*(.10*sn(t*1.4)+turn*g*2),0,.12*sn(t*1.1+g))}return p};
   s.update=(t,u_,cam)=>{const KT=[1.5,9.2,13.4,15.8,22],KV=[0,.27,.455,.64,1];let k=0;for(let i=0;i<4;i++)if(t>=KT[i]){const a=clamp((t-KT[i])/(KT[i+1]-KT[i]));k=lerp(KV[i],KV[i+1],a)}const bite=smooth(13.0,13.75,t)*(1-smooth(13.85,14.05,t));const p=pose(s.d,cA,k,t,.62+.5*smooth(10,13,t),Math.max(bite,.10+.05*sn(t*1.2)),1);dp.copy(p);
    const cB=s.cB||=new THREE.CatmullRomCurve3([V(-22,7,-24),V(-4,6.5,-19),V(14,7.5,-22),V(28,9,-28)]);pose(s.d2,cB,clamp(t/26),t+3,.5,.08,.95);
    const cx=lerp(.6,2.6,smooth(0,14,t)),cy=3.0,cz=lerp(.2,-.1,t/20);s.f.forEach((f,i)=>{const w=t*.32+f.k*.12;const c1=cs(w),s1=sn(w);P.set(cx+f.o.x*c1+f.o.z*1.2*s1,cy+f.o.y+.15*sn(t*.8+f.k),cz-f.o.x*.75*s1+f.o.z*c1);D.set(-f.o.x*s1+f.o.z*1.2*c1,.10*cs(t*.8+f.k),-f.o.x*.75*c1-f.o.z*s1);if(D.lengthSq()<.01)D.set(1,0,0);D.normalize();
      // the shoal opens around the predator
      S.copy(P).sub(dp);const d=S.length();const push=2.3/(1+Math.pow(d/2.1,3));if(d>1e-3){S.multiplyScalar(1/d);S.y*=.8;P.addScaledVector(S,push);D.addScaledVector(S,push*.7).normalize()}if(cam){S.copy(P).sub(cam.pos);const e=S.length();if(e<3.2)P.addScaledVector(S.multiplyScalar(1/Math.max(e,.01)),(3.2-e)*.9)}Q.setFromUnitVectors(fw,D);S.setScalar(f.s);s.sh.setMatrixAt(i,M.compose(P,Q,S))});s.sh.instanceMatrix.needsUpdate=true;
    const u=s.bub.userData.u;u.uT0.value=(13.85+30);u.uO.value.copy(cA.getPoint(.475)).add(V(1.6,0,.1))};return s},
  shore:async c=>{const s=newSet({near:.03,far:9000,fog:{density:.0017,falloff:.03,base:0},grade:{exp:.21,bloom:.6,vig:.6,sat:1.05,con:1.14},shadowSize:5.5});const sd=sun(-.12,.34);s.sky={sun:sd,atmo:new Atmosphere({mie:14e-6}),cloud:[.5,.8,1400,900],cirrus:.5,ground:[.14,.12,.08],envMul:1.1};await flora(c.e);const wy=-.02;
   const L=await c.layers([{t:'dirt',scale:1.5,tint:[.50,.43,.34],rough:.62,bump:.9},{t:'dirt',scale:1.8,tint:[.62,.55,.45],rough:.9},{t:'moss',scale:2.4,tint:[.60,.66,.42],rough:.95}]);
   s.scene.add(terrain(c.e,BANK,{layers:L,near:9,far:199,cx:.6,cz:0,n:340,nNear:400,nFar:600,key:'bank',weights:`w.z=smoothstep(.42,.85,hgt+nz2*.4-.1);w.y=smoothstep(.46,.62,nz2)*(1.-w.z)*.8;w.x=max(0.,1.-w.y-w.z);`,post:`float wt=smoothstep(.34,.02,hgt);alb*=mix(1.,.45,wt);gRough=mix(gRough,.13+.12*fbm2(vWP.xz*6.),wt);
     // the furrow left behind by a belly and two pairs of fins
     float tx=vWP.x-(1.75);float tz=vWP.z-TRACKZ(vWP.x);float on=smoothstep(TRX.x-.35,TRX.x-.5,vWP.x)*smoothstep(-1.4,-.9,vWP.x);float gr=smoothstep(.11,.03,abs(tz));float q=fract(vWP.x*2.9+(tz>0.?.5:0.));float ft=smoothstep(.09,.03,length(vec2((q-.5)*.30,abs(tz)-.36)));float tk=max(gr*.8,ft)*on;alb*=1.-.45*tk;gRough=mix(gRough,.16,tk);`,
     fHead:'uniform vec2 TRX;float TRACKZ(float x){return .25*sin(x*.55)+.18;}',uniforms:{TRX:{value:s.trx=new THREE.Vector2(-9,0)}}}));
   s.w=water(c.e,{field:BANK,y:wy,cx:-2,cz:0,near:18,far:2500,n:300,amp:.012,len:2.2,foam:.10,abs:[1.9,1.5,2.2],scat:[.040,.040,.018],dir:1.2,smooth:.022,chop:.5});s.scene.add(s.w);
   const pl=(n,cnt,o)=>{const ms=scatter(BANK,{rand:rng(o.seed),n:cnt,cx:o.cx??8,cz:o.cz??-6,w:o.w??30,d:o.d??46,s:o.s,sp:1.3,lean:.2,sink:-.02,accept:(x,y,z)=>y>(o.y0??.16)&&y<(o.y1??9)&&!(Math.abs(z-.2)<1.5&&x<5&&x>-3)&&!(z>0&&x>-1&&x<4.5&&z<6)});(o.add||[]).forEach(a=>ms.push(at(BANK,a[0],a[1],a[2],a[0]*3)));s.scene.add(plant(c.e,n,ms,o.m||{}))};
   pl('horsetail',420,{seed:3,s:[.4,1.15],y0:.05,y1:.9,m:{tint:[.85,.95,.8]},add:[[3.4,-2.0,1],[3.1,-1.7,.8],[2.7,-2.3,.9]]});pl('fernSmall',420,{seed:5,s:[.35,.95],y0:.38,add:[[4.2,-1.6,.8],[4.6,-.9,.9]]});pl('fern',110,{seed:7,s:[.7,1.5],y0:.55});pl('treefern',46,{seed:9,s:[.8,1.5],y0:.7,cx:20,w:42,d:90,cz:-14});pl('dead',10,{seed:12,s:[.35,.6],y0:.9,cx:24,w:36,d:70,cz:-20,m:{bark:[.16,.12,.09]}});
   {const ms=scatter({...BANK,h:(x,z)=>BANK.h(x,z)},{rand:rng(33),n:150,cx:-120,cz:-60,w:60,d:260,s:[1.2,2.2]});ms.forEach(m=>m.elements[13]=.2);s.scene.add(plant(c.e,'treefern',ms,{seed:2}))}
   const cl=await c.layer('cliff');s.scene.add(rocks(c.e,cl,scatter(BANK,{rand:rng(41),n:60,cx:2,cz:-4,w:26,d:34,s:[.04,.34],sp:2.2,sink:-.3,accept:(x,y,z)=>Math.abs(z-.3)>.9}),{tint:[.5,.46,.38],scale:1.4,moss:.6}));
   s.k=await spawn(c.e,'tik');s.scene.add(s.k.obj);s.vol={density:.0035,g:.72,falloff:.30,max:70,base:0,gain:1.1};
   s.scene.add(drift(c.e,{n:260,box:[7,3,7],size:.006,vel:[.05,.02,.02],turb:.25,tf:.6,col:[1,.9,.65],lit:1,op:.8,minPx:.9}));
   s.sp=fountain(c.e,{n:420,pos:[0,0,0],speed:1.5,cone:1.1,g:9.8,life:.75,size:.010,c0:[.9,.95,.95],c1:[.8,.85,.85],op:.55,t0:1e9,rad:.12,streak:.02,add:false,minPx:.8});s.scene.add(s.sp);
   const X=t=>{const k=t-23;return -2.25+.115*Math.min(k,12)+.150*Math.max(0,Math.min(k-12,11))-.0*k};s.update=(t)=>{const x=X(t),z=.25*sn(x*.55)+.0+.18,h=-Math.atan(.1375*cs(x*.55));const y=BANK.h(x,z),yf=BANK.h(x+.55,z),yb=BANK.h(x-.7,z);const fl=smooth(.05,-.25,y);const ph=(x+2.25)/.50;s.trx.x=x;const pit=Math.atan((yf-yb)/1.25);
     s.k.obj.position.set(x,Math.max(y,wy-.22)+.004,z);s.k.obj.rotation.set(0,h,pit,'YZX');const push=smooth(33.8,36.2,t);crawl(s.k,ph,{amp:1,lift:.015+.03*push,pitch:.03*push,neck:.05+.10*push,head:.06+.10*push+.03*sn(t*.9),yaw:.16*sn(t*.55)*smooth(35,38,t),jaw:.05+.03*sn(t*1.3)});const u=s.sp.userData.u;const tt=28.2;u.uT0.value=t>31.5?33.9+30:tt+30;u.uO.value.set(X(t>31.5?33.9:tt)+.3,wy,.42)};return s}},
 shots:[
  {set:'open',dur:9.2,fadeIn:1.0,cam:move([[0,[6.4,2.2,7.4],[.6,3.1,-.5],42,9],[1,[5.0,2.3,6.6],[-.4,3.1,-1.2],42,7]],{ease:'lin',shake:.06,freq:.25,aper:.006})},
  {set:'open',dur:6.6,cam:move([[0,[4.3,2.70,3.3],[-2.0,3.15,-2.2],40,6],[.62,[4.25,2.75,3.4],[2.1,3.05,.8],42,3.0],[1,[4.3,2.8,3.6],[4.8,3.2,1.2],46,2.6]],{ease:'lin',shake:.05,freq:.4,aper:.010})},
  {set:'open',dur:7.2,cam:move([[0,[1.4,1.6,6.8],[4.8,3.2,1.2],40,6],[1,[1.0,1.8,7.6],[12.5,5.0,-1.6],40,12]],{ease:'lin',shake:.07,freq:.3,aper:.005})},
  {set:'shore',dur:8.2,diss:1.5,cam:move([[0,[.9,.42,3.3],[-1.9,.0,.25],34,3.8],[1,[.75,.36,2.9],[-1.0,.05,.25],34,3.1]],{ease:'lin',shake:.012,freq:.3,aper:.020})},
  {set:'shore',dur:6.6,cam:move([[0,[1.25,.50,.95],[-.35,.22,.18],36,1.7],[1,[1.75,.62,1.05],[.65,.42,.22],36,1.35]],{ease:'lin',shake:.010,freq:.4,aper:.030})},
  {set:'shore',dur:8.2,fadeOut:.8,cam:move([[0,[2.9,1.05,3.0],[.85,.42,.1],36,3.6],[1,[4.3,1.75,4.6],[.9,.6,-1.2],40,5.6]],{ease:'io',shake:.012,freq:.3,aper:.010})},
 ]};
