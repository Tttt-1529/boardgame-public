import {ROWS,COLS,STAMPS} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='frostprint-ledger/v2/room/', tabKey='frostprint-ledger/v2/selected';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,preview=null;
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const set=(s='')=>{status.textContent=s;};
let swapMode=false,marked=[],animateNote=null;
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
 const old=parse(get('localStorage','frostprint-ledger/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('frostprint-ledger/v1');}catch{}
}
function shiftMotion(note){
 if(note?.kind!=='shift'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const ends=[note.a,note.b].map(i=>stage.querySelector('[data-cell="'+i+'"]'));
 if(!ends.every(Boolean))return;
 const q=ends.map(e=>e.getBoundingClientRect());
 for(const i of [0,1]){
  const a=q[i],b=q[1-i],s=ends[i].querySelector('.card-face');
  s?.animate?.([{transform:'translate('+(b.x-a.x)+'px,'+(b.y-a.y)+'px) rotate('+(i?9:-9)+'deg)'},{transform:'translate(0,0)'}],
    {duration:480,easing:'ease-out'});
 }
}
function assign(v){
 if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;
 const old=snapshot;
 snapshot=v;swapMode=false;marked=[];preview=null;
 animateNote=old?.game&&old.match===v.match&&v.game?.n>old.game.n?v.game.last:null;
 if(animateNote?.kind==='fold')animateNote={...animateNote,from:old.game.open};
 draw();
 if(animateNote){shiftMotion(animateNote);play(v.game.phase==='finished'?'finish':animateNote.kind);}
 animateNote=null;
}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;swapMode=false;marked=[];selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('frostprint-ledger/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/frostprint-ledger/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-FrostprintLedger-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/frostprint-ledger/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','felt.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={lift:[440],miss:[294,261],pair:[392,523,659],shift:[220,330],finish:[392,494,587,784]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='lift'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('frostprint-ledger/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="清晨霜花、两色印册和十款图印的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>霜笺寻印</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">双人 · 记忆与选位 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 翻笺与配印</p><h2>霜笺寻印</h2><p>二十枚霜笺藏着十对图印。记住对手翻过的位置，配成同排可得额外一分；还能用一次暗笺互调。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入霜册':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">FROSTPRINT LEDGER · 开机</p><h1>'+(failed?'主题加载中断':'正在打开霜册')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>每次翻两枚。图样相同就收为一对，继续行动；同一横排额外得 1 分。图样不同，两枚留在桌面，换另一席确认看过再盖回。</li><li>每局每席一次互调，在本席还没翻第一枚时，选两张相邻且仍朝下的笺交换位置。选择的两个格都会公示，不展示暗面。</li><li>十对全部收完结算：每对 1 分，同排再加 1 分；同分和局。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('FROSTPRINT LEDGER · 进入霜册','窗上霜痕各异，先记形，再记它落在哪一排。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>印师昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>印师昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>霜笺寻印</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('霜册等候室','把房号交给另一位印师，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候印师')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>霜纹展册 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const own=g=>g.phase==='playing'&&g.active===snapshot.seat;
const coord=i=>'第 '+(Math.floor(i/COLS)+1)+' 行，第 '+(i%COLS+1)+' 列';
const stampPaths=[
 'M32 7 13 40h11L17 48h30l-7-8h11ZM32 48v9',
 'M11 36q-4-13 14-13h23q10-2 6-11-3-5-11 0M16 43h29q12 0 12 8-1 7-9 4M7 30h19',
 'M32 7 38 22l16 2-12 11 4 18-14-9-15 9 4-18L8 24l18-2ZM32 5v5',
 'M14 43h35L45 27q-2-16-13-16-11 0-14 16ZM22 48q10 14 20 0M28 12V8h8v4',
 'M9 49V25L31 10l23 15v24ZM21 49V32h22v17M31 33v15M22 40h20',
 'M14 17l8 6 2-12 6 10m20-4-8 6-2-12-6 10M22 24q-7 8-4 20 5 10 14 11 9-1 14-11 3-12-4-20ZM29 44l3 3 3-3',
 'M10 21q12 0 20 8 8-8 22-8M16 38q8 0 16 7 7-7 15-7M25 13l7 5 8-5',
 'M39 11q-17 5-17 22 1 12 17 17-13 4-22-4-15-13-5-27 8-11 27-8ZM46 22l3 7 7 3-7 2-3 7-3-7-7-2 7-3Z',
 'M11 32q3-17 21-18 19-2 23 13 2 13-13 22-13 7-21-2-7-10 3-16 9-5 14 1 3 9-5 10-5 0-6-4M16 53h35',
 'M14 48q-7-18 12-31 9-6 24-5-1 15-9 26-10 14-27 10Zm1 5 24-30M24 41l-1-10m10 3 11-2'
];
function stamp(id,cls=''){
 return '<svg aria-hidden="true" class="imprint stamp-'+id+' '+cls+'" viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="10" class="stamp-base"/><path class="stamp-figure" d="'+stampPaths[id]+'"/></svg>';
}
function cardBack(){
 return '<span class="card-face back" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M31 8v48M8 32h48M15 15l34 34m0-34L15 49M23 13l9 8 9-8m-18 38 9-8 9 8M13 23l8 9-8 9m38-18-8 9 8 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>';
}
function scorebar(g){
 return '<div class="scorebar">'+g.players.map((p,i)=>'<section class="seat-score p'+i+'"><span class="seal-seat">'+(i?'❖':'✧')+'</span><div><h2>'+e(p.name)+(snapshot.seat===i?' · 你':'')+'</h2><p><b>'+(p.count+p.bonus)+'</b> 分 · '+p.count+' 对 · '+(p.shifted?'已互调':'互调 1 次')+'</p></div></section>').join('')+'</div>';
}
function board(g){
 const acting=own(g), lifts=new Set(g.legal.filter(x=>x.kind==='lift').map(x=>x.at)), swaps=g.legal.filter(x=>x.kind==='shift');
 const fx=animateNote;
 const note=g.last;
 return '<section class="card album"><div class="row album-title"><div><p class="eyebrow">ALBUM · '+ROWS+' × '+COLS+'</p><h2>十对霜笺</h2></div><small>横排同印再 ＋1 分</small></div>'+
 '<div class="album-grid" role="group" aria-label="四行五列霜纹展册">'+g.cells.map((c,i)=>{
  const canSwap=acting&&swapMode&&(marked.length?marked.includes(i)||swaps.some(x=>x.a===i&&x.b===marked[0]||x.b===i&&x.a===marked[0]):swaps.some(x=>x.a===i||x.b===i));
  const enabled=canSwap||!swapMode&&lifts.has(i), born=c.mode==='up'&&(fx?.at===i||fx?.b===i), paired=fx?.kind==='pair'&&(fx.a===i||fx.b===i);
  const downAgain=fx?.kind==='fold'&&fx.from?.includes(i), moved=fx?.kind==='shift'&&(fx.a===i||fx.b===i);
  const label=coord(i)+(c.mode==='up'?'，'+STAMPS[c.stamp]:c.mode==='gone'?'，'+e(g.players[c.by].name)+'收走':'，未翻');
  const lastMiss=note?.kind==='miss'&&(note.a===i||note.b===i);
  return '<button type="button" data-cell="'+i+'" class="folio '+c.mode+(enabled?' available':'')+(canSwap?' shift-candidate':'')+(marked.includes(i)?' marked':'')+(lastMiss?' study-pick':'')+
   (born?' fx-open':'')+(paired?' fx-pair':'')+(downAgain?' fx-fold':'')+(moved?' shifted-cell':'')+'" aria-label="'+label+'" '+(enabled?'':'disabled')+'>'+
   (c.mode==='up'?'<span class="card-face front">'+stamp(c.stamp)+'<small>'+STAMPS[c.stamp]+'</small></span>':c.mode==='gone'?
    '<span class="card-face collected p'+c.by+'">'+(paired?stamp(fx.stamp,'pop-stamp'):'<b aria-hidden="true">✓</b>')+'</span>':cardBack())+'</button>';
 }).join('')+'</div><p class="muted album-key">'+(swapMode?'互调不会翻开卡；对手能看到交换位置。':'错对会保留到下一席；看清形状与位置再盖回。')+'</p></section>';
}
function statusName(g){
 const n=g.last;
 if(!n)return '封面打开，先翻一枚试试。';
 if(n.kind==='lift')return e(g.players[n.seat].name)+' 翻了一枚';
 if(n.kind==='miss')return '两印不同，先看清这两个位置。';
 if(n.kind==='fold')return e(g.players[n.seat].name)+' 收好错对，现在可以翻笺。';
 if(n.kind==='shift')return e(g.players[n.seat].name)+' 互调 '+coord(n.a)+' 和 '+coord(n.b);
 return e(g.players[n.seat].name)+' 收了「'+STAMPS[n.stamp]+'」，+'+(1+n.bonus)+' 分';
}
function actions(g){
 const f=g.finish,i=snapshot.seat,yours=own(g);
 if(f)return '<section class="card ending"><p class="eyebrow">ALBUM COMPLETE · 对局结算</p><h2>'+(f.winner===null?'两册同分':e(g.players[f.winner].name)+' 赢得印册')+
  '</h2><p>总分 '+f.score.join(' : ')+' · 收藏 '+f.counts.join(' : ')+' · 同排奖励 '+f.bonus.join(' : ')+'</p>'+
  '<button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
 const shifted=g.legal.some(x=>x.kind==='shift');
 const heading=yours?(g.step==='study'?'先看清再盖回':g.open.length?'再翻第二枚':'轮到你翻霜笺'):'等 '+e(g.players[g.active].name)+(g.step==='study'?' 看错对':' 翻霜笺');
 return '<section class="card actions'+(yours?' live':'')+'"><p class="eyebrow">'+statusName(g)+'</p><h2>'+heading+'</h2>'+
  (yours?(g.step==='study'?'<p>错对的两张现在都看得见。按盖回后才开始你的翻印。</p><button class="prime" data-fold>已看清，盖回</button>':
  (swapMode?'<p>'+(marked.length===0?'先选一张朝下的笺。':marked.length===1?'再选一张亮框的相邻笺。':'将交换这两个位置，暗面仍不公开。')+'</p>':'<p>点亮框笺面就翻开。相同可继续，横排同印再得 1 分。</p>')+
  '<div class="row">'+(shifted?'<button data-swap-mode aria-pressed="'+swapMode+'">'+(swapMode?'退出互调':'一次暗笺互调')+'</button>':'')+
  (swapMode&&marked.length===2?'<button class="prime" data-confirm-shift>确认互调</button>':'')+'</div>'):'')+
  '<details><summary>拓印规则</summary>'+help()+'</details></section>';
}
function collection(g){
 if(!g.players.some(x=>x.count>0))return '';
 return '<section class="card collections"><div class="row album-title"><h2>已收拓印</h2><small>共 '+g.players.reduce((n,p)=>n+p.count,0)+' / 10 对</small></div>'+
  '<div class="collection-row">'+g.players.map((p,i)=>'<div class="drawer p'+i+'"><b>'+e(p.name)+'</b><div class="mini-prints">'+p.collection.map(c=>
  '<div title="'+STAMPS[c.stamp]+' '+(1+c.bonus)+' 分">'+stamp(c.stamp)+'<small>'+STAMPS[c.stamp]+(c.bonus?' ＋':'')+'</small></div>').join('')+
  (p.count?'':'<small>还没有收对。</small>')+'</div></div>').join('')+'</div></section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+g.active+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'" data-step="'+g.step+'">'+roomTop()+
 '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 已翻完 '+g.turns+' 对候选</p><h1>霜笺寻印</h1></div>'+scorebar(g)+
 (g.finish?actions(g)+board(g)+collection(g):'<div class="field-layout">'+board(g)+actions(g)+collection(g)+'</div>')+'</section>';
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
  const offers=g.legal.filter(x=>x.kind==='shift');
  if(hit.dataset.fold!==undefined){send('act',{action:{kind:'fold'}});return;}
  if(hit.dataset.swapMode!==undefined&&offers.length){swapMode=!swapMode;marked=[];draw();return;}
  if(hit.dataset.confirmShift!==undefined&&marked.length===2&&offers.some(x=>marked.includes(x.a)&&marked.includes(x.b))){
   send('act',{action:{kind:'shift',a:marked[0],b:marked[1]}});return;
  }
  if(hit.dataset.cell!==undefined){
   const at=Number(hit.dataset.cell);
   if(!swapMode){
    if(g.legal.some(x=>x.kind==='lift'&&x.at===at))send('act',{action:{kind:'lift',at}});
   }else if(marked.includes(at)){marked=marked.filter(x=>x!==at);draw();}
   else if(marked.length===0&&offers.some(x=>x.a===at||x.b===at)){marked=[at];draw();}
   else if(marked.length>=1&&offers.some(x=>(x.a===at&&x.b===marked[0])||(x.b===at&&x.a===marked[0]))){marked=[marked[0],at];draw();}
   return;
  }
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','frostprint-ledger/entered')==='yes')loadTheme();
setInterval(poll,570);
