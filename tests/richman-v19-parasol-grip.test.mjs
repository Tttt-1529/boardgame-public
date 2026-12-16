import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelParasolGrip} from '../public/richman/next/angel-parasol-grip.mjs';
import {bindAngelSpiritGesture,sampleAngelSpiritGesture} from '../public/richman/next/angel-spirit-player-gesture.mjs';
import {bindAngelVictoryFinish,sampleAngelVictoryFinish,ANGEL_VICTORY_MS} from '../public/richman/next/angel-victory-finish.mjs';
import {bindAngelRiderGrip} from '../public/richman/next/angel-rider-grip.mjs';
import {createAngelVehicle} from '../public/richman/next/angel-vehicles.mjs';
const role='char-garden';
async function rig(batch=true){
 const b=await readFile(new URL('../public/richman/next/angel-cast/char-garden.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');
 if(batch)batchRigidModel(T,scene,animations);
 const look=name=>scene.getObjectByName(name);
 return {scene,animations,mix:new T.AnimationMixer(scene),hand:look('expressive_hand007'),pivot:look('pivot_parasol'),shaft:look('parasol_shaft')};
}
function palmError({scene,hand,shaft}){
 // Independently measure distance from the rendered hand centre to the
 // *finite* centreline segment of the actual mesh, not to an empty socket.
 scene.updateMatrixWorld(true);
 const handInShaft=shaft.worldToLocal(hand.getWorldPosition(new T.Vector3()));
 return Math.hypot(handInShaft.x,handInShaft.z,Math.max(0,Math.abs(handInShaft.y)-.59));
}
function pose(o){return [...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()];}

test('five actual animated tracks: held through 205 phases in raw and batched GLB, zero drift or shared geometry mutation',async()=>{
 for(const batch of [false,true]){
  const r=await rig(batch),{scene,animations,mix,shaft,pivot,hand}=r;
  scene.position.set(9,2,-1);scene.rotation.set(-.18,.9,.23);scene.scale.set(.65,.83,.78);
  const v=shaft.geometry.attributes.position.array.slice(),grip=bindAngelParasolGrip(T,scene,role),stats={};assert.ok(grip);
  for(const clip of animations){
   mix.stopAllAction();mix.clipAction(clip).reset().play();const samples=[];
   for(let i=0;i<=40;i++){
    mix.setTime(clip.duration*i/40);
    const authored=pose(pivot),finger=pose(hand),old=palmError(r);
    assert.ok(grip.apply());const target=pose(pivot),err=palmError(r);
    assert.ok(err<.019,clip.name+': '+err);assert.deepEqual(pose(hand),finger);
    grip.apply();assert.deepEqual(pose(pivot),target);grip.restore();assert.deepEqual(pose(pivot),authored);
    samples.push({old,err});
   }
   stats[clip.name]=[Math.max(...samples.map(x=>x.old)),Math.max(...samples.map(x=>x.err))].map(n=>+n.toFixed(5));
  }
  assert.ok(stats.Celebrate[0]>.19&&stats.Cast[0]>.12);
  if(batch)console.log('palm-to-axis maximum distance in model units [Z,R1]',JSON.stringify(stats));
  assert.deepEqual(v,shaft.geometry.attributes.position.array);grip.dispose();grip.dispose();
  assert.equal(scene.getObjectByName('garden_seed_handle'),undefined);assert.equal(grip.apply(),false);
 }
});
test('both sides of three actual spirit reactions and victory poses: independent right hand and restored pivot',async()=>{
 const r=await rig(),{scene,pivot}=r,grip=bindAngelParasolGrip(T,scene,role);
 const spirit=bindAngelSpiritGesture(T,scene,role),finish=bindAngelVictoryFinish(scene,role),initial=pose(pivot);
 for(let i=1;i<20;i++){
  for(const kind of ['sun','sprout','fog'])for(const side of [-1,1]){
   const cue={spirit:kind,phase:i/20,target:'g'};
   spirit.apply(sampleAngelSpiritGesture({id:'g',cue,role,side}));grip.apply();assert.ok(palmError(r)<.019);
   grip.restore();spirit.restore();assert.deepEqual(pose(pivot),initial);
  }
  finish.apply(sampleAngelVictoryFinish({role,player:{id:'g'},result:{at:0,winners:['g']},now:i*ANGEL_VICTORY_MS/20}));
  grip.apply();assert.ok(palmError(r)<.019);grip.restore();finish.restore();assert.deepEqual(pose(pivot),initial);
 }
 grip.dispose();
});
test('both real vehicle stow systems retain sole control; speed hides detail, older/missing rigs are skipped',async()=>{
 for(const kind of ['bike','car']){
  const r=await rig(),{scene,pivot}=r;assert.equal(bindAngelParasolGrip(T,scene,'char-fox'),null);
  assert.equal(bindAngelParasolGrip(T,new T.Group(),role),null);
  const c=bindAngelRiderGrip(T,scene,role),grip=bindAngelParasolGrip(T,scene,role,{quality:'speed'});
  const obj=scene.getObjectByName('garden_seed_handle');assert.equal(obj.visible,false);grip.setQuality('standard');assert.equal(obj.visible,true);
  const vehicle=createAngelVehicle(T,{kind});vehicle.setControlFit(role);
  const initial=pose(pivot);grip.apply();grip.restore();
  c.apply({leftHand:vehicle.getControlObject('leftHand'),rightHand:vehicle.getControlObject('rightHand')},1);
  const stowed=pose(pivot);assert.notDeepEqual(stowed,initial);
  assert.equal(grip.apply({riding:true}),false);assert.deepEqual(pose(pivot),stowed);
  c.restore();assert.deepEqual(pose(pivot),initial);grip.apply();assert.ok(palmError(r)<.019);
  grip.dispose();c.dispose();vehicle.dispose();
 }
});
