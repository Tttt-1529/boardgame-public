import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHoldem,applyHoldem,advanceHoldemTime,holdemView} from '../engine/holdem/game.mjs';
import {pokerMotionMs,actionSeconds} from '../public/tabletop-tempo.mjs';
import * as G from '../public/exploding-kittens/engine.mjs';
import {transferView,transferPose} from '../public/exploding-kittens/transfer-motion.mjs';
import {swapCargo} from '../public/exploding-kittens/card-flight.mjs';
import {fanHandHTML,physicalSceneHTML} from '../public/exploding-kittens/physical-table.mjs';
import {handleTableRequest,MemoryTableRoomStore,advanceTableClock} from '../server/table-rooms.mjs';
import {createSichuan,mahjongActor,botMahjongAction} from '../engine/mahjong/sichuan.mjs';
import {exchangeTriplet,presentMahjong,timedMahjongStep,advanceMahjongTimeout} from '../engine/mahjong/table-presentation.mjs';
const seats=[{id:'a',name:'甲'},{id:'b',name:'乙'}],type=c=>G.CARDS[c].type;
function clean(s){for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}return s;}
function give(s,i,t,n=1){const p=s.players[i];while(p.hand.filter(c=>type(c)===t).length<n){const arrays=[s.deck,s.unused,...s.players.filter(x=>x!==p).map(x=>x.hand)],a=arrays.find(a=>a.some(c=>type(c)===t));p.hand.push(...a.splice(a.findIndex(c=>type(c)===t),1));}G.assertState(s);return p.hand.filter(c=>type(c)===t).slice(0,n);}
test('德扑发牌与每个下注动作锁定：思考钟从最后动画结束开始',()=>{
 let g=createHoldem(seats,{cinematic:true,thinkSeconds:5,timeCards:0},1000);
 assert.ok(g.motionUntil>5400);assert.equal(g.actionClock.startedAt,g.motionUntil);assert.equal(actionSeconds(g.actionClock,1001),5);
 assert.throws(()=>applyHoldem(g,'a',{type:'call'},g.motionUntil-1),/动画/);
 g=applyHoldem(g,'a',{type:'call'},g.motionUntil);const until=g.motionUntil;
 assert.equal(g.actionClock.deadline,until+5000);assert.throws(()=>applyHoldem(g,'b',{type:'check'},until-1),/动画/);
 assert.equal(advanceHoldemTime(g,until+4999).changed,false);
 g=advanceHoldemTime(g,until+5000).game;assert.ok(g.log.some(x=>x.text.includes('自动过牌')));
 const e=g.tableEvents.filter(e=>['check','board'].includes(e.kind));assert.ok(e.at(-1).startedAt>=e.at(-2).endsAt);
});
test('德扑2–8人最后一张发牌、一次性5张公共牌动画都完整落地再交棒',()=>{
 for(let n=2;n<=8;n++)assert.ok(pokerMotionMs('deal',{players:Array(n)})>=3000+(n*2-1)*270+650);
 assert.ok(pokerMotionMs('board',{from:0,count:5})>=1000+4*380+650);
 const g=createHoldem(seats,{cinematic:true},1000),v=holdemView(g,'b');
 assert.equal(v.deck,undefined);assert.deepEqual(v.players[0].hole,[]);
});
test('拆弹猫15秒超时只自动摸一张，动作期间不扣下一位时间',()=>{
 let s=clean(G.createGame({seed:123,cinematic:true,now:1000}));const until=s.motionUntil;
 assert.equal(s.turnClock.deadline,until+15000);assert.throws(()=>G.act(s,'p0',{type:'draw'},until-1),/动画/);
 const safe=s.deck.findIndex(c=>type(c)!=='explode');s.deck.unshift(...s.deck.splice(safe,1));
 assert.equal(G.advanceTimedGame(s,s.turnClock.deadline-1).changed,false);
 s=G.advanceTimedGame(s,s.turnClock.deadline).game;
 assert.equal(s.turnCount,1);assert.equal(s.tableMotions.at(-1).kind,'draw');assert.equal(s.turnClock.id,'p1');
 assert.equal(s.turnClock.deadline,s.motionUntil+15000);assert.equal(G.advanceTimedGame(s,s.motionUntil).changed,false);G.assertState(s);
});
test('拆弹猫洗牌在出牌之后，取消洗牌不播成功动画',()=>{
 let s=clean(G.createGame({seed:19,cinematic:true,now:0}));const card=give(s,0,'shuffle')[0];
 s=G.act(s,'p0',{type:'play',card},s.motionUntil);const [play,shuffle]=s.tableMotions.slice(-2);
 assert.equal(play.kind,'play');assert.equal(shuffle.kind,'shuffle');assert.equal(shuffle.startedAt,play.endsAt);assert.equal(s.turnClock.startedAt,shuffle.endsAt);
 let t=clean(G.createGame({seed:29,cinematic:true,now:0})),f=give(t,0,'shuffle')[0],nope=give(t,1,'nope')[0];
 t=G.act(t,'p0',{type:'play',card:f},t.motionUntil);assert.equal(t.pending.kind,'reaction');
 t=G.act(t,'p1',{type:'nope',card:nope},t.motionUntil);
 while(t.pending?.kind==='reaction')t=G.act(t,G.actorId(t),{type:'pass'},t.motionUntil);
 assert.equal(t.tableMotions.some(m=>m.kind==='shuffle'),false);G.assertState(t);
});
test('拆弹猫盲抽的猫爪目标三视角一致，公开动作和局外视角不携带被偷牌身份',()=>{
 let s=clean(G.createGame({players:3,seed:23,cinematic:true,now:0})),cards=give(s,0,'taco',2),count=s.players[1].hand.length;
 s=G.act(s,'p0',{type:'pair',cards,target:'p1',chooseCard:true},s.motionUntil);
 assert.equal(s.pending.kind,'steal');
 s=G.act(s,'p0',{type:'take',position:0},s.motionUntil);
 const m=s.tableMotions.at(-1),hidden=s.privateEvents.p0.card;
 assert.equal(m.kind,'steal');assert.equal(m.actor,'p0');assert.equal(m.target,'p1');assert.equal(s.players[1].hand.length,count-1);
 for(const id of ['p0','p1','p2']){
  const v=G.viewFor(s,id),shown=transferView(v,id,m),point={x:10,y:10,w:20,h:28,angle:0};
  assert.deepEqual({from:shown.from,to:shown.to,steal:shown.steal},{from:'p1',to:'p0',steal:true});
  assert(!JSON.stringify(v.tableMotions).includes(JSON.stringify(hidden)));
  assert.equal(v.pending?.order,undefined);
  if(id==='p2'){
   assert.equal(shown.card,null);
   assert.equal(v.privateEvent,null);
   assert(!JSON.stringify(v.presence).includes(JSON.stringify(hidden)));
  }
  if(id==='p0')assert.equal(shown.card,hidden);
  const pose=transferPose(m,m.startedAt+m.duration*.60,point,point,point,id==='p0');
  if(id!=='p0')assert.equal(pose.face,0);
 }
});
test('拆弹猫交换只传整手背面；对双方计时都是交换完成后15秒',()=>{
 let s=clean(G.createGame({players:3,seed:37,swap:true,cinematic:true,now:0})),card=give(s,0,'swap')[0],a=s.players[0].hand.filter(c=>c!==card),b=[...s.players[1].hand];
 s=G.act(s,'p0',{type:'play',card,target:'p1'},s.motionUntil);
 const motion=s.tableMotions.at(-1);
 assert.deepEqual(s.players[0].hand,b);assert.deepEqual(s.players[1].hand,a);assert.equal(motion.kind,'swap');assert.equal(s.turnClock.startedAt,motion.endsAt);assert.equal(s.turnClock.deadline-motion.endsAt,15000);
 for(const id of ['p0','p1','p2']){
  const v=G.viewFor(s,id);
  assert.deepEqual(swapCargo(v,motion),[{from:'p0',to:'p1',count:a.length},{from:'p1',to:'p0',count:b.length}].filter(x=>x.count));
  assert(swapCargo(v,motion).every(x=>Object.keys(x).sort().join(',')==='count,from,to'));
  assert(v.players.filter(p=>p.id!==id).every(p=>p.hand===undefined));
 }
 G.assertState(s);
});
test('拆弹猫桌内只有一个摸牌按钮，剩余债务可见，同名手牌相邻',()=>{
 const s=clean(G.createGame({seed:31}));give(s,0,'skip',2);const v=G.viewFor(s,'p0'),fan=fanHandHTML(v,'p0',null),html=physicalSceneHTML(v,'p0',[],null,{hand:fan,now:1000});
 assert.equal([...html.matchAll(/id="draw"/g)].length,1);assert.match(html,/本次还需摸/);assert.match(html,/id="physical-deck"/);
 const ids=[...fan.matchAll(/data-hand-card="([^"]+)"/g)].map(x=>x[1]),groups=ids.map(type);
 for(const t of new Set(groups)){const at=groups.map((g,i)=>g===t?i:-1).filter(i=>i>=0);assert.equal(at.at(-1)-at[0]+1,at.length);}
 assert.match(physicalSceneHTML(v,'p0',[],null,{blocked:true}),/id="draw"[^>]*disabled/);
});
const req=(code,op,body,token)=>new Request('http://localhost/api/table-rooms/exploding-kittens'+(code?'/'+code:'')+(op?'/'+op:''),{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
// Use a conserved, legal first-deck order in the in-memory fixture only.
async function openTimedCatRoom(topIsBomb) {
 const store=new MemoryTableRoomStore(), now=Date.now();
 const create=await handleTableRequest(req(null,null,{name:'甲'}),store,now);assert.equal(create.status,201);
 const a=await create.json();
 const join=await handleTableRequest(req(a.code,'join',{name:'乙'}),store,now);assert.equal(join.status,200);
 const b=await join.json(),start=await handleTableRequest(req(a.code,'start',{version:b.version,requestId:'start-choreo-test'},a.token),store,now);
 assert.equal(start.status,200);
 const initial=await start.json();assert.equal(initial.game.rules.cinematic,true);
 const fixed=await store.read(a.code);
 const game=G.createGame({seats:fixed.seats,first:fixed.game.first,seed:123,now,...fixed.rules});
 const i=game.deck.findIndex(c=>(type(c)==='explode')===topIsBomb);
 assert.ok(i>=0);game.deck.unshift(...game.deck.splice(i,1));G.assertState(game);
 assert.ok(await store.save({...fixed,game},fixed.version));
 return {store,now,a,initial};
}
test('好友房拒绝动画未完的真实请求；正常牌超时后只摸一次并交棒',async()=>{
 const {store,now,a,initial}=await openTimedCatRoom(false);
 assert.equal((await handleTableRequest(req(a.code,'action',{version:initial.version,requestId:'early-draw-test',action:{type:'draw'}},a.token),store,now+100)).status,409);
 const raw=await store.read(a.code),deadline=raw.game.turnClock.deadline;
 const r=await advanceTableClock(store,a.code,deadline);
 assert.equal(r.game.turnCount,1);assert.equal(r.game.turnClock.id,'p1');assert.equal(r.game.pending,null);assert.equal(r.version,raw.version+1);
 assert.equal(r.game.deck.length,raw.game.deck.length-1);G.assertState(r.game);
 assert.deepEqual(await advanceTableClock(store,a.code,deadline),r);
});
test('好友房超时摸到炸弹时仅自动使用拆弹；放回前不扣下一席时间',async()=>{
 const {store,a}=await openTimedCatRoom(true);
 const raw=await store.read(a.code),deadline=raw.game.turnClock.deadline;
 const r=await advanceTableClock(store,a.code,deadline);
 assert.equal(r.version,raw.version+1);assert.equal(r.game.turnCount,0);assert.equal(r.game.turnClock.id,'p0');
 assert.equal(r.game.pending?.kind,'insert');assert.equal(r.game.pending?.id,'p0');assert.equal(type(r.game.pending.card),'explode');G.assertState(r.game);
 assert.deepEqual(await advanceTableClock(store,a.code,deadline),r);
 const done=await advanceTableClock(store,a.code,r.game.turnClock.deadline);
 assert.equal(done.game.turnCount,1);assert.equal(done.game.turnClock.id,'p1');assert.equal(done.game.pending,null);
 assert.equal(done.version,r.version+1);G.assertState(done.game);
});
test('麻将点选自动同花三张，重选包含新点击牌且不会修改手牌',()=>{
 const hand=['m1','m3','m5','s2','s4','s8','p2','p9'],before=[...hand];
 assert.deepEqual(exchangeTriplet(hand,1),[1,0,2]);assert.deepEqual(exchangeTriplet(hand,4),[4,3,5]);assert.deepEqual(exchangeTriplet(hand,7),[]);assert.deepEqual(hand,before);
});
test('麻将所有阶段15秒计时，换牌/摸打动画不消耗玩家的操作时间',()=>{
 let g=presentMahjong(null,createSichuan([{id:'human',name:'你'},...['a','b','c'].map(id=>({id,name:id,ai:true}))]),'human',{type:'deal'},1000);
 assert.equal(g.presentation.clock.deadline,g.presentation.until+15000);
 assert.throws(()=>timedMahjongStep(g,'human',botMahjongAction(g,'human'),1001),/动作/);
 for(let n=0;n<250&&g.phase!=='finished';n++){
  const prior=g,id=mahjongActor(g),deadline=g.presentation.clock.deadline;assert.equal(advanceMahjongTimeout(g,deadline-1).changed,false);
  g=advanceMahjongTimeout(g,deadline).game;assert.notEqual(g,prior);
  for(let i=1;i<g.presentation.events.length;i++)assert.ok(g.presentation.events[i].startedAt>=g.presentation.events[i-1].endsAt);
  if(g.presentation.clock)assert.equal(g.presentation.clock.deadline,g.presentation.until+15000);
 }
 assert.equal(g.phase,'finished');assert.equal(g.players.reduce((sum,p)=>sum+p.score,0),0);
});
test('麻将按钮在牌桌和手牌之上；三款动画始终播放完整动画',()=>{
 const source=readFileSync(new URL('../app/sichuan-mahjong/tabletop-play.tsx',import.meta.url),'utf8');
 assert.ok(source.search(/\{controls\}<div className="mj-own-rack"(?:\s+[^>]*)?>/)>source.indexOf('四人围坐四川麻将牌桌'));
 for(const path of ['../app/holdem/choreography.css','../app/sichuan-mahjong/choreography.css','../public/exploding-kittens/choreography.css'])assert.doesNotMatch(readFileSync(new URL(path,import.meta.url),'utf8'),/prefers-reduced-motion/);
});
