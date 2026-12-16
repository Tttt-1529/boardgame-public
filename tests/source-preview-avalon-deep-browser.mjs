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
 const pending=new Map(),resources=new Map(),requests=new Map();let seq=0;
 socket.addEventListener('message',({data})=>{
  const r=JSON.parse(data);
  if(r.id){const p=pending.get(r.id);if(p){pending.delete(r.id);if(r.error)p.reject(Error(JSON.stringify(r.error)));else p.resolve(r.result);}}
  if(r.method==='Network.requestWillBeSent'&&r.params.request.method==='POST'&&new URL(r.params.request.url).pathname.startsWith('/api/social/')&&r.params.request.postData){
   const body=JSON.parse(r.params.request.postData),op=new URL(r.params.request.url).pathname.split('/').at(-1);
   requests.set(r.sessionId+':'+r.params.requestId,{op,type:body.action?.type});
  }
  if(r.method==='Network.responseReceived'){
   const initiated=requests.get(r.sessionId+':'+r.params.requestId);
   if(initiated)(log.responses??=[]).push({...initiated,http:r.params.response.status});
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



 const names=['灯塔','石桥','月湾','松风','晨钟'];
 const pages=await Promise.all(names.map((_,i)=>page(i===1?390:1180,i===1?844:820,i===1)));
 const [host,...guests]=pages;
 async function button(p,label,root='body'){
  await p.call('Page.bringToFront',{});
  await until(()=>p.evaluate(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(root+' button')})].find(x=>!x.disabled&&x.getClientRects().length&&x.textContent.trim()===${JSON.stringify(label)});if(!b)return false;document.querySelectorAll("button[data-deep-choice]").forEach(x=>delete x.dataset.deepChoice);b.dataset.deepChoice="yes";return true})()`),'native '+label,21000);
  await p.click('button[data-deep-choice]');
 }
 for(const [i,p] of pages.entries()){
  const name='localStorage.setItem("board-player-name",'+JSON.stringify(names[i])+');';
  const observe=`const read=window.fetch;window.fetch=async(...args)=>{const response=await read(...args),u=new URL(typeof args[0]==="string"?args[0]:args[0].url,location.href);
   if(response.ok&&u.origin===location.origin&&/^\\/api\\/social\\/SO[A-F0-9]{6}(?:\\/[-a-z]+)?$/.test(u.pathname))void response.clone().json().then(v=>{if(v.kind==="avalon"&&(!window.avalonQa||v.version>=window.avalonQa.version))window.avalonQa=v;}).catch(()=>{});
   return response;};`;
  await p.call('Page.addScriptToEvaluateOnNewDocument',{source:name+observe});
 }
 const read=p=>p.evaluate('window.avalonQa??null');
 const all=(expr,label,timeout=29000)=>Promise.all(pages.map(p=>until(()=>p.evaluate(expr),label,timeout)));
 const visibleRole=async()=>{
  const states=await Promise.all(pages.map(read));
  return states.every(r=>r?.game?.myRole)?states:false;
 };
 const seat=(id)=>'.social-seat-entry[data-player-id="'+id+'"] .seat-face:enabled';
 async function speechOr(phase){
  let steps=0;
  while(true){
   const result=await until(async()=>{
    const views=await Promise.all(pages.map(read));
    if(views.every(v=>v?.game?.phase===phase))return {done:true};
    for(const [i,v] of views.entries())if(v?.game?.phase==='speech'&&v.game.speech.order[v.game.speech.index]===v.myId)return {i,v};
    return false;
   },'current speaker or '+phase,40000);
   if(result.done)return steps;
   const {i,v}=result;
   const advanced=async()=>{
    const n=await read(pages[i]);return n.version>v.version&&(n.game.phase!=='speech'||n.game.speech.index!==v.game.speech.index);
   };
   for(let tries=0;tries<3;tries++){
    if(await advanced())break;
    await button(pages[i],'结束我的发言');
    try{await until(advanced,'real speech changes authority',3500);break;}
    catch(error){
     const now=await read(pages[i]);
     if(tries>=2||now.game.phase!=='speech'||now.game.speech.index!==v.game.speech.index||now.game.speech.order[now.game.speech.index]!==now.myId)throw error;
     (log.speechRetries??=[]).push({slot:i,version:now.version});
    }
   }
   assert(++steps<=15);
  }
 }
 async function select(p,id,condition,label){
  await p.call('Page.bringToFront',{});
  await p.click(seat(id));
  await until(async()=>condition(await read(p)),label,6500);
 }

 await host.navigate('/');
 await host.click('a[href="/avalon"]');
 await until(()=>host.evaluate('document.querySelector(".social-entry")?.textContent.includes("创建房间")'),'entry artwork ready',32000);
 await button(host,'创建房间');
 await host.locate('select[aria-label=发车投票]');
 await host.evaluate('(()=>{const s=document.querySelector("select[aria-label=发车投票]");s.value="anonymous";s.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await until(()=>host.evaluate('window.avalonQa?.preset.teamVote==="anonymous"'),'server accepted anonymous table setting');
 const number=await until(()=>host.evaluate('document.querySelector(".social-room-heading")?.textContent.match(/\\d{6}/)?.[0]'),'visible six-digit invite');
 for(const p of guests){
  await p.navigate('/?room='+number);
  await p.call('Page.bringToFront',{});
  await p.locate('details.room-join > summary');
  if(!await p.evaluate('document.querySelector("details.room-join")?.open'))await p.click('details.room-join > summary');
  await p.locate('details.room-join[open] input');
  await button(p,'确认加入');
  await button(p,'准备');
 }
 await until(()=>host.evaluate('window.avalonQa?.membership.canStart&&window.avalonQa?.seats.length===5'),'all four original guests ready');
 await button(host,'开始游戏');
 await all('window.avalonQa?.game?.phase==="speech"','real private cards and initial first speech',35000);
 const seed=await until(visibleRole,'original roles');const ourRoom=seed[0].code,match=seed[0].game.createdAt;
 assert(Number.isSafeInteger(match)&&seed.every(r=>r.game.createdAt===match),'a real public match identity, not undefined');
 okay('Five native seats received their own roles');
 const p=guests[0],before=await read(p);
 assert(seed.every(r=>r.game.players.every(s=>!s.role||s.id===r.myId)));
 await p.call('Page.bringToFront',{});
 await p.click('.room-header-leave:not(:disabled)');
 await until(()=>p.evaluate('location.pathname==="/"&&!new URLSearchParams(location.search).has("room")'),'official leave returns to the hall',12000);
 await all('true','browser live');
 await p.navigate('/?room='+number);
 await until(()=>p.evaluate('window.avalonQa?.membership.away===true'),'original retained seat after reopening the invite',17000);
 const away=await read(p);
 assert.equal(away.code,ourRoom);assert.equal(away.myId,before.myId);assert.equal(away.game.myRole,before.game.myRole);
 await button(p,'接回操作','.room-header-actions');
 await until(()=>p.evaluate('window.avalonQa?.membership.away===false'),'the actual native resume clears away');
 const back=await read(p);
 assert.equal(back.game.createdAt,match);assert.equal(back.myId,before.myId);
 assert.equal(back.game.myRole,before.game.myRole);
 assert(back.game.players.every(x=>!x.role||x.id===back.myId));
 await all(`window.avalonQa?.version>=${back.version}`,'all five clients learn the resumed room version');
 okay('Returned through actual invite and resumed same game, seat and private role');
 log.status.reentry={viaRealLeaveAndInvite:true,sameRoom:true,sameRound:true,sameSeat:true,sameRole:true,othersHidden:true};

 const loyal=seed.filter(r=>!['assassin','morgana','mordred','minion','oberon'].includes(r.game.myRole)).map(r=>r.myId);
 assert.equal(loyal.length,3);
 for(let q=1;q<=3;q++){
  await speechOr('propose');
  const views=await Promise.all(pages.map(read)),i=views.findIndex(v=>v.myId===v.game.leader),captain=pages[i];
  assert(i>=0);
  const team=loyal.slice(0,views[i].game.teamSize);assert.equal(team.length,views[i].game.teamSize);
  for(const who of team)await select(captain,who,r=>r.game.draftTeam.includes(who),'private team selection');
  await button(captain,'确认发车');
  await all('window.avalonQa?.game?.phase==="team-vote"','all original seats receive the ballot');
  await button(pages.at(-1),'反对','[data-ballot-controls=team]');
  await all('window.avalonQa?.game?.ballotArrivals?.length===1','only arrival is shared before revealed');
  const pending=await Promise.all(pages.map(read));
  pending.forEach((r,i)=>{assert.equal(r.game.ownBallot,i===4?false:null);assert(r.game.ballotArrivals.every(x=>!('yes' in x)));});
  for(const voter of pages.slice(0,-1))await button(voter,'赞成','[data-ballot-controls=team]');
  await all('window.avalonQa?.game?.scene?.kind==="team-result"','five public anonymous result views');
  for(const r of await Promise.all(pages.map(read))){assert.equal(r.game.scene.details.anonymous,true);assert.deepEqual(r.game.scene.cards.reduce((a,c)=>(a[c.yes?'yes':'no']++,a),{yes:0,no:0}),{yes:4,no:1});assert(r.game.scene.cards.every(c=>!('id' in c)&&!('name' in c)));}
  await all('window.avalonQa?.game?.phase==="quest-vote"','true quest stage',23000);
  const authors=(await Promise.all(pages.map(read))).flatMap((r,i)=>team.includes(r.myId)?[i]:[]);
  await button(pages[authors[0]],'任务成功','[data-ballot-controls=quest]');
  await all('window.avalonQa?.game?.questCardsCount===1','only real quest submission count is public');
  const hidden=await Promise.all(pages.map(read));hidden.forEach((r,i)=>assert.equal(r.game.ownQuestCard,i===authors[0]?true:null));
  for(const index of authors.slice(1))await button(pages[index],'任务成功','[data-ballot-controls=quest]');
  await all('window.avalonQa?.game?.scene?.kind==="quest-result"','true result animation and score');
  for(const r of await Promise.all(pages.map(read))){assert.equal(r.game.scene.details.passed,true);assert.equal(r.game.scene.details.fails,0);assert(r.game.scene.cards.every(c=>!('id' in c)));}
  await all(`window.avalonQa?.game?.results?.filter(r=>r.success).length===${q}`,'successful quest permanently counted',24000);
  okay('Quest '+q+' resolved after the real anonymous vote and private mission cards');
  (log.status.quests??=[]).push({round:q,teamSize:team.length,anonymous:[4,1],missionPrivate:true,result:'success'});
 }
 const lastSpeeches=await speechOr('assassinate');
 const cast=await Promise.all(pages.map(read)),assassin=cast.findIndex(v=>v.game.myRole==='assassin');
 const merlin=cast.find(v=>v.game.myRole==='merlin').myId;
 assert(assassin>=0);
 await select(pages[assassin],merlin,r=>r.game.targetSelection.includes(merlin),'actual assassin private target');
 await button(pages[assassin],'确认刺杀');
 await all('window.avalonQa?.game?.phase==="table-cinematic"','actual end-game animation');
 assert((await Promise.all(pages.map(read))).every(r=>r.game.winner==null));
 await p.call('Page.bringToFront',{});await p.capture('阿瓦隆-手机刺杀演出.png');
 await all('window.avalonQa?.game?.phase==="finished"&&window.avalonQa.game.winner==="evil"','native finished result after reveal');
 for(const r of await Promise.all(pages.map(read)))assert.equal(r.game.players.find(x=>x.id===merlin).role,'merlin');
 await p.call('Page.bringToFront',{});await p.capture('阿瓦隆-三任务后结算.png');
 for(const guest of guests)await button(guest,'准备','.room-replay-center');
 await until(()=>host.evaluate('window.avalonQa?.membership.canStart'),'all four chose same-room next round');
 await button(host,'开始','.room-replay-center');
 await all(`window.avalonQa?.code===${JSON.stringify(ourRoom)}&&window.avalonQa.game?.createdAt!==${match}&&window.avalonQa.game?.phase==="deal-roles"`,'real same-room new deck');
 const mobile=await p.evaluate('({width:innerWidth,content:document.documentElement.scrollWidth})');
 assert.deepEqual(mobile,{width:390,content:390});assert.deepEqual(log.pageErrors,[]);
 const accepted=log.responses?.filter(r=>r.http===200);
 assert.equal(accepted.filter(r=>r.op==='leave').length,1);
 assert.equal(accepted.filter(r=>r.op==='resume').length,1);
 assert.equal(accepted.filter(r=>r.type==='vote').length,15);
 assert.equal(accepted.filter(r=>r.type==='confirm-target').length,1);
 assert.equal(accepted.filter(r=>r.op==='ready').length,8,'four lobby and four same-match ready confirmations');
 log.status.end={lastSpeeches,nativeSeats:5,merlinRevealedAfterAnimation:true,winner:'evil',sameRoomNewDeal:true,mobile};
 await fs.writeFile(path.join(artifacts,'avalon-lifecycle-and-full-match.json'),JSON.stringify(log,null,2)+'\n');
 console.log(JSON.stringify(log,null,2));
} catch(e){
 await fs.writeFile(path.join(artifacts,'avalon-deep-failure.json'),JSON.stringify(log,null,2)+'\n');
 console.error(JSON.stringify(log,null,2));console.error(chromeError);throw e;
} finally {
 if(socket)socket.close();chrome.kill();server.closeAllConnections();
 await new Promise(ok=>server.close(ok));
}
