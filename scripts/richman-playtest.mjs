import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createRichmanRouter} from '../server/richman/server.mjs';
// Loopback-only, disposable room storage; does not load the project site, user config, or a production data directory.
const host='127.0.0.1',port=Number(process.argv[2]??4179);
if(!Number.isInteger(port)||port<0||port>65535)throw Error('Usage: node scripts/richman-playtest.mjs [port]');
const directory=path.dirname(fileURLToPath(import.meta.url)),root=await fs.realpath(path.join(directory,'../public'));
const data=await fs.mkdtemp(path.join(tmpdir(),'richman-preview-'));
const locks=new Map();
const locked=(k,fn)=>{
 const prior=locks.get(k)??Promise.resolve(),cur=prior.catch(()=>{}).then(fn);
 locks.set(k,cur);return cur.finally(()=>{if(locks.get(k)===cur)locks.delete(k);});
};
const game=await createRichmanRouter(data,{locked});
const hubUrl=new URL('../server/room-hub.mjs',import.meta.url);
const hasHub=await fs.stat(hubUrl).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;});
const emptyStore={read:async()=>null};
const hub=hasHub?await (await import(hubUrl)).createRoomHub(data,{stores:{richman:game.store,regular:emptyStore,social:emptyStore},locked,lifetime:{}}):null;
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.json':'application/json;charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{
 try{
  const origin='http://'+host+':'+server.address().port, u=new URL(req.url,origin);
  if(u.origin!==origin){res.writeHead(400).end();return;}
  if(u.pathname==='/healthz'){res.writeHead(200,{'Content-Type':'text/plain'}).end('ok');return;}
  if(u.pathname.startsWith('/api/richman')||hub&&u.pathname.startsWith('/api/room-hub/')){
   const data=[];
   if(req.method==='POST'){
    let bytes=0;
    for await(const c of req){bytes+=c.length;if(bytes>65536){res.writeHead(413).end();return;}data.push(c);}
   }
   const request=new Request(u,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(data):undefined});
   const out=hub?await hub.handle(request,game.handle):await game.handle(request);
   res.writeHead(out.status,Object.fromEntries(out.headers)).end(Buffer.from(await out.arrayBuffer()));return;
  }
  if(u.pathname.startsWith('/api/')){res.writeHead(404,{'Content-Type':'application/json'}).end(JSON.stringify({error:'本地试跑仅支持 RM 房间码，不启用站点通用房号'}));return;}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
  if(['/', '/richman', '/richman/'].includes(u.pathname)){res.writeHead(302,{Location:'/richman/index.html'}).end();return;}
  const candidate=path.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(!candidate.startsWith(root+path.sep)){res.writeHead(404).end();return;}
  const real=await fs.realpath(candidate);
  if(!real.startsWith(root+path.sep)){res.writeHead(404).end();return;}
  const stat=await fs.stat(real);if(!stat.isFile()){res.writeHead(404).end();return;}
  const body=req.method==='HEAD'?undefined:await fs.readFile(real);
  res.writeHead(200,{'Content-Type':mime[path.extname(real)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(body);
 }catch(e){res.writeHead(e.code==='ENOENT'||e.code==='ENOTDIR'?404:500).end();}
});
server.listen(port,host,()=>console.log('大富翁本地试跑：http://'+host+':'+server.address().port+'/richman/index.html'));
let running=false;
const task=setInterval(async()=>{
 if(running)return;running=true;
 try{for(const code of game.activeCodes())await locked(code,()=>game.advance(code));}
 catch(e){console.error('时钟更新：',e.message);}
 finally{running=false;}
},100);
async function shutdown(){clearInterval(task);server.close();await hub?.close();await fs.rm(data,{recursive:true,force:true});}
process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
