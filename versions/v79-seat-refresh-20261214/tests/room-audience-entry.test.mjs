import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRoomAudience,audienceMeta,pinLobbyPositions} from '../server/room-audience.mjs';

import {changeMembership} from '../server/room-membership.mjs';

const catalog={id:'holdem',name:'德州扑克',max:4};
const number='123456';
const seat=(id,away=false)=>({id,name:id,away,tokenHash:id.repeat(64)});
const participant={name:'新玩家'};
const closedGame={phase:'finished',players:[{id:'a',name:'原赢家'}]};
const historicalRoom=()=>({code:'TH121212',host:'a',seats:[seat('a'),seat('b',true)],game:structuredClone(closedGame),audience:{mode:'off',members:[],positions:{}}});
const post=(body,token)=>new Request('http://board.internal/api',{
 method:'POST',headers:{'Content-Type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body),
});
const save=async()=>{};

test('满座或对局中允许观战，已关闭的旧配置回到闭眼视角',async()=>{
 const audience=createRoomAudience(),room=historicalRoom();
 room.game=null;
 assert.equal(await audience.enter(room,catalog,number,post(participant),save),null);
 room.seats=[seat('a'),seat('b'),seat('c'),seat('d')];
 const full=await (await audience.enter(room,catalog,number,post(participant),save)).json();
 assert.equal(full.seated,false);
 room.seats.pop();room.game={phase:'playing',players:[{id:'a',name:'a',hole:['AA']}]};
 const active=await (await audience.enter(room,catalog,number,post(participant),save)).json();
 const request=new Request('http://board.internal/api',{headers:{authorization:'Bearer '+active.spectator.token}});
 const view=await (await audience.handle({room,catalog,number,request,operation:'',save})).json();
 assert.equal(view.watching,true);
 assert.equal(view.audience.mode,'blind');
 assert.equal(view.state.players[0].hand,undefined);
 await assert.rejects(()=>audience.handle({room,catalog,number,request:post({slot:4},active.spectator.token),operation:'seat',save}),{status:409});
});

test('新加入者自动入座，观战者可点击其他空位，结算快照保持完整',async()=>{
 const audience=createRoomAudience(),room=historicalRoom();
 room.game.phase='playing';
 const guest=await (await audience.enter(room,catalog,number,post(participant),save)).json();
 room.game.phase='finished';
 const next=await (await audience.enter(room,catalog,number,post({name:'自动入座'}),save)).json();
 assert.equal(next.seated,true);
 assert.equal(room.seats[1].name,'自动入座');
 await assert.rejects(()=>audience.handle({room,catalog,number,request:post({slot:2},guest.spectator.token),operation:'seat',save}),{status:409});
 const chosen=await (await audience.handle({room,catalog,number,request:post({slot:3},guest.spectator.token),operation:'seat',save})).json();
 assert.equal(chosen.waitingSeat,true);
 assert.equal(chosen.audience.slots[2].name,participant.name);
 assert.equal(room.seats.length,3);
 assert.deepEqual(room.game,closedGame);
});

test('只有房主可踢出观众，对局中在座玩家受保护',async()=>{
 const audience=createRoomAudience(),room=historicalRoom();
 const hostToken='1'.repeat(64),playerToken='2'.repeat(64);
 const hash=value=>createHash('sha256').update(value).digest('hex');
 Object.assign(room.seats[0],{tokenHash:hash(hostToken)});
 Object.assign(room.seats[1],{tokenHash:hash(playerToken),away:false});
 room.game.phase='playing';
 const spectator=await (await audience.enter(room,catalog,number,post(participant),save)).json();
 const target=room.audience.members[0],watchToken=spectator.spectator.token;
 const manage=(operation,token,playerId)=>audience.handle({
  room,catalog,number,request:post({playerId},token),operation,save,
 });
 await assert.rejects(()=>manage('kick-watch',playerToken,target.id),{status:403});
 await assert.rejects(()=>manage('kick-watch',watchToken,target.id),{status:403});
 await assert.rejects(()=>manage('kick-seat',hostToken,'b'),{status:409});
 const awaiting={id:'reserved',name:'下一局玩家',tokenHash:hash(playerToken),waitingSeat:true};
 room.audience.members.push(awaiting);
 await assert.rejects(()=>manage('kick-watch',hostToken,awaiting.id),{status:409});
 const snapshot=structuredClone(room.game);
 const removed=await (await manage('kick-watch',hostToken,target.id)).json();
 assert.deepEqual(removed.audience.watchers,[]);
 assert.deepEqual(room.game,snapshot);
 const oldViewer=new Request('http://board.internal/api',{headers:{authorization:'Bearer '+watchToken}});
 await assert.rejects(()=>audience.handle({room,catalog,number,request:oldViewer,operation:'',save}),{status:403});
 room.game.phase='finished';
 await manage('kick-seat',hostToken,'b');
 assert.equal(room.seats.length,1);
 assert.deepEqual(room.audience.members,[]);
 assert.deepEqual(room.game,closedGame);
});

test('移除前排电脑后原位留空，索引重排不会移动剩下的电脑或真人',()=>{
 for(const id of ['holdem','splendor','exploding-kittens']){
  const game={id,max:5};
  const host={...seat('a'),id:'p0'},first={id:'p1',name:'电脑1',ai:true};
  const second={id:'p2',name:'电脑2',ai:true},guest={...seat('b'),id:'p3'};
  const room={kind:id,host:host.id,seats:[host,first,second,guest],game:null,
   audience:{mode:'blind',members:[],positions:{[host.tokenHash]:4}}};
  assert(pinLobbyPositions(room,game));
  assert(!pinLobbyPositions(room,game));
  changeMembership(room,host.id,'kick',{playerId:first.id});
  const slots=()=>audienceMeta(structuredClone(room),game,host).slots.map(p=>p?.name??null);
  assert.deepEqual(slots(),[null,'电脑2','b',null,'a']);
  changeMembership(room,guest.id,'leave');
  assert.deepEqual(slots(),[null,'电脑2',null,null,'a']);
 }
});

test('新房默认上帝视角，旧对局及房主主动选择的闭眼视角保持私密',async()=>{
 const audience=createRoomAudience();
 const fresh={host:'a',seats:[seat('a')],game:null};
 assert.equal(audienceMeta(fresh,catalog,fresh.seats[0]).mode,'god');
 assert(pinLobbyPositions(fresh,catalog));
 assert.equal(fresh.audience.mode,'god');
 const active={phase:'playing',players:[{id:'a',name:'a',hole:['AA']}]};
 fresh.game=active;
 const legacy={host:'a',seats:[seat('a')],game:active};
 for(const [room,mode,hand] of [[fresh,'god',['AA']],[legacy,'blind',undefined]]){
  const guest=await (await audience.enter(room,catalog,number,post(participant),save)).json();
  const request=new Request('http://board.internal/api',{headers:{authorization:'Bearer '+guest.spectator.token}});
  const view=await (await audience.handle({room,catalog,number,request,operation:'',save})).json();
  assert.equal(view.audience.mode,mode);
  assert.deepEqual(view.state.players[0].hand,hand);
 }
 fresh.game=null;
 fresh.audience.mode='blind';
 pinLobbyPositions(fresh,catalog);
 fresh.game=active;
 assert.equal(audienceMeta(fresh,catalog,fresh.seats[0]).mode,'blind');
});
