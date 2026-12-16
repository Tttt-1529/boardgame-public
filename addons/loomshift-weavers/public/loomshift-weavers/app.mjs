import {SIDE,END,SHIFTS,TILES,COLORS,KNOT,orientation,placement,fits,tally} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='loomshift-weavers/v2/room/', tabKey='loomshift-weavers/v2/selected';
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
 const old=parse(get('localStorage','loomshift-weavers/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('loomshift-weavers/v1');}catch{}
}
function assign(v){if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;const old=snapshot;snapshot=v;preview=null;draw();if(old?.game&&old.match===v.match&&v.game?.n>old.game.n){const x=v.game.notes.at(-1);play(v.game.phase==='finished'?'finish':x.kind);}}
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
 return navigator.locks?.request?navigator.locks.request('loomshift-weavers/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/loomshift-weavers/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-LoomshiftWeavers-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/loomshift-weavers/';
let loaded=false,loading=false,sequence=0,step=0,failed=false;
const assets=['cover.svg','loom.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={weave:[293.66,392,523.25],wind:[220,293.66],finish:[329.63,392,523.25,659.25]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='wind'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('loomshift-weavers/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="暖灯、梭子与桌面织框的原创封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>时织纹坊</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">策略拼图 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 织坊经济</p><h2>时织纹坊</h2><p>挑色、接边、缝入每一片布。线轴够用时，也别忘了留一点织时。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入牌桌':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">LOOMSHIFT WEAVERS · 开机</p><h1>'+(failed?'主题加载中断':'正在铺开织布台')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>织时较落后者动，走到并列时刚到者继续；可能连续织数次。买公共织片需要线轴，也会走织时。可以旋转和翻面。</li><li>织片只能铺空格。同色接到已有的不同织片，返最多 2 个线轴；进度经过金点按已织花纹领收入。没有合适织片就绕线到领先一格并补线轴。每座有一次线结补角。</li><li>双方织到第 '+END+' 格结算：余线轴＋已填格－空格＋每满一整行或列 3 分。同分先看谁缺格少，仍相同则先到刻度末端者胜。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('LOOMSHIFT WEAVERS · 进入工坊','两个布框、四份织片。准备好，再上织布台。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>织匠昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>织匠昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>时织纹坊</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('工坊等候室','把房号交给另一位织匠，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候织匠')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>标准纹坊 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const color=h=>COLORS[h]??'原色线结', active=g=>g.phase==='playing'&&g.active===snapshot.seat;
function tilesvg(tile,rot=0){
 const cells=orientation(tile,rot),maxX=Math.max(...cells.map(x=>x[0]))+1,maxY=Math.max(...cells.map(x=>x[1]))+1;
 return '<svg class="mini h'+tile.h+'" viewBox="0 0 '+20*maxX+' '+20*maxY+'" aria-hidden="true">'+cells.map(([x,y])=>
  '<rect x="'+(x*20+1)+'" y="'+(y*20+1)+'" width="18" height="18" rx="3"/><path d="M'+(x*20+4)+' '+(y*20+16)+'l12-12"/>').join('')+'</svg>';
}
const tileFor=id=>id==='knot'?KNOT:TILES[id];
function previewNow(g,i){
 const p=preview;
 return p&&p.at!==null?placement(g,i,p.id,p.turn,p.at%SIDE,Math.floor(p.at/SIDE)):null;
}
function board(g,i){
 const p=g.players[i], own=i===snapshot.seat, draft=own?previewNow(g,i):null,last=g.notes.at(-1);
 return '<section class="card loom-panel '+(own?'my-loom':'other-loom')+'"><header class="row"><h2>'+e(p.name)+'的织框'+(own?' · 你':'')+'</h2><small>共铺 '+tally(p).filled+' / 49 格</small></header>'+
 '<div role="group" class="loom" aria-label="'+(own?'自己的织框':'对方的织框')+'">'+p.board.map((c,j)=>{
  const x=j%SIDE+1,y=Math.floor(j/SIDE)+1, mark=draft?.cells.includes(j);
  const css='sq '+(c?'stitched h'+c.h:'')+(mark?' ghost h'+tileFor(preview.id).h:'')+
   (last?.seat===i&&last.cells?.includes(j)?' appeared':'');
  const label='第 '+y+' 行，第 '+x+' 列'+(c?'，'+color(c.h)+(own&&preview?'，可试作锚点':''):mark?'，将铺到这里':'，空格');
  return own?'<button data-cell="'+j+'" type="button" class="'+css+'" aria-label="'+label+'" '+(active(g)&&preview?'':'disabled')+'>'+((j%SIDE===0)?'<span>'+y+'</span>':'')+'</button>':
    '<span class="'+css+'" aria-label="'+label+'"></span>';
 }).join('')+'</div></section>';
}
function market(g){
 const ids=[...g.market];if(!g.players[snapshot.seat].knot)ids.push('knot');
 return '<section class="card market"><h2>织片架</h2><p class="muted">普通补货余 '+g.pile+' 片 · 选一片后，再点织框里的左上锚点。</p><div class="piece-row">'+ids.map(id=>{
 const t=tileFor(id), on=preview?.id===id, allowed=active(g)&&fits(g,snapshot.seat,id);
 return '<button class="piece h'+t.h+(on?' selected':'')+'" data-tile="'+id+'" type="button" aria-pressed="'+on+'" '+(allowed?'':'disabled')+'>'+
 tilesvg(t)+'<b>'+t.name+'</b><span>线 '+t.pay+' · 时 '+t.time+'</span><small>'+(t.income?'每次发薪 ＋'+t.income:id==='knot'?'全局一次':'无底薪')+'</small></button>';
 }).join('')+'</div></section>';
}
function shuttle(g){
 return '<section class="card shuttle"><h2>织时轨道</h2><div class="track">'+Array.from({length:END+1},(_,i)=>'<span class="notch '+(SHIFTS.includes(i)?'payday ':'')+(i%4===0?'major':'')+'" title="第 '+i+' 格">'+
  g.players.map((p,j)=>p.time===i?'<b class="peg p'+j+'" aria-label="'+e(p.name)+'在'+i+'格">'+(j+1)+'</b>':'').join('')+
  (i%4===0?'<small>'+i+'</small>':'')+'</span>').join('')+'</div>'+
  '<div class="row readouts">'+g.players.map((p,i)=>'<span><b class="dot p'+i+'">'+(i+1)+'</b> '+e(p.name)+' · '+p.time+' 时 / '+p.yarn+' 线 · 发薪＋'+p.yield+'</span>').join('')+'</div></section>';
}
function progress(g){
 const i=snapshot.seat, p=preview,t=p&&tileFor(p.id), a=previewNow(g,i), owner=active(g), last=g.notes.at(-1);
 const text=last?(e(g.players[last.seat].name)+(last.kind==='wind'?'绕回 '+last.earned+' 个线轴':'织入「'+e(last.name)+'」'+(last.rebate?'，接边返 '+last.rebate:''))+(last.income?' · 发薪 ＋'+last.income:'')):'还没接第一道色线';
 if(g.result){
  return '<section class="card ending"><p class="eyebrow">WORKSHOP COMPLETE · 成品结算</p><h2>'+e(g.players[g.result.winner].name)+' 赢得织坊评审</h2><div class="row scores">'+g.result.scores.map((r,i)=>'<div><b>'+e(g.players[i].name)+' · '+r.total+' 分</b><p>'+r.yarn+' 线轴＋'+r.filled+' 已织格－'+r.empty+' 空格＋'+(3*r.ribbons)+' 整行列</p></div>').join('')+'</div>'+
   '<p class="muted">'+(g.result.tie?'同分同缺格，由先抵达末刻者获得胜利。':'两张成品都保留，可以查看每一格。')+'</p><button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
 }
 return '<section class="card current '+(owner?'mine':'')+'"><p class="eyebrow">'+text+'</p><h2>'+(owner?'轮到你织':'正在等 '+e(g.players[g.active].name))+'</h2>'+
  (owner?(t?'<div class="row"><span>'+tilesvg(t,p.turn)+' '+e(t.name)+'</span><button data-rotate>转 90°</button><button data-flip>翻面</button><button data-clear>取消选中</button></div>'+
   '<p class="muted">'+(a?'此处可铺：占 '+a.cells.length+' 格，付 '+t.pay+' 线，接边返 '+a.rebate+'，走 '+t.time+' 时。':p.at===null?'在织框点左上锚点。锚点可已有布，仅织片实际覆盖的位置不能重叠。':'这里会重叠或越界，请换一格。')+'</p>'+
   (a?'<button class="prime" data-commit>确认织入</button>':''):
   '<p class="muted">先选一片布，或绕线补资源。</p><button data-wind>绕线 · 补 '+(Math.min(END,Math.max(g.players[i].time+1,g.players[1-i].time+1))-g.players[i].time)+' 线</button>'):'')+
  '<details><summary>查看规则</summary>'+help()+'</details></section>';
}
function tabletop(g){
 const i=snapshot.seat;
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+g.active+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'">'+roomTop()+
 '<div class="board-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 第 '+g.n+' 手</p><h1>时织纹坊</h1></div>'+shuttle(g)+
 '<div class="play '+(g.result?'final-layout':'round-layout')+'">'+(g.result?progress(g):market(g))+board(g,i)+(g.result?'':progress(g))+board(g,1-i)+'</div></section>';
}
function draw(){
 $('#exit').hidden=!loaded||!snapshot;
 sound.hidden=!loaded;
 const old=document.activeElement?.getAttribute('data-cell');
 stage.innerHTML=loaded?(snapshot?(snapshot.game?tabletop(snapshot.game):waiting()):homes()):loading||failed?loader():lobby();
 if(old&&/^\d{1,2}$/.test(old))stage.querySelector('[data-cell="'+old+'"]:not(:disabled)')?.focus({preventScroll:true});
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
  catch{set('房号 '+snapshot.code+' · '+u.href);}
  return;
 }
 const g=snapshot?.game,i=snapshot?.seat;
 if(hit.dataset.tile){
  const id=hit.dataset.tile;
  if(g&&active(g)&&fits(g,i,id)){preview={id,turn:0,at:null};draw();}
  return;
 }
 if(preview){
  if(hit.dataset.rotate!==undefined)preview.turn=(preview.turn&4)|((preview.turn+1)&3);
  else if(hit.dataset.flip!==undefined)preview.turn^=4;
  else if(hit.dataset.cell!==undefined)preview.at=Number(hit.dataset.cell);
  else if(hit.dataset.clear!==undefined)preview=null;
  else if(hit.dataset.commit!==undefined&&g&&previewNow(g,i)){
   send('act',{action:{kind:'weave',id:preview.id,turn:preview.turn,x:preview.at%SIDE,y:Math.floor(preview.at/SIDE)}});return;
  }
  else return;
  draw();return;
 }
 if(hit.dataset.wind!==undefined){send('act',{action:{kind:'wind'}});return;}
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','loomshift-weavers/entered')==='yes')loadTheme();
setInterval(poll,570);
