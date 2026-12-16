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
const built=process.argv[3];assert(built,'Pass the built Island Trade frontend folder.');
const {server,url}=await startSourcePreview({port:0,islandTradeFrontendDir:built});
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
 const nativeAction='.it-actions';
 const baseline=process.env.ISLAND_LAYOUT_BASELINE==='1';
 async function textMatch(p,selector,word,label=word){
  return until(()=>p.evaluate('document.querySelector('+JSON.stringify(selector)+')?.textContent.includes('+JSON.stringify(word)+')'),label);
 }
 await host.navigate('/');
 await host.click('a[href="/island-trade"]');
 await textButton(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent.match(/\\d{6}/)?.[0]'),'six digit room');
 await guest.navigate('/?room='+n);
 await guest.call('Page.bringToFront',{});
 if(baseline)await guest.click('details.room-join summary');
 await guest.locate('details.room-join[open] input');
 assert.deepEqual(await guest.evaluate('({path:location.pathname,prefilled:!!document.querySelector("details.room-join input").value,open:document.querySelector("details.room-join").open})'),{path:'/island-trade',prefilled:true,open:true});
 await textButton(guest,'确认加入');
 await textButton(guest,'准备');
 await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(b=>b.textContent.trim()==="取消准备")'),'phone player ready');
 await textButton(host,'开始对局');
 for(const p of pages)await p.locate('.it-board');
 const layout=async p=>p.evaluate(`(()=>{
  const map=document.querySelector('.it-board').getBoundingClientRect();
  const buttons=[...document.querySelectorAll('.it-port')];
  const rects=buttons.map(b=>({title:b.querySelector('b').textContent,r:b.getBoundingClientRect()}));
  return {width:innerWidth,content:document.documentElement.scrollWidth,mapWidth:map.width,ports:buttons.length,minimumPortOpacity:Math.min(...buttons.map(b=>Number(getComputedStyle(b).opacity))),lanes:document.querySelectorAll('.it-board line').length,clipped:rects.filter(({r})=>r.left<map.left||r.right>map.right||r.top<map.top||r.bottom>map.bottom).map(({title,r})=>({title,edge:Math.round(Math.max(map.left-r.left,r.right-map.right,map.top-r.top,r.bottom-map.bottom))})),overlap:rects.flatMap((a,i)=>rects.slice(i+1).filter(b=>Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>1&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>1).map(b=>a.title+' / '+b.title))};
 })()`);
 log.status.mobile=await layout(guest);
 await guest.call('Page.bringToFront',{});
 await guest.evaluate('document.querySelector(".it-board").scrollIntoView({block:"center"})');
 await guest.capture(baseline?'旧版手机航图.png':'新版手机航图.png');
 if(baseline){
  await fs.writeFile(path.join(artifacts,'island-layout-original.json'),JSON.stringify(log,null,2)+'\n');
  console.log(JSON.stringify(log,null,2));
 } else {
  assert.equal(log.status.mobile.ports,12);
  assert.equal(log.status.mobile.lanes,23);
  assert.equal(log.status.mobile.minimumPortOpacity,1);
  assert.equal(log.status.mobile.width,log.status.mobile.content);
  assert.deepEqual(log.status.mobile.clipped,[]);assert.deepEqual(log.status.mobile.overlap,[]);
  const first=await findActor('采集木材 ×2',nativeAction);
  const second=pages.find(p=>p!==first);
  await first.call('Page.bringToFront',{});
  await first.click('button.it-port[title="航向银湾"]');
  await all('[...document.querySelectorAll(".it-log p")].some(p=>p.textContent.includes("航向银湾"))','both see legal travel');
  await textMatch(first,'.it-side .it-panel p','银湾','first ship landed at Silver Bay');
  await textButton(first,'采集木材 ×2',nativeAction);
  await all('[...document.querySelectorAll(".it-log p")].some(p=>p.textContent.includes("木材 ×2"))','same wind bonus');
  await textButton(second,'建立商站 · 木材×2 矿石×1 海币×4',nativeAction);
  await all('[...document.querySelectorAll(".it-log p")].some(p=>p.textContent.includes("在赤潮埠建立商站"))','same trading post');
  await textButton(second,'卖出香料 · 2 海币',nativeAction);
  await all('document.querySelector(".it-status")?.textContent.includes("第 2 / 12 轮")','same next wind season');
  await textButton(first,'履行银湾订单 · 织布＋香料',nativeAction);
  await all('[...document.querySelectorAll(".it-log p")].some(p=>p.textContent.includes("完成银湾订单，海币 +5、声望 +2"))','shared original contract and market receipt');
  await textButton(first,'建立商站 · 木材×2 矿石×1 海币×4',nativeAction);
  await all('[...document.querySelectorAll(".it-log p")].some(p=>p.textContent.includes("商站带来 1 枚海币"))','turn income after post');
  const slug=(await guest.evaluate('Object.keys(JSON.parse(localStorage.getItem("it-sessions")))'))[0];
  assert.match(slug,/^IS[A-F0-9]{6}$/);
  await guest.navigate('/island-trade?room='+slug);
  await guest.locate('.it-board');
  await textMatch(guest,'.it-status','第 2 / 12 轮','same saved seat and game after reload');
  for(const p of pages){
   const port=await p.evaluate(p.query('button.it-port[data-port=D]')+'?.innerText');
   assert.match(port,/商站/);
   const ownership=await p.evaluate(`(()=>{const b=document.querySelector('button.it-port[data-port=D]');const owner=[...document.querySelectorAll('.it-player')].find(x=>x.dataset.playerId===b.dataset.owner);return {player:getComputedStyle(owner).borderLeftColor,post:getComputedStyle(b,'::after').backgroundColor}})()`);
   assert.equal(ownership.player,ownership.post);
  }
  assert.deepEqual(log.pageErrors,[]);
  log.observations.push('Original coastline clipping measured separately; final 390px board renders 12 whole port controls and 23 matching lanes', 'Both native devices show Silver Bay travel and doubled timber, two public trade posts, sale and a fulfilled contract', 'The guest reopened the same save from the room URL; both devices retained the owned red port and round two');
  assert.deepEqual(log.actions.map(a=>a.type),['sail','gather','post','sell','deliver','post']);
  log.status.window=[1180,390];log.status.story='真实双端保留航线、信风加成、市场成交、订单及商站归属，回到同房不会重开';
  for(const [i,p] of pages.entries()){
   await p.call('Page.bringToFront',{});await p.evaluate('document.querySelector(".it-board").scrollIntoView({block:"center"})');
   await p.capture(names[i]+'-对局航图.png');
  }
  await fs.writeFile(path.join(artifacts,'island-trade-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
  console.log(JSON.stringify(log,null,2));
 }
} catch(e){
 await fs.writeFile(path.join(artifacts,'island-trade-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
