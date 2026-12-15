import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHoldem,applyHoldem,holdemView} from '../engine/holdem/game.mjs';
import {holdemPresence,settlementSchedule} from '../engine/holdem/presence.mjs';
import {POKER_SHOWDOWN} from '../public/tabletop-presence-timing.mjs';
import * as C from '../public/exploding-kittens/engine.mjs';
import {renderTable,activityHTML} from '../public/exploding-kittens/ui.mjs';
import {catArt} from '../public/exploding-kittens/art.mjs';
import {blindTakeHTML} from '../public/exploding-kittens/physical-table.mjs';
import {handleTableRequest,MemoryTableRoomStore} from '../server/table-rooms.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const seats=[{id:'a',name:'甲'},{id:'b',name:'乙'}];
const total=v=>v.players.reduce((n,p)=>n+p.stack,0)+v.pot+v.inFlight;

test('德扑：翻完牌0.3秒才亮赢家，亮框0.7秒后才开始木板推杆派奖',()=>{
 assert.deepEqual(POKER_SHOWDOWN,{flip:450,compare:300,duration:750,winnerHold:700});
 let g=createHoldem(seats,{cinematic:true},0);
 g=applyHoldem(g,'a',{type:'raise',to:1000},g.motionUntil);g=applyHoldem(g,'b',{type:'call'},g.motionUntil);
 const reveal=g.tableEvents.find(e=>e.kind==='showdown'),winner=g.tableEvents.find(e=>e.kind==='winner'),pay=g.tableEvents.find(e=>e.kind==='settle');
 assert.ok(reveal&&winner&&pay);assert.equal(winner.startedAt,reveal.startedAt+450+300);assert.equal(winner.duration,700);assert.equal(pay.startedAt,winner.startedAt+700);
 const v=holdemView(g,'a');
 assert.equal(holdemPresence(v,reveal.startedAt-1).holeSlots['b-0'].state,'back');
 assert.equal(holdemPresence(v,reveal.startedAt+225).holeSlots['b-0'].state,'flipping');
 for(const at of[reveal.startedAt+450,reveal.endsAt-1]){const p=holdemPresence(v,at);assert.equal(p.holeSlots['b-0'].state,'face');assert.equal(!!p.winnerReady,false);assert.equal(p.pot,2000);assert.equal(p.inFlight,0);assert.deepEqual(p.players.map(p=>p.stack),[0,0]);}
 for(const at of[winner.startedAt,winner.endsAt-1]){const p=holdemPresence(v,at);assert.equal(p.winnerReady,true);assert.equal(p.pot,2000);assert.equal(p.inFlight,0);assert.deepEqual(p.players.map(p=>p.stack),[0,0]);}
 for(let at=0;at<=g.motionUntil;at+=19)assert.equal(total(holdemPresence(v,at)),2000);
 assert.ok(settlementSchedule(pay)[0].pickupAt>pay.startedAt);assert.equal(holdemPresence(v,g.motionUntil).pot,0);
});

test('德扑：弃牌获胜不翻开赢家底牌，先亮框0.7秒；自动下一手从派奖完才计时',()=>{
 let g=createHoldem(seats,{cinematic:true},0);g=applyHoldem(g,'a',{type:'fold'},g.motionUntil);
 assert.equal(g.tableEvents.some(e=>e.kind==='showdown'),false);const win=g.tableEvents.find(e=>e.kind==='winner'),pay=g.tableEvents.find(e=>e.kind==='settle');
 assert.equal(pay.startedAt,win.startedAt+700);assert.equal(g.nextHandAt,g.motionUntil+10000);
 const v=holdemView(g,'a');assert.equal(v.players[1].hole.length,0);assert.equal(holdemPresence(v,win.startedAt+300).holeSlots['b-0'].state,'back');
});

test('德扑美术：背面俯视握筹码、双手洗牌和剪刀夹牌，不含耙齿或掌纹',()=>{
 const art=read('app/holdem/dealer-art.tsx')+read('app/holdem/reference-grip.tsx')+read('app/holdem/reference-gestures.tsx'),table=read('app/holdem/presence-table.tsx');
 assert.match(art,/data-view-angle="80"/);assert.match(art,/curled-grip/);assert.match(art,/scissors/);assert.match(art,/shuffle-grip/);assert.match(art,/dealer-paddle-art/);assert.doesNotMatch(art,/DealerRake|rake-tooth|palm-crease/);
 const shuffle=read('app/holdem/riffle-shuffle.tsx');assert.match(table,/<RiffleShuffle/);assert.match(shuffle,/<TableHand layer="back"/);assert.match(shuffle,/<TableHand layer="front"/);assert.match(shuffle,/riffle-packet/);assert.match(shuffle,/\[-1,1\]/);assert.match(table,/<DealerPaddle/);assert.match(table,/v\.winnerReady/);
});

const type=c=>C.CARDS[c].type;
function give(s,id,t,count=1){const p=C.player(s,id);while(p.hand.filter(c=>type(c)===t).length<count){const src=[s.deck,s.unused,...s.players.filter(q=>q!==p).map(p=>p.hand)].find(a=>a.some(c=>type(c)===t));assert.ok(src);p.hand.push(...src.splice(src.findIndex(c=>type(c)===t),1));}C.assertState(s);return p.hand.find(c=>type(c)===t);}
function base(cinematic=false){const s=C.createGame({players:3,swap:true,seer:true,seed:72,cinematic,now:0});for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}C.assertState(s);return s;}
const ids=s=>[...s.deck,...s.unused,...s.discard,...s.players.flatMap(p=>p.hand)];

test('拆弹猫：扩展共60张，其中交换2/先知2；旧经典局56张原样兼容',()=>{
 for(const n of[2,3,4,5]){const s=C.createGame({players:n,swap:true,seer:true,seed:42,deckProfile:C.SWAPPED_DECK_PROFILE});assert.equal(ids(s).length,60);for(const t of['swap','seer'])assert.equal(ids(s).filter(c=>type(c)===t).length,2);assert.equal(s.deck.filter(c=>type(c)==='explode').length,n-1);C.assertState(s);}
 const old=C.createGame({seed:42,deckProfile:C.SWAPPED_DECK_PROFILE});delete old.rules.seer;assert.equal(ids(old).length,56);assert.equal(ids(old).some(c=>['swap','seer'].includes(type(c))),false);C.assertState(old);
});

test('拆弹猫：先知只给本人下一张炸弹位置，牌序不变，3秒后结果消失',()=>{
 let s=base(true),card=give(s,'p0','seer'),deck=[...s.deck],position=deck.findIndex(c=>type(c)==='explode')+1;s=C.act(s,'p0',{type:'play',card},s.motionUntil);
 const e=s.tableMotions.at(-1);assert.equal(e.kind,'seer');assert.equal(e.duration,3000);assert.deepEqual(s.deck,deck);assert.equal(C.viewFor(s,'p0').privateEvent.position,position);
 assert.equal(C.viewFor(s,'p1').privateEvent,null);assert.equal(C.viewFor(s,'p1').knowledge.bombIndex,null);assert.equal(e.position,undefined);assert.equal(e.bombIndex,undefined);
 const own=renderTable(C.viewFor(s,'p0'),{myId:'p0',now:e.startedAt+100}),other=renderTable(C.viewFor(s,'p1'),{myId:'p1',now:e.startedAt+100}),after=renderTable(C.viewFor(s,'p0'),{myId:'p0',now:e.endsAt+1});
 assert.match(own,/下一张炸弹在顶部第/);assert.match(own,new RegExp('<b>'+position+'</b>'));assert.doesNotMatch(other,/cat-seer-panel|下一张炸弹在顶部第/);assert.doesNotMatch(after,/cat-seer-panel|下一张炸弹在顶部第/);
 assert.equal(s.log.some(x=>x.text.includes('第'+position+'张')),false);C.assertState(s);
});

test('拆弹猫：先知可被反制，取消后没有私密结果或先知动画',()=>{
 let s=base(true),seer=give(s,'p0','seer'),nope=give(s,'p1','nope');s=C.act(s,'p0',{type:'play',card:seer},s.motionUntil);assert.equal(s.pending.kind,'reaction');s=C.act(s,'p1',{type:'nope',card:nope},s.motionUntil);
 assert.equal(s.pending,null);assert.equal(s.privateEvents.p0,undefined);assert.equal(s.tableMotions.some(m=>m.kind==='seer'),false);C.assertState(s);
});

test('拆弹猫：交换整手也可以选空手对手，索取则只由目标交一张',()=>{
 let s=base(),swap=give(s,'p0','swap');s.deck.push(...s.players[1].hand);s.players[1].hand=[];const rest=s.players[0].hand.filter(c=>c!==swap);C.assertState(s);
 assert.ok(C.legalActions(C.viewFor(s,'p0'),'p0').some(a=>a.card===swap&&a.target==='p1'));s=C.act(s,'p0',{type:'play',card:swap,target:'p1'});assert.deepEqual(s.players[0].hand,[]);assert.deepEqual(s.players[1].hand,rest);C.assertState(s);
 s=base();const favor=give(s,'p0','favor'),original=[...s.players[1].hand];s=C.act(s,'p0',{type:'play',card:favor,target:'p1'});assert.equal(s.pending.kind,'give');assert.deepEqual(s.players[1].hand,original);assert.throws(()=>C.act(s,'p0',{type:'give',card:original[0]}));s=C.act(s,'p1',{type:'give',card:original.at(-1)});assert.ok(s.players[0].hand.includes(original.at(-1)));
});

test('拆弹猫：对子只打开暗牌，服务器顺序不泄露，选择后才转移且不能重复拿',()=>{
 let s=base();give(s,'p0','taco',2);const target=[...s.players[1].hand],cards=s.players[0].hand.filter(c=>type(c)==='taco').slice(0,2);s=C.act(s,'p0',{type:'pair',cards,target:'p1',chooseCard:true});
 const v=C.viewFor(s,'p0'),html=blindTakeHTML(v,'p0');assert.equal(s.pending.kind,'steal');assert.deepEqual(s.players[1].hand,target);assert.equal(v.pending.order,undefined);assert.equal(v.players[1].hand,undefined);assert.equal((html.match(/data-take-position=/g)||[]).length,target.length);for(const card of target)assert.ok(!html.includes(card));
 const picked=target[s.pending.order[2]],before=structuredClone(s);assert.throws(()=>C.act(s,'p1',{type:'take',position:2}));assert.deepEqual(s,before);s=C.act(s,'p0',{type:'take',position:2});assert.ok(s.players[0].hand.includes(picked));assert.equal(s.players[1].hand.includes(picked),false);assert.throws(()=>C.act(s,'p0',{type:'take',position:2}));C.assertState(s);
});

test('拆弹猫：炸弹是BOOM炸弹图，行动名留空格加粗转义，不保留常驻结果栏',()=>{
 const art=catArt('explode');assert.match(art,/bomb-art/);assert.match(art,/>BOOM</);assert.doesNotMatch(art,/cat-head/);
 const s=base();s.players[0].name='<甲>';s.players[1].name='乙';s.publicPlays=[{seq:1,actor:'p0',target:'p1',kind:'pair',cards:['taco-0','taco-1']}];const v=C.viewFor(s,'p1'),h=activityHTML(v,'p1');
 assert.match(h,/ <b class="cat-player-name ">&lt;甲&gt;<\/b> 对 <b class="cat-player-name own-negative-name">乙<\/b> 打出了顺手牵羊/);assert.doesNotMatch(h,/<甲>/);assert.doesNotMatch(renderTable(v,{myId:'p1',now:1}),/bomb-compact|bomb-note|最近一次炸弹事件/);
});

test('拆弹猫：新好友房默认交换与先知，房主可开局前关闭；不需要开服口令',async()=>{
 const store=new MemoryTableRoomStore(),call=(path,body,token='')=>handleTableRequest(new Request('http://localhost/api/table-rooms/exploding-kittens'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}),store);
 const a=await(await call('',{name:'甲',rules:{cinematic:false}})).json();assert.equal(a.rules.swap,true);assert.equal(a.rules.seer,true);
 let r=await(await call('/'+a.code+'/configure',{version:a.version,requestId:'v36-config',rules:{swap:false,seer:false}},a.token)).json();assert.equal(r.rules.swap,false);assert.equal(r.rules.seer,false);
 const app=read('public/exploding-kittens/app.mjs');assert.match(app,/name="swap" checked/);assert.match(app,/name="seer" checked/);
});

test('扩展牌电脑/随机合法动作回归：2–5人各10局有限终局、牌守恒',()=>{
 for(let n=2;n<=5;n++)for(let seed=1;seed<=10;seed++){let s=C.createGame({players:n,seed,swap:true,seer:true}),steps=0;while(s.phase==='playing'&&steps++<1800){const id=C.actorId(s),a=C.botAction(C.viewFor(s,id),id);s=C.act(s,id,a);}assert.equal(s.phase,'finished',JSON.stringify({n,seed,steps}));C.assertState(s);}
});
