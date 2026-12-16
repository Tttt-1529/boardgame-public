import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {createMistbanksServer} from '../server/mistbanks-local.mjs';

test('two independent seats, atomic stale protection, atomic state, persistence, room isolation and envelope errors',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mb-test-'));let app,base;
 const start=async(port=0)=>{
  app=await createMistbanksServer({dir,seedValue:()=>10});
  app.listen(port,'127.0.0.1');await once(app,'listening');base='http://127.0.0.1:'+app.address().port;return app.address().port;
 };
 const stop=()=>new Promise(r=>app.close(()=>r()));
 const api=async(path,token,body,status,origin,content='application/json')=>{
  const r=await fetch(base+'/api/mistbanks/rooms'+path,{method:body?'POST':'GET',headers:{
    ...(body?{'Content-Type':content,'Origin':origin??base}:{}),...(token?{Authorization:'Bearer '+token}:{})
  },...(body?{body:JSON.stringify(body)}:{})});
  assert.equal(r.status,status);return r.json();
 };
 try{
  const port=await start();
  const a=await api('',null,{name:'独立甲'},201),b=await api('/'+a.code+'/join',null,{name:'独立乙'},200);
  const code='/'+a.code;
  const absent=await api(code,null,null,401);assert.equal(absent.reason,'seat-invalid');
  const expired=await api('/ZZZZZZ',null,null,404);assert.equal(expired.reason,'room-inactive');
  await api(code+'/ready',b.token,{ready:true,rev:b.rev,match:0},403,'http://127.0.0.1:9999');
  await api(code+'/ready',b.token,{ready:true,rev:b.rev,match:0},415,base,'text/plain');
  const c=await api(code+'/ready',b.token,{ready:true,rev:b.rev,match:0},200);
  const d=await api(code+'/start',a.token,{rev:c.rev,match:0},200);
  const second=await api('',null,{name:'不同房'},201);
  const {d:preview,...action}=d.game.legal.find(x=>x.kind==='gate');
  assert.equal(preview.length,2);
  assert.ok(action);
  const results=await Promise.all([1,2].map(async()=>{
    const r=await fetch(base+'/api/mistbanks/rooms'+code+'/act',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.token,Origin:base},body:JSON.stringify({rev:d.rev,match:d.match,action})});
    return r.status;
  }));
  assert.deepEqual(results.sort(),[200,409]);
  const ah=await api(code,a.token,null,200),bh=await api(code,b.token,null,200);
  assert.equal(ah.game.walls.length,1);assert.deepEqual(ah.game.walls,bh.game.walls);assert.equal(bh.game.active,1);
  assert.equal((await api('/'+second.code,second.token,null,200)).rev,1);
  const storage=await readFile(join(dir,'mistbanks-rooms.json'),'utf8');assert.ok(!storage.includes(a.token)&&!storage.includes(b.token));
  await stop();await start(port);
  assert.deepEqual(await api(code,a.token,null,200),ah);
  assert.deepEqual(await api(code,b.token,null,200),bh);
 }finally{if(app?.listening)await stop();await rm(dir,{recursive:true,force:true});}
});
