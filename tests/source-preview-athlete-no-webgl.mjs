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
 '--headless=new','--disable-webgl','--no-first-run','--no-default-browser-check','--disable-background-networking',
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



 const browser=await page(390,844,true);
 await browser.navigate('/sports/index.html');
 const impossible=()=>browser.evaluate('(()=>{const d=document.querySelector("#draft-loading");return d?.dataset.load==="error" && {text:document.querySelector("#draft-load-detail").textContent,attempt:d.dataset.attempt,canRetry:!document.querySelector("#draft-load-return").hidden,planar:!!document.querySelector("#draft-load-planar"),gameControlsHidden:document.querySelector("#setup").hidden,renderMode:document.querySelector("#board").dataset.renderMode??null,timeOrigin:performance.timeOrigin}})()');
 const error=await until(impossible,'explicit device error instead of a flat board',25000);
 assert.match(error.text,/WebGL 2/);
 assert.equal(error.attempt,'1');
 assert.equal(error.canRetry,true);
 assert.equal(error.planar,false);
 assert.equal(error.gameControlsHidden,true);
 assert.equal(error.renderMode,null);
 await browser.capture('01-390px无WebGL仅显示3D重试.png');
 const appTime=error.timeOrigin;
 await browser.click('#draft-load-return');
 await until(async()=>{const next=await impossible();return next&&next.timeOrigin===appTime?next:null;},'manual retry reports the same supported device requirement');
 console.log('Verified: no WebGL gives an explicit reload choice, no 2D or gameplay; recheck remains on the same document.');
 await fs.writeFile(path.join(artifacts,'unsupported-3d.json'),JSON.stringify({...error,timeOrigin:undefined,manualRetrySamePage:true},null,2)+'\n');
} catch(error){
 console.error(chromeError);
 throw error;
} finally{
 if(socket)socket.close();
 chrome.kill();
 server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
