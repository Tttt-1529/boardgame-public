import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelBrush,brushMotion} from '../public/richman/next/angel-brush.mjs';
import {bindAngelPerformance} from '../public/richman/next/angel-performance.mjs';
import {studioStride} from '../public/richman/next/angel-stride-studio.mjs';
import {angelCastBodyScale} from '../public/richman/next/angel-cast-fit.mjs';
globalThis.self??=globalThis;
async function rig(){
 const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-fox.glb',import.meta.url));
 const raw=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 batchRigidModel(T,raw.scene,raw.animations);
 return raw;
}
test('fox uses a low trailing silhouette mounted on the true rear pivot in both quality tiers',async()=>{
 const {scene}=await rig(),pose=new T.Vector3();
 scene.scale.set(...angelCastBodyScale(1));
 for(const q of ['standard','speed']){
  const tail=bindAngelBrush(T,scene,1,{quality:q});
  scene.updateWorldMatrix(true,true);
  const bb=new T.Box3(),g=tail.mesh.geometry;
  for(let i=0;i<g.attributes.position.count;i++)bb.expandByPoint(tail.mesh.getVertexPosition(i,pose).applyMatrix4(tail.mesh.matrixWorld));
  assert.equal(tail.mesh.parent,scene.getObjectByName('pivot_scarf_tail'));
  assert.ok(bb.max.y<.85&&bb.min.y>.28);assert.ok(bb.max.x>.90&&bb.min.z<-.90);
  assert.equal(g.index.count/3,q==='standard'?896:256);
  tail.apply(null,true);assert.equal(tail.mesh.visible,false);
  assert.equal(tail.mesh.parent.children.filter(m=>m.visible).length,2);
  tail.dispose();
 }
});
test('bend carries differential fox-tail yaw, but other cutting rigs and endpoints do not inherit it',()=>{
 const p={q:.64,step:2,anim:'Step'};
 const a=brushMotion(1,p,{turn:.83}),b=brushMotion(1,p,{turn:-.83});
 assert.ok(a.tailYaw<0&&b.tailYaw>0);assert.notEqual(a.fan,b.fan);
 for(const key of ['rise','flick','pitch','roll','lift','swing'])assert.equal(a[key],b[key]);
 for(const alias of [5,8])assert.equal(brushMotion(alias,p,{turn:.83}).tailYaw,undefined);
 for(const q of [0,1])assert.equal(brushMotion(1,{...p,q},{turn:1}).tailYaw,0);
 for(const opt of [{riding:true},{reduced:true}])assert.equal(brushMotion(1,p,{turn:.83},opt),null);
});
test('251 authored studio phases: actual posterior clearance, support and conservative closed hood distance',async()=>{
 const {scene,animations}=await rig(),body=new T.Group();body.add(scene);scene.scale.set(...angelCastBodyScale(1));
 const brush=bindAngelBrush(T,scene,1),contacts=bindAngelPerformance(T,scene,'fox');
 const mixer=new T.AnimationMixer(scene),step=animations.find(c=>c.name==='Step');mixer.clipAction(step).play();
 const hood=scene.getObjectByName('hood_outer'),w=new T.Vector3(),u=new T.Vector3();
 hood.geometry.computeBoundingBox();
 const middle=hood.geometry.boundingBox.getCenter(u.clone()),radius=hood.geometry.boundingBox.getSize(u.clone()).multiplyScalar(.5);
 let floor=Infinity,crest=-Infinity,ratio=Infinity;
 for(let i=0;i<=250;i++){
  const {pos,motion,stance,body:pose}=studioStride(1,i/250);
  contacts.restore();mixer.setTime(pos.stridePhase*step.duration);
  const squash=pose.squash*.38;
  body.position.y=stance.rootLift;body.rotation.set(pose.pitch,0,pose.roll);
  body.scale.set(1+squash*.42,1-squash,1+squash*.42);
  const feet=contacts.apply(stance,{floorY:0,rootX:0,rootZ:0,pathYaw:0,bodyYaw:0,scale:1});
  assert.ok(feet.some(f=>f.planted));brush.apply(motion);
  body.updateMatrixWorld(true);
  for(let k=0;k<brush.mesh.geometry.attributes.position.count;k++){
   brush.mesh.getVertexPosition(k,w).applyMatrix4(brush.mesh.matrixWorld);
   floor=Math.min(floor,w.y);crest=Math.max(crest,w.y);
   hood.worldToLocal(u.copy(w)).sub(middle).divide(radius);
   ratio=Math.min(ratio,u.length());
  }
 }
 assert.ok(floor>.06&&crest<1.37,JSON.stringify({floor,crest}));
 assert.ok(ratio>1.5);
 console.log('FOX',JSON.stringify({floor,crest,ratio,samples:251}));
 contacts.dispose();brush.dispose();
});
