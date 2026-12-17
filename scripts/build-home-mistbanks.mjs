import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFile,link,lstat,mkdir,readFile,readdir,rm,unlink,writeFile} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {parseArgs} from 'node:util';
import {pairedCatalog} from '../home-overlays/paired/config.mjs';

const root=resolve(import.meta.dirname,'..'),fixture=join(root,'home-overlays/mistbanks');
const addon=join(root,'addons/mistbanks');
const {values}=parseArgs({options:{baseline:{type:'string'},out:{type:'string'},'link-fixture':{type:'boolean'},lantern:{type:'boolean'},...Object.fromEntries(pairedCatalog.map(e=>[e.flag,{type:'boolean'}]))}});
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
const lantern='lantern-relay';
const lanternSource={
 'public/lantern-relay/app.mjs':'17393dbf9a210fb8866412d5577679181f9c118676be17b53566cabc25daebc9',
 'public/lantern-relay/engine.mjs':'e698ec8cce39db2b565f1e31617ef29225c9979faae8e2f476814f12abaedc33',
 'public/lantern-relay/index.html':'1f08c48ac2dd15753f5eb48934bd90e94b9aa7fccf7064343c44e3b7b6dadba7',
 'public/lantern-relay/mark.svg':'51cec0a1df49799863a44239877575d5ac50949eacf75de5b7604d76ab870a19',
 'public/lantern-relay/style.css':'7459b8fb96ed765b77432c5cc90b9aa7fa6f1407d716445e06ba144d7ccf9183',
 'server/lantern-relay-api.mjs':'00fd310f7e75f674e92a147629e7179fdeb13c3723b871da7650e36872dcf77a',
 'server/lantern-relay-local.mjs':'da33769ebdfef3f29c86fa3ed5bd3cbc8304a8d1ad262dceaf529c3bd3b71d01',
};
const paired=pairedCatalog.filter(e=>values[e.flag]);
const ids=['mistbanks',...(values.lantern?[lantern]:[]),...paired.map(e=>e.id)];
const allAddonIds=['mistbanks',lantern,'loomshift-weavers','kitecrest-banners'];
const entries=[
 {id:'mistbanks',name:'雾汐渡线',category:'strategy',href:'/mistbanks/',players:'2 人',online:true,terms:'Mistbanks 雾汐 过河 铺闸 转闸',description:'先渡到对岸。移动、铺闸与转闸，每手都要给对方留一条路。',cover:'/mistbanks/cover.svg'},
 ...(values.lantern?[{id:lantern,name:'灯信归港',category:'deduction',href:'/lantern-relay/',players:'2 人',online:true,terms:'灯信 灯塔 合作 线索 Fogbound Signalkeepers',description:'看得到搭档的牌，却看不到自己的正面。用有限的灯讯，合作点亮四座塔。',cover:'/lantern-relay/cover.svg'}]:[]),
 ...paired.map(x=>({id:x.id,name:x.name,category:'strategy',href:'/'+x.id+'/',players:'2 人',online:true,terms:x.terms,description:x.flag==='loomshift'?'挑色、接边，在移动织梭时争取满行满列。':'沿五条赛道排出牌阵，争抢中心双分，并用一次换列改变胜势。',cover:'/'+x.id+'/cover.svg'}))
];
const byPrefix={MB:'mistbanks',...(values.lantern?{LR:lantern}:{}),...Object.fromEntries(paired.map(x=>[x.tag,x.id]))};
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
app=sub(app,'];var li=e=>Za.find',','+entries.map(x=>JSON.stringify(x)).join(',')+'];var li=e=>Za.find');
app=sub(app,'style:{backgroundPosition:f.art%4*100/3+"% "+Math.floor(f.art/4)*100/3+"%"}','style:f.cover?{backgroundImage:"url("+f.cover+")",backgroundPosition:"center",backgroundSize:"cover"}:{backgroundPosition:f.art%4*100/3+"% "+Math.floor(f.art/4)*100/3+"%"}');
app=sub(app,'try{await i1(n)}',`try{const code=String(n).trim().toUpperCase(),alias=/^([A-Z]{2})-([A-Z2-9]{6})$/.exec(code),game=alias&&Object.hasOwn(${JSON.stringify(byPrefix)},alias[1])&&${JSON.stringify(byPrefix)}[alias[1]];if(game){location.assign("/"+game+"/?room="+encodeURIComponent(alias[2]));return;}await i1(n)}`);
app=sub(app,'maxLength:10,value:e,onChange:n=>a(n.target.value.toUpperCase())','title:"输入数字房号或已支持的旧邀请码",maxLength:10,value:e,onChange:n=>a(n.target.value.toUpperCase())');
add(home,app);
const server='runtime/server.mjs';
let runtime=old[server].toString();
runtime='import {openHomeAddons} from "./home-addon-registry.mjs";\n'+runtime;
runtime=sub(runtime,'const accounts=createPlayerAccounts(dataDir,{locked});','const homeAddons=await openHomeAddons(dataDir);\n  const accounts=createPlayerAccounts(dataDir,{locked,homeAddons});');
runtime=sub(runtime,'locked,lifetime:options.roomLifetime??{}});','locked,lifetime:options.roomLifetime??{},homeAddons});');
runtime=sub(runtime,'return accounts.handle(request,roomHub,dispatchRoomRequest,identifyRoomPath(url));',`const addon=homeAddons.get(url.pathname.split('/')[2]);
      if(addon&&/^\\/api\\/[a-z-]+\\/rooms(?:\\/|$)/.test(url.pathname))return accounts.handleHomeAddon(request,roomHub,addon);
      return accounts.handle(request,roomHub,dispatchRoomRequest,identifyRoomPath(url));`);
runtime=sub(runtime,'let filename = ["/werewolf"','let filename = homeAddons.has(pathname.replace(/^\\/|\\/$/g,"")) ? join(webDir,pathname.replace(/^\\/|\\/$/g,""),"index.html") : ["/werewolf"');
add(server,runtime);
const hubPath='runtime/room-hub.mjs';
let hub='import {addonNumbers} from "./home-mistbanks-numbers.mjs";\n'+old[hubPath].toString();
hub=sub(hub,'choose=randomInt,lifetime','choose=randomInt,lifetime,homeAddons');
hub=sub(hub," const store=g=>",` const numbers=new Map(await Promise.all(${JSON.stringify(allAddonIds)}.map(async id=>[
  id,await addonNumbers(homeAddons.get(id)??{id,privatePath:path.join(dataDir,'home-addons',id),read:async()=>null})
 ])));
 const knownNumbers=new Map([...numbers].filter(([id])=>homeAddons.has(id)));
 const occupied=async n=>state.rooms[n]||await stores.regular.read(n)||await stores.social.read(n)||await stores.richman.read(n)||await stores.sports?.read(n)||await stores.magical?.read(n);
 const allocate=async()=>{let number;for(let digits=6;digits<=9&&!number;digits++){const low=10**(digits-1),span=9*low;for(let i=0;i<64;i++){const n=String(low+choose(span));if(![...numbers.values()].some(dir=>dir.has(n))&&!await occupied(n)){number=n;break;}}}fail(number,'可用房号已满，请稍后再试',503);return number;};
 const mintAddon=(id,code)=>locked('hub-index',()=>{
  const earlier=[...numbers].slice(0,[...numbers.keys()].indexOf(id));
  return knownNumbers.get(id).ensure(code,allocate,async n=>await occupied(n)||earlier.some(([,other])=>other.has(n)));
 });
 const store=g=>`);
const allocStart=hub.indexOf('let number;for',hub.indexOf('async function ensure(')),allocEnd=hub.indexOf('const entry={number,game:g',allocStart);
assert(allocStart>0&&allocEnd>allocStart);
hub=hub.slice(0,allocStart)+'const number=await allocate();'+hub.slice(allocEnd);
hub=sub(hub,"fail(valid(r)&&roomGame(game),'房间不存在或已解散',404);entry=await ensure(game,input);",`if(!r){for(const dir of knownNumbers.values()){const addon=await dir.resolve(input);if(addon)return addon;}}fail(valid(r)&&roomGame(game),'房间不存在或已解散',404);entry=await ensure(game,input);`);
hub=sub(hub,'return{handle,resolve,accountSeat,','return{handle,resolve,accountSeat,mintAddon,addonSeat:async(id,code,token)=>{const seat=await homeAddons.get(id).seat("",code,token);return seat?{...seat,number:await mintAddon(id,code)}:null;},');
add(hubPath,hub);
const hubClient='web/room-hub-client.mjs';
let client=sub(old[hubClient].toString(),'const r=await lookupRoom(input,originalFetch);const saved=',`const r=await lookupRoom(input,originalFetch);
 if(${JSON.stringify(ids)}.includes(r.game)){
  if(stay||!/^[A-Z2-9]{6}$/.test(r.code)||r.path!=='/'+r.game+'?room='+r.code)throw Error('雾汐渡线路径无效，请从总大厅进入');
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
  const allowed=(data.seats??[]).filter(s=> ${JSON.stringify(ids)}.includes(s.game)&&/^[A-Z2-9]{6}$/.test(s.code)&&s.path==='/'+s.game+'?room='+s.code).map(({token,...rest})=>rest);
  return [...original,...allowed];
 }catch{return original;}`);
add(hubClient,client);
const acctPath='runtime/player-account.mjs';
let acct=old[acctPath].toString();
acct=sub(acct,'createPlayerAccounts(dataDir,{locked,now=Date.now})','createPlayerAccounts(dataDir,{locked,homeAddons,now=Date.now})');
acct=sub(acct," const findSession=", ` const ledgers=new Map([...homeAddons].map(([id,addon])=>{
 const db=new DatabaseSync(join(addon.privatePath,'account-seats-v1.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS addon_seats(player TEXT NOT NULL, code TEXT NOT NULL, token TEXT NOT NULL, changed INTEGER NOT NULL, PRIMARY KEY(player,code))');
 return [id,{db,
  get:db.prepare('SELECT token FROM addon_seats WHERE player=? AND code=?'),
  list:db.prepare('SELECT code,token,changed FROM addon_seats WHERE player=? ORDER BY changed DESC LIMIT 100'),
  put:db.prepare('INSERT INTO addon_seats(player,code,token,changed) VALUES(?,?,?,?) ON CONFLICT(player,code) DO UPDATE SET token=excluded.token,changed=excluded.changed WHERE addon_seats.token<>excluded.token OR excluded.changed-addon_seats.changed>10000'),
  remove:db.prepare('DELETE FROM addon_seats WHERE player=? AND code=? AND token=?')
 }];}));
 const findSession=`);
acct=sub(acct,'  return entries.filter(Boolean);',`  const extra=await Promise.all([...ledgers].flatMap(([id,ledger])=>ledger.list.all(player).map(async row=>{
   try{const seat=await hub.addonSeat(id,row.code,row.token);
    if(!seat){ledger.remove.run(player,row.code,row.token);return null;}
    return {...seat,token:row.token,activeAt:row.changed};
   }catch(error){reportFailure('读取扩展游戏席位',error);return null;}
  })));
  return [...entries,...extra].filter(Boolean);`);
acct=sub(acct,' function protectPage(', ` async function handleHomeAddon(request,hub,addon){
 const player=lookupAccount(request);
 if(!player)return replaced(request);
 return await locked(lock(player.key),async()=>{
  if(!lookupAccount(request))return replaced(request);
  const ledger=ledgers.get(addon.id);
  const call=()=>addon.handle(request,player,code=>hub.mintAddon(addon.id,code),
   code=>ledger.get.get(player.key,code)?.token,
   (_number,code,token)=>ledger.put.run(player.key,code,token,now()));
  const room=addon.routeCode(request.url);
  try{return await (room?locked('home-addon:'+addon.id+':'+room,call):call());
  }catch(error){reportFailure('处理扩展游戏房间',error);return reply({error:'游戏房间暂时不可用，原席保留'},503);}
 });
 }
 function protectPage(`);
acct=sub(acct,'return {handle,protectPage,close:()=>db.close()};','return {handle,handleHomeAddon,protectPage,close:()=>{for(const item of ledgers.values())item.db.close();db.close();}};');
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
const reg=ids.map((id,i)=>{
 const title=entries[i].name;
 const h=id==='mistbanks'?'handleMistbanks':id===lantern?'handleLanternRelay':paired.find(x=>x.id===id).handle;
 const p='./home-addons/'+id+'/server/'+id;
 return {imports:`import {${h} as game${i}} from '${p}-api.mjs'; import {nodeStore as store${i}} from '${p}-local.mjs';`,
  config:`[${JSON.stringify(id)},await createAddonHome(dir,{id:${JSON.stringify(id)},title:${JSON.stringify(title)},handleGame:game${i},openStore:store${i}})]`};
});
add('runtime/home-addon-registry.mjs','import {createAddonHome} from "./home-mistbanks-route.mjs";\n'+reg.map(x=>x.imports).join('\n')+'\nexport async function openHomeAddons(dir){return new Map(['+reg.map(x=>x.config).join(',')+']);}\n');
if(values.lantern){
 const {composeLantern}=await import('../home-overlays/lantern-relay/compose.mjs');
 await composeLantern(await checked(join(root,'addons/lantern-relay'),lanternSource),{add,sub,readFile,join,fixture});
}
if(paired.length){
 const {composePaired}=await import('../home-overlays/paired/compose.mjs');
 for(const spec of paired)await composePaired(spec,await checked(join(root,'addons',spec.id),spec.source),{add,sub,readFile});
}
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
 await writeFile(join(out,'mistbanks-overlay.json'),JSON.stringify({baseline:original,addon:{...game,...values.lantern&&lanternSource,...Object.assign({},...paired.map(x=>x.source))},candidate:Object.fromEntries([...outputs].map(([k,v])=>[k,sha(v)]))},null,2)+'\n');
}catch(e){await rm(out,{recursive:true,force:true});throw e;}
console.log('3080 雾汐验收候选：'+out+'；未复制 local-data。');
