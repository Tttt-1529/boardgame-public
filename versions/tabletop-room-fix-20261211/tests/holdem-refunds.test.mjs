import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createHoldem,applyHoldem,startHand,holdemView} from '../engine/holdem/game.mjs';
import {uncalledRefund,holdemSettlement} from '../engine/holdem/settlement.mjs';
import {MemoryRoomStore} from '../server/storage.mjs';
import {handleHoldemRequest} from '../server/holdem-rooms.mjs';

function river({board,holes,paid,folded=[]}){
 const count=paid.length,g=createHoldem(Array.from({length:count},(_,i)=>({id:String(i),name:'玩家'+i})));
 Object.assign(g,{phase:'river',turn:0,currentBet:0,acted:[],raiseLocked:[],board,button:count-1});
 g.players.forEach((p,i)=>Object.assign(p,{stack:1,contribution:paid[i],streetBet:0,hole:holes[i]??[],folded:folded.includes(i)}));
 return g;
}
function settle(g){
 const money=g.players.reduce((n,p)=>n+p.stack+p.contribution,0);
 for(let i=0;!['between','finished'].includes(g.phase)&&i<40;i++)g=applyHoldem(g,g.players[g.turn].id,{type:g.currentBet>g.players[g.turn].streetBet?'call':'check'});
 assert.ok(['between','finished'].includes(g.phase));
 assert.equal(g.players.reduce((n,p)=>n+p.stack,0),money,'every chip is paid exactly once');
 assert.equal([...g.lastWinners,...g.lastRefunds].reduce((n,r)=>n+r.amount,0),g.players.reduce((n,p)=>n+p.contribution,0));
 return g;
}
const first=()=>river({board:['4♥','Q♠','9♥','4♠','K♣'],holes:[['4♦','A♣'],['9♣','A♦']],paid:[863,963,0,28,28,28,28,93],folded:[2,3,4,5,6,7]});

test('screenshot 863/963: three of a kind wins 1931, losing two pair only receives its 100 refund',()=>{
 const g=settle(first());
 assert.deepEqual(g.lastWinners,[{id:'0',amount:1931}]);
 assert.deepEqual(g.lastRefunds,[{id:'1',amount:100}]);
 assert.equal(holdemSettlement(g).pot,1931);
 assert.match(g.log.at(-1).text,/玩家0 赢得底池 1931/);
 assert.match(g.log.at(-1).text,/玩家1 退回未跟注筹码 100/);
 assert.doesNotMatch(g.log.at(-1).text,/玩家1 赢得/);
});

test('1960/1659: losing pair receives 301 back, two pair alone wins 3388',()=>{
 const g=settle(river({board:['7♦','T♣','6♥','A♠','2♦'],holes:[['3♥','7♥'],['A♦','6♠']],paid:[1960,1659,70],folded:[2]}));
 assert.deepEqual(g.lastWinners,[{id:'1',amount:3388}]);
 assert.deepEqual(g.lastRefunds,[{id:'0',amount:301}]);
 assert.equal(holdemSettlement(g).pot,3388);
});

test('a real main-pot winner and side-pot winner both stay winners; no shared amount is refunded',()=>{
 const g=settle(river({board:['A♠','K♠','Q♠','J♠','2♦'],holes:[['T♠','3♣'],['A♦','A♥'],['2♣','3♦']],paid:[100,200,200]}));
 assert.deepEqual(g.lastWinners,[{id:'0',amount:300},{id:'1',amount:200}]);
 assert.deepEqual(g.lastRefunds,[]);
});

test('genuine tied hands split a contested pot; odd chip follows the button clockwise',()=>{
 const g=settle(river({board:['A♠','K♠','Q♠','J♠','T♠'],holes:[['2♥','3♥'],['4♦','5♦']],paid:[100,100,1],folded:[2]}));
 assert.deepEqual(g.lastWinners,[{id:'0',amount:101},{id:'1',amount:100}]);
 assert.deepEqual(g.lastRefunds,[]);
});

test('the true winner can also have an unmatched refund, but these stay separate',()=>{
 const g=first();[g.players[0].contribution,g.players[1].contribution]=[963,863];
 const result=settle(g);
 assert.deepEqual(result.lastWinners,[{id:'0',amount:1931}]);
 assert.deepEqual(result.lastRefunds,[{id:'0',amount:100}]);
 assert.equal(result.players[0].stack,2032);
 assert.deepEqual(uncalledRefund([{id:'x',contribution:10},{id:'y',contribution:10}]),[]);
});

test('folding wins a real contested pot and returns the winner’s unmatched raise separately',()=>{
 let g=createHoldem([{id:'0',name:'甲'},{id:'1',name:'乙'}],{smallBlind:5,bigBlind:10});
 const total=g.players.reduce((n,p)=>n+p.stack+p.contribution,0);
 g=applyHoldem(g,'0',{type:'raise',to:100});g=applyHoldem(g,'1',{type:'fold'});
 assert.equal(g.lastShowdown,false);
 assert.deepEqual(g.lastWinners,[{id:'0',amount:20}]);assert.deepEqual(g.lastRefunds,[{id:'0',amount:90}]);
 assert.equal(g.players.reduce((n,p)=>n+p.stack,0),total);
 const next=startHand(g);assert.deepEqual(next.lastWinners,[]);assert.deepEqual(next.lastRefunds,[]);
 assert.equal(holdemSettlement(next).pot,15);
});

test('unmatched money is returned even for a fouled/folded hand, never to a better hand',()=>{
 const g=settle(river({board:['4♥','Q♠','9♥','4♠','K♣'],holes:[['4♦','A♣'],['9♣','A♦']],paid:[150,150,210],folded:[2]}));
 assert.deepEqual(g.lastWinners,[{id:'0',amount:450}]);assert.deepEqual(g.lastRefunds,[{id:'2',amount:60}]);
});

test('old saved payouts are corrected read-only, including a winner who received its own refund',()=>{
 const legacy=settle(first());delete legacy.lastRefunds;
 legacy.lastWinners=[{id:'0',amount:1931},{id:'1',amount:100}];legacy.log.at(-1).text='本手结算：玩家0 +1931，玩家1 +100。';
 const original=structuredClone(legacy),summary=holdemSettlement(legacy);
 assert.deepEqual(summary,{winners:[{id:'0',amount:1931}],refunds:[{id:'1',amount:100}],pot:1931});
 for(let i=0;i<3;i++){
  const view=holdemView(legacy,'0');assert.deepEqual(view.lastWinners,summary.winners);assert.deepEqual(view.lastRefunds,summary.refunds);
  assert.deepEqual(holdemSettlement(view),summary);assert.match(view.log.at(-1).text,/退回未跟注筹码 100/);
  assert.deepEqual(view.players.map(p=>p.stack),original.players.map(p=>p.stack));assert.equal(view.deck,undefined);
 }
 assert.deepEqual(legacy,original);
 const combined=structuredClone(legacy);[combined.players[0].contribution,combined.players[1].contribution]=[963,863];combined.lastWinners=[{id:'0',amount:2031}];
 assert.deepEqual(holdemSettlement(combined),{winners:[{id:'0',amount:1931}],refunds:[{id:'0',amount:100}],pot:1931});
});

test('settlement retry and repeated room refresh cannot pay winnings or refunds twice',async()=>{
 const store=new MemoryRoomStore(),token='a'.repeat(64),g=applyHoldem(first(),'0',{type:'check'}),code='THFEFD50';
 const room={kind:'holdem',code,host:'1',version:0,created:Date.now(),receipts:{},game:g,seats:g.players.map(p=>({id:p.id,name:p.name,...(p.id==='1'?{tokenHash:createHash('sha256').update(token).digest('hex')}:{})}))};
 await store.create(room);
 const request=()=>new Request('http://localhost/api/holdem/'+code+'/action',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({version:0,requestId:'settlement-exactly-once',action:{type:'check'}})});
 const result=await handleHoldemRequest(request(),store);assert.equal(result.status,200);
 const saved=await store.read(code);assert.deepEqual(saved.game.lastRefunds,[{id:'1',amount:100}]);
 const duplicate=await handleHoldemRequest(request(),store);assert.equal(duplicate.status,200);assert.deepEqual(await store.read(code),saved);
 for(let i=0;i<3;i++){
  const res=await handleHoldemRequest(new Request('http://localhost/api/holdem/'+code,{headers:{Authorization:'Bearer '+token}}),store);
  assert.equal(res.status,200);assert.deepEqual((await res.json()).game.lastWinners,[{id:'0',amount:1931}]);
 }
 assert.deepEqual(await store.read(code),saved);
 // Legacy room reads correct the view but leave the stored game and version intact.
 const old=structuredClone(saved);delete old.game.lastRefunds;old.game.lastWinners=[{id:'0',amount:1931},{id:'1',amount:100}];store.rooms.set(code,structuredClone(old));
 const view=await (await handleHoldemRequest(new Request('http://localhost/api/holdem/'+code,{headers:{Authorization:'Bearer '+token}}),store)).json();
 assert.deepEqual(view.game.lastRefunds,[{id:'1',amount:100}]);assert.deepEqual(view.game.lastWinners,[{id:'0',amount:1931}]);
 assert.deepEqual(await store.read(code),old);
});
