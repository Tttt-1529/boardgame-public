import test from 'node:test';
import assert from 'node:assert/strict';
import {angelFinishRows} from '../public/richman/next/angel-finish-board.mjs';
const seats=[{id:'one'},{id:'two'},{id:'three'},{id:'four'}];
const ranking=[{id:'two',name:'苇帆',assets:12300},{id:'one',name:'岚舟',assets:10900},{id:'three',name:'阿翎',assets:1500},{id:'four',name:'花苑',assets:0,bankrupt:true}];
test('victory team marker does not accidentally override the authoritative asset ranking or seat palette',()=>{
 const rows=angelFinishRows({ranking,winners:['one','three']},seats);
 assert.deepEqual(rows.map(r=>[r.id,r.rank,r.status]),[['two',1,'in'],['one',2,'winner'],['three',3,'winner'],['four',4,'out']]);
 assert.deepEqual(rows.slice(0,2).map(r=>r.color),['#FF7769','#56C9FF']);
 assert.deepEqual(rows.map(r=>r.assets),ranking.map(r=>r.assets));
});
test('draw and missing result cannot guess a winner or show a projection',()=>{
 assert.deepEqual(angelFinishRows(null,seats),[]);
 assert.deepEqual(angelFinishRows({ranking,winners:[]},seats).map(r=>r.status),['in','in','in','out']);
});
