import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {Atmosphere,newSet,imesh,mesh} from '../engine.js';
import {planetSet,paleoPos} from '../planet.js';
import {rockGeo,flora} from '../flora.js';
import {asteroidMat} from './dust.js';
import {Field,terrain,setInstances} from '../terrain.js';
import {water} from '../water.js';
import {V,fb,vn,sun,scatter,at,place} from '../kit.js';
import {drift,fountain,plume} from '../fx.js';
import {spawn} from '../species.js';
import {GAIT} from '../gait.js';
import {forest,HC} from './cretaceous.js';
import {plant} from '../flora.js';
const sn=Math.sin,cs=Math.cos;
const HIT=13.0;const FZ={h:()=>0};
// Chicxulub at 66 Ma, in planet space after rotating the globe so the site faces the camera
const ROT=.10;
function site(){const p=paleoPos(21.3,-89.5,66,0);return p.applyAxisAngle(V(0,1,0),-ROT)} // inverse of the shader's rotation
export default {id:'impact',title:'The Impact',date:'66 million years ago',period:'Cretaceous–Paleogene Boundary',ma:[66.0,66.0],toff:35,
 sets:{
  orbit:async c=>{const s=planetSet(c.e,{near:.0005,far:60,sunDir:V(.88,.42,.42).normalize(),sunCol:[3.6,3.4,3.1],state:{ma:66,cloudAmt:.36,rotY:-ROT,seaGrow:1},grade:{exp:.48,bloom:.8,vig:.62,con:1.15}});const P=site();s.P=P;
   c.e.constEnv(s,[.05,.06,.08],[.02,.03,.05]);const g=rockGeo(23,5);const m=asteroidMat(c.e,{k:'imp',hot:0,bump:.0011});const a=mesh(g,m,{cast:false,receive:false,noCull:true});a.scale.setScalar(.0009);s.scene.add(a);s.a=a;
   // the entry direction: oblique, from the north-east
   const up=P.clone(),e=V(0,1,0).cross(up).normalize(),n=up.clone().cross(e);const D=up.clone().multiplyScalar(.62).addScaledVector(e,.52).addScaledVector(n,.42).normalize();s.D=D;s.up=up;
   const ej=[];for(const[k,cnt,sp,sz]of[[3,12000,.125,.0011],[4,2600,.26,.0015]]){const f=fountain(c.e,{n:cnt,pos:P.toArray(),dir:up.toArray(),speed:sp,cone:1.35,g:0,cg:.0085,drag:.05,life:13,size:sz,c0:[12,4.2,.9],c1:[1.4,.20,.03],t0:HIT+35,streak:.05,rad:.004,seed:k,minPx:.9});ej.push(f);s.scene.add(f)}s.ej=ej;
   s.update=(t)=>{const S=s.S,p=s.pu;const k=t-HIT;a.visible=k<0;if(k<0){const d=t<8?lerp(1.9,.62,t/8):lerp(.62,0,Math.pow((t-8)/(HIT-8),1.0));a.position.copy(P).addScaledVector(D,d);a.rotation.set(t*.10,t*.16,t*.05);a.scale.setScalar(t<8?.0009:.0013)}
    p.uImp.value.set(P.x,P.y,P.z,k>0?Math.min(1,k*9)*(1-.55*smooth(3,11,k)):0);p.uImp2.value.set(Math.max(k,0)*.062,.012+.052*Math.pow(Math.max(k,0),.45),.85*(1-smooth(4,11,k)),k>0?.05+k*.115:0);S.dark=.30*smooth(6,12,k);S.cloudHaze=0;s.grade.exp=.48*(1+5.5*Math.exp(-Math.pow((k-.10)/.17,2))+.9*smooth(0,.25,k)*(1-smooth(.25,2.6,k)));s.S.rotY=-ROT};return s},
  horizon:async c=>{const s=newSet({near:.15,far:60000,fog:{density:.00016,falloff:.0022,base:0,tint:[1.1,.72,.52]},grade:{exp:.34,bloom:1.0,vig:.62,sat:1.05,con:1.18},shadowSize:46});const sd=sun(-1.5,.10);s.sky={sun:sd,atmo:new Atmosphere({ray:[6.5e-6,13e-6,27e-6],mie:14e-6,mieAbs:[0,.2,.5]}),cloud:[.46,.9,3000,1500],cloudScale:6000,cirrus:.5,ground:[.10,.06,.04],envMul:.9};await flora(c.e);
   const f={size:4000,ox:0,oz:0,h:(x,z)=>3.4+(fb(x*.012,z*.012,4)-.5)*7+(fb(x*.2,z*.2,3)-.5)*.6-smooth(-60,-190,z)*9,normal(x,z,e=1){return V(-(this.h(x+e,z)-this.h(x-e,z)),2*e,-(this.h(x,z+e)-this.h(x,z-e))).normalize()}};s.f=f;FZ.h=(x,z)=>z<-20?0:f.h(x,z);
   const L=await c.layers([{t:'moss',scale:3.4,tint:[.55,.62,.38]},{t:'dirt',scale:3,tint:[.6,.48,.36]}]);s.scene.add(terrain(c.e,f,{layers:L,near:80,far:1990,cx:0,cz:20,n:280,key:'hz',weights:'w.y=smoothstep(.48,.62,nz2+nz*.3-.1);w.x=1.-w.y;'}));s.scene.add(water(c.e,{field:f,y:-1.2,cx:0,cz:-100,near:160,far:16000,n:300,amp:.12,len:14,foam:.2,abs:[.4,.2,.2],scat:[.01,.03,.03],smooth:.04}));
   const tr=(n,cnt,o)=>{const ms=scatter(f,{rand:rng(o.seed),n:cnt,cx:0,cz:o.cz,w:o.w,d:o.d,s:o.s,accept:(x,y,z)=>y>.2&&!(o.no&&o.no(x,z))});(o.add||[]).forEach(a=>ms.push(at(f,a[0],a[1],a[2],a[0])));s.scene.add(plant(c.e,n,ms,{sway:1}))};const mid=(x,z)=>Math.abs(x)<30;
   tr('conifer',130,{seed:3,cz:-40,w:300,d:90,s:[.6,1.2],no:mid});tr('broad',60,{seed:4,cz:-20,w:240,d:80,s:[.6,1.2],no:mid,add:[[-31,6,1.1],[36,2,1.0]]});tr('fern',520,{seed:6,cz:16,w:110,d:60,s:[.8,1.8],no:(x,z)=>Math.abs(x)<7&&z<14});tr('shrub',160,{seed:7,cz:4,w:120,d:50,s:[.8,1.8],no:(x,z)=>Math.abs(x)<10});
   // the plume: a curtain of vaporised rock standing on the horizon
   const PX=-900,PZ=-20500;s.pl=plume(c.e,{pos:[PX,-300,PZ],size:[26000,22000,14000],alb:[.36,.22,.15],amb:[.10,.035,.014],glow:[.0065,.00125,.00016],dn:.00125,steps:60,lstep:800,k:[0,0,0,0],density:`float g=uK.x;float h=p.y/uB.y;float top=.06+.90*g;if(h>top+.05)return 0.;float hh=h/top;float r=length(p.xz)/uB.y;float stem=.040+.14*g+.05*g*exp(-hh*7.);float cap=smoothstep(.45,.95,hh)*.34*g*sqrt(max(1.-pow(max(hh-.78,0.)/.24,2.),0.));float R=stem+cap;vec3 n=vec3(p.x,p.y-uT*420.*(1.-hh*.5),p.z)/uB.y;float a=texture(tN,n*1.7).r,b=texture(tN,n*4.6).g,c=texture(tN,n*12.).b;float q=r/R;float d=smoothstep(1.2,.72,q+(a-.5)*1.15+(b-.5)*.55)-(1.-c)*.16;d*=smoothstep(top+.03,top-.04,h);float hot=exp(-hh*2.2)*(.55+1.3*a)*(1.25-g*.75);emi=uGlowC*max(d,0.)*(hot+.55*pow(max(b-.45,0.)*2.,3.))*vec3(1.,1.-.35*hh,1.);return max(d,0.);`});s.scene.add(s.pl);
   s.r=await spawn(c.e,'trex');s.scene.add(s.r.obj);
   s.ej=fountain(c.e,{n:1500,pos:[PX,1500,PZ],speed:900,cone:1.0,g:20,life:46,size:17,c0:[11,3.6,.8],c1:[3,.5,.06],streak:.40,t0:1e9,rad:900,minPx:1.1});s.scene.add(s.ej);
   s.scene.add(drift(c.e,{n:1100,box:[90,40,90],size:.05,vel:[3,-7,2],turb:.8,tf:.8,col:[13,4,.8],add:true,streak:.05,minPx:1.1}));s.wind=drift(c.e,{n:3600,box:[60,18,60],size:.030,vel:[-6,.8,34],turb:1.6,tf:2.2,streak:.022,col:[.30,.21,.15],op:0,seed:6,minPx:.9});s.scene.add(s.wind);
   s.update=(t)=>{const k=t-23.4;const g=clamp(.05+k*.070);s.pl.userData.u.uK.value.x=g;s.ej.userData.u.uT0.value=22.6+35;const fl=Math.exp(-Math.max(k-.0,0)*.55);const wv=smooth(30.4,31.4,t);s.grade.exp=lerp(.34,.40,fl)*(1+.5*fl);const G=place(s.r,s.f,-3.0,1,.95,1);GAIT.trex(s.r,.18+.02*t,{stride:2.2,ground:G,amp:.28,yaw:.55-.1*wv,neck:.16-.30*wv+.02*sn(t*1.6),head:.10-.12*wv,jaw:.16+.10*sn(t*2)+.42*smooth(26.4,27.2,t)*(1-smooth(29,30,t)),tail:.5*sn(t*1.1)});s.wind.userData.u.uOp.value=.9*wv;c.e.U.uWind.value.set(1,.3);s.fog.density=lerp(.00016,.0065,smooth(30.8,32.4,t))};return s},
  winter:async c=>{const s=newSet({near:.08,far:5000,fog:{density:.018,falloff:.012,base:0,over:1,color:[.052,.054,.060]},grade:{exp:3.1,bloom:.6,vig:.75,sat:.42,con:1.16,gain:[.97,1,1.05]},shadowSize:30});const sd=sun(-1.2,.35);s.sky={sun:sd,atmo:new Atmosphere({mie:40e-6,mieAbs:[.6,.6,.6],sunE:[2.0,2.0,2.1]}),cloud:[1,1.2,700,900],cloudScale:2400,disc:0,cirrus:0,envMul:1.0,keyMul:.5,ground:[.05,.05,.05]};await flora(c.e);
   const pl=await forest(s,c,{post:`float ash=smoothstep(.18,.52,gN.y*.6+nz2*.5-.25);vec3 a=vec3(.30,.295,.29)*(.75+.4*nz2);alb=mix(alb*.35,a,ash);gRough=.98;`});
   pl('dead',230,{seed:3,s:[.6,1.35],o:5.5,lean:.22,no:(x,z)=>z>3&&z<26&&x>-6&&x<24,m:{burn:1},add:[[2,-9,1.1],[13,-8,1.2],[22,-7,1.0],[-4,8.5,.9]]});pl('dead',110,{seed:5,s:[.35,.8],o:4.5,lean:.6,no:(x,z)=>z>0&&z<26&&x>-6&&x<24,m:{burn:1,seed:4}});pl('log',46,{seed:12,s:[.5,1.1],o:3.4,lean:.16,no:(x,z)=>z>4&&z<20&&x>-2&&x<20,m:{burn:1}});
   s.r=await spawn(c.e,'trex');s.r.obj.position.set(6.5,HC.h(6.5,-1)-.50,-1.4);s.r.obj.rotation.set(-1.32,.35,0,'YXZ');s.scene.add(s.r.obj);const r=s.r;r.mesh.material.color?.set?.(0x888888);r.rot('neck1',0,.1,-.22);r.rot('neck2',0,.15,-.25);r.rot('head',.1,.1,-.2);r.rot('jaw',0,0,-.22);r.rot('tail2',0,.15,-.05);r.rot('tail3',0,.2,-.05);r.rot('thigh_L',0,0,.5);r.rot('shank_L',0,0,-.7);r.rot('meta_L',0,0,.4);r.rot('thigh_R',0,0,-.1);r.rot('shank_R',0,0,-.5);r.rot('meta_R',0,0,.5);
   s.scene.add(drift(c.e,{n:7000,box:[24,13,24],size:.016,vel:[.25,-.62,.12],turb:.35,tf:.6,col:[.115,.115,.118],op:.95,minPx:1}));s.scene.add(drift(c.e,{n:300,box:[10,6,10],size:.05,vel:[.22,-.5,.1],turb:.35,tf:.6,col:[.09,.09,.093],op:.5,seed:3}));return s}},
 shots:[
  {set:'orbit',dur:8,cam:(u,t)=>{const f=window.__film.live.get('impact/orbit')?.set;if(!f)return{pos:V(0,0,4),look:V(0,0,0),fov:35};const d=lerp(1.9,.62,t/8);const a=f.P.clone().addScaledVector(f.D,d);const side=V(0,1,0).cross(f.D).normalize();const pos=a.clone().addScaledVector(f.D,lerp(.0035,.0046,u)).addScaledVector(side,lerp(-.0016,-.0011,u)).add(V(0,lerp(.0007,.0013,u),0));const look=a.clone().addScaledVector(f.D,-.5).addScaledVector(side,lerp(.06,.10,u));return{pos,look,fov:42,near:.0006,far:40,blur:0}}},
  {set:'orbit',dur:8.2,cam:(u,t)=>{const f=window.__film.live.get('impact/orbit')?.set;if(!f)return{pos:V(0,0,4),look:V(0,0,0),fov:35};const e=V(0,1,0).cross(f.up).normalize(),n=f.up.clone().cross(e);const w=ease(clamp((t-12.6)/3.6));const pos=f.P.clone().addScaledVector(f.up,lerp(.46,.78,w)).addScaledVector(e,lerp(-.62,-.70,w)).addScaledVector(n,lerp(-.42,-.62,w));const look=f.P.clone().addScaledVector(f.up,lerp(.10,-.05,w)).addScaledVector(e,lerp(.10,.0,w));return{pos,look,fov:lerp(36,40,w),near:.01,far:40}}},
  {set:'orbit',dur:7.0,fadeOut:.5,cam:(u,t)=>{const f=window.__film.live.get('impact/orbit')?.set;if(!f)return{pos:V(0,0,4),look:V(0,0,0),fov:35};const e=V(0,1,0).cross(f.up).normalize(),n=f.up.clone().cross(e);const pos=f.P.clone().multiplyScalar(lerp(1.75,2.25,u)).addScaledVector(e,lerp(-.75,-.9,u)).addScaledVector(n,lerp(.55,.75,u));return{pos,look:f.P.clone().multiplyScalar(.42),fov:40,near:.02,far:40}}},
  {set:'horizon',dur:9.0,fadeIn:.4,fadeOut:.35,fadeOutCol:[.75,.55,.38],cam:move([[0,[-10.5,2.4,17.5],[1.0,5.2,-30],48,18],[1,[-9.4,2.1,15.6],[1.0,6.6,-30],48,18]],{field:FZ,rel:true,ease:'lin',shake:.05,freq:1.2,aper:.002})},
  {set:'winter',dur:11.8,fadeIn:2.2,fadeOut:2.4,cam:move([[0,[14.5,1.15,9.5],[6.2,1.0,-2.4],40,13],[1,[11.6,1.5,6.8],[7.0,.75,-1.8],40,9]],{field:HC,rel:true,ease:'lin',shake:.02,freq:.3,aper:.012})},
 ]};
