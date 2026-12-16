import {CARDS,CHARTERS,WORDS,ABILITIES,GOALS,TYPES} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),storage='tideglass/v1';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,marked=[],mode='take';
const symbols={ember:'◆',iris:'▲',pine:'✿',lilac:'✦',sun:'⬢',pearl:'●',gold:'✶'};
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const gem=k=>'<span class="gem '+k+'" aria-hidden="true">'+symbols[k]+'</span>';
const label={renown:'港城声望',seal:'冠印工艺',signature:'招牌单色'};
const A=()=>snapshot?.game?.legal??[];
const actions=k=>A().filter(x=>x.kind===k);
const b=(a,s,highlight=false)=>'<button type="button" data-act="'+A().indexOf(a)+'" '+(highlight?'class="primary"':'')+'>'+e(s)+'</button>';
const set=(s='')=>{status.textContent=s;};
const SYNC='暂未同步，正在重试…';
const valid=x=>x&&typeof x.code==='string'&&typeof x.token==='string'&&/^[A-Z2-9]{6}$/.test(x.code)&&/^[a-f0-9]{48}$/.test(x.token);
let localState={current:null,rooms:[]};
try{
 const p=JSON.parse(localStorage.getItem(storage)||'null');
 if(Array.isArray(p?.rooms)){
  localState.rooms=p.rooms.filter(valid).slice(0,5);
  localState.current=localState.rooms.some(x=>x.code===p.current)?p.current:null;
 }
}catch{}
function persist(){try{localStorage.setItem(storage,JSON.stringify(localState));return true;}catch{return false;}}
function remember(t){
 localState.rooms=[t,...localState.rooms.filter(x=>x.code!==t.code)];
 localState.current=t.code;return persist();
}
function assign(v){if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;snapshot=v;draw();}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;marked=[];mode='take';localState.current=null;persist();set();draw();
}
function forget(code){localState.rooms=localState.rooms.filter(x=>x.code!==code);if(localState.current===code)localState.current=null;persist();}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/tideglass/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-Tideglass-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}
const hero='<section class="hero"><div><p class="eyebrow">TIDEGLASS WORKSHOP</p><h1>潮港宝石工坊</h1><p>在潮盘拣材、造出会让下一张图纸更好做的工坊，用属于你的路线夺得港城执照。</p></div><img src="/tideglass/mark.svg" alt=""></section>';
function homes(){
 const storageFull=localState.rooms.length>=5,disabled=storageFull?'disabled':'';
 const recover=localState.rooms.length?'<section class="box saved"><h2>恢复本机旧座位</h2><p class="muted">返回入口或关掉标签页不会退座。只在原浏览器恢复；房间保留 24 小时。</p>'+localState.rooms.map(t=>'<div class="navrow"><b class="room-code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+(storageFull?'<p>这个浏览器已保存 5 个席位；忘记一个旧席位可继续创建或加入。</p>':'')+'</section>':'';
 return hero+recover+'<div class="panes"><section class="box"><form id="create"><h2>邀请一位朋友</h2><label>你的昵称<input maxlength="18" name="name" required autocomplete="nickname"></label><button class="primary" '+disabled+'>创建房间</button></form></section>'+
 '<section class="box"><form id="join"><h2>加入牌桌</h2><label>好友发来的六位房号<input maxlength="6" minlength="6" name="code" required autocapitalize="characters" autocomplete="off"></label><label>你的昵称<input maxlength="18" name="name" required autocomplete="nickname"></label><button '+disabled+'>加入房间</button></form></section></div>'+
 '<section class="box"><h2>三条胜路任选一条</h2><ul><li>港城声望达到 18</li><li>工坊冠印达到 8</li><li>任意单色工坊得分达到 9</li></ul><details><summary>看规则与局内操作</summary>'+help()+'</details></section>';
}
function help(){return '<p>每手先选做：耗航标单捡；或补潮盘，给对手一枚航标。随后只做一个主行动：沿直线取 1–3 枚连续非金材料；拿一枚金钥并留一份图纸；或者支付材料买图纸。已有工坊颜色会减免对应新图纸的费用。</p><p>取到同色三枚或两枚月贝，对手得一枚航标。冠印到 3、6 选执照。回合结束先把材料留到 10 枚，再检查三条胜路，满足任一条即获胜。</p><p>金钥补任何缺料。留住的图纸仅其持有人能查阅。航标公共总量为 3；供给空时可从对手转入。完整规则与差异随源码说明。</p>';}
function waiting(){
 return hero+'<section class="box" id="waiting" data-rev="'+snapshot.rev+'"><h2>房间 <span class="room-code">'+snapshot.code+'</span></h2><p class="muted">把六位房号发给朋友。两人都准备好后，由房主开始。</p><ul>'+snapshot.players.map(p=>'<li>'+e(p.name)+' · '+(p.ready?'已准备':'未准备')+'</li>').join('')+'</ul><div class="navrow">'+
 (snapshot.host?'<button class="primary" data-room="start" '+(snapshot.players.length!==2||!snapshot.players.every(p=>p.ready)?'disabled':'')+'>开始本局</button>':'<button data-room="ready">'+(snapshot.players[snapshot.seat].ready?'取消准备':'准备开始')+'</button>')+'</div></section>';
}
const countText=(p,k)=>'<span class="tag" title="'+WORDS[k]+'">'+gem(k)+' '+p[k]+'</span>';
function seatPanel(p,i,g){
 const goal=Object.keys(GOALS).map(k=>'<span>'+label[k]+'<b>'+p.work[k]+' / '+GOALS[k]+'</b></span>').join('');
 return '<section class="seat '+(i===g.active&&g.phase!=='finished'?'active':'')+'"><h2>'+e(p.name)+(i===snapshot.seat?'（你）':'')+'</h2><div class="score">'+goal+'</div><div class="pips">'+TYPES.map(k=>countText(p.tokens,k)).join('')+'</div><p class="muted">航标 '+p.favor+' · 留牌 '+p.reserved.length+' · 执照 '+p.charters.length+'</p>'+
 '<details><summary>工坊折扣与得分</summary><div class="pips">'+TYPES.slice(0,5).map(k=>'<span class="tag" title="'+WORDS[k]+'">'+gem(k)+' 折扣 '+p.discounts[k]+' · 分 '+p.work.byColor[k]+'</span>').join('')+'</div><p>'+e(p.built.map(x=>CARDS[x.id].name).join('、')||'还没有建成的工坊')+'</p></details></section>';
}
const boardAllowed=(g,i,k)=>{
 if(g.pending?.kind==='gather')return actions('gather').some(x=>x.cell===i);
 if(g.pending)return false;
 if(mode==='favor')return actions('favor').some(x=>x.cell===i);
 if(mode==='reserve')return A().some(a=>a.kind.startsWith('reserve')&&a.cell===i);
 return k!=='gold'&&actions('take').some(a=>a.cells.includes(i));
};
const planMatch=(x,y)=>x.length===y.length&&x.every(k=>y.includes(k));
function board(g){
 const takeNow=actions('take').find(a=>planMatch(a.cells,marked));
 return '<section class="boardpanel"><div class="meta"><h2>潮盘</h2><small>袋中 '+g.bagCount+' 枚</small></div><div class="grid" aria-label="潮盘">'+g.grid.map((k,i)=>{
  if(!k)return '<div class="space '+(g.blocked.includes(i)?'absent':'')+'" aria-hidden="true"></div>';
  const pressed=marked.includes(i),able=boardAllowed(g,i,k);
  return '<button class="cell" data-cell="'+i+'" aria-pressed="'+pressed+'" aria-label="第 '+(Math.floor(i/6)+1)+' 行第 '+(i%6+1)+' 格 '+WORDS[k]+'" '+(!able?'disabled':'')+'>'+gem(k)+'<span>'+WORDS[k]+'</span></button>';
 }).join('')+'</div><div class="controls">'+
 (g.pending?'':(actions('take').length?'<button data-mode="take" aria-pressed="'+(mode==='take')+'">取材料</button>':'')+(actions('favor').length?'<button data-mode="favor" aria-pressed="'+(mode==='favor')+'">用航标</button>':'')+(A().some(a=>a.kind.startsWith('reserve'))?'<button data-mode="reserve" aria-pressed="'+(mode==='reserve')+'">金钥留牌</button>':'')+
 (actions('refill')[0]?b(actions('refill')[0],'补潮盘（对手得航标）'):'')+(takeNow&&mode==='take'?b(takeNow,'拿取 '+marked.length+' 枚',true):'')+(actions('pass')[0]?b(actions('pass')[0],'无合法主行动，交手'):'') )+'</div>'+
 ((A().length&&!g.pending)?'<p class="muted">'+(mode==='take'?'点选连续材料，然后确认拿取。':mode==='favor'?'点击一枚非金材料，消耗一枚航标。':marked.length?'再选一份可见图纸，或从牌堆盲留。':'先点选潮盘上的一枚金钥。')+'</p>':'')+'</section>';
}
function card(id,reserveOwn=false){
 const c=CARDS[id],buy=actions('buy').find(x=>x.id===id),reserve=!reserveOwn&&mode==='reserve'&&actions('reserve').find(x=>x.id===id&&x.cell===marked[0]);
 return '<article class="plan"><b>'+e(c.name)+'</b><div class="meta"><span class="tag">'+(c.hue?gem(c.hue)+' '+WORDS[c.hue]:'可定色')+'</span><span>分 '+c.points+'</span><span>冠 '+c.seals+'</span></div>'+
 '<div class="pips" aria-label="图纸报价">'+Object.keys(c.cost).map(k=>countText(c.cost,k)).join('')+'</div><small>'+ABILITIES[c.ability]+'</small>'+ (buy?b(buy,'造此工坊'): '')+(reserve?b(reserve,'留下此图纸',true):'')+'</article>';
}
function market(g){
 return '<section class="workshop"><h2>工坊图纸</h2>'+[1,2,3].map(k=>{
  const a=mode==='reserve'&&actions('reserveHidden').find(x=>x.band===k&&x.cell===marked[0]);
  return '<h3>'+['','作坊 · 轻工程','驳船 · 中工程','塔台 · 重工程'][k]+' <small>牌堆 '+g.deckCount[k]+'</small></h3><div class="row">'+g.available[k].map(c=>card(c)).join('')+'</div>'+(a?b(a,'盲留此级顶牌'):'');
 }).join('')+'<h3>自己留住的图纸</h3><div class="row">'+g.players[snapshot.seat].reserved.map(x=>card(x.id,true)).join('')+'</div></section>';
}
function pendingText(g){
 const kind=g.pending?.kind;
 if(kind==='gather')return '在潮盘点击一枚可领取的同色材料。';
 if(kind==='snatch')return '从对手手中选择一枚非金材料。';
 if(kind==='mirror')return '把棱镜归到一种你已有工坊的颜色。';
 if(kind==='charter')return '已达到冠印里程碑，请选一张执照。';
 if(kind==='trim')return '材料超过 10 枚，逐次选择退回，直到不再超额。';
 return '';
}
const extra=a=>a.kind==='charter'?CHARTERS[a.id].name+' · '+CHARTERS[a.id].points+'分 / '+ABILITIES[CHARTERS[a.id].ability]:(a.kind==='trim'?'归还 ':a.kind==='snatch'?'挑走 ':'归入 ')+WORDS[a.hue];
function boardGame(g){
 const mine=g.active===snapshot.seat,owner=g.players[g.active],finish=g.finish,
 str=finish?(finish.winner===null?'这桌未判胜':e(g.players[finish.winner].name)+' 赢得潮港执照'):(mine?'轮到你':e(owner.name)+' 行动');
 return '<section id="table" data-rev="'+snapshot.rev+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'"><div class="top"><div><p class="eyebrow">第 '+snapshot.match+' 局 · 房间 '+snapshot.code+'</p><h1>潮港宝石工坊</h1></div><small>第 '+g.turn+' 手</small></div>'+
 '<div class="seats">'+g.players.map((p,i)=>seatPanel(p,i,g)).join('')+'</div><section class="'+(finish?'end':'ribbon')+'"><h2>'+str+'</h2>'+
 (finish?'<p>'+(finish.paths.length?finish.paths.map(k=>label[k]).join('、'):'超过对局保护上限，未满足胜路。')+'</p><button class="primary" data-room="again">'+(snapshot.players[snapshot.seat].again?'已准备再开 · 可取消':'准备再开一局')+'</button>':
 (mine&&g.pending?'<p>'+pendingText(g)+'</p><div class="controls">'+A().filter(x=>['mirror','charter','trim','snatch'].includes(x.kind)).map(a=>b(a,extra(a),true)).join('')+'</div>':'<p class="muted">'+(mine?'用直线选材料、留一份图纸，或造工坊。':'对方也从同一潮盘拣选。')+'</p>'))+
 '</section><div class="layout">'+board(g)+market(g)+'</div><details><summary>规则</summary>'+help()+'</details></section>';
}
function draw(){
 $('#exit').hidden=!snapshot;
 const focus=document.activeElement, focusCell=focus?.dataset?.cell;
 stage.innerHTML=snapshot?(snapshot.game?boardGame(snapshot.game):waiting()):homes();
 if(focusCell!==undefined)stage.querySelector('[data-cell="'+focusCell+'"]:not(:disabled)')?.focus({preventScroll:true});
}
stage.addEventListener('submit',async ev=>{
 ev.preventDefault();if(locked)return;if(localState.rooms.length>=5){set('请先忘记一个旧的本机席位。');return;}locked=true;const stamp=epoch, f=new FormData(ev.target);
 try{
  const v=await call(ev.target.id==='join'?'/'+String(f.get('code')).trim().toUpperCase()+'/join':'',{name:f.get('name')});
  if(stamp!==epoch)return;seat={code:v.code,token:v.token};const saved=remember(seat);assign(v);set(saved?'':'浏览器不允许保存座位；请不要关闭此标签页。');
 }catch(err){if(stamp===epoch)set(err.message);}finally{if(stamp===epoch)locked=false;}
});
async function send(op,extras){
 if(locked||!snapshot||!seat)return;locked=true;const stamp=epoch,old=snapshot;
 try{
  const v=await call(withRoom('/'+op),{rev:old.rev,match:old.match,...extras});
  if(stamp===epoch){marked=[];mode='take';assign(v);set();}
 }catch(err){if(stamp===epoch){set(err.message);if(err.status===409)await poll();}}
 finally{if(stamp===epoch)locked=false;}
}
stage.addEventListener('click',ev=>{
 const item=ev.target.closest('button');if(!item||locked)return;
 if(item.dataset.resume){
  const ticket=localState.rooms.find(x=>x.code===item.dataset.resume);
  if(ticket){seat=ticket;remember(ticket);set();poll();}
  return;
 }
 if(item.dataset.forget){
  if(window.confirm('忘记 '+item.dataset.forget+' 的本机凭证？这不会踢掉房间里的玩家，但你无法用此浏览器恢复这个席位。')){forget(item.dataset.forget);draw();}
  return;
 }
 if(item.dataset.mode){mode=item.dataset.mode;marked=[];draw();return;}
 if(item.dataset.cell){
  const i=Number(item.dataset.cell),g=snapshot.game;
  if(g.pending?.kind==='gather'){const a=actions('gather').find(x=>x.cell===i);if(a)send('act',{action:a});return;}
  if(mode==='favor'){const a=actions('favor').find(x=>x.cell===i);if(a)send('act',{action:a});return;}
  if(mode==='reserve'){marked=marked[0]===i?[]:[i];draw();return;}
  if(marked.includes(i))marked=marked.filter(x=>x!==i);
  else if(actions('take').some(a=>[...marked,i].every(k=>a.cells.includes(k))))marked=[...marked,i];
  else marked=[i];
  draw();return;
 }
 if(item.dataset.act!==undefined){const a=A()[Number(item.dataset.act)];if(a)send('act',{action:a});return;}
 if(item.dataset.room){const k=item.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
seat=localState.rooms.find(x=>x.code===localState.current)??null;draw();poll();setInterval(poll,570);
