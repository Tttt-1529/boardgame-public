import {lookupRoom} from './room-entry-code.mjs';
import{createRoomHeader,roomHeaderModel}from'./room-header.mjs';
import{roomGame}from'./room-hub-catalog.mjs';
import{createRoomVoice}from'./room-voice.mjs';
import {createAudienceControls,enterSpectator,watchStorage} from './room-audience-ui.mjs';
import {accountFetch,refreshPlayerSeats,unreadPlayerRooms,watchPlayer} from './player-session.mjs';
import {installRoomStage} from './room-stage.mjs';
const originalFetch=accountFetch(window.fetch.bind(window)),cacheKey='board-room-hub-sessions-v1';let current=null,token=null,bar=null,menu=false,sending=false,navigating=false;
let accountRestoreUnavailable=false;
watchPlayer(originalFetch,result=>{
 accountRestoreUnavailable=result.state==='unavailable';
 window.dispatchEvent(new Event('board:player-seats-reconciled'));
});
installRoomStage();
const voice=window.top===window?createRoomVoice(originalFetch):null;
const audience=window.top===window?createAudienceControls(originalFetch):null;
const header=window.top===window?createRoomHeader({onToggle:()=>{menu=!menu;render();},onChange:game=>change(game),onLayout:placeVoice,onLeave:leaveForHall,onSeatsChanged:doc=>audience.syncWaitingSeats(doc)}):null;
function clearHeader(){delete document.documentElement.dataset.roomTablePhase;current=null;token=null;menu=false;voice?.update(null,null);audience?.update(null,null);header?.clear();bar=null;if(window.parent!==window)window.parent.postMessage({type:'board-room-hub-clear'},location.origin);}
const cache=()=>{try{return JSON.parse(localStorage.getItem(cacheKey)||'{}');}catch{return{};}};
function forget(code){try{const all=cache();for(const [number,value] of Object.entries(all))if(value.code===code)delete all[number];localStorage.setItem(cacheKey,JSON.stringify(all));}catch{}}
function remember(game,code,credential,number,details={}){if(!credential)return;const value={code,number,token:credential,at:Date.now()};try{
 if(['splendor','exploding-kittens'].includes(game)){const k='table.rooms.'+game+'.v1',all=JSON.parse(localStorage.getItem(k)||'{}');all[code]=value;localStorage.setItem(k,JSON.stringify(all));}
 else if(game==='richman'){const k='board.richman.rooms.v1',all=JSON.parse(localStorage.getItem(k)||'{}');all[code]=value;localStorage.setItem(k,JSON.stringify(all));}
 else{const k=({'food-chain':'fcm','power-grid':'pg',holdem:'th','island-trade':'it'})[game]??'social-'+game;const all=JSON.parse(localStorage.getItem(k+'-sessions')||'{}');all[code]=value;localStorage.setItem(k+'-sessions',JSON.stringify(all));localStorage.setItem(k+'-session',JSON.stringify(value));}
 const all=cache();all[number]={...all[number],...value,game,number,...details};localStorage.setItem(cacheKey,JSON.stringify(all));
 }catch{throw Error('浏览器无法保存房间身份，请允许本站存储后重试。');}}
function navigate(target,credential){if(navigating)return;const g=roomGame(target.game);if(!g||!new RegExp('^/'+g.id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\?room=').test(target.path))throw Error('房间跳转地址无效');remember(target.game,target.code,credential,target.number);navigating=true;window.top.location.assign(target.path);}
function updateRoomModel(model,credential){
 if(current?.code===model.code&&current.game===model.game&&model.version<current.version)return false;
 current=model;
 token=credential??token;
 const root=document.documentElement;
 if(model.audience?.lobby===false)root.dataset.roomTablePhase='playing';
 else delete root.dataset.roomTablePhase;
 return true;
}
function accept(data,credential){if(!data?.roomHub||!updateRoomModel(roomHeaderModel(data),credential))return;remember(current.game,current.code,token,current.number,{count:current.count,capacity:current.capacity});if(window.parent!==window){window.parent.postMessage({type:'board-room-hub',hub:current,credential:token},location.origin);return;}render();}
window.fetch=async(input,init)=>{const response=await originalFetch(input,init);try{const req=input instanceof Request?input:null,url=new URL(req?.url??String(input),location.href);if(url.origin!==location.origin||!url.pathname.startsWith('/api/')||!response.headers.get('content-type')?.includes('json'))return response;const headers=new Headers(init?.headers??req?.headers),credential=headers.get('authorization')?.replace(/^Bearer /,'');const data=await response.clone().json(),wanted=new URLSearchParams(location.search).get('room'),segments=url.pathname.split('/').filter(Boolean),requestedCode=segments[1]==='table-rooms'?segments[3]:segments[2],active=Boolean(wanted&&(wanted===requestedCode||wanted===data.roomHub?.number)||current?.code===requestedCode&&credential&&credential===token);
 if(data.spectator){enterSpectator(data.spectator);return response;}
 if(data.roomRedirect){if(active)navigate(data.roomRedirect,credential??cache()[data.roomRedirect.number]?.token);return response;}
 const leaving=response.ok&&(init?.method??req?.method??'GET').toUpperCase()==='POST'&&segments.at(-1)==='leave';
 if([401,403,404].includes(response.status)&&active&&credential&&segments[1]!=='replays'&&segments.at(-1)===requestedCode&&!navigating){
  forget(requestedCode);
  clearHeader();const page=new URL(window.top.location.href);
  if(page.searchParams.has('room')){
   page.searchParams.delete('room');page.searchParams.set('closed','1');navigating=true;
   window.top.location.replace(page.href);
  }
  return response;
 }
 if(data.left||data.closed||leaving){if(!data.returnable)forget(requestedCode);if(current?.code===requestedCode)clearHeader();return response;}
 if(data.roomHub&&(active||data.token))accept(data,data.token??credential);
 }catch(error){console.error('房间入口：'+error.message);}return response;};
if(window.top===window)window.addEventListener('message',e=>{if(e.origin!==location.origin||!['board-room-hub','board-room-hub-clear'].includes(e.data?.type)||![...document.querySelectorAll('iframe')].some(f=>f.contentWindow===e.source))return;if(e.data.type==='board-room-hub-clear'){clearHeader();return;}if(updateRoomModel(e.data.hub,e.data.credential))render();});
const narrowTable=window.matchMedia('(max-width: 700px)');
const compactVoiceGames=new Set(['holdem','sichuan-mahjong']);
if(window.top===window)narrowTable.addEventListener('change',()=>{if(current)placeVoice();});
function placeVoice(){
 if(current?.previewOnly){
  audience?.update(null,null);
  voice?.update(null,null);
  return;
 }
 audience?.update(current,token);
 const dock=voice.update(current,token);
 if(!dock)return;
 const tables=document.querySelectorAll('.waiting-room[data-waiting-game="'+CSS.escape(current.game)+'"] .waiting-table');
 const table=[...tables].find(element=>element.getClientRects().length);
 const rail=!table&&narrowTable.matches&&compactVoiceGames.has(current.game)
  ? [...document.querySelectorAll('.audience-panel.audience-playing')].find(element=>element.getClientRects().length)
  : null;
 dock.classList.toggle('table-voice-inline',Boolean(rail));
 const target=table??rail??document.body;
 if(dock.parentElement!==target)target.append(dock);
}
function render(){if(current&&header)bar=header.update(current,{menu,sending,leaving:navigating});}
async function change(game){if(sending||!current||!token)return;sending=true;render();try{const res=await originalFetch('/api/room-hub/switch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({number:current.number,game,version:current.version,requestId:crypto.randomUUID()})}),data=await res.json();if(!res.ok)throw Error(data.error);navigate(data.roomRedirect,token);}catch(e){sending=false;render();header?.error(e.message);}finally{sending=false;}}
export async function enterRoomCode(input,{stay=false}={}){const r=await lookupRoom(input,originalFetch);const saved=cache()[r.number];let credential=saved?.token;
 if(!credential){for(const key of['fcm-session','fcm-sessions','pg-session','pg-sessions','th-session','th-sessions','it-session','it-sessions','table.rooms.splendor.v1','table.rooms.exploding-kittens.v1','board.richman.rooms.v1',...['werewolf','avalon','cheese-thief','werewords','magical-athlete','sports'].flatMap(g=>['social-'+g+'-session','social-'+g+'-sessions'])]){try{const value=JSON.parse(localStorage.getItem(key)||'null'),items=value?.code?[value]:Object.values(value??{}),found=items.find(s=>s?.code===r.code);if(found?.token){credential=found.token;break;}}catch{}}}
 if(!credential&&r.game==='magical-athlete'&&!stay){window.top.location.assign(r.path);return;}
 if(!credential){const name=localStorage.getItem('board-player-name')||'';if(!name.trim())throw Error('请先填写玩家昵称');const watchToken=sessionStorage.getItem(watchStorage(r.number));
  const joined=await window.fetch(roomGame(r.game).endpoint+'/'+r.code+'/join',{method:'POST',headers:{'Content-Type':'application/json',...(watchToken&&{Authorization:'Bearer '+watchToken})},body:JSON.stringify({name,kind:r.game,requestId:crypto.randomUUID()})}),data=await joined.json();
  if(data.spectator)return;
  if(!joined.ok)throw Error(data.error);
  credential=data.token;sessionStorage.removeItem(watchStorage(r.number));
 }
 if(stay&&r.game==='magical-athlete'){remember(r.game,r.code,credential,r.number);history.replaceState(null,'',r.path);return {code:r.code,token:credential};}
 navigate(r,credential);
}
export async function savedRoomSeats({onUnavailable}={}){
 const unread=new Set(unreadPlayerRooms().map(room=>room.number));
 const results=await Promise.all(Object.values(cache()??{}).map(async saved=>{
  if(!saved?.token||!/^\d{6,9}$/.test(saved.number??''))return null;
  try{
   const reply=await originalFetch('/api/room-hub/seat?number='+saved.number,{headers:{Authorization:'Bearer '+saved.token},cache:'no-store',signal:AbortSignal.timeout(3500)});
   if(!reply.ok){
    if([403,404].includes(reply.status))forget(saved.code);
    else unread.add(saved.number);
    return null;
   }
   const room=await reply.json();
   if(!roomGame(room.game)||room.path!=='/'+room.game+'?room='+room.code){unread.add(saved.number);return null;}
   remember(room.game,room.code,saved.token,room.number,{count:room.count,capacity:room.capacity,at:saved.at});
   return {...room,at:saved.at};
  }catch{unread.add(saved.number);return null;}
 }));
 onUnavailable?.(unread.size||Number(accountRestoreUnavailable));
 return results.filter(Boolean).sort((a,b)=>b.at-a.at);
}
export async function refreshAccountRoomSeats(){
 const result=await refreshPlayerSeats(originalFetch,localStorage,{checkCookie:accountRestoreUnavailable});
 accountRestoreUnavailable=result.state==='unavailable';
 return result;
}
export async function savedRoomFor(game){
 if(!Object.values(cache()??{}).some(item=>item?.game===game))return null;
 return (await savedRoomSeats()).find(room=>room.game===game)??null;
}
const entryGame=location.pathname.replace(/^\/|\/$/g,'');
if(window.top===window&&entryGame!=='magical-athlete'&&roomGame(entryGame)&&!location.search){
 void savedRoomFor(entryGame).then(room=>{if(room&&!location.search&&!navigating){navigating=true;location.replace(room.path);}});
}
export const resumeAudienceSeat=(room,credential)=>navigate({...room,path:'/'+room.game+'?room='+room.code},credential);
// Unload is also emitted on reload. Use the server heartbeat for unexplained
// disconnects and wait for an explicit leave on the hall links below.
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href]');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||
   (link.target&&link.target!=='_self'&&link.target!=='_top')||link.hasAttribute('download')||
   link.origin!==location.origin||link.pathname!=='/'||link.search||link.hash||!current||!token)return;
 event.preventDefault();
 if(!navigating)void leaveForHall();
});
async function leaveForHall(){
 if(!current||!token||navigating||sending)return;
 const {game,code,version}=current,credential=token;
 const endpoint=roomGame(game).endpoint+'/'+code;
 const identity={Authorization:'Bearer '+credential};
 const send=roomVersion=>originalFetch(endpoint+'/leave',{method:'POST',
  headers:{...identity,'Content-Type':'application/json'},
  body:JSON.stringify({version:roomVersion,requestId:crypto.randomUUID()}),
 });
 navigating=true;
 render();
 try{
  let response=await send(version);
  if(response.status===409){
   const latest=await originalFetch(endpoint,{headers:identity,cache:'no-store'});
   response=latest.ok?await send((await latest.json()).version):latest;
  }
  if(!response.ok&&![403,404].includes(response.status))throw Error((await response.json()).error??'暂时无法退出房间');
  const result=await response.json();
  if(!result.returnable)forget(code);
  window.top.location.assign('/');
 }catch(error){
  navigating=false;
  render();
  if(header)header.error(error.message);
  else alert(error.message);
 }
}
const audienceStyle=document.createElement('link');audienceStyle.rel='stylesheet';audienceStyle.href='/room-audience.css';document.head.append(audienceStyle);
if(!document.head.querySelector('link[href="/room-stage.css"]')){
 const stageStyle=document.createElement('link');stageStyle.rel='stylesheet';stageStyle.href='/room-stage.css';document.head.append(stageStyle);
}
const style=document.createElement('link');style.rel='stylesheet';style.href='/room-hub.css';document.head.append(style);
