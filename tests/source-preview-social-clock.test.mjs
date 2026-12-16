import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createSocialRouter} from '../social/server-v2.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';

test('the original Werewords room gates identity cards and night clues by its clock and real seat',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'a2-social-clock-'));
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
   const res=await withRoomMembership(req,social.store,'social',(store,r)=>social.handle(r));
   return{status:res.status,data:await res.json()};
  }
  const host=await use('',{kind:'werewords',name:'灯塔'});
  assert.equal(host.status,201);
  const r='/'+host.data.code,players=[host.data];
  let version=host.data.version;
  for(const name of ['邮局','贝壳','云栈']){
   const p=await use(r+'/join',{name});
   assert.equal(p.status,200);
   players.push(p.data);version=p.data.version;
  }
  for(const p of players.slice(1)){
   const ready=await use(r+'/ready',{version,ready:true},p.token);
   assert.equal(ready.status,200);
   version=ready.data.version;
  }
  const start=await use(r+'/start',{version},host.data.token);
  assert.equal(start.status,200);
  const g=start.data.game,{flipAt,until}=g.roleDeal;
  assert.equal(g.phase,'deal-roles');
  assert.equal(g.myRole,undefined);
  assert(g.players.every(p=>p.role===undefined));
  assert.equal((await use(r+'/action',{version:start.data.version,action:{type:'ack'}},host.data.token)).status,400);
  now=flipAt;
  const flipped=await Promise.all(players.map(p=>use(r,null,p.token)));
  assert(flipped.every(x=>x.status===200&&x.data.game.myRole&&x.data.game.players.every(p=>p.role===undefined)));
  now=until;
  const ready=await use(r,null,host.data.token);
  assert.equal(ready.data.game.phase,'mayor-setup');
  const mayor=flipped.find(p=>p.data.game.myRole==='mayor').data;
  const seer=flipped.find(p=>p.data.game.myRole==='wordseer').data;
  const normal=flipped.find(p=>p.data.game.myRole==='villager').data;
  const keep=await use(r+'/action',{version:ready.data.version,action:{type:'keep-mayor'}},mayor.token??players.find(p=>p.myId===mayor.myId).token);
  assert.equal(keep.status,200);
  const word='雾港邮局',mayorToken=players.find(p=>p.myId===mayor.myId).token;
  const choose=await use(r+'/action',{version:keep.data.version,action:{type:'word',word}},mayorToken);
  assert.equal(choose.status,200);
  assert.equal(choose.data.game.nightCue.step,'dark');
  now=choose.data.game.deadline;
  await use(r,null,mayorToken);
  const authoritative=await social.store.read(host.data.code);
  const see=authoritative.game.wordNight.windows.find(x=>x.id==='seer');
  now=see.opens;
  const seerView=await use(r,null,players.find(p=>p.myId===seer.myId).token);
  const normalView=await use(r,null,players.find(p=>p.myId===normal.myId).token);
  assert.equal(seerView.data.game.nightClue.text,word);
  assert.equal(normalView.data.game.nightClue,undefined);
  assert.equal(normalView.data.game.word,undefined);
  assert.equal(seerView.data.game.canSpeak,false);
  assert.equal(normalView.data.game.canSpeak,false);
 }finally{Date.now=oldNow;social.close();await rm(dir,{recursive:true,force:true});}
});
