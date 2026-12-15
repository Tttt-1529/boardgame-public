import assert from 'node:assert/strict';
import test from 'node:test';
import {duelField,duelDieStates} from '../public/magical-athlete/presentation-v49/duel-field.mjs';
import {boardHeading,modelProfile} from '../public/magical-athlete/presentation-v49/model-profile.mjs';
import {RACERS} from '../public/magical-athlete/presentation-v49/roster.mjs';
import {coordinate} from '../public/magical-athlete/presentation-v49/scene-config.mjs';

test('the first physical die keeps its slot while the second rolls and only the loser dims',()=>{
 const match={challenger:'duelist',opponent:'baba',values:[3,null],loser:null};
 const throwing=duelDieStates(match,{duel:true,runner:'baba',value:5});
 assert.deepEqual(throwing,[{value:3,rolling:false,shown:true,lost:false},{value:null,rolling:true,shown:true,lost:false}]);
 const result=duelDieStates({...match,values:[3,5],loser:'duelist'},null);
 assert.deepEqual(result.map(d=>d.lost),[true,false]);
 for(const at of [0,7,14,19,28,30]){
  const {slots,center,forward}=duelField(at,30),tile=coordinate(at);
  assert(Math.abs(Math.hypot(slots[0].x-slots[1].x,slots[0].z-slots[1].z)-1.68)<1e-7);
  assert(Math.abs((center.x-tile.x)*forward.x+(center.z-tile.z)*forward.z)<1e-7);
 }
});

test('every role has authored depth and axis corrections preserve the measured flight and horse directions',()=>{
 assert.equal(RACERS.length,36);
 for(const {id} of RACERS){
  const {heading,depth}=modelProfile(id);
  assert(Number.isFinite(heading)&&depth>1);
 }
 const horse=modelProfile('centaur'),airship=modelProfile('blimp');
 assert(Math.cos(horse.heading)<-.94);
 assert(Math.sin(airship.heading)<-.99);
});

test('all 36 idle rigs show the card front to the camera and retain their travel direction during movement',()=>{
 for(const {id} of RACERS){
  const profile=modelProfile(id);
  for(const audience of [0,.14,-.35,2.8]){
   assert(Math.abs(boardHeading(profile,audience)-profile.heading-profile.portrait-audience)<1e-12,id);
   for(const travel of [0,Math.PI/2,-Math.PI/2,Math.PI])assert.equal(boardHeading(profile,audience,travel),travel,id);
  }
 }
});
