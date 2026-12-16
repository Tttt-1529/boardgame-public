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
const localBlindWatch=process.env.BOARDGAME_LOCAL_BLIND_WATCH==='1';
const {server,url}=await startSourcePreview({port:0,localBlindWatch});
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



 const host=await page(1180,820,false),guest=await page(390,844,true);
 const entry='/splendor/table.html';
 await host.navigate('/');
 await host.click('a[href="/splendor/table.html"]');
 await host.fill('#room-name','琥珀');
 await host.click('#room-create');
 const number=await until(()=>host.evaluate('document.querySelector(".friend-bar b")?.textContent.match(/^\\d{6}$/)?.[0]'),'numeric room invitation');
 await guest.navigate('/?room='+number);
 assert.equal(await guest.evaluate('location.pathname'),entry);
 await guest.fill('#room-name','青釉');
 await guest.click('#room-join-form button');
 await guest.call('Page.bringToFront',{});
 const guestReady=()=>guest.evaluate('document.querySelector("[data-ready-seat]")?.textContent==="取消准备"');
 for(let attempt=0;attempt<3&&!await guestReady();attempt++){
  const armed=await guest.evaluate(`(()=>{const b=document.querySelector('[data-ready-seat]');if(!b||b.disabled||b.textContent!=='准备')return false;b.dataset.resumableReady='yes';return true;})()`);
  if(armed)await guest.click('[data-resumable-ready="yes"]:enabled');
  await delay(700);
 }
 await until(guestReady,'guest state reports ready');
 await host.call('Page.bringToFront',{});
 log.status.beforeStart=await host.evaluate('document.querySelector(".room-welcome")?.textContent');
 await host.click('#room-start:enabled');
 await Promise.all([host,guest].map(p=>p.locate('.tier-row')));
 await guest.call('Page.bringToFront',{});
 const geometry=await guest.evaluate(`(()=>{const gems=[...document.querySelectorAll('.bank-token .cut-stone,.discount-card .cut-stone')].map(m=>m.getBoundingClientRect());const brand=document.querySelector('.topbar .brand').getBoundingClientRect(),bar=document.querySelector('.room-hub-toolbar').getBoundingClientRect();return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,total:gems.length,maxGem:Math.round(Math.max(...gems.map(x=>x.width))),stacked:bar.top>=brand.bottom,connectToast:document.querySelector('#toast.show')?.textContent==='正在连接…'}})()`);
 assert.equal(geometry.viewport,390);assert.equal(geometry.scroll,390);assert(geometry.total>=16);assert(geometry.maxGem<=55);assert.equal(geometry.stacked,true);assert.equal(geometry.connectToast,false);
 log.status.mobileGeometry=geometry;
 await guest.capture('390px-自然开局市场.png');
 for(const p of [host,guest])assert.equal(await p.evaluate('document.querySelectorAll(".tier-row [data-card]").length'),12);
 okay('Original classic game starts through the actual home link, invitation, ready choice and host button');
 const isHost=await host.evaluate('Boolean(document.querySelector(".self-seat[aria-current]"))');
 const first=isHost?host:guest,second=isHost?guest:host;
 await first.call('Page.bringToFront',{});
 const handles=[];
 async function detect(kind){
  const result=await Promise.all([host,guest].map(p=>until(()=>p.evaluate(`(()=>{const l=document.querySelector('.splendor-motion-layer[data-kind="${kind}"]');if(!l||("${kind}"==="reserveBlind"&&!l.querySelector('.splendor-flying-card:not([hidden])')))return false;return {motion:l.dataset.motion,actor:l.dataset.actor,visibleCards:[...l.querySelectorAll('.splendor-flying-card:not([hidden])')].map(c=>({face:c.dataset.face,card:c.querySelector('[data-card],[data-inspect]')?.outerHTML??null})),motionBusy:document.querySelector('#app').dataset.animationBusy,chipCount:l.querySelectorAll('.splendor-flying-chip').length}})()`),kind+' card flight on both clients')));
  handles.push(result);
  assert.equal(result[0].motion,result[1].motion);
  assert(result.every(r=>r.motionBusy==='true'));
  return result;
 }
 for(const c of ['white','blue','green']){
  const selector='[data-gem="'+c+'"]';
  const picked=()=>first.evaluate('document.querySelector('+JSON.stringify(selector)+')?.getAttribute("aria-pressed")==="true"');
  for(let i=0;i<2&&!await picked();i++){await first.click(selector+':enabled');await delay(170);}
  assert(await picked(),'the intended live gem visibly selected: '+c);
 }
 await first.click('#take-confirm:enabled');
 const take=await detect('take');
 assert(take.every(x=>x.chipCount>=3));
 okay('Both see the same three-chip motion');
 const gemCounts=async p=>p.evaluate('Object.fromEntries(["white","blue","green"].map(c=>[c,document.querySelector("[data-gem="+c+"] .bank-remaining")?.textContent]))');
 await Promise.all([first,second].map(p=>until(()=>p.evaluate('document.querySelector("#app").dataset.animationBusy==="false"'),'all settle')));
 assert.deepEqual(await gemCounts(first),{white:'3',blue:'3',green:'3'});
 assert.deepEqual(await gemCounts(first),await gemCounts(second));
 await second.call('Page.bringToFront',{});
 await second.evaluate('window.handClicks=[];document.addEventListener("click",e=>window.handClicks.push(e.target.closest("button")?.outerHTML.slice(0,190)??e.target.tagName),true)');
 await second.click('[data-deck="1"]:enabled');
 log.status.deckClick=await second.evaluate('({clicks:window.handClicks,action:document.querySelector(".action-title")?.textContent,tier:!!document.querySelector("#reserve-blind"),busy:document.querySelector("#app").dataset.animationBusy})');
 if(!log.status.deckClick.tier)await second.click('[data-deck="1"]:enabled');
 await second.locate('#reserve-blind:enabled');
 await second.capture('盲预留选择-实图.png');
 await second.click('#reserve-blind:enabled');
 const reserve=await detect('reserveBlind');
 assert(reserve.every(x=>x.visibleCards.every(c=>c.face==='back'&&c.card===null)));
 await Promise.all([first,second].map(p=>until(()=>p.evaluate('document.querySelector("#app").dataset.animationBusy==="false"'),'blind reserve settled')));
 const hidden=await first.evaluate('document.querySelector(".opponent-reserved")?.textContent');
 assert.match(hidden,/第1层盲牌（隐藏）/);
 const owned=await second.evaluate('document.querySelector(".self-seat .opponent-reserved [data-public-card]")?.textContent');
 assert(owned,'the owner can view the Reserved development card');
 let blindWatcher=null;
 if(localBlindWatch){
  const watch=await page(1180,820,false);
  await watch.call('Page.bringToFront',{});
  await watch.navigate('/?room='+number);
  await watch.fill('#room-name','闭眼来访');
  await watch.click('#room-join-form button');
  await until(()=>watch.evaluate("location.pathname==='/room-watch.html'&&document.querySelector('.watch-visibility')?.textContent.includes('仅公开内容')&&document.querySelectorAll('.watch-player').length===2"),'read-only native watch landing');
  const state=await watch.evaluate(`(()=>{const h=document.querySelector('.watch-header');return {number:h.textContent.includes('${number}'),stats:[...document.querySelectorAll('.watch-player')].map(x=>x.innerText),audio:h.querySelector('button')?.hidden===true,noChat:document.querySelector('.audience-chat')?.hidden===true,privateCards:document.querySelectorAll('.watch-player .watch-card-list,.watch-player .watch-role').length};})()`);
  assert.equal(state.number,true);assert.equal(state.audio,true);assert.equal(state.noChat,true);assert.equal(state.privateCards,0);
  assert(state.stats.some(t=>t.includes('1 张牌')));
  await watch.capture('闭眼观战-盲牌仅显示数量.png');
  blindWatcher={...state,exits:false};
  await watch.click('.watch-header button:last-child');
  await until(()=>watch.evaluate("location.pathname==='/'&&document.body.innerText.includes('本机闭眼观战')"),'spectator exits to local lobby');
  blindWatcher.exits=true;
  assert.equal(await first.evaluate('document.querySelectorAll(".tier-row [data-card]").length'),12);
 }
 assert.deepEqual(log.pageErrors,[]);
 log.status={mobileGeometry:geometry,take,reserve,hidden,ownCardRead:true,blindWatcher,mobile:await guest.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})')};
 await Promise.all([host.capture('桌面经典牌桌.png'),guest.capture('390px经典牌桌.png')]);
 await fs.writeFile(path.join(artifacts,'splendor-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'splendor-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
