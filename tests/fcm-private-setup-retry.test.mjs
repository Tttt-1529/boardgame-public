import test from 'node:test';
import assert from 'node:assert/strict';
import {retryPrivateSetupSubmission} from '../app/fcm-life/private-setup-retry.mjs';

const room=(phase,version,pendingPlayers=['mine'],round=1)=>({code:'DEADBEEF',myId:'mine',version,game:{phase,round,pendingPlayers}});
test('a parallel seat advance can re-submit the same own secret setup once',()=>{
 for(const type of ['reserve','restructure'])assert.equal(retryPrivateSetupSubmission(room(type,3),room(type,4),{type}),true);
});
test('setup retry is blocked across changed identity, room, round, phase, or if already submitted',()=>{
 const before=room('reserve',3),action={type:'reserve',value:200};
 for(const current of [
  room('reserve',3),
  room('reserve',4,[]),
  room('reserve',4,['mine'],2),
  room('restructure',4),
  {...room('reserve',4),myId:'someone-else'},
  {...room('reserve',4),code:'ANOTHER1'},
  {...room('reserve',4),membership:{away:true}},
 ])assert.equal(retryPrivateSetupSubmission(before,current,action),false);
 for(const type of ['placeRestaurant','order','pay','cleanup','next'])assert.equal(retryPrivateSetupSubmission(room(type,3),room(type,4),{type}),false);
});
