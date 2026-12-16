import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSION } from '../public/richman/next/catalog.mjs';
import {richmanRematchPanel,richmanSeatStatus} from '../public/richman/next/room-seating.mjs';
function room(options={}){
 return {engine:VERSION,myId:'a',host:'a',mode:'free',settings:{lord:'harbor'},game:{phase:'finished'},
  seats:[{id:'a',name:'岚舟',ai:false,away:false,ready:false},{id:'b',name:'绒团',ai:false,away:false,ready:false}],...options};
}
const rule=(r)=>richmanRematchPanel(r,{version:VERSION});
test('one truthful next handshake: waiting → ready → cancelled; metadata remains unchanged',()=>{
 const r=room(),a=rule(r);
 assert.equal(a.mayRestart,false);assert.equal(a.reason,'waiting');
 assert.deepEqual(a.rows.map(p=>p.state),['host','waiting']);assert.deepEqual(a.waiting.map(p=>p.id),['b']);
 const b=rule({...r,myId:'b'});
 assert.equal(b.mayReady,true);assert.equal(b.mayRestart,false);
 r.seats[1].ready=true;
 assert.equal(rule(r).mayRestart,true);
 assert.equal(rule({...r,myId:'b'}).current.state,'ready');
 r.seats[1].ready=false;
 assert.equal(rule(r).mayRestart,false);
 assert.equal(r.seats[0].ready,false);
});
test('an absent seat is removed from next-match eligibility without silently changing the display roster',()=>{
 const r=room();r.seats[1].away=true;r.seats[1].ready=true;
 assert.equal(rule(r).reason,'minimum');assert.equal(rule(r).rows[1].state,'away');
 assert.equal(rule({...r,myId:'b'}).mayReady,false);
 const named={...r,mode:'challenge',settings:{lord:'doctor'}};
 assert.equal(rule(named).minimum,1);assert.equal(rule(named).mayRestart,true);
 assert.equal(rule({...named,engine:'legacy'}).mayRestart,false);
 assert.equal(richmanSeatStatus(r,{version:VERSION}).active.length,2);
 assert.equal(richmanSeatStatus(r,{version:VERSION,next:true}).active.length,1);
});
test('computers are ready already but final state and membership still gate the actual controls',()=>{
 const r=room();r.seats[1].ai=true;
 assert.equal(rule(r).mayRestart,true);
 assert.equal(rule({...r,myId:'b'}).mayReady,false);
 assert.equal(rule({...r,game:{phase:'playing'}}).mayRestart,false);
 assert.equal(rule({...r,myId:'none'}).mayRestart,false);
 assert.deepEqual(rule(r).rows.map(p=>p.state),['host','ai']);
});
