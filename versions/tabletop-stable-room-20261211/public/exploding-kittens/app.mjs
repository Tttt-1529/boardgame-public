import {createCardFlightPresenter,captureHands} from './card-flight.mjs';
import{createCatExtras}from"./table-extras.mjs";
import{createDrawPresenter}from"./draw-motion.mjs";
import{isDetailedDraw,isDetailedInsert,drawTiming,drawMilestones,insertMilestones,transferMilestones}from"./draw-timing.mjs";
import{presentAwards}from"/game-awards.mjs";
import {shuffleSeats} from "../seat-shuffle.mjs";
import {catDealTiming} from "../tabletop-presence-timing.mjs";
import {futureSchedule} from "./future.mjs";
import {createTransferPresenter} from './transfer-motion.mjs';
import {alignCatPresence} from "./paws.mjs";
import * as G from "./engine.mjs";
import * as UI from "./ui.mjs";
import {catArt} from "./art.mjs";
import * as Rooms from "../table-room-client.mjs";
const $=s=>document.querySelector(s),root=$('#app'),modal=$('#modal'),SAVE='boardgame.exploding-kittens.base.v1';
let serverOffset=0,motionTimer,presenceTimer,lastSceneKey=null;const clientNow=()=>Date.now()+serverOffset;
let state=null,myId='p0',selection=null,botTimer,clockTimer,toastTimer,revision=0,reactionUntil=null,pausedAt=null,fx=null,bomb=null,bombFresh=false,handPick=null,freshPlays=[];
const online=Rooms.createClient({game:'exploding-kittens',tableReplay:true,root:'#app',notify:toast,onOpen:()=>{bomb=null;bombFresh=false;clearTimeout(botTimer);clearTimeout(clockTimer);state=null;selection=null;},onExit:()=>{myId='p0';state=null;welcome();},onView:(s,id,r)=>{serverOffset=(r.serverNow??Date.now())-Date.now();const old=state,sameGame=old&&old.phase===s.phase&&old.eventSeq===s.eventSeq&&lastSceneKey===(r.fun?.epoch??null);lastSceneKey=r.fun?.epoch??null;myId=id;state=s;recordBomb(old,s);if(!sameGame){selection=null;handPick=null;}reactionUntil=r.reactionDeadline;fx=s.log.at(-1)?.kind;revision++;render();}});
const drawPresenter=typeof createDrawPresenter==='function'?createDrawPresenter(clientNow):{update(){},clear(){}};
const tableExtras=typeof createCatExtras==='function'?createCatExtras({clock:clientNow,online,notify:toast}):{update(){},clear(){}};
const transferPresenter=createTransferPresenter(clientNow);
const flights=createCardFlightPresenter(clientNow);
const currentView=()=>online.opened?state:G.viewFor(state,myId);
let lastHeight=0;
function notifyHeight(){
 if(typeof location==='undefined'||typeof parent==='undefined'||parent===window||new URLSearchParams(location.search).get('embed')!=='1')return;
 const height=Math.ceil(document.body.getBoundingClientRect().height);
 if(height!==lastHeight&&height>0){lastHeight=height;parent.postMessage({type:'table-frame-height',game:'exploding-kittens',height},location.origin);}
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(notifyHeight).observe(document.body);
function recordBomb(old,next){freshPlays=old?(next.publicPlays??[]).filter(e=>e.seq>old.eventSeq):[];if(!old||next.eventSeq<old.eventSeq){bomb=null;bombFresh=false;}const notice=UI.bombFeedback(old,next,myId);if(notice){bomb=notice;bombFresh=!!old;}}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4500);}
function save(){if(online.opened)return;try{localStorage.setItem(SAVE,JSON.stringify(state));}catch{toast('无法保存进度，请保持本页打开。');}}
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE));G.assertState(s);return s;}catch{return null;}}
function name(){try{return localStorage.getItem('board-player-name')||'你';}catch{return'你';}}
function clockFrom(old,next){const a=old?.pending,b=next.pending;if(b?.kind!=='reaction')reactionUntil=null;else if(a?.kind!=='reaction'||a.serial!==b.serial)reactionUntil=Math.max(clientNow(),next.motionUntil??0)+G.REACTION_MS;}
function welcome(){drawPresenter.clear();transferPresenter.clear();flights.clear();tableExtras.clear();clearTimeout(botTimer);clearTimeout(clockTimer);root.className='cat-welcome';root.innerHTML=`<section class="cat-hero"><div><span class="eyebrow">一点运气，一点坏心眼。</span><h1>拆弹猫<span>爪下留情。<br>或者，不留。</span></h1><p>出牌躲过危险，把麻烦留给下一只猫。<br>最后一名幸存者赢，不用记积分。</p><div class="hero-pills"><span>2–5人</span><span>交换＋先知＋转向</span><span>本机人机 / 好友房</span></div><div class="hero-art">${catArt('explode')}${catArt('defuse')}</div></div><form id="setup" class="cat-setup"><span class="eyebrow">READY, SET, MEOW.</span><h2>先坐下，留一张拆弹。</h2><label for="nickname">你的昵称</label><input id="nickname" name="name" maxlength="24" value="${UI.esc(name())}"><label for="players">本机对局人数</label><select id="players" name="players">${[2,3,4,5].map(n=>`<option value="${n}">${n}人 · 你＋${n-1}位电脑</option>`).join('')}</select><details><summary>复现设置</summary><label for="seed">随机种子（留空随机）</label><input id="seed" type="number" name="seed" min="0" max="4294967295" placeholder="仅本机，用于反馈同一局"></details><button type="submit" class="primary">开始本机对局 ↗</button>${load()?'<button id="resume" type="button">继续上次的猫咪生意</button>':''}<button id="friends" type="button" class="secondary">创建 / 加入好友房 ↗</button><button id="learn" type="button" class="text-button">先看一分钟玩法</button><small>每人开局4张普通牌＋1张拆弹，手牌数量不限。电脑只看自己的手牌和合法已知信息，不是训练模型。非官方实现，使用本站原创猫咪插画。</small></form></section><section class="quick-guide"><article><b>01</b><h3>先出牌，后抽牌</h3><p>可以连续使用技能；抽1张才结束1次行动。</p></article><article><b>02</b><h3>危险看得清</h3><p>拆弹保护、攻击债务、反制窗口都直接显示。</p></article><article><b>03</b><h3>看牌要记住</h3><p>预见未来依次翻开3张牌，稍作停留后按原顺序放回。</p></article></section>`;
 $('#players')?.insertAdjacentHTML?.('afterend','<label class="variant-checkbox"><input type="checkbox" name="swap" checked>交换整手牌 ×2（默认加入）</label><label class="variant-checkbox"><input type="checkbox" name="seer" checked>先知 ×2（默认加入）</label><label class="variant-checkbox"><input type="checkbox" name="reverse" checked>转向 ×2（默认加入）</label>');
 $('#setup').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const localSeats=shuffleSeats(Array.from({length:Number(f.get('players'))},(_,i)=>({name:i?'猫友 '+i:f.get('name'),ai:i!==0})));myId='p'+localSeats.findIndex(p=>!p.ai);state=G.createGame({seats:localSeats,seed:f.get('seed')===''?Date.now():Number(f.get('seed')),swap:f.get('swap')==='on',seer:f.get('seer')==='on',reverse:f.get('reverse')==='on',cinematic:true,now:Date.now()});state.localHumanId=myId;selection=null;handPick=null;reactionUntil=null;bomb=null;bombFresh=false;revision++;save();render();window.scrollTo(0,0);};$('#resume')?.addEventListener('click',()=>{state=load();if(state?.rules?.cinematic===undefined)state=G.enableTimedGame(state,Date.now());if(!state)return toast('存档不可恢复；旧数据未被删除。');myId=state.localHumanId??'p0';selection=null;handPick=null;bomb=UI.bombFeedback(null,state,myId);bombFresh=false;clockFrom(null,state);revision++;render();});$('#friends').onclick=()=>{if(typeof location!=='undefined')Rooms.returnToEntrance('exploding-kittens');else online.open();};$('#learn').onclick=rules;
}
function show(title,body){clearTimeout(botTimer);clearTimeout(clockTimer);clearTimeout(motionTimer);if(!online.opened&&!modal.open)pausedAt=Date.now();$('#modal-title').textContent=title;$('#modal-body').innerHTML=body;if(!modal.open)modal.showModal();}
function close(){modal.close();if(!online.opened&&pausedAt!==null){const paused=Date.now()-pausedAt;if(reactionUntil)reactionUntil+=paused;if(state?.turnClock){const remaining=Math.max(0,state.turnClock.deadline-Math.max(pausedAt,state.turnClock.startedAt));state.turnClock={...state.turnClock,startedAt:Date.now(),deadline:Date.now()+remaining};save();}}pausedAt=null;if(state)render();else schedule();}
function send(action,id=myId){
 const now=clientNow();
 if(now<(state?.motionUntil??0))return toast('猫爪动作还没结束，请稍候。');
 if((action.type==='nope'||action.type==='pass')&&reactionUntil!==null&&now>=reactionUntil)return;
 if(online.opened)return online.action(action);
 try{const timed=G.advanceTimedGame(state,clientNow());if(timed.changed){const old=state;state=timed.game;recordBomb(old,state);clockFrom(old,state);selection=null;handPick=null;revision++;save();render();return toast('15秒已到，已自动摸牌或完成当前选择。');}const old=state;state=G.act(state,id,action,clientNow());clockFrom(old,state);recordBomb(old,state);selection=null;handPick=null;fx=state.log.at(-1)?.kind;revision++;save();render();}catch(e){toast(e.message);}
}
async function skipReaction(){
 if(!online.opened){send({type:'pass'});return;}
 if(online.busy||clientNow()>=reactionUntil)return;
 root.querySelector('.own-seat [data-cat-countdown]')?.remove();
 const pass=$('#pass-reaction');
 if(pass)pass.disabled=true;
 if(!await send({type:'pass'})&&state)render();
}
function render(){if(typeof presentAwards==='function')Promise.resolve().then(()=>{presentAwards({kind:'exploding-kittens',game:state?currentView():null,key:online.opened?online.room.code:'local',ready:clientNow()>=(state?.motionUntil??0)});});
 if(!state)return welcome();const previousHands=captureHands(root,myId),fanPositions=previousHands.cards;if(!online.opened)G.assertState(state);const v=currentView();if(handPick?.cards.some(c=>!G.player(v,myId).hand.includes(c)))handPick=null;tableExtras.beforeRender?.();root.className='kitten-game';root.innerHTML=(online.opened?online.bar():'')+UI.renderTable(v,{myId,selection,deadline:reactionUntil,fx,online:online.opened,bomb,bombFresh,handPick,freshPlays,now:clientNow()});if(typeof alignCatPresence==='function')alignCatPresence(root,v,myId);const drawing=(v.tableMotions??[]).find(m=>isDetailedDraw(m)&&clientNow()>=m.startedAt+drawTiming(m).fanAt&&clientNow()<m.endsAt);if(drawing)for(const el of root.querySelectorAll('[data-hand-card]')){const old=fanPositions.get(el.dataset.handCard);if(old&&typeof el.getBoundingClientRect==='function'&&typeof el.animate==='function'){const b=el.getBoundingClientRect(),dx=old.x-b.x-b.width/2,dy=old.y-b.y-b.height/2;if(Math.hypot(dx,dy)>1)el.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],{duration:Math.min(650,drawing.endsAt-clientNow()),easing:'cubic-bezier(.2,.7,.2,1)'});}}drawPresenter.update(v,myId,root);transferPresenter.update(v,myId,root,fanPositions);flights.update(v,myId,root,previousHands);tableExtras.update(v,myId,root);fx=null;bombFresh=false;freshPlays=[];if(online.opened)online.bindBar();notifyHeight();
 root.querySelectorAll('[data-hand-card]').forEach(b=>b.onclick=e=>{
  if(clientNow()<(v.motionUntil??0))return toast('请等动画结束。');
  const intent=UI.handIntent(v,myId,handPick,selection,b.dataset.handCard,{pair:!!e?.shiftKey});
  if(intent.kind==='inspect'){handPick=intent.pick;selection=null;render();if(intent.message)toast(intent.message);return;}
  if(intent.kind==='target'){handPick=intent.pick;selection=intent.selection;render();return;}
  if(intent.kind==='action'){handPick=null;selection=null;send(intent.action);}
 });
 $('#fold-hand-choice')?.addEventListener('click',()=>{handPick=null;selection=null;render();});
 root.querySelectorAll('[data-take-position]').forEach(b=>b.onclick=()=>{transferPresenter.notePick(b);send({type:'take',position:Number(b.dataset.takePosition)});});
 $('#physical-deck')?.addEventListener('click',()=>$('#draw').click());
 $('#draw').onclick=()=>{
  send({type:'draw'});
 };
 root.querySelectorAll('[data-play-card]').forEach(b=>b.onclick=()=>{const card=b.dataset.playCard;if(['favor','swap','redirect'].includes(G.CARDS[card].type)){selection={mode:'play',card};render();}else send({type:'play',card});});
 root.querySelectorAll('[data-combo]').forEach(b=>b.onclick=()=>{const [t,n]=b.dataset.combo.split(':');selection={mode:n==='2'?'pair':'triple',cards:G.player(v,myId).hand.filter(c=>G.CARDS[c].type===t).slice(0,Number(n))};render();});
 const cancelTarget=()=>{selection=null;handPick=null;render();};$('#cancel-choice')?.addEventListener('click',cancelTarget);$('#cancel-target-backdrop')?.addEventListener('click',cancelTarget);root.onkeydown=e=>{if(e.key==='Escape'&&selection){e.preventDefault();cancelTarget();}};
 root.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{const chosen=selection;if(!chosen)return;const action={type:chosen.mode,target:b.dataset.target,...(chosen.card?{card:chosen.card}:{cards:[...chosen.cards]}),...(chosen.mode==='triple'?{ask:$('#ask-type').value}:{}),...(chosen.mode==='pair'?{chooseCard:true}:{})};selection=null;handPick=null;send(action);});
 root.querySelectorAll('[data-nope]').forEach(b=>b.onclick=()=>send({type:'nope',card:b.dataset.nope}));$('#pass-reaction')?.addEventListener('click',skipReaction);
 root.querySelectorAll('[data-give]').forEach(b=>b.onclick=()=>send({type:'give',card:b.dataset.give}));
 root.querySelectorAll('[data-insert]').forEach(b=>b.onclick=()=>send({type:'insert',position:b.dataset.insert==='random'?'random':Number(b.dataset.insert)}));
 $('#bomb-position')?.addEventListener('input',e=>{const p=Number(e.target.value);$('#position-label').textContent=String(p);});$('#confirm-position')?.addEventListener('click',()=>send({type:'insert',position:Number($('#bomb-position').value)-1}));
 $('#show-discard').onclick=()=>{const groups={};for(const c of v.discard)(groups[G.CARDS[c].type]??=[]).push(c);show('公开弃牌 · '+v.discard.length+'张',`<p>这里只展示已经公开弃置的牌，不显示任何玩家手牌。</p><div class="discard-inventory">${Object.entries(groups).map(([t,c])=>UI.cardHTML(t,c)).join('')||'<p>尚无弃牌。</p>'}</div>`);};

 $('#play-again')?.addEventListener('click',()=>{state=null;revision++;welcome();});schedule();
}
function schedule(){
 clearTimeout(botTimer);clearTimeout(clockTimer);clearTimeout(motionTimer);clearTimeout(presenceTimer);if(!state||modal.open)return;
 const now=clientNow(),until=state.motionUntil??0;
 if(until>now){const next=(state.tableMotions??[]).flatMap(m=>m.kind==='deal'?Array.from({length:state.players.length*(m.cardsPerPlayer??8)},(_,i)=>m.startedAt+catDealTiming(m).lead+i*catDealTiming(m).step+catDealTiming(m).flight):isDetailedDraw(m)?drawMilestones(m).map(t=>m.startedAt+t):isDetailedInsert(m)?insertMilestones(m).map(t=>m.startedAt+t):['give','steal'].includes(m.kind)?transferMilestones(m).map(t=>m.startedAt+t):m.kind==='future'?(()=>{const s=futureSchedule(m.count);return [0,s.takeAt,s.spreadAt,...Array.from({length:s.count},(_,i)=>s.flipAt+i*s.flipStep+s.flip),s.returnAt,s.landedAt,s.duration].map(t=>m.startedAt+t);})():[m.startedAt,m.startedAt+m.duration*.24,m.startedAt+m.duration*.4,m.startedAt+m.duration*.76,m.startedAt+m.duration*.82,m.endsAt]).filter(t=>t>now+5).sort((a,b)=>a-b)[0];if(next)presenceTimer=setTimeout(()=>{if(state&&!modal.open)render();},next-now+4);}
 if(until>now)motionTimer=setTimeout(()=>{if(!state)return;handPick=null;render();},until-now+20);
 if(state.phase!=='playing')return;
 if(state.rules?.cinematic||state.pending?.kind==='reaction')clockTimer=setTimeout(clockTick,250);
 if(online.opened)return;
 const bot=state.players.find(p=>p.ai&&G.legalActions(state,p.id).length);if(!bot)return;const rev=revision;
 botTimer=setTimeout(()=>{if(rev===revision&&!modal.open)send(G.botAction(G.viewFor(state,bot.id),bot.id),bot.id);},Math.max(0,until-now)+750);
}
function clockTick(){
 if(!state||state.phase!=='playing'||modal.open)return;
 const now=clientNow(),busy=now<(state.motionUntil??0),clock=state.turnClock;
 const left=clock?Math.max(0,Math.ceil((clock.deadline-Math.max(now,clock.startedAt))/1000)):null;
 const reacting=state.pending?.kind==='reaction';
 const reactionLeft=reacting?Math.max(0,Math.ceil(((reactionUntil??now)-now)/1000)):null;
 const blind=$('#blind-take-clock');
 if(blind&&left!==null)blind.textContent=left+'秒内选一张';
 const main=$('#cat-action-clock');
 if(main)main.textContent=busy?'…':reacting?'':left!==null?left+'秒':'等待行动';
 for(const ring of root.querySelectorAll('[data-cat-countdown]')){
  const remaining=Math.max(0,Number(ring.dataset.deadline)-now);
  const fraction=Math.min(1,remaining/Number(ring.dataset.duration));
  ring.style.setProperty('--cat-clock-sweep',fraction*360+'deg');
  ring.classList.toggle('is-urgent',fraction<=.25);
  const seconds=Math.ceil(remaining/1000),label=ring.querySelector('.cat-seat-clock');
  if(label){
   label.textContent=String(seconds);
   label.setAttribute('aria-label','剩余 '+seconds+' 秒');
  }
 }
 if(!online.opened&&!busy&&state.rules?.cinematic){
  const timed=G.advanceTimedGame(state,now);
  if(timed.changed){
   const old=state;state=timed.game;clockFrom(old,state);recordBomb(old,state);
   selection=null;handPick=null;revision++;save();render();return;
  }
 }
 if(reacting&&reactionLeft===0&&!busy){
  if(!online.opened){
   try{
    const old=state;
    for(let i=0;i<10&&state.pending?.kind==='reaction';i++)state=G.act(state,G.actorId(state),{type:'pass'},now);
    clockFrom(old,state);recordBomb(old,state);selection=null;handPick=null;
    revision++;save();render();
   }catch(e){toast(e.message);}
   return;
  }
  for(const card of root.querySelectorAll('.fan-card[data-nope]')){
   card.disabled=true;
   card.classList.replace('can-counter','counter-unavailable');
  }
  const pass=$('#pass-reaction');
  if(pass)pass.disabled=true;
 }
 clockTimer=setTimeout(clockTick,250);
}
function rules(){show('拆弹猫 · 一分钟玩法',`<div class="rules-strip">最后一位存活者赢，不是出光手牌。新局每人起手5张（含1张拆弹）。手牌数量不限，无需弃牌即可摸牌。抽底等消耗牌的技能照常结算。</div><h3>轮到你</h3><p>可以连续出任意张可用技能，也可以不出。抽牌堆顶部1张，才结束1次行动。抽到炸弹时，有拆弹会自动使用，再由你秘密决定放回位置；没有拆弹就出局。</p><h3>技能不用背</h3><p>手牌悬停只抽出，不会打出；单击即可出牌。需要选人时，点击高亮头像；选人途中点其他牌会取消，只抽出新牌，再点一次才打出。Shift＋单击可把两张同名技能作为对子。新局只保留卷饼猫、西瓜猫两种普通猫牌。甩锅可将攻击转嫁给任意其他存活玩家。攻击把下家变成连续2次行动；被攻击者再攻击时，把尚未完成的次数加2交给下家。跳过只结束1次，不能一次清空全部债务。</p><h3>反制与选择</h3><p>技能或组合结算前有5秒反制窗，不回应视为放行；不许出可以反制不许出，但不会让你立即反制自己。抽牌、炸弹和拆弹不能反制。索要由对方挑给你的牌，不是任意盲抽。多人联机以服务器计时，查看本说明不会暂停其他玩家。</p><h3>同名组合</h3><p>任意同名2张可偷另一人1张：单击有同名搭档的白牌，或 Shift＋单击同名技能，再点击对方高亮头像，展开他的暗牌扇，悬停抽出、点击拿走一张。同名3张可指定牌名，对方有才给。组合不同时发动单牌技能。只有1张白牌不能单出。本版采用2022原版的对子/三张组合，不包含旧版五张不同牌规则。</p><h3>炸弹与扩展牌</h3><p>炸弹为人数减1，2人即1张。新局默认加入2张交换、2张先知和2张转向：交换与任意一位存活玩家交换整手牌；先知短暂显示下一张炸弹在顶部第几张。三种扩展可在开局前关闭；已有牌局不插入新牌，不冒充原版规则。</p><h3>预见未来</h3><p>只有出牌者看到顶部最多3张牌，依次翻开后停留1秒，再按原顺序放回。没有常驻记忆提示，请自己记住。其他玩家只看得到牌背。</p><h3>保存与好友房</h3><p>本机进度只存在当前浏览器，好友房由服务器结算并保存，用本浏览器凭据恢复席位，不会覆盖本机局。不要清除浏览器存储。电脑是可见信息启发式，不是训练模型。</p><p><a href="sources.html">版本、来源和数字化差异 ↗</a></p>`);}
function newGame(){if(online.opened){toast('好友房请在结束后由房主“再来一局”；离开页面不会解散。');return;}if(!state)return welcome();show('返回开局？','<p>旧局仍保留，确认开始新局时才替换本游戏存档；不会影响其他游戏。</p><button id="back-setup" class="primary">返回开局</button>');$('#back-setup').onclick=()=>{state=null;revision++;close();welcome();};}
$('#rules').onclick=rules;$('#new').onclick=newGame;$('#close-modal').onclick=close;modal.addEventListener('cancel',e=>{e.preventDefault();close();});welcome();
if(typeof location!=='undefined'){if(new URLSearchParams(location.search).get('embed')==='1'){document.body?.classList.add('embedded');document.documentElement?.classList.add('cat-embedded');notifyHeight();}online.openFromURL(location.search);}
