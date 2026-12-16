import {ROOM_GAMES,roomGame} from './room-hub-catalog.mjs';

const HUB_KEY='board-room-hub-sessions-v1';
const PROFILE='board-player-name';
const ACCOUNT='board-account-name-v1';
const PENDING='board-player-legacy-pending-v1';
const UNAVAILABLE='board-player-unavailable-rooms-v1';
const TOKEN=/^(?:[a-f0-9]{48}|[a-f0-9]{64})$/;
const keyFor=game=>({'food-chain':'fcm','power-grid':'pg',holdem:'th','island-trade':'it'})[game]??'social-'+game;
function seatKeys(game){
 if(['splendor','exploding-kittens'].includes(game))return ['table.rooms.'+game+'.v1'];
 if(game==='richman')return ['board.richman.rooms.v1'];
 return [keyFor(game)+'-sessions',keyFor(game)+'-session'];
}
const keys=[HUB_KEY,...ROOM_GAMES.flatMap(game=>seatKeys(game.id))];
const read=(storage,key)=>{try{return JSON.parse(storage.getItem(key)??'null');}catch{return null;}};

export function legacySeats(storage=localStorage) {
 const found=new Map();
 for(const key of [PENDING,...keys]){
  const value=read(storage,key);
  for(const record of value?.code?[value]:Object.values(value??{})){
   if(typeof record?.code!=='string'||!TOKEN.test(record.token??''))continue;
   const existing=found.get(record.token);
   if(!existing||(record.at??0)>(existing.at??0))found.set(record.token,{code:record.code,token:record.token,at:record.at??0});
  }
 }
 return [...found.values()].sort((a,b)=>a.at-b.at).slice(-40);
}
export function installPlayer(data,storage=localStorage) {
 const seats=data.seats??[];
 const sameAccount=storage.getItem(ACCOUNT)===data.name;
 const unavailable=Array.isArray(data.unavailableRooms)?data.unavailableRooms:[];
 const retryCodes=new Set(unavailable.flatMap(room=>[room.code,room.number]));
 const currentTokens=new Set(seats.map(room=>room.token));
 const pending=new Map();
 const candidates=Array.isArray(data.pendingLegacy)?data.pendingLegacy:
  sameAccount?(read(storage,PENDING)??[]):[];
 for(const item of [...(Array.isArray(candidates)?candidates:[]),
  ...(sameAccount?legacySeats(storage).filter(item=>retryCodes.has(item.code)):[])]){
  if(TOKEN.test(item?.token??'')&&typeof item.code==='string'&&!currentTokens.has(item.token))
   pending.set(item.token,item);
 }
 if(pending.size)storage.setItem(PENDING,JSON.stringify([...pending.values()].slice(-40)));
 else storage.removeItem(PENDING);
 if(unavailable.length)storage.setItem(UNAVAILABLE,JSON.stringify(unavailable));
 else storage.removeItem(UNAVAILABLE);
 for(const key of keys)storage.removeItem(key);
 for(const room of [...seats].reverse()){
  if(!roomGame(room.game)||!TOKEN.test(room.token??'')||!room.code||!room.number)continue;
  const value={code:room.code,token:room.token,number:room.number,at:room.activeAt};
  const [map,session]=seatKeys(room.game);
  storage.setItem(map,JSON.stringify({...read(storage,map),[room.code]:value}));
  if(session)storage.setItem(session,JSON.stringify(value));
  storage.setItem(HUB_KEY,JSON.stringify({...read(storage,HUB_KEY),[room.number]:{...value,game:room.game,capacity:room.capacity,count:room.count}}));
 }
 storage.setItem(PROFILE,data.name);
 storage.setItem(ACCOUNT,data.name);
}
export function unreadPlayerRooms(storage=localStorage){
 const result=read(storage,UNAVAILABLE);
 return Array.isArray(result)?result:[];
}

export function playerDestination(next,seats=[],unavailable=[]) {
 if(typeof next==='string'&&next.startsWith('/')&&!next.startsWith('//')&&!/[\\"<>\s]/.test(next)){
  const url=new URL(next,'https://board.invalid');
  if(url.origin==='https://board.invalid'&&url.pathname!=='/player-login.html'){
   if(url.pathname!=='/'||url.search)return url.pathname+url.search+url.hash;
  }
 }
 if(unavailable.length)return '/';
 const recent=seats.find(room=>room.phase!=='finished')??seats[0];
 if(recent&&roomGame(recent.game)&&recent.path==='/'+recent.game+'?room='+recent.code)return recent.path;
 return '/';
}
function signInURL(next,extras={}){
 const params=new URLSearchParams({next,...extras});
 return '/player-login.html?'+params;
}
export function accountFetch(fetcher) {
 return async (input,init)=>{
  const request=input instanceof Request?input:null;
  const url=new URL(request?.url??String(input),location.href);
  const same=url.origin===location.origin&&url.pathname.startsWith('/api/');
  if(same){
   const headers=new Headers(init?.headers??request?.headers);
   const page=window.top.boardRoomPage??=crypto.randomUUID();
   headers.set('x-board-room-page',page);
   if(new URLSearchParams(location.search).has('room'))headers.set('x-board-active-room','1');
   init={...init,headers};
  }
  const response=await fetcher(input,init);
  if(same&&response.status===401){
   const data=await response.clone().json().catch(()=>null);
   if(data?.code==='PLAYER_REPLACED'||data?.code==='PLAYER_LOGIN_REQUIRED'){
    const top=window.top,place=new URL(top.location.href);
    if(place.pathname!=='/player-login.html'){
     const {pathname,search}=place;
     top.location.replace(signInURL(pathname+search,{...(data.code==='PLAYER_REPLACED'?{replaced:'1'}:{})}));
    }
   }
  }
  return response;
 };
}
export async function refreshPlayerSeats(fetcher,storage=localStorage,{checkCookie=false}={}){
 try{
  if(!checkCookie&&!storage.getItem(ACCOUNT))return {state:'anonymous'};
  const response=await fetcher('/api/player/session',{cache:'no-store',signal:AbortSignal.timeout(4500)});
  if(response.status===401)return {state:'signed-out'};
  if(!response.ok)return {state:'unavailable'};
  const data=await response.json();
  if(!data?.name||!Array.isArray(data.seats))return {state:'unavailable'};
  installPlayer(data,storage);
  return {state:data.unavailableRooms?.length?'partial':'ready',data};
 }catch{return {state:'unavailable'};}
}
export function watchPlayer(fetcher,onRecovery){
 if(window.top!==window)return;
 if(!sessionStorage.getItem('board-player-opened')){
  sessionStorage.setItem('board-player-opened','1');
  if(location.pathname==='/'&&!location.search){
   void refreshPlayerSeats(fetcher,localStorage,{checkCookie:true}).then(result=>{
    onRecovery?.(result);
    const data=result?.data;
    if(!data||location.pathname!=='/'||location.search)return;
    const next=playerDestination('/',data.seats,data.unavailableRooms);
    if(next!=='/')location.replace(next);
   });
  }
 }
 let checking=false;
 const probe=async()=>{
  if(checking||document.hidden)return;
  checking=true;
  try{await fetcher('/api/player/status',{cache:'no-store'});}catch{}finally{checking=false;}
 };
 void probe();
 setInterval(probe,1800);
 document.addEventListener('visibilitychange',probe);
 window.addEventListener('board:profile-changed',event=>{
  const account=localStorage.getItem(ACCOUNT),next=localStorage.getItem(PROFILE);
  if(!account||!next||next===account)return;
  event.stopImmediatePropagation();
  localStorage.setItem(PROFILE,account);
  location.assign(signInURL('/',{name:next}));
 },true);
}
