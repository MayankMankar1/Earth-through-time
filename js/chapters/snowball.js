import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {Atmosphere,newSet,mat,mesh} from '../engine.js';
import {planetSet} from '../planet.js';
import {seaSet} from '../sea.js';
import {Field,terrain} from '../terrain.js';
import {V,fb,vn,sun} from '../kit.js';
import {drift,plume} from '../fx.js';
import {SMOKE} from './rain.js';
const FI={h:()=>0};
export default {id:'snowball',title:'Snowball Earth',date:'717 million years ago',period:'Cryogenian Period',ma:[730,640],toff:50,
 sets:{
  orbit:async c=>{const s=planetSet(c.e,{sunDir:V(.80,.22,.56).normalize(),state:{ma:725,veg:0,ice:.95,cloudAmt:.34,rotY:.4,seaGrow:1.2},grade:{exp:.50,bloom:.45,vig:.6,con:1.14}});s.update=t=>{const S=s.S;S.ma=lerp(735,712,t/14);S.ice=lerp(.93,-.12,Math.pow(clamp((t-.8)/11.2),.85));S.cloudAmt=lerp(.36,.10,smooth(3,12,t));S.rotY=3.35+t*.028;S.cloudRot=t*.03};return s},
  field:async c=>{const s=newSet({near:.2,far:30000,fog:{density:.00016,falloff:.0011,base:0},grade:{exp:.17,bloom:.7,vig:.55,sat:.95,con:1.12,gain:[.96,1,1.05]},shadowSize:80});const sd=sun(-.30,.30);s.sky={sun:sd,atmo:new Atmosphere({mie:6e-6}),cloud:null,cirrus:.9,envMul:1.35,ground:[.7,.75,.8]};
   const H=await c.A.height('h_alps.png');const f=new Field(H,{size:12000,amp:1500,y0:-250,oz:-7600,mod:(x,z,y)=>{const k=smooth(-900,-4200,z);const sas=Math.sin(x*.045+fb(x*.02,z*.02,3)*9+z*.02)*.32+(fb(x*.09,z*.35,4)-.5)*1.1;const n=fb(x*.012,z*.012,4);const rid=Math.pow(1-Math.abs(fb(x*.007+5,z*.007,4)*2-1),7)*16;return lerp((n-.5)*7+sas+rid*smooth(14,60,Math.hypot(x,z-10)),Math.max(y,0),k)}});FI.h=(x,z)=>f.h(x,z);
   const L=await c.layers([{t:'snow',scale:3.4,rough:.55,tint:[1.0,1.04,1.08],bump:.45},{t:'cliff',scale:40,tri:true,rough:.9,tint:[.55,.52,.52],sat:.4},{t:'snow',scale:9,rough:.18,tint:[.42,.66,.78],bump:.3}]);
   s.scene.add(terrain(c.e,f,{layers:L,sun:sd,near:60,far:15000,cx:0,cz:-20,n:360,pow:3.8,nExt:12000,nNear:80,nFar:500,key:'ice',weights:`w.y=smoothstep(.50,.72,slope+nz2*.12)*step(vWP.z,-900.)*.8;w.z=smoothstep(.56,.68,fbm2(vWP.xz*.035))*(1.-smoothstep(.02,.1,slope))*.9;w.x=max(0.,1.-w.y-w.z);`,post:`float sp=pow(vnoise(vWP*vec3(70.,70.,70.)),24.)*step(vd,40.);gRough=mix(gRough,.05,sp);`}));
   const vx=2700,vz=-7700;s.scene.add(plume(c.e,{pos:[vx,f.h(vx,vz)-80,vz],size:[4200,3400,3000],alb:[.50,.47,.45],amb:[.06,.07,.085],glow:[.012,.0022,.0004],dn:.0055,steps:36,lstep:150,density:SMOKE({lean:.42,w0:.03,w1:.22,gl:26})}));
   s.scene.add(drift(c.e,{n:7000,box:[44,9,44],size:.011,vel:[13,-.5,3.5],turb:.6,tf:.9,streak:.018,col:[.9,.95,1],lit:1,op:.75,minPx:.7}));s.scene.add(drift(c.e,{n:420,box:[70,5,70],size:1.3,vel:[12,0,3],turb:.8,col:[.8,.87,.95],lit:1,op:.050,seed:4,y:[-9,9]}));s.vol={density:.0011,g:.75,falloff:.05,max:900,base:0,gain:1};return s},
  under:async c=>{const s=seaSet(c.e,{waterY:14,surface:false,caustic:.55,sun:V(-.2,.9,-.35),abs:[.085,.022,.013],col:[.007,.055,.105],deep:[.0004,.004,.011],key:[1.1,2.0,2.4],sunCol:[1.8,3.1,3.6],envTop:[.10,.32,.45],envBot:[.008,.02,.03],rays:.9,volMax:60,grade:{exp:.85,bloom:.8,vig:.8,con:1.3}});
   // the underside of the ice, seen from below
   const g=new THREE.PlaneGeometry(180,180,260,260);g.rotateX(Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const n=fb(x*.09,z*.09,5),r=Math.pow(1-Math.abs(fb(x*.035+7,z*.035,4)*2-1),8);p.setY(i,9.6-(n-.35)*5.2-r*7)}g.computeVertexNormals();
   s.scene.add(mesh(g,mat(c.e,{key:'icebelow',params:{roughness:.22,side:THREE.DoubleSide},noise:false,color:`{vec3 q=vWP;float n=fbm3(q*.35),n2=fbm3(q*1.7);float thin=smoothstep(5.,11.,q.y+n*3.-1.);vec2 v=voro(vec3(q.x*.5,0.,q.z*.5)+n2*.4);float ck=smoothstep(.0,.05,v.y-v.x);vec3 c=mix(vec3(.03,.10,.14),vec3(.20,.42,.50),n2);diffuseColor.rgb=c*.5;}`,emissive:`{float n=fbm3(vWP*.35),n2=fbm3(vWP*1.9);float th=smoothstep(4.5,10.5,vWP.y+(n-.5)*4.);float cr=pow(1.-abs(fbm3(vWP*vec3(.22,.0,.22)+3.)*2.-1.),12.);vec3 lc=mix(vec3(.010,.075,.125),vec3(.16,.62,.78),th*th);totalEmissiveRadiance+=lc*(.45+.9*n2)*.62+vec3(.35,.9,1.)*cr*th*1.5;
      float alg=smoothstep(.50,.72,fbm3(vWP*.8+9.))*(1.-th*.4);totalEmissiveRadiance=mix(totalEmissiveRadiance,totalEmissiveRadiance*vec3(.75,.85,.32),alg*.8);}`}),{cast:false,noCull:true}));
   s.scene.add(drift(c.e,{n:3000,box:[16,9,16],size:.010,vel:[.05,-.03,.02],turb:.25,tf:.2,col:[.42,.72,.80],op:.75,minPx:.9}));s.scene.add(drift(c.e,{n:420,box:[14,8,14],size:.022,vel:[.02,.05,0],turb:.4,tf:.3,col:[.35,.85,.45],op:.65,flick:.7,seed:8,minPx:1}));return s}},
 shots:[
  {set:'orbit',dur:13.5,fadeIn:1.2,cam:move([[0,[-.6,.35,3.5],[.0,.0,0],36],[1,[.5,.62,2.55],[.10,.05,0],38]],{ease:'lin'})},
  {set:'field',dur:10,diss:1.6,cam:move([[0,[-10,1.6,16],[60,120,-900],36],[1,[-3,4.6,8],[90,170,-900],36]],{field:FI,rel:false,minH:1.2,ease:'lin',shake:.10,freq:.6})},
  {set:'under',dur:8.5,diss:1.4,fadeOut:1.3,cam:move([[0,[0,-1.2,9],[.5,3.6,-3],50],[1,[1.6,2.0,4],[1.8,8.6,-6],54]],{ease:'lin',shake:.12,freq:.2})},
 ]};
