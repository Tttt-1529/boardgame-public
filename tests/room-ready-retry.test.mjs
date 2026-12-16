import test from 'node:test';
import assert from 'node:assert/strict';
import {readyRetry} from '../public/room-ready-retry.mjs';

test('retry an absolute own ready state once only in the same known completed match and current room',()=>{
 const before={code:'SOABCDEF',myId:'b',host:'a',version:17,game:{phase:'finished',createdAt:2100},
  membership:{lobby:true,away:false},seats:[{id:'a',human:true},{id:'b',human:true,ready:false},{id:'c',human:true}]};
 const fresh=structuredClone(before);fresh.version++;fresh.seats[2].ready=true;
 assert.equal(readyRetry(before,fresh,true),'retry');
 fresh.seats[1].ready=true;
 assert.equal(readyRetry(before,fresh,true),'already');
 assert.equal(readyRetry(before,fresh,false),'retry');
 for(const x of [
  {...fresh,code:'SO012234'}, {...fresh,version:17}, {...fresh,myId:'c'}, {...fresh,host:'c'},
  {...fresh,game:{phase:'finished',createdAt:2200}},
  {...fresh,game:{phase:'speech',createdAt:2100}},
  {...fresh,game:{phase:'finished'}},
  {...fresh,seats:[...fresh.seats,{id:'d'}]},
  {...fresh,membership:{lobby:true,away:true}},
 ])assert.equal(readyRetry(before,x,true),'blocked');
 const lobby={...before,game:null},otherLobby={...fresh,game:null};
 assert.equal(readyRetry(lobby,otherLobby,true),'already');
 assert.equal(readyRetry(lobby,fresh,true),'blocked');
});


import {createHash} from 'node:crypto';
import {withRoomMembership} from '../server/room-membership.mjs';

test('distinct social seats can ready against one finished epoch, never against another epoch or pending match',async()=>{
 const token={a:'a'.repeat(48),b:'b'.repeat(48),c:'c'.repeat(48)};
 const hashed=s=>createHash('sha256').update(s).digest('hex');
 let room={kind:'werewords',code:'SOABCDEF',host:'a',version:17,
  game:{phase:'finished',createdAt:2100},seats:Object.keys(token).map(id=>({id,ready:false,tokenHash:hashed(token[id])}))};
 const store={
  async read(code){return code===room.code?structuredClone(room):null;},
  async save(next,v){if(room.version!==v)return false;room=structuredClone(next);return true;},
 };
 const route=async (seat,op,body)=>withRoomMembership(new Request('http://local.test/api/social/'+room.code+'/'+op,{
  method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token[seat]},body:JSON.stringify(body),
 }),store,'social',async (active)=>{const r=await active.read(room.code);return Response.json({code:r.code,host:r.host,version:r.version,myId:seat,seats:r.seats.map(x=>({id:x.id})),game:r.game});});
 assert.equal((await route('b','ready',{ready:true,version:17,readyForMatch:2100})).status,200);
 assert.equal((await route('c','ready',{ready:true,version:17,readyForMatch:2100})).status,200);
 assert.deepEqual(room.seats.map(s=>s.ready),[false,true,true]);
 assert.equal((await route('b','kick',{playerId:'c',version:17,readyForMatch:2100})).status,409);
 assert.equal((await route('b','ready',{ready:false,version:room.version,readyForMatch:2000})).status,409);
 room.game={phase:'speech',createdAt:2200};room.version++;
 assert.equal((await route('b','ready',{ready:false,version:17,readyForMatch:2100})).status,409);
 assert.equal(room.seats[1].ready,true);
});
