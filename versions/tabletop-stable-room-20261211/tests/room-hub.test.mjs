import test from'node:test';import assert from'node:assert/strict';import{mkdtemp,rm}from'node:fs/promises';import{tmpdir}from'node:os';import{join}from'node:path';import{randomUUID,createHash}from'node:crypto';import{createRoomHub}from'../server/room-hub.mjs';import{switchOptions}from'../public/room-hub-catalog.mjs';
const mutex=()=>{const m=new Map();return async(k,fn)=>{const p=m.get(k)??Promise.resolve();let done;const next=new Promise(r=>done=r);m.set(k,next);await p;try{return await fn();}finally{done();if(m.get(k)===next)m.delete(k);}};};
test('switch availability counts all real identities and removes only excess bots',()=>{const seats=[1,2,3].map(n=>({id:String(n),tokenHash:'a',ai:false})).concat([{id:'4',ai:true},{id:'5',ai:true}]);const options=switchOptions(seats);assert.equal(options.find(g=>g.id==='splendor').removedBots,1);assert.equal(options.find(g=>g.id==='splendor').disabled,false);assert.equal(switchOptions([...seats,...[6,7].map(id=>({id:String(id),tokenHash:'b'}))]).find(g=>g.id==='splendor').disabled,true);assert.equal(options.find(g=>g.id==='avalon').removedBots,2);});
test('numeric reservations are persistent, collision checked, and shared across games',async()=>{const dir=await mkdtemp(join(tmpdir(),'hub-unit-')),rooms=new Map(),store={read:async c=>rooms.get(c)};for(let i=0;i<3;i++)rooms.set('ABCDEF0'+i,{code:'ABCDEF0'+i,seats:[],kind:i?'power-grid':undefined});const opts={stores:{regular:store,social:{read:async()=>null},richman:{read:async()=>null}},locked:mutex(),choose:()=>0};try{let hub=await createRoomHub(dir,opts);const a=await hub.resolve('ABCDEF00'),b=await hub.resolve('ABCDEF01');assert.match(a.number,/^\d{6}$/);assert.notEqual(a.number,b.number);hub=await createRoomHub(dir,opts);assert.equal((await hub.resolve('ABCDEF00')).number,a.number);assert.equal((await hub.resolve(a.number)).code,'ABCDEF00');assert.notEqual((await hub.resolve('ABCDEF02')).number,b.number);}finally{await rm(dir,{recursive:true,force:true});}});
test('malformed or closed room numbers never resolve',async()=>{const dir=await mkdtemp(join(tmpdir(),'hub-unit-')),store={read:async()=>null};try{const hub=await createRoomHub(dir,{stores:{regular:store,social:store,richman:store},locked:mutex()});for(const code of['../x','12345','1234567890','', 'ABCDEF00'])await assert.rejects(()=>hub.resolve(code));}finally{await rm(dir,{recursive:true,force:true});}});

test('进行中的多人房从最后一人离线起保留十分钟，恢复后重新计时',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'hub-presence-')),code='ABCDE001';
 const tokens=['a'.repeat(48),'b'.repeat(48)];
 const room={code,version:1,game:{phase:'playing'},seats:tokens.map((token,i)=>({id:'p'+i,tokenHash:createHash('sha256').update(token).digest('hex')}))};
 room.seats.push({id:'bot',ai:true});
 const rooms=new Map([[code,room]]);
 const regular={
  async read(id){return structuredClone(rooms.get(id));},
  async save(next,version){if(rooms.get(next.code)?.version!==version)return false;rooms.set(next.code,structuredClone(next));return true;},
  async remove(id,version){if(rooms.get(id)?.version!==version)return false;return rooms.delete(id);},
 };
 const other={read:async()=>null};
 let now=0;
 const hub=await createRoomHub(dir,{stores:{regular,social:other,richman:other},locked:mutex(),lifetime:{now:()=>now}});
 const visit=i=>hub.handle(new Request('http://local/api/rooms/'+code,{headers:{Authorization:'Bearer '+tokens[i]}}),async()=>Response.json({code,myId:'p'+i,seats:[]}));
 try{
  const first=await (await visit(0)).json(),number=first.roomHub.number;
  now=60000;
  assert.equal((await visit(1)).status,200);
  now=90001;
  assert.equal((await hub.resolve(number)).code,code);
  now=659999;
  assert.equal((await hub.resolve(number)).code,code);
  assert.equal((await visit(0)).status,200);
  now=1274998;
  assert.equal((await hub.resolve(number)).code,code);
  now=1274999;
  await assert.rejects(()=>hub.resolve(number),{status:404});
  assert(!rooms.has(code));
  await assert.rejects(()=>hub.resolve(code),{status:404});
 }finally{await hub.close();await rm(dir,{recursive:true,force:true});}
});

test('同一套离场规则适用于主动退出、关闭页面和掉线',async()=>{
 const {roomPresence}=await import('../server/room-lifetime.mjs');
 let now=0;
 const presence=roomPresence({now:()=>now});
 const solo={number:'133456',temporary:true},group={number:'233456',temporary:true};
 const a={tokenHash:'a'},b={tokenHash:'b'},bot={ai:true};
 presence.touch(solo.number,a,'old');
 presence.touch(solo.number,a,'current');
 assert(!presence.disconnect(solo.number,a,'old'));
 assert(presence.disconnect(solo.number,a,'current'));
 now=1499;
 assert(!presence.expired(solo,{seats:[a,bot],game:{phase:'playing'}}));
 now=1500;
 assert(presence.expired(solo,{seats:[a,bot],game:{phase:'playing'}}));
 presence.touch(group.number,a);
 presence.touch(group.number,b);
 presence.departed(group.number,b);
 const players=[a,{...b,away:true},bot];
 now=16499;
 assert(!presence.expired(group,{seats:players,game:{phase:'finished'}}));
 now=16500;
 assert(presence.expired(group,{seats:players,game:{phase:'finished'}}));
 const lobby={number:'333456',temporary:true};
 presence.touch(lobby.number,a);
 presence.departed(lobby.number,a);
 assert(presence.expired(lobby,{seats:[{...a,away:true},bot]}));
});

test('清理过期语音房时使用版本校验的关闭操作',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'hub-social-expiry-')),code='SOABCDE1',token='c'.repeat(64);
 let room={code,kind:'avalon',version:1,seats:[{id:'p0',tokenHash:createHash('sha256').update(token).digest('hex')}]};
 let now=0;
 const other={read:async()=>null};
 const social={
  read:async id=>id===code?structuredClone(room):null,
  async save(next,expected){
   assert.equal(expected,room.version);
   room=structuredClone(next);
   return true;
  },
 };
 const hub=await createRoomHub(dir,{stores:{regular:other,social,richman:other},locked:mutex(),lifetime:{now:()=>now}});
 try{
  const request=new Request('http://local/api/social/'+code,{headers:{Authorization:'Bearer '+token}});
  const {roomHub}=await (await hub.handle(request,async()=>Response.json({code,myId:'p0',seats:[]}))).json();
  now=90000;
  await assert.rejects(()=>hub.resolve(roomHub.number),{status:404});
  assert.equal(room.closed,true);
  assert.equal(room.version,2);
  await assert.rejects(()=>hub.resolve(code),{status:404});
 }finally{await hub.close();await rm(dir,{recursive:true,force:true});}
});
