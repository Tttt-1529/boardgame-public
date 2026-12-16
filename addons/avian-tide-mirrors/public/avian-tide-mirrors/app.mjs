import {SIDE,isPool} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='avian-tide-mirrors/v2/room/', tabKey='avian-tide-mirrors/v2/selected';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,preview=null;
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const set=(s='')=>{status.textContent=s;};
let shieldMode=false,animateNote=null;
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
 const old=parse(get('localStorage','avian-tide-mirrors/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('avian-tide-mirrors/v1');}catch{}
}
function assign(v){
 if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;
 const old=snapshot; snapshot=v;preview=null;shieldMode=false;
 animateNote=old?.game&&old.match===v.match&&v.game?.n>old.game.n?v.game.notes.at(-1):null;
 draw();
 if(animateNote)play(v.game.phase==='finished'?'finish':animateNote.shield===null?'turn':'shield');
 animateNote=null;
}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;shieldMode=false;selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('avian-tide-mirrors/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/avian-tide-mirrors/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-AvianTideMirrors-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/avian-tide-mirrors/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','felt.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={turn:[311,466],shield:[262,392,587],finish:[294,370,494,587]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='turn'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('avian-tide-mirrors/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="古铜与琉璃羽镜倒映海潮的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>潮镜翻羽</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">双人 · 区域翻色策略 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 夹翻与护羽</p><h2>潮镜翻羽</h2><p>把对手的羽镜夹在同色之间，一次翻动整列。四座潮眼每格两分；一枚限用羽匣替你挡住一次换色。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入潮镜':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">AVIAN TIDE MIRRORS · 开机</p><h1>'+(failed?'主题加载中断':'正在打开潮馆')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>落入一个空格，至少要将连续一枚异色羽镜夹在新棋与己方旧棋之间。横竖斜只看直线，空格断开，所有连成的线都会翻转。</li><li>每局每席一枚羽匣。预览落点后，可以保护本次要翻成己色的其中一枚。对手的下一手不能沿含有这枚羽镜的那条线翻转；其他方向仍可翻。跳过也算一次机会。</li><li>无合法落点自动跳过；盘满或双方不再能夹翻后结算。普通格每枚 1 分，四处菱纹潮眼每枚 2 分，同分为和局。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('AVIAN TIDE MIRRORS · 进入潮馆','双人同镜，角落、潮眼与羽匣决定取舍。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>羽客昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>羽客昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>潮镜翻羽</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('潮馆等候室','把房号交给另一位羽客，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候羽客')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>回潮镜盘 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const own=g=>g.phase==='playing'&&g.active===snapshot.seat;
const coord=i=>'第 '+(Math.floor(i/SIDE)+1)+' 行，第 '+(i%SIDE+1)+' 列';
function feather(i,extra=''){
 const motif=i===0?'<path d="M12 29Q8 19 20 12q7-5 14-5-1 13-9 20-6 5-13 2Zm0 3 14-14M17 25l-1-5m6 2 4-1" class="glyph"/>':
 '<path d="M9 24q2-11 13-15-3 8 4 11 3 1 9-2-4 14-16 14-8-1-10-8Z" class="glyph"/><circle cx="16" cy="21" r="2" class="glyph"/>';
 return '<svg aria-hidden="true" class="mirror p'+i+' '+extra+'" viewBox="0 0 40 40"><circle cx="20" cy="21" r="17" class="outer"/><circle cx="20" cy="19" r="13" class="inner"/><path d="M8 20A13 13 0 0 1 27 8" class="shine"/>'+motif+'</svg>';
}
function scores(g){
 return '<div class="scorebar">'+g.players.map((p,i)=>'<section class="seat-score p'+i+'">'+feather(i)+'<div><h2>'+e(p.name)+(i===snapshot.seat?' · 你':'')+'</h2><p><b>'+g.tally.score[i]+'</b> 分 · '+g.tally.raw[i]+' 枚 · '+g.tally.pools[i]+' 潮眼</p><small>'+(p.spent?'羽匣已用':'剩一次羽匣')+'</small></div></section>').join('')+'</div>';
}
const pos=i=>[100*(i%SIDE)+50,100*Math.floor(i/SIDE)+50];
function lineSVG(a,klass){
 if(!a)return '';
 const [x,y]=pos(a.at);
 return a.rays.map(r=>{const [u,v]=pos(r.at(-1));return '<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" class="'+klass+'"/>';}).join('');
}
function board(g){
 const you=own(g), possible=new Set(g.legal.map(x=>x.at));
 const planned=you&&preview?g.legal.find(x=>x.at===preview.at):null, touched=new Set(planned?.flips??[]);
 const snap=g.notes.at(-1), actual=new Set(animateNote?.flips??[]);
 return '<section class="card board"><div class="row board-head"><div><p class="eyebrow">TIDAL MIRROR · 6 × 6</p><h2>双面潮镜盘</h2></div><small>菱纹潮眼 · 每格 2 分</small></div><div class="mirror-grid-wrap">'+
  '<div class="mirror-grid" role="group" aria-label="六行六列双面棋盘">'+g.board.map((v,i)=>{
   const empty=v===null, act=you&&(shieldMode?touched.has(i):possible.has(i)), mark=planned?.at===i, guessed=touched.has(i), pool=isPool(i), protectedNow=g.shield?.at===i;
   const fx=actual.has(i), frame=animateNote?.at===i;
   return '<button data-cell="'+i+'" type="button" class="well'+(pool?' pool':'')+(act?' live-well':'')+(mark?' forecast-root':'')+(guessed?' forecast-flip':'')+(fx?' cast-flip':'')+(frame?' set-new':'')+(protectedNow?' protected':'')+(preview?.shield===i?' draft-shield':'')+
    '" aria-label="'+coord(i)+(pool?'，潮眼':'')+(empty?'，空格':'，'+e(g.players[v].name)+'的羽镜')+(protectedNow?'，有羽匣保护':'')+(act?(shieldMode?'，可选为保护':'，可落棋'):'')+'" '+(act?'':'disabled')+'>'+
    (empty?(mark?feather(snapshot.seat,'ghost'):'<span class="cell-dot" aria-hidden="true">'+(pool?'◇':'·')+'</span>'):
     '<span class="disc">'+(fx?feather(1-v,'old-side'):'')+feather(v,'new-side')+'</span>')+
    (protectedNow||preview?.shield===i?'<span class="shield-mark" aria-hidden="true">◇</span>':'')+
    (snap?.at===i?'<span class="last-mark" aria-hidden="true"></span>':'')+'</button>';
  }).join('')+'</div><svg class="rays" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">'+lineSVG(animateNote,'true-ray')+lineSVG(planned,'forecast-ray')+
  '</svg></div><p class="muted board-key">下棋前的虚线只是预览；内圈白边带羽匣，不能被本手翻色。</p></section>';
}
function panel(g){
 const f=g.finish,you=own(g),me=snapshot.seat,n=g.notes.at(-1),choice=you&&preview?g.legal.find(x=>x.at===preview.at):null;
 if(f)return '<section class="card ending"><p class="eyebrow">MIRRORS SETTLED · 对局结算</p><h2>'+
  (f.winner===null?'两席在潮光中握手':e(g.players[f.winner].name)+' 赢得潮镜')+'</h2><p>'+
  (f.reason==='full'?'镜盘已满':'两席均无可翻的位置')+' · 总分 '+f.score.join(' : ')+' · 枚数 '+f.raw.join(' : ')+' · 潮眼 '+f.pools.join(' : ')+'</p>'+
  '<button class="prime" data-room="again">'+(snapshot.players[me].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
 const prior=n?e(g.players[n.seat].name)+' 翻了 '+n.flips.length+' 枚'+(n.shield!==null?'，启用羽匣':'')+
  (n.passes.length?'；'+n.passes.map(i=>e(g.players[i].name)).join('、')+' 因无落点跳过':''):'镜盘开张，选一格试夹翻。';
 const draft=choice?'<div class="draft"><p>'+coord(choice.at)+' · 翻 '+choice.flips.length+' 枚 · '+choice.rays.length+' 个方向'+(isPool(choice.at)?' · 进入潮眼':'')+'</p>'+
  (!g.players[me].spent?'<button data-shield-mode aria-pressed="'+shieldMode+'">'+(shieldMode?'返回选择落点':'选一次羽匣保护')+'</button>':'')+
  (shieldMode?'<p>'+(preview.shield===null?'点一枚将被翻色的羽镜。':'羽匣将护住'+coord(preview.shield))+'</p>':'')+
  '<div class="row"><button class="prime" data-confirm>'+(preview.shield===null?'确认落镜':'落镜并护羽')+'</button><button data-clear>取消预览</button></div></div>':'';
 return '<section class="card actions'+(you?' live':'')+'"><p class="eyebrow">'+prior+'</p><h2>'+(you?'轮到你落镜':'等 '+e(g.players[g.active].name)+' 落镜')+'</h2>'+
  (you?'<p>选高亮空格看翻色方向。确认才提交，羽匣可留到以后。</p>'+draft:'')+
  '<details><summary>潮镜规则</summary>'+help()+'</details></section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+g.active+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'">'+roomTop()+
  '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 已落 '+g.n+' / 32 枚</p><h1>潮镜翻羽</h1></div>'+scores(g)+
  (g.finish?panel(g)+board(g):'<div class="field-layout">'+board(g)+panel(g)+'</div>')+'</section>';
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
  const plan=preview?g.legal.find(x=>x.at===preview.at):null;
  if(hit.dataset.clear!==undefined){preview=null;shieldMode=false;draw();return;}
  if(hit.dataset.shieldMode!==undefined&&preview&&!g.players[snapshot.seat].spent){shieldMode=!shieldMode;draw();return;}
  if(hit.dataset.cell!==undefined){
   const at=Number(hit.dataset.cell);
   if(shieldMode){if(plan?.flips.includes(at)){preview={...preview,shield:preview.shield===at?null:at};draw();}}
   else if(g.legal.some(x=>x.at===at)){preview={at,shield:null};draw();}
   return;
  }
  if(plan&&hit.dataset.confirm!==undefined){send('act',{action:{kind:'reflect',at:plan.at,shield:preview.shield}});return;}
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','avian-tide-mirrors/entered')==='yes')loadTheme();
setInterval(poll,570);
