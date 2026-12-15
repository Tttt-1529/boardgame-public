import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as C from '../public/exploding-kittens/engine.mjs';
import {catMotionHTML} from '../public/exploding-kittens/paws.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {renderTable} from '../public/exploding-kittens/ui.mjs';
import {catArt} from '../public/exploding-kittens/art.mjs';
import {handleTableRequest,MemoryTableRoomStore} from '../server/table-rooms.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),type=c=>C.CARDS[c].type;
function give(s,id,t,count=1){const p=C.player(s,id);while(p.hand.filter(c=>type(c)===t).length<count){const src=[s.deck,s.unused,...s.players.filter(q=>q!==p).map(p=>p.hand)].find(a=>a.some(c=>type(c)===t));assert.ok(src);p.hand.push(...src.splice(src.findIndex(c=>type(c)===t),1));}C.assertState(s);return p.hand.find(c=>type(c)===t);}
function base(players=4,cinematic=false){const s=C.createGame({players,swap:true,seer:true,reverse:true,deckProfile:C.LEGACY_DECK_PROFILE,seed:17,cinematic,now:0});for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}C.assertState(s);return s;}
const all=s=>[...s.deck,...s.unused,...s.discard,...s.players.flatMap(p=>p.hand)];

test('历史v3牌组62张配量：交换、先知、转向各2张，实际牌堆/手牌均参与发牌',()=>{
 const seen=new Set();for(let seed=0;seed<40;seed++){const s=C.createGame({players:3,swap:true,seer:true,reverse:true,seed,deckProfile:C.SWAPPED_DECK_PROFILE});assert.equal(all(s).length,62);for(const t of['swap','seer','reverse']){assert.equal(all(s).filter(c=>type(c)===t).length,2);assert.equal(s.unused.some(c=>type(c)===t),false);if(s.players.some(p=>p.hand.some(c=>type(c)===t)))seen.add(t);}C.assertState(s);}assert.deepEqual([...seen].sort(),['reverse','seer','swap']);
});
test('旧存档缺方向与转向开关时仍为经典56张或上一版60张，不注入新牌',()=>{
 for(const extensions of[false,true]){const s=C.createGame({swap:extensions,seer:extensions,seed:10,deckProfile:C.LEGACY_DECK_PROFILE});delete s.rules.deckProfile;delete s.direction;delete s.rules.reverse;assert.equal(all(s).length,extensions?60:56);C.assertState(s);assert.equal(C.viewFor(s,'p0').direction,1);assert.equal(C.nextIndex(s),1);}
});
test('转向：反转后交给前一存活席，连续转向恢复原方向，不凭原数组+1',()=>{
 let s=base(),a=give(s,'p0','reverse'),b=give(s,'p3','reverse');s=C.act(s,'p0',{type:'play',card:a});assert.equal(s.direction,-1);assert.equal(s.active,3);assert.equal(s.turnCount,1);s=C.act(s,'p3',{type:'play',card:b});assert.equal(s.direction,1);assert.equal(s.active,0);assert.equal(s.turnCount,2);
});
test('转向跳过出局席，两人局只结束1次行动',()=>{
 let s=base(),card=give(s,'p0','reverse');s.players[3].alive=false;s.discard.push(...s.players[3].hand);s.players[3].hand=[];const bomb=s.deck.findIndex(c=>type(c)==='explode');s.unused.push(...s.deck.splice(bomb,1));C.assertState(s);s=C.act(s,'p0',{type:'play',card});assert.equal(s.active,2);
 s=base(2);card=give(s,'p0','reverse');s=C.act(s,'p0',{type:'play',card});assert.equal(s.active,1);assert.equal(s.turnsDue,1);assert.equal(s.direction,-1);C.assertState(s);
});
test('被攻击时转向只减1次债务，剩余摸牌结束后才按新方向前进；攻击也按新方向',()=>{
 let s=base(),r=give(s,'p0','reverse'),attack=give(s,'p0','attack');s.turnsDue=3;s.attacked=true;s=C.act(s,'p0',{type:'play',card:r});assert.equal(s.active,0);assert.equal(s.turnsDue,2);assert.equal(s.direction,-1);assert.equal(s.attacked,true);
 s=C.act(s,'p0',{type:'play',card:attack});assert.equal(s.active,3);assert.equal(s.turnsDue,4);assert.equal(s.publicPlays.at(-1).target,'p3');C.assertState(s);
});
test('转向可被不许出取消或反制回来，不提前改变方向与债务',()=>{
 for(const counter of[false,true]){let s=base(),reverse=give(s,'p0','reverse'),n1=give(s,'p1','nope'),n0=counter?give(s,'p0','nope'):null;s=C.act(s,'p0',{type:'play',card:reverse});assert.equal(s.direction,1);s=C.act(s,'p1',{type:'nope',card:n1});if(counter){assert.equal(s.pending.kind,'reaction');s=C.act(s,'p0',{type:'nope',card:n0});assert.equal(s.direction,-1);assert.equal(s.active,3);}else{assert.equal(s.direction,1);assert.equal(s.active,0);assert.equal(s.turnCount,0);}C.assertState(s);}
});
test('转向结束才更新方向与思考钟，不从上一段动画偷扣15秒',()=>{
 let s=base(3,true),r=give(s,'p0','reverse');s=C.act(s,'p0',{type:'play',card:r},s.motionUntil);const e=s.tableMotions.at(-1),v=C.viewFor(s,'p0');assert.equal(s.direction,-1);assert.equal(catPresenceView(v,'p0',e.startedAt+e.duration*.3).direction,1);assert.equal(catPresenceView(v,'p0',e.endsAt+1).direction,-1);assert.equal(s.turnClock.id,'p2');assert.equal(s.turnClock.startedAt,s.motionUntil);assert.equal(s.turnClock.deadline,s.motionUntil+15000);
 assert.match(renderTable(v,{myId:'p0',now:e.endsAt+1}),/行动方向：逆时针/);
});
test('洗牌动画展示最多12张暗牌分包抽取叠顶，不暴露牌堆身份，不超过剩余牌数',()=>{
 let s=base(3,true),card=give(s,'p0','shuffle');s=C.act(s,'p0',{type:'play',card},s.motionUntil);const e=s.tableMotions.at(-1);assert.equal(e.kind,'shuffle');
 const v=C.viewFor(s,'p0'),h=catMotionHTML(v,'p0',e.startedAt+e.duration*.3);assert.equal((h.match(/data-shuffle-sheet=/g)||[]).length,12);assert.equal((h.match(/class="cat-overhand-(?:base|packet)/g)||[]).length,2);for(const c of s.deck)assert.ok(!h.includes(c));assert.doesNotMatch(catMotionHTML(v,'p0',e.startedAt-1),/cat-overhand-cards/);assert.doesNotMatch(catMotionHTML(v,'p0',e.endsAt+1),/cat-overhand-cards/);
 for(const n of[1,2,3,5]){const view={...v,deckCount:n};assert.equal((catMotionHTML(view,'p0',e.startedAt+100).match(/data-shuffle-sheet=/g)||[]).length,n);}
});
test('新技能有独立牌面、主动按钮与默认入牌选项；手势以两指夹持而非摊掌',()=>{
 assert.match(catArt('reverse'),/reverse-art/);const app=read('public/exploding-kittens/app.mjs');for(const t of['swap','seer','reverse'])assert.match(app,new RegExp('name="'+t+'" checked'));
 const s=base(),card=give(s,'p0','reverse');assert.ok(C.legalActions(C.viewFor(s,'p0'),'p0').some(a=>a.card===card));assert.match(renderTable(C.viewFor(s,'p0'),{myId:'p0'}),/转向并结束1次行动/);
 const art=read('app/holdem/dealer-art.tsx')+read('app/holdem/reference-grip.tsx')+read('app/holdem/reference-gestures.tsx');assert.match(art,/pinch-grip/);assert.match(art,/pinch-index/);assert.match(art,/pinch-thumb/);assert.match(art,/curled-three-fingers/);assert.match(art,/data-view-angle="80"/);
});
test('新好友房默认三种扩展全部入牌；旧房和房主关闭转向仍兼容',async()=>{
 const store=new MemoryTableRoomStore(),call=async(path,body,token='')=>{const r=await handleTableRequest(new Request('http://localhost/api/table-rooms/exploding-kittens'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}),store);assert.ok([200,201].includes(r.status));return r.json();};
 const a=await call('',{name:'甲',rules:{cinematic:false}});assert.deepEqual(a.rules,{swap:true,seer:true,reverse:true,deckProfile:C.DECK_PROFILE});let b=await call('/'+a.code+'/join',{name:'乙'});let r=await call('/'+a.code+'/start',{version:b.version,requestId:'start-default'},a.token);const raw=(await store.read(a.code)).game;assert.equal(raw.rules.reverse,true);assert.equal(all(raw).length,42);C.assertState(raw);
 const old=await call('',{name:'旧版',rules:{cinematic:false,reverse:false}});const cfg=await call('/'+old.code+'/configure',{version:old.version,requestId:'disable-reverse',rules:{swap:true,seer:true,reverse:false}},old.token);assert.equal(cfg.rules.reverse,false);
});
test('三种扩展一起运行：2–5人各10局可见信息电脑/随机行动，牌守恒并有限终局',()=>{
 for(const random of[false,true])for(let n=2;n<=5;n++)for(let seed=1;seed<=10;seed++){let s=C.createGame({players:n,swap:true,seer:true,reverse:true,seed}),steps=0;while(s.phase==='playing'&&steps++<2000){const id=C.actorId(s),v=C.viewFor(s,id),options=C.legalActions(v,id),a=random?options[(seed*17+steps*11)%options.length]:C.botAction(v,id);s=C.act(s,id,a);}assert.equal(s.phase,'finished',JSON.stringify({n,seed,random,steps}));C.assertState(s);}
});
