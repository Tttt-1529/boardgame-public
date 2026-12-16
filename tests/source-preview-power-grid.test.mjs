import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {actor,actualMarket,buildCost} from '../engine/power-grid/game.mjs';
import {PLANTS} from '../engine/power-grid/data.mjs';
import {mapData} from '../engine/power-grid/maps.mjs';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('local Power Grid is opt-in and the original route completes a full classic round through the auction, fuel, construction and income',async()=>{
 async function preview(options,run){
  const {server,url}=await startSourcePreview({port:0,...options});
  try{await run(url);}finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
 }
 await preview({},async url=>{
  assert.equal((await fetch(url+'/power-grid')).status,404);
  assert.equal((await fetch(url+'/api/power-grid')).status,404);
 });
 await preview({powerGridFrontendDir:'/tmp/power-grid-no-generated-assets-for-rule-test',foodChainFrontendDir:'/tmp/food-chain-no-generated-assets-for-rule-test'},async url=>{
  const page=await fetch(url+'/power-grid');
  assert.equal(page.status,200);
  assert.match(await page.text(),/<title>电力公司/);
  const get=async(path,token,body)=>{
   const response=await fetch(url+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   return {status:response.status,data:await response.json()};
  };
  async function call(path,token,body){
   const {status,data}=await get(path,token,body);
   assert(status<300,status+': '+data.error);
   return data;
  }
  const restaurant=await call('/api/rooms',null,{name:'午餐公司'});
  const host=await call('/api/power-grid',null,{name:'灯塔电业'}),path='/api/power-grid/'+host.code;
  assert.match(host.roomHub.number,/^\d{6}$/);
  assert.notEqual(host.roomHub.number,restaurant.roomHub.number);
  for(const invite of [host.roomHub.number,host.code]){
   const response=await fetch(url+'/?room='+invite,{redirect:'manual'});
   assert.equal(response.headers.get('location'),'/power-grid?room='+host.code);
  }
  const guest=await call(path+'/join',null,{name:'松风能源'});
  const next=await get(path+'/start',host.token,{version:guest.version,map:'germany'});
  assert.equal(next.status,409,'guest needs to be ready');
  const ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  const start=await call(path+'/start',host.token,{version:ready.version,map:'germany'});
  const seats=[host,guest];
  let g=start.game;
  async function act(action){
   const seat=seats.find(s=>s.myId===actor(g));
   assert(seat,'known current human');
   const view=await call(path,seat.token);
   assert.equal(view.game.phase,g.phase);
   g=(await call(path+'/action',seat.token,{version:view.version,action})).game;
  }
  const first=actualMarket(g)[0];
  await act({type:'auction',plant:first,amount:first});
  await act({type:'bid',amount:first+1});
  await act({type:'pass'});
  assert(g.players.some(p=>p.plants[0]===first&&p.cash===50-first-1));
  await act({type:'auction',plant:actualMarket(g)[0]});
  assert.equal(g.phase,'resources');
  for(let j=0;j<2;j++){
   const p=g.players.find(p=>p.id===actor(g)),card=PLANTS[p.plants[0]];
   const resource=card.type==='hybrid'?'coal':card.type;
   await act({type:'buy',resource,quantity:card.fuel});
   assert.equal(g.players.find(o=>o.id===p.id).fuel[resource],card.fuel);
   await act({type:'pass'});
  }
  assert.equal(g.phase,'building');
  for(let j=0;j<2;j++){
   const p=g.players.find(p=>p.id===actor(g));
   const city=mapData(g.map).cities.find(c=>g.regions.includes(c.region)&&buildCost(g,p,c.id));
   assert.equal(buildCost(g,p,city.id).total,10);
   await act({type:'build',city:city.id});
   assert.equal(g.players.find(o=>o.id===p.id).cash,p.cash-10);
   await act({type:'pass'});
  }
  for(let j=0;j<2;j++){
   const p=g.players.find(p=>p.id===actor(g)),plant=p.plants[0];
   assert.equal(g.phase,'bureaucracy');
   await act({type:'power',units:[{plant,coal:PLANTS[plant].fuel}]});
   const after=g.players.find(o=>o.id===p.id);
   assert.equal(after.cash,p.cash+22);
   assert.equal(after.powered,1);
  }
  assert.equal(g.round,2);
  assert.equal(g.phase,'auction');
  assert.deepEqual((await call(path,guest.token)).game,(await call(path,host.token)).game);
  assert.equal((await call('/api/rooms/'+restaurant.code,restaurant.token)).myId,restaurant.myId);
 });
});
