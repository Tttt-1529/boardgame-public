import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {createGame,act,viewFor} from '../public/richman/next/engine.mjs';
import {cues} from '../public/richman/next/effect-style.mjs';
import {sampleLordToss,bindLordToss} from '../public/richman/next/angel-lord-toss.mjs';
import {applyAngelLordCostume} from '../public/richman/next/angel-lord-costume.mjs';
import {applyAngelCharacterLook} from '../public/richman/next/angel-character-look.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {PAWN_KEYS} from '../public/richman/next/angel-rig-roles.mjs';
import {angelCastBodyScale} from '../public/richman/next/angel-cast-fit.mjs';
import {makeAngelDiceStage,DICE_NORMALS} from '../public/richman/next/angel-dice-stage.mjs';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelParasolGrip} from '../public/richman/next/angel-parasol-grip.mjs';
const bosses=['doctor','kraken','bear','moon'];
function clock(boss){
 const game=createGame({seats:[{id:'seat',avatar:0,name:'test'}],mapId:'angel',mode:'challenge',settings:{lord:boss,cards:0,market:'online'},now:0});
 game.actor='lord';game.turnIndex=1;
 Object.assign(game.players[1],{nextRoll:5,hand:[]});
 const g=viewFor(act(game,'lord',{type:'roll'},1000),'seat');
 assert.equal(g.motion.end-g.motion.start,1030);
 assert.equal(g.players[1].color.toUpperCase(),'#B5E572');
 return {g,p:g.players[1],cue:t=>cues(g,1000+1030*t)[0]};
}
const cam=new T.OrthographicCamera(-11,11,7,-7,.1,100);
cam.position.set(0,18,18.64);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
test('a real public lord turn is required: stale cues, aliases, bankruptcy, speed/reduced and vehicle do not enter the rig',()=>{
 const {g,p,cue}=clock('moon'),c=cue(.1);
 assert.equal(sampleLordToss(g,p,c,{side:1}).side,-1);
 for(const opts of [{riding:true},{quality:'speed'},{reduced:true}])assert.equal(sampleLordToss(g,p,c,opts),null);
 for(const part of [{mapId:'harbor'},{mode:'free'},{actor:'seat'},{motion:null},{motion:{...g.motion,kind:'effect'}}])assert.equal(sampleLordToss({...g,...part},p,c),null);
 for(const part of [{bankrupt:true},{vehicle:2},{id:'seat'},{boss:'harbor'},{avatar:1}])assert.equal(sampleLordToss(g,{...p,...part},c),null);
 for(const part of [{id:891},{key:'launch'},{actor:'seat'},{phase:1},{phase:NaN}])assert.equal(sampleLordToss(g,p,{...c,...part}),null);
 assert.equal(bindLordToss(T,new T.Group(),'moon'),null);
});
test('four counter-gestures still differ at mid throw; entry and recovery are neutral, reverse sampling is deterministic',()=>{
 const signatures=new Set();
 for(const boss of bosses){
  const {g,p,cue}=clock(boss),at=t=>sampleLordToss(g,p,cue(t)),snapshot=JSON.stringify(g);
  for(const t of [0,.96,.999]){
   const q=at(t);
   assert.ok([q.arm,q.other,q.head,...q.props].flat().every(v=>Math.abs(v)<1e-7));
  }
  const q=at(.49);signatures.add([q.other[2],q.arm[2],q.head[0],q.face.lid].map(v=>v.toFixed(1)).join('/'));
  for(let step=1,prev=at(0);step<=990;step++){
   const cur=at(step*.001);
   for(const id of ['arm','other','head'])for(let i=0;i<3;i++)assert.ok(Math.abs(cur[id][i]-prev[id][i])<.047);
   prev=cur;
  }
  assert.deepEqual(q,at(.49));assert.equal(JSON.stringify(g),snapshot);
 }
 assert.equal(signatures.size,4);
});
for(const boss of bosses)test(boss+': visible cube on the final GLB glove; no foot drift, hand swap or residue after exit',async()=>{
 const {g,p,cue}=clock(boss),role=PAWN_KEYS[p.avatar],avatar=p.avatar-4;
 const data=await readFile(new URL('../public/richman/next/angel-cast/'+role+'.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 batchRigidModel(T,scene,animations);
 scene.scale.set(...angelCastBodyScale(p.avatar));scene.position.set(.6,.1,.3);scene.rotation.y=.24;
 applyAngelSeatCostume(T,scene,{avatar,color:p.color,seatIndex:1});
 applyAngelCharacterLook(T,scene,role,'standard');
 const lord=applyAngelLordCostume(T,scene,{boss,color:p.color}),rig=bindLordToss(T,scene,boss),parasol=bindAngelParasolGrip(T,scene,role);
 assert.ok(rig&&lord);if(boss==='moon')assert.ok(parasol);
 const hands=[],feet=[],nodes=[];
 scene.traverse(n=>{
  if(n.isMesh&&/^expressive_hand/.test(n.name))hands.push(n);
  if(n.isMesh&&/^(shoe|dress_shoe|rubber_wheel)/.test(n.name))feet.push(n);
  if(/^(pivot_head|pivot_arm|lord-)/.test(n.name))nodes.push(n);
 });
 assert.equal(hands.length,2);assert.ok(feet.length>0);
 const io=()=>nodes.map(n=>n.quaternion.toArray());
 const fixed=()=>{scene.updateMatrixWorld(true);return feet.map(n=>n.matrixWorld.toArray());};
 const before=fixed(),stage=makeAngelDiceStage(T);
 for(const side of [-1,1])for(const t of [.056,.074,.096,.123,.14,.19,.24,.38,.52,.8,.97,.14]){
  lord.update({phase:t,active:true});const neutral=io();
  const pose=sampleLordToss(g,p,cue(t),{side}),launch=rig.apply(pose);
  assert.deepEqual(rig.apply(pose),launch);
  if(parasol)assert.ok(parasol.apply({riding:false}));
  assert.deepEqual(fixed(),before);
  const hand=hands[pose.side===1?1:0],bounds=new T.Box3().setFromObject(hand,true);
  const input={camera:cam,x:side<0?2:-2,z:0,y:0,faces:g.motion.values,phase:t};
  const [slot]=stage({...input,launch});
  assert.ok(slot.fromPalm&&slot.visible);assert.equal(slot.value,5);
  if(t<=.14){
   assert.ok(Math.abs(slot.y-.442*slot.scale-bounds.max.y)<1e-6);
   assert.ok(Math.abs(slot.x-bounds.getCenter(new T.Vector3()).x)<.015);
   assert.ok(Math.abs(slot.z-bounds.getCenter(new T.Vector3()).z)<.015);
   assert.ok(Math.abs(1-slot.rotation.w)<1e-8);
  }else if(t>=.52){
   const expected=makeAngelDiceStage(T)(input)[0];
   for(const key of ['x','y','z','scale'])assert.ok(Math.abs(slot[key]-expected[key])<1e-6);
   if(t>=.72)assert.ok(new T.Vector3(...DICE_NORMALS[4]).applyQuaternion(slot.rotation).y>.99999);
  }
  parasol?.restore();rig.restore();assert.deepEqual(io(),neutral);assert.deepEqual(fixed(),before);
 }
});
test('opposite-side throw rises before crossing, then rejoins normal landing; camera fallback preserves the ordinary throw',()=>{
 const input={camera:cam,x:-1,z:0,y:0,faces:[3],phase:.218},launch={x:-1.68,y:1.4,z:0,rested:true};
 const [r]=makeAngelDiceStage(T)({...input,launch});
 assert.equal(r.x,launch.x);assert.ok(r.y>2);
 const [out]=makeAngelDiceStage(T)({...input,launch:{...launch,x:65}});
 const [original]=makeAngelDiceStage(T)(input);
 assert.deepEqual(out,original);
});
