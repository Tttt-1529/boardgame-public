import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/exploding-kittens/engine.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {catMotionHTML} from '../public/exploding-kittens/paws.mjs';
const type=id=>G.CARDS[id].type;
function takeCard(s,fn){const i=s.deck.findIndex(fn);assert(i>=0);return s.deck.splice(i,1)[0];}
function drawWithHand(cinematic=false,bomb=false,size=6){
 const g=G.createGame({players:2,seed:931,swap:true,seer:true,reverse:true,cinematic,now:0});
 while(g.players[0].hand.length<size)g.players[0].hand.push(takeCard(g,c=>type(c)!=='explode'));
 if(bomb)g.deck.unshift(takeCard(g,c=>type(c)==='explode'));
 else g.deck.unshift(takeCard(g,c=>type(c)!=='explode'));
 G.assertState(g);
 return g;
}
test('new compact profiles use five initial cards, per-player counts, and one extra defuse; old profiles intact',()=>{
 for(let n=2;n<=5;n++)for(let bits=0;bits<8;bits++){
  const s=G.createGame({players:n,swap:!!(bits&1),seer:!!(bits&2),reverse:!!(bits&4),seed:83+n});
  assert(s.players.every(p=>p.hand.length===5&&p.hand.some(c=>type(c)==='defuse')));
  assert.equal(s.deck.filter(c=>type(c)==='defuse').length,1);
  assert.equal(s.deck.filter(c=>type(c)==='explode').length,n-1);
  assert.deepEqual(G.cardIdsFor(s),G.cardIdsFor(G.viewFor(s,'p0')));
  assert(G.cardIdsFor(s).filter(c=>type(c)==='bottom').length>G.cardIdsFor(s).filter(c=>type(c)==='nope').length);
  G.assertState(s);
 }
 for(const profile of [G.SWAPPED_DECK_PROFILE,G.PREVIOUS_DECK_PROFILE,G.THREE_CAT_DECK_PROFILE,G.LEGACY_DECK_PROFILE]){
  const s=G.createGame({players:3,seed:21,deckProfile:profile});assert(s.players.every(p=>p.hand.length===8));assert.deepEqual(G.legalActions(s,'p0').filter(a=>a.type==='draw'),[{type:'draw'}]);G.assertState(s);
 }
});
test('six or more cards may draw directly, without any discard or exposure',()=>{
 for(const size of [6,10,15]){
  const s=drawWithHand(false,false,size),before=structuredClone(s),hidden=s.deck[0];
  assert.deepEqual(G.legalActions(s,'p0').filter(a=>a.type==='draw'),[{type:'draw'}]);
  assert.deepEqual(G.legalActions(G.viewFor(s,'p0'),'p0').filter(a=>a.type==='draw'),[{type:'draw'}]);
  assert.throws(()=>G.act(s,'p0',{type:'draw',discard:s.players[0].hand[0]}),/手牌上限已取消/);
  assert.deepEqual(s,before);
  const after=G.act(s,'p0',{type:'draw'});
  assert.equal(after.players[0].hand.length,size+1);assert.equal(after.pending,null);
  assert.deepEqual(after.discard,s.discard);assert.deepEqual(after.players[0].hand,[...s.players[0].hand,hidden]);assert.equal(after.active,1);
  assert.equal(G.viewFor(after,'p1').privateEvent,null);G.assertState(after);
 }
});
test('an uncapped hand still defuses a bomb normally, with no extra discard',()=>{
 const s=drawWithHand(false,true,10),defuse=s.players[0].hand.find(c=>type(c)==='defuse');
 const next=G.act(s,'p0',{type:'draw'});
 assert.equal(next.pending.kind,'insert');assert.equal(next.players[0].hand.length,9);assert.deepEqual(next.discard,[...s.discard,defuse]);
 G.assertState(next);
});
test('deal 5 cards with exact counts, timeout may draw directly above six, no early draw leak',()=>{
 const s=G.createGame({players:5,seed:83,cinematic:true,now:0});
 const e=s.tableMotions[0],v=G.viewFor(s,'p0');
 assert.equal(e.cardsPerPlayer,5);assert.equal((catMotionHTML(v,'p0',0).match(/cat-dealt-back/g)||[]).length,25);
 for(let i=0;i<e.endsAt;i+=91){
  const visual=catPresenceView(v,'p0',i);
  assert(visual.players.every(p=>p.handCount<=5));
  assert.equal(visual.deckCount+visual.players.reduce((sum,p)=>sum+p.handCount,0)+visual.presenceInFlight,v.deckCount+25);
 }
 const g=drawWithHand(true,false,10),at=g.turnClock.deadline+50;
 const timed=G.advanceTimedGame(g,at).game,b=timed.tableMotions.findLast(m=>m.kind==='draw');
 assert(b&&!timed.tableMotions.some(m=>m.discardOnly));
 assert.equal(timed.players[0].hand.length,11);assert.deepEqual(timed.discard,g.discard);
 const publicState=G.viewFor(timed,'p1');
 assert.equal(publicState.privateEvent,null);
 assert.equal(catPresenceView(publicState,'p1',b.startedAt).players[0].handCount,10);
 assert.equal(catPresenceView(publicState,'p1',b.endsAt+1).players[0].handCount,11);
 G.assertState(timed);
});
test('all four counts and eight skill switches finish from actual legal moves under native policies',()=>{
 for(let n=2;n<=5;n++)for(let bits=0;bits<8;bits++){
  let s=G.createGame({players:n,swap:!!(bits&1),seer:!!(bits&2),reverse:!!(bits&4),seed:n*100+bits});
  let moves=0;
  while(s.phase==='playing'&&moves++<800){
   const id=G.actorId(s),a=G.botAction(G.viewFor(s,id),id);
   s=G.act(s,id,a);
   G.assertState(s);
  }
  assert.equal(s.phase,'finished');
  G.assertState(s);
 }
});
