import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {createAngelScenery} from '../public/richman/next/angel-scenery.mjs';
import {HARBOR_FLEET,harborDetails,harborSailGeometry,sampleHarborMotion} from '../public/richman/next/angel-harbor-craft.mjs';
import {islandBoard} from '../public/richman/next/island.mjs';

test('postal boat has cabin, cutter canvas and scow cargo without route ownership badges; owns one double-faced sail mesh',()=>{
 const roles=['launch','sail','cargo'].map(key=>harborDetails(key));
 assert.equal(harborDetails('fighter'),null);
 assert.deepEqual(roles.map(r=>r.parts.filter(p=>p.shape==='sail').length),[0,2,0]);
 assert.deepEqual(roles.map(r=>r.parts.filter(p=>p.color==='ripe').length),[0,0,3]);
 assert.ok(roles.every(r=>r.parts.filter(p=>p.floating).length===6));
 const s=harborSailGeometry(T);assert.equal(s.attributes.position.count,30);assert.ok(s.attributes.normal.array.every(Number.isFinite));s.dispose();
});
test('real island batches move only at the waterline, not terrain or room paths; low motion recovers exact static instance data',()=>{
 const map=islandBoard('free'),graph=JSON.stringify(map);
 const one=createAngelScenery(T,map),other=createAngelScenery(T,map);
 try{
  const m=()=>one.children.filter(x=>x.isInstancedMesh).flatMap(x=>Array.from(x.instanceMatrix.array));
  const before=m(),terrain=one.children[0].geometry.attributes.position.array.slice();
  one.userData.update(0,true);assert.deepEqual(m(),before);assert.equal(one.userData.harborStatus,'still');
  one.userData.update(11.3,false);const actual=m();assert.notDeepEqual(actual,before);
  assert.ok(actual.every(Number.isFinite));assert.equal(one.userData.harborCraft().length,4);
  const styles=[...new Set(one.userData.harborCraft().map(x=>x.kind))];
  assert.equal(styles.length,3);
  const distinct=actual.reduce((n,v,i)=>n+(v!==before[i]),0);
  assert.ok(distinct>100&&distinct<actual.length*.19);
  const version=one.children.filter(x=>x.isInstancedMesh).map(x=>x.instanceMatrix.version);
  one.userData.update(11.3001,false);assert.deepEqual(m(),actual);
  assert.deepEqual(one.children.filter(x=>x.isInstancedMesh).map(x=>x.instanceMatrix.version),version);
  one.userData.update(12,false,'speed');assert.deepEqual(m(),before);
  assert.equal(one.children[1].material.uniforms.time.value,0);
  one.userData.update(15,false);assert.notDeepEqual(m(),before);
  one.userData.update(20,true);assert.deepEqual(m(),before);
  assert.deepEqual(terrain,one.children[0].geometry.attributes.position.array);assert.equal(JSON.stringify(map),graph);
  assert.notEqual(one.children[1].material,other.children[1].material);
  assert.equal(other.userData.harborCraft()[0].bob,0);
 }finally{one.userData.dispose();other.userData.dispose();}
});
test('no abrupt entrance or excursion, and west boats have visibly separate water pockets',()=>{
 const a=HARBOR_FLEET[0],b=HARBOR_FLEET[1],d=Math.hypot(a.x-b.x,a.z-b.z);
 assert.ok(d>harborDetails(a.kind).long*a.size+harborDetails(b.kind).long*b.size+.42);
 for(let i=0;i<5;i++)for(let t=0;t<60;t+=.1){
  const p=sampleHarborMotion(i,t);
  assert.ok(Math.hypot(p.surge,p.drift)<=.203&&Math.abs(p.y)<=.061&&Math.abs(p.roll)<=.078);
 }
});
