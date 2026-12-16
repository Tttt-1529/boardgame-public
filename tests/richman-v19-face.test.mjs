import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelCastRole,angelImpact,buildExpressiveRig,expressiveFace} from '../public/richman/next/angel-expressive-rig.mjs';
import {sampleWalk} from '../public/richman/next/movement.mjs';
const pos={anim:'Step',q:.78,lookYaw:.70};
const stage=(key,phase,avatar=0,bearing=.8)=>expressiveFace({id:'p1',avatar,pos,motion:{actor:'p1'},effect:{id:'s1',actor:'p1',target:'p1',key,phase},bearing,phase});
test('four distinct expression weights and tracked head angle, fallback has no offsets',()=>{
 const scene={id:'p1',pos};
 const out=[0,1,2,3].map(avatar=>expressiveFace({...scene,avatar}));
 assert.equal(new Set(out.map(o=>o.yaw)).size,4);
 assert.ok(out[1].yaw>out[0].yaw&&out[0].yaw>out[2].yaw);
 assert.ok(out.every(o=>o.yaw>0&&o.gaze>0&&o.lid===1));
 const opposite=expressiveFace({...scene,pos:{...pos,lookYaw:-.70}});assert.equal(opposite.yaw,-out[0].yaw);
 assert.deepEqual(expressiveFace({...scene,reduced:true}),expressiveFace({}));
 assert.equal(angelCastRole(13),2);assert.equal(angelCastRole(undefined),0);
});
test('step trap, ranged hit and shield have separate trusted local event clocks',()=>{
 const trap={key:'trap-hit',actor:'walker',phase:.16,id:'m-0'};
 assert.deepEqual(angelImpact(trap,'walker',{actor:'walker'}),{kind:'trap-hit',id:'m-0',progress:.16});
 assert.equal(angelImpact(trap,'caster',{actor:'walker'}),null);
 const launch={key:'launch',variant:'hit',target:'walker',id:9};
 assert.equal(angelImpact({...launch,phase:.60},'walker'),null);
 assert.equal(angelImpact({...launch,phase:.81,variant:'blocked'},'walker'),null);
 assert.equal(angelImpact({...launch,phase:1},'walker').progress,1);
 const sample=expressiveFace({id:'walker',avatar:1,motion:{actor:'caster'},effect:{...launch,phase:.688},phase:.688});
 assert.ok(sample.lid<.41&&sample.nod<-.25);
});
test('eyes turn into an upcoming corner before torso, and same authored tile exactly',()=>{
 const map={tiles:[{x:0,y:0},{x:1,y:0},{x:1,y:1}]},m={actor:'p1',from:0,path:[1,2],start:0,end:1000,cadence:480};
 const pawn={id:'p1',avatar:0},point=t=>[t.x,t.y];
 const before=sampleWalk(m,pawn,map,310,point),joint=sampleWalk(m,pawn,map,480,point),after=sampleWalk(m,pawn,map,530,point);
 assert.ok(before.lookYaw<-.25&&before.rot===Math.PI/2);
 assert.deepEqual([joint.x,joint.z],[1,0]);
 assert.ok(Math.abs(joint.lookYaw+Math.PI/4)<1e-9&&Math.abs(after.lookYaw)<Math.abs(joint.lookYaw));
 assert.equal(sampleWalk(m,pawn,map,1000,point).lookYaw,0);
});
test('fortune, fog, deed and guard make distinct actor-specific reactions',()=>{
 assert.ok(stage('fortune',.54,1).mouthX>stage('fortune',.54,2).mouthX);
 assert.ok(stage('fog',.54).mouthX<1&&stage('fortune',.54).mouthX>1);
 assert.ok(stage('shield',.38).lid<1&&stage('deed',.76).lid===1);
 assert.equal(expressiveFace({id:'unrelated',avatar:1,motion:{actor:'p1'},effect:{key:'fortune',actor:'p1',phase:.58}}).mouthX,1);
});
test('additive face pivots preserve authored transforms and never touch a shared player or fallback',()=>{
 const root=new T.Group(),h=new T.Group();h.name='pivot_head.001';h.position.set(.066,1.3,.1);root.add(h);
 for(const sign of [-1,1]){
  const eye=new T.Group();eye.name='actuated_eye_'+sign+'.001';eye.position.set(sign*.09,.02,.3);h.add(eye);
  const g=new T.Group();g.name='gaze_'+sign+'.001';g.position.set(.05,.01,.03);eye.add(g);
 }
 const copy=root.clone(true),gaze=root.getObjectByName('gaze_1.001'),p=()=>gaze.getWorldPosition(new T.Vector3()).toArray(),baseline=p();
 const rig=buildExpressiveRig(T,root);assert.ok(rig);assert.deepEqual(p(),baseline);
 rig.apply(stage('fortune',.4,1));assert.notDeepEqual(p(),baseline);
 assert.deepEqual(copy.getObjectByName('gaze_1.001').getWorldPosition(new T.Vector3()).toArray(),baseline);
 rig.apply(expressiveFace({reduced:true}));assert.ok(p().every((v,i)=>Math.abs(v-baseline[i])<1e-12));
 assert.equal(buildExpressiveRig(T,new T.Group()),null);
});


test('all four shipped character GLBs still resolve renamed pivots through the production loader and batching',async()=>{
 for(const [avatar,key] of ['courier','fox','pilot','garden'].entries()){
  const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-'+key+'.glb',import.meta.url));
  const asset=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const clips=asset.animations;batchRigidModel(T,asset.scene,clips);
  const rig=buildExpressiveRig(T,asset.scene);assert.ok(rig,key);
  const mixer=new T.AnimationMixer(asset.scene);
  mixer.clipAction(clips.find(x=>x.name==='Flinch')).play();
  mixer.update(.34);rig.apply(stage('fortune',.45,avatar));
  const dims=new T.Box3().setFromObject(asset.scene,true).getSize(new T.Vector3()).toArray();
  assert.ok(dims.every(x=>Number.isFinite(x)&&x>.3&&x<4.6),key+' '+dims);
 }
});
