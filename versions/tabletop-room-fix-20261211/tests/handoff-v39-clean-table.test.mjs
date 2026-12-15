import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHoldem,applyHoldem,holdemView,advanceHoldemTime,startHand,rebuyHoldem} from '../engine/holdem/game.mjs';
import {holdemPresence} from '../engine/holdem/presence.mjs';
import {foldHandPose,handAxis} from '../engine/holdem/hand-motion.mjs';
import * as C from '../public/exploding-kittens/engine.mjs';
import {futureSchedule} from '../public/exploding-kittens/future.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {catMotionHTML} from '../public/exploding-kittens/paws.mjs';
import {renderTable} from '../public/exploding-kittens/ui.mjs';
import {pokerDealTiming,pokerStreetTiming,POKER_DEAL,POKER_STREET} from '../public/tabletop-presence-timing.mjs';
const seats=[{id:'a',name:'甲'},{id:'b',name:'乙'}];
test('发牌再加速1.3倍，v3.4在途事件保持原速，下注时长不变',()=>{
 const old=pokerDealTiming({motionProfile:'right-hand-20261029'}),street=pokerStreetTiming({motionProfile:'right-hand-20261029'});
 assert.equal(old.flight,430);assert.equal(street.flight,560);
 assert.ok(Math.abs(POKER_DEAL.flight-old.flight/1.3)<1);assert.ok(Math.abs(POKER_STREET.flight-street.flight/1.3)<1);
 assert.equal(POKER_DEAL.blindDuration,old.blindDuration);
});
test('全下按三条街分别烧一张暗牌，暗牌不进入公共视图或动画',()=>{
 let g=createHoldem(seats,{cinematic:true},0);g=applyHoldem(g,'a',{type:'raise',to:1000},g.motionUntil);g=applyHoldem(g,'b',{type:'call'},g.motionUntil);
 const run=g.tableEvents.filter(e=>['burn','board'].includes(e.kind));assert.deepEqual(run.map(e=>e.kind),['burn','board','burn','board','burn','board']);
 assert.deepEqual(run.filter(e=>e.kind==='board').map(e=>e.count),[3,4,5]);assert.equal(g.burned.length,3);assert.equal(g.deck.length,40);
 assert.equal(new Set([...g.deck,...g.burned,...g.board,...g.players.flatMap(p=>p.hole)]).size,52);
 const view=holdemView(g,'a');assert.equal(view.burned,undefined);assert.equal(view.deck,undefined);
 for(const c of g.burned)assert.ok(!JSON.stringify(view).includes(c));
 for(let i=0;i<run.length;i++){if(i)assert.ok(run[i].startedAt>=run[i-1].endsAt);const e=run[i];if(e.kind==='burn'){assert.equal(holdemPresence(view,e.startedAt+e.duration*.5).burnCount,e.before.burnCount);assert.equal(holdemPresence(view,e.endsAt).burnCount,e.after.burnCount);}}
});
test('派奖动画结束后才开始10秒倒计时，自动/手动不会双发，筹码仍守恒',()=>{
 let g=createHoldem(seats,{cinematic:true},0);g=applyHoldem(g,'a',{type:'fold'},g.motionUntil);
 assert.equal(g.nextHandAt,g.motionUntil+10000);assert.equal(advanceHoldemTime(g,g.nextHandAt-1).changed,false);
 const result=advanceHoldemTime(g,g.nextHandAt);assert.equal(result.changed,true);assert.equal(result.game.hand,2);assert.equal(result.game.nextHandAt,null);
 assert.equal(result.game.players.reduce((n,p)=>n+p.stack+p.contribution,0),2000);
 const manual=startHand(g,g.motionUntil+1);assert.equal(advanceHoldemTime(manual,g.nextHandAt).game.hand,2);
});
test('不足两人有筹码不自动循环；补码后可重新进入10秒倒计时',()=>{
 let g=createHoldem(seats,{cinematic:false},0);g.phase='finished';g.actionClock=null;g.players[0].stack=2000;g.players[1].stack=0;g.nextHandAt=null;
 assert.equal(advanceHoldemTime(g,100000).changed,false);g=rebuyHoldem(g,'b',1000);
 const r=advanceHoldemTime(g,100000);assert.equal(r.game.nextHandAt,110000);assert.equal(advanceHoldemTime(r.game,110000).game.hand,2);
});
test('夹牌弃牌：先拿起，夹持到释放点，再独立飞往弃牌堆；始终是暗牌',()=>{
 const owner={x:300,y:500},from={x:350,y:450},to={x:200,y:100},axis=handAxis(owner,to);
 for(let f=0;f<=1;f+=.01){const p=foldHandPose({owner,from,to,axis,f});assert.equal(p.held,f>=.24&&f<.48);assert.equal(p.inFlight,f>=.24&&f<.76);if(p.held)assert.deepEqual(p.card,p.hand);}
 const p=foldHandPose({owner,from,to,axis,f:.76});assert.deepEqual(p.card,to);
 const source=readFileSync(new URL('../app/holdem/presence-table.tsx',import.meta.url),'utf8');assert.match(source,/foldHandPose/);assert.match(source,/data-held/);assert.match(source,/is-winner/);
});
function futureGame(){for(let seed=0;seed<200;seed++){let g=C.createGame({players:3,seed,cinematic:true,now:0});const a=C.legalActions(g,'p0').find(a=>a.type==='play'&&C.CARDS[a.card].type==='future');if(!a)continue;g=C.act(g,'p0',a,g.motionUntil);while(g.pending?.kind==='reaction')g=C.act(g,C.actorId(g),{type:'pass'},g.motionUntil);return g;}throw Error('fixture');}
test('预见未来只翻给本人看：依次翻牌，全部翻完停1秒，按原顺序归还，无常驻助手',()=>{
 const g=futureGame(),m=g.tableMotions.at(-1),s=futureSchedule(m.count),own=C.viewFor(g,'p0'),other=C.viewFor(g,'p1'),deck=[...g.deck];
 assert.equal(m.kind,'future');assert.equal(s.returnAt-s.flippedAt,1000);assert.equal(m.duration,s.duration);assert.ok(!('cards'in m));
 assert.equal(other.privateEvent,null);const html=catMotionHTML(own,'p0',m.startedAt+s.flippedAt+100),masked=catMotionHTML(other,'p1',m.startedAt+s.flippedAt+100);
 assert.equal((html.match(/class="cat-peek-front"/g)??[]).length,3);assert.equal((masked.match(/class="cat-peek-front"/g)??[]).length,0);
 const during=catPresenceView(own,'p0',m.startedAt+s.spreadAt);assert.equal(during.deckCount+3,own.deckCount);assert.equal(catPresenceView(own,'p0',m.startedAt+s.landedAt).deckCount,own.deckCount);
 const after=renderTable(own,{myId:'p0',now:m.endsAt+1});assert.doesNotMatch(after,/记忆助手|future-cards|bomb-note|NOPE/);assert.deepEqual(g.deck,deck);C.assertState(g);
});
test('放回炸弹的选项位于桌面手牌上方，反制文本只保留出牌人与对象',()=>{
 let g=C.createGame({seed:12,players:3,swap:true,cinematic:true,now:0,deckProfile:C.SWAPPED_DECK_PROFILE});g=C.act(g,'p0',{type:'draw'},g.motionUntil);assert.equal(g.pending.kind,'insert');
 const h=renderTable(C.viewFor(g,'p0'),{myId:'p0',now:g.motionUntil+1});assert.ok(h.indexOf('cat-table-choices')<h.indexOf('cat-own-hand-zone'));assert.match(h,/秘密放回炸弹/);assert.match(h,/min="1"/);assert.doesNotMatch(h,/NOPE|记忆助手|页面记住/);
});
