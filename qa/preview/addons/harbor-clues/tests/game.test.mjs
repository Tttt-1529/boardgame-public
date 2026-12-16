import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { newCase, publicCase, play } from '../engine.mjs';
import { roomServer } from '../server.mjs';
import { describe } from '../public/items.mjs';

function rng(seed){
  let previous=seed>>>0;
  return n=>{previous=(Math.imul(previous,1664525)+1013904223)>>>0;return Math.floor(previous/2**32*n);};
}
function enumerate(ids){
  const result=[];
  function visit(queue,remaining){
    if(!remaining.length)result.push(queue);
    for(const i of remaining)visit(queue.concat(i),remaining.filter(k=>k!==i));
  }
  visit([],ids); return result;
}
function checkBoard(p,c){
  const pos=Object.fromEntries(p.map((id,i)=>[id,i]));
  const a=pos[c.a],b=pos[c.b];
  if(c.kind==='not') return a!==c.b;
  if(c.kind==='left')return a-b<0;
  if(c.kind==='next')return [1,-1].includes(a-b);
  if(c.kind==='apart')return [2,-2].includes(a-b);
  if(c.kind==='rightOf')return a-b===1;
  throw new Error('unexpected clue '+c.kind);
}
function reveal(ids,clues) {return enumerate(ids).filter(p=>clues.every(c=>checkBoard(p,c)));}
function draft(n=3,d='harbor'){return newCase(n,d,null,rng(4109));}
function apply(g,s,action,n=3){
  const out=play(g,s,{trial:g.trial,version:g.boardVersion,...action},n);
  assert.equal(out.ok,true,out.reason);return out.state;
}
function fill(g,order,n=3){
  for(let i=0;i<order.length;i++) if(g.board[i]!==order[i])g=apply(g,0,{kind:'move',slot:i,id:order[i]},n);
  return g;
}

test('360 deterministic original cases are unique, minimum sufficient and all seats matter',()=>{
  const types=[];
  for(const n of [2,3,4])for(const d of ['harbor','fog']){
    let distinct=new Set();
    for(let i=1;i<=60;i++){
      const g=newCase(n,d,null,rng(i*8191));
      assert.equal(g.ids.length,d==='harbor'?5:6);
      assert.equal(new Set(g.ids).size,g.ids.length);
      assert.deepEqual(reveal(g.ids,g.clues),[g.solution]);
      for(const c of g.clues){
        assert.match(describe(c),/。$/);
        assert.ok(reveal(g.ids,g.clues.filter(x=>c.id!==x.id)).length>1);
      }
      for(let seat=0;seat<n;seat++)assert.ok(g.clues.some(c=>c.seat===seat));
      distinct.add(g.solution.join(','));
    }
    types.push([n,d,distinct.size]);assert.ok(distinct.size>=55);
  }
  console.log('case variation (seats, difficulty, unique solutions)',types);
});
test('unposted statements are seat-private; no solution and no premature seal',()=>{
  const g=draft();
  for(let seat=0;seat<3;seat++){
    const view=publicCase(g,seat);
    assert.equal(view.solution,null);
    assert.equal(view.evidence.length,0);
    assert.ok(view.mine.length>0);
    assert.ok(view.mine.every(c=>c.seat===seat));
    const other=g.clues.find(c=>c.seat!==seat);
    assert.equal(play(g,seat,{kind:'pin',id:other.id,trial:1},3).reason,'foreign-clue');
    assert.equal(play(g,seat,{kind:'seal',version:0,trial:1},3).reason,'unfinished');
  }
});
test('swapping, clearing and obsolete version reset all captured seals',()=>{
  let g=draft();
  for(const c of g.clues)g=apply(g,c.seat,{kind:'pin',id:c.id});
  g=fill(g,g.solution);
  g=apply(g,0,{kind:'seal'});
  const version=g.boardVersion;
  const expected=g.board[1], other=g.board[0];
  g=apply(g,1,{kind:'move',id:expected,slot:0});
  assert.equal(g.board[0],expected);assert.equal(g.board[1],other);assert.deepEqual(g.seals,[]);
  assert.equal(play(g,2,{kind:'seal',trial:g.trial,version},3).reason,'board-changed');
  g=apply(g,2,{kind:'clear',slot:0});assert.equal(g.board[0],null);
  const count=g.board.filter(x=>x!==null).length;assert.equal(new Set(g.board.filter(x=>x!==null)).size,count);
});
test('three incorrect verdicts reveal only the total before final archive',()=>{
  let g=draft();
  for(const c of g.clues)g=apply(g,c.seat,{kind:'pin',id:c.id});
  g=fill(g,[...g.solution].reverse());
  for(let i=1;i<=3;i++){
    for(let seat=0;seat<3;seat++)g=apply(g,seat,{kind:'seal'});
    assert.equal(g.checks.length,i);
    assert.deepEqual(g.checks.at(-1),{trial:i,matches:1});
    assert.deepEqual(publicCase(g,1).solution,i<3?null:g.solution);
  }
  assert.equal(g.phase,'archived');
});

async function start(stateDir,port=0) {
  const server=roomServer({stateDir});server.listen(port,'127.0.0.1');await once(server,'listening');
  return {server,port:server.address().port};
}
async function stop(server){await new Promise((ok,bad)=>server.close(err=>err?bad(err):ok()));}
for(const n of [2,3,4])for(const difficulty of ['harbor','fog'])test(n+' seats / '+difficulty+' HTTP: full private clues, recovery, solve and rematch',async()=>{
  const stateDir=await mkdtemp(join(tmpdir(),'harbor-engine-'));
  let {server,port}=await start(stateDir);
  const url='http://127.0.0.1:'+port+'/api/harbor-clues/rooms';
  const tokens=[];
  let accepted=0;
  async function call(path,data,seat,status=200){
    const res=await fetch(url+path,{method:data?'POST':'GET',headers:{Connection:'close',...(data?{'Content-Type':'application/json'}:{}),...(seat!==undefined?{Authorization:'Bearer '+tokens[seat]}:{})},body:data?JSON.stringify(data):undefined});
    const payload=await res.json();
    assert.equal(res.status,status,JSON.stringify(payload));
    if(data&&[200,201].includes(res.status))accepted++;
    return payload;
  }
  try{
    const host=await call('',{name:'Host',capacity:n,difficulty},undefined,201);
    const room='/'+host.code;tokens.push(host.token);
    const action=(verb,base,body,seat,status)=>call(room+'/'+verb,{revision:base.revision,match:base.match,...body},seat,status);
    const game=(base,body,seat,status)=>action('act',base,{action:{version:base.game.boardVersion,trial:base.game.trial,...body}},seat,status);
    for(let i=1;i<n;i++)tokens.push((await call(room+'/join',{name:'Guest '+i})).token);
    const init=await call(room,null,0);
    await action('start',init,{},0,422);
    await Promise.all(tokens.slice(1).map((_,i)=>action('ready',init,{ready:true},i+1)));
    let started=await action('start',await call(room,null,0),{},0);
    const initial=await Promise.all(tokens.map((_,i)=>call(room,null,i)));
    assert.equal(initial.every(s=>s.game.solution===null&&s.game.evidence.length===0),true);
    assert.equal(new Set(initial.flatMap(s=>s.game.mine.map(c=>c.id))).size,started.game.total);
    await call(room,null,undefined,401);
    await game(started,{kind:'pin',id:initial[1].game.mine[0].id},0,422);
    await Promise.all(initial.map(async(s,i)=>{for(const c of s.game.mine)await game(s,{kind:'pin',id:c.id},i);}));
    started=await call(room,null,0);
    assert.equal(started.game.evidence.length,started.game.total);
    assert.equal(reveal(started.game.ids,started.game.evidence).length,1);
    const solution=reveal(started.game.ids,started.game.evidence)[0];
    let r=await game(started,{kind:'move',slot:0,id:solution[0]},1);
    assert.equal((await game(started,{kind:'move',slot:0,id:solution[1]},0,409)).error,'board-changed');
    await stop(server);({server}=await start(stateDir,port));
    assert.deepEqual(await call(room,null,1),r);
    const disk=await readFile(join(stateDir,'rooms.json'),'utf8');
    for(const token of tokens)assert.equal(disk.includes(token),false);
    for(let i=1;i<solution.length;i++)r=await game(r,{kind:'move',slot:i,id:solution[i]},i%n);
    const before=r;
    await Promise.all(tokens.map((_,i)=>game(before,{kind:'seal'},i)));
    const final=await call(room,null,0);
    assert.equal(final.game.phase,'solved');assert.deepEqual(final.game.board,solution);
    await Promise.all(tokens.map((_,i)=>action('again',final,{ready:true},i)));
    const again=await call(room,null,0);
    assert.equal(again.match,2);assert.equal(again.game.solution,null);assert.equal(again.game.evidence.length,0);
    const stored=JSON.parse(await readFile(join(stateDir,'rooms.json'),'utf8'));
    assert.notDeepEqual(stored.find(x=>x.code===host.code).game.solution,solution);
    assert.equal((await action('act',before,{action:{kind:'seal'}},0,409)).error,'stale');
    assert.equal((await fetch('http://127.0.0.1:'+port+'/engine.mjs')).status,404);
    console.log(n,difficulty,accepted,'accepted commands');
  }finally{await stop(server);await rm(stateDir,{recursive:true,force:true});}
});
