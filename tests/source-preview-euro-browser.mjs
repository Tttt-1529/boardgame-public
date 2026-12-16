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
const built=process.argv[3];assert(built,'Pass the built strategy frontend folder folder.');
const {server,url}=await startSourcePreview({port:0,euroFrontendDir:built});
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
 const names=['霜港商会','云帆商会'];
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
 const game=process.argv[4];
 assert(['guild-workshop','valley-rail'].includes(game));
 const title=game==='guild-workshop'?'工坊行会':'山谷铁道';
 const assertAll=async(expression,label)=>all(expression,title+' '+label);
 const ledger=(word)=>'[...document.querySelectorAll(".eu-log p")].some(p=>p.textContent.includes('+JSON.stringify(word)+'))';
 await host.navigate('/');
 await host.click('a[href="/'+game+'"]');
 await textButton(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent.match(/\\d{6}/)?.[0]'),'six digit room');
 await guest.navigate('/?room='+n);
 await guest.call('Page.bringToFront',{});
 await guest.locate('details.room-join[open] input');
 assert.deepEqual(await guest.evaluate('({path:location.pathname,prefilled:!!document.querySelector("details.room-join input").value,open:document.querySelector("details.room-join").open})'),{path:'/'+game,prefilled:true,open:true});
 await textButton(guest,'确认加入');
 await textButton(guest,'准备');
 await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(b=>b.textContent.trim()==="取消准备")'),'phone player ready');
 await textButton(host,'开始对局');
 for(const p of pages)await p.locate('.eu-layout');
 if(game==='guild-workshop'){
  for(const p of pages)assert.deepEqual(await p.evaluate('Array.from(document.querySelectorAll(".eu-spot-grid [data-open]"),e=>Number(e.dataset.open))'),[4,4,4,3,3,3,2]);
  const first=await findActor('交付委托','.eu-contract[data-contract="0"]');
  const second=pages.find(p=>p!==first);
  const inactiveReason=await second.evaluate(second.query('.eu-contract[data-contract="0"] button')+'?.textContent');
  assert.equal(inactiveReason,'等对手行动');
  await textButton(first,'交付委托','.eu-contract[data-contract="0"]');
  await assertAll(ledger('完成「河畔市集」，得4分、2金币'),'contract score and cash accepted');
  for(const p of pages){
   const table=await p.evaluate('({rest:document.querySelector("[data-spot=contract]").dataset.open,ids:[...document.querySelectorAll(".eu-contract")].map(e=>Number(e.dataset.contract))})');
   assert.deepEqual(table,{rest:'2',ids:[1,2,3]});
  }
  await textButton(second,'建造木材工坊 · 2分','.eu-actions');
  await assertAll(ledger('建造木材工坊：立即得2分'),'second seat constructs the sawmill');
  await Promise.all(pages.map(p=>p.locate('[data-spot=build][data-open="2"]')));
  await textButton(first,'采集矿石 ×2','.eu-actions');
  await assertAll(ledger('取得矿石×2'),'take two ore');
  await textButton(second,'领取委托金 +3','.eu-actions');
  await assertAll(ledger('领取3枚金币'),'public coin receipt');
  await textButton(first,'采集布料 ×2','.eu-actions');
  await assertAll(ledger('取得布料×2'),'take two cloth');
  await textButton(second,'临时帮工 · 1金币','.eu-actions');
  await assertAll(ledger('新的一轮开始：工坊已自动产出资源。'),'workshop production happened');
  for(const p of pages)assert.deepEqual(await p.evaluate('Array.from(document.querySelectorAll(".eu-spot-grid [data-open]"),e=>Number(e.dataset.open))'),[4,4,4,3,3,3,2]);
  assert.equal(await second.evaluate(second.query('[title="木材 1"]')+'?.querySelector("b")?.textContent'),'1','private player panel shows the mill output');
  log.status.workers='同一桌占位从满值到交付、建造各-1；第 2 轮余量重置，木材工坊实际产出1份木材。';
  assert.deepEqual(log.actions.map(a=>a.id),['contract-0','build-wood','gather-ore','mint','gather-cloth','rest']);
 }else{
  const actorFor=async route=>{
   for(const p of pages)if(await p.evaluate(p.query('button[data-route='+route+']')+'!==null'))return p;
   return false;
  };
  const first=await until(()=>actorFor('AB'),'A-seat legal route');
  const second=pages.find(p=>p!==first);
  const readable=await first.evaluate(first.query('button[data-route=AB]')+'?.getAttribute("aria-label")');
  assert.equal(readable,'铺设 A—B：木材1、钢材1、金币2');
  const target=await first.evaluate(`(()=>{const b=document.querySelector('button[data-route=AB]'),r=b.getBoundingClientRect(),s=b.firstElementChild.getBoundingClientRect();return {w:r.width,h:r.height,iconw:s.width,center:Math.abs((r.left+r.width/2)-(s.left+s.width/2))<1&&Math.abs((r.top+r.height/2)-(s.top+s.height/2))<1}})()`);
  assert.deepEqual(target,{w:44,h:44,iconw:25,center:true});
  await first.call('Page.bringToFront',{});
  await first.click('button[data-route=AB]');
  await assertAll(ledger('铺设A—B线路，得2分'),'route AB is owned');
  await until(()=>actorFor('DE'),'D-seat legal route');
  await second.call('Page.bringToFront',{});
  await second.click('button[data-route=DE]');
  await assertAll(ledger('铺设D—E线路，得2分'),'route DE owned by other seat');
  await textButton(first,'运抵石岭 · 3分','.eu-actions');
  await assertAll(ledger('货物运到石岭，得3分'),'consigned one cargo to Stone Ridge');
  await textButton(second,'运抵山门 · 3分','.eu-actions');
  await assertAll(ledger('货物运到山门，得3分'),'consigned second cargo to Mountain Gate');
  await assertAll('document.querySelector(".eu-status")?.textContent.includes("2 / 8")','new railway round');
  for(const p of pages){
   const painted=await p.evaluate(`[...document.querySelectorAll(".eu-map line.owned")].map(el=>({name:el.dataset.link,ink:getComputedStyle(el).stroke,w:getComputedStyle(el).strokeWidth}))`);
   assert.deepEqual(painted,[{name:'AB',ink:'rgb(192, 81, 61)',w:'4px'},{name:'DE',ink:'rgb(40, 111, 132)',w:'4px'}]);
  }
  log.status.rail='两个真实席各铺一条不同色归属线路、消耗一件货运至相邻城市获3分；第2轮保留线路。';
  assert.deepEqual(log.actions.map(a=>a.id),['build-AB','build-DE','deliver-B','deliver-E']);
 }
 assert.deepEqual(log.pageErrors,[]);
 log.status.mobile=await guest.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(log.status.mobile,{width:390,content:390});
 for(const [i,p] of pages.entries()){
  await p.call('Page.bringToFront',{});
  await p.evaluate('document.querySelector(".'+(game==='guild-workshop'?'eu-seats':'eu-map')+'").scrollIntoView({block:"center"})');
  await p.capture(title+'-'+(i?'手机':'桌面')+'-次轮实盘.png');
 }
 await fs.writeFile(path.join(artifacts,game+'-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'euro-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
