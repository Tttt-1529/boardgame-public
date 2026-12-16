import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelRentPursePose as sample,createAngelRentPurse} from '../public/richman/next/angel-rent-purse.mjs';
const r={kind:'rent',id:23,from:{id:'actual'},to:{id:'payee'},amount:760};
test('only a positive recorded rent activates the payer wrist; riding or reduced mode use text',()=>{
 const roles=['courier','fox','pilot','garden'];
 for(const role of roles){
  const at=(t,m)=>sample(r,'actual',role,t,m);
  assert.deepEqual([.24,.44,.74].map(t=>at(t).stage),['grasp','offer','fold']);
  assert.equal(at(.45).amount,760);assert.equal(at(.45).side,role==='garden'?0:1);
  assert.equal(at(0),null);assert.equal(at(1),null);
  for(const mode of [{reduced:true},{quality:'speed'},{riding:true},{bankrupt:true},{result:true}])assert.equal(at(.45,mode),null);
 }
 assert.equal(sample(r,'payee','courier',.45),null);
 for(const k of ['audit','tax','reward'])assert.equal(sample({...r,kind:k},'actual','courier',.45),null);
 assert.equal(sample({...r,amount:0},'actual','garden',.45),null);
});
test('the actual knot stays at the same hand across actor movement, hides after drop, no zero-length clip assumptions',()=>{
 const scene=new T.Scene(),p=createAngelRentPurse(T,scene),camera=new T.PerspectiveCamera();
 camera.position.set(4,4,5);camera.lookAt(0,1,0);camera.updateMatrixWorld();
 const arm=new T.Group(),hand=new T.Object3D();arm.add(hand);scene.add(arm);
 hand.position.set(.12,.48,-.11);arm.position.set(-1,1.7,0);arm.rotation.y=1.2;
 for(const phase of [.274,.45,.73]){
  const at=sample(r,'actual','courier',phase);
  const v=p.draw(at,hand,camera);
  assert.ok(v&&v.rightAtHand<.020);
  assert.equal(v.actor,'actual');assert.equal(v.payee,'payee');
  assert.ok(p.root.position.equals(hand.getWorldPosition(new T.Vector3())));
  arm.rotation.y-=.42;arm.position.x+=.22;
 }
 p.clear();assert.equal(p.root.visible,false);
 assert.equal(p.draw(sample(r,'actual','courier',.55,{reduced:true}),hand,camera),null);
 p.dispose();assert.equal(p.root.parent,null);
});
