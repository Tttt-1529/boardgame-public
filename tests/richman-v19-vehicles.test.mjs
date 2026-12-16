import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {SEAT_LOOK} from '../public/richman/next/ownership.mjs';
import {createAngelVehicle,sampleAngelVehicle} from '../public/richman/next/angel-vehicles.mjs';
const approx=(a,b,at=1e-6)=>assert.ok(Math.abs(a-b)<at,`${a} does not match ${b}`);
const travel={q:.46,phase:'travel',progress:.39};
const kinds=['bike','car'];
for(const kind of kinds)test(`${kind}: true visible wheel count, correct rotation by world travel, and stable terrain center`,()=>{
 const v=createAngelVehicle(T,{kind,color:'#FBD052'}),root=v.object;
 try{
  const r=root.userData.wheelRadius,n=kind==='bike'?2:4;
  const animFrame=sampleAngelVehicle(kind,travel,{distance:r*Math.PI*2,turn:.6});
  assert.equal(animFrame.wheels.length,n);approx(animFrame.roll,2*Math.PI);
  assert.ok(animFrame.steer>0);assert.ok(Math.abs(animFrame.lean)>.01);
  root.position.set(7,.18,-3);v.update(animFrame);const before=root.position.clone();
  for(const m of animFrame.wheels){
   const fork=root.getObjectByName('steer-'+m.id),spin=root.getObjectByName('roll-'+m.id);
   assert.ok(spin.children.length>1);approx(spin.rotation.x,2*Math.PI);approx(fork.position.y,r);
   assert.equal(fork.rotation.y>0,m.id.startsWith('front'));
  }
  const end=sampleAngelVehicle(kind,{phase:'settle',q:1,land:.35},{distance:r*Math.PI*2,turn:.82});
  assert.ok(end.brake>.50);assert.ok(end.pitch>=0);assert.equal(end.steer,0);v.update(end);
  assert.ok(root.position.equals(before)); // no game path/step mutation
  assert.ok(v.riderMount.position.y>r);
  assert.ok(root.userData.drawBatches<42);
 }finally{v.dispose();}
});
test('owner swatches are the four exact existing seat hexes without changing colors across a skin',()=>{
 for(const {color} of SEAT_LOOK.slice(0,4))for(const kind of kinds){
  const v=createAngelVehicle(T,{kind,color});let count=0;
  try{
   v.object.traverse(o=>{if(o.isInstancedMesh&&o.name.endsWith(':badge')){assert.equal(o.material.toneMapped,false);assert.equal(o.material.color.getHexString().toUpperCase(),color.slice(1));count++;}});
   assert.ok(count>=2);assert.equal(v.object.userData.ownerColor,color);
  }finally{v.dispose();}
 }
});
test('differential turn follows optional signed curvature; reduced motion preserves static occupied shape',()=>{
 const v=createAngelVehicle(T,{kind:3});
 try{
  const p=sampleAngelVehicle(3,travel,{distance:7,turn:.5,yawTravel:.65});
  assert.ok(p.wheels[0].angle>p.wheels[1].angle);assert.ok(p.wheels[2].angle>p.wheels[3].angle);
  approx((p.wheels[0].angle+p.wheels[1].angle)/2,p.roll);
  const reduced=sampleAngelVehicle(3,travel,{distance:7,turn:.5,reduced:true});
  for(const w of reduced.wheels)assert.equal(w.angle+w.steer,0);
  assert.equal(reduced.lean+reduced.pitch,0);v.update(reduced);assert.equal(v.object.userData.wheelCount,4);
  const host=new T.Group();host.add(v.object);v.dispose();assert.equal(host.children.length,0);
 }finally{v.dispose();}
});
test('invalid game vehicle numbers are not coerced into a seat or game action',()=>{
 assert.equal(sampleAngelVehicle(1,travel),null);
 assert.throws(()=>createAngelVehicle(T,{kind:'tricycle'}));
});
