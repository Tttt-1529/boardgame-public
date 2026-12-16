import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,legal,move,visible,assertState,GOALS,CARDS,SUPPLY,TYPES} from '../public/tideglass/engine.mjs';
import {pilot} from './tideglass-pilot.mjs';
test('fresh replayable deck/board, 55 original plans, token conservation and optional-step ordering',()=>{
 let q=initial({seed:17});assert.deepEqual(q,initial({seed:17}));assertState(q);
 assert.equal(q.grid.filter(Boolean).length,26);assert.equal(Object.keys(CARDS).length,55);assert.equal(new Set(Object.values(CARDS).map(c=>c.name)).size,55);
 assert.throws(()=>move(q,1,{kind:'take',cells:[1]}));
 assert.throws(()=>move(q,0,{kind:'take',cells:[6,8]}));
 const pick=legal(q,0).find(x=>x.kind==='take'&&x.cells.length===3);
 assert.ok(pick);q=move(q,0,pick);assert.equal(q.active,1);
 const f=legal(q,1).find(x=>x.kind==='refill');
 assert.equal(f,undefined); // bag starts empty; tokens on player trays cannot refill
 const a=legal(q,1).find(x=>x.kind==='favor');assert.ok(a);
 q=move(q,1,a);assert.equal(q.active,1);assert.equal(q.players[1].favor,0);
 assertState(q);
});
test('reservation requires a board gold, blind identities hidden even in log, exact actions only',()=>{
 let q=initial({seed:4});
 const pick=legal(q,0).find(x=>x.kind==='reserveHidden');assert.ok(pick);q=move(q,0,pick);
 const reserved=q.players[0].reserved[0].id;
 assert.equal(visible(q,0).players[0].reserved[0].id,reserved);
 assert.deepEqual(visible(q,1).players[0].reserved,[{hidden:true,band:pick.band}]);
 assert.ok(!JSON.stringify(visible(q,1)).includes('\x22'+reserved+'\x22'));
 assert.equal(q.players[0].tokens.gold,1);
 assert.throws(()=>move(q,1,{kind:'take',cells:[6],revision:1}));
});
test('visible-market reservations no longer disclose the removed identity in other seats or log',()=>{
 let q=initial({seed:2});
 const pick=legal(q,0).find(x=>x.kind==='reserve');assert.ok(pick);q=move(q,0,pick);
 assert.equal(visible(q,0).players[0].reserved[0].id,pick.id);
 assert.deepEqual(visible(q,1).players[0].reserved,[{hidden:true,band:CARDS[pick.id].band}]);
 assert.equal(visible(q,1).log.at(-1).id,undefined);
});
test('real base openings: three finish paths are reachable, turns fill and snapshots roundtrip',()=>{
 const paths=new Set(),stats={};let counts=0;
 for(let run=0;run<72&&paths.size<3;run++){
  const seed=run+10;let q=initial({seed,first:run%2});
  const target=['signature','seal','renown'][run%3];
  for(let tick=0;tick<420&&q.phase!=='finished';tick++){
   const a=pilot(visible(q,q.active),q.active,target);assert.ok(a);
   q=move(tick%17===0?JSON.parse(JSON.stringify(q)):q,q.active,a);counts++;
  }
  assert.equal(q.phase,'finished','seed '+seed);
  assert.notEqual(q.finish.winner,null,'seed '+seed);
  for(const p of q.finish.paths){paths.add(p);stats[p]??={seed,turn:q.turn,bias:target};}
  assertState(q);
 }
 assert.deepEqual([...paths].sort(),Object.keys(GOALS).sort(),JSON.stringify(stats));
 console.log('WIN-PATHS',JSON.stringify({counts,stats}));
});
