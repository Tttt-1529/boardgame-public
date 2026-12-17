import test from 'node:test';
import assert from 'node:assert/strict';
import {END,SIDE,TILES,KNOT,initial,orientation,placement,move,visible,tally} from '../public/loomshift-weavers/engine.mjs';
import {pilot} from './pilot.mjs';
const g0=()=>initial({seed:97});
test('30 original-market cards form contiguous 2–5 cells, all unique rotations/reflections fit when placed',()=>{
 const ids=Object.keys(TILES);assert.equal(ids.length,30);
 for(const t of Object.values(TILES)){
  const c=t.shape;assert(c.length>=2&&c.length<=5);
  let seen=[c[0]],more=true;while(more){
   const prior=seen.length;for(const p of c)if(!seen.includes(p)&&seen.some(q=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])===1))seen.push(p);
   more=prior!==seen.length;
  }
  assert.equal(seen.length,c.length,t.id);
  for(let j=0;j<8;j++){
   const pts=orientation(t,j);assert.equal(pts.length,c.length);
   assert.equal(Math.min(...pts.map(p=>p[0])),0);
   assert.equal(Math.min(...pts.map(p=>p[1])),0);
  }
 }
 const g=g0();assert.equal(g.market.length,4);assert.equal(g.deck.length,26);
 assert(!('deck' in visible(g))&&visible(g).pile===26);
});
test('placement rejection cannot remove yarn or market stock; matching two distinct woven neighbors return two',()=>{
 const g=g0(), t=TILES.f1;g.market[0]=t.id;const p=g.players[0];
 p.board[0]={id:'f2',h:t.h,p:1};p.board[1]={id:'f3',h:t.h,p:2};p.count=2;
 const old=structuredClone(g);
 assert.equal(placement(g,0,t.id,0,6,1),null);
 assert.throws(()=>move(g,0,{kind:'weave',id:t.id,turn:0,x:6,y:0}),/织片/);
 assert.throws(()=>move(g,1,{kind:'wind'}),/时段/);assert.deepEqual(g,old);
 const a=move(g,0,{kind:'weave',id:t.id,turn:0,x:0,y:1});
 assert.equal(a.players[0].yarn,6);assert.equal(a.notes.at(-1).rebate,2);assert.equal(a.market.length,4);
 assert.equal(a.players[0].board[7].id,t.id);assert.equal(a.players[0].board[8].id,t.id);
});
test('a rotated piece with a hole at its top-left can use an occupied anchor',()=>{
 const g=g0();g.market[0]='f28';
 g.players[0].board[0]={id:'f1',h:0,p:1};g.players[0].count=1;
 const q=placement(g,0,'f28',2,0,0);
 assert(q&&!q.cells.includes(0));
 const r=move(g,0,{kind:'weave',id:'f28',turn:2,x:0,y:0});
 assert.equal(r.players[0].board[0].id,'f1');
 assert(r.notes.at(-1).cells.every(n=>r.players[0].board[n].id==='f28'));
});
test('market costs, time, last arrival tie priority, milestone crossing and only one filler per player',()=>{
 let g=g0();g.market[0]='f5';g.players[0].time=6;g.players[1].time=9;g.players[0].yield=3;
 g=move(g,0,{kind:'weave',id:'f5',turn:0,x:0,y:0});
 assert.equal(g.players[0].time,9);assert.equal(g.active,0);assert.equal(g.notes.at(-1).income,3);
 g=move(g,0,{kind:'weave',id:KNOT.id,turn:0,x:6,y:6});
 assert(g.players[0].knot);assert.equal(g.players[1].knot,false);assert.equal(g.active,1);
 assert.equal(placement(g,0,KNOT.id,0,5,6),null);
 g.players[0].time=30;g.players[1].time=31;g.players[0].yield=0;g.players[1].yield=0;g.active=0;
 g=move(g,0,{kind:'wind'});assert.equal(g.active,1);assert.equal(g.notes.at(-1).earned,2);
 g=move(g,1,{kind:'wind'});assert.deepEqual(g.finishOrder,[0,1]);assert.equal(g.phase,'finished');
 assert.throws(()=>move(g,1,{kind:'wind'}),/时段/);
});
test('score fully filled rows and columns separately, then score and empty-cell tie breakers',()=>{
 const a=g0().players[0];for(let i=0;i<SIDE;i++){a.board[i]={h:0};a.board[i*SIDE]={h:0};}
 assert.deepEqual(tally(a),{yarn:5,filled:13,empty:36,ribbons:2,total:-12});
 let g=g0();g.players[0].time=31;g.players[1].time=31;
 g=move(g,0,{kind:'wind'});g=move(g,1,{kind:'wind'});assert.deepEqual([g.result.tie,g.result.winner],[true,0]);
});
test('48 full market starts with legal turns, asset-independent placement, fills, income, knot, scoring and repeat-turn coverage',()=>{
 const proof={games:0,actions:0,weave:0,wind:0,knot:0,rebates:0,paidTurns:0,sameSeat:0,maxFilled:0,wins:[0,0]};
 for(let seed=1;seed<=48;seed++){
  let g=initial({seed,first:seed%2});while(g.phase==='playing'&&g.n<66){
   const pre=g;const a=pilot(g);g=move(g,g.active,a);const event=g.notes.at(-1);
   assert(g.players.every(p=>p.time<=END&&p.yarn>=0));assert(g.n>pre.n);
   proof.actions++;proof[a.kind]++;if(a.id==='knot')proof.knot++;if(event.rebate)proof.rebates++;if(event.income)proof.paidTurns++;
   if(g.active===pre.active)proof.sameSeat++;
  }
  assert.equal(g.phase,'finished');assert(g.n<=64);
  proof.games++;proof.maxFilled=Math.max(proof.maxFilled,g.result.scores[0].filled,g.result.scores[1].filled);
  proof.wins[g.result.winner]++;for(let i=0;i<2;i++)assert.deepEqual(g.result.scores[i],tally(g.players[i]));
 }
 for(const k of ['wind','weave','knot','rebates','paidTurns','sameSeat'])assert(proof[k]>0,k);
 assert(proof.maxFilled>20&&proof.wins.every(n=>n>0));
 console.log('LOOMSHIFT RULE WITNESS '+JSON.stringify(proof));
});
