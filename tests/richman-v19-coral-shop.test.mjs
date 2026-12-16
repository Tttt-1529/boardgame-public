import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/richman/next/engine.mjs';
import {boardFor,CARDS} from '../public/richman/next/catalog.mjs';
import {shopCashPrice,shopOfferedCards} from '../public/richman/next/shop-terms.mjs';
import {angelShopShelf,angelShopMarkup} from '../public/richman/next/angel-shop-display.mjs';
const ids=['coast0','coast1'];
function land({campaign=false,mode='free',cash=10000,hand=[],avatar=0,price=1,mapId='angel'}={}){
 const seats=ids.map((id,i)=>({id,name:id,avatar:i?1:avatar}));
 let g=E.createGame({seats,mapId,mode,seed:248,now:100,settings:{campaign,turnSeconds:120,cards:0,talents:true}});
 const p=g.players[0];g.actor=p.id;p.position=23;p.nextRoll=3;p.cash=cash;p.hand=hand;
 g.priceIndex=price;g.spirits.forEach((x,i)=>x.position=9+i);
 g=E.act(g,p.id,{type:'roll'},500);
 g=E.tick(g,g.motion.end);
 assert.deepEqual(g.motion.path,[24,25,26]);
 return E.tick(g,g.motion.end);
}
const build=(g,id=ids[0])=>angelShopShelf(E.viewFor(g,id),boardFor(g),id);
const markup=s=>angelShopMarkup(s,{opbtn:(a,title,attributes='')=>'<button data-test-action="'+a.type+'" '+attributes+'>'+title+'</button>',esc:t=>t.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),money:String});
test('arrival after actual Coral Bay dice walk compares all five existing legacy shop cards',()=>{
 const g=land(),audit=JSON.stringify(g),d=build(g);
 assert.equal(d.tile,26);assert.equal(d.quote,600);assert.equal(d.state,'available');assert.equal(d.cash,10000);assert.equal(d.taken,0);
 assert.deepEqual(d.rows.map(r=>r.id),['build','remote','fortune','shield','tide']);
 assert.deepEqual(d.rows.map(r=>r.action),E.legalActions(g,ids[0]).filter(a=>a.type==='shop'));
 assert.equal(g.pending.offer,undefined);
 assert.ok(d.rows.every(r=>r.use===CARDS[r.id][1]));
 assert.equal(JSON.stringify(g),audit);
 assert.ok(markup(d).includes('aria-label="购买施工队，现金 600"'));
 assert.ok(markup(d).includes('买一张后结束回合'));
 assert.ok(markup(d).indexOf('data-test-action="done"')>markup(d).lastIndexOf('data-shop-card'));
});
test('campaign drawer, order and current-player quote are the existing rules, including discount and price index',()=>{
 const g=land({campaign:true,avatar:4,price:1.25}),d=build(g);
 assert.deepEqual(d.rows.map(r=>r.id),g.pending.offer);
 assert.equal(d.rows.length,4);assert.equal(d.quote,600);
 const n=E.act(g,ids[0],d.rows[0].action,2300);
 assert.equal(n.players[0].cash,10000-d.quote);
 assert.deepEqual(n.players[0].hand,[d.rows[0].id]);
 assert.equal(n.motion.kind,'settle');
 assert.equal(E.tick(n,n.motion.end).actor,ids[1]);
 const e=land({avatar:4,price:1.5,cash:720}),r=build(e);
 assert.equal(r.quote,720);
 assert.equal(shopCashPrice(e,e.players[0],true),408);
 assert.equal(r.rows.every(v=>v.action?.type==='shop'),true);
});
test('empty onlookers, rooms without legal actions, merchants and animated transition; never create a purchase',()=>{
 const g=land(),m=boardFor(g);
 assert.equal(build(g,ids[1]),null);
 for(const opts of [{legalActions:[]},{motion:{}},{phase:'finished'},{mapId:'harbor'},{pending:{kind:'merchant'}}]){
  assert.equal(angelShopShelf({...E.viewFor(g,ids[0]),...opts},m,ids[0]),null);
 }
 assert.equal(angelShopMarkup(null,{}),'');
});
test('no cash / full hand / no purchase rights retains the non-buy exit and their real offers',()=>{
 for(const [config,want] of [[{cash:599},'funds'],[{hand:Array(12).fill('shield')},'full']]){
  const g=land(config),d=build(g);
  assert.equal(d.state,want);assert.equal(d.rows.length,5);
  assert.equal(d.rows.every(v=>v.action===null),true);
  assert.ok(!markup(d).includes('data-test-action="shop"'));
  assert.ok(markup(d).includes('data-test-action="done"'));
  assert.ok(markup(d).indexOf('data-test-action="done"')<markup(d).indexOf('data-shop-card'));
  const after=E.act(g,ids[0],d.done,2600);
  assert.deepEqual([after.players[0].cash,after.players[0].hand],[g.players[0].cash,g.players[0].hand]);
 }
 const g=land();
 const d=angelShopShelf({...E.viewFor(g,ids[0]),legalActions:[{type:'done'}]},boardFor(g),ids[0]);
 assert.equal(d.state,'locked');
});
test('other maps and heat retain old legacy arrays and do not inherit Angel shelf',()=>{
 const g=land();
 assert.deepEqual(shopOfferedCards({...g,mapId:'harbor'}),['build','remote','fortune','shield']);
 assert.deepEqual(shopOfferedCards({...g,mode:'brawl'}),['launch','trap','shield']);
});
