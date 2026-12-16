import {IDS,LANES,WEIGHTS,FAMILIES,rank} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='kitecrest-banners/v2/room/', tabKey='kitecrest-banners/v2/selected';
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
 const old=parse(get('localStorage','kitecrest-banners/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('kitecrest-banners/v1');}catch{}
}
function assign(v){if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;const old=snapshot;snapshot=v;preview=null;shiftMode=false;draw();if(old?.game&&old.match===v.match&&v.game?.turn>old.game.turn){const x=v.game.notes.at(-1);play(v.game.phase==='finished'?'finish':x.verdict?'pennant':x.kind);}}
function resetDesk(){
 epoch++;polling=false;locked=false;seat=null;snapshot=null;preview=null;shiftMode=false;selectTab(null);set();draw();
}
function forget(code,expected=null){
 const saved=stored(code);
 if(expected&&saved&&saved.token!==expected)return;
 try{localStorage.removeItem(key(code));}catch{}
 memory.delete(code);
 if(get('sessionStorage',tabKey)===code)selectTab(null);
}
function seatWrite(fn){
 return navigator.locks?.request?navigator.locks.request('kitecrest-banners/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/kitecrest-banners/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-KitecrestBanners-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const folder='/kitecrest-banners/';
let loaded=false,loading=false,sequence=0,step=0,failed=false,shiftMode=false;
const assets=['cover.svg','sky.svg','emblem.svg'], sound=$('#sound');
const query=new URL(location.href).searchParams.get('room')?.trim().toUpperCase()??'';
const inviteCode=/^[A-Z2-9]{6}$/.test(query)?query:'';
let bus=null,enabled=false;
const tones={launch:[330,440,586],shift:[440,349],pennant:[349,466,587],finish:[349,440,587,698]};
function play(k){
 if(!enabled||!bus||bus.state!=='running'||!tones[k])return;
 const t=bus.currentTime;
 for(const [i,hz] of tones[k].entries()){
  const wave=bus.createOscillator(),vol=bus.createGain(),start=t+i*.065;
  wave.type=k==='shift'?'sine':'triangle';wave.frequency.value=hz;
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
 try{sessionStorage.setItem('kitecrest-banners/entered','yes');}catch{}
 const list=rooms(),current=get('sessionStorage',tabKey);
 seat=(inviteCode?list.find(t=>t.code===inviteCode):current===null?list[0]:list.find(t=>t.code===current))??null;
 selectTab(seat?.code);draw();poll();
}
const themeCover='<img src="'+folder+'cover.svg" alt="晚风下越过江岸的原创纸鸢封面">';
function titlePanel(label,description){
 return '<section class="title-panel">'+themeCover+'<div><p class="eyebrow">'+label+'</p><h1>纸鸢列阵</h1><p>'+description+'</p></div></section>';
}
function lobby(){
 return '<header class="title-out"><p class="eyebrow">BOARDGAME COLLECTION · 本机可玩</p><h1>游戏大厅</h1><p class="muted">策略配牌 · 独立桌游扩展</p></header><article id="game-card" class="game-card">'+themeCover+
 '<div><p class="eyebrow">双人 · 阵型策略</p><h2>纸鸢列阵</h2><p>同纹、同阶、连号，各有高下。每席仅有一次换列，格外值得留给中心赛道。</p><button id="launch" class="prime" type="button">'+(inviteCode?'加载并加入牌桌':'进入游戏')+'</button></div></article>';
}
function loader(){
 return '<section class="loading" id="theme-loading" data-loaded="'+step+'" data-failed="'+failed+'">'+themeCover+
 '<div><p class="eyebrow">KITECREST BANNERS · 开机</p><h1>'+(failed?'主题加载中断':'正在铺开风场')+'</h1>'+
 '<progress max="3" value="'+step+'">'+step+' / 3</progress><p>'+step+' / 3 组主题资源已核验'+(failed?' · 不进入未完整载入的房间':'')+'</p>'+
 (failed?'<button id="retry-theme" class="prime" type="button">重新加载主题</button>':'')+'</div></section>';
}
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p class="muted">每个标签页可以保留不同房间。关页不退座，保留 24 小时。</p>'+
  list.map(t=>'<div class="row" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+'</section>':'';
}
function help(){
 return '<ol><li>两席轮流把自己的纸鸢放入一条未裁定的赛道，打出后补一张。每侧至多三张，另一席的手牌始终只显示张数。</li><li>阵型强到弱：同纹连号的“并翼”＞三张同阶＞三张同纹＞三张连号＞平飞。同级看阶数和，仍同则先凑满三张者赢。两侧都放满三张才裁定。</li><li>每席一次可花一手沿赛道改阵：把已放的自己一张纸鸢搬到另一条未裁道，不补牌，原道裁定前可挪、裁定后不可。中心冠风道值两分，其余每道一分；先拿四分即胜，或五道都裁后比总分，同分看得道数。</li></ol>';
}
function homes(){
 const list=rooms(), full=list.length>=LIMIT?'disabled':'';
 return titlePanel('KITECREST BANNERS · 进入赛场','五条赛道，四种纸鸢。准备好，再起风。')+'<div id="known-seats">'+saved(list)+'</div><div class="wide-split"><section class="card"><form id="create"><h2>创建房间</h2><label>赛手昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+full+'>创建双人桌</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号加入</h2><label>六位房号<input name="code" maxlength="6" minlength="6" autocapitalize="characters" required value="'+inviteCode+'"></label><label>赛手昵称<input name="name" maxlength="18" required autocomplete="nickname"></label><button '+full+'>加入房间</button></form></section></div>'+
 '<details class="card"><summary>玩法与结算</summary>'+help()+'</details>';
}
function refreshSaved(){
 const pane=$('#known-seats');if(!pane)return;
 const items=rooms();pane.innerHTML=saved(items);
 for(const b of stage.querySelectorAll('#create button,#join button'))b.disabled=items.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function roomTop(){
 return '<div class="room-top row"><b>纸鸢列阵</b><span class="muted">房间 <span class="code">'+snapshot.code+'</span> · '+snapshot.players.length+' / 2</span><button data-copy>复制邀请</button></div>';
}
function waiting(){
 const p=snapshot.players[snapshot.seat], can=snapshot.players.length===2&&snapshot.players.every(x=>x.ready);
 return roomTop()+titlePanel('赛场等候室','把房号交给另一位赛手，两人都准备好再开工。')+
 '<div class="wait wide-split" id="waiting" data-rev="'+snapshot.rev+'"><section class="card"><h2>玩家席位</h2><div class="seats">'+[0,1].map((i)=>{
 const t=snapshot.players[i];return '<div class="seat '+(i===snapshot.seat?'me':'')+'"><span class="portrait">'+(t?e([...t.name][0]):'＋')+'</span><b>'+(t?e(t.name):'等候赛手')+'</b>'+
 '<small class="tag">'+(t?(i===0?'房主 · ':'')+(t.ready?'已准备':'未准备'):'空位')+'</small></div>';
 }).join('')+'</div></section><section class="card setup"><h2>开局设置</h2><p>标准风场 · 2 人 · 本地联席</p><p class="muted">'+(can?'两席已经准备。':'还在等待另一席准备。')+'</p>'+
 (snapshot.host?'<button class="prime" data-room="start" '+(can?'':'disabled')+'>开始游戏</button>':'<button class="prime" data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+
 '<details><summary>查看规则</summary>'+help()+'</details></section></div>';
}
const glyph=['◆','✦','✿','◈'];
const own=g=>g.phase==='playing'&&g.active===snapshot.seat;
function tip(id){
 const x=IDS[id];return FAMILIES[x.f]+' '+x.n;
}
function tile(id){
 const x=IDS[id];
 return '<span class="kite-face f'+x.f+'"><span aria-hidden="true">'+glyph[x.f]+'</span><b>'+x.n+'</b></span>';
}
function sameAction(a,b){return a.kind===b.kind&&a.id===b.id&&a.from===b.from&&a.lane===b.lane;}
function previewLegals(g){
 const p=preview;return p?g.legal.filter(x=>x.kind===p.kind&&x.id===p.id&&x.from===p.from):[];
}
function flightCards(g,i,j,self){
 const l=g.lanes[j], actual=l.sides[i],p=preview;
 const chosen=Boolean(self&&p?.lane===j);
 const shiftOut=Boolean(self&&p?.kind==='shift'&&p.lane!==null&&p.from===j);
 const laid=shiftOut?actual.filter(id=>id!==p.id):actual;
 let view=laid.map(id=>({id,ghost:false}));
 if(chosen&&view.length<3)view.push({id:p.id,ghost:true});
 const last=g.notes.at(-1);
 return '<div class="stack '+(self?'our-stack':'their-stack')+'">'+Array.from({length:3},(_,iSlot)=>{
  const card=view[iSlot];if(!card)return '<span class="unfilled" aria-label="未放飞"></span>';
  const canShift=Boolean(self&&shiftMode&&g.legal.some(x=>x.kind==='shift'&&x.id===card.id&&x.from===j));
  const classes='slot'+(card.ghost?' ghost':'')+(last?.seat===i&&last?.id===card.id&&last?.to===j?' flown':'');
  return canShift&&!card.ghost?
   '<button data-shift-id="'+card.id+'" data-from="'+j+'" class="'+classes+'" aria-label="从'+LANES[j]+'换列 '+tip(card.id)+'">'+tile(card.id)+'</button>':
   '<span class="'+classes+'" aria-label="'+tip(card.id)+(card.ghost?'，仅预览':'')+'">'+tile(card.id)+'</span>';
 }).join('')+'</div>';
}
function field(g){
 const i=snapshot.seat,legals=previewLegals(g);
 return '<section class="card board" aria-label="五条纸鸢赛道"><div class="row board-key"><h2>赛道阵列</h2><span class="muted">上方 · '+e(g.players[1-i].name)+'　下方 · 你</span></div>'+
 '<div class="racing-grid">'+g.lanes.map((l,j)=>{
  const score=l.winner===null?'未裁':(l.winner===i?'你得':'对手得')+WEIGHTS[j]+' 分';
  const edge=l.winner===null?'':l.winner===i?' ours':' theirs';
  const info=l.ranks?'<span class="judged">对 '+l.ranks[1-i].label+' '+l.ranks[1-i].sum+'<br>你 '+l.ranks[i].label+' '+l.ranks[i].sum+'</span>':
   '<span class="judged">'+l.sides[1-i].length+'/3 · '+l.sides[i].length+'/3</span>';
  const ok=legals.some(a=>a.lane===j)&&own(g);
  return '<section class="race '+(j===2?'crown':'')+edge+(preview?.lane===j?' selected':'')+'" data-channel="'+j+'">'+
   flightCards(g,1-i,j,false)+'<button class="ribbon" data-lane="'+j+'" aria-label="'+LANES[j]+'赛道，'+WEIGHTS[j]+'分，'+score+'" '+(ok?'':'disabled')+'>'+
   '<b>'+LANES[j]+'</b><span>'+score+' · '+WEIGHTS[j]+'分道</span></button>'+flightCards(g,i,j,true)+info+'</section>';
 }).join('')+'</div></section>';
}
function cards(g){
 const i=snapshot.seat,p=g.players[i], other=g.players[1-i];
 return '<section class="card palm"><div class="row hand-head"><h2>我的纸鸢</h2><small>待补 '+g.deckCount+' 张</small><span class="muted">对手背牌 '+other.count+' 张</span></div>'+
 '<div class="row hand-stack">'+p.hand.map(id=>{
  const selected=preview?.kind==='launch'&&preview.id===id;
  return '<button class="hand-item'+(selected?' selected':'')+'" aria-label="选择 '+tip(id)+'" data-hand="'+id+'" aria-pressed="'+selected+'" '+(own(g)&&g.legal.some(x=>x.kind==='launch'&&x.id===id)?'':'disabled')+'>'+
   tile(id)+'<span>'+tip(id)+'</span></button>';
 }).join('')+(p.hand.length?'':'<span>手牌用完。</span>')+'</div></section>';
}
function hud(g){
 return '<section class="scoreboard row">'+g.players.map((p,i)=>'<div class="'+(i===snapshot.seat?'you':'guest')+'"><b>'+e(p.name)+(i===snapshot.seat?' · 你':'')+'</b>'+
 '<span><strong>'+g.score.points[i]+'</strong> 分 · '+g.score.count[i]+' 道 · '+(p.shift?'已换列':'可换列一次')+'</span></div>').join('')+'</section>';
}
function controls(g){
 const i=snapshot.seat,p=preview,last=g.notes.at(-1);
 const lastMsg=last?e(g.players[last.seat].name)+(last.kind==='shift'?'由 '+LANES[last.movedFrom]+' 换入 ':'放飞到 ')+LANES[last.to]+' · '+tip(last.id)+(last.verdict?' · '+e(g.players[last.verdict.winner].name)+'得 '+last.verdict.weight+' 分':''):'风场刚开放，先选第一只纸鸢。';
 const f=g.finish;
 if(f){
  const reason=f.why==='four'?'先到四分':f.why==='board'?'五道已裁':'所有可放位置结束';
  return '<section class="card ending"><p class="eyebrow">FINAL FLIGHT · 赛场结算</p><h2>'+(f.winner===null?'两席同分':e(g.players[f.winner].name)+' 赢得风冠')+'</h2>'+
   '<p>'+reason+' · 比分 '+f.points[0]+' : '+f.points[1]+' · 得道 '+f.count[0]+' : '+f.count[1]+'</p>'+
   '<button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button></section>';
 }
 if(!own(g))return '<section class="card flight-control"><p class="eyebrow">'+lastMsg+'</p><h2>等 '+e(g.players[g.active].name)+' 放飞</h2><p class="muted">已裁定赛道不会再换。</p></section>';
 const list=previewLegals(g),draft=p&&p.lane!==null&&list.find(x=>sameAction(x,p));
 const shape=draft?g.lanes[p.lane].sides[i].concat(p.id):null;
 const result=shape?.length===3?rank(shape):null, info=result?'组成「'+result.label+' / '+result.sum+' 阶」':shape?'当前侧 '+shape.length+'/3 张':'';
 return '<section class="card flight-control active"><p class="eyebrow">'+lastMsg+'</p><h2>轮到你放飞</h2><div class="row">'+
 (g.legal.some(a=>a.kind==='shift')?'<button data-mode-shift aria-pressed="'+shiftMode+'">'+(shiftMode?'结束选换列':'一次换列')+'</button>':'')+
 (p?'<button data-clear>取消预览</button>':'')+'</div>'+
 (draft?'<div class="draft" role="status"><b>'+tip(p.id)+' → '+LANES[p.lane]+'</b><p>'+info+(p.kind==='shift'?' · 会耗此席唯一换列，不补牌':' · 确认后才补牌')+'</p><button class="prime" data-confirm>确认放飞</button></div>':
 '<p class="muted">'+(p?'第2步：选目的赛道。':shiftMode?'点你已经放出的、仍待裁定的一只纸鸢，再选另一条赛道。':'第1步：选自己的纸鸢，再决定放到哪条道。')+'</p>')+
 '<details><summary>阵型判定</summary>'+help()+'</details></section>';
}
function tabletop(g){
 return '<section id="table" data-rev="'+snapshot.rev+'" data-active="'+g.active+'" data-match="'+snapshot.match+'" data-phase="'+g.phase+'">'+roomTop()+
  '<div class="table-title"><p class="eyebrow">第 '+snapshot.match+' 局 · 第 '+g.turn+' 手</p><h1>纸鸢列阵</h1></div>'+hud(g)+
  (g.finish?controls(g)+field(g):'<div class="match-grid">'+cards(g)+field(g)+controls(g)+'</div>')+'</section>';
}
function draw(){
 $('#exit').hidden=!loaded||!snapshot;sound.hidden=!loaded;
 const focused=document.activeElement?.getAttribute('data-lane');
 stage.innerHTML=loaded?(snapshot?(snapshot.game?tabletop(snapshot.game):waiting()):homes()):loading||failed?loader():lobby();
 if(focused&&/^[0-4]$/.test(focused))stage.querySelector('[data-lane="'+focused+'"]:not(:disabled)')?.focus({preventScroll:true});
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
  if(hit.dataset.modeShift!==undefined){shiftMode=!shiftMode;preview=null;draw();return;}
  if(hit.dataset.clear!==undefined){preview=null;shiftMode=false;draw();return;}
  if(hit.dataset.hand&&g.legal.some(x=>x.kind==='launch'&&x.id===hit.dataset.hand)){
   preview={id:hit.dataset.hand,kind:'launch',lane:null};shiftMode=false;draw();return;
  }
  if(hit.dataset.shiftId&&shiftMode){
   const from=Number(hit.dataset.from),id=hit.dataset.shiftId;
   if(g.legal.some(x=>x.kind==='shift'&&x.id===id&&x.from===from)){preview={id,from,kind:'shift',lane:null};draw();}return;
  }
  if(preview&&hit.dataset.lane!==undefined){
   const lane=Number(hit.dataset.lane);if(previewLegals(g).some(x=>x.lane===lane)){preview.lane=lane;draw();}return;
  }
  if(preview&&hit.dataset.confirm!==undefined){
   const action=g.legal.find(x=>sameAction(x,preview));
   if(action)send('act',{action});return;
  }
 }
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});
$('#exit').addEventListener('click',resetDesk);
migrate();if(rooms().every(t=>stored(t.code)))finishMigration();
draw();
if(get('sessionStorage','kitecrest-banners/entered')==='yes')loadTheme();
setInterval(poll,570);
