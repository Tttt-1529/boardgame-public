import {sideBoardEnabled} from './side-board-scope.mjs';
import {sideBoardLayout} from './side-board-layout.mjs';
import {angelParcelPairs} from './angel-parcel-pairings.mjs';
import {projectAngelSide} from './angel-side-plots.mjs';
import {createSceneRecovery} from './scene-recovery.mjs';
import {angelShopMarkup,angelShopShelf} from './angel-shop-display.mjs';
import {shopCashPrice} from './shop-terms.mjs';
import {createPierWatch,pierReadDelay,pierMarkup} from './angel-pier-slip.mjs';
import {angelFrameAuditLabel} from './angel-frame-audit.mjs';
import {angelPublicSeatStatus,angelSeatStatusChips,angelMyStatusNotes} from './angel-seat-status.mjs';
import {angelPlotVisitors} from './angel-estate-formation.mjs';
import {angelCardCue,angelCardTitle} from './angel-card-cue.mjs';
import {angelCashReceipt,angelReceiptLabels} from './angel-cash-receipt.mjs';
import {angelNextStep} from './angel-next-step.mjs';
import {angelElevationSubject,angelElevationMarkup} from './angel-front-elevation.mjs';
import {createSequenceClock,showRollInUI} from './angel-beat-runtime.mjs';
import {GRAPHICS_KEY,GRAPHICS_NAMES,cleanGraphics} from './render-quality.mjs';
import {matchLook} from './ownership.mjs';
import {angelFinishRows,angelFinishMedal} from './angel-finish-board.mjs';
import {cameraIntent,projectTile,projectFlat,LEGACY_PITCH} from './board-projection.mjs';
import {sampleAngelFocus} from './angel-camera-focus.mjs';
import {angelTimerHint} from './angel-route-warning.mjs';
import {diceBeat} from './angel-dice-stage.mjs';
import {roomDeadline,connectionFailure,retryAfter,placeActionText,doneText} from './room-feedback.mjs';
import {richmanRematchPanel} from './room-seating.mjs';
import {angelLordReadout} from './angel-lord-receipt.mjs';
import {ANGEL_LORD_MOTIFS} from './angel-lord-motifs.mjs';
import {LORDS,TEAM_OPTIONS,routeLabel} from './expedition-rules.mjs';
import {arcadeCopy,arcadeLabel} from './arcade.mjs';
import {xy} from './movement.mjs';
import {routeName,islandLabels} from './island.mjs';
import { VERSION,MAPS,MODES,PLAYERS,CARDS,STOCKS,SPIRITS,TILES,boardFor,board } from './catalog.mjs';
import { gameRoomCode } from '../../room-entry-code.mjs';
import { accountFetch } from '../../player-session.mjs';
import {createAngelGameControls} from './angel-game-controls.mjs';
import {ANGEL_AUDIO_KEY,angelAudioCues,angelCashAudioAt,angelRemoteAudioAt,createAngelTableAudio} from './angel-audio-client.mjs';
import { cues,cueLabel,EFFECTS,LOW_KEY,reducedMotion } from './effect-style.mjs';
const get=accountFetch(window.fetch.bind(window));
const key='board.richman.rooms.v1',nameKey='board-player-name', esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n).toLocaleString('zh-CN');
const storage={
 get(k){try{return localStorage.getItem(k);}catch{return null;}},
 set(k,v){try{localStorage.setItem(k,v);}catch{}}
};
const readRooms=()=>{try{return JSON.parse(storage.get(key)??'{}')??{};}catch{return {};}};
async function api(path,body,token){
 return roomDeadline(async signal=>{
 const res=await get('/api/richman'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal});
 const type=res.headers.get('content-type')??'';
 if(!type.includes('application/json'))throw Object.assign(Error('无法联通大富翁房间服务，请检查运行方式'),{roomNetwork:true,status:res.status});
 const v=await res.json();if(!res.ok)throw Object.assign(Error(v.error??'房间操作失败'),{status:res.status});
 if(v.spectator)throw Error('此房间已开局或已满；本版暂未开放公开观战');
 if(v.roomRedirect?.path&&v.roomRedirect.path.startsWith('/')){const u=new URL(v.roomRedirect.path,location.origin);if(u.origin===location.origin)location.assign(u.href);throw Error('房间切换了游戏');}
 return v;
 },body===undefined?5000:7000);
}
const opts=(list,value)=>list.map(([v,n])=>'<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(n)+'</option>').join('');
const button=(txt,attr='',klass='')=>'<button type="button" '+attr+' class="'+klass+'">'+txt+'</button>';
const cardAction=(a,g,me,m)=>{
 const t=m.tiles[a.tile??a.target],card=me?.hand?.[a.index];
 if(a.type==='card'){
  if(a.die)return '锁定 '+a.die+' 点';
  if(a.target)return '目标：'+esc(g.players.find(p=>p.id===a.target)?.name);
  if(a.tile!==undefined)return esc(placeActionText(card,t?.name??''));
  return '使用 '+esc(CARDS[card]?.[0]??'卡牌');
 }
 if(a.type==='stock')return (a.qty>0?'买':'卖')+' '+esc(STOCKS[a.stock])+' '+Math.abs(a.qty)+'股';
 if(a.type==='arcade')return esc(arcadeLabel(a));
 if(a.type==='dice-count')return '改用 '+a.count+' 颗骰子';
 if(a.type==='transport')return '去 '+esc(t?.name)+' · '+money(g.pending?.fare);
 if(a.type==='takeover')return '买下现楼 → '+esc(t?.name);
 if(a.type==='direction'||a.type==='robot-direction'){const p=g.players.find(p=>p.id===g.actor),route=routeName(m,a.type==='robot-direction'?g.robot?.position:p?.position,a.target);return route?esc(route)+' → '+esc(t?.name):(a.target===g.pending?.options?.[0]?'沿主路 → ':'走支路 → ')+esc(t?.name);}
 if(a.type==='bank')return (a.amount>0?'存入 ':'取出 ')+money(Math.abs(a.amount));
 if(a.type==='shop')return esc(CARDS[a.card][0])+' · '+money(shopCashPrice(g,me,g.pending?.kind==='merchant'));
 if(a.type==='upgrade')return ({house:'住宅升级',park:'改建公园',mall:'升级商场',bookstore:'开书店',energy:'建能源中心',hotel:'开旅馆'}[a.building]??a.building)+' · '+money(Math.floor(t.base*g.priceIndex*.7*(g.settings.talents&&me?.avatar===6?.9:1)));
 if(a.type==='buy')return '买下 '+esc(t?.name)+' · '+money(Math.floor(t.base*g.priceIndex*(g.settings.talents&&me?.avatar===0?.85:1)));
 if(a.type==='lotto')return '买 '+a.number+' 号彩票 · '+money(400*g.priceIndex);
 if(a.type==='magic')return a.choice==='cards'?'拿两张牌':'获得好运';
 return {roll:'🎲 掷骰出发',toggle:'切换地图机关',done:doneText(g.pending,g.remaining)}[a.type]??esc(a.type);
};
const tabsLabel={arcade:'游艺挑战',robot:'机器娃娃 · 选清扫方向',transport:'交通机关 · 选目的站',merchant:'白衣商人',takeover:'土地公 · 选购或付租',route:'路口 · 请选择道路',estate:'处理这块地产',bank:'银行 · 现金与存款',shop:'卡片商店',lotto:'选择彩票号码',magic:'魔法屋 · 选一项赐福',switch:'地图机关'};
export async function mount(app,modelRuntime){
 if(!modelRuntime?.make||!modelRuntime.assets?.angel?.models?.size)throw Error('完整 3D 游戏资源未就绪');
 let three=null;
 let room=null,session=null,busy=false,polling=false,selected=null,infoTile=null,visitorSeat=null,delta=0,state='entry',inline='',viewEpoch=0,mapVis=null;
 const saved=readRooms(), q=new URLSearchParams(location.search), entryCode=q.get('room')??'';
 let syncGeneration=0,connection='live',failures=0,nextPollAt=0,uncertain=false;
 let intervals,requestAnimation, gamepadIndex=-1,wasInput={},activeAngelPad=false,overhead=storage.get('richman-island-camera')==='overhead';
 let frameAuditResult={state:'idle'};
 let graphics=cleanGraphics(storage.get(GRAPHICS_KEY)),frameUi={},visualPitch=null,studio=null,studioOpening=false;
 const tableAudio=createAngelTableAudio(),pier=createPierWatch();
 let audioPreference=storage.get(ANGEL_AUDIO_KEY)==='on',audioPending=false,cashAudioTimer=0,cashAudioKey='',soundBoundaryTimer=0,soundBoundaryKey='';
 function scheduleCashSound(){
  const g=room?.game,m=g?.motion;
  const wants=g?.mapId==='angel'&&audioPreference&&!document.hidden&&connection==='live';
  const delay=g?.mapId==='angel'&&!document.hidden&&connection==='live'?pierReadDelay(m,Date.now()+delta,!reducedMotion(),audioPreference):null;
  const boundary=delay===null?'':room.code+':'+m.serial+':'+m.end;
  if(boundary!==soundBoundaryKey){
   clearTimeout(soundBoundaryTimer);soundBoundaryKey=boundary;
   // The extra read serves both walkers and sound. Neither requires a new
   // request loop, a second write or waiting before a player can act.
   if(boundary)soundBoundaryTimer=setTimeout(()=>{
    if(boundary===soundBoundaryKey&&!document.hidden&&(audioPreference||!reducedMotion())&&connection==='live'&&room?.game?.motion?.serial===m.serial)void poll();
   },delay);
  }
  const step=m?.kind==='walk'?m.stepsFX?.find(q=>q.key==='reward'&&q.amount>0):null;
  const cadence=m?.cadence??((m?.end-m?.start)/Math.max(1,m?.path?.length??1));
  const at=wants?(angelCashAudioAt(m)??angelRemoteAudioAt(m)??(step&&Number.isFinite(cadence)?m.start+step.step*cadence:null)):null;
  if(at==null){clearTimeout(cashAudioTimer);cashAudioKey='';return;}
  const key=room.code+':'+m.serial+':'+m.start;
  if(key===cashAudioKey)return;
  clearTimeout(cashAudioTimer);cashAudioKey=key;
  const wait=Math.max(0,at-Date.now()-delta)+11;
  cashAudioTimer=setTimeout(()=>{
   const live=room?.game?.motion,t=Date.now()+delta;
   if(cashAudioKey!==key||live?.serial!==m.serial||live.start!==m.start||document.hidden||connection!=='live'||!audioPreference)return;
   const cuesNow=cues(room.game,t);
   tableAudio.tick(angelAudioCues(room.game,t,cuesNow),t);
  },wait);
 }
 const audioLabel=()=>audioPending?'音效：正在启用…':tableAudio.status()==='on'?'音效：开启':tableAudio.status()==='unsupported'?'音效：不可用':audioPreference?'音效：点此启用':'音效：关闭';
 function refreshAudio(){
  const b=frameUi.audio;if(!b)return;
  const text=audioLabel();if(b.textContent!==text)b.textContent=text;
  const state=String(tableAudio.status()==='on');if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state);
  if(b.disabled!==audioPending)b.disabled=audioPending;
 }
 const quietGame=()=>{
  const g=room?.game,now=Date.now()+delta;
  if(g?.mapId==='angel')tableAudio.seed(angelAudioCues(g,now,cues(g,now)),now);
 };
 let currentEncounter=null,skippedEncounter=null;
 function presentSpirits(cue,reduced){
  const id=cue?.id!=null&&room?.code?room.code+':'+cue.id:null;
  currentEncounter=id&&!reduced&&id!==skippedEncounter?id:null;
  const control=frameUi.skipSpirit;if(control&&control.disabled===!!currentEncounter){
   const focused=document.activeElement===control;control.disabled=!currentEncounter;
   if(focused&&control.disabled)app.querySelector('[data-cmd="fx-toggle"]')?.focus({preventScroll:true});
  }
  return cue&&(!id||id!==skippedEncounter)?cue:null;
 }

 function renderFrameAudit(value=frameAuditResult){
  frameAuditResult=value;
  const out=app.querySelector('[data-frame-audit]'),bt=app.querySelector('[data-cmd="frame-audit"]');
  const msg=angelFrameAuditLabel(value,value.result?GRAPHICS_NAMES[value.result.quality]:null);
  if(out){out.textContent=msg;out.hidden=!msg;out.dataset.result=value.state;}
  if(bt){bt.textContent=value.state==='running'?'停止画质测量':'测当前画质';bt.setAttribute('aria-pressed',String(value.state==='running'));}
 }
 const sequenceClock=createSequenceClock(),sampleTime=(now,m)=>sequenceClock.sample(now,m);
 const active3D=()=>recovery.isReady();
 function projectedPitch(g){return active3D()&&sideBoardEnabled(g?.mapId)&&visualPitch!==null?visualPitch:pitchFor(g);}
 function pitchOverlay(pitch){
  visualPitch=pitch;
  if(!active3D()||!sideBoardEnabled(room?.game?.mapId)||!mapVis)return;
  const plan=sideBoardLayout(room.game.mapId,mapVis);
  const point=id=>mapVis.tiles[id]?projectTile(mapVis.tiles[id],pitch):null;
  for(const el of frameUi.pitches??[]){
   const a=el.dataset;
   if(a.sidePlot!==undefined){
    const site=plan?.sites.get(Number(a.sidePlot));if(!site)continue;
    const pos=projectAngelSide(site.x,site.y,site.z,pitch);
    el.setAttribute('transform','translate('+pos[0]+' '+pos[1]+')');
   }else if(a.tile!==undefined||a.angelToken!==undefined){
    const pos=point(a.tile??a.angelToken);if(pos)el.setAttribute('transform','translate('+pos[0]+' '+(pos[1]-(a.angelToken!==undefined?31:0))+')');
    const label=el.querySelector('[data-side-lot-label]');
    if(label&&pos){const site=plan?.sites.get(Number(a.tile)),p=site&&projectAngelSide(site.x,site.y+.132,site.z+site.hz*.91,pitch);
     if(p)label.setAttribute('transform','translate('+(p[0]-pos[0])+' '+(p[1]-pos[1])+')');
    }
   }else if(a.routeFrom!==undefined){
    const from=point(a.routeFrom),to=point(a.routeTo);if(!from||!to)continue;
    el.setAttribute('x1',from[0]);el.setAttribute('y1',from[1]);el.setAttribute('x2',to[0]);el.setAttribute('y2',to[1]);
   }else if(a.angelBranch!==undefined){
    const pos=point(a.angelBranch);if(!pos)continue;el.setAttribute('x',pos[0]);el.setAttribute('y',pos[1]-25);
   }else if(a.angelLabel!==undefined){
    const [x,y]=projectFlat(+a.flatX,+a.flatY,0,pitch);el.setAttribute('x',x);el.setAttribute('y',y);
   }else if(a.angelTrace!==undefined){
    const points=a.angelTrace.split(',').map(point).filter(Boolean).map(p=>p.join(',')).join(' ');el.setAttribute('points',points);
   }
  }
 }
 const rollNow=(g,now)=>showRollInUI(g,now,reducedMotion(),active3D(),diceBeat);
 const pitchFor=g=>sideBoardEnabled(g?.mapId)?cameraIntent(g,reducedMotion(),overhead):LEGACY_PITCH;
 function setBoardGate(result){
  if(state!=='game'){delete app.dataset.scene3d;delete app.dataset.scene3dRetries;return;}
  const phase=result.phase==='idle'?'loading':result.phase,ready=phase==='ready';
  app.dataset.scene3d=phase;app.dataset.scene3dRetries=result.attempts;
  const gate=app.querySelector('[data-board-gate]'),main=app.querySelector('[data-game-3d]');
  if(main){main.inert=!ready;if(ready)main.removeAttribute('aria-hidden');else main.setAttribute('aria-hidden','true');}
  if(!gate)return;
  gate.hidden=ready;gate.dataset.step=phase;
  const heading=gate.querySelector('h2'),desc=gate.querySelector('p'),retry=gate.querySelector('button');
  heading.textContent=phase==='blocked'?'暂时无法显示 3D 牌桌':phase==='retry'?'正在恢复 3D 牌桌':'正在绘制 3D 牌桌';
  desc.textContent=phase==='blocked'?'重试未成功。可重新加载 3D；原席位保留，对局仍会继续。':phase==='retry'?'图形连接中断，正在自动重试一次。':'请稍候，完成第一帧后再进入对局。';
  const note=gate.querySelector('small');note.textContent=phase==='blocked'?String(result.message||''):'';note.hidden=!note.textContent;
  retry.hidden=phase!=='blocked';
 }
 function stopScene(){
  const old=three;three=null;visualPitch=null;resetPier();
  try{old?.dispose();}catch{try{old?.hide?.();}catch{}}
 }
 function showScene(){
  const holder=app.querySelector('.board-wrap');
  if(holder&&state==='game'&&room?.game&&mapVis)three?.show(holder,room.game,mapVis,delta,pitchFor(room.game));
 }
 const recovery=createSceneRecovery({
  start(ticket){
   three=modelRuntime.make(modelRuntime.assets,e=>recovery.fail(ticket,e?.message),{
    graphics,sampleTime,onPitch:pitchOverlay,onFocus:nativeFocus,onFrameAudit:renderFrameAudit,onWalkFrame:pier.drawn,onEncounter:presentSpirits,inspectTile:()=>infoTile,
    inspectVisitor:()=>angelPlotVisitors(room?.game,infoTile).some(p=>p.id===visitorSeat)?visitorSeat:null,onVisitor:paintVisitor,
    onReady:()=>{if(recovery.ready(ticket))pitchOverlay(pitchFor(room?.game));},
   });
   showScene();
  },
  drop:stopScene,change:setBoardGate,visible:()=>!document.hidden,
 });
 function syncBoard3d(){
  if(state!=='game'||!room?.game){if(recovery.get().phase!=='idle')recovery.reset();else setBoardGate(recovery.get());return;}
  setBoardGate(recovery.get());
  if(three){
   try{showScene();}catch(e){recovery.currentFailure(e?.message||'无法继续显示 3D 牌桌');}
  }else recovery.ensure();
 }
 let actMap=[],prevCue='',lastDecision='';
 const cueStatus=document.createElement('span');cueStatus.className='richman-cue-reader';cueStatus.setAttribute('role','status');app.after(cueStatus);
 const decisionStatus=document.createElement('span');decisionStatus.className='richman-cue-reader';decisionStatus.setAttribute('role','status');
 decisionStatus.setAttribute('aria-live','polite');decisionStatus.setAttribute('aria-atomic','true');app.after(decisionStatus);
 const toast=document.createElement('aside');toast.className='popup';toast.setAttribute('role','status');document.body.append(toast);
 const banner=document.createElement('aside');banner.className='room-connection';banner.hidden=true;banner.dataset.roomConnection='';banner.setAttribute('role','status');app.before(banner);
 function actionLock(){
  for(const item of app.querySelectorAll('button[data-act],button[data-card],button[data-kick],button[data-avatar],form[data-form="configure"] button,button[data-cmd]')){
   const local=['scene-retry','fx-toggle','camera-toggle','invite','cast-inspect','skip-spirit','audio-toggle'].includes(item.dataset.cmd);
   if(connection!=='live'&&!local&&!item.disabled){item.disabled=true;item.dataset.connectionDisabled='1';}
   else if(connection==='live'&&item.dataset.connectionDisabled){item.disabled=false;delete item.dataset.connectionDisabled;}
  }
 }
 function setConnection(next){
  if(next!=='live')resetPier();
  connection=next;app.dataset.connection=next;
  const msg=next==='live'?'':next==='offline'?'房间连接已中断。对局时间可能继续，请等重新同步后再操作。':'正在同步房间状态…';
  if(banner.textContent!==msg)banner.textContent=msg;banner.hidden=next==='live';
  actionLock();
 }
 function linkFailure(){
  failures++;nextPollAt=Date.now()+retryAfter(failures);setConnection('offline');
 }
 function linkRestored(){
  failures=0;nextPollAt=0;
  if(connection!=='live')setConnection('live');
  if(uncertain){uncertain=false;alert('已刷新房间。请先确认上一操作是否已经生效。');}
 }

 function alert(msg){toast.textContent=msg;clearTimeout(alert.t);alert.t=setTimeout(()=>toast.textContent='',4300);}
 function save(){storage.set(key,JSON.stringify(saved));}
 function hubSeat(v){
  if(!session?.token||!v.roomHub?.number)return;
  session.number=String(v.roomHub.number);saved[session.code]=session;save();
  const hk='board-room-hub-sessions-v1';let all={};
  try{all=JSON.parse(storage.get(hk)??'{}')??{};}catch{}
  all[session.number]={...session,game:'richman',count:v.seats.length,capacity:4};
  storage.set(hk,JSON.stringify(all));
 }
 function url(code){const u=new URL(location.href);if(code)u.searchParams.set('room',code);else u.searchParams.delete('room');history.replaceState(null,'',u);}
 function resetPier(){pier.clear();app.querySelector('[data-pier-slip]')?.remove();}
 function clear(keep=false){
  resetPier();
  frameAuditResult={state:'idle'};
  viewEpoch++;if(session&&!keep){delete saved[session.code];save();try{const hk='board-room-hub-sessions-v1',all=JSON.parse(storage.get(hk)??'{}');for(const [n,v] of Object.entries(all))if(v.code===session.code)delete all[n];storage.set(hk,JSON.stringify(all));}catch{}}
  session=room=null;currentEncounter=skippedEncounter=null;tableAudio.reset();selected=null;infoTile=null;visitorSeat=null;uncertain=false;failures=0;nextPollAt=0;setConnection('live');state='entry';url(null);render();
 }
 function accept(v){
  if(room?.code!==v.code)frameAuditResult={state:'idle'};
  if(room?.code===v.code&&room.version>v.version)return;
  if(v.token){session={code:v.code,token:v.token,at:Date.now(),name:v.seats.find(p=>p.id===v.myId)?.name};saved[v.code]=session;save();url(v.code);}
  if(v.status==='closed'){clear();return;}
  hubSeat(v);
  if(v.engine!==VERSION){alert('此房间使用旧规则版本，不能进入这个 3D 牌桌。请创建新房间。');return;}
  const newScreen=room?.status!==v.status||room?.code!==v.code;
  const changed=room?.version!==v.version||newScreen;
  const cardChanged=JSON.stringify(room?.game?.players.find(p=>p.id===room?.myId)?.hand)!==JSON.stringify(v.game?.players.find(p=>p.id===v.myId)?.hand);
  const changedRoom=room?.code!==v.code,wasOffline=connection!=='live';
  if(changedRoom){currentEncounter=skippedEncounter=null;tableAudio.reset();if(three||recovery.get().phase!=='idle')recovery.reset();}
  if(changed)pier.change(v.game,v.serverTime,!changedRoom&&!wasOffline&&!document.hidden&&active3D()&&!reducedMotion());
  room=v;delta=v.serverTime-Date.now();
  if(changedRoom||wasOffline)quietGame();
  linkRestored();scheduleCashSound();
  if(cardChanged||newScreen)selected=null;
  state=v.game?'game':'room';
  // 同版本心跳不重建 DOM；避免打断输入、键盘和手柄焦点。
  if(changed||app.dataset.state!==state)render();
  else if(room.game&&mapVis)three?.setState(room.game,mapVis,delta,pitchFor(room.game));
 }
 async function poll(force=false){
  if(!session||polling||busy||(!force&&Date.now()<nextPollAt))return;
  const active=session,epoch=viewEpoch,generation=syncGeneration;polling=true;
  const isCurrent=()=>epoch===viewEpoch&&generation===syncGeneration;
  try{const v=await api('/'+active.code,undefined,active.token);if(isCurrent())accept(v);}
  catch(e){
   if(!isCurrent())return;
   if([403,404].includes(e.status)){clear();alert(e.message);}
   else if(connectionFailure(e)){linkFailure();if(force)alert(e.message);}
   else if(force)alert(e.message);
  }finally{polling=false;}
 }
 async function op(kind,body={}){
  if(!room||!session||busy||state==='game'&&!active3D()&&kind!=='leave')return;
  if(connection!=='live'){alert('房间尚未同步，请稍等。');return;}
  busy=true;const base=room,epoch=viewEpoch;syncGeneration++;
  let refresh=false;
  try{
   const requestId=globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   const v=await api('/'+base.code+'/'+kind,{version:base.version,requestId,...body},session.token);
   if(epoch!==viewEpoch)return;
   if(kind==='leave'){clear(base.status!=='lobby'&&v.status!=='closed');return;}
   accept(v);
  }catch(e){
   if(epoch!==viewEpoch)return;
   if(connectionFailure(e)){uncertain=true;linkFailure();refresh=true;alert('未收到操作回执，正在重连；不会自动重发。');}
   else {alert(e.message);if(e.status===409){nextPollAt=0;setConnection('syncing');refresh=true;}}
  }finally{busy=false;if(refresh)void poll(true);}
 }
 const castButton=()=>modelRuntime?.assets?.angel?.models.size&&(room?.game?.mapId??room?.mapId)==='angel'?button('角色近看','data-cmd="cast-inspect" aria-haspopup="dialog"'):'';
 async function openCastStudio(){
  if(studio||studioOpening||state==='game'&&!active3D())return;
  studioOpening=true;const applicant=room?.code;
  try{
   const {makeAngelCastStudio}=await import('./angel-cast-studio.mjs');
   if(applicant!==room?.code||state==='game'&&!active3D())return;
   const roster=room?.game?.mapId==='angel'?room.game.players:[],index=roster.findIndex(x=>x.id===room.myId);
   const p=roster[index],seat=p&&index>=0&&index<4?{avatar:p.avatar,index,color:matchLook(roster,p).color}:null;
   studio=makeAngelCastStudio(modelRuntime.assets,{reduced:reducedMotion(),quality:graphics,seat});
   studio.dialog.addEventListener('close',()=>{studio=null;const focus=()=>{if(applicant===room?.code&&!studio)app.querySelector('[data-cmd="cast-inspect"]')?.focus({preventScroll:true});};focus();requestAnimationFrame(focus);},{once:true});
  }catch(e){alert('角色近看暂不可用，仍可继续对局。');}
  finally{studioOpening=false;}
 }
 const title=()=>'<header class="city-top"><a href="/">← 桌游大厅</a><span>大富翁 / 雾港赛季</span><div class="chips">'+(room?castButton()+button('邀请好友','data-cmd="invite"')+(room.seats.find(s=>s.id===room.myId)?.away?button('接回席位','data-cmd="resume"'):'')+button('离开','data-cmd="leave"'):'<a href="./next/spirit-stage.html">天使岛神仙展台</a>　<a href="./next/asset-preview.html?pack=angel">天使岛角色动作</a>　<a href="./next/asset-preview.html">3D资产馆</a>　<a href="./next/arcade-preview.html">小游戏练习台</a>')+'</div></header>';
 function setupFields(s={}){
  return '<div class="label-row"><label>开局现金<input type="number" name="initial" min="3000" max="100000" step="100" value="'+esc(s.initial??10000)+'" required></label>'+
  '<label>开局存款<input type="number" name="deposit" min="0" max="100000" step="100" value="'+esc(s.deposit??7000)+'" required></label>'+
  '<label>初始卡数<input type="number" name="cards" min="0" max="6" value="'+esc(s.cards??3)+'" required></label>'+
  '<label>天数<input type="number" name="limit" min="0" max="120" value="'+esc(s.limit??20)+'" required></label>'+
  '<label>物价调整天数<input type="number" name="priceDays" min="1" max="20" value="'+esc(s.priceDays??5)+'" required></label>'+
  '<label>回合计时（秒）<input type="number" name="turnSeconds" min="15" max="120" value="'+esc(s.turnSeconds??45)+'" required></label>'+
  '<label>组队<select name="teams">'+opts(Object.entries(TEAM_OPTIONS),s.teams??'solo')+'</select></label>'+
  '<label>角色天赋<select name="talents">'+opts([['true','启用'],['false','关闭']],s.talents??true)+'</select></label>'+
  '<label>挑战难度<select name="difficulty">'+opts([['easy','简单'],['normal','普通'],['hard','困难']],s.difficulty??'normal')+'</select></label>'+
  '<label>挑战领主<select name="lord">'+opts(Object.entries(LORDS).map(([k,v])=>[k,v.icon+' '+v.name]),s.lord??'doctor')+'</select></label>'+
  '<label>规则组<select name="campaign">'+opts([['true','v1.4 首发主题 / 进阶规则'],['false','v1.3 兼容玩法']],s.campaign??true)+'</select></label>'+
  '<label>财富市场<select name="market">'+opts(Object.entries(routeLabel),s.market??'local')+'</select></label>'+
  '<label>岔路模式<select name="junction">'+opts([['choice','经过即暂停选择'],['stop','路过随机，停在岔口才可选']],s.junction??'choice')+'</select></label></div>';
 }
 function fields(r={}){
  return '<div class="label-row"><label>地图<select name="mapId">'+opts(Object.entries(MAPS),r.mapId??'angel')+'</select></label>'+
  '<label>玩法<select name="mode">'+opts(Object.entries(MODES),r.mode??'free')+'</select></label></div>';
 }
 function entry(){
  const take=Object.values(saved).filter(x=>x&&x.code&&x.token).sort((a,b)=>b.at-a.at).slice(0,4);
  const nm=esc(storage.get(nameKey)??'');
  return title()+'<div class="city-page"><section class="hero"><span class="eyebrow">天使岛 · 动作与走格验收</span><h1>雾港赛季</h1><p>从掷骰到落地，骰面稳定再读数，路口抬起镜头看清去向，保留统一产权色和独立角色步态。</p><div class="chips"><span class="chip">2–4 个席位</span><span class="chip">14 张原创角色身份卡</span><span class="chip">经典 / 热斗 / 挑战 / 抢房</span></div></section>'+
   '<div class="room-columns"><section class="panel"><h2>创建房间</h2><form data-form="create"><div class="label-row"><label>玩家名<input name="name" maxlength="24" placeholder="输入昵称" value="'+nm+'" required></label>'+
   '<label>角色<select name="avatar">'+opts(PLAYERS.map((p,i)=>[i,p.icon+' '+p.name+' · '+p.gender+' · '+p.home+' · '+p.talent]),0)+'</select></label></div><div class="sp12">'+fields()+'</div>'+
   '<details class="sp12"><summary>比赛参数与难度</summary><div class="sp12">'+setupFields()+'</div></details><p class="tiny muted">天数填 0 表示不限。创建后先进入等待室，不会直接开局。</p><button class="primary" type="submit">创建房间</button></form></section>'+
   '<section class="panel"><h2>加入好友房</h2><form data-form="join"><div class="label-row"><label>玩家名<input name="name" maxlength="24" value="'+nm+'" required></label><label>房间号码<input name="code" value="'+esc(entryCode)+'" placeholder="大厅号码或 RM 房间码" required autocomplete="off"></label></div>'+
   '<button class="sp12" type="submit">加入房间</button></form>'+(take.length?'<h3 class="sp12">最近的席位</h3><div class="chips">'+take.map(x=>button(esc(x.code),'data-back="'+esc(x.code)+'"')).join('')+'</div>':'')+
   '<p class="notice" aria-live="polite">'+esc(inline)+'</p></section></div></div>';
 }
 function lobby(){
  const my=room.seats.find(p=>p.id===room.myId),host=room.myId===room.host,encounter=room.mode==='challenge'&&room.settings.lord!=='harbor';
  const ready=(encounter||room.seats.length>1)&&room.seats.every(p=>p.id===room.host||p.ready||p.ai)&&(room.mode!=='challenge'||encounter||room.seats.some(p=>p.ai));
  const rows=Array.from({length:4},(_,i)=>{
   const p=room.seats[i],a=PLAYERS[p?.avatar]??null;
   return '<div class="seat"><div class="seat-icon">'+(a?.icon??'＋')+'</div><div><strong>'+esc(p?.name??'空位')+'</strong><small>'+(p?(p.id===room.host?'房主':p.ai?'电脑 · 已准备':p.ready?'已准备':'未准备')+(p.id===room.myId?' · 你':''):'邀请好友，或由房主添加电脑')+'</small></div>'+
    (host?(p&&p.id!==room.host?button('移出','data-kick="'+esc(p.id)+'"'):!p?button('加电脑','data-cmd="add-ai"'):''):'')+'</div>';
  }).join('');
  return title()+'<div class="city-page"><section class="hero"><span class="eyebrow">等待室 · ROOM '+esc((room.roomHub?.number??room.code))+'</span><h1>'+esc(MAPS[room.mapId])+'</h1><p>'+esc(MODES[room.mode])+' · 先选角色，等朋友准备好再开局。</p><div class="chips"><span class="chip">'+room.seats.length+'/4 席</span><span class="chip">'+(room.settings.limit?'最多 '+room.settings.limit+' 天':'不限天数')+'</span></div></section>'+
   '<div class="room-columns"><section class="panel"><h2>阵容</h2>'+rows+'<div class="chips sp12">'+(host?button('开始游戏','data-cmd="start" '+(!ready?'disabled':''),'primary'):button(my?.ready?'取消准备':'我准备好了','data-cmd="ready"','primary'))+'</div>'+
   '<p class="tiny muted">'+(host?(encounter?esc(LORDS[room.settings.lord]?.info??'领主独立于真人席位，单人也可开始。'):room.mode==='challenge'&&!room.seats.some(p=>p.ai)?'兼容规则需要至少一名电脑担任领主。':'至少保留 2 席，其他真人须准备。'):'房主可在全员准备后开局。')+'</p></section>'+
   '<section class="panel"><h2>角色与规则</h2><div class="chips">'+PLAYERS.map((p,i)=>button(p.icon+' '+esc(p.name),'data-avatar="'+i+'" title="'+esc(p.talent)+'"',i===my?.avatar?'selected':'')).join('')+'</div>'+
   '<p class="tiny muted" aria-live="polite">'+esc(PLAYERS[my?.avatar]?.gender)+' · '+esc(PLAYERS[my?.avatar]?.home)+' · '+esc(PLAYERS[my?.avatar]?.style)+'</p>'+
   (host?'<form class="sp12" data-form="configure">'+fields(room)+'<details class="sp12"><summary>详细比赛参数</summary><div class="sp12">'+setupFields(room.settings)+'</div></details><button class="sp12" type="submit">应用设置</button></form>':
   '<p class="muted">起始现金 '+money(room.settings.initial)+' / 存款 '+money(room.settings.deposit)+' / 卡片 '+room.settings.cards+' 张。设置由房主控制。</p>')+'</section></div></div>';
 }
 function map(g,m,decision){
  mapVis=m;
  const pitch=projectedPitch(g),pt=t=>projectTile(t,pitch),at=(x,y,h=0)=>projectFlat(110+x*88,90+y*69,h,pitch);
  const side=sideBoardLayout(g.mapId,m);
  const legalTiles=new Set(g.legalActions.filter(a=>a.type==='direction'||a.type==='robot-direction'||a.type==='transport'||a.type==='card'&&a.index===selected&&a.tile!==undefined).map(a=>a.tile??a.target));
  const branches=['route','robot'].includes(g.pending?.kind)?g.pending.options.map((id,i)=>{const p=g.players.find(p=>p.id===g.actor),source=m.tiles[g.pending.kind==='robot'?g.robot?.position:p.position],t=m.tiles[id],[x,y]=pt(t);return '<line class="route-arrow '+(i?'alternate':'')+'" data-route-rank="'+(i+1)+'" data-route-from="'+source.id+'" data-route-to="'+t.id+'" x1="'+pt(source)[0]+'" y1="'+pt(source)[1]+'" x2="'+x+'" y2="'+y+'"/><text class="route-number" data-route-rank="'+(i+1)+'" data-angel-branch="'+t.id+'" x="'+x+'" y="'+(y-25)+'">'+(i+1)+'</text>';}).join(''):'';
  const travel=(g.mapId==='sleepless'&&g.mechanism?[[2,13],[22,31]]:m.mech?.links)?.map(([a,b])=>{const [x,y]=pt(m.tiles[a]),[xx,yy]=pt(m.tiles[b]);return '<path class="travel-line"'+(g.mapId==='sleepless'?' data-lantern-link="'+a+'-'+b+'"':'')+' d="M'+x+' '+y+' Q'+(x+xx)/2+' '+((y+yy)/2-34)+' '+xx+' '+yy+'"/>';}).join('')??'';
  const robotPath=g.robot?.path??g.motion?.robotPath;
  const robotTrace=robotPath?.length>1?'<polyline class="robot-trace" data-angel-trace="'+robotPath.join(',')+'" points="'+robotPath.map(i=>pt(m.tiles[i]).join(',')).join(' ')+'"/>':'';
  const routeTokens=[...(g.trader?[{id:g.trader.position,icon:'◈',name:'白衣商人'}]:[]),...(g.storm!==undefined?[{id:g.storm,icon:g.mapId==='desert'?'风':'🌀',name:'风暴',storm:g.mapId==='desert'}]:[]),...(g.robot?[{id:g.robot.position,icon:'🤖',name:'机器娃娃'}]:[])].map(item=>{const [x,y]=pt(m.tiles[item.id]);return '<g class="route-token'+(item.storm?' dune-wind-marker':'')+'"'+(item.storm?' data-dune-storm="'+item.id+'"':'')+' data-angel-token="'+item.id+'" transform="translate('+x+' '+(y-31)+')"><title>'+esc(item.name)+'</title><circle r="13"/><text y="6">'+item.icon+'</text></g>';}).join('');
  const islandLegend=g.mapId==='angel'?islandLabels.map(([name,x,y])=>{const [ax,ay]=at(x,y);return '<text class="island-label" data-angel-label data-flat-x="'+(110+x*88)+'" data-flat-y="'+(90+y*69)+'" x="'+ax+'" y="'+ay+'">'+esc(name)+(g.mechanism||name!=='隐潮高桥'?'':' · 关闭')+'</text>';}).join(''):'';
  const addresses=angelParcelPairs(g,m,pitch,infoTile).map(p=>{
   const stub=p.path.map(s=>'<line x1="'+s.x1+'" y1="'+s.y1+'" x2="'+s.x2+'" y2="'+s.y2+'"/>').join('');
   const plate=(v,kind)=>'<g class="plot-street-pin '+kind+'" transform="translate('+v.x+' '+v.y+')"><rect x="-19" y="-9.5" width="38" height="19" rx="5"/><text y="6.0">'+p.code+'</text></g>';
   return '<g class="plot-address-pair" data-plot-address="'+p.tile+'"'+(p.selected?' data-pair-selected':'')+' aria-hidden="true">'+stub+plate(p.pad,'road-rim')+plate(p.lot,'plot-rim')+'</g>';
  }).join('');
  const lotHits=g.pending?.kind==='route'||g.pending?.kind==='robot'?'':(side?.rows??[]).filter(s=>s.role==='plot').map(s=>{
   const [x,y]=projectAngelSide(s.x,s.y,s.z,pitch);
   const active=s.id===infoTile?' is-inspected':'',w=2*s.hx/.031,h=Math.max(16,2*s.hz*.67/.031);
   return '<g class="side-plot-input'+active+'" data-side-plot="'+s.id+'" aria-hidden="true" transform="translate('+x+' '+y+')"><rect x="'+(-w/2)+'" y="'+(-h/2-4)+'" width="'+w+'" height="'+h+'" rx="3"/></g>';
  }).join('');
  return '<svg class="board" viewBox="0 0 1100 740" role="group" aria-label="3D 棋盘地块与路线标记">'+travel+robotTrace+islandLegend+lotHits+branches+
      m.tiles.map(t=>{
    const [x,y]=pt(t),a=g.properties[t.id],owner=g.players.find(p=>p.id===a?.owner),badge=owner?matchLook(g.players,owner):null,owned=badge?.color??'#ffffff';
    const named=a?t.name+' · '+(owner?'产权 '+badge.label+'号 '+owner.name:'未购')+' · 等级 '+a.level:t.name;
    const obstacle=g.obstacles?.[t.id],normalTrap=obstacle&&(obstacle.kind===undefined||obstacle.kind==='trap');
    const title=esc(named+(normalTrap?' · 有陷阱':'')),estateMeta=a?' data-owner-id="'+esc(a.owner??'')+'" data-owner-color="'+esc(badge?.color??'')+'" data-property-level="'+a.level+'"':'';
    const labs=(a?.level?'<text class="tile-level" x="22" y="18" font-size="12">'+a.level+'</text>':'')+(owner?'<g class="tile-owner-mark" aria-hidden="true" transform="translate(-18 14)"><circle r="9.2" fill="'+owned+'"/><text class="tile-seat" y="3.8">'+badge.label+'</text></g>':'');
    const site=a&&side?.sites.get(t.id), pos=site&&projectAngelSide(site.x,site.y+.132,site.z+site.hz*.91,pitch);
    const labels=pos&&labs?'<g data-side-lot-label transform="translate('+(pos[0]-x)+' '+(pos[1]-y)+')">'+labs+'</g>':labs;
    return '<g class="tile '+(t.id===infoTile||legalTiles.has(t.id)?'active':'')+'" tabindex="0" role="button" data-tile="'+t.id+'"'+estateMeta+' aria-label="'+title+'"'+(obstacle?' data-obstacle="'+esc(obstacle.kind??'trap')+'"':'')+(decision?.tile===t.id?' data-decision-origin="'+decision.kind+'"':'')+' transform="translate('+x+' '+y+')"><title>'+title+'</title><rect class="tile-hit" x="-27" y="-19" width="54" height="38" rx="9" fill="transparent"/><text class="tile-kind" y="7" font-size="23">'+(g.obstacles[t.id]?{barrier:'🚧',mine:'💣'}[g.obstacles[t.id].kind]??'⚡':TILES[t.type][1])+'</text>'+
      labels+'</g>';
   }).join('')+routeTokens+addresses+'</svg>';
 }
 function paintVisitor(v){
  const e=frameUi.visitor;
  if(!e)return;
  e.hidden=!v;
  if(!v){delete e.dataset.visitor;delete e.dataset.pose;return;}
  const sign=[v.id,v.x,v.y,v.wire.x,v.wire.y,v.wire.length,v.wire.angle*12].map(x=>typeof x==='number'?Math.round(x*2):x).join(':');
  if(e.dataset.pose===sign)return;e.dataset.pose=sign;
  const b=e.firstElementChild,line=e.lastElementChild;e.dataset.visitor=v.id;
  b.textContent=v.label;b.style.left=v.x+'px';b.style.top=v.y+'px';b.style.setProperty('--visitor',v.color);
  line.style.left=v.wire.x+'px';line.style.top=v.wire.y+'px';line.style.width=v.wire.length+'px';line.style.transform='rotate('+v.wire.angle+'rad)';
  line.style.setProperty('--visitor',v.color);
 }
 function game(){
  const g=room.game,me=g.players.find(p=>p.id===room.myId),mine=g.actor===room.myId,m=boardFor(g),current=g.players.find(p=>p.id===g.actor),isHost=room.myId===room.host;
  if(room.seats.find(s=>s.id===room.myId)?.away)g.legalActions=[];
  const staticOps=g.legalActions.filter(a=>a.type!=='card'&&a.type!=='stock'),stock=g.legalActions.filter(a=>a.type==='stock'),card=g.legalActions.filter(a=>a.type==='card'&&a.index===selected);
  actMap=[];
  const opbtn=(a,label,attrs='')=>{
   const route=g.mapId==='angel'&&a.type==='direction',n=route?(g.pending.options.indexOf(a.target)+1):0;
   const target=a.type==='card'?(a.tile!==undefined?g.properties[a.tile]?.owner:a.target):null;
   const targetLook=target?matchLook(g.players,{id:target}):null;
   const text=route?'<span class="angel-route-index">'+String(n).padStart(2,'0')+'</span><span>'+label+'</span>'
    :targetLook?'<span class="seat-swatch" style="--seat:'+targetLook.color+'" aria-hidden="true">'+targetLook.label+'</span> '+label:label;
   return button(text,'data-act="'+(actMap.push(a)-1)+'" '+attrs+(route?' data-route-option="'+n+'" data-route-target="'+a.target+'" aria-describedby="angel-route-keys"':''),a.type==='roll'?'primary':'');
  };
  const pLabel=g.players.map(p=>{
   const swatch=matchLook(g.players,p);
   return '<div class="wallet-token '+(p.id===g.actor?'active':'')+'" data-seat-id="'+esc(p.id)+'" data-seat-color="'+swatch.color+'" style="--seat:'+swatch.color+'"><b><span class="seat-swatch" title="'+swatch.name+'">'+swatch.label+'</span> '+PLAYERS[p.avatar].icon+' '+esc(p.name)+(p.id===room.myId?' · 你':'')+(g.mapId!=='angel'&&p.spirit?' '+(SPIRITS[p.spirit]?.icon??''):'')+(p.bomb?' ⏱'+p.bomb.steps:'')+(p.restTurns?' 休息 '+p.restTurns:'')+(p.vehicle>1?(g.mapId==='angel'?(p.vehicle===2?' 🚲':' 🚗'):'')+' 🎲×'+(p.preferredDice??p.vehicle):'')+'</b>'+(p.bankrupt?'已破产':'现金 '+money(p.cash)+' / 存款 '+money(p.deposit))+(g.mapId==='angel'?angelSeatStatusChips(angelPublicSeatStatus(p)):'')+'</div>';
  }).join('');
  const angel=g.mapId==='angel',decision=angelNextStep(g,m,room.myId);
  const shelf=angelShopShelf(g,m,room.myId);
  const readout=decision?'<aside class="angel-next-step" data-next-step="'+decision.kind+'" data-next-tile="'+decision.tile+'" data-next-offer="'+(decision.offer??'')+'">'+
    '<div class="angel-step-kicker">'+(decision.kind==='route'?'岔路 · 剩 '+decision.remaining+' 步':'落点')+'</div>'+
    '<div class="angel-step-title">'+esc(decision.name)+'</div><div class="angel-step-note">'+esc(decision.title)+
    (decision.owner?' · <span class="seat-swatch" style="--seat:'+decision.color+'">'+esc(decision.label)+'</span> '+esc(decision.owner):'')+'</div>'+
    '<p>'+esc(decision.hint)+'</p>'+(decision.routes&&decision.mine?'<div class="angel-route-readout" data-route-readout>移动焦点或把光标放到路线选项上，可在棋盘对照。</div>':'')+'</aside>':'';
  const msgId=decision&&decision.mine?[room.code,g.actor,g.round,g.deadline,decision.tile,decision.kind,decision.title].join(':'):'';
  if(msgId!==lastDecision){lastDecision=msgId;decisionStatus.textContent=msgId?decision.name+'。'+decision.title+'。'+decision.hint:'';}

  const boss=angel&&g.mode==='challenge'?g.players.find(p=>p.id==='lord'&&!p.bankrupt&&Object.hasOwn(ANGEL_LORD_MOTIFS,p.boss)):null;
  const lordMark=boss?ANGEL_LORD_MOTIFS[boss.boss]:null;
  const lordCard=lordMark?'<aside class="angel-lord-encounter" data-lord-encounter="'+esc(boss.boss)+'" data-lord-color="'+matchLook(g.players,boss).color+'" style="--lord-seat:'+matchLook(g.players,boss).color+'" aria-label="本局挑战领主"><span class="angel-lord-sigil" aria-hidden="true">'+({doctor:'✦',kraken:'≋',bear:'⚙',moon:'☾'}[boss.boss])+'</span><div><b>'+esc(boss.name)+'</b><small>'+esc(lordMark.name)+(g.actor===boss.id?' · 行动中':'')+'</small><small class="angel-lord-outcome" data-lord-outcome hidden></small></div></aside>':'';
  const activeEffects=angel?angelMyStatusNotes(angelPublicSeatStatus(me)):'';
  const hint=angel&&decision?.kind==='route'&&mine?'<small id="angel-route-keys" class="angel-route-keys">方向键按棋盘方位选路。Enter / A 确认；Esc / B 只撤当前选择。</small>':'';
  const timer=me&&angelTimerHint(g,me.id);
  const clockWarning=timer?.active?'<aside class="angel-timer-warning" data-route-clock="'+timer.steps+'" data-urgent="'+timer.imminent+'" aria-label="桌面风险提醒"><span class="angel-timer-symbol" aria-hidden="true"><i></i></span><div><b>'+esc(timer.label)+'</b><span>'+(timer.imminent&&timer.exactRoute?'本段剩余步数足以让它归零。':'')+esc(timer.detail)+'</span></div></aside>':'';
  const t=m.tiles[infoTile],deed=t?g.properties[t.id]:null,owner=deed?g.players.find(p=>p.id===deed.owner):null,ownerMark=owner?matchLook(g.players,owner):null;
  const detail=t?'<p class="stamp">'+esc(t.name)+' · '+esc(TILES[t.type][0])+(deed?' · 地价 '+money(t.base*g.priceIndex)+' · '+(owner?'<span class="seat-swatch" style="--seat:'+ownerMark.color+'">'+ownerMark.label+'</span> '+esc(owner.name):'未购')+' · '+(deed.level?'等级 '+deed.level:'地契'):'')+'</p>':'';
  const seatVisitors=angelPlotVisitors(g,infoTile);
  if(!seatVisitors.some(p=>p.id===visitorSeat))visitorSeat=null;
  const visitorList=seatVisitors.length?'<section class="angel-plot-visitors" data-plot-visitors aria-label="这格上的玩家"><div class="angel-visitors-title"><b>同格 · '+seatVisitors.length+' 位</b>'+(visitorSeat?'<button type="button" data-visitor-map>看棋盘</button>':'')+'</div><div>'+seatVisitors.map(p=>{
   const s=matchLook(g.players,p),d=deed?.owner===p.id?'产权人':p.id===g.actor?'当前行动':'访客';
   return '<button type="button" data-visitor-seat="'+esc(p.id)+'" aria-pressed="'+(visitorSeat===p.id)+'" style="--seat:'+s.color+'"><span class="seat-swatch">'+esc(s.label)+'</span><span>'+esc(p.name)+'</span><small>'+d+'</small></button>';
  }).join('')+'</div></section>':'';
  const frontElevation=angelElevationMarkup(angelElevationSubject(g,m.tiles,infoTile));
  const rematch=g.result?richmanRematchPanel(room,{version:VERSION}):null;
  const nextCopy=rematch?.reason==='minimum'?'至少需要 '+rematch.minimum+' 位在席玩家':rematch?.reason==='waiting'?'等 '+rematch.waiting.length+' 位玩家准备':'席位已齐，房主可以再开一局';
  const nextSeats=rematch?'<div class="rematch-seats" data-rematch-panel="'+rematch.reason+'" aria-label="下一局席位"><p id="richman-rematch-note" class="rematch-note">'+nextCopy+'</p><ul>'+rematch.rows.map(p=>{
   const look=matchLook(g.players,p),status={host:'房主',ai:'电脑就绪',ready:'已准备',waiting:'未准备',away:'已离席'}[p.state];
   return '<li data-next-seat="'+esc(p.id)+'" data-ready-state="'+p.state+'" data-seat-color="'+look.color+'" style="--seat:'+look.color+'"><span aria-hidden="true" class="seat-swatch">'+look.label+'</span><b>'+esc(p.name)+(p.id===room.myId?' · 你':'')+'</b><small>'+status+'</small></li>';
  }).join('')+'</ul></div>':'';
  const winnerTitle=g.result?.winners.map(id=>g.players.find(p=>p.id===id)?.name).filter(Boolean).join('、')||'';
  const finishRows=g.result?(angel?'<p class="angel-finish-caption">资产榜 <small>胜方以本局赛制结算</small></p><ol class="angel-finish-ranking" data-finish-ranking>'+angelFinishRows(g.result,g.players).map(p=>'<li data-final-seat="'+esc(p.id)+'" data-final-rank="'+p.rank+'" data-final-state="'+p.status+'" data-final-color="'+p.color+'" style="--result-seat:'+p.color+'"><span class="angel-result-rank" aria-label="资产第 '+p.rank+' 名">'+p.rank+'</span><span class="angel-result-seat" title="席位 '+esc(p.seat)+'">'+esc(p.seat)+'</span><span class="angel-result-person"><b>'+esc(p.name)+'</b><small>'+({winner:'胜方',out:'已出局',in:'完赛'})[p.status]+'</small></span><strong class="angel-result-assets">'+money(p.assets)+'</strong></li>').join('')+'</ol>':'<ol>'+g.result.ranking.map(p=>'<li>'+esc(p.name)+' · '+money(p.assets)+'</li>').join('')+'</ol>'):'';
  const end=g.result?'<section class="panel finish'+(angel?' angel-finish-board':'')+'">'+(angel?'<div class="angel-finish-heading">'+angelFinishMedal+'<div>':'')+'<span class="eyebrow">比赛结算</span><h2>'+(winnerTitle?esc(winnerTitle)+' 获胜':'无胜者')+'</h2>'+(angel?'</div></div>':'')+'<p>'+esc(g.result.reason)+'</p>'+finishRows+nextSeats+'<div class="chips">'+(isHost?button('再开一局','data-cmd="rematch" aria-describedby="richman-rematch-note"'+(rematch.mayRestart?'':' disabled'),'primary'):button(rematch.current?.state==='ready'?'取消下一局准备':'准备下一局','data-cmd="ready" aria-describedby="richman-rematch-note" aria-pressed="'+(rematch.current?.state==='ready')+'"'+(rematch.mayReady?'':' disabled')))+'</div></section>':'';
  const slip=angel&&active3D()&&!reducedMotion()&&current?pierMarkup(pier.take(),m,matchLook(g.players,current),esc):'';
  const graphicsPicker='<label class="board-graphics"><span>3D画质</span><select data-graphics aria-label="3D 画质" title="自动依帧节奏调整，标准保留原生、清晰优先提高采样、性能优先减少像素">'+opts(Object.entries(GRAPHICS_NAMES),graphics)+'</select></label>';
  const isRolling=g.motion?.kind==='dice',revealRoll=rollNow(g,Date.now()+delta);
  const opMessage=decision?'下一步':(g.motion?(g.motion.kind==='dice'?(revealRoll?'骰子 '+g.lastRoll+' 点':'正在掷骰…'):g.motion.kind==='walk'?'移动中…':g.motion.kind==='effect'?'卡牌生效…':'结算中…'):g.pending?.kind==='route'?tabsLabel.route+' · 剩 '+g.remaining+' 步'+(mine?'':' · '+current?.name+' 选择中'):g.pending?tabsLabel[g.pending.kind]:mine?'轮到你 · 可先用卡或交易':'正在等待 '+(current?.name??'对手'));
  const mechStatus=g.mapId==='angel'?'潮门 '+(g.mechanism?'开启':'关闭'):m.mech?.kind==='rotate'?m.mech.label+' · '+(g.mechanism?'纵梁可进，横梁只出':'横梁可进，纵梁只出'):m.mech?.kind==='storm'?m.mech.label+' · '+(m.tiles[g.storm]?.name??'未触发'):m.mech?.kind==='transfer'?(g.mapId==='sleepless'?m.mech.label+' · '+(g.mechanism?'夜间配对':'昼间配对'):m.mech.label+' · '+m.mech.stations.length+' 站'):'机关 '+(g.mechanism?'开启':'关闭');
  return title()+
   '<section class="scene-gate" data-board-gate aria-live="polite" aria-atomic="true" hidden><span class="eyebrow">雾港赛季 · 3D</span><h2></h2><p></p><small hidden></small><button type="button" data-cmd="scene-retry" hidden>重新加载 3D</button></section>'+
   '<div data-game-3d inert aria-hidden="true" class="city-page game-city'+(angel?' angel-city':'')+'"><div class="chips"><b>'+esc(MAPS[g.mapId])+'</b><span class="chip">'+esc(MODES[g.mode])+'</span><span class="chip">第 '+(g.settings.limit&&g.phase==='finished'?Math.min(g.round,g.settings.limit):g.round)+' 天</span><span class="chip">物价 ×'+g.priceIndex+'</span><span class="chip">'+esc(mechStatus)+'</span></div>'+
   '<div class="richman-3d-mode">'+button(reducedMotion()?'动效：轻量':'动效：完整','data-cmd="fx-toggle" aria-pressed="'+reducedMotion()+'"')+(sideBoardEnabled(g.mapId)?button(overhead?'机位：全景':'机位：低视','data-cmd="camera-toggle" aria-pressed="'+overhead+'" title="切换本地图低视和全景机位"'):'')+graphicsPicker+(angel?button('测当前画质','data-cmd="frame-audit" aria-pressed="false" title="只在本机测当前静景，不上传"'):'')+(angel?button('略过神仙演出','data-cmd="skip-spirit" title="只略过本机的这次神仙演出，不改变回合、牌和落点"'+(!currentEncounter?' disabled':'')):'')+(angel?button(audioLabel(),'data-cmd="audio-toggle" aria-pressed="'+(tableAudio.status()==='on')+'" title="本机桌面拟音；默认关闭，不影响房间其他人"'):'')+'</div>'+(angel?'<output class="angel-frame-audit" data-frame-audit role="status" hidden></output>':'')+'<div class="wallet-top">'+pLabel+'</div>'+(angel?'':end)+'<div class="game-grid'+(angel&&g.result?' angel-finished':'')+'"><div class="board-wrap'+(angel?' angel-board side-board':g.mapId==='harbor'?' port-board side-board':g.mapId==='ridge'?' ridge-board side-board':g.mapId==='snow'?' snow-board side-board':g.mapId==='mountain'?' mountain-board side-board':g.mapId==='mechanic'?' gear-board side-board':g.mapId==='desert'?' dune-board side-board':g.mapId==='sleepless'?' lantern-board side-board'+(g.mechanism?' lantern-night':''):sideBoardEnabled(g.mapId)?' atlas-board side-board':'')+'">'+map(g,m,decision)+(angel?'<div class="island-bug" aria-hidden="true"><b>✦ 天使岛</b><small>潮门群岛 · '+(g.mechanism?'高桥开放':'高桥待开')+'</small></div><div class="angel-dice-read" data-angel-dice hidden aria-hidden="true"></div>':'')+'<div class="angel-visitor-ping" data-visitor-ping hidden aria-hidden="true"><b></b><i></i></div><div class="city-fx" data-hud-fx aria-hidden="true"></div></div>'+(angel&&end?'<div class="angel-result-side">'+end+'</div>':'')+'<div class="turn-stack"><section class="panel"><div class="chips"><span class="eyebrow">回合中心</span><span class="chip" data-clock></span></div><h3 class="sp12" data-turn-text>'+esc(g.result?'本局已结束':opMessage)+'</h3>'+readout+hint+clockWarning+detail+visitorList+lordCard+(g.arcade?arcadeCopy(g.arcade):'')+
   angelShopMarkup(shelf,{esc,opbtn,money})+
   '<div class="choice-list">'+staticOps.filter(a=>!shelf||a.type!=='shop'&&a.type!=='done').map(a=>opbtn(a,cardAction(a,g,me,m))).join('')+'</div>'+
   (g.phase==='playing'?'<h3 class="sp12">手牌 <small class="muted">'+(me?.hand?.length??0)+'/12</small></h3><div class="deck" style="--hand-seat:'+matchLook(g.players,me).color+'">'+(me?.hand??[]).map((c,i)=>button('<b>'+CARDS[c][2]+'</b>'+esc(CARDS[c][0]),'data-card="'+i+'" title="'+esc(CARDS[c][1])+'" '+(!g.legalActions.some(a=>a.type==='card'&&a.index===i)?'disabled':''),selected===i?'selected':'')).join('')+'</div>'+
   (card.length?'<div class="choice-list">'+card.map(a=>opbtn(a,cardAction(a,g,me,m))).join('')+'</div>':'')+activeEffects+
   (g.mode==='brawl'||g.settings.market==='online'?'':'<details class="sp12"><summary>股票市场</summary><p class="tiny muted">'+Object.entries(g.stocks).map(([k,v])=>esc(STOCKS[k])+' '+v+' / 持有 '+(me?.holdings?.[k]??0)).join('；')+'</p><div class="choice-list">'+stock.map(a=>opbtn(a,cardAction(a,g,me,m))).join('')+'</div></details>'):'')+
   '</section>'+slip+frontElevation+'<section class="panel sp12"><h3>桌上动态</h3><ol class="ledger">'+g.history.slice(-9).reverse().map((x,i)=>{
    const rollLine=isRolling&&g.mapId==='angel'&&i===0&&/ 掷出 .* 点/.test(x.text);
    return '<li'+(rollLine?' data-roll-log'+(revealRoll?'':' hidden'):'')+'>'+esc(x.text)+'</li>';
   }).join('')+'</ol></section></div></div></div>';
 }
 function render(){
  const previous=document.activeElement,focusAttr=previous?.getAttribute?.('data-focus')??previous?.getAttribute?.('data-cmd');
  const prevTile=previous?.matches?.('.board [data-tile]')?previous.dataset.tile:null;
  const prevVisitor=previous?.dataset?.visitorSeat;
  const prevIndex=previous?.dataset?.act,prevAction=prevIndex!==undefined?JSON.stringify(actMap[prevIndex]):null;
  // A live cue node outside the replaced markup never re-enters the DOM.
  if(state!=='game'||frameUi.room!==room?.code){prevCue='';cueStatus.textContent='';lastDecision='';decisionStatus.textContent='';}
  app.dataset.state=state;app.dataset.motion=reducedMotion()?'low':'full';
  app.innerHTML=state==='game'?game():state==='room'?lobby():entry();
  frameUi={wrap:app.querySelector('.board-wrap'),audio:app.querySelector('[data-cmd="audio-toggle"]'),skipSpirit:app.querySelector('[data-cmd="skip-spirit"]'),clock:app.querySelector('[data-clock]'),badge:app.querySelector('[data-angel-dice]'),
   hud:app.querySelector('[data-hud-fx]'),visitor:app.querySelector('[data-visitor-ping]'),rollLine:app.querySelector('[data-roll-log]'),
   lordOutcome:app.querySelector('[data-lord-outcome]'),turn:app.querySelector('[data-turn-text]'),pitches:[...app.querySelectorAll('.side-board [data-tile],.side-board [data-route-from],.side-board [data-angel-branch],.side-board [data-angel-label],.side-board [data-angel-trace],.side-board [data-angel-token],.side-board [data-side-plot]')],
   room:room?.code,focus:null,zoom:'',origin:''};
  if(frameUi.room&&frameAuditResult.state!=='idle')renderFrameAudit();
  syncBoard3d();actionLock();
  if(focusAttr)for(const el of app.querySelectorAll('[data-cmd]'))if(el.dataset.cmd===focusAttr&&!el.disabled){el.focus({preventScroll:true});break;}
  if(prevTile&&/^\d+$/.test(prevTile))app.querySelector('.board [data-tile="'+prevTile+'"]')?.focus({preventScroll:true});
  if(prevVisitor)for(const el of app.querySelectorAll('[data-visitor-seat]'))if(el.dataset.visitorSeat===prevVisitor){el.focus({preventScroll:true});break;}
  if(prevAction)for(const el of app.querySelectorAll('[data-act]:not(:disabled)'))if(JSON.stringify(actMap[el.dataset.act])===prevAction){el.focus({preventScroll:true});break;}
 }
 function settings(f){return {...Object.fromEntries(['initial','deposit','cards','limit','priceDays','turnSeconds'].map(k=>[k,Number(f.get(k))])),teams:f.get('teams'),difficulty:f.get('difficulty'),talents:f.get('talents')==='true',lord:f.get('lord'),campaign:f.get('campaign')==='true',market:f.get('market'),junction:f.get('junction')};}
 app.addEventListener('change',e=>{
  if(e.target.matches('[data-graphics]')){
   graphics=cleanGraphics(e.target.value);storage.set(GRAPHICS_KEY,graphics);three?.setGraphics(graphics);
   return;
  }

  if(e.target.name==='mapId'&&e.target.value){
   const m=board(e.target.value,'free'),form=e.target.form,mode=form?.querySelector('[name=mode]');
   if(m.designMode==='brawl'&&mode?.value==='free')mode.value='brawl';
  }
  if(e.target.name==='mode'&&e.target.value==='challenge'){
   const select=e.target.form?.querySelector('[name=teams]');if(select?.value==='solo')select.value='coop';
  }
 });
 app.addEventListener('submit',async e=>{
  const start=e.target.dataset.form;if(!start)return;e.preventDefault();if(busy)return;
  const data=new FormData(e.target),name=data.get('name');if(name)storage.set(nameKey,String(name));inline='';
  if(start==='configure'){return op('configure',{mapId:data.get('mapId'),mode:data.get('mode'),settings:settings(data)});}
  busy=true;
  try{
   if(start==='create')accept(await api('',{engine:VERSION,name,mapId:data.get('mapId'),mode:data.get('mode'),avatar:Number(data.get('avatar')),settings:settings(data)}));
   else {const code=await gameRoomCode(String(data.get('code')),'richman',get);accept(await api('/'+code+'/join',{name}));}
  }catch(e){inline=e.message;alert(e.message);if(state==='entry')app.querySelector('.notice').textContent=e.message;}
  finally{busy=false;}
 });
 function selectTile(t){
  const g=room?.game;if(!g||!active3D())return;
  const a=g.legalActions.find(x=>(x.type==='direction'||x.type==='robot-direction')&&x.target===t||x.type==='transport'&&x.tile===t)??g.legalActions.find(x=>x.type==='card'&&x.index===selected&&x.tile===t);
  if(a){selected=null;op('action',{action:a});}else {visitorSeat=null;infoTile=infoTile===t?null:t;render();}
 }
 // On a dense mobile board Chromium may move an ordinary click toward a
 // neighbouring larger SVG button. Use the unadjusted finger point only
 // when both ends actually hit the *same* exposed side plot. Original
 // road hit regions still win z order; a drag or pinch never inspects.
 let sideTap=null;
 const preciseSide=(t)=>document.elementFromPoint(t.clientX,t.clientY)?.closest?.('.side-board [data-side-plot]');
 app.addEventListener('touchstart',e=>{
  sideTap=null;
  if(!active3D()||e.touches.length!==1)return;
  const t=e.changedTouches[0],hit=t&&preciseSide(t);
  if(hit)sideTap={finger:t.identifier,x:t.clientX,y:t.clientY,id:Number(hit.dataset.sidePlot)};
 },{capture:true,passive:true});
 app.addEventListener('touchmove',e=>{
  if(!sideTap)return;
  const t=Array.from(e.touches).find(t=>t.identifier===sideTap.finger);
  if(e.touches.length!==1||!t||Math.hypot(t.clientX-sideTap.x,t.clientY-sideTap.y)>7)sideTap=null;
 },{capture:true,passive:true});
 app.addEventListener('touchcancel',()=>{sideTap=null;},{capture:true,passive:true});
 app.addEventListener('touchend',e=>{
  const tap=sideTap;sideTap=null;
  const t=tap&&Array.from(e.changedTouches).find(t=>t.identifier===tap.finger);
  if(!t||e.touches.length||!active3D()||!e.cancelable||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>7||
     Number(preciseSide(t)?.dataset.sidePlot)!==tap.id)return;
  e.preventDefault(); // suppress the retargeted compatibility click
  selectTile(tap.id);
 },{capture:true,passive:false});
 function hoverPlotPair(e){
  const root=app.querySelector('.side-board .board');if(!root)return;
  const el=e.target?.closest?.('[data-side-plot],[data-tile]'),next=e.relatedTarget?.closest?.('[data-side-plot],[data-tile]');
  const id=(e.type==='pointerout'||e.type==='focusout'?next?.dataset:el?.dataset)??{};
  const n=id.sidePlot??id.tile;
  for(const q of root.querySelectorAll('[data-plot-address]'))q.toggleAttribute('data-pair-over',q.dataset.plotAddress===n);
 }
 for(const type of ['pointerover','pointerout','focusin','focusout'])app.addEventListener(type,hoverPlotPair,true);
 app.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-tile],[data-side-plot]');if(!b||b.disabled)return;const d=b.dataset;
  if(d.cmd==='scene-retry'){if(recovery.get().phase==='blocked')location.reload();return;}
  if(state==='game'&&!active3D()&&d.cmd!=='leave'&&d.cmd!=='invite')return;
  if(d.sidePlot!==undefined){selectTile(Number(d.sidePlot));return;}
  if(d.tile!==undefined)return selectTile(Number(d.tile));
  if(d.visitorMap!==undefined){
   if(angelPlotVisitors(room?.game,infoTile).some(p=>p.id===visitorSeat)){
    const board=frameUi.wrap;if(board){board.tabIndex=-1;board.scrollIntoView({block:'center',behavior:'auto'});board.focus({preventScroll:true});}
   }
   return;
  }
  if(d.visitorSeat!==undefined){
   if(angelPlotVisitors(room?.game,infoTile).some(p=>p.id===d.visitorSeat)){visitorSeat=visitorSeat===d.visitorSeat?null:d.visitorSeat;render();}
   return;
  }
  if(d.act!==undefined){const a=actMap[Number(d.act)];if(a){selected=null;op('action',{action:a});}return;}
  if(d.card!==undefined){selected=selected===Number(d.card)?null:Number(d.card);render();return;}
  if(d.avatar!==undefined)return op('avatar',{avatar:Number(d.avatar)});
  if(d.kick!==undefined)return op('kick',{target:d.kick});
  if(d.back){session=saved[d.back];viewEpoch++;url(d.back);poll(true);return;}
  if(d.cmd==='frame-audit'){three?.toggleFrameAudit?.();return;}
  if(d.cmd==='cast-inspect'){void openCastStudio();return;}
  if(d.cmd==='audio-toggle'){
   if(audioPending)return;
   if(tableAudio.status()==='on'){tableAudio.disable();audioPreference=false;storage.set(ANGEL_AUDIO_KEY,'off');refreshAudio();return;}
   audioPending=true;quietGame();const restoreFocus=document.activeElement===b;refreshAudio();
   void tableAudio.enable().then(ok=>{audioPreference=ok;storage.set(ANGEL_AUDIO_KEY,ok?'on':'off');if(!ok)alert('当前浏览器未启用本机音效。');}).finally(()=>{
    audioPending=false;refreshAudio();if(restoreFocus&&document.activeElement===document.body)frameUi.audio?.focus({preventScroll:true});
   });
   return;
  }
  if(d.cmd==='skip-spirit'){
   if(currentEncounter){skippedEncounter=currentEncounter;currentEncounter=null;if(document.activeElement===b)app.querySelector('[data-cmd="fx-toggle"]')?.focus({preventScroll:true});b.disabled=true;}
   return;
  }
  if(d.cmd==='fx-toggle'){resetPier();currentEncounter=null;storage.set(LOW_KEY,storage.get(LOW_KEY)==='on'?'off':'on');render();return;}
  if(d.cmd==='camera-toggle'){overhead=!overhead;storage.set('richman-island-camera',overhead?'overhead':'low');render();return;}
  if(d.cmd==='invite'){
   const u=room.roomHub?.number?new URL('/',location.origin):new URL(location.href);u.searchParams.set('room',room.roomHub?.number??room.code);
   if(navigator.clipboard)navigator.clipboard.writeText(u.href).then(()=>alert('邀请链接已复制')).catch(()=>alert('房间码 '+(room.roomHub?.number??room.code)));
   else alert('房间码 '+(room.roomHub?.number??room.code));return;
  }
  if(d.cmd==='ready')return op('ready',{ready:!room.seats.find(p=>p.id===room.myId)?.ready});
  if(d.cmd==='leave'){if(room?.game?.phase==='playing'&&!confirm('暂离后，空席由电脑托管。是否离开？'))return;return op('leave');}
  if(d.cmd)return op(d.cmd);
 });
 function tilePoint(i){
  const n=typeof i==='number'&&Number.isInteger(i)&&app.querySelector('[data-tile="'+i+'"]');
  if(!n)return undefined;const r=n.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5};
 }
 function routeInputState(){
  const g=room?.game,enabled=state==='game'&&g?.mapId==='angel',blocked=connection!=='live'||!active3D()||busy||!!studio||studioOpening;
  const route=enabled&&g.pending?.kind==='route'&&g.actor===room.myId&&g.legalActions.some(a=>a.type==='direction');
  const current=route?g.players.find(p=>p.id===g.actor)?.position:null;
  const routeKey=route?[room.code,g.actor,g.round,current,g.deadline,g.remaining,...g.pending.options].join(':'):null;
  return {enabled,blocked,routeKey,routeOrigin:route?tilePoint(current):undefined,navKey:enabled?room.code+':'+g.actor+':'+g.round+':'+g.phase:''};
 }
 const angelControls=createAngelGameControls({root:app,read:routeInputState,
  guardNative:el=>routeInputState().enabled&&app.contains(el)&&!!el?.matches?.('button[data-act],button[data-card],button[data-visitor-seat]'),
  routeItems:()=>[...app.querySelectorAll('button[data-route-option]:not(:disabled)')].flatMap(el=>{
   const id=Number(el.dataset.routeTarget);return Number.isInteger(id)?[{id,el,point:tilePoint(id)}]:[];
  }),
  navItems:()=>[...app.querySelectorAll('button[data-act]:not([data-route-option]),button[data-card],button[data-cmd="audio-toggle"],button[data-cmd="fx-toggle"],button[data-cmd="skip-spirit"],button[data-cmd="camera-toggle"],button[data-cmd="cast-inspect"],button[data-cmd="frame-audit"],button[data-visitor-seat]')].map((el,i)=>({id:el.dataset.cmd??(el.dataset.act!==undefined?'a:'+el.dataset.act:el.dataset.card!==undefined?'c:'+el.dataset.card:el.dataset.visitorSeat?'v:'+el.dataset.visitorSeat:i),el})),
  activate(item,scope,expected){
   if(!item.el.isConnected||!app.contains(item.el)||item.el.disabled||routeInputState().blocked)return false;
   if(scope==='route'){
    const g=room?.game,a=actMap[Number(item.el.dataset.act)];
    if(!g||g.actor!==room.myId||g.pending?.kind!=='route'||expected?.routeKey!==routeInputState().routeKey||
       a?.type!=='direction'||a.target!==item.id||!g.legalActions.some(b=>b.type==='direction'&&b.target===item.id))return false;
   }
   item.el.click();return true;
  }
 });
 function showRouteFocus(el){
  const wrap=frameUi.wrap;if(!wrap)return;
  const active=el?.matches?.('button[data-route-option]:not(:disabled)')?el:null;
  const rank=active?String(active.dataset.routeOption):'';
  const selected=Number(active?.dataset.routeTarget);
  const visible=wrap.querySelector('[data-route-rank="'+rank+'"]');
  const to=Number(visible?.dataset.routeTo);
  if(active&&!Number.isInteger(selected))return;
  const tab=app.querySelector('[data-route-readout]');
  const route=active&&mapVis?angelNextStep(room?.game,mapVis,room?.myId)?.routes?.find(x=>x.target===selected&&String(x.rank)===rank):null;
  if(tab){
   const content=route?String(route.rank).padStart(2,'0')+' · '+route.segment+' → '+route.name:'移动焦点或把光标放到路线选项上，可在棋盘对照。';
   if(tab.textContent!==content)tab.textContent=content;
   tab.toggleAttribute('data-preview',!!route);
  }
  if(Number.isInteger(to)&&to===selected)wrap.dataset.routePreview=String(to);else delete wrap.dataset.routePreview;
  for(const n of wrap.querySelectorAll('[data-route-preview-tile]'))n.removeAttribute('data-route-preview-tile');
  if(Number.isInteger(to)&&to===selected)wrap.querySelector('[data-tile="'+to+'"]')?.setAttribute('data-route-preview-tile','');

  if(wrap.dataset.routeFocus===rank)return;
  wrap.dataset.routeFocus=rank;
  for(const node of wrap.querySelectorAll('[data-route-rank]'))node.toggleAttribute('data-route-selected',!!rank&&node.dataset.routeRank===rank);
 }
 document.addEventListener('keydown',e=>angelControls.keydown(e),true);
 document.addEventListener('keyup',e=>angelControls.keyup(e),true);
 app.addEventListener('focusin',e=>showRouteFocus(e.target));
 app.addEventListener('focusout',e=>showRouteFocus(e.relatedTarget));
 app.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
  const hit=e.target.closest?.('button[data-route-option]:not(:disabled),.board [data-tile]');
  if(!hit||hit.contains(e.relatedTarget))return;
  const node=hit.matches('button')?hit:app.querySelector('button[data-route-target="'+Number(hit.dataset.tile)+'"]:not(:disabled)');
  if(node)showRouteFocus(node);
 });
 app.addEventListener('pointerout',e=>{
  if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
  const hit=e.target.closest?.('button[data-route-option]:not(:disabled),.board [data-tile]');
  if(hit&&!hit.contains(e.relatedTarget))showRouteFocus(document.activeElement);
 });
 app.addEventListener('keydown',e=>{
  if(e.defaultPrevented)return;
  const el=e.target.closest?.('[data-tile]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectTile(Number(el.dataset.tile));}
 });
 globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{resetPier();render();});
 window.addEventListener('board-room-seat-refresh',()=>poll(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetPier();tableAudio.pause();clearTimeout(cashAudioTimer);clearTimeout(soundBoundaryTimer);cashAudioKey='';soundBoundaryKey='';}else {quietGame();poll();}});
 window.addEventListener('offline',()=>{if(session){syncGeneration++;linkFailure();}});
 window.addEventListener('online',()=>{if(session){nextPollAt=0;setConnection('syncing');void poll(true);}});
 function applyFocus(focus){
  const {wrap}=frameUi;if(!wrap)return;
  frameUi.focus=focus;
  if(wrap.dataset.beat!==focus.beat)wrap.dataset.beat=focus.beat;
  const z=String(focus.zoom),o=focus.x+'% '+focus.y+'%';
  if(frameUi.zoom!==z){frameUi.zoom=z;wrap.style.setProperty('--cam-focus',z);}
  if(frameUi.origin!==o){frameUi.origin=o;wrap.style.setProperty('--cam-point',o);}
 }
 function nativeFocus(focus,now){
  const g=room?.game;if(g?.mapId!=='angel'||!frameUi.wrap?.classList.contains('board3d'))return;
  applyFocus(focus);paintFx(g,now);
 }
 function paintFx(g,now){
  const {hud}=frameUi;
  if(!hud||!g||!mapVis||!active3D())return;
  const live=cues(g,now).at(-1);
  if(!live){if(hud.firstChild)hud.replaceChildren();delete hud.dataset.fx;delete hud.dataset.paymentKind;delete hud.dataset.cardKind;if(prevCue){prevCue='';cueStatus.textContent='';}return;}
  const info=EFFECTS[live.key],card=angelCardCue(g,live),reading=card?.type==='audit'&&live.phase<card.activation;
  const receipt=reading?null:angelCashReceipt(g,live,mapVis),slip=angelReceiptLabels(receipt,money);
  const showDie=g.mapId==='angel'&&live.key==='dice'&&!rollNow(g,now);
  const failedAudit=g.mapId==='angel'&&live.key==='debit'&&g.motion?.card==='audit';
  const label=slip?.text??(showDie?'掷骰 · 骰子在空中':card?angelCardTitle(card):failedAudit?'查账卡 · 未转账':
    cueLabel(live)+(g.mapId==='angel'&&live.key==='purchase'&&live.amount?' · −'+money(live.amount):'')),mark=String(live.id)+label;
  if(!hud.firstChild||mark!==prevCue){
   const icon=document.createElement('i');icon.textContent=live.key==='trap'&&['barrier-set','barrier-stop'].includes(live.variant)?'▥':info.icon;
   if(slip){
    const block=document.createElement('span');block.className='angel-cash-details';
    const line=document.createElement('strong');line.textContent=receipt.title+' · '+slip.amount;
    const parties=document.createElement('span');parties.className='angel-cash-parts';
    const seat=(person,text)=>{
     const el=document.createElement('span');el.className='cash-seat';el.style.setProperty('--cash-seat',person.color);el.textContent=text;return el;
    };
    if(receipt.from)parties.append(seat(receipt.from,slip.from),document.createTextNode(' → '));
    else parties.append(document.createTextNode('到账 '));
    parties.append(seat(receipt.to,slip.to));block.append(line,parties);hud.replaceChildren(icon,block);
    hud.dataset.paymentKind=receipt.kind;
   }else{hud.replaceChildren(icon,document.createTextNode(label));delete hud.dataset.paymentKind;}
   if(card&&!slip){hud.dataset.cardKind=card.type;hud.style.setProperty('--cast-owner',card.color);}
   else{delete hud.dataset.cardKind;hud.style.removeProperty('--cast-owner');}
   hud.style.setProperty('--fx',info.color);hud.dataset.fx=live.key;
  }
  if(mark!==prevCue){prevCue=mark;cueStatus.textContent=label;}

 }
 function frame(){
  const g=room?.game,m=g?.motion,now=sampleTime(Date.now()+delta,m);
  if(g?.mapId==='angel'&&active3D()&&audioPreference)tableAudio.tick(angelAudioCues(g,now,cues(g,now)),now,{silence:document.hidden||connection!=='live'});
  if(frameUi.audio)refreshAudio();
  if(frameUi.lordOutcome){
   const tag=frameUi.lordOutcome,result=angelLordReadout({game:g,now});
   if(tag.hidden===!!result)tag.hidden=!result;
   if(result){
    if(tag.dataset.kind!==result.kind)tag.dataset.kind=result.kind;
    if(tag.textContent!==result.title)tag.textContent=result.title;
   }else if(tag.textContent){tag.textContent='';delete tag.dataset.kind;}
  }

  if(m?.kind==='dice'&&g.mapId==='angel'){
   const reveal=rollNow(g,now),text=reveal?'骰子 '+g.lastRoll+' 点':'正在掷骰…';
   if(frameUi.turn&&frameUi.turn.textContent!==text)frameUi.turn.textContent=text;
   if(frameUi.rollLine&&frameUi.rollLine.hidden===reveal)frameUi.rollLine.hidden=!reveal;
  }
  const {wrap,clock,badge}=frameUi;
  if(clock){const v=connection!=='live'?'待同步':g.deadline>now?Math.ceil((g.deadline-now)/1000)+' 秒':'—';if(clock.textContent!==v)clock.textContent=v;}
  const active=m?g?.players.find(p=>p.id===m.actor):null;
  if(wrap&&g?.mapId==='angel'&&mapVis){
   if(!wrap.dataset.nativeFocus)applyFocus(sampleAngelFocus(g,mapVis,now,projectedPitch(g),reducedMotion()));
   const ready=m?.kind==='dice'&&rollNow(g,now);
   const carries=(m?.kind==='walk'||g.pending?.kind==='route')&&Number.isInteger(g.lastRoll);
   if(badge){
    const text=ready?(m.values?.length>1?m.values.join(' + ')+' = ':'')+m.value+' 点':carries?'骰点 '+g.lastRoll+(g.pending?.kind==='route'?' · 余 '+g.remaining+' 步':''):'';
    if(badge.textContent!==text)badge.textContent=text;
    if(badge.hidden===!!text)badge.hidden=!text;
   }
  }else if(wrap&&active&&m?.kind==='dice'&&!reducedMotion()&&mapVis?.tiles[active.position]){
   const [x,y]=xy(mapVis.tiles[active.position]),t=Math.max(0,Math.min(1,(now-m.start)/(m.end-m.start)));
   applyFocus({zoom:1+Math.sin(Math.PI*t)**2*.075,x:x/11,y:y/7.4,beat:'throw'});
  }else if(wrap?.style.getPropertyValue('--cam-focus')){wrap.style.removeProperty('--cam-focus');frameUi.focus=null;}
  if(!wrap?.dataset.nativeFocus)paintFx(g,now);
  // Standard browsers map an attached gamepad to D-pad and confirm. No native console or vendor service required.
  const pads=navigator.getGamepads?.(),pad=pads?.[gamepadIndex]??Array.from(pads??[]).find(Boolean);
  if(g?.mapId==='angel'&&state==='game'){
   const inputTime=performance.now();
   if(pad||activeAngelPad)angelControls.poll(pads??[],inputTime);activeAngelPad=!!pad;
   // Board poll sees the held buttons first, but its current scope is blocked.
   // That preserves the release edge when the modal closes.
   studio?.pollPad(pads??[],inputTime);
  }
  else if(pad&&!document.hidden&&!studio){
   gamepadIndex=pad.index;
   for(const [id,dir] of [[0,0],[12,-1],[13,1],[14,-1],[15,1]]){
    const pressed=!!pad.buttons[id]?.pressed;
    if(pressed&&!wasInput[id]){
     const items=Array.from(app.querySelectorAll('button:not(:disabled),a,[role="button"][tabindex]')).filter(el=>el.getClientRects().length);
     const curr=items.indexOf(document.activeElement);
     if(dir)items[(Math.max(curr,-1)+dir+items.length)%items.length]?.focus();
     else if(curr>=0){if(items[curr].matches('[data-tile]'))selectTile(Number(items[curr].dataset.tile));else items[curr].click();}
     else items[0]?.focus();
    }
    wasInput[id]=pressed;
   }
  }
  requestAnimation=requestAnimationFrame(frame);
 }
 intervals=setInterval(()=>{if(!document.hidden)poll();},480);
 requestAnimation=requestAnimationFrame(frame);
 window.addEventListener('pagehide',e=>{if(!e.persisted){angelControls.dispose();recovery.reset();}tableAudio.pause();studio?.dispose();studio=null;clearInterval(intervals);cancelAnimationFrame(requestAnimation);three?.hide();});
 window.addEventListener('pageshow',e=>{if(e.persisted){intervals=setInterval(()=>{if(!document.hidden)poll();},480);requestAnimation=requestAnimationFrame(frame);syncBoard3d();poll(true);}});
 let known=saved[entryCode];
 if(!known&&entryCode&&/^\d{6,9}$/.test(entryCode))known=Object.values(saved).find(v=>String(v.number)===entryCode);
 if(known){session=known;url(known.code);render();await poll(true);}else render();
}
