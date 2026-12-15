import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRoomHub} from '../server/room-hub.mjs';

test('room presence clears readiness, takes over native turns, restores seats and scopes voice to the room',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'board-room-presence-'));
 const a='1'.repeat(48),b='2'.repeat(48);
 const seat=(id,token)=>({id,name:id,tokenHash:createHash('sha256').update(token).digest('hex'),ready:true,ai:false});
 const room={code:'AABB0011',kind:'holdem',host:'A',version:1,seats:[seat('A',a),seat('B',b)],game:null};
 const social={code:'AABB0022',kind:'werewolf',host:'A',version:1,seats:[seat('A',a),seat('B',b)],game:null};
 const backend=initial=>{
  let current=initial;
  return {async read(code){return current?.code===code?structuredClone(current):null;},
   async save(value,expected){if(expected!==current.version)return false;current=structuredClone(value);return true;},
   async remove(code,version){if(current?.code!==code||current.version!==version)return false;current=null;return true;}};
 };
 const regular=backend(room),voiceGame=backend(social),empty=backend(null);
 let now=0,number=1;
 const hub=await createRoomHub(dir,{stores:{regular,social:voiceGame,richman:empty},locked:(_k,fn)=>fn(),choose:()=>number++,
  lifetime:{now:()=>now,sweepEvery:100000,seatGrace:10000}});
 async function call(path,token,body){
  const request=new Request('http://127.0.0.1'+path,{headers:{...(token&&{Authorization:'Bearer '+token}),...(body&&{'Content-Type':'application/json'})},
   ...(body&&{method:'POST',body:JSON.stringify(body)})});
  return hub.handle(request,async()=>{
   const store=path.includes('/social/')?voiceGame:regular,code=path.split('/').at(-1),r=await store.read(code);
   return Response.json({code:r.code,myId:token===a?'A':'B',version:r.version,seats:r.seats.map(s=>({id:s.id,name:s.name,ai:s.ai}))});
  });
 }
 try{
  const route='/api/holdem/'+room.code;
  const initial=await(await call(route,a)).json();
  const voice='/api/room-hub/voice?number='+initial.roomHub.number;
  await call(route,b);
  now=9000;
  await call(route,a);
  now=11000;
  const lobby=await(await call(route,a)).json();
  assert.deepEqual(lobby.seats.map(s=>[s.id,s.offline,s.ready]),[['A',false,true],['B',true,false]]);
  const resume=await(await call(route,b)).json();
  assert.equal(resume.seats[1].offline,false);
  assert.equal(resume.seats[1].ready,false);
  const passive=await call('/api/room-hub/seat?number='+initial.roomHub.number,b);
  assert.equal((await passive.json()).count,2);
  now=19500;await call(route,a);now=22000;
  const atStart=await regular.read(room.code);
  atStart.game={phase:'playing',players:[{id:'A',ai:false},{id:'B',ai:false}]};
  await regular.save({...atStart,version:atStart.version+1},atStart.version);
  await call(route,a);
  const playing=await regular.read(room.code);
  assert.equal(playing.seats[1].ai,'professional');
  assert.equal(playing.game.players[1].ai,'professional');
  await call(route,b);
  const returned=await regular.read(room.code);
  assert.equal(returned.seats[1].ai,false);
  assert.equal(returned.game.players[1].ai,false);
  assert.equal(returned.seats[1].offline,undefined);
  assert.equal(returned.seats.length,2);

  const packet={mime:'audio/webm',audio:'AAEC'};
  assert.equal((await call(voice,a,packet)).status,200);
  assert.equal((await call(voice,a,packet)).status,429);
  const heard=await(await call(voice,b)).json();
  assert.deepEqual(heard.chunks.map(({id,audio})=>[id,audio]),[['A','AAEC']]);
  assert(!Object.hasOwn(heard.chunks[0],'sender'));
  assert.deepEqual((await(await call(voice,a)).json()).chunks,[]);
  assert.equal((await call(voice,'3'.repeat(48))).status,403);
  const r=await(await call('/api/social/'+social.code,a)).json();
  assert.equal((await call('/api/room-hub/voice?number='+r.roomHub.number,a,packet)).status,403);
 }finally{await hub.close();await rm(dir,{recursive:true,force:true});}
});
