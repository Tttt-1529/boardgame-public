import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { startSourcePreview } from '../scripts/preview-source.mjs';
import { campaignHouses,campaignOptions,campaignShape,chainDistance,restaurantCells,restaurantOptions } from '../engine/board.mjs';
import { WORK_STEPS } from '../engine/catalog.mjs';
import { trainingOptions } from '../engine/interaction.mjs';
import { wages } from '../engine/rules/payroll.mjs';

test('原房间 HTTP 实证培训流 T1–T7：T4 不能跳聘培训专家；T6 升两卡并卖出，T7 可上岗',async()=>{
 const {server,url}=await startSourcePreview({port:0,foodChainFrontendDir:'/tmp/qa-source-training-no-frontend-required'});
 try{
  async function http(path,token,body,status=200){
   const r=await fetch(url+'/api/rooms'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const data=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(body)+' '+data.error);return data;
  }
  const a=await http('',null,{name:'灯塔汉堡'},201),path='/'+a.code,b=await http(path+'/join',null,{name:'河湾饭店'});
  const ready=await http(path+'/ready',b.token,{version:b.version,ready:true});
  let g=(await http(path+'/start',a.token,{version:ready.version})).game;
  const player=g.pendingPlayers[0],our=()=>g.players.find(p=>p.id===player),member=(kind,status)=>our().employees.find(e=>e.kind===kind&&(!status||e.status===status));
  const step=()=>WORK_STEPS[g.workStep],trace=[];
  async function act(action,status=200){
   const id=g.pendingPlayers[0],{token}=[a,b].find(x=>x.myId===id);
   const before=await http(path,token),r=await http(path+'/action',token,{version:before.version,action},status);
   if(status===200){trace.push({round:g.round,phase:g.phase,step:g.phase==='work'?step():undefined,side:id===player?'training':'opponent',action:action.type,detail:action.kind??action.path??action.product,version:r.version});g=r.game;}
   return r;
  }
  let open,ad,house;
  outer:for(const o of restaurantOptions(g,our(),true)){
   const p={...our(),restaurants:[{...o,id:'plan',open:true}]},projected={...g,players:g.players.map(x=>x.id===player?p:x)};
   for(const option of campaignOptions(projected,p,{kind:'marketing_trainee'},{fast:true})){
    const m=g.marketingSupply.find(x=>x.id===option.tileId),houses=campaignHouses(g.board,campaignShape(m,option));
    if(houses.length===1&&!houses[0].garden&&Number.isFinite(chainDistance(projected,p,houses[0].cells))){open=o;ad=option;house=houses[0].id;break outer;}
   }
  }
  assert(open);await act({type:'placeRestaurant',...open});
  const reserved=new Set(campaignShape(g.marketingSupply.find(x=>x.id===ad.tileId),ad).cells.map(x=>x.toString()));
  const other=restaurantOptions(g,g.players.find(x=>x.id!==player),true).find(x=>restaurantCells(x).every(c=>!reserved.has(c.toString())));
  assert(other);await act({type:'placeRestaurant',...other});
  for(let i=0;i<2;i++)await act({type:'reserve',value:100});
  async function organize(round,kinds){
   assert.equal(g.round,round);assert.equal(g.phase,'restructure');
   for(let i=0;i<2;i++)await act({type:'restructure',org:g.pendingPlayers[0]===player?kinds.map(kind=>({id:member(kind).id,parent:'ceo'})):[]});
   while(g.phase==='order')await act({type:'order',position:g.pendingPlayers[0]===player?0:1});
   assert.equal(g.pendingPlayers[0],player);
  }
  async function to(name){
   while(g.phase==='work'&&g.pendingPlayers[0]===player&&step()!==name)await act({type:'next'});
   assert.equal(g.pendingPlayers[0],player);assert.equal(step(),name);
  }
  const recruit=(kind,recruiter='ceo')=>act({type:'recruit',kind,recruiter:recruiter==='ceo'?recruiter:member(recruiter,'work').id});
  const train=(kind,route,trainer)=>act({type:'train',employee:member(kind,'beach').id,path:route,trainers:route.map(()=>member(trainer,'work').id)});
  const burger=()=>act({type:'produce',employee:member('kitchen_trainee','work').id,product:'burger'});
  async function close(income){
   while(g.phase==='work')await act({type:'next'});
   await act({type:'resolve'});assert.equal(our().lastIncome,income);
   const due=wages(g,our());while(g.phase==='payday')await act({type:'pay',fire:[]});
   assert.equal(our().lastSalary,due);
   await act({type:'resolve'});while(g.phase==='cleanup')await act({type:'cleanup',keep:{}});
  }
  assert(g.players.every(p=>p.cash===0));
  await organize(1,[]);await recruit('recruiting_girl');await close(0);
  await organize(2,['recruiting_girl']);await recruit('trainer');await recruit('management_trainee','recruiting_girl');await close(0);
  await organize(3,['trainer','recruiting_girl']);await recruit('kitchen_trainee');await recruit('management_trainee','recruiting_girl');await to('train');
  assert(trainingOptions(g,our(),member('management_trainee')).every(o=>o.path.length===1));
  await train('management_trainee',['junior_vp'],'trainer');assert.equal(our().milestones.train,3);await close(0);
  await organize(4,['trainer','kitchen_trainee','recruiting_girl']);await recruit('marketing_trainee');await to('train');
  const toGuru=await act({type:'train',employee:member('junior_vp').id,path:['vice_president','guru'],trainers:[member('trainer').id,member('trainer').id]},400);
  assert.match(toGuru.error,/培训点数不足/);
  await train('junior_vp',['vice_president'],'trainer');await to('produce');await burger();
  assert.equal(our().cash,0);assert.equal(member('burger_cook').status,'beach');await close(0);
  await organize(5,['trainer','marketing_trainee','kitchen_trainee']);await recruit('marketing_trainee');await to('train');
  await train('vice_president',['guru'],'trainer');assert.equal(member('guru').status,'beach');
  await to('campaign');await act({type:'campaign',employee:member('marketing_trainee','work').id,product:'burger',duration:1,...ad});
  assert.equal(g.campaigns.find(x=>x.id===ad.tileId).eternal,true);
  assert.deepEqual(g.board.houses.find(x=>x.id===house).demand,[]);await close(0);
  assert.deepEqual(g.board.houses.find(x=>x.id===house).demand,['burger']);
  await organize(6,['guru','trainer','kitchen_trainee']);await to('train');
  await train('marketing_trainee',['campaign_manager','brand_manager','brand_director'],'guru');
  await train('burger_cook',['burger_chef'],'trainer');
  assert.equal(member('brand_director').status,'beach');assert.equal(member('burger_chef').status,'beach');
  assert.equal(wages(g,our()),0);await to('produce');await burger();await close(15);
  const sale=g.lastDinnerAudit.houses.find(x=>x.id===house||x.houseId===house);
  assert.equal(sale.winner,player);assert.equal(sale.income,15);assert.equal(our().cash,15);assert.equal(our().lastSalary,0);
  await organize(7,['guru','burger_chef','brand_director']);
  assert(member('burger_chef','work')&&member('brand_director','work'));
  if(process.env.FCM_TRAINING_EVIDENCE)await writeFile(process.env.FCM_TRAINING_EVIDENCE,JSON.stringify({
   kind:'Isolated original room HTTP and authorized rules commands, inactive counterpart, not competitive AI.',
   initialCash:0,firstTrainRound:3,earlyGuru:{round:4,status:400,error:toGuru.error},guruBeach:5,advertisementPlaced:5,
   firstSale:{round:6,gross:15,wages:0},chefAndDirectorBeach:6,chefAndDirectorWork:7,actualSuccessfulActions:trace.length,trace,
  },null,2)+'\n');
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
