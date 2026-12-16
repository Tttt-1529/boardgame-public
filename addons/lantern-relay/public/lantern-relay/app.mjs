import {MOTIFS,STEPS,MESSAGE_MAX,FOG_MAX,TARGET,choices} from './engine.mjs';
const $=s=>document.querySelector(s),stage=$('#stage'),status=$('#status'),roomPrefix='lantern-relay/v2/room/', tabKey='lantern-relay/v2/selected';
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
 const old=parse(get('localStorage','lantern-relay/v1'));
 if(!Array.isArray(old?.rooms))return;
 // Copy only: a different tab may still be open, and the original survives any interrupted conversion.
 for(const t of old.rooms.filter(valid))if(!stored(t.code))remember(t,{touch:false});
}
function finishMigration(){
 try{localStorage.removeItem('lantern-relay/v1');}catch{}
}
function assign(v){if(snapshot&&snapshot.code===v.code&&snapshot.rev>=v.rev)return;snapshot=v;preview=null;draw();}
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
 return navigator.locks?.request?navigator.locks.request('lantern-relay/v2-seat-writes',fn):fn();
}
const startArgs={method:'POST',headers:{'Content-Type':'application/json'}};
function withRoom(path=''){return '/'+seat.code+path;}
async function call(path='',data){
 const r=await fetch('/api/lantern-relay/rooms'+path,{...(data?{...startArgs,body:JSON.stringify(data)}:{}),headers:{...(data?startArgs.headers:{}),...(seat?{Authorization:'Bearer '+seat.token}:{})}});
 const v=await r.json();if(!r.ok)throw Object.assign(new Error(v.error||'房间操作失败。'),{status:r.status,authoritative:r.headers.get('X-LanternRelay-Api')==='1'&&((r.status===401&&v.reason==='seat-invalid')||(r.status===404&&v.reason==='room-inactive'))});return v;
}
async function poll(){
 if(!seat||polling)return;const before=seat,tag=epoch;polling=true;
 try{const v=await call(withRoom());if(before===seat&&tag===epoch){assign(v);if(status.textContent===SYNC)set();}}
 catch(err){if(before===seat&&tag===epoch){if(err.authoritative){forget(before.code,before.token);resetDesk();set(err.message);}else if(!status.textContent)set(SYNC);}}
 finally{if(tag===epoch)polling=false;}
}

const hero='<section class="hero"><div><p class="eyebrow">FOGBOUND SIGNALKEEPERS · A GAME FOR TWO</p><h1>灯信归港</h1><p>看得见搭档的牌，看不见自己的。两位操灯员在海雾里交换线索，连起四座灯塔。</p></div><img src="/lantern-relay/mark.svg" alt=""></section>';
function saved(list){
 return list.length?'<section class="card saved"><h2>恢复本机原座</h2><p>返回不会退座，各标签页保留自己的桌。房间保留 24 小时。</p>'+
  list.map(t=>'<div class="flex" data-local-code="'+t.code+'"><b class="code">'+t.code+'</b><button data-resume="'+t.code+'">恢复原座位</button><button data-forget="'+t.code+'">忘记本机凭证</button></div>').join('')+
  (list.length>=LIMIT?'<p>已存 '+list.length+' 个席位；请忘记不用的座位再创建或加入。</p>':'')+'</section>':'';
}
function homes(){
 const list=rooms(), dis=list.length>=LIMIT?'disabled':'';
 return hero+'<div id="known-seats">'+saved(list)+'</div><div class="rooms"><section class="card"><form id="create"><h2>创建双人桌</h2><label>你的昵称<input name="name" type="text" maxlength="18" required autocomplete="nickname"></label><button class="prime" '+dis+'>创建房间</button></form></section>'+
 '<section class="card"><form id="join"><h2>凭房号入座</h2><label>六位房号<input name="code" minlength="6" maxlength="6" required autocomplete="off" autocapitalize="characters"></label><label>你的昵称<input name="name" type="text" maxlength="18" required autocomplete="nickname"></label><button '+dis+'>加入房间</button></form></section></div>'+
 '<section class="card facts"><h2>航前看三步</h2>'+help()+'</section>';
}
function refreshSaved(){
 const known=$('#known-seats');if(!known)return;
 const list=rooms();known.innerHTML=saved(list);
 for(const btn of stage.querySelectorAll('#create button,#join button'))btn.disabled=list.length>=LIMIT;
}
window.addEventListener('storage',({key:k})=>{if(k===null||k.startsWith(roomPrefix))refreshSaved();});
function help(){return '<ol><li>你看得到搭档的 4 张牌，但自己的牌只知道已经收到的线索。两人一起把四座灯塔各从 1 阶点到 4 阶。</li><li>每手三选一：花 1 格传讯，标出队友所有同纹或同阶牌；挂自己的 1 张牌，接不进灯塔会加 1 层海雾；回收自己的 1 张牌，补 1 格传讯（传讯已满则不能回收）。</li><li>整队可额外用一手指定一次返讯信标；该塔下次成功挂灯时补 2 格传讯。满 4 阶再补 1 格，传讯最多 5 格。</li><li>三层雾会封港。抽完最后一张后，两席各再一手。亮满 16 阶立即结局；未封港且至少亮 12 阶即完成任务。</li></ol>';}
function waiting(){
 const h=snapshot.host,p=snapshot.players[snapshot.seat];
 return hero+'<section class="card" id="waiting" data-rev="'+snapshot.rev+'"><h2>房间 <span class="code">'+snapshot.code+'</span></h2><p>另一位操灯员输入这个房号。两席就绪后，由房主开始。</p><ul>'+snapshot.players.map(q=>'<li>'+e(q.name)+' · '+(q.ready?'已就绪':'未就绪')+'</li>').join('')+'</ul>'+
 (h?'<button class="prime" data-room="start" '+(snapshot.players.length===2&&snapshot.players.every(q=>q.ready)?'':'disabled')+'>开始本局</button>':'<button data-room="ready">'+(p.ready?'取消准备':'准备开始')+'</button>')+'</section>';
}

const glyph=['≈','◒','✦','◆'], A=()=>choices(snapshot?.game,snapshot?.seat);
const cardName=c=>MOTIFS[c.s]+'纹 · '+c.n+' 阶';
const handText=(x,caption)=>x.length===4?caption+'未知':x.join(' / ');
function face(c){return '<b class="glyph">'+glyph[c.s]+'</b><span>'+MOTIFS[c.s]+'纹</span><strong>'+c.n+' 阶</strong>';}
function clueLabels(c){return '<span class="clue">'+handText(c.motifs.map(s=>MOTIFS[s]),'灯纹')+'</span><span class="clue">'+handText(c.steps.map(n=>n+' 阶'),'阶数')+'</span>';}
function hand(g,i,my,a){
 const title=my?'你的手牌 · 正面不可见':'搭档的手牌 · 你可见';
 return '<section class="hand"><h2>'+title+'</h2><p class="muted">'+(my?'只显示你已收到的线索。先选一张，再决定怎么用。':'传讯会标出全部相符牌；其他牌可排除此值。')+'</p><div class="hand-cards">'+
  g.hands[i].map((c,j)=>{
   const picked=(!my&&a?.kind==='hint'&&c[a.axis]===a.value)||(my&&a?.id===c.id);
   const classes='tile '+(my?'back':'front motif'+c.s)+(picked?' selected':'');
   const label=(my?'第 '+(j+1)+' 张，'+handText(c.motifs.map(s=>MOTIFS[s]),'灯纹')+'，'+handText(c.steps.map(n=>n+' 阶'),'阶数'):'搭档第 '+(j+1)+' 张，'+cardName(c));
   const content='<span class="pos">'+(j+1)+'</span>'+(my?'<b class="glyph">✧</b>':face(c))+clueLabels(c);
   return my?'<button type="button" class="'+classes+'" data-own="'+c.id+'" aria-label="'+e(label)+'" aria-pressed="'+picked+'" '+(g.active===i&&g.phase==='playing'?'':'disabled')+'>'+content+'</button>':
    '<div class="'+classes+'" data-partner="'+j+'" data-motif="'+c.s+'" data-rank="'+c.n+'" aria-label="'+e(label)+'">'+content+'</div>';
  }).join('')+'</div></section>';
}
const describe=a=>a.kind==='hint'?(a.axis==='s'?MOTIFS[a.value]+'纹':a.value+' 阶'):a.kind==='beacon'?MOTIFS[a.s]+'塔返讯':a.kind==='signal'?'挂灯':'回收';
function history(g){
 return g.trail.map(item=>{
  const who=e(g.names[item.seat]);
  if(item.kind==='hint')return who+'提示「'+describe(item)+'」，标出第 '+item.positions.join('、')+' 张';
  if(item.kind==='beacon')return who+'给'+MOTIFS[item.s]+'塔设置返讯信标';
  if(item.kind==='salvage')return who+'回收了 '+cardName(item.card)+'，补回 1 格传讯';
  return item.lit?who+'点亮 '+cardName(item.card)+(item.returned?'，补回 '+item.returned+' 格传讯':''):who+'挂出 '+cardName(item.card)+'，序号没接上，海雾加深';
 });
}
function controls(g,i,actions){
 const own=preview?.id===undefined?[]:actions.filter(x=>x.id===preview.id), a=preview?.action, hist=history(g), f=g.result;
 let inside='';
 if(f){
  const why={complete:'灯火全亮',deck:'牌库耗尽',fog:'雾封航道'}[f.reason];
  inside='<div class="finish"><p class="eyebrow">'+why+'</p><h2>'+(f.won?'归港任务完成':'本局未达到归港目标')+'</h2><p>共点亮 <b>'+f.lit+' / '+f.limit+'</b> 阶 · 目标 '+f.goal+'</p><button class="prime" data-room="again">'+(snapshot.players[i].again?'已准备再开 · 可取消':'准备再开一局')+'</button></div>';
 }else if(g.active!==i){
  inside='<h2>等候 '+e(g.names[g.active])+'</h2><p class="muted">对方传来的线索会标在你的牌背上。</p>';
 }else{
  const chooser=(type)=>actions.map((x,j)=>x.kind===type?'<button type="button" data-review="'+j+'">'+describe(x)+'</button>':'').join('');
  const review=a?'<div class="review" aria-live="polite"><h3>确认'+describe(a)+'</h3><p>'+
    (a.kind==='hint'?'标出搭档第 '+g.hands[1-i].flatMap((q,j)=>q[a.axis]===a.value?[j+1]:[]).join('、')+' 张并排除其余。本次花 1 格传讯。':
      a.kind==='beacon'?'这座灯塔下次点亮时立即返还至多 2 格传讯。全局限一次。':
      a.kind==='signal'?'挂出你的第 '+(g.hands[i].findIndex(q=>q.id===a.id)+1)+' 张。接不进灯塔就加一层雾。':'回收这张牌并补 1 格传讯。')+
    '</p><button class="prime" data-confirm>确认执行</button><button data-cancel>取消预览</button></div>':'';
  inside='<h2>轮到你</h2>'+(own.length?'<div class="actions"><b>使用选中的自牌</b><div>'+own.map(x=>'<button data-review="'+actions.indexOf(x)+'">'+describe(x)+'</button>').join('')+'</div></div>':'<p class="muted">选自己的牌挂灯或回收，也可以给搭档传讯。</p>')+
    '<div class="actions"><b>给搭档线索</b><div>'+(chooser('hint')||'<p class="muted">没有可用的新线索。</p>')+'</div></div>'+
    (actions.some(x=>x.kind==='beacon')?'<div class="actions"><b>全队一次返讯</b><div>'+chooser('beacon')+'</div></div>':'')+review;
 }
 return '<section class="card controls">'+inside+
  '<div class="record"><h3>航报</h3>'+(hist.length?'<ul>'+hist.slice().reverse().map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p class="muted">等第一盏灯亮起。</p>')+'</div><details><summary>本局怎么玩</summary>'+help()+'</details></section>';
}
function table(g){
 const i=snapshot.seat, lit=g.towers.reduce((a,b)=>a+b,0), actions=A();
 const tide=g.finalTurns===null?'补牌 '+g.deckCount+' 张':'末班 · 余 '+g.finalTurns+' 手';
 const towers=g.towers.map((n,s)=>'<div class="tower motif'+s+'" aria-label="'+MOTIFS[s]+'塔已亮 '+n+' 阶"><h3>'+glyph[s]+' '+MOTIFS[s]+'塔</h3><div class="steps">'+Array.from({length:STEPS},(_,j)=>j+1).map(x=>'<span class="'+(n>=x?'lit':'')+'">'+x+'</span>').join('')+'</div>'+
  '<small>'+(g.beacon===s?'信标待返讯':n===STEPS?'全亮':'待 '+(n+1)+' 阶')+'</small></div>').join('');
 return '<div id="table" data-rev="'+snapshot.rev+'" data-match="'+snapshot.match+'" data-turn="'+g.turn+'" data-active="'+g.active+'" data-phase="'+g.phase+'">'+
  '<header class="play-head"><div><p class="eyebrow">房间 <span class="code">'+snapshot.code+'</span> · 第 '+snapshot.match+' 局</p><h1>灯信归港</h1></div><div class="counters"><span>点亮 <b>'+lit+' / 16</b></span><span>传讯 <b>'+g.messages+' / '+MESSAGE_MAX+'</b></span><span>海雾 <b>'+g.fog+' / '+FOG_MAX+'</b></span><span>'+tide+'</span></div></header>'+
  '<div class="game"><div class="deck"><section class="card towers"><h2>四座灯塔 · 保住 '+TARGET+' 阶就能归航</h2><div class="tower-grid">'+towers+'</div></section>'+hand(g,1-i,false,preview?.action)+hand(g,i,true,preview?.action)+
  '<details class="card scraps"><summary>回收仓 · '+g.discard.length+' 张</summary><p>'+(g.discard.map(q=>cardName(q)+(q.why==='fog'?'〔失误〕':'')).join(' · ')||'空')+'</p></details></div>'+controls(g,i,actions)+'</div></div>';
}
function draw(){
 $('#exit').hidden=!snapshot;
 const chosen=document.activeElement?.getAttribute('data-own');
 stage.innerHTML=snapshot?(snapshot.game?table(snapshot.game):waiting()):homes();
 if(chosen&&/^\d{1,3}$/.test(chosen))stage.querySelector('[data-own="'+chosen+'"]:not(:disabled)')?.focus({preventScroll:true});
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
stage.addEventListener('click',ev=>{
 const hit=ev.target.closest('button');if(!hit||locked)return;
 if(hit.dataset.resume){
  const t=rooms().find(x=>x.code===hit.dataset.resume);
  if(t){seat=t;selectTab(t.code);remember(t);set();poll();}return;
 }
 if(hit.dataset.forget){
  if(window.confirm('忘记 '+hit.dataset.forget+' 的本机凭证？本浏览器将不能恢复此席。')){forget(hit.dataset.forget);refreshSaved();}return;
 }
 if(hit.dataset.own){preview={id:Number(hit.dataset.own)};draw();return;}
 if(hit.dataset.review!==undefined){
  const a=A()[Number(hit.dataset.review)];if(a){preview={id:a.id,action:a};draw();stage.querySelector('[data-confirm]')?.focus({preventScroll:true});}return;
 }
 if(hit.dataset.confirm!==undefined){
  const a=A().find(x=>JSON.stringify(x)===JSON.stringify(preview?.action));if(a)send('act',{action:a});return;
 }
 if(hit.dataset.cancel!==undefined){preview=null;draw();return;}
 if(hit.dataset.room){const k=hit.dataset.room,p=snapshot.players[snapshot.seat];send(k,k==='ready'?{ready:!p.ready}:k==='again'?{ready:!p.again}:{});}
});

$('#exit').addEventListener('click',resetDesk);
migrate();
const list=rooms(),current=get('sessionStorage',tabKey);
seat=(current===null?list[0]:list.find(t=>t.code===current))??null;
selectTab(seat?.code);
if(list.every(t=>stored(t.code)))finishMigration();
draw();poll();setInterval(poll,570);
