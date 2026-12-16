import {acceptedCardCue,playCardCue} from './presentation-feedback.mjs';
import {createRoomSession} from '/room-session.mjs';
import {installWaitingRoomStyles,renderWaitingRoom} from '/room-waiting.mjs';
import '/room-hub-client.mjs';

 const G=window.CardChaos,$=s=>document.querySelector(s),app=$('#app'),modal=$('#modal');
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let awards;if(typeof document.createElement==='function')import('/game-awards.mjs').then(m=>{awards=m;if(state)render();});
 let cue=null,state=null,room=null,human=null,busy=false,error='',selected=[],pickKey='',toastTimer,lastFocus;
 const mine=()=>state.players.find(player=>player.id===human),ownTurn=()=>state?.phase==='playing'&&state.players[state.active].id===human&&!state.pending&&!busy&&!room?.membership?.away;
 function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3600);}
 function show(title,html){lastFocus=document.activeElement;$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;if(!modal.open)modal.showModal();}
 function close(){modal.close();if(lastFocus?.isConnected)lastFocus.focus();}
 function cardHTML(id,disabled=false){const c=G.CARDS[id];return `<button class="playing-card ${c.red?'red':''} ${c.special?'special-card':''} ${c.bad?'bad-card':''} ${c.blank?'blank-card':''} ${selected.includes(id)?'selected':''}" data-card="${id}" aria-pressed="${selected.includes(id)}" aria-label="${esc(c.label+'，'+c.name+'，'+c.text)}" title="${esc(c.text)}" ${disabled?'disabled':''}><span class="corner">${c.bad?'负面':c.special?'技能':c.label}</span><span class="suit-large">${c.symbol}</span><span class="skill-label">${c.name}</span></button>`;}
 const client=createRoomSession('card-chaos',next=>{
  if(next.room?.version!==room?.version||next.room?.code!==room?.code){
   const game=next.room?.game;
   cue=next.room?.code&&next.room.code===room?.code?acceptedCardCue(state,game):null;
   room=next.room;human=room?.myId;
   state=game?{...game,active:game.players.findIndex(p=>p.id===game.active),
     deck:Array(game.deckCount).fill(null),players:game.players.map(p=>({...p,hand:p.hand??Array(p.handCount).fill(null)}))}:null;
   selected=[];pickKey='';
  }
  if(room&&next.error&&next.error!==error)toast(next.error);
  busy=next.busy;error=next.error;render();
 });
 function welcome(){
  $('#new-button').hidden=true;
  if(!app.querySelector('#setup')){
   app.innerHTML='<section class="welcome"><div class="welcome-copy"><h1>出招，拆招，<br>再来点<em>变数。</em></h1><p>组合牌型拿分，留一张破招反击。</p></div>'+
    '<div class="setup-card" id="setup"><label>玩家昵称<input id="nickname" maxlength="24" autocomplete="nickname"></label>'+
    '<button class="primary" id="create-room" aria-describedby="setup-feedback">创建房间</button><details class="room-join"><summary>加入房间</summary>'+
    '<form id="join-room"><input id="room-number" maxlength="10" placeholder="数字房号或 CC 开头的房号" aria-label="房间号" aria-describedby="setup-feedback" required><button>确认加入</button></form></details>'+
    '<p id="setup-feedback" role="status"></p></div></section>';
   $('#nickname').value=localStorage.getItem('board-player-name')||'';
   $('#room-number').value=client.target;
   $('.room-join').open=Boolean(client.target);
   const join=code=>client.join(code,$('#nickname').value);
   $('#create-room').onclick=()=>join('');
   $('#join-room').onsubmit=e=>{e.preventDefault();join($('#room-number').value);};
  }
  $('#create-room').disabled=busy;
  $('#join-room button').disabled=busy;
  const feedback=$('#setup-feedback'),next=error|| (busy?'正在连接房间…':'');
  if(feedback.textContent!==next)feedback.textContent=next;
 }
 function lobby(){
  installWaitingRoomStyles();
  const host=room.host===human,me=room.seats.find(p=>p.id===human),on=busy?'disabled':'';
  $('#new-button').hidden=false;
  const fallbackCode=room.roomHub?.number?'':'<p class="waiting-code">房号：<strong>'+esc(room.code)+'</strong></p>';
  app.innerHTML=renderWaitingRoom('card-chaos',room,{settings:fallbackCode+(host?'<button id="add-bot" '+(busy||room.seats.length>=5?'disabled':'')+'>添加电脑</button><button id="start-room" class="primary" '+(busy||room.seats.length<3||!room.membership?.canStart?'disabled':'')+'>开始对局</button>':''),
   seatActions:seat=>host&&seat.id!==human?'<button data-kick="'+esc(seat.id)+'" '+on+'>移除</button>':!host&&seat.id===human?'<button id="ready-room" '+on+'>'+(me.ready?'取消准备':'准备')+'</button>':''});
  $('#add-bot')?.addEventListener('click',()=>client.write('configure',{addAI:true}));
  $('#start-room')?.addEventListener('click',()=>client.write('start'));
  $('#ready-room')?.addEventListener('click',()=>client.write('ready',{ready:!me.ready}));
  for(const button of app.querySelectorAll('[data-kick]'))button.onclick=()=>client.write('kick',{playerId:button.dataset.kick});
 }
 function nextRound(){
  const ready=room.seats.find(p=>p.id===human)?.ready;
  const host=room.host===human;
  const waiting=room.seats.filter(seat=>seat.id!==room.host&&!seat.ai&&!seat.away&&!seat.ready).length;
  const explanation=host?(waiting?'还差 '+waiting+' 位玩家准备。':'玩家已就位，可以再来一局。'):
   (ready?'已准备，等待房主再开。':'准备后，房主可以开始下一局。');
  return {explanation,button:'<button id="again-inline" class="primary" aria-describedby="rematch-status" '+(busy||(host&&!room.membership?.canStart)?'disabled':'')+'>'+
   (host?'再来一局':ready?'取消下一局准备':'准备下一局')+'</button>'};
 }
 const lockName=k=>k==='play'?'封手':'封摸';
 function label(a){const target=a.target?state.players.find(p=>p.id===a.target).name:'';
  if(a.type==='rest')return`整备 · 弃${a.ids.length}张`;
  if(a.type==='single'){const c=G.CARDS[a.ids[0]];return(c.blank?'单出白板':c.name)+(a.status?' · '+lockName(a.status):'')+(target?' → '+target:'');}
  if(a.type==='combo'){const c=G.COMBOS[a.kind];return c.name+(c.points?' ＋'+c.points+'分':' · 偷1张')+(target?' → '+target:'');}return a.type;
 }
 function explanation(a){if(a.type==='rest')return'弃掉所选1～2张，不补牌，消耗本回合单牌额度。下回合普通补给至多2张；只有唯一最低分者才补至8张。';if(a.type==='combo')return G.COMBOS[a.kind].text+' 组合不叠加卡上的单牌技能；攻击弃牌保留2张底牌。';const c=G.CARDS[a.ids[0]];return c.text+(c.target?' 攻击实际生效且目标不是唯一最低分者，可得1进攻分；每回合最多一次。':'');}
 function mainOptions(legal){if(!selected.length)return[];return legal.filter(a=>a.ids&&a.ids.length===selected.length&&a.ids.every(id=>selected.includes(id))).sort((a,b)=>({combo:0,single:1,rest:2})[a.type]-({combo:0,single:1,rest:2})[b.type]);}
 function controlsHTML(isMine,legal,aids){
  if(state.phase!=='playing')return'';
  if(!isMine)return'';
  const t=state.turn,canDraw=legal.some(a=>a.type==='draw');
  return `<section class="turn-controls" aria-label="本回合额度"><div class="quota-chips"><span class="${t.blockDraw?'blocked':''}">风险摸牌 ${t.drawn}/2${t.blockDraw?' · 封摸':''}</span><span class="${t.blockPlay?'blocked':''}">单牌/整备 ${t.singlesUsed}/2</span><span>组合 ${t.comboUsed?'已用':'余1'}</span><span>进攻 ${t.attackRewardUsed?'已得':'至多＋1'}</span></div>${t.blockPlay?`<p class="danger-note">封手中：常规单牌和组合暂停，但仍可用移祸/破招自救。应急救场${t.rescueUsed?'已用':'余1次'}。</p>`:''}<div class="draw-end-row"><button id="draw-one" class="primary" ${!canDraw?'disabled':''}>${t.blockDraw?'封摸 · 暂不能主动摸牌':t.drawn>=2?'本回合摸牌额度已用完':'冒险摸1张 · 余'+(2-t.drawn)}</button><button id="end-turn">结束回合 →</button></div><p class="control-note">普通补给至多2张；仅唯一最低分者补至8张，并列最低不触发。可先出牌再摸，不必用满额度。</p>${aids.length?`<div class="aid-row">${aids.map((a,i)=>`<button data-aid="${i}">援护 · ${a.mode==='guard'?'挡下一张负面':'解除'+lockName(a.status)}</button>`).join('')}</div>`:''}</section>`;
 }
 function actionsHTML(opts){const q=state.pending;
  if(room.membership?.away)return '<section class="action-panel"><button id="room-resume-seat">接回操作</button></section>';
  if(q){
   if(q.id!==human)return `<section class="action-panel"><h3>等待${esc(state.players.find(p=>p.id===q.id).name)}${q.kind==='react'?'反制/放行':q.kind==='tripleResponse'?'决定是否用235':'处理技能'}<span class="thinking"><i></i><i></i><i></i></span></h3><p>反应全部处理完才继续，轮外反应不占自己的回合额度。</p></section>`;
   if(q.kind==='discard')return `<section class="action-panel pending-banner"><h3>需要你自选弃${q.count}张</h3><p>${esc(q.reason)} · 在手牌区点选，已选${selected.length}/${q.count}。</p><div class="confirm-row"><button id="pending-confirm" class="primary" ${selected.length!==q.count?'disabled':''}>确认弃${q.count}张</button><button id="clear-selection">清空选择</button></div></section>`;
   if(q.kind==='react'){const a=q.attack,attacker=state.players.find(p=>p.id===a.attacker),cards=mine().hand.filter(id=>G.CARDS[id].effect==='counter');return `<section class="action-panel response-panel"><div class="response-kicker">现在可以拆招</div><h3>${esc(attacker.name)}对你使用「${esc(a.reason)}」</h3><p>用1张破招抵消本次对你的效果。${a.origin==='combo'?'不取消对方已获得的组合分数，也不替别人防御。':'被抵消的攻击不得进攻分。'}不会再套一层反制。</p><div class="confirm-row"><button class="primary" id="react-counter" ${!cards.length?'disabled':''}>用破招抵消 · 手牌${cards.length}张</button><button id="react-pass">放行，承受效果</button></div></section>`;}
   if(q.kind==='tripleResponse'){const attacker=state.players.find(p=>p.id===q.attacker),groups=G.counter235Combos(mine().hand);return `<section class="action-panel response-panel"><div class="response-kicker">235 吃豹子</div><h3>${esc(attacker.name)}打出了豹子，要反击吗？</h3><p>出任意花色的一组2、3、5：对方−1分，并自选弃1张。每人每次豹子限一组；不再反制235。</p><div class="suggestions">${groups.slice(0,8).map((ids,i)=>`<button data-235="${i}">${ids.map(id=>G.CARDS[id].label).join(' ')} · 一键选好</button>`).join('')}</div><div class="confirm-row"><button class="primary" id="respond-235" ${!G.is235(selected)?'disabled':''}>出235 · 反击豹子</button><button id="react-pass">保留牌，不反击</button></div></section>`;}
   return `<section class="action-panel pending-banner"><h3>你的私密预告 · 左侧是牌堆顶</h3><p>选1张移到底部，或保留原序；查看不算摸牌，不触发负面。</p><div class="pending-cards">${q.cards.map(id=>cardHTML(id)).join('')}</div><button class="primary" id="pending-confirm">${selected.length?'把所选牌移到底部':'保留原顺序'}</button></section>`;
  }
  if(state.phase==='finished'){
   const rematch=nextRound();
   return `<section class="action-panel"><h3>${state.finishReason==='goal'?'这局已分胜负':'本局流局'}</h3><p id="rematch-status" role="status">${esc(rematch.explanation)}</p><div class="confirm-row"><button class="primary" id="view-results">查看结算</button>${rematch.button}</div></section>`;
  }
  if(!ownTurn())return `<section class="action-panel"><h3>${esc(state.players[state.active].name)}正在思考<span class="thinking"><i></i><i></i><i></i></span></h3><p>你可以查看手牌和规则；有反应机会时，会停下来等你。</p></section>`;
  if(!opts.some(a=>JSON.stringify(a)===pickKey))pickKey=opts[0]?JSON.stringify(opts[0]):'';const picked=opts.find(a=>JSON.stringify(a)===pickKey);
  return `<section class="action-panel"><h3>${selected.length?'已选'+selected.length+'张 · 选择用法':'点牌出招，或先冒险摸牌'}</h3><div class="action-choices">${opts.map((a,i)=>`<button class="choice-button ${JSON.stringify(a)===pickKey?'active':''}" data-choice="${i}" aria-pressed="${JSON.stringify(a)===pickKey}">${esc(label(a))}</button>`).join('')}</div><p>${picked?esc(explanation(picked)):selected.length?state.turn.blockPlay?'被封手时，只能选择移祸/破招自救，或用援护解封。':'当前不能按所选牌出招：检查单牌/组合额度，或另选1～2张整备。':'牌上说明随时可看，可用组合也能一键选好。反应牌不必提前在这里打出。'}</p><div class="confirm-row"><button class="primary" id="confirm-action" ${!picked?'disabled':''}>${picked?'确认 · '+esc(label(picked)):'先选牌，再确认'}</button><button id="clear-selection" class="quiet" ${!selected.length?'disabled':''}>取消选择</button></div></section>`;
 }
 function render(){
  document.body.dataset.cardChaosView=state?'table':room?'waiting':'entry';
  $('#new-button').hidden=!room;if(awards)Promise.resolve().then(()=>awards?.presentAwards({kind:'card-chaos',game:state,key:room?.code}));if(state)window.updateLocalSeatBar?.(state,human);if(!state){room?lobby():welcome();return;}const scroll=$('#events')?.scrollTop||0,focused=document.activeElement?.dataset.card,q=state.pending;
  const eligible=q?.id===human&&q.kind==='scout'?q.cards:mine().hand;selected=selected.filter(id=>eligible.includes(id));
  const current=state.players[state.active],responding=q?state.players.find(p=>p.id===q.id):current,t=state.turn,me=mine(),isMine=ownTurn(),canSelect=isMine||q?.id===human&&['discard','tripleResponse'].includes(q.kind),combos=isMine&&!t.blockPlay&&!t.comboUsed?G.possibleCombos(me.hand).slice(0,8):[],lastPlay=[...state.log].reverse().find(e=>e.type==='play'),last=G.CARDS[lastPlay?.cards?.[0]];
  const legal=isMine?G.legalActions(G.viewFor(state,human),human):[];
  const aids=legal.filter(a=>a.type==='aid'),opts=mainOptions(legal);
  const sorted=[...me.hand].sort((a,b)=>(G.CARDS[a].rank??99)-(G.CARDS[b].rank??99)||a.localeCompare(b));
  app.innerHTML=`<div class="layout"><div class="game-main"><section class="stage"><div class="stage-head"><div><div class="eyebrow">末位专属补满 · 率先8分 · 手牌上限9</div><h1>${state.phase==='finished'?'本局结束':q?'等待'+esc(responding.name)+'处理反应':current.id===human?'轮到你，出招吧。':esc(current.name)+'的回合'}</h1></div><span class="turn-pill">${state.direction===1?'↻ 顺时针':'↺ 逆时针'} · 第${state.turnCount+1}回合</span></div><div class="players" style="--count:${state.players.length}">${state.players.map(p=>`<article data-player-id="${esc(p.id)}" class="player ${p.id===responding.id&&state.phase==='playing'?'active':''}" aria-label="${esc(p.name)}，${p.score}分，${p.hand.length}张手牌"><div class="player-name"><span>${esc(p.name)}${p.id===human?' · 我':''}</span><strong>${p.score}<small>/8</small></strong></div><div class="player-meta">${p.hand.length}张牌 · ${p.id===responding.id&&state.phase==='playing'?q?'等其反应':'行动中':p.bot?'电脑':'等待'}</div><div class="badges">${G.isSoleLast(state,p.id)?'<span class="badge">唯一末位 · 回合开始可补满</span>':''}${p.id===current.id&&t.shield?'<span class="badge">护体至回合结束</span>':''}${p.id===current.id&&t.aidGuard?'<span class="badge">挡1次负面</span>':''}${p.aid&&G.isSoleLast(state,p.id)?'<span class="badge">援护</span>':''}${G.statuses(state,p.id).map(k=>`<span class="badge negative">${lockName(k)}</span>`).join('')}${p.guard?'<span class="badge">调息保护</span>':''}</div></article>`).join('')}</div><div class="table-center"><div class="deck-block"><div class="card-back" aria-hidden="true"><span>♠</span></div><p>牌堆 · ${state.deck.length}张</p></div><div class="table-copy"><span class="table-icon">✧</span><strong>先护体，还是先拆台？</strong><small>攻击也有进攻分<br>不是摸得越多越好</small></div><div class="deck-block"><div class="discard-mini">${last?`<div class="mini-card ${last.red?'red':''} ${last.special?'special-mini':''}">${last.special?last.symbol:last.label}</div>`:'<div class="empty-discard">待出招</div>'}</div><p>${last?.special?last.name:'上次出牌'}</p></div></div><div class="last-event" role="status">${esc(state.log.at(-1)?.text)}</div></section>${controlsHTML(isMine,legal,aids)}<section class="hand-panel"><div class="section-head"><h2>你的手牌 <small>${me.hand.length}张</small></h2><button class="small-button" id="clear-hand" ${!selected.length?'disabled':''}>清空选择</button></div><div class="card-legend"><span>数字牌：A～10，可组合</span><span>蓝色技能：只单出／反应</span></div><div class="hand" aria-label="你的手牌">${sorted.map(id=>cardHTML(id,!canSelect)).join('')||'<p class="empty-hand">空手不会淘汰。普通回合补至多2张；仅唯一最低分者补至8张。</p>'}</div><div class="selected-info">${selected.length===1&&!q?esc(G.CARDS[selected[0]].label+' · '+G.CARDS[selected[0]].text):selected.length?'已选 '+selected.map(id=>G.CARDS[id].label).join('、'):'红桃、方块为红色；点牌看效果。'}</div>${combos.length?`<div class="suggestions" aria-label="可用组合">${combos.map((c,i)=>`<button data-suggest="${i}">${G.COMBOS[c.kind].name} ${c.ids.map(id=>G.CARDS[id].label).join(' ')} · ${c.points?'+'+c.points+'分':'偷1张'}</button>`).join('')}</div>`:''}</section>${actionsHTML(opts)}</div><aside class="sidebar"><section class="side-card"><h2>组合速查 · 得分附带效果</h2><div class="combo-help"><span>四条 · 4张同点</span><span>+3 / 对手弃至2</span><span>豹子 · 3张同点</span><span>+3 / 自摸2</span><span>同花顺 · 同花连续3张</span><span>+2 / 对手各弃2</span><span>顺子 · 杂色连续3张</span><span>+1 / 对手各弃1</span><span>同花 · 同花不连续3张</span><span>+1 / 自摸1</span><span>对子 · 2张同点</span><span>偷1张</span></div><p>攻击弃牌留2张底牌。235反击需整组三张。<br>反应不占自己回合额度；破招没有套娃。</p><button class="small-button" id="quick-rules">完整规则与牌表 →</button></section><section class="side-card"><div class="section-head"><h2>这一局的交锋</h2><small>最新在前</small></div><div class="event-list" id="events" tabindex="0" aria-label="公开行动日志">${[...state.log].reverse().map(e=>`<div class="event ${e.type}"><span class="event-tag">${e.turn}</span>${esc(e.text)}${e.cards.length?`<div class="event-cards">${e.cards.map(id=>`<b class="${G.CARDS[id].red?'red-text':''}">${G.CARDS[id].label}</b>`).join('')}</div>`:''}</div>`).join('')}</div></section></aside></div>`;
  $('#events').scrollTop=scroll;
  app.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const id=b.dataset.card;if(q?.id===human&&q.kind==='scout')selected=selected.includes(id)?[]:[id];else if(canSelect){if(selected.includes(id))selected=selected.filter(c=>c!==id);else if(q?.kind==='discard'&&selected.length>=q.count)toast('已选够，请先取消一张再换。');else selected.push(id);}pickKey='';render();});
  const clear=()=>{selected=[];pickKey='';render();};$('#clear-hand').onclick=clear;$('#clear-selection')?.addEventListener('click',clear);
  app.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{pickKey=JSON.stringify(opts[Number(b.dataset.choice)]);render();});
  app.querySelectorAll('[data-suggest]').forEach(b=>b.onclick=()=>{selected=[...combos[Number(b.dataset.suggest)].ids];pickKey='';render();});
  app.querySelectorAll('[data-235]').forEach(b=>b.onclick=()=>{selected=[...G.counter235Combos(me.hand)[Number(b.dataset['235'])]];render();});
  $('#confirm-action')?.addEventListener('click',()=>{if(!ownTurn())return;const a=mainOptions(G.legalActions(G.viewFor(state,human),human)).find(a=>JSON.stringify(a)===pickKey);if(a)send(a);});
  $('#draw-one')?.addEventListener('click',()=>send({type:'draw'}));$('#end-turn')?.addEventListener('click',()=>send({type:'end'}));
  app.querySelectorAll('[data-aid]').forEach(b=>b.onclick=()=>send(aids[Number(b.dataset.aid)]));
  $('#pending-confirm')?.addEventListener('click',()=>send(q.kind==='discard'?{type:'chooseDiscard',ids:[...selected]}:{type:'chooseScout',card:selected[0]||null}));
  $('#react-counter')?.addEventListener('click',()=>send({type:'counter',card:me.hand.find(id=>G.CARDS[id].effect==='counter')}));$('#react-pass')?.addEventListener('click',()=>send({type:'pass'}));$('#respond-235')?.addEventListener('click',()=>send({type:'counter235',ids:[...selected]}));
  $('#room-resume-seat')?.addEventListener('click',()=>client.write('resume'));
  $('#quick-rules')?.addEventListener('click',rules);$('#view-results')?.addEventListener('click',results);$('#again-inline')?.addEventListener('click',newGame);
  playCardCue(app,cue,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  cue=null;
  if(focused)app.querySelector(`[data-card="${focused}"]`)?.focus({preventScroll:true});
 }
 function send(action){
  if(!busy&&!room?.membership?.away)void client.write('action',{action});
 }
 function rules(){show('玩法手册 · v0.4',`<p><a href="rules.html" target="_blank" rel="noopener">可打印完整规则 ↗</a></p>${window.CardChaosRules()}`);}
 function results(){
  if(state?.phase!=='finished')return;
  const winner=state.players.find(p=>p.id===state.winners[0]);
  const rows=[...state.players].sort((a,b)=>b.score-a.score).map(p=>'<li><span>'+esc(p.name)+'</span><strong>'+p.score+'分</strong></li>').join('');
  show('本局结算','<div class="result-title">'+(winner?esc(winner.name)+'获胜':'流局')+'</div><ol class="result-list">'+rows+'</ol>');
 }
 function newGame(){
  if(!room||state?.phase!=='finished')return;
  if(room.host===human)void client.write('rematch');
  else void client.write('ready',{ready:!room.seats.find(p=>p.id===human)?.ready});
 }
 $('#rules-button').onclick=rules;
 $('#new-button').onclick=()=>client.write('leave');
 $('#modal-close').onclick=close;
 modal.addEventListener('cancel',e=>{e.preventDefault();close();});
 $('.brand').onclick=e=>{e.preventDefault();if(!room)welcome();};
 render();client.restore();
