import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {restaurantOptions,campaignOptions,campaignHouses,campaignShape,chainDistance,restaurantCells} from '../engine/board.mjs';
import {wages} from '../engine/rules/payroll.mjs';

// Only normal HTTP actions build this synthetic two-chain rehearsal; no injection of live state.
export async function primeDinnerScenario(url){
 async function call(path,token,body){
  const response=await fetch(url+'/api/rooms'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
  const data=await response.json();
  if(!response.ok)throw Error(response.status+': '+data.error);
  return data;
 }
 const host=await call('',null,{name:'码头汉堡'}),path='/'+host.code,guest=await call(path+'/join',null,{name:'河湾饭店'});
 const prepared=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
 let g=(await call(path+'/start',host.token,{version:prepared.version})).game;
 const seats=[host,guest];
 const idSeat=id=>seats.find(s=>s.myId===id);
 const player=id=>g.players.find(p=>p.id===id);
 let seller=g.pendingPlayers[0],houseId=null,advertisement;
 const deliveryAudit=[];
 async function act(action){
  const active=idSeat(g.pendingPlayers[0]);assert(active);
  const state=await call(path,active.token);
  g=(await call(path+'/action',active.token,{version:state.version,action})).game;
  return g;
 }
 // Pick a genuinely legal location whose later billboard reaches exactly one road-connected house.
 const openings=restaurantOptions(g,player(seller),true);
 let opening;
 for(const r of openings){
  const projectedRestaurant={x:r.x,y:r.y,door:r.door,id:'test-plan',open:true};
  const projectedPlayer={...player(seller),restaurants:[projectedRestaurant]};
  const projected={...g,players:g.players.map(p=>p.id===seller?projectedPlayer:p)};
  for(const opt of campaignOptions(projected,projectedPlayer,{kind:'marketing_trainee'},{fast:true})){
   const tile=projected.marketingSupply.find(t=>t.id===opt.tileId);
   const addresses=campaignHouses(g.board,campaignShape(tile,opt));
   if(addresses.length===1&&!addresses[0].garden&&Number.isFinite(chainDistance(projected,projectedPlayer,addresses[0].cells))){
    opening=r;advertisement=opt;houseId=addresses[0].id;break;
   }
  }
  if(opening)break;
 }
 assert(opening,'board exposes a genuinely legal first burger route');
 await act({type:'placeRestaurant',...opening});
 const adTile=g.marketingSupply.find(t=>t.id===advertisement.tileId);
 const protectedCells=new Set(campaignShape(adTile,advertisement).cells.map(c=>c.join(',')));
 const second=restaurantOptions(g,player(g.pendingPlayers[0]),true).find(r=>restaurantCells(r).every(c=>!protectedCells.has(c.join(','))));
 assert(second,'second proper restaurant does not coincidentally block rehearsal billboard');
 await act({type:'placeRestaurant',...second});
 for(let n=0;n<2;n++)await act({type:'reserve',value:100});
 async function startWork(scheduled){
  for(let i=0;i<2;i++){
   const p=player(g.pendingPlayers[0]);
   const selected=p.id===seller?p.employees.filter(e=>scheduled.includes(e.kind)&&e.status!=='busy'):[];
   await act({type:'restructure',org:selected.map(e=>({id:e.id,parent:'ceo'}))});
  }
  for(let i=0;i<2;i++)await act({type:'order',position:g.pendingPlayers[0]===seller?0:1});
  assert.equal(g.phase,'work');assert.equal(g.pendingPlayers[0],seller);
 }
 async function finishRound(requireReceipt){
  while(g.phase==='work')await act({type:'next'});
  assert.equal(g.phase,'dinner');
  await act({type:'resolve'});
  deliveryAudit.push(g.lastDinnerAudit);
  if(requireReceipt)await requireReceipt(g);
  assert.equal(g.phase,'payday');
  for(let k=0;k<2;k++)await act({type:'pay',fire:[]});
  assert.equal(g.phase,'marketing');
  await act({type:'resolve'});
  assert.equal(g.phase,'cleanup');
  for(let k=0;k<2;k++)await act({type:'cleanup',keep:{}});
 }
 await startWork([]);
 await act({type:'recruit',kind:'marketing_trainee',recruiter:'ceo'});
 await finishRound(state=>assert.equal(state.lastDinner[seller],0));
 assert.equal(g.round,2);
 await startWork(['marketing_trainee']);
 await act({type:'recruit',kind:'kitchen_trainee',recruiter:'ceo'});
 await act({type:'next'});await act({type:'next'});
 const marketer=player(seller).employees.find(e=>e.kind==='marketing_trainee');
 assert(campaignOptions(g,player(seller),marketer).some(o=>o.tileId===advertisement.tileId&&o.x===advertisement.x&&o.y===advertisement.y&&o.rotate===advertisement.rotate),
  'same route has survived the other chain’s legitimate placement');
 await act({type:'campaign',employee:marketer.id,product:'burger',duration:2,...advertisement});
 assert.equal(player(seller).employees.find(e=>e.id===marketer.id).status,'busy');
 assert.equal(g.campaigns[0].eternal,true,'first billboard milestone is a distinct rules effect');
 await finishRound(state=>{
  assert.equal(state.lastDinner[seller],0);
  assert.deepEqual(state.board.houses.find(h=>h.id===houseId).demand,[]);
 });
 assert.equal(g.round,3);
 assert.deepEqual(g.board.houses.find(h=>h.id===houseId).demand,['burger']);
 await startWork(['kitchen_trainee']);
 await act({type:'next'});await act({type:'next'});await act({type:'next'});
 assert.equal(g.pendingPlayers[0],seller);
 assert.equal(g.workStep,3);
 return {host,guest,seats,seller,houseId,idSeat,advertisement,deliveryAudit,act,call,path,get game(){return g;}};
}
export function assertDinnerReceipt(g,seller,houseId){
 assert.equal(g.phase,'payday');
 const receipt=g.lastDinnerAudit.houses.find(h=>h.houseId===houseId);
 assert(receipt);
 assert.equal(receipt.winner,seller);
 assert.equal(receipt.income,15);
 assert.equal(receipt.offers.find(o=>o.playerId===seller).unitPrice,10);
 assert.deepEqual(receipt.demand,['burger']);
 const chain=g.players.find(p=>p.id===seller);
 assert.equal(chain.inventory.burger,0);
 assert.equal(chain.lastIncome,15);
 const cook=chain.employees.find(e=>e.kind==='burger_cook');
 assert(cook&&cook.status==='beach','first production hires a paid cook who has not played');
 assert.equal(wages(g,chain),5);
 return {receipt,cook};
}
