import {nextComputerNumber} from '../server/computer-numbers.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import{createHash,randomUUID}from'node:crypto';
import{changeMembership,canStartRoom,prepareNewSeating,withRoomMembership}from'../server/room-membership.mjs';
import{handleTableRequest,MemoryTableRoomStore}from'../server/table-rooms.mjs';
const seat=(id,ai=false)=>({id,name:id,ai,...(!ai?{tokenHash:createHash('sha256').update(id).digest('hex')}:{})});
test('开局前移除任意玩家和电脑；只有房主可移除，自己使用退出',()=>{const r={kind:'holdem',host:'a',seats:[seat('a'),seat('b'),seat('c','professional')],game:null};assert.throws(()=>changeMembership(r,'b','kick',{playerId:'a'}),/房主/);changeMembership(r,'a','kick',{playerId:'b'});assert.deepEqual(r.seats.map(p=>p.id),['a','c']);changeMembership(r,'a','kick',{playerId:'c'});assert.equal(r.seats.length,1);assert.throws(()=>changeMembership(r,'a','kick',{playerId:'a'}),/退出/);});
test('准备门槛只要求其他真人；玩家退出不清除他人准备；房主顺延至下一真人',()=>{const r={kind:'holdem',host:'a',seats:[seat('a'),seat('bot','professional'),seat('b'),seat('c')],game:null};assert.equal(canStartRoom(r),false);changeMembership(r,'b','ready',{ready:true});changeMembership(r,'c','ready',{ready:true});assert(canStartRoom(r));changeMembership(r,'a','leave');assert.equal(r.host,'b');assert(r.seats.find(p=>p.id==='c').ready);assert(canStartRoom(r));changeMembership(r,'b','leave');changeMembership(r,'c','leave');assert.equal(r.closed,true);assert.equal(r.seats.length,1);});
test('开局后禁止踢人；退出保留手牌、身份、模型与进度，接回恢复人工操作',()=>{const r={kind:'holdem',host:'a',seats:[seat('a'),seat('b')],game:{phase:'playing',players:[{id:'a',ai:false,hand:['As','Ks'],stack:600},{id:'b',ai:false,hand:['2c','3c'],stack:600}],pot:100}};const original=structuredClone(r.game);assert.throws(()=>changeMembership(r,'a','kick',{playerId:'b'}),/开局后/);changeMembership(r,'a','leave');assert.equal(r.host,'b');assert.equal(r.seats[0].ai,'professional');assert.deepEqual(r.game.players[0].hand,original.players[0].hand);assert.equal(r.game.pot,100);changeMembership(r,'a','resume');assert.equal(r.seats[0].ai,false);assert.equal(r.game.players[0].ai,false);assert.deepEqual(r.game,original);});
test('新开局洗牌时凭据与座次一起移动；固定索引引擎保持p0连续，现有局不重排',()=>{const r={kind:'exploding-kittens',host:'p0',seats:[seat('p0'),seat('p1'),seat('p2')],game:null};const hash=r.seats[0].tokenHash;prepareNewSeating(r,()=>0);assert.equal(r.host,'p2');assert.equal(r.seats[2].tokenHash,hash);assert.deepEqual(r.seats.map(p=>p.id),['p0','p1','p2']);const token1=r.seats[1].tokenHash;changeMembership(r,r.host,'kick',{playerId:'p0'});assert.equal(r.seats[0].tokenHash,token1);assert.equal(r.host,'p1');});
test('再开局重新准备：本局完成后可准备，开新局清除上局准备',()=>{const r={kind:'holdem',host:'a',seats:[seat('a'),seat('b')],game:{phase:'finished',players:[]}};assert(!canStartRoom(r));changeMembership(r,'b','ready',{ready:true});assert(canStartRoom(r));prepareNewSeating(r,()=>0);assert(!canStartRoom(r));assert(r.seats.every(p=>p.ready===false));});
test('真实双游戏路由：准备、非房主限制、踢人失权、随机后原令牌仍认回自己',async()=>{
 for(const kind of['splendor','exploding-kittens']){const store=new MemoryTableRoomStore(),root='/api/table-rooms/'+kind;
 const send=async(path,body,token)=>{const req=new Request('http://local'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});const res=await withRoomMembership(req,store,'table-rooms',(s,r)=>handleTableRequest(r,s));return{status:res.status,data:await res.json()};};
 const a=(await send(root,{name:'房主'})).data,b=(await send(root+'/'+a.code+'/join',{name:'客人'})).data;let raw=await store.read(a.code);
 assert.equal((await send(root+'/'+a.code+'/start',{version:raw.version},a.token)).status,409);
 const ready=await send(root+'/'+a.code+'/ready',{version:raw.version,ready:true},b.token);assert.equal(ready.status,200);assert(ready.data.membership.canStart);assert(!ready.data.game);
 raw=await store.read(a.code);const started=await send(root+'/'+a.code+'/start',{version:raw.version},a.token);assert.equal(started.status,200);assert.equal(started.data.seats.find(p=>p.id===started.data.myId).name,'房主');raw=await store.read(a.code);
 assert.equal((await send(root+'/'+a.code+'/kick',{version:raw.version,playerId:raw.seats[1].id},a.token)).status,409);
 const left=await send(root+'/'+a.code+'/leave',{version:raw.version},a.token);assert.equal(left.status,200);assert.equal(left.data.returnable,true);const away=await send(root+'/'+a.code,null,a.token);assert.equal(away.status,200);assert.equal(away.data.membership.away,true);assert.equal((await send(root+'/'+a.code+'/action',{version:away.data.version,action:{type:'draw'}},a.token)).status,403);
 const back=await send(root+'/'+a.code+'/resume',{version:away.data.version},a.token);assert.equal(back.status,200);assert.equal(back.data.membership.away,false);
 }
});

test('电脑编号优先填补空缺，保留不同难度下的在席编号',()=>{
 const seats=[
  {name:'电脑 2',ai:'professional',tokenHash:'a returning player'},
  {name:'职业·第12代试玩电脑 1',ai:'professional'},
  {name:'电脑 4',ai:true},
 ];
 assert.equal(nextComputerNumber(seats),2);
 seats.push({name:'猫友电脑2',ai:true});
 assert.equal(nextComputerNumber(seats),3);
 seats.push({name:'测试人机 3',ai:true});
 assert.equal(nextComputerNumber(seats),5);
 assert.equal(nextComputerNumber([{name:'电脑 1',ai:true},{name:'电脑 1',ai:true}]),2);
 assert.equal(nextComputerNumber([]),1);
});
