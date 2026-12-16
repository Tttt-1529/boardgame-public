import { items, icon, describe } from './items.mjs';
const q=id=>document.getElementById(id);
const root='/api/harbor-clues/rooms', ns='lighthouse-ledger:v1:', tab=ns+'this-tab';
const codeOK=code=>typeof code==='string'&&/^[2-9A-HJ-NP-Z]{6}$/.test(code);
const tokenOK=token=>typeof token==='string'&&/^[A-Za-z0-9_-]{32}$/.test(token);
const e=x=>String(x).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const tell=text=>{q('notice').textContent=text;};
let current=null,snapshot=null,selected=null,pending=false,audio=null,soundOn=false;
let selectionVersion=-1,assetReady=false,assetAttempt=0;
const memory=new Map();
const messages={
  'bad-capacity':'请选择人数和难度。','bad-name':'请使用 1–18 字的非空昵称。',
  'room-full':'房间已满或已开案；请尝试恢复自己的原席。','same-name':'此昵称已有人使用。',
  'seat-required':'服务未找到有效座位凭证；先确认是否同一台启动的本机服务。',
  'room-missing':'这台服务暂无此码。座位记录保留，可稍后重试。',
  'not-found':'同步接口暂时不可用，已保留座位。','room-limit':'本机试玩房已达上限。',
  'waiting':'需全部座位到齐并准备。','stale':'案簿刚有更新，请核对后再试。',
  'foreign-clue':'不能代其他席张贴证词。','already':'案簿已经记录了这次操作。',
  'stage':'此案已经结算，请刷新案卷。','trial':'本轮已复核，请看刚更新的答案。',
  'board-changed':'有人先换位了，请查看最新物件，再选择放置。',
  'unfinished':'需贴齐证词、填满柜格才能封缄。','storage':'当前无法保存关页恢复记录，本页面仍可原席操作。'
};
function read(storage,key) { try{return storage().getItem(key);}catch{return null;} }
function write(storage,key,value) { try{storage().setItem(key,value);return true;}catch{return false;} }
function forget(code) {
  memory.delete(code);
  try{localStorage.removeItem(ns+'room:'+code);}catch{}
}
function saved(){
  const out=new Map(memory);
  try{
    for(const key of Object.keys(localStorage)){
      if(!key.startsWith(ns+'room:'))continue;
      let x;
      try{x=JSON.parse(localStorage.getItem(key));}catch{continue;}
      if(codeOK(x?.code)&&tokenOK(x?.token)&&key===ns+'room:'+x.code)out.set(x.code,x);
    }
  }catch{}
  return [...out.values()].sort((a,b)=>b.time-a.time||a.code.localeCompare(b.code));
}
function activeTab(code){write(()=>sessionStorage,tab,code??'-');}
function save(code,token){
  const previous=saved().find(c=>c.code===code);
  const record={code,token,time:previous?.time??Date.now()};
  const stored=write(()=>localStorage,ns+'room:'+code,JSON.stringify(record));
  // In-memory seats are a fallback only when browser persistence fails.
  // Keep no duplicate that could revive a room forgotten from another tab.
  if(stored)memory.delete(code);
  else memory.set(code,record);
  return stored;
}
function pane(which){
  for(const id of ['landing','rooms','desk']) q(id).hidden=id!==which;
}
function showRooms(){
  pane('rooms'); q('rooms-title').focus?.(); drawHistory();
}
function drawHistory(){
  const records=saved();
  q('history').innerHTML='<h2>本机案卷</h2>'+(records.length ? records.map(c=>'<div class="history-item"><strong>房间 '+e(c.code)+'</strong><div><button type="button" data-recover="'+c.code+'">恢复 '+c.code+'</button> <button type="button" data-forget="'+c.code+'">忘记 '+c.code+'</button></div></div>').join('') : '<p>还没有可恢复的座位。</p>');
}
async function api(path='',payload,auth,known=false){
  const res=await fetch(root+path,{headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(payload?{'Content-Type':'application/json'}:{})},
    ...(payload?{method:'POST',body:JSON.stringify(payload)}:{}),cache:'no-store',signal:AbortSignal.timeout(4800)});
  let body;
  try{body=await res.json();}catch{throw new Error('not-found');}
  if(!res.ok)throw new Error(body?.error??'not-found');
  if(!codeOK(body?.code)||!Number.isSafeInteger(body?.revision))throw new Error('not-found');
  if(!body.unchanged&&(!Number.isInteger(body.match)||!Array.isArray(body.players)))throw new Error('not-found');
  if(body.unchanged&&!known)throw new Error('not-found');
  return body;
}
function ping(type){
  if(!soundOn||audio?.state!=='running')return;
  const start = audio.currentTime;
  const notes=type==='finish'?[329.6,440,587.33]:type==='check'?[330,246.94]:type==='pin'?[523.25,694]:[392];
  notes.forEach((hz,i)=>{
    const offset=start+i*.062, oscillator=audio.createOscillator(), envelope=audio.createGain();
    oscillator.type=i===0?'sine':'triangle';
    oscillator.frequency.setValueAtTime(hz,offset);
    envelope.gain.setValueAtTime(.0001,offset);
    envelope.gain.exponentialRampToValueAtTime(.085/(1+.45*i),offset+.013);
    envelope.gain.exponentialRampToValueAtTime(.0001,offset+.18);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(offset);oscillator.stop(offset+.19);
  });
}
q('audio').addEventListener('click',async()=>{
  if(soundOn){soundOn=false;}
  else{
    try{audio??=new AudioContext();await audio.resume();soundOn=audio.state==='running';}
    catch{tell('浏览器无法开启本地音效；不影响游玩。');}
  }
  q('audio').textContent='音效：'+(soundOn?'开':'关');
  q('audio').setAttribute('aria-pressed',String(soundOn));
});
const focusKey=()=>document.activeElement?.getAttribute('data-focus');
function apply(data){
  if(!current||current.code!==data.code||data.unchanged)return;
  if(snapshot&&snapshot.revision>=data.revision)return;
  if(snapshot&&(snapshot.match!==data.match||data.game?.boardVersion!==selectionVersion))selected=null;
  const prior=snapshot?.game, game=data.game;
  const animate=Boolean(prior&&game&&snapshot.match===data.match&&
    (prior.boardVersion!==game.boardVersion||prior.pins.length!==game.pins.length||prior.trial!==game.trial||prior.phase!==game.phase));
  snapshot=data; selectionVersion=data.game?.boardVersion??-1;
  if(animate&&game.last?.kind!=='clear')ping(game.last.kind);
  render(animate);
}
function linkRoom(data,persist){
  if(!tokenOK(data.token))throw new Error('seat-required');
  current={code:data.code,token:data.token};snapshot=null;selected=null;activeTab(current.code);
  const record=persist?save(current.code,current.token):saved().some(x=>x.code===current.code&&x.token===current.token)&&!memory.has(current.code);
  tell(record?'':messages.storage);
  pane('desk');apply(data);
}
async function recover(record){
  if(pending||!record)return;
  pending=true;
  try{
    const data=await api('/'+record.code,undefined,record.token);
    // Recovery uses the saved credential; it must not rewrite shared storage
    // if another tab removed the record while this network request was open.
    linkRoom({...data,token:record.token},false);
  }catch(err){tell(messages[err.message]??'暂未连上本机服务；已保留座位。');}
  finally{pending=false;}
}
function leave(){
  current=null; snapshot=null; selected=null; activeTab(null);tell('已返回好友房，原席可从本机案卷恢复。'); showRooms();
}
async function enter(){
  const seq=++assetAttempt;
  q('open').disabled=true;
  q('load-status').textContent='正在准备案簿封面…';
  try{
    if(!assetReady){
      const img=q('cover');
      if(seq>1)img.src='/cover.svg?retry='+seq;
      await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('asset')),4500))]);
      if(!img.naturalWidth)throw new Error('asset');
      assetReady=true;
    }
    if(seq!==assetAttempt)return;
    showRooms();
    const previous=read(()=>sessionStorage,tab);
    if(codeOK(previous))await recover(saved().find(c=>c.code===previous));
    q('open').textContent='打开案簿';
    q('load-status').textContent='案簿封面已就绪';
  }catch{
    q('open').textContent='重新加载案簿';q('load-status').textContent='封面加载失败，尚未打开房间入口。';
  }finally{if(seq===assetAttempt)q('open').disabled=false;}
}
q('open').addEventListener('click',enter);
q('open').disabled=false;
q('load-status').textContent='入口已就绪；打开时将检查封面资源。';
q('cover-back').addEventListener('click',()=>{tell('');pane('landing');q('open').focus();});
const deepCode=new URL(location.href).searchParams.get('room')?.toUpperCase();
if(codeOK(deepCode))q('joinroom').elements.code.value=deepCode;
for(const id of ['newroom','joinroom'])q(id).addEventListener('submit',async ev=>{
  ev.preventDefault();if(pending)return;
  const form=ev.currentTarget, d=new FormData(form), join=id==='joinroom';
  const name=String(d.get('name')??'').trim();
  const code=String(d.get('code')??'').trim().toUpperCase();
  if(join&&!codeOK(code)){tell('请输入房主给出的六位邀请码。');return;}
  if(join){
    const mine=saved().find(c=>c.code===code);
    if(mine){await recover(mine);return;}
  }
  pending=true;tell('正在连接本机好友房…');
  const button=form.querySelector('button');button.disabled=true;
  try{linkRoom(await api(join?'/'+code+'/join':'',join?{name}:{name,difficulty:d.get('difficulty'),capacity:Number(d.get('capacity'))}),true);}
  catch(err){tell(messages[err.message]??'暂未连上本机服务，请稍后重试。');}
  finally{button.disabled=false;pending=false;}
});
q('history').addEventListener('click',async ev=>{
  const target=ev.target.closest('button');
  if(!target)return;
  if(target.dataset.recover)await recover(saved().find(c=>c.code===target.dataset.recover));
  if(target.dataset.forget&&confirm('忘记此案的本机席位？这不能释放房间座位，也不能撤销。')){
    forget(target.dataset.forget);drawHistory();tell('已移除这条本机恢复记录。');
  }
});
function actionButton(which,label,extra='',cls=''){
  return '<button type="button" data-focus="'+which+'" data-which="'+which+'" class="'+cls+'" '+extra+'>'+label+'</button>';
}
function localCase(){
  return snapshot.difficulty==='fog'?'浓雾 · 6 格':'港湾 · 5 格';
}
function seats(){
  const g=snapshot.game;
  const seats=Array.from({length:snapshot.capacity},(_,i)=>{
    const p=snapshot.players[i];if(!p)return '<li class="empty"><strong>空席 '+(i+1)+'</strong><small>等好友加入</small></li>';
    const label=!g?(p.ready?'已准备':'尚未准备'):(g.phase==='investigate'?(g.seals.includes(i)?'已封缄':'调查中'):(p.again?'想再开':'等待再开'));
    return '<li class="'+(i===snapshot.seat?'mine':'')+'"><strong>'+e(p.name)+(i===snapshot.seat?' · 你':'')+(i===0?' · 房主':'')+'</strong><small>'+label+'</small></li>';
  });
  return '<ul class="seats">'+seats.join('')+'</ul>';
}
function noCase(){
  const p=snapshot.players[snapshot.seat], full=snapshot.players.length===snapshot.capacity;
  return '<article class="panel"><h2>调查员待命</h2><p>把邀请码给好友。全部席位就绪后，由房主开启同一份案簿。</p>'+seats()+'<div class="room-actions">'+
    (snapshot.seat===0?actionButton('start','开启调查',full&&snapshot.players.every(s=>s.ready)?'':'disabled','primary')+
      '<span class="small">'+(full?'请等所有调查员准备。':'还差 '+(snapshot.capacity-snapshot.players.length)+' 位。')+'</span>'
    :actionButton('ready',p.ready?'取消准备':'准备', '',p.ready?'':'primary'))+'</div></article>';
}
function report(g){
  if(!g.checks.length)return '';
  return '<ol class="table-memory">'+g.checks.map(c=>'<li>第 '+c.trial+' 次复核：'+c.matches+'/'+g.board.length+' 格正确</li>').join('')+'</ol>';
}
function conclusion(g,animate){
  const won=g.phase==='solved';
  return '<article class="panel result '+(animate&&g.last?.kind==='finish'?'animated':'')+'"><p class="type">案簿 '+snapshot.match+' · 最终档</p><h2>'+(won?'失物全部归柜':'复核用尽，案簿归档')+'</h2><p>'+(won?'你们拼好了同一份证词；可以和同桌打开下一案。':'这里是最终还原。有兴趣可以与同桌马上开启一份新案。')+'</p>'+
    '<div class="key-result" aria-label="最终解答">'+g.solution.map((id,i)=>'<div>'+icon(id)+'<strong>'+items[id][0]+'</strong> '+(i+1)+' 号柜</div>').join('')+'</div>'+
    report(g)+seats()+'<div class="result-actions">'+actionButton('again',snapshot.players[snapshot.seat].again?'取消再开':'同桌再开','','primary')+
    '<span class="small">全桌同意即生成一份新案；保留原席。</span></div></article>';
}
function clueLi(c,isMine,g,animate=false){
  return '<li class="'+(isMine?'private':'')+(!isMine&&animate&&g.last?.kind==='pin'&&g.last.id===c.id?' pin-in':'')+'"><b>'+describe(c)+'</b>'+
    (isMine?(g.pins.includes(c.id)?'<span class="stamp">已上墙</span>':'<button type="button" data-focus="pin-'+c.id+'" data-which="pin" data-id="'+c.id+'" aria-label="张贴：'+e(describe(c))+'">张贴</button>')
    :'<span class="stamp">'+(c.seat+1)+' 席</span>')+'</li>';
}
function caseUI(g,animate){
  const from=selected===null?-1:g.board.indexOf(selected), mine=g.seals.includes(snapshot.seat);
  const full=g.board.every(id=>id!==null), all=g.pins.length===g.total;
  const task=selected!==null?'已选 '+items[selected][0]+'。点另一格可放入或互换。':
    full?'柜格已填满，可继续调换，也可核对后封缄。':'先选择一件失物，再点一个柜格。也可以选已摆好的物件换位。';
  const tray=g.ids.filter(id=>!g.board.includes(id));
  return '<div class="board-grid"><article class="panel"><div class="board-head"><h2>失物柜</h2><span class="stamp">复核 '+g.trial+' / 3</span></div>'+
    '<p class="small">编号按从左到右顺序。小屏两行时，从上排读到下排。不规定限时。</p>'+
    '<div class="slots" aria-label="失物柜格子">'+g.board.map((id,i)=>{
      const has=id!==null, chosen=selected!==null&&id===selected;
      return '<button type="button" data-focus="slot-'+i+'" data-which="slot" data-id="'+i+'" class="'+
        (!has?'empty ':'')+(chosen?'chosen ':'')+(animate&&(g.last?.kind==='move'||g.last?.kind==='clear')&&g.last.slot===i?'changed':'')+'" aria-pressed="'+chosen+'" aria-label="'+(i+1)+' 号柜 '+(has?items[id][0]:'空')+'">'+
        '<span class="slotno">'+(i+1)+' 号柜</span>'+(has?icon(id):'<span class="ghost">空</span>')+'<span class="item-name">'+(has?items[id][0]:'未放入')+'</span></button>';
    }).join('')+'</div><div class="tray" aria-label="未归柜失物">'+
    (tray.length?tray.map(id=>'<button type="button" data-focus="item-'+id+'" data-which="choose" data-id="'+id+'" class="'+(id===selected?'chosen':'')+'" aria-pressed="'+(id===selected)+'" aria-label="选择 '+items[id][0]+'">'+icon(id)+'<span class="item-name">'+items[id][0]+'</span></button>').join(''):'<span class="tip">所有失物都已摆上柜。</span>')+
    '</div><div class="tools">'+(from!==-1?actionButton('clear','退回选中的失物'):'')+(selected!==null?actionButton('cancel','取消选择'):'')+'</div>'+
    '<p class="status-line">'+task+'</p>'+report(g)+
    '<div class="room-actions">'+actionButton('seal',mine?'你已封缄':'核对无误 · 封缄',mine||!full||!all?'disabled':'','primary')+
    '<span class="small">已封缄 '+g.seals.length+'/'+snapshot.capacity+' · 改动柜格将取消原封缄。</span></div></article>'+
    '<article class="panel"><h2>证据墙 <span class="stamp">'+g.pins.length+' / '+g.total+'</span></h2>'+
    (g.evidence.length?'<ol class="evidence">'+g.evidence.map(c=>clueLi(c,false,g,animate)).join('')+'</ol>':'<p class="small">暂未贴证；有些同伴拿到了关键的相对位置。</p>')+
    '<h2>你的证词</h2><p class="small">贴案前只有你能看到。全贴齐才能提交答案。</p><ol class="evidence">'+g.mine.map(c=>clueLi(c,true,g)).join('')+'</ol></article></div>'+
    '<div class="summary">'+seats()+'</div>';
}
function render(animate=false){
  if(!snapshot)return;
  const restore=focusKey(), g=snapshot.game;
  q('desk').innerHTML='<div class="section-main"><div><p class="type">好友房 '+snapshot.code+' · '+localCase()+'</p><h1>'+(g?'案簿 '+snapshot.match:'好友待命室')+'</h1></div><div class="right">'+
    actionButton('share','复制邀请码')+actionButton('leave','回好友房')+'</div></div>'+
    (!g?noCase():g.phase==='investigate'?caseUI(g,animate):conclusion(g,animate));
  if(restore)Array.from(q('desk').querySelectorAll('[data-focus]')).find(el=>el.dataset.focus===restore&&!el.disabled)?.focus({preventScroll:true});
}
async function post(path,extra={}){
  if(pending||!current||!snapshot)return;
  const context=current,base=snapshot;
  pending=true;
  try{
    const data=await api('/'+context.code+'/'+path,{revision:base.revision,match:base.match,...extra},context.token);
    if(context!==current)return;
    apply(data);tell('');
  }catch(err){if(current===context)tell(messages[err.message]??'同步暂未成功；座位留在本机。');}
  finally{pending=false;if(context===current)void sync();}
}
function perform(action){
  const g=snapshot.game;
  if(g?.phase!=='investigate')return;
  return post('act',{action:{...action,trial:g.trial,version:g.boardVersion}});
}
q('desk').addEventListener('click',async ev=>{
  const el=ev.target.closest('button[data-which]');if(!el||!snapshot)return;
  const which=el.dataset.which,id=Number(el.dataset.id);
  const g=snapshot.game;
  if(which==='leave'){leave();return;}
  if(which==='share'){
    const code=snapshot.code;
    try{await navigator.clipboard.writeText(code);tell('已复制房间码 '+code+'。');}
    catch{tell('房间码 '+code+'；可手动转给已打开本机游戏的好友。');}
    return;
  }
  if(which==='ready')await post('ready',{ready:!snapshot.players[snapshot.seat].ready});
  if(which==='start')await post('start');
  if(which==='again')await post('again',{ready:!snapshot.players[snapshot.seat].again});
  if(g?.phase!=='investigate'||pending)return;
  if(which==='pin')await perform({kind:'pin',id});
  if(which==='seal')await perform({kind:'seal'});
  if(which==='clear'&&selected!==null)await perform({kind:'clear',slot:g.board.indexOf(selected)});
  if(which==='cancel'){selected=null;render();}
  if(which==='choose'){selected=selected===id?null:id;render();}
  if(which==='slot'){
    const old=g.board[id];
    if(selected!==null&&old!==selected){await perform({kind:'move',id:selected,slot:id});}
    else if(old!==null){selected=selected===old?null:old;render();}
  }
});
let polling=false;
async function sync(){
  if(!current||!snapshot||polling)return;
  const context=current;
  polling=true;
  try{
    const data=await api('/'+context.code+'?known='+snapshot.revision,undefined,context.token,true);
    if(context!==current)return;
    apply(data);
    if(q('notice').textContent.startsWith('暂未同步'))tell('已恢复同步。');
  }catch{
    if(context===current&&(!q('notice').textContent||q('notice').textContent==='已恢复同步。'))
      tell('暂未同步，座位保留，正在重试。');
  }finally{polling=false;}
}
setInterval(sync,520);
addEventListener('storage',ev=>{
  let local;
  try{local=localStorage;}catch{return;}
  if(ev.storageArea!==local)return;
  const prefix=ns+'room:';
  if(ev.key===null)memory.clear();
  else if(ev.key.startsWith(prefix)){
    const code=ev.key.slice(prefix.length);
    if(codeOK(code))memory.delete(code);
  }else return;
  if(!q('rooms').hidden)drawHistory();
});
