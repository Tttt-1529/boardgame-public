import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as engine from '../public/richman/next/engine.mjs';
import {createRichmanRouter} from '../server/richman/server.mjs';
import {VERSION,boardFor} from '../public/richman/next/catalog.mjs';
import {arcadeOptions,arcadeBot} from '../public/richman/next/arcade.mjs';
import {roomDeadline,connectionFailure,doneText,placeActionText,retryAfter} from '../public/richman/next/room-feedback.mjs';
const baseline=process.env.RICHMAN_AUDIT_BASE?await import(pathToFileURL(join(process.env.RICHMAN_AUDIT_BASE,'public/richman/next/engine.mjs'))):null;
const seats=Array.from({length:4},(_,i)=>({id:'p'+i,name:'席'+i,avatar:i}));
function teamLanding(e){
 let g=e.createGame({seats,mapId:'angel',mode:'free',seed:10,now:1000,settings:{campaign:true,teams:'pairs',cards:0}});
 g.players[0].position=2;g.players[0].nextRoll=1;g.properties[3]={owner:'p2',level:0,building:'house'};
 const first=e.act(g,'p0',{type:'roll'},1200),movement=e.tick(first,first.motion.end+1),landing=e.tick(movement,movement.motion.end+1);
 return {g,first,movement,landing,choices:e.legalActions(landing,'p0')};
}
test('正常落在队友地产后可以升级，钱从操作者扣且不转手不付租',()=>{
 const out=teamLanding(engine);assert.deepEqual(out.movement.motion.path,[3]);assert.equal(out.landing.actor,'p0');assert.equal(out.landing.pending.kind,'estate');
 const op=out.choices.find(a=>a.type==='upgrade');assert.ok(op);
 const after=engine.act(out.landing,'p0',op,out.landing.deadline-1);
 assert.equal(after.properties[3].owner,'p2');assert.equal(after.properties[3].level,1);
 assert.ok(after.players[0].cash<out.g.players[0].cash);assert.equal(after.players[2].cash,out.g.players[2].cash);
 if(baseline){const before=teamLanding(baseline);assert.equal(before.landing.actor,'p1');assert.equal(before.choices.length,0);
  console.log('TEAM LANDING baseline: actor=p1, upgrade actions=0; patched: actor=p0, upgrade actions='+out.choices.filter(x=>x.type==='upgrade').length);}
});
test('操作动词指示真实效果；彩票经过暂停后继续余步，并不是结束回合',()=>{
 assert.equal(placeActionText('teleport','雪国车站'),'传送至 雪国车站');
 assert.equal(placeActionText('rebuild','风塔高地'),'改建 风塔高地');
 assert.equal(placeActionText('takeover','街口住宅'),'收购 街口住宅');
 assert.equal(placeActionText('build','已有地块'),'升级 已有地块');
 assert.equal(doneText({kind:'lotto',passing:true},3),'不买彩票 · 继续走 3 步');
 assert.equal(doneText({kind:'takeover'},0),'不收购 · 支付租金');
});
test('房间网络请求有限时，返回明确故障类型和有顶的重试间隔',async()=>{
 let aborted=false;
 const result=await roomDeadline(()=>Promise.resolve('fresh'),40);assert.equal(result,'fresh');
 await assert.rejects(()=>roomDeadline(signal=>new Promise(resolve=>{signal.addEventListener('abort',()=>{aborted=true;resolve('late');});}),20),e=>connectionFailure(e)&&e.message.includes('超时'));
 assert.equal(aborted,true);assert.equal(connectionFailure(Object.assign(new Error('stale'),{status:409})),false);
 assert.equal(connectionFailure(Object.assign(new Error('busy'),{status:503})),true);
 assert.deepEqual([1,2,3,99].map(retryAfter),[650,1300,2600,4800]);
});
const request=(router,path,body,token)=>router.handle(new Request('http://local/api/richman'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}));
test('真人游艺计时耗尽只结算现在分数，不使用 AI 玩家的命中动作',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'audit-richman-'));
 let now=1000;
 try{
  const r=await createRichmanRouter(temp,{now:()=>now});
  const lobby=await (await request(r,'',{engine:VERSION,name:'测试',mode:'challenge',mapId:'angel',settings:{campaign:true,cards:0,lord:'doctor',teams:'coop'}})).json();
  const start=await (await request(r,'/'+lobby.code+'/start',{version:lobby.version,requestId:'audit-start-session-1'},lobby.token)).json();
  assert.equal(start.game.phase,'playing');
  const raw=await r.store.read(lobby.code);let g=raw.game;
  // Ordinary public engine path: from starting fork roll 1, choose road, then land on the arcade.
  g.players[0].nextRoll=1;
  g=engine.act(g,g.actor,{type:'roll'},1200);g=engine.tick(g,g.motion.end+1);
  g=engine.act(g,g.actor,{type:'direction',target:1},g.deadline-1);g=engine.tick(g,g.motion.end+1);
  assert.equal(boardFor(g).tiles[1].type,'arcade');assert.equal(g.pending.kind,'arcade');assert.equal(g.arcade.points,0);
  assert.ok(arcadeOptions(g.arcade).some(a=>a.key==='cashout'));assert.notEqual(arcadeBot(g.arcade).key,'cashout');
  raw.game=g;await r.store.save(raw,raw.version);
  now=g.deadline+1;await r.advance(lobby.code);const after=(await r.store.read(lobby.code)).game;
  assert.equal(after.lastArcade.reward,0);assert.equal(after.arcade,null);assert.equal(after.players[0].cash,g.players[0].cash);
 }finally{await rm(temp,{recursive:true,force:true});}
});
