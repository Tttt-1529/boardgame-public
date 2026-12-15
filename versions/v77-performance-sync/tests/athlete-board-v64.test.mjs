import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {act,actors,automatic,championForm,commands,drain,newGame,publicGame,runnerAppearance,runnerCard} from '../public/magical-athlete/presentation-v49/rules.mjs';
import {DICE_SPIN,racePlayback} from '../public/magical-athlete/presentation-v49/race-timing.mjs';
import {duelField,visibleDuel} from '../public/magical-athlete/presentation-v49/duel-field.mjs';
import {sampleSequence} from '../public/magical-athlete/presentation-v49/motion.mjs';
import {coordinate} from '../public/magical-athlete/presentation-v49/scene-config.mjs';
import {createMagicalAthleteRouter} from '../server/magical-athlete-rooms.mjs';

function lineup(roles,deck=null){
 let state=newGame(roles.map((_,index)=>String(index+1)+'队'),721);
 while(state.phase==='draft'){
  const owner=actors(state)[0];
  state=act(state,owner,automatic(state,owner));
 }
 state.nextStarter=0;
 if(deck)state.deck=deck;
 roles.forEach((role,owner)=>{state.players[owner].hand=[role];});
 roles.forEach((role,owner)=>{state=act(state,owner,{roles:[role]});});
 return state;
}

test('passing Banana changes gait at the Banana cell and trips at the confirmed destination',()=>{
 let state=lineup(['coach','banana','magician']);
 state.random=2;
 const runner=state.runners.find(r=>r.id==='coach'),banana=state.runners.find(r=>r.id==='banana');
 runner.pos=1;banana.pos=2;
 const next=act(state,0,{id:'roll',pendingId:state.pending.id});
 const {beats,duration}=racePlayback(state,next);
 const steps=beats.filter(b=>b.kind==='motion'),step=steps.find(b=>b.events.some(e=>e.id==='coach'));
 assert(step);
 const move=step.events.find(e=>e.id==='coach');
 assert.equal(move.slipAt,banana.pos);
 assert(beats.some(b=>b.event?.kind==='slip'&&b.event.at===move.to&&b.start===step.end));
 const puppet=t=>sampleSequence({steps,duration},t,{coach:runner.pos});
 assert.equal(puppet(step.start+5).walks.get('coach').style,'walk');
 const contact=step.start+(step.end-step.start)*((banana.pos-move.from)/(move.to-move.from));
 assert.equal(puppet(contact+4).walks.get('coach').style,'slide');
 assert(Math.abs(puppet(contact+4).walks.get('coach').x-coordinate(banana.pos).x)<.1);
 assert.equal(puppet(step.end).positions.coach,move.to);
 assert(next.runners.find(r=>r.id==='coach').tripped);
});

test('new matches use a seeded permutation and private predictions stay with their owner',()=>{
 const openings=new Set(),orders=new Set();
 for(let seed=1;seed<=32;seed++){
  const state=newGame(['甲','乙','丙','丁'],seed);
  assert.deepEqual([...state.seatOrder].sort(),[0,1,2,3]);
  openings.add(actors(state)[0]);orders.add(state.seatOrder.join());
 }
 assert.equal(openings.size,4);
 assert(orders.size>4);
 const state=lineup(['coach','banana','magician']);
 state.runners.find(r=>r.owner===0).prediction='banana';
 assert.equal(publicGame(state,0).runners.find(r=>r.owner===0).prediction,'banana');
 assert.equal(publicGame(state,1).runners.find(r=>r.owner===0).prediction,undefined);
});

test('all live Gunk abilities apply before checking the exact finish',()=>{
 for(const {roll,cats} of [{roll:3,cats:false},{roll:4,cats:true}]){
  const state=lineup(['alchemist','stickler','gunk']);
  const runner=state.runners.find(r=>r.id==='alchemist');
  runner.pos=28;
  state.runners.find(r=>r.id==='gunk').pos=29;
  if(cats)state.runners.push({id:'copycat',role:'copycat',owner:1,pos:6,place:0,out:0});
  state.roll=roll;
  state.pending=null;
  state.queue=[{type:'mainMove',id:runner.id,n:roll}];
  drain(state);
  assert.equal(runner.pos,30);
  assert.equal(runner.place,1);
  assert.equal(state.skillEvents.filter(event=>event.label==='黏液减速').length,cats?2:1);
 }
});

test('both duel dice keep their slots until the comparison ends in either throwing order',()=>{
 for(const challenger of ['duelist','copycat']){
  const state=lineup(['duelist','copycat','coach']);
  state.pending=null;
  const opponent=state.runners.find(r=>r.id!==challenger&&r.id!=='coach').id;
  state.runners.forEach(r=>{r.pos=r.id==='coach'?2:7;});
  state.queue=[{type:'duel',id:challenger,opponent}];
  drain(state);
  const roll=s=>act(s,s.pending.owner,{id:'roll',pendingId:s.pending.id});
  const first=roll(state);
  const left=first.pending.duel.firstRoll;
  const second=roll(first);
  assert(second.events.some(event=>event.from===7&&event.to===9));
  const {beats}=racePlayback(first,second);
  const throwing=beats.find(beat=>beat.kind==='dice');
  const result=beats.find(beat=>beat.event?.duel);
  const frame=(beat,at)=>visibleDuel(second.pending?.duel,beats,beat,at,DICE_SPIN,second.runners);
  const ready=frame(throwing,throwing.start),landed=frame(throwing,throwing.start+DICE_SPIN),compared=frame(result,result.start);
  assert.deepEqual(ready.values,[left,null]);
  assert.deepEqual(landed.values,[left,throwing.value]);
  assert.deepEqual(compared.values,landed.values);
  assert.equal(compared.loser,result.event.duel.loser);
  for(const match of [first.pending.duel,ready,landed,compared])assert.deepEqual(duelField(match.at,30).slots,duelField(7,30).slots);
 }
});

test('displayed copies follow the chosen leader and retain the two copy identities',()=>{
 const state=lineup(['copycat','twin','gunk']);
 const [cat,twin,gunk]=['copycat','twin','gunk'].map(id=>state.runners.find(r=>r.id===id));
 twin.copied='baba';twin.copyForm='baba';twin.pos=6;gunk.pos=6;
 cat.copyTarget=twin.id;
 assert.deepEqual(runnerAppearance(state,cat),{model:'baba',tint:'copycat'});
 assert.deepEqual(runnerAppearance(state,twin),{model:'baba',tint:'twin'});
 gunk.pos=7;
 assert.deepEqual(runnerAppearance(state,cat),{model:'gunk',tint:'copycat'});
 cat.pos=8;
 assert.deepEqual(runnerAppearance(state,cat),{model:'copycat',tint:null});
});

test('Egg takes the model and skill of the chosen card and keeps its own tint',()=>{
 const state=lineup(['egg','gunk','coach'],['duelist','rocket','banana']);
 const next=act(state,0,{id:'duelist',pendingId:state.pending.id});
 const egg=next.runners.find(r=>r.id==='egg');
 assert.deepEqual(runnerAppearance(next,egg),{model:'duelist',tint:'egg'});
 assert(next.skillEvents.some(event=>event.id==='egg'&&event.label==='复刻'));
 assert.equal(championForm({role:'egg',form:'egg',power:'duelist'}),'duelist');
});

function targetPrompt(roles,positions,type,details={}){
 const state=lineup(roles);
 state.runners.forEach(r=>{r.pos=positions[r.owner];});
 state.pending=null;
 state.queue=[{type,id:roles[0],first:true,...details}];
 return drain(state);
}

test('Hypnotist and Flipflop recommend a leading rival and keep other legal targets selectable',()=>{
 for(const [role,step,fallback] of [['hypnotist','startPower','no'],['flipflop','main','roll']]){
  const state=targetPrompt([role,'coach','hugebaby'],[3,7,11],step);
  const view=publicGame(state,0);
  assert.deepEqual(view.commands.filter(option=>option.recommended).map(({id,targetOwner})=>[id,targetOwner]),[['hugebaby',2]]);
  assert.deepEqual(publicGame(state,1).commands,[]);
  assert.deepEqual(publicGame(state,1).pending.options,[]);
  const automaticChoice=automatic(state,0,{timedOut:true});
  assert.equal(automaticChoice.id,'hugebaby');
  assert.equal(automatic(state,0).id,fallback);
  const manual=act(state,0,{...automaticChoice,id:'coach'});
  assert(manual.events.some(event=>event.id==='coach'&&event.kind==='warp'));
  const ahead=targetPrompt([role,'coach','hugebaby'],[14,9,12],step);
  assert.equal(commands(ahead,0).find(option=>option.recommended)?.id,'hugebaby');
  assert.equal(automatic(ahead,0,{timedOut:true}).id,'hugebaby');
 }
});

test('Copy Cat keeps a valid tied choice and other target prompts use real legal options',()=>{
 const cat=targetPrompt(['copycat','coach','hugebaby'],[2,8,8],'begin');
 assert.equal(commands(cat,0).find(option=>option.recommended)?.id,'coach');
 const chosen=act(cat,0,{id:'hugebaby',pendingId:cat.pending.id});
 for(let turn=0;turn<12;turn++){
  chosen.pending=null;chosen.chainSeen=[];
  chosen.queue=[{type:'begin',id:turn%2?'coach':'copycat'}];
  drain(chosen);
  assert(!chosen.pending.title.startsWith('模仿猫：'));
  assert.equal(chosen.runners.find(r=>r.id==='copycat').copyTarget,'hugebaby');
 }
 const mastermind=targetPrompt(['mastermind','coach','hugebaby'],[3,7,9],'startPower');
 assert.equal(automatic(mastermind,0,{timedOut:true}).id,'hugebaby');
 const duel=targetPrompt(['duelist','coach','hugebaby'],[5,5,8],'duelAsk',{target:'coach'});
 assert.equal(commands(duel,0).find(option=>option.recommended)?.role,'coach');
 assert.equal(automatic(duel,0,{timedOut:true}).id,'yes');
});

test('a new copy prompt uses the copied role portrait and identity of Egg and Twin',()=>{
 const state=lineup(['copycat','egg','twin','coach'],['rocket','banana','baba']);
 const egg=state.runners.find(r=>r.id==='egg'),twin=state.runners.find(r=>r.id==='twin');
 egg.copied='rocket';twin.copied='duelist';twin.copyForm='duelist';
 state.runners.forEach(r=>{r.pos=['egg','twin'].includes(r.id)?14:4;});
 state.pending=null;state.chainSeen=[];state.queue=[{type:'begin',id:'copycat'}];drain(state);
 const cards=publicGame(state,0).commands;
 assert.deepEqual(cards.map(({id,role,tint,roleLabel})=>[id,role,tint,roleLabel]),[
  ['egg','rocket','egg','蛋蛋·火箭科学家'],['twin','duelist','twin','双胞胎·决斗家'],
 ]);
 const selected=act(state,0,{id:'egg',pendingId:state.pending.id});
 assert.deepEqual(runnerCard(selected,selected.runners.find(r=>r.id==='copycat')),{role:'rocket',tint:'copycat',roleLabel:'模仿猫·火箭科学家',skill:'rocket'});
});

test('the room timer submits the same option highlighted for the acting player',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'athlete-recommendation-'));
 try{
  let now=1000;
  const router=await createMagicalAthleteRouter(dir,{locked:(_key,fn)=>fn(),now:()=>now});
  const post=(path,body)=>router.handle(new Request('http://127.0.0.1/api/magical-athlete'+path,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  }));
  const first=await (await post('',{name:'一队'})).json();
  for(const name of ['二队','三队'])assert.equal((await post('/'+first.code+'/join',{name})).status,200);
  const room=await router.store.read(first.code),version=room.version;
  const state=targetPrompt(['hypnotist','coach','hugebaby'],[3,7,11],'startPower');
  const chosen=publicGame(state,0).commands.find(option=>option.recommended).id;
  room.status='playing';room.version++;
  room.game={state,phase:'playing',notBefore:1000,autoAt:1450,deadline:8000};
  assert(await router.store.save(room,version));
  now=7999;await router.advance(room.code);
  assert.equal((await router.store.read(room.code)).game.state.pending.id,state.pending.id);
  now=8000;await router.advance(room.code);
  const after=await router.store.read(room.code);
  assert.equal(after.game.timeoutAt,8000);
  assert(after.game.state.events.some(e=>e.id===chosen&&e.from===11&&e.to===3&&e.kind==='warp'));
 }finally{await rm(dir,{recursive:true,force:true});}
});
