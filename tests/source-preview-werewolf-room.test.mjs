import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('original Werewolf entry handles six real seats, opening privacy and the first native role clock',async()=>{
 const {server,url}=await startSourcePreview({port:0,socialFrontendDir:'/tmp/qa-wolf-no-compiled-files'});
 const before=Date.now,createdAt=before();
 let fake=createdAt;Date.now=()=>fake;
 try{
  const page=await fetch(url+'/werewolf');
  assert.equal(page.status,200);assert.match(await page.text(),/<title>狼人杀/);
  async function call(path,token,body){
   const response=await fetch(url+'/api/social'+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify({...body,requestId:randomUUID()})}:{})});
   const result=await response.json();
   assert(response.ok,response.status+': '+result.error);return result;
  }
  const host=await call('',null,{name:'灯塔',kind:'werewolf'}),path='/'+host.code;
  const invite=await fetch(url+'/?room='+host.roomHub.number,{redirect:'manual'});
  assert.equal(invite.headers.get('location'),'/werewolf?room='+host.code);
  let room=await call(path+'/configure',host.token,{version:host.version,variant:'classic',count:6,sheriff:false});
  const people=[host];
  for(const name of ['松风','贝壳','邮局','水手','晨晖']){
   const guest=await call(path+'/join',null,{name});
   people.push(guest);
   room=await call(path+'/ready',guest.token,{version:guest.version,ready:true});
  }
  const started=await call(path+'/start',host.token,{version:room.version});
  assert.equal(started.game.phase,'deal-roles');
  let observed=await Promise.all(people.map(seat=>call(path,seat.token)));
  assert(observed.every(r=>r.game.myRole===undefined&&r.game.players.every(p=>p.role===undefined)));
  fake=started.game.roleDeal.at+1000+6*1000+400;
  // The rule handles reveal itself; examine only a true authoritative transition.
  for(let t=0;t<20&&observed[0].game.phase==='deal-roles';t++){
   fake+=500;
   observed=await Promise.all(people.map(seat=>call(path,seat.token)));
  }
  assert(observed.every(r=>['night','night-seer'].includes(r.game.phase)));
  assert.deepEqual(observed.map(r=>r.game.myRole).sort(),['seer','villager','villager','witch','wolf','wolf']);
  assert.equal(observed.filter(r=>r.game.phase==='night-seer').length,1);
  assert(observed.every(r=>r.game.players.every(p=>p.role===undefined)));
  assert(observed.some(r=>r.game.nightCue?.step||r.game.phase==='night-seer'));
 }finally{Date.now=before;server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
