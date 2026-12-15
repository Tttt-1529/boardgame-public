import {isDetailedDraw,isDetailedInsert,drawTiming,drawMilestones,insertMilestones,transferMilestones} from '../public/exploding-kittens/draw-timing.mjs';
import {shuffleSeats} from '../public/seat-shuffle.mjs';
import {futureSchedule} from '../public/exploding-kittens/future.mjs';
import {catDealTiming} from '../public/tabletop-presence-timing.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as G from '../public/exploding-kittens/engine.mjs';
import * as UI from '../public/exploding-kittens/ui.mjs';
import {catArt} from '../public/exploding-kittens/art.mjs';
import * as Rooms from '../public/table-room-client.mjs';
function harness(s){const key='boardgame.exploding-kittens.base.v1',stored=new Map(s?[[key,JSON.stringify(s)]]:[]),cache=new Map(),timers=new Map();let seq=0,document,now=100000;
 function node(attrs={}){return{attrs,id:attrs.id||'',value:attrs.value??(attrs.id==='ask-type'?'defuse':''),dataset:Object.fromEntries(Object.entries(attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),v])),listeners:{},_html:'',open:false,isConnected:true,textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},get innerHTML(){return this._html;},set innerHTML(x){this._html=x;cache.clear();},focus(){document.activeElement=this;},showModal(){this.open=true;},close(){this.open=false;},addEventListener(t,fn){this.listeners[t]=fn;},click(){assert.ok(!Object.hasOwn(attrs,'disabled'),'不能点击禁用按钮');return(this.onclick||this.listeners.click)?.({preventDefault(){},target:this});},querySelector(sel){return find(sel,this._html)[0]||null;},querySelectorAll(sel){return find(sel,this._html);}};}
 const roots=Object.fromEntries(['#app','#modal','#modal-title','#modal-body','#rules','#new','#close-modal','#toast'].map(k=>[k,node()]));
 function find(sel,html){const out=[];for(const m of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)){const attrs={};for(const a of m[2].matchAll(/([\w:-]+)(?:="([^"]*)")?/g))attrs[a[1]]=a[2]??'';const d=sel.match(/^\[([\w-]+)(?:="([^"\]]*)")?\]$/),ok=sel.startsWith('#')?attrs.id===sel.slice(1):d?Object.hasOwn(attrs,d[1])&&(d[2]===undefined||attrs[d[1]]===d[2]):false;if(!ok)continue;const k=m[0]+':'+m.index;if(!cache.has(k))cache.set(k,node(attrs));out.push(cache.get(k));}return out;}
 document={activeElement:null,querySelector:sel=>roots[sel]||find(sel,roots['#app'].innerHTML+roots['#modal-body'].innerHTML)[0]||null};
 const context={isDetailedDraw,isDetailedInsert,drawTiming,drawMilestones,insertMilestones,transferMilestones,createCardFlightPresenter:()=>({update(){},clear(){}}),createTransferPresenter:()=>({update(){},clear(){},notePick(){}}),captureHands:()=>({cards:new Map(),seats:new Map()}),shuffleSeats,G,UI,catArt,Rooms,catDealTiming,futureSchedule,document,structuredClone,console,Date:class extends Date{static now(){return now;}},localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},FormData:class{constructor(t){this.d=t.values;}get(k){return this.d[k];}},setTimeout:(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),scrollTo(){},confirm:()=>true};context.window=context;vm.createContext(context);vm.runInContext(fs.readFileSync(new URL('../public/exploding-kittens/app.mjs',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,''),context);
 return{get:sel=>document.querySelector(sel),html:()=>roots['#app'].innerHTML,modal:()=>roots['#modal-body'].innerHTML,state:()=>JSON.parse(stored.get(key)),stored,context,resume(){document.querySelector('#resume').click();},aiTimers:()=>[...timers.values()].filter(t=>t.ms===750).length,tickAI(){const t=[...timers].find(([,t])=>t.ms===750);assert.ok(t);timers.delete(t[0]);t[1].fn();},time(ms){now+=ms;},tickClock(){const t=[...timers].find(([,t])=>t.ms===250);assert.ok(t);timers.delete(t[0]);t[1].fn();}};
}
const type=c=>G.CARDS[c].type;
function clean(s){for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}G.assertState(s);return s;}
function give(s,i,t,n=1){while(s.players[i].hand.filter(c=>type(c)===t).length<n){const arrays=[s.deck,s.unused,...s.players.filter((_,j)=>j!==i).map(p=>p.hand)],a=arrays.find(a=>a.some(c=>type(c)===t)),idx=a.findIndex(c=>type(c)===t);s.players[i].hand.push(...a.splice(idx,1));}G.assertState(s);return s.players[i].hand.find(c=>type(c)===t);}
const base=()=>clean(G.createGame({seed:123,deckProfile:G.SWAPPED_DECK_PROFILE}));

test('拆弹猫扇形DOM：普通技能单击即出牌，重复点击不重复扣牌',()=>{
 const s=base(),future=give(s,0,'future'),h=harness(s);h.resume();const button=h.get('[data-hand-card="'+future+'"]');button.click();
 assert.ok(h.state().discard.includes(future));assert.equal(h.state().knowledge.p0.top.length,3);assert.ok(h.state().publicPlays.some(e=>e.cards.includes(future)));
 const after=h.state();button.click();assert.deepEqual(h.state(),after);
});
test('拆弹猫扇形DOM：白牌选头像后展开暗牌扇，悬停不偷牌，点击只拿一次',()=>{
 const s=base(),first=give(s,0,'taco',2),before=s.players[1].hand.length,h=harness(s);h.resume();
 h.get('[data-hand-card="'+first+'"]').click();assert.match(h.html(),/选择对象/);assert.match(h.html(),/cat-selecting-target/);assert.deepEqual(h.state(),s);
 const avatar=h.get('[data-target="p1"]');assert.equal(avatar.attrs.class,'physical-cat-avatar');avatar.click();assert.equal(h.state().players[1].hand.length,before);assert.equal(h.state().pending.kind,'steal');assert.match(h.html(),/顺手牵羊 · 只看牌背/);
 const back=h.get('[data-take-position="0"]');assert.ok(back);back.click();assert.equal(h.state().players[1].hand.length,before-1);assert.equal(h.state().pending,null);
 const after=h.state();back.click();assert.deepEqual(h.state(),after);G.assertState(h.state());
});
test('拆弹猫扇形DOM：Shift单击同名技能作对子，不执行原技能',()=>{
 const s=base();give(s,0,'future',2);const cards=s.players[0].hand.filter(c=>type(c)==='future'),h=harness(s);h.resume();
 h.get('[data-hand-card="'+cards[0]+'"]').onclick({shiftKey:true});assert.match(h.html(),/不发动单牌原技能/);h.get('[data-target="p1"]').click();
 assert.equal(h.state().pending.kind,'steal');h.get('[data-take-position="0"]').click();assert.equal(h.state().pending,null);assert.equal(h.state().knowledge.p0.top.length,0);assert.equal(h.state().discard.filter(c=>type(c)==='future').length,2);
});
test('拆弹猫选人：点击另一手牌仅取消和抽出，再点一次才出；不消耗原索取牌',()=>{
 const s=base(),favor=give(s,0,'favor'),future=give(s,0,'future'),h=harness(s);h.resume();
 h.get('[data-hand-card="'+favor+'"]').click();assert.match(h.html(),/cat-selecting-target/);assert.deepEqual(h.state(),s);
 h.get('[data-hand-card="'+future+'"]').click();assert.doesNotMatch(h.html(),/cat-selecting-target/);assert.deepEqual(h.state(),s);assert.match(h.html(),/hand-inspector/);
 h.get('[data-hand-card="'+future+'"]').click();assert.ok(h.state().discard.includes(future));assert.ok(h.state().players[0].hand.includes(favor));
});
test('拆弹猫选人：索取点头像后仍由目标选交牌；交换点头像完成，不额外确认',()=>{
 for(const kind of ['favor','swap']){
  const s=clean(G.createGame({seed:45,swap:true})),card=give(s,0,kind),h=harness(s),before=structuredClone(s);h.resume();
  h.get('[data-hand-card="'+card+'"]').click();assert.deepEqual(h.state(),before);assert.match(h.html(),/cat-target-shade/);h.get('[data-target="p1"]').click();
  if(kind==='favor'){assert.equal(h.state().pending.kind,'give');assert.equal(h.state().pending.id,'p1');assert.equal(h.state().players[1].hand.length,before.players[1].hand.length);}
  else{assert.equal(h.state().pending,null);assert.deepEqual(h.state().players[0].hand,before.players[1].hand);assert.equal(h.state().players[1].hand.length,before.players[0].hand.length-1);}
 }
});
test('拆弹猫选人：点暗处取消不扣牌，不能点击自己或已出局的头像',()=>{
 const s=base(),favor=give(s,0,'favor'),h=harness(s);h.resume();h.get('[data-hand-card="'+favor+'"]').click();
 assert.equal(h.get('[data-target="p0"]'),null);h.get('#cancel-target-backdrop').click();assert.deepEqual(h.state(),s);assert.doesNotMatch(h.html(),/cat-selecting-target/);
});
test('炸弹猫DOM：本机开局、人数和独立存档，不覆盖宝石及其他游戏',()=>{
 const h=harness();h.stored.set('boardgame.splendor.base.v1','宝石旧局');h.get('#setup').onsubmit({preventDefault(){},target:{values:{name:'小橘',players:'4',seed:'456'}}});assert.equal(h.state().players.length,4);assert.equal(h.state().players.find(p=>p.id===h.state().localHumanId).name,'小橘');assert.equal(h.state().players.filter(p=>!p.ai).length,1);assert.equal(h.state().seed,456);assert.equal(h.stored.get('boardgame.splendor.base.v1'),'宝石旧局');assert.match(h.html(),/动作进行中/);assert.match(h.html(),/0张手牌/);assert.ok(h.get('#draw'));
});
test('炸弹猫DOM：普通技能一键执行，抽牌按钮只抽一次，电脑只排一个动作',()=>{
 let s=base(),f=give(s,0,'future');const safe=s.deck.findIndex(c=>type(c)==='taco');s.deck.unshift(...s.deck.splice(safe,1));const h=harness(s);h.resume();h.get('[data-play-card="'+f+'"]').click();assert.equal(h.state().active,0);assert.equal(h.state().knowledge.p0.top.length,3);assert.doesNotMatch(h.html(),/记忆助手|未来牌 · 抽走后自动前移/);h.get('#draw').click();assert.equal(h.state().turnCount,1);assert.equal(h.aiTimers(),1);assert.equal(h.state().knowledge.p0.top.length,2);
});
test('炸弹猫DOM：组合自动选实体牌，选择目标前不扣牌，确认目标后只发动一次',()=>{
 const s=base();give(s,0,'taco',2);const before=s.players[0].hand.length,h=harness(s);h.resume();h.get('[data-combo="taco:2"]').click();assert.match(h.html(),/选择对象/);assert.equal(h.state().players[0].hand.length,before);assert.ok(Object.hasOwn(h.get('#draw').attrs,'disabled'));h.get('[data-target="p1"]').click();assert.equal(h.state().players[0].hand.length,before-2);assert.equal(h.state().pending.kind,'steal');h.get('[data-take-position="0"]').click();assert.equal(h.state().players[0].hand.length,before-1);assert.equal(h.state().active,0);assert.equal(h.state().discard.filter(c=>type(c)==='taco').length,2);
});
test('炸弹猫DOM：三张点名选择可读，不偷看目标手牌，取消选择不消耗',()=>{
 const s=base();give(s,0,'melon',3);const h=harness(s);h.resume();h.get('[data-combo="melon:3"]').click();assert.ok(h.get('#ask-type'));h.get('#cancel-choice').click();assert.deepEqual(h.state(),s);h.get('[data-combo="melon:3"]').click();h.get('[data-target="p1"]').click();assert.equal(h.state().players[0].hand.filter(c=>type(c)==='defuse').length,2);
});
test('炸弹猫DOM：索要由被索要者选牌，给出前阻止抽牌且电脑等待',()=>{
 let s=clean(G.createGame({seed:123,first:1})),f=give(s,1,'favor');give(s,0,'taco');s=G.act(s,'p1',{type:'play',card:f,target:'p0'});const h=harness(s);h.resume();assert.equal(h.aiTimers(),0);assert.match(h.html(),/选一张手牌交给/);assert.ok(Object.hasOwn(h.get('#draw').attrs,'disabled'));const card=s.players[0].hand.find(c=>type(c)==='taco');h.get('[data-give="'+card+'"]').click();assert.ok(h.state().players[1].hand.includes(card));assert.equal(h.state().pending,null);
});
test('炸弹猫DOM：NOPE窗口只在能响应时提供按钮，反制不会替对手猜牌',()=>{
 let s=clean(G.createGame({seed:123,first:1})),skip=give(s,1,'skip'),n=give(s,0,'nope');s=G.act(s,'p1',{type:'play',card:skip});const h=harness(s);h.resume();assert.match(h.html(),/打出跳过/);assert.doesNotMatch(h.html(),/reaction-banner/);assert.equal(h.aiTimers(),0);h.get('[data-nope="'+n+'"]').click();assert.equal(h.state().pending,null);assert.equal(h.state().active,1);assert.equal(h.state().turnCount,0);
});
test('炸弹猫DOM：反制12秒超时放行，不自动选择交牌或放炸弹位置',()=>{
 let s=clean(G.createGame({seed:123,first:1})),skip=give(s,1,'skip');give(s,0,'nope');s=G.act(s,'p1',{type:'play',card:skip});const h=harness(s);h.resume();h.time(12001);h.tickClock();assert.equal(h.state().pending,null);assert.equal(h.state().active,0);assert.equal(h.state().turnCount,1);
});
test('炸弹猫DOM：拆弹后选顶/底/自定义位置，身份不提前写进公开日志',()=>{
 let s=base();const i=s.deck.findIndex(c=>type(c)==='explode');s.deck.unshift(...s.deck.splice(i,1));s=G.act(s,'p0',{type:'draw'});const h=harness(s);h.resume();assert.equal(h.aiTimers(),0);assert.match(h.html(),/秘密放回/);const bottom=s.deck.length;h.get('#bomb-position').value=String(bottom+1);h.get('#bomb-position').listeners.input({target:{value:String(bottom+1)}});assert.equal(h.get('#position-label').textContent,String(bottom+1));h.get('#confirm-position').click();assert.equal(h.state().knowledge.p0.bombIndex,bottom);assert.ok(!h.state().log.at(-1).text.includes(String(bottom)));assert.equal(h.aiTimers(),1);
});
test('炸弹猫DOM：不保留已知顶牌提醒或二次确认，玩家自行记忆并正常摸牌',()=>{
 const s=base();s.deck.push(...s.players[0].hand.filter(c=>type(c)==='defuse'));s.players[0].hand=s.players[0].hand.filter(c=>type(c)!=='defuse');const i=s.deck.findIndex(c=>type(c)==='explode');s.deck.unshift(...s.deck.splice(i,1));s.knowledge.p0.top=s.deck.slice(0,3);const h=harness(s);h.resume();h.context.confirm=()=>{throw Error('不应出现记忆确认');};h.get('#draw').click();assert.equal(h.state().phase,'finished');assert.match(h.html(),/赢得本局/);
});
test('炸弹猫DOM：规则弹窗暂停本机电脑，关闭后仅恢复一个计时器',()=>{
 const s=clean(G.createGame({seed:123,first:1})),h=harness(s);h.resume();assert.equal(h.aiTimers(),1);h.get('#rules').click();assert.equal(h.aiTimers(),0);assert.match(h.modal(),/不是出光手牌/);h.get('#close-modal').click();assert.equal(h.aiTimers(),1);h.tickAI();G.assertState(h.state());
});
test('炸弹猫DOM：2–5席与客席视角无重复id，不渲染他人手牌，原名不注入HTML',()=>{
 for(const n of[2,3,4,5]){const s=G.createGame({players:n,seed:123,name:'<script>坏猫</script>'}),v=G.viewFor(s,'p1'),html=UI.renderTable(v,{myId:'p1'}),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);assert.ok(!html.includes('<script>'));assert.equal(v.players[0].hand,undefined);assert.match(html,/仅你可见/);}
});
test('拆弹猫：对子露出一张底牌，三张露出两层，不复制交互按钮或手牌',()=>{
 for(const n of [1,2,3,4]){
  const cards=Array.from({length:n},(_,i)=>'taco-'+i),html=UI.cardHTML('taco',cards,{play:true,combo:true});
  assert.equal((html.match(/class="stack-sheet/g)||[]).length,Math.min(2,n-1));assert.match(html,new RegExp('同名'+n+'张'));
  assert.equal((html.match(/data-combo="taco:2"/g)||[]).length,n>=2?1:0);
  assert.equal((html.match(/data-combo="taco:3"/g)||[]).length,n>=3?1:0);
 }
});
test('拆弹猫：抽到炸弹保留桌内放回选择，但不常驻炸弹文字；不泄露放回位置',()=>{
 const s=base(),idx=s.deck.findIndex(c=>type(c)==='explode');s.deck.unshift(...s.deck.splice(idx,1));const before=structuredClone(s),h=harness(s);h.resume();h.get('#draw').click();
 assert.equal(h.state().pending.kind,'insert');assert.match(h.html(),/秘密放回炸弹/);assert.doesNotMatch(h.html(),/你抽到了炸弹|bomb-fresh|bomb-note|最近一次炸弹事件/);
 const v=G.viewFor(h.state(),'p1'),notice=UI.bombFeedback(G.viewFor(before,'p1'),v,'p1');assert.equal(notice.own,false);assert.doesNotMatch(JSON.stringify(notice),/position|bombIndex|explode-0/);
 h.get('#bomb-position').value='1';h.get('#confirm-position').click();assert.doesNotMatch(h.html(),/最近一次炸弹事件|bomb-fresh|bomb-note/);
 assert.equal(UI.bombFeedback(v,v,'p1'),null);assert.deepEqual(s,before);
});
test('拆弹猫：无拆弹仍正确出局，但不额外挂一条炸弹结果文字',()=>{
 const s=base(),p=s.players[0];s.deck.push(...p.hand.filter(c=>type(c)==='defuse'));p.hand=p.hand.filter(c=>type(c)!=='defuse');
 const idx=s.deck.findIndex(c=>type(c)==='explode');s.deck.unshift(...s.deck.splice(idx,1));G.assertState(s);
 const next=G.act(s,'p0',{type:'draw'}),notice=UI.bombFeedback(s,next,'p0');assert.equal(next.log.at(-1).kind,'win');assert.equal(notice.kind,'exploded');assert.equal(notice.own,true);
 const h=harness(s);h.resume();h.get('#draw').click();assert.match(h.html(),/已出局/);assert.doesNotMatch(h.html(),/你抽到了炸弹|bomb-note/);assert.equal(h.state().phase,'finished');
});
test('拆弹猫：普通摸牌不报炸弹，恢复待放回状态只提示而不重复播放',()=>{
 const s=base(),idx=s.deck.findIndex(c=>!['explode'].includes(type(c)));s.deck.unshift(...s.deck.splice(idx,1));
 assert.equal(UI.bombFeedback(s,G.act(s,'p0',{type:'draw'}),'p0'),null);
 const b=base(),i=b.deck.findIndex(c=>type(c)==='explode');b.deck.unshift(...b.deck.splice(i,1));const next=G.act(b,'p0',{type:'draw'}),h=harness(next);h.resume();
 assert.match(h.html(),/秘密放回炸弹/);assert.doesNotMatch(h.html(),/bomb-fresh|bomb-note/);
});
test('炸弹猫DOM：页面、独立资源、好友房入口、移动布局和完整动画接入',()=>{
 const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');assert.match(read('public/lobby-catalog.mjs'),/id:\s*['"]exploding-kittens['"]/);assert.match(read('public/exploding-kittens/table.html'),/table-room\.css/);assert.doesNotMatch(read('public/exploding-kittens/style.css'),/prefers-reduced-motion/);assert.match(read('public/exploding-kittens/style.css'),/safe-area-inset-bottom/);assert.doesNotMatch(read('public/exploding-kittens/style.css'),/https?:|@import/);assert.match(read('app/exploding-kittens/page.tsx'),/<TableGame game="exploding-kittens"/);
});
test('拆弹猫单击同名技能中的第二张也能出，不受枚举代表牌ID限制',()=>{
 for(const typeName of ['favor','future']){
  const s=base();give(s,0,typeName,2);const cards=s.players[0].hand.filter(c=>type(c)===typeName),h=harness(s);h.resume();h.get('[data-hand-card="'+cards[1]+'"]').click();
  if(typeName==='favor'){assert.match(h.html(),/cat-selecting-target/);assert.deepEqual(h.state(),s);}
  else assert.ok(h.state().discard.includes(cards[1]));
 }
});

