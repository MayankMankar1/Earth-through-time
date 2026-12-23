import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {Atmosphere,newSet} from '../engine.js';
import {Field,terrain} from '../terrain.js';
import {water} from '../water.js';
import {V,fb,vn,sun,scatter,at,place} from '../kit.js';
import {drift,fountain} from '../fx.js';
import {flora,plant,rocks} from '../flora.js';
import {spawn} from '../species.js';
import {GAIT} from '../gait.js';
const sn=Math.sin,cs=Math.cos;const FN={h:()=>0};
export const HC={h:(x,z)=>{const p=Math.abs(z-3*sn(x*.05));return (fb(x*.03,z*.03,4)-.5)*3.2+(fb(x*.4,z*.4,4)-.5)*.34+smooth(4,26,p)*1.5-smooth(5,1,p)*.25},size:800,ox:0,oz:0,normal(x,z,e=.5){return V(-(this.h(x+e,z)-this.h(x-e,z)),2*e,-(this.h(x,z+e)-this.h(x,z-e))).normalize()}};
const trail=(x,z)=>Math.abs(z-3*sn(x*.05));
export async function forest(s,c,o={}){const L=await c.layers([{t:'dirt',scale:2.4,tint:[.50,.41,.30],rough:.92,bump:1.1},{t:'moss',scale:2.8,tint:[.48,.55,.28],rough:.95},{t:'gravel',scale:2.6,tint:[.40,.33,.24],rough:.95}]);
 s.scene.add(terrain(c.e,HC,{layers:L,near:42,far:390,cx:o.cx??6,cz:0,n:300,nNear:400,nFar:700,key:'hc',weights:`w.y=smoothstep(.44,.62,nz2+nz*.4-.2);w.z=smoothstep(.55,.68,fbm2(vWP.xz*.4))*(1.-w.y);w.x=max(0.,1.-w.y-w.z);`,post:o.post||''}));
 const pl=(n,cnt,q)=>{const ms=scatter(HC,{rand:rng(q.seed),n:cnt,cx:q.cx??8,cz:q.cz??-20,w:q.w??150,d:q.d??130,s:q.s,sp:1.2,lean:q.lean??.06,align:q.al??0,accept:(x,y,z)=>trail(x,z)>(q.o??5)&&!(q.no&&q.no(x,z))});(q.add||[]).forEach(a=>ms.push(at(HC,a[0],a[1],a[2],a[0]*3)));s.scene.add(plant(c.e,n,ms,{...(o.m||{}),...(q.m||{})}))};return pl}
export default {id:'cretaceous',title:'The Last of the Dinosaurs',date:'66 million years ago',period:'Late Cretaceous',ma:[72,66.05],toff:25,
 sets:{
  wood:async c=>{const s=newSet({near:.08,far:5000,fog:{density:.0062,falloff:.028,base:0,tint:[.92,.95,.85]},grade:{exp:.34,bloom:.65,vig:.62,sat:1.08,con:1.14},shadowSize:26});const sd=sun(-1.18,.36);s.sky={sun:sd,atmo:new Atmosphere({mie:12e-6}),cloud:null,cirrus:.5,envMul:1.35,ground:[.13,.12,.07]};await flora(c.e);const pl=await forest(s,c);
   const no=(x,z)=>z>0&&z<34&&x>-24&&x<34;
   pl('conifer',210,{seed:3,s:[.7,1.35],o:7,no,add:[[2,-11,1.25],[15,-13,1.3],[-9,-10,1.2],[27,-9,1.15]]});pl('broad',150,{seed:4,s:[.6,1.3],o:6.5,no,add:[[8,-9.5,.95],[21,-8.5,.85],[-3,-8.6,.9]]});pl('conifer',130,{seed:5,cz:-120,d:120,w:260,s:[.8,1.4]});
   pl('treefern',40,{seed:7,s:[.5,.9],o:5.5,no});pl('fern',760,{seed:8,s:[.6,1.6],o:3.2,w:90,d:60,cz:-6,no:(x,z)=>z>2&&z<30&&Math.abs(x-9)<15,add:[[3.2,8.9,1.5],[14.6,9.6,1.4],[6.0,10.2,1.1],[17.5,8.0,1.5]]});pl('shrub',420,{seed:9,s:[.5,1.5],o:3.6,w:90,d:60,cz:-8,no});pl('fernSmall',1500,{seed:10,s:[.5,1.3],o:2.0,w:70,d:50,cz:-2});pl('cycad',34,{seed:11,s:[.7,1.2],o:4.4,w:70,d:44,cz:-8,no});pl('log',16,{seed:12,s:[.5,1.2],o:4.6,lean:.12,no,m:{bark:[.13,.10,.075]}});
   const cl=await c.layer('cliff');s.scene.add(rocks(c.e,cl,scatter(HC,{rand:rng(41),n:90,cx:8,cz:-3,w:70,d:44,s:[.08,.7],sp:2.4,sink:-.3,accept:(x,y,z)=>trail(x,z)>2.4}),{tint:[.5,.46,.38],scale:.9,moss:.7}));
   s.r=await spawn(c.e,'trex');s.scene.add(s.r.obj);s.vol={density:.0085,g:.66,falloff:.05,max:110,base:0,gain:1.05,tint:[1,.95,.82]};
   s.scene.add(drift(c.e,{n:700,box:[16,8,16],size:.010,vel:[.08,.04,.03],turb:.5,tf:.5,col:[1,.93,.65],lit:1,op:.85,minPx:1}));
   // breath in the cold morning air
   s.br=fountain(c.e,{n:150,pos:[0,0,0],dir:[1,-.12,.15],speed:1.8,cone:.35,g:-.25,drag:1.6,life:2.4,size:.10,c0:[.62,.62,.58],c1:[.45,.46,.44],op:.075,grow:3.5,add:false,turb:.25,streak:0,rad:.05});s.scene.add(s.br);
   const X=t=>t<17?-13+1.42*t:-13+1.42*17+ (t-17)*.02;s.X=X;const hp=V();
   s.update=(t)=>{const st=2.45,duty=.62;const x=X(t);const z=3*sn(x*.05)*.55,h=-Math.atan(.0825*cs(x*.05));const g=place(s.r,HC,x,z,h,1);const stop=smooth(15.2,17.4,t);const ph=(x+13)/(st/duty);const al=smooth(16.0,18.4,t);const lk=smooth(22.2,24.4,t);
     GAIT.trex(s.r,ph,{stride:st,ground:g,amp:lerp(1,.35,stop),yaw:lerp(-.12*sn(t*.5),-.66,al)*(1-.35*lk),neck:-.10+.12*al+.26*lk+.012*sn(t*1.4),head:.02-.10*al+.12*lk+.03*sn(t*.8),jaw:.06+.05*Math.max(0,sn(t*1.4))+.10*al*(1-lk),tail:.2*sn(t*.4),tilt:.10*al*(1-lk)});
     s.r.obj.updateMatrixWorld(true);hp.set(1.55,-.12,0);s.r.b.head.localToWorld(hp);s.hp=hp;s.br.userData.u.uO.value.copy(hp);s.br.visible=t>12&&t<30;const d=V(1,-.15,0).transformDirection(s.r.b.head.matrixWorld);s.br.userData.u.uDir.value.copy(d)};return s},
  night:async c=>{const s=newSet({near:.2,far:20000,fog:{density:.00030,falloff:.0035,base:0},grade:{exp:3.2,bloom:.8,vig:.62,sat:.8,con:1.12,gain:[.94,.99,1.10]},shadowSize:60});const sd=sun(-1.3,-.125);s.sky={sun:sd,atmo:new Atmosphere({mie:6e-6}),cloud:null,cirrus:.25,stars:.22,disc:0,envMul:1.6,ground:[.06,.07,.08],ambAdd:[.012,.018,.034],add:[.0042,.0068,.0135],star:[.16,.40,-1,1]};await flora(c.e);
   const H=await c.A.height('h_hills.png');const f=new Field(H,{size:7000,amp:260,y0:-70,oz:-1800,mod:(x,z,y)=>{const k=smooth(-120,-1200,z);return lerp(2+(fb(x*.012,z*.012,4)-.5)*12+(fb(x*.2,z*.2,3)-.5)*.6-smooth(90,40,Math.abs(z+120+30*sn(x*.01)))*7,Math.max(y,1),k)}});s.keyDir=sun(2.35,.62);s.keyCol=[.045,.062,.095];s.f=f;FN.h=(x,z)=>f.h(x,z);
   const L=await c.layers([{t:'moss',scale:3.4,tint:[.42,.46,.42],sat:.35},{t:'dirt',scale:3,tint:[.36,.34,.33],sat:.4}]);s.scene.add(terrain(c.e,f,{layers:L,near:90,far:3400,cx:0,cz:20,n:280,key:'hn',weights:'w.y=smoothstep(.5,.65,nz2);w.x=1.-w.y;'}));s.scene.add(water(c.e,{field:f,y:.4,cx:0,cz:-60,near:140,far:4000,n:260,amp:.02,len:5,foam:0,abs:[.8,.5,.5],scat:[.01,.016,.02],smooth:.016,chop:.4}));
   const tr=(n,cnt,o)=>{const ms=scatter(f,{rand:rng(o.seed),n:cnt,cx:o.cx??0,cz:o.cz,w:o.w,d:o.d,s:o.s,accept:(x,y,z)=>y>1&&!(o.no&&o.no(x,z))});(o.add||[]).forEach(a=>ms.push(at(f,a[0],a[1],a[2],a[0])));s.scene.add(plant(c.e,n,ms))};tr('conifer',900,{seed:3,cz:-330,w:1300,d:460,s:[.7,1.4],no:(x,z)=>z>-150});tr('broad',240,{seed:5,cz:-210,w:700,d:160,s:[.7,1.3],no:(x,z)=>z>-150});tr('conifer',5,{seed:7,cz:40,w:4,d:4,s:[1,1.1],no:()=>true,add:[[26,8,1.05],[31,2,1.2],[-34,4,1.1],[38,12,.9]]});tr('fern',320,{seed:8,cz:28,w:60,d:26,s:[.8,1.7]});
   s.r=await spawn(c.e,'trex');s.scene.add(s.r.obj);s.update=(t)=>{const x=-1.2,z=2;const g=place(s.r,f,x,z,.75,1);GAIT.trex(s.r,.18,{stride:2.2,ground:g,amp:.25,neck:.02+.012*sn(t*1.3),head:.22+.02*sn(t*.7),yaw:.30,jaw:.05+.03*sn(t*1.3),tail:.3*sn(t*.4)});const k=(t-30)/8;s.sky.star[3]=lerp(.45,2.6,clamp(k))*.5;s.sky.starRot=.0;const S=s.sky.star;};return s}},
 shots:[
  {set:'wood',dur:11.6,fadeIn:1.4,cam:move([[0,[9.5,1.5,11.5],[-3.5,3.8,-1],44,16],[.6,[10.4,1.6,11.2],[2.2,3.8,0],44,13],[1,[11.0,1.7,10.9],[6.0,4.0,0],44,11]],{field:HC,rel:true,ease:'lin',shake:.035,freq:.4,aper:.010})},
  {set:'wood',dur:9.4,cam:move([[0,[13.4,1.35,8.6],[11.2,4.1,1.0],40,8],[.5,[14.4,2.5,8.2],[14.3,4.15,2.4],34,6.6],[1,[14.7,3.5,7.3],[15.0,4.12,3.0],28,4.7]],{field:HC,rel:true,ease:'io',shake:.025,freq:.45,aper:.022})},
  {set:'wood',dur:5.6,cam:(u,t)=>EYE(u,t)},
  {set:'night',dur:11.4,diss:2.0,cam:move([[0,[-7.5,1.7,16.5],[2.2,6.0,-6],48,20],[1,[-6.3,1.5,14.6],[2.8,7.4,-6],46,20]],{field:FN,rel:true,ease:'io',shake:.03,freq:.3,aper:.003})},
 ]};
import {wob} from '../film.js';
// extreme close-up: framed on the eye itself, so it always holds the lens
const EYE=(u,t)=>{const f=window.__film,s=f?.live.get('cretaceous/wood')?.set;if(!s)return{pos:V(16,5,5),look:V(14,5,2),fov:20,focus:3,aper:.02};s.update(t,u);const e=V(.734,.284,-.314),b=s.r.b.head;b.localToWorld(e);const c0=s._eyeCam||(s.update(20.99,1),s.r.b.head.localToWorld(V(.734,.284,-.314)));s._eyeCam=c0;s.update(t,u);const n=V(.38,.06,-1).transformDirection(b.matrixWorld);const pos=e.clone().addScaledVector(n,lerp(.98,.66,u));pos.x+=wob(t,1)*.006;pos.y+=wob(t,2)*.006;return{pos,look:e.clone().add(V(wob(t,4)*.004,wob(t,5)*.004-.02,0)),fov:26,focus:pos.distanceTo(e),aper:.045,near:.05,grade:{exp:.95,sat:1.15}}};
