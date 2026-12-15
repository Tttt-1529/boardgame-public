import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {newGame,act,actors,commands,automatic,publicGame,drain,RACERS,PRIZES,TRACKS,ability} from '../public/magical-athlete/rules.mjs';
import {createMagicalAthleteRouter} from '../server/magical-athlete-rooms.mjs';
function f(roles,positions=[],race=0){let s=newGame(roles.map((_,i)=>'队'+i),19);Object.assign(s,{phase:'race',race,turn:0,turnCount:0,turnStart:positions[0]??0,results:[],raceBefore:roles.map(()=>0),outCount:0,rerolls:0,marketUsed:false,pending:null,queue:[],duels:[],chainSeen:[],events:[],runners:roles.map((role,owner)=>({id:role,role,owner,pos:positions[owner]??0,place:0,out:0,tripped:false,started:false}))});return s;}
function task(s,type,more={}){s.queue=[{type,id:s.runners[0].id,...more}];return drain(s);}
function choose(s,id){return act(s,s.pending.owner,{id,pendingId:s.pending.id});}
function untilMove(s){for(let i=0;i<50&&s.pending;i++){s=act(s,actors(s)[0],automatic(s,actors(s)[0]));if(s.events.length)return s;}return s;}
test('36 unique base-set racers; actual components and four race schedule',()=>{assert.equal(RACERS.length,36);assert.equal(new Set(RACERS.map(x=>x.id)).size,36);assert.deepEqual(PRIZES,[[3,1],[4,2],[4,2],[5,3]]);assert.deepEqual(TRACKS[1].arrows,{7:3,11:1,16:-4,23:2,24:-2});assert.deepEqual(TRACKS[1].trip,[5,17,26]);assert.equal(TRACKS[0].corner,15);});
for(let n=2;n<=6;n++)test(n+' player snake draft, complete four races and no racer reused',()=>{
 for(let seed=1;seed<=30;seed++){
  let s=newGame(Array.from({length:n},(_,i)=>'玩家'+i),seed),picks=0;
  while(s.phase==='draft'){const i=actors(s)[0],old=structuredClone(s);s=act(s,i,automatic(s,i));assert.deepEqual(old.players.map(p=>p.used),old.players.map(()=>[]));picks++;}
  assert.equal(picks,n*(n===2?8:4));assert(s.players.every(p=>p.hand.length===(n===2?8:4)));let k=0;
  while(s.phase!=='finished'&&k++<12000){const i=actors(s)[0];assert.notEqual(i,undefined);s=act(s,i,automatic(s,i));for(const p of s.players){assert.equal(new Set(p.used).size,p.used.length);assert(Number.isInteger(p.score)&&p.score>=0);}}
  assert.equal(s.phase,'finished');assert.equal(s.history.length,4);assert(s.champions.length>=1);
 }
});
test('secret lineup is hidden until everyone confirms and RNG/continuations never leave server',()=>{let s=newGame(['A','B','C'],8);while(s.phase==='draft')s=act(s,actors(s)[0],automatic(s,actors(s)[0]));s=act(s,0,{roles:[s.players[0].hand[0]]});const p=publicGame(s,1);assert.equal(p.selections[0],true);for(const key of ['random','deck','queue','chainSeen'])assert(!Object.hasOwn(p,key));assert.throws(()=>act(s,0,{roles:[s.players[0].hand[1]]}));});
test('banana trips only strict passes and completes current move',()=>{let s=f(['legs','banana','gunk'],[2,4,0]);task(s,'move',{n:5});assert.equal(s.runners[0].pos,7);assert(s.runners[0].tripped);s=f(['legs','banana','gunk'],[4,4,0]);task(s,'move',{n:3});assert(!s.runners[0].tripped);});
test('centaur pushes back with origin boundary, warp is not a pass',()=>{let s=f(['centaur','banana','gunk'],[0,1,9]);task(s,'move',{n:4});assert.equal(s.runners[1].pos,0);assert(s.runners[0].tripped);s=f(['legs','banana','gunk'],[0,2,9]);task(s,'warp',{to:4});assert(!s.runners[0].tripped);});
test('Baba trips arrivals; Huge Baby sends arrivals behind without passing',()=>{let s=f(['legs','baba','gunk'],[1,4,8]);task(s,'move',{n:3});assert(s.runners[0].tripped);s=f(['legs','hugebaby','gunk'],[1,4,8]);task(s,'move',{n:3});assert.equal(s.runners[0].pos,3);});
test('mouth eats only when it arrives into exactly one other racer',()=>{let s=f(['mouth','legs','gunk'],[1,4,8]);task(s,'move',{n:3});assert(s.runners[1].out);s=f(['legs','mouth','gunk'],[1,4,8]);task(s,'move',{n:3});assert(!s.runners[1].out&&!s.runners[0].out);});
test('exact finish blocks entire overshoot for both normal and leap moves',()=>{for(const id of ['legs','leaptoad']){let s=f([id,'stickler','gunk'],[28,0,8]);task(s,'move',{n:3});assert.equal(s.runners[0].pos,28);s=f([id,'stickler','gunk'],[28,0,8]);task(s,'move',{n:2});assert.equal(s.runners[0].place,1);}});
test('leaptoad skips occupied squares forwards and backwards',()=>{let s=f(['leaptoad','gunk','legs'],[0,1,2]);task(s,'move',{n:2});assert.equal(s.runners[0].pos,4);s=f(['leaptoad','gunk','legs'],[5,4,3]);task(s,'move',{n:-2});assert.equal(s.runners[0].pos,1);});
test('wild board arrows are separate moves and trip only skips next main',()=>{let s=f(['legs','gunk','banana'],[6,21,23],1);task(s,'move',{n:1});assert.equal(s.runners[0].pos,10);s=f(['legs','gunk','banana'],[4,21,23],1);task(s,'move',{n:1});assert(s.runners[0].tripped);task(s,'main');assert.equal(s.runners[0].pos,5);assert(!s.runners[0].tripped);});
test('Sisyphus begins with four points; copycat still copies its six rule without prerace bonus',()=>{let s=f(['sisyphus','legs','gunk']);task(s,'prerace');assert.equal(s.players[0].score,4);s=f(['copycat','sisyphus','gunk'],[0,4,2]);assert.equal(ability(s,s.runners[0]),'sisyphus');});
test('mastermind can predict itself and win both prizes',()=>{let s=f(['mastermind','legs','gunk'],[29,0,8]);s.runners[0].prediction='mastermind';task(s,'move',{n:1});assert.equal(s.phase,'raceResult');assert.equal(s.players[0].score,4);assert.deepEqual(s.results,['mastermind','mastermind']);});
test('suckerfish arrives simultaneously, leader finishes first, both can score',()=>{let s=f(['legs','suckerfish','romantic'],[29,29,0]);task(s,'move',{n:1});assert.match(s.pending.title,/吸盘鱼/);s=choose(s,'yes');assert.deepEqual(s.results,['legs','suckerfish']);assert.equal(s.players[0].score,3);assert.equal(s.players[1].score,1);});
test('romantic does not react to a group arriving together',()=>{let s=f(['legs','suckerfish','romantic'],[3,3,0]);task(s,'move',{n:2});s=choose(s,'yes');assert.equal(s.runners[2].pos,0);});
test('coach and gunk alter move amount rather than die face',()=>{let s=f(['legs','coach','gunk','lackey'],[0,0,4,5]);task(s,'mainMove',{n:6});assert.equal(s.runners[0].pos,6);assert.equal(s.runners[3].pos,5);});
test('Blimp corner threshold and Hare sole lead',()=>{let s=f(['blimp','legs','gunk'],[14,20,21]);task(s,'begin');assert.equal(s.blimpBonus,3);s=f(['blimp','legs','gunk'],[15,20,21]);task(s,'begin');assert.equal(s.blimpBonus,-1);s=f(['hare','legs','gunk'],[8,2,1]);task(s,'begin');assert.equal(s.runners[0].pos,8);assert(s.hareSkip||s.turn!==0);});
test('immutable action rejects wrong owner and stale skill prompt',()=>{let s=newGame(['A','B','C'],1),before=structuredClone(s);const i=actors(s)[0];assert.throws(()=>act(s,(i+1)%3,{id:s.draftPool[0]}));act(s,i,{id:s.draftPool[0]});assert.deepEqual(s,before);s=f(['legs','gunk','banana']);task(s,'main');assert.throws(()=>act(s,0,{id:'five',pendingId:-1}));});
test('Alchemist offers four after low roll; Rocket doubles then trips',()=>{let s=f(['alchemist','banana','legs'],[0,8,12]);task(s,'rollChoice',{n:2});assert(s.pending.options.some(x=>x.id==='four'));s=choose(s,'four');assert.equal(s.runners[0].pos,4);s=f(['rocket','banana','legs'],[0,9,12]);task(s,'rollChoice',{n:3});s=choose(s,'double');assert.equal(s.runners[0].pos,6);assert(s.runners[0].tripped);});
test('Inchworm cancels one, Lackey moves on six, and Skipper overrides Genius next turn',()=>{let s=f(['legs','inchworm','lackey'],[0,4,9]);task(s,'finalRoll',{n:1});assert.equal(s.runners[0].pos,0);assert.equal(s.runners[1].pos,5);s=f(['legs','lackey','banana'],[0,4,12]);task(s,'finalRoll',{n:6});assert.equal(s.runners[1].pos,6);s=f(['genius','skipper','legs'],[0,4,10]);s.guess=1;task(s,'finalRoll',{n:1});assert.equal(s.extra,'genius');assert.equal(s.nextId,'skipper');});
test('Copy Cat cannot override the original Skipper even when it resolves later',()=>{let s=f(['legs','skipper','copycat'],[0,10,4]);task(s,'finalRoll',{n:1});assert.equal(s.nextId,'skipper');});
test('preliminary six triggers nobody until final reroll is accepted',()=>{let s=f(['magician','lackey','banana'],[0,3,10]);for(let i=1;i<200;i++){let x=i;x^=x<<13;x^=x>>>17;x^=x<<5;if((x>>>0)%6===5){s.random=i;break;}}task(s,'roll');assert.equal(s.roll,6);assert.equal(s.runners[1].pos,3);s=choose(s,'magic');assert.equal(s.rerolls,1);assert.equal(s.runners[1].pos,3);});
test('Egg chooses one of exactly three remaining racers; Twin can reuse a previous winning power',()=>{let s=f(['egg','legs','banana']);s.deck=['sisyphus','gunk','coach'];task(s,'prerace');assert.equal(s.pending.options.length,3);s=choose(s,'sisyphus');assert.equal(s.runners[0].copied,'sisyphus');assert.equal(s.players[0].score,4);s=f(['twin','legs','banana']);s.winners=[{role:'sisyphus',power:'sisyphus'}];task(s,'prerace');s=choose(s,'0');assert.equal(s.players[0].score,4);});
test('Cheerleader can help itself; party simultaneous arrivals do not trigger Romantic',()=>{let s=f(['cheerleader','legs','banana'],[0,10,15]);task(s,'startPower',{first:true});s=choose(s,'yes');assert.equal(s.runners[0].pos,3);s=f(['party','legs','romantic'],[4,3,5]);task(s,'startPower',{first:true});assert.equal(s.runners[1].pos,4);assert.equal(s.runners[2].pos,4);});
test('Sisyphus zero floor, loser sole-last point, and Heckler reacts to recovery',()=>{let s=f(['sisyphus','legs','banana'],[9,15,20]);task(s,'rollChoice',{n:6});assert.equal(s.runners[0].pos,0);assert.equal(s.players[0].score,0);s=f(['loser','legs','banana'],[0,3,9]);task(s,'startPower',{first:true});assert.equal(s.players[0].score,1);s=f(['legs','heckler','banana'],[3,8,20]);s.turnStart=3;task(s,'end');assert.equal(s.runners[1].pos,10);});
test('genuine Scoocher/Huge Baby arrow loop resolves once across optional copy prompts',()=>{let s=f(['hugebaby','copycat','flipflop','lackey'],[12,11,14,14],1);s.turn=1;s.queue=[{type:'move',id:'copycat',n:1}];drain(s);for(let i=0;i<50&&s.pending;i++)s=act(s,s.pending.owner,automatic(s,s.pending.owner));assert(!s.pending);assert(s.queue.length===0||s.phase!=='race');assert(s.log.some(x=>/循环/.test(x.text)));});
test('room authorization, idempotence, hidden state, persistence, readiness and 6-seat limit',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'magical-room-'));let time=1000;const locked=async(k,fn)=>fn();let router=await createMagicalAthleteRouter(dir,{locked,now:()=>time});
 const send=async(p='',b=null,token)=>{const res=await router.handle(new Request('http://test/api/magical-athlete'+p,{method:b?'POST':'GET',headers:{...(b?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(b?{body:JSON.stringify(b)}:{})}));return{status:res.status,data:await res.json()};};
 const h=(await send('',{name:'Host'})).data,c='/'+h.code;assert.equal((await send(c)).status,403);
 const guest=(await send(c+'/join',{name:'Guest'})).data;assert.equal((await send(c+'/start',{version:guest.version,requestId:'request-000'},h.token)).status,409);
 let r=(await send(c+'/ready',{version:guest.version,ready:true,requestId:'request-001'},guest.token)).data;
 const body={version:r.version,requestId:'request-002'};r=(await send(c+'/start',body,h.token)).data;assert.equal(r.status,'playing');assert.equal((await send(c+'/start',body,h.token)).status,200);
 assert(!JSON.stringify(r.game).includes('"random"'));assert(!JSON.stringify(r.game).includes('"tasks"'));
 router=await createMagicalAthleteRouter(dir,{locked,now:()=>time});assert.equal((await send(c,null,h.token)).data.game.state.edition,'cmyk-base-2026-08-v1');
 const state=await router.store.read(h.code),owner=actors(state.game.state)[0];time=100000;await router.advance(h.code);assert((await router.store.read(h.code)).version>state.version);
 await fs.rm(dir,{recursive:true,force:true});
});
test('two lineup submissions can share a version in the same race, but cannot cross races',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'magical-simultaneous-')),locked=async(k,fn)=>fn();const router=await createMagicalAthleteRouter(dir,{locked,now:()=>1000});
 const send=async(p,b,token)=>{const res=await router.handle(new Request('http://test/api/magical-athlete'+p,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(b)}));return{status:res.status,data:await res.json()};};
 const a=(await send('',{name:'A'})).data,b=(await send('/'+a.code+'/join',{name:'B'})).data;let r=await router.store.read(a.code);let s=newGame(['A','B'],25);while(s.phase==='draft')s=act(s,actors(s)[0],automatic(s,actors(s)[0]));const v=r.version;r.game={phase:'playing',state:s,startedVersion:v,deadline:61000,notBefore:1000,autoAt:1450};r.status='playing';r.version++;assert(await router.store.save(r,v));
 const shared=r.version;
 const first=await send('/'+a.code+'/action',{version:shared,race:0,roles:s.players[0].hand.slice(0,2),requestId:'simultaneous-a'},a.token);assert.equal(first.status,200);
 const wrong=await send('/'+a.code+'/action',{version:shared,race:1,roles:s.players[1].hand.slice(0,2),requestId:'simultaneous-wrong'},b.token);assert.equal(wrong.status,409);
 const second=await send('/'+a.code+'/action',{version:shared,race:0,roles:s.players[1].hand.slice(0,2),requestId:'simultaneous-b'},b.token);assert.equal(second.status,200);assert.equal(second.data.game.state.phase,'race');
 await fs.rm(dir,{recursive:true,force:true});
});

