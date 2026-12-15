import {nextComputerNumber} from './computer-numbers.mjs';
import {randomizeNewGame} from '../public/splendor/seat-order.mjs';
import {BLIND_RESERVE_SYNC_MS,createMotion as createSplendorMotion} from '../public/splendor/motion-contract.mjs';
import {professionalSplendorAction} from '../public/splendor/professional3.mjs';
import * as Splendor from '../public/splendor/engine.mjs';
import * as Kittens from '../public/exploding-kittens/engine.mjs';
const CONFIG={splendor:{engine:Splendor,prefix:'SP',max:4,name:'璀璨宝石'},'exploding-kittens':{engine:Kittens,prefix:'EK',max:5,name:'炸弹猫'}};
const DAY=86400000,REACTION_MS=Kittens.REACTION_MS;
class RequestError extends Error{constructor(status,message){super(message);this.status=status;}}
const check=(v,status,message)=>{if(!v)throw new RequestError(status,message);};
const random=()=>crypto.randomUUID().replaceAll('-','');
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const entropy=n=>[...crypto.getRandomValues(new Uint32Array(n))];
function secureShuffle(values){const a=[...values];for(let i=a.length-1;i>0;i--){const bound=Math.floor(4294967296/(i+1))*(i+1);let n;do{n=seed();}while(n>=bound);const j=n%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const digest=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const motionUntil=room=>room.kind==='splendor'?(room.presentation?.endsAt??0):(room.game?.motionUntil??0);
function view(room,id){return{code:room.code,kind:room.kind,version:room.version,host:room.host,myId:id,...(room.kind==='splendor'?{presentation:room.presentation??null}:{}),...(room.kind==='exploding-kittens'?{rules:{swap:!!room.rules?.swap,seer:!!room.rules?.seer,reverse:!!room.rules?.reverse,deckProfile:room.game?.rules?.deckProfile??room.rules?.deckProfile??Kittens.LEGACY_DECK_PROFILE}}:{}),seats:room.seats.map(({id,name,ai})=>({id,name,ai:!!ai})),game:room.game?CONFIG[room.kind].engine.viewFor(room.game,id):null,serverNow:Date.now(),reactionDeadline:room.reactionDeadline??null,expiresAt:room.expiresAt};}
function deadline(room,before,now){const q=room.game?.pending;if(q?.kind!=='reaction')room.reactionDeadline=null;else if(before?.kind!=='reaction'||before.serial!==q.serial)room.reactionDeadline=Math.max(now,room.game.motionUntil??0)+REACTION_MS;}
function apply(room,id,action,now){const oldGame=room.game,old=room.game.pending;if(room.kind==='exploding-kittens')room.game.entropy=entropy(64);try{room.game=CONFIG[room.kind].engine.act(room.game,id,action,now);}catch(e){throw new RequestError(400,e.message);}if(room.kind==='splendor'){const start=now+(action.type==='reserveBlind'?BLIND_RESERVE_SYNC_MS:0);room.presentation=createSplendorMotion(oldGame,room.game,id,action,start,room.code+':'+(room.version+1));}deadline(room,old,now);room.nextAIAt=Math.max(now,motionUntil(room))+700;}
function makeGame(room,now=Date.now()){const C=CONFIG[room.kind],game=C.engine.createGame({players:room.seats.length,seats:room.seats,name:room.seats[0].name,seed:seed(),first:0,now,entropy:entropy(128),swap:!!room.rules?.swap,seer:!!room.rules?.seer,reverse:!!room.rules?.reverse,deckProfile:room.rules?.deckProfile,cinematic:room.kind==='exploding-kittens'&&room.rules?.cinematic!==false});if(room.kind==='splendor'){for(let i=0;i<room.seats.length;i++){game.players[i].name=room.seats[i].name;game.players[i].ai=!!room.seats[i].ai;}for(const t of[1,2,3])game.decks[t]=secureShuffle(game.decks[t]);}const ordered=room.kind==='splendor'?randomizeNewGame(game):game;C.engine.assertState(ordered);return ordered;}
// Only new SP/EK rows use this adapter; old rooms/replays and their schema are untouched.
export class D1TableRoomStore{
 constructor(db){this.db=db;}
 async read(code){const row=await this.db.prepare('SELECT payload FROM rooms WHERE code=?').bind(code).first();if(!row)return null;const r=JSON.parse(row.payload);return r.expiresAt<Date.now()?null:r;}
 async create(r){return (await this.db.prepare('INSERT OR IGNORE INTO rooms(code,version,payload,updated_at) VALUES(?,?,?,?)').bind(r.code,r.version,JSON.stringify(r),Date.now()).run()).meta.changes===1;}
 async save(r,expected){return (await this.db.prepare('UPDATE rooms SET version=?,payload=?,updated_at=? WHERE code=? AND version=?').bind(r.version,JSON.stringify(r),Date.now(),r.code,expected).run()).meta.changes===1;}
}
export class MemoryTableRoomStore{
 constructor(){this.rooms=new Map();}
 async read(code){const r=this.rooms.get(code);return r&&r.expiresAt>=Date.now()?structuredClone(r):null;}
 async create(r){if(this.rooms.has(r.code))return false;this.rooms.set(r.code,structuredClone(r));return true;}
 async save(r,expected){if(this.rooms.get(r.code)?.version!==expected)return false;this.rooms.set(r.code,structuredClone(r));return true;}
}
async function advance(room,store,now,onlyClock=false){
 if(!room.game||room.game.phase!=='playing')return room;const G=CONFIG[room.kind].engine;let changed=false;if(room.kind==='exploding-kittens'){if(room.game.rules?.cinematic===undefined){room.game=Kittens.enableTimedGame(room.game,now);changed=true;}const timed=Kittens.advanceTimedGame(room.game,now);room.game=timed.game;changed=changed||timed.changed;if(timed.changed)room.nextAIAt=Math.max(now,room.game.motionUntil??0)+700;}const q=room.game.pending;
 if(now<motionUntil(room)){}else if(q?.kind==='reaction'&&room.reactionDeadline&&now>=room.reactionDeadline){
  for(let i=0;i<10&&room.game.pending?.kind==='reaction';i++){const id=G.actorId(room.game);if(!G.legalActions(room.game,id).some(a=>a.type==='pass'))break;apply(room,id,{type:'pass'},now);changed=true;}
 }else if(!onlyClock&&now>=(room.nextAIAt??0)){
  const bots=room.seats.filter(p=>p.ai&&G.legalActions(room.game,p.id).length),bot=bots[0];
  if(bot){apply(room,bot.id,room.kind==='splendor'&&(room.aiPolicy==='splendor3'||bot.takeoverAI)?professionalSplendorAction(G.viewFor(room.game,bot.id),bot.id):G.botAction(G.viewFor(room.game,bot.id),bot.id),now);changed=true;}
 }
 if(!changed)return room;const before=room.version++;room.expiresAt=now+7*DAY;if(await store.save(room,before))return room;return await store.read(room.code);
}
export async function advanceTableClock(store,code,now=Date.now()){
 const room=await store.read(code);if(room?.kind!=='exploding-kittens'||room.closed)return room;return advance(room,store,now,true);
}
export async function handleTableRequest(request,store,now=Date.now()){
 try{
  const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),kind=parts[2],code=parts[3],op=parts[4],C=CONFIG[kind];check(C,404,'未知游戏');check(parts.length<=5,404,'未知操作');check(['GET','POST'].includes(request.method),405,'只支持读取和操作请求');
  let body={};if(request.method==='POST'){check(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'不接受跨站写入');check((request.headers.get('content-type')??'').startsWith('application/json'),415,'需要JSON请求');const raw=await request.text();check(raw.length<=12000,413,'请求过大');try{body=JSON.parse(raw);}catch{throw new RequestError(400,'请求格式错误');}check(body&&typeof body==='object'&&!Array.isArray(body),400,'请求格式错误');}
  const name=()=>{check(typeof body.name==='string'&&body.name.trim().length>=1&&body.name.trim().length<=24,400,'昵称需为1–24字');return body.name.trim();};
  if(!code&&request.method==='POST'){
   const token=random()+random(),room={kind,aiPolicy:kind==='splendor'?'splendor3':null,code:C.prefix+random().slice(0,6).toUpperCase(),version:0,host:'p0',seats:[{id:'p0',name:name(),ai:false,tokenHash:await digest(token)}],game:null,...(kind==='exploding-kittens'?{rules:{deckProfile:Kittens.DECK_PROFILE,swap:body.rules?.swap!==false,seer:body.rules?.seer!==false,reverse:body.rules?.reverse!==false,cinematic:body.rules?.cinematic!==false}}:{}),receipts:{},created:now,expiresAt:now+7*DAY,reactionDeadline:null};
   check(await store.create(room),409,'房间码冲突，请重新创建');return json({...view(room,'p0'),token},201);
  }
  check(typeof code==='string'&&new RegExp('^'+C.prefix+'[A-F0-9]{6}$').test(code),400,'请使用'+C.prefix+'开头的8位房间码');let room=await store.read(code);check(room?.kind===kind&&!room.closed,404,'房间不存在、已解散或7天未活动');
  if(op==='join'&&request.method==='POST'){
   check(!room.game,409,'对局已经开始，请使用原浏览器恢复席位');check(room.seats.length<C.max,409,'房间已满');const token=random()+random(),id='p'+room.seats.length;room.seats.push({id,name:name(),ai:false,tokenHash:await digest(token)});const before=room.version++;room.expiresAt=now+7*DAY;check(await store.save(room,before),409,'刚有玩家加入，请重试');return json({...view(room,id),token});
  }
  const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');check(token.length>=32&&token.length<=199,401,'请先加入房间或恢复原席位');const hash=await digest(token),seat=room.seats.find(p=>!p.ai&&p.tokenHash===hash);check(seat,403,'没有本房间的玩家权限');
  if(request.method==='GET'){check(!op,404,'未知操作');room=await advance(room,store,now);check(room&&!room.closed,404,'房间已解散');return json(view(room,seat.id));}
  check(typeof body.requestId==='string'&&/^[\w-]{8,80}$/.test(body.requestId),400,'缺少有效请求编号');if(room.receipts[seat.id]?.includes(body.requestId))return json(view(room,seat.id));if(op==='action'&&room.game)room=await advance(room,store,now,true);check(room,404,'房间已不可用');check(Number.isSafeInteger(body.version)&&body.version===room.version,409,'其他玩家刚刚操作，已同步后请重新选择');
  if(op==='start'||op==='rematch'){check(seat.id===room.host,403,'只有房主可以开始');check(op==='start'?!room.game:room.game?.phase==='finished',409,'当前不能开始新局');check(room.seats.length>=2,400,'至少需要2个席位');if(kind==='exploding-kittens')room.rules={...room.rules,deckProfile:Kittens.DECK_PROFILE};room.game=makeGame(room,now);room.reactionDeadline=null;if(kind==='splendor')room.presentation=null;room.nextAIAt=now+700;}
  else if(op==='configure'){check(seat.id===room.host&&!room.game,403,'只有房主可在开局前配置');if(kind==='exploding-kittens'&&body.rules){check(typeof body.rules==='object'&&!Array.isArray(body.rules)&&typeof body.rules.swap==='boolean',400,'交换玩法设置无效');room.rules={...room.rules,swap:body.rules.swap,...(typeof body.rules.seer==='boolean'?{seer:body.rules.seer}:{}),...(typeof body.rules.reverse==='boolean'?{reverse:body.rules.reverse}:{})};}else if(body.addAI){check(room.seats.length<C.max,409,'房间已满');room.seats.push({id:'p'+room.seats.length,name:(kind==='splendor'?'宝石商电脑':'猫友电脑')+nextComputerNumber(room.seats),ai:true});}else if(body.removeAI){const p=room.seats.at(-1);check(p?.ai,400,'只能移除最后一个电脑席位');room.seats.pop();}else throw new RequestError(400,'无效配置');}
  else if(op==='close'){check(seat.id===room.host,403,'只有房主可解散房间');room.closed=now;}
  else if(op==='action'){check(now>=motionUntil(room),409,'请等待牌桌动画结束');check(room.game?.phase==='playing',409,'对局尚未开始或已经结束');apply(room,seat.id,body.action,now);}
  else throw new RequestError(404,'未知操作');
  room.receipts[seat.id]=[...(room.receipts[seat.id]??[]).slice(-49),body.requestId];const before=room.version++;room.expiresAt=now+7*DAY;check(await store.save(room,before),409,'操作发生冲突，已同步后请重新选择');return json(room.closed?{closed:true,code:room.code}:view(room,seat.id));
 }catch(e){if(e instanceof RequestError)return json({error:e.message},e.status);console.error('Table room service unavailable');return json({error:'好友房服务暂时不可用，请稍后重连'},503);}
}
