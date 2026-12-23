import * as THREE from 'three';
import {move,rng} from '../film.js';
import {Atmosphere,newSet,mesh,mat} from '../engine.js';
import {spawn} from '../species.js';
const q=new URLSearchParams(location.search);const nm=q.get('m')||'trex';const L=+(q.get('L')||12),Y=+(q.get('y')||2.6),X=+(q.get('cx')||-.5);
const sun=(az,el)=>new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
const cams={side:[[X,Y,L*1.5],[X,Y,0]],q:[[X+L*.95,Y*1.1,L*.85],[X,Y*.9,0]],back:[[X-L*.9,Y*1.6,L*.8],[X,Y*.8,0]],top:[[X,Y+L*1.5,.01],[X,Y,0]],...(q.get('hc')?{head:(new Function('return '+q.get('hc')))()}:{})};
export default {id:'v',sets:{a:async c=>{const s=newSet({near:.05,far:4000,fog:{density:.00005},grade:{exp:.24,bloom:.2},shadowSize:L});s.sky={sun:sun(+(q.get('az')||.9),+(q.get('el')||.6)),atmo:new Atmosphere(),cloud:null,cirrus:.3};
 const g=new THREE.PlaneGeometry(4000,4000);g.rotateX(-Math.PI/2);s.scene.add(mesh(g,new THREE.MeshStandardMaterial({color:0x6b6258,roughness:.95}),{cast:false}));
 const r=await spawn(c.e,nm);s.scene.add(r.obj);window.RIG=r;if(q.get('pose'))(new Function('r','T',q.get('pose')))(r,THREE);return s}},
 shots:Object.values(cams).map(k=>({set:'a',dur:1,cam:move([[0,k[0],k[1],k[2]||30],[1,k[0],k[1],k[2]||30]])}))};
