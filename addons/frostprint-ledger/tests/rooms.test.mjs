import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createFrostprintLedgerServer} from '../server/frostprint-ledger-local.mjs';
import {steps} from './pilot.mjs';
test('real HTTP memory game: dark cards, stale actions, wrong pair reboot, open handoff, finish and replay',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'frost-http-'));let srv,u;
 const open=async()=>{srv=await createFrostprintLedgerServer({dir,seedValue:()=>18});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port;};
 const stop=async()=>{if(srv?.listening)await new Promise(r=>srv.close(r));};
 const R=async(path='',body,token)=>{const r=await fetch(u+'/api/frostprint-ledger/rooms'+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  for(const n of ['cover.svg','felt.svg','emblem.svg','catalog.json','index.html']){const z=await fetch(u+'/frostprint-ledger/'+n);assert(z.ok);assert((await z.text()).length>50);}
  const {x:a}=await R('',{name:'寒窗印师'}),c='/'+a.code,{x:b}=await R(c+'/join',{name:'深霜印师'}),t=[a.token,b.token];
  assert.equal((await R(c,null)).r.status,401);assert.equal((await R(c+'/start',{rev:b.rev,match:0},t[0])).r.status,409);
  const {x:w}=await R(c+'/ready',{rev:b.rev,match:0,ready:true},t[1]);
  const {x:v}=await R(c+'/start',{rev:w.rev,match:0},t[0]);assert.equal(v.game.cells.filter(x=>x.mode==='down').length,20);
  let last;
  for(let i=0;i<steps.length;i++){
   const [seat,action]=steps[i],old=(await R(c,null,t[seat])).x;
   const d={rev:old.rev,match:old.match,action};
   if(i===0){
    const out=await Promise.all([R(c+'/act',d,t[seat]),R(c+'/act',d,t[seat])]);
    assert.deepEqual(out.map(x=>x.r.status).sort(),[200,409]);last=out.find(x=>x.r.ok).x;
   }else{
    const out=await R(c+'/act',d,t[seat]);assert(out.r.ok,out.x.error);last=out.x;
   }
   assert(last.game.cells.every(c=>c.mode!=='down'||!('stamp' in c)));
   if(i===2){
    const before=await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x)));
    assert.deepEqual(before[0].game.open,[0,1]);assert.equal(before[1].game.active,1);
    assert.equal((await R(c+'/act',{rev:last.rev,match:1,action:{kind:'fold'}},t[0])).r.status,409);
    await stop();await open();assert.deepEqual(await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x))),before);
   }
  }
  assert.equal(last.game.phase,'finished');
  const n={rev:last.rev,match:last.match,ready:true};
  assert((await R(c+'/again',n,t[0])).r.ok);
  const q=await R(c+'/again',n,t[1]);assert(q.r.ok);assert.equal(q.x.match,2);assert.equal(q.x.game.first,1);assert.equal(q.x.game.cells.filter(x=>x.mode==='down').length,20);
 }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
