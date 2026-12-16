import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {createRichmanD1Store} from '../server/richman/d1.mjs';
import {createRichmanHandler} from '../server/richman/handler.mjs';

function inMemoryD1(t){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec('CREATE TABLE rooms (code TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL, updated_at INTEGER NOT NULL)');
 const ready=(s,values=[])=>({
  bind(...binds){return ready(s,binds);},
  async run(){return {meta:s.run(...values)};},
  async first(){return s.get(...values)??null;}
 });
 return {prepare(sql){return ready(db.prepare(sql));}};
}
test('Worker handlers re-open the same room; strict 3D, CAS and authenticated one-step polling',async t=>{
 const db=inMemoryD1(t),store=createRichmanD1Store(db);
 let time=40_000;
 const handler=()=>createRichmanHandler(createRichmanD1Store(db),{strict3d:true,advanceOnRead:true,now:()=>time});
 const req=async(path,body,token,status=200)=>{
  const r=await handler().handle(new Request('https://example.test/api/richman'+path,{method:body?'POST':'GET',headers:{...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));
  const j=await r.json();assert.equal(r.status,status,JSON.stringify(j));return j;
 };
 await db.prepare('INSERT INTO rooms VALUES (?,?,?,?)').bind('AB123456',1,'{}',time).run();
 await req('',{engine:'legacy'},null,400);
 const h=await req('',{settings:{turnSeconds:30}},null,201);
 assert.equal(h.engine,'city-2');assert.equal(await store.count(),1);
 assert.equal((await req('/'+h.code,null,h.token)).version,1);
 const a=await req('/'+h.code+'/add-ai',{version:1,requestId:'add-one-computer'},h.token);
 const again=await req('/'+h.code+'/add-ai',{version:1,requestId:'add-one-computer'},h.token);
 assert.equal(again.version,a.version);
 const started=await req('/'+h.code+'/start',{version:a.version,requestId:'start-room'},h.token);
 assert.equal(started.status,'playing');
 const snapshot=await store.read(h.code);
 time+=100_000;
 await req('/'+h.code,null,null,403);
 assert.equal((await store.read(h.code)).version,started.version);
 const polled=await req('/'+h.code,null,h.token);
 assert.equal(polled.version,started.version+1);
 const clone=structuredClone(snapshot);clone.version++;
 assert.equal(await store.save(clone,snapshot.version),false);
 assert.equal((await db.prepare('SELECT version FROM rooms WHERE code=?').bind('AB123456').first()).version,1);
 await assert.rejects(store.read('AB123456'),/Invalid richman code/);
});
