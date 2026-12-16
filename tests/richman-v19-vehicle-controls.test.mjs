import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../public/sports/vendor/three.module.min.js';
import {createAngelVehicle,sampleAngelVehicle} from '../public/richman/next/angel-vehicles.mjs';
const sides=['left','right'],controlNames=sides.flatMap(side=>[side+'Hand',side+'Foot']);
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≉ '+b);
const approach=(name,parent,world)=>{
 const batch=parent.children.find(n=>n.name===name);
 assert.ok(batch?.isInstancedMesh,name);
 batch.updateWorldMatrix(true,false);
 const matrix=new T.Matrix4(),rows=[];
 for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,matrix);
  rows.push(world.clone().applyMatrix4(matrix.premultiply(batch.matrixWorld).invert()));
 }
 return rows;
};
const boardAnchor=(vehicle,name,target)=>{
 const found=vehicle.getControlWorld(name,target);
 assert.ok(found instanceof T.Vector3&&found.toArray().every(Number.isFinite));
 assert.equal(vehicle.getControlObject(name).userData.vehicleControl,name);
 return found;
};
const transformedParent=vehicle=>{
 const board=new T.Group();board.position.set(4.1,.65,-4.8);board.rotation.set(.08,1.34,-.035);
 vehicle.object.position.set(-1.2,.48,2.16);vehicle.object.scale.setScalar(.89);board.add(vehicle.object);return board;
};

test('真实两轮车：左右握点在各自圆柱顶面，曲柄两脚相位相反，脚踏水平且连杆避开车架',()=>{
 const v=createAngelVehicle(T,{kind:'bike',color:'#4ACEFF'});transformedParent(v);
 assert.equal(v.object.userData.wheelCount,2);assert.equal(v.object.userData.ownerColor,'#4ACEFF');
 const controls=v.object.getObjectByName('bike-bar-steering'),crank=v.object.getObjectByName('bike-crankshaft');
 const mount=v.riderMount.getWorldPosition(new T.Vector3());assert.ok(mount.toArray().every(Number.isFinite));
 const first=v.getControlWorld('leftHand'),target=new T.Vector3();
 for(const [k,distance] of [0,.6,1.2,1.6,2.4,12.7].entries()){
  const pose=sampleAngelVehicle('bike',{q:.25,phase:'contact'},{turn:k%2?-.75:.76,distance});
  v.update(pose);close(crank.rotation.x,pose.crank);
  close(controls.rotation.y,pose.controlSteer);
  for(const side of sides){
   const hand=boardAnchor(v,side+'Hand',target);
   assert.equal(target,hand);
   assert.ok(approach('cyl:rubber',controls,hand).some(local=>Math.abs(Math.hypot(local.x,local.z)-1)<.001&&Math.abs(local.y)<.5));
   const foot=boardAnchor(v,side+'Foot');
   const pedal=v.object.getObjectByName('bike-pedal-'+side);
   assert.ok(approach('cube:metal',pedal,foot).some(local=>Math.abs(local.y-.5)<.001&&Math.abs(local.x)<.5&&Math.abs(local.z)<.5));
   close(pedal.rotation.x+crank.rotation.x,0);
  }
  const [l,r]=sides.map(side=>crank.worldToLocal(v.getControlWorld(side+'Foot')));
  const [a,b]=sides.map(side=>crank.getObjectByName('bike-pedal-'+side).position);
  close(a.z,-b.z);close(a.x,-b.x);assert.ok(Math.min(Math.abs(l.x),Math.abs(r.x))>.20);
  // Both swept arm centers stay beyond x=.13, away from frame tube radius .047.
  const inst=crank.children.find(x=>x.name==='cyl:metal'),m=new T.Matrix4();
  for(let n=0;n<inst.count;n++){inst.getMatrixAt(n,m);assert.ok(Math.abs(m.elements[12])>.16-1e-6);}
 }
 assert.ok(first.distanceTo(v.getControlWorld('leftHand'))>.1);
 assert.equal(v.getControlWorld('badName'),null);v.dispose();
});

test('真实四轮车：转向盘转动使握点沿实体旋转，制动/油门脚面有独立状态，相同席位色与座位保留',()=>{
 const v=createAngelVehicle(T,{kind:'car',color:'#DA6790'});transformedParent(v);
 const wheel=v.object.getObjectByName('car-live-steering-wheel');
 const before=controlNames.map(x=>v.getControlWorld(x));
 assert.equal(v.object.userData.wheelCount,4);
 assert.equal(v.object.userData.ownerColor,'#DA6790');
 assert.ok(v.riderMount.parent);
 const pose=sampleAngelVehicle('car',{q:.52,phase:'contact'},{turn:1,distance:3.5});v.update(pose);
 close(wheel.rotation.z,-pose.controlSteer);
 for(const side of sides){
  const hand=boardAnchor(v,side+'Hand');
  const [a]=approach('ring:rubber',wheel,hand);
  close(Math.hypot(a.x,a.y),1,.003);close(a.z,-.14,.0003);
  const foot=boardAnchor(v,side+'Foot'),pedal=v.object.getObjectByName('car-pedal-'+side);
  assert.ok(approach('cube:metal',pedal,foot).some(local=>Math.abs(local.y-.5)<.001&&Math.abs(local.x)<.5&&Math.abs(local.z)<.5));
 }
 assert.ok(before[0].distanceTo(v.getControlWorld('leftHand'))>.055);
 const throttleBefore=v.getControlWorld('rightFoot');
 v.update(sampleAngelVehicle('car',{q:1,land:0,phase:'settle'},{turn:1,distance:3.5}));
 assert.ok(throttleBefore.distanceTo(v.getControlWorld('rightFoot'))>0);
 v.update(sampleAngelVehicle('car',{q:.52,phase:'contact'},{turn:1,distance:3.5,reduced:true}));
 close(wheel.rotation.z,0);for(const side of sides)close(v.object.getObjectByName('car-pedal-'+side).rotation.x,0);
 v.dispose();
});

test('连续驶过同一位置不重置曲柄，相位跟已走距离，轻动效回到稳定基准',()=>{
 const turn=(p,reduced=false)=>sampleAngelVehicle('bike',{phase:p,land:.57,q:1},{distance:4.1,turn:.9,reduced});
 const drive=turn('contact'),settle=turn('settle'),reduced=turn('settle',true);
 close(drive.crank,settle.crank);assert.notEqual(drive.controlSteer,settle.controlSteer);
 close(reduced.crank,0);close(reduced.controlSteer,0);assert.equal(reduced.reduced,true);
});
