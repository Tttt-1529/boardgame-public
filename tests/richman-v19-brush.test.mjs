import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {ANGEL_COSTUME_CAST,applyAngelAliasCostume} from '../public/richman/next/angel-alias-costume.mjs';
import {angelCastBodyScale} from '../public/richman/next/angel-cast-fit.mjs';
import {PLAYERS} from '../public/richman/next/catalog.mjs';
import {RIG_NAMES,PAWN_KEYS} from '../public/richman/next/angel-rig-roles.mjs';
import {angelCastRole} from '../public/richman/next/angel-expressive-rig.mjs';
import {bindAngelPerformance} from '../public/richman/next/angel-performance.mjs';
import {bindAngelBrush,brushMotion,addBrushMotion} from '../public/richman/next/angel-brush.mjs';
import {studioStride,strideMs} from '../public/richman/next/angel-stride-studio.mjs';
import {studioCamera} from '../public/richman/next/angel-studio-stage.mjs';
globalThis.self??=globalThis;
const foxes=[1,5,8];
const glb=async()=>{
 const file=await readFile(new URL('../public/richman/next/angel-cast/char-fox.glb',import.meta.url));
 const raw=await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'');
 batchRigidModel(T,raw.scene,raw.animations);
 return raw;
};
test('all fourteen identities walk and emote with the current model family, including four formerly stale entries',()=>{
 assert.deepEqual(PAWN_KEYS.slice(0,4),['char-courier','char-fox','char-pilot','char-garden']);
 for(const a of ANGEL_COSTUME_CAST)assert.equal(PAWN_KEYS[a.avatar],a.id);
 for(let avatar=0;avatar<14;avatar++){
  const s=studioStride(avatar,.453),i=['courier','fox','pilot','garden'].indexOf(s.family);
  assert.equal(s.family,RIG_NAMES[avatar]);
  assert.equal(angelCastRole(avatar),i);
  assert.equal(s.pos.move,['stride','hop','glide','float'][i]);
  assert.equal(s.stance?.kind??'pilot',s.family);
  assert.equal(studioStride(avatar,1).pos.phase,'idle');
 }
 assert.deepEqual(foxes.map(strideMs),[1570,1505,1445]);
});
test('tile joins, paused scrubbing, riding, reduced motion and interruptions clear the secondary motion',()=>{
 const p={q:.47,anim:'Step',step:1},edge={turn:0};
 const examples=foxes.map(a=>brushMotion(a,p,edge));
 assert.equal(new Set(examples.map(k=>k.lift)).size,3);
 for(const av of foxes){
  const first=brushMotion(av,p,edge);
  for(const q of [0,1]){
   const sample=brushMotion(av,{...p,q},edge);
   assert.ok(['flick','fan','pitch','roll','swing','lift'].every(k=>sample[k]===0));
  }
  assert.equal(brushMotion(av,p,null),null);
  for(const options of [{reduced:true},{riding:true}])assert.equal(brushMotion(av,p,edge,options),null);
  assert.equal(brushMotion(av,{...p,anim:'Flinch'},edge),null);
  assert.deepEqual(first,brushMotion(av,p,edge));
  const pose={kind:'fox',feet:[{}],rootLift:.032,torsoPitch:.02,torsoRoll:.02,armSwing:.02};
  assert.equal(addBrushMotion(pose,first).feet,pose.feet);
  assert.deepEqual(addBrushMotion(pose,null),pose);
 }
});
test('batched GLB: different cuts share neither geometry nor materials, hide on vehicles, restore on disposal',async()=>{
 const {scene}=await glb(),profiles=new Set(),vertices=[];
 for(const avatar of foxes){
  const rig=scene.clone(true),driver=bindAngelBrush(T,rig,avatar),pivot=rig.getObjectByName('pivot_scarf_tail');
  assert.ok(driver);profiles.add(driver.name);assert.ok(PLAYERS[avatar].style.endsWith(driver.title));
  const {mesh}=driver,geo=mesh.geometry;
  assert.ok(geo.index.count/3<=1800);
  assert.ok(geo.attributes.position.array.every(Number.isFinite));
  vertices.push(geo.attributes.position.array.slice(-42));
  assert.deepEqual(pivot.children.map(o=>o.visible),[false,false,true]);
  driver.apply(brushMotion(avatar,{anim:'Step',step:1,q:.38},{}));
  assert.ok(mesh.morphTargetInfluences.some(x=>Math.abs(x)>.12));
  driver.apply(null,true);assert.deepEqual(pivot.children.map(o=>o.visible),[true,true,false]);
  assert.deepEqual(mesh.morphTargetInfluences,[0,0]);
  driver.apply(null);assert.equal(mesh.visible,true);
  const second=bindAngelBrush(T,scene.clone(true),avatar,{quality:'speed'});
  assert.notEqual(mesh.material,second.mesh.material);
  assert.ok(second.mesh.geometry.index.count<geo.index.count);
  second.dispose();driver.dispose();driver.dispose();
  assert.deepEqual(pivot.children.map(o=>o.visible),[true,true]);
 }
 assert.equal(profiles.size,3);assert.notDeepEqual(vertices[0],vertices[1]);assert.notDeepEqual(vertices[0],vertices[2]);
 assert.equal(bindAngelBrush(T,scene,3),null);assert.equal(bindAngelBrush(T,new T.Group(),5),null);
});
for(const avatar of foxes)test('studio / animated GLB #'+avatar+': sole contact, viewport margin and tail clearance through five steps',async()=>{
 const {scene:root,animations}=await glb(),body=new T.Group();body.add(root);
 root.scale.set(...angelCastBodyScale(avatar));
 const alias=applyAngelAliasCostume(T,root,avatar),hat=alias?.head;
 const contacts=bindAngelPerformance(T,root,'fox'),brush=bindAngelBrush(T,root,avatar),mesh=brush.mesh;
 const mixer=new T.AnimationMixer(root),clip=animations.find(c=>c.name==='Step');
 mixer.clipAction(clip).play();
 const cameras=[0,.58,Math.PI/2].map(a=>{
  const c=new T.OrthographicCamera(-2,2,2,-2,.1,40);studioCamera(c,'char-fox',a,1);c.updateMatrixWorld();return c;
 });
 for(const a of [0,.58,Math.PI/2]){const c=new T.OrthographicCamera(-2,2,2,-2,.1,40);studioCamera(c,'char-fox',a,654/398);c.updateMatrixWorld();cameras.push(c);}
 const shoes=[];root.traverse(o=>{if(o.isMesh&&/^shoe/.test(o.name))shoes.push(o);});
 assert.equal(shoes.length,2);
 let low=Infinity,high=-Infinity,extent=0,shoeError=0;
 let torsoMin=Infinity,torsoLean=0;const belly=root.getObjectByName('pear_torso');let hatTop=0;const v=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<=100;i++){
  const walk=studioStride(avatar,i/100),{pos,stance,motion}=walk;
  contacts.restore();
  mixer.setTime(pos.stridePhase*clip.duration);
  const squash=walk.body.squash*.38;
  body.position.y=stance.rootLift;
  body.rotation.set(walk.body.pitch,0,walk.body.roll);
  body.scale.set(1+squash*.42,1-squash,1+squash*.42);
  const feet=contacts.apply(stance,{floorY:0,rootX:0,rootZ:0,pathYaw:0,bodyYaw:0,scale:1});
  brush.apply(motion);
  body.updateMatrixWorld(true);
  assert.ok(feet.some(f=>f.planted));
  assert.ok(belly);
  for(let k=0;k<belly.geometry.attributes.position.count;k++){
   belly.getVertexPosition(k,v).applyMatrix4(belly.matrixWorld);
   torsoMin=Math.min(torsoMin,v.y);
  }
  torsoLean=Math.max(torsoLean,Math.acos(v.set(0,1,0).transformDirection(belly.parent.matrixWorld).y));
  if(hat)hat.traverse(m=>{
   if(!m.isMesh)return;
   for(let k=0;k<m.geometry.attributes.position.count;k++){
    m.getVertexPosition(k,v).applyMatrix4(m.matrixWorld);
    for(const c of cameras)hatTop=Math.max(hatTop,q.copy(v).project(c).y);
   }
  });
  shoes.forEach((shoe,index)=>{
   const p=shoe.geometry.attributes.position;
   let min=Infinity;
   for(let j=0;j<p.count;j++)min=Math.min(min,v.fromBufferAttribute(p,j).applyMatrix4(shoe.matrixWorld).y);
   shoeError=Math.max(shoeError,Math.abs(min-feet[index].y));
  });
  for(let k=0;k<mesh.geometry.attributes.position.count;k++){
   mesh.getVertexPosition(k,v).applyMatrix4(mesh.matrixWorld);
   low=Math.min(low,v.y);high=Math.max(high,v.y);
   for(const c of cameras)extent=Math.max(extent,Math.abs(q.copy(v).project(c).x),Math.abs(q.y));
  }
 }
 console.log('brush clearance',JSON.stringify({avatar,low,high,extent,shoeError,hatTop,torsoMin,torsoLean}));
 assert.ok(shoeError<.00001);assert.ok(low>.018);assert.ok(extent<.99);assert.ok(hatTop<.99);
 assert.ok(torsoMin>.07);assert.ok(torsoLean<.62);
 contacts.dispose();brush.dispose();alias?.dispose();
});
