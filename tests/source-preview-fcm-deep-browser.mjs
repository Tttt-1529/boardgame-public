import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import {startSourcePreview} from '../scripts/preview-source.mjs';
import {primeDinnerScenario,assertDinnerReceipt} from './source-preview-fcm-deep.fixture.mjs';

const artifacts=process.argv[2];

assert(artifacts,'Provide an output folder for screenshots and QA record.');
await fs.mkdir(artifacts,{recursive:true});
const built=process.argv[3];assert(built,'Pass the built food chain frontend folder.');
const {server,url}=await startSourcePreview({port:0,foodChainFrontendDir:built});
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



 const pages=[await page(1180,820,false),await page(390,844,true)];
 const scenario=await primeDinnerScenario(url);
 const seats=scenario.seats.findIndex(x=>x.myId===scenario.seller)===1?scenario.seats:[...scenario.seats].reverse();
 assert.equal(seats[1].myId,scenario.seller,'keep the selling branch on the real phone viewport');
 const seller=pages[1];
 for(const [i,p] of pages.entries()){
  const seat=seats[i],session=`localStorage.setItem("fcm-sessions",${JSON.stringify(JSON.stringify({[seat.code]:{code:seat.code,token:seat.token}}))});`;
  const readonly=`const reader=window.fetch;window.fetch=async(...input)=>{
   const response=await reader(...input), address=new URL(typeof input[0]==="string"?input[0]:input[0].url,location.href);
   if(response.ok&&address.origin===location.origin&&/^\\/api\\/rooms\\/[A-F0-9]{8}(?:\\/[-a-z]+)?$/.test(address.pathname))
    void response.clone().json().then(room=>{if(room.game&&(!window.chainQa||room.version>=window.chainQa.version))window.chainQa=room}).catch(()=>{});
   return response;};`;
  const profile=`localStorage.setItem("board-player-name",${JSON.stringify(scenario.game.players.find(x=>x.id===seat.myId).name)});`;
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:profile+session+readonly});
  await p.navigate('/?room='+scenario.host.roomHub.number);
 }
 async function button(p,label,scope='.action-panel'){
  await p.call('Page.bringToFront',{});
  const mark='button[data-test-choice]';
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(scope+' button')})].find(x=>!x.matches(":disabled")&&x.textContent.trim().startsWith(${JSON.stringify(label)}));if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`),'real button '+label,20000);
  await p.click(mark);
 }
 const all=(expression,label)=>Promise.all(pages.map(p=>until(()=>p.evaluate(expression),label,28000)));
 const from=p=>p.evaluate('window.chainQa??null');
 const views=()=>Promise.all(pages.map(from));
 const latest=async()=> (await views()).sort((a,b)=>(b?.version??0)-(a?.version??0))[0];
 try{
  await all('location.pathname==="/food-chain"&&window.chainQa?.game?.round===3&&window.chainQa.game.workStep===3','same approved saved seats enter actual round three via lobby link');
 }catch(error){
  log.entry=await Promise.all(pages.map(p=>p.evaluate(`({path:location.pathname,query:location.search,hasSessions:!!localStorage.getItem('fcm-sessions'),title:document.title,notice:document.querySelector('.error')?.textContent,phase:window.chainQa?.game?.phase,round:window.chainQa?.game?.round,step:window.chainQa?.game?.workStep,body:document.body?.textContent.slice(0,110)})`)));
  throw error;
 }
 assert.equal((await from(seller)).myId,scenario.seller);
 await seller.call('Page.bringToFront',{});
 await seller.locate('[aria-label="商品"]');
 assert.match(await seller.evaluate(seller.query('[aria-label="商品"]')+'?.textContent'),/汉堡/);
 await button(seller,'执行生产');
 await all(`window.chainQa?.game?.players.some(p=>p.id===${JSON.stringify(scenario.seller)}&&p.inventory.burger===1&&p.cash===0)`,'both see free actual burger production');
 const production=(await from(seller)).game.players.find(p=>p.id===scenario.seller);
 assert(production.employees.some(e=>e.kind==='burger_cook'&&e.status==='beach'));
 for(let count=0;count<9;count++){
  const r=await latest();
  if(r.game.phase!=='work')break;
  const p=pages[seats.findIndex(x=>x.myId===r.game.pendingPlayers[0])];
  assert(p,'one real active diner seat');
  const label=r.game.workStep===5?'结束回合':'完成此步';
  await button(p,label);
  await all(`(window.chainQa?.version??0)>${r.version}`,'both see real action phase advanced');
 }
 await all('window.chainQa?.game?.phase==="payday"&&window.chainQa.game.lastDinnerAudit?.round===3','automatic native dinner animation and next stage both finish');
 const firstReceipt=assertDinnerReceipt((await from(seller)).game,scenario.seller,scenario.houseId);
 for(const p of pages){
  const r=await from(p);const copy=r.game.lastDinnerAudit.houses.find(h=>h.houseId===scenario.houseId);
  assert.deepEqual(copy,firstReceipt.receipt);
  await p.call('Page.bringToFront',{});
  await p.click('.dinner-audit>summary');
  await until(()=>p.evaluate('(()=>{const s=[...document.querySelectorAll(".dinner-house>summary")].find(x=>x.textContent.includes('+JSON.stringify('住宅 '+scenario.houseId)+' ));if(!s)return false;s.dataset.qaHouse="yes";return true;})()'),'visible third-round customer record');
  await p.click('summary[data-qa-house]');
  const detail=await p.evaluate(p.query('.dinner-house[open]')+'?.textContent');
  assert(detail.includes('$15'));assert(detail.includes('单价 $10 ＋ 距离'));
 }
 await seller.call('Page.bringToFront',{});
 await seller.evaluate('document.querySelector(".dinner-house[open]").scrollIntoView({block:"center"})');
 await seller.capture('快餐连锁-手机首笔晚餐收入.png');
 await until(()=>seller.evaluate('Boolean(document.querySelector(".fcm-payroll-policy"))'),'wage policy names the beach explicitly');
 const payable=await seller.evaluate('document.querySelector(".action-panel")?.textContent');
 assert(payable.includes('预计支付 $5'));
 assert(payable.includes('汉堡厨师 沙滩 · 基础工资 $5'));
 const payrollControls=await seller.evaluate(`Object.fromEntries(['营销实习生','汉堡厨师'].map(name=>{
  const c=[...document.querySelectorAll('.employee-row [aria-label]')].find(x=>x.getAttribute('aria-label').startsWith('解雇'+name+' '));
  return [name,c?c.matches(':disabled')||c.getAttribute('aria-disabled')==='true':null];
 }))`);
 assert.deepEqual(payrollControls,{'营销实习生':true,'汉堡厨师':false},'free busy marketer is locked without locking optional dismissal of beach cook');

 await seller.evaluate('document.querySelector(".action-panel").scrollIntoView({block:"center"})');
 await seller.capture('快餐连锁-手机沙滩工资预览.png');
 // The other chain has no employees; the original client pays its $0 automatically.
 // Cleanup with nothing to keep is also handled by the normal client, not by test injection.
 await button(seller,'确认解雇并支付工资');
 await all(`window.chainQa?.game?.phase==="restructure"&&window.chainQa.game.round===4&&window.chainQa.game.players.some(p=>p.id===${JSON.stringify(scenario.seller)}&&p.cash===10&&p.lastSalary===5)`,'exact next-round cash and wages');
 const current=await from(seller);
 assert.deepEqual(current.game.board.houses.find(h=>h.id===scenario.houseId).demand,['burger']);
 const mobile=await seller.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(mobile,{width:390,content:390});
 assert.deepEqual(log.pageErrors,[]);
 log.status={nativePlayers:2,byRealLegalServer:'first two rounds setup; third round actions native browser',billboardTarget:scenario.houseId,basePrice:10,royalty:5,income:15,beachPaid:5,round4Cash:10,round4Demand:'burger',payrollControls,mobile};
 await fs.writeFile(path.join(artifacts,'food-chain-deep-browser-qa.json'),JSON.stringify(log,null,2)+'\n');console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'food-chain-deep-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
