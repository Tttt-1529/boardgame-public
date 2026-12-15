import {nextComputerNumber} from './computer-numbers.mjs';
import {IslandError,createIsland,applyIsland,islandActor,islandOptions,islandView} from '../engine/island/game.mjs';
import {replayRetention,captureReplayAction} from './replay.mjs';
class RequestError extends Error{constructor(status,message){super(message);this.status=status;}}
const check=(ok,status,message)=>{if(!ok)throw new RequestError(status,message);};
const random=()=>crypto.randomUUID().replaceAll('-','');
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const view=(room,id)=>({code:room.code,version:room.version,host:room.host,myId:id,seats:room.seats.map(({id,name,ai})=>({id,name,ai})),game:room.game?islandView(room.game,id):null,replay:replayRetention(room)});
function computerAction(game,id){
 const options=islandOptions(game,id),player=game.players.find(p=>p.id===id);
 for(const type of ['deliver','beacon','post']){
  const action=options.find(x=>x.type===type);if(action)return action;
 }
 if(player.coins<4){
  const action=options.filter(x=>x.type==='sell').sort((a,b)=>player.goods[b.resource]-player.goods[a.resource])[0];
  if(action)return action;
 }
 const sailing=options.filter(x=>x.type==='sail');
 for(const action of sailing){
  const position={...game,players:game.players.map(p=>p.id===id?{...p,ship:action.to}:p)};
  if(islandOptions(position,id).some(x=>['deliver','beacon','post'].includes(x.type)))return action;
 }
 if(sailing.length&&game.actions===2)return sailing[(game.round+game.turn)%sailing.length];
 return options.find(x=>x.type==='gather')??options[0];
}
async function advanceComputer(room,store){
 const id=room.game&&islandActor(room.game);
 const seat=room.seats.find(p=>p.id===id),now=Date.now();
 if(!seat||seat.tokenHash&&!seat.away&&!seat.offline||now<(room.nextBotAt??0))return;
 const before=room.game,action=computerAction(before,id);
 room.game=applyIsland(before,id,action);captureReplayAction(room,before,id,action);
 room.nextBotAt=now+700;
 const old=room.version++;
 check(await store.save(room,old),409,'房间状态已更新，请重试');
}
export async function handleIslandRequest(request,store){try{
 const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),code=parts[2],op=parts[3];let body={};check(['GET','POST'].includes(request.method),405,'不支持的方法');
 if(request.method==='POST'){check(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'不接受跨站写入');check((request.headers.get('content-type')??'').startsWith('application/json'),415,'需要 JSON 请求');const raw=await request.text();check(raw.length<=12000,413,'请求过大');try{body=JSON.parse(raw);}catch{throw new RequestError(400,'请求格式错误');}check(body&&typeof body==='object'&&!Array.isArray(body),400,'请求格式错误');}
 if(!code&&request.method==='POST'){check(typeof body.name==='string'&&body.name.trim().length>=1&&body.name.trim().length<=24,400,'昵称需为 1–24 字');const id=random(),token=random()+random(),room={kind:'island-trade',code:'IS'+random().slice(0,6).toUpperCase(),host:id,seats:[{id,name:body.name.trim(),tokenHash:await digest(token)}],version:0,receipts:{},game:null,created:Date.now()};check(await store.create(room),409,'房间码冲突，请重试');return json({...view(room,id),token},201);}
 check(code&&/^IS[A-F0-9]{6}$/.test(code),400,'群岛商路房间码为 IS 开头的 8 位字符');const room=await store.read(code);check(room?.kind==='island-trade'&&!room.closed,404,'房间不存在或已解散');
 if(op==='join'&&request.method==='POST'){check(!room.game,409,'对局已经开始，请恢复原席位');check(room.seats.length<4,409,'房间已满');check(typeof body.name==='string'&&body.name.trim().length>=1&&body.name.trim().length<=24,400,'昵称需为 1–24 字');const id=random(),token=random()+random();room.seats.push({id,name:body.name.trim(),tokenHash:await digest(token)});const before=room.version++;check(await store.save(room,before),409,'房间已更新，请重试');return json({...view(room,id),token});}
 const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');check(token.length>=32&&token.length<200,401,'请先加入房间');const hash=await digest(token),seat=room.seats.find(s=>s.tokenHash===hash);check(seat,403,'没有此房间的玩家权限');
 if(request.method==='GET'){await advanceComputer(room,store);return json(view(room,seat.id));}room.replayOperation={actor:seat.id,type:op};check(typeof body.requestId==='string'&&/^[\w-]{8,80}$/.test(body.requestId),400,'缺少请求编号');if(room.receipts[seat.id]?.includes(body.requestId))return json(view(room,seat.id));check(Number.isSafeInteger(body.version)&&body.version===room.version,409,'房间状态已更新，请重试');
 if(op==='close'){check(seat.id===room.host,403,'只有创建房间的房主可以解散');room.closed=Date.now();}
 else if(op==='start'){check(seat.id===room.host,403,'只有房主可以开始');check(!room.game,409,'对局已开始');room.game=createIsland(room.seats);}
 else if(op==='configure'){check(seat.id===room.host,403,'只有房主可以添加电脑');check(!room.game&&room.seats.length<4&&body.addAI===true,409,'没有可添加电脑的席位');room.seats.push({id:random(),name:'电脑 '+nextComputerNumber(room.seats),ai:true,ready:true});}
 else if(op==='action'){check(room.game,409,'对局未开始');const before=room.game;room.game=applyIsland(room.game,seat.id,body.action);captureReplayAction(room,before,seat.id,body.action);}
 else throw new RequestError(404,'未知操作');
 if(room.game)room.nextBotAt=Date.now()+700;
 room.receipts[seat.id]=[...(room.receipts[seat.id]??[]).slice(-49),body.requestId];const before=room.version++;check(await store.save(room,before),409,'其他玩家刚刚操作，请刷新后重试');return json(room.closed?{closed:true,code:room.code}:view(room,seat.id));
 }catch(error){if(error instanceof RequestError||error instanceof IslandError)return json({error:error.message},error.status??400);console.error('Island service',error);return json({error:'房间服务暂时不可用，请稍后重试'},503);}}
