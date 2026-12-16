import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLoomshiftWeaversServer} from '../server/loomshift-weavers-local.mjs';
import {pilot} from './pilot.mjs';
test('real rooms closed transport, invalid actions, conflict, visible replay, service restart, winner and simultaneous ready',async()=>{
 const state=await mkdtemp(join(tmpdir(),'loomshift-http-'));let srv,u;
 const open=async()=>{srv=await createLoomshiftWeaversServer({dir:state,seedValue:()=>97});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port;};
 const stop=async()=>{if(srv?.listening)await new Promise(r=>srv.close(r));};
 const R=async(path='',body,token)=>{const r=await fetch(u+'/api/loomshift-weavers/rooms'+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  for(const n of ['cover.svg','loom.svg','emblem.svg','catalog.json','index.html']){
   const z=await fetch(u+'/loomshift-weavers/'+n);assert(z.ok);assert((await z.text()).length>50);
  }
  const {x:p0}=await R('',{name:'织匠甲'}), c='/'+p0.code, {x:p1}=await R(c+'/join',{name:'织匠乙'});
  const token=[p0.token,p1.token];
  assert.equal((await R(c,null)).r.status,401);
  assert.equal((await R(c+'/start',{rev:p1.rev,match:0},token[0])).r.status,409);
  const {x:w}=await R(c+'/ready',{rev:p1.rev,match:0,ready:true},token[1]);
  const {x:v}=await R(c+'/start',{rev:w.rev,match:0},token[0]);
  assert(!('deck' in v.game));
  const d={rev:v.rev,match:v.match,action:pilot(v.game)};
  assert.deepEqual((await Promise.all([R(c+'/act',d,token[0]),R(c+'/act',d,token[0])])).map(x=>x.r.status).sort(),[200,409]);
  const before=(await R(c,null,token[0])).x;
  await stop();await open();const after=(await R(c,null,token[0])).x;assert.deepEqual(before,after);
  for(let n=0;n<70;n++){
   const {x:q}=await R(c,null,token[0]);if(q.game.phase==='finished')break;
   const z=await R(c+'/act',{rev:q.rev,match:q.match,action:pilot(q.game)},token[q.game.active]);assert.equal(z.r.status,200);
  }
  const {x:f}=await R(c,null,token[0]);assert.equal(f.game.phase,'finished');
  const b={rev:f.rev,match:f.match,ready:true};
  assert.equal((await R(c+'/again',b,token[0])).r.status,200);
  const z=await R(c+'/again',b,token[1]);assert.equal(z.r.status,200);assert.equal(z.x.match,2);assert.equal(z.x.game.first,1);
 }finally{await stop();await rm(state,{recursive:true,force:true});}
});
