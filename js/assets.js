import * as THREE from 'three';
const base='assets/';const cache=new Map();let done=0,bytes=0;export const progress={cb:null};
const once=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)};
async function get(url){const r=await fetch(base+url);if(!r.ok)throw Error(url+' '+r.status);if(!r.body)return r.blob();const rd=r.body.getReader(),ch=[];for(;;){const{done:d,value}=await rd.read();if(d)break;ch.push(value);bytes+=value.length;progress.cb?.(bytes)}return new Blob(ch,{type:r.headers.get('content-type')||''})}
export const json=u=>once(u,async()=>JSON.parse(await(await get(u)).text()));
// binary models travel as base64 inside JSON, so they are served like any other page file
export const bin=u=>once(u,async()=>{const s=atob(JSON.parse(await(await get(u)).text())),n=s.length,b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=s.charCodeAt(i);return b.buffer});
export const image=u=>once('i'+u,async()=>createImageBitmap(await get(u),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'flipY'}));
export async function tex(u,o={}){return once('t'+u+JSON.stringify(o),async()=>{const im=await image(u);const t=new THREE.Texture(im);t.flipY=false;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;if(o.wrapS)t.wrapS=THREE.RepeatWrapping;t.minFilter=o.nearest?THREE.NearestFilter:THREE.LinearMipmapLinearFilter;t.magFilter=o.nearest?THREE.NearestFilter:THREE.LinearFilter;t.generateMipmaps=!o.nearest;t.anisotropy=o.aniso??8;t.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t})}
// 16-bit heights packed in red (high) and green (low)
export async function height(u){return once('h'+u,async()=>{const im=await createImageBitmap(await get(u),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const p=x.getImageData(0,0,im.width,im.height).data,n=im.width,d=new Float32Array(n*n);for(let i=0;i<n*n;i++)d[i]=(p[i*4]*256+p[i*4+1])/65535;return{n,data:d}})}
