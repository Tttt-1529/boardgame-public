import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('native Sichuan Mahjong keeps concealed tiles private and reaches settlement in a full real-server room',async()=>{
 const {server,url}=await startSourcePreview({port:0,mahjongFrontendDir:'/tmp/qa-no-mahjong-frontend-for-api'});
 const now=Date.now;let fake=now();Date.now=()=>fake;
 try{
  const page=await fetch(url+'/sichuan-mahjong');
  assert.equal(page.status,200);
  assert.match(await page.text(),/<title>四川麻将/);
  async function call(path,token,body){
   const response=await fetch(url+'/api/sichuan-mahjong'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const result=await response.json();assert(response.ok,response.status+': '+result.error);return result;
  }
  const host=await call('',null,{name:'海岬'}),path='/'+host.code;
  assert.equal((await fetch(url+'/?room='+host.roomHub.number,{redirect:'manual'})).headers.get('location'),'/sichuan-mahjong?room='+host.code);
  const humans=[host];
  let ready;
  for(const name of ['青竹','晨星','山麓']){
   const guest=await call(path+'/join',null,{name});humans.push(guest);
   ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  }
  const seat=id=>humans.find(x=>x.myId===id);
  const start=await call(path+'/start',host.token,{version:ready.version});
  let g=start.game;
  assert.equal(g.phase,'exchange');
  assert.equal(g.players.length,4);
  assert.equal(g.wall.length,56);
  for(const h of humans){
   const view=(await call(path,h.token)).game;
   assert(view.players.filter(p=>p.id!==h.myId).every(p=>p.hand.every(x=>x==='?')));
   assert(view.wall.every(x=>x==='?'));
  }
  const track={};
  for(let i=0;i<600&&g.phase!=='finished';i++){
   const active=seat(g.actor);assert(active,'current original human seat exists');
   fake=Math.max(fake,g.presentation.until)+1;
   const view=await call(path,active.token);
   const activeHand=view.game.players.find(p=>p.id===active.myId).hand;
   const counts=['m','s','p'].map(suit=>({suit,num:activeHand.filter(t=>t[0]===suit).length})).sort((a,b)=>a.num-b.num);
   const candidates=view.game.options;
   const chosen=view.game.phase==='exchange'?{type:'exchange',tiles:activeHand.filter(t=>t[0]===counts.find(x=>x.num>=3).suit).slice(0,3)}:
    view.game.phase==='dingque'?{type:'missing',suit:counts[0].suit}:
    candidates.find(a=>a.type==='win')??candidates.find(a=>a.type==='kong')??candidates.find(a=>a.type==='pong')??
    candidates.find(a=>a.type==='discard'&&a.tile===view.game.lastDraw)??candidates[0];
   assert(chosen,'a normal action offered to this seat');
   track[chosen.type]=(track[chosen.type]??0)+1;
   g=(await call(path+'/action',active.token,{version:view.version,action:chosen})).game;
   if(g.presentation.clock){
    assert.equal(g.presentation.clock.startedAt,g.presentation.until);
    assert.equal(g.presentation.clock.deadline-g.presentation.clock.startedAt,15000);
   }
  }
  assert.equal(track.exchange,4);
  assert.equal(track.missing,4);
  assert(track.discard>=1);
  assert.equal(g.phase,'finished');
  assert.equal(g.ranking.length,4);
  const ended=await call(path,host.token);
  assert.deepEqual(ended.game.ranking,g.ranking);
  assert.equal(ended.game.players.reduce((sum,p)=>sum+p.score,0),0);
  assert(ended.game.players.some(p=>p.hand.length),'original end-of-match state kept');
 }finally{Date.now=now;server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
