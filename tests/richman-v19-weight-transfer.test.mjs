import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleAngelWeightTransfer as weight,addAngelWeightTransfer as add} from '../public/richman/next/angel-weight-transfer.mjs';
import {sampleAngelPerformance as stance} from '../public/richman/next/angel-performance.mjs';
import {sampleWalk} from '../public/richman/next/movement.mjs';
const terminal={final:true,turn:0};
const footPose={step:3,phase:'contact',anim:'Step',q:.5,land:0,progress:.5,lookYaw:0};
const e=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
test('pre-brace blends across the actual movement endpoint, then releases with no persistent tilt',()=>{
 for(const role of ['courier','fox','garden','pilot']){
  const moving=weight(role,{...footPose,q:.999999},terminal);
  const onDeck=weight(role,{...footPose,q:1,land:0,phase:'settle'},terminal);
  assert.equal(moving.phase,'brace');assert.equal(onDeck.phase,'catch');
  e(moving.pitch,onDeck.pitch);e(moving.drop,onDeck.drop);
  const rebound=weight(role,{...footPose,q:1,land:.55,phase:'settle'},terminal);
  assert.ok(rebound.pitch<0);
  const rest=weight(role,{...footPose,q:1,land:1,phase:'idle'},terminal);
  assert.deepEqual([rest.phase,rest.pitch,rest.drop,rest.arms],['',0,0,0]);
 }
});
test('the corner braces toward the actual route and has room to replant',()=>{
 for(const lookYaw of [-1.1,1.1]){
  const left=weight('fox',{...footPose,q:.67,lookYaw},{turn:-lookYaw*.22,final:false});
  assert.equal(left.phase,'curve');assert.equal(Math.sign(left.roll),Math.sign(lookYaw));
  assert.ok(Math.abs(left.roll)>.15&&Math.abs(left.roll)<=.20);
  for(const q of [0,1])assert.equal(weight('fox',{...footPose,q,lookYaw},{turn:1,final:false}).roll,0);
 }
 const rebounds=['courier','fox','garden','pilot'].map(a=>weight(a,{...footPose,q:.98},terminal).pitch);
 assert.equal(new Set(rebounds.map(a=>a.toFixed(3))).size,4);
});
test('torso transfer leaves planted shoes, board paths, and reduced motion unchanged',()=>{
 const map={tiles:[{x:0,y:0},{x:1,y:1,elevation:.4},{x:2,y:1,elevation:.4}]},
  move={actor:'a',from:0,path:[1,2],start:100,end:820,cadence:300};
 for(const avatar of [0,1,3])for(let now=100;now<=820;now+=20){
  const route=sampleWalk(move,{id:'a',avatar},map,now,x=>[x.x,x.y]),edge={final:route.step===2,turn:-.3};
  const base=stance(avatar,route,{distance:route.step+route.progress,turn:.3});
  const suit=weight(avatar,route,edge),varied=add(base,suit);
  assert.equal(base.feet,varied.feet);
  assert.equal(base.rootLift,varied.rootLift);
  assert.equal(base.grounded,varied.grounded);
  assert.equal(add(base,weight(avatar,route,edge,{reduced:true})),base);
  assert.ok(Number.isFinite(varied.torsoDrop)&&Number.isFinite(varied.torsoYaw));
 }
 const final=sampleWalk(move,{id:'a',avatar:0},map,820,x=>[x.x,x.y]);
 assert.deepEqual([final.x,final.y,final.z],[2,.4,1]);
});
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelPerformance} from '../public/richman/next/angel-performance.mjs';
if(!globalThis.self)globalThis.self=globalThis;
for(const role of ['courier','fox','garden'])test(`original ${role} supports both shoes on raised dock in the new braking pose`,async()=>{
 const src=await readFile(new URL('../public/richman/next/angel-cast/char-'+role+'.glb',import.meta.url));
 const {scene,animations}=await new GLTFLoader().parseAsync(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength),'');
 batchRigidModel(T,scene,animations);
 const root=new T.Group();root.add(scene);root.position.set(-1.2,.92,3.4);root.rotation.y=.73;root.scale.setScalar(1.03);
 const driver=bindAngelPerformance(T,scene,role);assert.ok(driver);
 const shoes=[];scene.traverse(n=>{if(n.isMesh&&/^(dress )?shoe(?:[.]\d{3})?$/.test(n.userData?.name??n.name))shoes.push(n);});
 assert.equal(shoes.length,2);
 const bottom=mesh=>{
  mesh.updateWorldMatrix(true,false);
  const a=mesh.geometry.attributes.position,v=new T.Vector3();let low=Infinity;
  for(let i=0;i<a.count;i++)low=Math.min(low,v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).y);
  return low;
 };
 for(const phase of [0,.16,.38,.59,.93,1]){
  const pos={...footPose,q:1,land:phase,phase:'settle',anim:'Idle'};
  const body=weight(role,pos,terminal),composed=add(stance(role,pos,{distance:3.5,turn:.73,scale:1.03}),body);
  const actual=driver.apply(composed,{floorY:.92,rootX:-1.2,rootZ:3.4,pathYaw:.80,bodyYaw:.73,scale:1.03});
  assert.equal(actual.filter(x=>x.planted).length,2);
  shoes.forEach(n=>e(bottom(n),.92,1e-5));
 }
 driver.dispose();
});
