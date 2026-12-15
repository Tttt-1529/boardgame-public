import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldem,applyHoldem,startHand,advanceHoldemTime,rebuyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {tableOptions} from '../engine/holdem/table-options.mjs';
import {handleHoldemRequest,advanceHoldemClock} from '../server/holdem-rooms.mjs';
import {MemoryRoomStore} from '../server/storage.mjs';
import * as G from '../public/exploding-kittens/engine.mjs';
import {pickHand,physicalSceneHTML,blindTakeHTML} from '../public/exploding-kittens/physical-table.mjs';
import {TILE_PATTERNS,wallStacks,mahjongActionNotice} from '../engine/mahjong/tile-art.mjs';
const seats=[{id:'a',name:'甲'},{id:'b',name:'乙'}],type=c=>G.CARDS[c].type;
const req=(code,op,body,token)=>new Request('http://localhost/api/holdem'+(code?'/'+code:'')+(op?'/'+op:''),{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(!code?{...body,settings:{cinematic:false,...body.settings}}:body)}:{})});
function clearNope(s){for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}return s;}
function give(s,index,t,count=1){const p=s.players[index];while(p.hand.filter(c=>type(c)===t).length<count){const source=[s.deck,s.unused,s.discard,...s.players.filter(q=>q!==p).map(q=>q.hand)].find(a=>a.some(c=>type(c)===t));assert.ok(source);p.hand.push(...source.splice(source.findIndex(c=>type(c)===t),1));}G.assertState(s);return p.hand.filter(c=>type(c)===t);}
test('德扑默认10/20、60秒、10张30秒时间牌；盲注、时钟与各席带入可配置',()=>{
 const g=createHoldem([{...seats[0],buyIn:2000},seats[1]],{},1000);assert.equal(g.smallBlind,10);assert.equal(g.bigBlind,20);assert.equal(g.actionClock.deadline,61000);assert.equal(g.players[0].totalBuyIn,2000);assert.deepEqual(g.players.map(p=>p.timeCards),[10,10]);
 const custom=createHoldem(seats,{smallBlind:50,bigBlind:100,thinkSeconds:90,timeCards:2,timeCardSeconds:45},500);assert.equal(custom.bigBlind,100);assert.equal(custom.actionClock.deadline,90500);assert.equal(custom.players[0].timeCards,2);
 for(const input of [{smallBlind:21,bigBlind:20},{thinkSeconds:0},{timeCards:-1},{timeCardSeconds:NaN}])assert.throws(()=>tableOptions(input));
 assert.throws(()=>createHoldem([{...seats[0],buyIn:0},seats[1]]));
});
test('德扑只在服务器截止时扣时间牌，重复读取不重复扣，耗尽才自动弃牌',()=>{
 let g=createHoldem(seats,{},1000),result=advanceHoldemTime(g,60999);assert.equal(result.changed,false);
 result=advanceHoldemTime(g,61000);g=result.game;assert.equal(g.players[0].timeCards,9);assert.equal(g.actionClock.deadline,91000);assert.equal(advanceHoldemTime(g,61000).changed,false);
 g=advanceHoldemTime(g,361000).game;assert.equal(g.players[0].timeCards,0);assert.equal(g.players[0].folded,true);assert.equal(g.actionClock,null);assert.equal(g.phase,'between');
});
test('德扑无需跟注时超时自动过牌；换手不补回时间牌',()=>{
 let g=createHoldem(seats,{timeCards:0},0);g=applyHoldem(g,'a',{type:'call'},1000);const before=g.players[1].stack;
 g=advanceHoldemTime(g,61000).game;assert.equal(g.players[1].stack,before);assert.equal(g.players[1].folded,false);assert.ok(g.log.some(e=>e.text.includes('自动过牌')));
 for(let n=0;!['between','finished'].includes(g.phase)&&n<20;n++){const p=g.players[g.turn];g=applyHoldem(g,p.id,{type:g.currentBet>p.streetBet?'call':'check'},62000+n);}
 g=startHand(g,90000);assert.deepEqual(g.players.map(p=>p.timeCards),[0,0]);assert.equal(g.actionClock.deadline,150000);
});
test('德扑进行中补码排队、不改变本手边池；手间可补，累计带入与净额守恒',()=>{
 let g=createHoldem(seats,{},0);const before=g.players[0].stack,contribution=g.players[0].contribution;
 g=rebuyHoldem(g,'a',500);assert.equal(g.players[0].stack,before);assert.equal(g.players[0].contribution,contribution);assert.equal(g.players[0].pendingBuyIn,500);assert.equal(g.players[0].totalBuyIn,1500);
 g=applyHoldem(g,'a',{type:'fold'},10);g=rebuyHoldem(g,'b',800);assert.equal(g.players[1].totalBuyIn,1800);
 assert.equal(g.players.reduce((s,p)=>s+p.stack+p.pendingBuyIn-p.totalBuyIn,0),0);
 g=startHand(g,100);assert.equal(g.players[0].pendingBuyIn,0);assert.equal(g.players.reduce((s,p)=>s+p.stack+p.contribution,0),3300);assert.throws(()=>rebuyHoldem(g,'a',-1));
});
test('德扑动画事件只含公开动作、筹码与席位，不携带牌堆或他人底牌',()=>{
 let g=createHoldem(seats,{},0);g=applyHoldem(g,'a',{type:'raise',to:1000},1);assert.equal(g.tableEvents.at(-1).kind,'allin');
 const v=holdemView(g,'b');assert.equal(v.deck,undefined);assert.deepEqual(v.players[0].hole,[]);for(const card of g.players[0].hole)assert.equal(JSON.stringify(v.tableEvents).includes(card),false);
});
test('德扑服务端校验房主设置，补码重试幂等，不允许过期操作绕过截止',async()=>{
 const store=new MemoryRoomStore(),a=await(await handleHoldemRequest(req(null,null,{name:'甲',settings:{thinkSeconds:5,timeCards:0},buyIn:2000}),store,1000)).json();
 const b=await(await handleHoldemRequest(req(a.code,'join',{name:'乙',buyIn:1500}),store,1000)).json();
 assert.equal((await handleHoldemRequest(req(a.code,'configure',{version:b.version,requestId:'not-host-rule',settings:{}},b.token),store,1000)).status,403);
 let r=await(await handleHoldemRequest(req(a.code,'start',{version:b.version,requestId:'start-table'},a.token),store,1000)).json();
 const buy={version:r.version,requestId:'one-rebuy-only',amount:700};r=await(await handleHoldemRequest(req(a.code,'rebuy',buy,a.token),store,2000)).json();
 const repeated=await(await handleHoldemRequest(req(a.code,'rebuy',buy,a.token),store,2000)).json();assert.equal(repeated.game.players[0].totalBuyIn,2700);assert.equal(repeated.version,r.version);
 const answer=await handleHoldemRequest(req(a.code,'action',{version:r.version,requestId:'late-call-request',action:{type:'call'}},a.token),store,7000);assert.equal(answer.status,409);assert.equal((await store.read(a.code)).game.players[0].folded,true);
 const before=(await store.read(a.code)).version;await advanceHoldemClock(store,a.code,7000);assert.equal((await store.read(a.code)).version,before);
});
test('拆弹猫扇形手牌：单击只展开、再次才确认；白牌自动成对、同名技能可改对子',()=>{
 const s=clearNope(G.createGame({deckProfile:G.SWAPPED_DECK_PROFILE,seed:19}));const whites=give(s,0,'taco',2),skills=give(s,0,'skip',2),v=G.viewFor(s,'p0'),before=structuredClone(v);
 let pick=pickHand(v,'p0',null,skills[0]);assert.equal(pick.confirm,false);assert.equal(pick.cards.length,1);assert.equal(pickHand(v,'p0',pick,skills[0]).confirm,true);
 pick=pickHand(v,'p0',pick,skills[1]);assert.equal(pick.cards.length,2);pick=pickHand(v,'p0',pick,whites[0]);assert.equal(pick.cards.length,2);assert.equal(type(pick.cards[0]),'taco');assert.deepEqual(v,before);
});
test('拆弹猫盲抽：反制完成才选暗牌，秘密位置映射不出现在视图；非法抽取不改状态',()=>{
 let s=clearNope(G.createGame({deckProfile:G.SWAPPED_DECK_PROFILE,seed:23}));const cards=give(s,0,'taco',2).slice(0,2),prior=s.players[1].hand.length;
 s=G.act(s,'p0',{type:'pair',cards,target:'p1',chooseCard:true});assert.equal(s.pending.kind,'steal');assert.equal(s.players[1].hand.length,prior);
 const v=G.viewFor(s,'p0');assert.equal(v.pending.order,undefined);assert.equal(v.players[1].hand,undefined);assert.match(blindTakeHTML(v,'p0'),/只看牌背/);for(const card of s.players[1].hand)assert.equal(blindTakeHTML(v,'p0').includes(card),false);
 const before=structuredClone(s);assert.throws(()=>G.act(s,'p1',{type:'take',position:0}));assert.throws(()=>G.act(s,'p0',{type:'take',position:prior}));assert.deepEqual(s,before);
 s=G.act(s,'p0',{type:'take',position:0});assert.equal(s.players[1].hand.length,prior-1);assert.equal(s.pending,null);G.assertState(s);
});
test('拆弹猫自己打出的NOPE不会立刻要求自己再次反制，其他玩家仍可反反制',()=>{
 let s=clearNope(G.createGame({deckProfile:G.SWAPPED_DECK_PROFILE,players:3,seed:29}));const skip=give(s,0,'skip')[0],original=give(s,0,'nope')[0],nopes=give(s,1,'nope',2);
 s=G.act(s,'p0',{type:'play',card:skip});s=G.act(s,'p1',{type:'nope',card:nopes[0]});assert.equal(G.viewFor(s,'p1').pending.canRespond,false);assert.equal(G.viewFor(s,'p0').pending.canRespond,true);assert.throws(()=>G.act(s,'p1',{type:'nope',card:nopes[1]}));
 s=G.act(s,'p0',{type:'nope',card:original});while(s.pending?.kind==='reaction')s=G.act(s,G.actorId(s),{type:'pass'});assert.equal(s.active,1);
});
test('拆弹猫只堆当前行动的公开出牌；所有视角落点稳定、不会渲染暗牌身份',()=>{
 let s=clearNope(G.createGame({deckProfile:G.SWAPPED_DECK_PROFILE,seed:31}));const card=give(s,0,'future')[0];s=G.act(s,'p0',{type:'play',card});let v=G.viewFor(s,'p0');
 assert.match(physicalSceneHTML(v,'p0'),/当前回合出牌/);assert.equal(physicalSceneHTML(v,'p0'),physicalSceneHTML(v,'p0'));assert.ok(v.publicPlays.some(e=>e.cards.includes(card)));
 const safe=s.deck.findIndex(c=>type(c)!=='explode');s.deck.unshift(...s.deck.splice(safe,1));s.knowledge.p0={top:[],bombIndex:null};s=G.act(s,'p0',{type:'draw'});v=G.viewFor(s,'p0');assert.equal(v.publicPlays.filter(e=>e.turn===v.turnCount).length,0);
});
test('拆弹猫交换是可选房规：基础56张、开启58张；整手交换仍保密并守恒',()=>{
 const base=G.createGame({seed:33});assert.ok(![...base.deck,...base.unused,...base.players.flatMap(p=>p.hand)].some(c=>type(c)==='swap'));
 let s=clearNope(G.createGame({deckProfile:G.SWAPPED_DECK_PROFILE,seed:37,swap:true})),card=give(s,0,'swap')[0],a=s.players[0].hand.filter(c=>c!==card),b=[...s.players[1].hand];
 s=G.act(s,'p0',{type:'play',card,target:'p1'});assert.deepEqual(s.players[0].hand,b);assert.deepEqual(s.players[1].hand,a);assert.equal(G.viewFor(s,'p0').players[1].hand,undefined);G.assertState(s);
});
test('麻将原创筒条图案点数正确，牌墙图示与0–108张实际余牌一致',()=>{
 for(let n=1;n<=9;n++){assert.equal(TILE_PATTERNS[n].length,n);assert.equal(new Set(TILE_PATTERNS[n].map(p=>p.join(','))).size,n);}
 for(let n=0;n<=108;n++)assert.equal(wallStacks(n).flat().reduce((a,b)=>a+b,0),n);
});

test('麻将碰杠胡提示从整个新动作中识别，不被紧接的摸牌和结算日志覆盖',()=>{
 assert.equal(mahjongActionNotice({log:['旧动作']},{log:['旧动作','小竹 暗杠 m2','小竹 摸牌']}).label,'杠');
 assert.equal(mahjongActionNotice({log:['旧动作']},{log:['旧动作','小竹 胡牌','对局结束']}).label,'胡');
 const log=Array.from({length:120},(_,i)=>'动作'+i);
 assert.equal(mahjongActionNotice({log},{log:[...log.slice(2),'阿筒 碰了 p5','下一位摸牌']}).label,'碰');
 assert.equal(mahjongActionNotice({log},{log:[...log]}),null);
});
