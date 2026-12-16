import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {ANGEL_ALIAS_CAST,applyAngelAliasCostume} from '../public/richman/next/angel-alias-costume.mjs';
globalThis.self??=globalThis;
test('four tabletop accessories use batched original paint and metals, never lose silhouettes or small print in Standard',async()=>{
 const sources=new Map();
 for(const role of ANGEL_ALIAS_CAST){
  if(sources.has(role.id))continue;
  const bytes=await readFile(new URL('../public/richman/next/angel-cast/'+role.id+'.glb',import.meta.url));
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');batchRigidModel(T,scene,animations);sources.set(role.id,scene);
 }
 const a=[];
 for(const role of ANGEL_ALIAS_CAST){
  const scene=sources.get(role.id).clone(true),w=applyAngelAliasCostume(T,scene,role.avatar);
  const groups=[w.head,w.body];const meshes=groups.flatMap(x=>x.children);
  assert.ok(meshes.length>0&&meshes.length< (role.avatar===11?12:11));
  assert.ok(groups.every(g=>g.children.some(x=>x.visible)));
  const faces=gm=>gm.index?gm.index.count/3:gm.getAttribute('position').count/3;
  const tris=meshes.reduce((sum,x)=>sum+faces(x.geometry),0);
  const vertexColors=new Set(),finishes=new Set();
  for(const o of meshes){
   assert.ok(o.material.vertexColors);
   const col=o.geometry.getAttribute('color'),m=o.material;
   assert.ok(col&&m.color.getHex()===0xffffff);
   for(let i=0;i<col.count;i++)vertexColors.add([col.getX(i),col.getY(i),col.getZ(i)].map(v=>v.toFixed(3)).join(','));
   finishes.add(m.roughness+':'+m.metalness);
  }
  assert.ok(vertexColors.size>=5&&finishes.has('0.44:0.29')&&finishes.has('0.75:0'));
  w.setQuality('speed');
  assert.ok(groups.every(g=>g.children.some(x=>x.visible)));
  assert.ok(meshes.filter(x=>x.visible).reduce((sum,x)=>sum+faces(x.geometry),0)<tris);
  w.setQuality('standard');assert.ok(meshes.every(x=>x.visible));
  const saved=meshes[0].geometry;let disposed=0;saved.addEventListener('dispose',()=>disposed++);
  w.dispose();assert.equal(disposed,1);
  a.push(meshes.length);
 }
 assert.ok(a.reduce((sum,x)=>sum+x,0)<=28);
});
