import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import * as THREE from 'three';
import {Atmosphere,newSet} from '../engine.js';
import {Field,terrain} from '../terrain.js';
import {water} from '../water.js';
import {drift,fountain,plume} from '../fx.js';
import {sun,V,fb,vn,at,scatter} from '../kit.js';
import {rocks} from '../flora.js';
const FL={h:()=>0},FS={h:()=>0};
export const SMOKE=(o={})=>`float h=p.y/uB.y;if(h<0.||h>1.)return 0.;float w=uB.x*${(o.w0??.045).toFixed(3)}+uB.x*${(o.w1??.30).toFixed(3)}*pow(h,${(o.pw??1.35).toFixed(2)});vec3 q=p;q.x-=uB.x*${(o.lean??.22).toFixed(3)}*h*h;q.xz+=(vec2(texture(tN,vec3(p.y/uB.y*1.1-uT*${(o.sp??.012).toFixed(3)},.3,.1)).a,texture(tN,vec3(.7,p.y/uB.y*1.1-uT*${(o.sp??.012).toFixed(3)},.5)).a)-.5)*w*1.3;
  float r=length(q.xz)/w;if(r>1.35)return 0.;vec3 n=vec3(p.x,p.y*.75,p.z)/uB.y*${(o.f??2.2).toFixed(2)};n.y-=uT*${(o.sp??.012).toFixed(3)}*1.6;float a=texture(tN,n).r,b=texture(tN,n*2.9+vec3(0.,-uT*.01,0.)).g,c=texture(tN,n*8.).b;float d=smoothstep(1.25,.35,r+ (a-.5)*1.5+(b-.5)*.6)-(1.-c)*.22;
  emi=uGlowC*exp(-h*${(o.gl??16).toFixed(1)})*max(d,0.)*(.6+a);return max(d,0.)*smoothstep(1.,.72,h)*smoothstep(.004,.05,h);`;
export default {id:'rain',title:'The First Rain',date:'4.4 billion years ago',period:'Hadean Eon',ma:[4480,4350],toff:90,
 sets:{
  lava:async c=>{const s=newSet({near:.3,far:22000,fog:{density:.000095,falloff:.0010,base:0,tint:[.92,.74,.62]},grade:{exp:.31,bloom:.8,vig:.6,sat:1.1,con:1.12,haze:[.0011,26,1.6,.62]},shadowSize:260});
   const sd=sun(-1.15,.085);s.moonTex=c.tex.moon;
   s.sky={sun:sd,atmo:new Atmosphere({ray:[11e-6,13e-6,17e-6],mie:26e-6,mieAbs:[.05,.35,.75],ozone:.2,sunE:[15,13,11]}),cloud:[.44,.8,2600,1500],cloudScale:5200,cirrus:.5,cloudTint:[1,.82,.7],moon:[.42,.38,-1,.115],moonLit:[-.5,.35,-.15],stars:.0,disc:.7,ground:[.10,.07,.06],ambAdd:[.02,.008,.004]};
   const f=new Field(await c.A.height('h_volc.png'),{size:9000,amp:1500,y0:-150,mod:(x,z,y)=>{const n=fb(x*.012,z*.012,5)-.5,m=fb(x*.11+3,z*.11,4)-.5;return y+n*16+m*3.4+(fb(x*.9,z*.9,3)-.5)*.5}});s.field=f;FL.h=(x,z)=>f.h(x,z);
   const L=await c.layers([{t:'basalt',scale:9,rough:.72,bump:1.5,tint:[1.15,1.05,1.05]},{t:'cliff',scale:16,tri:true,rough:.85,tint:[.42,.36,.34],bump:1.3,sat:.4},{t:'scree',scale:7,rough:.95,tint:[.34,.29,.27],sat:.5}]);
   s.scene.add(terrain(c.e,f,{layers:L,sun:sd,near:130,far:9000,cx:200,cz:1900,n:380,nNear:60,nFar:420,key:'lava',weights:`w.y=smoothstep(.10,.26,slope+nz2*.10-.05);w.z=smoothstep(.45,.62,nz)*(1.-w.y);w.x=max(0.,1.-w.y-w.z);`,
    post:`{ // incandescent rivers: distance from a warped network of channels, flowing downhill
     vec2 q=vWP.xz*.0042;vec2 wv=vec2(fbm2(q*1.7+3.),fbm2(q*1.7+9.));float n=fbm2(q*1.3+wv*1.5);float ch=1.-abs(n*2.-1.05);float river=smoothstep(.945,.985,ch);float lowl=smoothstep(520.,60.,hgt)*smoothstep(.20,.03,slope);
     vec2 fl=vec2(uT*.018,-uT*.03);float cr=fbm2(vWP.xz*.16+fl*6.+wv*8.);vec2 vv=voro2(vWP.xz*.055+wv*6.+fl*1.4);float raft=smoothstep(.02,.16,vv.y-vv.x);float hot=river*lowl*(1.-raft*.82*smoothstep(.25,.6,cr));
     float bank=smoothstep(.90,.955,ch)*lowl;float fine=1.-abs(fbm2(vWP.xz*.42+wv*3.)*2.-1.);hot=max(hot,bank*pow(fine,18.)*.85);float ed=river*lowl;gEmi=vec3(1.,.20,.025)*hot*hot*9.+vec3(1.,.55,.18)*pow(max(hot-.5,0.)*2.,3.)*16.+vec3(1.,.12,.01)*ed*.35;alb*=1.-.6*ed;gRough=mix(gRough,.55,ed);}`}));
   // eruption at the great cone
   const top=V(9000*.02,0,-9000*.20);top.y=f.h(top.x+40,top.z);s.top=top;
   s.scene.add(plume(c.e,{pos:[top.x,top.y-60,top.z],size:[3600,3400,2600],alb:[.24,.20,.18],amb:[.030,.020,.017],glow:[.030,.0055,.0009],dn:.0075,steps:56,lstep:110,density:SMOKE({lean:.30,w0:.035,w1:.26,gl:22,sp:.010})}));
   s.scene.add(fountain(c.e,{n:5200,pos:[top.x,top.y-10,top.z],speed:95,cone:.32,g:9,life:17,size:3.1,c0:[14,4.6,.9],c1:[2.2,.22,.02],streak:.10,rad:26,minPx:1}));
   const vent=(x,z,h,n)=>{const y=f.h(x,z);s.scene.add(fountain(c.e,{n,pos:[x,y,z],speed:h,cone:.42,g:9.8,life:4.6,size:.30,c0:[16,5.2,1],c1:[2.6,.26,.02],streak:.05,rad:3.5,seed:x|0}))};vent(330,1480,21,2600);vent(120,1580,15,1500);vent(455,1330,18,1500);
   s.scene.add(plume(c.e,{pos:[330,f.h(330,1480)+1,1480],size:[330,300,240],alb:[.30,.25,.22],amb:[.035,.022,.018],glow:[.10,.018,.003],dn:.030,steps:34,lstep:12,density:SMOKE({lean:.4,w0:.06,w1:.30,gl:9,sp:.03,f:2.6})}));
   s.scene.add(drift(c.e,{n:1500,box:[160,70,160],size:.085,vel:[2.2,1.6,-1],turb:1.6,tf:.5,col:[9,2.6,.5],add:true,flick:.8,minPx:1}));s.scene.add(drift(c.e,{n:1600,box:[90,40,90],size:.05,vel:[1.5,-.8,0],turb:.8,col:[.10,.085,.08],op:.8,seed:5}));
   s.vol={density:.0011,g:.55,falloff:.010,max:900,base:f.h(330,1480),tint:[1,.8,.65]};s.update=(t)=>{const w=smooth(13,20.5,t);s.sky.cloud[0]=lerp(.44,.80,w);s.sky.disc=.7*(1-w);s.grade.exp=lerp(.31,.40,w)};return s},
  storm:async c=>{const s=newSet({near:.2,far:16000,fog:{density:.00060,falloff:.0006,base:0,over:1,color:[.155,.175,.205]},grade:{exp:.62,bloom:.6,vig:.65,sat:.85,con:1.2,gain:[.93,.98,1.06]},shadows:false});
   const sd=sun(-1.0,.32);s.sky={sun:sd,atmo:new Atmosphere({ray:[8e-6,13e-6,24e-6],mie:18e-6,ozone:.6,sunE:[13,13,13]}),cloud:[1.0,1.1,900,1400],cloudScale:2600,cirrus:0,disc:0,cloudFade:60000,envMul:.42,keyMul:.05,ground:[.05,.05,.055]};
   const f=new Field(await c.A.height('h_volc.png'),{size:9000,amp:1500,y0:-150,mod:(x,z,y)=>y+(fb(x*.012,z*.012,5)-.5)*22+(fb(x*.11+3,z*.11,4)-.5)*5+(fb(x*.9,z*.9,3)-.5)*.5});s.field=f;
   const L=await c.layers([{t:'basalt',scale:7,rough:.6,bump:1.5},{t:'cliff',scale:14,tri:true,rough:.7,tint:[.40,.38,.38],bump:1.3,sat:.3},{t:'scree',scale:6,rough:.8,tint:[.34,.31,.30],sat:.4}]);
   const wy=f.h(330,1500)+4.5;s.wy=wy;FS.h=(x,z)=>Math.max(f.h(x,z),wy);s.scene.add(terrain(c.e,f,{layers:L,near:130,far:7000,cx:260,cz:1800,n:320,nNear:60,nFar:420,key:'storm',weights:`w.y=smoothstep(.10,.26,slope+nz2*.10-.05);w.z=smoothstep(.45,.62,nz)*(1.-w.y);w.x=max(0.,1.-w.y-w.z);`,post:`float rill=pow(1.-abs(fbm2(vWP.xz*.08+vec2(0.,uT*.0))*2.-1.),12.);gRough=mix(gRough,.10,rill*.8);`}));
   s.scene.add(water(c.e,{field:f,y:wy,cx:260,cz:1800,near:90,far:7000,amp:.16,len:13,rain:1,over:.9,cloudRef:[.23,.25,.28],scat:[.020,.026,.028],abs:[.5,.4,.36],foam:.7,dir:1.9}));
   s.scene.add(drift(c.e,{n:9000,box:[34,22,34],size:.0065,vel:[3.5,-19,-2],streak:.030,col:[.42,.46,.52],op:.55,minPx:.7}));s.scene.add(drift(c.e,{n:6000,box:[130,60,130],size:.02,vel:[4,-22,-2],streak:.05,col:[.34,.38,.43],op:.35,minPx:.75,seed:3}));
   for(const[x,z,k]of[[330,1480,1],[180,1560,.7],[470,1350,.9]])s.scene.add(plume(c.e,{pos:[x,wy-2,z],size:[190*k,130*k,150*k],alb:[.62,.64,.68],amb:[.12,.13,.145],glow:[.05,.010,.002],dn:.055,steps:26,lstep:9,density:SMOKE({lean:.5,w0:.16,w1:.34,gl:14,sp:.05,f:2.4})}));
   s.update=(t)=>{const fl=T=>Math.max(0,1-Math.abs(t-T)*9)+Math.max(0,1-Math.abs(t-T-.19)*14)*.7;s.sky.flash=3.2*(fl(24.6)+fl(27.3)*.8+fl(29.8)*1.3);s.grade.exp=.62*(1+.28*s.sky.flash/3.2);c.e.U.uWet.value=1};s.wet=1;return s},
  ocean:async c=>{const s=newSet({near:.3,far:30000,fog:{density:.00006,falloff:.0007,base:0},grade:{exp:.26,bloom:.6,vig:.55,sat:1.06,con:1.14},shadows:false});
   s.moonTex=c.tex.moon;const sd=sun(-1.45,.12);s.sky={sun:sd,atmo:new Atmosphere({ray:[7.5e-6,13.5e-6,27e-6],mie:12e-6,mieAbs:[0,.1,.25],ozone:.6}),cloud:[.60,1,1100,1600],cloudScale:4200,cirrus:.5,disc:1,moon:[.75,.42,-1,.085],moonLit:[-.6,.3,-.4],ground:[.04,.05,.06]};
   s.w=water(c.e,{y:0,amp:.95,len:74,near:200,far:16000,n:340,foam:.45,dir:1.35,abs:[.20,.09,.07],scat:[.008,.030,.030],chop:.9});s.scene.add(s.w);
   const f=new Field(await c.A.height('h_volc.png'),{size:7000,amp:1100,y0:-260,ox:-2300,oz:-5200});const L=await c.layers([{t:'basalt',scale:30,rough:.8},{t:'cliff',scale:60,tri:true,rough:.85,tint:[.4,.36,.34]}]);s.scene.add(terrain(c.e,f,{layers:L,sun:sd,near:900,far:3600,cx:-2300,cz:-5200,n:200,weights:'w.y=smoothstep(.08,.22,slope);w.x=1.-w.y;'}));
   s.scene.add(plume(c.e,{pos:[-2300+140,f.h(-2160,-6600)-60,-6600],size:[2600,2300,1900],alb:[.42,.38,.36],amb:[.05,.05,.055],dn:.0065,steps:36,lstep:100,density:SMOKE({lean:.42,w0:.03,w1:.24})}));
   s.vol={density:.00016,g:.8,falloff:.004,max:6000,base:0,gain:1};s.update=t=>{const w=smooth(30.5,38,t);s.sky.cloud[0]=lerp(.82,.55,w);s.sky.disc=w};return s}},
 shots:[
  {set:'lava',dur:13.5,fadeIn:1.2,cam:move([[0,[520,95,2150],[290,10,1480],38],[.5,[455,48,1880],[285,25,1350],38],[1,[400,22,1700],[270,120,1000],42]],{shake:.25,freq:.4,field:FL,rel:true,ease:'io'})},
  {set:'lava',dur:8,cam:move([[0,[372,9,1562],[330,8,1478],38,90],[1,[356,7,1546],[330,14,1478],38,80]],{field:FL,rel:true,shake:.10,aper:.004})},
  {set:'storm',dur:10,diss:1.2,cam:move([[0,[352,1.7,1612],[330,11,1480],40,60],[1,[338,2.6,1580],[322,15,1440],40,60]],{field:FS,rel:true,shake:.14,aper:.003})},
  {set:'ocean',dur:10.5,diss:2.0,cam:move([[0,[0,5.2,0],[-6,5.0,-40],40],[1,[2,17,-30],[-9,18,-90],44]],{shake:.5,freq:.35,ease:'io'})},
 ]};
