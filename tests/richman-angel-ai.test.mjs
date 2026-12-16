import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {act,angelBotTrade,assertState,botAction,createGame,legalActions,tick} from '../public/richman/next/engine.mjs';
const seats=Array.from({length:4},(_,avatar)=>({id:'p'+avatar,name:'Bot '+avatar,avatar,ai:true}));
const newGame=(options={})=>createGame({seats,mapId:'angel',mode:'free',seed:53,now:100,...options,settings:{campaign:true,market:'local',cards:0,...options.settings}});
const fork=(g,pos=0,remaining=1,options=[1,28])=>{g.players[0].position=pos;g.stage='choice';g.remaining=remaining;g.pending={kind:'route',options};return g;};

test('modern Angel buy compares bounded price drift and protects cash, liquidity and exposure',()=>{
 const g=newGame(),p=g.players[0];g.stocks={tram:11,rivers:11,market:195};p.shield=false;
 const answer=angelBotTrade(g,'p0');
 assert.equal(answer?.reason,'bounded-forecast');
 assert.deepEqual(answer.action,{type:'stock',stock:'tram',qty:10});
 assert.equal(answer.action.stock,botAction(g,'p0').stock);
 const h=act(g,'p0',answer.action,110);
 assert.equal(h.players[0].cash,p.cash);assert.equal(h.players[0].deposit,p.deposit-110);
 assert.ok(h.players[0].cash+h.players[0].deposit>=answer.reserve);
 assert.equal(angelBotTrade(h,'p0'),null);assert.equal(g.traded,0);
 p.cash=1500;assert.equal(angelBotTrade(g,'p0'),null);
 p.cash=10000;p.deposit=0;g.settings.market='online';assert.equal(angelBotTrade(g,'p0'),null);
 g.settings.market='local';p.deposit=7000;g.round=g.settings.limit-1;assert.equal(angelBotTrade(g,'p0'),null);
});
test('asset liquidation closes a shortage but does not gate other maps, old Angel or heat maps differently',()=>{
 const g=newGame({settings:{market:'legacy'}}),p=g.players[0];p.cash=400;p.deposit=20;p.holdings.tram=10;
 assert.equal(angelBotTrade(g,'p0')?.reason,'liquidity');
 assert.deepEqual(botAction(g,'p0'),{type:'stock',stock:'tram',qty:-10});
 for(const options of [{mapId:'snow'},{settings:{campaign:false}},{mode:'brawl'},{mode:'challenge',settings:{lord:'doctor'}}]){
  const n=newGame(options);n.stocks.tram=10;n.players[0].holdings.tram=10;
  assert.equal(angelBotTrade(n,'p0'),null);
 }
});
test('fork prefers reachable unowned and own upgrade paths over actual unaffordable rent and path hazards',()=>{
 const g=fork(newGame(),0,3),p=g.players[0],m=boardFor(g);p.shield=false;
 g.properties[3]={owner:'p1',level:4,building:'mall'};
 assert.equal(botAction(g,'p0').target,28);
 g.obstacles[28]={owner:'p1',kind:'mine'};
 g.properties[3]={owner:'p0',level:1,building:'house'};
 assert.equal(botAction(g,'p0').target,1);
 assert.ok(m.tiles[3]&&m.tiles[28]);
});
test('paired seeds, market with and without the bot policy, produce deterministic complete matches',()=>{
 function play(seed,trade){
  let g=newGame({seed,settings:{limit:30,cards:2}}),t=100,buys=0,sells=0,steps=0;
  // A lower initial public quote makes the scenario exercise both policies;
  // the ±5 market update and actual debt/settlement rules thereafter are unchanged.
  g.stocks.tram=11;
  while(g.phase!=='finished'){
   assert.ok(++steps<3500);
   if(g.motion){t=g.motion.end+1;g=tick(g,t);continue;}
   let a=botAction(g,g.actor);assert.ok(a);
   if(a.type==='stock'&&!trade)a=legalActions(g,g.actor).find(x=>x.type==='roll');
   if(a.type==='stock')a.qty>0?buys++:sells++;
   g=act(g,g.actor,a,++t);assertState(g);
  }
  return {buys,sells,steps,result:g.result.ranking.map(x=>[x.id,x.assets,x.bankrupt])};
 }
 let buys=0;
 for(const seed of [13,53,131,509]){
  const policy=play(seed,true),baseline=play(seed,false);
  assert.deepEqual(policy,play(seed,true),String(seed));
  assert.equal(baseline.buys+baseline.sells,0);
  buys+=policy.buys;
  console.log('Angel AI paired sample',seed,JSON.stringify({policy,baseline}));
 }
 assert.ok(buys>=4);
});
