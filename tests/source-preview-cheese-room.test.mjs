import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createSocialRouter} from '../social/server-v2.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';

test('original Cheese Thief four-seat room keeps rolls and night evidence private and resolves the vote',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'a2-cheese-clock-'));
 const social=createSocialRouter(dir),oldNow=Date.now;
 let now=oldNow();
 Date.now=()=>now;
 try{
  async function use(path,body,token){
   const r=new Request('http://localhost/api/social'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const response=await withRoomMembership(r,social.store,'social',(store,req)=>social.handle(req));
   const data=await response.json();
   assert(response.ok,response.status+': '+data.error);
   return data;
  }
  const host=await use('',{kind:'cheese-thief',name:'茶壶'}),path='/'+host.code,people=[host];
  let v=host.version;
  for(const name of ['板栗','玛芬','风铃']){
   const p=await use(path+'/join',{name});people.push(p);v=p.version;
  }
  for(const p of people.slice(1))v=(await use(path+'/ready',{version:v,ready:true},p.token)).version;
  const begun=await use(path+'/start',{version:v},host.token);
  assert.equal(begun.game.phase,'deal-roles');
  const get=seat=>use(path,null,seat.token);
  const act=async(seat,action)=>{
   const before=await get(seat);
   return use(path+'/action',{version:before.version,actionEpoch:before.game.actionEpoch,action},seat.token);
  };
  const raw=()=>social.store.read(host.code);
  const tick=async()=>{
   const room=await raw();
   assert(Number.isFinite(room.game.deadline),room.game.phase);
   now=Math.max(now,room.game.deadline);
   await get(host);
  };
  await tick();
  assert.equal((await get(host)).game.phase,'cheese-roll');
  for(const seat of people)await act(seat,{type:'roll-dice'});
  for(const seat of people){
   const view=(await get(seat)).game;
   assert.deepEqual(view.dice,[]);
   assert(view.players.every(p=>p.dice===undefined));
  }
  now+=1600;
  for(const seat of people){
   const info=(await get(seat)).game;
   assert.equal(info.dice.length,2);
   assert(info.dice.every(d=>d>=1&&d<=6));
   if(info.cheeseStage.canChoose)await act(seat,{type:'choose-wake',hour:info.dice[0]});
  }
  assert.equal((await get(host)).game.phase,'cheese-dice');
  for(let i=0;i<3;i++)await tick();
  let state=(await raw()).game;
  const owner=state.players.find(p=>p.role==='thief');
  const thief=people.find(p=>p.myId===owner.id);
  for(let i=0;i<20&&!(state.phase==='night'&&owner.wake.includes(state.hour));i++){
   await tick();state=(await raw()).game;
  }
  assert.equal(state.phase,'night');
  const stolen=await act(thief,{type:'steal'});
  assert(stolen.game.cheeseStage.grab);
  for(const p of state.players.filter(p=>!p.wake.includes(state.hour))){
   const view=(await get(people.find(x=>x.myId===p.id))).game;
   assert.equal(view.cheeseStage.grab,undefined);
   assert.equal(view.awakePlayers,undefined);
   assert.equal(view.canSpeak,false);
  }
  while((await raw()).game.phase!=='cheese-recruit')await tick();
  const follower=people.find(p=>p!==thief),outsider=people.find(p=>p!==thief&&p!==follower);
  assert.equal((await get(outsider)).game.cheeseStage.canRecruit,undefined);
  const chatted=await act(thief,{type:'choose-partner',target:follower.myId});
  assert.equal(chatted.game.phase,'cheese-chat');
  assert.equal((await get(follower)).game.cheeseStage.talking,true);
  assert.equal((await get(outsider)).game.cheeseStage.talking,undefined);
  for(let n=0;n<22&&(await raw()).game.phase!=='accuse';n++)await tick();
  assert.equal((await raw()).game.phase,'accuse');
  for(const seat of people)await act(seat,{type:'target',target:seat===thief?follower.myId:thief.myId});
  for(let i=0;i<6&&(await raw()).game.phase!=='finished';i++)await tick();
  const final=(await get(host)).game;
  assert.equal(final.phase,'finished');
  assert(!final.winners.includes(thief.myId));
 }finally{Date.now=oldNow;social.close();await rm(dir,{recursive:true,force:true});}
});
