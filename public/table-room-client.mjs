import {gameRoomCode} from './room-entry-code.mjs';
import {tableSessions,rememberTableSession,forgetTableSession,tableOverviewSnapshot} from './table-entry.mjs?v=1.0.0';
// Shared, authenticated friend rooms. Credentials never enter a URL or share text.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={splendor:'璀璨宝石','exploding-kittens':'拆弹猫'};
export function returnToEntrance(game){if(new URLSearchParams(location.search).get('embed')==='1'&&window.parent&&window.parent!==window)window.parent.postMessage({type:'table-room-exit',game},location.origin);else location.assign('/'+game+'?new=1');}
export function createClient(options){return new RoomClient(options);}
export class RoomClient{
 constructor(options){this.options=options;this.kind=options.game;this.endpoint='/api/table-rooms/'+this.kind;this.key='table.rooms.'+this.kind+'.v1';this.opened=false;this.room=null;this.token=null;this.timer=null;this.busy=false;this.connected=false;this.lastRendered=-1;this.serial=0;this.blocked=false;}
 root(){return document.querySelector(this.options.root||'#app');}
 sessions(){return Object.fromEntries(tableSessions(this.kind).map(s=>[s.code,s]));}
 keep(code,token){try{rememberTableSession(this.kind,{code,token,name:this.room?.seats.find(p=>p.id===this.room.myId)?.name||'',at:Date.now()});}catch{this.notify('浏览器无法保存席位凭据，请保持此页面打开。');}}
 notify(message){if(this.options.notify)this.options.notify(message);else{const el=document.querySelector('#room-message');if(el)el.textContent=message;}}
 async request(path,body,token=this.token){const r=await fetch(this.endpoint+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});let data;try{data=await r.json();}catch{throw Error('服务返回异常，请稍后重连。');}if(!r.ok){const e=Error(data.error||'请求未成功');e.status=r.status;throw e;}return data;}
 shareURL(){return location.origin+'/?room='+encodeURIComponent(this.room.roomHub?.number??this.room.code);}
 seatRow(p){const r=this.room,host=r.host===r.myId;return `<article data-room-seat="${esc(p.id)}"><span class="room-seat-symbol">${p.ai?'◇':'●'}</span><div class="room-seat-name"><b>${esc(p.name)}</b><small>${p.id===r.host?'房主':p.ai?'电脑':p.ready?'已准备':'未准备'}${p.id===r.myId?' · 你':''}</small></div><span class="room-seat-actions">${host&&r.membership?.canKick&&!r.game&&p.id!==r.myId?`<button data-kick-seat="${esc(p.id)}">移除</button>`:''}${!host&&p.id===r.myId&&r.membership?.lobby?`<button data-ready-seat="${esc(p.id)}">${p.ready?'取消准备':'准备'}</button>`:''}</span></article>`;}
 bar(){if(!this.room)return'';return `<section class="friend-bar" aria-label="好友房信息"><div><span class="online-dot ${this.connected?'connected':''}"></span><b>${this.room.roomHub?.number??this.room.code}</b><small id="connection-status" role="status">${this.busy?'提交中…':this.connected?'':'连接中断，正在重连'}</small></div><div><button id="room-copy">复制邀请</button>${!this.options.tableReplay&&this.room.host===this.room.myId&&this.room.game?.phase==='finished'?'<button '+(this.room.membership?.canStart===false?'disabled':'')+' id="room-rematch">开始</button>':''}${this.room.membership?.away?'<button id="room-resume-seat">接回操作</button>':''}<button id="room-leave">退出房间</button>${this.room.host===this.room.myId?'<button id="room-close" class="room-danger">解散</button>':''}</div></section>${!this.options.tableReplay&&this.room.game?.phase==='finished'?'<div class="room-seats room-finished-seats">'+this.room.seats.map(p=>this.seatRow(p)).join('')+'</div>':''}`;}
 bindBar(){const root=this.root();root.querySelectorAll('[data-ready-seat]').forEach(b=>b.addEventListener('click',()=>this.write('ready',{ready:!this.room.seats.find(p=>p.id===this.room.myId)?.ready})));root.querySelector('#room-finished-ready')?.addEventListener('click',()=>this.write('ready',{ready:!this.room.seats.find(p=>p.id===this.room.myId)?.ready}));root.querySelector('#room-copy')?.addEventListener('click',()=>this.copy());root.querySelector('#room-leave')?.addEventListener('click',()=>this.exitRoom());root.querySelector('#room-resume-seat')?.addEventListener('click',()=>this.write('resume'));root.querySelector('#room-close')?.addEventListener('click',()=>{if(confirm('确定解散此好友房？所有玩家将无法继续这间房的对局。'))this.write('close');});root.querySelector('#room-rematch')?.addEventListener('click',()=>{if(confirm('所有席位保留，开始全新的一局？'))this.write('rematch');});}
 async copy(){const url=this.shareURL();try{await navigator.clipboard.writeText(url);this.notify('邀请链接已复制，只含房间号，不含席位凭据。');}catch{this.notify('请复制邀请链接：'+url);}}
 openFromURL(search){const params=new URLSearchParams(search),code=params.get('room');return this.open(code?code.trim().toUpperCase():'');}
 async open(code=''){
  this.stop();window.addEventListener('board-room-seat-refresh',this.refreshLobby);const generation=this.serial;this.opened=true;this.blocked=false;this.connected=false;this.room=null;this.token=null;this.lastRendered=-1;this.busy=false;this.options.onOpen?.();this.root().className='room-entry';
  this.embeddedRoom=Boolean(code&&new URLSearchParams(location.search).get('embed')==='1'&&window.parent!==window);
  if(this.embeddedRoom)this.renderOpening(code);
  const saved=this.sessions();if(code&&saved[code]){this.token=saved[code].token;try{const data=await this.request('/'+code);if(generation!==this.serial||!this.opened)return;this.accept(data,true);this.pollSoon();return;}catch(e){if(generation!==this.serial||!this.opened)return;if(this.embeddedRoom){this.renderOpening(code,e.message);return;}this.notify('恢复席位失败：'+e.message);}}
  if(this.embeddedRoom){this.renderOpening(code,'未找到此房间的席位。');return;}
  this.renderEntry(code);
 }
 renderOpening(code,error=''){
  const root=this.root();
  root.className='room-entry';
  root.innerHTML='<section class="table-open-status" role="status"></section>';
  const status=root.firstElementChild;
  status.textContent=error||'正在进入牌桌…';
  if(!error)return;
  const buttons=document.createElement('div');
  const retry=document.createElement('button'),back=document.createElement('button');
  retry.textContent='重试';retry.onclick=()=>this.open(code);
  back.textContent='返回游戏入口';back.onclick=()=>returnToEntrance(this.kind);
  buttons.append(retry,back);status.append(buttons);
 }
 renderEntry(code=''){
  const saved=this.sessions(),nickname=(()=>{try{return localStorage.getItem('board-player-name')||'你';}catch{return'你';}})();
  this.root().innerHTML=`<section class="room-welcome"><span class="room-eyebrow">PLAY TOGETHER</span><h1>${names[this.kind]}</h1><p>邀请好友，同桌开局。</p><label for="room-name">你的昵称</label><input id="room-name" maxlength="24" value="${esc(nickname)}" autocomplete="nickname"><div class="room-entry-actions"><button id="room-create" class="primary">创建房间</button><span>或输入朋友的房间号</span><form id="room-join-form"><input id="room-code" maxlength="10" placeholder="六位数字房号" value="${esc(code)}" autocapitalize="characters" autocomplete="off" aria-label="好友房间码"><button type="submit">加入</button></form></div><p id="room-message" role="status"></p>${Object.keys(saved).length?`<h3>恢复最近的席位</h3><div class="recent-rooms">${Object.entries(saved).sort((a,b)=>b[1].at-a[1].at).slice(0,8).map(([id,v])=>`<button data-resume-room="${esc(id)}">${esc(id)} <small>${esc(v.name||'原席位')}</small></button>`).join('')}</div>`:''}</section>`;
  document.querySelector('#room-create').onclick=()=>this.join('',document.querySelector('#room-name').value);
  document.querySelector('#room-join-form').onsubmit=e=>{e.preventDefault();this.join(document.querySelector('#room-code').value.trim().toUpperCase(),document.querySelector('#room-name').value);};
  this.root().querySelectorAll('[data-resume-room]').forEach(b=>b.onclick=()=>this.open(b.dataset.resumeRoom));
 }
 async join(code,name){if(this.busy)return;const generation=this.serial;this.busy=true;this.notify('正在连接…');try{if(code)code=await gameRoomCode(code,this.kind);if(generation!==this.serial||!this.opened)return;const saved=this.sessions()[code];if(code&&saved){const resumed=await this.request('/'+code,null,saved.token);if(generation!==this.serial||!this.opened)return;this.token=saved.token;this.accept(resumed,true);}else{const data=await this.request(code?'/'+code+'/join':'',{name},null);if(generation!==this.serial||!this.opened)return;this.token=data.token;this.room=data;this.keep(data.code,data.token);this.accept(data,true);}history.replaceState(null,'',location.pathname+'?room='+this.room.code);this.pollSoon();}catch(e){if(generation===this.serial)this.notify(e.message);}finally{if(generation===this.serial){this.busy=false;this.updateStatus();}}}
 accept(data,force=false){if(!this.opened)return;if(this.room?.code===data.code&&Number.isFinite(this.room.version)&&Number.isFinite(data.version)&&data.version<this.room.version)return;if(data.closed){this.notify('房间已解散。');this.leave();return;}this.connected=true;this.room=data;if(!this.options.managesOverview&&window.parent&&window.parent!==window&&data.game)window.parent.postMessage({kind:'table-public-overview',room:tableOverviewSnapshot(data,this.kind)},location.origin);if(data.version!==this.lastRendered||force){this.lastRendered=data.version;if(data.game)this.options.onView(data.game,data.myId,data);else if(this.embeddedRoom)this.renderOpening(data.code);else this.renderLobby();}this.updateStatus();}
 renderLobby(){
  const r=this.room,host=r.host===r.myId,max=this.kind==='splendor'?4:5;
  this.root().className='room-entry';this.root().innerHTML=this.bar()+`<section class="room-welcome"><span class="room-eyebrow">WAITING FOR FRIENDS</span><h1>这桌还差你。</h1><p>复制邀请，分享给好友。${host?'等大家坐好，由你开始。':'等房主开始后，将自动进入牌桌。'}</p><div class="room-seats">${r.seats.map(p=>this.seatRow(p)).join('')}${Array.from({length:max-r.seats.length},()=>'<article class="empty-seat"><span>＋</span><b>等待朋友</b><small>分享上方邀请链接</small></article>').join('')}</div>${host?`<div class="room-entry-actions"><button id="room-start" class="primary" ${r.seats.length>=2&&r.membership?.canStart!==false?'':'disabled'}>开始对局 · ${r.seats.length}人</button><div>${r.seats.length<max?'<button id="room-add-ai">补1位电脑</button>':''}</div></div>`:''}<p id="room-message" role="status"></p><small class="room-note">开局后退出会保留原席位；返回此浏览器可接回操作。</small></section>`;
  if(this.kind==='exploding-kittens'){
   this.root().querySelector('.room-seats')?.insertAdjacentHTML?.('afterend',`<label class="variant-checkbox"><input id="room-swap-rule" type="checkbox" ${r.rules?.swap?'checked':''} ${host?'':'disabled'}>交换整手牌 ×2</label><label class="variant-checkbox"><input id="room-seer-rule" type="checkbox" ${r.rules?.seer?'checked':''} ${host?'':'disabled'}>先知 ×2 · 查看下一张炸弹位置</label><label class="variant-checkbox"><input id="room-reverse-rule" type="checkbox" ${r.rules?.reverse?'checked':''} ${host?'':'disabled'}>转向 ×2 · 反转行动顺序</label>`);
   this.root().querySelector('#room-swap-rule')?.addEventListener('change',e=>this.write('configure',{rules:{swap:e.target.checked,seer:!!r.rules?.seer,reverse:!!r.rules?.reverse}}));
  }
  this.root().querySelector('#room-reverse-rule')?.addEventListener('change',e=>this.write('configure',{rules:{swap:!!r.rules?.swap,seer:!!r.rules?.seer,reverse:e.target.checked}}));
  this.root().querySelector('#room-seer-rule')?.addEventListener('change',e=>this.write('configure',{rules:{swap:!!r.rules?.swap,seer:e.target.checked,reverse:!!r.rules?.reverse}}));
  this.root().querySelector('#room-ready')?.addEventListener('click',()=>this.write('ready',{ready:!r.seats.find(p=>p.id===r.myId)?.ready}));this.root().querySelectorAll('[data-kick-seat]').forEach(b=>b.addEventListener('click',()=>this.write('kick',{playerId:b.dataset.kickSeat})));this.bindBar();document.querySelector('#room-start')?.addEventListener('click',()=>this.write('start'));document.querySelector('#room-add-ai')?.addEventListener('click',()=>this.write('configure',{addAI:true}));document.querySelector('#room-remove-ai')?.addEventListener('click',()=>this.write('configure',{removeAI:true}));
 }
 updateStatus(){const el=document.querySelector('#connection-status');if(el)el.textContent=this.busy?'提交中…':this.connected?'':'连接中断，正在重连';}
 async write(op,extra={}){
  if(this.busy||!this.room)return false;if(!this.connected){this.notify('连接中断，请等待重连，不会先行扣牌或资源。');return false;}
  this.busy=true;this.updateStatus();const generation=this.serial,code=this.room.code,requestId=crypto.randomUUID(),version=this.room.version;try{const data=await this.request('/'+this.room.code+'/'+op,{...extra,version,requestId});if(generation!==this.serial||!this.opened||this.room?.code!==code)return false;this.accept(data,true);return true;}catch(e){if(generation!==this.serial||!this.opened)return false;this.notify(e.status===409?'操作冲突，正在同步；请根据新局面重新选择。':e.message+'；操作结果以服务器同步为准。');try{const updated=await this.request('/'+code);if(generation===this.serial&&this.room?.code===code)this.accept(updated,true);}catch{if(generation===this.serial)this.connected=false;}return false;}finally{if(generation===this.serial){this.busy=false;this.updateStatus();}}
 }
 async action(action){if(this.room?.membership?.away){this.notify('席位正在托管，请先接回操作。');return false;}return this.write('action',{action});}
 refreshLobby=()=>{clearTimeout(this.timer);void this.poll();};
 pollSoon(){
  clearTimeout(this.timer);
  if(!this.opened||!this.room||this.blocked)return;
  const activeDelay=this.options.activePollMs??(this.kind==='exploding-kittens'?400:1400);
  const delay=document.hidden?5000:this.room.game?.phase==='playing'?activeDelay:1400;
  this.timer=setTimeout(()=>this.poll(),delay);
 }
 async poll(){if(!this.opened||!this.room)return;if(this.busy){this.pollSoon();return;}const serial=this.serial;try{const r=await this.request('/'+this.room.code);if(serial===this.serial)this.accept(r);}catch(e){if(serial===this.serial){this.connected=false;this.updateStatus();if(e.status===401||e.status===403||e.status===404){this.blocked=true;this.stop();if(this.embeddedRoom&&!this.room.game)this.renderOpening(this.room.code,e.message);else this.notify(e.message+'；原本机存档未受影响。');}}}this.pollSoon();}
 stop(){window.removeEventListener('board-room-seat-refresh',this.refreshLobby);clearTimeout(this.timer);this.timer=null;this.serial++;}
 async exitRoom(){
  if(this.busy||!this.room)return;
  const generation=this.serial,{code,version}=this.room;
  this.busy=true;
  try{
   const result=await this.request('/'+code+'/leave',{version,requestId:crypto.randomUUID()});
   if(generation!==this.serial||this.room?.code!==code)return;
   if(!result.returnable)try{forgetTableSession(this.kind,code);}catch{}
   this.leave();
  }catch(e){
   if(generation!==this.serial)return;
   this.notify(e.message);
   try{const data=await this.request('/'+code);if(generation===this.serial&&this.room?.code===code)this.accept(data,true);}catch{}
  }finally{if(generation===this.serial)this.busy=false;}
 }
 leave(){this.stop();this.opened=false;this.room=null;this.token=null;this.connected=false;this.busy=false;this.lastRendered=-1;if(new URLSearchParams(location.search).get('embed')==='1'&&window.parent&&window.parent!==window){window.parent.postMessage({type:'table-room-exit',game:this.kind},location.origin);return;}history.replaceState(null,'',location.pathname);this.options.onExit?.();}
}
