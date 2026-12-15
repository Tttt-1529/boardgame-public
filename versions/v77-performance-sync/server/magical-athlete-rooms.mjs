import {nextComputerNumber} from './computer-numbers.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import {newGame,act,actors,automatic,publicGame} from '../public/magical-athlete/presentation-v49/rules.mjs';
import {decisionDuration,roomMotionTime} from '../public/magical-athlete/presentation-v49/race-timing.mjs';
import {closeVacantRoom,needsImmediateClose} from './room-close.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const fail=(x,m,status=400)=>{if(!x)throw Object.assign(Error(m),{status});};
const reply=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}});
const valid=c=>/^MA[A-F0-9]{8}$/.test(c);
const name=x=>(typeof x==='string'?x.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,20):'')||'玩家';
export async function createMagicalAthleteRouter(dataDir,{locked,now=Date.now}={}){
 const dir=path.join(dataDir,'magical-athlete'),rooms=new Map(),broken=new Set();
 const file=c=>path.join(dir,c+'.json');
 try{for(const n of await fs.readdir(dir)){const c=n.slice(0,-5);if(!valid(c)||!n.endsWith('.json'))continue;try{const r=JSON.parse(await fs.readFile(file(c),'utf8'));fail(r.schema===1&&r.code===c&&r.kind==='magical-athlete'&&Array.isArray(r.seats)&&Array.isArray(r.receipts),'存档异常');if(r.game)fail(r.game.state.edition==='cmyk-base-2026-08-v1','规则版本未知');rooms.set(c,r);}catch(e){broken.add(c);console.error('[胡闹运动会] 原存档已保留',c,e.message);}}}catch(e){if(e.code!=='ENOENT')throw e;}
 async function save(r){fail(valid(r.code),'房号异常');await fs.mkdir(dir,{recursive:true});const tmp=file(r.code)+'.'+randomBytes(5).toString('hex')+'.tmp';await fs.writeFile(tmp,JSON.stringify(r),{flag:'wx'});try{await fs.rename(tmp,file(r.code));}catch(e){await fs.unlink(tmp).catch(()=>{});throw e;}rooms.set(r.code,r);}
 function human(n,ready){const token=randomBytes(24).toString('hex');return{token,seat:{id:randomBytes(12).toString('hex'),name:name(n),ai:false,ready,away:false,tokenHash:hash(token)}};}
 function auth(r,req){const token=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{48,64})$/)?.[1];fail(token,'请使用原浏览器恢复席位',403);const h=Buffer.from(hash(token),'hex');const me=r.seats.find(x=>x.tokenHash&&timingSafeEqual(h,Buffer.from(x.tokenHash,'hex')));fail(me,'席位身份无效',403);return me;}
 function view(r,id,extra={}){const owner=r.seats.findIndex(x=>x.id===id),game=r.game?{phase:r.game.phase,state:publicGame(r.game.state,owner),notBefore:r.game.notBefore,actionAt:r.game.actionAt??null,actionNumber:r.game.actionNumber??null,deadline:r.game.deadline,timeoutAt:r.game.timeoutAt??null}:null;return{code:r.code,kind:r.kind,version:r.version,status:r.status,host:r.host,myId:id,seats:r.seats.map(({tokenHash,...s})=>s),serverTime:now(),game,...extra};}
 function start(r){
  r.seats=r.seats.filter(seat=>!seat.away);
  for(let i=r.seats.length-1;i>0;i--){const j=randomInt(i+1);[r.seats[i],r.seats[j]]=[r.seats[j],r.seats[i]];}
  r.game={phase:'playing',startedVersion:r.version+1,state:newGame(r.seats.map(x=>x.name),randomInt(1,0x100000000))};
  r.status='playing';clock(r);
 }
 function clock(r,previous){
  const at=now(),state=r.game.state;
  r.game.actionAt=at;
  r.game.actionNumber=(r.game.actionNumber??0)+1;
  r.game.notBefore=at+roomMotionTime(previous,state);
  r.game.deadline=r.game.notBefore+(state.phase==='race'?decisionDuration(state):60000);
  r.game.autoAt=r.game.notBefore+450;
 }
 function action(r,owner,input){const previous=r.game.state;r.game.state=act(previous,owner,input);r.game.timeoutAt=null;r.game.phase=r.game.state.phase==='finished'?'finished':'playing';if(r.game.phase==='finished'){r.status='finished';for(const seat of r.seats)seat.ready=seat.ai||seat.id===r.host;}clock(r,previous);}
 async function advance(c){const old=rooms.get(c);if(old?.status!=='playing'||now()<old.game.notBefore)return;const os=actors(old.game.state);const owner=os.find(i=>old.seats[i]?.ai||old.seats[i]?.away||old.seats[i]?.offline||now()>=old.game.deadline);if(owner===undefined||now()<old.game.autoAt)return;const r=structuredClone(old),timedOut=now()>=old.game.deadline&&!old.seats[owner].ai&&!old.seats[owner].away&&!old.seats[owner].offline;
 action(r,owner,automatic(r.game.state,owner,{timedOut:timedOut||!!r.seats[owner].offline}));if(timedOut)r.game.timeoutAt=now();r.version++;await save(r);}
 async function handle(req){try{
  const url=new URL(req.url),parts=url.pathname.split('/').filter(Boolean),[,kind,c,op]=parts;
  fail(kind==='magical-athlete'&&parts.length<=4&&(!c||valid(c)),'房间或操作不存在',404);
  let b={};if(req.method!=='GET'){fail(req.method==='POST','操作方式无效',405);fail(!req.headers.get('origin')||req.headers.get('origin')===url.origin,'不接受跨站提交',403);fail(req.headers.get('content-type')?.startsWith('application/json'),'需要JSON请求',415);const text=await req.text();fail(Buffer.byteLength(text)<8192,'请求过大',413);try{b=JSON.parse(text);}catch{fail(false,'请求格式错误');}fail(b&&typeof b==='object'&&!Array.isArray(b),'请求格式错误');}
  return await locked(c??'magical-athlete-create',async()=>{
   if(!c){fail(req.method==='POST','请选择创建房间',405);fail([...rooms.values()].filter(x=>x.status!=='closed').length<1000,'房间已满',503);const h=human(b.name,true);let code;do{code='MA'+randomBytes(4).toString('hex').toUpperCase();}while(rooms.has(code)||broken.has(code));const r={schema:1,code,kind:'magical-athlete',version:1,status:'lobby',host:h.seat.id,seats:[h.seat],game:null,receipts:[]};await save(r);return reply(view(r,h.seat.id,{token:h.token}),201);}
   fail(!broken.has(c),'存档暂时不能读取，原文件已保留',503);const old=rooms.get(c);fail(old&&old.status!=='closed'&&!old.closed,'房间不存在或已解散',404);const r=structuredClone(old);
   if(op==='join'){fail(req.method==='POST','需要提交加入请求',405);fail(r.status==='lobby'&&r.seats.length<6,'房间已开局或已满',409);const h=human(b.name,false);r.seats.push(h.seat);r.version++;await save(r);return reply(view(r,h.seat.id,{token:h.token}));}
   const me=auth(r,req);if(req.method==='GET'){fail(!op,'操作不存在',404);return reply(view(r,me.id));}
   fail(/^[\w-]{8,80}$/.test(b.requestId??''),'缺少操作标识');const key=hash(JSON.stringify([op,b])),prior=r.receipts.find(x=>x.id===b.requestId&&x.seat===me.id);if(prior){fail(key===prior.key,'操作标识已使用',409);return reply(view(r,me.id));}
   const simultaneous=op==='action'&&r.status==='playing'&&r.game.state.phase==='select'&&b.race===r.game.state.race&&Number.isSafeInteger(b.version)&&b.version>=(r.game.startedVersion??r.version)&&b.version<=r.version;
   const parallelReady=op==='ready'&&['lobby','finished'].includes(r.status)&&b.phase===r.status&&Number.isSafeInteger(b.version)&&b.version>=(r.game?.startedVersion??1)&&b.version<=r.version;
   fail(b.version===r.version||simultaneous||parallelReady,'房间已更新，请同步后再试',409);const host=()=>fail(r.host===me.id&&!me.away,'只有房主可以操作',403),lobby=()=>fail(r.status==='lobby','本局已开始',409);
   if(op==='ready'){fail(['lobby','finished'].includes(r.status)&&!me.away&&me.id!==r.host,'只有非房主玩家需要准备',409);fail(typeof b.ready==='boolean','准备状态无效');me.ready=b.ready;}
   else if(op==='add-ai'){host();lobby();fail(r.seats.length<6,'房间已满',409);const n=nextComputerNumber(r.seats);r.seats.push({id:randomBytes(12).toString('hex'),name:'电脑 '+n,ai:true,ready:true,away:false});}
   else if(op==='kick'){host();lobby();fail(b.target!==me.id&&r.seats.some(x=>x.id===b.target),'请选择其他席位');r.seats=r.seats.filter(x=>x.id!==b.target);}
   else if(op==='start'){host();lobby();fail(r.seats.length>=2&&r.seats.every(x=>x.ai||x.id===r.host||x.ready),'请至少两队参赛并等待大家准备',409);start(r);}
   else if(op==='action'){
    fail(r.status==='playing'&&!me.away,'当前不能行动',409);
    const owner=r.seats.findIndex(x=>x.id===me.id);
    fail(actors(r.game.state).includes(owner),'当前没有轮到你的选择',409);
    fail(now()>=r.game.notBefore,'正在播放上一段动作',409);fail(now()<r.game.deadline,'请等待超时托管',409);action(r,owner,b);
   }
   else if(op==='leave'){if(r.status==='lobby')r.seats=r.seats.filter(x=>x.id!==me.id);else me.away=true;const humans=r.seats.filter(x=>x.tokenHash&&!x.away);if(needsImmediateClose(r))closeVacantRoom(r);else if(r.host===me.id)r.host=humans[0]?.id??null;}
   else if(op==='resume'){fail(['playing','finished'].includes(r.status),'尚未开局',409);me.away=false;if(!r.host)r.host=me.id;}
   else if(op==='rematch'){host();fail(r.status==='finished','请先完成本局',409);r.seats=r.seats.filter(x=>!x.away);fail(r.seats.length>=2&&r.seats.every(x=>x.ai||x.id===r.host||x.ready),'请至少两队参赛并等待大家准备',409);start(r);}
   else fail(false,'操作不存在',404);
   r.version++;r.receipts=[...r.receipts,{id:b.requestId,seat:me.id,key}].slice(-64);await save(r);return reply(view(r,me.id,op==='leave'?{left:true}:{}));
  });
 }catch(e){if(e.status)return reply({error:e.message},e.status);console.error('[胡闹运动会]',e.message);return reply({error:'房间暂时不可用，请稍后同步'},503);}}
 return{handle,advance,activeCodes:()=>[...rooms.values()].filter(r=>r.status==='playing').map(r=>r.code),store:{async read(c){const r=rooms.get(c);return r?structuredClone(r):null;},async save(r,v){if(rooms.get(r.code)?.version!==v)return false;await save(r);return true;},
 async remove(code,version){if(rooms.get(code)?.version!==version)return false;await fs.rm(file(code),{force:true});rooms.delete(code);return true;}}};
}
