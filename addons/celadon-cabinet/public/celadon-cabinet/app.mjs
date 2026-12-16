import {ITEMS,GLAZES,ROWS,COLS,placement} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='celadon-cabinet/v2/room/', tabKey='celadon-cabinet/v2/selected';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,preview=null;
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const set=(s='')=>{status.textContent=s;};
const SYNC='暂未同步，正在重试…';
const valid=x=>x&&typeof x.code==='string'&&typeof x.token==='string'&&/^[A-Z2-9]{6}$/.test(x.code)&&/^[a-f0-9]{48}$/.test(x.token);
const LIMIT=5,memory=new Map();
const key=code=>roomPrefix+code;
const get=(storage,k)=>{try{return globalThis[storage].getItem(k);}catch{return null;}};
const parse=x=>{try{return JSON.parse(x);}catch{return null;}};
function stored(code){
 const item=parse(get('localStorage',key(code)));
 return valid(item)&&item.code===code?item:null;
}
function rooms(){
 const out=new Map(memory);
 try{
  for(let i=0;i<localStorage.length;i++){
   const id=localStorage.key(i);if(!id?.startsWith(roomPrefix))continue;
   const code=id.slice(roomPrefix.length), item=stored(code);
   if(item)out.set(code,item);
  }
 }catch{}
 return [...out.values()].sort((a,b)=>(b.seen??0)-(a.seen??0)||a.code.localeCompare(b.code));
}
function selectTab(code){
 try{sessionStorage.setItem(tabKey,code??'-');}catch{}
}
function remember(t,{touch=true}={}){
 const item={code:t.code,token:t.token,seen:touch?Date.now():(t.seen??0)};
 try{localStorage.setItem(key(item.code),JSON.stringify(item));memory.delete(item.code);return true;}
 catch{memory.set(item.code,item);return false;}
}
function migrate(){
 const old=parse(get('localStorage','celadon-cabinet/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('celadon-cabinet/v1');}catch{}
}
function assign(v){if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;const old=snapshot;snapshot=v;preview=null;swapMode=false;draw();if(old?.game&&old.match===v.match&&v.game?.n>old.game.n){const x=v.game.notes.at(-1);play(v.game.phase==='finished'?'finish':x.points?'trio':x.kind);}}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;swapMode=false;selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('celadon-cabinet/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/celadon-cabinet/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-CeladonCabinet-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/celadon-cabinet/';
let loaded=false,loading=false,sequence=0,step=0,failed=false,swapMode=false;
const assets=['cover.svg','felt.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={gift:[294,392],swap:[440,370],place:[392,523],trio:[392,523,659],finish:[392,494,659,784]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='gift'?'sine':'triangle';wave.frequency.value=hz;
  vol.gain.setValueAtTime(.0001,start);vol.gain.exponentialRampToValueAtTime(k==='finish'?.04:.032,start+.012);
  vol.gain.exponentialRampToValueAtTime(.0001,start+.17);wave.connect(vol).connect(bus.destination);
  wave.start(start);wave.stop(start+.18);
 }
 sound.dataset.audible=k;
}
sound.addEventListener('click',async()=>{
 if(enabled){enabled=false;sound.setAttribute('aria-pressed','false');sound.textContent='音效关';return;}
 try{
  bus??=new (globalThis.AudioContext??globalThis.webkitAudioContext)();
  await bus.resume();enabled=bus.state==='running';
  if(enabled){sound.setAttribute('aria-pressed','true');sound.textContent='音效开';set();}
  else set('音频暂未就绪。');
 }catch{set('当前浏览器音频不可用。');}
});
function imageReady(file,retry){
 return new Promise((ok,no)=>{
  const img=new Image();const clock=setTimeout(()=>no(Error('timeout')),9000);
  img.onload=async()=>{try{await img.decode();clearTimeout(clock);ok();}catch{clearTimeout(clock);no(Error('decode'));}};
  img.onerror=()=>{clearTimeout(clock);no(Error('load'));};
  img.src=folder+file+(retry?'?retry='+retry:'');
 });
}
async function loadTheme(){
 if(loading||loaded)return;
 loading=true;failed=false;step=0;const run=++sequence;
 draw();
 const results=await Promise.allSettled(assets.map(file=>imageReady(file,run>1?run:0).then(()=>{if(run===sequence){step++;draw();}})));
 if(run!==sequence)return;loading=false;
 if(results.some(x=>x.status==='rejected')){failed=true;draw();return;}
 loaded=true;
 try{sessionStorage.setItem('celadon-cabinet/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="暖光下三色瓷棋和排列匣的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>三釉藏棋</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">策略配牌 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 交棋与阵列</p><h2>三釉藏棋</h2><p>你挑下一枚棋给对手，对手决定放哪。三枚相邻，同釉、同边口或同纹面都能组成三联。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入牌桌':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">CELADON CABINET · 开机</p><h1>'+(failed?'主题加载中断':'正在铺开棋盘')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>开匣时，先手从余棋挑一枚交给对方。接棋者摆入空格，结算新成的三联，再挑一枚交回。每次真正摆棋都有落子主人。</li><li>三枚横、竖或斜着相邻，且釉色相同，得 2 分；同边口并且同纹得 3 分；其余只同边或只同纹，得 1 分。同一条只取最高分，一个落点可完成多条。每席可在落棋前用尚在匣里的同釉棋换掉待摆棋一次。</li><li>十二格全满结算。比分相同，先看谁占了更多中庭二格；仍同则和局。预览、取消都不改真盘。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('CELADON CABINET · 进入棋室','两位藏家，一格一格拼完整匣。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>藏家昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>藏家昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>三釉藏棋</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('棋室等候室','把房号交给另一位藏家，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候藏家')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>标准棋盘 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const own=g=>g.phase==='playing'&&g.active===snapshot.seat;
function tile(id){
 const t=ITEMS[id], shape=t.r===0?
  '<path d="M11 29h42v8c0 9-10 14-21 14-11 0-21-5-21-14Z" class="base"/><ellipse cx="32" cy="28" rx="21" ry="13" class="face"/>':
  '<path d="M11 24h42v14q-1 12-13 13H24q-13-1-13-13Z" class="base"/><rect x="11" y="16" width="42" height="23" rx="6" class="face"/>';
 return '<svg class="porcelain h'+t.h+'" viewBox="0 0 64 64" aria-hidden="true">'+shape+'<path d="M16 25q8-7 19-6" class="shine"/>'+
  (t.d?'<path d="m32 20 9 8-9 8-9-8Z" class="inlay"/><circle cx="32" cy="28" r="2.2" class="dot"/>':'<path d="M26 30h12" class="shine"/>')+'</svg>';
}
const palette=ITEMS;
const tName=id=>palette[id].name;
const charColor=(i)=>i===0?'p0':'p1';
function baseScore(g){
 return '<div class="scorebar">'+g.players.map((p,i)=>'<div class="'+charColor(i)+(i===snapshot.seat?' you':'')+'"><h2>'+e(p.name)+(i===snapshot.seat?' · 你':'')+'</h2><p><b>'+p.score+'</b> 分 · 中庭 '+p.seals+' · '+(p.swapped?'已换棋':'可换棋一次')+'</p></div>').join('')+'</div>';
}
function linesvg(arr,extra=''){
 const pos=i=>[(i%COLS)*100+50,Math.floor(i/COLS)*100+50];
 return arr.map(l=>{
  const [x1,y1]=pos(l.cells[0]),[x2,y2]=pos(l.cells[2]);
  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" class="'+extra+(!extra?' '+charColor(l.seat):'')+'"/>';
 }).join('');
}
function board(g){
 const i=snapshot.seat, act=own(g)&&g.step==='place'&&!swapMode,d=preview?.kind==='place'?placement(g,preview.at):null;
 const last=g.notes.at(-1);
 const resolved=last?.kind==='place'?last.hits.map(k=>({...k,seat:last.seat})):[];
 return '<section class="card board"><div class="row board-head"><h2>藏棋匣 · 3 × 4</h2><small>已落 '+g.board.filter(Boolean).length+' / 12 · 金角为中庭</small></div>'+
 '<div class="field-wrap"><div class="grid" role="group" aria-label="三行四列棋匣">'+g.board.map((c,f)=>{
  const pos='第 '+(Math.floor(f/COLS)+1)+' 行，第 '+(f%COLS+1)+' 列', p=preview?.kind==='place'&&preview.at===f, marked=f===5||f===6;
  const inner=c?tile(c.id):p&&g.held?tile(g.held):'<span class="empty-mark" aria-hidden="true">·</span>';
  return '<button type="button" data-cell="'+f+'" class="well'+(c?' filled '+charColor(c.seat):'')+(p?' ghost':'')+(marked?' center-well':'')+
   (last?.kind==='place'&&last.at===f?' landed':'')+'" aria-label="'+pos+(c?'：'+tName(c.id):'：空格')+(marked?'，中庭':'')+'" '+(act&&!c?'':'disabled')+'>'+inner+'</button>';
 }).join('')+'</div><svg class="lines" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">'+
 linesvg(resolved)+linesvg(d?.hits??[],'forecast')+'</svg></div>'+
 '<p class="muted">'+(g.lines.length?'已核 '+g.lines.length+' 条得分三联。棋边的席色表示是谁落下；釉色单独用于匹配。':'横、竖、斜的三枚相邻同款才构成得分联。')+'</p></section>';
}
function shelf(g){
 const active=own(g), a=g.legal, switchOff=!active||!swapMode;
 return '<section class="card shelf"><div class="row"><h2>余棋架</h2><small>余 '+g.stock.length+' / 12</small></div>'+
 '<div class="shelf-grid">'+g.stock.slice().sort().map(id=>{
  const fit=(g.step==='gift'?active:!switchOff)&&a.some(x=>x.id===id), selected=preview?.id===id;
  return '<button type="button" data-stock="'+id+'" class="shelf-cell'+(selected?' selected':'')+'" aria-pressed="'+selected+'" aria-label="'+tName(id)+'" '+(fit?'':'disabled')+'>'+
   tile(id)+'<span>'+tName(id)+'</span></button>';
 }).join('')+(g.stock.length?'':'<p>余棋已发完。</p>')+'</div></section>';
}
function statusPanel(g){
 const i=snapshot.seat,active=own(g),last=g.notes.at(-1),f=g.finish;
 const lastText=last?e(g.players[last.seat].name)+(last.kind==='gift'?'交出「'+tName(last.id)+'」':last.kind==='swap'?'用同釉件换成「'+tName(last.id)+'」':'摆下「'+tName(last.id)+'」'+(last.points?'，得 '+last.points+' 分':'')):'棋匣打开，等待交出第一枚。';
 if(f){
  const winner=f.winner===null?'两席和局':e(g.players[f.winner].name)+' 赢得藏棋匣';
  return '<section class="card ending"><p class="eyebrow">CABINET COMPLETE · 对局结算</p><h2>'+winner+'</h2><p>比分 '+f.scores.join(' : ')+' · 中庭 '+f.seals.join(' : ')+'</p>'+
   '<button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
 }
 const picked=preview&&g.legal.find(x=>x.kind===preview.kind&&(x.at!==undefined?x.at===preview.at:x.id===preview.id));
 const d=picked?.kind==='place'?placement(g,picked.at):null;
 const desc=d?(d.points?'这一步新增 '+d.hits.length+' 条 · ＋'+d.points+' 分':'这格暂未构成三联')+(d.seal?' · 占中庭':''):
   picked?.kind==='gift'?'这枚棋将由 '+e(g.players[1-i].name)+' 摆放。':'用同釉余棋替换当前待摆棋。本席一局仅一次。';
 const info=g.step==='gift'?'从余棋架挑一枚交给对方。':swapMode?'只高亮同釉可换的棋。':'在棋匣点空格预览。三联灯线按实际可得分显示。';
 return '<section class="card actions'+(active?' live':'')+'"><p class="eyebrow">'+lastText+'</p><h2>'+
  (active?(g.step==='gift'?'轮到你交棋':'轮到你摆棋'):'等 '+e(g.players[g.active].name)+(g.step==='gift'?' 交棋':' 摆棋'))+'</h2>'+
  (g.held?'<div class="row held"><b>待摆</b>'+tile(g.held)+'<span>'+tName(g.held)+'</span></div>':'')+
  (active?'<p>'+info+'</p><div class="row">'+(g.legal.some(x=>x.kind==='swap')?'<button data-swap-mode aria-pressed="'+swapMode+'">'+(swapMode?'返回摆棋':'一次同釉换棋')+'</button>':'')+
    (preview?'<button data-clear>取消预览</button>':'')+'</div>'+
    (picked?'<div class="draft" role="status"><p>'+desc+'</p><button class="prime" data-confirm>'+
     (picked.kind==='gift'?'确认交棋':picked.kind==='swap'?'确认换棋':'确认落棋')+'</button></div>':''):'')+
  '<details><summary>三联规则</summary>'+help()+'</details></section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+g.active+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'">'+roomTop()+
 '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 已确认 '+g.n+' 次操作</p><h1>三釉藏棋</h1></div>'+baseScore(g)+
 (g.finish?statusPanel(g)+board(g):'<div class="cabinet '+g.step+'">'+shelf(g)+board(g)+statusPanel(g)+'</div>')+'</section>';
}
function draw(){
 $('#exit').hidden=!loaded||!snapshot;sound.hidden=!loaded;
 const n=document.activeElement?.getAttribute('data-cell');
 stage.innerHTML=loaded?(snapshot?(snapshot.game?tabletop(snapshot.game):waiting()):homes()):loading||failed?loader():lobby();
 if(n&&/^\d{1,2}$/.test(n))stage.querySelector('[data-cell="'+n+'"]:not(:disabled)')?.focus({preventScroll:true});
}
stage.addEventListener('submit',async ev=>{
 ev.preventDefault();if(locked)return;locked=true;
 const stamp=epoch, f=new FormData(ev.target), join=ev.target.id==='join';
 try{
  await seatWrite(async()=>{
   if(stamp!==epoch)return;
   const code=String(f.get('code')??'').trim().toUpperCase();
   const old=rooms(),same=old.find(r=>join&&r.code===code);
   if(same){seat=same;selectTab(same.code);remember(same);set();poll();return;}
   if(old.length>=LIMIT){refreshSaved();set('请先忘记一个旧的本机席位。');return;}
   const v=await call(join?'/'+code+'/join':'',{name:f.get('name')});
   const rec={code:v.code,token:v.token};
   const saved=remember(rec);if(stamp!==epoch)return;
   seat=rec;selectTab(rec.code);assign(v);set(saved?'':'浏览器不允许保存座位；请不要关闭此标签页。');
  });
 }catch(err){if(stamp===epoch)set(err.message);}finally{if(stamp===epoch)locked=false;}
});
async function send(op,extras){
 if(locked||!snapshot||!seat)return;
 locked=true;const stamp=epoch,old=snapshot,p={rev:old.rev,match:old.match,...extras};
 try{
  let v;
  try{v=await call(withRoom('/'+op),p);}
  catch(err){
   if(op!=='again'||p.ready!==true||err.status!==409||stamp!==epoch)throw err;
   const fresh=await call(withRoom());
   if(stamp!==epoch)return;
   if(fresh.match!==old.match||fresh.seat!==old.seat||fresh.game?.phase!=='finished'||fresh.players[old.seat].again)v=fresh;
   else v=await call(withRoom('/again'),{...p,rev:fresh.rev});
  }
  if(stamp===epoch){preview=null;assign(v);set();}
 }catch(err){if(stamp===epoch){set(err.message);if(err.status===409)await poll();}}
 finally{if(stamp===epoch)locked=false;}
}
stage.addEventListener('click',async ev=>{
 const hit=ev.target.closest('button');if(!hit||locked)return;
 if(hit.id==='launch'||hit.id==='retry-theme'){loadTheme();return;}
 if(hit.dataset.resume){
  const t=rooms().find(x=>x.code===hit.dataset.resume);
  if(t){seat=t;selectTab(t.code);remember(t);set();poll();}return;
 }
 if(hit.dataset.forget){
  if(window.confirm('忘记 '+hit.dataset.forget+' 的本机凭证？')){forget(hit.dataset.forget);refreshSaved();}return;
 }
 if(hit.dataset.copy!==undefined){
  const u=new URL(location.origin+folder);u.searchParams.set('room',snapshot.code);
  try{await navigator.clipboard.writeText(u.href);set('已复制邀请。');}
  catch{set('房号 '+snapshot.code+' · '+u.href);}return;
 }
 const g=snapshot?.game;
 if(g&&own(g)){
  if(hit.dataset.swapMode!==undefined){swapMode=!swapMode;preview=null;draw();return;}
  if(hit.dataset.clear!==undefined){preview=null;draw();return;}
  if(hit.dataset.stock){
   const id=hit.dataset.stock,kind=g.step==='gift'?'gift':'swap';
   if(g.legal.some(x=>x.kind===kind&&x.id===id)){preview={kind,id};draw();}return;
  }
  if(hit.dataset.cell!==undefined){
   const at=Number(hit.dataset.cell);
   if(g.legal.some(x=>x.kind==='place'&&x.at===at)){preview={kind:'place',at};draw();}return;
  }
  if(preview&&hit.dataset.confirm!==undefined){
   const p=g.legal.find(x=>x.kind===preview.kind&&(x.id!==undefined?x.id===preview.id:x.at===preview.at));
   if(p)send('act',{action:p});return;
  }
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','celadon-cabinet/entered')==='yes')loadTheme();
setInterval(poll,570);
