import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
import {startSourcePreview} from '../scripts/preview-source.mjs';

const artifacts=process.argv[2],full=process.env.BOARDGAME_WOLF_FULL==='1',balanced=process.env.BOARDGAME_WOLF_SIX_LAYOUT==='1';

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
 const pending=new Map(),resources=new Map(),updates=new Map();let seq=0;
 socket.addEventListener('message',({data})=>{
  const r=JSON.parse(data);
  if(r.id){const p=pending.get(r.id);if(p){pending.delete(r.id);if(r.error)p.reject(Error(JSON.stringify(r.error)));else p.resolve(r.result);}}
  if(r.method==='Network.requestWillBeSent'&&r.params.request.method==='POST'){
   const u=new URL(r.params.request.url);
   if(u.origin===url&&u.pathname.startsWith('/api/social')){
    const d=JSON.parse(r.params.request.postData??'{}'),op=u.pathname.split('/').at(-1);
    updates.set(r.sessionId+':'+r.params.requestId,{op,type:d.action?.type});
   }
  }
  if(r.method==='Network.responseReceived'){
   const action=updates.get(r.sessionId+':'+r.params.requestId);
   if(action)(log.responses??=[]).push({...action,http:r.params.response.status});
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
   const p=await until(()=>evaluate('(()=>{const e='+query(sel)+';if(!e||!e.getClientRects().length)return null;e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();for(const dy of [.5,.33,.68,.18,.84])for(const dx of [.5,.24,.76,.12,.88]){const x=r.x+r.width*dx,y=r.y+r.height*dy;if(e.contains(document.elementFromPoint(x,y)))return {x,y};}return null})()'),'visible clickable '+sel,5000);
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



 const names=['海岬','赤潮','松风','灯塔','云帆','晨星'];
 const pages=await Promise.all(names.map((_,i)=>page(i===1?390:1180,i===1?844:820,i===1)));
 async function seatGeometry(p){
  return p.evaluate(`(()=>{const q=s=>document.querySelector(s),root=q('[data-seat-layout="six-balanced"]');
   if(!root)return null;
   const side=sel=>[...root.querySelectorAll(sel+' .social-seat-entry')].map(n=>{const b=n.getBoundingClientRect(),f=n.querySelector('.seat-face').getBoundingClientRect();return {seat:Number(n.dataset.seat),id:n.dataset.playerId,x:Math.round(b.x),y:Math.round(b.y),width:Math.round(f.width),height:Math.round(f.height)};});
   return {left:side('.seats-left'),right:side('.seats-right'),empty:root.innerText.includes('等待入座'),width:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth};})()`);
 }
 async function requireBalanced(p,label){
  const x=await until(()=>seatGeometry(p),label,12000);
  assert.deepEqual(x.left.map(a=>a.seat),[1,2,3]);assert.deepEqual(x.right.map(a=>a.seat),[4,5,6]);
  assert.equal(new Set([...x.left,...x.right].map(a=>a.id)).size,6);
  // Desktop scrollbars can occupy part of innerWidth. Compare the actual scrollport, not the outer viewport.
  console.log(label,JSON.stringify({width:x.width,client:x.client,scroll:x.scroll,seatSize:[x.left[0].width,x.left[0].height]}));
  assert.equal(x.empty,false);assert.equal(x.client,x.scroll);assert(x.client>0&&x.client<=x.width);
  assert(x.left[0].x<x.right[0].x&&x.left[0].y<x.left[1].y&&x.right[0].y<x.right[1].y);
  assert([...x.left,...x.right].every(y=>y.width>=43&&y.height>=48));
  return x;
 }
 async function textButton(p,label,timeout=16000){
  const mark='button[data-test-choice]';
  await p.call('Page.bringToFront',{});
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>!x.matches(":disabled")&&x.getClientRects().length&&x.textContent.trim()===${JSON.stringify(label)});if(!b)return false;document.querySelectorAll("button[data-test-choice]").forEach(x=>delete x.dataset.testChoice);b.dataset.testChoice="yes";return true})()`),'native button '+label,timeout);
  await p.click(mark);
 }
 for(const [i,p] of pages.entries()){
  const profile=`localStorage.setItem("board-player-name",${JSON.stringify(names[i])});`;
  const readOnly=`const reader=window.fetch;window.fetch=async(...input)=>{
   const response=await reader(...input);const address=new URL(typeof input[0]==="string"?input[0]:input[0].url,location.href);
   if(response.ok&&address.origin===location.origin&&/^\\/api\\/social\\/SO[A-F0-9]{6}(?:\\/[-a-z]+)?$/.test(address.pathname))
    void response.clone().json().then(room=>{if(room.kind==="werewolf"&&(!window.wolfQa||room.version>=window.wolfQa.version))window.wolfQa=room}).catch(()=>{});return response;};`;
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:profile+readOnly});
 }
 const [host,...guests]=pages;
 const state=async p=>p.evaluate('window.wolfQa??null');
 const allStates=()=>Promise.all(pages.map(state));
 const waitFor=async(p,expression,label,timeout)=>until(()=>p.evaluate(expression),label,timeout);
 const allScope=(expression,label,timeout)=>Promise.all(pages.map(p=>waitFor(p,expression,label,timeout)));
 await host.navigate('/');
 await host.click('a[href="/werewolf"]');
 await waitFor(host,'document.querySelector(".social-entry")?.textContent.includes("创建房间")','native werewolf illustration and landing',32000);
 await textButton(host,'创建房间');
 const n=await waitFor(host,'document.querySelector(".social-room-heading")?.textContent.match(/\\d{6}/)?.[0]','public room number');
 await host.evaluate(`(()=>{const e=document.querySelector('select[aria-label="规则版型"]');e.value='classic';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await waitFor(host,'window.wolfQa?.preset.variant==="classic"','6-seat configuration');
 await host.click('.social-lobby label.check-line input');
 await waitFor(host,'window.wolfQa?.preset.sheriff===false','this scenario opts out of sheriff');
 for(const p of guests){
  await p.navigate('/?room='+n);
  await p.call('Page.bringToFront',{});
  await p.locate('details.room-join > summary');
  if(!await p.evaluate('document.querySelector("details.room-join")?.open'))await p.click('details.room-join > summary');
  await textButton(p,'确认加入');
  await textButton(p,'准备');
  await waitFor(p,'[...document.querySelectorAll("button")].some(x=>x.textContent.trim()==="取消准备")','prepared guest');
 }
 await until(async()=>{const r=await state(host);return r?.seats?.length===6&&r.membership?.canStart;},'six authorised seats ready');
 await textButton(host,'开始游戏');
 await Promise.all(pages.map(p=>p.locate('[data-role-deal]')));
 const hidden=await Promise.all(pages.map(p=>p.evaluate('document.querySelectorAll(".opening-seat-card:not([data-own-seat]) .opening-seat-front").length')));
 assert.deepEqual(hidden,Array(6).fill(0));
 await allScope('Boolean(document.querySelector(".opening-seat-card[data-own-seat] .opening-seat-front"))','each original private flip',14000);
 await pages[1].call('Page.bringToFront',{});
 await waitFor(pages[1],'Boolean(document.querySelector(".own-deal-card[data-face=front] .opening-front strong"))','phone sees face of its own card',10500);
 await pages[1].capture('狼人杀-手机本人身份.png');
 await allScope('window.wolfQa?.game?.myRole','all authoritative private roles',20000);
 const own=await allStates();
 const roles=Object.fromEntries(own.map((r,i)=>[r.myId,{p:pages[i],role:r.game.myRole}]));
 assert.deepEqual(Object.values(roles).map(a=>a.role).sort(),['seer','villager','villager','witch','wolf','wolf']);
 const seer=Object.values(roles).find(r=>r.role==='seer').p,witch=Object.values(roles).find(r=>r.role==='witch').p;
 const wolves=Object.values(roles).filter(r=>r.role==='wolf').map(r=>r.p);
 const victim=Object.keys(roles).find(id=>roles[id].role==='villager'),checked=Object.keys(roles).find(id=>roles[id].role==='wolf');
 const avatar=id=>'.social-seat-entry[data-player-id="'+id+'"] .seat-face';
 okay('Six real browsers each flip just their own card in a six-human board using no voice.');
 const startNight=Date.now();
 await waitFor(seer,'window.wolfQa?.game?.phase==="night-seer"&&!!window.wolfQa?.game?.targetAction&&(!window.wolfQa.game.nightCue||window.wolfQa.game.nightCue.step==="act")','seer action opens',90000);
 await seer.call('Page.bringToFront',{});
 await seer.click(avatar(checked));
 const label=(await state(seer)).game.targetAction.label;
 await textButton(seer,label);
 await waitFor(seer,'window.wolfQa?.game?.knowledge?.some(k=>k.wolf===true||k.role==="wolf")','private check result',12000);
 for(const p of pages.filter(p=>p!==seer))assert(!(await state(p)).game.knowledge?.length);
 okay('Seer checks a real wolf via own avatar action; all other seats have no copy of the clue.');
 for(const p of wolves){
  await waitFor(p,'document.querySelector(".wolf-team-choice")?.textContent.includes("选择目标")','night wolf chooses during native window',90000);
  await p.call('Page.bringToFront',{});
  await p.click(avatar(victim));
  await waitFor(p,`window.wolfQa?.game?.wolfChoices?.[window.wolfQa.myId]===${JSON.stringify(victim)}`,'server confirms the active wolf independently');
 }
 for(const p of pages.filter(p=>!wolves.includes(p)))assert(!Object.keys((await state(p)).game.wolfChoices??{}).length);
 okay('Both real wolves individually select the same target on the shared wolf-only pick map.');
 await waitFor(witch,'window.wolfQa?.game?.witchWindow?.stage==="heal"&&Boolean(document.querySelector(".witch-choice.healing"))','witch sees a real heal window from their own chosen seat',90000);
 assert.equal((await state(witch)).game.witch.victim,victim);
 await textButton(witch,'使用解药',10000);
 await waitFor(witch,'window.wolfQa?.game?.witchWindow?.heal===true','real healing accepted');
 for(const p of pages.filter(p=>p!==witch))assert(!(await state(p)).game.witchWindow);
 await allScope('window.wolfQa?.game?.phase==="speech"', 'all seats reach real daytime without loss',90000);
 const firstDawnSeconds=Math.round((Date.now()-startNight)/1000);
 const after=await allStates();
 assert(after.every(r=>r.game.players.filter(o=>o.alive).length===6));
 let layouts;
 if(balanced){
  layouts={desktop:await requireBalanced(host,'desktop day-one balanced six'),mobile:await requireBalanced(pages[1],'390px day-one balanced six')};
  const numbers=layout=>[...layout.left,...layout.right].map(a=>a.id);
  assert.deepEqual(numbers(layouts.mobile),after[1].seats.map(s=>s.id));
  assert.deepEqual(numbers(layouts.desktop),numbers(layouts.mobile));
  await host.call('Page.bringToFront',{});await host.capture('狼人杀-桌面六席3加3.png');
  await pages[1].call('Page.bringToFront',{});await pages[1].capture('狼人杀-390px六席3加3.png');
 }
 okay('Two real wolves agree, only witch sees their target when acting, and healing leaves all six alive through dawn.');
 for(let i=0;i<6;i++){
  const speaker=await until(async()=>{
   const views=await allStates();
   for(const [ix,view] of views.entries())if(view?.game?.phase==='speech'&&view.game.speech.index===i&&view.game.speech.order[i]===view.myId)return pages[ix];
   return false;
  },'native speaker '+String(i+1),20000);
  await textButton(speaker,'结束我的发言');
 }
 await allScope('window.wolfQa?.game?.phase==="day-vote"&&Boolean(window.wolfQa.game.targetAction)','six reach actual ballot',35000);
 for(const p of pages){
  const r=await state(p),target=r.myId===checked?victim:checked;
  await p.call('Page.bringToFront',{});
  await p.click(avatar(target));
  await waitFor(p,`window.wolfQa?.game?.targetSelection?.includes(${JSON.stringify(target)})`,'authoritative ballot draft',6000);
  await textButton(p,r.game.targetAction.label,6000);
 }
 await allScope(`window.wolfQa?.game?.players.some(p=>p.id===${JSON.stringify(checked)}&&p.alive===false)`,'public ballot resolves the elected target',60000);
 const departed=roles[checked].p;
 const resolved=await waitFor(departed,'window.wolfQa?.game?.round>=2?"night":window.wolfQa?.game?.phase==="last-words"?"last-words":null','day elimination speech or next night',25000);
 if(resolved==='last-words')await textButton(departed,'结束我的发言');
 await allScope('window.wolfQa?.game?.round>=2','survivors reach the second night',65000);
 await pages[1].call('Page.bringToFront',{});
 await pages[1].capture('狼人杀-手机次夜原生桌面.png');
 const mobile=await pages[1].evaluate('({width:innerWidth,content:document.documentElement.scrollWidth,voice:document.querySelector(".social-room-voice")?.getClientRects().length??0})');
 assert.deepEqual(mobile,{width:390,content:390,voice:0});
 log.status={players:6,preset:'classic, no sheriff',firstDawnSeconds,seerCluePrivate:true,wolfPicksPrivate:true,witchHealPrivate:true,firstDayEliminations:1,mobile,completed:'six-browser first night and day vote to next night, not a complete match'};
 if(full){
  const secondNightAt=Date.now();
  const remainingWolf=Object.keys(roles).find(id=>roles[id].role==='wolf'&&id!==checked);
  const livingCivilian=Object.keys(roles).find(id=>roles[id].role==='villager'&&id!==victim);
  const wolf=roles[remainingWolf].p,returning=roles[livingCivilian].p;
  const original=(await state(returning));
  assert.equal(original.game.round,2);
  await returning.navigate('/werewolf?room='+encodeURIComponent(original.code));
  const returned=await until(async()=>{
   const a=await state(returning);
   return a?.game?.round===2&&a.myId===original.myId&&a.game.myRole==='villager'?a:false;
  },'second-night actual reload restores original seat and own card');
  assert.equal(returned.game.createdAt,original.game.createdAt);
  assert.equal(returned.roomHub.number,n);
  assert(!returned.game.knowledge?.length&&!returned.game.wolfChoices);
  assert.equal(await returning.evaluate('Boolean(document.querySelector(".game-awards[data-awards=werewolf]"))'),false);
  await waitFor(seer,'window.wolfQa?.game?.round===2&&window.wolfQa?.game?.phase==="night-seer"&&!!window.wolfQa?.game?.targetAction&&window.wolfQa.game.nightCue?.step==="act"','second night seer window',85000);
  await seer.call('Page.bringToFront',{});
  await seer.click(avatar(remainingWolf));
  await textButton(seer,(await state(seer)).game.targetAction.label);
  await waitFor(seer,`window.wolfQa?.game?.knowledge?.some(k=>k.round===2&&k.target===${JSON.stringify(remainingWolf)}&&(k.wolf===true||k.role==="wolf"))`,'second night clue only to seer',12000);
  for(const p of pages.filter(p=>p!==seer))assert(!(await state(p)).game.knowledge?.length);
  await waitFor(wolf,'window.wolfQa?.game?.round===2&&document.querySelector(".wolf-team-choice")?.textContent.includes("选择目标")','second night one surviving wolf acts',85000);
  await wolf.call('Page.bringToFront',{});
  await wolf.click(avatar(victim));
  await waitFor(wolf,`window.wolfQa?.game?.wolfChoices?.[window.wolfQa.myId]===${JSON.stringify(victim)}`,'second authorised wolf choice');
  for(const p of pages.filter(p=>p!==wolf)){
   const view=(await state(p)).game;
   assert(!Object.keys(view.wolfChoices??{}).length);
  }
  const healUnavailable=await until(async()=>{
   const {game}=await state(witch);
   if(game.round!==2||game.witchWindow?.stage!=='heal')return false;
   assert.equal(game.witch.heal,false);
   return true;
  },'used potion unavailable during normal second healing window',85000);
  assert(healUnavailable);
  for(const p of pages.filter(p=>p!==witch))assert(!(await state(p)).game.witchWindow);
  await allScope('window.wolfQa?.game?.round===2&&window.wolfQa?.game?.phase==="speech"','second real dawn reaches its living players',95000);
  const secondDawnSeconds=Math.round((Date.now()-secondNightAt)/1000);
  const afterSecond=await allStates();
  assert(afterSecond.every(r=>r.game.lastDeaths.includes(victim)&&r.game.players.filter(p=>p.alive).length===4));
  assert(afterSecond.every(r=>r.game.players.every(p=>p.role===undefined)));
  okay('Original second night kept roles private, used no potion twice, then removed the wolf target at dawn.');
  for(let i=0;i<4;i++){
   const speaker=await until(async()=>{
    const views=await allStates();
    return pages[views.findIndex(v=>v?.game?.phase==='speech'&&v.game.round===2&&v.game.speech.index===i&&v.game.speech.order[i]===v.myId)]??false;
   },'second-day native speech '+(i+1),20000);
   const before=(await state(speaker)).game.speech.index;
   for(let retry=0;retry<3;retry++){
    const v=await state(speaker);
    if(v.game.phase!=='speech'||v.game.speech.index!==before||v.game.speech.order[before]!==v.myId)break;
    await textButton(speaker,'结束我的发言',7000);
    await delay(350);
   }
  }
  await allScope('window.wolfQa?.game?.phase==="day-vote"&&window.wolfQa.game.round===2','all six receive second day public ballot phase',35000);
  for(const p of [roles[checked].p,roles[victim].p]){
   const r=await state(p);
   assert(!r.game.eligibleVoters.includes(r.myId));assert(!r.game.targetAction);
  }
  const voters=pages.filter((_,i)=>afterSecond[i].game.players.find(p=>p.id===afterSecond[i].myId).alive);
  assert.equal(voters.length,4);
  let officialAbstention=false;
  for(const p of voters){
   const r=await state(p),target=r.myId===remainingWolf?livingCivilian:remainingWolf;
   if(balanced&&r.myId===livingCivilian){
    await textButton(p,'弃票',6500);
    await waitFor(p,'window.wolfQa.game.hasVoted||window.wolfQa.game.phase==="finished"','authoritative native abstention');
    officialAbstention=true;
    continue;
   }
   await p.call('Page.bringToFront',{});
   await p.click(avatar(target));
   await waitFor(p,`window.wolfQa?.game?.targetSelection?.includes(${JSON.stringify(target)})`,'second private ballot selection accepted',8500);
   await textButton(p,r.game.targetAction.label,6500);
   await waitFor(p,'window.wolfQa.game.hasVoted||window.wolfQa.game.phase==="finished"','authoritative second ballot accepted',8500);
   const onlooker=(await state(roles[checked].p)).game;
   if(onlooker.phase==='day-vote'){
    assert(!onlooker.synchronousBallot?.actions&&!onlooker.targetSelection?.length);
    assert(!onlooker.voteHistory.some(v=>v.round===2));
   }
  }
  await allScope('window.wolfQa?.game?.phase==="finished"&&window.wolfQa.game.winner==="good"','normal authoritative good victory',65000);
  await allScope("document.querySelector('.game-awards[data-awards=werewolf] .game-awards-title')?.textContent==='好人阵营获胜'",'original visible good victory award');
  const finals=await allStates();
  assert(finals.every(r=>r.game.players.every(p=>p.role)&&r.game.voteHistory.length>=2&&r.game.voteHistory.at(-1).counts[remainingWolf]===(balanced?2:3)));
  assert(finals.every(r=>r.game.players.filter(p=>p.alive).length===3));
  if(balanced){
   assert(officialAbstention&&finals.every(r=>r.game.voteHistory.at(-1).votes[livingCivilian]===null));
   layouts.finished=await requireBalanced(pages[1],'390px completed room retains the original six slots');
   assert.deepEqual([...layouts.finished.left,...layouts.finished.right].map(p=>p.id),[...layouts.mobile.left,...layouts.mobile.right].map(p=>p.id));
   assert.equal(await pages[1].evaluate('document.querySelectorAll("[data-seat-layout=six-balanced] .social-seat-entry.eliminated").length'),3);
   await pages[1].call('Page.bringToFront',{});await pages[1].capture('狼人杀-390px保留已出局座位.png');
  }
  await host.call('Page.bringToFront',{});
  await host.capture('狼人杀-两夜两轮投票后结算.png');
  const match=finals[0].game.createdAt;
  assert(finals.every(r=>r.game.createdAt===match));
  const hostIsGated=await host.evaluate(`[...document.querySelectorAll('.social-table-controls button')].some(b=>b.disabled&&b.textContent.trim()==='开始')`);
  assert(hostIsGated);
  for(const p of guests){
   assert.equal(await p.evaluate(`[...document.querySelectorAll('.social-table-controls button')].some(b=>b.textContent.trim()==='开始')`),false);
   await textButton(p,'准备',15000);
   await waitFor(p,'window.wolfQa?.seats.some(s=>s.id===window.wolfQa.myId&&s.ready)','each guest readies after this same match',13000);
  }
  await textButton(host,'开始',20000);
  await allScope(`window.wolfQa?.game?.phase==='deal-roles'&&window.wolfQa.game.createdAt>${match}`,'same room opens a new role-deal',14000);
  const redealt=await allStates();
  assert(redealt.every((r,i)=>r.roomHub.number===n&&r.code===finals[i].code&&r.myId===finals[i].myId&&r.game.players.every(p=>!p.role&&p.alive)&&!(r.game.voteHistory??[]).length&&!r.game.winner));
  await pages[1].call('Page.bringToFront',{});
  const newAllHidden=await pages[1].evaluate('document.querySelectorAll(".opening-seat-card:not([data-own-seat]) .opening-seat-front").length');
  assert.equal(newAllHidden,0);
  await pages[1].capture('狼人杀-同桌复赛重新发牌.png');
  await allScope(`window.wolfQa?.game?.createdAt>${match}&&window.wolfQa.game.myRole&&window.wolfQa.game.players.every(p=>!p.role)&&!document.querySelector('.game-awards[data-awards=werewolf]')`,'new own role available with no old outcome',16000);
  if(balanced)layouts.newDeal=await requireBalanced(pages[1],'same room new deal remains balanced');
  log.status={...log.status,...(balanced&&{balancedSix:layouts,officialAbstention,threeEliminatedRemainVisible:true}),completed:'two full nights, two daytime ballots, good victory, original room rematch',secondDawnSeconds,
   originalReload:true,secondPrivateCheck:true,spentPotionCannotReuse:true,secondDeaths:1,dayTwoVotes:4,eliminatedPlayersCannotVote:true,winner:'good',
   rolesRevealedOnlyFinished:true,hostStartsOnlyWhenReady:true,guestCannotStartFromOriginalControls:true,readyGuests:5,freshIdentityAndBallots:true,visibleVictoryAward:true,noOldAwardInNewGame:true};
  okay('Six original browsers complete two real nights and two votes, then the same room deals a new match.');
 }
 assert.deepEqual(log.pageErrors,[]);
 await fs.writeFile(path.join(artifacts,'werewolf-browser-qa.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'werewolf-browser-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally{
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
