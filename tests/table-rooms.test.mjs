import test from 'node:test';
import assert from 'node:assert/strict';
import {handleFixedSeat as handleRawTableRequest} from './fixed-splendor-seat.mjs';
import {MemoryTableRoomStore} from '../server/table-rooms.mjs';
import * as S from '../public/splendor/engine.mjs';
import * as SU from '../public/splendor/table.mjs';
import * as K from '../public/exploding-kittens/engine.mjs';
const request=(kind,path='',body=null,token='',headers={})=>new Request('http://localhost/api/table-rooms/'+kind+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},...(body?{body:JSON.stringify(path===''?{...body,rules:{cinematic:false,...body.rules}}:body)}:{})});
let serial=0,splendorTestNow=Date.now();
const handleTableRequest=(request,store,now)=>handleRawTableRequest(request,store,now??(new URL(request.url).pathname.includes('/splendor')?splendorTestNow+=10000:Date.now()));
const post=(kind,path,version,token,extra={})=>request(kind,path,{version,requestId:'request-'+(++serial),...extra},token);
async function setup(kind){const store=new MemoryTableRoomStore(),a=await (await handleTableRequest(request(kind,'',{name:'甲'}),store)).json(),b=await(await handleTableRequest(request(kind,'/'+a.code+'/join',{name:'乙'}),store)).json();const start=await handleTableRequest(post(kind,'/'+a.code+'/start',b.version,a.token),store);assert.equal(start.status,200);return{store,a,b,room:await start.json()};}

test('拆弹猫好友房：交换房规只有房主能在开局前设置，旧局不被改写',async()=>{
 const store=new MemoryTableRoomStore(),kind='exploding-kittens';
 const a=await(await handleTableRequest(request(kind,'',{name:'甲'}),store)).json();
 const b=await(await handleTableRequest(request(kind,'/'+a.code+'/join',{name:'乙'}),store)).json(),path='/'+a.code;
 assert.equal((await handleTableRequest(post(kind,path+'/configure',b.version,b.token,{rules:{swap:true}}),store)).status,403);
 let r=await(await handleTableRequest(post(kind,path+'/configure',b.version,a.token,{rules:{swap:true}}),store)).json();
 assert.equal(r.rules.swap,true);r=await(await handleTableRequest(post(kind,path+'/start',r.version,a.token),store)).json();
 assert.equal(r.game.rules.swap,true);K.assertState((await store.read(a.code)).game);
 assert.equal((await handleTableRequest(post(kind,path+'/configure',r.version,a.token,{rules:{swap:false}}),store)).status,403);
});

test('拆弹猫好友房：盲抽不能代抽或越界，重发同一请求不重复偷牌',async()=>{
 const{store,a,b}=await setup('exploding-kittens'),kind='exploding-kittens',path='/'+a.code;
 const raw=await store.read(a.code),s=raw.game,type=c=>K.CARDS[c].type;
 for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}
 while(s.players[0].hand.length>4){const i=s.players[0].hand.findIndex(c=>type(c)!=='taco'&&type(c)!=='defuse');assert(i>=0);s.deck.push(...s.players[0].hand.splice(i,1));}
 while(s.players[0].hand.filter(c=>type(c)==='taco').length<2){const source=[s.deck,s.unused,s.players[1].hand].find(a=>a.some(c=>type(c)==='taco'));s.players[0].hand.push(...source.splice(source.findIndex(c=>type(c)==='taco'),1));}
 const cards=s.players[0].hand.filter(c=>type(c)==='taco').slice(0,2);K.assertState(s);store.rooms.set(a.code,raw);
 let r=await(await handleTableRequest(post(kind,path+'/action',raw.version,a.token,{action:{type:'pair',cards,target:'p1',chooseCard:true}}),store)).json();
 assert.equal(r.game.pending.kind,'steal');assert.equal(r.game.pending.order,undefined);const count=r.game.pending.count;
 assert.equal((await handleTableRequest(post(kind,path+'/action',r.version,b.token,{action:{type:'take',position:0}}),store)).status,400);
 assert.equal((await handleTableRequest(post(kind,path+'/action',r.version,a.token,{action:{type:'take',position:count}}),store)).status,400);
 const body={version:r.version,requestId:'one-blind-take',action:{type:'take',position:0}};
 r=await(await handleTableRequest(request(kind,path+'/action',body,a.token),store)).json();
 const repeated=await(await handleTableRequest(request(kind,path+'/action',body,a.token),store)).json();
 assert.equal(repeated.version,r.version);assert.equal(repeated.game.players[1].handCount,count-1);K.assertState((await store.read(a.code)).game);
});
test('双游戏好友房：创建、加入、开始、原席位读取，视图无令牌或私密底牌',async()=>{
 for(const kind of['splendor','exploding-kittens']){const{store,a,b,room}=await setup(kind);assert.match(room.code,kind==='splendor'?/^SP[A-F0-9]{6}$/:/^EK[A-F0-9]{6}$/);assert.equal(room.myId,'p0');const guest=await(await handleTableRequest(request(kind,'/'+a.code,null,b.token),store)).json();assert.equal(guest.myId,'p1');assert.equal(guest.game.players[1].name,'乙');assert.equal(guest.game.players[0].name,'甲');assert.equal(guest.game.players[0].ai,false);assert.ok(!JSON.stringify(guest).includes('tokenHash'));assert.equal(guest.token,undefined);assert.equal(guest.game.seed,undefined);assert.equal(guest.game.rng,undefined);
  if(kind==='splendor'){assert.equal(guest.game.decks,undefined);assert.doesNotThrow(()=>SU.tableHTML(guest.game,{myId:'p1',takeMode:'different',takeColors:[],returns:S.emptyTokens()}));}else{assert.equal(guest.game.deck,undefined);assert.equal(guest.game.players[0].hand,undefined);assert.equal(guest.game.players[1].hand.length,5);}
 }
});
test('双游戏好友房：未授权、假令牌、跨游戏房间、越权开始或解散均拒绝',async()=>{
 for(const kind of['splendor','exploding-kittens']){const{store,a,b,room}=await setup(kind),path='/'+a.code;assert.equal((await handleTableRequest(request(kind,path),store)).status,401);assert.equal((await handleTableRequest(request(kind,path,null,'a'.repeat(64)),store)).status,403);assert.equal((await handleTableRequest(post(kind,path+'/close',room.version,b.token),store)).status,403);assert.equal((await handleTableRequest(post(kind,path+'/rematch',room.version,b.token),store)).status,403);const other=kind==='splendor'?'exploding-kittens':'splendor';assert.equal((await handleTableRequest(request(other,path,null,a.token),store)).status,400);}
});
test('双游戏好友房：非自己回合不能行动，重复请求只提交一次，旧版本冲突不重放',async()=>{
 for(const kind of['splendor','exploding-kittens']){const{store,a,b,room}=await setup(kind),path='/'+a.code+'/action',action=kind==='splendor'?{type:'take',colors:['white','blue','green']}:{type:'draw'};
  assert.equal((await handleTableRequest(post(kind,path,room.version,b.token,{action}),store)).status,400);
  const body={version:room.version,requestId:'same-request-id',action},first=await handleTableRequest(request(kind,path,body,a.token),store);assert.equal(first.status,200);const r=await first.json(),again=await(await handleTableRequest(request(kind,path,body,a.token),store)).json();assert.equal(again.version,r.version);assert.equal(again.game.turnCount,r.game.turnCount);
  assert.equal((await handleTableRequest(post(kind,path,room.version,a.token,{action}),store)).status,409);
 }
});
test('双游戏好友房：同版本并发只有一次成功，不发生重复扣牌/扣币',async()=>{
 for(const kind of['splendor','exploding-kittens']){const{store,a,room}=await setup(kind),action=kind==='splendor'?{type:'take',colors:['white','blue','green']}:{type:'draw'};const results=await Promise.all([1,2].map(()=>handleTableRequest(post(kind,'/'+a.code+'/action',room.version,a.token,{action}),store)));assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===409).length,1);}
});
test('双游戏好友房：跨站写入、不合法JSON、过大请求、未知路径均拒绝',async()=>{
 const store=new MemoryTableRoomStore();assert.equal((await handleTableRequest(request('splendor','',{name:'甲'},'',{Origin:'https://evil.example'}),store)).status,403);assert.equal((await handleTableRequest(request('splendor','',{name:''}),store)).status,400);assert.equal((await handleTableRequest(request('splendor','',{name:'x'.repeat(13000)}),store)).status,413);assert.equal((await handleTableRequest(request('unknown','',{name:'甲'}),store)).status,404);
 const bad=new Request('http://localhost/api/table-rooms/splendor',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});assert.equal((await handleTableRequest(bad,store)).status,400);
});
test('璀璨宝石好友房：客席视角资源正确，盲预留身份仅本人有，不能代对方购买',async()=>{
 const{store,a,b,room}=await setup('splendor');let r=await(await handleTableRequest(post('splendor','/'+a.code+'/action',room.version,a.token,{action:{type:'reserveBlind',tier:3}}),store)).json();const secret=r.game.players[0].reserved[0].card;const guest=await(await handleTableRequest(request('splendor','/'+a.code,null,b.token),store)).json();assert.equal(guest.game.players[0].reserved[0].card,undefined);const html=SU.tableHTML(guest.game,{myId:'p1',takeMode:'different',takeColors:[],returns:S.emptyTokens()});assert.ok(!html.includes(secret));assert.ok(html.includes('盲牌（隐藏）'));assert.equal((await handleTableRequest(post('splendor','/'+a.code+'/action',guest.version,b.token,{action:{type:'buy',card:secret}}),store)).status,400);
});
test('好友房：开局后拒绝加入，不支持客户端上传整个局面、改随机数或注入AI动作',async()=>{
 const{store,a,room}=await setup('splendor');assert.equal((await handleTableRequest(request('splendor','/'+a.code+'/join',{name:'丙'}),store)).status,409);assert.equal((await handleTableRequest(post('splendor','/'+a.code+'/action',room.version,a.token,{action:{type:'setState',bank:{gold:999}}}),store)).status,400);const stored=await store.read(a.code);assert.equal(stored.game.bank.gold,5);assert.equal(stored.game.players[0].tokens.gold,0);
});
test('好友房：只有房主可补电脑，读取推进电脑仍走服务器合法动作',async()=>{
 const store=new MemoryTableRoomStore(),a=await(await handleTableRequest(request('splendor','',{name:'甲'}),store)).json();let r=await(await handleTableRequest(post('splendor','/'+a.code+'/configure',a.version,a.token,{addAI:true}),store)).json();assert.equal(r.seats[1].ai,true);r=await(await handleTableRequest(post('splendor','/'+a.code+'/start',r.version,a.token),store)).json();r=await(await handleTableRequest(post('splendor','/'+a.code+'/action',r.version,a.token,{action:{type:'take',colors:['white','blue','green']}}),store)).json();const stored=await store.read(a.code);stored.nextAIAt=0;store.rooms.set(a.code,stored);r=await(await handleTableRequest(request('splendor','/'+a.code,null,a.token),store)).json();assert.equal(r.game.turnCount,2);S.assertState((await store.read(a.code)).game);
});
test('炸弹猫好友房：反制截止按服务器时钟，客户端不能提早超时或代真人放牌',async()=>{
 const{store,a,b}=await setup('exploding-kittens');let r=await store.read(a.code),s=r.game;
 for(const p of s.players){s.deck.push(...p.hand.filter(c=>K.CARDS[c].type==='nope'));p.hand=p.hand.filter(c=>K.CARDS[c].type!=='nope');}
 const give=(who,t)=>{
  if(who.hand.some(c=>K.CARDS[c].type===t))return;
  const pool=[s.deck,s.unused,...s.players.filter(p=>p!==who).map(p=>p.hand)].find(list=>list.some(c=>K.CARDS[c].type===t));
  assert.ok(pool,'chosen fixture card must be in the current game');
  const i=pool.findIndex(c=>K.CARDS[c].type===t);who.hand.push(...pool.splice(i,1));
 };give(s.players[0],'skip');give(s.players[1],'nope');K.assertState(s);store.rooms.set(a.code,r);
 const action={type:'play',card:s.players[0].hand.find(c=>K.CARDS[c].type==='skip')},now=Date.now();let v=await(await handleTableRequest(post('exploding-kittens','/'+a.code+'/action',r.version,a.token,{action}),store,now)).json();assert.equal(v.reactionDeadline,now+5000);assert.equal(v.game.pending.canRespond,false);assert.equal(v.game.pending.waiting,undefined);
 let guest=await(await handleTableRequest(request('exploding-kittens','/'+a.code,null,b.token),store,now+1)).json();assert.equal(guest.game.pending.canRespond,true);assert.equal((await handleTableRequest(post('exploding-kittens','/'+a.code+'/action',guest.version,a.token,{action:{type:'pass',deadline:0}}),store,now+2)).status,400);
 const lateNope={type:'nope',card:s.players[1].hand.find(c=>K.CARDS[c].type==='nope')};assert.equal((await handleTableRequest(post('exploding-kittens','/'+a.code+'/action',guest.version,b.token,{action:lateNope}),store,now+5001)).status,409);
 guest=await(await handleTableRequest(request('exploding-kittens','/'+a.code,null,b.token),store,now+5002)).json();assert.equal(guest.game.pending,null);assert.equal(guest.game.active,1);
});
test('炸弹猫好友房：视图不发送其他人未来牌、炸弹位置或手牌',async()=>{
 const{store,a,b}=await setup('exploding-kittens');const r=await store.read(a.code);r.game.knowledge.p0={top:r.game.deck.slice(0,3),bombIndex:r.game.deck.findIndex(c=>K.CARDS[c].type==='explode')};K.assertState(r.game);store.rooms.set(a.code,r);const v=await(await handleTableRequest(request('exploding-kittens','/'+a.code,null,b.token),store)).json();assert.deepEqual(v.game.knowledge,{top:[],bombIndex:null});assert.equal(v.game.players[0].hand,undefined);assert.equal(v.game.privateEvents,undefined);
});
test('好友房：房主解散后拒绝继续，不影响另一游戏的房间',async()=>{
 const{store,a,room}=await setup('splendor'),other=await(await handleTableRequest(request('exploding-kittens','',{name:'猫友'}),store)).json();assert.equal((await handleTableRequest(post('splendor','/'+a.code+'/close',room.version,a.token),store)).status,200);assert.equal((await handleTableRequest(request('splendor','/'+a.code,null,a.token),store)).status,404);assert.equal((await handleTableRequest(request('exploding-kittens','/'+other.code,null,other.token),store)).status,200);
});
test('两款好友房：真实请求推进到完整终局，房主再开新局仍保留双方席位',async()=>{
 for(const kind of['splendor','exploding-kittens']){const{store,a,b}=await setup(kind),G=kind==='splendor'?S:K,tokens={p0:a.token,p1:b.token};let steps=0;
  while((await store.read(a.code)).game.phase==='playing'&&steps++<1000){const r=await store.read(a.code),id=G.actorId(r.game),v=await(await handleTableRequest(request(kind,'/'+a.code,null,tokens[id]),store)).json(),action=G.botAction(v.game,id),response=await handleTableRequest(post(kind,'/'+a.code+'/action',v.version,tokens[id],{action}),store);assert.equal(response.status,200);}
  const r=await store.read(a.code);assert.equal(r.game.phase,'finished');assert.ok(steps<1000);const again=await(await handleTableRequest(post(kind,'/'+a.code+'/rematch',r.version,a.token),store)).json();assert.equal(again.game.phase,'playing');assert.equal(again.game.turnCount,0);const guest=await(await handleTableRequest(request(kind,'/'+a.code,null,b.token),store)).json();assert.equal(guest.myId,'p1');assert.equal(guest.game.players[1].name,'乙');
 }
});
