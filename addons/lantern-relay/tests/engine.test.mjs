import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,choices,move,visible,MESSAGE_MAX,FOG_MAX,TARGET} from '../public/lantern-relay/engine.mjs';
import {pilot} from './pilot.mjs';
const valid=(g,i=g.active)=>choices(visible(g,i),i);
const make=(seed=57)=>initial({seed});
const clue=(g,axis,value)=>move(g,g.active,{kind:'hint',axis,value});
const signal=(g)=>move(g,g.active,{kind:'signal',id:g.hands[g.active][0].id});
test('each seat gets an allow-listed projection; only the partner cards have faces, no seed or deck sequence',()=>{
 const g=make();
 for(const i of [0,1]){
  const x=visible(g,i),y=x.hands[i],z=x.hands[1-i];
  assert.equal(x.deckCount,20);
  assert(!('deck'in x)&&!('seed'in x)&&!('next'in x));
  assert(y.every(c=>Object.keys(c).sort().join(',')==='id,motifs,steps'));
  assert(z.every(c=>Object.keys(c).sort().join(',')==='id,motifs,n,s,steps'));
  assert(y.every(c=>c.motifs.length===4&&c.steps.length===4));
  assert.deepEqual(z.map(c=>[c.s,c.n]),g.hands[1-i].map(c=>[c.s,c.n]));
 }
 assert.throws(()=>visible(g,null),/座位/);
});
test('truthful clue marks every positive and negative, foreign-id action and redundant clue are rejected',()=>{
 let g=make(), first=0;
 const h=g.hands[1],value=h[0].s, picks=h.flatMap((c,i)=>c.s===value?[i+1]:[]);
 const before=structuredClone(g);
 assert.throws(()=>move(g,0,{kind:'signal',id:h[0].id}),/自己/);
 assert.throws(()=>move(g,1,{kind:'signal',id:h[0].id}),/此时/);
 g=clue(g,'s',value);
 assert.equal(g.messages,2);
 assert.deepEqual(g.trail.at(-1).positions,picks);
 assert.deepEqual(before.hands[0],g.hands[0]);
 const q=visible(g,1).hands[1];q.forEach((x,j)=>assert.deepEqual(x.motifs,picks.includes(j+1)?[value]:[0,1,2,3].filter(i=>i!==value)));
 g=move(g,1,{kind:'beacon',s:2});
 assert.equal(g.active,first);assert.throws(()=>clue(g,'s',value),/已经/);
 const absent=[0,1,2,3].find(v=>!h.some(x=>x.s===v));
 if(absent!==undefined)assert.throws(()=>clue(g,'s',absent),/没有/);
 assert(!valid(g).some(a=>a.kind==='hint'&&a.axis==='s'&&a.value===value));
 assert.notDeepEqual(g,before);
});
test('one team beacon triggers only on a valid chosen lane, bounds rewards, and team cap blocks salvage',()=>{
 let g=make();g.hands[0][0].s=1;g.hands[0][0].n=1;g.hands[1][0].s=0;g.hands[1][0].n=1;
 g=move(g,0,{kind:'beacon',s:1});
 assert.equal(g.beacon,1);assert.equal(g.messages,3);
 assert.throws(()=>move(g,1,{kind:'beacon',s:3}),/信标/);
 g=signal(g);assert.equal(g.towers[0],1);assert.equal(g.beacon,1);assert.equal(g.messages,3);
 g=signal(g);assert.equal(g.towers[1],1);assert.equal(g.beacon,null);
 assert.equal(g.messages,MESSAGE_MAX);assert.equal(g.trail.at(-1).returned,2);
 assert.throws(()=>move(g,1,{kind:'salvage',id:g.hands[1][0].id}),/已满/);
});
test('mist removes a misplay, reserved beacon persists, and exactly third fog loses even above target',()=>{
 let g=make();g.towers=[4,4,4,1];g.beaconUsed=true;g.beacon=3;
 for(let j=0;j<FOG_MAX;j++){const c=g.hands[g.active][0];c.s=3;c.n=4;g=signal(g);}
 assert.equal(g.fog,3);assert.equal(g.beacon,3);assert.equal(g.discard.length,3);
 assert.deepEqual(g.result,{reason:'fog',won:false,lit:13,goal:TARGET,limit:16});
 assert.throws(()=>signal(g),/不能/);
});
test('after last draw two future turns exactly, terminal score and full-light priority',()=>{
 let g=make();g.deck=[{s:1,n:1}];g.hands[0][0].s=0;g.hands[0][0].n=4;g.towers=[3,4,3,3];
 g=signal(g);assert.equal(g.finalTurns,2);assert.equal(g.deck.length,0);
 g=move(g,1,{kind:'beacon',s:2});assert.equal(g.finalTurns,1);assert.equal(g.phase,'playing');
 g=move(g,0,{kind:'salvage',id:g.hands[0][0].id});
 assert.deepEqual(g.result,{reason:'deck',won:true,lit:14,goal:TARGET,limit:16});
 g=make();g.towers=[4,4,4,3];g.finalTurns=1;g.deck=[];
 g.hands[0][0].s=3;g.hands[0][0].n=4;g=signal(g);
 assert.equal(g.result.reason,'complete');assert.equal(g.result.lit,16);
});
test('64 ordinary seeded starts complete, including success, failure and full lights',()=>{
 const summary={games:0,hints:0,signal:0,salvage:0,beacon:0,win:0,loss:0,full:0,deck:0,turns:0,examples:[]};
 for(let seed=1;seed<=64;seed++){
  let g=make(seed);while(g.phase==='playing'&&g.turn<100){
   const a=seed<=48?pilot(g):valid(g).find(x=>x.kind==='signal');assert(valid(g).some(x=>JSON.stringify(x)===JSON.stringify(a)));
   summary[a.kind==='hint'?'hints':a.kind]++;g=move(g,g.active,a);
  }
  assert(g.result&&g.turn<100);summary.games++;summary.turns+=g.turn;
  summary[g.result.won?'win':'loss']++;if(g.result.reason==='complete')summary.full++;if(g.result.reason==='deck')summary.deck++;
  if([1,7,57].includes(seed))summary.examples.push({seed,...g.result,turn:g.turn});
 }
 for(const custom of ['hints','signal','salvage','beacon','win','loss','full','deck'])assert(summary[custom]>0,custom);
 console.log('LANTERN RELAY RULE WITNESS '+JSON.stringify(summary));
});
