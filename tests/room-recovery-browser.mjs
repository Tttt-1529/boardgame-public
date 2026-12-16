// Workstation-only check with isolated data. The regular preview remains account-free.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {build} from 'esbuild';
import {createPlayerAccounts} from '../server/player-account.mjs';
import {createRoomHub,identifyRoomPath} from '../server/room-hub.mjs';
import {MemoryTableRoomStore} from '../server/table-rooms.mjs';
import {handleTableRequest} from '../server/kittens-fun.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=path.resolve(process.argv[2]??'room-recovery-evidence');
await fs.mkdir(out,{recursive:true});
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'a2-rooms-'));
const bundle=path.join(temp,'lobby.js');
const contents=[
 'import React from "react"; import{createRoot}from"react-dom/client";',
 'import {PlayerProfile} from "./app/player-profile"; import GameLobby from "./app/game-lobby"; import TableGame from "./app/table-games/play";',
 'import "./app/game-layout.css"; import "./app/globals.css"; import "./app/lobby.css";',
 'const embedded=location.pathname==="/__qa/native-embed";if(embedded)window.addEventListener("message",e=>{if(e.origin===location.origin&&e.data?.kind==="table-public-overview")window.embeddedQA=e.data.room;});',
 'createRoot(document.getElementById("root")).render(<PlayerProfile>{embedded?<TableGame game="splendor"/>:<GameLobby/>}</PlayerProfile>);',
].join('\n');
await build({absWorkingDir:root,stdin:{contents,resolveDir:root,loader:'tsx',sourcefile:'room-recovery-lobby.tsx'},outfile:bundle,
 bundle:true,format:'esm',jsx:'automatic',conditions:['style'],alias:{'@':root},define:{'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'original-shared-player-module',setup(b){b.onResolve({filter:/room-hub-client\.mjs$/},()=>({path:'/room-hub-client.mjs',external:true}));}}],
 external:['/assets/*','/lobby-art/*'],loader:{'.woff2':'file','.svg':'file','.webp':'file'}});
const jobs=new Map();
const locked=async(k,run)=>{
 const next=(jobs.get(k)??Promise.resolve()).catch(()=>{}).then(run);jobs.set(k,next);
 try{return await next;}finally{if(jobs.get(k)===next)jobs.delete(k);}
};
const store=new MemoryTableRoomStore(),read=store.read.bind(store);let temporary=null;
store.read=async code=>{
 if(code===temporary)throw Object.assign(Error('isolated room storage failure'),{code:'EIO'});
 return read(code);
};
const empty={read:async()=>null};
const accounts=createPlayerAccounts(temp,{locked});
const hub=await createRoomHub(temp,{stores:{regular:store,social:empty,richman:empty},locked});
const dispatch=request=>/\/api\/table-rooms\/(?:splendor|exploding-kittens)(?:\/|$)/.test(new URL(request.url).pathname)
 ?withRoomMembership(request,store,'table-rooms',(s,r)=>handleTableRequest(r,s)):Response.json({error:'local test only'},{status:404});
const types={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const srcPublic=path.join(root,'public')+path.sep;
const rows=[],errors=[];let origin;
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,origin);
  if(req.headers.host!==new URL(origin).host||u.origin!==origin)return res.writeHead(400).end();
  const chunks=[];if(req.method==='POST')for await(const c of req)chunks.push(c);
  const request=new Request(u,{method:req.method,headers:req.headers,...(req.method==='POST'&&{body:Buffer.concat(chunks)})});
  if(u.pathname.startsWith('/api/')){
   const result=await accounts.handle(request,hub,dispatch,identifyRoomPath(u));
   if(req.method==='POST'||u.pathname==='/api/player/session')rows.push({path:u.pathname.replace(/\/(?:SP|EK)[A-F0-9]{6}/,'/:room'),status:result.status});
   res.writeHead(result.status,Object.fromEntries(result.headers));return res.end(Buffer.from(await result.arrayBuffer()));
  }
  const protect=(u.pathname==='/'||u.pathname==='/__qa/native-embed'||['/splendor','/exploding-kittens'].includes(u.pathname)||u.pathname.endsWith('/table.html'));
  const guard=protect&&accounts.protectPage(request,u);
  if(guard){res.writeHead(guard.status,Object.fromEntries(guard.headers));return res.end();}
  if(['/splendor','/exploding-kittens'].includes(u.pathname)){
   res.writeHead(302,{Location:u.pathname+'/table.html'+u.search});return res.end();
  }
  if(u.pathname==='/'||u.pathname==='/__qa/native-embed'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
   return res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/__qa/lobby.css"><div id="root"></div><script type="module" src="/__qa/lobby.js"></script>');
  }
  const file=u.pathname==='/__qa/lobby.js'?bundle:u.pathname==='/__qa/lobby.css'?bundle.replace(/\.js$/,'.css'):path.resolve(srcPublic,'.'+decodeURIComponent(u.pathname));
  if(!file.startsWith(srcPublic)&&!file.startsWith(temp+path.sep))return res.writeHead(404).end();
  const asset=await fs.readFile(file).catch(()=>null);
  if(!asset)return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':(types[path.extname(file)]??'application/octet-stream')+(path.extname(file)==='.html'?'; charset=utf-8':''),'Cache-Control':'no-store'});
  res.end(asset);
 }catch(e){errors.push(e.name);if(!res.headersSent)res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
origin='http://127.0.0.1:'+server.address().port;
const chrome=spawn(process.env.CHROMIUM_PATH??'/usr/bin/chromium',[
 '--headless=new','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-background-networking',
 '--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(temp,'chrome'),'about:blank',
],{stdio:'ignore'});
let ws;
async function until(task,label,timeout=17000){let end=Date.now()+timeout,last;do{try{const result=await task();if(result)return result;}catch(error){last=error;}await delay(65);}while(Date.now()<end);throw Error('Timeout '+label+(last?': '+last.message:''));}
try{
 const [port,id]=(await until(()=>fs.readFile(path.join(temp,'chrome','DevToolsActivePort'),'utf8'),'local devtools')).trim().split('\n');
 ws=new WebSocket('ws://127.0.0.1:'+port+id);
 await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true});});
 let seq=0;const waiters=new Map();
 ws.onmessage=({data})=>{
  const x=JSON.parse(data),p=waiters.get(x.id);
  if(p){waiters.delete(x.id);if(x.error)p.reject(Error(x.error.message));else p.resolve(x.result);}
  if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description??x.params.exceptionDetails.text);
 };
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++seq;waiters.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));});
 async function page(width,mobile){
  const {browserContextId}=await send('Target.createBrowserContext');
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const cmd=(m,p={})=>send(m,p,sessionId);
  await cmd('Page.enable');await cmd('Runtime.enable');
  await cmd('Emulation.setDeviceMetricsOverride',{width,height:mobile?844:820,deviceScaleFactor:1,mobile});
  if(mobile)await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const evalJS=async expression=>{
   const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
   return r.result.value;
  };
  const q=sel=>'document.querySelector('+JSON.stringify(sel)+')';
  const navigate=async route=>{await cmd('Page.bringToFront');await cmd('Page.navigate',{url:origin+route});};
  async function click(sel){
   await cmd('Page.bringToFront');
   const point=await until(()=>evalJS('(()=>{const e='+q(sel)+';if(!e||e.disabled)return null;e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();for(const x of [.5,.3,.7])for(const y of [.5,.26,.74]){const pt={x:r.x+r.width*x,y:r.y+r.height*y};if(e.contains(document.elementFromPoint(pt.x,pt.y)))return pt;}return null;})()'),sel);
   if(mobile){await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point});
  }
  async function capture(name){const r=await cmd('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(out,name),Buffer.from(r.data,'base64'));}
  return {evalJS,navigate,click,capture};
 }
 async function login(p,route,name='桌游本机甲'){
  await p.navigate(route);
  await until(()=>p.evalJS('document.readyState==="complete"&&document.querySelector("#player-name")?.type==="text"'),'real player-login');
  await p.evalJS('document.querySelector("#player-name").value='+JSON.stringify(name));
  await p.click('form button[type="submit"]');
  try{await until(()=>p.evalJS('document.querySelector(".modern-game-lobby h1")?.textContent.includes('+JSON.stringify(name)+')'),'real GameLobby',8000);}catch(e){console.error(await p.evalJS('({route:location.pathname,status:document.body.innerText.slice(0,180)})'),rows,errors);throw e;}
 }
 const [desk,phone]=[await page(1180,false),await page(390,true)];
 await login(desk,'/player-login.html?next=%2F%3Fshow%3Dlobby');
 const created={};
 for(const game of ['exploding-kittens','splendor']){
  await desk.navigate('/'+game+'/table.html');
  await desk.click('#room-create');
  const identity=await until(()=>desk.evalJS(`(()=>{const current=document.querySelector('[aria-label="好友房信息"] b');const code=new URL(location.href).searchParams.get('room');return current&&code&&{code,number:current.textContent,originalSeat:document.querySelector('[data-room-seat]')?.dataset.roomSeat};})()`),game+' native room and seat');
  assert(/^\d{6,9}$/.test(identity.number));assert(identity.originalSeat);
  created[game]=identity;
 }
 temporary=created.splendor.code;
 await login(phone,'/player-login.html');
 const healthy='[aria-label="我的房间"] a[href^="/exploding-kittens?"]',restored='[aria-label="我的房间"] a[href^="/splendor?"]';
 const layout='document.documentElement.scrollWidth===390&&window.innerWidth===390';
 await until(()=>phone.evalJS(`document.querySelector(${JSON.stringify(healthy)})&&document.querySelector('.lobby-room-recovery')?.innerText.includes('原席位保留')&&${layout}`),'healthy table and recovery notice on phone');
 assert.equal(await phone.evalJS('document.querySelectorAll('+JSON.stringify(restored)+').length'),0);
 await phone.capture('大厅-坏一桌好一桌.png');
 const countBefore=rows.filter(x=>x.path==='/api/player/session'&&x.status===200).length;
 await phone.click('.lobby-room-recovery button');
 await until(()=>rows.filter(x=>x.path==='/api/player/session'&&x.status===200).length>countBefore,'manual retry through original account route during fault');
 await until(()=>phone.evalJS('!document.querySelector(".lobby-room-recovery button")?.disabled'),'bounded retry returns');
 temporary=null;
 await phone.click('.lobby-room-recovery button');
 await until(()=>phone.evalJS(`document.querySelector(${JSON.stringify(restored)})&&!document.querySelector('.lobby-room-recovery')`),'restored original lobby link');
 await phone.capture('大厅-重试恢复两桌.png');
 await phone.click(restored);
 const original=created.splendor;
 await until(()=>phone.evalJS(`new URL(location.href).searchParams.get('room')===${JSON.stringify(original.code)}&&document.querySelector('[aria-label="好友房信息"] b')?.textContent===${JSON.stringify(original.number)}&&document.querySelector('[data-room-seat="${original.originalSeat}"]')?.textContent.includes('房主 · 你')`),'native table, original room number and host seat');
 assert.equal(await phone.evalJS('document.querySelectorAll("[data-room-seat]").length'),1);
 await phone.capture('大厅回房-原房主席位.png');
 const count=p=>rows.filter(x=>x.path===p);
 assert.equal(count('/api/table-rooms/splendor').length,1);
 assert.equal(count('/api/table-rooms/exploding-kittens').length,1);
 assert(!rows.some(x=>x.path.endsWith('/join')));
 const privacyPicker='select[aria-label="观战权限"]';
 await until(()=>phone.evalJS('Boolean(document.querySelector('+JSON.stringify(privacyPicker)+'))'),'real host policy control');
 await phone.evalJS(`(()=>{const m=document.querySelector(${JSON.stringify(privacyPicker)});m.value='blind';m.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await until(()=>phone.evalJS('document.querySelector(".audience-panel .audience-status")?.textContent.includes("仅公开内容")'),'host opted in to blind mode');
 await phone.click('#room-add-ai');
 await phone.click('#room-start');
 await until(()=>phone.evalJS('Boolean(document.querySelector(".guild-panel"))&&document.querySelector(".audience-panel .audience-status")?.textContent.includes("仅公开内容")'),'playing table still displays its privacy mode');
 const observer=await page(1180,false);
 await login(observer,'/player-login.html?next=%2F%3Fshow%3Dlobby','桌游本机观众');
 await observer.evalJS(`(()=>{const box=document.querySelector('#home-room-code');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(box,${JSON.stringify(original.number)});box.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await observer.click('.lobby-room-entry button');
 await until(()=>observer.evalJS(`location.pathname==='/room-watch.html'&&new URL(location.href).searchParams.get('room')===${JSON.stringify(original.number)}&&document.querySelector('.watch-visibility')?.textContent.includes('仅公开内容')&&document.querySelectorAll('.watch-player').length===2`),'native spectator landing, same room and explicit blind mode');
 assert.equal(await observer.evalJS('Boolean(document.querySelector(".watch-player .watch-role,.watch-player .watch-card-list"))'),false);
 await observer.capture('原观战席-仅公开内容.png');
 // Restore via the actual React shell and its actual same-origin table iframe.
 temporary=original.code;
 await phone.navigate('/__qa/native-embed?room='+original.code);
 await until(()=>phone.evalJS('document.querySelector(".pg-error button")?.textContent==="重试原席位"'),'outer shell keeps a bounded original-seat retry');
 assert.equal(await phone.evalJS('Boolean(document.querySelector("iframe.table-game-frame"))'),false);
 temporary=null;
 await phone.click('.pg-error button');
 await until(()=>phone.evalJS(`(()=>{const f=document.querySelector('iframe.table-game-frame'),v=window.embeddedQA;return f?.contentDocument?.querySelector('.guild-panel')&&v?.code===${JSON.stringify(original.code)}&&v.game.players.length===2;})()`),'same room through original embedded shell');
 const sanitized=await phone.evalJS(`(()=>{const v=window.embeddedQA;return !('token' in v)&&!('pending' in v.game)&&!('deck' in v.game)&&v.game.players.every(p=>!('hand' in p)&&!('reserved' in p)&&Number.isSafeInteger(p.reservedCount));})()`);
 assert.equal(sanitized,true);
 await phone.capture('嵌入原牌桌-保留房间与席位.png');
 assert.deepEqual(errors,[]);
 const result={browserViewports:[1180,390],genuineLogin:true,realLobbyComponent:true,originalTables:2,healthyDuringFailure:true,manualRetries:2,returnedToSameRoomSeat:true,noDuplicateJoinForReturningPlayer:true,explicitBlindModeHostAndWatcher:true,originalEmbeddedShellRetry:true,sanitizedOverview:true,noPageErrors:true,requests:rows};
 await fs.writeFile(path.join(out,'room-account-browser.json'),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result,null,2));
}finally{
 ws?.close();chrome.kill();
 await new Promise(resolve=>server.close(resolve));await hub.close();accounts.close();
 await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
