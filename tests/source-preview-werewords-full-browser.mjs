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
  if(r.method==='Network.requestWillBeSent'&&r.params.request.postData&&new URL(r.params.request.url).pathname.endsWith('/action')){
   const a=JSON.parse(r.params.request.postData).action;
   if(a)(log.actions??=[]).push({type:a.type,answer:a.answer??undefined});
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



 const names=['边桐','灯塔','松风','曜石','云帆'];
 const pages=await Promise.all(names.map((_,i)=>page(i===1?390:1180,i===1?844:820,i===1)));
 async function button(p,label,scope='body'){
  await p.call('Page.bringToFront',{});
  const mark='button[data-test-choice]';
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(scope+' button')})].find(x=>!x.matches(":disabled")&&x.textContent.trim()===${JSON.stringify(label)});if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`),'real button '+label,16000);
  await p.click(mark);
 }
 for(const [i,p] of pages.entries()){
  const profile=`localStorage.setItem("board-player-name",${JSON.stringify(names[i])});`;
  const readOnly=`window.wordsHistory=[];const reader=window.fetch;window.fetch=async(...input)=>{
   const response=await reader(...input),address=new URL(typeof input[0]==="string"?input[0]:input[0].url,location.href);
   if(response.ok&&address.origin===location.origin&&/^\\/api\\/social\\/SO[A-F0-9]{6}(?:\\/[-a-z]+)?$/.test(address.pathname))
    void response.clone().json().then(room=>{if(room.kind!=="werewords"||window.wordsQa&&room.version<window.wordsQa.version)return;window.wordsQa=room;if(room.game){const g=room.game;window.wordsHistory.push({at:g.createdAt,phase:g.phase,step:g.nightCue?.step,window:g.nightCue?.id,clue:g.nightClue?.text??null,word:g.word??null,role:g.myRole??null});}}).catch(()=>{});return response;};`;
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:profile+readOnly});
 }
 const [host,...guests]=pages;
 const from=p=>p.evaluate('window.wordsQa??null');
 const allStates=()=>Promise.all(pages.map(from));
 const all=(expression,label,timeout=23000)=>Promise.all(pages.map(p=>until(()=>p.evaluate(expression),label,timeout)));
 async function findStage(predicate,label){
  return until(async()=>{const views=await allStates();for(const [i,r] of views.entries())if(r&&predicate(r))return{p:pages[i],r};return false;},label,20000);
 }
 const avatar=id=>'.social-seat-entry[data-player-id="'+id+'"] .seat-face';
 async function speak(n){
  for(let step=0;step<n;step++){
   const {p,r}=await findStage(r=>r.game?.phase==='speech'&&r.game.speech.index===step&&r.game.speech.order[step]===r.myId,'real speaker '+(step+1));
   await button(p,'结束我的发言');
   await all(`(window.wordsQa?.version??0)>${r.version}`,'all received speech handoff');
  }
 }
 await host.navigate('/');
 await host.click('a[href="/werewords"]');
 await until(()=>host.evaluate('document.querySelector(".social-entry")?.textContent.includes("创建房间")'),'original loading and entry ready',32000);
 await button(host,'创建房间');
 const n=await until(()=>host.evaluate('document.querySelector(".social-room-heading")?.textContent.match(/\\d{6}/)?.[0]'),'six-digit room number');
 const original=await until(()=>host.evaluate('window.wordsQa?.code'),'initial authoritative room payload');
 for(const p of guests){
  await p.navigate('/?room='+n);
  await p.call('Page.bringToFront',{});
  await p.locate('details.room-join[open] input');
  await button(p,'确认加入');
  await button(p,'准备');
  await until(()=>p.evaluate('[...document.querySelectorAll("button")].some(x=>x.textContent.trim()==="取消准备")'),'real guest is prepared');
 }
 await until(()=>host.evaluate(`window.wordsQa?.seats.length===${pages.length}&&window.wordsQa?.membership.canStart&&window.wordsQa.seats.every(s=>s.id===window.wordsQa.host||s.ready)`),'host sees all five exact ready seats');
 await button(host,'开始游戏');
 const gameQuestions=[];
 let firstCreated=null;
 for(const [round,chose] of ['风铃','松塔'].entries()){
  await all('window.wordsQa?.game?.phase==="mayor-setup"','true first public mayor after native deal',35000);
  const {p:mayor,r}=await findStage(r=>r.game?.phase==='mayor-setup'&&r.game.mayor===r.myId,'only real mayor can choose');
  const createdAt=r.game.createdAt;
  assert.equal(r.code,original);
  if(round===0)firstCreated=createdAt;else assert.notEqual(createdAt,firstCreated);
  await button(mayor,'担任市长','.words-controls');
  const input='input[aria-label="自定义词语"]';
  await mayor.locate(input);
  assert.equal(await mayor.evaluate(mayor.query(input)+'?.value'),'','fresh round must not retain the previous word draft');
  for(const p of pages.filter(x=>x!==mayor))assert(!await p.evaluate('Boolean(document.querySelector("input[aria-label=自定义词语]"))'));
  await mayor.click(input);
  await mayor.call('Input.insertText',{text:chose});
  assert.equal(await mayor.evaluate(mayor.query(input)+'?.value'),chose);

  await button(mayor,'确认选词','.words-controls');
  await all(`window.wordsHistory.some(row=>row.at===${createdAt}&&row.phase==="night-words")`,'each actual seat sees native night',30000);
  await all('window.wordsQa?.game?.phase==="guess"','pure runtime night transitions to questions',42000);
  const room=await allStates();
  const actors=Object.fromEntries(room.map((r,i)=>[r.myId,{p:pages[i],role:r.game.myRole}]));
  assert.deepEqual(Object.values(actors).map(x=>x.role).sort(),['mayor','villager','wolf','wolf','wordseer']);
  for(const [id,{p,role}] of Object.entries(actors)){
   const history=await p.evaluate(`window.wordsHistory.filter(row=>row.at===${createdAt})`);
   const clues=history.filter(row=>row.clue!==null);
   if(role==='wolf'||role==='wordseer'){
    assert(clues.length>0,role+' had a real private clue');
    const ok=clues.every(row=>row.clue===chose&&row.step==='act'&&row.window===(role==='wolf'?'wolves':'seer'));
    if(!ok)(log.nightDiagnostics??=[]).push({round,role,wanted:chose,actual:clues.slice(0,16)});
    assert(ok);
   }else assert.deepEqual(clues,[]);
   if(role==='villager')assert(history.every(row=>row.word===null));
  }
  okay('Round '+String(round+1)+': original night windows show the exact word only to authorized seer or wolf clients during their own windows, never to the villager.');
  assert(room.every(x=>x.game.firstDraw.direction==='counterclockwise'));
  if(round===0){
   for(let i=0;i<40;i++){
    await mayor.call('Page.bringToFront',{});
    let view;
    for(let chance=0;chance<3;chance++){
     view=await from(mayor);
     if(view.game.answers.length===i+1)break;
     assert.equal(view.game.answers.length,i,'do not duplicate an authoritative previous answer');
     await until(()=>mayor.evaluate('Boolean(document.querySelector(".words-answer.no:not(:disabled)"))'),'native no-answer control');
     const phaseBefore=(await from(mayor)).game.phase;
     await mayor.click('.words-answer.no');
     try{
      view=await until(async()=>{const r=await from(mayor);return r.game.answers.length===i+1&&r;},'actual answer acknowledged '+(i+1),3600);
      break;
     }catch(error){
      log.buttonDiagnostics??=[];
      view=await from(mayor);
      log.buttonDiagnostics.push({i,phaseBefore,phase:view.game.phase,n:view.game.answers.length,version:view.version,visible:await mayor.evaluate('document.querySelector(".social-error")?.textContent??null')});
      if(chance===2)throw error;
     }
    }
    assert.equal(view.game.answers.length,i+1);
    if(view.game.phase==='question-review')await button(mayor,i===39?'结束问答':'继续问答','.words-controls');
   }
   await all('window.wordsQa?.game?.phase==="speech"','40 answers complete and public speeches all open');
   await speak(4);
   await all('window.wordsQa?.game?.phase==="word-vote"','remaining four real voters are eligible');
   const votedFor=Object.keys(actors).find(id=>actors[id].role==='wolf');
   const spare=Object.keys(actors).find(id=>actors[id].role==='villager');
   const voters=Object.entries(actors).filter(([id,a])=>a.role!=='mayor');
   for(let i=0;i<voters.length;i++){
    const [id,{p}]=voters[i],target=id===votedFor?spare:votedFor;
    await p.call('Page.bringToFront',{});await p.click(avatar(target));
    await button(p,'确认指认','.words-controls');
    await until(()=>p.evaluate('window.wordsQa?.game?.hasVoted===true||window.wordsQa?.game?.phase==="finished"'),'native confirmed vote');
   }
   await all('window.wordsQa?.game?.phase==="finished"&&window.wordsQa.game.winner==="good"','true 40-door ballot good wins');
   gameQuestions.push(40);
   await pages[1].call('Page.bringToFront',{});await pages[1].evaluate('document.querySelector(".social-table-controls").scrollIntoView({block:"center"})');
   await pages[1].capture('狼人真言-指认后再开.png');
  }else{
   await mayor.click('.words-answer.correct');
   await all('window.wordsQa?.game?.phase==="question-review"','actual one correct answer enters review');
   await button(mayor,'确认猜对，开始发言','.words-controls');
   await all('window.wordsQa?.game?.phase==="speech"','fresh final speeches');
   await speak(5);
   await all('window.wordsQa?.game?.phase==="find-seer"','two real wolves share the final chance');
   const target=Object.keys(actors).find(id=>actors[id].role==='wordseer');
   for(const [id,{p}] of Object.entries(actors).filter(([id,a])=>a.role==='wolf')){
    await p.call('Page.bringToFront',{});await p.click(avatar(target));
    await until(()=>p.evaluate(`window.wordsQa?.game?.wolfChoices?.[window.wordsQa.myId]===${JSON.stringify(target)}`),'that wolf independently selects the seer');
    await button(p,'确认刀口','.words-controls');
    await until(()=>p.evaluate('window.wordsQa?.game?.hasAccused===true||window.wordsQa?.game?.phase==="finished"'),'that wolf confirms the pick');
   }
   await all('window.wordsQa?.game?.phase==="finished"&&window.wordsQa.game.winner==="evil"','real aligned guesses resolve to wolf win');
   gameQuestions.push(1);
  }
  const results=await allStates();
  assert(results.every(x=>x.game.word===chose&&x.game.winner===(round===0?'good':'evil')));
  for(const p of guests)await button(p,'准备','.room-replay-center');
  await until(()=>host.evaluate(`window.wordsQa?.seats.length===${pages.length}&&window.wordsQa?.membership.canStart&&window.wordsQa.seats.every(s=>s.id===window.wordsQa.host||s.ready)`),'host sees all four ready again');
  await button(host,'开始','.room-replay-center');
  await all(`window.wordsQa?.game?.phase==="deal-roles"&&window.wordsQa.game.createdAt!==${createdAt}&&window.wordsQa.code===${JSON.stringify(original)}`,'new blank deal in the very same real room');
  assert((await allStates()).every(x=>!x.game.word));
 }
 const mobile=await pages[1].evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(mobile,{width:390,content:390});assert.deepEqual(log.pageErrors,[]);
 assert.equal(log.actions.filter(a=>a.type==='answer').length,41);
 log.status={nativeSeats:5,readyVersionConflictsRecovered:log.resourceWarnings?.filter(r=>r.status===409&&r.path.endsWith('/ready')).length??0,gameQuestions,outcomes:['good','evil'],sameRoomRematches:2,mobile};
 await fs.writeFile(path.join(artifacts,'werewords-two-browser-matches.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'werewords-two-match-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
