import * as THREE from 'three';
import {move,smooth,clamp,lerp,rng,ease} from '../film.js';
import {Atmosphere,newSet,mat,imesh,mesh} from '../engine.js';
import {seaSet} from '../sea.js';
import {terrain,setInstances} from '../terrain.js';
import {water} from '../water.js';
import {V,fb,vn,sun,scatter} from '../kit.js';
import {drift,fountain} from '../fx.js';
// Stromatolite heads: laminated microbial domes.
function domeGeo(seed){const r=rng(seed),g=new THREE.SphereGeometry(1,56,34,0,6.2832,0,1.9),p=g.attributes.position,v=V();const ph=r()*20;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=Math.atan2(v.z,v.x),y=v.y;const n=fb(Math.cos(a)*1.4+ph,Math.sin(a)*1.4+y*1.2,3);const rad=(1+.30*(n-.5))*(y<.25?1-.22*smooth(.25,-.3,y):1);const top=y>.62?1-.16*smooth(.62,1,y):1;const lam=1+.018*Math.sin(y*46+n*7);p.setXYZ(i,v.x*rad*lam,y*.95*top+.05*(fb(v.x*3+ph,v.z*3,3)-.5),v.z*rad*lam)}g.computeVertexNormals();return g}
const stroMat=(e,o={})=>mat(e,{key:'stro'+(o.k||''),params:{roughness:.8},sunvis:'causticF(vWP)',uniforms:{uWY:{value:o.wy??-99}},noise:false,vHead:'varying vec3 vRn;varying vec3 vIn;',vert:`vRn=normal;vIn=vec3(0.);
   #ifdef USE_INSTANCING
    vIn=instanceMatrix[3].xyz;vRn=normalize(mat3(instanceMatrix)*normal);
   #endif`,fHead:'varying vec3 vRn;varying vec3 vIn;uniform float uWY;float sH;',color:`{vec3 p=vWP;float h=vOP.y;float n=fbm3(p*3.),n2=fbm3(p*14.);float lam=.5+.5*sin(h*52.+fbm3(p*4.)*9.);float up=smoothstep(.25,.75,normalize(vRn).y+n*.5-.25);
    vec3 rock=mix(vec3(.17,.12,.085),vec3(.31,.24,.165),n2);rock*=.72+.38*lam;vec3 matc=mix(vec3(.050,.058,.026),vec3(.115,.125,.045),n2);vec3 c=mix(rock,matc,up*.85);c=mix(c,vec3(.36,.30,.22),smoothstep(.62,.75,fbm3(p*1.6+3.))*.35);
    float vfw=length(fwidth(p));sH=lam*.30*(1.-up*.7)+fbm3(p*9.)*.8+fbm3(p*30.)*.35*(1.-smoothstep(.01,.05,vfw));float wet=smoothstep(uWY+.16,uWY+.02,p.y);c*=mix(1.,.5,wet);diffuseColor.rgb=c;}`,
  normal:`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(sH)*r1+dFdy(sH)*r2)*.045;normal=normalize(abs(det)*normal-g);}`,rough:'roughnessFactor=mix(.82,.28,smoothstep(uWY+.16,uWY+.02,vWP.y));'});
const flat={h:(x,z)=>(fb(x*.035,z*.035,4)-.5)*1.15+(fb(x*.4,z*.4,3)-.5)*.10+smooth(26,170,Math.hypot(x,z-8)*(z>20?1:0))*1.5-smooth(20,240,-z)*3.2,size:900,ox:0,oz:0,normal(x,z,e=.4){return V(-(this.h(x+e,z)-this.h(x-e,z)),2*e,-(this.h(x,z+e)-this.h(x,z-e))).normalize()}};
const heads=(s,e,wy,k)=>{const r=rng(7);for(let v=0;v<3;v++){const ms=scatter(flat,{rand:rng(11+v*5),n:v?420:260,cx:0,cz:-12,w:80,d:80,s:v?[.18,.62]:[.45,1.0],sp:1.4,sink:-.18,vary:.35,accept:(x,y,z)=>Math.hypot(x-1.6,z-12)>2.3&&!(z>9&&Math.abs(x-.5)<2.4)&&vn(x*.11+3,z*.11)>.36});const im=imesh(domeGeo(v+2),stroMat(e,{wy,k}),ms.length);s.scene.add(setInstances(im,ms))}};
const T1=17.5; // the sky begins to clear
export default {id:'oxygen',title:'The Oxygen Makers',date:'3.5 to 2.4 billion years ago',period:'Archean to Paleoproterozoic',ma:[3500,2400],toff:80,
 sets:{
  tidal:async c=>{const s=newSet({near:.08,far:20000,fog:{density:.00032,falloff:.004,base:0},grade:{exp:.25,bloom:.6,vig:.55,sat:1.08},shadowSize:22});s.moonTex=c.tex.moon;const sd=sun(-1.1,.16);const at=new Atmosphere();s.sky={sun:sd,atmo:at,cloud:[.50,.9,1300,900],cloudScale:3000,cirrus:.9,ground:[.10,.10,.08],moon:[.62,.34,-1,.040],moonLit:[-.4,.3,-.2]};const wy=.10;s.wy=wy;
   const L=await c.layers([{t:'mud',scale:2.4,tint:[1.5,1.25,.95],rough:.55,bump:.8},{t:'sand',scale:2.2,tint:[.62,.52,.40],rough:.75},{t:'scree',scale:3,tint:[.6,.5,.4],rough:.8}]);
   s.scene.add(terrain(c.e,flat,{layers:L,near:26,far:900,cx:0,cz:2,n:300,nNear:300,nFar:500,key:'tid',weights:`w.y=smoothstep(.42,.6,nz2);w.z=smoothstep(.55,.7,nz)*.8;w.x=max(0.,1.-w.y-w.z);`,post:`float wt=smoothstep(.36,.08,hgt);alb*=mix(1.,.42,wt);gRough=mix(gRough,.16,wt);alb=mix(alb,vec3(.055,.062,.022),smoothstep(.45,.7,nz2)*.5*smoothstep(-.6,.1,hgt));`}));
   heads(s,c.e,wy,'t');s.w=water(c.e,{field:flat,y:wy,cx:0,cz:2,near:40,far:9000,n:300,amp:.018,len:3.4,foam:.12,dir:1.5,smooth:.030,abs:[.55,.20,.20],scat:[.020,.052,.030],chop:.6});s.scene.add(s.w);
   s.vol={density:.0010,g:.7,falloff:.06,max:260,base:0};
   const A={ray:[13e-6,11e-6,9e-6],mie:36e-6,ab:[.0,.45,1.6],e:[24,15.5,7.5]},B={ray:[5.8e-6,13.5e-6,33.1e-6],mie:5e-6,ab:[0,0,0],e:[20,20,20]};
   s.update=t=>{const w=smooth(T1,T1+13,t);for(const[k,i]of[['x',0],['y',1],['z',2]]){at.ray[k]=lerp(A.ray[i],B.ray[i],w);at.mieAbs[k]=lerp(A.ab[i],B.ab[i],w);at.sunE[k]=lerp(A.e[i],B.e[i],w)}at.mie=lerp(A.mie,B.mie,w);
    // the last shot is a time-lapse: the sun climbs, clouds race
    const tl=Math.max(0,t-T1);const el=t<T1?.13:.13+tl*.030,az=t<T1?-1.18:-1.18+tl*.022;sd.copy(sun(az,el));s.sky.cloudTime=t*.004+tl*.030;s.sky.cloud[0]=lerp(.47,.52,w);const wu=s.w.userData.u;wu.uScat.value.set(lerp(.030,.006,w),lerp(.050,.034,w),lerp(.022,.046,w));wu.uAbsW.value.set(lerp(.5,.42,w),lerp(.22,.07,w),lerp(.42,.045,w));s.grade.exp=lerp(.30,.21,w)};return s},
  mats:async c=>{const s=seaSet(c.e,{waterY:2.6,sun:V(-.3,.85,-.42),abs:[.24,.050,.085],col:[.060,.20,.115],deep:[.012,.050,.030],key:[4.2,4.4,3.3],sunCol:[5.4,5.6,4.0],envTop:[.55,.85,.55],envBot:[.07,.10,.06],surfCol:[2.4,3.0,1.9],caustic:1.0,rays:1.2,volMax:22,shadowSize:9,grade:{exp:.70,bloom:.6}});
   const L=await c.layers([{t:'mud',scale:1.8,tint:[1.6,1.35,.95],rough:.9},{t:'sand',scale:1.6,tint:[.75,.62,.44],rough:.95}]);const F={...flat,h:(x,z)=>flat.h(x,z)-.6};s.F=F;s.scene.add(terrain(c.e,F,{layers:L,near:12,far:120,cx:0,cz:0,n:220,nNear:200,nFar:400,key:'mats',weights:'w.y=smoothstep(.4,.6,nz2);w.x=1.-w.y;'}));
   const r=rng(5);for(let v=0;v<3;v++){const ms=scatter(F,{rand:rng(31+v*5),n:v?150:60,cx:0,cz:-6,w:34,d:30,s:v?[.18,.6]:[.5,1.0],sp:1.3,sink:-.15,vary:.4,accept:(x,y,z)=>Math.hypot(x-.4,z-3.2)>1.5});ms.push(new THREE.Matrix4().compose(V([-1.4,1.9,.1][v],F.h([-1.4,1.9,.1][v],[.3,-.4,-2.2][v])-.05,[.3,-.4,-2.2][v]),new THREE.Quaternion(),V(.95-.1*v,.95-.1*v,.95-.1*v)));const im=imesh(domeGeo(v+2),stroMat(c.e,{wy:-99,k:'m'}),ms.length);s.scene.add(setInstances(im,ms))}
   // streams of oxygen bubbles rising from the mats
   for(let i=0;i<16;i++){const x=(r()-.5)*7,z=1.6-r()*7;s.scene.add(fountain(c.e,{n:46,pos:[x,F.h(x,z)+.5+r()*.4,z],speed:.34,cone:.10,g:-.06,life:7,size:.0125,c0:[.95,1.1,.95],c1:[.95,1.1,.95],turb:.10,rad:.05,streak:0,op:.8,seed:i*7+3,minPx:1.2,floor:-9}))}
   s.scene.add(drift(c.e,{n:2600,box:[8,3.4,8],size:.0055,vel:[.02,.13,0],turb:.05,tf:.5,col:[.9,1,.85],op:.7,minPx:.9}));s.scene.add(drift(c.e,{n:900,box:[7,3,7],size:.0035,vel:[.03,-.01,0],turb:.12,col:[.45,.55,.32],op:.6,seed:7}));return s}},
 shots:[
  {set:'tidal',dur:8.2,fadeIn:1.2,cam:move([[0,[2.6,.62,13.5],[.2,.42,2],40,8],[1,[.9,.50,10.2],[-.3,.50,-2],42,7]],{ease:'lin',shake:.02,freq:.3,aper:.006})},
  {set:'mats',dur:9.3,diss:1.0,cam:move([[0,[1.0,.62,4.6],[-.5,.55,0],44,4.4],[1,[-.35,.95,3.2],[-.2,1.15,-1.6],46,3.6]],{ease:'lin',shake:.03,freq:.3,aper:.006})},
  {set:'tidal',dur:16.5,diss:1.4,cam:move([[0,[-3,.95,15.5],[.8,1.3,-6],40,14],[1,[2.2,3.2,18.5],[0,3.2,-8],46,16]],{ease:'io',shake:.012,freq:.3})},
 ]};
