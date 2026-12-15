import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../public/magical-athlete/presentation-v49/rules.mjs';
import {decisionDuration,racePlayback} from '../public/magical-athlete/presentation-v49/race-timing.mjs';

const dieSeed=n=>Array.from({length:4096},(_,i)=>i+1).find(seed=>{
 let x=seed;x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%6+1===n;
});
const command=(state,id)=>G.act(state,state.pending.owner,{id,pendingId:state.pending.id});
function prepare(roles){
 let state=G.newGame(roles.map((_,i)=>String.fromCharCode(65+i)),721);
 while(state.phase==='draft'){
  const actor=G.actors(state)[0];state=G.act(state,actor,G.automatic(state,actor));
 }
 state.seatOrder=roles.map((_,i)=>i);state.nextStarter=0;
 for(const [i,role] of roles.entries())state.players[i].hand=[role];
 for(const [i,role] of roles.entries())state=G.act(state,i,{roles:[role]});
 return state;
}

test('native rolls reconcile Gunk modifiers and Stickler before committing finish placement',()=>{
 for(const {gunk,roll,to,placed} of [
  {gunk:1,roll:2,to:29,placed:false},{gunk:1,roll:3,to:30,placed:true},{gunk:1,roll:4,to:28,placed:false},
  {gunk:2,roll:3,to:29,placed:false},{gunk:2,roll:4,to:30,placed:true},{gunk:2,roll:5,to:28,placed:false},
 ]){
  const state=prepare(['banana','stickler','gunk',...(gunk===2?['copycat']:[])]);
  state.runners.forEach(r=>{r.pos={banana:28,stickler:8,gunk:29,copycat:3}[r.id];});
  if(state.pending.title.startsWith('模仿猫')){
   state.pending=null;state.queue=[{type:'askRoll',id:'banana'}];G.drain(state);
  }
  state.random=dieSeed(roll);
  const next=command(state,'roll'),runner=next.runners.find(r=>r.id==='banana');
  assert.equal(runner.pos,to);
  assert.equal(runner.place===1,placed);
  assert.equal(next.skillEvents.filter(e=>e.label==='黏液减速').length,gunk);
  assert.equal(next.skillEvents.some(e=>e.label==='阻止超越终点'),to===28);
 }
});

test('race bar order follows the current roster then rotates around last place for the next heat',()=>{
 const state=prepare(['banana','baba','coach','rocket','centaur','blimp']);
 assert.deepEqual(G.raceSeatOrder(state),[0,1,2,3,4,5]);
 state.runners.forEach(r=>{r.pos=[28,29,2,12,14,19][r.owner];});
 state.pending=null;
 state.queue=[{type:'move',id:'banana',n:2},{type:'move',id:'baba',n:1}];G.drain(state);
 assert.equal(state.phase,'raceResult');
 assert.equal(state.nextStarter,2);
 assert.deepEqual(G.raceSeatOrder(state),[0,1,2,3,4,5]);
 const select=G.act(state,2,{id:'next'});
 assert.deepEqual(G.raceSeatOrder(select),[2,3,4,5,0,1]);
});

test('Blimp stays in tailwind at the first bend and turns to headwind from the second bend marker',()=>{
 for(const at of [11,14,15,18,19,21]){
  const state=prepare(['blimp','banana','rocket']);
  state.runners[0].pos=at;state.pending=null;state.queue=[{type:'begin',id:'blimp'}];
  G.drain(state);
  const n=at<19?3:-1;
  assert.equal(state.blimpBonus,n);
  state.random=dieSeed(3);
  const next=command(state,'roll');
  assert.equal(next.events.find(e=>e.id==='blimp')?.to,at+3+n);
 }
});

test('normal rolls have no confirmation, optional skills keep 10 seconds and roll prompts keep 5',()=>{
 const coach=prepare(['coach','banana','blimp']);
 assert.equal(decisionDuration(coach),5000);
 const rolled=command(coach,'roll');
 assert(rolled.events.some(e=>e.id==='coach'&&e.kind==='move'));
 assert.equal(racePlayback(coach,rolled).beats[0].kind,'dice');
 const chem=prepare(['alchemist','baba','coach']);chem.random=dieSeed(2);
 const choice=command(chem,'roll');
 assert.equal(decisionDuration(choice),10000);
 assert.deepEqual(G.commands(choice,0).map(x=>x.id),['four','keep']);
 assert.equal(G.automatic(choice,0,{timedOut:true}).id,'four');
 assert.equal(G.automatic(prepare(['legs','banana','baba']),0,{timedOut:true}).id,'five');
});

test('36-character native audit covers the public action envelope and all four race settlements',()=>{
 const drafted=new Set(),entered=new Set(),skillEvents=new Set();
 let actions=0;
 for(let n=2;n<=6;n++)for(let trial=0;trial<5;trial++){
  let s=G.newGame(Array.from({length:n},(_,i)=>'队'+i),1327+n*10009+trial*931);
  let turns=0;
  while(s.phase!=='finished'){
   assert(++turns<1600,`match ${n}/${trial} reached the action limit`);
   const owner=G.actors(s)[0];
   assert(Number.isInteger(owner));
   const list=G.commands(s,owner);
   assert(list.length>0);
   let input=G.automatic(s,owner,{timedOut:turns%3!==0});
   if(s.phase==='race'&&turns%4===0)input={id:list[(turns+trial)%list.length].id,pendingId:s.pending.id};
   s=G.act(s,owner,input);actions++;
   for(const p of s.players){
    assert(Number.isInteger(p.score)&&p.score>=0);
    assert.equal(new Set(p.used).size,p.used.length);
    for(const id of p.hand)drafted.add(id);
    for(const id of p.used)entered.add(id);
   }
   for(const runner of s.runners)assert(Number.isInteger(runner.pos)&&runner.pos>=0&&runner.pos<=30);
   for(const event of s.events)for(const p of [event.from,event.to])assert(Number.isInteger(p)&&p>=0&&p<=30);
   for(const event of s.skillEvents??[])if(event.ability)skillEvents.add(event.ability);
  }
  assert.deepEqual(s.history.map(heat=>heat.race),[0,1,2,3]);
  const points=Math.max(...s.players.map(p=>p.score));
  assert.deepEqual(s.champions,s.players.filter(p=>p.score===points).map(p=>p.id));
 }
 assert.equal(drafted.size,36);assert.equal(entered.size,36);
 assert(actions>2000);
 console.log(JSON.stringify({matches:25,actions,roles:entered.size,coveredSkillCues:skillEvents.size}));
});
