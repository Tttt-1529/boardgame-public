import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';
import {tableOverviewSnapshot} from '../public/table-entry.mjs';

test('Public embedded table overview retains counts and turn without seat details or card identities',()=>{
 const p={id:'p0',name:'琥珀',score:4,tokens:{white:2,unused:'not public'},bonuses:{blue:1},cards:['CARD-PUBLIC'],reserved:[{tier:1,card:'CARD-PRIVATE'}],nobles:[2],hand:['HAND-PRIVATE']};
 const view=tableOverviewSnapshot({kind:'splendor',code:'SP123456',version:4,myId:'p0',token:'seat only',game:{players:[p],active:0,phase:'playing',pending:{secret:'private'},deck:['sentinel']}});
 assert.deepEqual(view.game.players[0],{id:'p0',name:'琥珀',score:4,tokens:{white:2},bonuses:{blue:1},developmentCount:1,reservedCount:1,nobleCount:1});
 assert.equal(view.game.active,0);assert(!('token' in view)&&!('pending' in view.game)&&!('deck' in view.game));
 assert.deepEqual(tableOverviewSnapshot(view),view);
});

test('Loopback-only watch is explicitly enabled; ordinary anonymous pack is unchanged',async t=>{
 const {server,url}=await startSourcePreview({port:0});
 t.after(()=>new Promise(ok=>server.close(ok)));
 assert.equal((await fetch(url+'/room-watch.html')).status,404);
});

for(const kind of ['splendor','exploding-kittens']){
 test('Opt-in local closed-eye watch preserves original '+kind+' seat privacy and only shows public state',async t=>{
  const {server,url}=await startSourcePreview({port:0,localBlindWatch:true});
  t.after(()=>new Promise(ok=>server.close(ok)));
  const base='/api/table-rooms/'+kind;
  async function call(path,token,body,expected=200){
   const r=await fetch(url+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const p=await r.json();assert.equal(r.status,expected,JSON.stringify(p));return p;
  }
  const host=await call(base,null,{name:'雾港'},201);
  const path=base+'/'+host.code;
  const guest=await call(path+'/join',null,{name:'白塔'});
  const ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  await call(path+'/start',host.token,{version:ready.version});
  const watched=(await call(path+'/join',null,{name:'旅客'},409)).spectator;
  const a='/api/room-hub/audience?number='+watched.number;
  const view=await call(a,watched.token);
  assert.equal(view.readOnly,true);assert.equal(view.noAudio,true);assert.equal(view.audience.mode,'blind');assert.equal(view.watching,true);assert.equal(view.state.players.length,2);
  assert(view.state.players.every(p=>!('hand' in p)&&!('role' in p)));
  if(kind==='exploding-kittens'){
   assert(view.state.players.every(p=>p.handCount>0));
   const own=await call(path,host.token);
   assert(own.game.players.find(p=>p.id===own.myId).hand.length>0);
  }
  await call('/api/room-hub/audience/leave?number='+watched.number,watched.token,{});
  assert((await call(path,guest.token)).game);
 });
}

test('Original Splendor proceeds from launch to 15-point settlement and rematch with one read-only blind observer',async()=>{
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const {createRoomHub}=await import('../server/room-hub.mjs'),{MemoryTableRoomStore}=await import('../server/table-rooms.mjs'),{withRoomMembership}=await import('../server/room-membership.mjs');
 const {handleTableRequest}=await import('../server/kittens-fun.mjs'),G=await import('../public/splendor/engine.mjs'),{professionalSplendorAction}=await import('../public/splendor/professional3.mjs');
 const dir=await mkdtemp(join(tmpdir(),'a2-deep-splendor-')),s=new MemoryTableRoomStore(),empty={read:async()=>null};
 const hub=await createRoomHub(dir,{stores:{regular:s,social:empty,richman:empty},locked:(_,run)=>run(),blindAudienceGames:new Set(['splendor'])});
 const wall=Date.now;let now=wall();
 Date.now=()=>now;
 try{
  const base='/api/table-rooms/splendor',dispatch=req=>withRoomMembership(req,s,'table-rooms',(store,r)=>handleTableRequest(r,store,now));
  async function call(path,token,body,expected=200){
   const req=new Request('http://127.0.0.1'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const r=await hub.handle(req,dispatch),p=await r.json();
   assert.equal(r.status,expected,JSON.stringify(p));return p;
  }
  const host=await call(base,null,{name:'琥珀'},201),path=base+'/'+host.code;
  const guest=await call(path+'/join',null,{name:'青釉'});
  const given=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  await call(path+'/start',host.token,{version:given.version});
  const watcher=(await call(path+'/join',null,{name:'原观战席'},409)).spectator;
  const startedViews=await Promise.all([host,guest].map(p=>call(path,p.token)));
  assert.deepEqual(startedViews.map(p=>p.seats.find(q=>q.id===p.myId).name),['琥珀','青釉']);
  const tokens=Object.fromEntries(startedViews.map((p,i)=>[p.myId,[host,guest][i].token]));
  let observed=0,played=0,buys=0,firstScore=-1;
  function noPrivate(p){return !('hand' in p)&&!('role' in p)&&!('reserved' in p);}
  while(played<240){
   now+=5000;
   const baseView=await call(path,host.token);
   if(baseView.game.phase==='finished')break;
   now=Math.max(now,(baseView.presentation?.endsAt??0)+1);
   const id=G.actorId(baseView.game),acting=await call(path,tokens[id]);
   assert.equal(acting.myId,id);
   const next=professionalSplendorAction(acting.game,id)??G.botAction(acting.game,id);
   await call(path+'/action',tokens[id],{version:acting.version,action:next});
   played++;if(next.type==='buy')buys++;
   if(played%5===0){
    const watch=await call('/api/room-hub/audience?number='+watcher.number,watcher.token);
    assert(watch.state.players.every(noPrivate));
    const max=Math.max(...watch.state.players.map(p=>p.score||0));
    assert(max>=firstScore);firstScore=max;observed++;
   }
  }
  const settled=await call(path,host.token);
  assert.equal(settled.game.phase,'finished');assert.equal(settled.game.finishReason,'target');
  assert(settled.game.turnCount%2===0&&Math.max(...settled.game.players.map(p=>p.score))>=15&&settled.game.winners.length>0);
  assert(buys>8&&observed>3);
  const watch=await call('/api/room-hub/audience?number='+watcher.number,watcher.token);
  assert.equal(watch.state.phase,'finished');assert(watch.state.players.every(noPrivate));
  assert.deepEqual(watch.state.players.map(p=>p.score),settled.game.players.map(p=>p.score));
  const oldPlayers=settled.game.players.map(p=>p.id).sort();
  const againReady=await call(path+'/ready',guest.token,{version:settled.version,ready:true});
  const replay=await call(path+'/rematch',host.token,{version:againReady.version});
  assert.equal(replay.game.turnCount,0);assert.deepEqual(replay.game.players.map(p=>p.id).sort(),oldPlayers);
  const returned=await Promise.all([host,guest].map(p=>call(path,p.token)));
  assert.deepEqual(returned.map(p=>p.seats.find(q=>q.id===p.myId).name),['琥珀','青釉']);
  assert(returned.every(p=>p.roomHub.number===watcher.number));
  const newWatch=await call('/api/room-hub/audience?number='+watcher.number,watcher.token);
  assert.equal(newWatch.watching,true);assert.equal(newWatch.state.phase,'playing');assert(newWatch.state.players.every(noPrivate));
  console.log(JSON.stringify({deepSplendor:{acceptedActions:played,buys,observerCheckpoints:observed,points:settled.game.players.map(p=>p.score),finishReason:settled.game.finishReason,readyAndFreshSameRoom:true}}));
 }finally{Date.now=wall;await hub.close();await rm(dir,{recursive:true,force:true});}
});
