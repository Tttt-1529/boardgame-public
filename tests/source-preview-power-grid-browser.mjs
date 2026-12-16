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
const built=process.argv[3];assert(built,'Pass the built power grid frontend folder.');
const {server,url}=await startSourcePreview({port:0,powerGridFrontendDir:built});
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



 const pages=[await page(1180,820,false),await page(390,844,true)], [host,guest]=pages;
 const names=['灯塔电业','松风能源'];
 async function findButton(p,label,scope='body'){
  const selector='button[data-test-choice]';
  const maybe=await p.evaluate(`(()=>{const area=document.querySelector(${JSON.stringify(scope)});if(!area)return false;const b=[...area.querySelectorAll("button")].find(x=>!x.matches(":disabled")&&x.textContent.replace("↗", "").trim()===${JSON.stringify(label)});if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`);
  return maybe?selector:false;
 }
 async function textButton(p,label,scope){
  await p.call('Page.bringToFront',{});
  const selector=await until(()=>findButton(p,label,scope),'native button '+label,20000);
  await p.click(selector);
 }
 for(const [i,p] of pages.entries())await p.call('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("board-player-name",'+JSON.stringify(names[i])+');'});
 const findActor=(label,scope,skip=new Set())=>until(async()=>{
  for(const p of pages)if(!skip.has(p)&&await findButton(p,label,scope))return p;
  return false;
 },'actor '+label);
 const all=async(expression,label)=>Promise.all(pages.map(p=>until(()=>p.evaluate(expression),label)));
 async function phase(name){await all('document.querySelector(".pg-workspace")?.dataset.gridPhase==='+JSON.stringify(name),name);}
 const nativeAction='.pg-control-fieldset';
 await host.navigate('/');
 await host.click('a[href="/power-grid"]');
 await textButton(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent.match(/\\d{6}/)?.[0]'),'six digit room');
 await guest.navigate('/?room='+n);
 await guest.call('Page.bringToFront',{});
 await guest.locate('details.room-join[open] input');
 assert.deepEqual(await guest.evaluate('({path:location.pathname,prefilled:!!document.querySelector("details.room-join input").value,open:document.querySelector("details.room-join").open})'),{path:'/power-grid',prefilled:true,open:true});
 await textButton(guest,'确认加入');
 await textButton(guest,'准备');
 await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(b=>b.textContent.trim()==="取消准备")'),'phone player ready');
 await textButton(host,'开始对局');
 await phase('auction');
 for(const p of pages)assert.deepEqual(await p.evaluate('({current:document.querySelectorAll("[data-market-tier=current]").length,future:document.querySelectorAll("[data-market-tier=future]").length})'),{current:4,future:4});
 const opener=await findActor('发起竞拍',nativeAction);
 const bidder=pages.find(p=>p!==opener);
 await textButton(opener,'发起竞拍',nativeAction);
 await all('document.querySelector(".pg-auction-status")?.textContent.includes("当前价 3")','same auction price 3');
 await textButton(bidder,'确认加价',nativeAction);
 await all('document.querySelector(".pg-auction-status")?.textContent.includes("当前价 4")','same new price 4');
 await textButton(opener,'退出本次竞拍',nativeAction);
 await all('document.body.textContent.includes("以 4 买下 3 号电厂")','same purchased plant receipt');
 await textButton(opener,'发起竞拍',nativeAction);
 await phase('resources');
 okay('Real two-player auction: plant 3 bid at 3, increased to 4, winner gets 3 and the second seat buys the independent next plant');
 const fuel=new Set();
 for(let i=0;i<2;i++){
  const buyer=await findActor('购买资源',nativeAction,fuel);
  assert(!fuel.has(buyer),'distinct seat buys fuel');
  fuel.add(buyer);
  await textButton(buyer,'购买资源',nativeAction);
  await all('[...document.querySelectorAll(".pg-log p")].filter(p=>/购买 [0-9]+ 份/.test(p.textContent)).length>='+(i+1),'fuel purchase seen by both seats');
  await textButton(buyer,'结束采购',nativeAction);
 }
 await phase('building');
 okay('Both seats make original legal fuel orders and proceed in reversed turn order');
 const done=new Set();
 for(const p of pages){
  await p.call('Page.bringToFront',{});
  await p.click('.pg-map-launch');
  await p.locate('.pg-build-dock');
 }
 for(let i=0;i<2;i++){
  const actor=await findActor('结束建设','.pg-build-dock',done);
  assert(!done.has(actor),'each seat has one construction turn');
  done.add(actor);
  await actor.call('Page.bringToFront',{});
  await actor.click('[aria-label="建设城市"]');
  await until(()=>actor.evaluate('(()=>{const e=document.querySelector("[role=option]:not([aria-disabled=true])");if(!e)return false;e.dataset.qaCity="yes";return true})()'),'affordable city selector',8000);
  await actor.click('[data-qa-city=yes]');
  await until(()=>actor.evaluate('document.querySelector(".pg-build-field")?.textContent.includes("建房 10 ＋ 连接 0 ＝ 10 元")'),'right construction breakdown',8000);
  await textButton(actor,'确认建设','.pg-build-dock');
  await all('[...document.querySelectorAll(".pg-log p")].filter(p=>p.textContent.includes("接入")&&p.textContent.includes("支付 10")).length>='+String(i+1),'both see same building receipt');
  if(actor===guest){
   await guest.capture('电力公司-手机建城实盘.png');
  }
  await textButton(actor,'结束建设','.pg-build-dock');
 }
 await phase('bureaucracy');
 okay('Two different first cities and identical actual 10 Elektro receipt on both devices');
 const supplied=new Set();
 for(let i=0;i<2;i++){
  const actor=await findActor('建议：最大供电、少耗燃料',nativeAction,supplied);
  assert(!supplied.has(actor),'real electricity action from distinct seat');supplied.add(actor);
  await textButton(actor,'建议：最大供电、少耗燃料',nativeAction);
  await until(()=>actor.evaluate('document.querySelector(".pg-control-fieldset [role=status]")?.textContent.includes("供电 1 / 1 城")'),'affordable working plant selected',8000);
  await textButton(actor,'确认发电并结算',nativeAction);
  await all('[...document.querySelectorAll(".pg-log p")].filter(p=>p.textContent.includes("为 1 座城市供电")&&p.textContent.includes("收入 22")).length==='+String(i+1),'both see the confirmed payment');
 }
 await phase('auction');
 await all('document.querySelector(".pg-header-right")?.textContent.includes("第 2 轮")','both enter round two');
 await all('[...document.querySelectorAll(".pg-log p")].filter(p=>p.textContent.includes("为 1 座城市供电")&&p.textContent.includes("收入 22")).length===2','both see payment for each seat');
 log.status={nativePlayers:2,auctionMarket:'4 present + 4 future',paidPlants:2,builtCities:2,round:2,mobile:await guest.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})'),localAssets:Object.fromEntries(resources)};
 assert.deepEqual(log.status.mobile,{width:390,content:390});
 assert.deepEqual(log.pageErrors,[]);
 const actions=log.actions.reduce((a,x)=>(a[x.type]=(a[x.type]||0)+1,a),{});
 assert.deepEqual(actions,{auction:2,bid:1,pass:5,buy:2,build:2,power:2});
 assert(!log.resourceWarnings?.some(e=>e.path.startsWith('/power-grid-studio/')),'native Power Grid art all loaded');
 await Promise.all(pages.map((p,i)=>p.capture(names[i]+'-进入第二轮.png')));
 await fs.writeFile(path.join(artifacts,'power-grid-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify({...log,status:{...log.status,localAssets:Object.keys(log.status.localAssets).length}},null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'power-grid-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
