import {createRoomAudience,audienceMeta,audienceIdentity,pinLobbyPositions} from './room-audience.mjs';
import fs from'node:fs/promises';import path from'node:path';import{randomInt,randomBytes,createHash,timingSafeEqual}from'node:crypto';import{ROOM_GAMES,roomGame,seatsForGameSwitch,switchOptions}from'../public/room-hub-catalog.mjs';
import {validRoomCode} from '../public/room-entry-code.mjs';
import {playingRoom,roomPresence,removeSQLiteRoom,updateOfflineSeats} from './room-lifetime.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}}),fail=(ok,text,status=400)=>{if(!ok)throw Object.assign(Error(text),{status});},hash=t=>createHash('sha256').update(t).digest('hex');
const social=id=>['werewolf','avalon','cheese-thief','werewords'].includes(id),indexed=id=>['splendor','exploding-kittens'].includes(id),key=(g,c)=>g+':'+c;
export function identifyRoomPath(url){for(const g of ROOM_GAMES){const rest=url.pathname.slice(g.endpoint.length);if(url.pathname===g.endpoint||url.pathname.startsWith(g.endpoint+'/')){if(g.endpoint==='/api/social'&&g.id!=='werewolf')continue;const [code,op]=rest.replace(/^\//,'').split('/');return{game:g.id,code:code||null,op:op||null};}}return null;}
export async function createRoomHub(dataDir,{stores,locked,choose=randomInt,lifetime,blindAudienceGames}={}){
 const file=path.join(dataDir,'room-directory-v1.json');let state={version:1,rooms:{},aliases:{}};
 try{state=JSON.parse(await fs.readFile(file,'utf8'));fail(state.version===1&&state.rooms&&state.aliases,'房号索引格式不正确');for(const[n,r]of Object.entries(state.rooms)){fail(/^\d{6,9}$/.test(n)&&roomGame(r.game)&&r.number===n,'房号索引校验失败');}}catch(e){if(e.code!=='ENOENT')throw e;}
 const store=g=>social(g)?stores.social:g==='richman'?stores.richman:g==='sports'?stores.sports:g==='magical-athlete'?stores.magical:stores.regular;
 const get=async(g,c)=>await store(g)?.read(c);
 const valid=r=>r&&!r.closed&&r.status!=='closed'&&(!r.expiresAt||r.expiresAt>=Date.now());
 const presence=lifetime&&roomPresence(lifetime);
 const voiceRooms=new Map();
 const seatMutations=new Set(['configure','add-ai','remove-ai','test-bot','kick','leave','start','rematch','again']);
 const audience=createRoomAudience({blindOnly:game=>blindAudienceGames?.has(game)===true});
 async function persist(next){await fs.mkdir(dataDir,{recursive:true});const temp=file+'.'+randomBytes(6).toString('hex')+'.tmp';await fs.writeFile(temp,JSON.stringify(next),{flag:'wx'});try{await fs.rename(temp,file);}catch(e){await fs.unlink(temp).catch(()=>{});throw e;}state=next;}
 async function ensure(g,c){return locked('hub-index',async()=>{const known=state.aliases[key(g,c)];if(known)return state.rooms[known];let number;for(let digits=6;digits<=9&&!number;digits++){const low=10**(digits-1),span=9*low;for(let i=0;i<64;i++){const n=String(low+choose(span));if(!state.rooms[n]&&!await stores.regular.read(n)&&!await stores.social.read(n)&&!await stores.richman.read(n)&&!await stores.sports?.read(n)&&!await stores.magical?.read(n)){number=n;break;}}}fail(number,'可用房号已满，请稍后再试',503);const entry={number,game:g,code:c,revision:1,createdAt:Date.now()},next=structuredClone(state);next.rooms[number]=entry;next.aliases[key(g,c)]=number;await persist(next);return entry;});}
 function auth(r,request){const token=(request.headers.get('authorization')??'').replace(/^Bearer /,'');if(!/^[a-f0-9]{48,64}$/.test(token))return null;const digest=Buffer.from(hash(token),'hex');return r.seats.find(p=>typeof p.tokenHash==='string'&&/^[a-f0-9]{64}$/.test(p.tokenHash)&&timingSafeEqual(Buffer.from(p.tokenHash,'hex'),digest));}
 async function track(entry,seat,request){
  if(!presence||!seat?.tokenHash||seat.away)return;
  if(!entry.temporary)await locked('hub-index',async()=>{
   if(state.rooms[entry.number]?.temporary)return;
   const next=structuredClone(state);next.rooms[entry.number].temporary=true;await persist(next);
  });
  presence.touch(entry.number,seat,request?.headers.get('x-board-room-page'));
 }
 async function syncPresence(entry,room,request){
  if(!presence)return;
  if(request)presence.touch(entry.number,auth(room,request),request.headers.get('x-board-room-page'));
  if(updateOfflineSeats(room,entry.game,seat=>presence.offline(entry.number,seat))){
   const version=room.version++;
   return await store(entry.game).save(room,version);
  }
 }
 async function erase(game,code,room){
  const backend=store(game);
  if(backend.remove)return backend.remove(code,room.version);
  if(social(game)){
   if(room.closed)return true;
   return backend.save({...room,closed:true,version:room.version+1},room.version);
  }
  return removeSQLiteRoom(backend.db,code,room.version);
 }
 async function expire(entry,{explicit=false}={}){
  if(!presence||(!explicit&&!entry.temporary))return false;
  return locked(entry.code,async()=>{
   const room=await get(entry.game,entry.code);
   if(room&&!(explicit&&!valid(room))&&!presence.expired(entry,room))return false;
   for(const previous of entry.retired??[]){
    const removed=await locked(previous.code,async()=>{
     const old=await get(previous.game,previous.code);
     return !old||erase(previous.game,previous.code,old);
    });
    if(!removed)return false;
   }
   if(room&&!await erase(entry.game,entry.code,room))return false;
   await locked('hub-index',async()=>{
    const next=structuredClone(state);delete next.rooms[entry.number];
    for(const [alias,number] of Object.entries(next.aliases))if(number===entry.number)delete next.aliases[alias];
    await persist(next);
   });
   presence.forget(entry.number);
   voiceRooms.delete(entry.number);audience.forget(entry.number);
   return true;
  });
 }
 async function sweep(){
  for(const {number,temporary} of Object.values(state.rooms))if(temporary)await locked('hub-room:'+number,async()=>{
   const entry=state.rooms[number];if(entry&&!await expire(entry))await locked(entry.code,async()=>{
    const room=await get(entry.game,entry.code);
    if(valid(room))await syncPresence(entry,room);
   });
  });
 }
 let sweeping=null;
 const timer=presence&&setInterval(()=>{
  if(!sweeping)sweeping=sweep().catch(error=>console.error('[房间清理]',error.message)).finally(()=>{sweeping=null;});
 },lifetime.sweepEvery??2000);
 timer?.unref();
 function seatView(r){return r.seats.map(p=>({id:p.id,name:p.name,offline:!!p.offline,human:!!p.tokenHash}));}
 function meta(entry,r,id){
  const g=roomGame(entry.game),seat=r.seats.find(p=>p.id===id),canSwitch=(!r.game||r.game.phase==='finished')&&!seat?.away;
  return{number:entry.number,game:entry.game,name:g.name,code:entry.code,path:'/'+entry.game+'?room='+entry.code,sharePath:'/?room='+entry.number,revision:entry.revision,host:r.host===id,canSwitch,count:r.seats.length,capacity:r.preset?.count||g.max,audience:audienceMeta(r,g,seat),tableChat:audience.tableChat(r,g.id,entry.number,seat),seats:seatView(r),options:switchOptions(r.seats.map(p=>({...p,human:!!p.tokenHash}))).filter(game=>game.id!=='sports'&&(game.id!=='magical-athlete'||stores.magical))};
 }
 async function roomAudience(request,url,operation){
  const number=url.searchParams.get('number')??'';
  fail(/^\d{6,9}$/.test(number),'房号无效',400);
  return locked('hub-room:'+number,async()=>{
   const entry=state.rooms[number];
   fail(entry&&!await expire(entry),'房间不存在或已解散',404);
   fail(!blindAudienceGames||blindAudienceGames.has(entry.game),'当前本机游戏不开放观战',404);
   return locked(entry.code,async()=>{
    const backend=store(entry.game),room=await backend.read(entry.code);
    fail(valid(room),'房间不存在或已解散',404);
    const save=async r=>{
     const expected=r.version;
     // Spectator permissions are independent of the game's action version.
     if(operation!=='mode')r.version++;
     fail(await backend.save(r,expected),'房间刚刚更新，请重试',409);
    };
    const voice=(mode,after)=>social(entry.game)
     ?backend.audienceVoice(room.code,mode,after)
     :(voiceRooms.get(number)?.chunks??[]).filter(c=>Date.now()-c.at<6000&&c.at>=after).map(({sender,...chunk})=>chunk);
    const response=await audience.handle({room,catalog:roomGame(entry.game),number,request,operation,save,voice});
    const seat=auth(room,request);
    if(seat)presence?.touch(number,seat,request.headers.get('x-board-room-page'));
    return response;
   });
  });
 }
 async function privateRoom(request,url,voice){
  const number=url.searchParams.get('number')??'';
  fail(/^\d{6,9}$/.test(number),'房号无效');
  return locked('hub-room:'+number,async()=>{
   const entry=state.rooms[number];
   fail(entry&&!await expire(entry),'房间不存在或已解散',404);
   const room=await get(entry.game,entry.code);
   fail(valid(room),'房间不存在或已解散',404);
   const seat=auth(room,request);
   fail(seat&&(!seat.away||!voice&&playingRoom(room)),'原席位已失效',403);
   if(!voice){
    fail(request.method==='GET','只支持查询',405);
    const info=meta(entry,room,seat.id);
    return json({number:info.number,game:info.game,name:info.name,code:info.code,path:info.path,count:info.count,capacity:info.capacity});
   }
   fail(!social(entry.game),'此游戏使用原有的分阶段语音',403);
   const now=Date.now(),channel=voiceRooms.get(number)??{seq:0,chunks:[],last:new Map()};
   channel.chunks=channel.chunks.filter(chunk=>now-chunk.at<5800);
   if(request.method==='GET'){
    const after=Number(url.searchParams.get('after'))||0;
    return json({seq:channel.seq,chunks:after<0?[]:channel.chunks.filter(c=>c.seq>after&&c.sender!==seat.tokenHash).map(({sender,...chunk})=>chunk)});
   }
   fail(request.method==='POST','语音请求无效',405);
   fail(!request.headers.get('origin')||request.headers.get('origin')===url.origin,'不接受跨站写入',403);
   fail(request.headers.get('content-type')?.startsWith('application/json'),'语音格式无效',415);
   const raw=await request.text();
   fail(raw.length<=45000,'语音片段过大',413);
   let chunk;try{chunk=JSON.parse(raw);}catch{fail(false,'语音格式无效');}
   fail(chunk&&typeof chunk.audio==='string'&&chunk.audio.length<=44000&&/^[A-Za-z0-9+/=]+$/.test(chunk.audio)&&['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].includes(chunk.mime),'语音片段无效');
   fail(now-(channel.last.get(seat.id)??0)>=550,'语音发送过快',429);
   channel.last.set(seat.id,now);channel.chunks.push({seq:++channel.seq,id:seat.id,sender:seat.tokenHash,mime:chunk.mime,audio:chunk.audio,at:now});
   voiceRooms.set(number,channel);
   presence?.touch(number,seat,request.headers.get('x-board-room-page'));
   return json({seq:channel.seq});
  });
 }
 async function resolve(input){fail(typeof input==='string'&&validRoomCode(input),'请输入数字房号或旧房间号');let entry=state.rooms[input];if(!entry){for(const g of ROOM_GAMES){const n=state.aliases[key(g.id,input)];if(n){entry=state.rooms[n];break;}}}if(!entry){let r=await stores.regular.read(input),game=r?(r.kind??'food-chain'):null;if(!r){r=await stores.social.read(input);game=r?.kind;}if(!r){r=await stores.richman.read(input);game=r?'richman':null;}if(!r&&stores.sports){r=await stores.sports.read(input);game=r?'sports':null;}if(!r&&stores.magical){r=await stores.magical.read(input);game=r?'magical-athlete':null;}fail(valid(r)&&roomGame(game),'房间不存在或已解散',404);entry=await ensure(game,input);}
  return locked('hub-room:'+entry.number,async()=>{
   const current=state.rooms[entry.number];
   fail(current&&!await expire(current),'房间不存在或已解散',404);
   const r=await get(current.game,current.code);
   fail(valid(r),'房间不存在或已解散',404);
   return{number:current.number,game:current.game,code:current.code,path:'/'+current.game+'?room='+current.code,name:roomGame(current.game).name};
  });
 }
 async function switchGame(request,dispatch){
  fail(request.method==='POST','需要提交换游戏请求',405);fail(!request.headers.get('origin')||request.headers.get('origin')===new URL(request.url).origin,'不接受跨站写入',403);fail(request.headers.get('content-type')?.startsWith('application/json'),'需要JSON请求',415);const text=await request.text();fail(text.length<4096,'请求过大',413);let b;try{b=JSON.parse(text);}catch{fail(false,'请求格式错误');}
  fail(typeof b.number==='string'&&/^\d{6,9}$/.test(b.number)&&roomGame(b.game)&&/^[\w-]{8,80}$/.test(b.requestId??''),'换游戏参数无效');
  return locked('hub-room:'+b.number,async()=>{const entry=state.rooms[b.number];fail(entry&&!await expire(entry),'房间不存在或已解散',404);const old=await get(entry.game,entry.code);fail(valid(old),'房间已解散',404);const me=auth(old,request);fail(me,'请恢复原席位',403);fail(me.id===old.host&&!me.away,'只有房主可以换游戏',403);fail(!old.game||old.game.phase==='finished','请在本局结束后更换游戏',409);fail(Number.isSafeInteger(b.version)&&old.version===b.version,'房间刚刚更新，请同步后再试',409);
   if(entry.game===b.game)return json({roomRedirect:meta(entry,old,me.id)});
   fail(store(b.game),'这款游戏的房间暂未开放',409);const target=roomGame(b.game),option=switchOptions(old.seats).find(g=>g.id===target.id);fail(!option.disabled,option.reason,409);
   const active=seatsForGameSwitch(old.seats),keptHumans=active.filter(p=>p.tokenHash),bots=active.filter(p=>!p.tokenHash).slice(0,target.ai?Math.max(0,target.max-keptHumans.length):0),kept=active.filter(p=>keptHumans.includes(p)||bots.includes(p));
   const url=new URL(target.endpoint,request.url),body={name:me.name,...(social(target.id)?{kind:target.id}:{})},headers={'Content-Type':'application/json'};
   const createdResponse=await dispatch(new Request(url,{method:'POST',headers,body:JSON.stringify(body)}));fail(createdResponse.ok,'新游戏房间准备失败，原房间保留',503);const created=await createdResponse.json(),fresh=await get(target.id,created.code);fail(fresh&&!fresh.game,'新游戏准备不完整',503);
   const ids=new Map(kept.map((p,i)=>[p.id,indexed(target.id)?'p'+i:randomBytes(16).toString('hex')]));fresh.host=ids.get(old.host);fresh.seats=kept.map((p,i)=>({id:ids.get(p.id),name:p.name,avatar:p.avatar??i,ready:false,away:false,...(p.tokenHash?{tokenHash:p.tokenHash,ai:indexed(target.id)?false:null}:{ai:indexed(target.id)?true:'professional'}),...(target.id==='holdem'?{buyIn:1000}:{})}));fresh.audience=old.audience?{mode:old.audience.mode,modeChangedAt:Date.now(),positions:{},members:old.audience.members.filter(p=>!p.waitingSeat)}:undefined;fresh.receipts=['richman','sports','magical-athlete'].includes(target.id)?[]:{};fresh.version++;if(target.id==='richman')fresh.status='lobby';
   fail(await store(target.id).save(fresh,fresh.version-1),'新游戏准备冲突，原房间保留',409);
   try{await locked('hub-index',async()=>{const next=structuredClone(state),updated={...entry,game:target.id,code:fresh.code,revision:entry.revision+1,switchedAt:Date.now(),...(presence&&{retired:[...(entry.retired??[]),{game:entry.game,code:entry.code}]})};next.rooms[b.number]=updated;next.aliases[key(target.id,fresh.code)]=b.number;await persist(next);});}catch(error){fresh.closed=true;fresh.status=target.id==='richman'?'closed':fresh.status;const version=fresh.version++;await store(target.id).save(fresh,version);throw error;}
   voiceRooms.delete(b.number);audience.forget(b.number);await track(state.rooms[b.number],me);
   return json({roomRedirect:meta(state.rooms[b.number],fresh,fresh.host),removedBots:active.length-kept.length});
  });
 }
 async function handle(request,dispatch){try{
  const url=new URL(request.url);if(url.pathname==='/api/room-hub/resolve'){fail(request.method==='GET','只支持查询',405);return json(await resolve((url.searchParams.get('code')??'').trim().toUpperCase()));}if(url.pathname==='/api/room-hub/switch')return await switchGame(request,dispatch);
  if(/^\/api\/room-hub\/audience(?:\/[a-z]+(?:-[a-z]+)?)?$/.test(url.pathname))return await roomAudience(request,url,url.pathname.split('/')[4]??'');
  if(url.pathname==='/api/room-hub/seat'||url.pathname==='/api/room-hub/voice')return await privateRoom(request,url,url.pathname.endsWith('/voice'));
  if(url.pathname==='/api/room-hub/disconnect'&&request.method==='POST'){
   const number=url.searchParams.get('number');
   return await locked('hub-room:'+number,async()=>{
    const entry=state.rooms[number],room=entry&&await get(entry.game,entry.code);
    if(valid(room))presence?.disconnect(number,auth(room,request),request.headers.get('x-board-room-page'));
    return json({ok:true});
   });
  }
  if(presence&&/^\/api\/replays(?:\/|$)/.test(url.pathname))return json({error:'复盘已关闭'},404);
  const info=identifyRoomPath(url);if(!info)return await dispatch(request);let entry;
  if(info.code){let number=state.rooms[info.code]?info.code:state.aliases[key(info.game,info.code)];if(info.game==='werewolf'&&!number){for(const g of ROOM_GAMES.filter(g=>social(g.id))){number=state.aliases[key(g.id,info.code)];if(number)break;}}entry=number?state.rooms[number]:null;}
   // Register legacy rooms before dispatch too, so their first concurrent join
   // participates in the same room lock as a switch. Game-native schedulers keep
   // their existing internal locks and are never moved to another data store.
   if(info.code&&!entry){const raw=await get(info.game,info.code),actual=info.game==='werewolf'?raw?.kind:info.game;if(valid(raw)&&roomGame(actual)&&(info.game==='werewolf'||(raw.kind??'food-chain')===actual||actual==='richman'))entry=await ensure(actual,info.code);}
   const execute=async()=>{if(entry){entry=state.rooms[entry.number];fail(entry&&!await expire(entry),'房间不存在或已解散',404);if((info.game!==entry.game&&!(info.game==='werewolf'&&social(entry.game)))||info.code!==entry.code){const r=await get(entry.game,entry.code);fail(valid(r),'房间已解散',404);const me=auth(r,request);return json({error:'房间游戏已更换',roomRedirect:{...meta(entry,r,me?.id),requiresIdentity:!me}},409);}}
   let leavingSeat;
   if(entry&&request.headers.get('authorization')){
    await locked(entry.code,async()=>{
     const backend=store(entry.game);
     let room=await backend.read(entry.code);
     if(!valid(room))return;
     const identity=audienceIdentity(room,request);
     if(info.op==='leave')leavingSeat=identity.seat??auth(room,request);
     fail(!(identity.watch&&!identity.watch.waitingSeat&&identity.seat?.away),'观战席不能操作棋局',403);
     const synced=!['voice','voice-state','voice-remind'].includes(info.op)?await syncPresence(entry,room,request):undefined;
     if(request.method!=='POST'||!seatMutations.has(info.op))return;
     if(synced===false){
      room=await backend.read(entry.code);
      if(!valid(room))return;
     }
     const member=auth(room,request);
     if(!member||member.away||(info.op!=='leave'&&member.id!==room.host))return;
     if(pinLobbyPositions(room,roomGame(entry.game))){
      fail(await backend.save(room,room.version),'房间刚刚更新，请重试',409);
     }
    });
   }
   if(entry&&info.op==='join'&&request.method==='POST'){
    const decision=await locked(entry.code,async()=>{
     const backend=store(entry.game),room=await backend.read(entry.code);
     if(!valid(room))return null;
     return audience.enter(room,roomGame(entry.game),entry.number,request,async r=>{
      const expected=r.version++;
      fail(await backend.save(r,expected),'房间刚刚更新，请重试',409);
     });
    });
    if(decision)return decision;
   }
   const response=await dispatch(request);if(!response.ok||!response.headers.get('content-type')?.includes('json'))return response;const data=await response.clone().json();
   if(entry&&['close','leave'].includes(info.op)){
    if(info.op==='leave'&&data.left)presence?.departed(entry.number,leavingSeat);
    const closed=await expire(entry,{explicit:true});
    if(info.op==='leave'&&data.left){
     const room=closed?null:await get(entry.game,entry.code);
     return json({...data,closed:!valid(room),returnable:valid(room)&&playingRoom(room)},response.status);
    }
   }
   if(!data?.code||!Array.isArray(data.seats))return response;
   const actual=await get(info.game,data.code);
   if(!valid(actual))return response;
   const game=info.game==='werewolf'?actual.kind:info.game,registered=await ensure(game,data.code);
   if(request.method==='POST'&&['start','rematch','again'].includes(info.op))audience.resetTableChat(registered.number);
   if(presence)await track(registered,data.token?auth(actual,new Request(request.url,{headers:{Authorization:'Bearer '+data.token}})):auth(actual,request),request);
   const seats=data.seats.map(seat=>{const saved=actual.seats.find(p=>p.id===seat.id);return saved?{...seat,offline:!!saved.offline,human:!!saved.tokenHash,ready:!!saved.ready}:seat;});
   return json({...data,seats,roomHub:meta(registered,actual,data.myId)},response.status);
  };return entry?await locked('hub-room:'+entry.number,execute):await execute();
 }catch(e){return json({error:e.status?e.message:'房间目录暂时不可用；原对局保留'},e.status??503);}}
 async function accountSeat(input,token){
  const first=await resolve(input);
  return locked('hub-room:'+first.number,async()=>{
   const entry=state.rooms[first.number];
   if(!entry)return null;
   const room=await get(entry.game,entry.code);
   if(!valid(room))return null;
   const request=new Request('http://board.internal',{headers:{Authorization:'Bearer '+token}});
   const seat=auth(room,request);
   if(!seat||seat.away&&!playingRoom(room))return null;
   const info=meta(entry,room,seat.id);
   return {number:info.number,game:info.game,code:info.code,path:info.path,name:info.name,
    count:info.count,capacity:info.capacity,seatName:seat.name,phase:room.game?.phase??'lobby'};
  });
 }
 return{handle,resolve,accountSeat,async close(){if(timer)clearInterval(timer);await sweeping;}};
}
