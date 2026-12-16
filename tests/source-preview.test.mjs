import test from 'node:test';
import assert from 'node:assert/strict';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('source preview serves existing card game, scopes unsupported pages and allows HEAD',async()=>{
 const {server,url}=await startSourcePreview({port:0});
 try{
  assert.equal(server.address().address,'127.0.0.1');
  const home=await fetch(url);
  assert.match(await home.text(),/牌局失控/);
  const game=await fetch(url+'/card-chaos/index.html');
  assert.match(await game.text(),/出[招牌]|牌局失控/);
  const js=await fetch(url+'/card-chaos/app.js',{method:'HEAD'});
  assert.match(js.headers.get('content-type'),/javascript/);
  assert.equal(await js.text(),'');
  assert.equal((await fetch(url+'/sports/index.html')).status,200);
  assert.equal((await fetch(url+'/holdem')).status,404);
  assert.equal((await fetch(url+'/api/power-grid')).status,404);
 }finally{await new Promise(ok=>server.close(ok));}
});

test('source preview uses actual quick room membership: three players, ready, start, act, show shared result',async()=>{
 const {server,url}=await startSourcePreview({port:0});
 try{
  const base='/api/card-chaos';
  let id=0;
  async function use(path,body,token,version){
   const method=body?'POST':'GET';
   const headers={...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})};
   const data=body?{...body,...(version===undefined?{}:{version,requestId:'preview-test-'+(++id)})}:undefined;
   const response=await fetch(url+base+path,{method,headers,body:body?JSON.stringify(data):undefined});
   return {status:response.status,json:await response.json()};
  }
  const h=await use('',{name:'海盐'});
  assert.equal(h.status,201);
  const code='/'+h.json.code;
  const g=await use(code+'/join',{name:'早茶'});
  assert.equal(g.status,200);
  assert.equal(g.json.membership.canStart,false);
  const third=await use(code+'/join',{name:'松鼠'});
  assert.equal(third.status,200);
  const firstReady=await use(code+'/ready',{ready:true},g.json.token,third.json.version);
  assert.equal(firstReady.status,200);
  assert.equal(firstReady.json.membership.canStart,false);
  const ready=await use(code+'/ready',{ready:true},third.json.token,firstReady.json.version);
  assert.equal(ready.status,200);
  assert.equal(ready.json.membership.canStart,true);
  const start=await use(code+'/start',{},h.json.token,ready.json.version);
  assert.equal(start.status,200);assert.equal(start.json.game.players.length,3);
  const session=[h.json,g.json,third.json], state=start.json;
  const actor=session.find(x=>x.myId===state.game.active);
  assert(actor,'one of the three real seats should act');
  const before=state.game.deckCount;
  const draw=await use(code+'/action',{action:{type:'draw'}},actor.token,state.version);
  assert.equal(draw.status,200);
  assert.notEqual(draw.json.game.deckCount,before);
  const other=session.find(x=>x!==actor);
  const check=await use(code,null,other.token);
  assert.equal(check.status,200);
  assert.equal(check.json.game.deckCount,draw.json.game.deckCount);
 }finally{await new Promise(ok=>server.close(ok));}
});
