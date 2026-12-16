import assert from 'node:assert/strict';
import test from 'node:test';
import {annotationKey,readMarks,writeMark} from '../app/social/private-marks-v7.mjs';
import {markOptions} from '../app/social/mark-options-v10.mjs';
import {roleList} from '../social/config-v6.mjs';
import {readyRetry} from '../public/room-ready-retry.mjs';

test('Private Werewolf notes recover for the original seat and match only, using the public deck list',()=>{
 const map=new Map();
 const storage={setItem(k,v){map.set(k,v);},getItem:k=>map.get(k)??null};
 const code='SO123456',same='original-seat',other='other-seat';
 const roles=markOptions({kind:'werewolf',roles:roleList('werewolf',6,'classic')});
 assert.deepEqual(roles.slice().sort(),['seer','villager','witch','wolf']);
 const ids=[same,other,'third-seat'];
 const prior=annotationKey(code,same,'17001'),next=annotationKey(code,same,'17002'),otherView=annotationKey(code,other,'17001');
 let original=writeMark(storage,prior,{},other,'wolf');
 original=writeMark(storage,prior,original,other,'witch');
 assert.deepEqual(readMarks(storage,prior,ids,roles),{[other]:['wolf','witch']});
 assert.deepEqual(readMarks(storage,next,ids,roles),{});
 assert.deepEqual(readMarks(storage,otherView,ids,roles),{});
 assert.deepEqual(readMarks(storage,prior,[same],roles),{});
 assert.deepEqual(readMarks(storage,prior,ids,roles.filter(x=>x!=='witch')),{[other]:['wolf']});
});
test('Finished-round ready acknowledgement can recover from a refresh but cannot apply to a newly dealt game',()=>{
 const original={code:'SO123456',version:9,host:'host',myId:'guest',membership:{lobby:true,away:false},game:{phase:'finished',createdAt:10},seats:[{id:'host',human:true},{id:'guest',human:true}]};
 const same={...original,version:10};
 assert.equal(readyRetry(original,same,true),'retry');
 assert.equal(readyRetry(original,{...same,seats:[same.seats[0],{...same.seats[1],ready:true}]},true),'already');
 const fresh={...same,version:11,membership:{lobby:false,away:false},game:{phase:'deal-roles',createdAt:20}};
 assert.equal(readyRetry(original,fresh,true),'blocked');
});
