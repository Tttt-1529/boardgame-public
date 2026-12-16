import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import * as race from '../public/magical-athlete/presentation-v49/rules.mjs';
import { startSourcePreview } from '../scripts/preview-source.mjs';

const artifacts=process.argv[2];

assert(artifacts,'Provide an output folder for screenshots and QA record.');
await fs.mkdir(artifacts,{recursive:true});

const fixtureDir=await fs.mkdtemp(path.join(os.tmpdir(),'boardgame-athlete-landing-'));
const code='MA'+randomBytes(4).toString('hex').toUpperCase();
const names=['灯塔队','贝壳队','云栈队'],roles=['blimp','banana','gunk'];
const ids=['fixture-a','fixture-b','fixture-c'],tokens=ids.map(()=>randomBytes(24).toString('hex'));
let sourceState=race.newGame(names,721);
while(sourceState.phase==='draft'){
 const actor=race.actors(sourceState)[0];
 sourceState=race.act(sourceState,actor,race.automatic(sourceState,actor));
}
sourceState.nextStarter=0;sourceState.race=1;
for(const [owner,role] of roles.entries())sourceState.players[owner].hand=[role];
for(const [owner,role] of roles.entries())sourceState=race.act(sourceState,owner,{roles:[role]});
sourceState.random=1;sourceState.blimpBonus=-1;sourceState.runners[0].pos=11;sourceState.runners[1].pos=12;
assert.equal(sourceState.pending.owner,0);
const now=Date.now();
const seed={
 schema:1,code,kind:'magical-athlete',version:1,status:'playing',host:ids[0],receipts:[],
 seats:ids.map((id,i)=>({id,name:names[i],ai:false,ready:true,away:false,tokenHash:createHash('sha256').update(tokens[i]).digest('hex')})),
 game:{phase:'playing',startedVersion:1,state:sourceState,notBefore:now,actionAt:now,actionNumber:1,deadline:now+540000,autoAt:now+450},
};
await fs.mkdir(path.join(fixtureDir,'magical-athlete'));
await fs.writeFile(path.join(fixtureDir,'magical-athlete',code+'.json'),JSON.stringify(seed));
const {server,url}=await startSourcePreview({port:0,athleteFixtureDir:fixtureDir});
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'board-a2-browser-'));
const chrome=spawn(process.env.CHROMIUM_PATH??'/usr/bin/chromium',[
 '--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check','--disable-background-networking',
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'about:blank',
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
 const pending=new Map(),resources=new Map();let seq=0,deniedPortraits=[];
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
  if(r.method==='Fetch.requestPaused'){
   deniedPortraits.push(new URL(r.params.request.url).pathname);
   void cmd('Fetch.failRequest',{requestId:r.params.requestId,errorReason:'Aborted'},r.sessionId);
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
   const p=await evaluate('(()=>{const e='+query(sel)+';e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();for(const fy of [.5,.26,.75])for(const fx of [.5,.22,.78]){const x=r.x+r.width*fx,y=r.y+r.height*fy;if(e.contains(document.elementFromPoint(x,y)))return {x,y};}return null})()');
   assert(p,'click must hit the in-viewport native control: '+sel);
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



 const [host,guest]=await Promise.all([page(1180,820,false),page(390,844,true)]);
 const status=p=>p.evaluate('({load:document.querySelector("#draft-loading")?.dataset.load,mode:document.querySelector("#board")?.dataset.renderMode,detail:document.querySelector("#draft-load-detail")?.textContent})');
 async function load(p,i,retryPortrait=false){
  const session=JSON.stringify({[code]:{token:tokens[i],code}});
  const monitor='window.trackModes=[];new MutationObserver(()=>{const c=document.querySelector("#board");if(c?.dataset.renderMode&&!trackModes.includes(c.dataset.renderMode))trackModes.push(c.dataset.renderMode)}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["data-render-mode"]});';
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("social-magical-athlete-sessions",'+JSON.stringify(session)+');'+monitor});
  if(retryPortrait)await p.call('Fetch.enable',{patterns:[{urlPattern:'*classic-v37/portraits/blimp.png*',requestStage:'Request'}]});
  await p.navigate('/sports/index.html?room='+code);
  if(retryPortrait){
   const held=await until(async()=>{
    const observation=await p.evaluate('(()=>{const d=document.querySelector("#draft-loading");return d?.dataset.load==="error" && {attempts:d.dataset.attempt,error:d.querySelector("#draft-load-detail").textContent,timeOrigin:performance.timeOrigin,url:location.href,hidden:document.querySelector("#setup").hidden,noneFlat:trackModes.every(t=>t==="3d")}})()');
    if(!observation)log.status.mobileFailureWait={...(await status(p)),blockedPortraits:deniedPortraits.length};
    return observation||false;
   },'portrait fails once plus one bounded automatic retry',95000);
   delete log.status.mobileFailureWait;
   assert.equal(held.attempts,'2');
   assert.equal(held.noneFlat,true);
   assert.equal(held.hidden,true);
   assert.match(held.error,/3D 资源未能加载/);
   assert(deniedPortraits.length>=2);
   await p.capture('00-390px仅3D报错与重试.png');
   okay('mobile shows one initial failure and one bounded automatic retry with no track substitution');
   const a=await fetch(url+'/api/magical-athlete/'+code,{headers:{Authorization:'Bearer '+tokens[i]}}).then(r=>r.json());
   await p.call('Fetch.disable',{});
   await p.call('Page.bringToFront',{});
   await p.click('#draft-load-return:not([hidden])');
   log.status.retry={automaticAttempts:held.attempts,blockedPortraits:deniedPortraits.length,urlRetained:held.url,timeOrigin:held.timeOrigin,versionAtError:a.version};
  }
  const begin=Date.now();let previousDetail;
  const observed=await until(async()=>{const r=await status(p);log.status[i?'mobileLoading':'desktopLoading']=r;if(r.detail!==previousDetail){previousDetail=r.detail;console.log(i?'390px':'1180px',Math.round((Date.now()-begin)/1000),r.load,r.detail);}return r.load==='ready'||r.load==='error'?r:false;},'asset status',215000);
  log.status[i?'mobileWaitMs':'desktopWaitMs']=Date.now()-begin;
  assert.equal(observed.load,'ready',observed.detail);
  assert.equal(observed.mode,'3d');
  okay((i?'390px mobile':'1180px desktop')+' reached a real WebGL board');
  await until(()=>p.evaluate('document.body.dataset.phase==="race"&&!!document.querySelector("[data-player-id]")'),'real room race after restore',20000);
  assert.deepEqual(await p.evaluate('trackModes'),['3d']);
  if(retryPortrait){
   const snapshot=await p.evaluate('({timeOrigin:performance.timeOrigin,url:location.href})');
   const b=await fetch(url+'/api/magical-athlete/'+code,{headers:{Authorization:'Bearer '+tokens[i]}}).then(r=>r.json());
   assert.equal(snapshot.timeOrigin,log.status.retry.timeOrigin);
   assert.equal(snapshot.url,log.status.retry.urlRetained);
   assert.equal(b.code,code);
   assert.equal(b.version,log.status.retry.versionAtError);
   log.status.retry={...log.status.retry,samePage:true,sameRoom:true,sameAuthoritativeVersion:true,urlRetained:'same local invite',timeOrigin:'same document'};
  }
  return observed;
 }
 log.status.desktop=await load(host,0);
 const serializeWarm=process.env.ATHLETE_SOFT_GPU_SERIAL_WARM==='1';
 if(serializeWarm)await host.call('Page.setWebLifecycleState',{state:'frozen'});
 try{log.status.mobile=await load(guest,1,true);}finally{if(serializeWarm)await host.call('Page.setWebLifecycleState',{state:'active'});}
 log.status.serializeWarm=serializeWarm;
 await fs.writeFile(path.join(artifacts,'3d-recovery-gate.json'),JSON.stringify(log,null,2)+'\n');
 for(const p of [host,guest]){
  const before=await p.evaluate('({receipt:document.querySelector("#landing-receipt").hidden,score:document.querySelector("[data-score-owner=\\"0\\"]")?.textContent})');
  assert.deepEqual(before,{receipt:true,score:'0'});
  await p.evaluate('window.marked=[];const el=document.querySelector("#skill-callout");const receipt=document.querySelector("#landing-receipt");new MutationObserver(()=>{const cue=!el.hidden&&(el.dataset.beat||el.dataset.kind);const text=el.textContent;const count=document.querySelector("[data-score-owner=\\"0\\"]")?.textContent;const names={slip:"slip",star:"star"};if(names[cue]&&!window.marked.find(x=>x.cue===cue)){window.marked.push({cue,text,count,at:performance.now()});}if(!receipt.hidden&&!window.marked.find(x=>x.cue==="receipt"))window.marked.push({cue:"receipt",text:receipt.textContent,count,at:performance.now()});}).observe(document.querySelector(".arena"),{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","data-kind","data-beat"]}); undefined');
 }
 await host.call('Page.bringToFront',{});
 await host.click('#action [data-command=roll]:enabled');
 const checkRoom=()=>fetch(url+'/api/magical-athlete/'+code,{headers:{Authorization:'Bearer '+tokens[0]}}).then(r=>r.json());
 const acted=await until(async()=>{const r=await checkRoom();log.status.afterClick={version:r.version,pos:r.game?.state?.runners.find(r=>r.role==='blimp')?.pos,status:r.game?.state?.pending?.id};return r.version>1&&r;},'click produced a true authoritative room update',12000);
 assert.equal(acted.game.state.runners.find(r=>r.role==='blimp').pos,13);
 await guest.call('Page.bringToFront',{});
 const results=await until(async()=>{
  const frames=await Promise.all([host.evaluate('window.marked'),guest.evaluate('window.marked')]);
  log.status.visibleBeats=frames;
  const notes=frames.map(list=>list.find(x=>x.cue==='receipt'));
  return notes.every(Boolean)&&notes.map(n=>n.text);
 },'both see the real paired landing receipt',29000);
 assert.match(results[0],/第 13 格.*绊倒.*星格 \+1/);
 assert.equal(results[0],results[1]);
 const views=log.status.visibleBeats;
 for(const list of views){
  const slip=list.find(x=>x.cue==='slip'),star=list.find(x=>x.cue==='star'),note=list.find(x=>x.cue==='receipt');
  assert(note,'closing note rendered');
  if(slip)assert.equal(slip.count,'0');
  if(star)assert(note.at>=star.at);
  if(slip&&star)assert(slip.at<star.at);
  assert.equal(note.count,'1');
 }
 const response=await fetch(url+'/api/magical-athlete/'+code,{headers:{Authorization:'Bearer '+tokens[0]}});
 assert.equal(response.status,200);
 const after=await response.json();
 const r=after.game.state.runners.find(r=>r.role==='blimp');
 assert.equal(r.pos,13);assert.equal(r.tripped,true);
 assert.equal(after.game.state.players[0].score,1);
 assert.equal(after.game.notBefore-after.game.actionAt,8678);
 const board=await guest.evaluate('({vw:innerWidth,scroll:document.documentElement.scrollWidth})');
 assert.equal(board.vw,390);assert.equal(board.scroll,390);
 log.status.field={text:results[0],landing:r.pos,tripped:r.tripped,score:after.game.state.players[0].score,authoritativeTimelineMs:after.game.notBefore-after.game.actionAt};
 await Promise.all([host,guest].map(p=>p.evaluate('document.querySelector("#landing-receipt").scrollIntoView({block:"center"})')));
 await Promise.all([host.capture('01-桌面3D落格小结.png'),guest.capture('02-手机3D同次落格小结.png')]);
 log.status.visibleBeats=views;
 log.status.directSlipThenStar=views.map(list=>list.some(x=>x.cue==='slip')&&list.some(x=>x.cue==='star'));
 log.status.viewport=board;
 log.observations.push('Controlled fixture starts at one cell before Banana; ordinary human roll through original API produced the two public UI stages and one point. No timing or authoritative rule edited.');
 await fs.writeFile(path.join(artifacts,'landing-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(error){
 console.error(JSON.stringify(log,null,2));
 console.error(chromeError);
 throw error;
} finally{
 if(socket)socket.close();
 chrome.kill();
 server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
