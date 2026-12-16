import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import {startSourcePreview} from '../scripts/preview-source.mjs';
import {randomUUID} from 'node:crypto';
import {MemoryTableRoomStore} from '../server/table-rooms.mjs';
import * as G from '../public/exploding-kittens/engine.mjs';

const artifacts=process.argv[2];

assert(artifacts,'Provide an output folder for screenshots and QA record.');
await fs.mkdir(artifacts,{recursive:true});
const kittensStore=new MemoryTableRoomStore();
const {server,url}=await startSourcePreview({port:0,kittensStore});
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



 const pages=await Promise.all([page(1180,820,false),page(390,844,true),page(1160,820,false)]);
 const api=url+'/api/table-rooms/exploding-kittens';
 const names=['芝麻','桂花','云栈'];
 async function post(route,body,token){
  const response=await fetch(api+route,{method:'POST',headers:{'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({...body,requestId:randomUUID()})});
  assert(response.ok,await response.clone().text());
  return response.json();
 }
 async function fixture(kind){
  const a=await post('',{name:names[0]});
  const route='/'+a.code,b=await post(route+'/join',{name:names[1]}),c=await post(route+'/join',{name:names[2]});
  const at=Date.now(),room=await kittensStore.read(a.code);
  const game=G.createGame({seats:room.seats,seed:kind==='steal'?23:37,now:at-8000,swap:true,cinematic:true});
  const type=id=>G.CARDS[id].type;
  for(const p of game.players){game.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}
  const desired=kind==='steal'?'taco':'swap',n=kind==='steal'?2:1;
  const hand=game.players[0].hand;
  while(hand.filter(c=>type(c)===desired).length<n){
   const source=[game.deck,game.unused,...game.players.slice(1).map(p=>p.hand)].find(list=>list.some(c=>type(c)===desired));
   assert(source);
   hand.push(...source.splice(source.findIndex(c=>type(c)===desired),1));
  }
  game.tableMotions=[];game.presence=null;game.motionUntil=at-10;
  game.turnClock={id:'p0',startedAt:at,deadline:at+20000,duration:15000};
  G.assertState(game);
  room.game=game;room.version++;
  assert(await kittensStore.save(room,room.version-1));
  const code=a.code,tokens=[a,b,c].map(s=>s.token);
  await Promise.all(pages.map(async(p,i)=>{
   await p.call('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('table.rooms.exploding-kittens.v1',JSON.stringify({'${code}':{token:'${tokens[i]}',name:'${names[i]}',at:Date.now()}}));`});
   await p.navigate('/exploding-kittens/table.html?room='+code);
   await p.locate('.cat-physical-scene');
   assert.equal(await p.evaluate('document.querySelector(".own-seat b").textContent'),names[i]+' · 你');
   if(i===1){
    await p.locate('.topbar .room-hub-toolbar');
    const fit=await p.evaluate('(()=>{const a=document.querySelector(".topbar>.brand");const c=document.querySelector(".topbar>.room-hub-toolbar");const r=document.querySelector("#rules");return {width:document.documentElement.scrollWidth,brandWrapping:getComputedStyle(a).whiteSpace,stacked:c.getBoundingClientRect().top>=a.getBoundingClientRect().bottom,nativeDuplicate:r.getClientRects().length>0}})()');
    assert.deepEqual(fit,{width:390,brandWrapping:'nowrap',stacked:true,nativeDuplicate:false});
    log.status.mobileHeader=fit;
   }
  }));
  return {code,choice:hand.find(c=>type(c)===desired),read:()=>kittensStore.read(code),tokens};
 }
 function renderTransfer(p,selector){return p.evaluate(`(()=>{const l=document.querySelector(${JSON.stringify(selector)});if(!l)return null;const bounds=l.getBoundingClientRect();return {stage:l.dataset.transferStage??l.dataset.flightStage,text:l.textContent,faces:l.querySelectorAll('.cat-transfer-face svg,.cat-flight-front').length,paws:[...l.querySelectorAll('[class$="-paw"]')].filter(e=>!e.hidden).length,bundles:[...l.querySelectorAll('.cat-flight-bundle')].map(x=>({from:x.dataset.from,to:x.dataset.to,count:Number(x.dataset.count),backs:x.querySelectorAll('img').length})),source:document.querySelector('[data-transfer-end="source"]')?.dataset.seatId,target:document.querySelector('[data-transfer-end="target"]')?.dataset.seatId,rotor:l.querySelector('.cat-transfer-rotor')?.style.transform??null,cardVisible:!!l.querySelector('.cat-transfer-card:not([hidden])'),elements:Array.from(l.querySelectorAll('.cat-transfer-card:not([hidden]),.cat-flight-bundle:not([hidden]) .cat-flight-card')).map(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>=0&&r.left<=innerWidth&&r.bottom>=0&&r.top<=innerHeight})}})()`);}
 for(const kind of ['steal','swap']){
  const t=await fixture(kind),[host]=pages;
  await host.click('[data-hand-card='+JSON.stringify(t.choice)+']');
  await host.click('[data-target="p1"]');
  if(kind==='steal'){
   await host.locate('[data-take-position="0"]:enabled');
   for(const p of pages.slice(1))assert.equal(await p.evaluate('document.querySelectorAll("[data-take-position]").length'),0);
   await host.click('[data-take-position="0"]');
  }
  const wanted=kind==='steal'?'[data-transfer="steal"]':'[data-flight="swap"]';
  const seen=await Promise.all(pages.map(async(p,i)=>until(async()=>{
   const ui=await renderTransfer(p,wanted);
   if(ui)(log.peek??={})[kind+'-'+i]=ui;
   if(!ui||!ui.elements.length||!ui.elements.every(Boolean)||!ui.paws)return false;
   if(kind==='steal'&&(!ui.cardVisible||ui.source!=='p1'||ui.target!=='p0'||(i===0&&(!['turn','look','insert'].includes(ui.stage)||!(Number.parseFloat(ui.rotor?.slice(8))>100)))))return false;
   if(kind==='swap'&&(ui.stage!=='carry'||ui.bundles.length!==2))return false;
   return ui;
  },kind+' active rendered stage for '+names[i],11000)));
  const native=await t.read(),motion=native.game.tableMotions.findLast(m=>m.kind===kind);
  assert(motion);
  assert.equal(native.game.turnClock.startedAt,motion.endsAt);
  assert.equal(native.game.turnClock.deadline-motion.endsAt,15000);
  assert.equal(motion.actor,'p0');assert.equal(motion.target,'p1');
  for(const ui of seen){
   if(kind==='steal'){assert.equal(ui.source,'p1');assert.equal(ui.target,'p0');assert.match(ui.text,/桂花 → 抽走 → 芝麻/);}
   else {
    assert.equal(ui.faces,0);
    assert.deepEqual(ui.bundles.map(b=>[b.from,b.to]),[['p0','p1'],['p1','p0']]);
    assert(ui.bundles.every(b=>b.count>0&&b.backs===Math.min(b.count,10)));
   }
  }
  if(kind==='steal')assert.deepEqual(seen.map(x=>x.faces),[1,0,0]);
  const views=await Promise.all(t.tokens.map(token=>fetch(api+'/'+t.code,{headers:{Authorization:'Bearer '+token}}).then(r=>r.json())));
  assert(views.every(view=>Array.isArray(view.game.tableMotions)));
  for(const view of views)assert(view.game.players.filter(s=>s.id!==view.myId).every(p=>p.hand===undefined));
  const outsider=views[2].game;
  assert.equal(outsider.privateEvent,null);
  assert.equal(outsider.pending?.order,undefined);
  if(kind==='steal'){
   const id=native.game.privateEvents.p0.card;
   assert(!JSON.stringify(outsider.tableMotions).includes(JSON.stringify(id)));
   assert(!JSON.stringify(outsider.presence).includes(JSON.stringify(id)));
  }
  await Promise.all(pages.map((p,i)=>p.capture(kind+'-'+names[i]+'.png')));
  log.status[kind]={actor:'p0',target:'p1',views:seen,timerAfterAnimationMs:15000};
  delete log.peek;
  okay(kind==='steal'?'all three seated viewers see the same visible steal direction; only its recipient flips the card':'all three seated viewers see two counter-moving bundles of card backs with correct counts');
 }
 assert.deepEqual(log.pageErrors,[]);
 await fs.writeFile(path.join(artifacts,'cats-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(error){
 await fs.writeFile(path.join(artifacts,'cats-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw error;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(done=>server.close(done));
}
