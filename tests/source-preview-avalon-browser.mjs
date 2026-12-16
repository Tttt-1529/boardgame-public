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



 const names=['晨钟','石桥','月湾','白塔','松风'];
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
 await host.click('a[href="/avalon"]');
 await until(()=>host.evaluate('document.querySelector(".social-entry")?.textContent.includes("创建房间")'),'all original card/loading artwork',32000);
 await textButton(host,'创建房间');
 await host.locate('select[aria-label=发车投票]');
 await host.evaluate('(()=>{const el=document.querySelector("select[aria-label=发车投票]");el.value="anonymous";el.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await until(()=>host.evaluate('document.querySelector("select[aria-label=发车投票]")?.value==="anonymous"'),'room uses anonymous ballot mode');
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
 okay('Five independent browsers open the source Avalon table and deal roles');
 const doneSpeaking=new Set();
 for(let round=0;round<5;round++){
  const talking=await until(async()=>{
   const flags=await Promise.all(pages.map((p,i)=>doneSpeaking.has(i)?false:p.evaluate('[...document.querySelectorAll("button")].some(b=>!b.disabled&&b.textContent.trim()==="结束我的发言")')));
   const i=flags.indexOf(true);return i<0?false:{page:pages[i],i};
  },'next actual speaker',15000);
  await talking.page.call('Page.bringToFront',{});
  await textButton(talking.page,'结束我的发言');
  doneSpeaking.add(talking.i);
 }
 assert.equal(doneSpeaking.size,5);
 const captain=await until(async()=>{
  const flags=await Promise.all(pages.map(p=>p.evaluate('[...document.querySelectorAll("button")].some(b=>b.textContent.trim()==="确认发车")')));
  const i=flags.indexOf(true);
  return i===-1?false:{page:pages[i],i};
 },'captain after full role deal',24000);
 const current=captain.page;
 await current.call('Page.bringToFront',{});
 const allSeats=await current.evaluate('[...document.querySelectorAll(".social-seat-entry[data-player-id]")].map(e=>e.dataset.playerId)');
 const team=allSeats.slice(0,2);
 log.status.captain=captain.i;
 log.status.names=await current.evaluate('[...document.querySelectorAll(".social-seat-entry[data-player-id] .seat-caption b")].map(e=>e.textContent)');
 await current.capture('队长选择队伍.png');
 await current.evaluate('window.captainTaps=[];document.addEventListener("click",e=>window.captainTaps.push({text:e.target.closest("button")?.getAttribute("aria-label"),id:e.target.closest("[data-player-id]")?.dataset.playerId}),true)');
 for(const [i,id] of team.entries()){
  const button='.social-seat-entry[data-player-id="'+id+'"] .seat-face:enabled';
  await current.click(button);
  await delay(300);
  const ready=()=>current.evaluate('document.querySelector(".team-selection-count")?.textContent.includes("已选 '+(i+1)+' 人")');
  if(!await ready()){
   await current.evaluate('document.querySelector('+JSON.stringify(button)+')?.focus({preventScroll:true})');
   await current.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
   await current.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  }
  await until(async()=>{log.status.selection=await current.evaluate('({taps:window.captainTaps,text:document.querySelector(".team-selection-count")?.textContent,error:document.querySelector(".social-error")?.textContent})');return await ready();},'captain nomination count');
 }
 await textButton(current,'确认发车');
 for(const p of pages)await p.locate('[data-ballot-controls=team]');
 assert((await Promise.all(pages.map(p=>p.evaluate('document.querySelector("[data-ballot-controls=team] small")?.textContent')))).every(text=>text==='匿名表决'));
 const negative=pages.at(-1);
 await negative.call('Page.bringToFront',{});
 await textButton(negative,'反对');
 const deposits=await Promise.all(pages.map(p=>until(()=>p.evaluate('(()=>{const l=document.querySelector("[data-scene=pending-ballots]");return l?.querySelector(".av7-deposit")&&{cards:l.querySelectorAll(".av7-back").length,faces:l.querySelectorAll(".av7-face,[data-vote]").length}})()'),'a pending card back')));
 assert(deposits.every(v=>v.cards===1&&v.faces===0));
 for(const p of pages.slice(0,-1)){await p.call('Page.bringToFront',{});await textButton(p,'赞成');}
 const fans=await Promise.all(pages.map((p,i)=>until(async()=>{
  const v=await p.evaluate('(()=>{const n=document.querySelector("[data-scene=anonymous-fan]");if(n?.dataset.stage!=="read")return false;return {yes:n.querySelectorAll("[data-vote=yes]").length,no:n.querySelectorAll("[data-vote=no]").length,links:n.querySelectorAll("[data-voter],[data-player-id]").length,face:!!n.querySelector(".av7-face")}})()');
  if(!v)return false;
  if(i<2)await p.capture('匿名表决揭牌-'+names[i]+'.png');
  return v;
 },'all five observers see anonymous cards',14000)));
 assert(fans.every(v=>v.yes===4&&v.no===1&&v.links===0&&v.face));
 okay('A pending vote is one card back: on reveal all five see four yes and one no, with no identity on the results');
 const members=await until(async()=>{
  const flags=await Promise.all(pages.map(p=>p.evaluate('Boolean(document.querySelector("[data-ballot-controls=quest]"))')));
  const who=pages.filter((_,i)=>flags[i]);
  return who.length===2?who:false;
 },'only the two nominated players can play quest cards',14000);
 for(const p of members){await p.call('Page.bringToFront',{});await textButton(p,'任务成功');}
 const questSelector=JSON.stringify('.quest-track [data-quest="1"]');
 for(const p of pages)await until(()=>p.evaluate('document.querySelector('+questSelector+')?.classList.contains("success")'),'first quest finished successfully in this player view',39000);
 const mobile=await pages[1].evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(mobile,{width:390,content:390});
 assert.deepEqual(log.pageErrors,[]);
 log.status={deposits,fans,firstQuest:'success',verifiedClients:5,mobile};
 await fs.writeFile(path.join(artifacts,'avalon-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'avalon-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
