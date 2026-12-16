import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGearstampDispatchServer} from '../server/gearstamp-dispatch-local.mjs';
import {pilot} from './pilot.mjs';
test('ordinary HTTP two robots: exact stages, one isolated seal across cold boot, CAS, early final and replay',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'gear-http-'));let srv,u;
 const open=async()=>{srv=await createGearstampDispatchServer({dir,seedValue:()=>18});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port;};
 const stop=async()=>{if(srv?.listening)await new Promise(r=>srv.close(r));};
 const R=async(path='',body,token)=>{const r=await fetch(u+'/api/gearstamp-dispatch/rooms'+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  for(const n of ['cover.svg','felt.svg','emblem.svg','catalog.json','index.html']){const z=await fetch(u+'/gearstamp-dispatch/'+n);assert(z.ok);assert((await z.text()).length>50);}
  const {x:a}=await R('',{name:'铜轨机匠'}),c='/'+a.code,{x:b}=await R(c+'/join',{name:'釉轮机匠'}),t=[a.token,b.token];
  assert.equal((await R(c,null)).r.status,401);assert.equal((await R(c+'/start',{rev:b.rev,match:0},t[0])).r.status,409);
  const {x:w}=await R(c+'/ready',{rev:b.rev,match:0,ready:true},t[1]);
  const {x:v}=await R(c+'/start',{rev:w.rev,match:0},t[0]);assert.equal(v.game.stage,'G0');
  const post=(v,a)=>({rev:v.rev,match:v.match,action:a});
  const p=t.map((_,i)=>post(v,pilot(v.game,i)));
  const fd=await R(c+'/act',p[0],t[0]);assert.equal(fd.r.status,200);
  const hidden=(await R(c,null,t[1])).x;assert.equal(hidden.game.ownPending,null);assert.deepEqual(hidden.game.ready,[true,false]);assert.equal(hidden.game.last,null);
  assert((await R(c+'/act',p[0],t[0])).r.ok);
  assert.equal((await R(c+'/act',post(fd.x,{...p[0].action,cmds:['H','H','H']}),t[0])).r.status,409);
  const before=await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x)));
  await stop();await open();assert.deepEqual(await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x))),before);
  assert((await R(c+'/act',p[1],t[1])).r.ok);
  for(let i=1;i<4;i++){
   const z=await Promise.all(t.map(q=>R(c,null,q).then(q=>q.x)));assert.equal(z[0].rev,z[1].rev);
   const cmds=z.map((x,j)=>post(x,pilot(x.game,j)));
   const answers=await Promise.all(cmds.map((v,j)=>R(c+'/act',v,t[j])));
   assert(answers.every(y=>y.r.ok),answers.map(x=>x.x.error).join(', '));
   const g=(await R(c,null,t[0])).x.game;
   if(i===1)assert.deepEqual(g.last.beats[1].blocked,['swap','swap']);
   assert.equal((await R(c+'/act',cmds[0],t[0])).r.status,409);
  }
  const f=(await R(c,null,t[0])).x;assert.equal(f.game.phase,'finished');assert.equal(f.game.last.beats.length,2);
  const n={rev:f.rev,match:f.match,ready:true};
  assert((await R(c+'/again',n,t[0])).r.ok);
  const q=await R(c+'/again',n,t[1]);assert(q.r.ok);assert.equal(q.x.match,2);assert.equal(q.x.game.round,0);assert.equal(q.x.game.layout,1);
 }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
