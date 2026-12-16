import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PLAYERS,CARDS,VERSION,MAPS,boardFor,routes} from '../public/richman/next/catalog.mjs';
import {ARCADE,arcadeBot} from '../public/richman/next/arcade.mjs';
import {LORDS} from '../public/richman/next/expedition-rules.mjs';
import {createGame,act,tick,assertState,legalActions,botAction,viewFor} from '../public/richman/next/engine.mjs';
import {createRichmanRouter} from '../server/richman/server.mjs';
const seats=Array.from({length:4},(_,avatar)=>({id:'p'+avatar,name:'测试 '+avatar,avatar}));
const newGame=(options={})=>createGame({mapId:'angel',mode:'free',seats:seats.slice(0,3),seed:123,now:1000,...options,settings:{campaign:true,cards:0,...options.settings}});
const finishAnimation=g=>tick(g,g.motion.end+1);
const by=(g,type,query={},id=g.actor)=>legalActions(g,id).find(a=>a.type===type&&Object.entries(query).every(([k,v])=>a[k]===v));
const apply=(g,type,query={})=>{const a=by(g,type,query);assert.ok(a,'missing legal '+type+JSON.stringify(query));return act(g,g.actor,a,g.deadline-1);};
const person=(g,id=g.actor)=>g.players.find(p=>p.id===id);
const next=(g,id)=>{
 for(let i=0;i<g.players.length*3;i++){
  if(g.motion)g=finishAnimation(g);else if(g.actor===id&&g.stage==='turn')return g;else g=act(g,g.actor,botAction(g,g.actor),g.deadline-1);
 }
 throw Error('target turn did not arrive');
};
function land(g,t){
 const m=boardFor(g),pos=m.tiles.find(a=>routes(m,a.id,1,g.mechanism).includes(t))?.id;assert.ok(Number.isInteger(pos));
 const p=person(g);p.position=pos;p.dir=1;p.nextRoll=1;
 let q=finishAnimation(apply(g,'roll'));
 if(q.pending?.kind==='route')q=apply(q,'direction',{target:t});
 return finishAnimation(q);
}
test('首发 12 主题、旧图 2 张、14 个角色、旅程牌池规模和新旧天使岛同时稳定',()=>{
 assert.equal(Object.keys(MAPS).length,14);assert.equal(PLAYERS.length,14);assert.equal(Object.keys(CARDS).length,27);
 const m=boardFor(newGame()),old=boardFor(newGame({settings:{campaign:false}}));
 assert.equal(m.tiles[1].type,'arcade');assert.equal(old.tiles[1].type,'property');
 assert.equal(Object.keys(ARCADE).length,4);assert.equal(Object.keys(LORDS).length,5);
});
test('首发领主预约独立四人席，难度分档、困难资产继承与反噬分摊有实效',()=>{
 let g=newGame({seats,mode:'challenge',settings:{lord:'doctor',difficulty:'hard',teams:'coop'}});
 assert.equal(g.players.length,5);assert.equal(new Set(seats.map(x=>person(g,x.id).team)).size,1);
 assert.equal(person(g,'lord').team,9);assert.ok(person(g,'lord').hand.length>2);
 const actor=person(g),lord=person(g,'lord');actor.position=0;lord.position=1;actor.hand=['launch'];
 const before=g.players.slice(0,4).map(p=>p.cash);
 let n=apply(g,'card',{index:0,target:'lord'});
 assert.equal(n.motion.fx.amount,2400);assert.deepEqual(n.players.slice(0,4).map((p,i)=>p.cash-before[i]),[1800,-600,-600,-600]);
 assert.ok(assertState(JSON.parse(JSON.stringify(n))));
 g=newGame({seats,mode:'challenge',settings:{lord:'doctor',difficulty:'hard',teams:'coop'}});
 const a=person(g),victim=person(g,'p1'),targetLord=person(g,'lord');a.hand=['launch'];a.position=0;targetLord.position=1;victim.cash=100;victim.deposit=0;victim.hand=['shield','build'];g.properties[3]={owner:victim.id,level:2,building:'house'};
 n=apply(g,'card',{index:0,target:'lord'});assert.ok(person(n,'p1').bankrupt);
 assert.equal(n.properties[3].owner,'lord');assert.ok(person(n,'lord').hand.includes('shield'));assert.ok(assertState(n));
});
test('章鱼免成为拾取目标，远程动作合法；普通角色不能同距离发冲击弹',()=>{
 const g=newGame({mapId:'snow',seats:seats.slice(0,2),mode:'challenge',settings:{lord:'kraken',difficulty:'normal'}});
 const p=person(g),boss=person(g,'lord');p.position=0;boss.position=21;p.hand=['steal','launch'];boss.hand=['steal','launch'];
 assert.equal(by(g,'card',{index:0,target:'lord'}),undefined);
 assert.equal(by(g,'card',{index:1,target:'lord'}),undefined);
 assert.ok(by(g,'card',{index:0,target:p.id},boss.id)===undefined);
 g.actor=boss.id;g.turnIndex=2;
 assert.ok(by(g,'card',{index:0,target:p.id}));assert.ok(by(g,'card',{index:1,target:p.id}));
});
test('商店报价、自动合卡、两三骰切换、线上不炒股与本地存款结算',()=>{
 let g=newGame({settings:{market:'local'}});const p=person(g);p.hand=['remote','car'];p.position=2;
 g.stage='choice';g.pending={kind:'merchant',offer:['remote']};
 let n=apply(g,'shop',{card:'remote'});assert.deepEqual(person(n).hand,['superdice','car']);assert.equal(person(n).cash,p.cash-340);
 g=newGame({settings:{market:'local'}});const c=person(g).cash,d=person(g).deposit;n=apply(g,'stock',{stock:'tram',qty:10});assert.equal(person(n).cash,c);assert.equal(person(n).deposit,d-350);
 assert.equal(by(newGame({settings:{market:'online'}}),'stock'),undefined);
 person(n).hand=['car'];n=finishAnimation(apply(n,'card',{index:0}));n=apply(n,'dice-count',{count:2});n=apply(n,'roll');assert.equal(n.motion.values.length,2);
});
test('机器人分岔真实清障、护盾拦地雷、路障截断剩余点数',()=>{
 let g=newGame();const p=person(g);p.position=0;p.hand=['robot'];g.obstacles[28]={owner:'p1',kind:'mine'};g.obstacles[1]={owner:'p2',kind:'barrier'};
 let n=apply(g,'card',{index:0});assert.equal(n.pending.kind,'robot');assert.ok(by(n,'robot-direction',{target:28}));assert.ok(viewFor(n,'p1').robot.path.length===1);
 n=apply(n,'robot-direction',{target:28});assert.equal(n.obstacles[28],undefined);assert.ok(n.obstacles[1]);assert.deepEqual(n.motion.robotPath,[0,28,29,30]);
 g=newGame();person(g).shield=true;person(g).position=1;person(g).nextRoll=2;g.obstacles[2]={owner:'p1',kind:'mine'};n=finishAnimation(apply(g,'roll'));assert.equal(n.motion.stepsFX[0].key,'block');assert.equal(n.forcedCare,undefined);assert.deepEqual(n.motion.path,[2,3]);
 g=newGame();person(g).position=1;person(g).nextRoll=5;g.obstacles[2]={owner:'p1',kind:'barrier'};n=finishAnimation(apply(g,'roll'));assert.deepEqual(n.motion.path,[2]);assert.equal(n.remaining,0);
});
test('雪国实际换站，机械路口换向，触发彩券保留余步，所有隐藏票不外泄',()=>{
 let g=land(newGame({mapId:'snow'}),3);assert.equal(g.pending.kind,'transport');const old=person(g).cash,target=g.pending.to[0];
 let next=apply(g,'transport',{tile:target});assert.equal(person(next).position,target);assert.ok(person(next).cash<old);
 g=land(newGame({mapId:'mechanic'}),4);assert.equal(g.pending.kind,'switch');
 const before=routes(boardFor(g),34,1,false);next=apply(g,'toggle');assert.notDeepEqual(routes(boardFor(next),34,1,true),before);
 g=newGame({mapId:'snow'});const p=person(g);p.position=6;p.nextRoll=3;g=finishAnimation(finishAnimation(apply(g,'roll')));assert.equal(g.pending.kind,'lotto');assert.equal(g.remaining,2);
 next=apply(g,'lotto',{number:5});assert.equal(next.tickets[0].number,5);assert.deepEqual(viewFor(next,'p1').tickets,[]);assert.equal(next.remaining,2);
});
test('四种小游戏是真实对局的地格、参与者动作及奖金，不泄露后续数据',()=>{
 const cases={};
 for(const id of Object.keys(MAPS)){
  const t=newGame({mapId:id});for(const square of boardFor(t).tiles.filter(x=>x.type==='arcade')){const q=land(t,square.id);if(q.arcade)cases[q.arcade.kind]=[id,square.id];break;}
 }
 for(const kind of Object.keys(ARCADE)){
  assert.ok(cases[kind],kind+' not in any match');
  const [mapId,tile]=cases[kind];let g=land(newGame({mapId}),tile),cash=person(g).cash;
  assert.equal(g.arcade.kind,kind);assert.equal(viewFor(g,'p1').arcade.deck,undefined);assert.equal(viewFor(g,g.actor).arcade.deck,undefined);assert.equal(legalActions(g,'p1').length,0);
  let n=0;while(g.arcade&&n++<25)g=act(g,g.actor,arcadeBot(g.arcade),g.deadline-1);
  assert.ok(g.lastArcade?.reward>0,kind);assert.equal(person(g).cash,cash+g.lastArcade.reward);assert.equal(g.motion.fx.key,'reward');assert.ok(assertState(g));
 }
});
test('独立领主可通过真实房间接口启动，AI时钟及存档重读，拒绝旁观玩家操作',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'rich-v14-'));let now=10_000;
 const go=async(router,path,body,token)=>{
  const request=new Request('http://local/api/richman'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
  const response=await router.handle(request);return {code:response.status,body:await response.json()};
 };
 try{
  const r=await createRichmanRouter(temp,{now:()=>now});
  const lobby=(await go(r,'',{engine:VERSION,name:'单人试玩',mode:'challenge',mapId:'snow',avatar:13,settings:{campaign:true,lord:'kraken',teams:'coop',market:'online'}})).body;
  assert.ok(lobby.token);assert.equal(lobby.seats.length,1);
  const match=(await go(r,'/'+lobby.code+'/start',{version:lobby.version,requestId:'start-test-00001'},lobby.token)).body;
  assert.equal(match.game.players.length,2);assert.ok(person(match.game,'lord').name.match(/触手王/));
  assert.equal((await go(r,'/'+lobby.code)).code,403);
  const rr=await createRichmanRouter(temp,{now:()=>now});const current=(await go(rr,'/'+lobby.code,undefined,lobby.token)).body;
  assert.equal(current.game.players[0].avatar,13);
  for(let i=0;i<10;i++){now+=46_000;await rr.advance(lobby.code);}
  assert.ok((await go(rr,'/'+lobby.code,undefined,lobby.token)).body.version>current.version);
 }finally{await fs.rm(temp,{force:true,recursive:true});}
});
test('四种玩法在每张地图各一局电脑残局能实时收官',()=>{
 const complete=[];
 for(const mapId of Object.keys(MAPS))for(const mode of ['free','brawl','snatch','challenge']){
  let g=newGame({mapId,mode,seats,settings:{limit:4,lord:'doctor',market:'local'}});
  for(let i=0;g.phase==='playing'&&i<1300;i++){
   if(g.motion)g=finishAnimation(g);else{const a=botAction(g,g.actor);assert.ok(a,mapId+' '+mode);g=act(g,g.actor,a,g.deadline-1);}
   assertState(g);
  }
  assert.equal(g.phase,'finished',mapId+' '+mode);complete.push(mapId+'/'+mode);
 }
 assert.equal(complete.length,56);
});
