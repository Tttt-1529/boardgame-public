import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { cleanDrawing,cleanText,bookFor,kind,newRelay,publicRelay,submit,vote,MAX_POINTS,MAX_STROKES } from '../public/engine.mjs';
import { roomServer } from '../server.mjs';

const drawing=i=>[{c:i%5,w:i%3,p:[[40+i,45],[100+i,125],[155+i,190]]}];
const work=(slot,seat)=>({kind:kind(slot),
  value:slot%2?drawing(seat):slot?'猜句-'+seat+'-'+slot:'开卷专属-'+seat});

test('a player writes the first page; every stage routes each book to exactly one seat',()=>{
  for(const n of [2,3,4,5,6]){
    const g=newRelay(n);assert.equal(g.length,n===2?4:n);
    for(let i=0;i<g.length;i++){
      const assigned=Array.from({length:n},(_,seat)=>bookFor(n,seat,i));
      assert.equal(new Set(assigned).size,n);
      if(i && n>2) assert.ok(assigned.every((book,seat)=>book!==seat));
    }
  }
});
test('text and vector payloads are bounded, normalized, and never retain untrusted fields',()=>{
  assert.equal(cleanText('  蓝鲸  '),'蓝鲸');
  assert.equal(cleanText(''),null);
  assert.equal(cleanText('a\nb'),null);
  assert.equal(cleanText('猫'.repeat(61)),null);
  assert.deepEqual(cleanDrawing([{...drawing(0)[0],extra:'unused'}]),drawing(0));
  for(const invalid of [[],Array(MAX_STROKES+1).fill(drawing(0)[0]),[{c:0,w:0,p:[[1001,1]]}],
    [{c:0,w:0,p:[[5,NaN]]}],[{c:9,w:1,p:[[30,40]]}],[{c:1,w:0,p:Array(MAX_POINTS+1).fill([2,3])}]]){
    assert.equal(cleanDrawing(invalid),null);
  }
});
test('before all work is submitted no view leaks another page or a gallery',()=>{
  const initial=newRelay(3);
  const r=submit(initial,0,work(0,0)).state;
  assert.deepEqual(r.submitted,[true,false,false]);assert.equal(r.step,0);
  assert.deepEqual(initial.submitted,[false,false,false]);
  assert.equal(submit(r,0,work(0,0)).reason,'already');
  assert.equal(submit(r,1,{kind:'draw',value:drawing(1)}).reason,'kind');
  for(let i=0;i<3;i++){
    const v=publicRelay(r,i);
    assert.equal(v.input,null);assert.equal(Object.hasOwn(v,'books'),false);
    assert.ok(!JSON.stringify(v).includes('开卷专属'));
  }
});
test('each next page shows exactly its predecessor; authors and other pages are not disclosed',()=>{
  let g=newRelay(4);
  for(let step=0;step<4;step++){
    for(let i=0;i<4;i++){
      const v=publicRelay(g,i);assert.equal(v.kind,kind(step));
      if(step){
        const predecessor=work(step-1,(i+3)%4);
        assert.deepEqual(v.input,predecessor);
        assert.equal(Object.hasOwn(v.input,'seat'),false);
      }
    }
    for(let i=0;i<4;i++)g=submit(g,i,work(step,i)).state;
  }
  const v=publicRelay(g,3);
  assert.equal(v.phase,'gallery');
  assert.deepEqual(v.books[0].map(p=>p.seat),[0,1,2,3]);
  assert.deepEqual(v.books[2].map(p=>p.kind),['prompt','draw','guess','draw']);
});
test('votes are private until tally, no self award or double vote; no fake winner if all skip',()=>{
  let g=newRelay(3);
  while(g.phase==='writing')for(let seat=0;seat<3;seat++)g=submit(g,seat,work(g.step,seat)).state;
  assert.equal(vote(g,0,0).reason,'vote');
  g=vote(g,0,1).state;assert.equal(vote(g,0,2).reason,'already');
  assert.equal(publicRelay(g,1).final,null);assert.equal(Object.hasOwn(publicRelay(g,1),'votes'),false);
  g=vote(g,1,null).state;const room=structuredClone(g);
  g=vote(g,2,1).state;assert.deepEqual(g.final,{stars:[0,2,0],winners:[1]});
  let abstain={...room,votes:Array(3).fill('pending')};
  for(let i=0;i<3;i++)abstain=vote(abstain,i,null).state;
  assert.deepEqual(abstain.final,{stars:[0,0,0],winners:[]});
});

function request(base,url,key,body){
  return fetch(base+url,{method:body===undefined?'GET':'POST',body:JSON.stringify(body),
    headers:{...(key?{Authorization:'Bearer '+key}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})}});
}
for(const n of [2,3,4,5,6]) {
  test(n+' real seats: concurrent relay, no private content, same-room restart and new book',async t=>{
    const folder=await mkdtemp(join(tmpdir(),'sketch-relay-test-'));
    let server;
    async function start(){
      server=roomServer({stateDir:folder});
      server.listen(0,'127.0.0.1');await once(server,'listening');
      return 'http://127.0.0.1:'+server.address().port;
    }
    async function stop(){if(server?.listening)await new Promise(r=>server.close(r));}
    t.after(async()=>{await stop();await rm(folder,{recursive:true,force:true});});
    let origin=await start(), actions=0;
    const route='/api/sketch-relay/rooms';
    const response=await request(origin,route,null,{name:'实测0',capacity:n});assert.equal(response.status,201);
    const host=await response.json(),room=route+'/'+host.code,keys=[host.token];
    async function get(i){const r=await request(origin,room,keys[i]);assert.equal(r.status,200);return r.json();}
    async function action(i,op,v,extra={}){return request(origin,room+'/'+op,keys[i],
      {revision:v.revision,match:v.match,phase:v.game?.phase,step:v.game?.step,...extra});}
    for(let i=1;i<n;i++){
      const join=await request(origin,room+'/join',null,{name:'实测'+i});assert.equal(join.status,200);
      const guest=await join.json();keys.push(guest.token);
      const ready=await action(i,'ready',guest,{ready:true});assert.equal(ready.status,200);
    }
    const go=await action(0,'start',await get(0));assert.equal(go.status,200);
    let roomView=await go.json();
    const length=roomView.game.length;
    for(let s=0;s<length;s++){
      const same=await Promise.all(keys.map((_,i)=>get(i)));
      assert.ok(same.every(v=>v.game.step===s&&v.revision===same[0].revision));
      for(let i=0;i<n;i++){
        assert.equal(Object.hasOwn(same[i].game,'books'),false);
        assert.equal(same[i].game.kind,kind(s));
        if(s)assert.deepEqual(same[i].game.input,work(s-1,(i+n-1)%n));
      }
      if(s===1){
        const sent=await action(0,'act',same[0],{action:work(s,0)});assert.equal(sent.status,200);actions++;
        const stored=await Promise.all(keys.map((_,i)=>get(i)));
        await stop();origin=await start();
        assert.deepEqual(await Promise.all(keys.map((_,i)=>get(i))),stored);
        const replay=await action(0,'act',same[0],{action:work(s,0)});assert.equal(replay.status,409);
      }
      const waiting=Array.from({length:n},(_,i)=>i).filter(i=>s!==1||i!==0);
      const concurrent=await Promise.all(waiting.map(i=>action(i,'act',same[i],{action:work(s,i)})));
      assert.deepEqual(concurrent.map(r=>r.status),waiting.map(()=>200));
      actions+=waiting.length;
      roomView=await get(0);
      assert.equal(roomView.game.step,s+1);
    }
    assert.equal(roomView.game.phase,'gallery');
    for(let i=0;i<n;i++){const view=await get(i);assert.deepEqual(view.game.books,roomView.game.books);}
    const known=await (await request(origin,room+'?known='+roomView.revision,keys[0])).json();
    assert.deepEqual(known,{code:host.code,seat:0,revision:roomView.revision,unchanged:true});
    const stage=await Promise.all(keys.map((_,i)=>get(i)));
    const stamps=await Promise.all(keys.map((_,i)=>action(i,'act',stage[i],{action:{kind:'vote',value:(i+1)%n}})));
    assert.ok(stamps.every(r=>r.status===200));actions+=n;
    const end=await get(0);assert.deepEqual(end.game.final.stars,Array(n).fill(1));
    const db=await readFile(join(folder,'rooms.json'),'utf8');
    assert.ok(keys.every(token=>!db.includes(token)));
    const replays=await Promise.all(keys.map((_,i)=>action(i,'again',end,{ready:true})));
    assert.ok(replays.every(r=>r.status===200));
    const matches=(await Promise.all(replays.map(r=>r.json()))).map(x=>x.match).sort();
    assert.deepEqual(matches,[...Array(n-1).fill(1),2]);
    const update=await get(0);assert.equal(update.game.step,0);assert.equal(update.game.input,null);
    assert.equal(Object.hasOwn(update.game,'books'),false);
    t.diagnostic(JSON.stringify({seats:n,pages:length,acceptedCommands:actions,restartAndPrivacy:true}));
  });
}
