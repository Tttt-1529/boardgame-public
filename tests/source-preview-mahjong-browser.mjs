import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import {startSourcePreview} from '../scripts/preview-source.mjs';

const artifacts=process.argv[2];

assert(artifacts,'Provide an output folder for screenshots and QA record.');
await fs.mkdir(artifacts,{recursive:true});
const built=process.argv[3];assert(built,'Pass the built Sichuan Mahjong frontend folder.');
const {server,url}=await startSourcePreview({port:0,mahjongFrontendDir:built});
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'board-a2-browser-'));
const chrome=spawn(process.env.CHROMIUM_PATH??'/usr/bin/chromium',[
 '--headless=new','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-webgl','--no-first-run','--no-default-browser-check','--disable-background-networking',
 '--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'about:blank',
],{stdio:['ignore','ignore','pipe']});
let chromeError='',socket;
chrome.stderr.on('data',d=>chromeError=(chromeError+d).slice(-4000));
const log={viewport:[{w:1180,h:820},{w:390,h:844}],pageErrors:[],status:{},observations:[]};
function okay(description){console.log('OK',description);log.observations.push(description);}
async function until(action,label,timeout=16000){
 const end=Date.now()+timeout;
 let last;
 while(Date.now()<end){
  try{const value=await action();if(value)return value;}catch(error){last=error;}
  await delay(80);
 }
 throw Error('Timeout: '+label+(last?' ('+last.message+')':''));
}

try{
 const [port,id]=(await until(()=>fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8'),'Chromium DevTools')).trim().split('\n');
 socket=new WebSocket('ws://127.0.0.1:'+port+id);
 await new Promise((res,rej)=>{socket.addEventListener('open',res,{once:true});socket.addEventListener('error',rej,{once:true});});
 const pending=new Map(),resources=new Map();let seq=0;
 socket.addEventListener('message',({data})=>{
  const r=JSON.parse(data);
  if(r.id){const p=pending.get(r.id);if(p){pending.delete(r.id);if(r.error)p.reject(Error(JSON.stringify(r.error)));else p.resolve(r.result);}}
  if(r.method==='Network.requestWillBeSent'&&new URL(r.params.request.url).pathname.endsWith('/action')&&r.params.request.postData){
   const a=JSON.parse(r.params.request.postData).action;
   if(a)(log.actions??=[]).push(a);
  }
  if(r.method==='Network.responseReceived'){
   const http=r.params.response, address=new URL(http.url);
   if(address.origin===url&&!address.pathname.startsWith('/api/')){
    const size=Object.entries(http.headers).find(([k])=>k.toLowerCase()==='content-length')?.[1];
    resources.set(address.pathname,{status:http.status,bytes:Number(size)||0});
   }
   if(http.status>=400)(log.resourceWarnings??=[]).push({status:http.status,path:address.pathname});
  }
  if(r.method==='Runtime.exceptionThrown')log.pageErrors.push(r.params.exceptionDetails.text);
 });
 const cmd=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
 });
 async function page(width,height,mobile,reduced=false){
  const {browserContextId}=await cmd('Target.createBrowserContext',{});
  const {targetId}=await cmd('Target.createTarget',{url:'about:blank',browserContextId,width,height});
  const {sessionId:s}=await cmd('Target.attachToTarget',{targetId,flatten:true});
  const call=(m,p)=>cmd(m,p,s);
  await call('Network.enable',{});
  await call('Runtime.enable',{});
  await call('Page.enable',{});
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  if(reduced)await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const evaluate=async expression=>{
   const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
   if(r.exceptionDetails)throw Error(r.exceptionDetails.text);
   return r.result.value;
  };
  const query=sel=>'document.querySelector('+JSON.stringify(sel)+')';
  const locate=sel=>until(()=>evaluate('Boolean('+query(sel)+')'),sel);
  const navigate=async suffix=>{await call('Page.navigate',{url:url+suffix});};
  const fill=async(sel,value)=>{await locate(sel);await evaluate(query(sel)+'.value='+JSON.stringify(value));};
  async function click(sel){
   await locate(sel);
   const p=await evaluate('(()=>{const e='+query(sel)+';e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();for(const dy of [.5,.33,.68,.18,.84])for(const dx of [.5,.24,.76,.12,.88]){const x=r.x+r.width*dx,y=r.y+r.height*dy;if(e.contains(document.elementFromPoint(x,y)))return {x,y};}return null})()');
   assert(p,'real control is visible and clickable: '+sel);
   if(mobile){
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
    await delay(42);
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});
   }
  }
  async function capture(name){
   const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
   await fs.writeFile(path.join(artifacts,name),Buffer.from(data,'base64'));
  }
  return {navigate,query,locate,click,fill,evaluate,capture,call};
 }



 const names=['海岬','山麓','青竹','晨星'];
 const pages=await Promise.all(names.map((_,i)=>page(i===1?390:1180,i===1?844:820,i===1)));
 async function button(p,label,scope='body'){
  await p.call('Page.bringToFront',{});
  const mark='button[data-test-choice]';
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(scope+' button')})].find(x=>!x.matches(":disabled")&&x.textContent.trim().startsWith(${JSON.stringify(label)}));if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`),'native button '+label,18000);
  await p.click(mark);
 }
 for(const [i,p] of pages.entries()){
  const profile=`localStorage.setItem("board-player-name",${JSON.stringify(names[i])});`;
  const readonly=`const reader=window.fetch;window.fetch=async(...input)=>{
   const response=await reader(...input);const address=new URL(typeof input[0]==="string"?input[0]:input[0].url,location.href);
   if(response.ok&&address.origin===location.origin&&/^\\/api\\/sichuan-mahjong\\/MJ[A-F0-9]{6}(?:\\/[-a-z]+)?$/.test(address.pathname))
    void response.clone().json().then(room=>{if(room.game&&(!window.tableQa||room.version>=window.tableQa.version))window.tableQa=room}).catch(()=>{});
   return response;};`;
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:profile+readonly});
 }
 const [host,...guests]=pages;
 const state=async p=>p.evaluate('window.tableQa??null');
 const all=async(expression,label)=>Promise.all(pages.map(p=>until(()=>p.evaluate(expression),label,32000)));
 async function actor(phase,skip=new Set()){
  return until(async()=>{
   for(const p of pages){if(skip.has(p))continue;const r=await state(p);if(r?.game.phase===phase&&r.myId===r.game.actor)return {p,r};}
   return null;
  },'real human actor '+phase,32000);
 }
 await host.navigate('/');
 await host.click('a[href="/sichuan-mahjong"]');
 await button(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent.match(/\\d{6}/)?.[0]'),'six digit room');
 for(const guest of guests){
  await guest.navigate('/?room='+n);await guest.call('Page.bringToFront',{});
  await guest.locate('details.room-join[open] input');
  await button(guest,'确认加入');
  await button(guest,'准备');
  await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(x=>x.textContent.trim()==="取消准备")'),'prepared');
 }
 await button(host,'开始对局');
 await Promise.all(pages.map(p=>p.locate('.mj-table-stage')));
 await all('window.tableQa?.game?.players.length===4','all see four native seats');
 for(const p of pages){
  const r=await state(p);
  assert(r.game.players.filter(x=>x.id!==r.myId).every(x=>x.hand.every(t=>t==='?')));
  assert(r.game.wall.every(t=>t==='?'));
 }
 const picked=new Set(),chose=new Set();
 for(let i=0;i<4;i++){
  const {p,r}=await actor('exchange',picked);picked.add(p);
  const mine=r.game.players.find(x=>x.id===r.myId);
  const chosen=mine.hand.findIndex(t=>mine.hand.filter(x=>x[0]===t[0]).length>=3);
  assert(chosen>=0);
  const tile='.mj-own-hand [data-hand-index="'+chosen+'"] button:not(:disabled)';
  await p.call('Page.bringToFront',{});
  await p.click(tile);
  await until(()=>p.evaluate('document.querySelectorAll(".mj-own-hand button[aria-pressed=true]").length===3'),'real own three tiles selected');
  await button(p,'确认换三张','.mj-decision-buttons');
  await until(()=>p.evaluate(`(window.tableQa?.version??0)>${r.version}`),'authoritative exchange accepted');
 }
 await all('window.tableQa?.game?.phase==="dingque"','everyone gets the real exchange delivery');
 okay('Four real seats manually select and submit a same-suit triple. No other hand, wall or exchange faces leak.');
 for(let i=0;i<4;i++){
  const {p,r}=await actor('dingque',chose);chose.add(p);
  const me=r.game.players.find(x=>x.id===r.myId),suit=['m','p','s'].sort((a,b)=>me.hand.filter(t=>t[0]===b).length-me.hand.filter(t=>t[0]===a).length)[0];
  await button(p,'定缺'+({m:'万',p:'筒',s:'条'})[suit],'.mj-decision-buttons');
  await until(()=>p.evaluate(`(window.tableQa?.version??0)>${r.version}`),'authoritative missing suit accepted');
 }
 await all('window.tableQa?.game?.phase==="playing"','everyone completes four missing suit choices');
 const {p,r}=await actor('playing');
 const data=r.game.options.find(x=>x.type==='discard');
 const me=r.game.players.find(x=>x.id===r.myId);
 const index=me.hand.indexOf(data.tile);
 assert(data&&index>=0);
 const missing=me.hand.filter(t=>t[0]===me.missing).length;
 assert(missing>0);
 const suitName=({m:'万',p:'筒',s:'条'})[me.missing];
 await until(()=>p.evaluate(p.query('.mj-missing-hint')+'?.textContent==='+JSON.stringify('先打缺门：'+suitName+' · '+missing+' 张')),'active player sees actual missing count');
 assert.equal(data.tile[0],me.missing);
 for(const other of pages.filter(other=>other!==p))assert(!(await other.evaluate('Boolean(document.querySelector(".mj-missing-hint"))')));
 log.status.missingCount=missing;
 await p.call('Page.bringToFront',{});
 await p.click('.mj-own-hand [data-hand-index="'+index+'"] button:not(:disabled)');
 await button(p,'打出 ','.mj-decision-buttons');
 await all(`window.tableQa?.game?.lastDiscard?.tile===${JSON.stringify(data.tile)}`,'public server same first discard');
 const tileLabel=data.tile[1]+({m:'万',p:'筒',s:'条'})[data.tile[0]];
 const landed='[data-river-owner="'+r.myId+'"] .mj-last-discard [aria-label="'+tileLabel+'"]';
 await Promise.all(pages.map(p=>p.locate(landed)));
 okay('The public first discard is authoritative, lands in the actual discard pile, and is shown identically in all four browsers');
 assert.equal(log.actions.filter(x=>x.type==='exchange').length,4);
 assert.equal(log.actions.filter(x=>x.type==='missing').length,4);
 assert.equal(log.actions.filter(x=>x.type==='discard').length,1);
 const mobile=await pages[1].evaluate('({width:innerWidth,content:document.documentElement.scrollWidth,racks:document.querySelectorAll(".mj-opponent-rack").length})');
 assert.deepEqual(mobile,{width:390,content:390,racks:3});
 assert.deepEqual(log.pageErrors,[]);
 for(const [i,p] of pages.entries()){
  if(i>1)break;
  await p.call('Page.bringToFront',{});
  await p.evaluate('document.querySelector(".mj-table-stage").scrollIntoView({block:"center"})');
  await p.capture('四川麻将-'+(i?'手机':'桌面')+'-第一张公开弃牌.png');
 }
 for(let i=0;i<3;i++){
  const current=await state(host);
  if(current.game.phase==='playing')break;
  const {p:responder,r:claim}=await actor('claim');
  await button(responder,'过','.mj-decision-buttons');
  await all(`(window.tableQa?.version??0)>${claim.version}`,'everyone sees the real pass before testing the next actor');
 }
 const next=await actor('playing');
 assert.notEqual(next.r.myId,r.myId);
 assert.equal(next.r.game.presentation.clock.deadline-next.r.game.presentation.clock.startedAt,15000);
 assert.equal(next.r.game.presentation.clock.startedAt,next.r.game.presentation.until);
 log.observations.push('The next actual player has their original 15 second action clock starting after draw animation.');
 log.status={missingCount:missing,nextActorClock:15000,nativePlayers:4,privateHands:true,submittedExchanges:4,submittedSuitChoices:4,firstDiscardLabel:tileLabel,mobile,localAssets:Object.keys(Object.fromEntries(resources)).length};
 await fs.writeFile(path.join(artifacts,'sichuan-mahjong-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'sichuan-mahjong-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
