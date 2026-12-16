import {ROUNDS,KINDS,crate,PORTS,strength} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='amber-caravan-auction/v2/room/', tabKey='amber-caravan-auction/v2/selected';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,preview=null;
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const set=(s='')=>{status.textContent=s;};
let animateNote=null;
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
 const old=parse(get('localStorage','amber-caravan-auction/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('amber-caravan-auction/v1');}catch{}
}
function assign(v){
 if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;
 const old=snapshot,last=v.game?.notes.at(-1);
 const keep=preview&&v.match===old?.match&&v.game?.stage===old?.game?.stage&&v.game?.legal.some(a=>
   a.kind===preview.kind&&(a.kind==='bid'?a.coins===preview.coins:a.kind==='send'?a.id===preview.id:true));
 snapshot=v;if(!keep)preview=null;
 animateNote=old?.game&&old.match===v.match&&last&&JSON.stringify(last)!==JSON.stringify(old.game.notes.at(-1))?last:null;
 draw();
 if(animateNote)play(v.game.phase==='finished'?'finish':animateNote.kind);
 animateNote=null;
}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('amber-caravan-auction/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/amber-caravan-auction/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-AmberCaravanAuction-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/amber-caravan-auction/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','felt.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={bid:[293,366],sale:[220,293,440],reveal:[392,494,587],finish:[294,370,494,587]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='bid'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('amber-caravan-auction/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="暮色中驼队、织棚和香料箱的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>驼铃竞市</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">双人 · 两段经济策略 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 竞货与商单</p><h2>驼铃竞市</h2><p>四轮明竞筹货、四次暗派交割。市集买便宜不是全部，知道哪家商队更缺你的货，才留得住最后一枚钱。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入驼市':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">AMBER CARAVAN AUCTION · 开机</p><h1>'+(failed?'主题加载中断':'正在打开驼市')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>每席起手 14 铜钱。四轮明竞，每轮两件货，出价须超过当前价且不超过自己的余额。退出者拿较低品质货，支付自己本轮旧出价的一半（向下取整）；另一席拿较高货，付当前最高价。无人曾出价可直接退出，两件各不花钱。</li><li>四轮交割中，两席各从自己的余货暗派一件。都确认后同时亮货；货品质加上商单需要同类时的 2 点，决定谁得高价。强度相同，两席各得高低价均值（向下取整）。</li><li>四单全部完成，剩余铜钱加交割收入为总分。两席同分即和局。对手买过的货可能从记录推知，但服务器不会提前显示对方刚暗派了哪件。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('AMBER CARAVAN AUCTION · 进入驼市','两人先买再卖。货色、搭配与手头余钱都要算。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>商旅昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>商旅昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>驼铃竞市</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('驼市等候室','把房号交给另一位商旅，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候商旅')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>驼队交易场 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const own=g=>g.phase==='auction'&&g.active===snapshot.seat;
function goods(id,extra=''){
 const c=crate(id), t=c.tag;
 const art=t===0?'<path class="side" d="M15 56q-5-20 16-39l-5-5 11-1 4 5 5-1-2 6q22 18 15 38-5 12-24 13-15-1-20-16Z"/><path class="motif" d="M27 38q10-9 23 0m-22 11q13 3 24 0m-26 8 23 1M31 22l12-2"/>':
  t===1?'<path class="side" d="M10 29q5-13 19-11l32 9 5 28q-5 13-18 14L13 58Z"/><path class="motif" d="m13 31 39 12 10-13M17 40l37 12m-31-18 2 28m15-22 4 26m11-19 6 12"/>':
  '<path class="side" d="M20 18q15-7 29 0l-3 9 4 6q15 9 14 21-2 17-30 17S7 60 12 46q2-10 15-16l1-5Z"/><path class="motif" d="M22 19q11 5 25-1m-23 19q15 6 29 0M19 45q15 8 38 3m-41 7q14 10 42 2M32 24v7"/>';
 return '<div class="cargo type'+t+' '+extra+'"><svg viewBox="0 0 76 78" aria-hidden="true"><ellipse cx="37" cy="70" rx="25" ry="4" class="shadow"/>'+art+'</svg>'+
  '<div class="cargo-names"><b>'+c.name+'</b><small>'+KINDS[t]+' · 品质 '+c.quality+'</small></div></div>';
}
function seats(g){
 return '<div class="scorebar">'+g.players.map((p,i)=>'<section class="seat-score p'+i+'"><span class="trade-flag" aria-hidden="true">'+(i?'◆':'◈')+'</span><div><h2>'+e(p.name)+(snapshot.seat===i?' · 你':'')+'</h2>'+
 '<p class="wallet-tags"><span><b>'+p.cash+'</b> 铜钱</span><span>交割 '+p.income+'</span><span>余货 '+p.count+'</span></p></div></section>').join('')+'</div>';
}
function notes(g){
 const n=g.notes.at(-1);
 if(!n)return '驼铃响了，看看第一组到货。';
 if(n.kind==='bid')return e(g.players[n.seat].name)+' 提价到 '+n.coins;
 if(n.kind==='sale')return e(g.players[n.high].name)+' 以 '+n.price+' 买高货，另一席退竞费 '+n.fee;
 return PORTS[n.port].name+' 已交割 · 入账 '+n.pay.join(' : ');
}
function histories(g){
 if(!g.sales.length)return '';
 return '<details class="card history"><summary>查看成交与交割记录（公开）</summary>'+
 g.sales.map(q=>'<p>第 '+(q.round+1)+' 案：'+e(g.players[q.low].name)+' '+crate(q.poor).name+' / '+q.fee+' 钱；'+
 e(g.players[q.high].name)+' '+crate(q.rich).name+' / '+q.price+' 钱</p>').join('')+
 g.deliveries.map(q=>'<p>'+PORTS[q.port].name+'：'+q.ids.map((id,i)=>e(g.players[i].name)+' '+crate(id).name+' / '+q.pay[i]+' 入账').join('；')+'</p>').join('')+'</details>';
}
function stock(g,select=false,controls=''){
 const i=snapshot.seat;
 return '<section class="card stash"><div class="row stage-head"><div><p class="eyebrow">CARAVAN · 货篷</p><h2>你的驼队</h2></div><small>还余 '+g.ownStock.length+' 件 · 对手 '+g.players[1-i].count+' 件</small></div><div class="cargo-list">'+
  g.ownStock.map(id=>select?'<button class="box-pick'+(preview?.id===id||g.ownPending===id?' selected':'')+'" data-cargo="'+id+'" '+(g.ready[i]?'disabled':'')+' aria-label="派送 '+crate(id).name+'">'+goods(id)+'</button>':goods(id)).join('')+
  (g.ownStock.length?'':'<p class="muted">货篷目前没有余货。</p>')+'</div>'+controls+'</section>';
}
function auction(g){
 const i=snapshot.seat,m=g.market,turn=own(g),prev=preview&&g.legal.some(x=>x.kind===preview.kind&&(x.kind!=='bid'||x.coins===preview.coins));
 return '<div class="market-layout"><section class="card market'+(animateNote?.kind==='sale'?' settle-market':'')+'"><div class="row stage-head"><div><p class="eyebrow">OPEN BID · 第 '+(g.round+1)+' 案</p><h2>本轮明货</h2></div><small>高低两件，各归一席</small></div>'+
 '<div class="two-cargo"><div><span class="tag">退竞得低货</span>'+goods(m[0])+'</div><div><span class="tag">高价得高货</span>'+goods(m[1])+'</div></div>'+
 '<div class="current-price'+(animateNote?.kind==='bid'?' quote-shift':'')+'">当前价 <b>'+g.high+'</b> · '+(g.highSeat===null?'还没有人出价':e(g.players[g.highSeat].name)+' 在领价')+'</div></section>'+
 '<section class="card actions'+(turn?' live':'')+'"><p class="eyebrow">'+notes(g)+'</p><h2>'+(turn?'轮到你报价':'等 '+e(g.players[g.active].name)+' 报价')+'</h2>'+
 (turn?'<div class="bid-grid">'+g.legal.filter(x=>x.kind==='bid').map(x=>'<button data-bid="'+x.coins+'" type="button" aria-label="报 '+x.coins+' 钱" '+(preview?.coins===x.coins?'aria-pressed="true"':'aria-pressed="false"')+'>'+x.coins+'</button>').join('')+'</div>'+
 '<p><button data-drop type="button">退竞 · 付 '+Math.floor(g.bids[i]/2)+' 钱</button></p>'+
 (prev?'<div class="draft"><p>'+(preview.kind==='bid'?'报 '+preview.coins+' 钱，等另一席应价。':'付 '+Math.floor(g.bids[i]/2)+' 钱并拿低货。')+'</p><div class="row"><button class="prime" data-confirm>'+(preview.kind==='bid'?'确认出价':'确认退竞')+'</button><button data-clear>取消预览</button></div></div>':''):'')+
 '<details><summary>交易规则</summary>'+help()+'</details></section>'+stock(g)+'</div>';
}
function dispatch(g){
 const i=snapshot.seat,p=g.port,prev=preview?.kind==='send'&&g.ownStock.includes(preview.id)?preview:null,last=g.deliveries.at(-1);
 const controls='<div class="dispatch-controls" aria-label="确认派货"><p class="eyebrow">'+notes(g)+'</p><h2>'+(g.ready[i]?'你的货单已封':'确认本次暗派')+'</h2>'+
 (g.ready[i]?'<p>另一席确认后才会揭单，你现在不能改。</p>':prev?'<div class="draft"><p>'+crate(prev.id).name+' · 本单卸货强度 '+strength(prev.id,p)+'</p><div class="row"><button class="prime" data-confirm>确认封单</button><button data-clear>取消预览</button></div></div>':'<p>先选货再确认。对方只知道是否封单，不能提前看到你选了哪件。</p>')+
 '<details><summary>交割规则</summary>'+help()+'</details></div>';
 return '<div class="market-layout dispatch-layout"><section class="card market"><div class="row stage-head"><div><p class="eyebrow">SEALED ORDER · 第 '+(g.round+1)+' 单</p><h2>'+p.name+'</h2></div><small>相合货色 · '+KINDS[p.tag]+' 强度＋2</small></div>'+
 '<div class="price-tiers"><div>高价 <b>'+p.high+'</b></div><div>低价 <b>'+p.low+'</b></div><div>同强均得 <b>'+Math.floor((p.high+p.low)/2)+'</b></div></div>'+
 '<div class="row ready-sign">'+g.players.map((x,j)=>'<span data-dispatched="'+j+'" class="tag">'+e(x.name)+' · '+(g.ready[j]?'已封单':'未封单')+'</span>').join('')+'</div></section>'+
 stock(g,true,controls)+(last?reveal(last,animateNote?.kind==='reveal'):'')+'</div>';
}
function reveal(note,animated){
 return '<section class="card reveal'+(animated?' open-bundles':'')+'"><div class="row stage-head"><h2>'+PORTS[note.port].name+' · 明牌交割</h2><small>强度 '+note.strengths.join(' : ')+'</small></div>'+
 '<div class="two-cargo">'+note.ids.map((id,i)=>'<div data-revealed="'+i+'">'+goods(id)+'<b>入账 '+note.pay[i]+'</b></div>').join('')+'</div></section>';
}
function summary(g){
 const me=snapshot.seat,f=g.finish,last=g.deliveries.at(-1);
 return '<section class="card ending"><p class="eyebrow">CARAVAN CLOSED · 对局结算</p><h2>'+
  (f.winner===null?'两席平分商路':e(g.players[f.winner].name)+' 赢得驼市')+'</h2><p>总额 '+f.totals.join(' : ')+' · 余钱 '+f.cash.join(' : ')+' · 交割 '+f.income.join(' : ')+'</p>'+
  '<button class="prime" data-room="again">'+(snapshot.players[me].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>'+
  (last?reveal(last,animateNote?.kind==='reveal'):'');
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+(g.active??'')+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'" data-stage="'+(g.stage??'')+'">'+roomTop()+
  '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 四轮竞货 / 四次交割</p><h1>驼铃竞市</h1></div>'+seats(g)+
  (g.phase==='auction'?auction(g):g.phase==='dispatch'?dispatch(g):summary(g))+histories(g)+'</section>';
}
function draw(){
 $('#exit').hidden=!loaded||!snapshot;sound.hidden=!loaded;
 const prior=document.activeElement,key=prior?.hasAttribute('data-cargo')?'data-cargo':prior?.hasAttribute('data-bid')?'data-bid':null;
 const val=key&&prior.getAttribute(key);
 stage.innerHTML=loaded?(snapshot?(snapshot.game?tabletop(snapshot.game):waiting()):homes()):loading||failed?loader():lobby();
 if(key&&/^c?\d{1,2}$/.test(val))stage.querySelector('['+key+'="'+val+'"]:not(:disabled)')?.focus({preventScroll:true});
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
 if(g){
  if(hit.dataset.clear!==undefined){preview=null;draw();return;}
  if(hit.dataset.bid!==undefined){
   const coins=Number(hit.dataset.bid),a=g.legal.find(x=>x.kind==='bid'&&x.coins===coins);
   if(a){preview=a;draw();}return;
  }
  if(hit.dataset.drop!==undefined){
   const a=g.legal.find(x=>x.kind==='drop');if(a){preview=a;draw();}return;
  }
  if(hit.dataset.cargo!==undefined){
   const a=g.legal.find(x=>x.kind==='send'&&x.id===hit.dataset.cargo);if(a){preview=a;draw();}return;
  }
  if(preview&&hit.dataset.confirm!==undefined){send('act',{action:preview});return;}
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','amber-caravan-auction/entered')==='yes')loadTheme();
setInterval(poll,570);
