import {createHash,randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';

const COOKIE = 'board_player';
const SESSION_SECONDS = 90*86400;
const TOKEN = /^(?:[a-f0-9]{48}|[a-f0-9]{64})$/;
const hash = value => createHash('sha256').update(value).digest('hex');
const fail = (ok,message,status=400) => {if(!ok)throw Object.assign(Error(message),{status});};
const reply = (data,status=200,headers={}) => Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});

export function playerName(value) {
  fail(typeof value==='string','请输入用户名');
  const name=value.trim().normalize('NFKC');
  fail(name.length>=1&&name.length<=24&&!/[\p{C}]/u.test(name),'用户名须为 1–24 字');
  return {name,key:name.toLocaleLowerCase('und')};
}
export function loginDestination(input) {
  if (typeof input!=='string'||!input.startsWith('/')||input.startsWith('//')||/[\\"<>\s]/.test(input)) return '/';
  const url=new URL(input,'https://board.invalid');
  if(url.origin!=='https://board.invalid'||url.pathname==='/player-login.html'||url.pathname.startsWith('/api/'))return '/';
  return url.pathname+url.search+url.hash;
}
const cookieToken = request => {
  const value = (request.headers.get('cookie')??'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  return value&&/^[a-f0-9]{64}$/.test(value)?value:null;
};
const bearer = request => {
  const match = /^Bearer (.+)$/.exec(request.headers.get('authorization')??'');
  return match&&TOKEN.test(match[1])?match[1]:null;
};
const cookie = (url,token,age) => COOKIE+'='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(url.protocol==='https:'?'; Secure':'');
const replaced = request => reply({code:cookieToken(request)?'PLAYER_REPLACED':'PLAYER_LOGIN_REQUIRED',error:cookieToken(request)?'此用户名已在另一终端登录':'请先登录'},401);
const unavailableSeat = error => [400,403,404].includes(error.status);
function reportFailure(step,error){
 const code=String(error.code??error.name??'Error');
 console.error('[玩家登录]',step,/^[A-Za-z0-9_]+$/.test(code)?code:'Error');
}

export function createPlayerAccounts(dataDir,{locked,now=Date.now}){
 const db=new DatabaseSync(join(dataDir,'player-accounts.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS players(key TEXT PRIMARY KEY, name TEXT NOT NULL, session TEXT UNIQUE, until INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS player_seats(digest TEXT PRIMARY KEY, player TEXT NOT NULL, token TEXT NOT NULL, number TEXT NOT NULL, code TEXT NOT NULL, game TEXT NOT NULL, changed INTEGER NOT NULL, active INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS player_seats_player ON player_seats(player,active);');
 const findSession=db.prepare('SELECT key,name FROM players WHERE session=? AND until>?');
 const findName=db.prepare('SELECT key,name FROM players WHERE key=?');
 const register=db.prepare('INSERT INTO players(key,name,session,until) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET session=excluded.session,until=excluded.until');
 const logOut=db.prepare('UPDATE players SET session=NULL,until=0 WHERE key=?');
 const findSeat=db.prepare('SELECT * FROM player_seats WHERE digest=?');
 const list=db.prepare('SELECT * FROM player_seats WHERE player=? ORDER BY active DESC,changed DESC LIMIT 100');
 const insert=db.prepare('INSERT INTO player_seats(digest,player,token,number,code,game,changed,active) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(digest) DO UPDATE SET number=excluded.number, code=excluded.code, game=excluded.game, changed=excluded.changed, active=MAX(player_seats.active,excluded.active) WHERE player_seats.player=excluded.player');
 const remove=db.prepare('DELETE FROM player_seats WHERE digest=? AND player=?');
 const lookupAccount=request=>{const token=cookieToken(request);return token?findSession.get(hash(token),now()):null;};
 const lock=key=>'player-account:'+key;

 function remember(player,room,token,active=false){
  if(!TOKEN.test(token??'')||!room?.number||!room?.code||!room?.game)return;
  const digest=hash(token),prior=findSeat.get(digest),at=now();
  if(prior && prior.player!==player)return;
  if(prior && prior.number===room.number && prior.code===room.code && prior.game===room.game && at-prior.changed<10000 && (!active||at-prior.active<1000))return;
  insert.run(digest,player,token,room.number,room.code,room.game,at,active?at:0);
 }
 async function seatsFor(player,hub){
  const entries=await Promise.all(list.all(player).map(async record=>{
   try{
    const room=await hub.accountSeat(record.number,record.token);
    if(!room){remove.run(record.digest,player);return null;}
    return {seat:{...room,token:record.token,activeAt:record.active||record.changed}};
   }catch(error){
    if(unavailableSeat(error)){remove.run(record.digest,player);return null;}
    reportFailure('读取已绑定席位',error);
    // A temporary store failure is not a departure and must not delete the binding.
    return {unavailable:{game:record.game,code:record.code,number:record.number}};
   }
  }));
  const seats=entries.flatMap(entry=>entry?.seat?[entry.seat]:[]);
  const unavailableRooms=entries.flatMap(entry=>entry?.unavailable?[entry.unavailable]:[]);
  return {seats,...(unavailableRooms.length&&{unavailableRooms})};
 }
 async function claimLegacy(player,rows,hub){
  const pending=[];
  if(!Array.isArray(rows))return pending;
  for(const row of rows.slice(0,40)){
   if(!TOKEN.test(row?.token??'')||typeof row.code!=='string'||row.code.length>12)continue;
   try{
    const room=await hub.accountSeat(row.code,row.token);
    if(room&&playerName(room.seatName).key===player)remember(player,room,row.token,true);
   }catch(error){
    if(unavailableSeat(error))continue;
    reportFailure('恢复旧席位',error);
    pending.push({code:row.code,token:row.token});
   }
  }
  return pending;
 }
 async function endpoint(request,url,hub){
  const op=url.pathname.slice('/api/player/'.length);
  if(op==='login'){
   fail(request.method==='POST','需要提交用户名',405);
   fail(request.headers.get('content-type')?.startsWith('application/json'),'需要 JSON 请求',415);
   const body=await request.json(),{key,name}=playerName(body?.name);
   return locked(lock(key),async()=>{
    const token=randomBytes(32).toString('hex'),existing=findName.get(key);
    const pendingLegacy=await claimLegacy(key,body.legacySeats,hub);
    const recovery=await seatsFor(key,hub);
    register.run(key,existing?.name??name,hash(token),now()+SESSION_SECONDS*1000);
    return reply({name:existing?.name??name,...recovery,pendingLegacy},200,{'Set-Cookie':cookie(url,token,SESSION_SECONDS)});
   });
  }

  const player=lookupAccount(request);
  if(!player)return replaced(request);
  if(op==='status'&&request.method==='GET')return reply({name:player.name});
  return locked(lock(player.key),async()=>{
   if(!lookupAccount(request))return replaced(request);
   if(op==='session'&&request.method==='GET')return reply({name:player.name,...await seatsFor(player.key,hub)});
   if(op==='logout'&&request.method==='POST'){
    logOut.run(player.key);
    return reply({ok:true},200,{'Set-Cookie':cookie(url,'',0)});
   }
   return reply({error:'没有此操作'},404);
  });
 }

 async function handle(request,hub,dispatch,info){
  const url=new URL(request.url),operation=url.pathname.startsWith('/api/player/');
  const privateHub=url.pathname.startsWith('/api/room-hub/')&&url.pathname!=='/api/room-hub/resolve';
  const roomAccess=!!info&&(!!info.code||request.method==='POST');
  if(!operation&&!privateHub&&!roomAccess)return hub.handle(request,dispatch);
  try{
   fail(request.method!=='POST'||!request.headers.get('origin')||request.headers.get('origin')===url.origin,'不接受跨站写入',403);
   if(operation)return await endpoint(request,url,hub);
   const player=lookupAccount(request);
   if(!player)return replaced(request);
   return await locked(lock(player.key),async()=>{
    if(!lookupAccount(request))return replaced(request);
    const credential=bearer(request),existing=credential&&findSeat.get(hash(credential));
    fail(!existing||existing.player===player.key,'这个席位属于另一个用户名',403);
    if(credential&&!existing&&info?.code){
     const seat=await hub.accountSeat(info.code,credential);
     fail(!seat||playerName(seat.seatName).key===player.key,'请使用加入此房间时的用户名',403);
    }
    const writesSeat=request.method==='POST'&&info&&(!info.code||info.op==='join');
    if(writesSeat){
     fail(request.headers.get('content-type')?.startsWith('application/json'),'需要 JSON 请求',415);
     const body=await request.json();
     fail(body&&typeof body==='object'&&!Array.isArray(body),'请求格式无效');
     if(info.op==='join'){
      const room=await hub.resolve(info.code);
      const saved=list.all(player.key).find(record=>record.number===room.number);
      if(saved&&await hub.accountSeat(room.number,saved.token)){
       const base=url.pathname.slice(0,url.pathname.lastIndexOf('/'));
       const headers=new Headers(request.headers);
       headers.set('authorization','Bearer '+saved.token);
       const response=await hub.handle(new Request(new URL(base,url),{headers}),dispatch);
       if(response.ok){
        const data=await response.json();
        remember(player.key,data.roomHub,saved.token,true);
        return reply({...data,token:saved.token});
       }
       return response;
      }
     }
     request=new Request(url,{method:'POST',headers:request.headers,body:JSON.stringify({...body,name:player.name})});
    }
    const response=await hub.handle(request,dispatch);
    if((info?.op==='join'||url.pathname==='/api/room-hub/audience/seat')&&response.headers.get('content-type')?.includes('json')){
     const data=await response.clone().json();
     if(data.seated){
      const token=data.spectator?.token??credential;
      const number=data.spectator?.number??url.searchParams.get('number');
      const seat=await hub.accountSeat(number,token);
      if(seat)remember(player.key,seat,token,true);
     }
    }
    if(!response.ok||!response.headers.get('content-type')?.includes('json'))return response;
    if(info?.op==='leave'||info?.op==='close'){
     const result=await response.clone().json();
     if(credential&&!result.returnable)remove.run(hash(credential),player.key);
     return response;
    }
    const track=writesSeat||info?.code&&info.op==null||url.pathname==='/api/room-hub/switch';
    if(!track)return response;
    const data=await response.clone().json(), token=data.token??credential;
    if(data.roomHub&&data.myId&&token){
     if(existing||writesSeat)remember(player.key,data.roomHub,token,writesSeat||request.headers.get('x-board-active-room')==='1');
     else {
      const personal=data.seats?.find(seat=>seat.id===data.myId);
      if(personal?.name&&playerName(personal.name).key===player.key)remember(player.key,data.roomHub,token,true);
     }
    } else if(data.roomRedirect&&existing)remember(player.key,data.roomRedirect,credential,true);
    return response;
   });
  }catch(error){
   if(error instanceof SyntaxError)return reply({error:'请求格式无效'},400);
   if(!error.status)reportFailure('处理请求',error);
   return reply({error:error.status?error.message:'登录暂时不可用，请稍后再试'},error.status??503);
  }
 }
 function protectPage(request,url){
  if(lookupAccount(request))return null;
  const next=loginDestination(url.pathname+url.search);
  const query=new URLSearchParams({next});
  if(cookieToken(request))query.set('replaced','1');
  return new Response(null,{status:303,headers:{Location:'/player-login.html?'+query,'Cache-Control':'no-store'}});
 }
 return {handle,protectPage,close:()=>db.close()};
}
