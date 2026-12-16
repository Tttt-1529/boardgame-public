import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {createAngelEstateSystem} from '../public/richman/next/angel-houses.mjs';
import {createAngelEstateShading} from '../public/richman/next/angel-estate-shading.mjs';
import {applyAngelCharacterLook} from '../public/richman/next/angel-character-look.mjs';
import {angelTransaction,sampleAngelTransactionPose,bindAngelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {cues} from '../public/richman/next/effect-style.mjs';
const world=(key,t=.5)=>{
 const game={mapId:'angel',players:[{id:'g'}],properties:{31:{owner:'g',level:key==='build'?2:0}},
  motion:{kind:'build',serial:19,actor:'g',start:1000,end:1800,fx:{key,tile:31}}};
 return [game,cues(game,1000+Math.floor(t*800))[0]];
};
test('transaction waits for the actual property and serial, with bounded startup and flush to static',()=>{
 for(const code of ['purchase','build']){
  const [g,cue]=world(code),intact=JSON.stringify(g);
  const beat=angelTransaction(g,cue);assert.ok(beat);
  assert.equal(beat.type,code==='purchase'?'deed':'raise');
  assert.equal(beat.tile,31);assert.equal(beat.actor,'g');
  assert.equal(beat.phase,.5);assert.equal(JSON.stringify(g),intact);
  for(const ov of [{id:'other'},{tile:2},{phase:NaN},{phase:1},{phase:-.5},{actor:'x'}])assert.equal(angelTransaction(g,{...cue,...ov}),null);
  assert.equal(angelTransaction(g,cue,{reduced:true}),null);
  assert.equal(angelTransaction(g,cue,{quality:'speed'}),null);
  assert.equal(angelTransaction({...g,mapId:'cloud'},cue).type,beat.type);
  assert.equal(angelTransaction({...g,mapId:'unsupported'},cue),null);
  assert.equal(angelTransaction({...g,players:[{id:'g',bankrupt:true}]},cue),null);
  assert.equal(angelTransaction({...g,properties:{31:{owner:'wrong',level:2}}},cue),null);
  if(code==='build')assert.equal(angelTransaction({...g,properties:{31:{owner:'g'}}},cue),null);
 }
 const [g,c]=world('build'),heights=[0,.26,.52,.70,.77,.92,.99].map(phase=>angelTransaction(g,{...c,phase}).height);
 assert.ok(heights[0]===.76&&heights[2]>heights[0]&&Math.abs(heights[3]-1)<1e-7&&heights[4]<1&&Math.abs(heights.at(-1)-1)<1e-7);
});
test('on the production rig, the folded seam follows the real palm, not a hip socket; rotation doesn’t translate the actor or feet',async()=>{
 for(const role of ['char-courier','char-fox','char-pilot','char-garden']){
  const b=await readFile(new URL('../public/richman/next/angel-cast/'+role+'.glb',import.meta.url));
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');batchRigidModel(T,scene,animations);
  const look=applyAngelCharacterLook(T,scene,role),tx=bindAngelTransaction(T,scene,role);assert.ok(tx);
  const nodes=[],key=n=>n.name.replace(/0\d{2}$/,'');let arm,hand;
  scene.traverse(n=>{
   if(key(n)==='pivot_arm_0')arm=n;
   if(n.isMesh&&['shoe','dress_shoe','rubber_wheel'].includes(key(n)))nodes.push(n);
  });
  hand=arm.children.find(n=>key(n)==='expressive_hand');
  scene.position.set(2,-.1,4);scene.rotation.set(.1,.9,-.2);scene.scale.set(.84,.72,.89);
  const mx=new T.AnimationMixer(scene);mx.clipAction(animations.find(a=>a.name==='Idle')).play();mx.setTime(.25);
  scene.updateMatrixWorld(true);
  const ms=()=>{scene.updateMatrixWorld(true);return nodes.map(y=>y.matrixWorld.toArray());};
  const still=ms(),start=arm.quaternion.toArray();
  for(const type of ['deed','raise']){
   for(const phase of [.1,.23,.5,.75,.95]){
    const beat={type,phase,stage:'test'};
    assert.equal(sampleAngelTransactionPose(beat,role,{riding:true}),null);
    assert.equal(tx.apply(sampleAngelTransactionPose(beat,role)),true);assert.deepEqual(ms(),still);
    if(tx.visible()){
     const paper=scene.getObjectByName('palm-coast-fold');
     const gap=paper.getWorldPosition(new T.Vector3()).distanceTo(hand.getWorldPosition(new T.Vector3()));
     assert.ok(gap<1e-7,role);
    }
    tx.restore();assert.deepEqual(arm.quaternion.toArray(),start);
   }
  }
  tx.dispose();assert.equal(scene.getObjectByName('palm-coast-fold'),undefined);look.dispose();
 }
});
test('only the selected roof and façade animate; bases, exact owner marks, neighbor geometry and batch count stay fixed',()=>{
 const houses=createAngelEstateSystem(T),shades=createAngelEstateShading(T);
 const rows=[{tile:31,x:1,y:0,z:0,scale:1,level:2,color:'#56C9FF'},{tile:32,x:5,y:0,z:0,scale:1,level:4,color:'#FF7769'}];
 const g=houses.build(rows),s=shades.build(rows),calls=g.children.length,before=new Map(),state=new T.Matrix4();
 for(const m of g.children){before.set(m,[m.instanceMatrix.array.slice(),m.instanceColor?.array.slice()]);}
 const oldShade=s.children[0].instanceMatrix.array.slice();
 g.userData.setConstruction(31,.57);s.userData.constructionShade(31);
 const shrunk=s.children[0].instanceMatrix.array;
 assert.notDeepEqual(shrunk,oldShade);
 let changed=0;
 for(const [m,[arr,colors]] of before){
  assert.deepEqual(m.instanceColor?.array,colors);
  for(let i=0;i<m.count;i++){
   const old=arr.slice(i*16,i*16+16);m.getMatrixAt(i,state);
   const move=state.elements.some((v,j)=>Math.abs(v-old[j])>1e-6);
   if(!move)continue;changed++;assert.ok(old[12]<3&&old[13]>.11&&m.name!=='box:plot');
   if(m.name==='box:plaque')assert.ok(old[13]>.17,'base ownership tag must not move');
  }
 }
 assert.ok(changed>35);assert.equal(g.children.length,calls);
 g.userData.setConstruction(null);s.userData.constructionShade(null);
 for(const [m,[arr]] of before)assert.deepEqual(m.instanceMatrix.array,arr);
 assert.deepEqual(s.children[0].instanceMatrix.array,oldShade);
 s.userData.dispose();g.userData.dispose();shades.dispose();houses.dispose();
});
