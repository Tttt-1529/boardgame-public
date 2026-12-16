import http from 'node:http';
import {spawn} from 'node:child_process';
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomBytes,randomInt} from 'node:crypto';
import {createGame,apply,legalActions,publicGame,pickBot} from './public/glaze-studio/engine.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url));
const CODE='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const TOKEN=()=>randomBytes(24).toString('base64url');
const fail=(status,msg)=>Object.assign(new Error(msg),{status});
const own=(val)=>typeof val==='string'?val.normalize('NFC').trim().slice(0,18):'';
const asset=new Map([
 ['/',['public/lobby.html','text/html']],['/glaze-studio',['public/glaze-studio/index.html','text/html']],
 ['/glaze-studio/',['public/glaze-studio/index.html','text/html']],['/glaze-studio/index.html',['public/glaze-studio/index.html','text/html']],
 ['/glaze-studio/app.mjs',['public/glaze-studio/app.mjs','text/javascript']],['/glaze-studio/engine.mjs',['public/glaze-studio/engine.mjs','text/javascript']],
 ['/glaze-studio/room-snapshot-gate.mjs',['../../../../shared/room-snapshot-gate.mjs','text/javascript']],
 ['/glaze-studio/style.css',['public/glaze-studio/style.css','text/css']],['/glaze-studio/cover.svg',['public/glaze-studio/cover.svg','image/svg+xml']]
]);
export async function createServer({stateDir=null,botDelay=360}={}){
 const rooms=new Map(), timers=new Map();let persists=Promise.resolve(),closed=false;
 if(stateDir){
 await mkdir(stateDir,{recursive:true});
 try{const list=JSON.parse(await readFile(path.join(stateDir,'rooms.json'),'utf8'));for(const r of list){if(Date.now()-r.touched<86400000)rooms.set(r.code,r);}}catch(e){if(e.code!=='ENOENT')throw e;}
 }
 function checkpoint(){
  if(!stateDir)return Promise.resolve();
  const snap=JSON.stringify([...rooms.values()]);
  persists=persists.catch(()=>{}).then(async()=>{const to=path.join(stateDir,'rooms.json');await writeFile(to+'.next',snap,{mode:0o600});await rename(to+'.next',to);});
  return persists;
 }
 function update(r){r.revision++;r.touched=Date.now();return checkpoint();}
 function makeCode(){let code='';do{code='';for(let i=0;i<6;i++)code+=CODE[randomInt(CODE.length)];}while(rooms.has(code));return code;}
 function readyBot(name){return{name,bot:true,ready:true,again:true};}
 function lookup(code){const r=rooms.get(code);if(!r)throw fail(404,'找不到该房间');return r;}
 function identify(r,token){const idx=r.players.findIndex(p=>!p.bot&&p.token===token);if(idx<0)throw fail(401,'请先通过房间加入');return idx;}
 function view(r,idx){
  return{code:r.code,seat:idx,host:idx===0,mode:r.mode,botLevel:r.botLevel||'standard',variant:r.variant||'color',firstSeat:r.firstSeat??0,revision:r.revision,match:r.match,capacity:r.capacity,
  players:r.players.map(({token,...p},i)=>({...p,seat:i})),game:publicGame(r.game),
  legal:r.game?legalActions(r.game,idx):[],waiting:!r.game};
 }
 function start(r,first=r.firstSeat??0){r.firstSeat=first;r.match++;r.game=createGame(r.players.map(p=>p.name),randomInt(0,0x100000000),first,r.variant||'color');for(const p of r.players)p.again=p.bot;}
 function pendingBot(r){
  if(r.game?.phase!=='playing')return -1;
  return r.players.findIndex((p,seat)=>p.bot&&legalActions(r.game,seat).length>0);
 }
 function schedule(r){
  if(closed||timers.has(r.code)||pendingBot(r)<0)return;
  const timer=setTimeout(async()=>{timers.delete(r.code);if(closed)return;const seat=pendingBot(r);
   if(seat<0)return;const action=pickBot(r.game,r.botLevel||'standard',seat);
   if(!action)return;try{apply(r.game,seat,action);await update(r);}catch(e){console.error('bot update:',e.message);}schedule(r);
  },botDelay);
  timer.unref();timers.set(r.code,timer);
 }
 function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj));}
 async function payload(req){
 if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'请求格式不正确');
 const chunks=[];let n=0;for await(const b of req){n+=b.length;if(n>4096)throw fail(413,'请求过长');chunks.push(b);}const raw=Buffer.concat(chunks).toString('utf8');
 try{const x=JSON.parse(raw);if(!x||typeof x!=='object'||Array.isArray(x))throw 0;return x;}catch{throw fail(400,'请求内容无效');}
 }
 async function handle(req,res){
 const u=new URL(req.url,'http://localhost');
 if(!u.pathname.startsWith('/api/')){
 const entry=asset.get(u.pathname);if(!entry||!['GET','HEAD'].includes(req.method))throw fail(404,'页面不存在');
 const body=await readFile(path.join(HERE,entry[0]));res.writeHead(200,{'Content-Type':entry[1]+'; charset=utf-8','Content-Length':body.length,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(req.method==='HEAD'?undefined:body);return;
 }
 const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):null;
 if(req.method==='POST'&&req.headers.origin){let origin;try{origin=new URL(req.headers.origin).host;}catch{throw fail(403,'只能从同一站点操作');}if(origin!==req.headers.host)throw fail(403,'只能从同一站点操作');}
 if(req.method==='POST'&&u.pathname==='/api/glaze-studio/rooms'){
 const data=await payload(req),name=own(data.name);if(!name)throw fail(400,'请输入昵称');
 if(!['solo','friends'].includes(data.mode)||![2,3,4].includes(data.capacity))throw fail(400,'请选择开桌方式和席位数');
 for(const [key,r] of rooms)if(Date.now()-r.touched>86400000&&!timers.has(key))rooms.delete(key);
 if(rooms.size>=256)throw fail(503,'这台试玩机的房间已满');
 if(data.variant!==undefined&&!['color','gray'].includes(data.variant))throw fail(400,'请正确选择墙面');
 if(data.botLevel!==undefined&&!['standard','planner'].includes(data.botLevel))throw fail(400,'不支持该人机思路');
 const code=makeCode(),r={code,mode:data.mode,variant:data.variant||'color',botLevel:data.botLevel||'standard',capacity:data.capacity,players:[{name,token:TOKEN(),bot:false,ready:true,again:false}],revision:0,match:0,touched:Date.now(),game:null};
 if(r.mode==='solo'){for(let i=1;i<r.capacity;i++)r.players.push(readyBot('电脑席 '+i));start(r);}
 rooms.set(code,r);await update(r);schedule(r);return json(res,201,{token:r.players[0].token,...view(r,0)});
 }
 const seg=u.pathname.match(/^\/api\/glaze-studio\/rooms\/([A-Z2-9]{6})(?:\/(join|ready|start|act|again))?$/);
 if(!seg)throw fail(404,'接口不存在');
 const r=lookup(seg[1]),op=seg[2];
 if(req.method==='GET'&&!op){return json(res,200,view(r,identify(r,token)));}
 if(req.method!=='POST'||!op)throw fail(405,'操作方式不支持');
 const data=await payload(req);let idx;
 if(op==='join'){
 if(r.game||r.players.length>=r.capacity)throw fail(409,'房间已满或比赛已开始');
 const name=own(data.name);if(!name)throw fail(400,'请输入昵称');
 if(r.players.some(p=>p.name===name))throw fail(409,'房间里有同名玩家，请换一个昵称');
 idx=r.players.length;r.players.push({name,token:TOKEN(),bot:false,ready:false,again:false});await update(r);
 return json(res,200,{token:r.players[idx].token,...view(r,idx)});
 }
 idx=identify(r,token);
 if(op==='again'){if(!Number.isSafeInteger(data.match)||data.match!==r.match)throw fail(409,'所在局次已更新，请查看新局');}
 else if(!Number.isSafeInteger(data.revision)||data.revision!==r.revision){
  const concurrent=op==='act'&&Number.isSafeInteger(data.revision)&&data.revision<r.revision&&data.match===r.match&&data.round===r.game?.round&&r.game?.stage==='tiling'&&data.action?.kind==='wall';
  if(!concurrent)throw fail(409,'牌桌刚更新，请再操作一次');
 }
 if(op==='ready'){
 if(r.game||idx===0||typeof data.ready!=='boolean')throw fail(409,'现在无法更改准备状态');
 r.players[idx].ready=data.ready;
 }else if(op==='start'){
 if(idx!==0||r.game||r.players.length<2||!r.players.every(p=>p.ready))throw fail(409,'请等至少两位玩家就座并准备');if(!Number.isInteger(data.firstSeat)||data.firstSeat<0||data.firstSeat>=r.players.length)throw fail(400,'请选择有效先手座位');start(r,data.firstSeat);
 }else if(op==='act'){
 if(r.game?.phase!=='playing')throw fail(409,'现在没有进行中的比赛');
 try{apply(r.game,idx,data.action);}catch(e){throw fail(409,e.message);}
 }else if(op==='again'){
 if(r.game?.phase!=='finished'||typeof data.ready!=='boolean')throw fail(409,'请等本局结算');
 r.players[idx].again=data.ready;if(r.players.every(p=>p.again))start(r);
 }
 await update(r);schedule(r);return json(res,200,view(r,idx));
 }
 const server=http.createServer((req,res)=>handle(req,res).catch(e=>{if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'试玩服务器暂不可用'});if(!e.status)console.error(e);}));
 server.on('close',()=>{closed=true;for(const t of timers.values())clearTimeout(t);timers.clear();});
 for(const r of rooms.values())schedule(r);
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const port=Number(process.argv[2]||4261),stateDir=process.env.GLAZE_STUDIO_STATE_DIR||path.join(HERE,'.glaze-studio-state');
 const server=await createServer({stateDir});server.listen(port,'127.0.0.1',()=>{const url='http://127.0.0.1:'+server.address().port+'/';console.log('试玩大厅 '+url);if(process.platform==='win32'&&process.argv.includes('--open')){const browser=spawn('explorer.exe',[url],{detached:true,stdio:'ignore'});browser.on('error',()=>console.log('请在浏览器手动打开 '+url));browser.unref();}});
}
