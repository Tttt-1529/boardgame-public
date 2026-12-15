import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldem,startHand,applyHoldem,holdemView,scoreFive,bestFive,bestSeven} from '../engine/holdem/game.mjs';
const seats=n=>Array.from({length:n},(_,i)=>({id:String(i),name:'玩家'+i}));
test('holdem hand ranks including wheel and seven-card selection',()=>{
 assert.deepEqual(scoreFive(['A♠','2♦','3♣','4♥','5♠']),[4,5]);
 assert.ok(scoreFive(['A♠','K♠','Q♠','J♠','T♠'])[0]>scoreFive(['9♠','9♥','9♣','9♦','2♠'])[0]);
 assert.deepEqual(bestSeven(['A♠','K♠','Q♠','J♠','T♠','2♦','3♦']),[8,14]);
});
test('settlement can reveal the exact best five cards for each winning category',()=>{
 const royal=['A♠','K♠','Q♠','J♠','T♠','2♦','3♦'];
 assert.deepEqual(bestFive(royal),{cards:royal.slice(0,5),score:[8,14]});
 const twoPair=['A♠','A♥','K♣','K♦','Q♠','2♣','3♥'];
 assert.deepEqual(bestFive(twoPair).cards,['A♠','A♥','K♣','K♦','Q♠']);
 assert.equal(bestFive(twoPair).score[0],2);
 const wheel=['A♠','2♦','3♣','4♥','5♠','K♦','Q♣'];
 assert.deepEqual(bestFive(wheel).cards,wheel.slice(0,5));
 assert.deepEqual(bestFive(wheel).score,[4,5]);
 assert.deepEqual(bestFive(twoPair).score,bestSeven(twoPair));
});
test('holdem hides opponents cards, rotates blinds, and preserves play chips',()=>{
 let game=createHoldem(seats(2));assert.equal(game.players.reduce((n,p)=>n+p.stack+p.contribution,0),2000);
 assert.equal(holdemView(game,'0').players[1].hole.length,0);
 assert.equal(holdemView(game,'0').deck,undefined);
 let moves=0;while(game.phase!=='between'&&moves++<20){const p=game.players[game.turn],due=game.currentBet-p.streetBet;game=applyHoldem(game,p.id,{type:due?'call':'check'});}
 assert.equal(game.phase,'between');assert.equal(game.board.length,5);assert.equal(game.players.reduce((n,p)=>n+p.stack,0),2000);const button=game.button;game=startHand(game);assert.notEqual(game.button,button);
});
test('holdem side pots distribute only to eligible players',()=>{
 let g=createHoldem(seats(3));g.phase='river';g.button=2;g.board=['A♠','K♠','Q♠','J♠','2♦'];g.turn=0;g.currentBet=0;g.acted=[];
 g.players[0]={...g.players[0],hole:['T♠','3♣'],stack:900,contribution:100,streetBet:0,folded:false};
 g.players[1]={...g.players[1],hole:['A♦','A♥'],stack:800,contribution:200,streetBet:0,folded:false};
 g.players[2]={...g.players[2],hole:['2♣','3♦'],stack:800,contribution:200,streetBet:0,folded:false};
 for(const id of ['0','1','2'])g=applyHoldem(g,id,{type:'check'});
 assert.equal(g.phase,'between');assert.deepEqual(g.players.map(p=>p.stack),[1200,1000,800]);assert.equal(g.players.reduce((n,p)=>n+p.stack,0),3000);
});
