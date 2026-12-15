import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/exploding-kittens/engine.mjs';
import {drawArrival,drawTiming,insertTiming,transferTiming,drawBeat,transferCard,observedDrawTiming,observedTransferTiming} from '../public/exploding-kittens/draw-timing.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {catMotionHTML,catPaw} from '../public/exploding-kittens/paws.mjs';
import {observedDrawPose,swapCargo} from '../public/exploding-kittens/card-flight.mjs';
import {cardGrip} from '../public/exploding-kittens/card-grip.mjs';
import {transferPose} from '../public/exploding-kittens/transfer-motion.mjs';

function fixture(hands,top){
 const s=G.createGame({seats:hands.map((_,i)=>({name:'猫'+i,ai:false})),seed:42,swap:true,seer:true,reverse:true,cinematic:false});
 const pool=[...s.deck,...s.players.flatMap(p=>p.hand)],take=t=>pool.splice(pool.findIndex(c=>G.CARDS[c].type===t),1)[0];
 for(const [i,p]of s.players.entries())p.hand=hands[i].map(take);
 s.deck=[...(top?[take(top)]:[]),...pool];G.assertState(s);
 return G.enableTimedGame(s,1000);
}
const step=(s,id,a)=>G.act(s,id,a,Math.max(1000,s.motionUntil)+1);
test('新摸牌和炸弹插回较快，旧记录仍使用原时序',()=>{
 let s=fixture([['defuse','skip'],['attack']],'taco');s=step(s,'p0',{type:'draw'});const m=s.tableMotions.at(-1);
 assert.equal(m.drawVersion,23);assert.equal(m.duration,2400);
 const t=drawTiming(m),early=catPresenceView(G.viewFor(s,'p0'),'p0',m.startedAt+t.takeAt-1),taken=catPresenceView(G.viewFor(s,'p0'),'p0',m.startedAt+t.takeAt),land=catPresenceView(G.viewFor(s,'p0'),'p0',m.startedAt+t.landAt);
 assert.equal(early.deckCount,taken.deckCount+1);assert.equal(early.players[0].handCount,land.players[0].handCount-1);
 assert.equal(drawTiming({drawVersion:22}).duration,3400);assert.equal(drawBeat({drawVersion:22,startedAt:0,duration:3400},1350).stage,'turn');assert.equal(insertTiming({insertVersion:22}).duration,1700);
 s=fixture([['defuse','skip'],['attack']],'explode');s=step(s,'p0',{type:'draw'});assert.equal(s.tableMotions.find(x=>x.kind==='draw').duration,1000);
 s=step(s,'p0',{type:'insert',position:0});assert.equal(s.tableMotions.at(-1).duration,1200);
});
test('交换动画不虚构空手牌，使用行动后对方的真实公开数量',()=>{
 for(const hands of [[['swap'],['skip','defuse']],[['swap','skip'],[]],[['swap'],[]],[['swap','skip'],['defuse']]]){
  let s=fixture(hands);s=step(s,'p0',{type:'play',card:s.players[0].hand[0],target:'p1'});const m=s.tableMotions.at(-1);
  assert.equal(m.kind,'swap');assert.deepEqual(swapCargo(G.viewFor(s,'p0'),m).map(x=>[x.from,x.count]),[['p0',hands[0].length-1],['p1',hands[1].length]].filter(x=>x[1]>0));
 }
});
test('旁观摸牌直到解锁才收进对手手牌',()=>{
 let state=fixture([['defuse','skip'],['attack']],'taco');
 state=step(state,'p0',{type:'draw'});
 const motion=state.tableMotions.at(-1),view=G.viewFor(state,'p1');
 assert.equal(drawArrival(motion,'p1'),2400);
 assert.equal(drawArrival(motion,'p0'),2300);
 assert.equal(catPresenceView(view,'p1',motion.endsAt-1).players[0].handCount,2);
 assert.equal(catPresenceView(view,'p1',motion.endsAt).players[0].handCount,3);
});
test('炸弹和普通牌共用起手轨迹，入手前分为翻牌和停顿',()=>{
 const normal=step(fixture([['defuse','skip'],['attack']],'taco'),'p0',{type:'draw'});
 const bomb=step(fixture([['defuse','skip'],['attack']],'explode'),'p0',{type:'draw'});
 const draw=state=>state.tableMotions.find(m=>m.kind==='draw');
 const source={x:20,y:40,w:60,h:90,angle:-7},stop={x:203,y:140,w:55,h:79,angle:0},target={x:255,y:164,w:24,h:34,angle:0};
 const plain=draw(normal),danger=draw(bomb),{takeAt,stopAt,faceAt,insertAt}=observedDrawTiming(plain);
 const pose=(motion,t)=>observedDrawPose(motion,t,source,stop,target);
 assert.deepEqual(observedDrawTiming(danger),observedDrawTiming(plain));
 for(const time of [0,takeAt,(takeAt+stopAt)/2,stopAt-1]){
  assert.deepEqual(pose(plain,time),pose(danger,time));
 }
 assert.equal(insertAt-stopAt,750);
 assert.equal(pose(plain,stopAt).stage,'look');
 assert.deepEqual(pose(plain,insertAt-1),pose(plain,stopAt));
 assert.equal(pose(plain,insertAt).stage,'insert');
 assert.equal(pose(plain,plain.duration).x,target.x);
 assert.equal(pose(danger,stopAt).flip,0);
 assert.equal(pose(danger,(stopAt+faceAt)/2).flip,90);
 assert.equal(pose(danger,faceAt).flip,180);
 assert.equal(danger.endsAt,bomb.tableMotions.at(-1).startedAt);
 const before=state=>catPresenceView(G.viewFor(state,'p1'),'p1',draw(state).startedAt+stopAt-1);
 for(const field of ['bombsInDeck','deckCount','discard','log'])assert.deepEqual(before(normal)[field],before(bomb)[field]);
 assert.equal(catPresenceView(G.viewFor(bomb,'p1'),'p1',danger.endsAt).bombsInDeck,before(bomb).bombsInDeck-1);
});
test('索要收牌，仅参与方可见实体身份，只有接收方得到插牌占位',()=>{
 let s=fixture([['favor'],['skip','attack'],['future']]);s=step(s,'p0',{type:'play',card:s.players[0].hand[0],target:'p1'});
 const c=s.players[1].hand[0];s=step(s,'p1',{type:'give',card:c});const m=s.tableMotions.at(-1),t=transferTiming(m);
 assert.equal(m.transferVersion,23);assert.equal(m.duration,2200);assert.equal(t.landAt,2120);
 for(const id of ['p0','p1','p2']){
  const v=G.viewFor(s,id),before=catPresenceView(v,id,m.startedAt+t.takeAt-1),taken=catPresenceView(v,id,m.startedAt+t.takeAt),insert=catPresenceView(v,id,m.startedAt+t.fanAt),land=catPresenceView(v,id,id==='p0'?m.startedAt+t.landAt:m.endsAt);
  assert.equal(transferCard(v,id,m),id==='p2'?null:c);
  assert.equal(before.players[1].handCount,taken.players[1].handCount+1);
  assert.equal(insert.players[0].handCount,land.players[0].handCount-1);
  if(id!=='p0')assert.equal(catPresenceView(v,id,m.endsAt-1).players[0].handCount,insert.players[0].handCount);
  assert.equal(insert.transferPresentation?.card,id==='p0'?c:undefined);
  if(id==='p2')assert(!JSON.stringify(v).includes(c));
 }
});
test('旁观顺手牵羊和索要在收牌前停顿，收牌人仍可翻看',()=>{
 const source={x:10,y:20,w:24,h:34},peek={x:200,y:150,w:124,h:177},target={x:410,y:310,w:24,h:34};
 for(const kind of ['steal','give']){
  const motion={kind,transferVersion:23,startedAt:1000,duration:2200};
  const timing=transferTiming(motion);
  const at=offset=>transferPose(motion,motion.startedAt+offset,source,peek,target,false);
  const {takeAt,stopAt,insertAt}=observedTransferTiming(motion);
  const lifted=at((takeAt+stopAt)/2),paused=at(stopAt),beforeInsert=at(insertAt-1),last=at(motion.duration-1);
  assert.equal(insertAt-stopAt,750);
  assert.equal(lifted.stage,'lift');assert.equal(paused.stage,'look');assert.equal(last.stage,'insert');
  assert.equal(paused.x,peek.x);assert.equal(beforeInsert.x,peek.x);
  assert.ok(lifted.x<paused.x&&paused.x<last.x);
  for(const pose of [lifted,paused,beforeInsert,last]){
   assert.equal(pose.face,0);assert.equal(pose.visible,true);
  }
  assert.equal(at(motion.duration).visible,false);
  const own=transferPose(motion,motion.startedAt+timing.faceAt,source,peek,target,true);
  assert.equal(own.stage,'look');assert.equal(own.face,1);assert.equal(own.x,peek.x);
 }
});
test('开局飞行暗牌印刷图案与猫爪底部居中定位',()=>{
 const s=G.createGame({players:3,cinematic:true,now:1000,seed:42}),html=catMotionHTML(G.viewFor(s,'p0'),'p0',1000);
 assert.equal((html.match(/cat-back-image/g)||[]).length,15);assert.match(html,/deck-back.svg/);assert.doesNotMatch(catPaw(),/paw-thumb|M34 84 44 96/);
 assert.deepEqual(cardGrip(100,100,80,140,0),{x:100,y:168.6});
});
