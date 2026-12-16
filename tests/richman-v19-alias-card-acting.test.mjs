import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelAliasCardActing,composeAngelAliasCardFace,sampleAngelAliasCardActing} from '../public/richman/next/angel-alias-card-acting.mjs';
import {buildExpressiveRig,expressiveFace} from '../public/richman/next/angel-expressive-rig.mjs';
import {applyAngelAliasCostume} from '../public/richman/next/angel-alias-costume.mjs';
import {findAngelCardHands} from '../public/richman/next/angel-card-stage.mjs';
globalThis.self??=globalThis;
const ids=[4,9,11];
const shapes=['mirror-glance','ledger-stamp','compass-present'];
test('alias card actors have smooth, different accents, while perf, reduced, riding and interruption opt out',()=>{
 for(const [x,id] of ids.entries()){
  const at=(t,opts)=>sampleAngelAliasCardActing(id,t,opts);
  assert.equal(at(0),null);assert.equal(at(1),null);
  assert.equal(at(.39).gesture,shapes[x]);
  for(const phase of [.03,.20,.48,.84]){
   assert.equal(at(phase).phase,phase);
   for(const opts of [{reduced:true},{quality:'speed'},{riding:true},{interrupted:true}])assert.equal(at(phase,opts),null);
  }
  assert.deepEqual([.15,.43,.76].map(p=>at(p).stage),['prepare','present','settle']);
  assert.ok(at(.026).left.every(v=>Math.abs(v)<.002));
  assert.ok(at(.939).right.every(v=>Math.abs(v)<.002));
  for(let i=26;i<939;i++){
   const v=at(i/1000),w=at((i+1)/1000);
   for(const k of ['left','right'])assert.ok(v[k].every((x,i)=>Math.abs(x-w[k][i])<.07));
  }
 }
 for(const id of [0,1,6,7,10,12])assert.equal(sampleAngelAliasCardActing(id,.465),null);
 const lefts=ids.map(id=>sampleAngelAliasCardActing(id,.18).left.map(v=>v.toFixed(2)).join(','));
 assert.equal(new Set(lefts).size,3);
});
test('real 3D hand anchors actually move, the feet do not, and rig state is restored exactly',async()=>{
 const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-courier.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 batchRigidModel(T,scene,animations);
 for(const id of ids){
  const o=scene.clone(true);const look=applyAngelAliasCostume(T,o,id);
  const rig=bindAngelAliasCardActing(o,id),face=buildExpressiveRig(T,o);
  const mix=new T.AnimationMixer(o);
  const clip=animations.find(x=>x.name==='Cast');mix.clipAction(clip).setLoop(T.LoopOnce,1).play();
  const hands=findAngelCardHands(o),foot=[];
  o.traverse(x=>{if(/pivot_leg_-?1(?:[._]?0\d{2})?$/.test(x.name))foot.push(x);});
  assert.equal(hands.length,2);assert.equal(foot.length,2);assert.ok(rig&&face);
  for(const t of [.15,.43,.76]){
   mix.setTime(t*clip.duration);const pose=sampleAngelAliasCardActing(id,t);
   const anchors=hands.map(h=>h.getWorldPosition(new T.Vector3())),planted=foot.map(h=>h.getWorldPosition(new T.Vector3()));
   face.apply(composeAngelAliasCardFace(expressiveFace(),pose));
   assert.ok(rig.apply(pose));assert.ok(rig.apply(pose));
   const distances=hands.map((x,i)=>x.getWorldPosition(new T.Vector3()).distanceTo(anchors[i]));
   assert.ok(t<.7?distances[pose.side]>.08:Math.max(...distances)>.015);
   foot.forEach((x,i)=>assert.ok(x.getWorldPosition(new T.Vector3()).distanceTo(planted[i])<1e-8));
   rig.restore();face.apply(expressiveFace());
   hands.forEach((x,i)=>assert.ok(x.getWorldPosition(new T.Vector3()).distanceTo(anchors[i])<1e-8));
  }
  look.dispose();
 }
});
