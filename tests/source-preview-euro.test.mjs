import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {euroActor,euroOptions,euroScore,GUILD_SPOTS,euroBotAction} from '../engine/euro/game.mjs';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('shared native builder keeps the two game types isolated while each room follows its own whole season',async()=>{
 const {server,url}=await startSourcePreview({port:0,euroFrontendDir:'/tmp/preview-euro-no-bundle-required-for-rule-test'});
 try{
  const seen=[];
  for(const [slug,title,kind] of [['guild-workshop','工坊行会','guild'],['valley-rail','山谷铁道','rail']]){
   const page=await fetch(url+'/'+slug);
   assert.equal(page.status,200);assert.match(await page.text(),new RegExp('<title>'+title));
   async function call(path,token,body){
    const response=await fetch(url+'/api/'+slug+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
    const result=await response.json();assert(response.ok,response.status+': '+result.error);return result;
   }
   const host=await call('',null,{name:'松木社'}),path='/'+host.code;
   const invite=await fetch(url+'/?room='+host.roomHub.number,{redirect:'manual'});
   assert.equal(invite.headers.get('location'),'/'+slug+'?room='+host.code);
   seen.push(host.roomHub.number);
   const guest=await call(path+'/join',null,{name:'雪岭公司'});
   const ready=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
   const start=await call(path+'/start',host.token,{version:ready.version});
   let g=start.game;
   const seats=[host,guest];
   assert.equal(g.kind,kind);
   assert.equal(g.players.length,2);
   async function act(id){
    const current=seats.find(p=>p.myId===euroActor(g));
    assert(current);
    const before=await call(path,current.token);
    assert(euroOptions(before.game,current.myId).some(x=>x.id===id),id+' is legal on the claimed active seat');
    g=(await call(path+'/action',current.token,{version:before.version,action:{id}})).game;
   }
   if(kind==='guild'){
    const first=euroActor(g),second=g.players.find(p=>p.id!==first).id;
    await act('contract-0');assert.deepEqual(g.market,[1,2,3]);assert.equal(g.occupied.contract,1);
    for(const id of ['build-wood','gather-ore','mint','gather-cloth','rest'])await act(id);
    assert.deepEqual(g.occupied,{});
    assert.equal(g.players.find(p=>p.id===second).goods.wood,1);
    assert.equal(g.players.find(p=>p.id===first).vp,4);
    for(let i=0;i<GUILD_SPOTS.find(s=>s.key==='gather-wood').limit;i++)await act('gather-wood');
    assert(!euroOptions(g,euroActor(g)).some(a=>a.id==='gather-wood'));
    assert(euroOptions(g,euroActor(g)).some(a=>a.id==='gather-cloth'));
   }else{
    const first=euroActor(g),second=g.players.find(p=>p.id!==first).id;
    for(const id of ['build-AB','build-DE','deliver-B','deliver-E'])await act(id);
    assert.deepEqual(g.links,{AB:first,DE:second});
    assert.equal(g.round,2);
    assert(g.players.every(p=>p.vp===5&&p.goods.cargo===0));
    assert(!euroOptions(g,euroActor(g)).some(a=>a.id==='build-AB'||a.id==='build-DE'));
   }
   for(let i=0;i<48&&g.phase==='playing';i++)await act(euroBotAction(g,euroActor(g)).id);
   assert.equal(g.round,8);assert.equal(g.phase,'finished');
   assert.deepEqual(g.ranking,euroScore(g));
   const settled=await call(path,guest.token);
   const replayReady=await call(path+'/ready',guest.token,{version:settled.version,ready:true});
   const rematch=await call(path+'/rematch',host.token,{version:replayReady.version});
   assert.equal(rematch.code,host.code);
   assert.equal(rematch.game.kind,kind);
   assert.equal(rematch.game.round,1);
   assert(rematch.game.players.every(p=>p.vp===0));
  }
  assert.notEqual(seen[0],seen[1]);
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
