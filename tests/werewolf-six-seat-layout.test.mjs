import assert from 'node:assert/strict';
import test from 'node:test';
import {sixSeatWerewolfLayout} from '../social/six-seat-layout.mjs';
test('Six-person geometry uses fixed game seats without renumbering after an ordinary roster change',()=>{
 const players=Array.from({length:6},(_,i)=>({id:'s'+i,name:'座'+(i+1),alive:i!==2}));
 const roster=players.filter(x=>x.id!=='s2').reverse().map(({id,name})=>({id,name,ready:true}));
 const layout=sixSeatWerewolfLayout('werewolf',{phase:'finished',players},roster);
 assert.deepEqual(layout.slice(0,3).map(p=>p.id),['s0','s1','s2']);
 assert.deepEqual(layout.slice(3).map(p=>p.id),['s3','s4','s5']);
 assert.deepEqual(layout[2],{id:'s2',name:'座3',historical:true});
 assert(!Object.keys(layout[2]).includes('role'));
 assert.equal(layout[3],roster.find(s=>s.id==='s3'));
});
test('Waiting rooms, other counts and other games keep their original layouts',()=>{
 assert.equal(sixSeatWerewolfLayout('werewolf',null,[]),null);
 for(const players of [4,5,7,8,9,10,11,12].map(n=>Array.from({length:n},(_,i)=>({id:'p'+i}))))
  assert.equal(sixSeatWerewolfLayout('werewolf',{phase:'speech',players},[]),null);
 for(const kind of ['werewords','avalon','cheese-thief','spectator'])
  assert.equal(sixSeatWerewolfLayout(kind,{phase:'speech',players:Array(6).fill({id:'p0'})},[]),null);
});
