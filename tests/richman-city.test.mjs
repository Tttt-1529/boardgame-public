import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {randomUUID} from 'node:crypto';
import * as e from '../public/richman/next/engine.mjs';
import {board} from '../public/richman/next/catalog.mjs';
import {createRichmanRouter} from '../server/richman/server.mjs';
const seats=[{id:'aa',name:'开店',avatar:0},{id:'bb',name:'热斗',avatar:1,ai:true}];
const create=(over={})=>e.createGame({seats,now:1000,seed:13,...over});
const finishMotion=(g)=>e.tick(g,g.motion.end);
test('经典／热斗切换地图与获胜结构，两张地图的支路真实存在',()=>{
 const classic=create(),brawl=create({mode:'brawl'}),ridge=create({mapId:'ridge'});
 assert.ok(Object.keys(classic.properties).length>0);
 assert.deepEqual(brawl.properties,{});
 assert.ok(board(brawl.mapId,'brawl').tiles.some(t=>t.type==='hazard'));
 assert.ok(board(ridge.mapId,'free').bridges.length>0);
 assert.ok(!e.legalActions(brawl,'aa').some(a=>a.type==='stock'));
 assert.ok(e.legalActions(classic,'aa').some(a=>a.type==='stock'));
});
test('掷骰分段前进、停靠买地与定点卡，选购只在当前玩家选择阶段',()=>{
 let g=create({settings:{talents:false,initial:10000,cards:0}});
 g.players[0].hand=['remote'];g=e.act(g,'aa',{type:'card',index:0,die:1},1500);g=finishMotion(g);
 g=e.act(g,'aa',{type:'roll'},2500);assert.equal(g.lastRoll,1);
 g=finishMotion(g);assert.deepEqual(g.motion.path,[1]);
 g=finishMotion(g);assert.equal(g.pending.kind,'estate');assert.equal(g.players[0].position,1);
 assert.ok(!e.legalActions(g,'bb').length);
 g=e.act(g,'aa',{type:'buy',tile:1},4000);assert.equal(g.properties[1].owner,'aa');assert.equal(g.players[0].cash,9100);
 g=finishMotion(g);assert.equal(g.actor,'bb');assert.equal(e.assertState(g),true);
});
test('热斗攻击、护盾、破产终局与保密手牌',()=>{
 let g=create({mode:'brawl',settings:{talents:false,cards:0}});
 g.players[0].hand=['launch','launch'];g.players[1].hand=['shield'];g.players[1].cash=500;g.players[1].deposit=0;g.players[1].shield=true;
 assert.equal('hand' in e.viewFor(g,'aa').players[1],false);
 g=e.act(g,'aa',{type:'card',index:0,target:'bb'},1200);assert.equal(g.players[1].cash,500);assert.equal(g.players[1].shield,false);
 g=finishMotion(g);g=e.act(g,'aa',{type:'card',index:0,target:'bb'},2000);
 g=finishMotion(g);assert.equal(g.phase,'finished');assert.deepEqual(g.result.winners,['aa']);
});
test('机关改变路网和店面；挑战难度拥有不同领主初始地产',()=>{
 let g=create({mapId:'ridge'});
 g.players[0].position=5;g.players[0].nextRoll=1;
 g=finishMotion(finishMotion(e.act(g,'aa',{type:'roll'},1200)));
 assert.equal(g.pending.kind,'magic'); // 岭图第 6 格为魔法屋
 g=create();g.players[0].position=5;g.players[0].nextRoll=1;
 g=finishMotion(finishMotion(e.act(g,'aa',{type:'roll'},1200)));
 assert.equal(g.pending.kind,'switch');
 g=e.act(g,'aa',{type:'toggle'},3000);assert.equal(g.mechanism,true);assert.equal(g.players[0].dir,-1);
 const hard=create({mode:'challenge',settings:{difficulty:'hard'}}),easy=create({mode:'challenge',settings:{difficulty:'easy'}});
 const own=(st)=>Object.values(st.properties).filter(p=>p.owner==='bb').length;
 assert.ok(own(hard)>own(easy));
});
test('新旧房间独立兼容，真实房间创建、加入、准备、开始和存档重开',async()=>{
 const dir=await fs.mkdtemp(join(tmpdir(),'richman-city-test-'));
 try{
  let r=await createRichmanRouter(dir), s=await createRichmanRouter(dir);
  async function req(path='',body,actor){
   const url='http://localhost/api/richman'+path;
   const out=await r.handle(new Request(url,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(actor?.token?{Authorization:'Bearer '+actor.token}:{})},body:body===undefined?undefined:JSON.stringify(body)}));
   return [out.status,await out.json()];
  }
  const [status,h]=await req('',{name:'港口房主',engine:'city-2',mapId:'harbor',mode:'brawl'});
  assert.equal(status,201);assert.equal(h.engine,'city-2');assert.equal(h.game,null);
  const [,guest]=await req('/'+h.code+'/join',{name:'晴天'});
  const op=(suffix,body,v,actor)=>req('/'+h.code+'/'+suffix,{requestId:randomUUID(),version:v,...body},actor);
  assert.equal((await op('start',{},guest.version,h))[0],409);
  const [rs,ready]=await op('ready',{ready:true},guest.version,guest);assert.equal(rs,200);
  const [ss,game]=await op('start',{},ready.version,h);assert.equal(ss,200);assert.equal(game.game.mode,'brawl');
  const [,legacy]=await req('',{name:'旧版'});assert.equal(legacy.engine,'legacy');
  s=await createRichmanRouter(dir);r=s;const [reopened,out]=await req('/'+h.code,undefined,h);assert.equal(reopened,200);assert.equal(out.game.rulesVersion,'city-2');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('固定种子批量跑通三模式的机器人完整对局',()=>{
 for(const mode of ['free','brawl','challenge'])for(const mapId of ['harbor','ridge']){
  let g=create({mode,mapId,settings:{limit:5}});
  let n=1000;
  for(let i=0;i<400&&g.phase==='playing';i++){
   if(g.motion){n=g.motion.end;g=e.tick(g,n);}
   else{const op=e.botAction(g,g.actor);assert.ok(op,'每个非动画阶段必须可执行');g=e.act(g,g.actor,op,++n);}
   e.assertState(g);
  }
  assert.equal(g.phase,'finished',mode+' '+mapId);assert.ok(g.result.winners.length);
 }
});
