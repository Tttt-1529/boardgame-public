import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { deck, shared, newGame, guess, expire, gameView, reveal, MODES, PREP_MS } from '../public/engine.mjs';
import { ICONS } from '../public/icons.mjs';
import { roomServer } from '../server.mjs';

function random(seed) {
  let x=seed;
  return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/0x100000000*n);};
}
const opts=(capacity=2,mode='quick')=>({capacity,mode,now:1700000000000,pick:random(23)});
const opened=g=>reveal(g,g.opensAt)??g;
const answer=g=>shared(...g.cards);
const wrong=g=>g.cards[0].find(x=>x!==answer(g));
for (const q of [3,5]) {
  test('projective field '+q+': every different pair has exactly one match and every symbol has equal frequency',()=>{
    const cards=deck(q), n=q*q+q+1, frequencies=Array(n).fill(0);
    assert.equal(cards.length,n);
    for(const c of cards) {
      assert.equal(c.length,q+1);
      assert.equal(new Set(c).size,c.length);
      for(const id of c) {assert.ok(ICONS[id]);frequencies[id]++;}
    }
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) {
      const explicit=cards[i].filter(id=>cards[j].includes(id));
      assert.equal(explicit.length,1);
      assert.equal(shared(cards[i],cards[j]),explicit[0]);
    }
    assert.ok(frequencies.every(n=>n===q+1));
  });
}
test('distinct labels and drawings are part of the 31 original shapes',()=>{
  assert.equal(new Set(ICONS.map(x=>x[0])).size,31);
  assert.equal(new Set(ICONS.map(x=>x[2])).size,31);
  assert.ok(ICONS.every(x=>!x[2].includes('<image')&&!x[2].includes('http')));
});
test('physical pair identities never repeat or expose their future queue',()=>{
  for(const [mode,rules] of Object.entries(MODES)){
    const g=newGame(opts(2,mode));
    assert.equal(g.cards[0].length,rules.q+1);
    assert.equal(g.pairs.length,rules.limit);
    assert.equal(new Set(g.pairs.map(p=>[...p].sort().join('/'))).size,rules.limit);
    assert.ok(g.pairs.every(p=>p[0]!==p[1]));
    assert.equal(Object.hasOwn(gameView(g),'pairs'),false);
  }
});
test('wrong choice freezes only that seat, while full misses advance with no score',()=>{
  const g=opened(newGame(opts(3)));
  const a=guess(g,1,wrong(g),g.deadline-1).state;
  assert.deepEqual(a.missed,[false,true,false]);
  assert.equal(guess(a,1,answer(a),a.deadline-1).reason,'locked');
  const b=guess(a,2,wrong(a),a.deadline-1).state;
  const c=guess(b,0,wrong(b),b.deadline-1).state;
  assert.equal(c.round,2);assert.equal(c.last.kind,'all-missed');
  assert.deepEqual(c.points,[0,0,0]);assert.deepEqual(c.missed,[false,false,false]);
  assert.deepEqual(g.missed,[false,false,false]);
});
test('no same-seat snipe after the server deadline; exact cutoff and no hidden time scoring',()=>{
  const g=newGame(opts());
  assert.equal(expire(g,g.deadline-1),null);
  assert.equal(guess(g,0,answer(g),g.deadline).reason,'late');
  const next=expire(g,g.deadline);
  assert.equal(next.last.symbol,answer(g));assert.equal(next.last.kind,'timeout');
  assert.equal(next.deadline,g.deadline+18000+PREP_MS);assert.equal(next.round,2);
  assert.deepEqual(next.points,[0,0]);
  assert.equal(guess(opened(g),0,999,g.deadline-1).reason,'symbol');
});
test('target and maximum rounds both end the match without phantom wins',()=>{
  for(const mode of ['casual','quick']){
    let g=newGame(opts(2,mode)), matches=0;
    while(g.phase==='playing'){g=opened(g);g=guess(g,1,answer(g),g.deadline-3).state;matches++;}
    assert.equal(matches,MODES[mode].target);assert.deepEqual(g.final.winners,[1]);
    assert.equal(g.final.reason,'target');
  }
  let g=newGame(opts(6,'casual'));
  while(g.phase==='playing')g=expire(g,g.deadline);
  assert.deepEqual(g.final.winners,[0,1,2,3,4,5]);
  assert.equal(g.final.reason,'rounds');
});
function q(origin,path,token,body) {
  return fetch(origin+path,{method:body===undefined?'GET':'POST',
    body:body===undefined?undefined:JSON.stringify(body),headers:{
      ...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})
    }});
}
test('real concurrent same-round votes: only one accepted hit; miss revision does not penalize another seat; restart preserves deadline',async t=>{
  let time=1700000000000, server;
  const dir=await mkdtemp(join(tmpdir(),'pairmatch-fairness-'));
  async function start(){
    server=roomServer({stateDir:dir,chooseInt:random(2),clock:()=>time});
    server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;
  }
  async function stop(){if(server?.listening)await new Promise(r=>server.close(r));}
  t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true});});
  let base=await start();
  const path='/api/pairmatch/rooms';
  const h=await (await q(base,path,null,{name:'甲',capacity:2,mode:'casual'})).json(), room=path+'/'+h.code;
  const g=await (await q(base,room+'/join',null,{name:'乙'})).json();
  const ready=await (await q(base,room+'/ready',g.token,{revision:g.revision,ready:true})).json();
  const covered=await (await q(base,room+'/start',h.token,{revision:ready.revision})).json();
  const body=(v,symbol)=>({revision:v.revision,match:v.match,round:v.game.round,action:{symbol}});
  assert.equal(covered.game.cards,null);
  assert.equal(covered.game.opensAt,time+PREP_MS);
  assert.equal(covered.game.deadline,covered.game.opensAt+22000);
  const guestCovered=await (await q(base,room,g.token)).json();
  assert.deepEqual(guestCovered.game,covered.game);
  const premature=await q(base,room+'/act',g.token,body(covered,0));
  assert.equal(premature.status,409);
  assert.equal((await premature.json()).error,'opening');
  time=covered.game.opensAt;
  const first=await (await q(base,room,h.token)).json();
  const guestOpen=await (await q(base,room,g.token)).json();
  assert.equal(first.revision,covered.revision+1);
  assert.deepEqual(first.game,guestOpen.game);
  assert.equal(first.game.open,true);
  const sends=await Promise.all([h.token,g.token].map(key=>q(base,room+'/act',key,body(first,answer(first.game)))));
  assert.deepEqual(sends.map(r=>r.status).sort(),[200,409]);
  const winnerReceipt=await sends.find(r=>r.ok).json();
  assert.equal(winnerReceipt.game.cards,null);
  let view=await (await q(base,room,h.token)).json();
  assert.equal(view.game.cards,null);
  time=view.game.opensAt;
  view=await (await q(base,room,h.token)).json();
  assert.equal(view.game.round,2);assert.equal(view.game.points.reduce((a,b)=>a+b,0),1);
  assert.equal(Object.hasOwn(view.game,'pairs'),false);
  assert.ok(!JSON.stringify(view).includes(h.token)&&!JSON.stringify(view).includes(g.token));
  const w=await q(base,room+'/act',h.token,body(view,wrong(view.game)));assert.equal(w.status,200);
  const locked=await q(base,room+'/act',h.token,body(view,answer(view.game)));assert.equal(locked.status,422);
  // The guest can answer with the old revision because no one has advanced this round.
  const v=await q(base,room+'/act',g.token,body(view,answer(view.game)));assert.equal(v.status,200);
  view=await v.json();
  await stop();base=await start();
  const restored=await (await q(base,room,g.token)).json();assert.deepEqual(restored,view);
  time=view.game.deadline;
  const late=await q(base,room+'/act',g.token,body(view,0));assert.equal(late.status,409);
  const next=await (await q(base,room,g.token)).json();
  assert.equal(next.game.last.kind,'timeout');assert.equal(next.game.round,view.game.round+1);
  assert.deepEqual(next.game.points,view.game.points);
});
for (const capacity of [2,3,4,5,6]){
  test(capacity+' real seats finish, stale receipt rejected, same room restored and unanimous replay',async t=>{
    const dir=await mkdtemp(join(tmpdir(),'pairmatch-matrix-'));
    let server,time=1700000000000;
    async function start(){
      server=roomServer({stateDir:dir,chooseInt:random(42),clock:()=>time});
      server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;
    }
    async function stop(){if(server?.listening)await new Promise(r=>server.close(r));}
    t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true});});
    const [count]=await matrix(await start(),capacity,stop,start,t=>{time=t;});
    assert.ok(count>=capacity);t.diagnostic(JSON.stringify({seats:capacity,moves:count}));
  });
}
async function matrix(first,n,stop,start,tick) {
  let base=first;const route='/api/pairmatch/rooms';
  const created=await (await q(base,route,null,{name:'席 0',capacity:n,mode:'quick'})).json();
  const code=route+'/'+created.code,tokens=[created.token];
  const get=async i=>{const r=await q(base,code,tokens[i]);assert.equal(r.status,200);return r.json();};
  async function apply(i,op,v,extra={}){
    const r=await q(base,code+'/'+op,tokens[i],{revision:v.revision,match:v.match,
      round:v.game?.round,...extra});
    assert.equal(r.status,200);return r.json();
  }
  for(let i=1;i<n;i++){
    const r=await q(base,code+'/join',null,{name:'席 '+i});assert.equal(r.status,200);
    const row=await r.json();tokens.push(row.token);await apply(i,'ready',row,{ready:true});
  }
  let v=await apply(0,'start',await get(0)), count=0;
  while(v.game.phase==='playing'){
    assert.equal(v.game.cards,null);
    tick(v.game.opensAt);v=await get(count%n);
    const i=count%n, body={action:{symbol:answer(v.game)}};
    const before=v;v=await apply(i,'act',v,body); count++;
    if(count===1){
      const repeat=await q(base,code+'/act',tokens[i],{revision:before.revision,match:before.match,
        round:before.game.round,...body});assert.equal(repeat.status,409);
    }
    if(count===3){const stable=await Promise.all(tokens.map((_,j)=>get(j)));await stop();base=await start();
      assert.deepEqual(await Promise.all(tokens.map((_,j)=>get(j))),stable);}
  }
  const results=await Promise.all(tokens.map((_,j)=>get(j)));
  assert.ok(results.every(x=>JSON.stringify(x.game.final)===JSON.stringify(v.game.final) && x.game.points.every(p=>p>0)));
  for(let i=0;i<n;i++){
    v=await apply(i,'again',await get(i),{ready:true});
    assert.equal(v.match,i===n-1?2:1);
  }
  assert.equal(v.game.round,1);
  return [count];
}
