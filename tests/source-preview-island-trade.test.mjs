import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {islandActor} from '../engine/island/game.mjs';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('original Island Trade keeps seat choices and resumes a shared nautical rule session through the complete season and rematch',async()=>{
 const {server,url}=await startSourcePreview({port:0,islandTradeFrontendDir:'/tmp/qa-island-no-compiled-files'});
 try{
  const entry=await fetch(url+'/island-trade');
  assert.equal(entry.status,200);assert.match(await entry.text(),/<title>群岛商路/);
  async function call(path,token,body){
   const response=await fetch(url+'/api/island-trade'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const result=await response.json();
   assert(response.ok,response.status+': '+result.error);
   return result;
  }
  const host=await call('',null,{name:'霜港商会'}),path='/'+host.code;
  assert.match(host.roomHub.number,/^\d{6}$/);
  const link=await fetch(url+'/?room='+host.roomHub.number,{redirect:'manual'});
  assert.equal(link.headers.get('location'),'/island-trade?room='+host.code);
  const guest=await call(path+'/join',null,{name:'云帆商会'});
  const ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  const initial=await call(path+'/start',host.token,{version:ready.version});
  let g=initial.game;
  assert.equal(g.players.length,2);assert.equal(g.round,1);
  const seats=[host,guest];
  const seat=id=>seats.find(s=>s.myId===id);
  const first=seat(islandActor(g)),second=seats.find(s=>s!==first);
  async function act(action){
   const s=seat(islandActor(g));assert(s,'a real seat is the actor');
   const current=await call(path,s.token);
   assert(current.game.options.some(a=>a.type===action.type&&a.to===action.to&&a.resource===action.resource));
   g=(await call(path+'/action',s.token,{version:current.version,action})).game;
  }
  const firstState=await call(path,first.token),secondState=await call(path,second.token);
  assert(firstState.game.options.some(a=>a.type==='sail'&&a.to==='J'));
  assert.deepEqual(secondState.game.options,[],'non-actor sees current play but not own actions');
  await act({type:'sail',to:'J'});
  await act({type:'gather'});
  assert.equal(g.players.find(p=>p.id===first.myId).goods.timber,4);
  await act({type:'post'});
  await act({type:'sell',resource:'spice'});
  assert.equal(g.round,2);
  assert.equal(g.wind,'ore');
  assert.equal(g.posts.D,second.myId);
  await act({type:'deliver'});
  await act({type:'post'});
  assert.equal(g.posts.J,first.myId);
  assert.equal(g.players.find(p=>p.id===first.myId).renown,4);
  assert.equal(g.players.find(p=>p.id===second.myId).coins,7,'trade and port income both retained');
  for(let i=0;i<24&&g.phase!=='finished';i++)await act({type:'end'});
  assert.equal(g.round,12);assert.equal(g.phase,'finished');
  assert.equal(g.ranking[0].id,first.myId);
  const settled=await call(path,guest.token);
  const againReady=await call(path+'/ready',guest.token,{version:settled.version,ready:true});
  const reopened=await call(path+'/rematch',host.token,{version:againReady.version});
  assert.equal(reopened.code,host.code);
  assert.equal(reopened.game.round,1);
  assert.equal(reopened.game.phase,'playing');
  assert(reopened.game.players.every(p=>p.posts.length===0&&p.renown===0&&p.coins===8));
  assert.equal((await call(path,guest.token)).myId,guest.myId);
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
