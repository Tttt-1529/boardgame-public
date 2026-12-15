import test from 'node:test';import assert from 'node:assert/strict';
import * as G from '../public/splendor/engine.mjs';
import {randomizeNewGame} from '../public/splendor/seat-order.mjs';
import {choreography} from '../public/splendor/choreography.mjs';
import {createMotion} from '../public/splendor/motion-contract.mjs';
import {handleTableRequest,MemoryTableRoomStore} from '../server/table-rooms.mjs';
test('所有24种四人座序可达，身份和原规则保持，每人完整行动一轮',()=>{
 const orders=new Set();for(let a=0;a<4;a++)for(let b=0;b<3;b++)for(let c=0;c<2;c++){
  let choices=[a,b,c],s=randomizeNewGame(G.createGame({players:4,seed:87124}),()=>choices.shift());orders.add(s.players.map(p=>p.id).join());G.assertState(s);
  const initial=s.players.map(p=>({id:p.id,name:p.name,ai:p.ai}));const actors=[];
  for(let k=0;k<4;k++){const id=G.actorId(s);actors.push(id);s=G.act(s,id,{type:'take',colors:['white','blue','green']});}
  assert.deepEqual(actors,initial.map(p=>p.id));assert.equal(s.round,2);assert.equal(G.actorId(s),initial[0].id);assert.deepEqual(s.players.map(p=>({id:p.id,name:p.name,ai:p.ai})),initial);
 }assert.equal(orders.size,24);assert.throws(()=>randomizeNewGame(G.act(G.createGame(), 'p0',{type:'take',colors:['white','blue','green']})),/new game/);
});
test('真实好友房随机后令牌仍恢复原身份，职业策略不随座序丢失',async()=>{
 const store=new MemoryTableRoomStore();let i=0;const call=async(path,body,token)=>{const r=await handleTableRequest(new Request('http://localhost/api/table-rooms/splendor'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})}),store,Date.now());assert(r.ok,path+' '+await r.clone().text());return r.json();};
 const host=await call('',{name:'真人甲'}),peer=await call('/'+host.code+'/join',{name:'真人乙'});let r=await call('/'+host.code+'/configure',{version:peer.version,requestId:'add-ai-'+ ++i,addAI:true},host.token);r=await call('/'+host.code+'/start',{version:r.version,requestId:'start-test-'+ ++i},host.token);
 const raw=await store.read(host.code);assert.equal(raw.aiPolicy,'splendor3');assert.equal(raw.host,'p0');assert.deepEqual(raw.seats.map(p=>p.id),['p0','p1','p2']);G.assertState(raw.game);assert.equal(raw.game.players.find(p=>p.id==='p0').name,'真人甲');assert.equal(raw.game.players.find(p=>p.id==='p2').ai,true);
 const guest=await call('/'+host.code,null,peer.token);assert.equal(guest.myId,'p1');assert.equal(guest.game.players.find(p=>p.id==='p1').name,'真人乙');assert(!JSON.stringify(guest).includes('tokenHash'));assert.equal(guest.game.decks,undefined);
});
test('多色付款集成同一叠，一次放回后才拿牌并从牌堆补牌',()=>{
 const p=choreography({kind:'buy',chips:[{color:'white',count:2,direction:'to-bank'},{color:'blue',count:2,direction:'to-bank'},{color:'gold',count:1,direction:'to-bank'}],refill:{tier:1,index:2,card:'blue-L1-01'}});
 assert.equal(new Set(p.tokens.map(t=>t.releaseAt)).size,1);assert(p.tokens.every(t=>t.pickAt<p.tokens[0].dropStart));assert.equal(p.steps.filter(s=>s.type==='release'&&s.anchor==='bank').length,1);assert(p.card.pickAt>p.tokens[0].releaseAt);assert(p.refill.pickAt>p.card.releaseAt);assert(p.refill.arriveAt<=p.refill.flipStart);assert(p.refill.flipEnd<p.duration);
});
test('补牌仅包含已翻出的公共牌，盲预留和用预留牌购买不会泄漏或额外补牌',()=>{
 let s=G.createGame({players:2,seed:67891});const card=s.market[1][0],a={type:'reserve',card},n=G.act(s,'p0',a),e=createMotion(s,n,'p0',a,100,'x');assert.equal(e.refill.card,n.market[1][0]);assert.equal(e.refill.index,0);assert.equal(e.refill.tier,1);assert(!JSON.stringify(e).includes('rng'));const blind={type:'reserveBlind',tier:1},b=G.act(s,'p0',blind),be=createMotion(s,b,'p0',blind,100,'y');assert.equal(be.card,null);assert.equal(be.refill,null);const other=G.viewFor(b,'p1');assert(!JSON.stringify(be).includes(b.players[0].reserved[0].card));assert(!JSON.stringify(other).includes(b.players[0].reserved[0].card));
});
