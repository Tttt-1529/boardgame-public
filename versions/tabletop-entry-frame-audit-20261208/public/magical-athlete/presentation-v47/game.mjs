import {RACERS,BY_ID,newGame,act,actors,commands,automatic,publicGame,PRIZES,TRACKS} from './rules.mjs?v=46';
import {ACTION_LIMIT,DICE_SPIN,DICE_HOLD,raceBeat,runnerForm,nativeMotionTime,skillBeat} from './race-timing.mjs';
import {COURSES,coordinate,tileAt,arrowHeading} from './scene-config.mjs?v=45';
import {chineseLabel,MAPS} from './roster.mjs';
import {drawTrackMark,prizeIcon,trackSymbol} from './presentation-icons.mjs?v=45';
import {createSpotlight} from './spotlight.mjs?v=46';
import {makeSequence,sampleSequence} from './motion.mjs?v=46';
import {enterRoomCode} from '/room-hub-client.mjs';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localKey='board.magical-athlete.local.v1',sessionKey='social-magical-athlete-sessions';
const colors=['#ff9a83','#ffd273','#aea0fa','#84dcc8','#89bbec','#dfa6d8'];
const reduced=false;
let state=null,room=null,token=null,owner=0,localHumans=1,busy=false,selected=[],preview='banana',scene=null,sequence=makeSequence([],0),animationStart=0,dice=null,displayPositions={},previousRunners=[],localDue=0,acceptedOwner=null,restore=null,lastVersion=-1,polling=false,serverOffset=0,lastPoll=0;
let nativeDue=0,localClock=null,autoNoticeUntil=0,awaitingPaint=false,lastLocked=null,skillStart=0,skillEnd=0;
const spotlight=createSpotlight($('spotlight'),{reduced,onChange(){
 localDue=Math.max(nativeDue,spotlight.end);
 chooseOwner();
 render();
}});
const stored=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
function remember(){if(!state||room)return;try{localStorage.setItem(localKey,JSON.stringify({state,humans:localHumans}));}catch{$('message').textContent='本机存储已满，当前比赛仍可继续。';}}
function saveSession(code,value){const all=stored(sessionKey)??{};all[code]=value;localStorage.setItem(sessionKey,JSON.stringify(all));}
const roleName=id=>BY_ID[id]?.name??'选手';
const portraits=new Map(RACERS.map(r=>{const img=new Image();img.src=r.image;return[r.id,img];}));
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
  return picks.sort((a,b)=>order(a)-order(b));
 }
 if(old.race!==next.race)return [];
 return (next.results??[]).slice(old.results?.length??0).flatMap((id,index)=>{
  const runner=next.runners.find(r=>r.id===id);
  if(!runner)return [];
  const rank=(old.results?.length??0)+index+1;
  return [{kind:'award',owner:runner.owner,player:next.players[runner.owner].name,role:BY_ID[runnerForm(runner)],runner:id,rank,value:PRIZES[next.race][rank-1]}];
 });
}
function captureEvents(old,next){
 const now=performance.now();
 const sameRace=old?.race===next.race&&next.phase!=='draft'&&next.phase!=='select';
 const budget=room?nativeMotionTime(next):Math.min(2600,480+next.events.length*200);
 const {rolled,transforms,swallows}=raceBeat(old,next);
 const began=now;
 const delay=rolled?DICE_SPIN+DICE_HOLD:0;
 dice=rolled?{value:next.roll,start:began,duration:DICE_SPIN,hideAt:began+delay,still:reduced}:null;
 skillStart=began+delay;
 skillEnd=skillStart+(old?skillBeat(next):0);
 $('skill-callout').innerHTML=skillEnd>skillStart?skillCallout(next):'';
 sequence=makeSequence(sameRace&&!reduced?(next.events??[]):[],Math.max(0,budget-40));
 animationStart=skillEnd;
 previousRunners=sameRace?(old.runners??[]):[];
 displayPositions=Object.fromEntries(previousRunners.map(r=>[r.id,r.pos]));
 for(const r of next.runners??[])if(displayPositions[r.id]===undefined)displayPositions[r.id]=r.pos;
 nativeDue=Math.max(now,animationStart+sequence.duration+25);
 const cues=[
  ...transforms.map(r=>({kind:'transform',owner:r.owner,player:next.players[r.owner].name,
   role:BY_ID[runnerForm(r)],skill:BY_ID[r.copied],original:BY_ID[r.role]})),
  ...swallows.map(effect=>{
   const source=next.runners.find(r=>r.id===effect.id),target=next.runners.find(r=>r.id===effect.target);
   return {kind:'swallow',player:next.players[source.owner].name,role:BY_ID[runnerForm(source)],victim:BY_ID[runnerForm(target)]};
  }),
  ...spotlightCues(old,next),
 ];
 if(cues.length)spotlight.enqueue(cues,cues[0].kind!=='recruit'?Math.max(nativeDue,dice?.hideAt??0):now);
 localDue=Math.max(nativeDue,spotlight.end);
 awaitingPaint=Boolean(delay||sequence.duration||cues.length||skillEnd>skillStart);
 setTimeout(()=>{if(performance.now()>=localDue-2){chooseOwner();render();}},localDue-now+15);
}
function receive(data){
 if(room&&data.version<lastVersion)return;
 serverOffset=data.serverTime-Date.now();
 if(room&&data.version===lastVersion){room=data;return;}
 const old=state,previousNumber=room?.game?.actionNumber;
 room=data;lastVersion=data.version;state=data.game?.state??null;
 if(!state){spotlight.reset();awaitingPaint=false;localDue=0;}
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
 const data=await res.json();if(!res.ok)throw Error(data.error||'请求暂未完成');return data;
}
async function mutate(op,body={}){if(busy)return;busy=true;render();try{receive(await request(op,body));$('message').textContent='';}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);await refresh();}finally{busy=false;render();}}
async function refresh(){if(!token||polling)return;polling=true;try{receive(await request());}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}finally{polling=false;}}
function card(id){const r=BY_ID[id];return `<button class="athlete ${selected.includes(id)?'selected':''}" style="--athlete:${r.color}" data-role="${r.id}" aria-pressed="${selected.includes(id)}"><img class="portrait" src="${r.image}" alt="" draggable="false"><b>${r.name}</b><p>${r.text}</p></button>`;}
function localStep(input){if(busy)return;try{const old=state;state=act(state,owner,input);captureEvents(old,state);selected=[];remember();chooseOwner();render();}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}}
function animating(now){return awaitingPaint||spotlight.blocking||now<localDue;}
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
 if(localClock?.id!==id)localClock={id,starts:now,ends:now+ACTION_LIMIT};
 return {...localClock,now};
}
function clockText(now){
 const timer=$('action-clock'),window=clockWindow(now);
 if(!window||window.now<window.starts){timer.hidden=true;return;}
 const left=Math.max(0,window.ends-window.now),seconds=Math.ceil(left/1000);
 timer.hidden=false;timer.dataset.urgent=String(seconds<=2);
 timer.style.setProperty('--time-left',left/ACTION_LIMIT);
 const timeLabel=timer.querySelector('b'),actionLabel=timer.querySelector('span');
 const action=(state.pending.rollStep??state.pending.options.some(o=>o.tasks?.some(t=>t.type==='roll')))?'掷骰':'行动';
 if(timeLabel.textContent!==seconds+'秒')timeLabel.textContent=seconds+'秒';
 if(actionLabel.textContent!==action)actionLabel.textContent=action;
}
function submit(input){
 if(!state||!(room?state.activeOwners:actors(state)).includes(owner)||controlLocked(performance.now()))return;
 if(room)void mutate('action',{...input,race:state.race});else localStep(input);
}
function chooseOwner(){
 if(room||!state)return;
 const active=actors(state),next=active.find(i=>i<localHumans)??active[0];
 if(next===undefined)return;
 owner=next;
 if(!spotlight.blocking&&(state.phase!=='race'||!animating(performance.now()))&&localHumans>1&&owner<localHumans&&owner!==acceptedOwner&&!$('handoff').open){$('handoff-title').textContent='请交给 '+state.players[owner].name;$('handoff').showModal();}
}
function actionCard(option,locked){
 const role=BY_ID[option.role],skill=BY_ID[option.skill]??role;
 const attr=`data-command="${esc(option.id)}" ${locked?'disabled':''}`;
 if(!role)return `<button ${attr}>${esc(chineseLabel(option.label))}</button>`;
 return `<button ${attr} class="target-card" style="--athlete:${role.color}" aria-label="${esc(role.name+' · '+option.label)}">
  <img src="${role.image}" alt="" draggable="false"><span>${esc(skill.text)}</span></button>`;
}
function publicActionNote(s){
 const last=s.lastRaceAction,skill=(s.skillEvents??[]).filter(e=>e.kind==='skill').at(-1);
 const confirmed=last? s.players[last.owner].name+' · '+({roll:'已掷骰',skill:'已发动技能',skip:'未发动技能',move:'已确认行动'}[last.kind]):'';
 const resolved=skill?s.players[skill.owner].name+' · '+skill.label:'';
 const recent=last?.kind==='skip'?[confirmed,resolved].filter(Boolean).join('　'):resolved||confirmed;
 return recent?`<small class="race-action-note" role="status">${esc(recent)}</small>`:'';
}
function skillCallout(s){
 const skills=(s.skillEvents??[]).filter(event=>event.kind==='skill'&&event.label!=='吞噬'&&event.label!=='复刻');
 return skills.slice(0,3).map(event=>{
  const role=BY_ID[event.role];
  const affected=[...new Set((event.impacts??[]).map(item=>item.id))];
  return `<div class="skill-callout-item"><img src="${role.image}" alt=""><span><b>${esc(role.name)}</b><strong>${esc(event.label)}</strong></span>
   ${affected.slice(0,3).map(id=>{const r=s.runners.find(x=>x.id===id),card=BY_ID[runnerForm(r)];return card?`<img class="affected" src="${card.image}" alt="${esc(card.name)}">`:'';}).join('')}</div>`;
 }).join('');
}
function skillDetails(s){
 const skills=(s.skillEvents??[]).filter(event=>event.kind==='skill');
 if(!skills.length)return '';
 return `<section class="skill-details" aria-label="技能结算">${skills.map(event=>{
  const role=BY_ID[event.role],description=BY_ID[s.runners.find(r=>r.id===event.id)?.copied]?.text??role.text;
  return `<article><img src="${role.image}" alt=""><div><header><b>${esc(role.name+' · '+event.label)}</b><small>${esc(s.players[event.owner].name)}</small></header>
   <p>${esc(description)}</p><ul>${(event.impacts??[]).map(({id,text})=>{
    const r=s.runners.find(x=>x.id===id),affected=BY_ID[runnerForm(r)];
    return r?`<li><img src="${affected.image}" alt=""><b>${esc(affected.name)}</b><span>${esc(text)}</span></li>`:'';
   }).join('')}</ul></div></article>`;
 }).join('')}</section>`;
}
function observerControls(s){
 const acting=s.players[s.pending?.owner??s.nextStarter];
 if(!acting)return '';
 const label=s.phase==='raceResult'?'准备下一场':s.pending?.rollStep?'掷骰':s.roll&&s.pending?.title.startsWith('骰点')?'确认骰点':'选择行动';
 return `<div class="spectator-controls"><button type="button" disabled>${label}</button>
  <span>${esc(acting.name)}的操作</span>${publicActionNote(s)}</div>`;
}
function racerBadges(racers,s){
 return racers.map(r=>{
  const role=BY_ID[runnerForm(r)],rank=s.results.indexOf(r.id)+1;
  const waiting=spotlight.keepsRunner(r.id),medal=rank>0&&spotlight.awardRevealed(r.id);
  const retired=r.out||r.place&&!waiting;
  return `<span class="seat-racer ${retired?'retired':''}" title="${esc(role.name+(r.out?' · 已淘汰':r.place?' · 已退场':''))}">
   <img src="${role.image}" alt="${esc(role.name)}">${medal?`<i class="seat-award">${prizeIcon(rank,PRIZES[s.race][rank-1])}</i>`:''}</span>`;
 }).join('');
}
function render(){
 const s=myState();document.body.dataset.phase=s?.phase??(room?'lobby':'setup');
 let native=$('native-controls');if(room&&!native){native=document.createElement('div');native.id='native-controls';native.className='sitebar';document.body.append(native);}if(native){native.innerHTML=room?`<button id="room-leave" data-room="leave">退出房间</button>${room.seats[owner]?.away?'<button id="room-resume-seat" data-room="resume">接回操作</button>':''}${room.status==='finished'&&room.host===room.myId?'<button id="room-rematch" data-room="rematch">准备下一局</button>':''}`:'';}
 $('action').hidden=!s||['draft','select','finished'].includes(s.phase);
 $('setup').hidden=!!state||!!room;$('lobby').hidden=!room||!!state;$('choices').hidden=true;$('finish').hidden=true;
 $('races').innerHTML=PRIZES.map((p,i)=>`<div class="race ${s&&s.race===i?'active':''}" ${s&&s.race===i?'aria-current="true"':''}><strong>${trackSymbol(i%2?'wild':'garden',i%2?'狂野赛道':'温和赛道','race-track-symbol '+(i%2?'wild':''))}<span>${i+1} · ${i%2?'狂野赛道':'温和赛道'}</span></strong><div class="race-rewards">${prizeIcon(1,p[0])}${prizeIcon(2,p[1])}</div></div>`).join('');
 if(room&&!state){
  const me=room.seats.find(x=>x.id===room.myId),host=room.host===room.myId;
  $('lobby').innerHTML=`<h2>等待教练入座</h2><p class="muted">2至6队。可添加电脑一起比赛。将顶部数字房号发给朋友即可加入。</p>${room.seats.map(x=>`<div class="member"><span>${x.ai?'🤖':'👤'} ${esc(x.name)}</span><small>${x.id===room.host?'房主':x.ready?'已准备':'未准备'}</small>${host&&x.id!==room.myId?`<button data-room="kick" data-target="${x.id}">移除</button>`:''}</div>`).join('')}<div class="lobby-actions">${host?`<button data-room="add-ai" ${busy||room.seats.length>=6?'disabled':''}>添加电脑</button><button class="primary" data-room="start" ${busy||room.seats.length<2||room.seats.some(x=>!x.ai&&x.id!==room.host&&!x.ready)?'disabled':''}>开始选秀</button>`:`<button data-room="ready" ${busy?'disabled':''}>${me?.ready?'取消准备':'准备'}</button>`}<button data-room="leave">离开房间</button></div>`;
 }
 if(!s){$('scores').innerHTML='';$('action').innerHTML='<h3>每一步，都可能有惊喜。</h3><p class="muted">先组队选秀，再挑选每场上阵的选手。</p>';return;}
 $('round').textContent=`第 ${s.race+1} 场`;
 $('track').textContent=MAPS[s.race%2].name;
 $('map-description').innerHTML=s.race%2?`<span class="track-symbols">${[['wild','狂野赛道','#ffc77e'],['star','星格','#ffe296'],['boost','前进','#8fe3d2'],['mud','后退','#faa8b5'],['relay','绊倒','#dfcafb']].map(([kind,label,color])=>trackSymbol(kind,label).replace('<svg','<svg style="--tile:'+color+'"')).join('')}</span>`:'';
 const current=s.activeOwners??actors(s);
 $('scores').innerHTML=s.players.map((p,i)=>{
  const racing=s.phase==='race'?s.runners[s.turn]:null;
  const role=BY_ID[(racing?.owner===i?runnerForm(racing):null)??runnerForm((s.runners??[]).find(r=>r.owner===i&&!r.out&&!r.place))??p.hand.at(-1)];
  const image=role?`<img src="${role.image}" alt="" title="${esc(role.name)}">`:`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 3h2v2h12l-3 4 3 4H7v8H5z"/></svg>`;
  const runners=(s.runners??[]).filter(r=>r.owner===i);
  const retired=runners.length&&runners.every(r=>r.out||r.place&&!spotlight.keepsRunner(r.id));
  const active=current.includes(i);
  return `<div class="score ${active?'active':''} ${retired?'seat-retired':''} ${runners.length?'racing-seat':''}" style="--team:${colors[i]}" ${active?'aria-current="true"':''}><div class="score-avatar">${runners.length?racerBadges(runners,s):image}${active?'<i class="score-turn"></i>':''}</div><span class="score-name" title="${esc(p.name)}">${esc(p.name)}${i===owner?' · 你':''}</span><b aria-label="${p.score-spotlight.pendingPoints(i)} 分">${p.score-spotlight.pendingPoints(i)}</b></div>`;
 }).join('');
 $('log').innerHTML=[...s.log].reverse().map(e=>`<li>${esc(logText(e.text,s))}</li>`).join('');
 $('live-note').textContent=logText(s.log.at(-1)?.text??'选择选手',s);
 let options=room?s.commands:commands(state,owner),active=(s.activeOwners??actors(state)).includes(owner),title='等待其他教练',help='';
 const locked=controlLocked(performance.now());lastLocked=locked;
 if(room?.seats[owner]?.away){options=[];$('action').innerHTML='<h3>你的席位由电脑暂管</h3><button data-room="resume" class="primary">接回席位</button>';return;}
 if(s.phase==='draft'||s.phase==='select'){
  $('choices').hidden=false;
  const who=s.phase==='draft'?s.players[s.draftOrder[s.draftIndex]]?.name:active?s.players[owner]?.name:null;
  title=s.phase==='draft'?`${who}，挑选一名选手`:active?`${who}，秘密选择出赛选手`:'已确认，等待全员亮相';
  help=s.phase==='draft'?`第 ${s.draftWave+1} 轮蛇形选秀 · 选完后逆向选择`:`每位选手整局只能使用一次。${s.players.length===2?'按行动顺序选择两名。':'本场选择一名。'}`;
  $('choice-tag').textContent=s.phase==='draft'?'选秀':'出赛';$('choice-title').textContent=title;$('choice-help').textContent=help;
  $('cards').innerHTML=(active?options:[]).map(x=>card(x.role??x.id)).join('');
  $('cards').querySelectorAll('button').forEach(b=>b.disabled=locked);
  $('confirm').hidden=s.phase!=='select'||!active;$('confirm').disabled=locked||selected.length!==(s.players.length===2?2:1);
  $('action').innerHTML=`<h3>${esc(title)}</h3><p class="muted">${esc(help)}</p>`;
 }else if(s.phase==='finished'){
  if(spotlight.blocking)return;
  const winners=s.champions.map(i=>s.players[i].name).join('、');
  $('finish').hidden=false;$('finish').innerHTML=`<div class="result"><div class="cup">🏆</div><h2>${esc(winners)}</h2><p>以 ${Math.max(...s.players.map(p=>p.score))} 分${s.champions.length>1?'共同':''}获胜</p></div>${room?room.host===room.myId?'<button class="primary" data-room="rematch">准备下一局</button>':'<p class="muted">等待房主准备下一局</p>':'<button class="primary" id="restart">再来一局</button>'}${skillDetails(s)}`;
  $('action').innerHTML=`<h3>🏆 ${esc(winners)}${s.champions.length>1?'共同':'获得'}冠军</h3><p class="muted">四场比赛已完成。</p>`;
 }else{
  title=s.phase==='raceResult'?`本场结束 · ${s.results.map(id=>roleName(id)).join(' / ')||'无剩余名次'}`:chineseLabel(s.pending?.title??'技能结算中');
  if(animating(performance.now()))title=dice&&performance.now()<dice.hideAt?'正在掷骰':'正在结算行动';
  else if(!active&&s.pending)title=`等待 ${s.players[s.pending.owner]?.name} · ${chineseLabel(s.pending.title)}`;
  $('action').innerHTML=`<h3>${esc(title)}</h3><div class="actions">${active?options.map(x=>actionCard(x,locked)).join('')+publicActionNote(s):observerControls(s)}</div>${skillDetails(s)}`;
 }
}
function fallback(canvas){
 const c=canvas.getContext('2d');
 const shades={start:'#78cfb9',finish:'#ffce6f',relay:'#c5a9eb',star:'#efce7b',boost:'#77d6c4',mud:'#ee9eaf',plain:'#ffe6b7'};
 let bg;
 function renderMap(w,h,courseIndex,pixelRatio){
   const m=document.createElement('canvas');m.width=Math.round(w*pixelRatio);m.height=Math.round(h*pixelRatio);
   const ctx=m.getContext('2d');ctx.scale(pixelRatio,pixelRatio);
   const course=COURSES[courseIndex],storm=courseIndex===1,scale=Math.min(w/32,h/17);
   const pos=({x,z})=>({x:w/2+x*scale,y:h*.53+z*scale});
   ctx.fillStyle=storm?'#8f82aa':'#a1d8d4';ctx.fillRect(0,0,w,h);
   ctx.fillStyle=storm?'#c47769':'#73b7ac';ctx.beginPath();ctx.ellipse(w*.48,h*.53,w*.29,h*.16,0,0,2*Math.PI);ctx.fill();
   ctx.strokeStyle=storm?'#c09da3':'#c7a881';ctx.lineWidth=Math.min(13,w*.019);ctx.beginPath();
   for(let i=0;i<=course.finish;i++){
     const p=pos(coordinate(i));if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
   }
   ctx.stroke();
   const width=1.67*scale,height=1.52*scale;
   for(let i=0;i<=course.finish;i++){
     const p=pos(coordinate(i)),kind=tileAt(course,i);
     const before=pos(coordinate(Math.max(0,i-1))),after=pos(coordinate(Math.min(course.finish,i+1)));
     ctx.save();ctx.translate(p.x,p.y);
     ctx.rotate(Math.atan2(after.y-before.y,after.x-before.x));
     ctx.fillStyle='#846774';ctx.fillRect(-width/2,-height/2+2,width,height);
     ctx.fillStyle=shades[kind];ctx.fillRect(-width/2,-height/2,width,height);
     ctx.restore();
     drawTrackMark(ctx,kind,p.x,p.y,Math.min(width*.92,height*.69),i,course.arrows[i],arrowHeading(i,course.arrows[i],point=>{const p=pos(point);return {x:p.x,z:p.y};}));
   }
   return {m,courseIndex,w,h,pixelRatio,pos};
 }
 return {draw({cup,walks,roll}){
   canvas.dataset.renderMode='2d';
   const w=canvas.clientWidth,h=canvas.clientHeight,pixelRatio=Math.min(1.5,devicePixelRatio||1);
   if(!w||!h)return;
   if(!bg||bg.w!==w||bg.h!==h||bg.courseIndex!==cup.course||bg.pixelRatio!==pixelRatio){
     bg=renderMap(w,h,cup.course,pixelRatio);canvas.width=bg.m.width;canvas.height=bg.m.height;
   }
   c.setTransform(1,0,0,1,0,0);c.drawImage(bg.m,0,0);c.setTransform(pixelRatio,0,0,pixelRatio,0,0);
   const stacks=new Map();
   for(const racer of cup.racers){
     const walk=walks.get(racer.id),p=bg.pos(walk??coordinate(racer.position));
     const n=walk?0:stacks.get(racer.position)??0;
     if(!walk)stacks.set(racer.position,n+1);
     c.save();c.translate(p.x+(n%2)*12,p.y-13-Math.floor(n/2)*13-(walk?.height??0)*10);
     c.scale(walk?.scale??1,walk?.scale??1);
     if(racer.tripped&&!walk)c.rotate(-.67*(racer.tripProgress??1));
     c.font='20px system-ui';c.textAlign='center';const form=RACERS[racer.modelId??racer.id];const portrait=portraits.get(form.id);if(portrait.complete&&portrait.naturalWidth)c.drawImage(portrait,-15,-25,30,31);else c.fillText(form.name[0],0,0);c.restore();
   }
   if(roll){
     c.fillStyle='#fff0c7';c.fillRect(w*.5-17,h*.5-17,34,34);
     c.fillStyle='#343449';c.font='900 23px system-ui';c.textAlign='center';
     c.fillText(String(roll.value),w*.5,h*.5+8);
   }
 },flip(){return '平面';}};
}
async function initScene(){
 try{
   const m=await import('./board-scene.mjs?v=47');
   scene=m.createBoardScene($('board'),{reduced});
 }catch(e){
   console.warn('立体场景暂不可用，使用平面棋盘',e.message);
   const old=$('board'),next=old.cloneNode();old.replaceWith(next);scene=fallback(next);
 }
 requestAnimationFrame(frame);
}
function frame(time){
 spotlight.update(time);
 clockText(time);
 const diceLabel=$('dice-result');
 const settled=dice&&time<dice.hideAt&&(dice.still||time>=dice.start+dice.duration);
 diceLabel.hidden=!settled;
 if(settled&&diceLabel.textContent!==String(dice.value))diceLabel.textContent=dice.value;
 const notice=$('timeout-notice');notice.hidden=time>=autoNoticeUntil;
 $('skill-callout').hidden=!state||time<skillStart||time>=skillEnd;
 if(scene&&!spotlight.visible){
   const s=state;
   const sample=sampleSequence(sequence,time-animationStart,displayPositions);
   const moving=sequence.duration>0&&time<animationStart+sequence.duration;
   const inRace=s&&['race','raceResult','finished'].includes(s.phase);
   const rs=(inRace?s.runners:[]).filter(r=>(!r.out&&(!r.place||spotlight.keepsRunner(r.id)))||moving&&previousRunners.some(old=>old.id===r.id&&!old.out&&!old.place));
   const previewId=RACERS.findIndex(x=>x.id===preview);
   const racers=rs.map(r=>{
     const old=previousRunners.find(previous=>previous.id===r.id);
     return {id:RACERS.findIndex(x=>x.id===r.role),modelId:RACERS.findIndex(x=>x.id===runnerForm(r)),position:moving?(sample.positions[r.id]??r.pos):r.pos,tripped:moving?(old?.tripped??false):r.tripped,
      tripProgress:!reduced&&old&&!old.tripped&&r.tripped?Math.max(0,Math.min(1,(time-animationStart-sequence.duration)/180)):1};
   }).filter(r=>r.id>=0);
   if(!s&&!racers.length)racers.push({id:previewId,position:4,tripped:false});
   const active=s?.runners?.[s.turn]?.id,turn=racers.findIndex(r=>RACERS[r.id].id===active);
   const cup={course:s?s.race%2:0,racers,turn:Math.max(0,turn),order:(s?.results??[]).map(id=>RACERS.findIndex(x=>x.id===id)),over:!moving&&(s?.phase==='finished'||s?.phase==='raceResult')};
   const walks=new Map([...sample.walks].map(([id,walk])=>[RACERS.findIndex(x=>x.id===id),walk]).filter(([id])=>id>=0));
   const showcase=s?null:previewId;
   if(s&&scene.clearShowcase?.())$('camera').textContent='镜头 · 全图';
   scene.draw({cup,walks,roll:dice&&time<dice.hideAt?dice:null,effect:sample.effect,previewId:showcase},time/1000);
 }
 if(awaitingPaint&&time>=localDue&&!spotlight.blocking){
  awaitingPaint=false;
  chooseOwner();
 }
 if(state&&lastLocked!==controlLocked(time))render();
 requestAnimationFrame(frame);
}
document.addEventListener('click',e=>{
 const role=e.target.closest('[data-role]');if(role&&state){const id=role.dataset.role;if(state.phase==='draft'){submit({id});return;}if(state.phase==='select'){if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<(state.players.length===2?2:1))selected.push(id);render();}return;}
 const command=e.target.closest('[data-command]:enabled');if(command){submit({id:command.dataset.command,pendingId:state.pending?.id});return;}
 const roomButton=e.target.closest('[data-room]');if(roomButton){const op=roomButton.dataset.room;if(op==='leave'){void mutate(op).then(()=>{if(room?.left)location.href='/sports/index.html';});return;}void mutate(op,{...(op==='ready'?{ready:!room.seats[owner].ready}:{}),...(op==='kick'?{target:roomButton.dataset.target}:{})});return;}
 const profile=e.target.closest('[data-preview]');if(profile){preview=profile.dataset.preview;if(!state){scene?.showcase?.();if(scene?.showcase)$('camera').textContent='镜头 · 棋子';$('board').scrollIntoView({block:'nearest'});}return;}
 const mode=e.target.closest('[data-mode]');if(mode){$('room-setup').hidden=mode.dataset.mode!=='room';$('local-setup').hidden=mode.dataset.mode!=='local';document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b===mode));return;}
 if(e.target.id==='restart'){state=null;localStorage.removeItem(localKey);location.reload();}
});
$('confirm').onclick=()=>submit({roles:selected});
$('begin').onclick=()=>{const n=Number($('teams').value);localHumans=Math.min(n,Number($('humans').value));state=newGame(Array.from({length:n},(_,i)=>i<localHumans?(localHumans===1?localStorage.getItem('board-player-name')||'你':'玩家 '+(i+1)):'电脑 '+(i-localHumans+1)),crypto.getRandomValues(new Uint32Array(1))[0]);room=null;acceptedOwner=null;chooseOwner();remember();render();};
$('restore').onclick=()=>{state=restore.state;localHumans=restore.humans;chooseOwner();render();};
$('handoff').addEventListener('cancel',e=>e.preventDefault());$('handoff-ok').onclick=()=>{acceptedOwner=owner;$('handoff').close();render();};
$('rules').onclick=()=>$('help').showModal();$('close-help').onclick=$('help-ok').onclick=()=>$('help').close();
$('camera').onclick=()=>{if(scene)$('camera').textContent='镜头 · '+scene.flip();};
$('create-form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{const response=await fetch('/api/magical-athlete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('name').value})}),r=await response.json();if(!response.ok)throw Error(r.error);token=r.token;saveSession(r.code,{token,code:r.code});history.replaceState(null,'','/sports/index.html?room='+r.code);receive(r);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}finally{busy=false;}};
$('join-form').onsubmit=async e=>{e.preventDefault();try{if($('name').value.trim())localStorage.setItem('board-player-name',$('name').value.trim());await enterRoomCode($('room-code').value);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}};
$('name').value=localStorage.getItem('board-player-name')||'';
$('roster').innerHTML=RACERS.map(r=>`<button class="profile" data-preview="${r.id}"><img class="profile-portrait" src="${r.image}" alt="" loading="lazy"><b>${r.name}</b><small>${r.text}</small></button>`).join('');
setInterval(()=>{
 const now=performance.now();
 if(room){if(now-lastPoll>=300){lastPoll=now;void refresh();}return;}
 if(!state||busy||animating(now)||$('handoff').open)return;
 const next=actors(state)[0];
 if(next===undefined)return;
 if(next<localHumans){
  const window=clockWindow(now);
  if(!window||now<window.ends)return;
  autoNoticeUntil=now+1400;
 }else if(now<localDue+350&&!reduced)return;
 owner=next;localStep(automatic(state,next));
},100);
const wanted=new URLSearchParams(location.search).get('room');
if(wanted?.startsWith('DS'))location.replace('/sports/original.html'+location.search);
else if(wanted){const saved=stored(sessionKey)?.[wanted];token=saved?.token;if(token)await refresh();else{try{await enterRoomCode(wanted);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}}}
else{restore=stored(localKey);if(restore?.state?.edition==='cmyk-base-2026-08-v1'&&restore.state.phase!=='finished')$('restore').hidden=false;}
render();void initScene();
