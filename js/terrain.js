import * as THREE from 'three';
import {mat,mesh,clamp,lerp,smooth} from './engine.js';
// Height field sampled from an erosion-simulated map, with procedural detail added near the camera.
export class Field{
 constructor(src,o={}){Object.assign(this,{size:4000,amp:600,y0:0,ox:0,oz:0,mirror:true},o);this.N=src.n;this.d=src.data;this.mod=o.mod}
 raw(u,v){const N=this.N;const w=x=>{x=x%2;if(x<0)x+=2;return x>1?2-x:x};u=w(u)*(N-1.001);v=w(v)*(N-1.001);const i=u|0,j=v|0,f=u-i,g=v-j,d=this.d,k=j*N+i;const sf=f*f*(3-2*f),sg=g*g*(3-2*g);const a=d[k]+(d[k+1]-d[k])*f,b=d[k+N]+(d[k+N+1]-d[k+N])*f;return a+(b-a)*g}
 h(x,z){let y=this.raw((x-this.ox)/this.size+.5,(z-this.oz)/this.size+.5)*this.amp+this.y0;if(this.mod)y=this.mod(x,z,y);return y}
 normal(x,z,e=1){const a=this.h(x+e,z)-this.h(x-e,z),b=this.h(x,z+e)-this.h(x,z-e);return new THREE.Vector3(-a,2*e,-b).normalize()}
}
// value noise on the CPU, matching nothing in particular
const hsh=(i,j)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function vn(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hsh(i,j),hsh(i+1,j),u),lerp(hsh(i,j+1),hsh(i+1,j+1),u),v)}
export function fb(x,y,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*vn(x,y);const t=x*.8+y*.6;y=(-x*.6+y*.8)*2.03;x=t*2.03;a*=.5}return s}
export function warpGrid(n,near,far,p=3.2){const a=new Float32Array(n);for(let i=0;i<n;i++){const u=i/(n-1)*2-1,s=Math.abs(u);a[i]=Math.sign(u)*(near*s+(far-near)*Math.pow(s,p))}return a}
export function terrain(eng,field,o={}){
 const n=o.n||300,g=warpGrid(n,o.near||30,o.far||field.size*.5,o.pow||3.4),cx=o.cx||0,cz=o.cz||0;
 const P=new Float32Array(n*n*3),Nn=new Float32Array(n*n*3),SV=new Float32Array(n*n);
 const H=new Float32Array(n*n),M=512,nd=new Uint8Array(M*M*4),ex=o.nExt||field.size,hh=new Float32Array(M*M);
 const geo=new THREE.BufferGeometry();const aP=new THREE.BufferAttribute(P,3),aN=new THREE.BufferAttribute(Nn,3),aS=new THREE.BufferAttribute(SV,1);geo.setAttribute('position',aP);geo.setAttribute('normal',aN);geo.setAttribute('aSun',aS);
 const idx=new Uint32Array((n-1)*(n-1)*6);let q=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if((i+j)&1){idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d}else{idx[q++]=a;idx[q++]=c;idx[q++]=d;idx[q++]=a;idx[q++]=d;idx[q++]=b}}
 geo.setIndex(new THREE.BufferAttribute(idx,1));
 const tHN=new THREE.DataTexture(nd,M,M);tHN.minFilter=THREE.LinearMipmapLinearFilter;tHN.magFilter=THREE.LinearFilter;tHN.generateMipmaps=true;tHN.wrapS=tHN.wrapT=THREE.MirroredRepeatWrapping;tHN.anisotropy=eng.aniso;
 // the land's own coarse map, used for its long shadows
 const hq=(x,z)=>{const u=clamp(((x-field.ox)/ex+.5)*M,0,M-1.001),v=clamp(((z-field.oz)/ex+.5)*M,0,M-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*M+i,a=hh[k]+(hh[k+1]-hh[k])*f,b=hh[k+M]+(hh[k+M+1]-hh[k+M])*f;return a+(b-a)*g};
 (eng.jobs??=[]).push((function*(){
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const x=cx+g[i],z=cz+g[j],k=j*n+i;H[k]=field.h(x,z);P[k*3]=x;P[k*3+1]=H[k];P[k*3+2]=z}yield}
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const k=j*n+i,i0=Math.max(i-1,0),i1=Math.min(i+1,n-1),j0=Math.max(j-1,0),j1=Math.min(j+1,n-1);const dx=(H[j*n+i1]-H[j*n+i0])/(g[i1]-g[i0]),dz=(H[j1*n+i]-H[j0*n+i])/(g[j1]-g[j0]),l=1/Math.hypot(dx,1,dz);Nn[k*3]=-dx*l;Nn[k*3+1]=l;Nn[k*3+2]=-dz*l}if(j%8===0)yield}
  for(let j=0;j<M;j++){for(let i=0;i<M;i++)hh[j*M+i]=field.h((i/M-.5)*ex+field.ox,(j/M-.5)*ex+field.oz);yield}
  const e=ex/M;for(let j=0;j<M;j++){for(let i=0;i<M;i++){const a=hh[j*M+Math.min(i+1,M-1)]-hh[j*M+Math.max(i-1,0)],b=hh[Math.min(j+1,M-1)*M+i]-hh[Math.max(j-1,0)*M+i],l=1/Math.hypot(a,2*e,b),k=(j*M+i)*4;nd[k]=(-a*l*.5+.5)*255;nd[k+1]=(-b*l*.5+.5)*255;nd[k+2]=0;nd[k+3]=255}if(j%16===0)yield}
  SV.fill(1);if(o.sun&&o.sun.y<.6){const s=o.sun,hl=Math.hypot(s.x,s.z),sx=s.x/hl,sz=s.z/hl,ty=s.y/hl;for(let k=0;k<n*n;k++){const x=P[k*3],z=P[k*3+2],y=H[k]+(o.svLift??1);let v=1,st=o.svStep||18;for(let t=st;t<(o.svDist||3500);t+=st,st*=1.17){const d=y+ty*t-hq(x+sx*t,z+sz*t);v=Math.min(v,.5+d/(t*.045+(o.svSoft??2)));if(v<=0){v=0;break}}SV[k]=clamp(v);if(k%512===0)yield}}
  aP.needsUpdate=aN.needsUpdate=aS.needsUpdate=true;tHN.needsUpdate=true})());
 const L=o.layers,un={tHN:{value:tHN},uHNs:{value:new THREE.Vector3(1/ex,field.ox,field.oz)},...(o.uniforms||{})};
 let decl='',samp='';
 L.forEach((l,i)=>{un['tA'+i]={value:l.a};un['tN'+i]={value:l.n};un['uL'+i]={value:new THREE.Vector4(1/(l.scale||4),l.sat??1,l.rough??1,l.bump??1)};un['uC'+i]={value:new THREE.Vector3(...(l.tint||[1,1,1]))};
  decl+=`uniform sampler2D tA${i},tN${i};uniform vec4 uL${i};uniform vec3 uC${i};\n`;
  samp+=`if(w[${i}]>.004){vec3 c;vec3 nn;float ht;layer(tA${i},tN${i},uL${i},uC${i},${l.tri?'true':'false'},c,nn,ht);float ww=w[${i}]*(.25+ht);acc+=c*ww;nac+=nn*ww;rac+=uL${i}.z*ww;tw+=ww;}\n`});
 const m=mat(eng,{key:'terrain'+(o.key||''),uniforms:un,sunvis:'vSV*causticF(vWP)'+(o.sunvis?'*'+o.sunvis:''),noise:o.vNoise??false,
  vHead:'attribute float aSun;varying float vSV;varying vec3 vNg;'+(o.vHead||''),vert:'vSV=aSun;vNg=normal;'+(o.vert||''),
  fHead:`varying float vSV;varying vec3 vNg;uniform sampler2D tHN;uniform vec3 uHNs;${decl}${o.fHead||''}
   vec3 gN;float gRough;vec3 gEmi;
   void tap(sampler2D A,sampler2D N,vec2 uv,out vec3 c,out vec3 n){vec4 a=texture2D(A,uv);c=a.rgb*a.rgb;n=texture2D(N,uv).rgb;}
   void layer(sampler2D A,sampler2D N,vec4 L,vec3 tint,bool tri,out vec3 c,out vec3 nw,out float ht){
    vec3 p=vWP*L.x;vec3 c1,n1,c2,n2;float m=smoothstep(.3,.7,vnoise(vec3(vWP.xz*.09,1.)));vec3 ng=gN;
    if(tri&&ng.y<.86){vec3 b=pow(abs(ng),vec3(5.));b/=b.x+b.y+b.z;vec3 cx,nx,cy,ny,cz,nz;tap(A,N,p.zy,cx,nx);tap(A,N,p.xz,cy,ny);tap(A,N,p.xy,cz,nz);c=cx*b.x+cy*b.y+cz*b.z;
      vec3 tn=vec3(0.,(nx.y-.5),(nx.x-.5))*b.x+vec3((ny.x-.5),0.,-(ny.y-.5))*b.y+vec3((nz.x-.5),(nz.y-.5),0.)*b.z;nw=tn*2.;ht=nx.z*b.x+ny.z*b.y+nz.z*b.z;
      vec3 cb,nb;tap(A,N,p.zy*.21+.3,cb,nb);vec3 cb2,nb2;tap(A,N,p.xy*.21+.3,cb2,nb2);c*=mix(vec3(1.),(cb*b.x+cb2*(b.z+b.y))*3.2+.35,.55);}
    else{tap(A,N,p.xz,c1,n1);tap(A,N,(RM2*p.xz)*.37+.4,c2,n2);c=mix(c1,c2,m);vec3 n=mix(n1,n2,m);ht=n.z;nw=vec3(n.x-.5,0.,-(n.y-.5))*2.;vec3 c3,n3;tap(A,N,(RM2*RM2*p.xz)*.043,c3,n3);c*=.55+c3*(.45/max(dot(c3,vec3(.33)),.02))*.6+.18;}
    float l=dot(c,vec3(.33));c=mix(vec3(l),c,L.y)*tint;nw*=L.w;}`,
  color:`{vec2 huv=(vWP.xz-uHNs.yz)*uHNs.x+.5;vec2 hn=texture2D(tHN,huv).rg*2.-1.;vec3 far=vec3(hn.x,sqrt(max(1.-dot(hn,hn),.01)),hn.y);float vd=distance(vWP,cameraPosition);gN=normalize(mix(normalize(vNg),far,smoothstep(${(o.nNear||20).toFixed(1)},${(o.nFar||160).toFixed(1)},vd)));
   float slope=1.-gN.y;float hgt=vWP.y;float nz=fbm3(vec3(vWP.xz*.011,3.));float nz2=fbm3(vec3(vWP.xz*.09,7.));vec4 w=vec4(1.,0.,0.,0.);gEmi=vec3(0.);
   ${o.weights||''}
   vec3 acc=vec3(0),nac=vec3(0);float rac=0.,tw=0.;${samp}
   vec3 alb=acc/tw;vec3 nd=nac/tw;gRough=rac/tw;
   float fadeN=1.-smoothstep(150.,900.,vd)*.6;gN=normalize(gN+(nd-gN*dot(nd,gN))*fadeN);
   ${o.post||''}
   alb*=mix(1.,.42,uWet);gRough=mix(gRough,gRough*.35,uWet);
   diffuseColor.rgb=alb;}`,
  rough:'roughnessFactor=clamp(gRough,.04,1.);',normal:'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',emissive:'totalEmissiveRadiance+=gEmi;'});
 const me=mesh(geo,m,{noCull:true,cast:o.cast??true});me.userData.tHN=tHN;return me;
}
// scatter helper: returns instance matrices on the field
export function scatter(field,o){const r=o.rand,out=[],m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),s=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);let tries=0;
 while(out.length<o.n&&tries++<o.n*12){let x,z;if(o.ring){const a=r()*6.2832,d=Math.pow(r(),o.pow||.5)*(o.ring[1]-o.ring[0])+o.ring[0];x=o.cx+Math.cos(a)*d;z=o.cz+Math.sin(a)*d}else{x=o.cx+(r()-.5)*o.w;z=o.cz+(r()-.5)*(o.d||o.w)}
  const y=field.h(x,z),nn=field.normal(x,z,o.eps||1);if(o.accept&&!o.accept(x,y,z,nn,r))continue;const sc=lerp(o.s[0],o.s[1],Math.pow(r(),o.sp||1));p.set(x,y+(o.sink||0)*sc,z);q.setFromUnitVectors(up,o.align?up.clone().lerp(nn,o.align).normalize():up);q2.setFromAxisAngle(up,r()*6.2832);q.multiply(q2);if(o.lean){q2.setFromEuler(new THREE.Euler((r()-.5)*o.lean,0,(r()-.5)*o.lean));q.multiply(q2)}s.set(sc,sc*lerp(1-(o.vary||0),1+(o.vary||0),r()),sc);out.push(m.clone().compose(p,q,s))}
 return out}
export function setInstances(im,ms){im.count=ms.length;ms.forEach((m,i)=>im.setMatrixAt(i,m));im.instanceMatrix.needsUpdate=true;return im}
