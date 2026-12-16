import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('source preview opens the original cat table, uses numeric invites and native ready/deal/privacy',async()=>{
 const {server,url}=await startSourcePreview({port:0});
 try{
  const root=await fetch(url);
  assert.match(await root.text(),/进入拆弹猫/);
  const p=await fetch(url+'/exploding-kittens');
  assert.equal(new URL(p.url).pathname,'/exploding-kittens/table.html');
  assert.match(await p.text(),/拆弹猫 · 围坐一桌/);
  for(const part of ['app.mjs','transfer-motion.mjs','card-flight.mjs','deck-back.svg','sources.html'])
   assert.equal((await fetch(url+'/exploding-kittens/'+part,{method:'HEAD'})).status,200,part);
  assert.equal((await fetch(url+'/api/table-rooms/unlisted')).status,404);
  const base=url+'/api/table-rooms/exploding-kittens';
  async function call(path,token,body={}){
   const post=body!==null;
   const headers={...(post?{'content-type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})};
   const res=await fetch(base+path,{method:post?'POST':'GET',headers,...(post?{body:JSON.stringify({requestId:randomUUID(),...body})}:{})});
   return [res.status,await res.json()];
  }
  const [created,a]=await call('',null,{name:'海盐'});
  assert.equal(created,201);
  assert.match(a.roomHub.number,/^\d{6}$/);
  assert.equal(a.roomHub.previewOnly,true);
  const room='/'+a.code;
  const invite=await fetch(url+'/?room='+a.roomHub.number,{redirect:'manual'});
  assert.equal(invite.headers.get('location'),'/exploding-kittens/table.html?room='+a.code);
  const [guestStatus,b]=await call(room+'/join',null,{name:'桂花'});
  assert.equal(guestStatus,200);
  assert.equal(b.roomHub.number,a.roomHub.number);
  const [thirdStatus,c]=await call(room+'/join',null,{name:'云栈'});
  assert.equal(thirdStatus,200);
  assert.equal((await call(room+'/start',a.token,{version:c.version}))[0],409);
  const [readyB,ba]=await call(room+'/ready',b.token,{version:c.version,ready:true});
  assert.equal(readyB,200);
  const [readyC,ca]=await call(room+'/ready',c.token,{version:ba.version,ready:true});
  assert.equal(readyC,200);
  assert.equal(ca.membership.canStart,true);
  const [began,started]=await call(room+'/start',a.token,{version:ca.version});
  assert.equal(began,200);
  assert.equal(started.game.tableMotions[0].kind,'deal');
  const reads=await Promise.all([a,b,c].map(s=>call(room,s.token,null)));
  for(const [status,r] of reads){
   assert.equal(status,200);
   assert.equal(r.game.players.find(x=>x.id===r.myId).hand.length,5);
   assert(r.game.players.filter(x=>x.id!==r.myId).every(x=>x.hand===undefined&&x.handCount===5));
  }
  assert.equal((await call(room,null,null))[0],401);
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
