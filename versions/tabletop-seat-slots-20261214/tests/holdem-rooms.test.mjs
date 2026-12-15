import test from 'node:test';
import assert from 'node:assert/strict';
import {MemoryRoomStore} from '../server/storage.mjs';
import {handleHoldemRequest} from '../server/holdem-rooms.mjs';
const req=(path,body,token)=>new Request('http://localhost/api/holdem'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(path===''?{...body,settings:{cinematic:false,...body.settings}}:body)}:{})});
test('holdem rooms isolate private cards and enforce creator and turn permissions',async()=>{
 const store=new MemoryRoomStore(),a=await (await handleHoldemRequest(req('',{name:'甲'}),store)).json(),b=await (await handleHoldemRequest(req('/'+a.code+'/join',{name:'乙'}),store)).json();
 assert.match(a.code,/^TH[A-F0-9]{6}$/);assert.equal((await handleHoldemRequest(req('/'+a.code),store)).status,401);
 assert.equal((await handleHoldemRequest(req('/'+a.code+'/start',{version:b.version,requestId:'start-wrong-seat'},b.token),store)).status,403);
 const started=await (await handleHoldemRequest(req('/'+a.code+'/start',{version:b.version,requestId:'start-correct'},a.token),store)).json();
 assert.equal(started.game.players.find(p=>p.id===a.myId).hole.length,2);
 assert.equal(started.game.players.find(p=>p.id===b.myId).hole.length,0);
 assert.equal(started.game.deck,undefined);assert.ok(!JSON.stringify(started).includes('tokenHash'));
 const other=await (await handleHoldemRequest(req('/'+a.code,null,b.token),store)).json();assert.equal(other.game.players.find(p=>p.id===b.myId).hole.length,2);assert.equal(other.game.players.find(p=>p.id===a.myId).hole.length,0);
 assert.equal((await handleHoldemRequest(req('/'+a.code+'/close',{version:started.version,requestId:'close-wrong-seat'},b.token),store)).status,403);
});
