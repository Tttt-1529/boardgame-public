import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {sampleAngelDiceThrow,bindAngelDiceThrow,ANGEL_DICE_RELEASE} from '../public/richman/next/angel-dice-throw.mjs';
import {makeAngelDiceStage,DICE_NORMALS} from '../public/richman/next/angel-dice-stage.mjs';
import {cues} from '../public/richman/next/effect-style.mjs';
const roles=['char-courier','char-fox','char-pilot','char-garden'];
test('hands use the actual open palm with no offset in the supports; reduced/vehicle/missing authority do not pose',async()=>{
 const game={mapId:'angel',motion:{kind:'dice',serial:38,actor:'a',start:0,end:1000,fx:{key:'dice',values:[4,2,5]}}};
 const accepted=cues(game,143)[0];
 for(const role of roles){
  const data=await readFile(new URL('../public/richman/next/angel-cast/'+role+'.glb',import.meta.url)),{scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
  batchRigidModel(T,scene,animations);
  const ctrl=bindAngelDiceThrow(T,scene,role),all=[];
  scene.traverse(n=>{if(n.isMesh&&/^(?:shoe|dress_shoe|rubber_wheel)\d*$/.test(n.name))all.push(n);});
  const feet=()=>{scene.updateMatrixWorld(true);return all.map(o=>o.matrixWorld.toArray());};
  scene.position.set(1,.2,1);scene.scale.set(.92,1.02,.82);scene.rotation.y=.46;
  const bind=feet(),pose=sampleAngelDiceThrow(game,accepted,role);
  assert.equal(pose.stage,'throw');assert.ok(pose.wrist< -1.65);assert.deepEqual(ctrl.apply(pose),ctrl.apply(pose));
  assert.deepEqual(feet(),bind);ctrl.restore();assert.deepEqual(feet(),bind);
  for(const opt of [{riding:true},{reduced:true},{quality:'speed'}])assert.equal(sampleAngelDiceThrow(game,accepted,role,opt),null);
  assert.equal(sampleAngelDiceThrow(game,{...accepted,id:'stale'},role),null);
 }
});
test('palm starts three dice visibly together, grows to separated final cubes with the existing values and ground; absent/off-frame source falls back',()=>{
 const camera=new T.OrthographicCamera(-12,12,8,-8,.1,100);
 camera.position.set(0,16,22);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 for(const x of [-5,0,5])for(const faces of [[2],[4,6],[1,4,5]]){
  const populate=makeAngelDiceStage(T),launch={x:x-.58,y:1.54,z:.33},frame={camera,x,y:0,z:0,faces,launch};
  const gather=populate({...frame,phase:.07});assert.equal(gather.length,faces.length);
  assert.ok(gather.every(p=>p.fromPalm&&p.visible&&p.scale<=.37&&p.y===launch.y));
  assert.ok(Math.abs(gather[0].x-launch.x)<.35);
  const untrusted=populate({...frame,launch:{...launch,x:40},phase:.08});
  assert.ok(untrusted.every(p=>!p.fromPalm&&!p.visible));
  for(const phase of [ANGEL_DICE_RELEASE,.26,.41,.56,.90]){
   const row=populate({...frame,phase});
   assert.ok(row.every(p=>new T.Vector3(p.x,p.y,p.z).project(camera).toArray().every(v=>Number.isFinite(v)&&Math.abs(v)<1)));
   if(phase>.8)for(const [i,p] of row.entries()){
    const normal=new T.Vector3(...DICE_NORMALS[faces[i]-1]).applyQuaternion(p.rotation);
    assert.ok(normal.y>.999&&p.y>=p.ground+p.clearance&&p.scale>=1);
   }
  }
  assert.ok(populate({...frame,phase:0,reduced:true}).every(p=>!p.fromPalm&&p.read&&p.visible));
 }
});
