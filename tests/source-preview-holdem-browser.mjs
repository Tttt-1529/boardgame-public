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
const built=process.argv[3];assert(built,'Pass the built virtual Holdem frontend folder.');
const {server,url}=await startSourcePreview({port:0,holdemFrontendDir:built});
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



 const names=['浅滩','山茶'];
 const pages=await Promise.all(names.map((_,i)=>page(i===1?390:1180,i===1?844:820,i===1)));
 async function button(p,label,scope='body'){
  await p.call('Page.bringToFront',{});
  const mark='button[data-test-choice]';
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(scope+' button')})].find(x=>!x.matches(":disabled")&&x.textContent.trim().startsWith(${JSON.stringify(label)}));if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`),'native button '+label,23000);
  await p.click(mark);
 }
 for(const [i,p] of pages.entries()){
  const profile=`localStorage.setItem("board-player-name",${JSON.stringify(names[i])});`;
  const readonly=`const reader=window.fetch;window.fetch=async(...input)=>{
   const response=await reader(...input);const address=new URL(typeof input[0]==="string"?input[0]:input[0].url,location.href);
   if(response.ok&&address.origin===location.origin&&/^\\/api\\/holdem\\/TH[A-F0-9]{6}(?:\\/[-a-z]+)?$/.test(address.pathname))
    void response.clone().json().then(room=>{if(room.game&&(!window.tableQa||room.version>=window.tableQa.version))window.tableQa=room}).catch(()=>{});
   return response;};`;
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:profile+readonly});
 }
 const [host,guest]=pages;
 const state=async p=>p.evaluate('window.tableQa??null');
 const all=async(expression,label)=>Promise.all(pages.map(p=>until(()=>p.evaluate(expression),label,23000)));
 await host.navigate('/');
 await host.click('a[href="/holdem"]');
 await host.locate('.preview-chips-notice');
 assert.match(await host.evaluate('document.querySelector(".preview-chips-notice")?.textContent'),/只用虚拟筹码，不充值、不提现/);
 await button(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".room-header-number")?.textContent.match(/\\d{6}/)?.[0]'),'six digit room');
 await guest.navigate('/?room='+n);
 await guest.call('Page.bringToFront',{});
 await guest.locate('details.room-join[open] input');
 await button(guest,'确认加入');
 await button(guest,'准备');
 await until(()=>guest.evaluate('[...document.querySelectorAll("button")].some(x=>x.textContent.trim()==="取消准备")'),'prepared guest');
 await button(host,'开始对局');
 await all('window.tableQa?.game?.phase==="preflop"&&window.tableQa?.game?.hand===1','both physically deal first hand');
 const hide=async()=>{
  for(const p of pages){
   const r=await state(p),players=r.game.players,own=players.find(x=>x.id===r.myId),other=players.find(x=>x.id!==r.myId);
   assert.equal(own.hole.length,2);
   assert.deepEqual(other.hole,[]);
   assert.equal(other.holeCount,2);
   assert(!("deck" in r.game));
  }
 };
 await hide();
 okay('The two real seats have different native private card views; neither preflop view exposes the opponent hole cards or deck');
 for(const [phase,length] of [['preflop',0],['flop',3],['turn',4],['river',5]]){
  await all(`window.tableQa?.game?.phase===${JSON.stringify(phase)}&&window.tableQa.game.board.length===${length}`,'same native street '+phase);
  await hide();
  for(let count=0;count<2;count++){
   const actor=await until(async()=>{
    for(const p of pages){
     const r=await state(p);
     if(r?.game.phase===phase&&r.game.players[r.game.turn]?.id===r.myId&&await p.evaluate('Boolean(document.querySelector(".th-decision[data-acting=true]"))'))return {p,r};
    }
    return false;
   },'actually actionable original hand after its animations');
   const r=actor.r,player=r.game.players.find(x=>x.id===r.myId);
   await button(actor.p,r.game.currentBet>player.streetBet?'跟注':'过牌','.th-decision');
   await all(`(window.tableQa?.version??0)>${r.version}`,'both observe the real accepted action');
  }
 }
 await all('window.tableQa?.game?.phase==="between"&&window.tableQa.game.lastShowdown&&window.tableQa.game.board.length===5','same five-card showdown');
 const paid=await Promise.all(pages.map(state));
 const shared=paid.map(r=>({board:r.game.board,payouts:r.game.lastWinners,chips:r.game.players.reduce((sum,p)=>sum+p.stack,0),hole:r.game.players.map(p=>p.hole.length)}));
 assert.deepEqual(shared[0],shared[1]);
 assert.equal(shared[0].chips,2000);
 assert.deepEqual(shared[0].hole,[2,2]);
 const firstPot=shared[0].payouts.reduce((sum,w)=>sum+w.amount,0);
 assert.equal(firstPot,2*paid[0].game.bigBlind);
 await Promise.all(pages.map(p=>p.locate('.th-hand-result')));
 for(const [i,p] of pages.entries()){
  await p.call('Page.bringToFront',{});
  await p.evaluate('document.querySelector(".th-hand-result").scrollIntoView({block:"center"})');
  await p.capture('虚拟筹码桌-'+(i?'手机':'桌面')+'-结算.png');
 }
 await button(host,'发下一手牌','.th-hand-result');
 await all('window.tableQa?.game?.hand===2&&window.tableQa.game.phase==="preflop"&&window.tableQa.game.board.length===0','real next hand and no stale table cards');
 await hide();
 assert.deepEqual(log.actions.map(a=>a.type),['call','check','check','check','check','check','check','check']);
 const mobile=await guest.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(mobile,{width:390,content:390});
 assert.deepEqual(log.pageErrors,[]);
 log.status={nativePlayers:2,virtualOnly:true,communityCards:5,initialChipTotal:2000,firstPot,winnerCount:shared[0].payouts.length,hand:2,mobile};
 okay('Eight actual UI actions run four streets, reveal after showdown, preserve the 2000 point chips, and open the second hand');
 await fs.writeFile(path.join(artifacts,'holdem-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'holdem-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
