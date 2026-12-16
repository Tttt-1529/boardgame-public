import test from 'node:test';
import assert from 'node:assert/strict';
import {ROWS,COLS,SQUARES,DIR,MAX_ROUNDS,initial,pair,belt,forecast,move,stage,visible} from '../public/gearstamp-dispatch/engine.mjs';
import {pilot} from './pilot.mjs';
const cmd=(g,cmds)=>({kind:'program',stage:stage(g),cmds});
const H=['H','H','H'];
const simple={walls:[7],belts:{},homes:[0,29],marks:[[7,14],[21,15]]};
const step=(x,d)=>{
 const v={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0],H:[0,0]}[d],a=x%COLS+v[0],b=Math.floor(x/COLS)+v[1];
 return a<0||a>=COLS||b<0||b>=ROWS||simple.walls.includes(b*COLS+a)?x:b*COLS+a;
};
test('same empty tile, occupied parked tile, swap, follow, outer edge and walls',()=>{
 assert.deepEqual(pair(simple,[0,2],['E','W']),{cells:[0,2],blocks:['same','same']});
 assert.deepEqual(pair(simple,[0,1],['E','H']),{cells:[0,1],blocks:['occupied',null]});
 assert.deepEqual(pair(simple,[0,1],['E','W']),{cells:[0,1],blocks:['swap','swap']});
 assert.deepEqual(pair(simple,[0,1],['E','E']),{cells:[1,2],blocks:[null,null]});
 assert.deepEqual(pair(simple,[5,6],['E','E']),{cells:[5,6],blocks:['wall','wall']});
 assert.deepEqual(pair(simple,[1,0],['S','H']),{cells:[1,0],blocks:['wall',null]});
 const cs=Object.keys(DIR);
 let cases=0;
 for(let a=0;a<SQUARES;a++)for(let b=0;b<SQUARES;b++)if(a!==b&&!simple.walls.includes(a)&&!simple.walls.includes(b))for(const x of cs)for(const y of cs){
  const may=[step(a,x),step(b,y)],hit=may[0]===may[1]||may[0]===b&&may[1]===a;
  assert.deepEqual(pair(simple,[a,b],[x,y]).cells,hit?[a,b]:may);cases++;
 }
 assert.equal(cases,20300);
});
test('physical odd-round reversal and reflected layout, path ignores other cart but respects walls',()=>{
 const a=initial({seed:0}),b=initial({seed:1});
 assert(a.map.homes.every((x,j)=>x+b.map.homes[j]===2*Math.floor(x/COLS)*COLS+COLS-1));
 assert.equal(belt(a.map,1,0),'E');assert.equal(belt(a.map,1,1),'W');assert.equal(belt(a.map,0,1),'H');
 assert.deepEqual(forecast(a.map,6,0,['N','E','S']).map(p=>[p.mid,p.to]),[[0,0],[1,2],[8,8]]);
 assert.deepEqual(forecast(a.map,2,1,['W']).map(p=>p.to),[0]);
 assert.deepEqual(forecast(a.map,3,1,['H']).map(p=>p.to),[3]);
});
test('sealed programs hide commands from other seat, immutable, validate count and exact round',()=>{
 const g=initial({seed:18});const a=cmd(g,['N','E','S']);const base=visible(g,1);
 for(const v of [[],['N','E'],['N','E','Q'],['N',null,'S'],['n','E','S'],['constructor','N','E']])assert.throws(()=>move(g,0,cmd(g,v)));
 assert.throws(()=>move(g,0,{kind:'program',stage:'G1',cmds:H}));
 const s=move(g,0,a),opp=visible(s,1);
 assert.equal(opp.ownPending,null);assert.equal(opp.last,null);assert.deepEqual(opp.ready,[true,false]);
 assert.deepEqual(opp.positions,base.positions);assert.deepEqual(visible(s,0).ownPending,a.cmds);
 assert(!('pending' in opp));assert(!JSON.stringify(opp).includes('commands'));
 assert.equal(move(s,0,a),s);assert.throws(()=>move(s,0,cmd(g,H)));
 const v=move(s,1,cmd(g,['S','W','N']));
 assert.equal(v.history.length,1);assert.equal(v.last.beats.length,3);assert.equal(stage(v),'G1');
 assert.deepEqual(v.stamps.map(x=>x.length),[1,1]);assert.throws(()=>move(v,0,a));
});
test('four rounds, two checkpoints, swap, winner before third beat, exact alternate tie',()=>{
 for(const seed of [0,1])for(const tie of [true,false]){
  let g=initial({seed});
  for(let j=0;j<4;j++){
   let s=move(g,0,pilot(g,0,tie));g=move(s,1,pilot(g,1,tie));
   if(j===1)assert.deepEqual(g.last.beats[1].blocked,['swap','swap']);
  }
  assert.equal(g.round,4);assert.equal(g.finish.reason,'returned');assert.equal(g.finish.winner,tie?null:0);
  assert.deepEqual(g.finish.counts,[2,2]);assert.equal(g.last.beats.length,2);
  assert.equal(g.positions[0],g.map.homes[0]);assert.equal(g.positions[1]===g.map.homes[1],tie);
 }
});
test('12-round final scores stamps before static distance, stationary neat tie',()=>{
 let g=initial({seed:0});
 while(!g.finish){const q=cmd(g,H);g=move(move(g,0,q),1,q);}
 assert.deepEqual(g.finish,{reason:'timeout',winner:null,counts:[0,0],distances:[4,4],rounds:MAX_ROUNDS});
 g=initial({seed:0});g.round=11;g.stamps[1].push(g.map.marks[1][0]);let q=cmd(g,H);g=move(move(g,0,q),1,q);
 assert.equal(g.finish.winner,1);
 g=initial({seed:0});g.round=11;g.positions[0]=2;q=cmd(g,H);g=move(move(g,0,q),1,q);
 assert.equal(g.finish.winner,0);assert.equal(g.finish.distances[0],1);
});
test('128 open or reflected seeded complete games never overlap or skip grant, compare all substeps',()=>{
 let seed=314299,n={rounds:0,moves:0,stamps:0,belts:0,blocked:0,wins:0};
 function next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;}
 const cmds=Object.keys(DIR);
 for(let k=0;k<128;k++){
  let g=initial({seed:k>>1,first:k%2});
  while(!g.finish){
   const q=[0,1].map(()=>cmd(g,Array.from({length:3},()=>cmds[next()%cmds.length])));
   const s=move(g,k%2,q[k%2]);g=move(s,1-k%2,q[1-k%2]);n.rounds++;
   for(const f of g.last.beats){
    n.moves++;n.stamps+=f.stamp.filter(x=>x!==null).length;n.belts+=f.mid.filter((x,i)=>x!==f.ends[i]).length;n.blocked+=f.blocked.filter(Boolean).length+f.beltBlocked.filter(Boolean).length;
    assert.notEqual(f.mid[0],f.mid[1]);assert.notEqual(f.ends[0],f.ends[1]);
    assert(f.mid.concat(f.ends).every(p=>p>=0&&p<SQUARES&&!g.map.walls.includes(p)));
    assert.deepEqual(f.beltDirs,f.mid.map(x=>belt(g.map,x,g.last.round)));
    assert(f.stamp.every((x,i)=>x===null||x===f.ends[i]&&g.map.marks[i].includes(x)));
   }
   assert(g.stamps.every(x=>x.length<=2&&new Set(x).size===x.length));
  }
  assert(g.round<=MAX_ROUNDS);if(g.finish.winner!==null)n.wins++;
 }
 assert(n.rounds>1400&&n.moves>4000&&n.stamps>30&&n.belts>100&&n.blocked>1000);console.log(JSON.stringify(n));
});
