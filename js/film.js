// Direction layer: chapters are lists of shots; every shot is a pure function of time.
import * as THREE from 'three';
import {clamp,lerp,ease,smooth,rng} from './engine.js';
const V=a=>a.isVector3?a:new THREE.Vector3(...a);
const cr=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3)};
const N1=(x,s)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);const h=n=>{let k=Math.sin(n*127.1+s*311.7)*43758.5453;return k-Math.floor(k)};return lerp(h(i),h(i+1),u)*2-1};
export const wob=(t,s,f=.5)=>N1(t*f,s)*.62+N1(t*f*2.3,s+7)*.28+N1(t*f*5.1,s+13)*.1;
/** Camera move through keys [[u,pos,look,fov?,focus?],...].  o: ease, shake, freq, aper, roll, near, far, ground(field) */
export function move(keys,o={}){const K=keys.map(k=>({u:k[0],p:V(k[1]),l:V(k[2]),f:k[3]??o.fov??35,d:k[4]??o.focus}));
 const e=o.ease==='lin'?x=>x:o.ease==='out'?x=>1-Math.pow(1-x,2.2):o.ease==='in'?x=>Math.pow(x,2):o.ease==='io'?x=>ease(x):x=>lerp(x,x*x*(3-2*x),.6);
 return(u,t)=>{u=e(clamp(u));let i=0;while(i<K.length-2&&u>K[i+1].u)i++;const a=K[Math.max(i-1,0)],b=K[i],c=K[Math.min(i+1,K.length-1)],d=K[Math.min(i+2,K.length-1)];const s=clamp((u-b.u)/((c.u-b.u)||1));
  const q=k=>new THREE.Vector3(cr(a[k].x,b[k].x,c[k].x,d[k].x,s),cr(a[k].y,b[k].y,c[k].y,d[k].y,s),cr(a[k].z,b[k].z,c[k].z,d[k].z,s));const pos=q('p'),look=q('l');
  const sh=o.shake||0;if(sh){const dist=pos.distanceTo(look),fr=o.freq||.45;pos.x+=wob(t,1,fr)*sh;pos.y+=wob(t,2,fr)*sh;pos.z+=wob(t,3,fr)*sh;const k=(o.shakeLook??.35)*sh+dist*.0012*(o.hand??1);look.x+=wob(t,4,fr)*k;look.y+=wob(t,5,fr)*k;look.z+=wob(t,6,fr)*k}
  if(o.field){if(o.rel){pos.y+=o.field.h(pos.x,pos.z);look.y+=o.field.h(look.x,look.z)}else{const g=o.field.h(pos.x,pos.z)+(o.minH??.5);if(pos.y<g)pos.y=g}}
  const foc=b.d!=null?lerp(b.d,c.d??b.d,s):null;
  return{pos,look,fov:lerp(b.f,c.f,s),focus:foc??pos.distanceTo(look),aper:typeof o.aper==='function'?o.aper(u):o.aper??0,roll:(o.roll??0)+(sh?wob(t,9,.3)*.004*(o.hand??1):0),near:o.near,far:o.far,...(o.extra||{})}}}
export class Film{
 constructor(eng,chapters,ctx){this.e=eng;this.ctx=ctx;this.ch=chapters;let t=0;this.shots=[];chapters.forEach((c,i)=>{c.i=i;c.t0=t;let s=0;c.shots.forEach((sh,j)=>{sh.ch=c;sh.j=j;sh.t0=c.t0+s;sh.t1=c.t0+s+sh.dur;s+=sh.dur;this.shots.push(sh)});c.dur=s;t+=s;c.t1=t});this.dur=t;this.live=new Map()}
 chapterAt(t){return this.ch.find(c=>t<c.t1)||this.ch[this.ch.length-1]}
 shotAt(t){return this.shots.find(s=>t<s.t1)||this.shots[this.shots.length-1]}
 key(c,name){return c.id+'/'+name}
 set(sh){return this.live.get(this.key(sh.ch,sh.set))?.set}
 // Building a set: construct, fill the land in slices, compile, then draw it once off-screen so nothing stalls on the cut.
 load(c,name,urgent){const k=this.key(c,name);let L=this.live.get(k);if(!L){L={k,c,name,used:performance.now(),urgent:!!urgent};L.p=(async()=>{const e=this.e;await this.slot(L);const s=await c.sets[name](this.ctx);s.name=k;if(e.q.dens<1)s.scene.traverse(o=>{if(o.isInstancedMesh&&o.count>90)o.count=Math.max(60,Math.round(o.count*e.q.dens))});
   await this.drain(L);if(L.dead){L.set=s;this.drop(L);return s}e.prep(s);await Promise.race([e.r.compileAsync(s.scene,e.camera).catch(()=>{}),new Promise(r=>setTimeout(r,15000))]);
   if(this.doWarm){for(const sh of c.shots.filter(x=>x.set===name).slice(0,2)){await this.slot(L);e.jobs?.length&&await this.drain(L);if(L.dead)break;this.warm(s,sh,L)}}
   if(L.dead){L.set=s;this.drop(L);return s}
   L.set=s;return s})();L.p.catch(e=>{console.error('set failed',k,e);this.live.delete(k);this.onfail?.(k,e)});this.live.set(k,L)}if(urgent){L.urgent=true;this.kick?.()}L.used=performance.now();return L.p}
 async drain(L){const J=this.e.jobs||[];while(J.length){const t0=performance.now(),bud=L?.urgent||!this.busy?60:5;while(J.length&&performance.now()-t0<bud){if(J[0].next().done)J.shift()}await new Promise(r=>setTimeout(r,0))}}
 slot(){return Promise.resolve()}
 warm(s,sh,L){if(this.stopped)return;const c=sh.ch,t=sh.t0+sh.dur*.5,tl=t-c.t0,u=.5;const P=this._warmRT??=this.e.rt(8,8);try{const cam=this.cam(sh,t);s.update?.(tl,u,cam,sh);sh.update?.(s,tl,u,cam);const T=this.e.U.uT.value,wet=this.e.U.uWet.value;this.e.render(s,cam,null,tl+(c.toff??40),P,{});this.e.U.uT.value=T;this.e.U.uWet.value=wet}catch(e){console.warn('warm',s.name,e)}}
 loadChapter(c,urgent){return Promise.all([...new Set(c.shots.map(s=>s.set))].map(n=>this.load(c,n,urgent)))}
 ready(c){return c.shots.every(s=>this.set(s))}
 drop(l){l.set.scene.traverse(o=>{if(o===this.e.skyMesh)return;if(o.geometry&&!o.geometry.userData?.shared)o.geometry.dispose();const ms=o.material?[].concat(o.material):[];ms.forEach(m=>{m.dispose();m.userData.depth?.dispose()});o.userData?.tHN?.dispose();o.skeleton?.dispose?.();if(o.isInstancedMesh)o.dispose()});l.set._env?.dispose();l.set.sunLight?.shadow.map?.dispose();l.set.scene.remove(this.e.skyMesh);if(this.live.get(l.k)===l)this.live.delete(l.k)}
 evict(keep){for(const l of[...this.live.values()])if(!keep(l)){if(l.set)this.drop(l);else{l.dead=true;this.live.delete(l.k)}}}
 cam(sh,t){const u=(t-sh.t0)/sh.dur;return sh.cam(u,t-sh.ch.t0,sh)}
 frame(sh,t,out,opt){const s=this.set(sh);if(!s)return false;const L=this.live.get(this.key(sh.ch,sh.set));L.used=performance.now();const tl=t-sh.ch.t0,u=(t-sh.t0)/sh.dur;const cam=this.cam(sh,t);this.e.U.uWet.value=s.wet??0;s.update?.(tl,u,cam,sh);sh.update?.(s,tl,u,cam);let prev=this.cam(sh,t-1/24);const jump=prev.pos.distanceTo(cam.pos)>cam.pos.distanceTo(cam.look)*.6+5;if(jump)prev=null;this.e.render(s,cam,prev,tl+(sh.ch.toff??40),out,opt);return true}
 // Draw time t. Dissolves render both shots; everything is recomputed from t, so it also runs backwards.
 render(t){t=clamp(t,0,this.dur-1e-4);const sh=this.shotAt(t);const i=this.shots.indexOf(sh);
  let fade=0,fc=[0,0,0];const into=t-sh.t0,left=sh.t1-t;
  if(sh.fadeIn&&into<sh.fadeIn){fade=1-ease(into/sh.fadeIn);fc=sh.fadeInCol||fc}
  if(sh.fadeOut&&left<sh.fadeOut){fade=Math.max(fade,1-ease(left/sh.fadeOut));fc=sh.fadeOutCol||fc}
  const pv=this.shots[i-1],nx=this.shots[i+1];
  if(sh.diss&&into<sh.diss&&pv&&this.set(pv)&&this.set(sh)){ // incoming shot over the tail of the previous one
   this.frame(pv,t,null,{});return this.frame(sh,t,null,{alpha:ease(into/sh.diss),fade,fadeCol:fc})}
  return this.frame(sh,t,null,{fade,fadeCol:fc})}
}
export {clamp,lerp,ease,smooth,rng,V};
