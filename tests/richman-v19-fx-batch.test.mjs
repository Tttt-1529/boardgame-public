import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {makeAngelMicroBatch} from '../public/richman/next/angel-fx-batch.mjs';
import {angelEffects} from '../public/richman/next/angel-fx.mjs';
import {createGame} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
const close=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<.0001);
test('one group preserves all independent Three object transforms, with no stale visible children',()=>{
 const g=new T.PlaneGeometry(1,1),m=new T.MeshBasicMaterial(),o=makeAngelMicroBatch(T,g,m,3,'micro',6),gpu=new T.Matrix4();
 try{
  o.begin();const checks=[];
  for(let i=0;i<5;i++){
   const p=new T.Object3D();p.position.set(-3+i,1.2,.4-i);p.rotation.set(i*.33,.64-i*.12,.2);p.scale.set(.03*i+.44,1.2,.52);p.updateMatrix();
   o.pose.position.copy(p.position);o.pose.quaternion.copy(p.quaternion);o.pose.scale.copy(p.scale);
   o.push();checks.push(p.matrix.toArray());
  }
  assert.equal(o.commit(),3);assert.equal(o.mesh.visible,true);assert.equal(o.mesh.count,3);assert.equal(o.mesh.renderOrder,6);
  for(let i=0;i<o.mesh.count;i++){o.mesh.getMatrixAt(i,gpu);assert.ok(close(gpu.toArray(),checks[i]));}
  o.begin();assert.equal(o.commit(),0);assert.equal(o.mesh.visible,false);
  o.begin();o.push();o.commit();o.clear();assert.equal(o.mesh.count,0);assert.equal(o.mesh.visible,false);
 }finally{o.mesh.dispose();g.dispose();m.dispose();}
});
test('real effect stage keeps eight dice stars and nineteen transfer stars with six coins; no reduced/stale ghosts',()=>{
 const scene=new T.Scene(),g=createGame({seats:[{id:'a',name:'A',avatar:0},{id:'b',name:'B',avatar:1}],mapId:'angel',mode:'free',seed:4,now:0}),m=boardFor(g);
 const c=new T.OrthographicCamera(-17,17,11,-11,.1,100);c.position.set(0,14,18);c.lookAt(0,0,0);c.updateMatrixWorld();
 const coord=t=>[t.x,t.y],show=angelEffects(T,scene,()=>({object:new T.Group(),clips:[]}));
 const dice={id:3,key:'dice',actor:'a',tile:0,value:4,phase:.79},rent={id:4,key:'debit',actor:'a',tile:1,target:'a',to:2,amount:363,phase:.54};
 try{
  show([dice],g,m,coord,false,c,1000);assert.deepEqual(show.micro,{cue:'dice',phase:.79,stars:8,coins:0,drawGroups:1});
  show([rent],g,m,coord,false,c,1000);assert.deepEqual(show.micro,{cue:'debit',phase:.54,stars:19,coins:6,drawGroups:2});
  show([rent],g,m,coord,true,c,1000);assert.equal(show.micro,null);
  show([],g,m,coord,false,c,1000);assert.equal(show.micro,null);
  assert.ok(!scene.getObjectByName('Angel | small stars').visible);
  assert.ok(!scene.getObjectByName('Angel | small coins').visible);
 }finally{show.dispose();}
 assert.equal(scene.children.length,0);
});
