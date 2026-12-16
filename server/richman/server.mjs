import {nextComputerNumber} from '../computer-numbers.mjs';
import {closeVacantRoom,needsImmediateClose} from '../room-close.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import {richmanSeatStatus} from '../../public/richman/next/room-seating.mjs';
import * as legacy from '../../public/richman/engine.mjs';
import * as city from '../../public/richman/next/engine.mjs';
import { VERSION,PLAYERS as CITY_PLAYERS,MAPS as CITY_MAPS,MODES as CITY_MODES } from '../../public/richman/next/catalog.mjs';
import {MAPS,CHARACTERS} from '../../public/richman/data.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex'),clone=x=>structuredClone(x);
const fail=(condition,message,status=400)=>{if(!condition)throw Object.assign(Error(message),{status});};
const response=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
const safeName=x=>String(x??'玩家').normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||'玩家';
function mutex(){const jobs=new Map();return(key,work)=>{const prior=jobs.get(key)??Promise.resolve(),job=prior.catch(()=>{}).then(work);jobs.set(key,job);return job.finally(()=>{if(jobs.get(key)===job)jobs.delete(key);});};}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const engineFor=r=>r.engine===VERSION?city:legacy;
const validMap=(r,id)=>r.engine===VERSION?Object.hasOwn(CITY_MAPS,id):MAPS.some(m=>m.id===id);
const validMode=(r,id)=>r.engine===VERSION?Object.hasOwn(CITY_MODES,id):['free','snatch','challenge'].includes(id);
function settings(input={},r={}){fail(input&&typeof input==='object'&&!Array.isArray(input),'设置无效');const out={};for(const key of ['initial','limit','priceDays','talents','turnSeconds','difficulty','lord','teams',...(r.engine===VERSION?['deposit','cards','campaign','market','junction']:[])])if(input[key]!==undefined)out[key]=input[key];
 const g=engineFor(r).createGame({seats:[{id:'test0',name:'A'},{id:'test1',name:'B'}],settings:out});fail(typeof g.settings.talents==='boolean'&&(r.engine===VERSION?['solo','pairs','coop']:['solo','pairs']).includes(g.settings.teams),'设置无效');return g.settings;}

/** Uses the host's existing per-room mutex and clock; creates no timer or worker. */
export async function createRichmanRouter(dataDir,{locked=mutex(),now=()=>Date.now()}={}){
 const directory=path.join(dataDir,'richman'),rooms=new Map(),broken=new Set();
 try{for(const file of await fs.readdir(directory)){if(!/^RM[A-F0-9]{8}\.json$/.test(file))continue;try{const bytes=await fs.readFile(path.join(directory,file));fail(bytes.length<2_000_000,'存档过大');const r=JSON.parse(bytes);fail(r.schema===1&&r.code+'.json'===file&&Array.isArray(r.seats),'存档格式错误');if(r.game)engineFor(r).assertState(r.game);rooms.set(r.code,r);}catch(e){broken.add(file.slice(0,-5));console.error('[大富翁存档] '+file+' 无法载入；原文件保留');}}}catch(e){if(e.code!=='ENOENT')throw e;}
 async function save(r){await fs.mkdir(directory,{recursive:true});const filename=path.join(directory,r.code+'.json'),temp=filename+'.'+randomBytes(6).toString('hex')+'.tmp';await fs.writeFile(temp,JSON.stringify(r),{flag:'wx'});try{await fs.rename(temp,filename);}catch(e){await fs.unlink(temp).catch(()=>{});throw e;}rooms.set(r.code,r);}
 function auth(r,request){const raw=request.headers.get('authorization')?.match(/^Bearer ((?:[a-f0-9]{48}|[a-f0-9]{64}))$/)?.[1]??'',digest=hash(raw),seat=r.seats.find(p=>p.tokenHash&&timingSafeEqual(Buffer.from(p.tokenHash),Buffer.from(digest)));fail(seat,'无法访问这个席位，请使用原浏览器或重新加入',403);return seat;}
 function view(r,myId){return{code:r.code,version:r.version,myId,host:r.host,status:r.status,mapId:r.mapId,mode:r.mode,engine:r.engine??'legacy',settings:r.settings,serverTime:now(),seats:r.seats.map(({tokenHash,...p})=>p),game:r.game?engineFor(r).viewFor(r.game,myId):null};}
 function wake(r){r.nextAIAt=now()+650;}
 async function handle(request){try{const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),code=parts[2],op=parts[3]??'';fail(parts[0]==='api'&&parts[1]==='richman'&&parts.length<=4,'没有这个接口',404);fail(['GET','POST'].includes(request.method),'不支持的方法',405);
  let b={};if(request.method==='POST'){const origin=request.headers.get('origin');fail(!origin||origin===url.origin,'来源不匹配',403);fail(request.headers.get('content-type')?.includes('application/json'),'需要JSON请求',415);const raw=await request.text();fail(Buffer.byteLength(raw)<65536,'请求过大',413);try{b=JSON.parse(raw);}catch{fail(false,'无效JSON');}fail(b&&typeof b==='object'&&!Array.isArray(b),'请求无效');}
  return await locked(code??'richman-create',async()=>{
   if(!code){fail(request.method==='POST','没有这个接口',404);fail(rooms.size<2000,'房间数量已达上限',503);const token=randomBytes(24).toString('hex'),id='u'+randomBytes(6).toString('hex'),code='RM'+randomBytes(4).toString('hex').toUpperCase();fail(b.engine===undefined||b.engine===VERSION,'未知客户端版本');const activeEngine=b.engine===VERSION?VERSION:'legacy';const kind={engine:activeEngine},mapId=b.mapId??(activeEngine===VERSION?'harbor':'knight'),mode=b.mode??'free';fail(validMap(kind,mapId),'地图无效');fail(validMode(kind,mode),'比赛模式无效');const avatar=Number.isInteger(b.avatar)&&b.avatar>=0&&b.avatar<(activeEngine===VERSION?CITY_PLAYERS.length:16)?b.avatar:0;const r={schema:1,code,version:1,createdAt:now(),status:'lobby',host:id,engine:activeEngine,mapId,mode,settings:settings(b.settings,kind),seats:[{id,name:safeName(b.name),avatar,ai:false,away:false,ready:true,tokenHash:hash(token)}],game:null,receipts:[],nextAIAt:0};await save(r);return response({...view(r,id),token},201);}
   fail(/^RM[A-F0-9]{8}$/.test(code),'房间码无效',404);fail(!broken.has(code),'此房间存档需要主机检查，原存档已保留',503);const old=rooms.get(code);fail(old&&old.status!=='closed','房间不存在或已经解散',404);
   if(op==='join'){fail(request.method==='POST','不支持的方法',405);fail(old.status==='lobby'&&old.seats.length<4,'房间已开始或已满',409);const r=clone(old),token=randomBytes(24).toString('hex'),id='u'+randomBytes(6).toString('hex');r.seats.push({id,name:safeName(b.name),avatar:Number.isInteger(b.avatar)&&b.avatar>=0&&b.avatar<(r.engine===VERSION?CITY_PLAYERS.length:16)?b.avatar:r.seats.length,ai:false,away:false,ready:false,tokenHash:hash(token)});r.version++;await save(r);return response({...view(r,id),token});}
   const seat=auth(old,request);if(request.method==='GET'){fail(!op,'没有这个接口',404);return response(view(old,seat.id));}
   fail(/^[\w-]{8,80}$/.test(b.requestId??''),'缺少请求标识');const digest=hash(JSON.stringify({op,body:b})),receipt=old.receipts.find(x=>x.id===b.requestId&&x.seat===seat.id);if(receipt){fail(receipt.digest===digest,'请求标识已用于不同操作',409);return response(view(old,seat.id));}const selfMembership=['leave','resume','ready','avatar'].includes(op);fail(b.version===old.version||(selfMembership&&Number.isSafeInteger(b.version)&&b.version>0&&b.version<=old.version),'房间已更新，请再试一次',409);
   const r=clone(old),me=r.seats.find(s=>s.id===seat.id),host=r.host===me.id;const lobby=()=>fail(r.status==='lobby','对局已经开始',409),hostOnly=()=>fail(host,'只有房主可执行',403);
   if(op==='configure'){hostOnly();lobby();if(b.mapId!==undefined){fail(validMap(r,b.mapId),'地图无效');r.mapId=b.mapId;}if(b.mode!==undefined){fail(validMode(r,b.mode),'模式无效');r.mode=b.mode;}if(b.settings!==undefined)r.settings=settings({...r.settings,...b.settings},r);for(const s of r.seats)if(!s.ai&&s.id!==r.host)s.ready=false;}
   else if(op==='avatar'){lobby();fail(Number.isInteger(b.avatar)&&b.avatar>=0&&b.avatar<(r.engine===VERSION?CITY_PLAYERS.length:CHARACTERS.length),'角色无效');me.avatar=b.avatar;}
   else if(op==='add-ai'){hostOnly();lobby();fail(r.seats.length<4,'房间已满',409);r.seats.push({id:'ai'+randomBytes(5).toString('hex'),name:'电脑 '+nextComputerNumber(r.seats),avatar:randomInt(r.engine===VERSION?CITY_PLAYERS.length:16),ai:true,away:false,ready:true});}
   else if(op==='kick'){hostOnly();lobby();fail(b.target!==me.id&&r.seats.some(p=>p.id===b.target),'玩家无效');r.seats=r.seats.filter(p=>p.id!==b.target);}
   else if(op==='ready'){fail((r.status==='lobby'||r.game?.phase==='finished')&&!me.away&&!host,'只有非房主玩家需要准备',409);fail(typeof b.ready==='boolean','准备状态无效');me.ready=b.ready;}
   else if(op==='start'||op==='rematch'){hostOnly();if(op==='start')lobby();else{fail(r.game?.phase==='finished','请先结束本局',409);r.seats=r.seats.filter(p=>!p.away);}fail(richmanSeatStatus(r,{version:VERSION}).canLaunch,'等待其他玩家准备',409);r.seats=shuffle(r.seats);r.game=engineFor(r).createGame({seats:r.seats,mapId:r.mapId,mode:r.mode,settings:r.settings,seed:randomInt(1,0xffffffff),now:now()});for(const p of r.seats)p.ready=p.ai||p.id===r.host;r.status='playing';wake(r);}
   else if(op==='action'){fail(r.game?.phase==='playing'&&!me.away,'当前席位无法行动',409);r.game=engineFor(r).act(r.game,me.id,b.action,now());wake(r);}
   else if(op==='leave'){if(r.status==='lobby')r.seats=r.seats.filter(p=>p.id!==me.id);else me.away=true;const humans=r.seats.filter(p=>p.tokenHash&&!p.away);if(needsImmediateClose(r))closeVacantRoom(r);else if(host)r.host=humans[0]?.id??null;wake(r);}
   else if(op==='resume'){fail(['playing','finished'].includes(r.status)&&!me.ai,'无法接回此席位',409);me.away=false;if(!r.host)r.host=me.id;wake(r);}
   else fail(false,'没有这个接口',404);
   r.version++;r.receipts.push({id:b.requestId,seat:me.id,digest});r.receipts=r.receipts.slice(-80);await save(r);return response(view(r,me.id));
  });
 }catch(e){if(e.status)return response({error:e.message},e.status);console.error('[大富翁请求]',e.code??e.message);return response({error:'保存或处理失败，房间进度已保留，请稍后重试'},500);}}
 async function advance(code){const original=rooms.get(code);if(!original||original.status!=='playing'||original.game?.phase!=='playing')return;const r=clone(original),g=r.game,n=now(),engine=engineFor(r);if(g.motion){if(n<g.motion.end)return;r.game=engine.tick(g,n);wake(r);}else{const id=engine.actorId(g),s=r.seats.find(s=>s.id===id),auto=id==='lord'||s?.ai||s?.away||s?.offline;const expired=g.deadline>0&&n>=g.deadline;if(!expired&&(!auto||n<r.nextAIAt))return;const humanArcade=r.engine===VERSION&&s&&!s.ai&&g.pending?.kind==='arcade';const action=humanArcade?engine.legalActions(g,id).find(a=>a.type==='arcade'&&a.key==='cashout'):engine.botAction(g,id);if(!action)return;r.game=engine.act(g,id,action,n);wake(r);}r.version++;await save(r);}
 return{store:{async read(code){return rooms.has(code)?clone(rooms.get(code)):null;},async save(r,expected){if(rooms.get(r.code)?.version!==expected)return false;await save(r);return true;},
 async remove(code,version){if(rooms.get(code)?.version!==version)return false;await fs.rm(path.join(directory,code+'.json'),{force:true});rooms.delete(code);return true;}},handle,advance,activeCodes:()=>[...rooms.values()].filter(r=>r.status==='playing'&&r.game?.phase==='playing').map(r=>r.code),close:()=>{},directory};
}
