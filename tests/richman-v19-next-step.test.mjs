import test from 'node:test';
import assert from 'node:assert/strict';
import {angelNextStep} from '../public/richman/next/angel-next-step.mjs';
import {createGame,act,tick,viewFor} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
const seats=[{id:'a',avatar:0,name:'岚舟'},{id:'b',avatar:1,name:'绒团'}];
function throughFork(cash=10000,owner=null,level=0){
 let g=createGame({seats,mapId:'angel',mode:'free',seed:42,now:0,settings:{turnSeconds:120}});
 g.players[0].nextRoll=4;g.players[0].cash=cash;g.spirits=[];
 Object.assign(g.properties[31],{owner,level,building:'house'});
 g=act(g,'a',{type:'roll'},100);
 const motion=g;
 g=tick(g,g.motion.end+1);
 const fork=g;
 g=act(g,'a',{type:'direction',target:28},g.deadline-10000);
 const walking=g;
 g=tick(g,g.motion.end+1);
 return {motion,fork,walking,landed:g};
}
test('an actual fork reports the remaining steps and authoritative next tile; never gives advice while walking or in the other maps',()=>{
 const {motion,fork,walking,landed}=throughFork(),m=boardFor(fork),before=JSON.stringify(fork);
 for(const g of [motion,walking])assert.equal(angelNextStep(viewFor(g,'a'),m,'a'),null);
 assert.equal(angelNextStep({...fork,mapId:'sleepless'},m,'a'),null);
 const d=angelNextStep(viewFor(fork,'a'),m,'a');
 assert.equal(d.kind,'route');assert.equal(d.tile,0);assert.equal(d.remaining,4);
 assert.ok(d.routes.some(x=>x.target===28&&x.segment==='云栈捷径'&&x.name==='巡海栈道 1号'));
 assert.ok(d.hint.includes('不是本回合最终落点'));assert.equal(JSON.stringify(fork),before);
 assert.equal(angelNextStep(viewFor(fork,'b'),m,'b').mine,false);
 const here=angelNextStep(viewFor(landed,'a'),m,'a');assert.equal(here.tile,31);assert.equal(here.offer,'buy');
 assert.equal(angelNextStep(viewFor(landed,'b'),m,'b').offer,'wait');
});
test('no guesses into unavailable actions; owned, cash-short, fully built, spectator and legacy null',()=>{
 for(const [cash,owner,level,want] of [[9,null,0,'funds'],[10000,'a',2,'raise'],[8,'a',2,'cost'],[10000,'a',4,'full']]){
  const {landed}=throughFork(cash,owner,level);
  const actual=viewFor(landed,'a'),map=boardFor(landed),brief=angelNextStep(actual,map,'a');
  assert.equal(brief.offer,want);if(owner){assert.equal(brief.owner,'岚舟');assert.equal(brief.color,'#56C9FF');}
  assert.equal(angelNextStep({...actual,legalActions:[]},map,'a').offer,'wait');
 }
 assert.equal(angelNextStep({mapId:'angel',phase:'playing',players:[],pending:{kind:'estate'}},{tiles:[]},'a'),null);
});
