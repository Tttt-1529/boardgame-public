import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {applyAngelCharacterLook} from '../public/richman/next/angel-character-look.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {applyAngelPortraitLight} from '../public/richman/next/angel-portrait-light.mjs';

const names=['char-courier','char-fox','char-pilot','char-garden','spirit-sun','spirit-fog','spirit-sprout'];
const l=new GLTFLoader(),base=new URL('../public/richman/next/',import.meta.url);
const meshes=(r)=>{const m=[];r.traverse(n=>{if(n.isMesh)m.push(n);});return m;};

test('生产合批 GLB 局部补光保留原皮肤/衣料、席位准确颜色、绘制拓扑和焦点材质',async()=>{
 for(const [i,id] of names.entries()){
  const data=await readFile(new URL((i<4?'angel-cast/':'models/')+id+'.glb',base));
  const {scene,animations}=await l.parseAsync(Uint8Array.from(data).buffer,'');batchRigidModel(T,scene,animations);
  const clone=scene.clone(true),look=i<4?applyAngelCharacterLook(T,clone,id):null;
  const dress=i<4?applyAngelSeatCostume(T,clone,{avatar:i,color:'#4ACEFF',seatIndex:i}):null;
  const sourceMats=meshes(scene).map(x=>x.material),prior=new Map(meshes(clone).map(o=>[o,o.material]));
  const p=applyAngelPortraitLight(T,clone,{role:id});
  assert.ok(p.count>0&&p.count<prior.size*.43,id+' local size '+p.count);
  assert.equal(meshes(clone).length,prior.size);assert.deepEqual(meshes(scene).map(n=>n.material),sourceMats);
  assert.ok(i>=4?p.stats.spirit:p.stats.skin);
  for(const [o,old] of prior){
   if(o.material===old)continue;
   assert.equal(o.material.color.getHexString(),old.color.getHexString(),o.name+' original pigment');
   assert.equal(o.material.emissive.getHexString(),old.emissive.getHexString(),o.name+' original no glow');
   const shader={uniforms:{},fragmentShader:'#include <lights_fragment_end>'};o.material.onBeforeCompile(shader);
   assert.match(shader.fragmentShader,/reflectedLight.indirectDiffuse\+=diffuseColor.rgb/);
   assert.ok(shader.uniforms.uAngelPortraitBounce.value>0&&shader.uniforms.uAngelPortraitBounce.value<.7);
  }
  for(const [o,old] of prior)if(old.isMeshBasicMaterial){assert.equal(o.material,old);if(o.material.color.getHexString()==='4aceef')assert.equal(o.material.toneMapped,false);}
  p.setQuality('speed');assert.ok([...prior].every(([o,m])=>o.material===m));
  p.setQuality('standard');assert.ok([...prior].some(([o,m])=>o.material!==m));
  p.dispose();p.dispose();assert.ok([...prior].every(([o,m])=>o.material===m));
  dress?.();look?.dispose();
 }
});
test('拒绝陌生角色、朴素席位材料或用户自定义着色补丁，不启动绘制',()=>{
 const node=new T.Group(),head=new T.Group();head.name='pivot_head001';node.add(head);
 const m=new T.MeshStandardMaterial({color:'#FFCCB0'});m.name='雾港_peach';m.onBeforeCompile=()=>{};
 const a=new T.Mesh(new T.BoxGeometry(),m);head.add(a);
 const flag=new T.MeshBasicMaterial({color:'#4ACEFF',toneMapped:false});flag.name='雾港_peach';head.add(new T.Mesh(new T.BoxGeometry(),flag));
 assert.equal(applyAngelPortraitLight(T,node,{role:'char-courier'}).count,0);
 assert.equal(applyAngelPortraitLight(T,node,{role:'unknown'}).count,0);
});
