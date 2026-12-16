import {createServer} from 'node:http';
import {mkdir,readFile,writeFile,rename,stat} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Readable} from 'node:stream';
import {handleGearstampDispatch} from './gearstamp-dispatch-api.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const website=resolve(here,'../public/gearstamp-dispatch');
const MIME={html:'text/html',mjs:'application/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json'};
const allowed=new Set(['index.html','engine.mjs','app.mjs','style.css','cover.svg','felt.svg','emblem.svg','catalog.json']);
const LIFE=86400000;
export async function nodeStore(dir){
 await mkdir(dir,{recursive:true});const p=join(dir,'gearstamp-dispatch-rooms.json');
 let disk={};
 try{if((await stat(p)).size>9_000_000)throw Error('保存文件过大');disk=JSON.parse(await readFile(p,'utf-8'));}
 catch(e){if(e.code!=='ENOENT')throw e;}
 let pending=Promise.resolve();
 const transact=fn=>{
  const next=pending.catch(()=>{}).then(async()=>{
   const list=structuredClone(disk),res=fn(list);if(!res)return false;
   const temp=p+'.next';await writeFile(temp,JSON.stringify(list),{mode:0o600});await rename(temp,p);disk=list;return true;
  });pending=next;return next;
 };
 return {
  read:async(code,now)=>disk[code]?.at>now-LIFE?structuredClone(disk[code].room):null,
  create:(r,now)=>transact(list=>{
   for(const c of Object.keys(list))if(list[c].at<=now-LIFE)delete list[c];
   if(list[r.code]||Object.keys(list).length>=128)return false;list[r.code]={at:now,room:r};return true;
  }),
  save:(r,expected,now)=>transact(list=>{
   if(list[r.code]?.room.rev!==expected||list[r.code].at<=now-LIFE)return false;
   list[r.code]={at:now,room:r};return true;
  })
 };
}
export async function createGearstampDispatchServer({dir=process.env.GEARSTAMP_DISPATCH_STATE_DIR??resolve(here,'../.wrangler/gearstamp-dispatch-local'),seedValue}={}){
 const st=await nodeStore(dir);
 return createServer(async (req,res)=>{
  try{
   const u=new URL(req.url,'http://'+req.headers.host);
   if(u.pathname==='/'){res.writeHead(302,{Location:'/gearstamp-dispatch/'});res.end();return;}
   if(u.pathname.startsWith('/api/gearstamp-dispatch/')){
    const r=await handleGearstampDispatch(new Request(u,{method:req.method,headers:req.headers,...(!['HEAD','GET'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})}),st,{seedValue});
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;
   }
   const f=u.pathname.match(/^\/gearstamp-dispatch\/(.*)$/)?.[1]||'index.html';
   if(!u.pathname.startsWith('/gearstamp-dispatch/')||!allowed.has(f)||!['HEAD','GET'].includes(req.method)){res.writeHead(404);res.end('找不到页面');return;}
   const b=await readFile(join(website,f));
   res.writeHead(200,{'Content-Type':MIME[f.split('.').pop()]+'; charset=utf-8','Content-Length':b.length,
     'Content-Security-Policy':"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:b);
  }catch{res.writeHead(500);res.end('游戏暂不可用');}
 });
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const port=Number(process.argv[2]??4307);const srv=await createGearstampDispatchServer();
 srv.listen(port,'127.0.0.1',()=>console.log('齿印巡厂 http://127.0.0.1:'+srv.address().port+'/gearstamp-dispatch/'));
}
