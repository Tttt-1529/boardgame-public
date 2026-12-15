import {nextComputerNumber} from './computer-numbers.mjs';
import {HoldemError,createHoldem,startHand,applyHoldem,holdemView,rebuyHoldem,advanceHoldemTime} from '../engine/holdem/game.mjs';
import {tableOptions,buyInAmount} from '../engine/holdem/table-options.mjs';
import {chooseHoldemAction} from '../engine/holdem/ai.mjs';
import {replayRetention,captureReplayAction} from './replay.mjs';
class RequestError extends Error{constructor(status,message){super(message);this.status=status;}}
const check=(ok,status,message)=>{if(!ok)throw new RequestError(status,message);};
const random=()=>crypto.randomUUID().replaceAll('-','');
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const options=input=>{try{return tableOptions({cinematic:true,...input});}catch(e){throw new RequestError(400,e.message);}};
const buyIn=input=>{try{return buyInAmount(input??1000);}catch(e){throw new RequestError(400,e.message);}};
const view=(room,id)=>({code:room.code,version:room.version,host:room.host,myId:id,serverNow:Date.now(),settings:room.settings??tableOptions(),seats:room.seats.map(({id,name,ai,buyIn})=>({id,name,ai:ai??null,buyIn:buyIn??1000})),game:room.game?holdemView(room.game,id):null,replay:replayRetention(room)});
export async function advanceHoldemClock(store,code,now=Date.now()){
 const room=await store.read(code);if(room?.kind!=='holdem'||room.closed||!room.game)return room;
 const result=advanceHoldemTime(room.game,now);if(!result.changed)return room;
 const before=room.version++;room.replayOperation={actor:null,type:'clock'};room.game=result.game;
 if(await store.save(room,before))return room;return await store.read(code);
}
export async function handleHoldemRequest(request,store,now=Date.now()){try{
 const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),code=parts[2],op=parts[3];let body={};check(['GET','POST'].includes(request.method),405,'不支持的方法');
 if(request.method==='POST'){check(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'不接受跨站写入');check((request.headers.get('content-type')??'').startsWith('application/json'),415,'需要 JSON 请求');const raw=await request.text();check(raw.length<=12000,413,'请求过大');try{body=JSON.parse(raw);}catch{throw new RequestError(400,'请求格式错误');}check(body&&typeof body==='object'&&!Array.isArray(body),400,'请求格式错误');}
 if(!code&&request.method==='POST'){check(typeof body.name==='string'&&body.name.trim().length>=1&&body.name.trim().length<=24,400,'昵称需为 1–24 字');const id=random(),token=random()+random(),room={kind:'holdem',settings:options(body.settings),code:'TH'+random().slice(0,6).toUpperCase(),host:id,seats:[{id,name:body.name.trim(),buyIn:buyIn(body.buyIn),tokenHash:await digest(token)}],version:0,receipts:{},game:null,created:now};check(await store.create(room),409,'房间码冲突，请重试');return json({...view(room,id),token},201);}
 check(code&&/^TH[A-F0-9]{6}$/.test(code),400,'德州扑克房间码为 TH 开头的 8 位字符');let room=await store.read(code);check(room?.kind==='holdem'&&!room.closed,404,'房间不存在或已解散');
 if(op==='join'&&request.method==='POST'){check(!room.game,409,'对局已经开始，请恢复原席位');check(room.seats.length<8,409,'房间已满');check(typeof body.name==='string'&&body.name.trim().length>=1&&body.name.trim().length<=24,400,'昵称需为 1–24 字');const id=random(),token=random()+random();room.seats.push({id,name:body.name.trim(),buyIn:buyIn(body.buyIn),tokenHash:await digest(token)});const before=room.version++;check(await store.save(room,before),409,'房间已更新，请重试');return json({...view(room,id),token});}
 const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');check(token.length>=32&&token.length<200,401,'请先加入房间');const hash=await digest(token),seat=room.seats.find(s=>s.tokenHash===hash);check(seat,403,'没有此房间的玩家权限');
 room=await advanceHoldemClock(store,code,now);check(room&&!room.closed,404,'房间不存在或已解散');
 if(request.method==='GET')return json(view(room,seat.id));room.replayOperation={actor:seat.id,type:op};check(typeof body.requestId==='string'&&/^[\w-]{8,80}$/.test(body.requestId),400,'缺少请求编号');if(room.receipts[seat.id]?.includes(body.requestId))return json(view(room,seat.id));check(Number.isSafeInteger(body.version)&&body.version===room.version,409,'房间状态已更新，请重试');
 if(op==='close'){check(seat.id===room.host,403,'只有创建房间的房主可以解散');room.closed=Date.now();}
 else if(op==='configure'){check(seat.id===room.host,403,'只有房主可以配置');check(!room.game,409,'对局已开始');if(body.settings)room.settings=options(body.settings);else if(body.addAI){check(body.addAI==='professional',400,'目前只支持职业实验电脑');check(room.seats.length<8,409,'房间已满');room.seats.push({id:random(),name:`职业电脑 ${nextComputerNumber(room.seats)}`,ai:'professional',buyIn:1000});}else if(body.removeAI){check(room.seats.some(s=>s.id===body.removeAI&&s.ai),400,'只能移除电脑');room.seats=room.seats.filter(s=>s.id!==body.removeAI);}else throw new RequestError(400,'无效配置');}
 else if(op==='buy-in'){check(!room.game,409,'开局后请使用补码');room.seats.find(p=>p.id===seat.id).buyIn=buyIn(body.amount);}
 else if(op==='rebuy'){check(room.game,409,'对局未开始');room.game=rebuyHoldem(room.game,seat.id,buyIn(body.amount));if(['between','finished'].includes(room.game.phase))room.game=advanceHoldemTime(room.game,now).game;}
 else if(op==='start'){check(seat.id===room.host,403,'只有房主可以开始');check(!room.game,409,'对局已开始');if(body.settings)room.settings=options(body.settings);room.game=createHoldem(room.seats,room.settings??{},now);}
 else if(op==='next'){check(now>=(room.game?.motionUntil??0),409,'请等待动画结束');check(['between','finished'].includes(room.game?.phase),409,'本手尚未结束');room.game=startHand(room.game,now);}
 else if(op==='action'){check(room.game,409,'对局未开始');check(!room.game.tableOptions?.cinematic||now>=(room.game.motionUntil??0),409,'请等待上一段动画结束');const before=room.game;room.game=applyHoldem(room.game,seat.id,body.action,now);captureReplayAction(room,before,seat.id,body.action);}
 else if(op==='tick'){check(room.game,409,'对局未开始');if(now<(room.game.motionUntil??0))return json(view(room,seat.id));const active=room.game.players[room.game.turn];if(!active?.ai)return json(view(room,seat.id));const action=chooseHoldemAction(holdemView(room.game,active.id),active.id),before=room.game;room.game=applyHoldem(room.game,active.id,action,now);captureReplayAction(room,before,active.id,action);}
 else throw new RequestError(404,'未知操作');
 room.receipts[seat.id]=[...(room.receipts[seat.id]??[]).slice(-49),body.requestId];const before=room.version++;check(await store.save(room,before),409,'其他玩家刚刚操作，请刷新后重试');return json(room.closed?{closed:true,code:room.code}:view(room,seat.id));
 }catch(error){if(error instanceof RequestError||error instanceof HoldemError)return json({error:error.message},error.status??400);console.error('Holdem service',error);return json({error:'房间服务暂时不可用，请稍后重试'},503);}}
