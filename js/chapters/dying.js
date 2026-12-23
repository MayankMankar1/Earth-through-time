import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {Atmosphere,newSet} from '../engine.js';
import {Field,terrain} from '../terrain.js';
import {water} from '../water.js';
import {V,fb,vn,sun,scatter,at} from '../kit.js';
import {drift,fountain,plume} from '../fx.js';
import {SMOKE} from './rain.js';
import {flora,plant,rocks} from '../flora.js';
const FT={h:()=>0};
const D={h:(x,z)=>-.4+(fb(x*.045,z*.045,4)-.5)*3.2+(fb(x*.5,z*.5,4)-.5)*.35+smooth(20,90,Math.abs(x))*7,size:600,ox:0,oz:0,normal(x,z,e=.4){return V(-(this.h(x+e,z)-this.h(x-e,z)),2*e,-(this.h(x,z+e)-this.h(x,z-e))).normalize()}};
export default {id:'dying',title:'The Great Dying',date:'252 million years ago',period:'End of the Permian',ma:[252.5,251],toff:15,
 sets:{
  traps:async c=>{const s=newSet({near:.5,far:26000,fog:{density:.00012,falloff:.0009,base:0,tint:[.95,.55,.42]},grade:{exp:.42,bloom:.95,vig:.65,sat:1.06,con:1.18,haze:[.0012,24,1.6,.6]},shadows:false});const sd=sun(-1.5,.05);
   s.sky={sun:sd,atmo:new Atmosphere({ray:[9e-6,11e-6,15e-6],mie:42e-6,mieAbs:[.10,.7,1.5],ozone:0,sunE:[16,10,7]}),cloud:[.62,1.2,1500,1800],cloudScale:4200,cirrus:.4,cloudTint:[1,.72,.6],disc:.5,envMul:.9,ground:[.10,.03,.015]};
   const f=new Field(await c.A.height('h_hills.png'),{size:9000,amp:520,y0:-120,mod:(x,z,y)=>{const rift=Math.exp(-Math.pow((x-RX(z))/70,2));return y+(fb(x*.012,z*.012,5)-.5)*14+(fb(x*.11+3,z*.11,4)-.5)*3+rift*14-Math.exp(-Math.pow((x-RX(z))/16,2))*16}});function RX(z){return 60*Math.sin(z*.0021)+26*Math.sin(z*.0076+1)+.10*z}FT.h=(x,z)=>f.h(x,z);
   const L=await c.layers([{t:'basalt',scale:9,rough:.75,bump:1.4},{t:'scree',scale:8,rough:.9,tint:[.30,.25,.22]},{t:'cliff',scale:15,tri:true,rough:.85,tint:[.4,.33,.3]}]);
   s.scene.add(terrain(c.e,f,{layers:L,near:170,far:9000,cx:20,cz:300,n:360,nNear:80,nFar:500,key:'traps',fHead:'float RX(float z){return 60.*sin(z*.0021)+26.*sin(z*.0076+1.)+.10*z;}',weights:`w.y=smoothstep(.45,.6,nz);w.z=smoothstep(.12,.3,slope);w.x=max(0.,1.-w.y-w.z);`,
    post:`{float dx=vWP.x-RX(vWP.z);float ax=abs(dx);vec2 wv=vec2(fbm2(vWP.xz*.006),fbm2(vWP.xz*.006+7.));float spread=smoothstep(1500.,30.,ax+fbm2(vWP.xz*.004)*900.);vec2 fl=vec2(-sign(dx)*uT*.030,uT*.006);float n=fbm2(vWP.xz*.0052+wv*1.6);float ch=1.-abs(n*2.-1.);float river=smoothstep(.86,.95,ch)*spread;vec2 vv=voro2(vWP.xz*.045+wv*7.+fl*1.6);float raft=smoothstep(.02,.17,vv.y-vv.x);float cr=fbm2(vWP.xz*.12+fl*5.);float hot=river*(1.-raft*.85*smoothstep(.2,.6,cr));float core=smoothstep(18.,6.,ax);hot=max(hot,core*1.2);float fine=pow(1.-abs(fbm2(vWP.xz*.30+wv*3.)*2.-1.),16.);hot=max(hot,fine*spread*.75);gEmi=vec3(1.,.19,.022)*hot*hot*9.+vec3(1.,.55,.18)*pow(max(hot-.5,0.)*2.,3.)*14.+vec3(1.,.10,.01)*river*.4;alb*=1.-.6*river;}`}));
   for(let i=0;i<17;i++){const z=900-i*120-(i*37%50),x=RX(z),y=f.h(x,z);s.scene.add(fountain(c.e,{n:i<9?1500:800,pos:[x,y,z],speed:lerp(24,46,(i*7%10)/10),cone:.34,g:9.8,life:7,size:.55,c0:[17,5.2,.9],c1:[2.6,.24,.02],streak:.07,rad:9,seed:i*13+5,minPx:1}))}
   for(let i=0;i<6;i++){const z=760-i*330,x=RX(z);s.scene.add(plume(c.e,{pos:[x,f.h(x,z)+6,z],size:[620,640,460],alb:[.20,.155,.14],amb:[.030,.014,.010],glow:[.10,.017,.0025],dn:.022,steps:30,lstep:26,density:SMOKE({lean:.42,w0:.05,w1:.30,gl:7,sp:.018,f:2.4})}))}
   s.scene.add(drift(c.e,{n:2600,box:[220,100,220],size:.13,vel:[3.5,2.2,-1.5],turb:2.2,tf:.5,col:[10,2.7,.45],add:true,flick:.8,minPx:1}));s.scene.add(drift(c.e,{n:3800,box:[120,60,120],size:.07,vel:[2.4,-1.4,0],turb:.9,col:[.12,.095,.085],op:.85,seed:5,minPx:.9}));return s},
  dead:async c=>{const s=newSet({near:.08,far:6000,fog:{density:.011,falloff:.012,base:0,over:.75,color:[.30,.165,.12]},grade:{exp:.20,bloom:.7,vig:.72,sat:.72,con:1.18},shadowSize:40});const sd=sun(-1.35,.16);s.sky={sun:sd,atmo:new Atmosphere({ray:[9e-6,10e-6,13e-6],mie:50e-6,mieAbs:[.10,.6,1.3],ozone:0,sunE:[15,10,7.5]}),cloud:[.72,1.1,900,1200],cloudScale:2800,cirrus:0,cloudTint:[1,.8,.7],disc:.6,envMul:.85,ground:[.12,.07,.05]};await flora(c.e);
   const L=await c.layers([{t:'dirt',scale:2.6,tint:[.42,.36,.33],sat:.35,rough:.95},{t:'gravel',scale:2.8,tint:[.34,.30,.28],sat:.3,rough:.95},{t:'snow',scale:2.0,tint:[.30,.285,.28],rough:1,bump:1.1}]);s.scene.add(terrain(c.e,D,{layers:L,near:40,far:290,cx:0,cz:-14,n:270,nNear:400,nFar:600,key:'dead',weights:`w.z=smoothstep(.35,.62,nz2+gN.y*.35-.25);w.y=smoothstep(.5,.62,nz)*(1.-w.z);w.x=max(0.,1.-w.y-w.z);`}));
   const wy=-1.15;s.scene.add(water(c.e,{field:D,y:wy,cx:0,cz:-14,near:60,far:290,n:220,amp:.004,len:1.6,foam:.0,abs:[3,3.4,3.8],scat:[.055,.030,.012],smooth:.010,chop:.3}));
   const pl=(n,cnt,o)=>{const ms=scatter(D,{rand:rng(o.seed),n:cnt,cx:0,cz:-30,w:120,d:120,s:o.s,sp:1.2,lean:o.lean??.22,accept:(x,y,z)=>y>wy+.1&&!(Math.abs(x)<2.6&&z>-22)});(o.add||[]).forEach(a=>ms.push(at(D,a[0],a[1],a[2],a[0]*3)));s.scene.add(plant(c.e,n,ms,{burn:1,bark:[.05,.043,.04],...o.m}))};
   pl('dead',190,{seed:3,s:[.6,1.35],add:[[3.4,2,1.1],[-4.2,-2,1.2],[4.6,-9,1.0]]});pl('dead',90,{seed:7,s:[.35,.8],lean:.5,m:{seed:4}});pl('log',36,{seed:9,s:[.4,1.1],lean:.15,add:[[-1.8,1.5,.55]]});
   const cl=await c.layer('cliff');s.scene.add(rocks(c.e,cl,scatter(D,{rand:rng(41),n:120,cx:0,cz:-14,w:70,d:70,s:[.08,.8],sp:2.6,sink:-.3}),{tint:[.26,.235,.225],scale:.8}));
   s.vol={density:.012,g:.6,falloff:.03,max:110,base:-1,tint:[1,.7,.5],gain:1};s.scene.add(drift(c.e,{n:5200,box:[26,14,26],size:.013,vel:[.35,-.42,.15],turb:.45,tf:.7,col:[.34,.29,.27],op:.9,minPx:.95}));s.scene.add(drift(c.e,{n:220,box:[18,8,18],size:.010,vel:[.4,.35,0],turb:.5,tf:.9,col:[8,2,.35],add:true,flick:.9,seed:9,minPx:1}));return s}},
 shots:[
  {set:'traps',dur:9.6,fadeIn:.8,cam:move([[0,[-230,95,1060],[40,40,420],40],[1,[-150,62,900],[40,62,300],40]],{field:FT,rel:true,ease:'lin',shake:.5,freq:.4})},
  {set:'traps',dur:9.4,cam:move([[0,[250,330,1250],[-60,0,250],42],[1,[120,210,760],[-60,10,-300],42]],{field:FT,rel:true,ease:'lin',shake:.6,freq:.35})},
  {set:'dead',dur:14,diss:2,fadeOut:2.6,cam:move([[0,[.4,1.5,12],[-.2,2.6,-6],40],[1,[-.3,1.25,3.5],[.3,2.2,-14],42]],{field:D,rel:true,ease:'lin',shake:.03,freq:.3})},
 ]};
