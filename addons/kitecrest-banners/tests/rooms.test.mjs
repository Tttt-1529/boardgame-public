import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createKitecrestBannersServer} from '../server/kitecrest-banners-local.mjs';
import {pilot} from './pilot.mjs';
test('real HTTP two seats: no shared hidden hand, conflict, room restart, qualifying settlement and simultaneous replay',async()=>{
 const state=await mkdtemp(join(tmpdir(),'kitecrest-http-'));let srv,u;
 const open=async()=>{srv=await createKitecrestBannersServer({dir:state,seedValue:()=>19});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port;};
 const stop=async()=>{if(srv?.listening)await new Promise(r=>srv.close(r));};
 const R=async(path='',body,token)=>{const r=await fetch(u+'/api/kitecrest-banners/rooms'+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  for(const n of ['cover.svg','sky.svg','emblem.svg','catalog.json','index.html']){
   const z=await fetch(u+'/kitecrest-banners/'+n);assert(z.ok);assert((await z.text()).length>50);
  }
  const {x:p0}=await R('',{name:'燕引席'}), c='/'+p0.code, {x:p1}=await R(c+'/join',{name:'松风席'});
  const t=[p0.token,p1.token];
  assert.equal((await R(c,null)).r.status,401);
  assert.equal((await R(c+'/start',{rev:p1.rev,match:0},t[0])).r.status,409);
  const {x:w}=await R(c+'/ready',{rev:p1.rev,match:0,ready:true},t[1]);
  const {x:v}=await R(c+'/start',{rev:w.rev,match:0},t[0]);
  assert(!('deck' in v.game)&&!('hand' in v.game.players[1]));
  const z=await R(c,null,t[1]);assert(z.r.ok&&!('hand' in z.x.game.players[0])&&z.x.game.players[1].hand.length===4);
  assert.equal(z.r.headers.get('vary'),'Authorization');
  const d={rev:v.rev,match:v.match,action:pilot(v.game)};
  assert.deepEqual((await Promise.all([R(c+'/act',d,t[0]),R(c+'/act',d,t[0])])).map(x=>x.r.status).sort(),[200,409]);
  const before=(await R(c,null,t[0])).x;await stop();await open();
  const after=(await R(c,null,t[0])).x;assert.deepEqual(before,after);
  for(let n=0;n<36;n++){
   let x=(await R(c,null,t[0])).x;if(x.game.phase==='finished')break;
   const i=x.game.active;if(i===1)x=(await R(c,null,t[1])).x;
   const r=await R(c+'/act',{rev:x.rev,match:x.match,action:pilot(x.game)},t[i]);assert.equal(r.r.status,200);
  }
  const {x:f}=await R(c,null,t[0]);assert.equal(f.game.phase,'finished');
  const b={rev:f.rev,match:f.match,ready:true};
  assert.equal((await R(c+'/again',b,t[0])).r.status,200);
  const k=await R(c+'/again',b,t[1]);assert.equal(k.r.status,200);assert.equal(k.x.match,2);assert.equal(k.x.game.first,1);
 }finally{await stop();await rm(state,{recursive:true,force:true});}
});
