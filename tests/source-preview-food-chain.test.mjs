import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {restaurantOptions} from '../engine/board.mjs';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('source preview uses original Food Chain cash, legal setup, secret reserves, CEO hire and the first full round',async()=>{
 const {server,url}=await startSourcePreview({port:0,foodChainFrontendDir:'/tmp/fcm-frontend-is-optional-for-api-qa'});
 try{
  const page=await fetch(url+'/food-chain');
  assert.equal(page.status,200);assert.match(await page.text(),/<title>快餐连锁大亨/);
  const base='/api/rooms';
  async function call(path,token,body){
   const response=await fetch(url+base+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const data=await response.json();
   assert(response.ok,response.status+': '+data.error);
   return data;
  }
  const host=await call('',null,{name:'码头餐车'}),path='/'+host.code;
  assert.match(host.roomHub.number,/^\d{6}$/);
  const invite=await fetch(url+'/?room='+host.roomHub.number,{redirect:'manual'});
  assert.equal(invite.headers.get('location'),'/food-chain?room='+host.code);
  const guest=await call(path+'/join',null,{name:'松风饭店'});
  const ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  const start=await call(path+'/start',host.token,{version:ready.version});
  const seats=[host,guest],idSeat=id=>seats.find(p=>p.myId===id);
  assert.equal(start.game.mode,'fixture');
  assert(start.game.players.every(p=>p.cash===0));
  let g=start.game;
  async function act(seat,action){
   const before=await call(path,seat.token);
   return (await call(path+'/action',seat.token,{version:before.version,action})).game;
  }
  for(let i=0;i<2;i++){
   assert.equal(g.phase,'setup');
   const actor=idSeat(g.pendingPlayers[0]),player=g.players.find(p=>p.id===actor.myId);
   const pos=restaurantOptions(g,player,true)[0];
   assert(pos);
   g=await act(actor,{type:'placeRestaurant',...pos});
  }
  assert.equal(g.phase,'reserve');
  assert(g.players.every(p=>p.restaurants.length===1));
  assert.notDeepEqual(g.players[0].restaurants[0],g.players[1].restaurants[0]);
  g=await act(host,{type:'reserve',value:100});
  assert.equal(g.players.find(p=>p.id===host.myId).reserve,100);
  const side=(await call(path,guest.token)).game;
  assert.equal(side.players.find(p=>p.id===host.myId).reserve,undefined);
  g=await act(guest,{type:'reserve',value:300});
  assert.equal(g.phase,'restructure');
  await act(host,{type:'restructure',org:[]});
  g=await act(guest,{type:'restructure',org:[]});
  assert.equal(g.phase,'order');
  for(let i=0;i<2;i++)g=await act(idSeat(g.pendingPlayers[0]),{type:'order',position:i});
  assert.equal(g.phase,'work');assert.equal(g.workStep,0);
  const first=idSeat(g.pendingPlayers[0]);
  const count=g.stock.recruiting_girl;
  g=await act(first,{type:'recruit',kind:'recruiting_girl',recruiter:'ceo'});
  assert.equal(g.stock.recruiting_girl,count-1);
  assert.equal(g.players.find(p=>p.id===first.myId).employees.find(p=>p.kind==='recruiting_girl').status,'beach');
  assert(g.players.every(p=>p.cash===0));
  for(let i=0;g.phase==='work'&&i<15;i++)g=await act(idSeat(g.pendingPlayers[0]),{type:'next'});
  assert.equal(g.phase,'dinner');
  g=await act(idSeat(g.pendingPlayers[0]),{type:'resolve'});
  assert.equal(g.phase,'payday');
  for(let i=0;i<2;i++)g=await act(idSeat(g.pendingPlayers[0]),{type:'pay',fire:[]});
  assert.equal(g.phase,'marketing');assert(g.players.every(p=>p.lastSalary===0));
  g=await act(idSeat(g.pendingPlayers[0]),{type:'resolve'});
  assert.equal(g.phase,'cleanup');
  for(let i=0;i<2;i++)g=await act(idSeat(g.pendingPlayers[0]),{type:'cleanup',keep:{}});
  assert.equal(g.round,2);assert.equal(g.phase,'restructure');
  assert(g.players.every(p=>p.cash===0));
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
