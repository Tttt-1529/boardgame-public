import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import '../public/card-chaos/engine.js';
import { startSourcePreview } from '../scripts/preview-source.mjs';

const artifacts=process.argv[2];
assert(artifacts,'Provide an output folder for screenshots and QA record.');
await fs.mkdir(artifacts,{recursive:true});
const {server,url}=await startSourcePreview({port:0});
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'board-a2-browser-'));
const chrome=spawn(process.env.CHROMIUM_PATH??'/usr/bin/chromium',[
 '--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking',
 '--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'about:blank',
],{stdio:['ignore','ignore','pipe']});
let chromeError='',socket;
chrome.stderr.on('data',d=>chromeError=(chromeError+d).slice(-4000));
const log={viewport:[{w:1200,h:780},{w:390,h:844}],pageErrors:[],status:{},observations:[]};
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
 okay('Local HTTP source entry, existing one-game route, rules and explicit unsupported pages');
 const [port,id]=(await until(()=>fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8'),'Chromium DevTools')).trim().split('\n');
 socket=new WebSocket('ws://127.0.0.1:'+port+id);
 await new Promise((res,rej)=>{socket.addEventListener('open',res,{once:true});socket.addEventListener('error',rej,{once:true});});
 const pending=new Map();let seq=0;
 socket.addEventListener('message',({data})=>{
  const r=JSON.parse(data);
  if(r.id){const p=pending.get(r.id);if(p){pending.delete(r.id);if(r.error)p.reject(Error(JSON.stringify(r.error)));else p.resolve(r.result);}}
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

 const [host,guest,third]=await Promise.all([page(1200,780,false),page(390,844,true),page(1000,720,false,true)]);
 await host.navigate('/');
 await host.click('a[href="/card-chaos/index.html"]');
 await host.locate('#nickname');
 await host.click('#rules-button');
 assert.equal(await host.evaluate('document.querySelector("#modal").open'),true);
 await host.click('#modal-close');
 assert.equal(await host.evaluate('document.activeElement.id'),'rules-button');
 await host.fill('#nickname','海盐');
 await host.click('#create-room');
 const code=await until(()=>host.evaluate('document.querySelector(".waiting-code strong")?.textContent'),'on-screen fallback room code');
 assert.match(code,/^CC[A-F0-9]{6}$/);
 await host.capture('01-桌面可核房号.png');

 await guest.navigate('/card-chaos/index.html');
 await guest.locate('#rules-button');
 await until(()=>guest.evaluate('document.body.dataset.cardChaosView==="entry"'),'entry theme attached');
 const header=await guest.evaluate('({ink:getComputedStyle(document.querySelector("#rules-button")).color,background:getComputedStyle(document.querySelector(".topbar")).backgroundColor})');
 assert.deepEqual(header,{ink:'rgb(246, 234, 255)',background:'rgb(36, 25, 46)'});
 log.status.entryHeader=header;
 await guest.capture('06-手机入口高对比按钮.png');
 await guest.fill('#nickname','早茶');
 await guest.click('details.room-join summary');
 const wrong=code==='CC000000'?'CC000001':'CC000000';
 await guest.fill('#room-number',wrong);
 await guest.click('#join-room button');
 await until(()=>guest.evaluate('document.querySelector("#toast")?.textContent.includes("房间不存在") || document.querySelector("#setup-feedback")?.textContent.includes("房间不存在")'),'real unsuccessful room join');
 const draft=await guest.evaluate('({open:document.querySelector(".room-join").open,code:document.querySelector("#room-number").value,name:document.querySelector("#nickname").value})');
 log.status.unsuccessfulJoinDraft=draft;
 await guest.capture('04-房号错误后可继续编辑.png');
 assert.deepEqual(draft,{open:true,code:wrong,name:'早茶'});
 await guest.fill('#room-number',code);
 await guest.click('#join-room button');
 await guest.locate('#ready-room');
 await until(()=>host.evaluate('document.querySelector(".waiting-count strong")?.textContent==="2"'),'host polls the new guest before adding AI');
 await third.navigate('/card-chaos/index.html');
 await third.fill('#nickname','松鼠');
 await third.click('details.room-join summary');
 await third.fill('#room-number',code);
 await third.click('#join-room button');
 await third.locate('#ready-room');
 await until(()=>guest.evaluate('document.querySelector(".waiting-count strong")?.textContent==="3"'),'mobile receives third seat');
 assert.equal(await host.evaluate('document.querySelector("#start-room").disabled'),true);
 await guest.click('#ready-room:not([disabled])');
 await until(()=>third.evaluate('document.querySelectorAll(".waiting-seat [data-state=ready]").length>=1'),'third seat sees ready update');
 await third.click('#ready-room:not([disabled])');
 await host.locate('#start-room:not([disabled])');
 await guest.capture('02-手机触控准备.png');
 await host.click('#start-room:not([disabled])');
 await Promise.all([host,guest,third].map(p=>p.locate('.hand-panel h2')));
 for(const p of [host,guest,third]){
  assert.equal(await p.evaluate('document.querySelectorAll("[data-player-id]").length'),3);
  assert.equal(await p.evaluate('document.querySelectorAll(".hand [data-card]").length'),8);
 }
 const deckText='document.querySelector(".deck-block p")?.textContent';
 for(const p of [host,guest,third]){
  await p.evaluate('window.motionSamples=[]; new MutationObserver(()=>{ const e=document.querySelector("[data-card-cue]"); const a=e?.getAnimations()[0]; if(e&&a&&!window.motionSamples.some(x=>x.at===performance.timeOrigin+a.startTime&&x.kind===e.dataset.cardCue)) window.motionSamples.push({kind:e.dataset.cardCue,duration:a.effect.getTiming().duration,at:performance.timeOrigin+a.startTime}); }).observe(document.querySelector("#app"),{subtree:true,childList:true,attributes:true,attributeFilter:["data-card-cue"]}); undefined');
 }
 assert.equal(await third.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'),true);
 const actor=await until(async()=>{
  for(const p of [host,guest,third]){
   if(await p.evaluate('Boolean(document.querySelector("#draw-one:not([disabled])"))'))return p;
  }
 },'real human can draw',20000);
 const before=await actor.evaluate(deckText);
 await actor.click('#draw-one:not([disabled])');
 const [d1,d2]=await until(async()=>{
  const v=await Promise.all([host.evaluate(deckText),guest.evaluate(deckText)]);
  return v[0]&&v[0]===v[1]&&v[0]!==before ? v : null;
 },'one player draws and both clients reflect deck count');
 assert.equal(d1,d2);
 const drawMotion=await Promise.all([host,guest,third].map(p=>p.evaluate('window.motionSamples.filter(a=>a.kind==="deck").map(({kind,duration})=>({kind,duration}))')));
 assert(drawMotion[0].some(a=>a.duration===260)&&drawMotion[1].some(a=>a.duration===260));
 assert.deepEqual(drawMotion[2],[]);
 log.status.publicDrawMotion=drawMotion;
 okay('Observed real standard-mode deck motion on both browsers, none on reduced-motion seat');

 await guest.capture('03-手机真实对局.png');
 await guest.navigate('/card-chaos/index.html?room='+code);
 await guest.locate('.hand-panel h2');
 assert.equal(await guest.evaluate(deckText),d2);
 assert.equal(await guest.evaluate('Boolean(document.querySelector("[data-card-cue]"))'),false);
 log.status.refreshDoesNotReplay=true;

 const overflow=await guest.evaluate('({body:document.documentElement.scrollWidth,win:innerWidth})');
 log.status={...log.status,deckBefore:before,deckAfter:d1,roomCodeVisible:true,actualMobileViewport:overflow.win,rootScrollWidth:overflow.body,roomCreatedByOriginalHandler:true};
 okay('Create, rules keyboard focus recovery, real touch join, wait for both guests to ready, start with 3 seats, real player draws and the two clients agree');
 // Finish a real room by submitting only normal game actions with each of
 // the three synthetic test players' own newly issued credentials.
 const fullCode='/api/card-chaos/'+code;
 const access=new Map();
 for(const p of [host,guest,third]){
  const token=await p.evaluate('JSON.parse(localStorage.getItem("social-card-chaos-sessions"))['+JSON.stringify(code)+'].token');
  const view=await fetch(url+fullCode,{headers:{Authorization:'Bearer '+token}}).then(r=>r.json());
  access.set(view.myId,token);
 }
 let matchCount=0, v;
 async function read(token){
  const r=await fetch(url+fullCode,{headers:{Authorization:'Bearer '+token}});
  assert.equal(r.status,200);
  return r.json();
 }
 const baseToken=access.values().next().value;
 for(;matchCount<900;matchCount++){
  v=await read(baseToken);
  if(v.game.phase==='finished')break;
  const seat=v.game.pending?.id??v.game.active, token=access.get(seat);
  assert(token,'turn belongs to one of the three local seats');
  const state=await read(token);
  const action=globalThis.CardChaos.botAction(state.game,seat);
  assert(action);
  const r=await fetch(url+fullCode+'/action',{method:'POST',
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify({action,version:state.version,requestId:'browser-round-'+matchCount})});
  assert.equal(r.status,200,(await r.text()).slice(0,120));
 }
 assert.equal(v.game.phase,'finished');
 await Promise.all([host,guest,third].map(p=>p.locate('#view-results')));
 const text=(p,sel)=>p.evaluate('document.querySelector('+JSON.stringify(sel)+')?.textContent');
 assert.match(await text(host,'#rematch-status'),/还差 2 位/);
 assert.equal(await host.evaluate('document.querySelector("#again-inline").disabled'),true);
 assert.equal(await text(guest,'#again-inline'),'准备下一局');
 await host.click('#view-results');
 assert.equal(await text(host,'#modal-title'),'本局结算');
 await host.click('#modal-close');
 await guest.click('#again-inline:not([disabled])');
 await until(async()=>/还差 1 位/.test(await text(host,'#rematch-status')),'host sees one guest ready');
 await guest.click('#again-inline:not([disabled])');
 await until(async()=>/还差 2 位/.test(await text(host,'#rematch-status')),'host sees guest cancel');
 await guest.click('#again-inline:not([disabled])');
 await until(async()=>/还差 1 位/.test(await text(third,'#rematch-status'))||/等待房主/.test(await text(guest,'#rematch-status')),'guest prepared again');
 await delay(400);
 await third.click('#again-inline:not([disabled])');
 await host.locate('#again-inline:not([disabled])');
 await host.capture('05-结算后明确可再开.png');
 await host.click('#again-inline:not([disabled])');
 await Promise.all([host,guest,third].map(p=>until(()=>p.evaluate('Boolean(document.querySelector(".hand-panel")&&!document.querySelector("#view-results"))'),'hands in new round')));
 const fresh=await read(baseToken);
 assert(fresh.game.players.every(p=>p.score===0));
 assert.equal(fresh.game.deckCount,56);
 log.status.matchNormalActions=matchCount;
 log.status.privateTestCredentialsSaved=false;
 log.status.rematch={readyGate:true,cancelReturnsWaiting:true,scoreReset:true,deck:56};
 okay('Real rule finish, results visible, mobile rematch ready/cancel, host waiting count and restart reset');
 assert.equal(log.pageErrors.length,0);
 okay('No uncaught page exception in the observed path.');
 console.log(JSON.stringify(log,null,2));
 await fs.writeFile(path.join(artifacts,'browser-qa.json'),JSON.stringify(log,null,2)+'\n');
} catch(error){
 console.error(chromeError);
 throw error;
} finally{
 if(socket)socket.close();
 chrome.kill();
 server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
