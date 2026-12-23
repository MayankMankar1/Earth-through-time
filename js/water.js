import * as THREE from 'three';
import {mat,mesh} from './engine.js';
import {LUTMAP} from './glsl.js';
import {warpGrid} from './terrain.js';
// Open water: directional wave spectrum, Fresnel sky reflection, depth-based absorption, shoreline foam.
export function water(eng,o={}){
 const n=o.n||260,g=warpGrid(n,o.near||40,o.far||6000,3.4),cx=o.cx||0,cz=o.cz||0,y=o.y||0;const P=new Float32Array(n*n*3),D=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=cx+g[i],z=cz+g[j];P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z;D[k]=o.field?y-o.field.h(x,z):200}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*n*3).map((_,i)=>i%3===1?1:0),3));geo.setAttribute('aDep',new THREE.BufferAttribute(D,1));
 const idx=new Uint32Array((n-1)*(n-1)*6);let q=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d}geo.setIndex(new THREE.BufferAttribute(idx,1));
 const u={uAmpW:{value:o.amp??.3},uLen:{value:o.len??22},uDirW:{value:o.dir??.6},uAbsW:{value:new THREE.Vector3(...(o.abs||[.35,.09,.06]))},uScat:{value:new THREE.Vector3(...(o.scat||[.006,.03,.034]))},uFoam:{value:o.foam??.5},uChop:{value:o.chop??1},tWN:{value:eng.tex.waterN},tLutW:eng.U.tLut,uCloudRef:{value:new THREE.Vector3(...(o.cloudRef||[0,0,0]))},uOver:{value:o.over??0},uSmooth:{value:o.smooth??.06},uRain:{value:o.rain??0},uSkyMul:{value:o.skyMul??1},tPlanar:{value:null},uPlanar:{value:0},uSpeed:{value:o.speed??1}};
 const WV=`uniform float uAmpW,uLen,uDirW,uChop,uSpeed;
  vec3 gw(vec2 p,float t,out vec3 nrm,int N,float dmp){vec3 o=vec3(0);vec2 sl=vec2(0);float J=0.;float L=uLen,A=uAmpW;for(int i=0;i<N;i++){float fi=float(i);float a=uDirW+(hash11(fi*3.7+1.)-.5)*2.2*(.35+fi*.05);vec2 d=vec2(cos(a),sin(a));float k=6.2832/L;float w=sqrt(9.81*k)*uSpeed;float ph=k*dot(d,p)-w*t+hash11(fi*9.1)*6.28;float c=cos(ph),s=sin(ph);float am=A*dmp;o+=vec3(d.x*c*am*.75*uChop,s*am,d.y*c*am*.75*uChop);sl+=d*k*am*c;J+=k*am*s;L*=.74;A*=.735;}nrm=vec3(-sl.x,1.,-sl.y);nrm.y=1.-J*.75*uChop;return o;}`;
 const m=mat(eng,{key:'water',uniforms:u,params:{transparent:true,roughness:.05,metalness:0,color:0x000000,side:o.side??THREE.FrontSide},
  vHead:WV+'attribute float aDep;varying float vDep;varying vec2 vP0;varying float vHt;',
  vert:`{vec3 nn;vP0=position.xz;float dc=distance(position.xz,cameraPosition.xz);float dm=smoothstep(-.1,1.8,aDep)*(1.-smoothstep(900.,4000.,dc)*.7);vec3 of=gw(position.xz,uT,nn,12,dm);transformed+=of;vDep=aDep+of.y;vHt=of.y;}`,
  fHead:LUTMAP+WV+`varying float vDep;varying vec2 vP0;varying float vHt;uniform sampler2D tWN,tLutW,tPlanar;uniform vec3 uAbsW,uScat,uCloudRef;uniform float uFoam,uOver,uSmooth,uRain,uSkyMul,uPlanar;vec3 wN;float wA;vec3 wC;
   float rip(vec2 p){vec2 i=floor(p);vec2 f=fract(p)-.5;float s=0.;float h=hash12(i);float t=fract(uT*1.3+h);vec2 c=(hash22(i+floor(uT*1.3+h)*7.)-.5)*.5;float r=length(f-c);return sin((r-t*.45)*60.)*exp(-pow((r-t*.45)*16.,2.))*(1.-t);}`,
  color:`{vec3 V=normalize(cameraPosition-vWP);float dist=distance(cameraPosition,vWP);vec3 nn;gw(vP0,uT,nn,16,smoothstep(-.1,1.8,vDep)*(1.-smoothstep(900.,4000.,dist)*.6));
    vec2 q=vWP.xz;vec2 w1=texture2D(tWN,q*.043+uT*vec2(.011,.007)*uSpeed).xy-.5,w2=texture2D(tWN,(RM2*q)*.13-uT*vec2(.016,-.019)*uSpeed).xy-.5,w3=texture2D(tWN,(RM2*RM2*q)*.41+uT*vec2(-.03,.027)*uSpeed).xy-.5;float fine=1.-smoothstep(30.,260.,dist);
    nn=normalize(nn);nn.xz+=(w1*.55+w2*.45*mix(.4,1.,fine)+w3*.35*fine)*uSmooth*10.*(.35+.65*uChop);
    if(uRain>0.&&dist<60.){float e=.02;float a=rip(q*2.),b=rip((q+vec2(e,0.))*2.),c=rip((q+vec2(0.,e))*2.);float a2=rip(q*3.3+5.),b2=rip((q+vec2(e,0.))*3.3+5.),c2=rip((q+vec2(0.,e))*3.3+5.);nn.xz-=vec2(b-a+b2-a2,c-a+c2-a2)*2.4*uRain*(1.-smoothstep(20.,60.,dist));}
    nn=normalize(nn);if(dot(nn,V)<.02)nn=normalize(nn+V*(.02-dot(nn,V)));wN=nn;
    float F=.02+.98*pow(1.-max(dot(nn,V),0.),5.);F*=1.-.35*smoothstep(200.,3000.,dist);
    vec3 R=reflect(-V,nn);R.y=abs(R.y);R=normalize(vec3(R.x,max(R.y,.015),R.z));vec3 sky=texture2D(tLutW,dirToLut(R,uSunDir)).rgb*uSkyMul;sky=mix(sky,uCloudRef,uOver);
    float cr=fbm2(R.xz/(R.y+.15)*1.6+uT*.004);sky*=.8+.45*cr;
    if(uPlanar>.5){vec2 suv=gl_FragCoord.xy/vec2(textureSize(tPlanar,0))/2.;vec4 pl=texture2D(tPlanar,vec2(suv.x,1.-suv.y)+nn.xz*.06);}
    float ns=max(dot(nn,normalize(uSunDir+V)),0.);float al=mix(.0009,.004,smoothstep(50.,2000.,dist));float D=al/(3.1416*pow(ns*ns*(al-1.)+1.,2.));vec3 spec=uSunCol*.16*min(D,900.)*F*max(uSunDir.y+.15,0.)*(1.-uOver)*.5;
    float vd=max(vDep,0.)/max(V.y,.12);vec3 T=exp(-uAbsW*vd);float a=1.-dot(T,vec3(.3333));
    float sss=max(vHt/max(uAmpW*2.,.05),0.);vec3 sc=uScat*(uSunCol*.055*(1.-uOver)+sky*.9+.02*uCloudRef)*(1.+sss*1.6+3.*sss*pow(max(dot(-V,uSunDir),0.),3.));
    float fo=0.;if(uFoam>0.){float sh=smoothstep(.85,.0,vDep+.25*sin(uT*.6+q.x*.05))*smoothstep(-.12,.03,vDep);float n=texture2D(tWN,q*.21+uT*.02).x*.6+fbm2(q*2.1+uT*.12)*.7;fo=sh*smoothstep(.45,.85,n+sh*.35);float cap=smoothstep(.75,1.25,vHt/max(uAmpW*1.9,.02))*smoothstep(.5,.85,n)*uChop;fo=max(fo,cap*.8)*uFoam;}
    vec3 foc=vec3(.75)*(uSunCol*.22*max(uSunDir.y+.06,.05)*(1.-uOver)+sky*.6+uCloudRef*.5);
    wC=mix(sc*a*(1.-F)+sky*F+spec,foc,fo);wA=clamp(max(a*(1.-F)+F,fo),0.,1.)*smoothstep(-.02,.04,vDep);wC/=max(wA,.02);}`,
  out:`outgoingLight=wC;diffuseColor.a=wA;`});
 const me=mesh(geo,m,{cast:false,receive:false,noCull:true});me.renderOrder=5;me.userData.u=u;return me;
}
