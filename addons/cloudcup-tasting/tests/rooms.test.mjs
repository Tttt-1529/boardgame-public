import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCloudcupTastingServer} from '../server/cloudcup-tasting-local.mjs';
import {pilot} from './pilot.mjs';
test('real HTTP: same-revision parallel choices and course acknowledgements both reach one atomic reveal, stale denied',async()=>{
 const state=await mkdtemp(join(tmpdir(),'cloudcup-http-'));let srv,u;
 const open=async()=>{srv=await createCloudcupTastingServer({dir:state,seedValue:()=>19});srv.listen(0,'127.0.0.1');await once(srv,'listening');u='http://127.0.0.1:'+srv.address().port;};
 const stop=async()=>{if(srv?.listening)await new Promise(r=>srv.close(r));};
 const R=async(path='',body,token)=>{const r=await fetch(u+'/api/cloudcup-tasting/rooms'+path,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})}});return {r,x:await r.json()};};
 try{
  await open();
  for(const n of ['cover.svg','cloth.svg','emblem.svg','catalog.json','index.html']){
   const z=await fetch(u+'/cloudcup-tasting/'+n);assert(z.ok);assert((await z.text()).length>50);
  }
  const {x:a}=await R('',{name:'夜验甲'}),c='/'+a.code,{x:b}=await R(c+'/join',{name:'夜验乙'});
  const token=[a.token,b.token];
  const {x:w}=await R(c+'/ready',{rev:b.rev,match:0,ready:true},token[1]);await R(c+'/start',{rev:w.rev,match:0},token[0]);
  const read=async i=>(await R(c,null,token[i])).x;
  const round=async i=>{const f=await read(i);assert(!('hand' in f.game.players[1-i])&&!('deck' in f.game));return f;};
  const p=(v,i)=>({rev:v.rev,match:v.match,action:pilot(v.game,i)});
  const v=[await round(0),await round(1)], init=v.map(p);
  assert(v[0].rev===v[1].rev);
  const initial=await Promise.all(init.map((q,i)=>R(c+'/act',q,token[i])));
  assert.deepEqual(initial.map(z=>z.r.status),[200,200]);
  assert.equal((await read(0)).game.seq,1);
  assert.equal((await R(c+'/act',init[0],token[0])).r.status,409);
  const old=await read(0);await stop();await open();assert.deepEqual(await read(0),old);
  for(let i=0;i<20;i++){
   const views=[await read(0),await read(1)];if(views[0].game.phase==='finished')break;
   assert.equal(views[0].rev,views[1].rev);
   const q=await Promise.all(views.map((v,k)=>R(c+'/act',p(v,k),token[k])));
   assert.deepEqual(q.map(x=>x.r.status),[200,200]);
   const both=[await read(0),await read(1)];assert.deepEqual(both[0].game.last,both[1].game.last);
  }
  const f=await read(0);assert.equal(f.game.phase,'finished');
  const s={rev:f.rev,match:f.match,ready:true};
  const k=await Promise.all([R(c+'/again',s,token[0]),R(c+'/again',s,token[1])]);
  assert(k.some(q=>q.r.ok));
  if((await read(0)).match!==2){
   const j=k.findIndex(q=>q.r.status===409);const latest=await read(j);
   assert((await R(c+'/again',{rev:latest.rev,match:latest.match,ready:true},token[j])).r.ok);
  }
  const n=await read(0);assert.equal(n.match,2);assert.equal(n.game.first,1);
 }finally{await stop();await rm(state,{recursive:true,force:true});}
});
