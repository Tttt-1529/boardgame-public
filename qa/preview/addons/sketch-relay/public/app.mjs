import { COLORS, WIDTHS, MAX_STROKES, MAX_POINTS, cleanDrawing } from './engine.mjs';

const app=document.querySelector('#app');
const root='/api/sketch-relay/rooms', tabKey='sketch-relay-tab-v1', seatPrefix='sketch-relay-seats-v2:';
const codePattern=/^[A-Z2-9]{6}$/,tokenPattern=/^[A-Za-z0-9_-]{32}$/;
const valid=r=>r&&typeof r.code==='string'&&typeof r.token==='string'&&codePattern.test(r.code)&&tokenPattern.test(r.token);
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=q=>app.querySelector(q);
const errorMessages={
  stale:'其他人已推进书页。请先看最新页。', already:'这页已经交过。', kind:'当前不是这种书页。',
  drawing:'请至少画一笔，确认每笔都在画板内。', text:'请写 1 到 60 字，不使用换行或特殊控制字符。',
  vote:'可为别人的画册盖章，或跳过。', waiting:'需要所有席位准备。', 'bad-name':'请写 1 到 18 字的昵称。',
  'same-name':'房间已有同名昵称。', 'not-found':'这间房暂时读不到。', 'seat-required':'暂时找不到此席位。',
  'room-full':'房间已经开始或没有空位。'
};
let session=null, room=null, pending=false, reading=null, message='', storeNote='', pulse=false, book=0;
let draftText='', strokes=[], current=null, color=0, width=1;
const urlCode=()=>new URLSearchParams(location.search).get('room')?.toUpperCase()??'';
try {const s=JSON.parse(sessionStorage.getItem(tabKey)||'null');if(valid(s)&&(!urlCode()||urlCode()===s.code))session=s;}catch{}
function recent(){
  try{
    const found=[];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(seatPrefix))continue;
      try{
        const r=JSON.parse(localStorage.getItem(key));
        if(valid(r)&&seatPrefix+r.code===key&&Number.isInteger(r.seat)&&typeof r.name==='string')found.push(r);
      }catch{}
    }
    return found.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0));
  }catch{return [];}
}
function remember(record){
  try{localStorage.setItem(seatPrefix+record.code,JSON.stringify({...record,savedAt:Date.now()}));return true;}
  catch{return false;}
}
function selectSeat(record){
  session={code:record.code,token:record.token};room=null;
  try{sessionStorage.setItem(tabKey,JSON.stringify(session));}catch{}
  const next=new URL(location.href);next.searchParams.set('room',record.code);history.replaceState(null,'',next);
}
function notify(text=''){message=text;if($('#notice'))$('#notice').textContent=text;}
function leave(){
  session=room=reading=null;message=storeNote='';pending=false;resetDraft();
  try{sessionStorage.removeItem(tabKey);}catch{}
  history.replaceState(null,'',location.pathname);render();
}
async function request(url,body,selected=session){
  const headers=selected?.token?{Authorization:'Bearer '+selected.token}:{};
  if(body!==undefined)headers['Content-Type']='application/json';
  const res=await fetch(url,{headers,cache:'no-store',signal:AbortSignal.timeout(7500),
    method:body===undefined?'GET':'POST',body:JSON.stringify(body)});
  const value=await res.json();
  if(!res.ok)throw Object.assign(new Error(errorMessages[value.error]??'暂时无法完成，请重试。'),{status:res.status});
  return value;
}
function resetDraft(){draftText='';strokes=[];current=null;}
function accept(value,selected){
  if(selected!==session||value.code!==selected.code||
     (room&&(value.seat!==room.seat||value.revision<=room.revision)))return;
  const previous=room, old=room?.game, next=value.game;
  const same=Boolean(old&&next&&room.match===value.match&&old.phase===next.phase&&old.step===next.step);
  pulse=Boolean(old&&next&&!same);
  if(!same){resetDraft();if(next?.phase==='gallery')book=value.seat;}
  room=value;notify(storeNote);
  // Peer submissions within this page may arrive between down and up. Do not replace
  // any of this seat's editing controls until its own work is accepted or the page changes.
  if(same&&next.phase==='writing'&&!next.submitted[room.seat]){
    if($('#progress-count'))$('#progress-count').textContent=countText();
    if($('#match > .seats'))$('#match > .seats').outerHTML=roster();
  } else if(same&&next.phase==='gallery'&&old.hasVoted===next.hasVoted) {
    if($('#votes'))$('#votes').textContent=next.voteCount+' / '+room.capacity+' 席已投票';
  } else if(same&&next.phase==='finished'&&previous.players[room.seat].again===value.players[room.seat].again) {
    if($('#replay-ready'))$('#replay-ready').textContent=room.players.filter(p=>p.again).length+' / '+room.capacity+' 席准备再开';
    if($('#match > .seats'))$('#match > .seats').outerHTML=roster();
  }else render();
  pulse=false;
}
async function poll(){
  if(!session||pending||reading===session)return;
  const selected=reading=session;
  try{
    const value=await request(root+'/'+selected.code+(room?'?known='+room.revision:''),undefined,selected);
    if(!value.unchanged)accept(value,selected);
  }
  catch(e){
    if(session===selected){
      if(e.status===401||e.status===404){leave();notify('这间房暂不可用。已保存的席位仍在，可从入口重试。');}
      else notify('连接暂慢，正在重试。');
    }
  }finally{if(reading===selected)reading=null;}
}
async function send(op,data){
  if(!session||!room||pending)return;
  const selected=session;pending=true;notify(storeNote);
  try{accept(await request(root+'/'+selected.code+'/'+op,
    {revision:room.revision,match:room.match,step:room.game?.step,phase:room.game?.phase,...data},selected),selected);}
  catch(e){if(session===selected)notify(e.message);}
  finally{if(session===selected){pending=false;poll();}}
}
function button(label,op,cls='outline',disabled=false,extra=''){
  return '<button type="button" class="'+cls+'" data-op="'+op+'" '+(disabled?'disabled':'')+' '+extra+'>'+label+'</button>';
}
const label={prompt:'写题',draw:'画一幅',guess:'猜一句'};
function thumb(lines){
  return '<svg class="thumb" viewBox="0 0 900 560" role="img" aria-label="这页的手绘图" fill="none">'+
    lines.map(s=>{const stroke=COLORS[s.c],w=WIDTHS[s.w],points=s.p.map(([x,y])=>[x*.9,y*.56]);
      return points.length===1?'<circle cx="'+points[0][0]+'" cy="'+points[0][1]+'" r="'+w/2+'" fill="'+stroke+'"/>':
        '<polyline stroke-linecap="round" stroke-linejoin="round" stroke="'+stroke+'" stroke-width="'+w+'" points="'+points.map(x=>x.join(',')).join(' ')+'"/>';
    }).join('')+'</svg>';
}
function home(){
  const rows=recent();
  return '<section class="hero"><div><p class="kicker">2–6 席 · 写、画、猜</p><h2>一句话出门，<br>回来一册笑话。</h2><p>每人写下题面并传给别人画。只看上一页继续猜或画，到最后公开整条接龙。</p></div>'+
    '<div class="sample" aria-hidden="true"><span class="sample-page">一只去开会的<br><b>水獭</b></span><span class="sample-page artwork"><svg viewBox="0 0 100 78" fill="none" stroke="#84596f" stroke-width="3"><ellipse cx="40" cy="35" rx="22" ry="13"/><circle cx="63" cy="28" r="11"/><path d="M17 33C2 27 3 48 17 49m60-6h16v16H77zM35 46l-6 9m24-12 4 10"/><circle cx="67" cy="25" r="1.2"/></svg></span></div></section>'+
    (rows.length?'<section class="sheet recent"><h3>恢复本机席位</h3><ul>'+rows.map(r=>'<li><span>'+
      h(r.name)+' · '+r.code+'</span>'+button('恢复','resume:'+r.code)+button('忘记此席','forget:'+r.code,'plain')+'</li>').join('')+'</ul></section>':'')+
    '<div class="forms"><form id="create"><h3>创建画册桌</h3><label>昵称<input name="name" maxlength="18" required></label>'+
    '<label>席位<select name="capacity">'+[2,3,4,5,6].map(n=>'<option '+(n===3?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
    '<button class="solid" type="submit">建房</button></form>'+
    '<form id="join"><h3>加入画册桌</h3><label>房号<input name="code" value="'+(codePattern.test(urlCode())?urlCode():'')+'" maxlength="6" required></label>'+
    '<label>昵称<input name="name" maxlength="18" required></label><button class="outline" type="submit">加入</button></form></div>';
}
function roster(){
  return '<ul class="seats">'+room.players.map((p,i)=>'<li class="'+(i===room.seat?'mine':'')+'"><strong>'+
    h(p.name)+(i===room.seat?' · 你':'')+'</strong><span>'+(!room.game?p.ready?'已准备':'等准备':
    room.game.phase==='writing'?(room.game.submitted[i]?'已传册':'写画中'):p.again?'准备再开':'共读')+'</span></li>').join('')+'</ul>';
}
function waiting(){
  return '<section class="sheet"><p class="kicker">'+room.players.length+' / '+room.capacity+' 席</p><h2>房号 <code id="room-code">'+room.code+
    '</code></h2><p>用同机另一浏览器配置或无痕窗口加入。最少两人，三人起不会在同局接回自己开题的册子。</p>'+
    roster()+(room.seat===0?button('开局','start','solid',room.players.length!==room.capacity||room.players.some(p=>!p.ready)):
      button(room.players[room.seat].ready?'取消准备':'准备','ready','solid'))+' '+button('回入口','leave')+'</section>';
}
const countText=()=>room.game.submitted.filter(Boolean).length+' / '+room.capacity+' 席已交页';
function writing(g){
  const done=g.submitted[room.seat];
  const source=g.input?'<section class="sheet clue"><p class="kicker">只看到这一页</p>'+
    (g.input.kind==='draw'?thumb(g.input.value):'<p class="clue-caption">'+h(g.input.value)+'</p>')+'</section>':'';
  const drawing='<section class="sheet draw"><div class="tools">'+COLORS.map((v,i)=>
    button(['深蓝','红莓','青绿','棕金','紫灰'][i],'color:'+i,'swatch tone-'+i,false,'aria-pressed="'+(i===color)+'"')).join('')+
    WIDTHS.map((_,i)=>button(['细','中','粗'][i],'width:'+i,'plain',false,'aria-pressed="'+(i===width)+'"')).join('')+
    '</div><canvas id="canvas" width="900" height="560" aria-label="手绘画板"></canvas><div class="tools">'+button('撤一笔','undo')+
    button('清空','clear')+button('传画','draw-submit','solid')+'</div><div><small id="ink-count"></small></div></section>';
  return '<p id="progress-count">'+countText()+'</p>'+source+(done?'<section class="sheet"><p>已经传给下一位，等其他人交页。</p></section>':
      g.kind==='draw'?drawing:'<form id="text-page" class="sheet"><label for="caption">'+
        (g.kind==='prompt'?'写一句画题':'你刚才看到了什么？')+'</label><input id="caption" name="caption" maxlength="60" required value="'+h(draftText)+
        '" placeholder="'+(g.kind==='prompt'?'例如：一只去开会的水獭':'只写你看到的画面')+'"><button class="solid" type="submit">传文字</button></form>');
}
function gallery(g){
  const pages=g.books[book]??g.books[0],done=g.phase==='finished';
  return '<section class="sheet gallery"><h2>'+ (done?'合上画册':'一起翻画册')+'</h2>'+
    '<p>'+ (done?'本局每本画册的盖章数已公布。':'每人可为别人的一本画册盖一枚星章，或跳过。')+'</p>'+
    '<div class="tools books">'+g.books.map((_,i)=>button(h(room.players[i].name)+'的册子','book:'+i,i===book?'solid':'outline')).join('')+'</div>'+
    '<ol id="book-pages">'+pages.map((page,i)=>'<li><p class="kicker">第 '+(i+1)+' 页 · '+label[page.kind]+' · '+h(room.players[page.seat].name)+'</p>'+
      (page.kind==='draw'?thumb(page.value):'<p class="clue-caption">'+h(page.value)+'</p>')+'</li>').join('')+'</ol>'+
    (done?'<ol id="scores">'+g.final.stars.map((n,i)=>'<li><b>'+h(room.players[i].name)+'的册子</b><span>'+n+' 枚星章</span></li>').join('')+
      '</ol><p id="replay-ready">'+room.players.filter(p=>p.again).length+' / '+room.capacity+' 席准备再开</p>'+
      button(room.players[room.seat].again?'取消再开':'再开一本','again','solid'):
      '<p id="votes">'+g.voteCount+' / '+room.capacity+' 席已投票</p>'+
      button('给这本盖章','vote:'+book,'solid',g.hasVoted||book===room.seat)+' '+button('跳过投票','skip','plain',g.hasVoted))+'</section>';
}
function match(){
  const g=room.game;
  return '<section id="match" data-phase="'+g.phase+'" data-step="'+g.step+'" data-match="'+room.match+'" data-revision="'+room.revision+
    '" class="'+(pulse?'turned':'')+'"><div class="bar"><div><p class="kicker">房号 '+room.code+' · 第 '+room.match+' 局</p>'+
    '<h2>'+(g.phase==='writing'?'第 '+(g.step+1)+' / '+g.length+' 页 · '+label[g.kind]:'本局画册')+'</h2></div>'+
    button('回入口','leave','plain')+'</div>'+roster()+(g.phase==='writing'?writing(g):gallery(g))+'</section>';
}
function render(){
  const op=document.activeElement?.dataset?.op;
  app.innerHTML='<p id="notice" role="status" aria-live="polite">'+h(message)+'</p>'+
    (!room?(session?'<section class="sheet"><p>正在恢复本机画册…</p>'+button('回入口','leave')+'</section>':home()):(room.game?match():waiting()))+
    '<details class="rules"><summary>怎么玩</summary><p>第一轮写一道自己的题。以后每轮只看到上一个人的一页，依次画或猜。交页后所有人到齐才翻页。最后才看到整册。</p></details>';
  if(op)[...app.querySelectorAll('[data-op]')].find(x=>x.dataset.op===op&&!x.disabled)?.focus({preventScroll:true});
  paint();
}
function paint(){
  const canvas=$('#canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,900,560);
  for(const s of strokes){
    const p=s.p.map(([x,y])=>[x*.9,y*.56]);
    ctx.strokeStyle=ctx.fillStyle=COLORS[s.c];ctx.lineWidth=WIDTHS[s.w];
    ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();
    if(p.length===1){ctx.arc(p[0][0],p[0][1],ctx.lineWidth/2,0,Math.PI*2);ctx.fill();continue;}
    ctx.moveTo(...p[0]);for(const pair of p.slice(1))ctx.lineTo(...pair);ctx.stroke();
  }
  $('#ink-count').textContent=strokes.length+' / '+MAX_STROKES+' 笔';
  const sendDrawing=$('[data-op="draw-submit"]');
  if(sendDrawing)sendDrawing.disabled=!strokes.length||Boolean(current);
}
const pos=(e,c)=>{const b=c.getBoundingClientRect();
  return [Math.round(1000*Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))),
    Math.round(1000*Math.max(0,Math.min(1,(e.clientY-b.top)/b.height)))];};
app.addEventListener('pointerdown',e=>{
  if(e.target.id!=='canvas'||!e.isPrimary||e.button!==0||pending||current)return;
  if(strokes.length>=MAX_STROKES){notify('本页笔画已满，可撤一笔再画。');return;}
  const c=e.target;
  c.setPointerCapture(e.pointerId);
  const page={c:color,w:width,p:[pos(e,c)]};strokes.push(page);current={pointer:e.pointerId,page};
  paint();e.preventDefault();
});
app.addEventListener('pointermove',e=>{
  if(e.target.id!=='canvas'||e.pointerId!==current?.pointer)return;
  const p=current.page.p,here=pos(e,e.target),last=p.at(-1);
  if(Math.hypot(here[0]-last[0],here[1]-last[1])<4)return;
  if(p.length>=MAX_POINTS){const half=p.filter((_,i)=>i%2===0||i===p.length-1);p.splice(0,p.length,...half);}
  p.push(here);paint();e.preventDefault();
});
function endStroke(e){if(e.pointerId===current?.pointer){current=null;paint();}}
app.addEventListener('pointerup',endStroke);app.addEventListener('pointercancel',endStroke);app.addEventListener('lostpointercapture',endStroke);

app.addEventListener('input',e=>{if(e.target.id==='caption')draftText=e.target.value;});
app.addEventListener('submit',async e=>{
  e.preventDefault();if(pending)return;
  if(e.target.id==='text-page'){
    send('act',{action:{kind:room.game.kind,value:draftText.trim()}});return;
  }
  if(e.target.id!=='create'&&e.target.id!=='join')return;
  const data=new FormData(e.target),create=e.target.id==='create',code=String(data.get('code')??'').trim().toUpperCase();
  if(!create&&!codePattern.test(code)){notify('房号是六位字母或数字。');return;}
  pending=true;notify();
  try{
    const x=await request(root+(create?'':'/'+code+'/join'),
      {name:data.get('name'),...(create?{capacity:Number(data.get('capacity'))}:{})},null);
    const saved=remember({code:x.code,token:x.token,seat:x.seat,name:x.players[x.seat].name});
    storeNote=saved?'':'浏览器禁止保存席位，本标签仍可用，关闭后不能恢复。';
    selectSeat(x);accept(x,session);
  }catch(e){notify(e.message);}finally{pending=false;}
});
function operate(b){
  if(!b||b.disabled||pending)return;
  const [op,v]=b.dataset.op.split(':');
  if(op==='leave'){leave();return;}
  if(op==='resume'){const s=recent().find(r=>r.code===v);if(s){selectSeat(s);notify();render();poll();}return;}
  if(op==='forget'){
    if(!confirm('忘记后不能用本浏览器恢复这间房的此席。确认忘记？'))return;
    try{localStorage.removeItem(seatPrefix+v);notify('已忘记此席。');render();}
    catch{notify('浏览器不允许修改本机储存。');}return;
  }
  if(op==='ready'){send('ready',{ready:!room.players[room.seat].ready});return;}
  if(op==='start'){send('start',{});return;}
  if(op==='again'){send('again',{ready:!room.players[room.seat].again});return;}
  if(op==='vote'||op==='skip'){send('act',{action:{kind:'vote',value:op==='skip'?null:Number(v)}});return;}
  if(op==='book'){book=Number(v);render();return;}
  if(op==='color'){color=Number(v);render();return;}
  if(op==='width'){width=Number(v);render();return;}
  if(op==='undo'){strokes.pop();paint();return;}
  if(op==='clear'){strokes=[];paint();return;}
  if(op==='draw-submit'&&cleanDrawing(strokes))send('act',{action:{kind:'draw',value:strokes}});
}
let touchButton=null, lastTouch=null;
app.addEventListener('pointerdown',e=>{
  const b=e.target.closest('button');
  if(e.pointerType==='touch'&&e.isPrimary&&b&&!b.disabled){
    touchButton={b,x:e.clientX,y:e.clientY,pointer:e.pointerId};
  }
});
app.addEventListener('pointercancel',e=>{if(touchButton?.pointer===e.pointerId)touchButton=null;});
app.addEventListener('pointerup',e=>{
  if(touchButton?.pointer!==e.pointerId)return;
  const t=touchButton;touchButton=null;
  if(e.target.closest('button')!==t.b || Math.hypot(t.x-e.clientX,t.y-e.clientY)>12 || pending)return;
  lastTouch={b:t.b,time:performance.now()};
  if(t.b.type==='submit'&&t.b.form)t.b.form.requestSubmit(t.b);
  else if(t.b.dataset.op)operate(t.b);
});
app.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(e.detail&&lastTouch?.b===b&&performance.now()-lastTouch.time<440){e.preventDefault();return;}
  if(b.dataset.op)operate(b);
});
render();poll();setInterval(poll,430);
