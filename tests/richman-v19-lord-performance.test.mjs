import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {act,createGame,legalActions,viewFor} from '../public/richman/next/engine.mjs';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {applyAngelLordCostume} from '../public/richman/next/angel-lord-costume.mjs';
import {bindAngelLordPerformance,sampleAngelLordPerformance} from '../public/richman/next/angel-lord-performance.mjs';

function outgoing(boss,card,blocked=false){
 const now=40000,g=createGame({seats:[{id:'a',name:'A',avatar:0}],mapId:'angel',mode:'challenge',settings:{lord:boss,talents:false,cards:0},now});
 const [a,lord]=g.players;g.actor=lord.id;lord.hand=[card];lord.position=1;a.position=2;a.hand=['reverse'];a.shield=blocked;
 const action=legalActions(g,lord.id).find(x=>x.type==='card'&&x.target===a.id);
 assert.ok(action);
 const committed=act(g,lord.id,action,now);
 return {g,committed,motion:viewFor(committed,a.id).motion};
}

test('only a matching live named authority effect performs; both launch variants, no invented transfer cue',()=>{
 for(const boss of ['doctor','kraken'])for(const card of ['launch','superlaunch']){
  const {motion}=outgoing(boss,card);
  const input={boss,actor:'lord',motion};
  const poses=[.22,.62,.86].map(phase=>sampleAngelLordPerformance({...input,phase}));
  assert.deepEqual(poses.map(x=>x?.stage),['anticipation','contact','recovery']);
  assert.ok(poses[0].torsoPitch<0&&poses[1].torsoPitch>0);assert.ok(Math.abs(poses[2].torsoPitch)<poses[1].torsoPitch);
  for(const pose of poses)assert.equal(pose.serial,motion.serial);
  for(const override of [{actor:'a'},{boss:'bear'},{motion:{...motion,actor:'a'}},{motion:{...motion,target:null}},{motion:{...motion,fx:{...motion.fx,actor:'a'}}},{phase:0},{phase:1},{reduced:true}])
   assert.equal(sampleAngelLordPerformance({...input,phase:.62,...override}),null);
 }
 const {motion,committed,g}=outgoing('doctor','launch',true);
 assert.equal(motion.fx.variant,'blocked');
 assert.equal(committed.players[0].cash,g.players[0].cash);
 const shot={boss:'doctor',actor:'lord',motion};
 assert.equal(sampleAngelLordPerformance({...shot,phase:.579}).stage,'anticipation');
 assert.equal(sampleAngelLordPerformance({...shot,phase:.58}).stage,'contact');
 assert.equal(sampleAngelLordPerformance({...shot,phase:.666}).stage,'recovery');
 const transfer=outgoing('kraken','steal');
 assert.deepEqual(transfer.committed.players[0].hand,[]);assert.equal(transfer.committed.players[0].cash,transfer.g.players[0].cash);
 assert.equal(sampleAngelLordPerformance({boss:'kraken',actor:'lord',motion:transfer.motion,phase:.62}),null);
});

test('native GLBs carry real articulation, no material or mesh mutated each sample, exact neutral restoration',async()=>{
 for(const [boss,file] of [['doctor','courier'],['kraken','fox']]){
  const data=await readFile(new URL('../public/richman/next/angel-cast/char-'+file+'.glb',import.meta.url));
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
  batchRigidModel(T,scene,animations);
  const costume=applyAngelLordCostume(T,scene,{boss});
  const controller=bindAngelLordPerformance(scene,boss);assert.ok(controller);
  const names=boss==='doctor'?['lord-doctor-observatory']:['lord-kraken-crest-left','lord-kraken-crest-right'];
  const props=names.map(n=>scene.getObjectByName(n));
  const before=props.map(o=>[...o.position.toArray(),...o.rotation.toArray()]);
  const surfaces=props.map(o=>o.children.find(x=>x.isMesh));
  assert.ok(surfaces.every(x=>x.geometry.isBufferGeometry));
  const ownership=[];scene.traverse(x=>{if(x.material?.color?.getHexString()==='b5e572')ownership.push(x.material);});assert.ok(ownership.length);
  const {motion}=outgoing(boss,'superlaunch');
  const sample=phase=>sampleAngelLordPerformance({boss,actor:'lord',motion,phase});
  const vectors=()=>{scene.updateMatrixWorld(true);return surfaces.map(x=>{
   const a=x.geometry.attributes.position,i=Math.floor(a.count/3);
   return x.localToWorld(new T.Vector3().fromBufferAttribute(a,i));
  });};
  controller.update(sample(.36));const a=vectors();
  controller.update(sample(.62));const b=vectors();
  assert.ok(a.every((p,i)=>p.distanceTo(b[i])>.18));
  if(boss==='kraken')assert.ok(props.every((o,i)=>o.position.toArray().every((q,j)=>q===before[i][j])));
  const rot=scene.getObjectByName(boss==='doctor'?'lord-doctor-dial':'lord-kraken-back-tidewheel');
  costume.update({phase:.5,active:true});const dial=rot.rotation.z;
  controller.update(sample(.62));assert.equal(rot.rotation.z,dial);
  controller.update(sample(1));assert.deepEqual(props.map(o=>[...o.position.toArray(),...o.rotation.toArray()]),before);
  assert.ok(ownership.every(m=>m.color.getHexString()==='b5e572'&&m.toneMapped===false));
  assert.ok(costume.drawBatches<=16);costume.dispose();
 }
});
