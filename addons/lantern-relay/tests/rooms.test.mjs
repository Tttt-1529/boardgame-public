import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLanternRelayServer} from '../server/lantern-relay-local.mjs';
const check=(x,i)=>{assert.equal(x.seat,i);assert(x.game);const h=x.game.hands;
 assert(h[i].every(p=>!('s'in p)&&!('n'in p)));assert(h[1-i].every(p=>'s'in p&&'n'in p));
 assert(!('deck'in x.game)&&!('seed'in x.game));};
test('real HTTP seat-specific no-store response, conflicting actions, restarts, failure, and same-version restart intents',async()=>{
 const state=await mkdtemp(join(tmpdir(),'lantern-http-'));
 const fake=()=>42;
 let srv,u;
 const open=async()=>{srv=await createLanternRelayServer({dir:state,seedValue:fake});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port+'/api/lantern-relay/rooms';};
 const shut=async()=>{if(srv?.listening)await new Promise(resolve=>srv.close(resolve));};
 const R=async(path='',body,token)=>{const r=await fetch(u+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  const {x:p0}=await R('',{name:'操灯员甲'});const c='/'+p0.code;
  const {x:p1}=await R(c+'/join',{name:'操灯员乙'});
  const t=[p0.token,p1.token];
  await R(c+'/ready',{rev:p1.rev,match:0,ready:true},t[1]);
  const {x:wait}=await R(c,null,t[0]);const {x:g}=await R(c+'/start',{rev:wait.rev,match:0},t[0]);
  const {r,x:q}=await R(c,null,t[1]);check(g,0);check(q,1);assert.equal(r.headers.get('vary'),'Authorization');assert.match(r.headers.get('cache-control'),/no-store/);
  const auth=await R(c);assert.equal(auth.r.status,401);assert(!auth.x.game);
  const turn={rev:g.rev,match:g.match,action:{kind:'hint',axis:'s',value:g.game.hands[1][0].s}};
  assert.deepEqual((await Promise.all([R(c+'/act',turn,t[0]),R(c+'/act',turn,t[0])])).map(j=>j.r.status).sort(),[200,409]);
  const b=await Promise.all(t.map(async v=>(await R(c,null,v)).x));
  await shut();await open();const b2=await Promise.all(t.map(async v=>(await R(c,null,v)).x));assert.deepEqual(b,b2);
  for(let steps=0;steps<65;steps++){
   const a=(await R(c,null,t[0])).x;if(a.game.phase==='finished')break;
   const j=a.game.active,v=(await R(c,null,t[j])).x;
   const x=await R(c+'/act',{rev:v.rev,match:v.match,action:{kind:'signal',id:v.game.hands[j][0].id}},t[j]);
   assert.equal(x.r.status,200);
  }
  const f=(await R(c,null,t[0])).x;assert.equal(f.game.phase,'finished');
  const body={rev:f.rev,match:f.match,ready:true};
  assert.equal((await R(c+'/again',body,t[0])).r.status,200);
  const replay=await R(c+'/again',body,t[1]);assert.equal(replay.r.status,200);
  assert.equal(replay.x.match,2);assert.equal(replay.x.game.first,1);check(replay.x,1);
  assert.equal((await R(c+'/again',body,t[0])).r.status,409);
 }finally{await shut();await rm(state,{recursive:true,force:true});}
});
