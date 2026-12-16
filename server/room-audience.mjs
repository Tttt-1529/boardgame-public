import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {changeMembership,normalizeLobby} from './room-membership.mjs';
import {score as splendorScore} from '../public/splendor/engine.mjs';
import {canSpeak,voiceChannel} from '../social/engine.mjs';

const modes=new Set(['blind','god']);
const socials=new Set(['werewolf','avalon','cheese-thief','werewords']);
const indexed=new Set(['splendor','exploding-kittens']);
const digest=token=>createHash('sha256').update(token).digest('hex');
const fail=(condition,message,status=409)=>{if(!condition)throw Object.assign(Error(message),{status});};

export const roomLobby=room=>!room.game||room.game.phase==='finished'||room.status==='finished';
// Rooms already in play without a stored setting started with closed-eye visibility.
export const spectatorPolicy=room=>room.audience?.mode==null
 ?(roomLobby(room)?'god':'blind')
 :room.audience.mode==='god'?'god':'blind';
function settings(room){
 const mode=spectatorPolicy(room);
 const audience=room.audience??={positions:{},members:[]};
 audience.mode??=mode;
 return audience;
}
const isWatching=(room,member)=>!member.waitingSeat&&!room.seats.some(seat=>seat.tokenHash===member.tokenHash&&!seat.away);
const gameState=room=>room.game?.state??room.game;
export const roomCapacity=(room,catalog)=>Math.max(room.seats.length,Math.min(catalog.max,room.preset?.count||catalog.max));

function seating(room,capacity){
 const slots=Array(capacity).fill(null);
 const pending=[];
 for(const seat of room.seats){
  const key=seat.tokenHash??seat.id;
  const place=room.audience?.positions?.[key];
  if(Number.isSafeInteger(place)&&place>=0&&place<capacity&&!slots[place])slots[place]=seat;
  else pending.push(seat);
 }
 for(const seat of pending)slots[slots.indexOf(null)]=seat;
 return slots;
}

// Materialize the existing layout before a native room operation changes its
// packed player list. Older rooms can derive their initial slots as before.
export function pinLobbyPositions(room,catalog){
 if(!roomLobby(room))return false;
 const current=room.audience?.positions??{};
 const positions=Object.fromEntries(seating(room,roomCapacity(room,catalog))
  .flatMap((seat,index)=>seat?[[seat.tokenHash??seat.id,index]]:[]));
 if(room.audience?.mode!=null&&Object.keys(current).length===Object.keys(positions).length&&
  Object.entries(positions).every(([key,index])=>current[key]===index))return false;
 settings(room).positions=positions;
 return true;
}

export function audienceMeta(room,catalog,member){
 const lobby=roomLobby(room),capacity=roomCapacity(room,catalog);
 const seats=lobby?seating(room,capacity):room.seats;
 return {
  lobby,settled:lobby&&!!room.game,mode:spectatorPolicy(room),
  watchers:(room.audience?.members??[]).filter(p=>isWatching(room,p)).map(({id,name})=>({id,name})),
  slots:seats.map(p=>p&&!p.away?{id:p.id,name:p.name,ready:!!p.ready||p.id===room.host||!p.tokenHash,host:p.id===room.host}:null),
  myId:member?.id??null,canMove:lobby&&!!member?.tokenHash&&!member.away&&(!member.ready||member.id===room.host),
 };
}

function fields(card){
 if(typeof card==='string'||Number.isSafeInteger(card))return card;
 if(!card||typeof card!=='object')return null;
 return Object.fromEntries(['card','suit','rank','id','type','name','tile','value','color','level','tier'].filter(k=>typeof card[k]==='string'||Number.isSafeInteger(card[k])).map(k=>[k,card[k]]));
}
const cards=value=>Array.isArray(value)?value.map(fields).filter(value=>value!==null):[];
const playerHand=(kind,p)=>{
 if(kind==='holdem')return cards(p.hole);
 if(kind==='splendor')return cards(p.reserved);
 if(kind==='magical-athlete')return cards(p.hand??p.roster??p.team);
 if(kind==='food-chain')return cards(p.employees?.map(card=>card.kind));
 if(kind==='power-grid')return cards(p.plants);
 return cards(p.hand??p.cards??p.tiles);
};
export function audienceState(room,kind,mode){
 const game=gameState(room);
 if(!game)return null;
 const rows=Array.isArray(game.players)?game.players:[];
 const publicCards=kind==='holdem'?game.board:kind==='splendor'?Object.values(game.market??{}).flat():
  kind==='power-grid'?game.market:kind==='exploding-kittens'?game.discard?.slice(-5):game.community??game.boardCards;
 const race=kind==='magical-athlete'&&['race','raceResult','finished'].includes(game.phase)?(game.runners??[]).map(r=>({id:r.id,role:r.role,cell:r.pos,place:r.place??null,out:!!r.out})):null;
 return {
  phase:game.phase,round:Number.isSafeInteger(game.round)?game.round:null,
  shared:cards(publicCards),race,
  players:rows.map((p,index)=>{
   const seat=room.seats[index];
   const hand=playerHand(kind,p);
   const score=kind==='splendor'&&Array.isArray(p.cards)&&Array.isArray(p.nobles)?splendorScore(p):p.score;
   return {id:typeof p.id==='string'?p.id:seat?.id??String(index),name:p.name??seat?.name,alive:p.alive!==false,
    ...( ['holdem','splendor','exploding-kittens','sichuan-mahjong','card-chaos'].includes(kind)&&{handCount:hand.length}),
    ...Number.isFinite(score)&&{score},...Number.isFinite(p.stack)&&{stack:p.stack},
    ...(mode==='god'&&{
     hand,...socials.has(kind)&&typeof p.role==='string'&&{role:p.role},
     ...kind==='cheese-thief'&&{dice:cards(p.dice)},
    }),
   };
  }),
 };
}

export function audienceIdentity(room,request){
 const token=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{48,64})$/)?.[1];
 if(!token)return {};
 const hash=digest(token),key=Buffer.from(hash,'hex');
 const matches=p=>typeof p.tokenHash==='string'&&/^[a-f0-9]{64}$/.test(p.tokenHash)&&timingSafeEqual(key,Buffer.from(p.tokenHash,'hex'));
 return {token,seat:room.seats.find(matches),watch:(room.audience?.members??[]).find(matches)};
}

const watcher=(name,tokenHash,now)=>({id:randomBytes(11).toString('hex'),name,tokenHash,joinedAt:now});
const userName=value=>String(value??'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,20);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const now=()=>Date.now();
const publicTextPhases={
 werewolf:new Set(['speech','discussion','last-words']),
 avalon:new Set(['propose','speech','discussion','team-vote']),
 'cheese-thief':new Set(['speech','discussion']),
 werewords:new Set(['speech','guess','word-discussion']),
};
function tableChatAccess(room,kind,seat){
 if(!seat?.tokenHash||seat.away||roomLobby(room)||kind==='exploding-kittens')return null;
 if(!socials.has(kind))return {canSend:true};
 const game=room.game;
 if(!publicTextPhases[kind].has(game.phase)||(game.deadline&&game.deadline<=now())||
    !game.players.some(player=>player.id===seat.id)||voiceChannel(game,seat.id)!=='public')return null;
 return {canSend:canSpeak(game,seat.id),until:game.deadline??null};
}

export function createRoomAudience({blindOnly=()=>false}={}){
 const chats=new Map(),tableChats=new Map();
 function recent(list=[]){return list.filter(m=>now()-m.at<3600000);}
 function chatRows(number){return recent(chats.get(number));}
 function appendMessage(list,author,value){
  const text=typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,180):'';
  fail(text.length>0,'请输入消息',400);
  fail(!list.some(m=>m.sender===author.id&&now()-m.at<800),'消息发送过快',429);
  return [...list,{id:randomBytes(6).toString('hex'),sender:author.id,name:author.name,text,at:now()}].slice(-36);
 }
 function tableChat(room,kind,number,seat){
  const access=tableChatAccess(room,kind,seat);
  if(!access)return null;
  let history=tableChats.get(number);
  if(!history){
   history={key:randomBytes(10).toString('hex'),rows:[]};
   tableChats.set(number,history);
  }
  const latest=history.rows.at(-1);
  return {...access,key:history.key,lastId:latest&&now()-latest.at<3600000?latest.id:null};
 }
 function addWatch(room,name,tokenHash){
  const state=settings(room);
  const entry=watcher(name,tokenHash,now());state.members.push(entry);return entry;
 }
 function placeSeat(room,catalog,slots,target,seat,watch){
  const state=settings(room),vacant=slots[target]?.away?slots[target]:null;
  if(!seat){
   const ownAway=room.seats.find(p=>p.tokenHash===watch.tokenHash&&p.away);
   if(ownAway){ownAway.away=false;ownAway.ready=false;}
   else{
    const used=new Set(room.seats.map(p=>p.id));
    let index=0;while(used.has('p'+index))index++;
    const id=vacant?.id??(indexed.has(catalog.id)?'p'+index:randomBytes(12).toString('hex'));
    const entrant={id,name:watch.name,tokenHash:watch.tokenHash,ready:false,away:false,ai:false,
     ...(catalog.id==='holdem'&&{buyIn:1000})};
    if(vacant)room.seats[room.seats.indexOf(vacant)]=entrant;
    else room.seats.push(entrant);
   }
   watch.waitingSeat=true;
  }
  const occupant=seat??watch;
  const positions=Object.fromEntries(slots.flatMap((p,i)=>p&&!p.away&&(p.tokenHash??p.id)!==occupant.tokenHash?[[p.tokenHash??p.id,i]]:[]));
  positions[occupant.tokenHash]=target;
  state.positions=positions;
  if(!room.game){
   room.seats=seating(room,slots.length).filter(Boolean);
   normalizeLobby(room);
  }
 }
 async function enter(room,catalog,number,request,save){
  const existing=audienceIdentity(room,request);
  if(existing.seat&&!existing.seat.away)return null;
  const lobby=roomLobby(room),cap=roomCapacity(room,catalog);
  if(!room.game&&room.seats.length<cap&&!existing.watch)return null;
  const body=await request.clone().json();
  const name=userName(body.name);
  fail(name,'请先填写玩家昵称',400);
  const token=existing.watch?existing.token:randomBytes(24).toString('hex');
  const watch=existing.watch??addWatch(room,name,digest(token));
  const slots=lobby?seating(room,cap):[],target=slots.findIndex(p=>!p||p.away);
  const seated=lobby&&target>=0&&(!existing.watch||!blindOnly(catalog.id));
  if(seated)placeSeat(room,catalog,slots,target,null,watch);
  if(seated||!existing.watch)await save(room);
  return json({spectator:{number,game:catalog.id,token},seated,
   error:seated?'已入座':'正在进入观战席'},409);
 }
 async function handle({room,catalog,number,request,operation,save,voice}){
  const identity=audienceIdentity(room,request),{watch,token}=identity;
  const seat=identity.seat?.away&&watch?null:identity.seat;
  fail(seat&&!seat.away||watch,'请使用房间凭据',403);
  const lobby=roomLobby(room),host=!!seat&&seat.id===room.host&&!seat.away;
  const readOnly=blindOnly(catalog.id);
  const policy=readOnly?'blind':spectatorPolicy(room);
  const meta=()=>{const m=audienceMeta(room,catalog,seat??watch);return readOnly?{...m,mode:'blind',canMove:false}:m;};
  const mode=watch&&policy==='god'?'god':'blind';
  if(request.method==='GET'){
   if(operation==='tablechat'){
    const access=tableChat(room,catalog.id,number,seat);
    fail(access,'当前不能查看对局聊天',403);
    return json({access,chat:recent(tableChats.get(number).rows)});
   }
   if(operation==='audio'){
    fail(!readOnly,'本机闭眼观战不提供语音',403);
    fail(watch&&!watch.waitingSeat,'观战语音不可用',403);
    const after=Number(new URL(request.url).searchParams.get('after'))||0;
    return json({chunks:await voice(mode,Math.max(after,watch.joinedAt,room.audience?.modeChangedAt??0))});
   }
   return json({
    game:catalog.id,name:catalog.name,code:room.code,number,version:room.version,seat:seat?.id??null,host,
    ...(watch&&{joinedAt:watch.joinedAt}),
    nextSeat:!readOnly&&!!watch?.waitingSeat,readOnly,noAudio:readOnly,playable:!!seat&&(!room.game||!lobby),
    audience:meta(),state:watch&&!watch.waitingSeat?audienceState(room,catalog.id,mode):null,
    chat:lobby&&!readOnly?chatRows(number):[],watching:!!watch&&!watch.waitingSeat,
   });
  }
  fail(request.method==='POST','操作方式无效',405);
  fail(!readOnly||operation==='leave','本机闭眼观战仅供查看',403);
  const url=new URL(request.url);
  fail(!request.headers.get('origin')||request.headers.get('origin')===url.origin,'不接受跨站提交',403);
  const raw=await request.text();fail(raw.length<3200,'请求过大',413);
  let body;try{body=JSON.parse(raw);}catch{fail(false,'请求格式错误',400);}
  fail(body&&typeof body==='object'&&!Array.isArray(body),'请求格式错误',400);
  if(operation==='chat'){
   fail(lobby&&(seat&&!seat.away||watch),'准备阶段可发消息',403);
   const chat=appendMessage(chatRows(number),seat??watch,body.text);
   chats.set(number,chat);return json({chat});
  }
  if(operation==='tablechat'){
   const access=tableChat(room,catalog.id,number,seat);
   fail(access?.canSend,'当前不能发送对局消息',403);
   fail(body.key===access.key,'对局已更新，请重新发送');
   const history=tableChats.get(number);
   history.rows=appendMessage(recent(history.rows),seat,body.text);
   return json({access:{...access,lastId:history.rows.at(-1).id},chat:history.rows});
  }
  if(['kick-seat','leave','watch'].includes(operation))pinLobbyPositions(room,catalog);
  const state=settings(room);
  const previousVersion=room.version;
  let stableSeats=false;
  if(operation==='kick-watch'){
   fail(host,'只有房主可以踢出观众',403);
   const target=state.members.find(p=>p.id===body.playerId&&isWatching(room,p));
   fail(target,'该玩家已不在观战席',409);
   state.members=state.members.filter(p=>p!==target);
   delete state.positions[target.tokenHash];
  }else if(operation==='kick-seat'){
   fail(host,'只有房主可以移除在座玩家',403);
   changeMembership(room,seat.id,'kick',body);
  }else if(operation==='mode'){
   fail(host&&modes.has(body.mode),'仅房主可设置观战权限',403);
   fail(lobby,'本局结束后可修改观战权限');
   if(state.mode!==body.mode){state.mode=body.mode;state.modeChangedAt=now();}
  }else if(operation==='leave'){
   fail(watch,'请从自己的游戏席位退出',403);
   if(watch.waitingSeat&&lobby&&seat){if(room.game){seat.away=true;seat.ready=false;}else{room.seats=room.seats.filter(p=>p!==seat);normalizeLobby(room);}}
   state.members=state.members.filter(p=>p!==watch);delete state.positions[watch.tokenHash];
  }else if(operation==='watch'){
   fail(lobby&&seat&&!seat.away&&(host||!seat.ready),'未准备时可进入观战席');
   if(host){
    const next=room.seats.find(p=>p.id!==seat.id&&p.tokenHash&&!p.away&&!p.offline);
    fail(next,'请先让另一位玩家接任房主');
    room.host=next.id;
   }
   if(room.game){seat.away=true;seat.ready=false;}else room.seats=room.seats.filter(p=>p!==seat);
   delete state.positions[seat.tokenHash];
   if(!room.game)normalizeLobby(room);
   const retained=state.members.find(p=>p.tokenHash===seat.tokenHash);
   if(retained){retained.waitingSeat=false;retained.joinedAt=now();}
   else addWatch(room,seat.name,seat.tokenHash);
  }else if(operation==='ready'){
   fail(lobby&&seat&&!seat.away&&!host&&watch?.waitingSeat,'只有在席的非房主需要准备',403);
   seat.ready=body.ready===true;
  }else if(operation==='seat'){
   fail(lobby,'对局结束后可入座');
   const capacity=roomCapacity(room,catalog),slots=seating(room,capacity),target=body.slot-1;
   fail(Number.isSafeInteger(body.slot)&&target>=0&&target<capacity&&(!slots[target]||slots[target].away),'这个座位已经有人');
   fail(watch||seat&&!seat.away,'原席位已失效',403);
   fail(!seat?.ready||host,'取消准备后才能换座');
   const before=room.seats.map(person=>[person,person.id]);
   placeSeat(room,catalog,slots,target,seat,watch);
   stableSeats=!!seat&&!seat.away&&room.seats.length===before.length&&
    before.every(([person,id])=>person.id===id&&room.seats.includes(person));
  }else fail(false,'没有此房间操作',404);
  await save(room);
  return json({
   token,...(operation==='watch'&&{spectator:{game:catalog.id,number,token}}),
   ...(operation==='seat'&&{code:room.code,version:room.version,previousVersion,stableSeats,seated:!!watch,playable:!room.game&&!!watch,waitingSeat:!!watch&&!!room.game}),
   audience:meta(),
  });
 }
 return {enter,handle,tableChat,resetTableChat:number=>tableChats.delete(number),forget(number){chats.delete(number);tableChats.delete(number);}};
}
