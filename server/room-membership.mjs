import {createHash,randomInt,timingSafeEqual} from 'node:crypto';
import {readFcmPresentation} from './fcm-presentation.mjs';
import {closeVacantRoom,needsImmediateClose} from './room-close.mjs';
import {playingRoom} from './room-lifetime.mjs';
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
const fault=(message,status=400)=>Object.assign(Error(message),{status});
const human=p=>!!p.tokenHash;
const present=p=>human(p)&&!p.away;
const finished=r=>!r.game||r.game.phase==='finished'||r.status==='finished';
const indexed=r=>['splendor','exploding-kittens'].includes(r.kind);
const sharedRooms=new Set(['rooms','holdem','power-grid','island-trade','table-rooms','social','guild-workshop','valley-rail','card-chaos','sichuan-mahjong']);
export function canStartRoom(r){return r.seats.filter(p=>present(p)&&p.id!==r.host).every(p=>p.ready===true);}
export function shuffledSeats(seats,choose=randomInt){const out=structuredClone(seats);for(let i=out.length-1;i>0;i--){const j=choose(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
// Indexed engines require p0..pN. This is only called with no game or immediately
// before constructing a new game. Tokens and seat configuration move together.
export function normalizeLobby(r){
 if(!indexed(r))return;
 const ids=new Map(r.seats.map((p,i)=>[p.id,'p'+i]));
 const positions=r.audience?.positions;
 if(positions){
  // Bot IDs are reassigned by these engines. Carry their slots with the
  // surviving participants and discard the removed participants' keys.
  r.audience.positions=Object.fromEntries(r.seats.flatMap(p=>{
   const slot=positions[p.tokenHash??p.id];
   return Number.isSafeInteger(slot)?[[p.tokenHash??ids.get(p.id),slot]]:[];
  }));
 }
 r.host=ids.get(r.host);
 for(const p of r.seats)p.id=ids.get(p.id);
 r.receipts={};
}
export function prepareNewSeating(r,choose=randomInt){r.seats=shuffledSeats(r.seats.filter(p=>!p.away),choose);for(const p of r.seats)p.ready=false;normalizeLobby(r);r.seatingVersion=1;return r;}
function findSeat(r,request){const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');if(!token||token.length>256)return null;const digest=createHash('sha256').update(token).digest();return r.seats.find(p=>typeof p.tokenHash==='string'&&p.tokenHash.length===64&&timingSafeEqual(Buffer.from(p.tokenHash,'hex'),digest));}
export function decorateMembership(data,r,seat){if(!r||!seat||!data?.seats)return data;const lobby=finished(r),canStart=canStartRoom(r);return{...data,seats:data.seats.map(p=>{const stored=r.seats.find(s=>s.id===p.id);return{...p,ready:!!stored?.ready,away:!!stored?.away,human:human(stored??{})};}),membership:{version:1,lobby,canStart,away:!!seat.away,canKick:lobby&&r.host===seat.id,canResume:!!seat.away,takeover:seat.away?(seat.takeoverAI?'computer':'waiting'):null}};}
function transferHost(r,leaver,oldSeats){if(r.host!==leaver)return;const i=oldSeats.findIndex(p=>p.id===leaver),ordered=[...oldSeats.slice(i+1),...oldSeats.slice(0,i)];r.host=ordered.find(p=>present(r.seats.find(x=>x.id===p.id)??{}))?.id??null;}
export function changeMembership(r,id,op,b={}){
 const p=r.seats.find(x=>x.id===id);if(!p||!human(p))throw fault('原席位已失效',403);
 if(op==='ready'){if(!finished(r)||p.away||id===r.host)throw fault('只有在席的非房主玩家需要准备',409);p.ready=b.ready===true;}
 else if(op==='kick'){
  if(r.host!==id||p.away)throw fault('只有房主可以移除玩家',403);if(!finished(r))throw fault('开局后不能移除玩家',409);
  if(b.playerId===id)throw fault('请使用退出房间');const target=r.seats.find(x=>x.id===b.playerId);if(!target)throw fault('该席位已不存在',409);
  if(r.audience?.positions)delete r.audience.positions[target.tokenHash??target.id];
  r.seats=r.seats.filter(x=>x.id!==target.id);if(!r.game)normalizeLobby(r);
  if(r.audience?.members&&target.tokenHash)r.audience.members=r.audience.members.filter(watch=>watch.tokenHash!==target.tokenHash);
 }else if(op==='leave'){
  const oldSeats=structuredClone(r.seats);
  if(!r.game){r.seats=r.seats.filter(x=>x.id!==id);transferHost(r,id,oldSeats);normalizeLobby(r);}
  else{p.away=true;p.ready=false;p.humanAI??=p.ai??false;const gp=r.game.players?.find(x=>x.id===id);p.gameHumanAI??=gp?.ai??false;
   const hasAI=['holdem','power-grid','splendor','exploding-kittens','island-trade'].includes(r.kind)||!r.kind;
   p.takeoverAI=hasAI;if(hasAI){const ai=indexed(r)?true:'professional';p.ai=ai;if(gp)gp.ai=ai;}
   transferHost(r,id,oldSeats);
  }
  if(needsImmediateClose(r))closeVacantRoom(r);
 }else if(op==='resume'){
  if(p.away){p.away=false;p.ai=p.humanAI??false;const gp=r.game?.players?.find(x=>x.id===id);if(gp)gp.ai=p.gameHumanAI??false;delete p.humanAI;delete p.gameHumanAI;delete p.takeoverAI;if(!r.host)r.host=id;}
 }else throw fault('没有此房间操作',404);
 return r;
}
export async function withRoomMembership(request,store,kind,next){
 if(!sharedRooms.has(kind))return next(store,request);
 try{
  const parts=new URL(request.url).pathname.split('/').filter(Boolean),code=parts[kind==='table-rooms'?3:2],op=parts[kind==='table-rooms'?4:3];
  let r=code?await store.read(code):null,seat=r?findSeat(r,request):null,b={};
  if(r&&((kind==='table-rooms'&&r.kind!==parts[2])||(!['rooms','table-rooms','social'].includes(kind)&&r.kind!==kind)||(kind==='rooms'&&r.kind)))throw fault('房间属于另一款游戏',404);
  if(kind==='rooms' && op==='presentation' && parts.length===4)return await readFcmPresentation(request,store,r,seat);
  if(request.method==='POST'){try{b=await request.clone().json();}catch{return json({error:'需要有效的JSON请求'},400);}}
  if(r?.closed)return json({error:'房间已解散',closed:true,code},404);
  if(['ready','kick','leave','resume'].includes(op)){
   if(request.method!=='POST')throw fault('需要提交房间操作',405);if(!seat)throw fault('请使用原浏览器的席位',403);
   // Different social seats may ready at once after the same known completed
   // game. Apply only an authenticated absolute Ready/Not Ready value to that
   // finished epoch; stale lobby, game and other membership writes still fail.
   const socialFinish=kind==='social'&&op==='ready'&&r.game?.phase==='finished'&&
    Number.isSafeInteger(r.game.createdAt)&&b.readyForMatch===r.game.createdAt;
   const sameFinishedReady=socialFinish&&typeof b.ready==='boolean'&&
    Number.isSafeInteger(b.version)&&b.version>=0&&b.version<r.version;
   if(kind==='social'&&op==='ready'&&b.readyForMatch!==undefined&&!socialFinish)
    throw fault('这次准备属于另一局，请在当前房间重新准备',409);
   if(!Number.isSafeInteger(b.version)||b.version!==r.version&&!sameFinishedReady)throw fault('房间已更新，请同步后重试',409);
   const expected=r.version;changeMembership(r,seat.id,op,b);r.version++;
   if(!await store.save(r,expected))throw fault('房间已更新，请重试',409);
   if(op==='leave')return json({left:true,closed:!!r.closed,returnable:!r.closed&&playingRoom(r),code:r.code,version:r.version});
   // Use the original game's private view instead of reconstructing hidden state.
   const freshRequest=new Request(new URL(request.url).origin+parts.slice(0,kind==='table-rooms'?4:3).join('/').replace(/^/,'/'),{headers:request.headers});
   return withRoomMembership(freshRequest,store,kind,next);
  }
  if(seat?.away&&request.method==='POST')throw fault('席位正在托管；请先接回操作',403);
  const starting=['start','rematch'].includes(op)&&request.method==='POST';
  const again=op==='again'&&kind==='social'&&request.method==='POST';
  if((starting||again)&&seat&&r.host===seat.id&&!canStartRoom(r))throw fault('请等待其余真人玩家全部准备',409);
  let shuffled=starting&&r&&seat&&r.host===seat.id&&finished(r)?prepareNewSeating(structuredClone(r)):null;
  if(op==='rematch'&&shuffled&&['rooms','power-grid','island-trade','holdem'].includes(kind)){
   if(r.game?.phase!=='finished')throw fault('请先完成本局',409);
   if(kind==='power-grid'){
    b={map:r.game.mapId??r.game.map,regions:r.game.regions,...b};
    shuffled.gridHistory=null;
    shuffled.auctionClock=null;
   }
   shuffled.game=null;
   const url=new URL(request.url);
   url.pathname=url.pathname.replace(/\/rematch$/,'/start');
   request=new Request(url,{method:'POST',headers:request.headers,body:JSON.stringify(b)});
  }
  const masked=new Map();
  const proxy=new Proxy(store,{get(target,key){if(key==='read')return async c=>{const value=shuffled?.code===c?structuredClone(shuffled):await target.read(c);if(value&&seat?.away&&request.method==='GET'){const p=value.seats.find(x=>x.tokenHash===seat.tokenHash);if(p){masked.set(c,{id:p.id,ai:p.ai});p.ai=p.humanAI??false;}}return value;};
   if(key==='save')return async(value,expected)=>{const mask=masked.get(value.code);if(mask){const p=value.seats.find(x=>x.id===mask.id);if(p?.away)p.ai=mask.ai;}const saved=await target.save(value,expected);if(saved)shuffled=null;return saved;};
   const value=Reflect.get(target,key);return typeof value==='function'?value.bind(target):value;}});
  const response=await next(proxy,request);if(!response.ok||!response.headers.get('content-type')?.includes('json'))return response;
  const data=await response.json();if(!data?.code||!data.seats)return json(data,response.status);
  r=await store.read(data.code);seat=r?findSeat(r,request):null;
  // Creation/join has just issued a token, so authenticate that new token here.
  if(!seat&&data.token&&r)seat=findSeat(r,new Request(request.url,{headers:{Authorization:'Bearer '+data.token}}));
  return json(decorateMembership(data,r,seat),response.status);
 }catch(e){return json({error:e.message},e.status??400);}
}
