import test from 'node:test';
import assert from 'node:assert/strict';
import {IDS,initial,rank,move,visible,WEIGHTS} from '../public/kitecrest-banners/engine.mjs';
import {pilot} from './pilot.mjs';

test('all 32 original cards distinct, correct scoring ladders, and no opponent hand or deck order is sent',()=>{
 assert.equal(Object.keys(IDS).length,32);
 const setups=[['k01','k02','k03'],['k01','k11','k21'],['k01','k04','k07'],['k01','k12','k23'],['k01','k14','k27']];
 assert.deepEqual(setups.map(ids=>rank(ids).kind),[5,4,3,2,1]);
 assert.equal(rank(['k03','k04','k05']).sum,12);
 assert.throws(()=>rank(['k01','k01','k03']),/三张不同/);
 const g=initial({seed:19});
 assert.equal(new Set([...g.players.flatMap(p=>p.hand),...g.deck]).size,32);
 for(const i of [0,1]){
  const s=visible(g,i);assert.equal(s.players[i].hand.length,4);
  assert(!('hand' in s.players[1-i])&&s.deckCount===24&&!('deck' in s));
 }
});
const state=()=>initial({seed:19});
test('lane judges only two full sides, rank then sum then arrival; weighted center grants two',()=>{
 let g=state();g.active=1;g.turn=5;
 g.lanes[2].sides=[['k01','k02','k03'],['k11','k12']];g.lanes[2].fullAt=[3,null];
 g.players[1].hand=['k13','k38'];g.deck=[];
 const q=move(g,1,{kind:'launch',id:'k13',lane:2});
 assert.equal(q.lanes[2].winner,0);
 assert.deepEqual(visible(q,1).score.points,[2,0]);
 assert.equal(q.notes.at(-1).verdict.weight,WEIGHTS[2]);
 assert.equal(g.lanes[2].winner,null);
 assert.throws(()=>move(q,0,{kind:'launch',id:q.players[0].hand[0],lane:2}),/已裁/);
 g.players[1].hand=['k14'];g.lanes[2].sides[1]=['k12','k13'];
 const higher=move(g,1,{kind:'launch',id:'k14',lane:2});
 assert.equal(higher.lanes[2].winner,1);
});
test('shift uses one turn and no draw; a three-card old formation vacates its tie stamp',()=>{
 let g=state();g.turn=5;g.lanes[0].sides[0]=['k01','k02','k03'];g.lanes[0].fullAt[0]=5;
 g.lanes[3].sides=[['k14','k24'],['k11','k12','k13']];g.lanes[3].fullAt[1]=4;
 const deck=g.deck.slice(),hand=g.players[0].hand.slice();
 const x=move(g,0,{kind:'shift',id:'k03',from:0,lane:3});
 assert.deepEqual(x.deck,deck);assert.deepEqual(x.players[0].hand,hand);
 assert(x.players[0].shift);assert.equal(x.lanes[0].fullAt[0],null);
 assert.equal(x.lanes[3].fullAt[0],6);
 assert(x.lanes[3].winner!==null);
 g.players[0].shift=true;
 assert.throws(()=>move(g,0,{kind:'shift',id:'k03',from:0,lane:3}),/只能换一次/);
 assert.equal(g.lanes[0].sides[0].length,3);
});
test('reject unrelated cards, hostile source side and invalid lane without drawing, changing turn or revealing anything',()=>{
 const g=state(),pre=structuredClone(g);
 assert.throws(()=>move(g,0,{kind:'launch',id:g.players[1].hand[0],lane:1}),/自己的手牌/);
 assert.throws(()=>move(g,0,{kind:'launch',id:g.players[0].hand[0],lane:6}),/有效/);
 g.lanes[0].sides[1]=[g.players[1].hand[0]];
 assert.throws(()=>move(g,0,{kind:'shift',id:g.players[1].hand[0],from:0,lane:1}),/尚未裁定/);
 g.lanes[0].sides[1]=[];assert.deepEqual(g,pre);
});
test('96 genuine starts terminate with both useful launch and shift, delayed judges and stable weighted score',()=>{
 const r={games:0,actions:0,launch:0,shift:0,judged:0,byFour:0,byBoard:0,wins:[0,0],scores:[]};
 for(let seed=1;seed<=96;seed++){
  let g=initial({seed,first:seed%2});
  while(g.phase==='playing'&&g.turn<=32){
   const v=visible(g,g.active),a=pilot(v);
   assert(v.legal.some(x=>JSON.stringify(x)===JSON.stringify(a)));
   g=move(g,g.active,a);r.actions++;r[a.kind]++;
   if(g.notes.at(-1).verdict)r.judged++;
   for(const l of g.lanes)if(l.winner!==null)assert(l.sides.every(s=>s.length===3));
  }
  const f=g.finish;assert.equal(g.phase,'finished');assert(g.turn<=32);
  r.games++;r.wins[f.winner]++;r[f.why==='four'?'byFour':'byBoard']++;
  if(seed<=2)r.scores.push(f.points);
  assert(f.winner===0||f.winner===1);assert(f.points.every(n=>n<=5));
 }
 assert(r.byBoard&&r.byFour&&r.judged&&r.shift&&r.wins.every(n=>n>0));
 console.log('KITECREST WITNESS '+JSON.stringify(r));
});
