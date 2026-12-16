import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {staticIslandPaletteParts,staticIslandParts} from '../public/richman/next/angel-board-static-props.mjs';
function summarize(entries){
 const bins=new Map(),box=new T.Box3(),v=new T.Vector3();
 let triangles=0;
 for(const {geometry:g,material:m,matrix:a} of entries){
  const n=g.index?.count??g.getAttribute('position').count,p=g.getAttribute('position'),c=g.getAttribute('color');
  for(let i=0;i<n;i++){
   const ix=g.index?.getX(i)??i;box.expandByPoint(v.fromBufferAttribute(p,ix).applyMatrix4(a));
   const color=m.vertexColors&&c?[c.getX(ix),c.getY(ix),c.getZ(ix)]:m.color.toArray();
   const k=[m.type,m.roughness,m.metalness,m.clearcoat,m.clearcoatRoughness,m.ior,...color.map(x=>+x.toFixed(5))].join(':');
   bins.set(k,(bins.get(k)??0)+1);
  }
  triangles+=n/3;
 }
 return {bins,triangles,min:box.min.toArray(),max:box.max.toArray()};
}
test('real Angel miniatures keep every indexed color, finish, triangle count and local measure when statically combined',async()=>{
 globalThis.self??=globalThis;
 let removed=0;
 for(const id of ['build-bank','build-news','landmark-flowerbed','tile-supply','landmark-lighthouse']){
  const b=await readFile(new URL('../public/richman/next/models/'+id+'.glb',import.meta.url));
  const {scene:model,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');
  const actor={model,animations},original=staticIslandParts(T,actor),current=staticIslandPaletteParts(T,actor),a=summarize(original.entries),n=summarize(current.entries);
  assert.equal(a.triangles,n.triangles,id);assert.equal(current,staticIslandPaletteParts(T,actor),id);
  assert.deepEqual(a.bins,n.bins,id);
  for(const k of ['min','max'])assert.ok(a[k].every((q,i)=>Math.abs(q-n[k][i])<2e-6),id);
  removed+=current.stats.paletteCollapsed;
 }
 assert.ok(removed>=8,removed);
});
test('retain moving, mapped and translucent surfaces, and only share color where the lacquer roughness is the same',()=>{
 const deck=new T.Group();
 const opts=[{color:0xff0000},{color:0x00ff00},{color:0x0000ff,clearcoat:.3},{color:0xaaaaaa,transparent:true},{color:0xaaaaaa,map:new T.Texture()}];
 opts.forEach((v,i)=>{const g=new T.BoxGeometry();g.clearGroups();const m=new T.Mesh(g,new T.MeshPhysicalMaterial({roughness:.55,...v}));m.position.x=i;deck.add(m);});
 const shape=staticIslandPaletteParts(T,{model:deck,animations:[]});
 assert.equal(shape.stats.paletteCollapsed,1);assert.equal(shape.stats.output,4);
 assert.ok(shape.entries.some(x=>x.material.clearcoat===.3));assert.ok(shape.entries.some(x=>x.material.transparent));assert.ok(shape.entries.some(x=>x.material.map));
 assert.equal(staticIslandPaletteParts(T,{model:deck,animations:[new T.AnimationClip('Idle',1,[])]}).stats.paletteCollapsed,0);
});
