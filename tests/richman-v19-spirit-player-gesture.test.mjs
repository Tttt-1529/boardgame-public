import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelSpiritGesture,sampleAngelSpiritGesture,presentableAngelEncounter} from '../public/richman/next/angel-spirit-player-gesture.mjs';
import {bindAngelPerformance,sampleAngelPerformance} from '../public/richman/next/angel-performance.mjs';
if(!globalThis.self)globalThis.self=globalThis;
const roles=['courier','fox','pilot','garden'];
const cue={id:'71-0',actor:'hit',spirit:'sun',phase:.545};
const reading=(role,extra={})=>sampleAngelSpiritGesture({cue,id:'hit',role,...extra});
test('same true spirit, four locally authored poses with restrained motion in vehicles',()=>{
 const shots=roles.map(r=>reading(r));assert.equal(new Set(shots.map(s=>s.gesture)).size,4);
 assert.equal(new Set(shots.map(s=>JSON.stringify(s.torso))).size,4);
 assert.equal(new Set(shots.map(s=>JSON.stringify(s.right))).size,4);
 for(const role of roles){
  const p=reading(role,{riding:true});
  assert.ok(p.left.every(x=>x===0)&&p.right.every(x=>x===0),'vehicle controls must not be released by a spirit gesture');
  for(const key of ['sun','fog','sprout'])for(let i=1;i<100;i++){
   const s=reading(role,{cue:{...cue,phase:i*.01,spirit:key}});if(!s)continue;
   assert.ok([...s.left,...s.right,...s.torso].every(v=>Number.isFinite(v)&&Math.abs(v)<1.05));
  }
 }
});
test('target only, no role motion for low motion, non-spirits or competing hit and dice',()=>{
 for(const role of roles){
  assert.equal(reading(role,{id:'spectator'}),null);assert.equal(reading(role,{reduced:true}),null);
  for(const phase of [0,1,NaN])assert.equal(reading(role,{cue:{...cue,phase}}),null);
  for(const spirit of ['fortune','tide','shield'])assert.equal(reading(role,{cue:{...cue,spirit}}),null);
 }
 for(const key of ['dice','launch','trap-hit','block','purchase','victory'])assert.equal(presentableAngelEncounter([{key}],cue),null);
 assert.equal(presentableAngelEncounter([],cue),cue);
});
function bottom(o){
 o.updateWorldMatrix(true,false);
 const vx=new T.Vector3(),data=o.geometry.attributes.position;let min=Infinity;
 for(let i=0;i<data.count;i++)min=Math.min(min,vx.fromBufferAttribute(data,i).applyMatrix4(o.matrixWorld).y);
 return min;
}
for(const role of roles)test(`real ${role} mesh reaction keeps the root/wheels and original soles supported`,async()=>{
 const src=await readFile(new URL('../public/richman/next/angel-cast/char-'+role+'.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength),'');
 batchRigidModel(T,scene,animations);
 const standing=new T.Group();standing.position.set(1.43,.53,-4.6);standing.rotation.y=.57;standing.add(scene);
 const gesture=bindAngelSpiritGesture(T,scene,role);assert.ok(gesture?.slots.slice(1).every(Boolean));
 const clip=animations.find(x=>x.name==='Idle'),mixer=new T.AnimationMixer(scene);
 mixer.clipAction(clip).play();mixer.setTime(.16);
 const nodes=[];scene.traverse(x=>nodes.push(x));const before=nodes.map(x=>x.quaternion.clone());
 const outcome=reading(role);
 assert.ok(gesture.apply(outcome));
 assert.ok(nodes.filter((x,i)=>!x.quaternion.equals(before[i])).length>=2);
 assert.deepEqual(standing.position.toArray(),[1.43,.53,-4.6]);
 assert.ok(scene.quaternion.equals(before[0]));
 if(role==='pilot')assert.equal(gesture.slots[0],false);
 else {
  const driver=bindAngelPerformance(T,scene,role);
  const shoes=nodes.filter(n=>n.isMesh&&/^(dress )?shoe(?:[.]\d{3})?$/.test(n.userData?.name??n.name));
  assert.equal(shoes.length,2);
  for(const q of [.32,.53,.72]){
   if(q!==.32){driver.restore();gesture.restore();gesture.apply(reading(role,{cue:{...cue,phase:q}}));}
   const frame=sampleAngelPerformance(role,{q,phase:'idle',anim:'Idle'});
   const info=driver.apply(frame,{floorY:.53,rootX:1.43,rootZ:-4.6,pathYaw:.57,bodyYaw:.57});
   assert.ok(info.every(x=>x.planted));for(const n of shoes)assert.ok(Math.abs(bottom(n)-.53)<1e-5);
  }
  driver.dispose();
 }
 gesture.restore();nodes.forEach((x,i)=>assert.ok(x.quaternion.equals(before[i])));
});
