import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createRoomHub} from '../server/room-hub.mjs';
import {withRoomMembership,changeMembership} from '../server/room-membership.mjs';
import {createGame} from '../engine/game.mjs';
import {handleRoomRequest} from '../server/rooms.mjs';
import {handleHoldemRequest} from '../server/holdem-rooms.mjs';
import {MemoryRoomStore} from '../server/storage.mjs';
import {createSocialRouter} from '../social/server-v2.mjs';
import {switchOptions} from '../public/room-hub-catalog.mjs';

test('结算后已退桌的真人不占换游戏容量，其余真人和电脑的限额分开',()=>{
 const players=[{id:'a',human:true},{id:'b',human:true,away:true},{id:'c',human:true},{id:'d',human:true},{id:'e',human:true},{id:'bot',ai:true}];
 const splendor=switchOptions(players).find(g=>g.id==='splendor');
 assert.equal(splendor.disabled,false);
 assert.equal(splendor.removedBots,1);
});

test('共享房间生命周期：已结束的公开结果保留原名单，主动离席不再标为可接回',()=>{
 const r={kind:'holdem',host:'a',seats:[{id:'a',tokenHash:'synthetic-a'},{id:'b',tokenHash:'synthetic-b'}],game:{phase:'finished',players:[{id:'a'},{id:'b'}]}};
 changeMembership(r,'b','leave');
 assert.equal(r.seats.find(x=>x.id==='b').away,true);
 assert.equal(r.game.phase,'finished');
 assert.deepEqual(r.game.players.map(x=>x.id),['a','b']);
});

test('权威双游戏切换合同：快餐结算后的主动离席不被拉入下一桌，原房号和其余凭据保留',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'room-handoff-contract-'));
 const store=new MemoryRoomStore(),empty={read:async()=>null};
 const hub=await createRoomHub(dir,{stores:{regular:store,social:empty,richman:empty},locked:(_,fn)=>fn()});
 try{
  const dispatch=req=>{
   const holdem=new URL(req.url).pathname.startsWith('/api/holdem');
   return withRoomMembership(req,store,holdem?'holdem':'rooms',(s,r)=>holdem?handleHoldemRequest(r,s):handleRoomRequest(r,s));
  };
  async function send(path,token=null,body=null,direct=false,code=200){
   const req=new Request('http://localhost'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const r=await (direct?dispatch(req):hub.handle(req,dispatch)),p=await r.json();
   assert.equal(r.status,code,JSON.stringify(p));return p;
  }
  const a=await send('/api/rooms',null,{name:'房主'},false,201),room='/api/rooms/'+a.code;
  const left=await send(room+'/join',null,{name:'已离席'}),kept=await send(room+'/join',null,{name:'仍在席'});
  // Trusted finished snapshot for a lifecycle test, not a fabricated action response.
  const snapshot=await store.read(a.code),expected=snapshot.version++;
  snapshot.game=createGame(snapshot.seats,{seed:51});snapshot.game.phase='finished';snapshot.game.winner=a.myId;
  assert(await store.save(snapshot,expected));
  const before=await send(room,left.token);
  const out=await send(room+'/leave',left.token,{version:before.version},true);
  assert.equal(out.closed,false);
  const old=await store.read(a.code);
  assert(old.seats.find(x=>x.id===left.myId).away);
  const offered=await send(room,a.token);
  assert.equal(offered.roomHub.canSwitch,true);
  const switched=await send('/api/room-hub/switch',a.token,{number:offered.roomHub.number,version:offered.version,game:'holdem'});
  assert.equal(switched.removedBots,0);
  assert.equal(switched.roomRedirect.number,offered.roomHub.number);
  assert.notEqual(switched.roomRedirect.code,a.code);
  const target='/api/holdem/'+switched.roomRedirect.code;
  const [host,guest]=await Promise.all([send(target,a.token),send(target,kept.token)]);
  for(const view of [host,guest]){
   assert.equal(view.game,null);
   assert.deepEqual({returnable:out.returnable,names:view.seats.map(s=>s.name)},{returnable:false,names:['房主','仍在席']});
   assert(view.seats.every(x=>!('tokenHash' in x)&&!('token' in x)));
   assert.equal(view.roomHub.number,offered.roomHub.number);
  }
  assert.equal(host.seats.find(s=>s.id===host.myId).name,'房主');
  assert.equal(guest.seats.find(s=>s.id===guest.myId).name,'仍在席');
  assert.notEqual(guest.myId,kept.myId);
  const replaySource=await store.read(a.code);
  assert.equal(replaySource.game.phase,'finished');
  assert(replaySource.seats.find(x=>x.id===left.myId).away);
 }finally{await hub.close();await rm(dir,{recursive:true,force:true});}
});

test('原生阿瓦隆给每位真人相同的公开开局标记，并接受同一结算版本的四席准备',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'avalon-ready-contract-'));
 const social=createSocialRouter(dir);
 try{
  async function http(path,token,body){
   const req=new Request('http://localhost/api/social'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const r=await withRoomMembership(req,social.store,'social',(_s,request)=>social.handle(request));
   const data=await r.json();assert(r.ok,JSON.stringify(data));return data;
  }
  const host=await http('',null,{kind:'avalon',name:'房主'}),path='/'+host.code,guests=[];
  let room=host;
  for(const name of ['石桥','月湾','白塔','松风']){room=await http(path+'/join',null,{name});guests.push(room);}
  for(const guest of guests)room=await http(path+'/ready',guest.token,{version:room.version,ready:true});
  const started=await http(path+'/start',host.token,{version:room.version});
  const actual=await social.store.read(host.code);
  assert.equal(started.game.createdAt,actual.game.createdAt);
  // Trusted fixture establishes a completed match after confirming native start.
  const from=actual.version++;actual.game.phase='finished';actual.game.winner='good';
  for(const seat of actual.seats)seat.ready=false;
  assert(await social.store.save(actual,from));
  const reads=await Promise.all(guests.map(p=>http(path,p.token)));
  assert(reads.every(r=>r.version===actual.version&&Number.isSafeInteger(r.game.createdAt)&&r.game.createdAt===actual.game.createdAt));
  for(const [i,each] of reads.entries())await http(path+'/ready',guests[i].token,{version:each.version,ready:true,readyForMatch:each.game.createdAt});
  const done=await http(path,host.token);
  assert(done.membership.canStart&&done.seats.filter(x=>x.ready).length===4);
 }finally{social.close();await rm(dir,{recursive:true,force:true});}
});
