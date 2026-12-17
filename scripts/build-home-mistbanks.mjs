import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFile,link,lstat,mkdir,readFile,readdir,rm,unlink,writeFile} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {parseArgs} from 'node:util';

const root=resolve(import.meta.dirname,'..'),fixture=join(root,'home-overlays/mistbanks');
const addon=join(root,'addons/mistbanks');
const {values}=parseArgs({options:{baseline:{type:'string'},out:{type:'string'},'link-fixture':{type:'boolean'}}});
assert(values.baseline&&values.out,'用法：node scripts/build-home-mistbanks.mjs --baseline dist-home --out <新目录>');
const source=resolve(values.baseline),out=resolve(values.out);
assert(out!==source&&!out.startsWith(source+sep),'输出不可覆盖原构建');
const original={
 'web/platform-v77/home.js':'b7fb5a357dcafb397fc4fa16676eb5ff3ef952e437714047fce3b947aab033da',
 'web/room-hub-client.mjs':'1693a88f08e25096ff2d3e0f577f3902bbf25c0de3d93f39690e3ad960037a38',
 'runtime/room-hub.mjs':'91c33707f8750282ce643cdf931d242f2ca459e1e7eda66f0126778b36ba194a',
 'runtime/player-account.mjs':'5596f53a71cecb3dc6849bee2a255a23c457b5dd9f4c387dbb9da9a666f7866e',
 'runtime/server.mjs':'a768fb9a2322359db69bbfece548bb21f4e4c044738788c69c86b84834732982',
};
const game={
 'public/mistbanks/app.mjs':'f72d48e3e60b2069bf2d18e6d972605bec4cbcf28665de7f4f4d3cf2a069ff14',
 'public/mistbanks/engine.mjs':'4cd96bbd940871f0fdfe5a431c578b99cfab497026933fcb0f7859e9af6af4a7',
 'public/mistbanks/index.html':'6ccc3f509f4840b6fa5c35dcf8dfc99df272bab073623f16bde01a4ec8f4dae3',
 'public/mistbanks/mark.svg':'b4dcda29e611b4d535f18ea3a07f2b4aa02c484d3c029634f22a1e41e9436c9c',
 'public/mistbanks/style.css':'6104cffd21947dac0dd8aeb9c215b87197954a5750289dbf23aff79f699cb64c',
 'server/mistbanks-api.mjs':'5eea6c31d8afd7702f9604839d68a377ac892a6442d82d869851f52742a33604',
 'server/mistbanks-local.mjs':'87e5158898e19f1df00b38a6b66e044fdb755bfb84c3fd0ae584a755dbaf4212',
};
const sha=x=>createHash('sha256').update(x).digest('hex');
const checked=async(root,items)=>Object.fromEntries(await Promise.all(Object.entries(items).map(async ([path,want])=>{
 const data=await readFile(join(root,path));
 assert.equal(sha(data),want,path+' 与已核冻结源码不符；停止构建');
 return [path,data];
})));
function sub(source,key,value){assert.equal(source.split(key).length,2,'基线入口锚点应恰好出现一次：'+key);return source.replace(key,()=>value);}
const [old,g]=await Promise.all([checked(source,original),checked(addon,game)]);
for(const f of ['web','runtime'])assert((await lstat(join(source,f))).isDirectory(),'构建目录须为真实路径');
const outputs=new Map();
function add(path,body){assert(!outputs.has(path));outputs.set(path,body);}
const home='web/platform-v77/home.js';
let app=old[home].toString();
const entry={id:'mistbanks',name:'雾汐渡线',category:'strategy',href:'/mistbanks/',players:'2 人',online:true,terms:'Mistbanks 雾汐 过河 铺闸 转闸',description:'先渡到对岸。移动、铺闸与转闸，每手都要给对方留一条路。',cover:'/mistbanks/cover.svg'};
app=sub(app,'];var li=e=>Za.find',','+JSON.stringify(entry)+'];var li=e=>Za.find');
app=sub(app,'style:{backgroundPosition:f.art%4*100/3+"% "+Math.floor(f.art/4)*100/3+"%"}','style:f.cover?{backgroundImage:"url("+f.cover+")",backgroundPosition:"center",backgroundSize:"cover"}:{backgroundPosition:f.art%4*100/3+"% "+Math.floor(f.art/4)*100/3+"%"}');
app=sub(app,'try{await i1(n)}','try{const code=String(n).trim().toUpperCase();if(/^MB-[A-Z2-9]{6}$/.test(code)){location.assign("/mistbanks/?room="+encodeURIComponent(code.slice(3)));return;}await i1(n)}');
app=sub(app,'maxLength:10,value:e,onChange:n=>a(n.target.value.toUpperCase())','title:"输入数字房号，也兼容雾汐旧 MB- 邀请码",maxLength:10,value:e,onChange:n=>a(n.target.value.toUpperCase())');
add(home,app);
const server='runtime/server.mjs';
let runtime=old[server].toString();
runtime='import {createMistbanksHome} from "./home-mistbanks-route.mjs";\n'+runtime;
runtime=sub(runtime,'const accounts=createPlayerAccounts(dataDir,{locked});','const mistbanksHome=await createMistbanksHome(dataDir);\n  const accounts=createPlayerAccounts(dataDir,{locked});');
runtime=sub(runtime,'locked,lifetime:options.roomLifetime??{}});','locked,lifetime:options.roomLifetime??{},mistbanks:mistbanksHome});');
runtime=sub(runtime,'return accounts.handle(request,roomHub,dispatchRoomRequest,identifyRoomPath(url));',`if(/^\\/api\\/mistbanks\\/rooms(?:\\/|$)/.test(url.pathname)){
        return accounts.handleMistbanks(request,roomHub,mistbanksHome);
      }
      return accounts.handle(request,roomHub,dispatchRoomRequest,identifyRoomPath(url));`);
runtime=sub(runtime,'let filename = ["/werewolf"','let filename = /^\\/mistbanks\\/?$/.test(pathname) ? join(webDir,"mistbanks/index.html") : ["/werewolf"');
add(server,runtime);
const hubPath='runtime/room-hub.mjs';
let hub='import {mistbanksNumbers} from "./home-mistbanks-numbers.mjs";\n'+old[hubPath].toString();
hub=sub(hub,'choose=randomInt,lifetime','choose=randomInt,lifetime,mistbanks');
hub=sub(hub," const store=g=>",` const numbers=mistbanks?await mistbanksNumbers(dataDir,mistbanks):null;
 const occupied=async n=>state.rooms[n]||await stores.regular.read(n)||await stores.social.read(n)||await stores.richman.read(n)||await stores.sports?.read(n)||await stores.magical?.read(n);
 const allocate=async()=>{let number;for(let digits=6;digits<=9&&!number;digits++){const low=10**(digits-1),span=9*low;for(let i=0;i<64;i++){const n=String(low+choose(span));if(!numbers?.has(n)&&!await occupied(n)){number=n;break;}}}fail(number,'可用房号已满，请稍后再试',503);return number;};
 const mintMistbanks=code=>locked('hub-index',()=>numbers.ensure(code,allocate,occupied));
 const store=g=>`);
const allocStart=hub.indexOf('let number;for',hub.indexOf('async function ensure(')),allocEnd=hub.indexOf('const entry={number,game:g',allocStart);
assert(allocStart>0&&allocEnd>allocStart);
hub=hub.slice(0,allocStart)+'const number=await allocate();'+hub.slice(allocEnd);
hub=sub(hub,"fail(valid(r)&&roomGame(game),'房间不存在或已解散',404);entry=await ensure(game,input);",`if(!r){const addon=await numbers?.resolve(input);if(addon)return addon;}fail(valid(r)&&roomGame(game),'房间不存在或已解散',404);entry=await ensure(game,input);`);
hub=sub(hub,'return{handle,resolve,accountSeat,','return{handle,resolve,accountSeat,mintMistbanks,mistbanksSeat:async(code,token)=>{const seat=await mistbanks.seat("",code,token);return seat?{...seat,number:await mintMistbanks(code)}:null;},');
add(hubPath,hub);
const hubClient='web/room-hub-client.mjs';
let client=sub(old[hubClient].toString(),'const r=await lookupRoom(input,originalFetch);const saved=',`const r=await lookupRoom(input,originalFetch);
 if(r.game==='mistbanks'){
  if(stay||!/^[A-Z2-9]{6}$/.test(r.code)||r.path!=='/mistbanks?room='+r.code)throw Error('雾汐渡线路径无效，请从总大厅进入');
  window.top.location.assign(r.path);
  return;
 }
 const saved=`);
client=sub(client,' return results.filter(Boolean).sort((a,b)=>b.at-a.at);',` const original=results.filter(Boolean).sort((a,b)=>b.at-a.at);
 if(location.pathname!=='/')return original;
 try{
  const response=await originalFetch('/api/player/session',{cache:'no-store',signal:AbortSignal.timeout(3500)});
  if(!response.ok)return original;
  const data=await response.json();
  // Independently restored addon seats; do not move their credentials into the original room cache.
  const allowed=(data.seats??[]).filter(s=>s.game==='mistbanks'&&/^[A-Z2-9]{6}$/.test(s.code)&&s.path==='/mistbanks?room='+s.code).map(({token,...rest})=>rest);
  return [...original,...allowed];
 }catch{return original;}`);
add(hubClient,client);
const acctPath='runtime/player-account.mjs';
let acct=old[acctPath].toString();
acct=sub(acct," const findSession=", ` // Separate SQLite file; rollback code never reads or rewrites addon seats.
 const addonDb=new DatabaseSync(join(dataDir,'home-addons','mistbanks','account-seats-v1.sqlite'));
 addonDb.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS addon_seats(player TEXT NOT NULL, code TEXT NOT NULL, token TEXT NOT NULL, changed INTEGER NOT NULL, PRIMARY KEY(player,code))');
 const addonGet=addonDb.prepare('SELECT token FROM addon_seats WHERE player=? AND code=?');
 const addonList=addonDb.prepare('SELECT code,token,changed FROM addon_seats WHERE player=? ORDER BY changed DESC LIMIT 100');
 const addonPut=addonDb.prepare('INSERT INTO addon_seats(player,code,token,changed) VALUES(?,?,?,?) ON CONFLICT(player,code) DO UPDATE SET token=excluded.token,changed=excluded.changed WHERE addon_seats.token<>excluded.token OR excluded.changed-addon_seats.changed>10000');
 const addonRemove=addonDb.prepare('DELETE FROM addon_seats WHERE player=? AND code=? AND token=?');
 const findSession=`);
acct=sub(acct,'  return entries.filter(Boolean);',`  const extra=await Promise.all(addonList.all(player).map(async row=>{
   try{const seat=await hub.mistbanksSeat(row.code,row.token);
    if(!seat){addonRemove.run(player,row.code,row.token);return null;}
    return {...seat,token:row.token,activeAt:row.changed};
   }catch(error){reportFailure('读取雾汐席位',error);return null;}
  }));
  return [...entries,...extra].filter(Boolean).sort((a,b)=>b.activeAt-a.activeAt);`.replace('.sort((a,b)=>b.activeAt-a.activeAt)',''));
acct=sub(acct,' function protectPage(', ` async function handleMistbanks(request,hub,mistbanks){
 const player=lookupAccount(request);
 if(!player)return replaced(request);
 return await locked(lock(player.key),async()=>{
  if(!lookupAccount(request))return replaced(request);
  try{return await mistbanks.handle(request,player,hub.mintMistbanks,
   code=>addonGet.get(player.key,code)?.token,
   (_number,code,token)=>addonPut.run(player.key,code,token,now()));
  }catch(error){reportFailure('处理雾汐房间',error);return reply({error:'雾汐房间暂时不可用，原席保留'},503);}
 });
 }
 function protectPage(`);
acct=sub(acct,'return {handle,protectPage,close:()=>db.close()};','return {handle,handleMistbanks,protectPage,close:()=>{addonDb.close();db.close();}};');
add(acctPath,acct);
let ui='import {renderMistbanksWaiting} from "./home-seat.mjs";\n'+g['public/mistbanks/app.mjs'].toString();
ui=sub(ui,"storage='mistbanks/v1'","storage='mistbanks/v1/'+encodeURIComponent(window.mistbanksHomeProfile)");
const name='<input name="name" type="text" maxlength="18" required autocomplete="nickname">';
assert.equal(ui.split(name).length,3);
ui=ui.replaceAll(name,()=>`<input name="name" type="text" maxlength="24" readonly value="'+e(window.mistbanksHomeProfile)+'">`);
ui=sub(ui,'maxlength="6" required autocomplete="off" autocapitalize="characters"',`maxlength="9" required autocomplete="off" autocapitalize="characters" value="'+e(inviteCode)+'"`);
ui=sub(ui,"const A=()=>snapshot?.game?.legal??[];","const A=()=>snapshot?.game?.legal??[];\nconst invite=(new URLSearchParams(location.search).get('room')??'').trim().toUpperCase();\nconst inviteCode=/^[A-Z2-9]{6}$/.test(invite)?invite:'';");
ui=sub(ui,"(fromTab===null?(desks.find(t=>t.code===oldSelection)??desks[0]):desks.find(t=>t.code===fromTab))","(inviteCode?desks.find(t=>t.code===inviteCode):fromTab===null?(desks.find(t=>t.code===oldSelection)??desks[0]):desks.find(t=>t.code===fromTab))");
const waitingFrom=ui.indexOf('function waiting(){'),waitingTo=ui.indexOf('const route=',waitingFrom);
assert(waitingFrom>=0&&waitingTo>waitingFrom);
ui=ui.slice(0,waitingFrom)+'function waiting(){return hero+renderMistbanksWaiting(snapshot,e);\n}\n'+ui.slice(waitingTo);
ui=sub(ui,"const oldSelection=migrateDesks(), desks=listDesks(), fromTab=readChoice();",`const oldSelection=migrateDesks();
const savedInvite=window.mistbanksHomeSeat;
if(valid(savedInvite)&&savedInvite.code===inviteCode&&!listDesks().some(t=>t.code===inviteCode)){
 if(listDesks().length<cap)keep(savedInvite);
 else {const note=Date.now();inMemory.set(savedInvite.code,{...savedInvite,time:note});}
}
const desks=listDesks(),fromTab=readChoice();`);
ui=sub(ui,"const existing=joining&&items.find(t=>t.code===code);",`let resolved=code;
  if(joining&&/^\\d{6,9}$/.test(code)){
   const response=await fetch('/api/room-hub/resolve?code='+encodeURIComponent(code),{cache:'no-store'});
   const match=await response.json();
   if(!response.ok||match.game!=='mistbanks')throw Error('请输入雾汐渡线的房号。');
   resolved=match.code;
  }else if(joining&&/^MB-[A-Z2-9]{6}$/.test(code))resolved=code.slice(3);
  const existing=joining&&items.find(t=>t.code===resolved);`);
ui=sub(ui,"joining?'/'+code+'/join'","joining?'/'+resolved+'/join'");
ui=sub(ui,'六位房号<input','数字房号或旧 MB- 邀请码<input');
ui=sub(ui,'if(hit.dataset.resume){',`if(hit.dataset.copyInvite!==undefined&&snapshot){
  const code=snapshot.roomHub.number;
  navigator.clipboard?.writeText(code).then(()=>set('已复制邀请房号 '+code),()=>set('请复制房号 '+code));
  if(!navigator.clipboard)set('请复制房号 '+code);
  return;
 }
 if(hit.dataset.resume){`);
ui=sub(ui,"'+snapshot.code+'</p><h1>","'+snapshot.roomHub.number+'</p><h1>");
ui=sub(ui,"if(!r.ok)throw Object.assign",`if(r.status===401&&r.headers.get('X-Mistbanks-Api')!=='1')location.assign('/player-login.html?next='+encodeURIComponent(location.pathname+location.search));
 if(!r.ok)throw Object.assign`);
add('web/mistbanks/app.mjs',ui);
let html=g['public/mistbanks/index.html'].toString();
html=sub(html,'/mistbanks/app.mjs','/mistbanks/home-entry.mjs');
html=sub(html,'</head>','<link rel="stylesheet" href="/mistbanks/home-seat.css"></head>');
html=sub(html,'<main id="stage"></main>',`<section class="card" id="loading-gate" aria-label="资源加载"><img src="/mistbanks/cover.svg" alt="" width="800" height="360" style="width:100%;height:auto"><h1>雾汐渡线</h1><p role="status">正在铺开渡口与棋盘……</p><progress max="7" value="0" aria-label="主题资源加载进度"></progress><button type="button" hidden>重试加载</button></section><main id="stage"></main>`);
add('web/mistbanks/index.html',html);
for(const f of ['engine.mjs','mark.svg','style.css'])add('web/mistbanks/'+f,g['public/mistbanks/'+f]);
for(const f of ['cover.svg','home-entry.mjs','home-seat.mjs','home-seat.css'])add('web/mistbanks/'+f,await readFile(join(fixture,f)));
add('runtime/home-mistbanks-numbers.mjs',await readFile(join(fixture,'home-numbers.mjs')));
add('runtime/home-mistbanks-route.mjs',await readFile(join(fixture,'home-route.mjs')));
add('runtime/home-addons/mistbanks/public/mistbanks/engine.mjs',g['public/mistbanks/engine.mjs']);
add('runtime/home-addons/mistbanks/server/mistbanks-local.mjs',g['server/mistbanks-local.mjs']);
add('runtime/home-addons/mistbanks/server/mistbanks-api.mjs',sub(g['server/mistbanks-api.mjs'].toString(),".slice(0,18)",".slice(0,24)"));
await mkdir(resolve(out,'..'),{recursive:true});
await mkdir(out); // reserve a fresh destination; never rewrite an existing candidate
try{
 async function duplicate(from,to){
  await mkdir(to);
  for(const item of await readdir(from,{withFileTypes:true})){
   const start=join(from,item.name),end=join(to,item.name);
   if(item.isDirectory())await duplicate(start,end);
   else if(item.isFile())await (values['link-fixture']?link:copyFile)(start,end);
   else throw Error('原构建出现非文件项，停止：'+start);
  }
 }
 for(const f of ['web','runtime'])await duplicate(join(source,f),join(out,f));
 for(const [file,body] of outputs){const dest=join(out,file);await mkdir(resolve(dest,'..'),{recursive:true});if(Object.hasOwn(original,file))await unlink(dest);await writeFile(dest,body,{flag:'wx'});}
 await writeFile(join(out,'mistbanks-overlay.json'),JSON.stringify({baseline:original,addon:game,candidate:Object.fromEntries([...outputs].map(([k,v])=>[k,sha(v)]))},null,2)+'\n');
}catch(e){await rm(out,{recursive:true,force:true});throw e;}
console.log('3080 雾汐验收候选：'+out+'；未复制 local-data。');
