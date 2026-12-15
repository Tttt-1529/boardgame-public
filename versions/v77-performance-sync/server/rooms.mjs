import {nextComputerNumber} from './computer-numbers.mjs';
import { createGame, viewFor, RuleError, actorIds } from '../engine/game.mjs';
import { aiTaskViews, runAITick } from './ai-coordinator.mjs';
import { LEVELS } from '../engine/catalog.mjs';
import {FCM12_TRIAL_CHOICE} from '../shared/fcm-trial-choice.mjs';
import { applyRoomAction, undoRoomAction, undoView } from './work-history.mjs';
import {readFcmPresentation} from './fcm-presentation.mjs';
import {replayRetention} from './replay.mjs';

export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
const check=(ok,status,msg)=>{if(!ok)throw new HttpError(status,msg);};
const cleanName=n=>{check(typeof n==='string'&&n.trim().length>=1&&n.trim().length<=24,400,'名称需为 1–24 字');return n.trim();};
const random=()=>crypto.randomUUID().replaceAll('-','');
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
export function roomView(room,id){return {code:room.code,version:room.version,host:room.host,myId:id,aiTrialAvailable:room.fcmAITrial===12,seats:room.seats.map(({id,name,ai,aiVersion})=>({id,name,ai,...(aiVersion?{aiVersion}:{})})),game:room.game?viewFor(room.game,id):null,undo:undoView(room,id),replay:replayRetention(room),aiRevision:room.aiRevision??0,aiTasks:aiTaskViews(room),aiPending:room.aiPending??false,aiThinking:room.aiThinking??null,lastAIStats:room.lastAIStats??null};}
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});

export async function handleRoomRequest(request,store){
 try{
  const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),code=parts[2],operation=parts[3];
  if(request.method==='POST'){
   const origin=request.headers.get('origin');check(!origin||origin===url.origin,403,'不接受跨站写入请求');
   check((request.headers.get('content-type')??'').startsWith('application/json'),415,'需要 JSON 请求');
  }
  let body={};if(request.method==='POST'){const raw=await request.text();check(raw.length<=64000,413,'请求过大');try{body=JSON.parse(raw);}catch{throw new HttpError(400,'JSON 格式错误');}}
  if(!code&&request.method==='POST'){
   const name=cleanName(body.name),token=random()+random(),id=random(),roomCode=random().slice(0,8).toUpperCase();
   const room={code:roomCode,host:id,version:0,created:Date.now(),fcmAITrial:12,seats:[{id,name,ai:null,tokenHash:await hash(token)}],receipts:{},game:null};
   check(await store.create(room),409,'房间码冲突，请重试');return json({...roomView(room,id),token},201);
  }
  check(code&&/^[A-F0-9]{8}$/.test(code),400,'请输入有效的 8 位房间码');const room=await store.read(code);check(room&&!room.closed,404,'房间不存在或已被房主解散');
  if(operation==='join'&&request.method==='POST'){
   check(!room.game,409,'对局已开始，不能新增席位');check(room.seats.length<5,409,'房间已满');const name=cleanName(body.name),id=random(),token=random()+random();room.seats.push({id,name,ai:null,tokenHash:await hash(token)});
   const old=room.version;room.version++;check(await store.save(room,old),409,'房间刚刚更新，请重试');return json({...roomView(room,id),token});
  }
  const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');check(token.length>=32&&token.length<200,401,'请重新加入或恢复原有房间凭据');const digest=await hash(token),seat=room.seats.find(s=>s.tokenHash===digest);check(seat,403,'没有该房间的玩家权限');
  if(operation==='presentation'&&parts.length===4)return await readFcmPresentation(request,store,room,seat);
  if(request.method==='GET')return json(roomView(room,seat.id));
  if(operation==='tick'&&request.method==='POST'){
   check(room.game,409,'对局尚未开始');
   if(body.playerId===undefined&&body.version!==undefined)check(body.version===room.version,409,'房间状态已更新，请刷新后重新操作');
   if(body.playerId!==undefined)check(typeof body.playerId==='string'&&room.game.players.some(p=>p.id===body.playerId&&p.ai),400,'无效的电脑玩家');
   await runAITick(store,code,body.playerId,{maxMs:180});
   return json(roomView(await store.read(code),seat.id));
  }
  check(request.method==='POST',405,'不支持的方法');
  check(typeof body.requestId==='string'&&/^[\w-]{8,80}$/.test(body.requestId),400,'缺少请求编号');
  if(room.receipts[seat.id]?.includes(body.requestId))return json(roomView(room,seat.id));
  check(Number.isSafeInteger(body.version)&&body.version===room.version,409,'房间状态已更新，请刷新后重新操作');
  room.replayOperation={actor:seat.id,type:operation};
  if(operation==='close'){
   check(room.host===seat.id,403,'只有创建房间的房主可以解散');room.closed=Date.now();
  }else if(operation==='configure'){
   check(room.host===seat.id,403,'只有房主可以调整房间');check(!room.game,409,'对局已经开始');
   if(body.addAI){check(room.seats.length<5,409,'房间已满');const trial=body.addAI===FCM12_TRIAL_CHOICE.id,choice=trial?FCM12_TRIAL_CHOICE:LEVELS[body.addAI];check(choice?.available,400,'该 AI 难度尚未实现');check(!trial||room.fcmAITrial===12,409,'第12代试玩仅限新建房间，请保留原房间并另外开桌');room.seats.push({id:random(),name:`${choice.name}电脑 ${nextComputerNumber(room.seats)}`,ai:trial?'professional':body.addAI,...(trial?{aiVersion:'fcm-neural12-trial'}:{})});}
   else if(body.removeAI){const s=room.seats.find(s=>s.id===body.removeAI);check(s?.ai,400,'只能移除电脑席位');room.seats=room.seats.filter(s=>s.id!==body.removeAI);}else throw new HttpError(400,'无效房间配置');
  }else if(operation==='start'){
   check(room.host===seat.id,403,'只有房主可以开始');check(!room.game,409,'对局已经开始');check(room.seats.length>=2,400,'至少需要两位玩家，可添加电脑');
   room.game=createGame(room.seats,{seed:crypto.getRandomValues(new Uint32Array(1))[0],mode:'fixture'});
  }else if(operation==='action'){
   check(room.game,409,'对局尚未开始');applyRoomAction(room,seat.id,body.action);
  }else if(operation==='undo'){
   check(room.game,409,'对局尚未开始');undoRoomAction(room,seat.id);
  }else if(operation==='tick'){check(room.game,409,'对局尚未开始');}
  else throw new HttpError(404,'未知房间操作');
  if(room.game){room.aiPending=actorIds(room.game).some(id=>room.game.players.find(p=>p.id===id)?.ai);}
  room.receipts[seat.id]=[...(room.receipts[seat.id]??[]).slice(-49),body.requestId];const old=room.version;room.version++;check(await store.save(room,old),409,'其他玩家已更新房间；你的操作未提交，请重试');return json(room.closed?{closed:true,code:room.code}:roomView(await store.read(code),seat.id));
 }catch(error){if(error instanceof RuleError||error instanceof HttpError)return json({error:error.message,code:error.code??'REQUEST_ERROR'},error.status??400);console.error('Room request failed',error);return json({error:'房间服务暂时不可用，请稍后重试'},503);}
}
