import { ICONS, icon } from './icons.mjs';

const app = document.querySelector('#app');
const route = '/api/pairmatch/rooms';
const tabKey = 'pairmatch-session-v1', savedKey = 'pairmatch-rooms-v1';
const CODE = /^[A-Z2-9]{6}$/, TOKEN = /^[A-Za-z0-9_-]{32}$/;
const html = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const errors = { 'room-full':'房间已满或已开始。', stale:'这轮已经结束，答案没有计入。',
  'same-name':'已有同名玩家。', 'seat-required':'本机席位暂不可用。', opening:'这一轮还没开题。', 'not-found':'暂时找不到该房间。',
  locked:'这轮已经答错过，请等下一轮。', 'bad-name':'昵称需要 1 到 18 字。',
  waiting:'请等所有席位准备。', finished:'这局已经结束。' };
const formCode = () => new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';
const find = s => app.querySelector(s);
let session=null, room=null, sending=false, polling=null, msg='', pulse=false, keepNote='', revealTimer=null;
const valid = x => x && typeof x.code === 'string' && typeof x.token === 'string' && CODE.test(x.code) && TOKEN.test(x.token);
try { const s=JSON.parse(sessionStorage.getItem(tabKey)||'null'); if (valid(s) && (!formCode() || s.code===formCode())) session=s; } catch {}
function recents() {
  try {
    const value=JSON.parse(localStorage.getItem(savedKey)||'[]');
    return Array.isArray(value) ? value.filter(x => valid(x) && Number.isInteger(x.seat) && typeof x.name === 'string') : [];
  } catch { return []; }
}
function remember(record) {
  try {
    localStorage.setItem(savedKey, JSON.stringify([record,...recents().filter(x=>x.code!==record.code)]));
    return true;
  } catch { return false; }
}
function pickSeat(record) {
  session={code:record.code,token:record.token};room=null;
  try {sessionStorage.setItem(tabKey,JSON.stringify(session));} catch {}
  const u=new URL(location.href);u.searchParams.set('room',record.code);history.replaceState(null,'',u);
}
function leave() {
  clearTimeout(revealTimer);
  session=room=null;polling=null;msg='';keepNote='';sending=false;
  try {sessionStorage.removeItem(tabKey);} catch {}
  history.replaceState(null,'',location.pathname);render();
}
function notice(s='') { msg=s; if (find('#notice')) find('#notice').textContent=s; }
async function http(url,body,current=session) {
  const headers=current?.token ? { Authorization:'Bearer '+current.token } : {};
  if (body!==undefined) headers['Content-Type']='application/json';
  const response=await fetch(url,{headers,cache:'no-store',signal:AbortSignal.timeout(7000),
    method:body===undefined?'GET':'POST',body:JSON.stringify(body)});
  const data=await response.json();
  if (!response.ok) throw Object.assign(new Error(errors[data.error]??'暂未完成，请重试。'),{status:response.status});
  return data;
}
function adopt(x,current) {
  if (current!==session || current.code!==x.code ||
      (room && (x.seat!==room.seat || x.revision<=room.revision))) return false;
  pulse=Boolean(room && room.match===x.match && x.game &&
    (room.game?.round!==x.game.round || room.game?.phase!==x.game.phase || (!room.game?.open&&x.game.open)));
  room=x;notice(keepNote);render();pulse=false;
  clearTimeout(revealTimer);
  if(x.game?.phase==='playing'&&!x.game.open){
    revealTimer=setTimeout(()=>{if(session===current)poll();},Math.max(0,x.game.opensAt-Date.now())+12);
  }
  return true;
}
async function poll() {
  if (!session || sending || session===polling) return;
  const current=polling=session;
  try {adopt(await http(route+'/'+current.code,undefined,current),current);}
  catch(e) {
    if (current===session) {
      if (e.status===401 || e.status===404) { leave();notice('暂不能恢复这一桌。你保存的席位仍在，可从入口重试。'); }
      else notice('房间连接稍慢，正在重试。');
    }
  } finally { if (polling===current) polling=null; }
}
async function send(op,data) {
  if (!session||!room||sending) return;
  const current=session; sending=true;notice(keepNote);
  try { adopt(await http(route+'/'+current.code+'/'+op,
    {revision:room.revision,match:room.match,round:room.game?.round,...data},current),current); }
  catch(e) { if (session===current) notice(e.message); }
  finally { if (session===current) {sending=false;poll();} }
}
const control=(label,op,kind='outline',disabled=false)=>'<button type="button" class="'+kind+
  '" data-op="'+op+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function lobby() {
  const saved=recents(), code=formCode();
  const entries=saved.length?'<section class="tray recent"><h3>恢复本机席位</h3><p>同一浏览器配置可重开标签恢复，不跨设备。</p><ul>'+
    saved.map(r=>'<li><span>'+html(r.name)+' · '+r.code+' · 席 '+(r.seat+1)+'</span>'+
      control('恢复','resume:'+r.code)+control('忘记此席','forget:'+r.code,'plain')+'</li>').join('')+'</ul></section>':'';
  return '<section class="hero"><div><p class="kicker">2–6 席 · 限时抢答</p><h2>两张牌，<br>找同一个。</h2><p>每轮只有一个重复图案。看准、点中，比反应，也比眼力。</p></div><div aria-hidden="true" class="motif">'+
    [0,24,2,21].map(i=>'<span>'+icon(i)+'</span>').join('')+'</div></section>'+entries+
    '<div class="forms"><form id="create"><h3>创建房间</h3><label>昵称<input name="name" maxlength="18" required></label>'+
    '<label>席位<select name="capacity">'+[2,3,4,5,6].map(n=>'<option>'+n+'</option>').join('')+'</select></label>'+
    '<label>玩法<select name="mode"><option value="casual">热身：4 图标 · 先到 5 分</option><option value="quick">快闪：6 图标 · 先到 7 分</option></select></label>'+
    '<button type="submit" class="solid">开桌</button></form>'+
    '<form id="join"><h3>加入房间</h3><label>房号<input name="code" value="'+(CODE.test(code)?code:'')+'" maxlength="6" required></label>'+
    '<label>昵称<input name="name" maxlength="18" required></label><button class="outline" type="submit">加入</button></form></div>';
}
function seats() {
  const game=room.game;
  return '<ul class="seats">'+room.players.map((p,i)=>'<li class="'+(i===room.seat?'mine':'')+'"><strong>'+html(p.name)+
    (room.seat===i?' · 你':'')+'</strong><span>'+(!game?p.ready?'已准备':'待准备':p.points+' 分'+(game.missed[i]&&game.phase==='playing'?' · 本轮锁定':''))+
    '</span></li>').join('')+'</ul>';
}
function waiting() {
  const me=room.players[room.seat];
  return '<section class="tray wait"><p class="kicker">'+room.players.length+' / '+room.capacity+' 席</p><h2>房号 <code id="room-code">'+room.code+
    '</code></h2><p>请用同一电脑的另一个浏览器配置或无痕窗口加入。</p>'+seats()+
    (room.seat===0?control('开始','start','solid',room.players.length<room.capacity||room.players.some(p=>!p.ready))
      :control(me.ready?'取消准备':'准备','ready','solid'))+' '+control('回入口','leave')+'</section>';
}
function cards(game,locked) {
  return '<div id="cards" class="cards '+(pulse?'turned':'')+'">'+game.cards.map((list,c)=>
    '<section class="card"><p class="kicker">'+(c?'右牌':'左牌')+'</p><div class="symbols">'+
    list.map(id=>'<button type="button" class="glyph" aria-label="'+ICONS[id][0]+'" data-op="guess:'+id+
      '" data-symbol="'+id+'" '+(locked?'disabled':'')+'>'+icon(id)+'</button>').join('')+'</div></section>').join('')+'</div>';
}
function ending(g) {
  const top=g.final.winners;
  return '<section id="scores" class="tray result"><p class="kicker">'+(g.final.reason==='target'?'先到目标分':'轮数已满')+'</p><h2>'+
    top.map(i=>html(room.players[i].name)).join('、')+(top.length>1?' 并列第一':' 获胜')+'</h2>'+
    '<ol>'+room.players.map(p=>'<li><b>'+html(p.name)+'</b><span>'+p.points+' 本局分 · 累计 '+p.total+' · 胜 '+p.wins+'</span></li>').join('')+
    '</ol><p id="ready-again">'+room.players.filter(p=>p.again).length+' / '+room.capacity+' 席想再开</p>'+
    control(room.players[room.seat].again?'取消再开':'同桌再开','again','solid')+' '+control('回入口','leave')+'</section>';
}
function live() {
  const g=room.game, locked=Boolean(g.missed[room.seat]), done=g.phase==='finished';
  const last=g.last;
  const result=last ? '<p class="receipt">'+icon(last.symbol)+
    (last.kind==='hit'?html(room.players[last.seat].name)+' 找到「'+ICONS[last.symbol][0]+'」 · +1':
      (last.kind==='timeout'?'上一轮到时':'上一轮无人答对')+' · 答案「'+ICONS[last.symbol][0]+'」')+'</p>' : '';
  return '<section id="match" data-match="'+room.match+'" data-round="'+g.round+'" data-revision="'+room.revision+'">'+
    '<div class="bar"><div><p class="kicker">房号 '+room.code+' · 第 '+room.match+' 局</p><h2>第 '+g.round+' 轮</h2></div>'+
    (done?'': '<div class="timer"><span id="left-time">—</span><progress id="timer-bar" max="'+(room.mode==='casual'?22:18)+'" value="0" aria-label="此轮剩余时间"></progress></div>')+'</div>'+
    seats()+result+(done?ending(g):
    '<p id="prompt" class="prompt" aria-live="polite">'+(!g.open?'准备开题，所有席位同时放牌。':locked?'本轮答错了，下一轮再来。':'点两张牌上共同出现的唯一图案。')+'</p>'+
    (g.open ? cards(g,locked) : '<div id="covered" aria-hidden="true"><span>左牌<small>待翻开</small></span><span>右牌<small>待翻开</small></span></div>')+
    '<div class="board-foot">'+control('回入口','leave','plain')+'<small>同一轮按服务端收到有效答案的先后计分。</small></div>')+'</section>';
}
function clock() {
  const t=find('#left-time'),p=find('#timer-bar');
  if (!t||!p||!room?.game?.deadline) return;
  if(!room.game.open){t.textContent='准备中';p.value=0;return;}
  const seconds=Math.max(0,(room.game.deadline-Date.now())/1000);
  t.textContent=seconds?Math.ceil(seconds)+' 秒':'换牌中…';
  p.value=seconds;
}
function render() {
  const op=document.activeElement?.dataset?.op;
  app.innerHTML='<p id="notice" role="status" aria-live="polite">'+html(msg)+'</p>'+
    (room ? (room.game?live():waiting()) : (session?'<section class="tray"><p>正在恢复席位…</p>'+control('回入口','leave')+'</section>':lobby()))+
    '<details class="rules"><summary>规则与限时</summary><p>点错会锁自己到本轮结束；别人仍可提交。全错或超时自动翻牌，不补分。热身先到5分或最多24轮；快闪先到7分或最多32轮，末轮同分并列。</p></details>';
  if (op && !op.startsWith('guess:')) [...app.querySelectorAll('[data-op]')].find(b=>b.dataset.op===op && !b.disabled)?.focus({preventScroll:true});
  clock();
}
function useButton(button) {
  if (button.disabled||sending) return;
  const [op,input]=button.dataset.op.split(':');
  if (op==='leave') {leave();return;}
  if (op==='resume') {const seat=recents().find(s=>s.code===input);if (seat) {pickSeat(seat);msg='';render();poll();} return;}
  if (op==='forget') {
    if (!confirm('忘记后，从这个浏览器不能再恢复这个席位。确认忘记？')) return;
    try {localStorage.setItem(savedKey,JSON.stringify(recents().filter(r=>r.code!==input)));notice('已忘记此席。');render();}
    catch {notice('浏览器不允许修改本机储存。');}return;
  }
  if (op==='ready') {send('ready',{ready:!room.players[room.seat].ready});return;}
  if (op==='start') {send('start',{});return;}
  if (op==='again') {send('again',{ready:!room.players[room.seat].again});return;}
  if (op==='guess' && room.game.phase==='playing' && room.game.open && !room.game.missed[room.seat]) send('act',{action:{symbol:Number(input)}});
}
app.addEventListener('submit',async e=>{
  if (e.target.id!=='create'&&e.target.id!=='join') return;
  e.preventDefault();if(sending)return;
  const form=new FormData(e.target),create=e.target.id==='create',code=String(form.get('code')??'').trim().toUpperCase();
  if(!create&&!CODE.test(code)){notice('房号是 6 位字母或数字。');return;}
  sending=true;notice();
  try {
    const reply=await http(route+(create?'':'/'+code+'/join'),
      {name:form.get('name'),...(create?{capacity:Number(form.get('capacity')),mode:form.get('mode')}:{})},null);
    const didSave=remember({code:reply.code,token:reply.token,seat:reply.seat,name:reply.players[reply.seat].name});
    keepNote=didSave?'':'此浏览器不允许保存席位，本标签仍可玩。';
    pickSeat(reply);adopt(reply,session);
  } catch(e) {notice(e.message);}
  finally {sending=false;}
});
let tap = null, lastTap = null;
app.addEventListener('pointerdown', e => {
  const button=e.target.closest('button.glyph[data-op]');
  if(e.pointerType==='touch' && e.isPrimary && button && !button.disabled) {
    tap={button,pointer:e.pointerId,x:e.clientX,y:e.clientY};
  }
});
app.addEventListener('pointercancel',e=>{if(tap?.pointer===e.pointerId)tap=null;});
app.addEventListener('pointerup',e=>{
  if(e.pointerId!==tap?.pointer)return;
  const done=tap;tap=null;
  if(e.target.closest('button.glyph[data-op]')!==done.button || Math.hypot(e.clientX-done.x,e.clientY-done.y)>10)return;
  lastTap={button:done.button,time:performance.now()};
  useButton(done.button);
});
app.addEventListener('click',e=>{
  const button=e.target.closest('button[data-op]');
  if(!button|| (e.detail && lastTap?.button===button && performance.now()-lastTap.time<400)) return;
  useButton(button);
});
render();poll();setInterval(poll,280);setInterval(clock,180);
