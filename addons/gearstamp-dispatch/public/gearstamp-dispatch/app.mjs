import {ROWS,COLS,SQUARES,DIR,ARROWS,BEATS,MAX_ROUNDS,belt,forecast} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='gearstamp-dispatch/v2/room/', tabKey='gearstamp-dispatch/v2/selected';
let seat=null,snapshot=null,epoch=0,locked=false,polling=false,program=[];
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
 const old=parse(get('localStorage','gearstamp-dispatch/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('gearstamp-dispatch/v1');}catch{}
}
function runAnimation(frame){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!frame?.beats.length)return;
 const cells=[...stage.querySelectorAll('[data-floor]')].map(e=>e.getBoundingClientRect());
 for(const i of [0,1]){
  const bot=stage.querySelector('[data-cart="'+i+'"]');if(!bot?.animate)continue;
  const path=[frame.starts[i],...frame.beats.flatMap(p=>[p.mid[i],p.ends[i]])];
  const end=cells[path.at(-1)],steps=path.map((x,j)=>{
   const z=cells[x];return {offset:j/(path.length-1),transform:'translate('+(z.x-end.x)+'px,'+(z.y-end.y)+'px)'};
  });
  bot.animate(steps,{duration:frame.beats.length*230,easing:'ease-in-out'});
 }
}
function assign(v){
 if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;
 const old=snapshot;
 if(v.match!==old?.match||v.game?.stage!==old?.game?.stage||v.game?.ready?.[v.seat])program=[];
 snapshot=v;
 animateNote=old?.game&&old.match===v.match&&v.game?.last?.round!==old.game.last?.round?v.game.last:null;
 draw();
 if(animateNote){runAnimation(animateNote);play(v.game.phase==='finished'?'finish':'roll');}
 animateNote=null;
}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;program=[];selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('gearstamp-dispatch/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/gearstamp-dispatch/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-GearstampDispatch-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/gearstamp-dispatch/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','felt.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={roll:[294,440,523],finish:[330,440,587,740]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='roll'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('gearstamp-dispatch/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="碧蓝与暖橙的两个巡检车在车间警戒带间的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>齿印巡厂</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">双人 · 三拍机关策略 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 编程与传送</p><h2>齿印巡厂</h2><p>每回合为巡检车塞入三拍指令。双方一起起跑，传送带每轮倒转。收齐同色两枚巡检戳，再把车开回自己的站。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入齿轮厂':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">GEARSTAMP DISPATCH · 开机</p><h1>'+(failed?'主题加载中断':'正在打开齿轮厂')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>双方各排三拍，上、右、下、左和待机可以重复使用。只有两边都封签才会公开并同步执行。</li><li>每拍先按程序，再按落脚格传送带挪一次。墙、边、同格争抢、正面对调或闯入未走开的车都会停止该段；可以跟进对手已经让出的格。传送带每一轮整体反向，程序空拍也可能被带走。</li><li>车每拍停稳后可收本席同色戳。集齐两枚回到本站立即获胜；同拍归站则平局。满 12 轮，先比戳数，再比避开墙的静态步数到最近的未验戳；已收齐则比到本站。忽略车和皮带，仍平即和局。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('GEARSTAMP DISPATCH · 进入齿轮厂','排三步、听齿轮，判断下一次两辆车会在哪一格相遇。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>机匠昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>机匠昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>齿印巡厂</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('齿轮厂等候室','把房号交给另一位机匠，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候机匠')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>巡检厂房 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const ico=(i)=>'<svg aria-hidden="true" viewBox="0 0 50 42"><path d="M8 16h34v17H8Z" class="track"/><rect x="12" y="10" width="26" height="21" rx="8" class="cart-shell"/><path d="M21 12V5m0 0h5M13 23h24" class="cart-detail"/><circle cx="20" cy="19" r="2.5" class="eye"/><circle cx="30" cy="19" r="2.5" class="eye"/><path d="M15 33v4m8-4v4m5-4v4m7-4v4" class="groove"/><path d="m24 25 3 2-3 2-3-2Z" class="shine"/></svg>';
const coord=i=>'第 '+(Math.floor(i/COLS)+1)+' 行，第 '+(i%COLS+1)+' 列';
const coords=i=>[100*(i%COLS)+50,100*Math.floor(i/COLS)+50];
const blockedName={wall:'墙或边',swap:'迎头对调',same:'争抢同格',occupied:'对方未让出'};
function scores(g){
 return '<div class="scorebar">'+g.players.map((p,i)=>'<section class="crew-score p'+i+'">'+
  '<span class="mascot p'+i+'">'+ico(i)+'</span><div><h2>'+e(p.name)+(snapshot.seat===i?' · 你':'')+'</h2>'+
  '<p><b>'+g.stamps[i].length+' / 2</b> 戳 · '+(g.ready[i]?'已封签':'待编程')+'</p></div></section>').join('')+'</div>';
}
function line(a,b,k,step){
 if(a===b)return '';
 const [x,y]=coords(a),[u,v]=coords(b);
 return '<line class="'+k+'" data-beat="'+step+'" x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"/>';
}
function board(g){
 const i=snapshot.seat,r=g.phase==='finished'?Math.max(0,g.round-1):g.round;
 const own=g.ownPending??program,path=g.phase==='run'?forecast(g.map,g.positions[i],r,own):[];
 const fx=animateNote?.beats??[];
 return '<section class="card board"><div class="row board-head"><div><p class="eyebrow">FLOOR PLAN · '+ROWS+' × '+COLS+'</p><h2>巡检厂房</h2></div><small>'+(r%2?'齿带已反向':'齿带正向')+' · 两车同步</small></div>'+
 '<div class="floor-wrap"><div class="floor" role="group" aria-label="五行六列巡检厂图">'+Array.from({length:SQUARES},(_,n)=>{
  const b=belt(g.map,n,r),stone=g.map.walls.includes(n),h=g.map.homes.indexOf(n), j=g.map.marks.findIndex(q=>q.includes(n));
  const seat=g.positions.indexOf(n),got=j>=0&&g.stamps[j].includes(n);
  const label=coord(n)+(stone?'，墙':h>=0?'，'+e(g.players[h].name)+'车站':b!=='H'?'，传送'+DIR[b]:j>=0?'，'+e(g.players[j].name)+'的巡检戳'+(got?'已验':'未验'):'')+(seat>=0?'，'+e(g.players[seat].name)+'的车':'');
  return '<div data-floor="'+n+'" class="tile'+(stone?' wall':'')+(h>=0?' home p'+h:'')+(j>=0?' stamp p'+j:'')+
   (got?' read':'')+(b!=='H'?' belt':'')+'" role="img" aria-label="'+label+'">'+
   (stone?'<span aria-hidden="true">▧</span>':h>=0?'<span class="tile-mark" aria-hidden="true">◈</span>':b!=='H'?'<span class="tape" aria-hidden="true">'+ARROWS[b]+'</span>':j>=0?'<span class="tile-mark" aria-hidden="true">'+(got?'✓':'✦')+'</span>':'')+
   (seat>=0?'<span class="cart p'+seat+'" data-cart="'+seat+'">'+ico(seat)+'</span>':'')+'</div>';
 }).join('')+'</div><svg class="tracks" viewBox="0 0 600 500" preserveAspectRatio="none" aria-hidden="true">'+
  path.map((p,j)=>line(p.from,p.mid,'guide',j)+line(p.mid,p.to,'guide belt-guide',j)).join('')+
  fx.map((p,j)=>[0,1].map(i=>line(p.starts[i],p.mid[i],'live-path p'+i,j)+line(p.mid[i],p.ends[i],'live-path belt-guide p'+i,j)).join('')).join('')+
  '</svg></div><p class="muted floor-key">◈ 本站 · ✦ 未验戳 · 箭头齿带。预览不假设另一辆车的位置。</p></section>';
}
function programs(g,seat){
 const isLocked=g.ready[seat], cards=g.ownPending??program;
 return '<section class="card actions live"><p class="eyebrow">PROGRAM · 第 '+(g.round+1)+' / '+MAX_ROUNDS+' 轮</p><h2>'+(isLocked?'本轮已封签':'为你的巡检车排三拍')+'</h2>'+
 '<div class="registers">'+Array.from({length:BEATS},(_,i)=>'<button type="button" data-pop="'+i+'" '+(isLocked||!cards[i]?'disabled':'')+' aria-label="第 '+(i+1)+' 拍 '+(cards[i]?DIR[cards[i]]:'未放')+'">'+
 '<small>'+('0'+(i+1))+'</small><b>'+(cards[i]?ARROWS[cards[i]]:'·')+'</b></button>').join('')+'</div>'+
 (isLocked?'<p>等另一席。封签前，对手没有看到你的指令。</p>':
  '<div class="command-bank">'+Object.entries(DIR).map(([d,label])=>'<button type="button" data-dir="'+d+'" '+(program.length>=BEATS?'disabled':'')+'><b>'+ARROWS[d]+'</b><span>'+label+'</span></button>').join('')+'</div>'+
  '<p class="muted">点已选指令可删其一。虚线只估本车走法，真实碰撞以执行为准。</p>'+
  '<div class="row"><button data-clear '+(program.length?'':'disabled')+'>清空重排</button><button class="prime" data-confirm '+(program.length===BEATS?'':'disabled')+'>封签并等待</button></div>')+
 '<details><summary>三拍厂房规则</summary>'+help()+'</details></section>';
}
function runLog(g){
 const q=g.last;if(!q)return '';
 return '<section class="card log"><div class="row board-head"><h2>上一轮双色路线</h2><small>第 '+(q.round+1)+' 轮 · 执行 '+q.beats.length+' / 3 拍</small></div>'+
 '<div class="turn-codes">'+q.commands.map((c,i)=>'<div class="turn-code p'+i+'"><b>'+e(g.players[i].name)+'</b> '+c.map(d=>ARROWS[d]).join(' ')+'</div>').join('')+'</div>'+
 '<ol>'+q.beats.map((b,k)=>'<li>第 '+(k+1)+' 拍：'+b.ends.map((p,i)=>e(g.players[i].name)+' 到'+coord(p)+
 (b.stamp[i]!==null?'，验戳':'')+(b.blocked[i]?'，指令停于'+blockedName[b.blocked[i]]:'')+
 (b.beltBlocked[i]?'，齿带停于'+blockedName[b.beltBlocked[i]]:'')).join('；')+'</li>').join('')+'</ol></section>';
}
function ending(g){
 const f=g.finish,i=snapshot.seat;
 return '<section class="card ending"><p class="eyebrow">FACTORY CLOSED · 对局结算</p><h2>'+
 (f.winner===null?'双车同功':e(g.players[f.winner].name)+' 赢得巡检挑战')+'</h2><p>'+
 (f.reason==='returned'?'收齐戳并归站':'第 12 轮结束')+' · 巡检戳 '+f.counts.join(' : ')+' · 静态步 '+f.distances.map(x=>x??'—').join(' : ')+'</p>'+
 '<button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'" data-stage="'+(g.stage??'')+'">'+roomTop()+
 '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 已完成 '+g.round+' 轮</p><h1>齿印巡厂</h1></div>'+scores(g)+
 (g.phase==='run'?'<div class="field-layout">'+board(g)+programs(g,snapshot.seat)+runLog(g)+'</div>':ending(g)+board(g)+runLog(g))+'</section>';
}
function draw(){
 $('#exit').hidden=!loaded||!snapshot;sound.hidden=!loaded;
 const key=document.activeElement?.getAttribute('data-dir');
 stage.innerHTML=loaded?(snapshot?(snapshot.game?tabletop(snapshot.game):waiting()):homes()):loading||failed?loader():lobby();
 if(key&&Object.hasOwn(DIR,key))stage.querySelector('[data-dir="'+key+'"]:not(:disabled)')?.focus({preventScroll:true});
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
  if(stamp===epoch){assign(v);set();}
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
 if(g?.phase==='run'&&!g.ready[snapshot.seat]){
  if(hit.dataset.clear!==undefined){program=[];draw();return;}
  if(hit.dataset.pop!==undefined){program.splice(Number(hit.dataset.pop),1);draw();return;}
  if(hit.dataset.dir&&Object.hasOwn(DIR,hit.dataset.dir)&&program.length<BEATS){program.push(hit.dataset.dir);draw();return;}
  if(hit.dataset.confirm!==undefined&&program.length===BEATS){send('act',{action:{kind:'program',stage:g.stage,cmds:[...program]}});return;}
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','gearstamp-dispatch/entered')==='yes')loadTheme();
setInterval(poll,570);
