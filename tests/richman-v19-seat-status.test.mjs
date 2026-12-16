import test from 'node:test';
import assert from 'node:assert/strict';
import {angelPublicSeatStatus as su,angelSeatStatusChips,angelMyStatusNotes} from '../public/richman/next/angel-seat-status.mjs';
const p={id:'seat',spirit:'wealth',spiritTurns:4};
test('public statuses expose only live rules counters and do not present an expired legacy ghost',()=>{
 assert.deepEqual(su({...p,spirit:'fog',spiritTurns:0,fog:0}),[]);
 assert.deepEqual(su({...p,spiritTurns:0}),[]);
 assert.deepEqual(su({...p,spiritTurns:-1,shield:false}),[]);
 assert.deepEqual(su({...p,bankrupt:true,shield:true}),[]);
 assert.deepEqual(su({...p,spirit:'sun',bless:2}).map(x=>[x.name,x.remaining,x.unit]),[['晴铃',2,'回合']]);
 assert.deepEqual(su({...p,spirit:null,bless:3}).map(x=>[x.name,x.remaining]),[['好运祝福',3]]);
 assert.deepEqual(su({...p,spirit:'fog',fog:1,shield:true}).map(x=>[x.key,x.remaining,x.unit]),[['fog',1,'次开销'],['shield',1,'次']]);
 assert.ok(!su({...p,spirit:'sprout',spiritTurns:1}).length);
 assert.equal(su(p)[0].remaining,4);
 assert.equal(su({...p,spiritTurns:3})[0].remaining,3);
 assert.match(angelSeatStatusChips(su(p)),/财神 · 余 4 回合/);
 assert.match(angelMyStatusNotes(su({...p,spirit:'poor'})),/650 × 当前物价/);
 assert.equal(angelMyStatusNotes([]),'');assert.equal(angelSeatStatusChips([]),'');
});
