import {nextComputerNumber} from './computer-numbers.mjs';
import {qualifiedGridOptions} from './qualified-grid3-policy.mjs';
import {GridError,createGrid,applyGrid,gridView,actor} from '../engine/power-grid/game.mjs';
import {chooseGridAction} from '../engine/power-grid/ai.mjs';
import {applyGridRoom,undoGridRoom,gridUndoView,syncGridClock,expireGridClock} from './power-grid-turns.mjs';
import {replayRetention} from './replay.mjs';
class RequestError extends Error{constructor(status,message){super(message);this.status=status;}}
const check=(ok,status,msg)=>{if(!ok)throw new RequestError(status,msg);};
const random=()=>crypto.randomUUID().replaceAll('-','');
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
const cleanName=n=>{check(typeof n==='string'&&n.trim().length>0&&n.trim().length<=24,400,'名称需为 1–24 字');return n.trim();};
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const view=(r,id)=>({code:r.code,version:r.version,host:r.host,myId:id,seats:r.seats.map(({id,name,ai})=>({id,name,ai})),regions:r.regions??null,game:r.game?gridView(r.game):null,undo:gridUndoView(r,id),replay:replayRetention(r),bidSeconds:r.bidSeconds??10,auctionClock:r.auctionClock?{playerId:r.auctionClock.playerId,deadline:r.auctionClock.deadline}:null,serverNow:Date.now()});
export async function handleGridRequest(request,store){try{
 const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),code=parts[2],op=parts[3];let body={};
 check(['GET','POST'].includes(request.method),405,'不支持的方法');
 if(request.method==='POST'){check(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'不接受跨站写入');check((request.headers.get('content-type')??'').startsWith('application/json'),415,'需要 JSON 请求');const raw=await request.text();check(raw.length<=12000,413,'请求过大');try{body=JSON.parse(raw);}catch{throw new RequestError(400,'请求格式错误');}check(body&&typeof body==='object'&&!Array.isArray(body),400,'请求格式错误');}
 if(!code&&request.method==='POST'){const name=cleanName(body.name),id=random(),token=random()+random(),room={kind:'power-grid',code:'PG'+random().slice(0,6).toUpperCase(),host:id,seats:[{id,name,ai:null,tokenHash:await digest(token)}],version:0,receipts:{},game:null,created:Date.now()};check(await store.create(room),409,'房间码冲突，请重试');return json({...view(room,id),token},201);}
 check(code&&/^PG[A-F0-9]{6}$/.test(code),400,'电力房间码为 PG 开头的 8 位字符');const room=await store.read(code);check(room?.kind==='power-grid'&&!room.closed,404,'房间不存在或已被房主解散');
 if(op==='join'&&request.method==='POST'){check(!room.game,409,'对局已经开始，需用原浏览器恢复席位');check(room.seats.length<6,409,'房间已满');const id=random(),token=random()+random();room.seats.push({id,name:cleanName(body.name),ai:null,tokenHash:await digest(token)});const before=room.version++;check(await store.save(room,before),409,'房间已更新，请重试');return json({...view(room,id),token});}
 const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');check(token.length>=32&&token.length<200,401,'请先加入房间');const hash=await digest(token),seat=room.seats.find(s=>s.tokenHash===hash);check(seat,403,'没有此房间的玩家权限');
 if(request.method==='GET')return json(view(room,seat.id));
 room.replayOperation={actor:seat.id,type:op};
 check(typeof body.requestId==='string'&&/^[\w-]{8,80}$/.test(body.requestId),400,'缺少请求编号');if(room.receipts[seat.id]?.includes(body.requestId))return json(view(room,seat.id));check(Number.isSafeInteger(body.version)&&body.version===room.version,409,'房间状态已更新，请重试');
 if(op==='close'){check(seat.id===room.host,403,'只有创建房间的房主可以解散');room.closed=Date.now();room.gridHistory=null;
 }else if(op==='configure'){check(seat.id===room.host,403,'只有房主可以配置');check(!room.game,409,'对局已开始');if(body.addAI){check(['easy','normal','master','professional'].includes(body.addAI),400,'电脑难度无效');check(room.seats.length<6,409,'房间已满');room.seats.push({id:random(),name:`电脑 ${nextComputerNumber(room.seats)}`,ai:body.addAI});}else if(body.removeAI){check(room.seats.some(s=>s.id===body.removeAI&&s.ai),400,'只能移除电脑');room.seats=room.seats.filter(s=>s.id!==body.removeAI);}else if(body.bidSeconds!==undefined){check(Number.isSafeInteger(body.bidSeconds)&&body.bidSeconds>=5&&body.bidSeconds<=120,400,'竞价时限为 5–120 秒');room.bidSeconds=body.bidSeconds;}else throw new RequestError(400,'无效配置');
 }else if(op==='start'){check(seat.id===room.host,403,'只有房主可以开始');check(!room.game,409,'对局已开始');room.game=createGrid(room.seats,{seed:crypto.getRandomValues(new Uint32Array(1))[0],regions:body.regions,map:body.map??'germany'});room.regions=room.game.regions;
 }else if(op==='undo'){check(room.game,409,'对局未开始');undoGridRoom(room,seat.id);
 }else if(op==='action'){check(room.game,409,'对局未开始');if(!expireGridClock(room))applyGridRoom(room,seat.id,body.action);
 }else if(op==='tick'){check(room.game,409,'对局未开始');const oldClock=room.auctionClock?.key;if(!expireGridClock(room)){const active=room.game.players.find(p=>p.id===actor(room.game));if(active?.ai)applyGridRoom(room,active.id,chooseGridAction(gridView(room.game),active.ai,qualifiedGridOptions(room.game,active.ai)));else if(oldClock===room.auctionClock?.key)return json(view(room,seat.id));}
 }else throw new RequestError(404,'未知操作');
 syncGridClock(room);room.receipts[seat.id]=[...(room.receipts[seat.id]??[]).slice(-49),body.requestId];const before=room.version++;check(await store.save(room,before),409,'其他玩家刚刚操作，请刷新后重试');return json(room.closed?{closed:true,code:room.code}:view(room,seat.id));
 }catch(error){if(error instanceof RequestError||error instanceof GridError)return json({error:error.message},error.status??400);console.error('Power Grid service',error);return json({error:'房间服务暂时不可用，请稍后重试'},503);}}
