import test from 'node:test';
import assert from 'node:assert/strict';
import {CARDS,initial,move,visible,score,PICKS} from '../public/cloudcup-tasting/engine.mjs';
import {pilot} from './pilot.mjs';
const start=()=>initial({seed:13});
test('first lock is invisible to the other seat, second reveals both and exchanges remaining hands exactly',()=>{
 const g=start(),h=g.players.map(p=>p.hand.slice()), k=visible(g,0).stage;
 const a=move(g,0,{kind:'choose',stage:k,id:h[0][0],warm:true});
 const first=visible(a,0),other=visible(a,1);
 assert(first.ownPending.id===h[0][0]);assert.deepEqual(other.ready,[true,false]);assert.equal(other.ownPending,null);
 assert(!('hand' in other.players[0])&&!('deck' in other));
 assert(!JSON.stringify(other).includes('"'+h[0][0]+'"')&&other.last===null);
 assert.equal(a.seq,0);assert.deepEqual(a.players.map(p=>p.hand),h);
 const b=move(a,1,{kind:'choose',stage:k,id:h[1][0],warm:false});
 assert.deepEqual(b.players.map(p=>p.hand),[h[1].slice(1),h[0].slice(1)]);
 assert.deepEqual(b.last.plates,[{id:h[0][0],warm:true},{id:h[1][0],warm:false}]);
 assert.equal(b.seq,1);assert.equal(b.players[0].used,true);
 assert.throws(()=>move(b,0,{kind:'choose',stage:k,id:h[0][0],warm:true}),/已过/);
 assert.throws(()=>move(b,0,{kind:'choose',stage:visible(b,0).stage,id:b.players[0].hand[0],warm:true}),/用过/);
});
test('repeat of identical pending choice is idempotent, replacing it or choosing the partner hand is rejected',()=>{
 const g=start(),v=visible(g,1),h=v.players[1].hand;
 assert.throws(()=>move(g,1,{kind:'choose',stage:v.stage,id:g.players[0].hand[0],warm:false}),/自己的/);
 const cmd={kind:'choose',stage:v.stage,id:h[0],warm:false};
 const a=move(g,1,cmd);
 assert.equal(move(a,1,cmd),a);
 assert.throws(()=>move(a,1,{...cmd,id:h[1]}),/已确认/);
});
test('table scoring separates card points, tea-fruit pairs, seasonal type and exact temperature',()=>{
 const ids=['c01','c11','c21','c32','c22'],p=ids.map(id=>({id,warm:false}));
 assert.deepEqual(score(p,0),{basic:8,pairs:3,flavor:2,heat:3,temp:4,goal:3,exact:true,total:17});
 p[0].warm=true;
 assert.deepEqual(score(p,0),{basic:8,pairs:3,flavor:2,heat:5,temp:0,goal:3,exact:false,total:13});
});
test('first course needs both to continue, exactly five reveals per course, no premature draw or temperature boost',()=>{
 let g=start(),j=0;
 while(g.phase==='select'){
  const i=j%2;g=move(g,i,pilot(visible(g,i),i));j++;
 }
 const v=visible(g,0);
 assert.equal(j,PICKS*2);assert.equal(v.phase,'interlude');assert.equal(v.history.length,1);
 assert.equal(v.pick,5);assert(g.players.every(p=>!p.hand.length&&p.spread.length===5));
 const a={kind:'next',stage:v.stage};
 g=move(g,1,a);assert.equal(g.phase,'interlude');assert.deepEqual(g.next,[false,true]);assert.equal(move(g,1,a),g);
 const old=g.deck.length;g=move(g,0,a);
 assert.equal(g.round,1);assert.equal(g.pick,0);assert.equal(g.deck.length,old-10);
 assert.throws(()=>move(g,1,a),/已过/);
});
test('96 complete standard starts cover three rounds, 2,880 choices, 384 course acknowledgements and tie counts',()=>{
 const r={games:0,moves:0,choices:0,ack:0,warm:0,wins:[0,0],ties:0,exact:0};
 assert.equal(Object.keys(CARDS).length,32);
 for(let seed=1;seed<=96;seed++){
  let g=initial({seed,first:seed%2});
  assert.equal(new Set([...g.players.flatMap(p=>p.hand),...g.deck]).size,32);
  while(g.phase!=='finished'){
   const step=g.phase==='interlude'?g.next:g.pending.map(Boolean), i=step[0]?1:0;
   const a=pilot(visible(g,i),i,g.round===1&&g.pick===0&&!g.players[i].used);
   const x=move(g,i,a);
   assert(x!==g);r.moves++;
   if(a.kind==='choose'){r.choices++;if(a.warm)r.warm++;}else r.ack++;
   g=x;
  }
  assert.equal(g.seq,15);assert.equal(g.history.length,3);
  assert.deepEqual(g.finish.totals,g.players.map(p=>p.total));
  for(let i=0;i<2;i++){
   assert.equal(g.history.reduce((n,h)=>n+h.scores[i].total,0),g.finish.totals[i]);
   assert(g.history.flatMap(h=>h.plates[i]).filter(c=>c.warm).length<=1);
  }
  r.games++;r.exact+=g.finish.exact[0]+g.finish.exact[1];
  if(g.finish.winner===null)r.ties++;else r.wins[g.finish.winner]++;
 }
 assert.equal(r.choices,2880);assert.equal(r.ack,384);
 assert(r.ties&&r.exact&&r.wins.every(n=>n>0));
 console.log('CLOUDCUP WITNESS '+JSON.stringify(r));
});
