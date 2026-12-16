import {SIDE,HALF_LIMIT,FLOWERS,flower} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='rainstep-terraces/v2/room/', tabKey='rainstep-terraces/v2/selected';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,preview=null;
const e=v=>String(v??'').replace(/[&<>"']/gu,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const set=(s='')=>{status.textContent=s;};
let selected=null,animateNote=null;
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
 const old=parse(get('localStorage','rainstep-terraces/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('rainstep-terraces/v1');}catch{}
}
function assign(v){
 if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;
 const old=snapshot; snapshot=v;preview=null;selected=null;
 animateNote=old?.game&&old.match===v.match&&v.game?.n>old.game.n?v.game.notes.at(-1):null;
 draw();
 if(animateNote){
  if(animateNote.kind==='walk'){
   const from=stage.querySelector('[data-cell="'+animateNote.from+'"]'), to=stage.querySelector('[data-cell="'+animateNote.to+'"]');
   if(from&&to){
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    to.style.setProperty('--hop-x',(a.x-b.x+(a.width-b.width)/2)+'px');
    to.style.setProperty('--hop-y',(a.y-b.y+(a.height-b.height)/2-(v.game.ground[animateNote.from].h-v.game.ground[animateNote.to].h)*b.height*.08)+'px');
   }
  }
  play(v.game.phase==='finished'?'finish':Number.isInteger(animateNote.bloom)?'bloom':animateNote.kind);
 }
 animateNote=null;
}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;selected=null;selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('rainstep-terraces/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/rainstep-terraces/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-RainstepTerraces-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/rainstep-terraces/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','felt.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={walk:[349],raise:[293,392],gate:[220,262],bloom:[440,587,740],finish:[349,440,523,698]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='walk'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('rainstep-terraces/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="雨雾梯田、园师与三色花的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>雨阶花台</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">双人 · 立体构筑策略 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 走台与种植</p><h2>雨阶花台</h2><p>带两位园师移动，抬高邻近花台，抢先采齐露铃、绯萼与金盏。你亲手铺的台阶，也可能被对手借走。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入花台':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">RAINSTEP TERRACES · 开机</p><h1>'+(failed?'主题加载中断':'正在打开雨园')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>每手选择自己一位园师，走到相邻一格，含斜线。一次最多升一级，可以下降多级；有人或排水盖的格子不可走。</li><li>落脚后须在邻近空格垫高一级，最多三级。每席有一次排水盖，可盖住相邻的二级或三级空格；此格以后不能踏入或垫高。</li><li>走到三级采到该格花色，每席每种只记一次。最先集齐三色或对手无合法走法时获胜。走完 30 手则先比花种数，再比双方两位园师高度合计，仍同即和局。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('RAINSTEP TERRACES · 进入雨园','两方各有两位园师，雨水落下前把花园变成你的路线。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>园师昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>园师昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>雨阶花台</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('雨园等候室','把房号交给另一位园师，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候园师')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>春雨花台 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const own=g=>g.phase==='playing'&&g.active===snapshot.seat;
const coord=i=>'第 '+(Math.floor(i/SIDE)+1)+' 行，第 '+(i%SIDE+1)+' 列';
const flowerHTML=(f,extra='')=>'<i aria-hidden="true" class="petal f'+f+' '+extra+'">✿</i>';
const crewIcon=(i)=>'<svg aria-hidden="true" class="gardener p'+i+'" viewBox="0 0 34 42"><ellipse cx="17" cy="38" rx="12" ry="3" fill="#142b247f"/><path d="m12 26-1 11m11-11 1 11" fill="none" stroke="#254044" stroke-width="4" stroke-linecap="round"/><path class="outer" d="M7 30l4-17h12l5 17Q17 36 7 30Z" stroke="#154648" stroke-width="1.4"/><ellipse cx="17" cy="14" rx="7" ry="8" fill="#ffddbc"/><path class="hood" d="M7 14q1-11 10-10 9 0 11 10-8-3-21 0Z" stroke="#154648" stroke-width="1.2"/><circle cx="15" cy="14" r=".8" fill="#314342"/><circle cx="20" cy="14" r=".8" fill="#314342"/><path d="m18 22 4 3-4 4-4-4Z" fill="#fffbdc"/></svg>';
function scorebar(g){
 return '<div class="scorebar">'+g.players.map((p,i)=>'<section class="crew-score p'+i+'"><div class="crew-badge">'+crewIcon(i)+'</div><div><h2>'+e(p.name)+(snapshot.seat===i?' · 你':'')+'</h2><div class="bloom-list">'+FLOWERS.map((f,k)=>'<span class="'+(p.blooms.includes(k)?'earned':'')+'">'+flowerHTML(k)+' '+f+(p.blooms.includes(k)?' ✓':'')+'</span>').join('')+'</div><small>'+(p.gated?'已用排水盖':'排水盖 1 枚')+'</small></div></section>').join('')+'</div>';
}
const legalWalk=(g,from,to)=>g.legal.some(x=>x.kind==='walk'&&x.from===from&&x.to===to);
const cultivation=(g,at)=>g.legal.filter(x=>x.kind!=='walk'&&x.at===at);
function board(g){
 const your=own(g), walking=g.step==='walk';
 return '<section class="card board"><div class="row board-head"><div><p class="eyebrow">HILLSIDE · 5 × 5</p><h2>花台俯视图</h2></div><small>浅框可点 · 格角显示高度</small></div>'+
 '<div class="garden" role="group" aria-label="五行五列花园">'+g.ground.map((x,i)=>{
  const s=g.crews.findIndex(c=>c.includes(i)), acting=walking&&your&&g.legal.some(a=>a.kind==='walk'&&a.from===i), to=walking&&your&&selected!==null&&legalWalk(g,selected,i);
  const build=!walking&&your&&cultivation(g,i).length>0, enabled=acting||to||build;
  const fx=(animateNote?.to===i||animateNote?.at===i)?' fx-'+(Number.isInteger(animateNote?.bloom)?'bloom':animateNote.kind):'';
  return '<button data-cell="'+i+'" type="button" data-height="'+x.h+'" class="bed lvl'+x.h+(enabled?' live-bed':'')+(acting?' can-guide':'')+(to?' can-walk':'')+(build?' can-build':'')+(selected===i||preview?.at===i||preview?.to===i?' picked':'')+(x.gate?' gated':'')+fx+
   '" aria-label="'+coord(i)+'，'+x.h+' 级，'+FLOWERS[flower(i)]+(x.gate?'，排水盖':'')+(s>=0?'，'+e(g.players[s].name)+'的园师':'')+(to?'，可移动':build?'，可施工':'')+'" '+(enabled?'':'disabled')+'>'+
   '<span class="garden-base"></span><span class="garden-top"></span><b class="height">'+x.h+'</b>'+flowerHTML(flower(i),'label-flower')+
   (x.gate?'<span class="gate-mark" aria-hidden="true">▥</span>':s>=0?crewIcon(s):x.h===3?flowerHTML(flower(i),'open-flower'):'')+'</button>';
 }).join('')+'</div><p class="muted garden-key"><span>0 泥床 · 1–3 级花台</span><span>▥ 排水盖，不能通行</span></p></section>';
}
function noteText(g){
 const n=g.notes.at(-1);if(!n)return '细雨刚落，选择第一位园师。';
 return e(g.players[n.seat].name)+(n.kind==='walk'?' 走到'+coord(n.to)+(Number.isInteger(n.bloom)?'，采到'+FLOWERS[n.bloom]:''):n.kind==='raise'?' 抬高'+coord(n.at)+'到 '+n.height+' 级':' 给'+coord(n.at)+'装上排水盖');
}
function panel(g){
 const f=g.finish, active=own(g), me=snapshot.seat;
 if(f){
  const rule={bouquet:'三色已经采齐',rain:'第 30 手雨停', 'no-path':'下家没有能完成的走台手'}[f.reason];
  return '<section class="card ending"><p class="eyebrow">GARDEN CLOSED · 对局结算</p><h2>'+(f.winner===null?'雨后和局':e(g.players[f.winner].name)+' 赢得雨园')+'</h2><p>'+rule+' · 花种 '+f.scores.join(' : ')+' · 高度 '+f.elevations.join(' : ')+'</p>'+
    '<button class="prime" data-room="again">'+(snapshot.players[me].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
 }
 const walk=g.step==='walk', list=preview?.kind==='work'?cultivation(g,preview.at):[];
 let plan='';
 if(preview?.kind==='walk'){
  const h=g.ground[preview.to].h,k=flower(preview.to),fresh=h===3&&!g.players[me].blooms.includes(k);
  plan='<div class="draft"><p>'+coord(preview.to)+' · '+h+' 级'+(fresh?' · 采'+FLOWERS[k]:'')+'</p><button class="prime" data-confirm="walk">确认走台</button></div>';
 }
 if(list.length)plan='<div class="draft"><p>'+coord(preview.at)+' · '+g.ground[preview.at].h+' 级</p><div class="row">'+list.map(x=>'<button type="button" class="prime" data-confirm="'+x.kind+'">'+(x.kind==='raise'?'确认抬高':'扣一枚排水盖')+'</button>').join('')+'</div></div>';
 return '<section class="card actions'+(active?' live':'')+'"><p class="eyebrow">'+noteText(g)+'</p><h2>'+
  (active?(walk?'轮到你走台':'轮到你施工'):'等 '+e(g.players[g.active].name)+(walk?' 走台':' 施工'))+'</h2>'+
  (active?'<p>'+(walk?(selected===null?'点一个自己的园师。':'点浅绿框的邻格预览，不会自动提交。'):'给邻近空格垫高一级，或用本席唯一的排水盖。')+'</p>'+
   (selected!==null||preview?'<button data-clear>取消预览</button>':'')+plan:'')+
  '<details><summary>雨园规则</summary>'+help()+'</details></section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+g.active+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'" data-step="'+g.step+'">'+roomTop()+
 '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 已确认 '+g.n+' 次操作 · '+g.turns+' / '+HALF_LIMIT+' 手</p><h1>雨阶花台</h1></div>'+scorebar(g)+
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
  if(hit.dataset.clear!==undefined){preview=null;selected=null;draw();return;}
  if(hit.dataset.cell!==undefined){
   const at=Number(hit.dataset.cell);
   if(g.step==='walk'){
    if(g.legal.some(x=>x.kind==='walk'&&x.from===at)){selected=at;preview=null;draw();}
    else if(selected!==null&&legalWalk(g,selected,at)){preview={kind:'walk',from:selected,to:at};draw();}
   }else if(cultivation(g,at).length){preview={kind:'work',at};draw();}
   return;
  }
  if(preview&&hit.dataset.confirm){
   const k=hit.dataset.confirm;
   const p=g.legal.find(x=>x.kind===k&&(k==='walk'?x.from===preview.from&&x.to===preview.to:x.at===preview.at));
   if(p)send('act',{action:p});return;
  }
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','rainstep-terraces/entered')==='yes')loadTheme();
setInterval(poll,570);
