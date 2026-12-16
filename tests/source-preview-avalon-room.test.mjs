import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createSocialRouter} from '../social/server-v2.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';

test('original Avalon room separates pending votes, anonymous result, and first quest submission for five seats',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'a2-avalon-clock-'));
 const social=createSocialRouter(dir),oldNow=Date.now;
 let now=oldNow();
 Date.now=()=>now;
 try{
  async function use(path,body,token){
   const req=new Request('http://localhost/api/social'+path,{
    method:body?'POST':'GET',
    headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{}),
   });
   const r=await withRoomMembership(req,social.store,'social',(store,q)=>social.handle(q));
   return{status:r.status,data:await r.json()};
  }
  const {data:h}=await use('',{kind:'avalon',name:'晨钟'});
  const path='/'+h.code,people=[h];
  const cfg=await use(path+'/configure',{version:h.version,teamVote:'anonymous'},h.token);
  assert.equal(cfg.status,200);
  let v=cfg.data.version;
  for(const name of ['石桥','月湾','白塔','松风']){
   const p=await use(path+'/join',{name});assert.equal(p.status,200);
   people.push(p.data);v=p.data.version;
  }
  for(const guest of people.slice(1)){
   const p=await use(path+'/ready',{version:v,ready:true},guest.token);assert.equal(p.status,200);v=p.data.version;
  }
  const started=await use(path+'/start',{version:v},h.token);
  assert.equal(started.status,200);assert.equal(started.data.game.phase,'deal-roles');
  now=started.data.game.deadline;
  let seat=await use(path,null,h.token);
  assert.equal(seat.data.game.phase,'speech');
  assert.equal(seat.data.game.speech.order.length,5);
  for(let i=0;i<5;i++){
   now=seat.data.game.deadline;
   seat=await use(path,null,h.token);
  }
  const game=seat.data.game,leader=people.find(p=>p.myId===game.leader);
  assert.equal(game.phase,'propose');assert.equal(game.teamSize,2);
  const team=people.slice(0,2);
  async function act(person,action){
   const from=await use(path,null,person.token);
   const reply=await use(path+'/action',{version:from.data.version,actionEpoch:from.data.game.actionEpoch,action},person.token);
   assert.equal(reply.status,200,JSON.stringify(reply.data));
   return reply.data.game;
  }
  for(const who of team)await act(leader,{type:'draft-team',target:who.myId});
  const going=await act(leader,{type:'confirm-team'});
  assert.equal(going.phase,'team-vote');
  assert.equal(going.deadline-going.phaseStartedAt,15000);
  await act(people[4],{type:'vote',yes:false});
  const waiting=(await use(path,null,h.token)).data.game;
  assert.equal(waiting.ownBallot,null);
  assert.deepEqual(waiting.ballotArrivals.map(x=>Object.keys(x).sort()),[['at','id']]);
  for(const who of people.slice(0,4))await act(who,{type:'vote',yes:true});
  const result=(await use(path,null,h.token)).data.game;
  assert.equal(result.phase,'table-reveal');
  assert.equal(result.scene.details.anonymous,true);
  assert.equal(result.scene.cards.filter(c=>c.yes).length,4);
  assert.equal(result.scene.cards.filter(c=>!c.yes).length,1);
  assert(result.scene.cards.every(card=>!Object.hasOwn(card,'id')&&!Object.hasOwn(card,'name')));
  now=result.deadline;
  const mission=(await use(path,null,h.token)).data.game;
  assert.equal(mission.phase,'quest-vote');
  assert.deepEqual([...mission.team].sort(),team.map(x=>x.myId).sort());
  const bystander=await use(path,null,people[2].token);
  assert.equal(bystander.data.game.ownQuestCard,null);
  for(const who of team)await act(who,{type:'quest',success:true});
  let after=(await use(path,null,h.token)).data.game;
  if(after.phase==='quest-vote'){
   assert.equal(after.questCardsCount,2);
   assert.equal(after.results.length,0);
   now=after.deadline;
   after=(await use(path,null,h.token)).data.game;
  }
  assert.equal(after.scene?.kind,'quest-result',after.phase);
  now=after.deadline;
  const next=(await use(path,null,h.token)).data.game;
  assert.equal(next.results[0].success,true);
 }finally{Date.now=oldNow;social.close();await rm(dir,{recursive:true,force:true});}
});
