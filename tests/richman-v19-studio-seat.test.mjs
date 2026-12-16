import test from 'node:test';
import assert from 'node:assert/strict';
import {angelCastBodyScale,angelStudioSeat} from '../public/richman/next/angel-cast-fit.mjs';
test('the fourteen established cast proportions stay separate from local wardrobe color',()=>{
 assert.deepEqual(Array.from({length:4},(_,i)=>angelCastBodyScale(i)),Array.from({length:4},()=>[1,1,1]));
 const remixed=Array.from({length:10},(_,i)=>angelCastBodyScale(i+4).join(','));
 assert.equal(new Set(remixed).size,10);
 assert.deepEqual(angelCastBodyScale(5),[1.09,.83,1.09]);
 assert.deepEqual(angelCastBodyScale(13),[1.07,1.04,1.09]);
 for(const o of [undefined,14,-1,4.1,'5'])assert.deepEqual(angelCastBodyScale(o),[1,1,1]);
});
test('only a matching real avatar and valid seat/color can wear the room outfit in Studio',()=>{
 const s={avatar:5,index:1,color:'#56c9Ff'};
 assert.deepEqual(angelStudioSeat(s,5),{avatar:5,index:1,color:'#56C9FF'});
 for(const bad of [null,{...s,index:-1},{...s,index:4},{...s,index:'1'},{...s,color:'red'},{...s,color:'#f03'}])assert.equal(angelStudioSeat(bad,5),null);
 assert.equal(angelStudioSeat(s,6),null);
 assert.equal(angelStudioSeat({...s,avatar:14},14),null);
});
