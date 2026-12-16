import {tableOverviewSnapshot} from '../table-entry.mjs';
import {randomizeNewGame} from "./seat-order.mjs?v=home-kittens-effects-v23-20261117";
import {actionCopy, newNoble, playReceiptSound, receiptFor, unlockSound} from "./atelier-atelier-v39.mjs";
import {createMotionPlayer,playNobleVisit} from "./motion-atelier-v39.mjs";
import {followMotionBalances} from "./motion-balances.mjs";
import {createMotion,remainingMotion} from "./motion-contract.mjs?v=home-kittens-effects-v23-20261117";
import {professionalSplendorAction} from "./professional3.mjs?v=home-kittens-effects-v23-20261117";
import * as G from "./engine.mjs?v=home-kittens-effects-v23-20261117";
import * as UI from "./table-atelier-v39.mjs";
import * as Rooms from "../table-room-client.mjs?v=home-kittens-effects-v23-20261117";
import {replayModel} from '../room-replay.mjs';
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),SAVE='boardgame.splendor.base.v1',esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let HUMAN='p0',plan=null,planNotice=null,flash=null;
let state=null,selected=null,takeMode='different',takeColors=[],pay=null,returns=G.emptyTokens(),timer,toastTimer,revision=0,lastFocus,shownResult=false,settlementDismissed=false;
let showOriginal=false,highlightBuyable=true;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
function preference(key) {
  try {return localStorage.getItem('splendor.atelier.'+key)==='1';} catch {return false;}
}
function remember(key,value) {
  try {localStorage.setItem('splendor.atelier.'+key,value?'1':'0');} catch {}
}
let sound=preference('sound'),receipt=null;
let replaySending=false;
for(const type of ['pointerdown','keydown'])document.addEventListener(type,()=>{if(sound)unlockSound();},{once:true,capture:true});
let motionBusy=false,pendingMotion=null,shownRoomVersion=0,settledMotionId=null,localMotionSerial=0;
const motionPlayer=createMotionPlayer();
const online=Rooms.createClient({
  game:'splendor',root:'#app',managesOverview:true,notify:toast,activePollMs:350,
  onOpen:()=>{resetMotion();settledMotionId=null;receipt=null;state=null;selected=null;plan=null;planNotice=null;shownRoomVersion=0;},
  onExit:()=>{resetMotion();receipt=null;HUMAN='p0';state=null;selected=null;plan=null;planNotice=null;welcome();},
  onView:receiveView,
});
const visible=()=>state.decks?G.viewFor(state,HUMAN):state;
function saveLocalMotion(next,event){try{if(event)localStorage.setItem(SAVE+'.motion',JSON.stringify({event,seed:next.seed,turnCount:next.turnCount}));else localStorage.removeItem(SAVE+'.motion');}catch{}}
function restoreLocal(next){state=null;receipt=null;commit(next,0);showTableTop();}
function resetMotion(){
  clearTimeout(timer);
  pendingMotion?.visual?.cancel();
  clearTimeout(pendingMotion?.hold);
  clearTimeout(pendingMotion?.start);
  motionBusy=false;
  pendingMotion=null;
}
function commit(next,version=shownRoomVersion,record=true,previous=state){
  const old=state;
  const showResponse=next.pending?.id===HUMAN&&previous?.pending?.kind!==next.pending.kind;
  state=next;
  if(!online.opened)saveLocalMotion(next,null);
  shownRoomVersion=version;
  if(next.phase==='playing'&&(next.turnCount===0||old?.phase==='finished')){
    shownResult=false;settlementDismissed=false;plan=null;planNotice=null;receipt=null;
    if(modal.open&&modal.classList.contains('settlement-dialog'))close();
  }
  if(record)recordChange(old,next);
  selected=null;pay=null;takeColors=[];returns=G.emptyTokens();revision++;render();
  if(showResponse&&!modal.open)revealAction();
}
function playChange(next,event,serverNow,version){
  const before=pendingMotion?.next??state;
  resetMotion();
  const motion={next,version,event,revealed:false,before};
  pendingMotion=motion;
  motionBusy=true;
  state=before??next;
  selected=null;pay=null;takeColors=[];returns=G.emptyTokens();
  render();
  function finish(){
    if(pendingMotion!==motion)return;
    settledMotionId=event.id;
    resetMotion();
    commit(motion.next,motion.version,!motion.revealed,motion.before);
  }
  function reveal(){
    if(pendingMotion!==motion||motion.revealed)return;
    motion.revealed=true;
    receipt=receiptFor(before,motion.next,event);
    state=motion.next;
    settlePlan(event);
    recordChange(before,state);
    if(sound&&before)playReceiptSound(receipt);
    if(online.opened)render();
    else finish();
  }
  motion.skip=()=>{clearTimeout(motion.start);motion.visual?.cancel();reveal();};
  const left=Math.max(0,event.endsAt-serverNow);
  if(online.opened)motion.hold=setTimeout(()=>{
    if(!motion.revealed)motion.skip();
    finish();
  },left);
  if(!before){reveal();return;}
  const id=event.kind==='noble'?event.noble:newNoble(before,next,event.actor);
  const began=performance.now();
  const visitDuration=event.kind==='noble'?event.duration:Math.min(1150,event.duration*.43);
  const startVisit=()=>{
    if(pendingMotion!==motion||motion.revealed)return;
    const actor=G.player(motion.next,event.actor)?.name??'玩家';
    const duration=Math.min(visitDuration,left-(performance.now()-began));
    if(duration<100){reveal();return;}
    motion.visual=playNobleVisit({id,actor,duration,onDone:reveal});
  };
  if(id&&(event.kind==='noble'||serverNow>=event.endsAt-visitDuration)){
    startVisit();return;
  }
  const main=id?{...event,endsAt:event.endsAt-visitDuration,duration:event.duration-visitDuration}:event;
  const play=()=>{
    let stopBalances;
    const visual=motionPlayer.play(main,{
      serverNow:Math.max(main.startedAt,serverNow+performance.now()-began),
      myId:HUMAN,players:before.players,
      cardHTML:id=>cardHTML(id,{enabled:false,inspect:true}),
      onDone:()=>{stopBalances?.();if(id)startVisit();else reveal();},
    });
    if(!visual)return;
    stopBalances=followMotionBalances(main,before.players,HUMAN);
    motion.visual={cancel(){visual.cancel();stopBalances();}};
  };
  const lead=main.startedAt-serverNow;
  if(lead>0)motion.start=setTimeout(play,lead);
  else play();
}
function settlePlan(event){
  if(event.actor===HUMAN){planNotice=null;return;}
  if(event.kind!=='reserve'||!plan||event.card!==plan)return;
  const card=G.CARDS[plan];
  planNotice={card:plan,tier:card.tier,player:G.player(state,event.actor)?.name??'对手'};
  plan=null;
}
function receiveView(next,id,data={}){
  HUMAN=id;
  const event=data.presentation,serverNow=data.serverNow??Date.now();
  if(pendingMotion&&event?.id===pendingMotion.event.id){
    pendingMotion.next=next;
    pendingMotion.version=data.version;
    return;
  }
  if(event&&remainingMotion(event,serverNow)>0&&event.id!==settledMotionId){
    playChange(next,event,serverNow,data.version);
    return;
  }
  resetMotion();
  if(event&&event.id!==settledMotionId){settlePlan(event);settledMotionId=event.id;}
  commit(next,data.version);
}
function recordChange(old,next){if(!old)return;const before=G.player(old,HUMAN),after=G.player(next,HUMAN);if(!before||!after)return;flash={delta:Object.fromEntries(G.ALL_COLORS.map(c=>[c,after.tokens[c]-before.tokens[c]])),dealt:Object.values(next.market).flat().filter(id=>id&&!Object.values(old.market).flat().includes(id)),bonus:after.cards.find(id=>!before.cards.includes(id))?G.CARDS[after.cards.find(id=>!before.cards.includes(id))].color:null};}
const mine=()=>G.player(state,HUMAN),own=()=>!motionBusy&&state?.phase==='playing'&&G.actorId(state)===HUMAN&&!state.pending;
const shapes={white:'M12 2 22 10 12 22 2 10Z M2 10H22 M12 2 7 10 12 22 17 10Z',blue:'M7 2H17L22 8V16L17 22H7L2 16V8Z M7 2 5 8 5 16 7 22 M17 2 19 8 19 16 17 22 M2 8H22 M2 16H22',green:'M6 2H18V22H6Z M6 2 10 7H14L18 2 M6 22 10 17H14L18 22 M10 7V17 M14 7V17',red:'M12 2 22 8 18 21H6L2 8Z M2 8H22 M12 2 8 8 12 21 16 8Z',black:'M12 2 21 7V17L12 22 3 17V7Z M3 7 12 11 21 7 M12 11V22',gold:'M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z'};
function gem(c,n='',small=false){return `<span class="gem ${small?'small':''}" data-color="${c}" role="img" aria-label="${G.LABELS[c]} ${n}" title="${G.LABELS[c]} ${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[c]}" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>${n}</span>`;}
const costs=(tokens,small=true)=>G.COLORS.filter(c=>tokens[c]>0).map(c=>gem(c,tokens[c],small)).join('')||'<span class="muted">无需宝石</span>';
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4000);}
function save(next=state){if(online.opened)return;try{localStorage.setItem(SAVE,JSON.stringify(next));}catch{toast('浏览器无法保存，仍可继续本局。');}}
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE));G.assertState(s);return s;}catch{return null;}}
let stopSettlementLayout=()=>{};
function show(title,html,{settlement=false}={}){
  clearTimeout(timer);lastFocus=document.activeElement;stopSettlementLayout();
  modal.classList.toggle('settlement-dialog',settlement);
  $('#modal-title').textContent=title;$('#modal-body').innerHTML=html;
  if(!modal.open)modal.showModal();
  if(settlement)fitSettlement();
}
function close(){
  const award=modal.open&&modal.classList.contains('settlement-dialog');
  stopSettlementLayout();modal.close();
  if(award&&state?.phase==='finished'){settlementDismissed=true;render();$('#splendor-next-game button:not(:disabled)')?.focus({preventScroll:true});}
  else if(lastFocus?.isConnected)lastFocus.focus();
  schedule();
}
function fitSettlement(){
  const frame=window.frameElement,host=frame?window.parent:window;
  function position(){
    const hostHeight=host.innerHeight;
    modal.classList.toggle('short-settlement',hostHeight<435);
    const frameY=frame?.getBoundingClientRect().top??0;
    const top=Math.max(0,-frameY),bottom=Math.min(innerHeight,hostHeight-frameY);
    modal.style.setProperty('--settlement-center',(top+Math.max(top,bottom))/2+'px');
    return bottom-top;
  }
  const available=position();
  if(frame&&available<modal.offsetHeight+16&&host.innerHeight>=modal.offsetHeight+16){
    frame.scrollIntoView({block:'start',behavior:'instant'});
    position();
  }
  host.addEventListener('resize',position);
  host.addEventListener('scroll',position,{passive:true});
  stopSettlementLayout=()=>{
    host.removeEventListener('resize',position);
    host.removeEventListener('scroll',position);
    modal.classList.remove('short-settlement');
    modal.style.removeProperty('--settlement-center');
    stopSettlementLayout=()=>{};
  };
}
function nickname(){try{return localStorage.getItem('board-player-name')||'你';}catch{return'你';}}
function showTableTop(){requestAnimationFrame(()=>$('.atelier-banner')?.scrollIntoView({block:'nearest',behavior:'instant'}));}
function start(options){resetMotion();receipt=null;saveLocalMotion({},null);clearTimeout(timer);state=G.createGame({...options,first:options.first==='random'?0:options.first});if(options.first==='random')state=randomizeNewGame(state);state.localAI=options.botLevel??'splendor3';state.localFirst=options.first;selected=null;pay=null;takeColors=[];returns=G.emptyTokens();revision++;shownResult=false;save();render();showTableTop();}
function welcome(){clearTimeout(timer);app.className='welcome-app';app.innerHTML=`<section class="welcome"><div><h1>从一间矿场，<br>到<span>宝石帝国。</span></h1><div class="hero-gems" aria-hidden="true">${gem('green')}${gem('blue')}${gem('red')}${gem('gold')}</div><div class="welcome-steps"><div><b>收集宝石</b><small>拿3种，或同色2枚</small></div><div><b>建立折扣</b><small>买下发展牌永久保留</small></div><div><b>争夺声望</b><small>15分触发最后一轮</small></div></div></div><form id="setup" class="setup"><label for="nickname">你的昵称</label><input id="nickname" name="name" maxlength="24" value="${esc(nickname())}" autocomplete="off"><label for="players">对局人数</label><select id="players" name="players"><option value="2">2人 · 你＋1位电脑</option><option value="3">3人 · 你＋2位电脑</option><option value="4">4人 · 你＋3位电脑</option></select><label for="bot-level">电脑强度</label><select id="bot-level" name="botLevel"><option value="splendor3">职业·第3代试玩</option><option value="normal">普通</option></select><details><summary>先手与复现设置</summary><label for="first">先手席位</label><select id="first" name="first"><option value="random">随机座次（默认）</option><option value="0">你先手</option><option value="1">下一席电脑先手</option></select><label for="seed">随机种子，留空随机</label><input id="seed" name="seed" type="number" min="0" max="4294967295"></details><button type="submit" class="primary full">开始游戏</button>${load()?'<button type="button" id="resume" class="secondary full">继续本机对局</button>':''}<button type="button" id="friends" class="secondary full">好友房</button><button type="button" id="learn" class="full">玩法说明</button></form></section>`;
  $('#setup').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);start({name:d.get('name'),players:Number(d.get('players')),botLevel:d.get('botLevel'),first:d.get('first')==='random'?'random':Number(d.get('first')),seed:d.get('seed')===''?Date.now():Number(d.get('seed'))});};$('#resume')?.addEventListener('click',()=>{state=load();if(!state){toast('存档不兼容或已损坏，旧数据未被删除。');welcome();return;}revision++;selected=null;pay=null;takeColors=[];returns=G.emptyTokens();shownResult=false;restoreLocal(state);});$('#learn').onclick=rules;$('#friends').onclick=()=>{if(typeof location!=='undefined')Rooms.returnToEntrance('splendor');else online.open();};
}
function cardHTML(id,options={}){return UI.cardHTML(state,id,{selected,showOriginal,highlightBuyable,myId:HUMAN,plan},options);}
function adjustGold(card){const need=G.netCost(mine(),card);pay.gold=G.COLORS.reduce((n,c)=>n+need[c]-pay[c],0);}
function inspectCard(id){const c=G.CARDS[id];show(G.LABELS[c.color]+'发展牌 · '+c.points+'分',`<div class="single-card">${cardHTML(id,{enabled:false,inspect:true})}</div>`);}
function chooseCard(id){
  if(motionBusy)return;
  if(!own()){inspectCard(id);return;}
  const goldReservation=takeMode==='reserve'&&!mine().reserved.some(r=>r.card===id);if(takeMode==='reserve'&&!goldReservation)takeMode='different';selected={card:id};pay=null;takeColors=[];render();revealAction();
}
const compactTable=matchMedia('(max-width: 980px)');
function placeAction(){
  const panel=$('#action-panel');
  if(!panel||!compactTable.matches)return;
  const card=selected?.card&&app.querySelector('.market [data-card="'+CSS.escape(selected.card)+'"]');
  const row=card?.closest('.tier-row')??(selected?.tier?app.querySelector('[data-tier-row="'+selected.tier+'"]'):null);
  if(!row)return;
  if(!card){row.querySelector('.tier-deck').after(panel);return;}
  const cards=[...row.querySelectorAll('.dev-card,.empty-card')];
  const lastInPair=Math.min(cards.length-1,Math.floor(cards.indexOf(card)/2)*2+1);
  cards[lastInPair].after(panel);
}
function revealAction(){
  const panel=$('#action-panel');
  if(!panel)return;
  panel.scrollIntoView({block:'nearest',behavior:'instant'});
  ($('#clear')??panel).focus({preventScroll:true});
}
compactTable.addEventListener('change',()=>{if(state&&!motionBusy)render();});
motionPreference.addEventListener('change',()=>{
  if(state&&!motionBusy)render();
});
function reservedCards(){
  const p=mine();show('你的预留牌 · '+p.reserved.length+'/3',`<p>预留牌只有买下才能腾出位置，不能弃掉。${own()?'点击一张牌查看实付费用，确认后才购买。':'当前不是你的主行动，可以先查看。'}</p><div class="inventory">${p.reserved.map(r=>cardHTML(r.card,{enabled:true,reserved:true})).join('')||'<p>还没有预留牌。</p>'}</div>`);
  $('#modal-body').querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const id=b.dataset.card;close();chooseCard(id);});
}
function inventory(id){
  const p=G.player(state,id),v=visible().players.find(x=>x.id===id);
  show(p.name+'的商会',`<div class="inventory-summary"><strong>${G.score(p)}分</strong><span>发展牌${p.cards.length}张 · 贵族${p.nobles.length}位</span></div><h3>永久折扣 · 不消耗</h3><div class="resources">${G.COLORS.map(c=>UI.discountBadge(c,G.bonuses(p)[c])).join('')}</div><h3>手中宝石 ${G.total(p.tokens)}/10</h3><div class="resources">${G.ALL_COLORS.map(c=>'<span class="inventory-held">'+UI.ownedChip(c,p.tokens[c])+'<small>'+G.LABELS[c]+'</small></span>').join('')}</div><h3>预留 ${p.reserved.length}/3</h3><div class="inventory">${v.reserved.map(r=>r.card?cardHTML(r.card,{enabled:false,inspect:true}):'<div class="hidden-reserve">第'+r.tier+'层盲牌（隐藏）<small>仅持有者可见</small></div>').join('')||'<p>没有预留牌。</p>'}</div><h3>已购发展牌</h3><div class="inventory">${[...p.cards].sort((a,b)=>G.COLORS.indexOf(G.CARDS[a].color)-G.COLORS.indexOf(G.CARDS[b].color)).map(id=>cardHTML(id,{enabled:false,inspect:true})).join('')||'<p>尚未购买发展牌。</p>'}</div>`);
}
function render(){if(state&&window.parent!==window)window.parent.postMessage({kind:'table-public-overview',room:tableOverviewSnapshot({code:online.opened?online.room.code:'local-splendor',myId:HUMAN,version:online.opened?shownRoomVersion:revision,kind:'splendor',seats:online.opened?online.room.seats:state.players.map(p=>({id:p.id,name:p.name,ai:p.id!==HUMAN})),game:state.decks?G.viewFor(state,HUMAN):state})},location.origin);
  if(!state)return welcome();
  if(!online.opened)G.assertState(state);app.className='game-app';
  if(takeMode==='reserve'&&(!own()||!state.bank.gold||mine().reserved.length>=3))takeMode='different';
  if(plan&&!Object.values(state.market).flat().includes(plan)&&!mine().reserved.some(r=>r.card===plan))plan=null;
  const focus=document.activeElement,ds=focus?.dataset||{},paymentOpen=$('#payment-details')?.open||false;
  if(selected?.card){
    const card=G.CARDS[selected.card],need=G.netCost(mine(),card);
    if(!pay)pay=G.payment(mine(),card)||{...G.emptyTokens(),...Object.fromEntries(G.COLORS.map(c=>[c,Math.min(mine().tokens[c],need[c])]))};
    adjustGold(card);
  }
  const event=pendingMotion?.event;
  app.innerHTML=(online.opened?online.bar():'')+UI.tableHTML(state,{
    selected,takeMode,takeColors,pay,returns,showOriginal,highlightBuyable,myId:HUMAN,plan,planNotice,flash,
    motionBusy,event,motionActor:event?.actor,revealed:pendingMotion?.revealed,
    actionName:actionCopy[event?.kind]?.[pendingMotion?.revealed?1:0]??'结算行动',receipt,sound,
  });
  app.dataset.atelierReduced=String(motionPreference.matches);
  flash=null;
  if(online.opened){
    $('#room-rematch')?.remove();
    $('.room-finished-seats')?.remove();
    online.bindBar();
  }
  placeAction();
  $('#skip-atelier')?.addEventListener('click',()=>pendingMotion?.skip());
  $('#atelier-sound-setting').onclick=()=>{
    sound=!sound;remember('sound',sound);
    if(sound)unlockSound();
    if(!motionBusy||pendingMotion?.revealed)render();
    else {$('#atelier-sound-setting').textContent=sound?'音效开':'音效关';$('#atelier-sound-setting').setAttribute('aria-pressed',String(sound));}
  };
  $('#pin-card')?.addEventListener('click',()=>{plan=plan===selected.card?null:selected.card;render();});
  $('#open-plan')?.addEventListener('click',()=>chooseCard(plan));
  $('#clear-plan')?.addEventListener('click',()=>{plan=null;render();});
  $('#clear-plan-notice')?.addEventListener('click',()=>{planNotice=null;render();});
  app.querySelectorAll('[data-jump-tier]').forEach(button=>button.addEventListener('click',()=>{
    const row=app.querySelector('[data-tier-row="'+button.dataset.jumpTier+'"]');
    const first=row?.querySelector('[data-card]')??row?.querySelector('[data-deck]');
    first?.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
    first?.focus({preventScroll:true});
  }));
  if($('#payment-details'))$('#payment-details').open=paymentOpen;
  app.querySelectorAll('[data-gem]').forEach(b=>b.onclick=()=>{
    if(!own())return;const c=b.dataset.gem;
    if(c==='gold'){if(!own()||!state.bank.gold||mine().reserved.length>=3)return;takeMode=takeMode==='reserve'?'different':'reserve';takeColors=[];selected=null;pay=null;render();return;}
    if(takeMode==='reserve')takeMode='different';
    if(takeColors.includes(c))takeColors=takeColors.filter(x=>x!==c);
    else if(takeMode==='double')takeColors=[c];
    else if(takeColors.length<Math.min(3,G.COLORS.filter(c=>state.bank[c]>0).length))takeColors.push(c);
    else{toast('已选够颜色，请先取消一个。');return;}
    selected=null;pay=null;render();
  });
  app.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{takeMode=b.dataset.mode;takeColors=[];selected=null;pay=null;render();});
  $('#take-confirm')?.addEventListener('click',()=>{if(takeMode==='reserve')return;send(takeMode==='double'?{type:'double',color:takeColors[0]}:{type:'take',colors:[...takeColors]});});
  $('#clear-take').onclick=()=>{takeColors=[];if(takeMode==='reserve')takeMode='different';render();};
  app.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>chooseCard(b.dataset.card));
  app.querySelectorAll('[data-public-card]').forEach(b=>b.onclick=()=>inspectCard(b.dataset.publicCard));
  app.querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>{if(!own())return;selected={tier:Number(b.dataset.deck)};pay=null;takeColors=[];render();revealAction();});
  $('#clear')?.addEventListener('click',()=>{
    const {card,tier}=selected??{};selected=null;pay=null;render();
    const target=card?app.querySelector('[data-card="'+CSS.escape(card)+'"]'):tier?app.querySelector('[data-deck="'+tier+'"]'):null;
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest',behavior:'instant'});
  });
  $('#buy')?.addEventListener('click',()=>send({type:'buy',card:selected.card,pay:{...pay}}));
  $('#reserve')?.addEventListener('click',()=>send({type:'reserve',card:selected.card}));
  $('#reserve-blind')?.addEventListener('click',()=>send({type:'reserveBlind',tier:selected.tier}));
  $('#pass')?.addEventListener('click',()=>send({type:'pass'}));
  app.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{const [c,delta]=b.dataset.pay.split(':');pay[c]+=Number(delta);adjustGold(G.CARDS[selected.card]);render();if($('#payment-details'))$('#payment-details').open=true;});
  app.querySelectorAll('[data-return]').forEach(b=>b.onclick=()=>{const [c,delta]=b.dataset.return.split(':');returns[c]+=Number(delta);render();});
  $('#return-confirm')?.addEventListener('click',()=>send({type:'return',tokens:{...returns}}));
  $('#return-suggest')?.addEventListener('click',()=>{returns=G.botAction(visible(),HUMAN).tokens;render();});
  app.querySelectorAll('[data-noble]').forEach(b=>b.onclick=()=>send({type:'noble',noble:b.dataset.noble}));
  app.querySelectorAll('[data-inventory]').forEach(b=>b.onclick=()=>inventory(b.dataset.inventory));
  $('#open-reserved').onclick=reservedCards;
  $('#cost-view').onclick=()=>{showOriginal=!showOriginal;render();};
  $('#highlight').onclick=()=>{highlightBuyable=!highlightBuyable;render();};
  $('#result')?.addEventListener('click',results);
  // Keep keyboard focus on the corresponding control when the table is replaced.
  for(const key of ['gem','mode','pay','return','card']){
    if(ds[key]){app.querySelector('[data-'+key+'="'+ds[key]+'"]')?.focus({preventScroll:true});break;}
  }
  if(focus?.id)app.querySelector('#'+focus.id)?.focus({preventScroll:true});
  if(state.phase!=='finished')settlementDismissed=false;
  if(state.phase==='finished'&&settlementDismissed){
    app.insertAdjacentHTML('beforeend','<div id="splendor-next-game" class="room-replay-center" style="display:flex;justify-content:center;margin:16px 0"><button id="next-award-game" class="primary">开始下一局</button></div>');
    $('#next-award-game').onclick=replay;
    syncReplayButton();
  }
  if(state.phase==='finished'&&!settlementDismissed&&!shownResult&&!motionBusy&&!modal.open){shownResult=true;results();}
  else if(modal.open&&modal.classList.contains('settlement-dialog'))syncReplayButton();
  app.dataset.animationBusy=String(motionBusy);if(motionBusy)app.querySelectorAll('[data-gem],[data-mode],[data-deck],[data-pay],[data-return],[data-noble],.reserve-mini,#take-confirm,#buy,#reserve,#reserve-blind,#pass,#return-confirm,#return-suggest,#clear,#clear-take,#cost-view,#highlight,#pin-card').forEach(b=>b.disabled=true);
  schedule();
}
function send(a,id=HUMAN){if(motionBusy)return;if(online.opened){online.action(a);return;}try{const old=state,next=G.act(state,id,a),event=createMotion(old,next,id,a,Date.now(),'local:'+ ++localMotionSerial);save(next);saveLocalMotion(next,event);if(event)playChange(next,event,event.startedAt,0);else commit(next);}catch(e){toast(e.message);console.error(e.message);}}
function schedule(){clearTimeout(timer);if(motionBusy||online.opened||!state||state.phase!=='playing'||modal.open)return;const id=G.actorId(state);if(id===HUMAN)return;const rev=revision;timer=setTimeout(()=>{if(rev!==revision||modal.open)return;send(state.localAI==='splendor3'?professionalSplendorAction(G.viewFor(state,id),id):G.botAction(G.viewFor(state,id),id),id);},state.pending?650:950);}
function rules(){show('璀璨宝石 · 经典基础版',`<p class="rules-intro">拿宝石 → 买发展牌 → 留下永久折扣。每回合只做1个主行动；声望达到15分触发最后一轮，并非立即获胜。</p><h3>开局与人数</h3><p>90张发展牌分三层：40／30／20张，各层翻开4张。10位贵族随机展示人数＋1位。2／3／4人局每色彩色宝石分别4／5／7枚，黄金始终5枚。玩家开始没有宝石或发展牌。实体由最年轻玩家先手，本机可指定，之后按席位顺时针。</p><h3>四种主行动，选一个</h3><p>① 拿3种不同颜色，各1枚；仅当供应不足3种颜色时可少拿。② 拿同色2枚，但拿之前该色必须至少4枚。以上都不能直接拿黄金。③ 从市场或任一层牌堆盲预留1张，若供应有黄金则拿1枚；黄金用完仍可预留。最多3张预留牌，不能弃掉，只能买下。④ 买市场或自己预留中的1张牌，支付后放入已购区。不能买别人的预留牌。</p><h3>折扣、支付与补牌</h3><p>已购牌每张永久提供1个该色折扣，不会消耗，也不是每轮产生宝石。成本扣除折扣后最低为0，可以免费购买。黄金可替代任意颜色，即使你持有该色宝石也可以使用黄金；点选卡牌后可展开“调整支付”。支付的所有宝石返还供应。市场牌买走或预留后立即补回同层顶牌，牌堆空时留空位。</p><h3>回合末</h3><p>手中宝石总数含黄金最多10枚，回合中允许超出；超出时你自己选择退回，也可以退刚拿到的。然后检查贵族：只计算已购牌的永久折扣，不计算手中宝石，不花资源。不占行动，每回合最多1位；多个贵族同时满足时由你选择。</p><h3>最后一轮与平分</h3><p>回合结束有人达到至少15分，继续到这一轮所有玩家行动次数相同。声望最高者胜；同分时买下发展牌较少者胜，再相同则共同获胜。贵族不计入发展牌数量，未购买的预留牌不扣分。</p><h3>流局</h3><p>无合法行动时可以跳过。全桌均无合法行动或达到600个玩家回合时，本局流局。</p><p><a href="sources.html">规则与数值来源 ↗</a></p>`);}
function results(){
  if(motionBusy)return;
  const ranking=[...state.players].sort((a,b)=>G.score(b)-G.score(a)||a.cards.length-b.cards.length);
  const normal=state.finishReason==='target';
  const winners=normal?state.winners:[];
  const top=ranking[0], tied=ranking.filter(p=>G.score(p)===G.score(top));
  const explanation=!normal?'本局流局':winners.length>1?'共同获胜':tied.length>1?'同分，发展牌较少者胜':'';
  const rows=ranking.map(p=>{
    const won=winners.includes(p.id),points=p.cards.reduce((sum,id)=>sum+G.CARDS[id].points,0);
    const name=esc(p.name);
    return `<tr class="${won?'atelier-winner':''}" data-result-seat="${p.id}">
      <th scope="row"><span class="result-name"><span title="${name}">${name}</span>${won?'<small aria-label="获胜">◇ 获胜</small>':''}</span></th>
      <td title="购入 ${p.cards.length} 张"><span>${p.cards.length} 张</span><b>${points} 分</b></td>
      <td title="到访 ${p.nobles.length} 位"><span>${p.nobles.length} 位</span><b>${p.nobles.length*3} 分</b></td>
      <td><strong>${G.score(p)}<small> 分</small></strong></td></tr>`;
  }).join('');
  show('终局结算',`${explanation?`<p class="atelier-result">${explanation}</p>`:''}
    <table class="atelier-ranking"><thead><tr><th scope="col">商会</th><th scope="col">发展牌</th><th scope="col">贵族</th><th scope="col">声望</th></tr></thead><tbody>${rows}</tbody></table>
    `,{settlement:true});

}
function syncReplayButton(){
  const button=$('#next-award-game');
  if(!button||!online.opened)return;
  const model=replayModel(online.room);
  button.textContent=model?.host?'开始下一局':model?.ready?'取消准备':'准备';
  button.disabled=replaySending||!model||(model.host&&!model.canStart);
  if(model&&!model.host)button.setAttribute('aria-pressed',String(model.ready));
  else button.removeAttribute('aria-pressed');
  button.title=model?.host&&!model.canStart?'等待其他玩家准备':model?.ready?'点击取消准备':'';
}
async function replay(){
  if(state?.phase!=='finished'||motionBusy||replaySending)return;
  if(!online.opened){
    const options={name:mine().name,players:state.players.length,botLevel:state.localAI,first:state.localFirst??'random',seed:Date.now()};
    close();
    start(options);
    return;
  }
  const model=replayModel(online.room);
  if(!model||(model.host&&!model.canStart))return;
  replaySending=true;
  syncReplayButton();
  try{
    if(model.host)await online.write('rematch');
    else await online.write('ready',{ready:!model.ready});
  }finally{
    replaySending=false;
    syncReplayButton();
  }
}
function newGame(){if(motionBusy)return;if(online.opened){toast('本局结束后，可在结算中再来一局。');return;}if(!state)return welcome();show('返回开局？','<p>返回后仍可继续本局。开始新局会替换本机存档。</p><div class="button-row"><button id="restart" class="primary">返回开局</button><button id="keep">继续本局</button></div>');$('#restart').onclick=()=>{state=null;revision++;close();welcome();};$('#keep').onclick=close;}
$('#rules').onclick=rules;$('#new').onclick=newGame;$('#close-modal').onclick=close;modal.addEventListener('cancel',e=>{e.preventDefault();close();});welcome();
if(typeof location!=='undefined'){if(new URLSearchParams(location.search).get('embed')==='1')document.body?.classList.add('embedded');online.openFromURL(location.search);}
