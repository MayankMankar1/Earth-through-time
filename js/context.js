import * as THREE from 'three';
import * as A from './assets.js';
import {setPlates} from './planet.js';
// Assets shared by many chapters.
export async function makeContext(eng){
 const T=eng.tex={};const ctx={e:eng,A,tex:T};
 const lay=async n=>{const[a,b]=await Promise.all([A.tex(`tex/${n}_a.jpg`,{aniso:eng.aniso}),A.tex(`tex/${n}_n.jpg`,{aniso:eng.aniso})]);return{a,n:b}};
 ctx.layer=n=>ctx['_l'+n]??=lay(n);
 ctx.layers=async defs=>Promise.all(defs.map(async d=>({...await ctx.layer(d.t),...d})));
 const[pj,id,land,day,night,cloud,moon,wn]=await Promise.all([A.json('plates.json'),A.tex('earth/plate_id.png',{nearest:true}),A.tex('earth/plate_land.png',{wrapS:true,clamp:true}),A.tex('earth/day.jpg',{clamp:true,wrapS:true}),A.tex('earth/night.jpg',{clamp:true,wrapS:true}),A.tex('earth/clouds.jpg',{clamp:true,wrapS:true}),A.tex('tex/moon.jpg',{clamp:true,wrapS:true}),A.tex('tex/water_n.jpg')]);
 T.waterN=wn;T.moon=moon;setPlates(pj,{id,land,day,night,cloud,moon});
 return ctx}
