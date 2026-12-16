import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createRoomHub} from '../server/room-hub.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';
import {createSocialRouter} from '../social/server-v2.mjs';
import {createRoomVoice} from '../public/room-voice.mjs';

test('An opted-in blind audience and fresh role-deal preserve their normal separate views before and after rematch',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'a2-view-recovery-')),social=createSocialRouter(dir);
 const empty={read:async()=>null};
 const hub=await createRoomHub(dir,{stores:{regular:empty,social:social.store,richman:empty},locked:(_,run)=>run()});
 const clock=Date.now;let now=clock();
 Date.now=()=>now;
 try{
  const dispatch=request=>withRoomMembership(request,social.store,'social',(_s,r)=>social.handle(r));
  async function http(path,token,body,status=200){
   const r=await hub.handle(new Request('http://127.0.0.1'+path,{
    method:body?'POST':'GET',
    headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{}),
   }),dispatch);
   const p=await r.json();assert.equal(r.status,status,JSON.stringify(p));return p;
  }
  const host=await http('/api/social',null,{name:'灯塔',kind:'werewords'},201);
  const path='/api/social/'+host.code,num=host.roomHub.number,actors=[host];let room=host;
  const audience=(token,op='',body)=>http('/api/room-hub/audience'+(op?'/'+op:'')+'?number='+num,token,body);
  for(const name of ['邮局','圆月','礁石']){room=await http(path+'/join',null,{name});actors.push(room);}
  await audience(host.token,'mode',{mode:'blind'});
  for(const actor of actors.slice(1))room=await http(path+'/ready',actor.token,{version:room.version,ready:true});
  const captureId=randomUUID();
  await http(path+'/voice-state',host.token,{action:'open',channel:'lobby',captureId});
  const inLobby=await http(path,host.token);
  assert.equal(inLobby.voice.channel,'lobby');assert.equal(inLobby.voice.activity.length,1);
  let next=await http(path+'/start',host.token,{version:room.version});
  const watcher=(await http(path+'/join',null,{name:'闭眼观众'},409)).spectator;
  const checkWatch=async()=>{
   const view=await audience(watcher.token);
   assert.equal(view.watching,true);assert.equal(view.audience.mode,'blind');
   assert.equal(view.state.phase,'deal-roles');
   assert(view.state.players.every(p=>!('role' in p)&&!('hand' in p)&&!('dice' in p)));
   assert(!('myRole' in view.state));
   const asHost=await audience(host.token);
   assert.equal(asHost.watching,false);assert.equal(asHost.state,null);
  };
  const checkDeal=async game=>{
   assert.equal(game.phase,'deal-roles');
   assert(game.knowledge.length===0);
   await checkWatch();
   for(const actor of actors){
    const view=await http(path,actor.token);
    assert(!('myRole' in view.game));
    assert.equal(view.voice.activity.length,0);
   }
   now=game.roleDeal.flipAt;
   for(const actor of actors){
    const view=await http(path,actor.token);
    assert.equal(view.myId,actor.myId);
    assert(view.game.myRole);
    assert(view.game.players.every(p=>!('role' in p)));
   }
   await checkWatch();
  };
  await checkDeal(next.game);
  const oldGame=next.game.createdAt;
  // Isolate the next-deal contract at a trusted table-end test fixture; C21's full
  // real-timer browser covers the end-to-end match itself.
  const settled=await social.store.read(host.code),previous=settled.version++;
  settled.game.phase='finished';settled.game.winner='good';
  for(const seat of settled.seats)seat.ready=false;
  assert(await social.store.save(settled,previous));
  room=await http(path,host.token);
  for(const actor of actors.slice(1))room=await http(path+'/ready',actor.token,{version:room.version,ready:true,readyForMatch:oldGame});
  room=await http(path+'/again',host.token,{version:room.version});now++;
  next=await http(path+'/start',host.token,{version:room.version});
  assert(next.game.createdAt>oldGame);
  assert.equal(next.roomHub.number,num);
  await checkDeal(next.game);
 }finally{Date.now=clock;await hub.close();social.close();await rm(dir,{recursive:true,force:true});}
});

test('A normal seat/room update releases an opening media request without sending any audio',async()=>{
 const previous=Object.getOwnPropertyDescriptors(globalThis);
 const window=new EventTarget();
 const children=[];
 class Node {
  constructor(){this.dataset={};this.attrs=new Map();}
  setAttribute(k,v){this.attrs.set(k,v);}
  append(...items){children.push(...items);}
  remove(){}
 }
 let resolveMedia,deviceRequests=0,network=0,stops=0,recorder=0;
 const set=(k,value)=>Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 try{
  window.MediaRecorder={isTypeSupported:()=>true};
  set('window',window);set('document',{createElement:()=>new Node()});
  set('navigator',{mediaDevices:{getUserMedia:()=>{deviceRequests++;return new Promise(resolve=>{resolveMedia=resolve;});}}});
  set('MediaRecorder',class{constructor(){recorder++;}});
  const voice=createRoomVoice(async()=>{network++;return Response.json({seq:0,chunks:[]});});
  try{
   const sameRoom={number:'123456',game:'splendor',revision:3};
   voice.update(sameRoom,'original-local-seat');
   const microphone=children.find(n=>n.dataset.voiceControl==='microphone');
   const opened=microphone.onclick();
   assert.equal(deviceRequests,1);
   voice.update(sameRoom,'another-local-seat');
   resolveMedia({getTracks:()=>[{stop(){stops++;}}],getAudioTracks:()=>[]});
   await opened;
   assert.equal(stops,1);
   assert.equal(recorder,0);
   assert.equal(network,0);
   assert.equal(microphone.attrs.get('aria-pressed'),'false');
  }finally{voice.close();}
 }finally{
  for(const key of ['window','document','navigator','MediaRecorder']){
   if(previous[key])Object.defineProperty(globalThis,key,previous[key]);
   else delete globalThis[key];
  }
 }
});
