import {initial,move,visible} from '../public/amber-caravan-auction/engine.mjs';
const ALPHABET='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const LIFE=24*60*60*1000;
const key=code=>'AC-'+code;
const random=(n)=>crypto.getRandomValues(new Uint8Array(n));
const roomCode=()=>Array.from(random(6),x=>ALPHABET[x%32]).join('');
const token=()=>Array.from(random(24),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async t=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),x=>x.toString(16).padStart(2,'0')).join('');
const msg=(status,text,reason)=>Object.assign(new Error(text),{status,reason});
const ok=(b,s,t,reason)=>{if(!b)throw msg(s,t,reason);};
const dataReply=(payload,status=200)=>Response.json(payload,{status,headers:{'Cache-Control':'no-store, private','Vary':'Authorization','X-AmberCaravanAuction-Api':'1','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
export class AmberCaravanAuctionD1 {
 constructor(db){this.db=db;}
 async read(code,now){
  const p=await this.db.prepare('SELECT version,payload,updated_at FROM rooms WHERE code=?').bind(key(code)).first();
  if(!p||p.updated_at<=now-LIFE||typeof p.payload!=='string'||p.payload.length>100000)return null;
  const r=JSON.parse(p.payload);return r.type==='amber-caravan-auction-v1'&&r.code===code&&r.rev===p.version?r:null;
 }
 async create(r,now){
  const row=await this.db.prepare("INSERT OR IGNORE INTO rooms(code,version,payload,updated_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM rooms WHERE code BETWEEN 'AC-' AND 'AC-~' AND updated_at>?)<128").bind(key(r.code),r.rev,JSON.stringify(r),now,now-LIFE).run();
  return row.meta.changes===1;
 }
 async save(r,expect,now){
  const row=await this.db.prepare('UPDATE rooms SET version=?,payload=?,updated_at=? WHERE code=? AND version=? AND updated_at>?').bind(r.rev,JSON.stringify(r),now,key(r.code),expect,now-LIFE).run();
  return row.meta.changes===1;
 }
}
async function body(req){
 ok(req.headers.get('content-type')?.split(';')[0]==='application/json',415,'请选择 JSON 提交。');
 const reader=req.body?.getReader();ok(reader,400,'未提供操作。');
 let n=0;const data=[];
 while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>4096){await reader.cancel();throw msg(413,'操作过长。');}data.push(value);}
 try{const b=new Uint8Array(n);let i=0;for(const d of data){b.set(d,i);i+=d.length;}
  const d=JSON.parse(new TextDecoder().decode(b));if(!d||Array.isArray(d)||typeof d!=='object')throw Error();return d;
 }catch{throw msg(400,'操作格式无效。');}
}
const name=x=>typeof x==='string'?x.normalize('NFC').trim().replace(/[\u0000-\u001F\u007F]/gu,'').slice(0,18):'';
const roster=r=>r.players.map((p,i)=>({seat:i,name:p.name,ready:p.ready,again:p.again}));
const view=(r,seat)=>({code:r.code,seat,host:seat===0,rev:r.rev,match:r.match,players:roster(r),game:r.game?visible(r.game,seat):null});
async function identify(r,req){
 const t=req.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{48})$/)?.[1];
 ok(t,401,'请先加入房间。','seat-invalid');const digest=await hash(t),i=r.players.findIndex(p=>p.hash===digest);
 ok(i>=0,401,'席位凭证无效。','seat-invalid');return i;
}
function start(r,seedValue,first){
 r.match++;r.first=first;r.game=initial({seed:seedValue,first,names:r.players.map(p=>p.name)});
 for(const p of r.players)p.again=false;
}
export async function handleAmberCaravanAuction(req,store,{now=Date.now(),seedValue=()=>undefined}={}){
 try{
  const u=new URL(req.url),op=req.method;
  ok(op==='POST'||op==='GET',405,'操作方式不支持。');
  if(op==='POST')ok(!req.headers.has('origin')||req.headers.get('origin')===u.origin,403,'请从当前页面操作。');
  if(u.pathname==='/api/amber-caravan-auction/rooms'&&op==='POST'){
   const d=await body(req),player=name(d.name);ok(player,400,'请输入昵称。');
   const t=token(),h=await hash(t);
   for(let i=0;i<5;i++){
    const r={type:'amber-caravan-auction-v1',code:roomCode(),rev:1,match:0,first:0,players:[{name:player,hash:h,ready:true,again:false}],game:null};
    if(await store.create(r,now))return dataReply({...view(r,0),token:t},201);
   }
   throw msg(503,'当前房间已满，请稍后再试。');
  }
  const m=u.pathname.match(/^\/api\/amber-caravan-auction\/rooms\/([A-Z2-9]{6})(?:\/(join|ready|start|act|again))?$/);
  ok(m,404,'没有这个入口。');const code=m[1],action=m[2],r=await store.read(code,now);
  ok(r,404,'找不到这个房间，可能已超过保留时长。','room-inactive');
  if(op==='GET'&&!action)return dataReply(view(r,await identify(r,req)));
  ok(op==='POST'&&action,405,'操作方式不支持。');const d=await body(req),old=r.rev;
  if(action==='join'){
   ok(!r.game&&r.players.length===1,409,'驼队牌桌已满或已经开局。');
   const n=name(d.name);ok(n,400,'请输入昵称。');ok(!r.players.some(p=>p.name===n),409,'该昵称已被房主使用。');
   const t=token();r.players.push({name:n,hash:await hash(t),ready:false,again:false});r.rev++;
   ok(await store.save(r,old,now),409,'货案刚更新，请再试一次。');
   return dataReply({...view(r,1),token:t});
  }
  const i=await identify(r,req);
  if(action==='act'){
   let live=r;
   for(let k=0;k<5;k++){
    ok(live?.game&&d.match===live.match&&Number.isSafeInteger(d.rev)&&d.rev>0&&d.rev<=live.rev,409,'货案刚更新，请按新牌面操作。');
    // Sequential auction bids must be based on the exact live revision.
    // During a sealed order, the other seat's commitment may advance only one
    // revision; engine stage and current possession are then validated again.
    ok(live.game.phase==='dispatch'?d.rev>=live.rev-1:d.rev===live.rev,409,'价目刚变，请重新看报价。');
    let g;
    try{g=move(live.game,i,d.action);}catch(e){throw msg(409,e.message);}
    if(g===live.game)return dataReply(view(live,i));
    const updated={...live,game:g,rev:live.rev+1};
    if(await store.save(updated,live.rev,now))return dataReply(view(updated,i));
    live=await store.read(code,now);
   }
   throw msg(409,'货案刚更新，请重试。');
  }
  const sameRev=d.rev===old, finished=r.game?.phase==='finished';
  const readyOnly=action==='again'&&finished&&d.ready===true&&d.rev>0&&d.rev<old;
  ok(Number.isSafeInteger(d.rev)&&(sameRev||readyOnly)&&d.match===r.match,409,'货案刚更新，请按最新状态重试。');
  if(action==='ready'){
   ok(!r.game&&i===1&&typeof d.ready==='boolean',409,'这个座位现在不能这样准备。');r.players[i].ready=d.ready;
  }else if(action==='start'){
   ok(!r.game&&i===0&&r.players.length===2&&r.players.every(p=>p.ready),409,'请等两位玩家都准备。');start(r,seedValue(),0);
  }else if(action==='again'){
   ok(r.game?.phase==='finished'&&typeof d.ready==='boolean',409,'还没有出现本局结算。');
   if(r.players[i].again===d.ready)return dataReply(view(r,i));
   r.players[i].again=d.ready;if(r.players.every(p=>p.again))start(r,seedValue(),1-r.first);
  }
  r.rev++;ok(await store.save(r,old,now),409,'货案刚更新，请按最新状态重试。');
  return dataReply(view(r,i));
 }catch(e){return dataReply({error:e.status?e.message:'房间服务暂不可用。',...(e.reason?{reason:e.reason}:{})},e.status??500);}
}
