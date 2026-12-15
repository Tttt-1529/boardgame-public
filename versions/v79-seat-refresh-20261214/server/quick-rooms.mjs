import {nextComputerNumber} from './computer-numbers.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {applyEuro,createEuro,euroActor,euroBotAction} from '../engine/euro/game.mjs';
import {botMahjongAction,createSichuan,mahjongActor,mahjongOptions} from '../engine/mahjong/sichuan.mjs';
import {mahjongTimeoutAction,presentMahjong,timedMahjongStep} from '../engine/mahjong/table-presentation.mjs';
import '../public/card-chaos/engine.js';

const CardChaos=globalThis.CardChaos;

const euro=kind=>({
  create:seats=>createEuro(kind,seats),actor:euroActor,apply:applyEuro,bot:euroBotAction,
  view:game=>game,
});
const mahjong={
  create:(seats,now)=>presentMahjong(null,createSichuan(seats),null,{type:'deal'},now),
  actor:mahjongActor,apply:timedMahjongStep,bot:botMahjongAction,
  next:(game,now)=>Math.max(now,game.presentation.until)+650,
  timeout:game=>game.presentation.clock?.deadline,
  fallback:mahjongTimeoutAction,
  view(game,id){
    const hide=state=>{
      const {wall,exchange,offers,lastDraw,presentation,...publicState}=state;
      const players=state.players.map(p=>p.id===id||p.won?p:{...p,hand:Array(p.hand.length).fill('?')});
      return {...publicState,players,wall:Array(wall.length).fill('?'),
        exchange:Object.fromEntries(Object.entries(exchange).map(([seat,tiles])=>[seat,seat===id?tiles:Array(tiles.length).fill('?')])),
        lastDraw:state.players[state.turn]?.id===id?lastDraw:lastDraw&&'?'};
    };
    const {before,action,...visible}=game.presentation;
    const actor=game.presentation.events[0]?.actor;
    const actionView=action?.type==='exchange'&&actor!==id?{type:'exchange',tiles:Array(3).fill('?')}:action;
    return {...hide(game),options:mahjongOptions(game,id),actor:mahjongActor(game),
      presentation:{...visible,before:before?hide(before):null,action:actionView}};
  },
};
const cards={
  create:(seats)=>CardChaos.createGame({players:seats.length,seats,randomStart:true,seed:randomBytes(4).readUInt32LE()}),
  actor:game=>game.phase==='finished'?null:game.pending?.id??game.players[game.active].id,
  apply:CardChaos.act,
  bot:(game,id)=>CardChaos.botAction(CardChaos.viewFor(game,id),id),
  view:CardChaos.viewFor,
};
const configs={
  'guild-workshop':{prefix:'GW',min:2,max:4,engine:euro('guild')},
  'valley-rail':{prefix:'VR',min:2,max:4,engine:euro('rail')},
  'sichuan-mahjong':{prefix:'MJ',min:4,max:4,engine:mahjong},
  'card-chaos':{prefix:'CC',min:3,max:5,engine:cards},
};
export const quickRoomKinds=new Set(Object.keys(configs));
const hex=n=>randomBytes(n).toString('hex');
const hash=token=>createHash('sha256').update(token).digest('hex');
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
function require(ok,message,status=400){if(!ok)throw Object.assign(Error(message),{status});}
function namedSeat(name){
  require(typeof name==='string'&&name.trim().length>0&&name.trim().length<=24,'昵称需为 1–24 字');
  const token=hex(24);
  return {seat:{id:hex(12),name:name.trim(),tokenHash:hash(token),ai:false,ready:false},token};
}
function view(room,id,cfg){
  return {code:room.code,version:room.version,myId:id,host:room.host,serverTime:Date.now(),
    seats:room.seats.map(({id,name,ai,away,ready})=>({id,name,ai,away,ready})),
    game:room.game?cfg.engine.view(room.game,id):null};
}
function nextBot(room,engine,now){room.nextBotAt=engine.next?.(room.game,now)??now+650;}
async function tick(room,store,engine,now){
  if(!room.game)return;
  const id=engine.actor(room.game),seat=room.seats.find(entry=>entry.id===id);
  if(!seat)return;
  const bot=!seat.tokenHash||seat.away||seat.offline;
  const deadline=bot?room.nextBotAt:engine.timeout?.(room.game);
  if(deadline==null||now<deadline)return;
  const action=bot?engine.bot(room.game,id):engine.fallback(room.game,id);
  room.game=engine.apply(room.game,id,action,now);
  nextBot(room,engine,now);
  const old=room.version++;
  require(await store.save(room,old),'房间刚刚更新，请重试',409);
}

export async function handleQuickRoom(request,store,now=Date.now){
  try{
    const url=new URL(request.url),[api,kind,code,op,...rest]=url.pathname.split('/').filter(Boolean);
    const cfg=configs[kind];
    require(api==='api'&&cfg&&!rest.length,'房间接口不存在',404);
    require(['GET','POST'].includes(request.method),'不支持的方法',405);
    let body={};
    if(request.method==='POST'){
      require(!request.headers.get('origin')||request.headers.get('origin')===url.origin,'不接受跨站写入',403);
      require(request.headers.get('content-type')?.startsWith('application/json'),'需要 JSON 请求',415);
      const raw=await request.text();
      require(raw.length<=8000,'请求过大',413);
      body=JSON.parse(raw);
      require(body&&typeof body==='object'&&!Array.isArray(body),'请求格式错误');
    }
    if(!code){
      require(request.method==='POST','房间不存在',404);
      const {seat,token}=namedSeat(body.name);
      const room={kind,code:cfg.prefix+hex(3).toUpperCase(),version:0,host:seat.id,
        seats:[seat],receipts:{},created:now(),game:null};
      require(await store.create(room),'请重新创建房间',409);
      return reply({...view(room,seat.id,cfg),token},201);
    }
    require(new RegExp('^'+cfg.prefix+'[A-F0-9]{6}$').test(code),'房间号无效');
    const room=await store.read(code);
    require(room?.kind===kind&&!room.closed,'房间不存在或已解散',404);
    if(op==='join'&&request.method==='POST'){
      require(!room.game&&room.seats.length<cfg.max,'对局已开始或座位已满',409);
      const {seat,token}=namedSeat(body.name);
      room.seats.push(seat);
      const old=room.version++;
      require(await store.save(room,old),'房间刚刚更新，请重试',409);
      return reply({...view(room,seat.id,cfg),token});
    }
    const token=request.headers.get('authorization')?.replace(/^Bearer /,'');
    require(token&&/^[a-f0-9]{48,64}$/.test(token),'请先加入房间',401);
    const seat=room.seats.find(seat=>seat.tokenHash===hash(token));
    require(seat,'原席位无效，请重新加入',403);
    if(request.method==='GET'){
      require(!op,'房间接口不存在',404);
      await tick(room,store,cfg.engine,now());
      return reply(view(room,seat.id,cfg));
    }
    require(!seat.away,'请先接回席位',403);
    require(typeof body.requestId==='string'&&/^[\w-]{8,80}$/.test(body.requestId),'缺少请求编号');
    if(room.receipts[seat.id]?.includes(body.requestId))return reply(view(room,seat.id,cfg));
    require(body.version===room.version,'房间刚刚更新，请重试',409);
    if(op==='configure'){
      require(seat.id===room.host,'只有房主可以配置座位',403);
      require(!room.game,'只可在开局前配置座位',409);
      require(body.addAI===true&&room.seats.length<cfg.max,'没有可添加电脑的席位',409);
      room.seats.push({id:hex(12),name:'电脑 '+nextComputerNumber(room.seats),ai:true,ready:true});
    }else if(op==='start'||op==='rematch'){
      require(seat.id===room.host,'只有房主可以开始',403);
      require(op==='start'?!room.game:room.game?.phase==='finished','当前无法开始',409);
      require(room.seats.length>=cfg.min&&room.seats.length<=cfg.max,'请补齐玩家席位',409);
      room.game=cfg.engine.create(room.seats,now());
      nextBot(room,cfg.engine,now());
    }else if(op==='action'){
      require(room.game&&cfg.engine.actor(room.game)===seat.id,'还没有轮到你',409);
      require(now()<(cfg.engine.timeout?.(room.game)??Infinity),'行动已超时',409);
      room.game=cfg.engine.apply(room.game,seat.id,body.action,now());
      nextBot(room,cfg.engine,now());
    }else require(false,'房间接口不存在',404);
    room.receipts[seat.id]=[...(room.receipts[seat.id]??[]).slice(-49),body.requestId];
    const old=room.version++;
    require(await store.save(room,old),'房间刚刚更新，请重试',409);
    return reply(view(room,seat.id,cfg));
  }catch(error){return reply({error:error.message},error.status??400);}
}
