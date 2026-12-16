import test from 'node:test';
import assert from 'node:assert/strict';
import {act,assertState,botAction,createGame,legalActions,tick} from '../public/richman/next/engine.mjs';

const seats=Array.from({length:4},(_,avatar)=>({id:'p'+avatar,name:'Bot '+avatar,avatar,ai:true}));
function fixture({mapId='angel',mode='free',campaign=true}={}){
 const g=createGame({seats,mapId,mode,seed:53,now:100,settings:{campaign,market:'local',cards:0}});
 g.spirits=[];return g;
}
const choose=(g,type)=>legalActions(g,'p0').find(a=>a.type===type);
const advance=g=>tick(g,g.motion.end);
const decisionTime=g=>g.deadline-g.settings.turnSeconds*1000+1;
const roll=g=>advance(act(g,'p0',choose(g,'roll'),decisionTime(g)));
const finishWalk=g=>advance(roll(g));

test('bot avoids consuming its sole shield before a lethal timed explosion, both fork orders',()=>{
 for(const [trap,locked,unsafe,safe] of [[1,4,1,28],[28,5,28,1]]){
  let start=fixture();
  Object.assign(start.players[0],{position:0,nextRoll:locked,cash:2600,deposit:0,shield:true,bomb:{steps:locked,owner:'p1'}});
  start.obstacles[trap]={owner:'p1',kind:'trap'};
  const g=roll(start),legal=legalActions(g,'p0'),bad=legal.find(a=>a.target===unsafe),choice=botAction(g,'p0');
  assert.ok(legal.some(a=>a.target===safe));
  const snapshot=structuredClone(g);
  assert.equal(choice.target,safe);
  assert.deepEqual(g,snapshot);
  const lose=act(g,'p0',bad,decisionTime(g)),win=act(g,'p0',choice,decisionTime(g));
  assert.equal(lose.players[0].bankrupt,true);
  assert.equal(lose.players[0].cash,0);
  assert.equal(win.players[0].bankrupt,false);
  assert.equal(win.players[0].cash,2600);
  assert.equal(win.players[0].bomb,null);
  assert.equal(win.players[0].shield,false);
  assert.ok(assertState(lose)&&assertState(win));
 }
});

const estate=(cash,{risky=true,upgrade=false,deposit=0,misfortune=false,campaign=true}={})=>{
 const g=fixture({campaign});
 Object.assign(g.players[0],{position:2,nextRoll:1,cash,deposit,spirit:misfortune?'misfortune':null});
 if(upgrade)g.properties[3]={owner:'p0',level:1,building:'house'};
 if(risky)g.properties[4]={owner:'p1',level:4,building:'mall'};
 return finishWalk(g);
};
const followup=(cash,{deposit=0,spirit=null}={})=>{
 const g=fixture();
 Object.assign(g.players[0],{position:3,nextRoll:1,cash,deposit,spirit});
 g.properties[4]={owner:'p1',level:4,building:'mall'};
 return finishWalk(g);
};

test('liquidity floor rejects a legal purchase if the next visible rent would make it insolvent',()=>{
 const g=estate(3300),before=structuredClone(g),legal=choose(g,'buy');
 assert.ok(legal);assert.deepEqual(botAction(g,'p0'),{type:'done'});assert.deepEqual(g,before);
 const purchased=act(g,'p0',legal,decisionTime(g));
 assert.equal(purchased.players[0].cash,2493);
 assert.equal(followup(purchased.players[0].cash).players[0].bankrupt,true);
 const hold=followup(g.players[0].cash);
 assert.equal(hold.players[0].cash,447);
 assert.equal(hold.players[0].bankrupt,false);
 assert.equal(botAction(estate(3300,{risky:false}),'p0').type,'buy');
 assert.equal(botAction(estate(3300,{deposit:2000}),'p0').type,'buy');
 assert.equal(botAction(estate(3300,{campaign:false}),'p0').type,'buy');
});

test('upgrades also protect cash/deposit against visible misfortune-adjusted rent',()=>{
 const options={upgrade:true,misfortune:true},g=estate(4500,options),legal=choose(g,'upgrade');
 assert.ok(legal);assert.equal(botAction(g,'p0').type,'done');
 const upgraded=act(g,'p0',legal,decisionTime(g));
 assert.equal(upgraded.players[0].cash,3835);
 assert.equal(followup(3835,{spirit:'misfortune'}).players[0].bankrupt,true);
 assert.equal(followup(4500,{spirit:'misfortune'}).players[0].cash,221);
 assert.equal(botAction(estate(4500,{...options,risky:false}),'p0').type,'upgrade');
});

test('selected estate and route choices remain legal on Angel modern/legacy and other classic maps',()=>{
 for(const options of [{},{campaign:false},{mode:'snatch'},{mode:'brawl'},{mapId:'snow'},{mapId:'harbor'}]){
  let g=fixture(options);
  for(let i=0;g.phase==='playing'&&i<160;i++){
   if(g.motion){g=advance(g);continue;}
   const legal=legalActions(g,g.actor),answer=botAction(g,g.actor);
   assert.ok(legal.some(a=>JSON.stringify(a)===JSON.stringify(answer)),JSON.stringify({options,legal,answer}));
   g=act(g,g.actor,answer,decisionTime(g));
   assert.ok(assertState(g));
  }
 }
});

test('estate reserve does not spend away the larger rent when an earlier small trap consumes the one shield',()=>{
 const start=estate(3300,{risky:false}),legal=choose(start,'buy');
 Object.assign(start.players[0],{nextRoll:3,shield:true});
 start.properties[6]={owner:'p1',level:4,building:'mall'};
 start.obstacles[4]={owner:'p1',kind:'trap'};
 assert.equal(botAction(start,'p0').type,'done');
 const replay=(cash)=>{
  const g=fixture();Object.assign(g.players[0],{position:3,nextRoll:3,cash,deposit:0,shield:true});
  g.properties[6]={owner:'p1',level:4,building:'mall'};
  g.obstacles[4]={owner:'p1',kind:'trap'};return finishWalk(g);
 };
 const bought=act(start,'p0',legal,decisionTime(start));
 assert.equal(replay(bought.players[0].cash).players[0].bankrupt,true);
 const safe=replay(start.players[0].cash);assert.equal(safe.players[0].shield,false);
 assert.equal(safe.players[0].cash,447);
});
