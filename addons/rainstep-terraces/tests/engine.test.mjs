import test from 'node:test';
import assert from 'node:assert/strict';
import {CELL_COUNT,HALF_LIMIT,flower,neighbors,initial,move,legal,visible} from '../public/rainstep-terraces/engine.mjs';
import {pilot} from './pilot.mjs';
const a=(kind,from,to)=>kind==='walk'?{kind,from,to}:{kind,at:from};
test('5×5 adjacency, both symmetric layouts and flower distribution',()=>{
 assert.equal(CELL_COUNT,25);
 assert.deepEqual(neighbors(0),[1,5,6]);assert.equal(neighbors(12).length,8);
 assert.deepEqual(neighbors(-1),[]);
 const reference=i=>Array.from({length:25},(_,z)=>z).filter(z=>i!==z&&Math.abs(i%5-z%5)<=1&&Math.abs(Math.floor(i/5)-Math.floor(z/5))<=1);
 for(let i=0;i<25;i++)assert.deepEqual(neighbors(i),reference(i));
 for(let seed=0;seed<2;seed++){
  const s=initial({seed});
  for(let j=0;j<25;j++)assert.equal(s.ground[j].h,s.ground[24-j].h);
  assert.deepEqual(s.crews[0].map(x=>24-x),s.crews[1]);
  assert.deepEqual([...new Set(Array.from({length:25},(_,i)=>flower(i)))].sort(),[0,1,2]);
  assert(!legal(s,1).length);
 }
});
test('8-neighbor walk rises at most one; drops any distance; no occupancy or cut-off',()=>{
 let g=initial({seed:0});
 assert(legal(g,0).some(x=>x.from===5&&x.to===6));
 assert(!legal(g,0).some(x=>x.from===5&&x.to===11));
 assert.throws(()=>move(g,0,a('walk',5,5)));assert.throws(()=>move(g,1,legal(g,0)[0]));
 g.ground[5].h=3;assert(legal(g,0).some(x=>x.from===5&&x.to===10));
 g.ground[10].gate=true;assert(!legal(g,0).some(x=>x.from===5&&x.to===10));
 g.crews[1][0]=6;assert(!legal(g,0).some(x=>x.from===5&&x.to===6));
 g.ground[5].h=0;
 g=move(g,0,a('walk',5,1));
 assert.equal(g.step,'cultivate');assert.equal(g.active,0);assert.equal(g.moved,1);
 assert(legal(g,0).some(x=>x.kind==='raise'&&x.at===5));assert.throws(()=>move(g,0,a('raise',1)));
 assert(!legal(g,1).length);
 const s=move(g,0,a('raise',5));assert.equal(s.ground[5].h,1);assert.equal(s.turns,1);assert.equal(s.active,1);
});
test('both seats get exactly one cap, only adjacent empty height 2+; tests are not mutate-on-preview',()=>{
 let g=initial({seed:0});g.ground[5].h=2;g.crews[0][0]=6;
 const v=move(g,0,a('walk',6,11));
 assert.throws(()=>move(v,0,a('gate',12)));assert.throws(()=>move(v,0,a('gate',11)));assert.throws(()=>move(v,0,a('gate',24)));
 const before=JSON.stringify(v);const s=move(v,0,a('gate',5));assert.equal(JSON.stringify(v),before);
 assert.equal(s.ground[5].h,2);assert.equal(s.ground[5].gate,true);assert.equal(s.players[0].gated,true);assert.equal(s.players[1].gated,false);
 s.active=0;s.step='cultivate';s.moved=11;assert(!legal(s,0).some(x=>x.kind==='gate'||x.at===5));
});
test('third distinct flower closes before cultivating; repeats never score; both rain tie breaks and trapped win',()=>{
 let g=initial({seed:0});g.crews[0][0]=11;g.ground[12].h=3;
 const k=flower(12);g.players[0].blooms=[0,1,2].filter(x=>x!==k);
 let v=move(g,0,a('walk',11,12));assert.equal(v.finish.reason,'bouquet');assert.equal(v.finish.winner,0);
 assert.equal(v.turns,1);assert.equal(v.n,1);assert.equal(v.finish.scores[0],3);assert.equal(v.notes.at(-1).bloom,k);assert(!legal(v,0).length);
 g.players[0].blooms=[k];v=move(g,0,a('walk',11,12));assert.equal(v.finish,null);assert.equal(v.players[0].blooms.length,1);
 let r=initial({seed:0});r.turns=29;r=move(r,0,a('walk',5,1));v=move(r,0,a('raise',0));assert.deepEqual(v.finish,{reason:'rain',winner:null,scores:[0,0],elevations:[0,0]});
 r.ground[1].h=1;v=move(r,0,a('raise',0));assert.equal(v.finish.winner,0);
 r.players[1].blooms=[0];v=move(r,0,a('raise',0));assert.equal(v.finish.winner,1);
 g=initial({seed:0});g=move(g,0,a('walk',5,1));
 for(const p of g.crews[1])for(const j of neighbors(p))if(!g.crews.flat().includes(j))g.ground[j].gate=true;
 v=move(g,0,a('raise',0));assert.equal(v.finish.reason,'no-path');assert.equal(v.finish.winner,0);
});
test('96 seeded parity games obey two-stage state, patch and occupancy invariants and close safely',()=>{
 const logs={actions:0,results:{},winners:[0,0],ties:0};
 for(let s=0;s<96;s++){
  let g=initial({seed:s>>1,first:s%2});
  while(g.phase==='playing'){
   const i=g.active,v=visible(g,i), act=pilot(v,s), prev=g;assert(act,JSON.stringify(g));
   assert(!visible(g,1-i).legal.length);
   g=move(g,i,act);logs.actions++;
   assert.equal(g.n,prev.n+1);
   assert.equal(new Set(g.crews.flat()).size,4);
   assert(g.ground.every(c=>Number.isInteger(c.h)&&c.h>=0&&c.h<=3));
   assert(g.crews.flat().every(x=>!g.ground[x].gate));
   assert(g.players.every(p=>new Set(p.blooms).size===p.blooms.length));
   assert(g.n<=HALF_LIMIT*2);
   if(act.kind==='walk')assert.deepEqual(g.ground,prev.ground);
   else assert.equal(g.ground.filter((x,j)=>x.h!==prev.ground[j].h||x.gate!==prev.ground[j].gate).length,1);
  }
  const {reason,winner}=g.finish;
  logs.results[reason]=(logs.results[reason]??0)+1;
  if(winner===null)logs.ties++;else logs.winners[winner]++;
 }
 assert.equal(Object.values(logs.results).reduce((a,b)=>a+b,0),96);
 assert(logs.results.bouquet>0&&logs.results.rain>0);console.log(JSON.stringify(logs));
});
