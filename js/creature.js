import * as THREE from 'three';
import * as A from './assets.js';
import {mat,clamp,lerp,smooth} from './engine.js';
const TAU=Math.PI*2;
// ---- model loading --------------------------------------------------------
const geoCache=new Map();
export async function loadGeo(name){if(geoCache.has(name))return geoCache.get(name);const p=(async()=>{
 const buf=await A.bin('crea/'+name+'.json');const dv=new DataView(buf),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));let o=4+hl;const take=(T,n)=>{const a=new T(buf,o,n);o+=Math.ceil(n*T.BYTES_PER_ELEMENT/4)*4;return a};
 const p=take(Uint16Array,h.n*4),n=take(Int8Array,h.n*4),c=take(Uint8Array,h.n*4),si=take(Uint8Array,h.n*4),sw=take(Uint8Array,h.n*4),ix=h.i32?take(Uint32Array,h.t*3):take(Uint16Array,h.t*3);
 const P=new Float32Array(h.n*3),s=h.sz/65535;for(let i=0;i<h.n;i++){P[i*3]=p[i*4]*s+h.lo[0];P[i*3+1]=p[i*4+1]*s+h.lo[1];P[i*3+2]=p[i*4+2]*s+h.lo[2]}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('aC',new THREE.BufferAttribute(c,4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));g.userData.shared=true;
 return{geo:g,h}})();geoCache.set(name,p);return p}
// ---- skin -----------------------------------------------------------------
// aC: x ambient occlusion, y position along the limb/body, z dorsal(1)..ventral(0), w region tag
export function skinMat(eng,o={}){
 return mat(eng,{key:'skin',params:{roughness:o.rough??.62,metalness:0,side:o.side??THREE.FrontSide,...(o.params||{})},physical:o.physical,sunvis:'causticF(vWP)',trans:o.trans,
  vHead:'attribute vec4 aC;varying vec4 vC;varying vec3 vRN;'+(o.vHead||''),noise:o.vNoise??false,vert:'vC=aC;vRN=normal;'+(o.vert||''),
  uniforms:o.uniforms,
  fHead:`varying vec4 vC;varying vec3 vRN;float gH;float gR;vec3 gE;float gK;
   vec3 bumpN(vec3 N,float h,float k){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*k;return normalize(abs(det)*N-g);}
   float scales(vec3 p,float f){vec3 q=p*f;float w=fwidth(q.x)+fwidth(q.y)+fwidth(q.z);float a=1.-smoothstep(.25,1.1,w);if(a<=0.)return .5;vec2 v=voro(q);return mix(.5,smoothstep(.0,.42,v.y-v.x),a);}
   float nzf(vec3 p,float f){vec3 q=p*f;float w=fwidth(q.x)+fwidth(q.y)+fwidth(q.z);return mix(.5,vnoise(q),1.-smoothstep(.4,1.5,w));}
   ${o.fHead||''}`,
  color:`{vec3 p=vOP;float ao=vC.x,s=vC.y,v=vC.z*2.-1.;int tag=int(vC.w*255.+.5);vec3 c=vec3(.4);gH=0.;gR=roughnessFactor0;gE=vec3(0);gK=1.;${o.color||''}
   diffuseColor.rgb=max(c,vec3(0.))*mix(${(o.aoMin??.25).toFixed(2)},1.,ao*ao);}`.replace('roughnessFactor0',(o.rough??.62).toFixed(3)),
  rough:'roughnessFactor=clamp(gR,.03,1.);',normal:`normal=bumpN(normal,gH,gK*${(o.bump??1).toFixed(3)});`,emissive:'totalEmissiveRadiance+=gE;'})}
// ---- rig --------------------------------------------------------------------
export class Rig{
 constructor(src,material,o={}){this.h=src.h;const bs=src.h.bones,by={};this.rest={};this.bones=bs.map(([n,p,pos])=>{const b=new THREE.Bone();b.name=n;by[n]=b;this.rest[n]=new THREE.Vector3(...pos);if(p){const q=this.rest[p];b.position.set(pos[0]-q.x,pos[1]-q.y,pos[2]-q.z);by[p].add(b)}else b.position.set(...pos);b.userData.p0=b.position.clone();return b});this.b=by;
  const m=this.mesh=new THREE.SkinnedMesh(src.geo,material);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;this.root=by[bs[0][0]];m.add(this.root);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(this.bones),new THREE.Matrix4());
  if(material.userData.depth)m.customDepthMaterial=material.userData.depth;this.obj=new THREE.Group();this.obj.add(m);if(o.scale)this.obj.scale.setScalar(o.scale)}
 rot(n,x=0,y=0,z=0){const b=this.b[n];if(b)b.rotation.set(x,y,z,'ZYX')}
 pos(n,x=0,y=0,z=0){const b=this.b[n],p=b.userData.p0;b.position.set(p.x+x,p.y+y,p.z+z)}
 // planar leg solve; F = target of the toe joint in body space, mt = metatarsal pitch, tt = toe pitch
 leg(names,F,mt,tt,bend=1,bodyZ=0,bodyP=null){const[n1,n2,n3,n4]=names,R=this.rest,h=R[n1],k=R[n2],a=R[n3],t=n4?R[n4]:null;
  let hx=h.x,hy=h.y;if(bodyP){const c=Math.cos(bodyZ),s=Math.sin(bodyZ),rx=h.x-bodyP.x0,ry=h.y-bodyP.y0;hx=bodyP.x0+bodyP.dx+rx*c-ry*s;hy=bodyP.y0+bodyP.dy+rx*s+ry*c}
  let ax=F.x,ay=F.y;if(t){const cx=t.x-a.x,cy=t.y-a.y,c=Math.cos(mt),s=Math.sin(mt);ax-=cx*c-cy*s;ay-=cx*s+cy*c}
  const la=Math.hypot(k.x-h.x,k.y-h.y),lb=Math.hypot(a.x-k.x,a.y-k.y);let dx=ax-hx,dy=ay-hy,d=Math.hypot(dx,dy);d=clamp(d,Math.abs(la-lb)+1e-3,(la+lb)*.9995);const base=Math.atan2(dy,dx),q=Math.acos(clamp((la*la+d*d-lb*lb)/(2*la*d),-1,1));const th1=base+q*bend;const kx=hx+Math.cos(th1)*la,ky=hy+Math.sin(th1)*la;const ex=hx+Math.cos(base)*d,ey=hy+Math.sin(base)*d;const th2=Math.atan2(ey-ky,ex-kx);
  const r1=th1-Math.atan2(k.y-h.y,k.x-h.x),r2=th2-Math.atan2(a.y-k.y,a.x-k.x);this.b[n1].rotation.z=r1-bodyZ;this.b[n2].rotation.z=r2-r1;if(n4){this.b[n3].rotation.z=mt-r2;this.b[n4].rotation.z=tt-mt}else this.b[n3].rotation.z=mt-r2}
}
/** Foot path for one leg. ph 0..1; returns dx (relative to neutral), lift, contact 0..1 progress. */
export function step(ph,duty,stride,lift){ph=((ph%1)+1)%1;if(ph<duty){const s=ph/duty;return{x:stride*(.5-s),y:0,s,sw:-1}}const p=(ph-duty)/(1-duty),e=p*p*(3-2*p);return{x:stride*(-.5+e),y:lift*Math.sin(Math.PI*Math.pow(p,.8)),s:-1,sw:p}}
export {TAU};

// ---- fur: tapered hair clumps grown from the skin, skinned with their roots --------------
export function growFur(src,o){const g=src.geo,P=g.attributes.position,N=g.attributes.normal,C=g.attributes.aC,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,ix=g.index;let sd=o.seed||3;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 const nT=ix.count/3,cum=new Float32Array(nT);let tot=0;const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),d=new THREE.Vector3(),e=new THREE.Vector3(),t=new THREE.Vector3(),q=new THREE.Vector3();
 for(let i=0;i<nT;i++){const[i0,i1,i2]=[ix.getX(i*3),ix.getX(i*3+1),ix.getX(i*3+2)];a.fromBufferAttribute(P,i0);b.fromBufferAttribute(P,i1).sub(a);c.fromBufferAttribute(P,i2).sub(a);const ar=b.cross(c).length();const tag=Math.round(C.getW(i0)*255);const w=o.len(a.fromBufferAttribute(P,i0),tag)>0?ar:0;tot+=w*(o.dens?o.dens(a,tag):1);cum[i]=tot}
 const S=o.segs||4,n_=o.n,vN=n_*(S+1)*2,pos=new Float32Array(vN*3),nor=new Float32Array(vN*3),ac=new Uint8Array(vN*4),si=new Uint8Array(vN*4),sw=new Uint8Array(vN*4),idx=new Uint32Array(n_*S*6);let v=0,k=0;
 for(let h=0;h<n_;h++){const x=r()*tot;let lo=0,hi=nT-1;while(lo<hi){const m=lo+hi>>1;if(cum[m]<x)lo=m+1;else hi=m}const i0=ix.getX(lo*3),i1=ix.getX(lo*3+1),i2=ix.getX(lo*3+2);let u=r(),w=r();if(u+w>1){u=1-u;w=1-w}
  a.fromBufferAttribute(P,i0);b.fromBufferAttribute(P,i1);c.fromBufferAttribute(P,i2);q.copy(a).multiplyScalar(1-u-w).addScaledVector(b,u).addScaledVector(c,w);n.set(N.getX(i0),N.getY(i0),N.getZ(i0)).normalize();const tag=Math.round(C.getW(i0)*255);
  const L=o.len(q,tag)*(.6+.7*r());d.copy(n).multiplyScalar(o.lift??.5);o.dir(q,n,e,tag);d.add(e).normalize();t.crossVectors(d,n).normalize();const an=(r()-.5)*2.2;t.applyAxisAngle(d,an);const W=o.width*(.6+.8*r()),st=L/S,b0=v,sh=Math.floor(r()*255);
  e.set((r()-.5),(r()-.5),(r()-.5)).multiplyScalar(o.wild??.25);
  for(let s=0;s<=S;s++){const f=s/S,ww=W*(1-f*f*.92);for(let z=-1;z<=1;z+=2){pos[v*3]=q.x+t.x*ww*z;pos[v*3+1]=q.y+t.y*ww*z;pos[v*3+2]=q.z+t.z*ww*z;nor[v*3]=n.x*.75+d.x*0+t.x*z*.4;nor[v*3+1]=n.y*.75+t.y*z*.4;nor[v*3+2]=n.z*.75+t.z*z*.4;ac[v*4]=Math.round(C.getX(i0)*255);ac[v*4+1]=Math.round(f*255);ac[v*4+2]=sh;ac[v*4+3]=tag;for(let j=0;j<4;j++){si[v*4+j]=SI.array[i0*4+j];sw[v*4+j]=SW.array[i0*4+j]}v++}
   d.add(e.clone().multiplyScalar(.35));d.y-=(o.grav??.35);const dn=d.dot(n);if(dn<.05)d.addScaledVector(n,.05-dn);d.normalize();q.addScaledVector(d,st)}
  for(let s=0;s<S;s++){const i=b0+s*2;idx[k++]=i;idx[k++]=i+1;idx[k++]=i+2;idx[k++]=i+2;idx[k++]=i+1;idx[k++]=i+3}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(nor,3));G.setAttribute('aC',new THREE.BufferAttribute(ac,4,true));G.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));G.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));G.setIndex(new THREE.BufferAttribute(idx,1));G.userData.shared=true;return G}
