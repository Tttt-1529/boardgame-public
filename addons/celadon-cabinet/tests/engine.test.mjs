import test from 'node:test';
import assert from 'node:assert/strict';
import {ROWS,COLS,ITEMS,LINES,initial,trio,placement,move,visible} from '../public/celadon-cabinet/engine.mjs';
import {pilot} from './pilot.mjs';
const g0=()=>initial({seed:18});
test('unique 3×2×2 ceramic pieces and all 14 legal horizontal, vertical and diagonal triples',()=>{
 assert.equal(Object.keys(ITEMS).length,12);
 assert.equal(ROWS*COLS,12);assert.equal(LINES.length,14);assert.equal(new Set(LINES.map(l=>l.key)).size,14);
 assert.deepEqual(trio(['p000','p001','p010']),{style:'glaze',value:2});
 assert.deepEqual(trio(['p001','p101','p201']),{style:'craft',value:3});
 assert.deepEqual(trio(['p000','p101','p200']),{style:'detail',value:1});
 assert.equal(trio(['p000','p101','p210']),null);
 assert.throws(()=>trio(['p000','p000','p010']),/不同/);
});
test('an actual gift changes actor; the receiver may swap one same-glaze reserve and itself places',()=>{
 let g=g0();const star='p000';
 assert.throws(()=>move(g,0,{kind:'place',at:0}),/未占用/);
 g=move(g,0,{kind:'gift',id:star});
 assert.equal(g.active,1);assert.equal(g.held,star);assert(g.stock.every(x=>x!==star));
 assert.throws(()=>move(g,0,{kind:'place',at:0}),/席位/);
 assert.throws(()=>move(g,1,{kind:'swap',id:'p100'}),/同釉/);
 const a=g.stock.find(x=>x==='p001'), before=g.stock.length;
 g=move(g,1,{kind:'swap',id:a});
 assert(g.players[1].swapped&&g.stock.includes(star)&&!g.stock.includes(a));
 assert.equal(g.stock.length,before);assert.equal(g.active,1);assert.equal(g.step,'place');
 assert.throws(()=>move(g,1,{kind:'swap',id:'p010'}),/一次/);
 g=move(g,1,{kind:'place',at:5});
 assert.equal(g.active,1);assert.equal(g.step,'gift');assert.equal(g.players[1].seals,1);
 assert.deepEqual(g.board[5],{id:a,seat:1});
 assert(!visible(g,0).legal.length);
});
test('a single confirmed center scores both completed overlapping lines and no duplicate marks',()=>{
 const g=g0();g.step='place';g.held='p001';
 g.board[4]={id:'p000',seat:1};g.board[6]={id:'p010',seat:0};g.board[7]={id:'p011',seat:1};
 const p=placement(g,5);
 assert.equal(p.points,4);assert.equal(p.hits.length,2);assert(p.seal);
 assert.deepEqual(g.lines,[]);assert.equal(g.players[0].score,0);
 const a=move(g,0,{kind:'place',at:5});assert.equal(a.players[0].score,4);assert(a.lines.every(l=>l.seat===0));assert.equal(a.lines.length,2);
 const b=move(a,0,{kind:'gift',id:'p100'});
 assert.throws(()=>move(b,1,{kind:'place',at:5}),/空|未占用/);
});
test('an almost full placement can end with equal score but seats split the center marks',()=>{
 const g=g0();g.stock=[];g.held='p211';g.step='place';
 const ids=Object.keys(ITEMS).filter(x=>x!==g.held);
 g.board=g.board.map((_,i)=>i===0?null:{id:ids[i-1],seat:i===5?0:1});
 g.players[0].score=2;g.players[1].score=2;g.players[0].seals=1;g.players[1].seals=1;
 const a=move(g,0,{kind:'place',at:0});
 assert.equal(a.phase,'finished');
 if(a.finish.scores[0]===a.finish.scores[1])assert.equal(a.finish.winner,null);
 assert.deepEqual(a.finish.seals,[1,1]);assert.throws(()=>move(a,1,{kind:'gift',id:'p000'}),/席位/);
});
test('96 complete standard openings place each unique tile exactly once with reconciled placement scores',()=>{
 const r={games:0,actions:0,gift:0,place:0,swap:0,glaze:0,craft:0,detail:0,center:0,ties:0,wins:[0,0]};
 for(let seed=1;seed<=96;seed++){
  let g=initial({seed,first:seed%2});
  while(g.phase==='playing'&&g.n<=26){
   const q=visible(g,g.active),a=pilot(q);assert(q.legal.some(x=>JSON.stringify(x)===JSON.stringify(a)));
   g=move(g,g.active,a);r.actions++;r[a.kind]++;
  }
  assert.equal(g.phase,'finished');assert.equal(new Set(g.board.map(q=>q.id)).size,12);
  assert.equal(g.finish.seals[0]+g.finish.seals[1],2);
  for(let j=0;j<2;j++)assert.equal(g.finish.scores[j],g.lines.filter(l=>l.seat===j).reduce((sum,l)=>sum+l.value,0));
  r.games++;r.center+=2;for(const l of g.lines)r[l.style]++;
  if(g.finish.winner===null)r.ties++;else r.wins[g.finish.winner]++;
 }
 assert.equal(r.place,1152);assert.equal(r.gift,1152);assert.equal(r.swap,192);
 assert(r.glaze&&r.craft&&r.detail&&r.wins.every(x=>x>0));
 console.log('CELADON WITNESS '+JSON.stringify(r));
});
