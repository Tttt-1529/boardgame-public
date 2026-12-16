import {RACERS,BY_ID,newGame,act,actors,commands,automatic,publicGame,ability,runnerAppearance,runnerCard,championForm,raceSeatOrder,PRIZES,TRACKS} from './rules.mjs?v=77';
import {decisionDuration,DICE_SPIN,racePlayback,runnerForm} from './race-timing.mjs?v=76';
import {COURSES,coordinate,tileAt,arrowHeading} from './scene-config.mjs?v=45';
import {chineseLabel,MAPS} from './roster.mjs';
import {drawTrackMark,prizeIcon,trackSymbol} from './presentation-icons.mjs?v=76';
import {turnCues} from './turn-cues.mjs?v=76';
import {slipAndStarReceipt,LANDING_NOTE_HOLD_MS,starScoreRevealOffset} from './landing-receipt.mjs';
import {yieldFrame,warmPlan} from './asset-loading.mjs';
import {duelField,duelDieStates,visibleDuel} from './duel-field.mjs?v=74';
import {createSpotlight} from './spotlight.mjs?v=74';
import {makeSequence,sampleSequence,playbackRunners,tripPose} from './motion.mjs?v=76';
import {enterRoomCode,savedRoomFor} from '/room-hub-client.mjs';
import {installWaitingRoomStyles,renderWaitingRoom} from '/room-waiting.mjs';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localKey='board.magical-athlete.local.v1',sessionKey='social-magical-athlete-sessions';
const assetLoadTimeout=180000;
let warmAbort=null,graphicsAttempt=0;
let pendingLanding=null,lastLanding=null;
const colors=['#ff9a83','#ffd273','#aea0fa','#84dcc8','#89bbec','#dfa6d8'];
const reduced=false;
let awardDismissed=false,finishMarkup='';
let draftPicks=[],pausedClock=null,gameLoad=null,assetsReady=false;
let state=null,room=null,token=null,owner=0,localHumans=1,busy=false,selected=[],preview='banana',scene=null,sequence=makeSequence([],0),animationStart=0,dice=null,displayPositions={},previousRunners=[],localDue=0,acceptedOwner=null,lastVersion=-1,polling=0,serverOffset=0,lastPoll=0;
let nativeDue=0,localClock=null,autoNoticeUntil=0,awaitingPaint=false,lastLocked=null,playback=[],lastBeat=null,previousActionOwner=null;
const spotlight=createSpotlight($('spotlight'),{reduced,
 showRole:(...args)=>scene?.showRole?.(...args)??'unavailable',
 clearRole:()=>scene?.clearRole?.(),
 onChange(){
 localDue=Math.max(nativeDue,spotlight.end);
 chooseOwner();
 render();
}});
const stored=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
function remember(){if(!state||room)return;try{localStorage.setItem(localKey,JSON.stringify({state,humans:localHumans}));}catch{$('message').textContent='本机存储已满，当前比赛仍可继续。';}}
function saveSession(code,value){const all=stored(sessionKey)??{};all[code]=value;localStorage.setItem(sessionKey,JSON.stringify(all));}
const roleName=id=>BY_ID[id]?.name??'选手';
const portraits=new Map();
function portraitFor(role){
 if(!portraits.has(role.id)){
  const img=new Image(),url=new URL(role.image,location.href);
  if(graphicsAttempt>1)url.searchParams.set('3dretry',String(graphicsAttempt));
  img.src=url.href;portraits.set(role.id,img);
 }
 return portraits.get(role.id);
}
function logText(text,s){
 const names=[...new Set((s?.players??[]).map(p=>p.name))].filter(Boolean).sort((a,b)=>b.length-a.length),value=String(text??'');let out='',cursor=0;
 while(cursor<value.length){
  let found=null,at=value.length;
  for(const name of names){const i=value.indexOf(name,cursor);if(i>=0&&i<at){found=name;at=i;}}
  if(!found){out+=chineseLabel(value.slice(cursor));break;}
  out+=chineseLabel(value.slice(cursor,at))+found;cursor=at+found.length;
 }
 return out;
}
function myState(){return room?state:state?publicGame(state,owner):null;}
function actorOwner(){if(room)return room.seats.findIndex(x=>x.id===room.myId);return owner;}
function spotlightCues(old,next){
 if(!old)return [];
 if(old.phase==='draft'){
  const picks=next.players.flatMap((p,owner)=>p.hand
   .filter(id=>!old.players[owner]?.hand.includes(id))
   .map(id=>({kind:'recruit',owner,player:p.name,role:BY_ID[id]})));
  const logs=next.log.filter(entry=>entry.id>(old.log.at(-1)?.id??0));
  const order=cue=>logs.findIndex(entry=>entry.text===cue.player+' 招募'+cue.role.name);
  picks.sort((a,b)=>order(a)-order(b));
  draftPicks=[...draftPicks,...picks].slice(-3);
  return picks;
 }
 if(old.race!==next.race)return [];
 return (next.results??[]).slice(old.results?.length??0).flatMap((id,index)=>{
  const runner=next.runners.find(r=>r.id===id);
  if(!runner)return [];
  const rank=(old.results?.length??0)+index+1;
  const form=runnerAppearance(old,old.runners.find(r=>r.id===id)??runner);
  return [{kind:'award',owner:runner.owner,player:next.players[runner.owner].name,role:BY_ID[form.model],tint:BY_ID[form.tint],runner:id,rank,value:PRIZES[next.race][rank-1]}];
 });
}
function captureEvents(old,next){
 const now=performance.now();
 if(next.phase==='race'&&old?.phase!=='race'){
  boardReady=false;staticBoardKey='';
  delete $('board').dataset.renderMode;
  delete $('board').dataset.rigs;
 }
 const sameRace=old?.race===next.race&&next.phase!=='draft'&&next.phase!=='select';
 const began=room?.game.actionAt?Math.min(now,now-(room.serverTime-room.game.actionAt)):now;
 const timing=racePlayback(old,next);
 const landing=slipAndStarReceipt(timing.beats);
 if(!sameRace)lastLanding=null;
 pendingLanding=landing;
 if(landing)setTimeout(()=>{
  if(assetsReady&&pendingLanding===landing)render();
 },Math.max(0,began+landing.revealAt-now)+18);
 previousActionOwner=old?.pending?.owner??old?.runners?.[old.turn]?.owner??null;
 playback=timing.beats;
 lastBeat=null;
 dice=null;
 sequence={steps:playback.filter(b=>b.kind==='motion'),duration:timing.duration};
 animationStart=began;
 previousRunners=sameRace?(old.runners??[]):[];
 displayPositions=Object.fromEntries(previousRunners.map(r=>[r.id,r.pos]));
 for(const r of next.runners??[])if(displayPositions[r.id]===undefined)displayPositions[r.id]=r.pos;
 nativeDue=Math.max(now,began+timing.duration);
 const cues=spotlightCues(old,next);
 if(cues.length)spotlight.enqueue(cues,cues[0].kind!=='recruit'?Math.max(nativeDue,dice?.hideAt??0):now);
 localDue=Math.max(nativeDue,spotlight.end);
 awaitingPaint=Boolean(timing.duration||cues.length);
 setTimeout(()=>{if(performance.now()>=localDue-2){chooseOwner();render();}},localDue-now+15);
}
function receive(data){
 if(room&&data.version<lastVersion)return;
 serverOffset=data.serverTime-Date.now();
 if(room&&data.version===lastVersion){room=data;return;}
 const old=state,previousNumber=room?.game?.actionNumber;
 room=data;lastVersion=data.version;state=data.game?.state??null;
 if(state?.phase==='draft'&&old?.phase!=='draft')resetDraftPresentation();
 if(state&&!old&&!assetsReady)void prepareGame();
 if(!state){spotlight.reset();awaitingPaint=false;localDue=0;pendingLanding=lastLanding=null;paintLanding(performance.now());}
 owner=actorOwner();
 if(!(old?.phase==='select'&&state?.phase==='select'&&old.race===state.race))selected=[];
 if(state){
  if(data.game.timeoutAt&&data.serverTime-data.game.timeoutAt<1400)autoNoticeUntil=performance.now()+1400-(data.serverTime-data.game.timeoutAt);
  const changed=!old||data.game.actionNumber!==previousNumber||data.game.actionNumber==null&&state.serial!==old.serial;
  if(changed)captureEvents(old,state);
 }
 render();
}
async function request(op='',body=null){
 const code=room?.code??new URLSearchParams(location.search).get('room');
 const url='/api/magical-athlete'+(code?'/'+code:'')+(op?'/'+op:'');
 const headers={...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})};
 const res=await fetch(url,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify({...body,version:room?.version,requestId:crypto.randomUUID()})}:{})});
 const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error||'请求暂未完成'),{status:res.status});return data;
}
function networkStatus(failed){
 const node=$('connection-status');
 node.hidden=!failed;
 node.textContent=failed?'连接暂时中断，正在重连。':'';
}
async function mutate(op,body={}){
 if(busy)return;
 busy=true;render();
 try{receive(await request(op,body));networkStatus(false);$('message').textContent='';}
 catch(e){if(e.status&&e.status<500)$('message').textContent=chineseLabel(e.message);else networkStatus(true);await refresh();}
 finally{busy=false;render();}
}
async function refresh(force=false){
 if(!token||polling&&!force)return;
 polling++;
 try{
  const data=await request();
  if(Number.isInteger(data.version)&&typeof data.serverTime==='number'&&data.version>=lastVersion){receive(data);networkStatus(false);}
 }catch(e){
  if(e.status&&e.status<500)$('message').textContent=chineseLabel(e.message);
  else networkStatus(true);
 }finally{polling--;}
}
window.addEventListener('board-room-seat-refresh',()=>refresh(true));
function resetDraftPresentation(){
 draftPicks=[];
 localClock=null;
 pausedClock=null;
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const noWebGL=error=>/WebGL context.*(?:creat|disabled)|WebGL\s*2.*不支持|Error creating WebGL|WebGL not supported/i.test(String(error?.message));
function prepareGame(){
 if(assetsReady)return Promise.resolve(true);
 if(gameLoad)return gameLoad;
 const stage=$('draft-loading'),bar=$('draft-load-progress'),count=$('draft-load-count'),detail=$('draft-load-detail'),retry=$('draft-load-return');
 const starts=performance.now();
 retry.hidden=true;
 stage.dataset.load='running';
 if(!stage.open)stage.showModal();
 render();
 gameLoad=(async()=>{
  try{
   let failure;
   for(let pass=0;pass<2;pass++){
    const attempt=++graphicsAttempt,controller=new AbortController();
    stage.dataset.attempt=String(pass+1);
    warmAbort=controller;
    let completed=0;
    const activeRace=state&&['race','raceResult','finished'].includes(state.phase);
    const activeRoles=activeRace?state.runners.map(runner=>runnerAppearance(state,runner).model):null;
    const plan=warmPlan(RACERS,activeRace?state.race%2:null,activeRoles);
    const total=2*plan.courses.length+plan.roles.length+1;
    bar.value=0;count.textContent='0%';
    detail.textContent=pass?'正在重新加载立体资源（自动重试 1/1）…':'正在读取立体赛道与角色模型…';
    const report=label=>{
     const percent=Math.floor(++completed*100/total);
     bar.value=percent;count.textContent=percent+'%';detail.textContent=label+'就绪';
    };
    try{
     await yieldFrame();
     await Promise.all(RACERS.map(role=>{
      const img=portraitFor(role);
      return img.decode().catch(()=>{if(portraits.get(role.id)===img)portraits.delete(role.id);throw Error(role.name+'的角色卡未加载');});
     }));
     report('角色卡牌');
     const loaded=await ensureScene(attempt);
     if(!loaded)throw Error('立体场景未能启动。');
     await loaded.warm(report,AbortSignal.any([controller.signal,AbortSignal.timeout(assetLoadTimeout)]),plan);
     if(controller.signal.aborted||!board3d)throw Error('图形连接中断');
     const drawn=loaded.draw({cup:{course:(state?.race??0)%2,racers:[],turn:0},walks:new Map()},performance.now()/1000);
     if(!drawn)throw Error('立体棋盘没有成功绘制。');
     await yieldFrame();
     if(controller.signal.aborted||!board3d)throw Error('图形连接中断');
     assetsReady=true;stage.dataset.load='ready';
     if(stage.open)stage.close();
     return true;
    }catch(error){
     failure=error;
     closeScene();
     if(noWebGL(error)||pass===1)break;
     await pause(350);
    }
   }
   console.warn('比赛 3D 资源暂不可用',failure);
   stage.dataset.load='error';
   if(!stage.open)stage.showModal();
   detail.textContent=noWebGL(failure)
    ?'无法启动 3D。请开启浏览器图形加速，或改用支持 WebGL 2 的设备，再重新加载。'
    :failure?.name==='TimeoutError'?'3D 加载超时。你的房间仍然保留，请重新加载。'
    :'3D 资源未能加载。'+String(failure?.message??'').replace(/[。.]$/,'')+'。请重新加载；房间进度不会重置。';
   retry.hidden=false;
   return false;
  }finally{
   warmAbort=null;
   // Only the on-device game pauses its local presentation clock. Online
   // guests retain the latest authoritative view while their own GPU retries.
   if(state&&!room){
    const paused=performance.now()-starts;
    spotlight.delayQueued(paused);
    if(sequence.duration){animationStart+=paused;nativeDue+=paused;}
    localDue=Math.max(nativeDue,spotlight.end);
   }
   gameLoad=null;staticBoardKey='';chooseOwner();render();
  }
 })();
 return gameLoad;
}
function card(id){const r=BY_ID[id];return `<button class="athlete ${selected.includes(id)?'selected':''}" style="--athlete:${r.color}" data-role="${r.id}" aria-pressed="${selected.includes(id)}"><img class="portrait" src="${r.image}" alt="" draggable="false"><b>${r.name}</b><p>${r.text}</p></button>`;}
function localStep(input){if(busy)return;try{const old=state;state=act(state,owner,input);captureEvents(old,state);selected=[];remember();chooseOwner();render();}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}}
function preparingBoard(){return state?.phase==='race'&&!boardReady;}
function animating(now){return !!gameLoad||!!state&&!assetsReady||preparingBoard()||awaitingPaint||spotlight.blocking||now<localDue;}
function controlLocked(time){
 if(busy||animating(time)||$('handoff').open)return true;
 if(room){
  const now=Date.now()+serverOffset;
  return Boolean(room.seats[owner]?.away||room.game&&now<room.game.notBefore||state?.phase==='race'&&now>=room.game.deadline);
 }
 const clock=clockWindow(time);
 return Boolean(clock&&time>=clock.ends);
}
function clockWindow(now){
 if(state?.phase!=='race'||!state.pending||animating(now))return null;
 if(room)return {starts:room.game.notBefore,ends:room.game.deadline,now:Date.now()+serverOffset};
 if($('handoff').open||spotlight.blocking||now<localDue)return null;
 if(localHumans>1&&owner<localHumans&&owner!==acceptedOwner)return null;
 const id=state.pending.id;
 if(localClock?.id!==id)localClock={id,starts:now,ends:now+decisionDuration(state)};
 if(($('help').open||skillDialog.open)&&state.pending.owner===viewerSeat()&&pausedClock?.id!==id)pausedClock={id,at:now};
 return {...localClock,now:pausedClock?.id===id?pausedClock.at:now};
}
function openReference(dialog){
 if(dialog.open)return;
 const other=dialog===skillDialog?$('help'):skillDialog;
 if(other.open)closeReference(other);
 if(room){
  dialog.classList.add('live-reference');
  dialog.show();
 }else{
  const at=performance.now(),current=clockWindow(at);
  if(current&&state.pending.owner===viewerSeat())pausedClock={id:state.pending.id,at};
  dialog.classList.remove('live-reference');
  dialog.showModal();
 }
 dialog.querySelector('.reference-clock').hidden=true;
 clockText(performance.now());
}
function releaseClock(){
 if(pausedClock&&localClock?.id===pausedClock.id&&state?.pending?.id===pausedClock.id){
  const delay=performance.now()-pausedClock.at;
  localClock.starts+=delay;localClock.ends+=delay;
 }
 pausedClock=null;
}
function closeReference(dialog){if(dialog.open){dialog.close();releaseClock();}}
function clockText(now){
 const window=clockWindow(now);
 for(const panel of document.querySelectorAll('dialog.reference[open] .reference-clock')){
  panel.hidden=!room||!window||window.now<window.starts;
  if(!panel.hidden){
   const message='剩余 '+Math.max(0,Math.ceil((window.ends-window.now)/1000))+' 秒 · 计时继续';
   if(panel.textContent!==message)panel.textContent=message;
  }
 }
 const clock=$('scores').querySelector('.score-clock');
 if(!clock)return;
 if(!window||window.now<window.starts){clock.hidden=true;return;}
 const left=Math.max(0,window.ends-window.now),seconds=Math.ceil(left/1000);
 const fraction=Math.min(1,left/Math.max(1,window.ends-window.starts));
 clock.hidden=false;clock.dataset.urgent=String(fraction<=.25);
 clock.style.setProperty('--time-left',fraction*360+'deg');
 if(clock.textContent!==String(seconds)){
  clock.textContent=seconds;
  clock.setAttribute('aria-label',(state.pending.rollStep?'掷骰':'行动')+'剩余 '+seconds+' 秒');
 }
}
function viewerSeat(){return room?actorOwner():localHumans===1?0:acceptedOwner;}
function viewerCanAct(){return owner===viewerSeat()&&(room||owner<localHumans);}
function submit(input){
 if(!state||!viewerCanAct()||!(room?state.activeOwners:actors(state)).includes(owner)||controlLocked(performance.now()))return;
 if(room)void mutate('action',{...input,race:state.race});else localStep(input);
}
function chooseOwner(){
 if(room||!state)return;
 const active=actors(state),next=active.find(i=>i<localHumans)??active[0];
 if(next===undefined)return;
 owner=next;
 if(assetsReady&&!gameLoad&&!spotlight.blocking&&(state.phase!=='race'||!animating(performance.now()))&&localHumans>1&&owner<localHumans&&owner!==acceptedOwner&&!$('handoff').open){$('handoff-title').textContent='请交给 '+state.players[owner].name;$('handoff').showModal();}
}
function replicaStyle(id){
 const identity=BY_ID[id];
 return identity?` data-replica style="--copy-color:${identity.color}"`:'';
}
function portrait(role,tint,cls='role-art'){
 return `<span class="${cls}"${replicaStyle(tint)}><img src="${role.image}" alt="" draggable="false"></span>`;
}
function actionCard(option,players){
 const role=BY_ID[option.role],skill=BY_ID[option.skill]??role;
 const attr=`data-command="${esc(option.id)}"`;
 if(!role)return `<button ${attr}>${esc(chineseLabel(option.label))}</button>`;
 const player=players[option.targetOwner]?.name;
 const label=[player,option.label===option.roleLabel?option.roleLabel:[option.label,option.roleLabel].filter(Boolean).join('，'),option.recommended?'推荐，超时自动选择':null].filter(Boolean).join(' · ');
 return `<button ${attr} class="target-card${option.recommended?' recommended-target':''}" style="--athlete:${role.color}" aria-label="${esc(label)}">
  ${portrait(role,option.tint,'target-art')}${option.recommended?'<small class="target-recommendation" aria-hidden="true">推荐</small>':''}
  <span>${option.tint?`<b class="target-role">${esc(option.roleLabel)}</b>`:''}${player?`<b title="${esc(player)}">${esc(player)}</b>`:''}${esc(skill.text)}</span></button>`;
}
function duelPanel(s){
 const duel=s.pending?.duel;
 if(!duel)return '';
 return `<div class="duel-matchup" aria-label="决斗双方">${[duel.challenger,duel.opponent].map((id,index)=>{
  const runner=s.runners.find(r=>r.id===id),role=BY_ID[runner.role];
  const done=index===0&&duel.firstRoll!==null;
  const rolling=s.pending.rollStep&&(index===0?duel.firstRoll===null:duel.firstRoll!==null);
  return `${index===1?'<span class="duel-vs" aria-hidden="true">×</span>':''}<div class="duel-racer${rolling?' rolling':''}" style="--team:${colors[runner.owner]}"><img src="${role.image}" alt=""><span><b>${esc(role.name)}</b><small>${esc(s.players[runner.owner].name)}</small></span><span class="duel-die" aria-label="${done?duel.firstRoll+' 点':rolling?'待掷骰':'等待'}">${done?duel.firstRoll:'·'}</span></div>`;
 }).join('')}</div>`;
}
let duelMarkup='';
function paintDuel(s,beat,elapsed){
 const match=s&&visibleDuel(s.pending?.duel,playback,beat,elapsed,DICE_SPIN,previousRunners.length?previousRunners:s.runners);
 const arena=$('board').parentElement;
 let node=$('board-duel');
 if(!node){node=document.createElement('div');node.id='board-duel';node.hidden=true;arena.append(node);}
 node.hidden=!match;
 if(!match){if(duelMarkup)node.replaceChildren();duelMarkup='';return null;}
 const resolved=Boolean(match.loser);
 const html=[match.challenger,match.opponent].map((id,index)=>{
  const racer=s.runners.find(r=>r.id===id),role=BY_ID[racer?.role],n=match.values[index];
  const result=resolved?(match.winner===id?' winner':' loser'):'';
  return `<div class="board-duel-side${result}" aria-label="${esc(role?.name??'选手')} · ${n?n+' 点':'待掷骰'}"><img alt="" src="${role?.image??''}"><span><b>${esc(role?.name??'选手')}</b><small>${resolved?(result===' winner'?'决斗胜出':'落败'):''}</small></span><i aria-hidden="true">${n??'·'}</i></div>`;
 }).join('<span class="board-duel-vs" aria-hidden="true">⚔</span>');
 if(html!==duelMarkup){node.innerHTML=html;duelMarkup=html;}
 node.dataset.result=resolved?'true':'false';
 return match;
}
function publicActionNote(s){
 const last=s.lastRaceAction,skill=(s.skillEvents??[]).filter(e=>e.kind==='skill').at(-1);
 const confirmed=last? s.players[last.owner].name+' · '+({roll:'已掷骰',skill:'已发动技能',skip:'未发动技能',move:'已确认行动'}[last.kind]):'';
 const resolved=skill?s.players[skill.owner].name+' · '+skill.label:'';
 const recent=last?.kind==='skip'?[confirmed,resolved].filter(Boolean).join('　'):resolved||confirmed;
 return recent?`<small class="race-action-note" role="status">${esc(recent)}</small>`:'';
}
function skillDetails(s){
 const skills=(s.skillEvents??[]).filter(event=>event.kind==='skill');
 if(!skills.length)return '';
 return `<section class="skill-details" aria-label="技能结算">${skills.map(event=>{
  const role=BY_ID[event.role],runner=s.runners.find(r=>r.id===event.id);
  const description=BY_ID[event.label==='复刻'?runner?.copied:event.ability]?.text??role.text;
  return `<article><img src="${role.image}" alt=""><div><header><b>${esc(role.name+' · '+event.label)}</b><small>${esc(s.players[event.owner].name)}</small></header>
   <p>${esc(description)}</p><ul>${(event.impacts??[]).map(({id,text})=>{
    const r=s.runners.find(x=>x.id===id),affected=BY_ID[r?.role];
    return r?`<li><img src="${affected.image}" alt=""><b>${esc(affected.name)}</b><span>${esc(text)}</span></li>`:'';
   }).join('')}</ul></div></article>`;
 }).join('')}</section>`;
}
function shownElimination(runner){
 if(!runner.out)return false;
 const bite=playback.find(b=>b.event?.kind==='swallow'&&b.event.target===runner.id);
 return !bite||performance.now()>=animationStart+bite.end;
}
function racerBadges(racers,s){
 return racers.map(r=>{
  const card=runnerCard(s,r),role=BY_ID[card.role],rank=s.results.indexOf(r.id)+1;
  const waiting=spotlight.keepsRunner(r.id),medal=rank>0&&spotlight.awardRevealed(r.id);
  const retired=shownElimination(r)||r.place&&!waiting;
  return `<span class="seat-racer ${retired?'retired':''}" title="${esc(card.roleLabel+(r.out?' · 已淘汰':r.place?' · 已退场':''))}">
   ${portrait(role,card.tint,'waiting-avatar seat-portrait')}${medal?`<i class="seat-award">${prizeIcon(rank,PRIZES[s.race][rank-1])}</i>`:''}</span>`;
 }).join('');
}
function renderChampionReference(s,available){
 const panel=$('prior-champions');
 panel.hidden=!available||!s.winners.length;
 if(panel.hidden){panel.replaceChildren();return;}
 const heats=s.history.filter(heat=>heat.results.length>0);
 panel.innerHTML='<h3>往届冠军</h3><div>'+s.winners.map((winner,index)=>{
  const form=BY_ID[championForm(winner)],role=BY_ID[winner.role],skill=BY_ID[winner.power]??role;
  const race=winner.race??heats[index]?.race??index;
  return `<article><img src="${form.image}" alt=""><div><span>第 ${race+1} 场 · ${esc(role.name)}</span><small>${esc(skill.text)}</small></div></article>`;
 }).join('')+'</div>';
}
function pointsWaiting(owner,time){
 return playback.filter(beat=>beat.kind==='skill'&&beat.event?.kind==='star'&&beat.event.owner===owner&&time<animationStart+beat.start+starScoreRevealOffset).length;
}
function paintLanding(time){
 const node=$('landing-receipt');
 if(!node)return;
 if(pendingLanding&&time>=animationStart+pendingLanding.revealAt){
  lastLanding={...pendingLanding,expires:time+LANDING_NOTE_HOLD_MS};
  pendingLanding=null;
 }
 const v=lastLanding&&time<lastLanding.expires?lastLanding:null;
 const label=v?'刚才 · '+roleName(v.id)+'到第 '+v.at+' 格：绊倒（下次跳过掷骰），星格 +1 分。':'';
 if(node.textContent!==label)node.textContent=label;
 node.hidden=!v;
}
function showBeat(beat){
 const node=$('skill-callout'),event=beat?.skillSource??beat?.event;
 node.hidden=!event;
 node.dataset.beat=beat?.event?.kind??'';
 if(!event){
  if(beat?.kind==='motion'){
   const first=beat.events[0];
   $('live-note').textContent=(first.style==='course-arrow'?(first.to>first.from?'赛道加速':'赛道后退'):roleName(first.id))+' · '+first.from+' → '+first.to;
  }else if(beat?.kind==='dice'&&beat.id){
   const runner=state.runners.find(r=>r.id===beat.id);
   $('live-note').textContent=roleName(runner?.role)+(beat.duel?' · 掷决斗骰':' 掷骰');
  }else if(state){
   $('live-note').textContent=logText(state.log.at(-1)?.text??'选择选手',state);
  }
  return;
 }
 const runner=state.runners.find(r=>r.id===event.id),actor=BY_ID[event.source??event.role??runnerForm(runner)];
 const impacts=beat.kind==='result'?(event.impacts??(event.target?[{id:event.target,text:'被吞噬 · 退场'}]:[])):[];
 node.dataset.kind=event.duel?'duel':event.kind;node.dataset.result=beat.kind==='result';
 node.innerHTML=`<div class="skill-callout-title">${actor?`<img src="${actor.image}" alt="">`:''}<strong>${esc(actor?.name??'选手')} · ${esc(chineseLabel(event.label??'吞噬'))}</strong>${event.formula&&beat.kind!=='result'?`<span class="skill-formula">${esc(event.formula)}</span>`:''}</div>${impacts.length?`<ul>${impacts.map(hit=>`<li><b>${esc(roleName(hit.id))}</b><span>${esc(hit.text)}</span></li>`).join('')}</ul>`:''}`;
 if(event.duel){
  const movement=beat.kind==='result'&&event.impacts.find(hit=>hit.id===event.duel.winner&&hit.text.includes('→'))?.text;
  $('live-note').textContent=roleName(event.duel.winner)+' · '+(movement||'决斗胜出');
 }else $('live-note').textContent=state.players[runner?.owner??event.owner]?.name??'';
}
function render(){
 if(assetsReady)paintLanding(performance.now());
 const s=myState();if(s?.phase!=='finished')awardDismissed=false;document.body.dataset.phase=s?.phase??(room?'lobby':'setup');
 document.body.dataset.course=s?s.race%2:0;
 let native=$('native-controls');if(room&&!native){native=document.createElement('div');native.id='native-controls';native.className='sitebar';document.body.append(native);}if(native){native.innerHTML=room?`<button id="room-leave" data-room="leave">退出房间</button>${room.seats[owner]?.away?'<button id="room-resume-seat" data-room="resume">接回操作</button>':''}`:'';}
 $('action').hidden=s?.phase!=='race';
 $('setup').hidden=!assetsReady||!!state||!!room;$('lobby').hidden=!assetsReady||!room||!!state;$('choices').hidden=true;
 $('next-heat').hidden=true;$('next-heat').disabled=true;
 if(s?.phase!=='finished'){$('finish').hidden=true;finishMarkup='';}
 $('races').innerHTML=PRIZES.map((p,i)=>`<div class="race ${s&&s.race===i?'active':''}" ${s&&s.race===i?'aria-current="true"':''}><strong>${trackSymbol(i%2?'wild':'garden',i%2?'狂野赛道':'温和赛道','race-track-symbol '+(i%2?'wild':''))}<span>${i+1} · ${i%2?'狂野赛道':'温和赛道'}</span></strong><div class="race-rewards">${prizeIcon(1,p[0])}${prizeIcon(2,p[1])}</div></div>`).join('');
 if(room&&!state){
  installWaitingRoomStyles();
  const host=room.host===room.myId;
  const settings=host?`<button data-room="add-ai" ${busy||room.seats.length>=6?'disabled':''}>添加电脑</button><button class="waiting-primary" data-room="start" ${busy||room.seats.length<2||room.seats.some(x=>!x.ai&&x.id!==room.host&&!x.ready)?'disabled':''}>开始选秀</button>`:'';
  const seatActions=seat=>host&&seat.id!==room.myId
   ?`<button data-wait-seat-action="kick" data-room="kick" data-target="${esc(seat.id)}" aria-label="移除 ${esc(seat.name)}" ${busy?'disabled':''}>移除</button>`
   :!host&&seat.id===room.myId?`<button data-wait-seat-action="ready" data-room="ready" ${busy?'disabled':''}>${seat.ready?'取消准备':'准备'}</button>`:'';
  $('lobby').innerHTML=renderWaitingRoom('magical-athlete',room,{settings,seatActions});
 }
 if(!assetsReady){$('action').hidden=true;return;}
 if(!s){$('scores').innerHTML='';$('action').innerHTML='<h3>每一步，都可能有惊喜。</h3><p class="muted">组队选秀，四场竞速。</p>';return;}
 $('round').textContent=`第 ${s.race+1} 场`;
 $('track').textContent=MAPS[s.race%2].name;
 $('map-description').innerHTML=s.race%2?`<span class="track-symbols">${[['wild','狂野赛道','#ffc77e'],['star','星格','#ffe296'],['boost','前进','#8fe3d2'],['mud','后退','#faa8b5'],['relay','绊倒','#dfcafb']].map(([kind,label,color])=>trackSymbol(kind,label).replace('<svg','<svg style="--tile:'+color+'"')).join('')}</span>`:'';
 const cues=turnCues(s,{beat:lastBeat,playing:animating(performance.now()),recruitingOwner:spotlight.recruitingOwner,previousOwner:previousActionOwner});
 const scores=$('scores'),focused=scores.contains(document.activeElement)?document.activeElement.dataset.scoutSeat:null;
 const seatOrder=raceSeatOrder(s);
 scores.style.setProperty('--seat-count',seatOrder.length);
 scores.innerHTML=seatOrder.map(i=>{
  const p=s.players[i];
  const image=`<span class="score-initial" aria-hidden="true">${esc(Array.from(p.name.trim())[0]??'·')}</span>`;
  const runners=s.phase==='draft'||s.phase==='select'?[]:s.runners.filter(r=>r.owner===i);
  const canScout=Boolean(runners.length);
  const forms=runners.map(r=>runnerCard(s,r).roleLabel).join(' / ');
  const retired=runners.length&&runners.every(r=>shownElimination(r)||r.place&&!spotlight.keepsRunner(r.id));
  const active=cues.owner===i,skill=cues.skill===i,nextOpening=active&&cues.kind==='next';
  const seatHint=skill?'技能':active?({draft:'选人',next:'下一场先手',race:'行动'}[cues.kind]??''):'';
  const timeRole=active?({draft:'正在选人',next:'下一场先手',race:'当前行动'}[cues.kind]??''):'';
  const roomSeat=room?.seats[i],roomStatus=s.phase==='finished'&&roomSeat&&!roomSeat.away?(roomSeat.id===room.host?'房主':roomSeat.ready||roomSeat.ai?'准备':'未准备'):'';
  const clock=s.phase==='race'&&s.pending?.owner===i?'<i class="score-clock" role="timer" hidden></i>':'';
  const score=p.score-spotlight.pendingPoints(i)-pointsWaiting(i,performance.now());
  const tag=canScout?'button':'div';
  return `<${tag} class="score ${active?'active':''} ${skill?'skill-active':''} ${retired?'seat-retired':''} ${runners.length?'racing-seat':''}" style="--team:${colors[i]}" ${active?'aria-current="true"':''} data-turn-owner="${i}" data-player-id="${esc(roomSeat?.id??i)}" data-skill-active="${skill}" ${nextOpening?'data-next-starter="true"':''} ${canScout?`type="button" data-scout-seat="${i}" aria-haspopup="dialog" aria-label="${esc('查看 '+p.name+' 的选手技能')}，${score} 分${timeRole?'，'+timeRole:''}${skill?'，发动技能':''}"`:''}><span class="score-avatar">${runners.length?racerBadges(runners,s):image}${active?'<i class="score-turn"></i>':''}${clock}</span><span class="score-name" title="${esc(p.name)}">${esc(p.name)}${i===viewerSeat()?' · 你':''}${forms?`<small class="score-form" title="${esc(forms)}">${esc(forms)}</small>`:seatHint?'<small class="score-role">'+seatHint+'</small>':''}${roomStatus?`<small class="athlete-room-ready" data-state="${roomStatus}">${roomStatus}</small>`:''}</span><b data-score-owner="${i}" aria-label="${score} 分">${score}</b></${tag}>`;
 }).join('');
 if(focused!=null)scores.querySelector(`[data-scout-seat="${focused}"]`)?.focus({preventScroll:true});
 $('log').innerHTML=[...s.log].reverse().map(e=>`<li>${esc(logText(e.text,s))}</li>`).join('');
 if(!lastBeat)$('live-note').textContent=logText(s.log.at(-1)?.text??'选择选手',s);
 let options=room?s.commands:commands(state,owner),active=viewerCanAct()&&(s.activeOwners??actors(state)).includes(owner),title='等待其他教练',help='';
 const locked=controlLocked(performance.now());lastLocked=locked;
 if(room?.seats[owner]?.away){options=[];$('action').innerHTML='<h3>你的席位由电脑暂管</h3><button data-room="resume" class="primary">接回席位</button>';return;}
 if(s.phase==='raceResult'){
  $('choices').hidden=false;
  $('choice-tag').textContent='赛程';
  $('choice-title').textContent='第 '+(s.race+1)+' 场结束';
  const finishers=s.results.map(id=>roleName(id)).join(' / ');
  $('choice-help').textContent=animating(performance.now())?'正在播放冲线结算':active?finishers:`等待 ${s.players[s.nextStarter]?.name??'先手玩家'} 开启下一轮`;
  $('draft-recruits').hidden=true;$('prior-champions').hidden=true;
  $('cards').hidden=true;$('confirm').hidden=true;
  $('next-heat').hidden=!active;$('next-heat').disabled=locked||!active;
 }else if(s.phase==='draft'||s.phase==='select'){
  $('choices').hidden=false;
  $('cards').hidden=false;
  const who=s.phase==='draft'?s.players[s.draftOrder[s.draftIndex]]?.name:active?s.players[owner]?.name:null;
  title=s.phase==='draft'?`${who}，挑选一名选手`:active?`${who}，秘密选择出赛选手`:'已确认，等待全员亮相';
  help=s.phase==='draft'?`第 ${s.draftWave+1} 轮蛇形选秀 · 选完后逆向选择`:`每位选手整局只能使用一次。${s.players.length===2?'按行动顺序选择两名。':'本场选择一名。'}`;
  $('choice-tag').textContent=s.phase==='draft'?'选秀':'出赛';$('choice-title').textContent=title;$('choice-help').textContent=help;
  $('draft-recruits').hidden=s.phase!=='draft'||!draftPicks.length;
  $('draft-recruits').innerHTML=draftPicks.map(pick=>`<span><img src="${pick.role.image}" alt=""><span><small>${esc(pick.player)}</small><b>${esc(pick.role.name)}</b></span></span>`).join('');
  const cards=s.phase==='draft'?s.draftPool:active?options.map(x=>x.role??x.id):[];
  renderChampionReference(s,s.phase==='select'&&cards.includes('twin'));
  $('cards').innerHTML=cards.filter(id=>BY_ID[id]).map(card).join('');
  $('cards').querySelectorAll('button').forEach(b=>{
   if(s.phase==='draft'){
    b.disabled=!active||locked;b.setAttribute('aria-disabled',String(b.disabled));b.classList.toggle('draft-available',!b.disabled);
   }else b.disabled=locked;
  });
  $('confirm').hidden=s.phase!=='select'||!active;$('confirm').disabled=locked||selected.length!==(s.players.length===2?2:1);
  $('action').innerHTML=`<h3>${esc(title)}</h3><p class="muted">${esc(help)}</p>`;
 }else if(s.phase==='finished'){
  if(animating(performance.now()))return;
  const winners=s.champions.map(i=>s.players[i].name).join('、');
  const waiting=room?.seats.some(seat=>!seat.ai&&!seat.away&&seat.id!==room.host&&!seat.ready);
  const players=room?.seats.filter(seat=>!seat.away).length??0;
  const next=room?room.host===room.myId
   ?`<button class="primary" data-room="rematch" ${busy||waiting||players<2?'disabled':''}>开始</button>`
   :`<button class="primary" data-room="ready" ${busy?'disabled':''}>${room.seats[owner]?.ready?'取消准备':'准备'}</button>`
   :'<button class="primary" id="restart">开始下一局</button>';
  $('finish').hidden=false;
  const resultMarkup=`<div class="result"${awardDismissed?' data-compact':''}>${awardDismissed?'':'<button type="button" id="dismiss-sports-award" aria-label="收起奖杯">×</button><div class="cup" aria-hidden="true">🏆</div>'}<h2>${esc(winners)}</h2><p>${Math.max(...s.players.map(p=>p.score))} 分 · ${s.champions.length>1?'并列冠军':'冠军'}</p><div class="sports-next-game">${next}</div></div>`;
  if(finishMarkup!==resultMarkup){$('finish').innerHTML=resultMarkup;finishMarkup=resultMarkup;}
  $('action').innerHTML=`<h3>🏆 ${esc(winners)}${s.champions.length>1?'共同':'获得'}冠军</h3><p class="muted">比赛结束</p>`;
 }else{
  title=chineseLabel(s.pending?.title??'技能结算中');
  if(animating(performance.now()))title=dice&&performance.now()<dice.hideAt?'正在掷骰':'正在结算行动';
  else if(!active&&s.pending){
   const action=s.pending.duel?(s.pending.rollStep?'等待掷决斗骰':'决定是否发起决斗'):s.pending.rollStep?'正在掷骰':s.roll?'正在处理骰点':'正在行动';
   title=`${s.players[s.pending.owner]?.name??'对手'} · ${action}`;
  }
 $('action').innerHTML=`<h3>${esc(locked&&animating(performance.now())?'赛道结算中':title)}</h3>${locked?'':duelPanel(s)}<div class="actions">${active&&!locked?options.map(x=>actionCard(x,s.players)).join(''):''}${locked?'':publicActionNote(s)}</div>${locked?'':skillDetails(s)}`;
 }
}
let board3d=false,boardLoad=null,previewBoard=false,staticBoardKey='',boardReady=false;
function closeScene(){
 const active=scene;
 scene=null;board3d=false;boardLoad=null;boardReady=false;assetsReady=false;staticBoardKey='';
 const old=$('board'),next=old.cloneNode();
 delete next.dataset.renderMode;delete next.dataset.rigs;
 old.replaceWith(next);
 try{active?.dispose?.();}catch{}
}
function recoverScene(error,canvas=$('board')){
 if($('board')!==canvas)return;
 console.warn('立体场景中断',error.message);
 if(gameLoad){warmAbort?.abort();return;}
 assetsReady=false;boardReady=false;
 closeScene();
 void prepareGame();
}
function ensureScene(attempt){
 if(scene&&board3d)return Promise.resolve(scene);
 if(boardLoad)return boardLoad;
 const prefix=document.querySelector('meta[name="athlete-preview-3d-root"]')?.content;
 const requested=attempt===1?import('./board-scene.mjs?v=83'):prefix
  // A fresh URL directory also recovers cached failed imports further down
  // the original graph; relative references keep resolving in that attempt.
  ?import(prefix+'/'+attempt+'/magical-athlete/presentation-v49/board-scene.mjs?v=83')
  :import('./board-scene.mjs?v=83&retry='+String(attempt));
 const pending=requested.then(m=>{
  const canvas=$('board');
  const ready=m.createBoardScene(canvas,{reduced});
  scene=ready;board3d=true;
  canvas.addEventListener('webglcontextlost',event=>{
   event.preventDefault();
   recoverScene(Error('图形连接中断'),canvas);
  },{once:true});
  return ready;
 });
 boardLoad=pending;
 // Retain neither a failed promise nor an invalid WebGL canvas for retries.
 pending.then(()=>{if(boardLoad===pending)boardLoad=null;},()=>{if(boardLoad===pending)boardLoad=null;});
 return pending;
}
let lastFrameAt=0,lastResultPaint=null;
function frame(time){
 if(gameLoad||!assetsReady||!scene||!board3d){
  lastFrameAt=time;
  requestAnimationFrame(frame);
  return;
 }
 if(!room&&awaitingPaint&&lastBeat?.kind!=='result'&&sequence.duration&&lastFrameAt<animationStart+sequence.duration){
  const dropped=Math.max(0,time-Math.max(lastFrameAt,animationStart)-(preparingBoard()?0:120));
  animationStart+=dropped;nativeDue+=dropped;localDue+=dropped;
  if(dropped)spotlight.delayQueued(dropped);
 }
 lastFrameAt=time;
 spotlight.update(time);
 clockText(time);
 const elapsed=time-animationStart,beat=playback.find(item=>elapsed>=item.start&&elapsed<item.end);
 const progress=beat?(elapsed-beat.start)/(beat.end-beat.start):0;
 if(beat!==lastBeat){
  lastBeat=beat;
  showBeat(beat);
  if(state&&['race','raceResult','finished'].includes(state.phase))render();
 }
 const cue=beat?.kind==='skill'?{...beat.event,progress,tripTargets:beat.slips?.map(slip=>slip.id)}:null;
 const duel=paintDuel(state,beat,elapsed);
 dice=beat?.kind==='dice'?{value:beat.value,start:animationStart+beat.start,duration:DICE_SPIN,hideAt:animationStart+beat.end,still:reduced,duel:!!beat.duel,runner:beat.id}:null;
 const diceLabel=$('dice-result');
 const settled=dice&&time<dice.hideAt&&(dice.still||time>=dice.start+dice.duration);
 diceLabel.hidden=!settled||!!dice.duel;
 if(settled&&diceLabel.textContent!==String(dice.value)){diceLabel.textContent=dice.value;diceLabel.setAttribute('aria-label','掷出 '+dice.value+' 点');}
 const notice=$('timeout-notice');notice.hidden=time>=autoNoticeUntil;
 const bite=cue?.kind==='swallow'?cue:null;
 const casting=cue?.kind==='skill'?[cue]:[];
 const bites=playback.filter(b=>b.kind==='skill'&&b.event?.kind==='swallow'),nextBite=bites.findIndex(b=>b.end>elapsed);
 const eliminated=new Set(bites.filter(b=>b.end<=elapsed).map(b=>b.event.target));
 if(state&&playback.some(b=>b.kind==='skill'&&b.event?.kind==='star')){
  for(const node of $('scores').querySelectorAll('[data-score-owner]')){
   const i=Number(node.dataset.scoreOwner),score=state.players[i].score-spotlight.pendingPoints(i)-pointsWaiting(i,time);
   if(node.textContent!==String(score)){node.textContent=score;node.setAttribute('aria-label',score+' 分');}
  }
 }
 paintLanding(time);
 const inRace=state&&['race','raceResult','finished'].includes(state.phase);
 const loading=$('board-loading'),loadingBoard=Boolean(inRace&&!boardReady||previewBoard&&!state&&!$('board').dataset.renderMode);
 if(loading&&loading.hidden===loadingBoard)loading.hidden=!loadingBoard;
 const canvas=$('board'),stageKey=[state?.phase,state?.race,canvas.clientWidth,canvas.clientHeight].join(':');
 if(loadingBoard){
   const progress=$('board-load-progress');
   const count=$('board-load-count');
   const total=inRace?state.runners.filter(r=>!r.out&&!r.place).length:1;
   const ready=Math.min(total,Number(canvas.dataset.rigs)||0);
   if(progress.max!==Math.max(1,total))progress.max=Math.max(1,total);
   if(progress.value!==ready)progress.value=ready;
   const label=total?ready+' / '+total:'';
   if(count.textContent!==label)count.textContent=label;
 }
 const changed=stageKey!==staticBoardKey;
 const result=beat?.kind==='result'?beat:null;
 const drawLive=inRace&&(!result||result!==lastResultPaint||time<animationStart+sequence.duration)||previewBoard&&!state;
 if(scene&&!spotlight.visible&&canvas.clientWidth&&canvas.clientHeight&&(drawLive||changed)){
   const s=state;
   const sample=sampleSequence(sequence,time-animationStart,displayPositions);
   const moving=sequence.duration>0&&time<animationStart+sequence.duration;
   const rs=playbackRunners(inRace?s.runners:[],previousRunners,moving,bites.map(b=>b.event),nextBite<0?bites.length:nextBite)
    .filter(r=>!eliminated.has(r.id));
   const previewId=RACERS.findIndex(x=>x.id===preview);
   const stagedCopy=r=>{
    const old=previousRunners.find(previous=>previous.id===r.id);
    const reveal=playback.find(b=>b.kind==='skill'&&b.event.id===r.id&&['复刻','复制领先选手'].includes(b.event.label));
    return reveal&&old&&elapsed<reveal.start+(reveal.end-reveal.start)*.56?old:r;
   };
   const visibleState=inRace?{...s,runners:s.runners.map(r=>{
    const shown=stagedCopy(r),old=previousRunners.find(previous=>previous.id===r.id);
    if(!animating(time))return r;
    return {...shown,place:old?.place??r.place,out:old?.out??r.out,pos:sample.positions[r.id]??r.pos};
   })}:null;
   const racers=rs.map(r=>{
     const old=previousRunners.find(previous=>previous.id===r.id);
     const posture=playback.findLast(b=>b.start<=elapsed&&(b.slips?.some(slip=>slip.id===r.id)||
      b.event?.id===r.id&&['slip','recover'].includes(b.event.kind)));
     const appearance=runnerAppearance(visibleState,visibleState.runners.find(x=>x.id===r.id)??r);
     return {key:r.id,id:RACERS.findIndex(x=>x.id===r.role),modelId:RACERS.findIndex(x=>x.id===appearance.model),
      tint:appearance.tint?RACERS.findIndex(x=>x.id===appearance.tint):null,position:moving?(sample.positions[r.id]??r.pos):r.pos,
      moved:r.started&&r.pos>0,finished:!!r.place,tripped:moving?(posture?posture.event.kind==='slip':old?.tripped??false):r.tripped};
   }).filter(r=>r.id>=0);
   if(!s&&previewBoard&&!racers.length)racers.push({id:previewId,position:4,tripped:false});
   const active=s?.runners?.[s.turn]?.id,turn=racers.findIndex(r=>RACERS[r.id].id===active);
   const cup={course:s?s.race%2:0,racers,turn:Math.max(0,turn),order:(s?.results??[]).map(id=>RACERS.findIndex(x=>x.id===id)),over:!moving&&(s?.phase==='finished'||s?.phase==='raceResult')};
   const walks=new Map([...sample.walks].map(([id,walk])=>[RACERS.findIndex(x=>x.id===id),walk]).filter(([id])=>id>=0));
   const showcase=s?null:previewId;
   if(s&&scene.clearShowcase?.())$('camera').textContent='镜头 · 全图';
   const alive=inRace?rs.filter(r=>!r.out&&!r.place):[];
   const slimeSources=visibleState?.runners.filter(r=>ability(visibleState,r)==='gunk')??[];
   const slimed=alive.filter(r=>slimeSources.some(source=>source.id!==r.id)).map(r=>r.id);
  const routes=(beat?.events??beat?.path??[]).filter(move=>move.sticky||move.kind==='warp'||['stride','rocket','kick','course-arrow'].includes(move.style));
  const picture={cup,walks,roll:dice,effect:sample.effect,previewId:showcase,casting,bite,cue,routes,slimed,duel};
   try{
     const drawn=scene.draw(picture,time/1000);
     if(drawn){
       if(inRace&&!boardReady){
         boardReady=true;
         if(board3d){
           const progress=$('board-load-progress');
           progress.value=progress.max;
           $('board-load-count').textContent=progress.max+' / '+progress.max;
         }
         chooseOwner();
       }
       lastResultPaint=result;staticBoardKey=stageKey;
     }
   }catch(error){
     recoverScene(error,canvas);
   }
 }
 if(awaitingPaint&&time>=localDue&&!spotlight.blocking){
  awaitingPaint=false;
  chooseOwner();
 }
 if(state&&lastLocked!==controlLocked(time))render();
 requestAnimationFrame(frame);
}
const skillDialog=document.createElement('dialog');
skillDialog.className='seat-skill-dialog reference';
skillDialog.setAttribute('aria-labelledby','seat-skill-title');
document.body.append(skillDialog);
function showSeatSkills(i){
 const s=myState(),player=s?.players[i];
 if(!player)return;
 const roles=(s.runners??[]).filter(r=>r.owner===i).map(r=>{
  const appearance=runnerAppearance(s,r);
  return {id:r.role,model:appearance.model,skill:ability(s,r)??r.copied??r.role,tint:appearance.tint};
 });
 if(!roles.length&&player.hand?.at(-1))roles.push({id:player.hand.at(-1),model:player.hand.at(-1),skill:player.hand.at(-1)});
 if(!roles.length)return;
 skillDialog.innerHTML=`<form method="dialog"><button aria-label="关闭技能">×</button></form><p class="reference-clock" hidden></p><h2 id="seat-skill-title">${esc(player.name)}</h2>${roles.map(entry=>{
  const role=BY_ID[entry.id],model=BY_ID[entry.model],skill=BY_ID[entry.skill];
  const title=entry.tint?role.name+'·'+model.name:role.name;
  return `<article>${portrait(model,entry.tint,'skill-portrait')}<div><h3>${esc(title)}</h3><p>${esc(skill.text)}</p></div></article>`;
 }).join('')}`;
 openReference(skillDialog);
}
let inspectedSeat=null;
skillDialog.addEventListener('close',()=>{
 if(!skillDialog.open&&!$('help').open)releaseClock();
 if(inspectedSeat!==null)$('scores').querySelector(`[data-scout-seat="${inspectedSeat}"]`)?.focus({preventScroll:true});
});
async function roomAction(button){
 const op=button.dataset.room;
 if(op==='leave'){
  await mutate(op);
  if(room?.left)location.replace('/magical-athlete?closed=1');
  return;
 }
 const body=op==='ready'?{ready:!room.seats[owner].ready,phase:room.status}:op==='kick'?{target:button.dataset.target}:{};
 await mutate(op,body);
}
document.addEventListener('click',e=>{
 const scout=e.target.closest('[data-scout-seat]:enabled');if(scout){inspectedSeat=Number(scout.dataset.scoutSeat);showSeatSkills(inspectedSeat);return;}
 const role=e.target.closest('[data-role]');if(role&&state){const id=role.dataset.role;if(state.phase==='draft'){if(role.getAttribute('aria-disabled')!=='true')submit({id});return;}if(state.phase==='select'){if(selected.includes(id))selected=selected.filter(x=>x!==id);else {const limit=state.players.length===2?2:1;if(selected.length>=limit)selected.splice(limit-1,1,id);else selected.push(id);}render();}return;}
 const command=e.target.closest('[data-command]:enabled');if(command){submit({id:command.dataset.command,pendingId:state.pending?.id});return;}
 const roomButton=e.target.closest('[data-room]:enabled');if(roomButton){void roomAction(roomButton);return;}
 const profile=e.target.closest('[data-preview]');if(profile){preview=profile.dataset.preview;if(!state&&assetsReady){previewBoard=true;scene?.showcase?.();if(scene?.showcase)$('camera').textContent='镜头 · 棋子';$('board').scrollIntoView({block:'nearest'});}return;}
 if(e.target.closest('#dismiss-sports-award')){awardDismissed=true;render();$('finish').querySelector('button:not(:disabled)')?.focus();return;}

});
$('confirm').onclick=()=>submit({roles:selected});
$('draft-loading').addEventListener('cancel',event=>event.preventDefault());
$('draft-load-return').onclick=()=>{void prepareGame();};
$('handoff').addEventListener('cancel',e=>e.preventDefault());$('handoff-ok').onclick=()=>{acceptedOwner=owner;$('handoff').close();render();};
$('rules').onclick=()=>openReference($('help'));$('close-help').onclick=$('help-ok').onclick=()=>closeReference($('help'));
$('help').addEventListener('close',()=>{if(!$('help').open&&!skillDialog.open)releaseClock();});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 const open=document.querySelector('dialog.live-reference[open]');
 if(open){event.preventDefault();closeReference(open);}
});
$('camera').onclick=()=>{
 if(!assetsReady||!board3d)return;
 if(!state){previewBoard=true;scene.showcase?.();}
 if(board3d){$('camera').textContent='镜头 · '+scene.flip();staticBoardKey='';}
};
$('create-form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{const response=await fetch('/api/magical-athlete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('name').value})}),r=await response.json();if(!response.ok)throw Error(r.error);token=r.token;saveSession(r.code,{token,code:r.code});history.replaceState(null,'','/sports/index.html?room='+r.code);receive(r);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}finally{busy=false;render();}};
$('join-form').onsubmit=async e=>{e.preventDefault();try{if($('name').value.trim())localStorage.setItem('board-player-name',$('name').value.trim());const joined=await enterRoomCode($('room-code').value,{stay:true});if(joined){token=joined.token;await refresh();}}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}};
$('name').value=localStorage.getItem('board-player-name')||'';
$('roster').innerHTML=RACERS.map(r=>`<button class="profile" data-preview="${r.id}"><img class="profile-portrait" src="${r.image}" alt="" loading="lazy"><b>${r.name}</b><small>${r.text}</small></button>`).join('');
setInterval(()=>{
 const now=performance.now();
 if(room){if(now-lastPoll>=300){lastPoll=now;void refresh();}return;}
 if(!state||busy||animating(now)||$('handoff').open)return;
 const next=actors(state)[0];
 if(next===undefined)return;
 if(next<localHumans){
  if($('help').open||skillDialog.open)return;
  const window=clockWindow(now);
  if(!window||now<window.ends)return;
  autoNoticeUntil=now+1400;
 }else if(now<localDue+350&&!reduced)return;
 owner=next;localStep(automatic(state,next,{timedOut:next<localHumans}));
},100);
const params=new URLSearchParams(location.search);
let wanted=params.get('room');
installWaitingRoomStyles();
render();
if(wanted?.startsWith('DS'))location.replace('/sports/original.html'+location.search);
else {
 let loading=wanted?null:prepareGame();
 if(wanted){
  const gate=$('draft-loading');
  gate.dataset.load='running';
  if(!gate.open)gate.showModal();
 }
 if(!wanted&&!params.has('new')&&!params.has('closed')){
  const saved=await savedRoomFor('magical-athlete');
  if(saved){wanted=saved.code;history.replaceState(null,'',saved.path);}
 }
 if(wanted){
  token=stored(sessionKey)?.[wanted]?.token;
  if(!token){
   $('room-code').value=wanted;
   $('join-form').closest('details').open=true;
  }
  try{
   if(!token)token=(await enterRoomCode(wanted,{stay:true}))?.token;
   if(token)await refresh();
  }catch(e){
   if(e.status===404){
    const current=new URL(location.href);
    current.searchParams.delete('room');
    current.searchParams.set('closed','1');
    history.replaceState(null,'',current);
   }
   $('message').textContent=chineseLabel(e.message);
  }
 }
 loading??=prepareGame();
 await loading;
}
render();requestAnimationFrame(frame);
