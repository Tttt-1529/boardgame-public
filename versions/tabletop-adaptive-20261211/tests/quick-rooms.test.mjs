import test from 'node:test';
import assert from 'node:assert/strict';
import {handleQuickRoom} from '../server/quick-rooms.mjs';
import {withRoomMembership} from '../server/room-membership.mjs';

test('有独立房号的四款新联机游戏可创建、加入、添加电脑和开始',async()=>{
 for(const [kind,min] of [['guild-workshop',2],['valley-rail',2],['card-chaos',3],['sichuan-mahjong',4]]){
  const rooms=new Map();
  const store={async create(r){rooms.set(r.code,structuredClone(r));return true;},async read(code){return structuredClone(rooms.get(code));},
   async save(r,version){if(rooms.get(r.code).version!==version)return false;rooms.set(r.code,structuredClone(r));return true;}};
  let now=1000;
  async function call(path,body=null,token){
   const request=new Request('http://example.test/api/'+kind+path,{method:body?'POST':'GET',
    headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
    body:body?JSON.stringify({requestId:crypto.randomUUID(),...body}):undefined});
   const response=await withRoomMembership(request,store,kind,(db,req)=>handleQuickRoom(req,db,()=>now));
   return {status:response.status,data:await response.json()};
  }
  const {data:host}=await call('',{name:'房主'});
  const path='/'+host.code;
  const {data:guest}=await call(path+'/join',{name:'朋友'});
  assert(guest.token);
  assert.equal((await call(path+'/configure',{version:guest.version,addAI:true},guest.token)).status,403);
  let {data:room}=await call(path+'/ready',{version:guest.version,ready:true},guest.token);
  // Use at least one actual bot even for the two-seat games.
  for(let i=2;i<Math.max(3,min);i++){
   const added=await call(path+'/configure',{version:room.version,addAI:true},host.token);
   assert.equal(added.status,200,JSON.stringify(added.data));
   room=added.data;
  }
  const started=await call(path+'/start',{version:room.version},host.token);
  assert.equal(started.status,200,JSON.stringify(started.data));
  const {game,myId}=started.data;
  assert.equal(game.players.length,Math.max(3,min));
  assert(!started.data.seats.some(seat=>Object.hasOwn(seat,'tokenHash')));
  if(kind==='card-chaos'){
   assert(!('seed'in game)&&!('deck'in game));
   assert(game.players.find(p=>p.id===myId).hand.length>=8);
   assert(game.players.filter(p=>p.id!==myId).every(p=>!('hand'in p)));
  }
  if(kind==='sichuan-mahjong'){
   assert(game.wall.every(tile=>tile==='?'));
   assert(game.players.filter(p=>p.id!==myId).every(p=>p.hand.every(tile=>tile==='?')));
   assert(!Object.hasOwn(game,'offers'));
   now=game.presentation.until+100;
   const roomNow=await call(path,null,host.token);
   const player=roomNow.data.game.actor,acting=player===myId?host:player===guest.myId?guest:null;
   if(acting){
    const own=await call(path,null,acting.token);
    const hand=own.data.game.players.find(p=>p.id===player).hand;
    const suit=hand.find(tile=>hand.filter(x=>x[0]===tile[0]).length>=3)[0];
    const exchange=await call(path+'/action',{version:own.data.version,action:{type:'exchange',tiles:hand.filter(tile=>tile[0]===suit).slice(0,3)}},acting.token);
    assert.equal(exchange.status,200,JSON.stringify(exchange.data));
    const spectator=await call(path,null,acting===host?guest.token:host.token);
    assert.deepEqual(spectator.data.game.presentation.action.tiles,['?','?','?']);
    assert(spectator.data.game.presentation.before.players.find(p=>p.id===player).hand.every(tile=>tile==='?'));
   }
  }
 }
});
