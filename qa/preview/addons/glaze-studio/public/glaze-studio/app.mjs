import{COLORS,PENALTIES,MARKER,fixedColor,rowIssue,preview}from './engine.mjs';
import { createRoomSnapshotGate } from './room-snapshot-gate.mjs';
const snapshots = createRoomSnapshotGate();
const q=s=>document.querySelector(s);
const app=q('#app');
const query=new URLSearchParams(location.search);
let code=(query.get('room')||'').toUpperCase().trim(),data=null,token=code?sessionStorage.getItem('glaze-study:'+code):null,error='',status='',selection=null,busy=false,timer,quiet=localStorage.getItem('glaze-study:motion')===null?matchMedia('(prefers-reduced-motion: reduce)').matches:localStorage.getItem('glaze-study:motion')==='low',missed=0;
let focusSeat=null,firstSeat=0,animateTiles=false;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,id,cls='',disabled=false)=>'<button class="'+cls+'" type="button" data-op="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const api='/api/glaze-studio/rooms';
const workerHost=document.documentElement.dataset.glazeHost==='worker';
async function req(path,body){
 const res=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(body?7000:3800),headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 const out=await res.json();if(!res.ok){const e=new Error(out.error||'暂不可用');e.status=res.status;throw e;}return out;
}
const roomPath=()=>api+'/'+code;
function setRoom(x){snapshots.enter(x.code,x.seat);if(!snapshots.accept(snapshots.capture(),x))return;code=x.code;if(x.token){token=x.token;sessionStorage.setItem('glaze-study:'+code,token);}history.replaceState(null,'','?room='+code);data=x;error='';selection=null;focusSeat=null;firstSeat=x.firstSeat??0;render();poll();}
function accept(x,ticket){
 if(snapshots.accept(ticket,x)){
  const sameGrayChoice=selection?.kind==='wall'&&x.match===data?.match&&x.game?.round===data?.game?.round&&x.legal.some(a=>a.kind===selection.kind&&a.row===selection.row&&a.col===selection.col);
  if(x.match!==data?.match||(x.game?.sequence!==data?.game?.sequence&&!sameGrayChoice))selection=null;
  animateTiles=!!data&&x.match===data.match&&x.game?.sequence>data.game?.sequence;
  data=x;render();animateTiles=false;
 }
}
function poll(){clearTimeout(timer);if(!code||!token)return;timer=setTimeout(async()=>{if(!busy){const ticket=snapshots.capture();try{const fresh=await req(roomPath());if(!snapshots.isCurrent(ticket))return;accept(fresh,ticket);
 if(workerHost&&fresh.botPending&&snapshots.isCurrent(ticket)){
  try{accept(await req(roomPath()+'/advance',{match:fresh.match,revision:fresh.revision}),ticket);}
  catch(e){if(e.status!==409)throw e;}
 }
 missed=0;if(status.startsWith('连接暂时中断')){status='';announce();}}
 catch(e){if(!snapshots.isCurrent(ticket))return;if([401,404].includes(e.status)){snapshots.leave();sessionStorage.removeItem('glaze-study:'+code);token=null;data=null;error=e.message;render();return;}missed=Math.min(5,missed+1);status='连接暂时中断，正在重试。操作请等重新同步。';announce();}}poll();},missed?Math.min(4200,310*(2**missed)):(document.hidden?1800:310));}
function announce(){const el=q('#notice');if(el)el.textContent=error||status;}
function panel(title,tag,body,cls=''){return '<section class="panel '+cls+'"><div class="section-head"><div><p class="eyebrow">'+tag+'</p><h2>'+title+'</h2></div></div>'+body+'</section>';}
function settings(){return '<label for="variant">墙面</label><select id="variant" name="variant"><option value="color">彩色固定墙（标准）</option><option value="gray">灰色可选墙（手册变体）</option></select><label for="capacity">最多席位</label><select id="capacity" name="capacity"><option>2</option><option>3</option><option>4</option></select><label for="bot-level">人机思路</label><select id="bot-level" name="botLevel"><option value="standard">练习 · 优先填满图案行</option><option value="planner">规划 · 注意墙面连线</option></select>';}
function entry(){
 return '<div class="hero entry"><div class="hero-content"><p class="eyebrow">桌游大全 · 原版规则复现 · 非官方</p><h1>五彩釉坊</h1><p class="lead">同色整取，一回合只填一行。</p><p>先让图案行满格，再在轮末将一块砖铺到墙面。多出来的砖进地板，会扣分。</p></div><img src="./cover.svg" alt="" aria-hidden="true"></div>'+
 '<div class="entry-grid">'+panel('新开一桌','2–4 人','<form id="create"><label for="create-name">昵称</label><input id="create-name" name="name" required maxlength="18" autocomplete="off">'+settings()+'<div class="form-actions"><button name="mode" value="solo" class="primary">开始人机</button><button name="mode" value="friends">创建好友房</button></div></form>')+
 panel('加入房间',workerHost?'请朋友输入你的房间号':'同一电脑可用另一个会话','<form id="join"><label for="join-code">房间号</label><input id="join-code" name="code" required maxlength="6" autocomplete="off" autocapitalize="characters" pattern="[A-Za-z2-9]{6}" value="'+h(code)+'"><label for="join-name">昵称</label><input id="join-name" name="name" required maxlength="18" autocomplete="off"><button class="primary">加入</button></form>')+'</div>'+rules();
}
function rules(){
 return '<details class="rules"><summary>第一次玩？先看最重要的四条</summary><ol><li>从一只工厂盘或中央拿一种颜色的全部砖。取自工厂时，盘上其余颜色移入中央。</li><li>只可填一条图案行，也可整捆落地。图案行不能混色；墙面对应行已有该色时不能再填。首次取中央的人还拿下轮先手标记。</li><li>所有砖取完后，满的图案行从上到下各铺1砖。横竖相连计分、地板扣分，未满图案保留。</li><li>有人铺满一条墙面横行才结束当前轮，再算横行、竖列和同色5砖加分。分数相同先比完整横行，再同分则并列。</li></ol></details>';
}
function head(){
 return '<div class="mast"><a href="/" class="back">← 桌游大厅</a><a href="/glaze-studio/" class="brand">五彩釉坊 <small>GLAZE · 非官方</small></a><button type="button" class="quiet" data-op="motion" aria-pressed="'+quiet+'">'+(quiet?'低动效':'标准动效')+'</button></div>';
}
function seats(){
 return '<div class="seats">'+data.players.map(p=>'<div class="seat '+(data.game?.turn===p.seat&&data.game.phase==='playing'?'active':'')+'"><b>'+h(p.name)+(p.seat===data.seat?'（你）':'')+'</b><small>'+(data.game?data.game.seats[p.seat].points+' 分':p.ready?'已准备':'未准备')+(p.bot?' · 人机':'')+'</small></div>').join('')+'</div>';
}
function waiting(){
 const ready=data.players.length>=2&&data.players.every(p=>p.ready);
 const start=data.host?'<label for="starter">按实体规则指定首轮先手</label><select id="starter">'+data.players.map(p=>'<option value="'+p.seat+'" '+(p.seat===firstSeat?'selected':'')+'>'+h(p.name)+'</option>').join('')+'</select> '+button('开始本局','start','primary',!ready):button(data.players[data.seat].ready?'取消准备':'准备开始','ready','primary');
 return '<div class="hero room"><div><p class="eyebrow">房间邀请</p><h1>'+data.code+'</h1><p>'+((data.variant==='gray')?'灰色自由墙':'彩色固定墙')+' · 两席或以上准备后，由房主开始。</p></div>'+button('复制邀请链接','copy')+'</div>'+panel('工坊席位','等待开局',seats()+'<p class="compact">现有 '+data.players.length+' / '+data.capacity+' 席</p><div class="form-actions">'+start+'</div>')+rules();
}
const T=Object.fromEntries(COLORS.map(t=>[t.id,t]));
const name=id=>T[id]?.name;
const tile=(id,ghost=false,fresh=false)=>'<span class="glz-tile '+(id===MARKER?'marker':T[id]?id:'vacant')+(ghost?' ghost':'')+(fresh?' just-laid':'')+'" aria-hidden="true">'+(id===MARKER?'1':T[id]?.icon??'')+'</span>';
const sourceName=x=>x==='center'?'桌面中央':'工厂 '+(x+1);
function source(tiles,i,active,marker=false){
 const contents=COLORS.filter(c=>tiles.includes(c.id)).map(c=>{
  const count=tiles.filter(x=>x===c.id).length,on=selection?.source===i&&selection?.color===c.id;
  return '<button class="glz-bundle '+(on?'chosen':'')+'" data-op="draft:'+i+':'+c.id+'" aria-label="'+sourceName(i)+' '+c.name+' '+count+' 块" aria-pressed="'+on+'" '+(!active?'disabled':'')+'>'+tile(c.id)+'<span>'+c.name+'<small>×'+count+'</small></span></button>';
 }).join('');
 return '<article class="glz-source '+(i==='center'?'glz-center':'')+'"><div><b>'+sourceName(i)+'</b>'+(marker?'<span class="marker-note">'+tile(MARKER)+' 尚可拿先手标记</span>':'')+'</div><div class="glz-bundles">'+(contents||'<small>没有砖</small>')+'</div></article>';
}
function board(s,seat,active){
 const p=s.seats[seat],own=seat===data.seat,gray=s.variant==='gray',tiling=s.stage==='tiling';
 return '<div id="glz-board" class="glz-board" tabindex="-1">'+p.patterns.map((line,row)=>{
  const disabled=tiling||!active||!own||!selection||rowIssue(p,row,selection.color)!==null;
  const blanks=Array.from({length:5-line.length},(_,i)=> i<4-row?'<span class="glz-tile spacer" aria-hidden="true"></span>':tile(null)).join('');
  const patterns=blanks+line.map(x=>tile(x)).join('');
  const wall=p.wall[row].map((t,c)=>{
   const fresh=animateTiles&&(s.last?.kind==='wall'&&s.last.seat===seat&&s.last.row===row&&s.last.col===c||
    s.roundResult?.sequence===s.sequence&&s.roundResult.seats[seat].placed.some(x=>x.row===row&&x.col===c));
   if(!gray)return tile(t??fixedColor(row,c),!t,fresh);
   if(!tiling||!own)return tile(t,!t,fresh);
   const allowed=active&&data.legal.some(o=>o.kind==='wall'&&o.row===row&&o.col===c);
   const chosen=selection?.kind==='wall'&&selection.row===row&&selection.col===c;
   return '<button type="button" class="glz-gray-slot '+(allowed?'allowed ':'')+(chosen?'chosen':'')+'" data-op="wall:'+row+':'+c+'" aria-label="墙面第 '+(row+1)+' 行第 '+(c+1)+' 列'+(t?' '+name(t):allowed?' 可放':' 不可放')+'" aria-pressed="'+chosen+'" '+(allowed?'':'disabled')+'>'+tile(t,false,fresh)+'</button>';
  }).join('');
  return '<div class="glz-lane"><button class="glz-lane-opt '+(selection?.row===row&&own?'chosen':'')+'" data-op="row:'+row+'" aria-label="图案行 '+(row+1)+'，已有 '+line.length+' 块'+(line.length?' '+name(line[0]):'')+'" '+(disabled?'disabled':'')+'>'+patterns+'</button><div class="glz-wall-line" aria-label="墙面第 '+(row+1)+' 行">'+wall+'</div></div>';
 }).join('')+
 '<div class="glz-floor" aria-label="地板与扣分">'+PENALTIES.map((n,i)=>'<span><small>−'+n+'</small>'+tile(p.floor[i])+'</span>').join('')+'</div></div>';
}
function selectSeat(){
 return '<div class="form-actions glz-view-seats" aria-label="查看公开墙面">'+data.players.map(p=>button(p.seat===data.seat?'我的板面':h(p.name),'view:'+p.seat,(focusSeat??data.seat)===p.seat?'chosen':'')).join('')+'</div>';
}
function chooser(s,active){
 if(s.stage==='tiling'){
  if(!active)return '<p class="compact">你的满行已处理；等待其他席完成铺墙。</p>';
  const d=selection?preview(s,data.seat,selection):null,g=s.grayWork[data.seat];
  return '<div class="glz-plan"><b>第 '+(g.row+1)+' 行 · '+name(s.seats[data.seat].patterns[g.row][0])+'</b><p>'+
   (d?'选中第 '+(d.col+1)+' 列，立即计 '+d.gain+' 分。':'请选择这一行允许的墙面位置；同列不能重色。')+'</p></div>'+
   '<div class="form-actions">'+button('确认上墙','commit','primary',!d)+button('取消选择','cancel','quiet',!d)+'</div>';
 }
 if(!active)return '<p class="compact">等对手行动。其他玩家的板面也是公开的。</p>';
 if(!selection)return '<p class="compact">选一组砖，再选图案行或把这组全放地板。</p>';
 const draft=preview(s,data.seat,selection),seen=selection.row!==undefined;
 const summary=draft?(draft.place?'放入图案行 '+draft.place+' 块。':'整捆落地。')+(draft.marker?' 拿到下轮先手。':'')+
 (draft.floor?' 地板 '+draft.floor+' 块。':'')+(draft.outside?' 超出地板 '+draft.outside+' 块进弃堆。':'')+
 (draft.extraPenalty?' 本轮地板扣分新增 '+draft.extraPenalty+'。':''):'请选一条图案行。';
 return '<div class="glz-plan" data-source="'+selection.source+'" data-color="'+selection.color+'"><b>已选 '+name(selection.color)+' · '+sourceName(selection.source)+'</b><p>'+summary+'</p></div>'+
 '<div class="form-actions">'+button('整捆落地','floor',seen&&selection.row===null?'chosen':'')+button('确认取砖','commit','primary',!draft)+button('取消选择','cancel','quiet')+'</div>'+
 '<aside class="glz-mobile-dock" aria-label="取砖快捷操作"><div><b>'+name(selection.color)+'</b><small>'+(draft?'已核对去向':'请选图案行')+'</small></div>'+button('看图案行','jump','quiet')+button('确认本步','dock','primary',!draft)+'</aside>';
}
function matchResult(s){
 return panel('花砖结算','本局已完成',(s.endReason==='wall-row'?'':'<p class="compact">袋与弃置区无砖可抽，按本机防止卡住规则停止；这不是官方正常获胜条件。</p>')+'<div class="ranking">'+s.ranking.map(r=>'<article class="'+(r.winner?'winner':'')+'"><div><b>'+(r.winner?'胜出 · ':'')+h(data.players[r.seat].name)+'</b><small>轮末 '+r.points+' · 横行 '+r.rows+'×2 · 竖列 '+r.cols+'×7 · 同色 '+r.colors+'×10</small></div><strong>'+r.total+' 分</strong></article>').join('')+'</div>'+button(data.players[data.seat].again?'取消再玩确认':'同桌再玩','again','primary')+' <a class="button" href="/">回试玩大厅</a><p class="compact">'+data.players.filter(p=>p.again).length+' / '+data.players.length+' 席同意再玩。</p>');
}
function recent(s){
 if(!s.roundResult)return '';
 const rr=s.roundResult,history=s.rounds??[rr],seat=focusSeat??data.seat;
 const lines='<div class="glz-ledger" data-rounds="'+history.length+'">'+history.map(rec=>{
  const p=rec.seats[seat],placed=p.placed.map(x=>'<li>第 '+(x.row+1)+' 行第 '+(x.col+1)+' 列 · '+name(x.color)+' +'+x.gain+'（'+(x.isolated?'孤砖 1':(x.horizontal?'横向 '+x.horizontal:'')+(x.horizontal&&x.vertical?' ＋ ':'')+(x.vertical?'竖向 '+x.vertical:''))+'）</li>').join('');
  return '<section data-log-round="'+rec.round+'" data-log-after="'+p.after+'"><b>第 '+rec.round+' 轮 · '+p.before+' → '+p.after+' 分</b>'+
   (placed?'<ul>'+placed+'</ul>':'<p>没有新砖上墙。</p>')+
   (p.blocked?.length?'<p>'+p.blocked.length+' 行无位，整行落地。</p>':'')+
   '<small>地板应扣 '+p.penalty+'，实际扣 '+p.deducted+'；下一轮先手标记位：'+h(data.players[rec.nextStarter].name)+'</small></section>';
 }).join('')+'</div>';
 return '<details class="rules glz-recap" '+(s.phase==='finished'?'open':'')+'><summary>查看铺墙与计分记录</summary>'+(s.phase==='finished'?selectSeat():'')+
  (s.trimmedRounds?'<p class="compact">保留最近24轮，更早 '+s.trimmedRounds+' 轮已归档到分数。</p>':'')+lines+'</details>';
}
function play(){
 const s=data.game,seat=focusSeat??data.seat,tiling=s.stage==='tiling',active=s.phase==='playing'&&(tiling?data.legal.some(a=>a.kind==='wall'):s.turn===data.seat);
 const ev=s.last?.kind==='wall'?h(data.players[s.last.seat].name)+' 铺了'+name(s.last.color)+'，得 '+s.last.gain+' 分。':s.last?h(data.players[s.last.seat].name)+' 从'+sourceName(s.last.source)+'拿了 '+s.last.takes+' 块'+name(s.last.color)+'。'+(s.last.marker?' 下轮先手已领取。':''):'选工厂盘或中央的一种颜色。';
 return '<div class="game-hero"><div><p class="eyebrow">房间 '+data.code+' · 第 '+data.match+' 局 · 非官方</p><h1>五彩釉坊</h1></div><strong data-round="'+s.round+'" data-stage="'+s.stage+'">第 '+s.round+' 轮 · '+(s.variant==='gray'?'灰墙':'彩墙')+'</strong></div>'+seats()+
 '<div class="turn" role="status" data-sequence="'+s.sequence+'"><strong>'+(s.phase==='finished'?'比赛已结束':tiling?(active?'轮到你：选择灰墙砖位':'等其他席铺墙'):active?'轮到你：取一组花砖':'等待 '+h(data.players[s.turn].name))+'</strong><span>'+ev+'</span></div>'+
 (s.phase==='finished'?matchResult(s):'<div class="glz-game">'+(tiling?panel('本轮铺墙','灰色墙面', '<p>每席各自选格，从上方满行开始。没有合法格的整行自动落地。</p>','glz-market'):panel('工厂与中央','① 同源整色取砖',source(s.center,'center',active,s.markerOwner===null)+'<div class="glz-factories">'+s.factories.map((f,i)=>source(f,i,active)).join('')+'</div>','glz-market'))+
 panel('图案行、墙面与地板','② 选择一行',selectSeat()+board(s,seat,active)+chooser(s,active),'glz-board-panel')+'</div>')+recent(s)+rules();
}
function render(){
 const before=document.activeElement?.dataset?.op;
 document.documentElement.dataset.motion=quiet?'low':'normal';
 app.innerHTML=head()+'<main><p id="notice" role="status" aria-live="polite"></p>'+(data?(data.game?play():waiting()):entry())+'</main><footer>五彩釉坊 · 基础版规则复现 · 非官方 · 原创视觉</footer>';
 announce();
 if(before){const preserved=[...app.querySelectorAll('button[data-op]')].find(x=>x.dataset.op===before&&!x.disabled&&x.getClientRects().length);if(preserved)preserved.focus({preventScroll:true});}
}
async function act(op,body){
 if(busy)return;const ticket=snapshots.capture();busy=true;error='';announce();
 try{const x=await req(roomPath()+'/'+op,{revision:data.revision,match:data.match,round:data.game?.round,...body});accept(x,ticket);}
 catch(e){if(snapshots.isCurrent(ticket)){error=e.message;announce();}}
 finally{busy=false;poll();}
}
app.addEventListener('click',async e=>{
 const btn=e.target.closest('button[data-op]');if(!btn||btn.disabled)return;
 const [op,a,b]=btn.dataset.op.split(':');
 if(op==='motion'){quiet=!quiet;localStorage.setItem('glaze-study:motion',quiet?'low':'normal');render();return;}
 if(op==='jump'){const el=q('#glz-board');el?.focus({preventScroll:true});el?.scrollIntoView({block:'center',behavior:quiet?'instant':'smooth'});return;}
 if(op==='copy'){
 try{await navigator.clipboard.writeText(location.href);status='邀请链接已复制。';}
 catch{status='无法自动复制，请复制地址栏的房间链接。';}announce();return;}
 if(op==='start')return act(op,{firstSeat});
 if(op==='ready')return act(op,{ready:!data.players[data.seat].ready});
 if(op==='again')return act(op,{ready:!data.players[data.seat].again});
 if(op==='view'){focusSeat=Number(a);render();return;}
 if(op==='draft'){focusSeat=data.seat;selection={kind:'draft',source:a==='center'?a:Number(a),color:b};render();return;}
 if(op==='wall'){selection={kind:'wall',row:Number(a),col:Number(b)};focusSeat=data.seat;render();return;}
 if(op==='row'&&selection){selection.row=Number(a);render();return;}
 if(op==='floor'&&selection){selection.row=null;render();return;}
 if(['commit','dock'].includes(op)&&selection)return act('act',{action:selection});
 if(op==='cancel'){selection=null;render();}
});
app.addEventListener('change',e=>{if(e.target.id==='starter')firstSeat=Number(e.target.value);});
app.addEventListener('submit',async e=>{
 if(!['create','join'].includes(e.target.id))return;e.preventDefault();if(busy)return;
 const f=new FormData(e.target),name=f.get('name');busy=true;error='';announce();
 try{const x=e.target.id==='create'?await req(api,{name,capacity:Number(f.get('capacity')),botLevel:f.get('botLevel'),variant:f.get('variant'),mode:e.submitter?.value||'solo'}):await req(api+'/'+String(f.get('code')).trim().toUpperCase()+'/join',{name});setRoom(x);}
 catch(e){error=e.message;announce();}
 finally{busy=false;}
});
render();
if(token&&code){busy=true;try{setRoom(await req(roomPath()));}catch(e){if([401,404].includes(e.status)){sessionStorage.removeItem('glaze-study:'+code);token=null;}error=e.message;announce();}finally{busy=false;}poll();}
