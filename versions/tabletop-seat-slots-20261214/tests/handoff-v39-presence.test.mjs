import test from 'node:test';import assert from 'node:assert/strict';
import {createHoldem,applyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {holdemPresence,dealSchedule,publicHoldemScene,DEAL} from '../engine/holdem/presence.mjs';
const seats=Array.from({length:4},(_,i)=>({id:'p'+i,name:'玩家'+i}));const sum=v=>v.players.reduce((n,p)=>n+p.stack,0)+v.pot+v.inFlight;
test('物理发牌：两轮完整逐张送达，空位→背面→收齐翻面，所有观察者一致',()=>{
 for(let n=2;n<=8;n++){
  const g=createHoldem(Array.from({length:n},(_,i)=>({id:'p'+i,name:'玩家'+i})),{cinematic:true},1000),e=g.tableEvents[0],schedule=dealSchedule(e);assert.equal(e.endsAt,schedule.endsAt);
  const view=holdemView(g,'p0'),original=structuredClone(view);
  for(const f of schedule.flights){assert.equal(holdemPresence(view,f.arrivedAt-.01).holeSlots[f.id+'-'+f.index].state,'empty');assert.equal(holdemPresence(view,f.arrivedAt+.01).holeSlots[f.id+'-'+f.index].state,'back');assert.equal(f.arrivedAt-f.startedAt,DEAL.flight);}
  assert.equal(holdemPresence(view,schedule.flipAt+200).holeSlots['p0-0'].state,'flipping');
  assert.equal(holdemPresence(view,schedule.flippedAt+1).holeSlots['p0-1'].state,'face');
  assert.equal(holdemPresence(view,schedule.flippedAt+1).holeSlots['p1-0'].state,'back');
  for(const t of [1000,1400,1600,1900,2600,schedule.endsAt])assert.equal(sum(holdemPresence(view,t)),n*1000);
  assert.deepEqual(view,original);
 }
});
test('下注物体守恒：拿起前保留手边，拿起后仅在手中，落地后才进入底池',()=>{
 let g=createHoldem(seats,{cinematic:true},1000);const id=g.players[g.turn].id,before=publicHoldemScene(g),start=g.motionUntil+500;
 g=applyHoldem(g,id,{type:'raise',to:120},start);const e=g.tableEvents.at(-1),take=e.startedAt+.24*e.duration,land=e.startedAt+.76*e.duration,old=before.players.find(p=>p.id===id);
 const a=holdemPresence(holdemView(g,id),take-.01),b=holdemPresence(holdemView(g,id),take+.01),c=holdemPresence(holdemView(g,id),land+.01);
 assert.equal(a.players.find(p=>p.id===id).stack,old.stack);assert.equal(a.pot,before.pot);assert.equal(a.inFlight,0);
 assert.equal(b.players.find(p=>p.id===id).stack,old.stack-e.amount);assert.equal(b.pot,before.pot);assert.equal(b.inFlight,e.amount);
 assert.equal(c.pot,before.pot+e.amount);assert.equal(c.inFlight,0);for(const v of [a,b,c])assert.equal(sum(v),4000);
 for(const p of g.players)for(const card of p.hole)assert.equal(JSON.stringify(g.tableEvents).includes(card),false);
});
test('弃牌在拿起时离开牌位；派奖落地前不提前显示赢家和筹码',()=>{
 let g=createHoldem(seats.slice(0,2),{cinematic:true},0),actor=g.players[g.turn].id,start=g.motionUntil+10;
 g=applyHoldem(g,actor,{type:'fold'},start);const fold=g.tableEvents.find(e=>e.kind==='fold'),settle=g.tableEvents.find(e=>e.kind==='settle');
 assert.ok(settle.startedAt>=fold.endsAt);const view=holdemView(g,actor);
 assert.notEqual(holdemPresence(view,fold.startedAt+100).holeSlots[actor+'-0'].state,'empty');
 assert.equal(holdemPresence(view,fold.startedAt+fold.duration*.25).holeSlots[actor+'-0'].state,'empty');
 const prior=holdemPresence(view,settle.startedAt+settle.duration*.5),after=holdemPresence(view,settle.endsAt);
 assert.ok(!['between','finished'].includes(prior.phase));assert.ok(['between','finished'].includes(after.phase));assert.equal(sum(prior),2000);assert.equal(sum(after),2000);assert.equal(after.pot,0);
});
test('下一街牌位直到真实落牌为空；前一个动作和公共牌不会重影',()=>{
 let g=createHoldem(seats.slice(0,2),{cinematic:true},0);g=applyHoldem(g,g.players[g.turn].id,{type:'call'},g.motionUntil+10);g=applyHoldem(g,g.players[g.turn].id,{type:'check'},g.motionUntil+10);
 const e=g.tableEvents.find(e=>e.kind==='board'),view=holdemView(g,'p0'),a=holdemPresence(view,e.startedAt+100),b=holdemPresence(view,e.startedAt+1290);
 assert.equal(a.boardSlots[0].state,'empty');assert.equal(b.boardSlots[0].state,'back');assert.equal(b.boardSlots[1].state,'empty');
 assert.equal(sum(a),2000);assert.equal(sum(b),2000);
});

test('旧牌局没有新动画快照时仍显示对手暗牌数量，不暴露底牌身份',()=>{
 const g=createHoldem(seats,{cinematic:false},0),view=holdemView(g,'p0');assert.equal(view.players[1].hole.length,0);assert.equal(view.players[1].holeCount,2);
 const v=holdemPresence(view,100);assert.equal(v.holeSlots['p1-0'].state,'back');assert.equal(v.holeSlots['p1-1'].value,undefined);
});
