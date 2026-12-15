import test from 'node:test';
import assert from 'node:assert/strict';
import {createSichuan,mahjongActor,mahjongOptions,applySichuan,winningPattern,runMahjongBots} from '../engine/mahjong/sichuan.mjs';

const seats=[{id:'human',name:'我'},{id:'a',name:'电脑甲',ai:true},{id:'b',name:'电脑乙',ai:true},{id:'c',name:'电脑丙',ai:true}];
const countTiles=g=>g.wall.length+g.players.reduce((n,p)=>n+p.hand.length+p.discards.length+p.melds.reduce((sum,m)=>sum+(m.type==='kong'?4:3),0),0);

test('Sichuan hand evaluation covers seven pairs, standard hand and missing-suit restriction',()=>{
 const seven={missing:'p',melds:[],hand:['m1','m1','m2','m2','m3','m3','m4','m4','m5','m5','m6','m6','m7','m7']};
 assert.deepEqual(winningPattern(seven).patterns,['七对','清一色']);
 const standard={missing:'p',melds:[],hand:['m1','m2','m3','m4','m5','m6','m7','m8','m9','s1','s1','s1','s2','s2']};
 assert.equal(winningPattern(standard).patterns[0],'平胡');
 assert.equal(winningPattern({...standard,missing:'m'}),null);
});

test('four-player blood battle exchanges tiles, declares a missing suit and plays to finish',()=>{
 let g=createSichuan(seats);assert.equal(countTiles(g),108);let steps=0;
 while(g.phase!=='finished'&&steps++<180){g=runMahjongBots(g,'human');if(g.phase==='finished')break;assert.equal(mahjongActor(g),'human');const me=g.players[0];let action;
  if(g.phase==='exchange'){const suit=['m','s','p'].map(s=>({s,n:me.hand.filter(t=>t[0]===s).length})).sort((a,b)=>a.n-b.n).find(x=>x.n>=3).s;action={type:'exchange',tiles:me.hand.filter(t=>t[0]===suit).slice(0,3)};}
  else if(g.phase==='dingque'){const suit=['m','s','p'].map(s=>({s,n:me.hand.filter(t=>t[0]===s).length})).sort((a,b)=>a.n-b.n)[0].s;action={type:'missing',suit};}
  else{const options=mahjongOptions(g,'human');action=options.find(o=>o.type==='win')??options.find(o=>o.type==='discard')??options.find(o=>o.type==='pass');}
  assert.ok(action);g=applySichuan(g,'human',action);assert.equal(countTiles(g),108);
 }
 assert.equal(g.phase,'finished');assert.equal(countTiles(g),108);assert.equal(g.ranking.length,4);assert.equal(g.players.reduce((n,p)=>n+p.score,0),0);
});
