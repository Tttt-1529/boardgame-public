import test from 'node:test';
import assert from 'node:assert/strict';
import {chipBreakdown,chipStacks} from '../engine/holdem/chips.mjs';

test('every displayed chip stack exactly represents its game amount',()=>{
 for(const amount of [0,1,4,5,24,25,99,100,537,1000,1499,1500,2000,8736]){
  const chips=chipBreakdown(amount);
  assert.equal(chips.reduce((sum,chip)=>sum+chip,0),amount);
  assert.ok(chips.every(chip=>[1,5,25,100,500].includes(chip)));
 }
 assert.throws(()=>chipBreakdown(-1),RangeError);
 assert.throws(()=>chipBreakdown(1.5),RangeError);
});

test('grouped chip stacks keep the exact bankroll with a bounded number of columns',()=>{
 for(const amount of [0,1,24,1000,1499,1500,1908,8736]){
  const stacks=chipStacks(amount);
  assert.equal(stacks.reduce((sum,{value,count})=>sum+value*count,0),amount);
  assert.ok(stacks.length<=5);
  assert.ok(stacks.every(({count})=>count>0));
 }
 assert.deepEqual(chipStacks(1908),[{value:500,count:3},{value:100,count:4},{value:5,count:1},{value:1,count:3}]);
});
