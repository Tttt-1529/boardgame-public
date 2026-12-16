import test from 'node:test';
import assert from 'node:assert/strict';
import {startSourcePreview} from '../scripts/preview-source.mjs';
import {primeDinnerScenario,assertDinnerReceipt} from './source-preview-fcm-deep.fixture.mjs';

test('original Food Chain: billboard supply timing leads to first burger sale and the newly granted off-duty salary audit',async()=>{
 const {server,url}=await startSourcePreview({port:0,foodChainFrontendDir:'/tmp/qa-no-compiled-fcm-required-for-economic-test'});
 try{
  const s=await primeDinnerScenario(url);
  const seat=s.game.players.find(p=>p.id===s.seller),al=seat.employees.find(e=>e.kind==='kitchen_trainee');
  assert.equal(seat.cash,0);
  await s.act({type:'produce',employee:al.id,product:'burger'});
  assert.equal(s.game.players.find(p=>p.id===s.seller).cash,0,'production does not cost cash');
  assert.equal(s.game.players.find(p=>p.id===s.seller).inventory.burger,1);
  while(s.game.phase==='work')await s.act({type:'next'});
  await s.act({type:'resolve'});
  const {cook}=assertDinnerReceipt(s.game,s.seller,s.houseId);
  for(let k=0;k<2;k++)await s.act({type:'pay',fire:[]});
  const after=s.game.players.find(p=>p.id===s.seller);
  assert.equal(after.lastSalary,5);
  assert.equal(after.cash,10);
  assert.equal(after.employees.find(e=>e.id===cook.id).status,'beach');
  await s.act({type:'resolve'});
  for(let k=0;k<2;k++)await s.act({type:'cleanup',keep:{}});
  assert.equal(s.game.round,4);
  assert.equal(s.game.players.find(p=>p.id===s.seller).cash,10);
  assert.deepEqual(s.game.board.houses.find(h=>h.id===s.houseId).demand,['burger']);
  // Non-interactive continuation uses only real actions in the same live server room.
  // Repeated daily sales and tips drain the bank naturally; no money/round value is injected.
  for(let actions=0;actions<650&&s.game.phase!=='finished';actions++){
   const g=s.game,id=g.pendingPlayers[0],p=g.players.find(p=>p.id===id);
   let a;
   if(g.phase==='restructure'){
    const names=id===s.seller?['burger_cook','waitress','waitress']:[];
    const chosen=[];
    for(const n of names){
     const e=p.employees.find(e=>e.kind===n&&e.status!=='busy'&&!chosen.includes(e.id));
     if(e&&chosen.length<g.ceoSlots)chosen.push(e.id);
    }
    a={type:'restructure',org:chosen.map(id=>({id,parent:'ceo'}))};
   }else if(g.phase==='order')a={type:'order',position:id===s.seller?0:1};
   else if(g.phase==='work'){
    const cook=p.employees.find(e=>e.kind==='burger_cook'&&e.status==='work'&&!p.usage[e.id]);
    a=id===s.seller&&g.workStep===0&&!p.usage.ceo&&p.employees.filter(e=>e.kind==='waitress').length<2
     ?{type:'recruit',kind:'waitress',recruiter:'ceo'}
     :id===s.seller&&g.workStep===3&&cook?{type:'produce',employee:cook.id,product:'burger'}:{type:'next'};
   }else if(g.phase==='payday')a={type:'pay',fire:[]};
   else if(g.phase==='cleanup')a={type:'cleanup',keep:{}};
   else a={type:'resolve'};
   await s.act(a);
  }
  assert.equal(s.game.phase,'finished');
  assert.equal(s.game.breaks,2);
  assert.equal(s.game.winner,s.seller);
  const finished=await s.call(s.path,s.guest.token);
  const ready=await s.call(s.path+'/ready',s.guest.token,{version:finished.version,ready:true});
  const rematch=await s.call(s.path+'/rematch',s.host.token,{version:ready.version});
  assert.equal(rematch.code,s.host.code);
  assert.equal(rematch.game.phase,'setup');
  assert.equal(rematch.game.round,1);
  assert(rematch.game.players.every(p=>p.cash===0&&p.restaurants.length===0));

 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
