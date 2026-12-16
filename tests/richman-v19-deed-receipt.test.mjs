import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {SEAT_LOOK} from '../public/richman/next/ownership.mjs';
import {ANGEL_DEED_BOUNDS,createAngelDeedReceipt,sampleAngelDeedReceipt} from '../public/richman/next/angel-deed-receipt.mjs';
const snap=o=>{
 o.updateMatrixWorld(true);
 const mesh=[];o.traverseVisible(n=>{if(n.isMesh)mesh.push([n.uuid,n.geometry.uuid,n.matrixWorld.toArray()]);});return mesh;
};
test('delivery comes before press and sealed receipt, seek is independent and reduced is the static end',()=>{
 const r=createAngelDeedReceipt(T);
 assert.equal(r.set({phase:.18}).cue,'delivery');assert.equal(r.object.getObjectByName('tide-deed-receipt-seal').visible,false);
 assert.equal(r.set({phase:.50}).cue,'press');assert.equal(r.object.getObjectByName('tide-deed-press').visible,true);
 assert.equal(r.set({phase:.66}).cue,'receipt');assert.equal(r.object.getObjectByName('tide-deed-receipt-seal').visible,true);
 const settled=r.set({phase:1,slot:3}),end=snap(r.object);
 assert.equal(settled.cue,'settled');
 r.set({phase:.46,slot:2});assert.deepEqual(r.set({phase:.01,slot:3,reduced:true}),settled);assert.deepEqual(snap(r.object),end);
 const f=sampleAngelDeedReceipt(.42);assert.ok(f.tool&&f.toolPos[1]>-.116);
 assert.equal(sampleAngelDeedReceipt(-1).phase,0);assert.equal(sampleAngelDeedReceipt(100).phase,1);
 r.dispose();r.dispose();assert.equal(r.set(),null);
});
test('four original unlit badge colors and independent digit + number shape cues',()=>{
 const r=createAngelDeedReceipt(T);
 const colors=new Set(),digits=new Set(),outlines=new Set();
 for(let slot=1;slot<=4;slot++){
  const state=r.set({phase:.76,slot}),badge=r.object.getObjectByName('tide-deed-exact-slot'),numeral=r.object.getObjectByName('tide-deed-number');
  assert.equal(state.slot,slot);assert.equal(badge.material.toneMapped,false);
  assert.equal(badge.material.color.getHexString(),SEAT_LOOK[slot-1].color.slice(1).toLowerCase());
  assert.equal(numeral.material.color.getHexString(),'193039');
  colors.add(state.color);digits.add(numeral.geometry);outlines.add(badge.geometry);
 }
 assert.equal(colors.size,4);assert.equal(digits.size,4);assert.equal(outlines.size,4);
 assert.equal(r.set({phase:.8,slot:3,color:'#22ff00'}).color,'22ff00');
 assert.equal(r.set({phase:.8,slot:3,color:'bogus'}).color,'fbd052');
 r.dispose();
});
test('full 3D silhouette, including paper delivery and tool, fits a measured local envelope',()=>{
 const r=createAngelDeedReceipt(T),v=new T.Vector3(),min=new T.Vector3(Infinity,Infinity,Infinity),max=new T.Vector3(-Infinity,-Infinity,-Infinity);
 let draws=0,tri=0;
 for(let i=0;i<=144;i++){
  r.set({phase:i/144,slot:3});const s=snap(r.object);
  draws=Math.max(draws,s.length);
  let count=0;
  r.object.traverseVisible(n=>{
   if(!n.isMesh)return;const a=n.geometry.getAttribute('position');count+=(n.geometry.index?.count??a.count)/3;
   for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(n.matrixWorld);min.min(v);max.max(v);}
  });
  tri=Math.max(tri,count);
 }
 assert.ok(draws<=14,`draws ${draws}`);assert.ok(tri<1100,`triangles ${tri}`);
 console.log('visible min/max, mesh/tri upper bound',min.toArray(),max.toArray(),draws,tri);
 for(let i=0;i<3;i++){assert.ok(min.getComponent(i)>=ANGEL_DEED_BOUNDS.min[i]);assert.ok(max.getComponent(i)<=ANGEL_DEED_BOUNDS.max[i]);}
 r.dispose();
});
