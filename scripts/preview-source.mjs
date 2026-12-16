#!/usr/bin/env node
// Source-only local preview; deliberately not the private release host.
import http from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { handleQuickRoom } from '../server/quick-rooms.mjs';
import { withRoomMembership } from '../server/room-membership.mjs';
import {createMagicalAthleteRouter} from '../server/magical-athlete-rooms.mjs';
import {createRoomHub} from '../server/room-hub.mjs';
import {MemoryTableRoomStore} from '../server/table-rooms.mjs';
import {handleTableRequest,advanceTableClock} from '../server/kittens-fun.mjs';

const assetRoot = fileURLToPath(new URL('../public/',import.meta.url));
const mime = new Map(Object.entries({
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.glb':'model/gltf-binary',
  '.json':'application/json; charset=utf-8', '.ico':'image/x-icon', '.woff2':'font/woff2',
}));
// Only explicit gallery destinations linked from the 3D client. Do not expose the legacy board.
const cityPages = new Set([
 '/richman/index.html',
 '/richman/next/asset-preview.html',
 '/richman/next/fx-preview.html',
 '/richman/next/arcade-preview.html',
 '/richman/next/spirit-stage.html',
]);
const lobbyHTML = Buffer.from(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>桌游大全 · 本机源码预览</title>
<style>html{font:17px system-ui,sans-serif;color:#e5f2e9;background:#172d28}
main{margin:6vh auto 0;max-width:38em;padding:0 1.25em}section{border:1px solid #4a6f61;border-radius:16px;padding:1.25em;line-height:1.6}
a{display:inline-block;border-radius:8px;background:#c1e5b6;color:#172d28;padding:.7em 1.25em;font-weight:700}a:focus-visible{outline:3px solid #f1d183;outline-offset:3px}
section+section{margin-top:1rem}small{color:#c1d7c9}</style></head><body><main>
<h1>桌游大全 · 本机源码预览</h1><section aria-labelledby="name"><h2 id="name">牌局失控</h2>
<p>3–5 席。可添加电脑，也可在这台电脑的另一个独立浏览器窗口加入。</p>
<p>建房后复制等候室中 <b>CC 开头的房号</b>，填到另一窗口的「加入房间」。这不是公网版；关闭程序会清空试玩房间。</p>
<a href="/card-chaos/index.html">进入牌局失控</a></section>
<section aria-labelledby="race"><h2 id="race">胡闹运动会</h2>
<p>2–6 席。原 3D 赛道与选秀规则。仅提供原 3D 赛道，需要 WebGL 2。资源失败时可重新加载 3D。</p>
<p>建房后发给同机另一窗口的是顶部 <b>六位数字房号</b>。进游戏填昵称，选择「加入房间」。本地临时赛事与正式房间隔离。</p>
<a href="/sports/index.html">进入胡闹运动会</a></section>
<section aria-labelledby="cats"><h2 id="cats">拆弹猫</h2>
<p>2–5 席。保留原生牌桌、原创猫咪插画和好友房。可添加电脑，用六位房号加入同一台电脑上另一浏览器的房间。</p>
<a href="/exploding-kittens/table.html">进入拆弹猫</a></section>
<section aria-labelledby="gem"><h2 id="gem">璀璨宝石</h2>
<p>2–4 席。原经典牌桌：拿筹码、预留或买发展牌，凑足15分触发终局。使用六位房号加入。</p>
<a href="/splendor/table.html">进入璀璨宝石</a></section>
<p><small>本次只开放已接入的预览游戏，不代替正式大厅。无需账号，不连生产数据。</small></p>
</main></body></html>`);

function createMemoryStore() {
 const rooms=new Map();
 return {
  async read(code){const room=rooms.get(code); return room ? structuredClone(room) : null;},
  async create(room){
   if(rooms.has(room.code)||rooms.size>=100) return false;
   rooms.set(room.code,structuredClone(room)); return true;
  },
  async save(room,expected){
   if(rooms.get(room.code)?.version!==expected) return false;
   rooms.set(room.code,structuredClone(room)); return true;
  },
 };
}

function createSerialQueue(){
 const jobs=new Map();
 return async(key,task)=>{
  const next=(jobs.get(key)??Promise.resolve()).then(task);
  const tail=next.catch(()=>{});
  jobs.set(key,tail);
  try{return await next;}
  finally{if(jobs.get(key)===tail)jobs.delete(key);}
 };
}
function respond(res,status,body,contentType,method='GET'){
 const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);
 res.writeHead(status,{
  'content-type':contentType,'content-length':bytes.length,'cache-control':'no-store',
  'x-content-type-options':'nosniff',
 });
 res.end(method==='HEAD'?undefined:bytes);
}
const json=(res,status,value,method)=>respond(res,status,JSON.stringify(value),'application/json; charset=utf-8',method);

export async function startSourcePreview({port=4191,athleteFixtureDir,kittensStore=new MemoryTableRoomStore(),socialFrontendDir,foodChainFrontendDir,powerGridFrontendDir,islandTradeFrontendDir,euroFrontendDir,mahjongFrontendDir,holdemFrontendDir,localBlindWatch=false,richman3d=false,localCompanion=false}={}){
 if(!Number.isInteger(port)||port<0||port>65535) throw Error('端口应为 0–65535 的整数。');
 const host='127.0.0.1', store=createMemoryStore();
 const racingDir=athleteFixtureDir??await mkdtemp(join(tmpdir(),'boardgame-source-athlete-'));
 const locked=createSerialQueue(), athlete=await createMagicalAthleteRouter(racingDir,{locked});
 // The old 15-table preview is still independent. Only opt into the integrated
 // 3D table with an explicit runtime flag and its original model files present.
 const city=richman3d?await (await import('../server/richman/server.mjs')).createRichmanRouter(racingDir,{locked}):null;
 const cityVersion=city?(await import('../public/richman/next/catalog.mjs')).VERSION:null;
 const cityAPI=/^\/api\/richman(?:\/RM[A-F0-9]{8}(?:\/[a-z-]+)?)?$/;
 const vacant={async read(){return null;}};
 const socialAssets=socialFrontendDir?resolve(socialFrontendDir):null;
 const foodAssets=foodChainFrontendDir?resolve(foodChainFrontendDir):null;
 const gridAssets=powerGridFrontendDir?resolve(powerGridFrontendDir):null;
 const islandAssets=islandTradeFrontendDir?resolve(islandTradeFrontendDir):null;
 const holdemAssets=holdemFrontendDir?resolve(holdemFrontendDir):null;
 const GameRoomStore=foodAssets||gridAssets||islandAssets||holdemAssets?(await import('../server/storage.mjs')).MemoryRoomStore:null;
 const foodStore=foodAssets?new GameRoomStore():null;
 const gridStore=gridAssets?new GameRoomStore():null;
 const islandStore=islandAssets?new GameRoomStore():null;
 const food=foodAssets?await import('../server/rooms.mjs'):null;
 const grid=gridAssets?await import('../server/power-grid-rooms.mjs'):null;
 const island=islandAssets?await import('../server/island-rooms.mjs'):null;
 const euroAssets=euroFrontendDir?resolve(euroFrontendDir):null;
 const euroStore=euroAssets?createMemoryStore():null;
 const euroNames=new Map([['guild-workshop','工坊行会'],['valley-rail','山谷铁道']]);
 const mahjongAssets=mahjongFrontendDir?resolve(mahjongFrontendDir):null;
 const mahjongStore=mahjongAssets?createMemoryStore():null;
 const holdemStore=holdemAssets?new GameRoomStore():null;
 const holdem=holdemAssets?await import('../server/holdem-rooms.mjs'):null;
 const gameStore=code=>gridStore&&/^PG[A-F0-9]{6}$/.test(code)?gridStore:islandStore&&/^IS[A-F0-9]{6}$/.test(code)?islandStore:euroStore&&/^(?:GW|VR)[A-F0-9]{6}$/.test(code)?euroStore:mahjongStore&&/^MJ[A-F0-9]{6}$/.test(code)?mahjongStore:holdemStore&&/^TH[A-F0-9]{6}$/.test(code)?holdemStore:foodStore&&/^[A-F0-9]{8}$/.test(code)?foodStore:kittensStore;
 const regular={
  async read(code){return gameStore(code).read(code);},
  async save(room,expected){return gameStore(room.code).save(room,expected);},
 };
 const social=socialAssets?(await import('../social/server-v2.mjs')).createSocialRouter(racingDir):null;
 const socialPaths=new Set(['/werewords','/avalon','/cheese-thief','/werewolf']);
 const socialPage=title=>Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · 桌游大全</title><link rel="stylesheet" href="/__social_preview/social.css"><link rel="stylesheet" href="/site-interface-v28.css"><style>.social-table .social-room-voice{display:none!important}</style></head><body><div id="root"></div><script type="module" src="/__social_preview/social.js"></script></body></html>');
 const blindAudienceGames=localBlindWatch?new Set(['splendor','exploding-kittens']):undefined;
 const roomHub=await createRoomHub(racingDir,{stores:{regular,social:social?.store??vacant,richman:city?.store??vacant,magical:athlete.store},locked,blindAudienceGames});
 const allowedHubPaths=new Set(['/api/room-hub/resolve','/api/room-hub/seat','/api/room-hub/disconnect',...(localBlindWatch?['/api/room-hub/audience','/api/room-hub/audience/leave']:[])]);
 const racingAPI=/^\/api\/magical-athlete(?:\/MA[A-F0-9]{8}(?:\/[a-z-]+)?)?$/;
 const tableAPI=/^\/api\/table-rooms\/(?:exploding-kittens(?:\/EK[A-F0-9]{6}(?:\/[a-z-]+)?)?|splendor(?:\/SP[A-F0-9]{6}(?:\/[a-z-]+)?)?)$/;
 const cardAPI=/^\/api\/card-chaos(?:\/CC[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const foodAPI=/^\/api\/rooms(?:\/[A-F0-9]{8}(?:\/[a-z-]+)?)?$/;
 const gridAPI=/^\/api\/power-grid(?:\/PG[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const islandAPI=/^\/api\/island-trade(?:\/IS[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const euroAPI=/^\/api\/(guild-workshop|valley-rail)(?:\/(?:GW|VR)[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const mahjongAPI=/^\/api\/sichuan-mahjong(?:\/MJ[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const holdemAPI=/^\/api\/holdem(?:\/TH[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const socialAPI=/^\/api\/social(?:\/SO[A-F0-9]{6}(?:\/[a-z-]+)?)?$/;
 const dispatch=async request=>{
  const pathname=new URL(request.url).pathname;
  if(city&&cityAPI.test(pathname)){
   if(pathname==='/api/richman'&&request.method==='POST'){
    const create=await request.clone().json().catch(()=>null);
    if(create?.engine!==cityVersion)return Response.json({error:'请从 3D 入口重新加载。'},{status:400});
   }
   return city.handle(request);
  }
  if(racingAPI.test(pathname))return athlete.handle(request);
  if(food&&foodAPI.test(pathname)){
   const code=pathname.split('/')[3];
   const run=()=>withRoomMembership(request,foodStore,'rooms',(store,req)=>food.handleRoomRequest(req,store));
   return code?locked(code,run):run();
  }
  if(grid&&gridAPI.test(pathname)){
   const code=pathname.split('/')[3];
   const run=()=>withRoomMembership(request,gridStore,'power-grid',(store,req)=>grid.handleGridRequest(req,store));
   return code?locked(code,run):run();
  }
  if(island&&islandAPI.test(pathname)){
   const code=pathname.split('/')[3];
   const run=()=>withRoomMembership(request,islandStore,'island-trade',(store,req)=>island.handleIslandRequest(req,store));
   return code?locked(code,run):run();
  }
  const euroKind=euroAssets&&euroAPI.exec(pathname)?.[1];
  if(euroKind){
   const code=pathname.split('/')[3];
   const run=()=>withRoomMembership(request,euroStore,euroKind,(store,req)=>handleQuickRoom(req,store));
   return code?locked(code,run):run();
  }
  if(mahjongAssets&&mahjongAPI.test(pathname)){
   const code=pathname.split('/')[3];
   const run=()=>withRoomMembership(request,mahjongStore,'sichuan-mahjong',(store,req)=>handleQuickRoom(req,store));
   return code?locked(code,run):run();
  }
  if(holdem&&holdemAPI.test(pathname)){
   const code=pathname.split('/')[3];
   const run=()=>withRoomMembership(request,holdemStore,'holdem',(store,req)=>holdem.handleHoldemRequest(req,store));
   return code?locked(code,run):run();
  }
  if(social&&socialAPI.test(pathname)){
   const [, , ,code]=pathname.split('/');
   if(!code&&request.method==='POST'){
    const data=await request.clone().json().catch(()=>null);
    if(!data||!socialPaths.has('/'+data.kind))return Response.json({error:'当前预览只开放狼人真言、阿瓦隆、奶酪大盗和狼人杀。'},{status:404});
   }
   if(/\/voice(?:-state|-remind)?$/.test(pathname))return Response.json({error:'本机源码预览不录制和传输麦克风。'},{status:404});
   const send=()=>withRoomMembership(request,social.store,'social',(store,req)=>social.handle(req));
   return code?locked(code,send):send();
  }
  if(tableAPI.test(pathname)){
   const code=pathname.split('/')[4];
   const run=()=>withRoomMembership(request,kittensStore,'table-rooms',(store,req)=>handleTableRequest(req,store));
   return code?locked(code,run):run();
  }
  return Response.json({error:'本机预览未开放该游戏。'},{status:404});
 };
 const active=new Set();
 const tableClockActive=new Set();
 const kittensClock=setInterval(()=>{
  for(const [code,r] of kittensStore.rooms)if(r.kind==='exploding-kittens'&&r.game?.phase==='playing'&&!r.closed&&r.expiresAt>=Date.now()&&!tableClockActive.has(code)){
   tableClockActive.add(code);
   locked(code,()=>advanceTableClock(kittensStore,code)).catch(()=>{}).finally(()=>tableClockActive.delete(code));
  }
 },200);
 kittensClock.unref();
 const racingClock=setInterval(()=>{
  for(const code of city?.activeCodes()??[])if(!active.has(code)){
   active.add(code);
   locked(code,()=>city.advance(code)).catch(()=>{}).finally(()=>active.delete(code));
  }
  for(const code of athlete.activeCodes())if(!active.has(code)){
   active.add(code);
   locked(code,()=>athlete.advance(code)).catch(()=>{}).finally(()=>active.delete(code));
  }
 },200);
 racingClock.unref();
 const server=http.createServer(async(req,res)=>{
  const origin='http://'+host+':'+server.address().port;
  const method=req.method??'GET';
  try{
   if(req.headers.host!==new URL(origin).host){
    return json(res,400,{error:'请使用启动时显示的 127.0.0.1 预览地址。'},method);
   }
   const url=new URL(req.url??'/',origin);
   if(url.origin!==origin) return json(res,400,{error:'地址无效。'},method);
   if(url.pathname==='/api/player/status'&&method==='GET') return json(res,200,{localPreview:true});
   if(url.pathname.startsWith('/api/')){
    const forCard=cardAPI.test(url.pathname), forHub=Boolean(city&&cityAPI.test(url.pathname))||racingAPI.test(url.pathname)||tableAPI.test(url.pathname)||Boolean(social&&socialAPI.test(url.pathname))||Boolean(food&&foodAPI.test(url.pathname))||Boolean(grid&&gridAPI.test(url.pathname))||Boolean(island&&islandAPI.test(url.pathname))||Boolean(euroAssets&&euroAPI.test(url.pathname))||Boolean(mahjongAssets&&mahjongAPI.test(url.pathname))||Boolean(holdem&&holdemAPI.test(url.pathname))||allowedHubPaths.has(url.pathname);
    if(!forCard&&!forHub){
     return json(res,404,{error:'源码预览未开放这个接口。'},method);
    }
    if(!['GET','POST'].includes(method)) return json(res,405,{error:'预览房间只支持读取与操作。'},method);
    if(method==='POST'&&req.headers.origin!==undefined&&req.headers.origin!==origin){
     return json(res,403,{error:'请在同一预览页面操作。'},method);
    }
    const chunks=[];let count=0;let tooLarge=false;
    if(method==='POST'){
     for await (const chunk of req){count+=chunk.length;if(count<=8192)chunks.push(chunk);else tooLarge=true;}
    }
    if(tooLarge) return json(res,413,{error:'房间操作太大。'},method);
    const body=method==='POST'?Buffer.concat(chunks):undefined;
    const request=new Request(url,{method,headers:req.headers,body});
    const original=(s,r)=>handleQuickRoom(r,s);
    const result=forCard?await withRoomMembership(request,store,'card-chaos',original):await roomHub.handle(request,dispatch);
    const data=await result.json();
    if(data?.roomHub)data.roomHub={...data.roomHub,canSwitch:false,options:[],previewOnly:true};
    const bytes=Buffer.from(JSON.stringify(data));
    return respond(res,result.status,bytes,'application/json; charset=utf-8',method);
   }
   if(!['GET','HEAD'].includes(method)) return json(res,405,{error:'此页面只供查看。'},method);
   let decoded;
   try{decoded=decodeURIComponent(url.pathname);}catch{return json(res,400,{error:'地址无效。'},method);}
   if(decoded==='/'){
    const invite=url.searchParams.get('room');
    if(invite&&/^(?:[0-9]{6,9}|(?:MA|RM)[A-F0-9]{8}|(?:EK|SP|SO|PG|IS|GW|VR|MJ|TH)[A-F0-9]{6}|[A-F0-9]{8})$/.test(invite)){
     try{
      const room=await roomHub.resolve(invite);
      const landing=city&&room.game==='richman'?'/richman/index.html':room.game==='magical-athlete'?'/magical-athlete/index.html':['exploding-kittens','splendor'].includes(room.game)?'/'+room.game+'/table.html':social&&socialPaths.has('/'+room.game)?'/'+room.game:food&&room.game==='food-chain'?'/food-chain':grid&&room.game==='power-grid'?'/power-grid':island&&room.game==='island-trade'?'/island-trade':euroAssets&&euroNames.has(room.game)?'/'+room.game:mahjongAssets&&room.game==='sichuan-mahjong'?'/sichuan-mahjong':holdem&&room.game==='holdem'?'/holdem':null;
      if(landing){
       res.writeHead(302,{Location:landing+'?room='+encodeURIComponent(room.code),'cache-control':'no-store'});
       return res.end();
      }
     }catch{return json(res,404,{error:'本机预览房间不存在或已结束。'},method);}
    }
    let dashboard=social?Buffer.from(lobbyHTML.toString().replace('</main>', '<section><h2>社交牌桌</h2><p>原生前端与本机房间。不接真实麦克风。</p><a href="/werewords">进入狼人真言</a> <a href="/avalon">进入阿瓦隆</a> <a href="/cheese-thief">进入奶酪大盗</a> <a href="/werewolf">进入狼人杀</a></section></main>')):lobbyHTML;
    if(food)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>快餐连锁大亨</h2><p>原规则实验室与本机房间；正式规则发布仍待完整验证。</p><a href="/food-chain">进入快餐连锁</a></section></main>'));
    if(grid)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>电力公司</h2><p>原生二维市场与接电地图。可在同机独立浏览器使用同一房号。</p><a href="/power-grid">进入电力公司</a></section></main>'));
    if(island)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>群岛商路</h2><p>在原生二维航图上跑船、送货，换港建设商站。用同机六位房号加入。</p><a href="/island-trade">进入群岛商路</a></section></main>'));
    if(euroAssets)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>策略双桌</h2><p>原生二维工人放置与铁路运输。用六位房号加入同机游戏。</p><a href="/guild-workshop">进入工坊行会</a> <a href="/valley-rail">进入山谷铁道</a></section></main>'));
    if(mahjongAssets)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>四川麻将</h2><p>四席原生二维牌桌，保留换三张、定缺和摸打。只在同机使用六位房号。</p><a href="/sichuan-mahjong">进入四川麻将</a></section></main>'));
    if(holdem)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>德州扑克</h2><p>仅同机虚拟筹码模拟，不可充值或提现。六位房号用于本机独立浏览器。</p><a href="/holdem">进入德州扑克</a></section></main>'));
    if(city)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>大富翁</h2><p>2–4 席。先载入 3D 资源，再建房。使用同一大厅的数字房号邀请；加载失败请重试，不切换二维棋盘。</p><a href="/richman/index.html">进入大富翁</a></section></main>'));
    // Separate origin, no proxy, no passing room information. For local QA only.
    if(localCompanion)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>独立测试大厅</h2><p>仅本机联合测试使用。需单独启动，房号、身份和进度不互通。</p><a rel="noopener noreferrer" target="_blank" href="http://127.0.0.1:4250/">打开独立测试大厅</a></section></main>'));
    if(localBlindWatch)dashboard=Buffer.from(dashboard.toString().replace('</main>','<section><h2>本机闭眼观战</h2><p>《拆弹猫》《璀璨宝石》开局后，独立浏览器用数字房号可观战。仅公开信息，不入座、不聊天、不收音。</p></section></main>'));
    return respond(res,200,dashboard,'text/html; charset=utf-8',method);
   }
   if(food&&['/food-chain','/food-chain/'].includes(decoded)){
    const html=Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>快餐连锁大亨 · 桌游大全</title><link rel="stylesheet" href="/__food_preview/food-chain.css"><link rel="stylesheet" href="/site-interface-v28.css"></head><body><div id="root"></div><script type="module" src="/__food_preview/food-chain.js"></script></body></html>');
    return respond(res,200,html,'text/html; charset=utf-8',method);
   }
   const builtFood=decoded.match(/^\/__food_preview\/(food-chain\.(?:js|css))$/);
   if(food&&builtFood){
    try{
     return respond(res,200,await readFile(join(foodAssets,builtFood[1])),mime.get(extname(builtFood[1])),method);
    }catch{return json(res,404,{error:'快餐连锁前端尚未在本机生成。'},method);}
   }
   if(grid&&['/power-grid','/power-grid/'].includes(decoded)){
    const html=Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>电力公司 · 桌游大全</title><link rel="stylesheet" href="/__grid_preview/power-grid.css"><link rel="stylesheet" href="/site-interface-v28.css"></head><body><div id="root"></div><script type="module" src="/__grid_preview/power-grid.js"></script></body></html>');
    return respond(res,200,html,'text/html; charset=utf-8',method);
   }
   const builtGrid=decoded.match(/^\/__grid_preview\/(power-grid\.(?:js|css))$/);
   if(grid&&builtGrid){
    try{
     return respond(res,200,await readFile(join(gridAssets,builtGrid[1])),mime.get(extname(builtGrid[1])),method);
    }catch{return json(res,404,{error:'电力公司前端尚未在本机生成。'},method);}
   }
   if(island&&['/island-trade','/island-trade/'].includes(decoded)){
    const html=Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>群岛商路 · 桌游大全</title><link rel="stylesheet" href="/__island_preview/island-trade.css"><link rel="stylesheet" href="/site-interface-v28.css"></head><body><div id="root"></div><script type="module" src="/__island_preview/island-trade.js"></script></body></html>');
    return respond(res,200,html,'text/html; charset=utf-8',method);
   }
   const builtIsland=decoded.match(/^\/__island_preview\/(island-trade\.(?:js|css))$/);
   if(island&&builtIsland){
    try{
     return respond(res,200,await readFile(join(islandAssets,builtIsland[1])),mime.get(extname(builtIsland[1])),method);
    }catch{return json(res,404,{error:'群岛商路前端尚未在本机生成。'},method);}
   }
   const euroSlug=decoded.replace(/^\/|\/$/g,'');
   if(euroAssets&&euroNames.has(euroSlug)){
    const html=Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+euroNames.get(euroSlug)+' · 桌游大全</title><link rel="stylesheet" href="/__euro_preview/'+euroSlug+'.css"><link rel="stylesheet" href="/site-interface-v28.css"></head><body><div id="root"></div><script type="module" src="/__euro_preview/'+euroSlug+'.js"></script></body></html>');
    return respond(res,200,html,'text/html; charset=utf-8',method);
   }
   const builtEuro=decoded.match(/^\/__euro_preview\/((?:guild-workshop|valley-rail)\.(?:js|css))$/);
   if(euroAssets&&builtEuro){
    try{
     return respond(res,200,await readFile(join(euroAssets,builtEuro[1])),mime.get(extname(builtEuro[1])),method);
    }catch{return json(res,404,{error:'策略桌前端尚未在本机生成。'},method);}
   }
   if(mahjongAssets&&['/sichuan-mahjong','/sichuan-mahjong/'].includes(decoded)){
    const html=Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>四川麻将 · 桌游大全</title><link rel="stylesheet" href="/__mahjong_preview/sichuan-mahjong.css"><link rel="stylesheet" href="/site-interface-v28.css"></head><body><div id="root"></div><script type="module" src="/__mahjong_preview/sichuan-mahjong.js"></script></body></html>');
    return respond(res,200,html,'text/html; charset=utf-8',method);
   }
   const builtMahjong=decoded.match(/^\/__mahjong_preview\/(sichuan-mahjong\.(?:js|css))$/);
   if(mahjongAssets&&builtMahjong){
    try{
     return respond(res,200,await readFile(join(mahjongAssets,builtMahjong[1])),mime.get(extname(builtMahjong[1])),method);
    }catch{return json(res,404,{error:'四川麻将前端尚未在本机生成。'},method);}
   }
   if(holdem&&['/holdem','/holdem/'].includes(decoded)){
    const html=Buffer.from('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>德州扑克 · 本机虚拟筹码模拟</title><link rel="stylesheet" href="/__holdem_preview/holdem.css"><link rel="stylesheet" href="/site-interface-v28.css"></head><body><aside class="preview-chips-notice" style="margin:.5rem auto;max-width:90vw;text-align:center;color:#1d4738;font:600 13px system-ui">本机练习 · 只用虚拟筹码，不充值、不提现</aside><div id="root"></div><script type="module" src="/__holdem_preview/holdem.js"></script></body></html>');
    return respond(res,200,html,'text/html; charset=utf-8',method);
   }
   const builtHoldem=decoded.match(/^\/__holdem_preview\/(holdem\.(?:js|css))$/);
   if(holdem&&builtHoldem){
    try{
     return respond(res,200,await readFile(join(holdemAssets,builtHoldem[1])),mime.get(extname(builtHoldem[1])),method);
    }catch{return json(res,404,{error:'虚拟筹码桌前端尚未在本机生成。'},method);}
   }
   if(social&&socialPaths.has(decoded.replace(/\/$/,''))){
    return respond(res,200,socialPage(decoded.startsWith('/werewords')?'狼人真言':decoded.startsWith('/avalon')?'阿瓦隆':decoded.startsWith('/werewolf')?'狼人杀':'奶酪大盗'),'text/html; charset=utf-8',method);
   }
   const builtFile=decoded.match(/^\/__social_preview\/(social\.(?:js|css))$/);
   if(social&&builtFile){
    try{
     return respond(res,200,await readFile(join(socialAssets,builtFile[1])),mime.get(extname(builtFile[1])),method);
    }catch{return json(res,404,{error:'社交游戏前端尚未在本机生成。'},method);}
   }
   const standaloneTable=decoded.match(/^\/(exploding-kittens|splendor)(?:\/(?:index\.html)?)?$/);
   if(standaloneTable){
    res.writeHead(302,{Location:'/'+standaloneTable[1]+'/table.html'+url.search,'cache-control':'no-store'});
    return res.end();
   }
   const transient3d=decoded.match(/^\/__athlete_3d\/\d{1,6}(\/(?:magical-athlete\/presentation-v49|sports)\/.+)$/);
   if(transient3d)decoded=transient3d[1];
   if(['/card-chaos','/card-chaos/','/sports','/sports/','/magical-athlete','/magical-athlete/'].includes(decoded)){
    decoded=decoded.replace(/\/$/,'')+'/index.html';
   }
   if(city&&['/richman','/richman/'].includes(decoded))decoded='/richman/index.html';
   const file=resolve(assetRoot,'.'+decoded.replaceAll(/\/+/g,'/'));
   const type=mime.get(extname(file));
   if(!file.startsWith(resolve(assetRoot)+sep)||!type)return json(res,404,{error:'预览资源不可用。'},method);
   const allowedHtml=[...(city ? cityPages : []),'/card-chaos/index.html','/card-chaos/rules.html','/sports/index.html','/magical-athlete/index.html','/exploding-kittens/table.html','/exploding-kittens/sources.html','/splendor/table.html','/splendor/sources.html',...(localBlindWatch?['/room-watch.html']:[])];
   if(type.startsWith('text/html')&&!allowedHtml.includes(decoded.replaceAll(/\/+/g,'/'))){
    return json(res,404,{error:'请从本机预览首页选择已开放的入口。'},method);
   }
   try{
    const bytes=await readFile(file);
    if(['/sports/index.html','/magical-athlete/index.html'].includes(decoded)){
     const html=bytes.toString('utf8').replace('<head>','<head><meta name="athlete-preview-3d-root" content="/__athlete_3d">');
     return respond(res,200,html,type,method);
    }
    return respond(res,200,bytes,type,method);
   }catch(err){
    if(['ENOENT','ENOTDIR','EISDIR'].includes(err.code))return json(res,404,{error:'预览资源未找到。'},method);
    throw err;
   }
  }catch(error){
   if(!res.headersSent&&!res.destroyed)json(res,500,{error:'本机预览暂不能完成操作，请重试。'},method);
  }
 });
 server.requestTimeout=10000;
 server.headersTimeout=5000;
 try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,host,()=>{server.off('error',fail);ok();});});
 }catch(error){clearInterval(racingClock);clearInterval(kittensClock);await roomHub.close();social?.close();throw error;}
 server.once('close',()=>{clearInterval(racingClock);clearInterval(kittensClock);void roomHub.close();social?.close();});
 return {server,url:'http://'+host+':'+server.address().port};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const arg=process.argv[2];
 try{
   if(arg!==undefined&&!/^\d{1,5}$/.test(arg))throw Error('可在命令末尾传入预览端口，例如 4192。');
   const {url}=await startSourcePreview({port:arg===undefined?4191:Number(arg),socialFrontendDir:process.env.BOARDGAME_SOCIAL_FRONTEND,foodChainFrontendDir:process.env.BOARDGAME_FOOD_FRONTEND,powerGridFrontendDir:process.env.BOARDGAME_GRID_FRONTEND,islandTradeFrontendDir:process.env.BOARDGAME_ISLAND_FRONTEND,euroFrontendDir:process.env.BOARDGAME_EURO_FRONTEND,mahjongFrontendDir:process.env.BOARDGAME_MAHJONG_FRONTEND,holdemFrontendDir:process.env.BOARDGAME_HOLDEM_FRONTEND,richman3d:process.env.BOARDGAME_RICHMAN_3D==='1',localCompanion:process.env.BOARDGAME_LOCAL_COMPANION==='1',localBlindWatch:process.env.BOARDGAME_LOCAL_BLIND_WATCH==='1'});
   console.log('桌游大全 · 本机源码预览：'+url);
   console.log('使用独立临时房间，不连接线上数据；可试玩项目以该地址首页为准。');
 }catch(error){
   console.error(error.code==='EADDRINUSE'?'端口已使用，请传入另一端口，例如 4192。':error.message);
   process.exitCode=1;
 }
}
