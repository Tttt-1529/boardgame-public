import test from 'node:test';
import assert from 'node:assert/strict';
import {ROWS,COLS,STAMPS,adjacent,initial,move,legal,visible} from '../public/frostprint-ledger/engine.mjs';
import {steps} from './pilot.mjs';
const lift=at=>({kind:'lift',at});
const shift=(a,b)=>({kind:'shift',a,b});
test('20 unique slots, ten pairs, adjacency has no horizontal wrap, private unopened identities',()=>{
 const g=initial({seed:18});
 assert.deepEqual(initial({seed:18}),g);assert.notDeepEqual(initial({seed:19}).deck,g.deck);
 assert.equal(g.deck.length,ROWS*COLS);assert(STAMPS.every((_,i)=>g.deck.filter(x=>x===i).length===2));
 assert(adjacent(4,9)&&adjacent(4,3));assert(!adjacent(4,5)&&!adjacent(-1,0)&&!adjacent(2,8));
 assert.equal(legal(g,0).filter(x=>x.kind==='shift').length,31);
 assert(!legal(g,1).length);
 for(const i of [0,1]){
  const view=visible(g,i);assert(!('deck' in view));assert(view.cells.every(c=>c.mode==='down'&&!('stamp' in c)&&!('id' in c)));
 }
});
test('single adjacency swap available only before first open, works either order, exposes positions not prints',()=>{
 const g=initial({seed:18}),prior=JSON.stringify(g),a=move(g,0,shift(1,0));
 assert.equal(JSON.stringify(g),prior);assert.equal(a.deck[0],g.deck[1]);assert.equal(a.deck[1],g.deck[0]);
 assert(a.players[0].shifted&&!a.players[1].shifted);assert(!('stamp' in visible(a,1).last));
 assert.deepEqual(visible(a,1).shifts,[{kind:'shift',a:0,b:1,seat:0,n:1}]);
 assert.throws(()=>move(a,0,shift(1,2)));assert.throws(()=>move(g,0,shift(4,5)));
 assert.throws(()=>move(move(g,0,lift(0)),0,shift(1,2)));
 assert.throws(()=>move(g,0,shift(1,1)));
});
test('mismatch hands only folding privilege to recipient, both clearly see actual pair until fold',()=>{
 const g=initial({seed:18}),a=move(g,0,lift(0));assert.throws(()=>move(a,0,lift(0)));assert.equal(a.active,0);
 assert.equal(visible(a,1).cells[0].stamp,g.deck[0]);assert.equal(visible(a,1).cells[1].mode,'down');
 const q=move(a,0,lift(1));
 assert.equal(q.step,'study');assert.equal(q.active,1);assert.deepEqual(q.open,[0,1]);
 assert.deepEqual(legal(q,0),[]);assert.deepEqual(legal(q,1),[{kind:'fold'}]);
 assert.throws(()=>move(q,1,lift(2)));assert.throws(()=>move(q,0,{kind:'fold'}));
 assert.deepEqual(visible(q,0).cells.slice(0,2).map(x=>x.stamp),g.deck.slice(0,2));
 const z=move(q,1,{kind:'fold'});assert.equal(z.step,'lift');assert.equal(z.active,1);
 assert(z.open.length===0&&visible(z,1).cells.every(x=>x.mode==='down'));
 assert(!('stamp' in visible(z,1).last));
});
test('a match scores one plus same-row bonus, retains acting seat, removes identities once captured',()=>{
 const g=initial({seed:18}),v=move(move(g,0,lift(2)),0,lift(3));
 assert.equal(v.players[0].count,1);assert.equal(v.players[0].bonus,1);assert.equal(v.active,0);
 assert.deepEqual(v.open,[]);assert.deepEqual(visible(v,1).cells[2],{mode:'gone',by:0});
 assert.throws(()=>move(v,0,lift(2)));assert.throws(()=>move(v,0,shift(2,3)));
 const p=move(move(v,0,lift(4)),0,lift(13));assert.equal(p.players[0].bonus,1);
 assert.equal(p.players[0].count,2);assert.equal(p.last.stamp,0);
});
test('seeded two-seat fixture ends by actual 10 pairs, fair same-row change from nonbonus to bonus',()=>{
 let g=initial({seed:18});
 for(const [seat,a] of steps)g=move(g,seat,a);
 assert.equal(g.phase,'finished');assert.equal(g.turns,12);
 assert.deepEqual(g.finish.counts,[8,2]);assert.equal(g.finish.bonus[1],2);
 assert.equal(g.players[1].collection[0].stamp,8);assert.equal(g.players[1].collection[0].bonus,1);
 assert.deepEqual(g.shifts.map(x=>x.seat),[0,1]);
 assert(g.taken.every(x=>x!==null));assert.throws(()=>move(g,0,lift(0)));
});
test('128 complete adaptive open-memory matchups keep totals, all hidden projection and allocations',()=>{
 const m={games:128,seals:0,aligned:0,attempts:0,ties:0,swaps:0};
 let rng=9985;
 const next=k=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return k?rng%k:0;};
 for(let seed=0;seed<128;seed++){
  let g=initial({seed,first:seed%2}),memory=new Map();
  while(g.phase==='playing'){
   const I=g.active,v=visible(g,I);
   assert(v.cells.every((c,i)=>c.mode!=='down'||!Object.hasOwn(c,'stamp')));
   for(const i of v.open)memory.set(i,v.cells[i].stamp);
   let a;
   if(v.step==='study')a={kind:'fold'};
   else{
    const paths=v.legal.filter(x=>x.kind==='shift');
    const available=v.legal.filter(x=>x.kind==='lift').map(x=>x.at);
    let found;
    if(v.open.length)found=available.find(i=>memory.get(i)===memory.get(v.open[0]));
    else{
     const known=available.filter(i=>memory.has(i));
     found=known.find(i=>known.some(j=>j!==i&&memory.get(i)===memory.get(j)));
    }
    if(paths.length&&next(17)===0){
     a=paths[next(paths.length)];m.swaps++;
     const x=memory.get(a.a),y=memory.get(a.b);
     memory.delete(a.a);memory.delete(a.b);
     if(x!==undefined)memory.set(a.b,x);
     if(y!==undefined)memory.set(a.a,y);
    }else{
     const unknown=available.filter(i=>!memory.has(i));
     a=lift(found??(unknown.length?unknown[next(unknown.length)]:available[next(available.length)]));
    }
   }
   g=move(g,I,a);assert(g.n<200);
   if(g.last.kind==='pair'){
    m.seals++;m.aligned+=g.last.bonus;
    assert.equal(g.last.bonus,Math.floor(g.last.a/5)===Math.floor(g.last.b/5)?1:0);
   }
  }
  m.attempts+=g.turns;if(g.finish.winner===null)m.ties++;
  assert(g.finish.counts.reduce((a,b)=>a+b,0)===10);
  assert.deepEqual(g.finish.score,g.finish.counts.map((x,i)=>x+g.finish.bonus[i]));
 }
 console.log(JSON.stringify(m));assert(m.seals===1280&&m.swaps>50&&m.aligned>100&&m.ties>0);
});
