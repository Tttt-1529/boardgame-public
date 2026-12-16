import assert from 'node:assert/strict';
import * as W from '../social/engine.mjs';
const seats=Array.from({length:12},(_,i)=>({id:'p'+i,name:'玩家'+i}));
function finishDeal(g){
 assert.equal(g.phase,'deal-roles');
 const {flipAt,until}=g.roleDeal;
 assert.equal(W.view(g,g.players[0].id,flipAt-1).myRole,undefined);
 const first=W.view(g,g.players[0].id,flipAt);
 assert.equal(first.myRole,g.players[0].role);
 assert(first.players.every(p=>p.role===undefined));
 assert.throws(()=>W.advance(g,g.players[0].id,{type:'ack'},g.players[0].id,until-1),/等待身份牌发完/);
 assert.equal(W.tick(g,until-1),false);
 assert.equal(W.tick(g,until),true);
 return until;
}
let now=Date.now();
const g=W.create('werewolf',seats,'standard12',now,{count:12,sheriff:true});
now=finishDeal(g);
const wolf=g.players.filter(p=>['wolf','wolfking','whitewolf'].includes(p.role));
const vill=g.players.filter(p=>p.role==='villager');
assert(wolf.length>=3&&vill.length>=2);
assert.equal(g.nightSchedule.at(-1).until-now,100000);
assert.deepEqual(g.nightSchedule.map(slot=>[slot.phase,slot.closes-slot.opens]),[
 ['night-seer',15000],['night-wolves',30000],['night-witch',40000],['night-hunter',5000],['night-dawn',0]
]);
const seer=g.players.find(p=>p.role==='seer');
const seerSlot=g.nightSchedule[0];
W.advance(g,seer.id,{type:'target',target:vill[0].id},seats[0].id,seerSlot.opens+1);
assert.equal(W.tick(g,seerSlot.closes-1),false);
assert.equal(g.phase,'night-seer');
assert.equal(W.view(g,vill[0].id,now).nightCue.step,'dark');
while(g.phase!=='night-wolves'){now=g.deadline;assert(W.tick(g,now));}
assert.equal(W.view(g,vill[0].id,now).nightCue.role,'狼人');
now=g.nightSchedule[g.nightStep].opens+1;
const vote=(w,t)=>W.advance(g,w.id,{type:'select-target',target:t.id},seats[0].id,now);
const fork=structuredClone(g);
vote(wolf[0],vill[0]); vote(wolf[1],vill[0]); vote(wolf[2],vill[1]);
assert.equal(W.view(g,wolf[2].id,now).wolfChoices[wolf[0].id],vill[0].id);
assert.equal(W.view(g,vill[0].id,now).wolfChoices,undefined);
assert.equal(W.view(g,vill[0].id,now).wolfChat,false);
const realClock=Date.now;
try{
 Date.now=()=>now;
 assert.equal(W.voiceChannel(g,wolf[0].id),'wolves:1');
 assert.equal(W.voiceChannel(g,wolf[2].id),'wolves:1');
 assert.equal(W.voiceChannel(g,vill[0].id),'silent');
 Date.now=()=>g.nightSchedule[g.nightStep].closes;
 assert.equal(W.voiceChannel(g,wolf[0].id),'silent');
}finally{Date.now=realClock;}
vote(wolf[2],vill[1]);assert.equal(W.view(g,wolf[2].id,now).wolfChoices[wolf[2].id],null);
vote(wolf[2],vill[1]);
W.tick(g,g.deadline);assert.equal(g.night.victim,null);
W.advance(fork,wolf[0].id,{type:'select-target',target:vill[0].id},seats[0].id,now);
W.tick(fork,fork.deadline);assert.equal(fork.night.victim,vill[0].id);
assert.equal(g.phase,'night-witch');
assert.equal(g.witchWindow.at,g.nightSchedule[g.nightStep].opens);
const witch=g.players.find(p=>p.role==='witch');
const hunter=g.players.find(p=>p.role==='hunter');
const witchOpen=g.witchWindow.at;
assert.equal(W.view(g,witch.id,witchOpen+14999).witchWindow.stage,'heal');
assert.equal(W.view(g,witch.id,witchOpen+15000).witchWindow.stage,'poison');
assert.equal(W.view(g,witch.id,witchOpen+39999).witchWindow.stage,'poison');
assert.equal(W.tick(g,g.deadline-1),false);
W.tick(g,g.deadline);
const hunterOpen=g.nightSchedule[g.nightStep].opens;
assert.equal(g.phase,'night-hunter');
assert.equal(W.view(g,hunter.id,hunterOpen).hunterNightStatus,true);
assert.equal(W.view(g,vill[0].id,hunterOpen).hunterNightStatus,undefined);
const poisoned=structuredClone(g);poisoned.night.poison=hunter.id;
assert.equal(W.view(poisoned,hunter.id,hunterOpen).hunterNightStatus,false);
W.tick(g,g.deadline);
assert.equal(g.phase,'night-dawn');
W.tick(g,g.deadline);
assert.equal(g.phase,'election-signup');
now=g.phaseStartedAt+1;
for(const p of seats.slice(0,4))W.advance(g,p.id,{type:'signup',yes:true},seats[0].id,now);
assert.equal(W.view(g,seats[6].id,now).electionCandidates.length,4);
W.advance(g,seats[3].id,{type:'withdraw-now'},seats[0].id,now);
assert.equal(W.view(g,seats[6].id,now).electionCandidates.length,3);
W.tick(g,g.deadline);assert.equal(g.phase,'speech');
const waiting=g.speech.order.at(-1),current=g.speech.order[0],deadline=g.deadline;
W.advance(g,waiting,{type:'withdraw-now'},seats[0].id,g.phaseStartedAt+1);
assert.equal(g.speech.order[0],current);
assert.equal(g.speech.order.includes(waiting),false);
assert.equal(g.deadline,deadline);
const withdrawnBeforeSpeech=seats[3].id;
const withdrawnDuringSpeech=waiting;
const ids=[withdrawnBeforeSpeech,withdrawnDuringSpeech];
assert.deepEqual(W.view(g,seats[6].id,g.phaseStartedAt).electionWithdrawn,ids);
while(['speech','table-reveal'].includes(g.phase)) W.tick(g,g.deadline);
assert.equal(g.phase,'election-withdraw');
W.tick(g,g.deadline);
assert.equal(g.phase,'election-vote');
const allowed=W.view(g,seats[6].id,g.phaseStartedAt);
for(const id of ids)assert(!allowed.eligibleVoters.includes(id));
const [left,right]=allowed.electionCandidates;
const judges=allowed.eligibleVoters.filter(id=>!ids.includes(id));
assert.throws(()=>W.advance(g,withdrawnBeforeSpeech,{type:'target',target:left},null,g.phaseStartedAt+1),/没有投票权/);
W.advance(g,judges[0],{type:'target',target:left},null,g.phaseStartedAt+1);
W.advance(g,judges[1],{type:'target',target:right},null,g.phaseStartedAt+1);
W.tick(g,g.deadline);
while(['speech','table-reveal'].includes(g.phase))W.tick(g,g.deadline);
assert.equal(g.phase,'election-vote');
const runoff=W.view(g,withdrawnBeforeSpeech,g.phaseStartedAt);
for(const id of ids)assert(runoff.eligibleVoters.includes(id));
W.advance(g,withdrawnBeforeSpeech,{type:'target',target:left},null,g.phaseStartedAt+1);
W.tick(g,g.deadline);
assert.equal(g.sheriff,left);
console.log('狼人杀｜夜间100秒、固定15/30/15+25/5秒、预言家先查验、刀票保密、冲突空刀、未选不影响、重复取消、退水标记、首轮无票权、平票重投恢复票权');

{
const seats=Array.from({length:12},(_,i)=>({id:'p'+i,name:'玩家'+i}));
const start=1700000000000;
const phase=(g)=>g.nightSchedule[g.nightStep];
const role=(g,name)=>g.players.find(p=>p.role===name);
const make=(board)=>{
 const g=W.create('werewolf',seats,board,start,{count:12,sheriff:false});
 finishDeal(g);
 return g;
};
const move=(g)=>{const due=g.deadline;assert(due>0);assert(W.tick(g,due));return due;};
const until=(g,to,max=32)=>{for(let n=0;n<max&&g.phase!==to;n++)move(g);assert.equal(g.phase,to);};
function verifySchedule(g){
 const night=g.nightSchedule, slots={'night-seer':15000,'night-wolves':30000,'night-witch':40000,'night-hunter':5000,'night-guard':7000,'night-pureseer':15000,'night-wolfwitch':15000,'night-gargoyle':15000};
 assert.equal(night[0].darkUntil-night[0].starts,1000);
 for(const [i,s] of night.entries()){
  if(i)assert.equal(s.starts,night[i-1].until);
  if(s.phase==='night-dawn'){assert.equal(s.until-s.starts,1000);continue;}
  assert.equal(s.opens-s.darkUntil,1000);
  assert.equal(s.until-s.closes,1000);
  assert.equal(s.closes-s.opens,slots[s.phase]??10000,s.phase);
 }
 return night.map(s=>[s.phase,s.until-s.starts]);
}
const g=make('standard12');
const nightStart=g.nightSchedule[0].starts;
assert.equal(g.nightSchedule.at(-1).until-nightStart,100000);
const schedule=verifySchedule(g),witch=role(g,'witch'),seer=role(g,'seer'),hunter=role(g,'hunter'),wolf=role(g,'wolf'),villagers=g.players.filter(p=>p.role==='villager');
assert.equal(W.view(g,wolf.id,nightStart).nightCue.step,'dark');
assert.equal(W.fastForward(g,nightStart+100),false);
assert.throws(()=>W.advance(g,seer.id,{type:'target',target:wolf.id},null,phase(g).opens-1));
W.advance(g,seer.id,{type:'target',target:wolf.id},null,phase(g).opens);
assert.equal(W.view(g,seer.id,phase(g).opens+1).knowledge.at(-1).wolf,true);
assert.equal(W.view(g,villagers[0].id,phase(g).opens+1).knowledgeColors[wolf.id],undefined);
assert.equal(W.tick(g,g.deadline-1),false);
move(g);
const wolfOpen=phase(g).opens;
assert.equal(W.view(g,villagers[0].id,wolfOpen).wolfChoices,undefined);
assert.equal(W.view(g,wolf.id,wolfOpen).knowledgeColors[wolf.id],'red');
W.advance(g,wolf.id,{type:'select-target',target:villagers[0].id},null,wolfOpen);
assert.equal(W.tick(g,g.deadline-1),false);
move(g);
let opens=phase(g).opens;
assert.equal(W.view(g,witch.id,opens+14999).witchWindow.stage,'heal');
assert.equal(W.view(g,witch.id,opens+15000).witchWindow.stage,'poison');
W.advance(g,witch.id,{type:'witch-heal',yes:true},null,opens);
assert.equal(W.tick(g,opens+39999),false);
assert.equal(g.potions.heal,true);
assert.equal(W.view(g,witch.id,opens+40000).nightCue.step,'close');
move(g);
assert.equal(g.potions.heal,false);
assert.equal(g.phase,'night-hunter');
assert.equal(W.view(g,hunter.id,phase(g).opens).hunterNightStatus,true);
assert.equal(W.view(g,villagers[0].id,phase(g).opens).hunterNightStatus,undefined);
move(g);
assert.equal(W.view(g,witch.id,phase(g).starts).nightCue.step,'dawn');move(g);
until(g,'day-vote');
move(g);
assert.equal(g.phase,'table-reveal');
const revealEnd=g.deadline;
move(g);
assert.equal(g.round,2);assert.equal(phase(g).starts,revealEnd,'night now starts after day vote reveal');
assert.deepEqual(verifySchedule(g),schedule);
until(g,'night-witch');
opens=phase(g).opens;
assert.equal(g.witchWindow.at,opens);
assert.equal(W.view(g,witch.id,opens+14999).witchWindow.stage,'heal');
assert.equal(W.view(g,witch.id,opens+15000).witchWindow.stage,'poison');
assert.equal(W.tick(g,opens+40000),false);
W.advance(g,witch.id,{type:'witch-poison-select',target:villagers[1].id},null,opens+16000);
W.advance(g,witch.id,{type:'witch-poison-confirm',yes:true},null,opens+17000);
assert.equal(W.tick(g,g.deadline-1),false);
move(g);
assert.equal(g.night.poison,villagers[1].id);
for(const [board] of W.CATALOG.werewolf.variants.filter(([id])=>id!=='custom')){
 const game=make(board);
 const first=verifySchedule(game),night=structuredClone(game);
 const witch=role(night,'witch');
 if(witch){witch.alive=false;night.potions={heal:false,poison:false};}
 assert.deepEqual(verifySchedule(night),first);
 while(night.phase.startsWith('night-'))move(night);
 assert(!night.phase.startsWith('night-'),board);
}
console.log(JSON.stringify({passed:true,standardNightMs:100000,secondNightAfterVotes:true,fixedPoison:true,configuredBoards:W.CATALOG.werewolf.variants.filter(([id])=>id!=='custom').length}));


}
