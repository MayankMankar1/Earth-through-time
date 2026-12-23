// Small helpers shared by the chapters.
import * as THREE from 'three';
import {rng,lerp,clamp,smooth} from './engine.js';
import {fb,vn,scatter} from './terrain.js';
export const sun=(az,el)=>new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const at=(field,x,z,s=1,r=0,dy=0)=>new THREE.Matrix4().compose(V(x,field.h(x,z)+dy,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),r),V(s,s,s));
export {rng,lerp,clamp,smooth,fb,vn,scatter};
// Place a rig on the ground: heading in radians (0 = +X), returns the body-local ground function used by the leg solver.
export function place(rig,field,x,z,head,scale=1,sink=0){const y=field?field.h(x,z):0;rig.obj.position.set(x,y-sink,z);rig.obj.rotation.set(0,head,0);rig.obj.scale.setScalar(scale);rig.obj.updateMatrixWorld();const c=Math.cos(head),s=Math.sin(head);return(lx,lz)=>{const wx=x+(lx*c+lz*s)*scale,wz=z+(-lx*s+lz*c)*scale;return field?(field.h(wx,wz)-y+sink)/scale:0}}
