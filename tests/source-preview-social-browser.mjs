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
const built=process.argv[3];assert(built,'Pass the actual social frontend output folder.');
const {server,url}=await startSourcePreview({port:0,socialFrontendDir:built});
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



 const names=['灯塔','邮局','贝壳','云栈'];
 const pages=await Promise.all(names.map((_,i)=>page(i===1?390:1180,i===1?844:820,i===1)));
 async function textButton(p,label){
  const mark='button[data-test-choice]';
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>!x.disabled&&x.textContent.trim()===${JSON.stringify(label)});if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`),'native button '+label,28000);
  await p.click(mark);
 }
 for(const [i,p] of pages.entries()){
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("board-player-name",'+JSON.stringify(names[i])+');'});
 }
 const [host,...guests]=pages;
 await host.navigate('/');
 await host.click('a[href="/werewords"]');
 await until(()=>host.evaluate('document.querySelector(".social-entry")?.textContent.includes("创建房间")'),'all original card/loading artwork',32000);
 await textButton(host,'创建房间');
 const number=await until(()=>host.evaluate('document.querySelector(".social-room-heading")?.textContent.match(/\\d{6}/)?.[0]'),'six-digit room');
 for(const guest of guests){
  await guest.navigate('/?room='+number);
  await guest.call('Page.bringToFront',{});
  if(!await guest.evaluate('document.querySelector("details.room-join")?.open'))await guest.click('details.room-join > summary');
  await textButton(guest,'确认加入');
  await textButton(guest,'准备');
  await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(b=>b.textContent.trim()==="取消准备")'),'guest is ready');
 }
 await host.call('Page.bringToFront',{});
 await textButton(host,'开始游戏');
 for(const p of pages)await p.locate('[data-role-deal]');
 const initial=await Promise.all(pages.map(p=>p.evaluate('({own:document.querySelectorAll(".opening-seat-card[data-own-seat]").length,otherFront:document.querySelectorAll(".opening-seat-card:not([data-own-seat]) .opening-seat-front").length,shown:document.querySelector(".own-deal-card .opening-front strong")?.textContent??null})')));
 for(const v of initial){assert.equal(v.own,1);assert.equal(v.otherFront,0);assert.equal(v.shown,null);}
 okay('Four actual Werewords clients are in the same animated role deal with no face sent to other seats');
 const revealed=await Promise.all(pages.map((p,i)=>until(async()=>{
  const state=await p.evaluate('(()=>{const own=document.querySelector(".own-deal-card .opening-front strong");return own?{role:own.textContent,otherFaces:document.querySelectorAll(".opening-seat-card:not([data-own-seat]) .opening-seat-front").length,ownCard:!!document.querySelector(".opening-seat-card[data-own-seat] .opening-seat-front")}:null})()');
  if(!state)return false;
  if(i<2)await p.capture('身份只翻本人-'+names[i]+'.png');
  return state;
 },'one private card face '+names[i],14000)));
 assert(revealed.every(r=>r.role&&r.otherFaces===0&&r.ownCard));
 log.status={initial,revealed};
 assert.equal(revealed.filter(r=>r.role==='市长（上帝）').length,1);
 okay('Every seat sees exactly its own role when the original deal flips');
 const mayorIndex=revealed.findIndex(v=>v.role==='市长（上帝）');
 const mayor=pages[mayorIndex];
 await mayor.call('Page.bringToFront',{});
 await textButton(mayor,'担任市长');
 await mayor.locate('input[aria-label="自定义词语"]');
 assert.equal(await guests.filter(p=>p!==mayor)[0].evaluate('Boolean(document.querySelector("input[aria-label=自定义词语]"))'),false);
 const mobile=await pages[1].evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(mobile,{width:390,content:390});
 assert.equal(await pages[1].evaluate('document.querySelector(".social-room-voice")?.getClientRects().length??0'),0);
 log.status={initial,revealed,mayorIndex,mobile};
 await fs.writeFile(path.join(artifacts,'werewords-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'werewords-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
