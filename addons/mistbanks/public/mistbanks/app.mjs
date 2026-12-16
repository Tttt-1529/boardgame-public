import {ROWS,COLS,STOCK} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),storage='mistbanks/v1';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,preview=null,mode='walk';
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const A=()=>snapshot?.game?.legal??[];
const set=(s='')=>{status.textContent=s;};
const SYNC='暂未同步，正在重试…';
const valid=x=>x&&typeof x.code==='string'&&typeof x.token==='string'&&/^[A-Z2-9]{6}$/.test(x.code)&&/^[a-f0-9]{48}$/.test(x.token);
const roomKey=code=>storage+'/desk/'+code, chosen=storage+'/tab', cap=5;
const inMemory=new Map();
function readJson(k){
 try{return JSON.parse(localStorage.getItem(k));}catch{return null;}
}
function listDesks(){
 const found=new Map(inMemory);
 try{
  const prefix=roomKey('');
  for(const k of Object.keys(localStorage)){
   if(!k.startsWith(prefix))continue;
   const record=readJson(k);
   if(valid(record)&&roomKey(record.code)===k)found.set(record.code,record);
  }
 }catch{}
 return [...found.values()].sort((a,b)=>(b.time||0)-(a.time||0)||a.code.localeCompare(b.code));
}
function choose(code){try{sessionStorage.setItem(chosen,code??'-');}catch{}}
function readChoice(){try{return sessionStorage.getItem(chosen);}catch{return null;}}
function keep(t,time=Date.now()){
 const record={code:t.code,token:t.token,time};
 try{localStorage.setItem(roomKey(t.code),JSON.stringify(record));inMemory.delete(t.code);return true;}
 catch{inMemory.set(t.code,record);return false;}
}
function migrateDesks(){
 const old=readJson(storage);
 if(!Array.isArray(old?.rooms))return null;
 let all=true;
 const eligible=old.rooms.filter(valid);
 for(let j=0;j<eligible.length;j++){
  const t=eligible[j];
  if(!valid(readJson(roomKey(t.code)))&&!keep(t,eligible.length-j))all=false;
 }
 if(all){try{localStorage.removeItem(storage);}catch{}}
 return typeof old.current==='string'?old.current:null;
}
function assign(v){if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;snapshot=v;draw();}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;mode='walk';choose(null);set();draw();
}
function forget(code,token){
 const item=readJson(roomKey(code));
 if(token&&valid(item)&&item.token!==token)return;
 try{localStorage.removeItem(roomKey(code));}catch{}
 inMemory.delete(code);if(readChoice()===code)choose(null);
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/mistbanks/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-Mistbanks-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const hero='<section class="hero"><div><p class="eyebrow">MISTBANKS · TWO COURIERS</p><h1>雾汐渡线</h1><p>先抵达对岸。走一格、铺一道闸，或者找时机转动自己的旧闸。两岸再险，都得替另一位渡者留一条路。</p></div><img src="/mistbanks/mark.svg" alt=""></section>';
function recoverDesks(items){
 return items.length?'<section class="card saved"><h2>恢复本机原座</h2><p>返回入口不会退出已入座的房间。每个标签页可保持不同牌桌。</p>'+
  items.map(t=>'<div class="flex" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+
  (items.length>=cap?'<p>已存 '+items.length+' 个席位，忘记一个再创建或加入。</p>':'')+'</section>':'';
}
function homes(){
 const items=listDesks(),dis=items.length>=cap?'disabled':'';
 return hero+'<div id="known-desks">'+recoverDesks(items)+'</div><div class="rooms"><section class="card"><form id="create"><h2>创建双人桌</h2><label>你的昵称<input name="name" type="text" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+dis+'>创建房间</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号入座</h2><label>六位房号<input name="code" minlength="6" maxlength="6" required autocomplete="off" autocapitalize="characters"></label><label>你的昵称<input name="name" type="text" maxlength="18" required autocomplete="nickname"></label><button '+dis+'>加入房间</button></form></section></div>'+
 '<section class="card facts"><h2>航前看三步</h2>'+help()+'</section>';
}
function updateDesks(){
 const host=$('#known-desks');if(!host)return;
 const items=listDesks();host.innerHTML=recoverDesks(items);
 for(const button of stage.querySelectorAll('#create button,#join button'))button.disabled=items.length>=cap;
}
window.addEventListener('storage',event=>{if(!event.key||event.key.startsWith(roomKey('')))updateDesks();});
function help(){return '<p>每手只选一项：移动、铺闸，或把自己已铺的闸原位转九十度（每人全局限一次）。闸占两条相邻边，不能相交、重叠或封死任一方的到岸路线。</p><p>平时横竖走。正面遇对手且中间没闸时，可以直跃；对手身后是闸或盘边，只能从对手旁边通得过的一侧斜绕。不把“到岸最短”提示当成战术算分：提示不计临时棋子和跳痕。</p><p>先到对岸任一格获胜。完全相同局面和轮次第三次出现，或到 160 手无人过岸，判和。</p>';}
function waiting(){
 const h=snapshot.host,p=snapshot.players[snapshot.seat];
 return hero+'<section class="card" id="waiting" data-rev="'+snapshot.rev+'"><h2>房间 <span class="code">'+snapshot.code+'</span></h2><p>另一位渡者输入这个房号。两席就绪后，由房主开始。</p><ul>'+snapshot.players.map(q=>'<li>'+e(q.name)+' · '+(q.ready?'已就绪':'未就绪')+'</li>').join('')+'</ul>'+
 (h?'<button class="prime" data-room="start" '+(snapshot.players.length===2&&snapshot.players.every(q=>q.ready)?'':'disabled')+'>开始本局</button>':'<button data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+'</section>';
}
const route=(cells)=>cells.map(p=>(p%COLS+.5)+','+(Math.floor(p/COLS)+.5)).join(' ');
const zh={walk:'走格',h:'铺横闸',v:'铺竖闸',pivot:'转自己的闸'};
const side=['南岸渡者','北岸渡者'];
const coast=['北岸','南岸'];
const b=(x,y)=>'<button class="prime" type="button" data-submit="'+A().indexOf(x)+'">'+e(y)+'</button>';
function line(g,ghost=false){
 const x=g.x,y=g.y;
 return '<line x1="'+(g.o==='h'?x+.08:x+1)+'" y1="'+(g.o==='h'?y+1:y+.08)+'" x2="'+(g.o==='h'?x+1.92:x+1)+'" y2="'+(g.o==='h'?y+1:y+1.92)+'" class="wall '+(g.seat===0?'south':'north')+(ghost?' ghost':'')+'" />';
}
const elig=(p,actions)=>actions.some(z=>z.kind==='cross'?z.to===p:z.y*COLS+z.x===p);
function canvas(g,a){
 const actions=mode==='walk'?A().filter(z=>z.kind==='cross'):mode==='pivot'?A().filter(z=>z.kind==='turn'):A().filter(z=>z.kind==='gate'&&z.o===mode);
 const trace=g.shortest;
 const trap=(mode!=='walk'&&a)?{...a,seat:snapshot.seat}:null;
 const same=g.last?.kind==='cross'?g.last.to:-1;
 return '<section class="island"><div class="grid" role="group" aria-label="九行七列水路棋盘" id="water">'+Array.from({length:ROWS*COLS},(_,i)=>{
  const y=Math.floor(i/COLS),x=i%COLS,s=g.positions.indexOf(i),works=elig(i,actions);
  const ghost=mode!=='walk'&&a&&a.y===y&&a.x===x;
  return '<button type="button" data-square="'+i+'" aria-label="第 '+(y+1)+' 行第 '+(x+1)+' 列'+(s>=0?' · '+side[s]:'')+(works&&mode!=='walk'?' · 可在此试闸':'')+'" '+(!works?'disabled':'')+' class="square '+(y===0?'topbank':y===ROWS-1?'bottombank':(x+y)%2?'riffle':'water')+(ghost?' preview':'')+(same===i?' landed':'')+'">'+(s>=0?'<span aria-hidden="true" class="pawn p'+s+'">'+(s===0?'●':'◆')+'</span>':works?'<span aria-hidden="true" class="target">'+(mode==='walk'?'·':'+')+'</span>':'')+'</button>';
 }).join('')+'</div><svg class="barriers" viewBox="0 0 '+COLS+' '+ROWS+'" preserveAspectRatio="none" aria-hidden="true">'+
 '<polyline points="'+route(trace[0]??[])+'" class="beam south"/><polyline points="'+route(trace[1]??[])+'" class="beam north"/>'+
 g.walls.filter(w=>!(trap?.kind==='turn'&&trap.x===w.x&&trap.y===w.y)).map(w=>line(w)).join('')+(trap?line(trap,true):'')+'</svg></section>';
}
const matches=(x,p)=>p&&x.kind===p.kind&&x.o===p.o&&x.x===p.x&&x.y===p.y;
function boardGame(g){
 const stageActs=A(),a=stageActs.find(x=>matches(x,preview)),mine=g.active===snapshot.seat, f=g.finish;
 const now=g.shortest.map(path=>path?path.length-1:null),num=x=>x===null?'无路':String(x);
 const caption=f?(f.winner===null?(f.reason==='echo'?'三次相同局面 · 和局':'达到手数上限 · 和局'):e(g.players[f.winner].name)+' 已渡到对岸'):(mine?'轮到你：选一步':'等待 '+e(g.players[g.active].name));
 const choices=Object.keys(zh).filter(m=>m==='walk'?stageActs.some(x=>x.kind==='cross'):m==='pivot'?stageActs.some(x=>x.kind==='turn'):stageActs.some(x=>x.kind==='gate'&&x.o===m));
 const last=g.last;
 const lastText=last?e(g.players[last.seat].name)+' '+(last.kind==='cross'?({step:'走格',jump:'越过对手',bend:'侧绕对手'}[last.via]):last.kind==='turn'?'原位转闸':'铺下一道新闸'):'本局从桥栏皆空开始';
 return '<section id="table" data-rev="'+snapshot.rev+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'"><header class="top"><div><p class="eyebrow">MISTBANKS · 房间 '+snapshot.code+'</p><h1>雾汐渡线</h1></div><small>第 '+snapshot.match+' 局 · '+g.n+' 手</small></header>'+
 '<div class="stats">'+g.players.map((p,i)=>'<section class="card side s'+i+'"><h2>'+e(p.name)+(i===snapshot.seat?'（你）':'')+'</h2><p>赴'+coast[i]+' · 余闸 '+p.stock+' / '+STOCK+'</p><p>原位转闸：'+(p.hinge?'仍可用':'用过了')+'</p><b>到岸最短 '+num(now[i])+' 格</b></section>').join('')+'</div>'+
 '<div class="duet"><div><div class="shore south">北岸终点 · 南岸渡者从这里离开</div>'+canvas(g,a)+'<div class="shore north">南岸终点 · 北岸渡者从这里离开</div></div>'+
 '<section class="card bridge '+(f?'end':'')+'"><p class="eyebrow">ACTION LOG · '+lastText+'</p><h2>'+caption+'</h2>'+
 (f?'<button class="prime" data-room="again">'+(snapshot.players[snapshot.seat].again?'已准备再开 · 可取消':'准备再开一局')+'</button>':
 ('<div class="flex">'+choices.map(m=>'<button data-mode="'+m+'" aria-pressed="'+(m===mode)+'">'+zh[m]+'</button>').join('')+'</div>'+
 (a?'<div class="estimate" aria-live="polite"><p>若提交此闸：</p>'+a.d.map((n,i)=>'<p>'+e(g.players[i].name)+' 到岸 '+num(now[i])+' → <b>'+n+' 格</b></p>').join('')+b(a,a.kind==='turn'?'确认转闸':'确认铺闸')+'<button data-clear>取消预览</button></div>':
 '<p class="muted">'+(!mine?'双方的最短地形路径均以浅线标出。':mode==='walk'?'点棋盘中高亮的格子移动。':mode==='pivot'?'点现有闸对应的左上角格，预览转闸。':'点两格乘两格左上角作为铺闸锚点，先预览，再确认。')+'</p>')))+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div></section>';
}

function draw(){
 $('#exit').hidden=!snapshot;
 const focus=document.activeElement, focusCell=focus?.dataset?.square;
 stage.innerHTML=snapshot?(snapshot.game?boardGame(snapshot.game):waiting()):homes();
 if(focusCell!==undefined)stage.querySelector('[data-square="'+focusCell+'"]:not(:disabled)')?.focus({preventScroll:true});
}
stage.addEventListener('submit',async ev=>{
 ev.preventDefault();if(locked)return;locked=true;const stamp=epoch,f=new FormData(ev.target),joining=ev.target.id==='join';
 const run=async()=>{
  if(stamp!==epoch)return;
  const items=listDesks(),code=String(f.get('code')??'').trim().toUpperCase();
  const existing=joining&&items.find(t=>t.code===code);
  if(existing){seat=existing;choose(seat.code);keep(seat);set();poll();return;}
  if(items.length>=cap){updateDesks();set('请先忘记一个不用的旧席位。');return;}
  const v=await call(joining?'/'+code+'/join':'',{name:f.get('name')});
  const t={code:v.code,token:v.token},stored=keep(t);
  if(stamp!==epoch)return;
  seat=t;choose(t.code);assign(v);set(stored?'':'浏览器不允许保存座位；请不要关闭此标签页。');
 };
 try{if(navigator.locks)await navigator.locks.request(storage+'/seat-cap',run);else await run();}
 catch(err){if(stamp===epoch)set(err.message);}
 finally{if(stamp===epoch)locked=false;}
});
async function send(op,extras){
 if(locked||!snapshot||!seat)return;locked=true;const stamp=epoch,old=snapshot;
 try{
  const v=await call(withRoom('/'+op),{rev:old.rev,match:old.match,...extras});
  if(stamp===epoch){preview=null;mode='walk';assign(v);set();}
 }catch(err){if(stamp===epoch){set(err.message);if(err.status===409)await poll();}}
 finally{if(stamp===epoch)locked=false;}
}

stage.addEventListener('click',ev=>{
 const hit=ev.target.closest('button');if(!hit||locked)return;
 if(hit.dataset.resume){
  const token=listDesks().find(t=>t.code===hit.dataset.resume);
  if(token){seat=token;choose(token.code);keep(token);set();poll();}return;
 }
 if(hit.dataset.forget){
  if(window.confirm('忘记 '+hit.dataset.forget+' 的本机凭证？这不会踢人，但此浏览器将不能恢复席位。')){forget(hit.dataset.forget);updateDesks();}return;
 }
 if(hit.dataset.mode){mode=hit.dataset.mode;preview=null;draw();return;}
 if(hit.dataset.clear!==undefined){preview=null;draw();return;}
 if(hit.dataset.square!==undefined){
  const p=Number(hit.dataset.square);
  if(mode==='walk'){const a=A().find(x=>x.kind==='cross'&&x.to===p);if(a)send('act',{action:a});return;}
  preview=A().find(x=>(mode==='pivot'?x.kind==='turn':x.kind==='gate'&&x.o===mode)&&x.y*COLS+x.x===p)??null;draw();return;
 }
 if(hit.dataset.submit!==undefined){const a=A()[Number(hit.dataset.submit)];if(a){const {d,...action}=a;send('act',{action});}return;}
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
const oldSelection=migrateDesks(), desks=listDesks(), fromTab=readChoice();
seat=(fromTab===null?(desks.find(t=>t.code===oldSelection)??desks[0]):desks.find(t=>t.code===fromTab))??null;
choose(seat?.code);draw();poll();setInterval(poll,570);
