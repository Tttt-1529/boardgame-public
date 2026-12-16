import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUNDS,CASH,PORTS,crate,strength,dispatchPay,initial,move,legal,visible,stage} from '../public/amber-caravan-auction/engine.mjs';
import {pilot} from './pilot.mjs';
const action=(g,kind,fields={})=>({stage:stage(g),kind,...fields});
test('unique deal, hidden future lots, starter alternates, unbid drop awards both at zero',()=>{
 let g=initial({seed:42});assert.equal(g.phase,'auction');assert.deepEqual(g.players.map(p=>p.cash),[CASH,CASH]);
 assert.equal(new Set(g.auctions.flat()).size,8);assert.equal(new Set(g.ports).size,4);
 assert.deepEqual(initial({seed:42}),g);assert.notDeepEqual(initial({seed:19}).auctions,g.auctions);
 const v=visible(g,0);assert.equal(v.market.length,2);assert.equal(v.port,null);assert(!('pending' in v));assert(!('auctions' in v));assert(!('ports' in v));
 const [lo,hi]=g.auctions[0];
 g=move(g,0,action(g,'drop'));assert.equal(g.sales[0].price,0);assert.equal(g.sales[0].fee,0);assert.deepEqual(g.players.map(p=>p.stock),[[lo],[hi]]);
 assert.equal(g.round,1);assert.equal(g.active,1);
 assert.throws(()=>move(g,1,{kind:'drop',stage:'B0'}));assert.throws(()=>move(g,0,action(g,'drop')));
});
test('open bids strictly escalate, overbudget/offturn rejected, alternating money paid correctly',()=>{
 let g=initial({seed:21});const before=JSON.stringify(g);
 assert.throws(()=>move(g,0,action(g,'bid',{coins:15})));assert.throws(()=>move(g,0,action(g,'bid',{coins:1.2})));
 assert.throws(()=>move(g,1,action(g,'bid',{coins:2})));
 let a=move(g,0,action(g,'bid',{coins:3}));assert.equal(JSON.stringify(g),before);
 assert.equal(a.highSeat,0);assert.equal(a.high,3);assert.equal(a.players[0].cash,14);
 assert.throws(()=>move(a,1,action(a,'bid',{coins:3})));
 a=move(a,1,action(a,'bid',{coins:5}));g=move(a,0,action(a,'drop'));
 assert.deepEqual(g.players.map(p=>p.cash),[13,9]);
 assert.equal(g.sales[0].fee,1);assert.equal(g.sales[0].price,5);
 assert.equal(g.high,0);assert.deepEqual(g.bids,[0,0]);assert.equal(g.players.flatMap(p=>p.stock).length,2);
});
test('sealed choices are private until reveal, same retry idempotent, alternate id and old-stage calls fail',()=>{
 let g=initial({seed:34});
 while(g.phase==='auction')g=move(g,g.active,action(g,'drop'));
 assert.equal(g.players[0].stock.length,4);const id=g.players[0].stock[0],other=g.players[1].stock[0];
 const a=action(g,'send',{id});
 let hidden=move(g,0,a);
 assert.equal(move(hidden,0,a),hidden);
 assert.throws(()=>move(hidden,0,action(g,'send',{id:g.players[0].stock[1]})));
 assert.throws(()=>move(g,0,action(g,'send',{id:other})));
 const v=visible(hidden,1);
 assert.deepEqual(v.ready,[true,false]);assert.equal(v.ownPending,null);
 assert.equal(v.players[0].count,4);assert.equal(v.deliveries.length,0);
 assert.deepEqual(v.notes,visible(g,1).notes);assert.equal(visible(hidden,0).ownPending,id);
 const q=move(hidden,1,action(g,'send',{id:other}));
 assert.equal(q.round,1);assert.deepEqual(q.deliveries[0].ids,[id,other]);
 assert.deepEqual(q.players.map(p=>p.stock.length),[3,3]);
 assert.throws(()=>move(q,0,a));
});
test('exact modifier and split up/down; better basic quality may not earn the higher rate',()=>{
 const p=PORTS[0];assert.equal(p.tag,0);assert.equal(p.high,7);
 assert.equal(strength('c4',p),6);assert.equal(strength('c5',p),5);
 assert.deepEqual(dispatchPay(['c4','c5'],p),{strengths:[6,5],pay:[7,3],winner:0});
 assert.deepEqual(dispatchPay(['c4','c6'],p),{strengths:[6,6],pay:[5,5],winner:null});
 const q=PORTS[2];assert.deepEqual(dispatchPay(['c3','c5'],q),{strengths:[5,5],pay:[6,6],winner:null});
});
test('128 full economic games have 4 investments, 4 dispatches, nonnegative balances and exact payouts',()=>{
 const metrics={games:128,bids:0,spent:0,dispatch:0,ties:0,fees:0};
 for(let seed=0;seed<128;seed++){
  let g=initial({first:seed%2,seed});
  while(g.phase!=='finished'){
   const i=g.phase==='auction'?g.active:g.pending[0]===null?0:1,a=pilot(visible(g,i),i,seed);
   assert(a);assert(legal(g,i).includes(a)||legal(g,i).some(o=>JSON.stringify(o)===JSON.stringify(a)));
   const old=g;g=move(g,i,a);assert.equal(g.seq,old.seq+1);
   assert(g.players.every(x=>x.cash>=0&&x.cash<=CASH));
   assert.equal(new Set(g.players.flatMap(p=>p.stock)).size,g.players.reduce((b,p)=>b+p.stock.length,0));
   if(a.kind==='bid')metrics.bids++;
   else if(a.kind==='send')metrics.dispatch++;
  }
  assert.equal(g.sales.length,ROUNDS);assert.equal(g.deliveries.length,ROUNDS);
  assert.deepEqual(g.finish.totals,g.players.map(p=>p.cash+p.income));
  assert.equal(new Set(g.deliveries.flatMap(d=>d.ids)).size,8);
  metrics.spent+=g.sales.reduce((a,q)=>a+q.price+q.fee,0);metrics.fees+=g.sales.reduce((a,q)=>a+q.fee,0);
  if(g.finish.winner===null)metrics.ties++;
  for(const item of g.deliveries){
   const ref=item.ids.map(id=>crate(id)).map(c=>c.quality+(c.tag===PORTS[item.port].tag?2:0));
   assert.deepEqual(ref,item.strengths);
  }
 }
 assert(metrics.fees>100&&metrics.ties>0&&metrics.dispatch===1024);
 console.log(JSON.stringify(metrics));
});
