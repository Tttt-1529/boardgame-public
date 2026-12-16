import test from 'node:test';
import assert from 'node:assert/strict';
import {warmPlan,yieldFrame} from '../public/magical-athlete/presentation-v49/asset-loading.mjs';
const roster=['banana','blimp','gunk','legs'].map(id=>({id}));
test('new entry warms both original 3D tracks and every role; a recovered race prioritizes its track and actual visible 3D rigs',()=>{
 assert.deepEqual(warmPlan(roster,null,null),{courses:[0,1],roles:[0,1,2,3]});
 assert.deepEqual(warmPlan(roster,0,['gunk','banana','gunk']),{courses:[0],roles:[0,2]});
 assert.deepEqual(warmPlan(roster,1,['blimp']),{courses:[1],roles:[1]});
});
test('the frame boundary is bounded even if a background tab stops animation frames',async()=>{
 const oldRequest=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
 let canceled;
 globalThis.requestAnimationFrame=()=>73;
 globalThis.cancelAnimationFrame=id=>{canceled=id;};
 try{await yieldFrame(10);assert.equal(canceled,73);}
 finally{
  if(oldRequest===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=oldRequest;
  if(oldCancel===undefined)delete globalThis.cancelAnimationFrame;else globalThis.cancelAnimationFrame=oldCancel;
 }
});
