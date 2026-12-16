import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {createGame,act,tick,viewFor} from '../public/richman/next/engine.mjs';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelVictoryFinish,sampleAngelVictoryFinish,ANGEL_VICTORY_MS} from '../public/richman/next/angel-victory-finish.mjs';

const roles=['courier','fox','pilot','garden'];
function finalGame(){
 const seats=roles.map((_,i)=>({id:'p'+i,name:'player'+i,avatar:i}));
 let game=createGame({seats,mapId:'angel',mode:'free',settings:{limit:1,talents:false,cards:0},now:39000,seed:13});
 game.players[0].cash+=7300;
 // Last seat completes the final day via an actual turn movement and rules check.
 game.actor='p3';game.turnIndex=3;game.players[3].position=3;game.players[3].nextRoll=1;
 game=act(game,'p3',{type:'roll'},40000);
 for(let i=0;i<15&&game.phase!=='finished';i++){
  if(game.motion)game=tick(game,game.motion.end+1);
  else if(game.pending?.kind==='route')game=act(game,'p3',{type:'direction',target:game.pending.options[0]},41200);
  else if(game.pending?.kind==='arcade')game=act(game,'p3',{type:'arcade',key:'cashout'},41600);
  else game=act(game,'p3',{type:'done'},41700);
 }
 assert.equal(game.phase,'finished');return viewFor(game,'p0');
}

test('only an authoritative final winner gets a bounded scene; loser, old, speed, reduced, missing and bankrupt rejected',()=>{
 const {result,players}=finalGame();const call={result,player:players[0],role:'char-courier',now:result.at+850};
 assert.deepEqual(result.winners,['p0']);assert.ok(sampleAngelVictoryFinish(call));
 for(const diff of [{player:players[1]},{quality:'speed'},{reduced:true},{result:undefined},{now:result.at-1},
  {now:result.at+ANGEL_VICTORY_MS},{player:{...players[0],bankrupt:true}},{result:{...result,at:NaN}},{role:'legacy'}])
  assert.equal(sampleAngelVictoryFinish({...call,...diff}),null);
 const riding=sampleAngelVictoryFinish({...call,riding:true});
 assert.equal(riding.torsoPitch,0);assert.deepEqual(riding.left,[0,0,0]);assert.ok(Math.abs(riding.headPitch)>.01);
});

test('same real batched GLBs and idle frame, different geometry readouts, firm sole/trolley anchors and idempotent restore',async()=>{
 const gestures=new Set();
 const maxAngle=new Map();
 for(const [i,role] of roles.entries()){
  const data=await readFile(new URL('../public/richman/next/angel-cast/char-'+role+'.glb',import.meta.url));
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
  batchRigidModel(T,scene,animations);
  const mixer=new T.AnimationMixer(scene);mixer.clipAction(animations.find(c=>c.name==='Idle')).play();mixer.setTime(.28);
  const controller=bindAngelVictoryFinish(scene,'char-'+role);assert.ok(controller);
  const nodes=new Map(),capture=()=>Array.from(nodes.values()).map(x=>[...x.position.toArray(),...x.quaternion.toArray()]);
  scene.traverse(o=>{const n=String(o.userData?.name??o.name).replace(/[._]?\d{3}$/,'').replaceAll(' ','_');nodes.set(n,o);});
  const body=nodes.get('pivot_performance');
  const brace=role==='pilot'?nodes.get('pivot_trolley'):role==='garden'?body:nodes.get('pivot_leg_-1');
  assert.ok(brace);
  const hold=()=>{scene.updateMatrixWorld(true);return brace.matrixWorld.toArray();};
  const planted=hold(),baseline=capture();
  const input={result:{at:0,winners:['p'+i]},player:{id:'p'+i},role};
  let max=0;
  for(const t of [.18,.27,.41,.58,.77,.92,.9999]){
   const pose=sampleAngelVictoryFinish({...input,now:t*ANGEL_VICTORY_MS});gestures.add(pose.gesture);
   assert.equal(controller.apply(pose),true);assert.deepEqual(hold(),planted,role);
   const changed=capture();assert.equal(controller.apply(pose),true);assert.deepEqual(capture(),changed);
   const arms=[nodes.get('pivot_arm_0'),nodes.get('pivot_arm_1')];
   for(const a of arms)max=Math.max(max,Math.abs(a.rotation.x)+Math.abs(a.rotation.z));
   controller.restore();assert.deepEqual(capture(),baseline,role);
   if(t>.999)assert.ok([...pose.left,...pose.right,...pose.head].every(x=>Math.abs(x)<.001));
  }
  maxAngle.set(role,max);assert.ok(max>.47,role);
  if(role==='garden'||role==='fox')assert.ok(controller.slots.includes('prop'));
 }
 assert.equal(gestures.size,4);assert.equal(maxAngle.size,4);
});
