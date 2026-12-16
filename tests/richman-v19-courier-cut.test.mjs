import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {fitCourierCut} from '../public/richman/next/angel-courier-cut.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {applyAngelCharacterLook} from '../public/richman/next/angel-character-look.mjs';
import {buildExpressiveRig} from '../public/richman/next/angel-expressive-rig.mjs';
import {studioStride} from '../public/richman/next/angel-stride-studio.mjs';
import {bindAngelPerformance} from '../public/richman/next/angel-performance.mjs';
globalThis.self??=globalThis;
const glb=async()=>{
 const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-courier.glb',import.meta.url));
 const raw=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 batchRigidModel(T,raw.scene,raw.animations);
 return raw;
};
const palette=['#56C9FF','#FF7769','#FBD052','#B491FF'];
const layers=o=>['courier-wind-cut','courier-storm-coat'].map(n=>o.getObjectByName(n));
function stats(o){
 let draws=0,triangles=0;
 o.traverseVisible(n=>{
  if(!n.isMesh)return;
  draws++;triangles+=(n.geometry.index??n.geometry.attributes.position).count/3;
 });
 return {draws,triangles};
}
test('two rigid layers only on the original and complete courier GLB; no additions on speed',async()=>{
 const {scene:o}=await glb();
 assert.equal(fitCourierCut(T,new T.Group(),{avatar:0}),null);
 for(const avatar of [1,4,9,11,null])assert.equal(fitCourierCut(T,o,{avatar}),null);
 const initial=stats(o),cut=fitCourierCut(T,o,{avatar:0,quality:'speed'});
 assert.deepEqual(stats(o),initial);
 cut.setQuality('standard');
 assert.equal(fitCourierCut(T,o,{avatar:0}),null);
 assert.equal(stats(o).draws,initial.draws+2);
 assert.equal(stats(o).triangles,initial.triangles+cut.triangles);
 assert.ok(cut.triangles<=3150);
 for(const m of layers(o)){
  assert.ok(m.geometry.boundingSphere.radius>0);
  for(const name of ['position','normal','color'])assert.ok(m.geometry.attributes[name].array.every(Number.isFinite));
  assert.equal(m.material.vertexColors,true);assert.equal(m.material.transparent,false);
 }
 cut.setQuality('speed');assert.deepEqual(stats(o),initial);
 cut.setQuality('clear');assert.equal(stats(o).draws,initial.draws+2);
 let freed=0;
 for(const m of layers(o))for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>freed++);
 cut.dispose();cut.dispose();assert.equal(freed,4);assert.deepEqual(stats(o),initial);
});
test('same four owner colours and pips; rear mark beyond mail roll, no seat edits after cleanup',async()=>{
 const {scene:o}=await glb();
 for(const [i,color] of palette.entries()){
  const release=applyAngelSeatCostume(T,o,{avatar:0,seatIndex:i,color});
  const band=o.getObjectByName('angel_seat_wearable');
  const [front,back]=band.children.filter(m=>m.name==='seat_mark_'+(i+1));
  const origin=back.position.clone(),before=front.position.clone();
  const cut=fitCourierCut(T,o,{avatar:0});
  assert.deepEqual(front.position,before);
  assert.equal(band.userData.color,color.toLowerCase());
  assert.equal(front.children.length,3+i);assert.equal(back.children.length,3+i);
  assert.ok(band.children.some(n=>n.isMesh&&n.material.color.getHexString()===color.slice(1).toLowerCase()));
  const roll=o.getObjectByName('rear_mail_roll');
  roll.geometry.computeBoundingBox();roll.updateMatrix();
  const z=roll.geometry.boundingBox.clone().applyMatrix4(roll.matrix).min.z;
  assert.ok(origin.z>z&&back.position.z<z-.01);
  cut.dispose();assert.deepEqual(back.position,origin);release();
 }
});
test('forehead and turned-down collar keep both eyes and the mouth line unobstructed',async()=>{
 const {scene:o}=await glb();
 const cut=fitCourierCut(T,o,{avatar:0});
 const head=o.getObjectByName('pivot_head');
 const ray=new T.Raycaster(),point=new T.Vector3(),dir=new T.Vector3();
 for(let i=-2;i<=2;i++){
  head.rotation.y=i*.27;head.rotation.x=i*.063;head.rotation.z=i*.036;
  o.updateMatrixWorld(true);
  for(const [x,y,z] of [[-.13,.057,.272],[.13,.057,.272],[0,-.166,.28]]){
   point.set(x,y,z).applyMatrix4(head.matrixWorld);
   dir.set(0,0,1).transformDirection(head.matrixWorld);ray.set(point,dir);
   assert.equal(ray.intersectObjects(layers(o),false).length,0);
  }
 }
 cut.dispose();
});
test('same original pivot animation and measured soles before and after the remount',async()=>{
 const {scene:o,animations}=await glb(),sibling=o.clone(true);
 const act=[],foot=[];
 for(const [i,root] of [o,sibling].entries()){
  const look=applyAngelCharacterLook(T,root,'char-courier','standard',i===0?null:0);
  const rig=buildExpressiveRig(T,root),driver=bindAngelPerformance(T,root,'courier');
  const mixer=new T.AnimationMixer(root),clip=animations.find(x=>x.name==='Step');
  mixer.clipAction(clip).play();const entries=[],samples=[];
  for(let t=0;t<=60;t++){
   const walk=studioStride(0,t/60);driver.restore();mixer.setTime(walk.pos.stridePhase*clip.duration);
   driver.apply(walk.stance,{rootX:0,rootZ:0,floorY:0,scale:1,pathYaw:0,bodyYaw:0});
   rig.apply({yaw:Math.sin(t)*.42,nod:.21*Math.cos(t),tilt:.025,gaze:.1,lid:1,wink:0,brow:0,mouthX:1,mouthY:1});
   root.updateMatrixWorld(true);
   if(i){
    const [hair,coat]=layers(root);
    assert.equal(hair.parent.name,'pivot_head');assert.equal(coat.parent.name,'pivot_performance');
    assert.deepEqual(hair.matrixWorld.elements,hair.parent.matrixWorld.elements);
    assert.deepEqual(coat.matrixWorld.elements,coat.parent.matrixWorld.elements);
   }
   for(const n of ['pivot_head','pivot_performance','expressive_hand','expressive_hand001','snap_messenger_silk'])entries.push(...root.getObjectByName(n).matrixWorld.elements);
   for(const n of ['shoe','shoe001'])samples.push(...root.getObjectByName(n).matrixWorld.elements);
  }
  driver.dispose();look.dispose();act.push(entries);foot.push(samples);
 }
 assert.deepEqual(act[0],act[1]);assert.deepEqual(foot[0],foot[1]);
});
