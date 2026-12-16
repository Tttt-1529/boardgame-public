import { createGame,apply,legalActions,publicGame,pickBot } from '../qa/preview/addons/glaze-studio/public/glaze-studio/engine.mjs';
const PREFIX='GS-', KIND='glaze-studio-v1', DAY=86400000, BOT_DELAY=360, MAX_ACTIVE_ROOMS=256;
const storageKey=code=>{if(typeof code!=='string'||!(/^[A-Z2-9]{6}$/).test(code))throw Error('Invalid studio room code');return PREFIX+code;};
const ALPHABET='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const fail=(status,message)=>Object.assign(new Error(message),{status});
const json=(status,obj)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const own=value=>typeof value==='string'?value.normalize('NFC').trim().slice(0,18):'';
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const digest=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
const newToken=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>ALPHABET[b%ALPHABET.length]).join('');
const seedRandom=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const pendingBot=r=>r.game?.phase==='playing'?r.players.findIndex((p,i)=>p.bot&&legalActions(r.game,i).length):-1;
function view(r,i){
 return {code:r.code,seat:i,host:i===0,mode:r.mode,botLevel:r.botLevel,variant:r.variant,firstSeat:r.firstSeat,revision:r.revision,match:r.match,capacity:r.capacity,
  players:r.players.map(({tokenHash,...p},seat)=>({...p,seat})),game:publicGame(r.game),legal:r.game?legalActions(r.game,i):[],waiting:!r.game,botPending:pendingBot(r)>=0};
}
function start(r,seed,first=r.firstSeat){
 r.firstSeat=first;r.match++;r.game=createGame(r.players.map(p=>p.name),seed,first,r.variant);for(const p of r.players)p.again=p.bot;
}
async function payload(req){
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')throw fail(415,'请求格式不正确');
 const reader=req.body?.getReader();if(!reader)throw fail(400,'请求内容无效');
 const chunks=[];let n=0;
 for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>4096){await reader.cancel();throw fail(413,'请求过长');}chunks.push(value);}
 const bytes=new Uint8Array(n);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}
 try{const x=JSON.parse(new TextDecoder().decode(bytes));if(!x||typeof x!=='object'||Array.isArray(x))throw 0;return x;}catch{throw fail(400,'请求内容无效');}
}
// Dedicated namespace in the existing rooms table. No generic store hooks, schema
// changes, migrations, deletes or reads/writes of other games.
export class D1GlazeStore{
 constructor(db){this.db=db;}
 async read(code,now){
  const row=await this.db.prepare('SELECT version, payload, updated_at FROM rooms WHERE code=?').bind(storageKey(code)).first();
  if(!row||row.updated_at<=now-DAY)return null;
  if(typeof row.payload!=='string'||row.payload.length>1_000_000)return null;
  const r=JSON.parse(row.payload);return r.kind===KIND&&r.code===code&&r.revision===row.version?r:null;
 }
 async create(r,now){
  return (await this.db.prepare('INSERT OR IGNORE INTO rooms(code,version,payload,updated_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM rooms WHERE code BETWEEN \'GS-\' AND \'GS-~\' AND updated_at>?)<?').bind(storageKey(r.code),r.revision,JSON.stringify(r),now,now-DAY,MAX_ACTIVE_ROOMS).run()).meta.changes===1;
 }
 async save(r,expected,now){
  return (await this.db.prepare('UPDATE rooms SET version=?,payload=?,updated_at=? WHERE code=? AND version=? AND updated_at>?').bind(r.revision,JSON.stringify(r),now,storageKey(r.code),expected,now-DAY).run()).meta.changes===1;
 }
}
export async function handleGlazeRequest(req,store,{now=Date.now(),seed=seedRandom}={}){
 try{
  const u=new URL(req.url),origin=req.headers.get('origin');
  if(!['GET','POST'].includes(req.method))throw fail(405,'操作方式不支持');
  if(req.method==='POST'&&origin&&origin!==u.origin)throw fail(403,'只能从同一站点操作');
  if(u.pathname==='/api/glaze-studio/rooms'&&req.method==='POST'){
   const data=await payload(req),name=own(data.name);if(!name)throw fail(400,'请输入昵称');
   if(!['solo','friends'].includes(data.mode)||![2,3,4].includes(data.capacity))throw fail(400,'请选择开桌方式和席位数');
   if(data.variant!==undefined&&!['color','gray'].includes(data.variant))throw fail(400,'请正确选择墙面');
   if(data.botLevel!==undefined&&!['standard','planner'].includes(data.botLevel))throw fail(400,'不支持该人机思路');
   const token=newToken(),tokenHash=await digest(token);
   for(let i=0;i<3;i++){
    const r={kind:KIND,code:newCode(),mode:data.mode,variant:data.variant||'color',botLevel:data.botLevel||'standard',capacity:data.capacity,players:[{name,tokenHash,bot:false,ready:true,again:false}],revision:1,match:0,firstSeat:0,botAt:now+BOT_DELAY,game:null};
    if(r.mode==='solo'){for(let j=1;j<r.capacity;j++)r.players.push({name:'电脑席 '+j,bot:true,ready:true,again:true});start(r,seed());}
    if(await store.create(r,now))return json(201,{token,...view(r,0)});
   }
   throw fail(503,'暂时无法分配新房间，请重试');
  }
  const seg=u.pathname.match(/^\/api\/glaze-studio\/rooms\/([A-Z2-9]{6})(?:\/(join|ready|start|act|again|advance))?$/);
  if(!seg)throw fail(404,'接口不存在');
  const r=await store.read(seg[1],now),op=seg[2];if(!r)throw fail(404,'找不到该房间');
  const expected=r.revision;
  const commit=async()=>{r.revision++;r.botAt=now+BOT_DELAY;if(!await store.save(r,expected,now))throw fail(409,'牌桌刚更新，请重新同步');};
  let i;
  if(req.method==='POST'&&op==='join'){
   const data=await payload(req),name=own(data.name);if(!name)throw fail(400,'请输入昵称');
   if(r.game||r.players.length>=r.capacity||r.players.some(p=>p.name===name))throw fail(409,'房间已满、已开局或昵称已使用');
   const token=newToken();i=r.players.length;r.players.push({name,tokenHash:await digest(token),bot:false,ready:false,again:false});
   await commit();return json(200,{token,...view(r,i)});
  }
  const token=req.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{48})$/)?.[1];
  const hash=token?await digest(token):null;i=r.players.findIndex(p=>!p.bot&&p.tokenHash===hash);
  if(i<0)throw fail(401,'请先加入房间');
  if(req.method==='GET'&&!op)return json(200,view(r,i));
  if(req.method!=='POST'||!op)throw fail(405,'操作方式不支持');
  const data=await payload(req);
  if(op==='advance'){
   if(data.match!==r.match||data.revision!==expected)throw fail(409,'牌桌刚更新，请重新同步');
   const seat=pendingBot(r);if(seat<0||now<r.botAt)return json(200,view(r,i));
   const action=pickBot(r.game,r.botLevel,seat);if(!action)return json(200,view(r,i));
   apply(r.game,seat,action);await commit();return json(200,view(r,i));
  }
  if(op==='again'){if(data.match!==r.match)throw fail(409,'局次已更新');}
  else if(data.revision!==expected){
   const concurrent=op==='act'&&Number.isSafeInteger(data.revision)&&data.revision<expected&&data.match===r.match&&data.round===r.game?.round&&r.game?.stage==='tiling'&&data.action?.kind==='wall';
   if(!concurrent)throw fail(409,'牌桌刚更新，请重新操作');
  }
  if(op==='ready'){
   if(r.game||i===0||typeof data.ready!=='boolean')throw fail(409,'现在无法更改准备状态');
   r.players[i].ready=data.ready;
  }else if(op==='start'){
   if(i!==0||r.game||r.players.length<2||!r.players.every(p=>p.ready))throw fail(409,'请等至少两位玩家就座并准备');
   if(!Number.isInteger(data.firstSeat)||data.firstSeat<0||data.firstSeat>=r.players.length)throw fail(400,'请选择有效先手座位');
   start(r,seed(),data.firstSeat);
  }else if(op==='act'){
   if(r.game?.phase!=='playing')throw fail(409,'现在没有进行中的比赛');
   try{apply(r.game,i,data.action);}catch(e){throw fail(409,e.message);}
  }else if(op==='again'){
   if(r.game?.phase!=='finished'||typeof data.ready!=='boolean')throw fail(409,'请等本局结算');
   r.players[i].again=data.ready;if(r.players.every(p=>p.again))start(r,seed());
  }
  await commit();return json(200,view(r,i));
 }catch(e){if(e.status)return json(e.status,{error:e.message});return json(503,{error:'好友房暂时不可用，请重试；原席位不变'});}
}
