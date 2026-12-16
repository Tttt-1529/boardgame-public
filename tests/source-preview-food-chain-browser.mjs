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
const built=process.argv[3];assert(built,'Pass the built food chain frontend folder.');
const {server,url}=await startSourcePreview({port:0,foodChainFrontendDir:built});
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



 const pages=[await page(1180,820,false),await page(390,844,true)], [host,guest]=pages;
 const names=['码头餐车','松风饭店'];
 async function findButton(p,label,scope='body'){
  const selector='button[data-test-choice]';
  const maybe=await p.evaluate(`(()=>{const area=document.querySelector(${JSON.stringify(scope)});if(!area)return false;const b=[...area.querySelectorAll("button")].find(x=>!x.disabled&&x.textContent.trim()===${JSON.stringify(label)});if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`);
  return maybe?selector:false;
 }
 async function textButton(p,label,scope){
  await p.call('Page.bringToFront',{});
  const selector=await until(()=>findButton(p,label,scope),'native button '+label,20000);
  await p.click(selector);
 }
 for(const [i,p] of pages.entries())await p.call('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("board-player-name",'+JSON.stringify(names[i])+');'});
 await host.navigate('/');
 await host.click('a[href="/food-chain"]');
 await textButton(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent.match(/\\d{6}/)?.[0]'),'six digit room');
 await guest.navigate('/?room='+n);
 await guest.call('Page.bringToFront',{});
 await guest.locate('details.room-join[open] input');
 log.status.invite=await guest.evaluate('({path:location.pathname,prefilled:!!document.querySelector("details.room-join input")?.value,open:document.querySelector("details.room-join").open})');
 assert.deepEqual(log.status.invite,{path:'/food-chain',prefilled:true,open:true});
 await textButton(guest,'确认加入');
 await textButton(guest,'准备');
 await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(b=>b.textContent.trim()==="取消准备")'),'phone player ready');
 await textButton(host,'开始');
 await Promise.all(pages.map(p=>p.locate('.map-wrap > svg')));
 for(const p of pages)assert.match(await p.evaluate('document.querySelector(".map-wrap > svg").getAttribute("aria-label")'),/城市棋盘/);
 okay('Two real contexts build the original restaurant table and receive the same board');
 const placed=new Set();
 for(let i=0;i<2;i++){
  const actor=await until(async()=>{
   for(const [j,p] of pages.entries())if(!placed.has(j)&&await findButton(p,'选择一个合法位置','.action-panel'))return{j,p};
   return false;
  },'next restaurant owner');
  await textButton(actor.p,'选择一个合法位置','.action-panel');
  await until(()=>actor.p.evaluate('document.querySelector(".placement-status")?.classList.contains("valid")'),'on-map legal placement preview');
  await textButton(actor.p,'在这里开店','.action-panel');
  placed.add(actor.j);
 }
 for(const p of pages)await p.locate('.map-wrap');
 await Promise.all(pages.map((p,i)=>p.capture(names[i]+'-起始餐厅.png')));
 for(const p of pages)await textButton(p,'确认储备','.action-panel');
 await Promise.all(pages.map(p=>until(()=>p.evaluate('document.querySelector(".action-panel h3")?.textContent==="安排本轮公司结构"'),'both reach secret staffing')));
 for(const p of pages)await textButton(p,'密封提交组织','.action-panel');
 const ordered=new Set();
 for(let i=0;i<2;i++){
  const actor=await until(async()=>{
   for(const [j,p] of pages.entries())if(!ordered.has(j)&&await p.evaluate('document.querySelector(".action-panel h3")?.textContent==="选择行动顺位"'))return{j,p};
   return false;
  },'choose action order');
  await textButton(actor.p,String(i+1),'.action-panel');
  ordered.add(actor.j);
 }
 const actor=await until(async()=>{
  for(const [j,p] of pages.entries())if(await findButton(p,'招聘员工','.action-panel'))return{j,p};
  return false;
 },'CEO has a real first recruiting action');
 await actor.p.call('Page.bringToFront',{});
 await actor.p.click('[aria-label="招聘职位"]');
 await until(()=>actor.p.evaluate('(()=>{const e=[...document.querySelectorAll("[role=option]")].find(o=>o.textContent.startsWith("招聘专员"));if(!e)return false;e.dataset.recruitOption="yes";return true})()'),'recruiting specialist appears in the original menu');
 await actor.p.click('[data-recruit-option=yes]');
 await textButton(actor.p,'招聘员工','.action-panel');
 for(const p of pages)await until(()=>p.evaluate('document.body.textContent.includes("招聘 招聘专员")'),'both see the actual hire receipt');
 log.status={invite:log.status.invite,players:2,restaurants:2,firstHire:'招聘专员',started:'fixture',mobile:await guest.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})')};
 assert.deepEqual(log.pageErrors,[]);
 await Promise.all(pages.map((p,i)=>p.capture(names[i]+'-首轮招聘.png')));
 await fs.writeFile(path.join(artifacts,'food-chain-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'food-chain-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
