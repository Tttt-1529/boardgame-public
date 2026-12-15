import {RACERS,BY_ID,newGame,act,actors,commands,automatic,publicGame,PRIZES,TRACKS} from './rules.mjs';
import {COURSES,coordinate,tileAt} from './scene-config.mjs';
import {chineseLabel,MAPS} from './roster.mjs';
import {makeSequence,sampleSequence} from './motion.mjs';
import {enterRoomCode} from '/room-hub-client.mjs';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localKey='board.magical-athlete.local.v1',sessionKey='social-magical-athlete-sessions';
const colors=['#ff9a83','#ffd273','#aea0fa','#84dcc8','#89bbec','#dfa6d8'];
const reduced=false;
let state=null,room=null,token=null,owner=0,localHumans=1,busy=false,selected=[],preview='banana',scene=null,sequence=makeSequence([],0),animationStart=0,dice=null,displayPositions={},previousRunners=[],localDue=0,acceptedOwner=null,restore=null,lastVersion=-1,polling=false,serverOffset=0,lastPoll=0;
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
function captureEvents(old,next){
 const now=performance.now();
 const sameRace=old?.race===next.race&&next.phase!=='draft'&&next.phase!=='select';
 const budget=room?Math.max(0,room.game.notBefore-(Date.now()+serverOffset)):Math.min(2600,480+(next.events?.length??0)*200);
 const lastSerial=old?.log?.at(-1)?.id;
 const freshLog=next.log.filter(entry=>entry.id>(lastSerial??Infinity));
 const rolled=sameRace&&next.roll&&(next.roll!==old.roll||freshLog.some(entry=>/ 掷出 [1-6]$/.test(entry.text)));
 const diceDuration=!reduced&&rolled&&budget>=240?Math.min(345,budget-30):0;
 dice=diceDuration?{value:next.roll,start:now,duration:diceDuration,hideAt:now+diceDuration+40}:null;
 const delay=diceDuration?diceDuration+40:0;
 sequence=makeSequence(sameRace&&!reduced?(next.events??[]):[],Math.max(0,budget-delay-40));
 animationStart=now+delay;
 previousRunners=sameRace?(old.runners??[]):[];
 displayPositions=Object.fromEntries(previousRunners.map(r=>[r.id,r.pos]));
 for(const r of next.runners??[])if(displayPositions[r.id]===undefined)displayPositions[r.id]=r.pos;
 localDue=Math.max(now+50,animationStart+sequence.duration+15);
 if(!room&&localDue>now+50)setTimeout(()=>{if(performance.now()>=localDue-2)render();},localDue-now+15);
}
function receive(data){serverOffset=data.serverTime-Date.now();if(data.version===lastVersion&&room){room=data;return;}const old=state;room=data;lastVersion=data.version;state=data.game?.state??null;owner=actorOwner();if(!(old?.phase==='select'&&state?.phase==='select'&&old.race===state.race))selected=[];if(state){captureEvents(old,state);const version=room.version;setTimeout(()=>{if(room?.version===version)render();},Math.max(20,room.game.notBefore-room.serverTime+20));}render();}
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
function submit(input){if(!room&&performance.now()<localDue-50)return;if(room)void mutate('action',{...input,race:state.race});else localStep(input);}
function chooseOwner(){
 if(room||!state)return;
 const active=actors(state),next=active.find(i=>i<localHumans)??active[0];
 if(next===undefined)return;
 owner=next;
 if(localHumans>1&&owner<localHumans&&owner!==acceptedOwner){$('handoff-title').textContent='请交给 '+state.players[owner].name;$('handoff').showModal();}
}
function render(){
 const s=myState();document.body.dataset.phase=s?.phase??(room?'lobby':'setup');
 let native=$('native-controls');if(room&&!native){native=document.createElement('div');native.id='native-controls';native.className='sitebar';document.body.append(native);}if(native){native.innerHTML=room?`<button id="room-leave" data-room="leave">退出房间</button>${room.seats[owner]?.away?'<button id="room-resume-seat" data-room="resume">接回操作</button>':''}${room.status==='finished'&&room.host===room.myId?'<button id="room-rematch" data-room="rematch">准备下一局</button>':''}`:'';}
 $('action').hidden=!s||['draft','select','finished'].includes(s.phase);
 $('setup').hidden=!!state||!!room;$('lobby').hidden=!room||!!state;$('choices').hidden=true;$('finish').hidden=true;
 $('races').innerHTML=PRIZES.map((p,i)=>`<div class="race ${s&&s.race===i?'active':''}"><strong>第 ${i+1} 场 · ${i%2?'狂野':'温和'}</strong>金 ${p[0]} · 银 ${p[1]}</div>`).join('');
 if(room&&!state){
  const me=room.seats.find(x=>x.id===room.myId),host=room.host===room.myId;
  $('lobby').innerHTML=`<h2>等待教练入座</h2><p class="muted">2至6队。可添加电脑一起比赛。将顶部数字房号发给朋友即可加入。</p>${room.seats.map(x=>`<div class="member"><span>${x.ai?'🤖':'👤'} ${esc(x.name)}</span><small>${x.id===room.host?'房主':x.ready?'已准备':'未准备'}</small>${host&&x.id!==room.myId?`<button data-room="kick" data-target="${x.id}">移除</button>`:''}</div>`).join('')}<div class="lobby-actions">${host?`<button data-room="add-ai" ${busy||room.seats.length>=6?'disabled':''}>添加电脑</button><button class="primary" data-room="start" ${busy||room.seats.length<2||room.seats.some(x=>!x.ai&&x.id!==room.host&&!x.ready)?'disabled':''}>开始选秀</button>`:`<button data-room="ready" ${busy?'disabled':''}>${me?.ready?'取消准备':'准备'}</button>`}<button data-room="leave">离开房间</button></div>`;
 }
 if(!s){$('scores').innerHTML='';$('action').innerHTML='<h3>每一步，都可能有惊喜。</h3><p class="muted">先组队选秀，再挑选每场上阵的选手。</p>';return;}
 $('round').textContent=`第 ${s.race+1} 场`;
 $('track').textContent=MAPS[s.race%2].name;$('map-description').textContent=MAPS[s.race%2].description;
 $('scores').innerHTML=s.players.map((p,i)=>`<div class="score ${(s.activeOwners??actors(s)).includes(i)?'active':''}" style="--team:${colors[i]}"><span>${esc(p.name)}${i===owner?' · 你':''}</span><b>${p.score}<small> 分</small></b><small>${p.used.length}/${p.hand.length} 已出赛</small></div>`).join('');
 $('log').innerHTML=[...s.log].reverse().map(e=>`<li>${esc(logText(e.text,s))}</li>`).join('');
 $('live-note').textContent=logText(s.log.at(-1)?.text??'选择选手',s);
 let options=room?s.commands:commands(state,owner),active=(s.activeOwners??actors(state)).includes(owner),title='等待其他教练',help='';
 const locked=busy||(room?Date.now()+serverOffset<room.game.notBefore:performance.now()<localDue-50);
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
  const winners=s.champions.map(i=>s.players[i].name).join('、');
  $('finish').hidden=false;$('finish').innerHTML=`<div class="result"><div class="cup">🏆</div><h2>${esc(winners)}</h2><p>以 ${Math.max(...s.players.map(p=>p.score))} 分${s.champions.length>1?'共同':''}获胜</p></div>${room?room.host===room.myId?'<button class="primary" data-room="rematch">准备下一局</button>':'<p class="muted">等待房主准备下一局</p>':'<button class="primary" id="restart">再来一局</button>'}`;
  $('action').innerHTML=`<h3>🏆 ${esc(winners)}${s.champions.length>1?'共同':'获得'}冠军</h3><p class="muted">四场比赛已完成。</p>`;
 }else{
  title=s.phase==='raceResult'?`本场结束 · ${s.results.map(id=>roleName(id)).join(' / ')||'无剩余名次'}`:chineseLabel(s.pending?.title??'技能结算中');
  if(!active&&s.pending)title=`等待 ${s.players[s.pending.owner]?.name} · ${chineseLabel(s.pending.title)}`;
  $('action').innerHTML=`<h3>${esc(title)}</h3><div class="actions">${active?options.map(x=>`<button data-command="${esc(x.id)}" ${locked?'disabled':''}>${esc(chineseLabel(x.label))}</button>`).join(''):'<span class="muted">等待其他玩家完成选择…</span>'}</div>`;
 }
}
function fallback(canvas){
 const c=canvas.getContext('2d');
 const shades={start:'#78cfb9',finish:'#ffce6f',relay:'#c5a9eb',star:'#efce7b',boost:'#77d6c4',mud:'#ee9eaf',plain:'#ffe6b7'};
 let bg;
 function renderMap(w,h,courseIndex,pixelRatio){
   const m=document.createElement('canvas');m.width=Math.round(w*pixelRatio);m.height=Math.round(h*pixelRatio);
   const ctx=m.getContext('2d');ctx.scale(pixelRatio,pixelRatio);
   const course=COURSES[courseIndex],storm=courseIndex===1,pos=({x,z})=>({x:w/2+x*w/33,y:h*.53+z*h/19});
   ctx.fillStyle=storm?'#8f82aa':'#a1d8d4';ctx.fillRect(0,0,w,h);
   ctx.fillStyle=storm?'#c47769':'#73b7ac';ctx.beginPath();ctx.ellipse(w*.48,h*.53,w*.29,h*.16,0,0,2*Math.PI);ctx.fill();
   ctx.strokeStyle=storm?'#c09da3':'#c7a881';ctx.lineWidth=Math.min(13,w*.019);ctx.beginPath();
   for(let i=0;i<=course.finish;i++){
     const p=pos(coordinate(i));if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
   }
   ctx.stroke();
   const width=Math.max(11,Math.min(30,w*.046)),height=Math.max(14,Math.min(28,h*.063));
   for(let i=0;i<=course.finish;i++){
     const p=pos(coordinate(i)),kind=tileAt(course,i);
     ctx.fillStyle='#846774';ctx.fillRect(p.x-width/2,p.y-height/2+3,width,height);
     ctx.fillStyle=shades[kind];ctx.fillRect(p.x-width/2,p.y-height/2,width,height);
     ctx.fillStyle='#293449';ctx.font='bold '+Math.min(14,width*.80)+'px Microsoft YaHei, system-ui';ctx.textAlign='center';
     const text=kind==='start'?'起':kind==='finish'?'终':kind==='star'?'★':kind==='relay'?'绊':course.arrows[i]?(course.arrows[i]>0?'+':'')+course.arrows[i]:i;
     ctx.fillText(String(text),p.x,p.y+4);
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
     if(racer.tripped&&!walk)c.rotate(-.55);
     c.font='20px system-ui';c.textAlign='center';const portrait=portraits.get(RACERS[racer.id].id);if(portrait.complete&&portrait.naturalWidth)c.drawImage(portrait,-15,-25,30,31);else c.fillText(RACERS[racer.id].name[0],0,0);c.restore();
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
   const m=await import('./board-scene.mjs');
   scene=m.createBoardScene($('board'),{reduced});
 }catch(e){
   console.warn('立体场景暂不可用，使用平面棋盘',e.message);
   const old=$('board'),next=old.cloneNode();old.replaceWith(next);scene=fallback(next);
 }
 requestAnimationFrame(frame);
}
function frame(time){
 if(scene){
   const s=state;
   const sample=sampleSequence(sequence,time-animationStart,displayPositions);
   const moving=sequence.duration>0&&time<animationStart+sequence.duration;
   const rs=(s?.runners??[]).filter(r=>!r.out||moving&&previousRunners.some(old=>old.id===r.id&&!old.out));
   const previewId=RACERS.findIndex(x=>x.id===preview);
   const racers=rs.map(r=>{
     const old=previousRunners.find(previous=>previous.id===r.id);
     return {id:RACERS.findIndex(x=>x.id===r.role),position:moving?(sample.positions[r.id]??r.pos):r.pos,tripped:moving?(old?.tripped??false):r.tripped};
   }).filter(r=>r.id>=0);
   if(!racers.length)racers.push({id:previewId,position:4,tripped:false});
   const active=s?.runners?.[s.turn]?.id,turn=racers.findIndex(r=>RACERS[r.id].id===active);
   const cup={course:s?s.race%2:0,racers,turn:Math.max(0,turn),order:(s?.results??[]).map(id=>RACERS.findIndex(x=>x.id===id)),over:!moving&&(s?.phase==='finished'||s?.phase==='raceResult')};
   const walks=new Map([...sample.walks].map(([id,walk])=>[RACERS.findIndex(x=>x.id===id),walk]).filter(([id])=>id>=0));
   const showcase=rs.length?null:previewId;
   if(rs.length&&scene.clearShowcase?.())$('camera').textContent='镜头 · 全图';
   scene.draw({cup,walks,roll:dice&&time<dice.hideAt?dice:null,effect:sample.effect,previewId:showcase},time/1000);
 }
 requestAnimationFrame(frame);
}
document.addEventListener('click',e=>{
 const role=e.target.closest('[data-role]');if(role&&state){const id=role.dataset.role;preview=id;if(!state.runners?.length)scene?.showcase?.();if(state.phase==='draft'){submit({id});return;}if(state.phase==='select'){if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<(state.players.length===2?2:1))selected.push(id);render();}return;}
 const command=e.target.closest('[data-command]');if(command){submit({id:command.dataset.command,pendingId:state.pending?.id});return;}
 const roomButton=e.target.closest('[data-room]');if(roomButton){const op=roomButton.dataset.room;if(op==='leave'){void mutate(op).then(()=>{if(room?.left)location.href='/sports/index.html';});return;}void mutate(op,{...(op==='ready'?{ready:!room.seats[owner].ready}:{}),...(op==='kick'?{target:roomButton.dataset.target}:{})});return;}
 const profile=e.target.closest('[data-preview]');if(profile){preview=profile.dataset.preview;if(!state?.runners?.length){scene?.showcase?.();if(scene?.showcase)$('camera').textContent='镜头 · 棋子';$('board').scrollIntoView({block:'nearest'});}return;}
 const mode=e.target.closest('[data-mode]');if(mode){$('room-setup').hidden=mode.dataset.mode!=='room';$('local-setup').hidden=mode.dataset.mode!=='local';document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b===mode));return;}
 if(e.target.id==='restart'){state=null;localStorage.removeItem(localKey);location.reload();}
});
$('confirm').onclick=()=>submit({roles:selected});
$('begin').onclick=()=>{const n=Number($('teams').value);localHumans=Math.min(n,Number($('humans').value));state=newGame(Array.from({length:n},(_,i)=>i<localHumans?(localHumans===1?localStorage.getItem('board-player-name')||'你':'玩家 '+(i+1)):'电脑 '+(i-localHumans+1)),crypto.getRandomValues(new Uint32Array(1))[0]);room=null;acceptedOwner=null;chooseOwner();remember();render();};
$('restore').onclick=()=>{state=restore.state;localHumans=restore.humans;chooseOwner();render();};
$('handoff').addEventListener('cancel',e=>e.preventDefault());$('handoff-ok').onclick=()=>{acceptedOwner=owner;$('handoff').close();};
$('rules').onclick=()=>$('help').showModal();$('close-help').onclick=$('help-ok').onclick=()=>$('help').close();
$('camera').onclick=()=>{if(scene)$('camera').textContent='镜头 · '+scene.flip();};
$('create-form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{const response=await fetch('/api/magical-athlete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('name').value})}),r=await response.json();if(!response.ok)throw Error(r.error);token=r.token;saveSession(r.code,{token,code:r.code});history.replaceState(null,'','/sports/index.html?room='+r.code);receive(r);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}finally{busy=false;}};
$('join-form').onsubmit=async e=>{e.preventDefault();try{if($('name').value.trim())localStorage.setItem('board-player-name',$('name').value.trim());await enterRoomCode($('room-code').value);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}};
$('name').value=localStorage.getItem('board-player-name')||'';
$('roster').innerHTML=RACERS.map(r=>`<button class="profile" data-preview="${r.id}"><img class="profile-portrait" src="${r.image}" alt="" loading="lazy"><b>${r.name}</b><small>${r.text}</small></button>`).join('');
setInterval(()=>{if(room){if(performance.now()-lastPoll>800){lastPoll=performance.now();void refresh();}return;}if(!state||busy||performance.now()<localDue||$('handoff').open)return;const o=actors(state)[0];if(o===undefined||o<localHumans)return;owner=o;localStep(automatic(state,o));},reduced?80:500);
const wanted=new URLSearchParams(location.search).get('room');
if(wanted?.startsWith('DS'))location.replace('/sports/original.html'+location.search);
else if(wanted){const saved=stored(sessionKey)?.[wanted];token=saved?.token;if(token)await refresh();else{try{await enterRoomCode(wanted);}catch(e){$('message').textContent=/[a-z]/i.test(e.message)?'连接暂时中断，请稍后重试。':chineseLabel(e.message);}}}
else{restore=stored(localKey);if(restore?.state?.edition==='cmyk-base-2026-08-v1'&&restore.state.phase!=='finished')$('restore').hidden=false;}
render();void initScene();
