import {viewFor} from '../engine/game.mjs';
import {gridView} from '../engine/power-grid/game.mjs';
import {holdemView} from '../engine/holdem/game.mjs';
import {islandView} from '../engine/island/game.mjs';
import {WORK_STEPS,STEP_NAMES} from '../engine/catalog.mjs';
import {replayChanges,applyReplayChanges} from '../shared/replay-data.mjs';
export const REPLAY_DAY=24*60*60*1000;
export const roomKind=room=>room.kind??'food-chain';
const scrub=value=>Array.isArray(value)?value.map(scrub):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>!['deck','rng','token','tokenHash','receipts','aiJobs','submissions','options'].includes(key)).map(([key,v])=>[key,scrub(v)])):value;
export function publicReplayGame(room){
 if(!room.game)return null;const kind=roomKind(room),game=kind==='power-grid'?gridView(room.game):kind==='holdem'?holdemView(room.game,''):kind==='island-trade'?islandView(room.game,''):viewFor(room.game,'');
 delete game.log;return scrub(game);
}
export function replayRetention(room,now=Date.now()){
 const finishedAt=room.replay?.finishedAt??room.finishedAt??null,savedAt=room.replay?.savedAt??null;
 return {saved:savedAt!==null,savedAt,finishedAt,expiresAt:finishedAt!==null&&savedAt===null?finishedAt+REPLAY_DAY:null,expired:finishedAt!==null&&savedAt===null&&now>=finishedAt+REPLAY_DAY,recordedActions:room.replay?.seq??0,partial:room.replay?.partial??!!room.game};
}
export const roomExpired=(room,now=Date.now())=>!!room&&replayRetention(room,now).expired;
const labels={start:'对局开始',next:'完成子阶段',reserve:'提交储备（公开前隐藏数额）',restructure:'提交公司结构（全部提交后公开）',order:'选择行动顺位',recruit:'招聘员工',train:'培训员工',campaign:'发起营销',produce:'生产或采购',develop:'建设住宅或花园',expand:'扩张餐厅',resolve:'阶段结算',pay:'发放工资',cleanup:'清理库存',auction:'发起竞拍',bid:'加价',pass:'结束行动或退出竞拍',buy:'采购资源',build:'建设城市',power:'发电结算',discard:'淘汰电厂',undo:'撤回上一步',fold:'弃牌',check:'过牌',call:'跟注',raise:'加注',end:'结束回合',sail:'航行',gather:'采集资源',sell:'卖出资源',post:'建立商站',beacon:'点亮灯塔',deliver:'履行订单',close:'房主结束房间',update:'局面更新'};
function publicAction(kind,action){
 if(kind==='food-chain'&&['reserve','restructure'].includes(action?.type))return {type:action.type};
 const allowed=['type','plant','amount','resource','quantity','city','kind','employee','path','trainers','product','duration','tileId','x','y','door','units','fire','keep','restaurant','route','houseId','side','id','rotate','position','to'];
 return Object.fromEntries(Object.entries(action??{type:'update'}).filter(([key])=>allowed.includes(key)));
}
export function replayFrame(room,before,after,id,action){
 const a=publicAction(roomKind(room),action),oldLog=before?.log??[],newLog=after?.log??[];let common=0;
 while(common<Math.min(oldLog.length,newLog.length)&&JSON.stringify(oldLog[common])===JSON.stringify(newLog[common]))common++;
 if(common<Math.min(oldLog.length,newLog.length))for(let offset=0;offset<oldLog.length;offset++){const overlap=oldLog.length-offset;if(overlap<=newLog.length&&JSON.stringify(oldLog.slice(offset))===JSON.stringify(newLog.slice(0,overlap))){common=overlap;break;}}
 const logs=newLog.slice(common).map(row=>row.text).filter(Boolean),summary=['reserve','restructure','undo'].includes(a.type)?labels[a.type]:logs.join(' ')||(a.type==='next'&&before?.phase==='work'?`完成${STEP_NAMES[WORK_STEPS[before.workStep]]}`:labels[a.type]||a.type);
 return {at:Date.now(),actor:id??null,actorName:room.seats?.find(p=>p.id===id)?.name??'系统',round:before?.round??after?.round??null,hand:before?.hand??after?.hand??null,phase:before?.phase??after?.phase??'lobby',action:a,summary,changes:replayChanges(publicReplayGame({...room,game:before}),publicReplayGame({...room,game:after}))};
}
export function captureReplayAction(room,before,id,action){(room.replayPending??=[]).push(replayFrame(room,before,room.game,id,action));}
export function prepareRoomReplay(previous,next,now=Date.now()){
 const room={...next},events=[],pending=room.replayPending??[];delete room.replayPending;
 if(!room.game)return {room,events};
 const prior=previous?.replay;room.replay={schema:1,seq:prior?.seq??0,partial:prior?.partial??!!previous?.game,startedAt:prior?.startedAt??now,savedAt:room.replay?.savedAt??prior?.savedAt??null,finishedAt:room.game.phase==='finished'?(prior?.finishedAt??previous?.finishedAt??now):null,writeId:crypto.randomUUID()};delete room.finishedAt;
 let state=previous?.game?publicReplayGame(previous):null;
 const add=frame=>{room.replay.seq++;state=applyReplayChanges(state,frame.changes);const event={...frame,seq:room.replay.seq};if(room.replay.seq===1||room.replay.seq%25===0)event.checkpoint=structuredClone(state);events.push(event);};
 if(!prior&&previous?.game)add({at:now,actor:null,actorName:'系统',round:previous.game.round??null,hand:previous.game.hand??null,phase:previous.game.phase,action:{type:'legacy'},summary:'从现有局面开始记录；更新前仅保留原有日志，不是完整逐步复盘',changes:replayChanges(null,state)});
 if(pending.length)for(const frame of pending)add(frame);
 else if(JSON.stringify(previous?.game)!==JSON.stringify(room.game)||room.replayOperation?.type==='close')add(replayFrame(room,previous?.game??null,room.game,room.replayOperation?.actor??null,{type:room.replayOperation?.type??(!previous?.game?'start':'update')}));
 delete room.replayOperation;next.replay=structuredClone(room.replay);delete next.replayPending;delete next.replayOperation;
 return {room,events};
}
export function replayPublicView(room){return {code:room.code,kind:roomKind(room),version:room.version,seats:room.seats.map(({id,name,ai})=>({id,name,ai:ai??null})),game:publicReplayGame(room),retention:replayRetention(room),closed:!!room.closed};}
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handleReplayRequest(request,store){try{
 const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),code=parts[2],op=parts[3];
 if(!code||! /^(?:[A-F0-9]{8}|PG[A-F0-9]{6}|TH[A-F0-9]{6}|IS[A-F0-9]{6})$/.test(code))return json({error:'请输入有效的 8 位房间码'},400);
 const room=await store.read(code);if(!room||roomExpired(room)||room.closed&&!replayRetention(room).saved)return json({error:'房间不存在、已解散，或未保存的复盘已超过一天'},404);
 if(request.method==='GET'&&!op){
  const after=Number(url.searchParams.get('after')??0),limit=Number(url.searchParams.get('limit')??60);
  if(!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>100)return json({error:'复盘分页无效'},400);
  const events=await store.readReplayEvents(code,after,limit,room.replay?.seq??0);
  return json({...replayPublicView(room),events,hasMore:events.length>0&&events.at(-1).seq<(room.replay?.seq??0),legacyLogs:room.replay?.partial!==false?(room.game?.log??[]).map(({round,hand,text})=>({round,hand,text})):[]});
 }
 if(request.method!=='POST'||op!=='save')return json({error:'观战只能读取；保存须原玩家权限'},405);
 if(request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return json({error:'不接受跨站写入'},403);
 if(!(request.headers.get('content-type')??'').startsWith('application/json'))return json({error:'需要 JSON 请求'},415);
 const raw=await request.text();if(raw.length>1000)return json({error:'请求过大'},413);
 let body;try{body=JSON.parse(raw);}catch{return json({error:'请求格式错误'},400);}
 const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');if(token.length<32||token.length>199)return json({error:'只有持有本局玩家凭据的人可以保存'},401);
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const seat=room.seats.find(p=>p.tokenHash===hash);if(!seat)return json({error:'没有本局玩家权限'},403);
 if(replayRetention(room).saved)return json(replayPublicView(room));
 if(!body||body.version!==room.version)return json({error:'局面已更新，请刷新后保存'},409);
 room.replay={...room.replay,savedAt:Date.now()};room.replayOperation={actor:seat.id,type:'save'};const old=room.version++;
 if(!await store.save(room,old))return json({error:'其他玩家刚刚操作，请刷新后保存'},409);
 return json(replayPublicView(await store.read(code)));
 }catch(error){console.error('Public replay service',error);return json({error:'复盘服务暂时不可用，请重试'},503);}}
