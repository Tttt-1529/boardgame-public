import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createHoldem,applyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {dealSchedule,settlementSchedule,holdemPresence,holdemMotionDuration} from '../engine/holdem/presence.mjs';
import * as C from '../public/exploding-kittens/engine.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {catMotionHTML} from '../public/exploding-kittens/paws.mjs';
import {handIntent,targetChoices} from '../public/exploding-kittens/hand-interaction.mjs';
import {MOTION_PROFILE,POKER_DEAL,CAT_DEAL,MAHJONG_DEAL,catDealTiming,pokerDealTiming} from '../public/tabletop-presence-timing.mjs';
const seats=[{id:'a',name:'甲'},{id:'b',name:'乙'}],sum=v=>v.players.reduce((n,p)=>n+p.stack,0)+v.pot+v.inFlight;
test('精修发牌：两人德扑4.732秒；2–8人各张到手与翻面都在解锁前',()=>{
 for(let n=2;n<=8;n++){const g=createHoldem(Array.from({length:n},(_,i)=>({id:'p'+i,name:'玩家'+i})),{cinematic:true},0),e=g.tableEvents[0],s=dealSchedule(e);assert.equal(e.motionProfile,MOTION_PROFILE);assert.equal(s.endsAt,g.motionUntil);assert.ok(s.flights.every(f=>f.arrivedAt<=s.flipAt));assert.ok(s.flippedAt<s.endsAt);assert.equal(s.flights[0].arrivedAt-s.flights[0].startedAt,POKER_DEAL.flight);if(n===2){assert.equal(g.motionUntil,4732);assert.ok(g.motionUntil>4500&&g.motionUntil<5310);}assert.equal(g.actionClock.startedAt,g.motionUntil);}
 assert.equal(MAHJONG_DEAL.duration,4200);assert.ok(MAHJONG_DEAL.revealAt+MAHJONG_DEAL.flip<MAHJONG_DEAL.duration);
});
test('正在运行的旧发牌记录保持旧节奏，不因升级突然补牌或提前翻面',()=>{
 const balanced=pokerDealTiming({motionProfile:'balanced-20261029'});assert.equal(balanced.lead,3200);assert.equal(balanced.step,560);assert.equal(balanced.flight,560);assert.equal(balanced.lead+4*balanced.step+balanced.rest+balanced.flip+balanced.tail,6440);
 let g=createHoldem(seats,{cinematic:true},0);const e=g.tableEvents[0];delete e.motionProfile;e.duration=e.endsAt=8200;g.motionUntil=8200;
 const s=dealSchedule(e);assert.equal(s.flights[0].startedAt,3800);assert.equal(s.endsAt,8200);assert.equal(s.timing.flight,760);
 const v=holdemPresence(holdemView(g,'a'),4000);assert.equal(v.holeSlots['a-0'].state,'empty');assert.equal(v.holeSlots['b-0'].state,'empty');
});
test('中速拆弹猫：渲染、投影与CSS共用发牌时序；2–5人仍守恒且不暴露别人手牌',()=>{
 for(let n=2;n<=5;n++){const g=C.createGame({players:n,cinematic:true,now:0,seed:45}),v=C.viewFor(g,'p0'),e=g.tableMotions[0],t=catDealTiming(e),html=catMotionHTML(v,'p0',100);
 assert.equal(e.duration,t.lead+n*e.cardsPerPlayer*t.step+t.tail);assert.match(html,new RegExp('--deal-flight:'+CAT_DEAL.flight+'ms'));assert.ok(e.duration<(1100+n*e.cardsPerPlayer*140+900));for(let now=0;now<e.endsAt;now+=31){const p=catPresenceView(v,'p0',now);assert.equal(p.deckCount+p.players.reduce((n,p)=>n+p.handCount,0)+(p.presenceInFlight??0),v.deckCount+n*e.cardsPerPlayer);}assert.equal(v.players[1].hand,undefined);}
});
test('荷官耙依次派奖：主池/边池/退款逐席交接，仅一路在途，筹码守恒',()=>{
 const before={phase:'showdown',turn:null,currentBet:100,minRaise:20,boardCount:5,pot:300,players:[{id:'a',stack:900,streetBet:100,contribution:100,holeCount:2,folded:false},{id:'b',stack:800,streetBet:200,contribution:200,holeCount:2,folded:false}]},after=structuredClone(before);after.phase='between';after.pot=0;after.players[0].stack=1100;after.players[1].stack=900;
 const payouts=[{id:'a',amount:150},{id:'b',amount:100},{id:'a',amount:50}],duration=holdemMotionDuration('settle',{payouts}),e={kind:'settle',seq:1,hand:1,motionProfile:MOTION_PROFILE,startedAt:100,endsAt:100+duration,duration,before,after,payouts};
 const schedule=settlementSchedule(e);assert.equal(schedule.length,2);assert.deepEqual(schedule.map(p=>p.amount),[200,100]);assert.ok(schedule[0].endsAt<=schedule[1].startedAt);
 const game={hand:1,phase:'between',turn:null,players:after.players.map(p=>({...p,hole:[]})),board:[],motionUntil:e.endsAt,tableEvents:[e]};
 for(let now=e.startedAt;now<=e.endsAt;now+=11){const v=holdemPresence(game,now);assert.equal(sum(v),2000);assert.ok(schedule.filter(p=>now>=p.pickupAt&&now<p.landedAt).length<=1);}
 const mid=holdemPresence(game,(schedule[1].pickupAt+schedule[1].landedAt)/2);assert.equal(mid.players[0].stack,1100);assert.equal(mid.players[1].stack,800);assert.equal(mid.inFlight,100);assert.equal(mid.pot,0);
});
test('头像选择仅用公开玩家状态；悬停/取消选择不改变引擎状态',()=>{
 const g=C.createGame({players:4,swap:true,seed:18}),view=C.viewFor(g,'p0'),before=structuredClone(view);
 const selection={mode:'pair',cards:[]};assert.equal(targetChoices(view,'p0',selection).length,3);view.players[1].alive=false;view.players[2].handCount=0;assert.deepEqual(targetChoices(view,'p0',selection).map(p=>p.id),['p3']);assert.equal(view.players[1].hand,undefined);
 const copy=structuredClone(before);for(const card of before.players[0].hand)handIntent(before,'p0',null,null,card);assert.deepEqual(before,copy);
});
test('选牌不跳层、不移到中间；弃牌区属于荷官发牌区，派奖用专属工具而非复制手部',()=>{
 const css=readFileSync(new URL('../public/exploding-kittens/presence.css',import.meta.url),'utf8'),table=readFileSync(new URL('../app/holdem/presence-table.tsx',import.meta.url),'utf8');
 assert.match(css,/z-index:var\(--fan-z\)!important/);assert.match(css,/translate\(-50%,-62%\) rotate\(var\(--fan-angle\)\)/);assert.match(table,/presence-dealing-zone/);assert.match(table,/data-tool="chip-pusher"/);assert.match(table,/settlementSchedule\(e\)/);
});

