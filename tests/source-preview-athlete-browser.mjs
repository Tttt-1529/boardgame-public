import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import { startSourcePreview } from '../scripts/preview-source.mjs';

const artifacts=process.argv[2];

assert(artifacts,'Provide an output folder for screenshots and QA record.');
await fs.mkdir(artifacts,{recursive:true});
const {server,url}=await startSourcePreview({port:0});
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'board-a2-browser-'));
const chrome=spawn(process.env.CHROMIUM_PATH??'/usr/bin/chromium',[
 '--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check','--disable-background-networking',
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
 const home=await fetch(url);
 assert.equal(home.status,200);
 assert.match(await home.text(),/本机源码预览/);
 assert.equal((await fetch(url+'/card-chaos')).status,200);
 assert.equal((await fetch(url+'/card-chaos/rules.html')).status,200);
 assert.equal((await fetch(url+'/sports/index.html')).status,200);
 assert.equal((await fetch(url+'/api/holdem')).status,404);
 const head=await fetch(url+'/card-chaos/app.js',{method:'HEAD'});
 assert.match(head.headers.get('content-type'),/javascript/);
 assert.equal(await head.text(),'');
 okay('Local HTTP supports existing original sports and Card Chaos entries; other pages stay unlisted');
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
   const p=await evaluate('(()=>{const e='+query(sel)+';e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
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
  return {navigate,query,locate,click,fill,evaluate,capture};
 }


 const [host,guest]=await Promise.all([page(1180,820,false),page(390,844,true)]);
 await host.navigate('/');
 await host.click('a[href="/sports/index.html"]');
 const status=p=>p.evaluate('({load:document.querySelector("#draft-loading")?.dataset.load,progress:document.querySelector("#draft-load-progress")?.value,detail:document.querySelector("#draft-load-detail")?.textContent,mode:document.querySelector("#board")?.dataset.renderMode,width:innerWidth,overflow:document.documentElement.scrollWidth})');
 async function loaded(p,label){
  const pass=await until(async()=>{
    const v=await status(p);
    return v.load==='ready'||v.load==='error'?v:false;
  },label,200000);
  console.log('Loaded',label,JSON.stringify(pass));
  assert.equal(pass.load,'ready',pass.detail);
  assert.equal(pass.mode,'3d');
  assert.equal(await p.evaluate('document.querySelector("#draft-load-planar")===null'),true);
  return pass;
 }
 const warmstart=Date.now();
 log.status.desktop=await loaded(host,'desktop with WebGL 2 source rig');
 log.status.desktopWarmMs=Date.now()-warmstart;
 await host.capture('01-桌面真实冷启动后.png');
 await host.fill('#name','灯塔队');
 await host.click('#create-form button');
 const numeric=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent?.match(/\\d{6,9}/)?.[0]'),'original directory emits six-digit room');
 assert.match(numeric,/^\d{6}$/);
 const code=await host.evaluate('new URLSearchParams(location.search).get("room")');
 assert.match(code,/^MA[A-F0-9]{8}$/);
 assert.equal(await host.evaluate('Boolean(document.querySelector(".room-header-change"))'),false);
 const invite=await fetch(url+'/?room='+numeric,{redirect:'manual'});
 assert.equal(invite.status,302);
 assert.match(invite.headers.get('location'),/magical-athlete\/index\.html\?room=MA/);
 const resolver=await fetch(url+'/api/room-hub/resolve?code='+numeric).then(x=>x.json());
 assert.equal(resolver.code,code);
 await guest.navigate('/sports/index.html');
 const guestStart=Date.now();
 log.status.mobile=await loaded(guest,'390px with WebGL 2 source rig');
 log.status.mobileWarmMs=Date.now()-guestStart;
 await guest.fill('#name','贝壳队');
 if(!await guest.evaluate('document.querySelector("details.room-join").open'))await guest.click('details.room-join summary');
 await guest.fill('#room-code',numeric);
 await guest.click('#join-form button');
 await guest.locate('[data-room="ready"]:not([disabled])');
 await until(()=>host.evaluate('document.querySelector(".waiting-count strong")?.textContent==="2"'),'room host sees real second seat');
 assert.equal(await host.evaluate('document.querySelector("[data-room=start]").disabled'),true);
 await guest.click('[data-room="ready"]:not([disabled])');
 await host.locate('[data-room="start"]:not([disabled])');
 await guest.evaluate('scrollTo(0,0)');
 await guest.capture('02-手机数字房号与准备.png');
 await host.click('[data-room="start"]:not([disabled])');
 await until(async()=>{
  const a=await host.evaluate('document.body.dataset.phase'),b=await guest.evaluate('document.body.dataset.phase');
  return a==='draft'&&b==='draft';
 },'both in draft');
 const rosterReady=await until(async()=>{
  for(const p of [host,guest]){
   if(await p.evaluate('Boolean(document.querySelector("#cards [data-role]:enabled"))'))return p;
  }
 },'a real draft pick');
 await rosterReady.capture('03-可选中的原英雄牌.png');
 const text=(p,sel)=>p.evaluate('document.querySelector('+JSON.stringify(sel)+')?.textContent');
 assert.match(await text(host,'#choice-help'),/蛇形选秀/);
 for(let i=0;i<25;i++){
  let chose=await until(async()=>{
   if(await host.evaluate('document.body.dataset.phase!=="draft"'))return 'done';
   for(const p of [host,guest]){
    if(await p.evaluate('Boolean(document.querySelector("#cards [data-role]:enabled"))'))return p;
   }
  },'next live draft seat',45000);
  if(chose==='done')break;
  const before=await text(chose,'#choice-help');
  await chose.click('#cards [data-role]:enabled');
  await delay(430);
 }
 await until(async()=>await host.evaluate('document.body.dataset.phase==="select"')&&await guest.evaluate('document.body.dataset.phase==="select"'),'both to secret select',30000);
 for(const p of [host,guest]){
  await p.locate('#cards [data-role]:enabled');
  await p.click('#cards [data-role]:enabled');
  await p.click('#cards [data-role]:enabled:not([aria-pressed="true"])');
  await p.click('#confirm:not([disabled])');
 }
 await until(async()=>await host.evaluate('document.body.dataset.phase==="race"')&&await guest.evaluate('document.body.dataset.phase==="race"'),'both to race',30000);
 const dieSeat=await until(async()=>{
  for(const p of [host,guest])if(await p.evaluate('Boolean(document.querySelector("#action [data-command=roll]:enabled"))'))return p;
 },'first human can roll',45000);
 await dieSeat.click('#action [data-command=roll]:enabled');
 const seen=await until(async()=>{
  const snapshot='(()=>{const label=document.querySelector("#dice-result:not([hidden])");return label&&{value:label.textContent,mode:document.querySelector("#board").dataset.renderMode,hiddenVisual:getComputedStyle(label).clipPath!=="none",announced:label.getAttribute("aria-label")}})()';
  const [one,two]=await Promise.all([host.evaluate(snapshot),guest.evaluate(snapshot)]);
  return one&&two&&one.value===two.value&&{one,two};
 },'both independently painted the same first die',30000);
 assert.match(seen.one.value,/^[1-6]$/);
 for(const die of Object.values(seen)){
  assert.equal(die.mode,'3d');assert.equal(die.hiddenVisual,false);
  assert.equal(die.announced,'掷出 '+die.value+' 点');
 }
 log.status.firstDie=seen;
 await host.capture('04-真实首骰在赛道.png');
 const all=[...resources.entries()].map(([path,r])=>({path,...r}));
 log.status.requests={uniqueSuccessfulAssets:all.filter(r=>r.status===200).length,
  portraits:all.filter(r=>r.status===200&&r.path.includes('/classic-v37/portraits/')).length,
  legacyGlb:all.filter(r=>r.path.endsWith('.glb')).length,
  rigSource:all.some(r=>r.path.endsWith('/rig-v63/actor-rig.mjs')&&r.status===200),
  missingBuiltRig:all.some(r=>r.path.endsWith('/rig-v63.bundle.mjs')&&r.status===404)};
 assert.equal(log.status.requests.legacyGlb,0);
 assert.equal(log.status.requests.portraits,36);
 assert.equal(log.status.requests.rigSource,true);
 assert.equal((log.resourceWarnings??[]).some(r=>r.path==='/api/room-hub/audience'),false);
 log.status.noUncaught=log.pageErrors.length===0;
 await fs.writeFile(path.join(artifacts,'athlete-assets.json'),JSON.stringify(all,null,2)+'\n');
 await fs.writeFile(path.join(artifacts,'athlete-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
 if(log.pageErrors.length)throw Error('Uncaught exceptions: '+log.pageErrors.join(', '));
} catch(error){
 console.error(chromeError);
 throw error;
} finally{
 if(socket)socket.close();
 chrome.kill();
 server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
