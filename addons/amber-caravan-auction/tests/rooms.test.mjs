import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAmberCaravanAuctionServer} from '../server/amber-caravan-auction-local.mjs';
import {pilot} from './pilot.mjs';
test('real HTTP escrow, sealed two-seat CAS, privacy, full result, restart and rematch',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'amber-http-'));let srv,u;
 const open=async()=>{srv=await createAmberCaravanAuctionServer({dir,seedValue:()=>18});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port;};
 const stop=async()=>{if(srv?.listening)await new Promise(r=>srv.close(r));};
 const R=async(path='',body,token)=>{const r=await fetch(u+'/api/amber-caravan-auction/rooms'+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  for(const n of ['cover.svg','felt.svg','emblem.svg','catalog.json','index.html']){
   const z=await fetch(u+'/amber-caravan-auction/'+n);assert(z.ok);assert((await z.text()).length>50);
  }
  const {x:a}=await R('',{name:'早霞商队'}),c='/'+a.code,{x:b}=await R(c+'/join',{name:'青幕商队'}),t=[a.token,b.token];
  assert.equal((await R(c,null)).r.status,401);assert.equal((await R(c+'/start',{rev:b.rev,match:0},t[0])).r.status,409);
  const {x:w}=await R(c+'/ready',{rev:b.rev,match:0,ready:true},t[1]);
  const {x:v}=await R(c+'/start',{rev:w.rev,match:0},t[0]);assert.equal(v.game.market.length,2);
  const post=(v,a)=>({rev:v.rev,match:v.match,action:a});
  const p=post(v,{kind:'bid',coins:1,stage:v.game.stage});
  assert.deepEqual((await Promise.all([R(c+'/act',p,t[0]),R(c+'/act',p,t[0])])).map(x=>x.r.status).sort(),[200,409]);
  let f=(await R(c,null,t[0])).x;
  while(f.game.phase==='auction'){
   const i=f.game.active;f=(await R(c,null,t[i])).x;
   const {r,x}=await R(c+'/act',post(f,pilot(f.game,i)),t[i]);assert(r.ok,x.error);f=x;
  }
  let [z0,z1]=await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x)));
  const first=pilot(z0.game,0);
  const revealFirst=await R(c+'/act',post(z0,first),t[0]);assert.equal(revealFirst.r.status,200);
  const hidden=(await R(c,null,t[1])).x;
  assert.equal(hidden.game.ownPending,null);assert.deepEqual(hidden.game.ready,[true,false]);assert.deepEqual(hidden.game.notes,z1.game.notes);
  const before=await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x)));
  await stop();await open();assert.deepEqual(await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x))),before);
  const late=(await R(c+'/act',post(z1,pilot(z1.game,1)),t[1]));
  assert(late.r.ok);assert.equal(late.x.game.deliveries.length,1);
  for(let i=1;i<4;i++){
   [z0,z1]=await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x)));assert.equal(z0.rev,z1.rev);
   const cmds=[z0,z1].map((x,j)=>post(x,pilot(x.game,j)));
   const answers=await Promise.all(cmds.map((v,j)=>R(c+'/act',v,t[j])));
   assert(answers.every(y=>y.r.ok),answers.map(x=>x.x.error).join(', '));
   const g=(await R(c,null,t[0])).x.game;assert.equal(g.deliveries.length,i+1);
   assert.equal((await R(c+'/act',cmds[0],t[0])).r.status,409);
  }
  f=(await R(c,null,t[0])).x;assert.equal(f.game.phase,'finished');
  const n={rev:f.rev,match:f.match,ready:true};
  assert((await R(c+'/again',n,t[0])).r.ok);
  const rev=await R(c+'/again',n,t[1]);assert(rev.r.ok);assert.equal(rev.x.game.first,1);assert.equal(rev.x.match,2);
 }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
