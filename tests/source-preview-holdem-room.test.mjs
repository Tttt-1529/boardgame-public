import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('virtual-only native Holdem keeps hole cards private until a conserving full hand and deals a fresh next hand',async()=>{
 const {server,url}=await startSourcePreview({port:0,holdemFrontendDir:'/tmp/qa-no-compiled-holdem-files'});
 const realNow=Date.now;let fake=realNow();Date.now=()=>fake;
 try{
  const page=await fetch(url+'/holdem');
  assert.equal(page.status,200);assert.match(await page.text(),/只用虚拟筹码，不充值、不提现/);
  async function call(path,token,body){
   const response=await fetch(url+'/api/holdem'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const result=await response.json();assert(response.ok,response.status+': '+result.error);return result;
  }
  const host=await call('',null,{name:'浅湾',buyIn:1000}),path='/'+host.code;
  const invite=await fetch(url+'/?room='+host.roomHub.number,{redirect:'manual'});
  assert.equal(invite.headers.get('location'),'/holdem?room='+host.code);
  const guest=await call(path+'/join',null,{name:'云松',buyIn:1000});
  const ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  const first=await call(path+'/start',host.token,{version:ready.version});
  let g=first.game;
  const seats=[host,guest],kept=[];
  for(const [phase,length] of [['preflop',0],['flop',3],['turn',4],['river',5]]){
   assert.equal(g.phase,phase);assert.equal(g.board.length,length);
   for(const p of seats){
    const r=await call(path,p.token);
    assert.deepEqual(r.game.board,g.board);
    const own=r.game.players.find(x=>x.id===r.myId),other=r.game.players.find(x=>x.id!==r.myId);
    assert.equal(own.hole.length,2);
    assert.equal(other.holeCount,2);assert.deepEqual(other.hole,[]);
    assert(!Object.hasOwn(r.game,'deck'));
    if(phase==='preflop')kept.push(...own.hole);
   }
   for(let n=0;n<2;n++){
    const actor=g.players[g.turn],who=seats.find(s=>s.myId===actor.id);
    fake=Math.max(fake,g.motionUntil??0)+1;
    const current=await call(path,who.token);
    const type=g.currentBet>actor.streetBet?'call':'check';
    g=(await call(path+'/action',who.token,{version:current.version,action:{type}})).game;
   }
  }
  assert.equal(g.phase,'between');assert.equal(g.lastShowdown,true);
  assert.equal(g.board.length,5);
  assert.equal(new Set([...g.board,...kept]).size,9);
  assert.deepEqual(g.players.map(p=>p.hole.length),[2,2]);
  assert.equal(g.players.reduce((a,p)=>a+p.stack,0),2000);
  assert.equal(g.lastWinners.reduce((sum,p)=>sum+p.amount,0),2*g.bigBlind);
  assert.deepEqual((await call(path,guest.token)).game.lastWinners,g.lastWinners);
  fake=(g.motionUntil??fake)+1;
  const completed=await call(path,host.token);
  const next=await call(path+'/next',host.token,{version:completed.version});
  assert.equal(next.game.phase,'preflop');assert.equal(next.game.hand,2);
  assert.equal(next.game.board.length,0);assert.equal(next.game.players.find(p=>p.id===guest.myId).hole.length,0);
 }finally{Date.now=realNow;server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
