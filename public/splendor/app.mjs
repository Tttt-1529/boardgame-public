import {tableOverviewSnapshot} from '../table-entry.mjs';
import{presentAwards}from'/game-awards.mjs';
import {randomizeNewGame} from './seat-order.mjs';
import {createMotionPlayer} from './motion.mjs';
import {createMotion,remainingMotion} from './motion-contract.mjs';
import {professionalSplendorAction} from './professional3.mjs';
import * as G from './engine.mjs?v=1.0.0';
import * as UI from './table.mjs?v=1.4.0';
import * as Rooms from '../table-room-client.mjs?v=1.2.0';
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),SAVE='boardgame.splendor.base.v1',esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let HUMAN='p0',plan=null,flash=null;
let state=null,selected=null,takeMode='different',takeColors=[],pay=null,returns=G.emptyTokens(),timer,toastTimer,revision=0,lastFocus,shownResult=false;
let showOriginal=false,highlightBuyable=true;
const motionPlayer=createMotionPlayer();let motionBusy=false,motionTarget=null,motionId=null,motionTargetVersion=0,shownRoomVersion=0,settledMotionId=null,localMotionSerial=0,motionEpoch=0;
const online=Rooms.createClient({game:'splendor',root:'#app',managesOverview:true,notify:toast,onOpen:()=>{resetMotion();clearTimeout(timer);state=null;selected=null;plan=null;shownRoomVersion=0;},onExit:()=>{resetMotion();HUMAN='p0';state=null;selected=null;plan=null;welcome();},onView:receiveView});
const visible=()=>state.decks?G.viewFor(state,HUMAN):state;
function saveLocalMotion(next,event){try{if(event)localStorage.setItem(SAVE+'.motion',JSON.stringify({event,seed:next.seed,turnCount:next.turnCount}));else localStorage.removeItem(SAVE+'.motion');}catch{}}
function restoreLocal(next){let event;try{const saved=JSON.parse(localStorage.getItem(SAVE+'.motion'));if(saved?.seed===next.seed&&saved.turnCount===next.turnCount)event=saved.event;}catch{}state=null;if(event&&remainingMotion(event,Date.now())>0)playChange(next,event,Date.now(),0);else commit(next,0);}
function resetMotion(){motionEpoch++;motionPlayer.cancel();motionBusy=false;motionTarget=null;motionId=null;clearTimeout(timer);}
function commit(next,version=shownRoomVersion){const old=state;state=next;if(!online.opened)saveLocalMotion(next,null);shownRoomVersion=version;if(next.phase==='playing'&&next.turnCount===0){shownResult=false;plan=null;}recordChange(old,next);selected=null;pay=null;takeColors=[];returns=G.emptyTokens();revision++;render();}
function playChange(next,event,serverNow,version){clearTimeout(timer);const hadState=!!state;if(motionBusy){const previous=motionTarget;resetMotion();if(previous)state=previous;}motionTarget=next;motionTargetVersion=version;motionBusy=true;motionId=event.id;const epoch=++motionEpoch;if(!state)state=next;selected=null;pay=null;takeColors=[];returns=G.emptyTokens();render();motionPlayer.play(event,{serverNow,myId:HUMAN,players:state.players,show:hadState,cardHTML:id=>cardHTML(id,{enabled:false,inspect:true}),onDone:()=>{if(epoch!==motionEpoch)return;const target=motionTarget,v=motionTargetVersion;settledMotionId=motionId;motionBusy=false;motionTarget=null;motionId=null;commit(target,v);}});}
function receiveView(next,id,data={}){
 if($('#toast').textContent==='正在连接…'){clearTimeout(toastTimer);$('#toast').classList.remove('show');$('#toast').textContent='';}
 HUMAN=id;const event=data.presentation,serverNow=data.serverNow??Date.now();if(motionBusy&&event?.id===motionId){motionTarget=next;motionTargetVersion=data.version;return;}if(event&&remainingMotion(event,serverNow)>0&&event.id!==settledMotionId){playChange(next,event,serverNow,data.version);return;}resetMotion();commit(next,data.version);}
function recordChange(old,next){if(!old)return;const before=G.player(old,HUMAN),after=G.player(next,HUMAN);if(!before||!after)return;flash={delta:Object.fromEntries(G.ALL_COLORS.map(c=>[c,after.tokens[c]-before.tokens[c]])),dealt:Object.values(next.market).flat().filter(id=>id&&!Object.values(old.market).flat().includes(id)),bonus:after.cards.find(id=>!before.cards.includes(id))?G.CARDS[after.cards.find(id=>!before.cards.includes(id))].color:null};}
const mine=()=>G.player(state,HUMAN),own=()=>!motionBusy&&state?.phase==='playing'&&G.actorId(state)===HUMAN&&!state.pending;
const shapes={white:'M12 2 22 10 12 22 2 10Z M2 10H22 M12 2 7 10 12 22 17 10Z',blue:'M7 2H17L22 8V16L17 22H7L2 16V8Z M7 2 5 8 5 16 7 22 M17 2 19 8 19 16 17 22 M2 8H22 M2 16H22',green:'M6 2H18V22H6Z M6 2 10 7H14L18 2 M6 22 10 17H14L18 22 M10 7V17 M14 7V17',red:'M12 2 22 8 18 21H6L2 8Z M2 8H22 M12 2 8 8 12 21 16 8Z',black:'M12 2 21 7V17L12 22 3 17V7Z M3 7 12 11 21 7 M12 11V22',gold:'M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z'};
function gem(c,n='',small=false){return `<span class="gem ${small?'small':''}" data-color="${c}" role="img" aria-label="${G.LABELS[c]} ${n}" title="${G.LABELS[c]} ${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[c]}" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>${n}</span>`;}
const costs=(tokens,small=true)=>G.COLORS.filter(c=>tokens[c]>0).map(c=>gem(c,tokens[c],small)).join('')||'<span class="muted">无需宝石</span>';
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4000);}
function save(next=state){if(online.opened)return;try{localStorage.setItem(SAVE,JSON.stringify(next));}catch{toast('浏览器无法保存，仍可继续本局。');}}
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE));G.assertState(s);return s;}catch{return null;}}
function show(title,html){clearTimeout(timer);lastFocus=document.activeElement;$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;if(!modal.open)modal.showModal();}
function close(){modal.close();if(lastFocus?.isConnected)lastFocus.focus();schedule();}
function nickname(){try{return localStorage.getItem('board-player-name')||'你';}catch{return'你';}}
function start(options){resetMotion();saveLocalMotion({},null);clearTimeout(timer);state=G.createGame({...options,first:options.first==='random'?0:options.first});if(options.first==='random')state=randomizeNewGame(state);state.localAI=options.botLevel??'splendor3';selected=null;pay=null;takeColors=[];returns=G.emptyTokens();revision++;shownResult=false;save();render();window.scrollTo(0,0);}
function welcome(){clearTimeout(timer);app.className='welcome-app';app.innerHTML=`<section class="welcome"><div><span class="eyebrow">一枚宝石，一步长远的生意。</span><h1>从一间矿场，<br>到<span>宝石帝国。</span></h1><p class="lead">拿取宝石，投资发展牌。每张卡都留下永久折扣，让下一笔交易更轻松；也别让对手先赢得贵族青睐。</p><div class="hero-gems" aria-hidden="true">${gem('green')}${gem('blue')}${gem('red')}${gem('gold')}</div><div class="welcome-steps"><div><b>收集宝石</b><small>拿3种，或同色2枚</small></div><div><b>建立折扣</b><small>买下发展牌永久保留</small></div><div><b>争夺声望</b><small>15分触发最后一轮</small></div></div></div><form id="setup" class="setup"><span class="eyebrow">璀璨宝石 / CLASSIC BASE GAME</span><h2>每回合，只做一件事。</h2><p>经典基础版 · 2–4个本机席位，你与电脑对局。不是《璀璨宝石：对决》，不含扩展。</p><label for="nickname">你的昵称</label><input id="nickname" name="name" maxlength="24" value="${esc(nickname())}" autocomplete="off"><label for="players">对局人数</label><select id="players" name="players"><option value="2">2人 · 你＋1位电脑</option><option value="3">3人 · 你＋2位电脑</option><option value="4">4人 · 你＋3位电脑</option></select><label for="bot-level">电脑强度</label><select id="bot-level" name="botLevel"><option value="splendor3">职业·第3代试玩</option><option value="normal">普通</option></select><details><summary>先手与复现设置</summary><label for="first">先手席位</label><select id="first" name="first"><option value="random">随机座次（默认）</option><option value="0">你先手</option><option value="1">下一席电脑先手</option></select><p>实体规则由最年轻玩家先手，本机可自行指定。</p><label for="seed">随机种子，留空随机</label><input id="seed" name="seed" type="number" min="0" max="4294967295" placeholder="便于反馈同一局"></details><button type="submit" class="primary full">入座开局 →</button>${load()?'<button type="button" id="resume" class="secondary full">继续上次的宝石生意</button>':''}<button type="button" id="friends" class="secondary full">邀请好友一起玩 ↗</button><button type="button" id="learn" class="full">先看一分钟玩法</button><small class="setup-note">90张发展牌＋10位贵族；开局随机抽取人数＋1位贵族。进度仅存在当前浏览器。职业电脑采用第3代策略，只使用可见信息与自身手牌，不读取你的盲预留牌。</small></form></section>`;
  $('#setup').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);start({name:d.get('name'),players:Number(d.get('players')),botLevel:d.get('botLevel'),first:d.get('first')==='random'?'random':Number(d.get('first')),seed:d.get('seed')===''?Date.now():Number(d.get('seed'))});};$('#resume')?.addEventListener('click',()=>{state=load();if(!state){toast('存档不兼容或已损坏，旧数据未被删除。');welcome();return;}revision++;selected=null;pay=null;takeColors=[];returns=G.emptyTokens();shownResult=false;restoreLocal(state);});$('#learn').onclick=rules;$('#friends').onclick=()=>{if(typeof location!=='undefined')Rooms.returnToEntrance('splendor');else online.open();};
}
function cardHTML(id,options={}){return UI.cardHTML(state,id,{selected,showOriginal,highlightBuyable,myId:HUMAN,plan},options);}
function adjustGold(card){const need=G.netCost(mine(),card);pay.gold=G.COLORS.reduce((n,c)=>n+need[c]-pay[c],0);}
function inspectCard(id){const c=G.CARDS[id];show(G.LABELS[c.color]+'发展牌 · '+c.points+'分',`<p>原价如下；购买后永久增加1个${G.LABELS[c.color]}折扣。这是公开牌信息，不会执行购买或预留。</p><div class="single-card">${cardHTML(id,{enabled:false,inspect:true})}</div>`);}
function chooseCard(id){
  if(!own()){inspectCard(id);return;}
  const goldReservation=takeMode==='reserve'&&!mine().reserved.some(r=>r.card===id);if(takeMode==='reserve'&&!goldReservation)takeMode='different';selected={card:id};pay=null;takeColors=[];render();$('#clear')?.focus({preventScroll:true});
}
function reservedCards(){
  const p=mine();show('你的预留牌 · '+p.reserved.length+'/3',`<p>预留牌只有买下才能腾出位置，不能弃掉。${own()?'点击一张牌查看实付费用，确认后才购买。':'当前不是你的主行动，可以先查看。'}</p><div class="inventory">${p.reserved.map(r=>cardHTML(r.card,{enabled:true,reserved:true})).join('')||'<p>还没有预留牌。</p>'}</div>`);
  $('#modal-body').querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const id=b.dataset.card;close();chooseCard(id);});
}
function inventory(id){
  const p=G.player(state,id),v=visible().players.find(x=>x.id===id);
  show(p.name+'的商会',`<div class="inventory-summary"><strong>${G.score(p)}分</strong><span>发展牌${p.cards.length}张 · 贵族${p.nobles.length}位</span></div><h3>永久折扣 · 不消耗</h3><div class="resources">${G.COLORS.map(c=>UI.discountBadge(c,G.bonuses(p)[c])).join('')}</div><h3>手中宝石 ${G.total(p.tokens)}/10</h3><div class="resources">${G.ALL_COLORS.map(c=>'<span class="inventory-held">'+UI.ownedChip(c,p.tokens[c])+'<small>'+G.LABELS[c]+'</small></span>').join('')}</div><h3>预留 ${p.reserved.length}/3</h3><div class="inventory">${v.reserved.map(r=>r.card?cardHTML(r.card,{enabled:false,inspect:true}):'<div class="hidden-reserve">第'+r.tier+'层盲牌（隐藏）<small>仅持有者可见</small></div>').join('')||'<p>没有预留牌。</p>'}</div><h3>已购发展牌</h3><p>卡牌提供永久折扣，不会被支付或丢弃。</p><div class="inventory">${[...p.cards].sort((a,b)=>G.COLORS.indexOf(G.CARDS[a].color)-G.COLORS.indexOf(G.CARDS[b].color)).map(id=>cardHTML(id,{enabled:false,inspect:true})).join('')||'<p>尚未购买发展牌。</p>'}</div>`);
}
function render(){if(typeof presentAwards==='function')Promise.resolve().then(()=>{presentAwards({kind:'splendor',game:state,key:online.opened?online.room.code:'local',ready:!motionBusy});});if(state&&window.parent!==window)window.parent.postMessage({kind:'table-public-overview',room:tableOverviewSnapshot({code:online.opened?online.room.code:'local-splendor',myId:HUMAN,version:online.opened?shownRoomVersion:revision,kind:'splendor',seats:online.opened?online.room.seats:state.players.map(p=>({id:p.id,name:p.name,ai:p.id!==HUMAN})),game:state.decks?G.viewFor(state,HUMAN):state})},location.origin);
  if(!state)return welcome();
  if(!online.opened)G.assertState(state);app.className='game-app';
  if(takeMode==='reserve'&&(!own()||!state.bank.gold||mine().reserved.length>=3))takeMode='different';
  if(plan&&!Object.values(state.market).flat().includes(plan)&&!mine().reserved.some(r=>r.card===plan))plan=null;
  const focus=document.activeElement,ds=focus?.dataset||{},scroll=$('#events')?.scrollTop||0,paymentOpen=$('#payment-details')?.open||false,logOpen=$('#log-panel')?.open||false;
  if(selected?.card){
    const card=G.CARDS[selected.card],need=G.netCost(mine(),card);
    if(!pay)pay=G.payment(mine(),card)||{...G.emptyTokens(),...Object.fromEntries(G.COLORS.map(c=>[c,Math.min(mine().tokens[c],need[c])]))};
    adjustGold(card);
  }
  app.innerHTML=(online.opened?online.bar():'')+UI.tableHTML(state,{selected,takeMode,takeColors,pay,returns,showOriginal,highlightBuyable,logOpen,myId:HUMAN,plan,flash,motionActor:motionBusy?online.room?.presentation?.actor:null});flash=null;if(online.opened)online.bindBar();
  $('#pin-card')?.addEventListener('click',()=>{plan=plan===selected.card?null:selected.card;render();});
  $('#open-plan')?.addEventListener('click',()=>chooseCard(plan));
  $('#clear-plan')?.addEventListener('click',()=>{plan=null;render();});
  if($('#events'))$('#events').scrollTop=scroll;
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
  app.querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>{if(!own())return;selected={tier:Number(b.dataset.deck)};pay=null;takeColors=[];render();$('#clear')?.focus({preventScroll:true});});
  $('#clear')?.addEventListener('click',()=>{const id=selected?.card;selected=null;pay=null;render();if(id)app.querySelector('[data-card="'+id+'"]')?.focus({preventScroll:true});});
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
  $('#feedback').onclick=feedback;
  // Keep keyboard focus on the corresponding control when the table is replaced.
  for(const key of ['gem','mode','pay','return','card']){
    if(ds[key]){app.querySelector('[data-'+key+'="'+ds[key]+'"]')?.focus({preventScroll:true});break;}
  }
  if(focus?.id)app.querySelector('#'+focus.id)?.focus({preventScroll:true});
  if(state.phase==='finished'&&!shownResult&&!motionBusy){shownResult=true;if(typeof presentAwards!=='function'){const rev=revision;setTimeout(()=>{if(rev===revision&&state?.phase==='finished'&&!modal.open)results();},300);}}
  app.dataset.animationBusy=String(motionBusy);if(motionBusy)app.querySelectorAll('[data-gem],[data-mode],[data-deck],[data-pay],[data-return],[data-noble],.reserve-mini,#take-confirm,#buy,#reserve,#reserve-blind,#pass,#return-confirm,#return-suggest,#clear,#clear-take,#cost-view,#highlight,#pin-card').forEach(b=>b.disabled=true);
  schedule();
}
function send(a,id=HUMAN){if(motionBusy)return;if(online.opened){online.action(a);return;}try{const old=state,next=G.act(state,id,a),event=createMotion(old,next,id,a,Date.now(),'local:'+ ++localMotionSerial);save(next);saveLocalMotion(next,event);if(event)playChange(next,event,event.startedAt,0);else commit(next);}catch(e){toast(e.message);console.error(e.message);}}
function schedule(){clearTimeout(timer);if(motionBusy||online.opened||!state||state.phase!=='playing'||modal.open)return;const id=G.actorId(state);if(id===HUMAN)return;const rev=revision;timer=setTimeout(()=>{if(rev!==revision||modal.open)return;send(state.localAI==='splendor3'?professionalSplendorAction(G.viewFor(state,id),id):G.botAction(G.viewFor(state,id),id),id);},state.pending?650:950);}
function rules(){show('璀璨宝石 · 经典基础版',`<p class="rules-intro">拿宝石 → 买发展牌 → 留下永久折扣。每回合只做1个主行动；声望达到15分触发最后一轮，并非立即获胜。</p><h3>开局与人数</h3><p>90张发展牌分三层：40／30／20张，各层翻开4张。10位贵族随机展示人数＋1位。2／3／4人局每色彩色宝石分别4／5／7枚，黄金始终5枚。玩家开始没有宝石或发展牌。实体由最年轻玩家先手，本机可指定，之后按席位顺时针。</p><h3>四种主行动，选一个</h3><p>① 拿3种不同颜色，各1枚；仅当供应不足3种颜色时可少拿。② 拿同色2枚，但拿之前该色必须至少4枚。以上都不能直接拿黄金。③ 从市场或任一层牌堆盲预留1张，若供应有黄金则拿1枚；黄金用完仍可预留。最多3张预留牌，不能弃掉，只能买下。④ 买市场或自己预留中的1张牌，支付后放入已购区。不能买别人的预留牌。</p><h3>折扣、支付与补牌</h3><p>已购牌每张永久提供1个该色折扣，不会消耗，也不是每轮产生宝石。成本扣除折扣后最低为0，可以免费购买。黄金可替代任意颜色，即使你持有该色宝石也可以使用黄金；点选卡牌后可展开“调整支付”。支付的所有宝石返还供应。市场牌买走或预留后立即补回同层顶牌，牌堆空时留空位。</p><h3>回合末</h3><p>手中宝石总数含黄金最多10枚，回合中允许超出；超出时你自己选择退回，也可以退刚拿到的。电脑会等待，不会替你决定。然后检查贵族：只计算已购牌的永久折扣，不计算手中宝石，不花资源。不占行动，每回合最多1位；多个贵族同时满足时由你选择。</p><h3>最后一轮与平分</h3><p>回合结束有人达到至少15分，继续到这一轮所有玩家行动次数相同。声望最高者胜；同分时买下发展牌较少者胜，再相同则共同获胜。贵族不计入发展牌数量，未购买的预留牌不扣分。不把“首个15分”直接当成获胜。</p><h3>试玩边界</h3><p>本机人机刷新可继续；也支持2–4席好友房，可邀请好友或补电脑。好友房使用服务器权威状态和本浏览器席位凭据；同一浏览器刷新可恢复。不会迁移原本机牌局。电脑只看公开信息与自己的预留牌；不是训练模型。无合法动作才可跳过；全桌均无动作或600个玩家回合安全上限会标记流局，不冒充正式胜负。这是极端保护，不是增加原版获胜条件。没有原版插画或官方关联。</p><p><a href="sources.html">规则与数值来源 ↗</a></p>`);}
function results(){const ranking=[...state.players].sort((a,b)=>G.score(b)-G.score(a)||a.cards.length-b.cards.length),normal=state.finishReason==='target';show('本局结算',`<div class="result-big">${normal?state.winners.map(id=>esc(G.player(state,id).name)).join('、')+(state.winners.length>1?'共同获胜。':'赢得本局。'):'本局安全流局。'}</div><p>${normal?'最后一轮已补齐，每位玩家的行动次数相同。声望同分时，购买发展牌较少者优先。':'未满足正式终局条件，不按最高分宣布胜者。'}</p>${ranking.map(p=>`<div class="result-row"><span>${esc(p.name)} · 发展牌${p.cards.length}张 · 贵族${p.nobles.length}位</span><strong>${G.score(p)}分</strong></div>`).join('')}<p class="muted">${online.opened?'好友房 '+online.room.code:'种子 '+state.seed} · ${state.players.length}人 · v${G.VERSION}。电脑对局结果不是强度或平衡认证。</p><div class="button-row"><button id="again" class="primary">${online.opened?'回到牌桌':'回到开局'}</button><button id="copy-result">复制反馈</button><button id="review">回看记录</button></div>`);$('#again').onclick=()=>{if(online.opened){close();return;}state=null;revision++;close();welcome();};$('#copy-result').onclick=feedback;$('#review').onclick=close;}
async function feedback(){const text=JSON.stringify({game:'璀璨宝石',version:G.VERSION,interfaceVersion:UI.VERSION,seed:state.seed,players:state.players.length,turns:state.turnCount,first:state.first,finishReason:state.finishReason||'进行中',scores:state.players.map(p=>({name:p.name,score:G.score(p),cards:p.cards.length,nobles:p.nobles.length})),experience:'请补充：操作是否清楚／有没有错误结算／电脑是否有明显失误'},null,2);try{await navigator.clipboard.writeText(text);toast('摘要已复制，没有上传或包含预留牌身份。');}catch{show('复制反馈摘要',`<textarea id="feedback-text" readonly rows="14" style="width:100%">${esc(text)}</textarea>`);$('#feedback-text').focus();$('#feedback-text').select();}}
function newGame(){if(motionBusy)return;if(online.opened){toast('好友房请在本局结束后，由房主点击“再来一局”；离开页面不会解散。');return;}if(!state)return welcome();show('返回开局？','<p>当前牌局仍会留在存档中。确认开始新局时，才会替换这份璀璨宝石存档；不会修改其他游戏。</p><div class="button-row"><button id="restart" class="primary">返回开局</button><button id="keep">继续本局</button></div>');$('#restart').onclick=()=>{state=null;revision++;close();welcome();};$('#keep').onclick=close;}
$('#rules').onclick=rules;$('#new').onclick=newGame;$('#close-modal').onclick=close;modal.addEventListener('cancel',e=>{e.preventDefault();close();});welcome();
if(typeof location!=='undefined'){if(new URLSearchParams(location.search).get('embed')==='1')document.body?.classList.add('embedded');online.openFromURL(location.search);}
