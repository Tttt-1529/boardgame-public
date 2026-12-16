import test from 'node:test';
import assert from 'node:assert/strict';
import {angelCamera,angelPose,visualDice} from '../public/richman/next/angel-direction.mjs';
import {sampleWalk} from '../public/richman/next/movement.mjs';
test('Angel focus is bounded, goes recognizably toward the die, and never crops a route decision or low-motion view',()=>{
 const p={actor:()=>[150,200],tile:()=>[955,602],walk:()=>[423,389]},m={kind:'dice',start:100,end:1100,actor:'a'};
 assert.equal(angelCamera({motion:m},100,p).zoom,1);
 assert.equal(angelCamera({motion:m},570,p).beat,'throw');
 assert.equal(angelCamera({motion:m},570,p).zoom,1.25);
 assert.equal(angelCamera({motion:{...m,kind:'walk'}},570,p).beat,'track');
 assert.equal(angelCamera({motion:m},1100,p).zoom,1);
 assert.deepEqual(angelCamera({pending:{kind:'route'}},0,p),{zoom:1,x:50,y:50,beat:'choose'});
 assert.deepEqual(angelCamera({motion:m},570,p,true),{zoom:1,x:50,y:50,beat:'overview'});
});
test('Four visibly different windup profiles reset naturally, and light mode strips the body motion',()=>{
 const poses=Array.from({length:4},(_,i)=>angelPose('dice',{},i,.23));
 assert.equal(new Set(poses.map(x=>JSON.stringify(x))).size,4);
 for(const i of [0,1,2,3]){
  assert.deepEqual(angelPose('dice',{},i,1),{pitch:0,roll:0,squash:0,raise:0});
  assert.deepEqual(angelPose('dice',{},i,.23,true),{pitch:0,roll:0,squash:0,raise:0});
 }
 assert.equal(visualDice(.2).read,false);assert.equal(visualDice(.9).read,true);
 assert.equal(visualDice(.4).air>2,true);assert.equal(visualDice(1).air,0);
 assert.deepEqual(visualDice(.26,true),{air:0,turn:1,spread:1,stamp:0,read:true});
});
test('Expressive poses do not change the authoritative destination or step count',()=>{
 const motion={actor:'a',from:0,fromPrevious:0,path:[1,2,3],cadence:250,land:145,start:1000,end:1895};
 const map={tiles:[{x:0,y:0},{x:1,y:0},{x:1,y:1,elevation:.22},{x:2,y:1,elevation:.52}]};
 for(let i=0;i<4;i++){
  const pose=sampleWalk(motion,{id:'a',avatar:i},map,motion.end,t=>[t.x,t.y]);
  assert.deepEqual([pose.x,pose.z,pose.y,pose.step,pose.hop],[2,1,.52,3,0]);
 }
});
