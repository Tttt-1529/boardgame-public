import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {applyAngelFaceSculpt,ANGEL_FACE_PROFILES} from '../public/richman/next/angel-face-sculpt.mjs';

const loader=new GLTFLoader(),root=new URL('../public/richman/next/',import.meta.url);
async function glb(slug,base='angel-cast'){
 const b=await readFile(new URL(base+'/char-'+slug+'.glb',root)),object=await loader.parseAsync(Uint8Array.from(b).buffer,'');
 batchRigidModel(T,object.scene,object.animations);return object;
}
const transforms=node=>[node.position.toArray(),node.quaternion.toArray(),node.scale.toArray()];
const keys=['Cast','Celebrate','Flinch','Idle','Step'];
test('四个生产合批 GLB 使用不同 3D 轮廓，不改嘴部挂点、现有动作和其它实例材质',async()=>{
 const contour=new Set();
 for(const [avatar,slug] of ANGEL_FACE_PROFILES.entries()){
  const {scene,animations}=await glb(slug),clone=scene.clone(true);
  const live=applyAngelFaceSculpt(T,clone,{avatar});
  assert.equal(live.applied,true);assert.equal(live.id,slug);
  assert.equal(live.mouth.name,'expression_mouth'+(avatar===0?'':'00'+avatar));
  const original=scene.getObjectByName(live.mouth.name);
  const sculpt=live.mouth.getObjectByName('angel_face_sculpt');
  assert.ok(sculpt?.children.every(n=>n.geometry.index?.count>100));
  assert.deepEqual(transforms(live.mouth),transforms(original));
  contour.add(Array.from(sculpt.children[0].geometry.attributes.position.array).map(n=>Math.round(n*1e5)).join(','));
  assert.ok(original.children.every(n=>n.visible));
  assert.ok(live.mouth.children.filter(n=>n.isMesh).every(n=>!n.visible));
  assert.deepEqual(animations.map(x=>x.name).sort(),keys);
  const tracked=animations.filter(a=>a.tracks.some(t=>t.name===live.mouth.name+'.scale'));
  assert.deepEqual(tracked.map(t=>t.name).sort(),['Cast','Celebrate','Flinch','Idle']);
  for(const clip of animations){
   const before=new T.AnimationMixer(scene),after=new T.AnimationMixer(clone);
   before.clipAction(clip).play();after.clipAction(clip).play();
   before.setTime(.45);after.setTime(.45);
   assert.deepEqual(transforms(live.mouth),transforms(original),slug+clip.name);
   before.stopAllAction();after.stopAllAction();
  }
  assert.equal(applyAngelFaceSculpt(T,clone,{avatar}).applied,false);
  live.dispose();live.dispose();
  assert.ok(live.mouth.children.every(n=>n.visible));assert.equal(live.mouth.getObjectByName(sculpt.name),undefined);
 }
 assert.equal(contour.size,4);
});
test('阿墨目镜保留两只眨动/注视挂点，眼睛与弧形嵌件未越过近侧帽沿',async()=>{
 const {scene,animations}=await glb('pilot'),p=applyAngelFaceSculpt(T,scene,{avatar:2});
 assert.equal(p.visor,true);
 const eyes=[];scene.traverse(n=>{if(/^actuated_eye_/.test(n.name))eyes.push(n);});
 for(const eye of eyes){
  assert.match(eye.name,/^actuated_eye_[+-]?1002$/);
  const head=eye.parent,opt=eye.getObjectByName('frosted_indicator_lens'),rim=eye.getObjectByName('recessed_visor_rim');
  assert.ok(opt&&rim);const gaze=opt.parent.parent;
  assert.ok(animations.find(n=>n.name==='Step').tracks.some(t=>t.name===gaze.name+'.position'));
  const points=[];
  [opt,rim].forEach(o=>{const coords=o.geometry.attributes.position;
   for(let i=0;i<coords.count;i++)points.push(head.worldToLocal(o.localToWorld(new T.Vector3().fromBufferAttribute(coords,i))));});
  assert.ok(Math.max(...points.map(v=>v.z))<.494);
  assert.ok(Math.max(...points.map(v=>Math.abs(v.x)))<.24);
  assert.ok(eye.children.filter(v=>v.isMesh).every(n=>!n.visible));
 }
 p.dispose();
 for(const eye of eyes)assert.ok(eye.children.filter(n=>n.isMesh).every(n=>n.visible));
});
test('缺少表情挂点的 v1.3 资产安全降级，无额外附件',async()=>{
 const {scene}=await glb('courier','models');const r=applyAngelFaceSculpt(T,scene,{avatar:0});
 assert.equal(r.applied,false);assert.equal(r.mouth,null);
 assert.equal(scene.getObjectByName('angel_face_sculpt'),undefined);
});
