import test from 'node:test';
import assert from 'node:assert/strict';
import {ROWS,COLS,initial,legal,slips,move,assertState,graph,shortest,visible,STOCK} from '../public/mistbanks/engine.mjs';
import {pilot} from './pilot.mjs';
const at=(y,x)=>y*COLS+x;
const gate=(y,x,o)=>({kind:'gate',y,x,o});
const turn=(y,x,o)=>({kind:'turn',y,x,o});
const step=(s,to,via='step')=>move(s,s.active,{kind:'cross',to,via});
const sansDistance=a=>{const {d,...r}=a;return r;};

test('direct face to face jump; blocked or beyond bank enables only the open side-bends',()=>{
 const pos=[at(4,3),at(3,3)],q=slips(pos,[],0);
 assert.deepEqual(q.filter(a=>a.via!=='step'),[{kind:'cross',to:at(2,3),via:'jump'}]);
 const wall=[{y:2,x:3,o:'h',seat:1}];
 assert.deepEqual(new Set(slips(pos,wall,0).filter(x=>x.via==='bend').map(x=>x.to)),new Set([at(3,2),at(3,4)]));
 assert.ok(!slips(pos,wall,0).some(x=>x.via==='jump'));
 wall.push({y:3,x:2,o:'v',seat:0});
 assert.deepEqual(slips(pos,wall,0).filter(x=>x.via==='bend').map(x=>x.to),[at(3,4)]);
 const s=initial();s.positions=[at(1,3),at(0,3)];
 const end=step(s,at(0,2),'bend');assert.equal(end.finish.winner,0);assert.equal(end.finish.reason,'arrived');
 assert.ok(!slips(pos,[{y:3,x:3,o:'h',seat:1}],0).some(x=>x.via!=='step'));
});

test('cross at hub and single-edge overlap rejected; touching endpoints legal',()=>{
 let s=move(initial(),0,gate(4,2,'h'));
 assert.throws(()=>move(s,1,gate(4,2,'v')));
 assert.throws(()=>move(s,1,gate(4,3,'h')));
 assert.throws(()=>move(s,1,gate(-1,0,'v')));
 assert.throws(()=>move(s,1,gate(0,6,'v')));
 assert.ok(graph(s.walls));
 s=move(s,1,gate(4,4,'h'));assert.equal(s.players[1].stock,STOCK-1);
 assert.ok(s.positions.every((p,i)=>shortest(s.walls,p,i===0?0:ROWS-1)));
});

test('the server rejects a gate or turn that would close either route; no coupon or stock lost',()=>{
 let s=initial();s.positions=[at(8,0),at(0,3)];
 s=move(s,0,gate(7,1,'h'));s=move(s,1,gate(6,0,'h'));
 assert.ok(!legal(s,0).some(a=>a.kind==='turn'&&a.y===7&&a.x===1&&a.o==='v'));
 assert.throws(()=>move(s,0,turn(7,1,'v')));
 assert.ok(s.players[0].hinge);assert.equal(s.players[0].stock,STOCK-1);
 let t=initial();t.positions=[at(8,0),at(0,3)];
 t=move(t,0,gate(6,0,'h'));
 assert.throws(()=>move(t,1,gate(7,1,'v')));
 assert.equal(t.players[1].stock,STOCK);
 const mirrored=initial();mirrored.positions=[at(8,3),at(0,0)];
 let k=move(mirrored,0,gate(1,0,'h'));
 assert.throws(()=>move(k,1,gate(0,1,'v'))); // blocks the acting player's own left pocket
});

test('turn one own gate once; preview distances match resultant board and successful turn does not spend stock',()=>{
 let s=move(initial(),0,gate(4,2,'h'));s=step(s,at(1,3));
 const a=visible(s,0).legal.find(x=>x.kind==='turn');
 assert.ok(a);assert.throws(()=>move(s,0,a)); // UI-only distance preview is not action JSON
 const n=move(s,0,sansDistance(a));
 assert.deepEqual(a.d,visible(n,1).shortest.map(x=>x.length-1));
 assert.equal(n.players[0].stock,s.players[0].stock);
 assert.equal(n.players[0].hinge,false);assert.equal(n.walls[0].o,'v');
 const next=step(n,at(2,3));assert.ok(legal(next,0).every(x=>x.kind!=='turn'));
});

test('the same board and full to-move state must recur three times for a draw',()=>{
 let s=initial();
 for(let j=0;j<2;j++){
  s=step(s,at(8,4));s=step(s,at(0,4));s=step(s,at(8,3));s=step(s,at(0,3));
  if(j===0)assert.equal(s.phase,'play');
 }
 assert.equal(s.finish.reason,'echo');assert.equal(s.finish.winner,null);
 assert.equal(s.n,8);
});

test('12 full unguided starting positions: every accepted gate/turn preserves both routes; matches reach bank',()=>{
 let accepted=0,gates=0,twists=0;
 for(let i=0;i<12;i++){
  let s=initial({first:i%2,seed:i+10});
  while(s.phase==='play'&&s.n<150){
   const j=s.active;
   const a=pilot(visible(s,j),j,i%4);assert.ok(a);
   s=move(s,j,sansDistance(a));assertState(s);
   if(a.kind==='gate')gates++;
   if(a.kind==='turn')twists++;
   accepted++;
  }
  assert.equal(s.finish?.reason,'arrived',JSON.stringify(s.finish));
 }
 assert.ok(twists>=6&&gates>=24);console.log('MISTBANKS RULE WITNESS',JSON.stringify({games:12,accepted,gates,twists}));
});
