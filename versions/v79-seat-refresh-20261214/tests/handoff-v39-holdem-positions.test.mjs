import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldem,startHand,applyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {holdemPositions} from '../engine/holdem/positions.mjs';
const seats=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'玩家'+i}));
const codes=g=>g.players.map(p=>holdemPositions(g)[p.id]?.code);

test('every 2–8 player table has the correct unique positions clockwise from its button',()=>{
 const expected={2:['BTN/SB','BB'],3:['BTN','SB','BB'],4:['BTN','SB','BB','UTG'],5:['BTN','SB','BB','UTG','CO'],6:['BTN','SB','BB','UTG','HJ','CO'],7:['BTN','SB','BB','UTG','MP','HJ','CO'],8:['BTN','SB','BB','UTG','UTG+1','MP','HJ','CO']};
 for(let n=2;n<=8;n++)for(let button=0;button<n;button++){
  const g=createHoldem(seats(n));g.button=button;
  const labels=holdemPositions(g);
  assert.deepEqual(Array.from({length:n},(_,i)=>labels['p'+((button+i)%n)].code),expected[n]);
  assert.deepEqual(holdemPositions(holdemView(g,'p0')),labels,'hiding hole cards cannot change positions');
 }
});

test('folds and all-ins keep the hand positions, then they rotate with the next button',()=>{
 let g=createHoldem(seats(6));const initial=holdemPositions(g);
 assert.equal(initial[g.players[g.turn].id].code,'UTG');
 g=applyHoldem(g,g.players[g.turn].id,{type:'fold'});assert.deepEqual(holdemPositions(g),initial);
 g.players[4].contribution+=g.players[4].stack;g.players[4].stack=0;assert.deepEqual(holdemPositions(g),initial);
 for(let moves=0;g.phase!=='between'&&moves<100;moves++)g=applyHoldem(g,g.players[g.turn].id,{type:g.currentBet>g.players[g.turn].streetBet?'call':'check'});
 assert.equal(g.phase,'between');assert.deepEqual(holdemPositions(g),initial);
 const next=startHand(g),positions=holdemPositions(next);
 assert.equal(positions[next.players[next.button].id].code,'BTN');
 const sb=next.players.find(p=>p.streetBet===next.smallBlind),bb=next.players.find(p=>p.streetBet===next.bigBlind);
 assert.equal(positions[sb.id].code,'SB');assert.equal(positions[bb.id].code,'BB');
});

test('next-hand labels skip busted seats, including a two-player button-small-blind combination',()=>{
 let g=createHoldem(seats(8));g.phase='between';g.players.forEach((p,i)=>{p.stack=[2,6].includes(i)?1000:0;});
 g=startHand(g);
 assert.deepEqual(codes(g),[undefined,undefined,'BTN/SB',undefined,undefined,undefined,'BB',undefined]);
 assert.equal(g.turn,2);assert.equal(g.players[2].streetBet,g.smallBlind);assert.equal(g.players[6].streetBet,g.bigBlind);
 g=applyHoldem(g,'p2',{type:'fold'});assert.equal(holdemPositions(g).p2.code,'BTN/SB');
 g=startHand(g);assert.equal(holdemPositions(g).p6.code,'BTN/SB');assert.equal(holdemPositions(g).p2.code,'BB');
 assert.deepEqual(holdemPositions(null),{});assert.deepEqual(holdemPositions({players:[],button:-1}),{});
});
