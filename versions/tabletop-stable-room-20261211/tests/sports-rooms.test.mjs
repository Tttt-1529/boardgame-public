import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createSportsRouter} from '../server/sports-rooms.mjs';
import {createRoomHub} from '../server/room-hub.mjs';

const mutex=()=>{
  const locks=new Map();
  return async(key,work)=>{
    const prior=locks.get(key)??Promise.resolve();
    let release;
    const ticket=new Promise(resolve=>{release=resolve;});
    locks.set(key,ticket);
    await prior;
    try{return await work();}finally{release();if(locks.get(key)===ticket)locks.delete(key);}
  };
};
async function fixture(die=()=>6){
  const directory=await mkdtemp(join(tmpdir(),'dice-rally-test-')),locked=mutex();
  let time=10_000,router,hub;
  const empty={read:async()=>null};
  const restart=async()=>{
    router=await createSportsRouter(directory,{locked,now:()=>time,die});
    hub=await createRoomHub(directory,{stores:{sports:router.store,regular:empty,social:empty,richman:empty},locked});
  };
  await restart();
  async function use(endpoint,body,token){
    const request=new Request('https://local.invalid'+endpoint,{
      method:body?'POST':'GET',
      headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
      ...(body?{body:JSON.stringify(body)}:{}),
    });
    const response=await hub.handle(request,router.handle);
    return {...await response.json(),http:response.status};
  }
  const api='/api/sports';
  const create=name=>use(api,{name});
  const joinRoom=(code,name)=>use(api+'/'+code+'/join',{name});
  const view=(code,token)=>use(api+'/'+code,undefined,token);
  const act=(room,token,op,body={},id=randomUUID())=>use(api+'/'+room.code+'/'+op,{version:room.version,requestId:id,...body},token);
  const tick=async(code,ms)=>{time+=ms;await locked(code,()=>router.advance(code));};
  return {restart,use,create,joinRoom,view,act,tick};
}

test('numeric entrance and credentials remain bound to seats after reopening the store',async()=>{
  const f=await fixture(),a=await f.create('一号'),b=await f.joinRoom(a.code,'二号');
  assert.equal(a.http,201);assert.equal(b.http,200);
  assert.match(a.roomHub.number,/^\d{6}$/);
  assert.equal(b.roomHub.number,a.roomHub.number);
  assert.equal((await f.view(a.code,'a'.repeat(48))).http,403);
  assert(!JSON.stringify(b).includes('tokenHash'));
  await f.restart();
  assert.equal((await f.use('/api/room-hub/resolve?code='+a.roomHub.number)).path,'/sports?room='+a.code);
  assert.equal((await f.view(a.code,a.token)).myId,a.myId);
  assert.equal((await f.view(b.code,b.token)).myId,b.myId);
});
test('host permissions, readiness, idempotent actions and lobby transfer',async()=>{
  const f=await fixture(),a=await f.create('房主'),b=await f.joinRoom(a.code,'队友');
  assert.equal((await f.act(b,b.token,'start')).http,403);
  assert.equal((await f.act(b,a.token,'start')).http,409);
  const id=randomUUID();
  const ready=await f.act(b,b.token,'ready',{ready:true},id);
  const duplicate=await f.act(b,b.token,'ready',{ready:true},id);
  assert.equal(ready.version,duplicate.version);
  assert.equal((await f.act(b,b.token,'ready',{ready:false},id)).http,409);
  const left=await f.act(ready,a.token,'leave');
  assert.equal(left.host,b.myId);assert.equal(left.seats.length,1);
  assert.equal((await f.act(left,b.token,'leave')).status,'closed');
  assert.equal((await f.use('/api/room-hub/resolve?code='+a.roomHub.number)).http,404);
});
test('shared game runs three heats, protects the active player, and saves during motion',async()=>{
  const f=await fixture(),a=await f.create('第一位'),b=await f.joinRoom(a.code,'第二位');
  const ready=await f.act(b,b.token,'ready',{ready:true});
  let state=await f.act(ready,a.token,'start');
  assert.equal(state.http,200);assert.equal(state.seats.length,4);
  assert.equal(state.seats.filter(seat=>seat.ai).length,2);
  assert.equal((await f.act(state,a.token,'kick',{target:b.myId})).http,409);
  assert.equal((await f.joinRoom(a.code,'第三位')).http,409);
  assert.equal(state.roomHub.canSwitch,false);
  for(let i=0;i<12;i++)await f.tick(a.code,61_000);
  state=await f.view(a.code,a.token);
  assert.equal(state.game.cup.phase,'play');
  const active=state.seats[state.game.cup.turn];
  const foreign=active.id===a.myId?b.token:a.token;
  assert.equal((await f.act(state,foreign,'action',{action:'roll'})).http,409);
  await f.tick(a.code,61_000);
  const rolled=await f.view(a.code,a.token);
  assert.equal(rolled.game.die,6);assert.equal(rolled.game.motion.kind,'dice');
  await f.restart();
  assert.deepEqual((await f.view(a.code,b.token)).game,rolled.game);
  await f.tick(a.code,61_000);
  state=await f.view(a.code,a.token);
  assert.equal(state.game.action,'choose');
  const peerAway=await f.act(state,b.token,'leave');
  assert(peerAway.membership.away);assert.equal(peerAway.seats.length,4);
  assert.equal((await f.act(peerAway,b.token,'action',{action:'move',skill:false})).http,409);
  assert(!(await f.act(peerAway,b.token,'resume')).membership.away);
  for(let step=0;step<420&&state.status!=='finished';step++){
    await f.tick(a.code,61_000);
    state=await f.view(a.code,a.token);
  }
  assert.equal(state.status,'finished');assert.equal(state.game.cup.course,2);
  assert.equal(state.game.cup.teams.reduce((sum,team)=>sum+team.points,0),39);
  assert(state.roomHub.canSwitch);
  assert.equal((await f.act(state,a.token,'rematch')).http,409);
  const guest=await f.view(a.code,b.token);
  const againReady=await f.act(guest,b.token,'ready',{ready:true});
  assert.equal((await f.act(againReady,a.token,'rematch')).status,'playing');
});



test('expanded rooms save authenticated guesses and rerolls without accepting duplicate or forged dice',async()=>{
  const values=[2,1,3],f=await fixture(()=>values.shift());
  const host=await f.create('主持'),people=[host];
  for(let i=1;i<4;i++)people.push(await f.joinRoom(host.code,'队员'+i));
  let state=people.at(-1);
  for(const p of people.slice(1))state=await f.act(state,p.token,'ready',{ready:true});
  state=await f.act(state,host.token,'start',{expandedRoster:true});
  assert.equal(state.game.cup.roster.length,14);
  const token=id=>people.find(p=>p.myId===state.seats[id].id).token;
  let at=0;
  for(const [index,role] of [8,9,10,11,12,13,4,0].entries()){
    state=await f.act(state,token([0,1,2,3,3,2,1,0][index]),'action',{action:'draft',role});
    assert.equal(state.http,200,state.error);at++;
  }
  assert.equal(at,8);
  for(const [index,role] of [8,9,10,11].entries()){
    state=await f.act(state,token(index),'action',{action:'dispatch',role});
    assert.equal(state.http,200,state.error);
  }
  assert.equal((await f.act(state,token(0),'action',{action:'roll',guess:'odd'})).http,409);
  state=await f.act(state,token(0),'action',{action:'roll',die:6});
  assert.equal(state.game.die,2);
  await f.tick(host.code,900);
  state=await f.view(host.code,token(0));
  state=await f.act(state,token(0),'action',{action:'reroll'});
  assert.equal(state.game.die,1);
  await f.restart();
  assert.equal((await f.view(host.code,token(1))).game.rollPower,'reroll');
  await f.tick(host.code,900);
  state=await f.view(host.code,token(0));
  assert.equal((await f.act(state,token(0),'action',{action:'reroll'})).http,409);
  state=await f.act(state,token(0),'action',{action:'move',skill:false});
  assert.equal(state.game.cup.teams[0].position,2);
  await f.tick(host.code,10000);
  state=await f.view(host.code,token(1));
  state=await f.act(state,token(1),'action',{action:'roll',guess:'odd'});
  assert.equal(state.game.rollPower,'odd');assert.equal(state.game.die,3);
  await f.tick(host.code,900);
  state=await f.view(host.code,token(1));
  const answer=await f.act(state,token(1),'action',{action:'move',skill:false,guess:'even'});
  assert.equal(answer.game.lastMove.rollPower,'odd');
  assert.equal(answer.game.cup.teams[1].position,6);
  assert(answer.game.cup.teams[1].used);
});

test('new timing rooms persist a second reroll, deliver an actual extra turn, and skip a tripped main move',async()=>{
  const rolls=[6,1,2,4,2,2,6,4,4];
  let rolled=0;
  const f=await fixture(()=>{assert(rolled<rolls.length);return rolls[rolled++];});
  const host=await f.create('房主'),people=[host];
  for(let i=1;i<4;i++)people.push(await f.joinRoom(host.code,'选手'+i));
  let state=people.at(-1);
  for(const person of people.slice(1))state=await f.act(state,person.token,'ready',{ready:true});
  state=await f.act(state,host.token,'start',{expandedRoster:true,skillTiming:2});
  assert.equal(state.game.cup.skillTiming,2);
  const token=index=>people.find(p=>p.myId===state.seats[index].id).token;
  const doAction=async(index,action,body={})=>{
    state=await f.act(state,token(index),'action',{action,...body});
    assert.equal(state.http,200,state.error);
  };
  const closeMotion=async()=>{
    await f.tick(host.code,20000);
    state=await f.view(host.code,host.token);
  };
  for(const [i,role] of [8,9,13,12,7,6,5,4].entries())await doAction([0,1,2,3,3,2,1,0][i],'draft',{role});
  for(const [i,role] of [8,9,13,12].entries())await doAction(i,'dispatch',{role});
  await doAction(0,'roll');assert.equal(state.game.die,6);
  await closeMotion();
  await doAction(0,'reroll');assert.equal(state.game.die,1);
  await closeMotion();
  await doAction(0,'reroll');assert.equal(state.game.die,2);
  await f.restart();await closeMotion();
  assert.equal(state.game.rerolls,2);
  assert.equal((await f.act(state,token(0),'action',{action:'reroll'})).http,409);
  await doAction(0,'move',{skill:false});
  assert.equal(state.game.cup.teams[3].position,0);
  await closeMotion();
  await doAction(1,'roll',{guess:4});await closeMotion();
  await doAction(1,'move',{skill:false});await closeMotion();
  assert.equal(state.game.cup.turn,1);
  assert.equal(state.game.cup.teams[1].position,4);
  await doAction(1,'roll',{guess:3});await closeMotion();
  await doAction(1,'move',{skill:false});await closeMotion();
  assert.equal(state.game.cup.turn,2);

  await doAction(2,'roll');await closeMotion();
  await doAction(2,'move',{skill:true});
  assert(state.game.cup.teams[2].tripped);
  await closeMotion();
  for(const next of [3,0,1]){
    await doAction(next,'roll');await closeMotion();
    await doAction(next,'move',{skill:false});await closeMotion();
  }
  assert.equal(state.game.cup.turn,2);
  assert.equal((await f.act(state,token(2),'action',{action:'roll'})).http,409);
  const previousDice=rolled;
  await closeMotion();
  assert.equal(rolled,previousDice);
  assert(state.game.lastMove.recovered);assert.equal(state.game.lastMove.die,null);
  assert.equal(state.game.cup.turn,3);assert(!state.game.cup.teams[2].tripped);
});

test('expanded eighteen-character rooms authenticate fixed-step and atomic no-roll swaps',async()=>{
  let rolls=0;
  const f=await fixture(()=>{rolls++;return 1;});
  const host=await f.create('主持'),people=[host];
  for(let i=1;i<4;i++)people.push(await f.joinRoom(host.code,'队员'+i));
  let state=people.at(-1);
  for(const p of people.slice(1))state=await f.act(state,p.token,'ready',{ready:true});
  state=await f.act(state,host.token,'start',{expandedRoster:true,skillTiming:3});
  assert.equal(state.game.cup.roster.length,18);
  const token=index=>people.find(p=>p.myId===state.seats[index].id).token;
  const submit=async(index,action,body={})=>{
    state=await f.act(state,token(index),'action',{action,...body});
    assert.equal(state.http,200,state.error);
  };
  const advance=async()=>{
    await f.tick(host.code,10000);
    state=await f.view(host.code,host.token);
  };
  for(const [i,id] of [14,15,16,17,13,12,11,10].entries())await submit([0,1,2,3,3,2,1,0][i],'draft',{role:id});
  for(const [i,id] of [14,15,16,17].entries())await submit(i,'dispatch',{role:id});
  assert.equal((await f.act(state,token(1),'action',{action:'fixed'})).http,409);
  await submit(0,'fixed');assert.equal(rolls,0);
  assert.equal(state.game.cup.teams[0].position,4);
  assert.equal(state.game.lastMove.die,null);assert.equal(state.game.lastMove.maneuver,'fixed');
  await advance();
  assert.equal((await f.act(state,token(1),'action',{action:'swap',target:1})).http,409);
  await submit(1,'swap',{target:0});
  assert.equal(state.game.motion.events[0].kind,'swap');
  assert.deepEqual(state.game.cup.teams.slice(0,2).map(p=>p.position),[0,4]);
  await f.restart();
  assert.deepEqual((await f.view(host.code,token(2))).game.motion,state.game.motion);
  await advance();
  await submit(2,'roll');await advance();
  await submit(2,'move',{skill:false});assert.equal(rolls,1);
  assert.equal(state.game.cup.teams[3].position,2);
});

test('36-racer rooms save the expanded roster and authenticate a stopwatch extra turn',async()=>{
  const f=await fixture(()=>6),host=await f.create('队长'),people=[host];
  for(let i=1;i<4;i++)people.push(await f.joinRoom(host.code,'队友'+i));
  let state=people.at(-1);
  for(const p of people.slice(1))state=await f.act(state,p.token,'ready',{ready:true});
  state=await f.act(state,host.token,'start',{expandedRoster:true,skillTiming:4});
  assert.equal(state.game.cup.roster.length,36);
  assert.equal(state.game.cup.skillTiming,4);
  const token=index=>people.find(p=>p.myId===state.seats[index].id).token;
  const submit=async(index,action,input={})=>{
    state=await f.act(state,token(index),'action',{action,...input});
    assert.equal(state.http,200,state.error);
  };
  const advance=async()=>{
    await f.tick(host.code,10000);
    state=await f.view(host.code,host.token);
  };
  for(const [i,id] of [23,12,35,28,32,30,24,18].entries())await submit([0,1,2,3,3,2,1,0][i],'draft',{role:id});
  for(const [i,id] of [23,12,35,28].entries())await submit(i,'dispatch',{role:id});
  await submit(0,'roll');await advance();
  await submit(0,'move',{skill:true});
  assert.equal(state.game.cup.teams[1].position,2);
  assert.equal(state.game.cup.teams[0].position,3);
  assert.equal(state.game.cup.turn,0);
  await f.restart();await advance();
  assert.equal(state.game.cup.roster.length,36);
  await submit(0,'roll');await advance();
  assert.equal((await f.act(state,token(0),'action',{action:'move',skill:true})).http,409);
  await submit(0,'move',{skill:false});
  assert.equal(state.game.cup.turn,1);
});

test('new-room mole move accepts two and rejects three even after reconnect',async()=>{
  const values=[2,3,3,3,3],f=await fixture(()=>values.shift());
  const host=await f.create('主持'),people=[host];
  for(let i=1;i<4;i++)people.push(await f.joinRoom(host.code,'队友'+i));
  let state=people.at(-1);
  for(const p of people.slice(1))state=await f.act(state,p.token,'ready',{ready:true});
  state=await f.act(state,host.token,'start',{expandedRoster:true,skillTiming:5});
  assert.equal(state.game.cup.roster.length,36);assert.equal(state.game.cup.skillTiming,5);
  const token=index=>people.find(p=>p.myId===state.seats[index].id).token;
  const submit=async(index,action,input={})=>{
    state=await f.act(state,token(index),'action',{action,...input});
    assert.equal(state.http,200,state.error);
  };
  const advance=async()=>{
    await f.tick(host.code,10000);
    state=await f.view(host.code,host.token);
  };
  for(const [i,id] of [3,0,1,2,4,5,6,7].entries())await submit([0,1,2,3,3,2,1,0][i],'draft',{role:id});
  for(const [i,id] of [3,0,1,2].entries())await submit(i,'dispatch',{role:id});
  await submit(0,'roll');await advance();
  await submit(0,'move',{skill:true});
  assert.equal(state.game.cup.teams[0].position,4);
  await f.restart();await advance();
  for(const i of [1,2,3]){
    await submit(i,'roll');await advance();
    await submit(i,'move',{skill:false});await advance();
  }
  await submit(0,'roll');await advance();
  assert.equal(state.game.die,3);
  assert.equal((await f.act(state,token(0),'action',{action:'move',skill:true})).http,409);
  await submit(0,'move',{skill:false});
  assert.equal(state.game.cup.teams[0].position,7);
});
