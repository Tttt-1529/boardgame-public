import {CARDS,MENUS,KINDS,PICKS,score} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='cloudcup-tasting/v2/room/', tabKey='cloudcup-tasting/v2/selected';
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
 const old=parse(get('localStorage','cloudcup-tasting/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('cloudcup-tasting/v1');}catch{}
}
function assign(v){
 if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;
 const old=snapshot,still=preview&&old?.match===v.match&&old.game?.stage===v.game?.stage&&
  !v.game?.ready?.[v.seat]&&v.game?.players[v.seat].hand.includes(preview.id);
 snapshot=v;if(!still)preview=null;draw();
 if(old?.game&&old.match===v.match&&v.game?.seq>old.game.seq){
  play(v.game.phase==='finished'?'finish':v.game.phase==='interlude'?'course':'reveal');
 }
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
 return navigator.locks?.request?navigator.locks.request('cloudcup-tasting/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/cloudcup-tasting/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-CloudcupTasting-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/cloudcup-tasting/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','cloth.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={reveal:[392,523,659],course:[330,440,523],finish:[392,494,587,784]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='course'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('cloudcup-tasting/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="薄雾山坡、茶果和瓷盏的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>云盏小宴</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">策略配牌 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 暗选拼茶</p><h2>云盏小宴</h2><p>挑一味茶果，把剩余递给对席。刚好的温度，比塞满托盘更重要。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入牌桌':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">CLOUDCUP TASTING · 开机</p><h1>'+(failed?'主题加载中断':'正在铺开茶桌')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>三轮，每轮五次。两席各挑自己一张暗牌；另一席只知道你是否已扣盏。两方都确认，才同时亮出，然后互换剩下的手牌。</li><li>牌的基分和菜类看牌面。每配成一对茶叶与果片加 3 分；当席指定类每张加 1 分。牌的温度加总，命中当席温度加 4 分，差一刻加 2 分。</li><li>每局每席可对一张牌回温 +2，只在双方一起揭晓时才消费。一轮结束双方都确认才能上下一席。三轮总分高者胜，同分先比较精确命中温度次数，仍同则和局。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('CLOUDCUP TASTING · 进入茶席','三道茶席，各有脾性。杯与心，都留一点余温。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>茶客昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>茶客昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>云盏小宴</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('茶席等候室','把房号交给另一位茶客，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候茶客')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>三席小宴 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const glyph=['♧','◉','✿','◇'];
const signed=n=>n>0?'＋'+n:n<0?'－'+(-n):'0';
function plate(id,{warm=false,tiny=false}={}){
 const c=CARDS[id];
 return '<span class="plate-face k'+c.k+(tiny?' compact':'')+'"><span aria-hidden="true" class="sig">'+glyph[c.k]+'</span><b>'+c.name+'</b>'+
 '<small>'+KINDS[c.k]+' · '+c.points+'分 · 温 '+signed(c.heat+(warm?2:0))+(warm?' · 回温':'')+'</small></span>';
}
function rows(g){
 const i=snapshot.seat,last=g.last, begun=last?.round===g.round;
 return '<section class="card scoreplate row">'+g.players.map((p,j)=>'<div class="'+(i===j?'you':'them')+'"><h2>'+e(p.name)+(i===j?' · 你':'')+'</h2><p><b>'+p.total+'</b> 累计分 · 精准 '+p.exact+' 席</p></div>').join('')+'</section>'+
 '<section class="card menu"><div class="row"><div><p class="eyebrow">第三轮前不提前判胜 · 第 '+(g.round+1)+' / 3 席</p><h2>'+g.menu.name+'</h2><p>'+g.menu.blurb+'</p></div>'+
 '<div class="temp">目标温度 <strong>'+g.menu.temperature+'</strong><span>应季 '+KINDS[g.menu.fav]+' 每张＋1</span></div></div></section>'+
 '<section class="card spread" aria-label="两席明牌托盘"><h2>明牌托盘</h2><div class="dishes">'+[i,1-i].map(j=>{
  const p=g.players[j],f=g.ready[j]?'已扣盏':'待暗选';
  return '<div class="tray"><header class="row"><b>'+e(p.name)+(j===i?' · 你':'')+'</b><small data-choice-state="'+j+'">'+(g.phase==='select'?f:'本席已裁')+'</small></header><div class="tray-cards">'+
   Array.from({length:PICKS},(_,x)=>{
    const p0=p.spread[x];
    return p0?'<div class="revealed'+(begun&&x===last.pick?' served':'')+'" data-public-card="'+p0.id+'">'+plate(p0.id,{warm:p0.warm,tiny:true})+'</div>':'<span class="empty" aria-label="空托盘位"></span>';
   }).join('')+'</div></div>';
 }).join('')+'</div></section>';
}
function choose(g){
 const i=snapshot.seat,p=g.players[i],o=g.players[1-i];
 const locked=g.ready[i],picked=preview&&p.hand.includes(preview.id)?preview:null;
 const current=picked?score([...p.spread,picked],g.round):null;
 return '<section class="card hand"><div class="row"><h2>你的手牌</h2><small>对手尚有 '+o.count+' 张 · 不见正面</small></div><div class="hands">'+p.hand.map(id=>{
  const chosen=picked?.id===id||g.ownPending?.id===id;
  return '<button data-hand="'+id+'" class="card-pick'+(chosen?' selected':'')+'" aria-pressed="'+chosen+'" '+(locked?'disabled':'')+' aria-label="选 '+CARDS[id].name+'">'+plate(id,{warm:chosen&&(picked?.warm||g.ownPending?.warm)})+'</button>';
 }).join('')+'</div>'+
 (locked?'<p class="hold" role="status">你的选择已扣盏，等另一席。现在不能更改。</p>':
  picked?'<div class="draft" role="status"><p><b>'+CARDS[picked.id].name+'</b> · 若此刻结算，温 '+current.heat+' / 目标 '+current.goal+'，已见牌 '+current.total+' 分。</p>'+
   '<div class="row">'+(p.used?'':'<button data-warm aria-pressed="'+picked.warm+'">'+(picked.warm?'已选回温＋2 · 可取消':'一次回温＋2')+'</button>')+
   '<button data-cancel>取消预览</button><button class="prime" data-confirm>确认暗选</button></div></div>':
  '<p class="muted">先挑一张，确认才会扣盏。另一席也确认后才同时明示。</p>')+
 '<details><summary>配茶与计分规则</summary>'+help()+'</details></section>';
}
function summary(g){
 const i=snapshot.seat,last=g.history.at(-1), f=g.finish;
 const top=f?(f.winner===null?'两席平分':e(g.players[f.winner].name)+' 赢得云盏宴'):g.menu.name+' · 本席结算';
 const footer=f?'<button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button>':
  '<button class="prime" data-next-course '+(g.next[i]?'disabled':'')+'>'+(g.next[i]?'等待另一席确认':'确认下一席')+'</button>';
 const histories=f?g.history:[last];
 return '<section class="card ending"><p class="eyebrow">'+(f?'BANQUET COMPLETE · 最终结算':'TEA COURSE COMPLETE · 本席小结')+'</p><h2>'+top+'</h2>'+
 histories.map(h=>'<article class="row breakdown"><h3>'+MENUS[h.round].name+'</h3>'+h.scores.map((q,j)=>'<div><b>'+e(g.players[j].name)+' '+q.total+' 分</b><small>基础 '+q.basic+' · 茶果 '+q.pairs+' · 应季 '+q.flavor+' · 温度 '+q.heat+'/'+q.goal+'（奖 '+q.temp+'）</small></div>').join('')+'</article>').join('')+
 (f?'<p>三席总分 '+f.totals[0]+' : '+f.totals[1]+' · 精确温度 '+f.exact[0]+' : '+f.exact[1]+'</p>':'<p>两席读完小结再上下一席，余牌已用完。</p>')+footer+'</section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-stage="'+(g.stage??'')+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'" data-seq="'+g.seq+'">'+roomTop()+
  '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 第 '+(g.round+1)+' 席 · '+g.pick+' / 5 次开盏</p><h1>云盏小宴</h1></div>'+
  (g.phase==='select'?'<div class="tea-round">'+rows(g)+choose(g)+'</div>':summary(g)+rows(g))+'</section>';
}
function draw(){
 $('#exit').hidden=!loaded||!snapshot;sound.hidden=!loaded;
 const id=document.activeElement?.getAttribute('data-hand');
 stage.innerHTML=loaded?(snapshot?(snapshot.game?tabletop(snapshot.game):waiting()):homes()):loading||failed?loader():lobby();
 if(id&&/^c[0-3][1-8]$/.test(id))stage.querySelector('[data-hand="'+id+'"]:not(:disabled)')?.focus({preventScroll:true});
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
 const g=snapshot?.game,i=snapshot?.seat;
 if(g?.phase==='select'&&!g.ready[i]){
  if(hit.dataset.hand&&g.players[i].hand.includes(hit.dataset.hand)){
   preview={id:hit.dataset.hand,warm:false};draw();return;
  }
  if(preview&&hit.dataset.warm!==undefined&&!g.players[i].used){preview.warm=!preview.warm;draw();return;}
  if(hit.dataset.cancel!==undefined){preview=null;draw();return;}
  if(preview&&hit.dataset.confirm!==undefined){
   send('act',{action:{kind:'choose',stage:g.stage,...preview}});return;
  }
 }
 if(g?.phase==='interlude'&&hit.dataset.nextCourse!==undefined&&!g.next[i]){
  send('act',{action:{kind:'next',stage:g.stage}});return;
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','cloudcup-tasting/entered')==='yes')loadTheme();
setInterval(poll,570);
