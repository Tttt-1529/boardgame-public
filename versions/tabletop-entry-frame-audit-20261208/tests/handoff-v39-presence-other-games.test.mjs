import{drawTiming}from'../public/exploding-kittens/draw-timing.mjs';
import {MAHJONG_DEAL} from '../public/tabletop-presence-timing.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import * as C from '../public/exploding-kittens/engine.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {createSichuan,mahjongActor,botMahjongAction,applySichuan,mahjongView} from '../engine/mahjong/sichuan.mjs';
import {presentMahjong,timedMahjongStep} from '../engine/mahjong/table-presentation.mjs';
import {mahjongPresence} from '../engine/mahjong/presence.mjs';
const players=[{id:'human',name:'你'},...[0,1,2].map(i=>({id:'bot'+i,name:'电脑'+i,ai:true}))];
test('猫咪发牌守恒：牌离堆后只在途中，到手才计数，背面不提前泄漏',()=>{
 for(let count=2;count<=5;count++){
  const g=C.createGame({players:count,seed:42,cinematic:true,now:1000}),view=C.viewFor(g,'p0'),e=g.tableMotions[0],total=view.deckCount+count*e.cardsPerPlayer;
  for(let t=e.startedAt;t<e.endsAt;t+=47){const v=catPresenceView(view,'p0',t);assert.equal(v.deckCount+v.players.reduce((n,p)=>n+p.handCount,0)+(v.presenceInFlight??0),total);assert.equal(v.players[0].hand.length,v.players[0].handCount);}
  const early=catPresenceView(view,'p0',e.startedAt+100);assert.equal(early.players[0].handCount,0);assert.equal(early.presenceMasked,true);
  assert.equal(view.presence.before.hands,undefined);assert.deepEqual(view.presence.before.ownHand,[]);
 }
});
test('猫咪抽牌：牌堆在拿起时减1，手牌在交接时才加1；客席不泄露抽到的牌',()=>{
 let g=C.createGame({players:3,seed:123,cinematic:true,now:1000});const index=g.deck.findIndex(c=>C.CARDS[c].type!=='explode');g.deck.unshift(...g.deck.splice(index,1));const drawn=g.deck[0],old=g.players[0].hand.length,n=g.deck.length;
 g=C.act(g,'p0',{type:'draw'},g.motionUntil+20);const e=g.tableMotions.at(-1),view=C.viewFor(g,'p0');
 const a=catPresenceView(view,'p0',e.startedAt+drawTiming(e).takeAt-1),b=catPresenceView(view,'p0',e.startedAt+drawTiming(e).faceAt),c=catPresenceView(view,'p0',e.startedAt+drawTiming(e).landAt+1);
 assert.equal(a.deckCount,n);assert.equal(a.players[0].hand.length,old);assert.equal(b.deckCount,n-1);assert.equal(b.players[0].hand.length,old);assert.equal(c.players[0].hand.length,old+1);
 const other=C.viewFor(g,'p1');assert.equal(other.presence.before.hands,undefined);assert.equal(JSON.stringify(other).includes(drawn),false);
});
test('麻将发牌：52张依次离墙到手，墙+手+途中始终108，自己的牌收齐后才揭开',()=>{
 const raw=createSichuan(players),g=presentMahjong(null,raw,'human',{type:'deal'},1000),e=g.presentation.events[0];
 for(let t=e.startedAt;t<e.endsAt;t+=37){const v=mahjongPresence(g,t);assert.equal(v.wall.length+v.players.reduce((n,p)=>n+p.hand.length,0)+(v.inFlight??0),108);}
 assert.equal(mahjongPresence(g,1100).players[0].hand.length,0);assert.equal(mahjongPresence(g,1100).maskOwnHand,true);
 assert.equal(mahjongPresence(g,e.startedAt+MAHJONG_DEAL.revealAt+50).players[0].hand.length,13);assert.equal(mahjongPresence(g,e.startedAt+MAHJONG_DEAL.revealAt+50).maskOwnHand,false);
});
test('麻将换三张：离手、暂放桌心、四方传递、收到才回手；对手视图不含快照和选牌',()=>{
 let g=presentMahjong(null,createSichuan(players),'human',{type:'deal'},0);
 for(let i=0;i<4;i++){
  const id=mahjongActor(g),action=botMahjongAction(g,id),start=g.presentation.until+10;g=timedMahjongStep(g,id,action,start);
  const e=g.presentation.events[0],early=mahjongPresence(g,e.startedAt+e.duration*.1),carry=mahjongPresence(g,e.startedAt+e.duration*.5),land=mahjongPresence(g,e.startedAt+e.duration*.8);
  assert.equal(early.players.find(p=>p.id===id).hand.length,13);assert.equal(carry.players.find(p=>p.id===id).hand.length,10);assert.equal(land.players.find(p=>p.id===id).hand.length,10);
  assert.equal(land.exchangePackets[id],3);const view=mahjongView(g,'human');assert.equal(view.presentation.before,undefined);assert.equal(view.presentation.action,undefined);
 }
 const receive=g.presentation.events.at(-1),mid=mahjongPresence(g,receive.startedAt+receive.duration*.5),done=mahjongPresence(g,receive.endsAt+1);
 assert.equal(mid.players.reduce((n,p)=>n+p.hand.length,0),40);assert.equal(done.players.reduce((n,p)=>n+p.hand.length,0),52);
});
test('麻将摸打：出牌未落下时河内没有副本，摸牌未到手前不得先显示',()=>{
 let raw=createSichuan(players);
 while(['exchange','dingque'].includes(raw.phase)){const id=mahjongActor(raw);raw=applySichuan(raw,id,botMahjongAction(raw,id));}
 const id=mahjongActor(raw),action=botMahjongAction(raw,id),g=presentMahjong(raw,applySichuan(raw,id,action),id,action,1000),e=g.presentation.events.find(e=>e.kind==='discard');
 assert.ok(e);const old=raw.players.find(p=>p.id===id),a=mahjongPresence(g,e.startedAt+e.duration*.1),b=mahjongPresence(g,e.startedAt+e.duration*.5),c=mahjongPresence(g,e.startedAt+e.duration*.8);
 assert.equal(a.players.find(p=>p.id===id).hand.length,old.hand.length);assert.equal(b.players.find(p=>p.id===id).hand.length,old.hand.length-1);assert.equal(b.players.find(p=>p.id===id).discards.length,old.discards.length);assert.equal(c.players.find(p=>p.id===id).discards.length,old.discards.length+1);
 if(g.presentation.events.some(e=>e.kind==='draw')){const draw=g.presentation.events.find(e=>e.kind==='draw'),v=mahjongPresence(g,draw.startedAt+draw.duration*.5);assert.equal(v.players[g.turn].hand.length,g.players[g.turn].hand.length-1);}
});

