import * as THREE from 'three';
import {move,smooth,clamp,lerp,ease} from '../film.js';
import {planetSet} from '../planet.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export default {id:'epilogue',title:'Today',date:'Now',period:'4.54 billion years on',ma:[0,0],toff:70,
 sets:{
  night:async c=>{const s=planetSet(c.e,{near:.005,far:100,sunDir:V(.55,.18,-.82).normalize(),sunCol:[4,3.8,3.5],state:{ma:0,modern:1,seaGrow:0,cloudAmt:.42,lights:1.15,rotY:3.55,starsK:.8,sunK:1},grade:{exp:.72,bloom:.75,vig:.6,con:1.15,sat:1.1}});s.update=t=>{s.S.rotY=3.75+t*.0055;s.S.cloudRot=t*.004};return s},
  far:async c=>{const s=planetSet(c.e,{near:.05,far:4000,sunDir:V(-.72,.22,.66).normalize(),sunCol:[4,3.8,3.5],state:{ma:0,modern:1,seaGrow:0,cloudAmt:.46,lights:0,rotY:1.2,starsK:1,sunK:0,b2Moon:1},grade:{exp:.55,bloom:.5,vig:.6,con:1.16,sat:1.1}});s.update=t=>{s.S.rotY=3.55+(t-14)*.010;s.S.cloudRot=t*.012;s.pu.uB2.value.set(26,3.4,-40,.273);s.pu.uB2Dir.value.set(-.4,0,1).normalize()};return s}},
 shots:[
  {set:'night',dur:15.6,fadeIn:1.8,cam:move([[0,[-.55,.72,1.75],[.35,.38,0],40],[1,[-.20,.80,1.85],[.42,.36,0],40]],{ease:'lin'})},
  {set:'far',dur:30.4,diss:2.4,fadeOut:3.2,cam:(u,t)=>{const k=ease(clamp(u*1.02));const d=lerp(2.75,1,0)*Math.pow(150/2.75,Math.pow(k,1.25));return{pos:V(-.18*d*.4,.10*d,d),look:V(lerp(0,d*.035,k),lerp(0,.045*d,k),0),fov:38,near:.2,far:4000}}},
 ]};
