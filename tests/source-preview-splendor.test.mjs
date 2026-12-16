import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';

test('the original Splendor table joins a numbered room, deals a market and resolves a public three-chip move with an animation guard',async()=>{
 const {server,url}=await startSourcePreview({port:0});
 try{
  const page=await fetch(url+'/splendor');
  assert.equal(new URL(page.url).pathname,'/splendor/table.html');
  assert.match(await page.text(),/璀璨宝石 · 桌游大全/);
  for(const asset of ['app.mjs','table.mjs','art.mjs','motion.mjs','styles.css','gem-tray.css','sources.html'])
   assert.equal((await fetch(url+'/splendor/'+asset,{method:'HEAD'})).status,200,asset);
  const base=url+'/api/table-rooms/splendor';
  async function request(path,token,body){
   const headers={...(body?{'content-type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})};
   const out=await fetch(base+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify({requestId:randomUUID(),...body})}:{})});
   return [out.status,await out.json()];
  }
  const [s1,h]=await request('',null,{name:'琥珀'});
  assert.equal(s1,201);
  const path='/'+h.code;
  assert.equal((await fetch(url+'/?room='+h.roomHub.number,{redirect:'manual'})).headers.get('location'),'/splendor/table.html?room='+h.code);
  const [s2,g]=await request(path+'/join',null,{name:'青釉'});
  assert.equal(s2,200);
  const [s3,ready]=await request(path+'/ready',g.token,{ready:true,version:g.version});
  assert.equal(s3,200);
  const [s4,game]=await request(path+'/start',h.token,{version:ready.version});
  assert.equal(s4,200);
  assert.deepEqual(Object.values(game.game.market).map(row=>row.length),[4,4,4]);
  const [gState,guest]=await request(path,g.token);
  assert.equal(gState,200);
  const who=[{data:game,token:h.token},{data:guest,token:g.token}];
  const current=who.find(x=>x.data.game.players[x.data.game.active].id===x.data.myId);
  const other=who.find(x=>x!==current);
  const bank=game.game.bank;
  const [acted,result]=await request(path+'/action',current.token,{version:game.version,action:{type:'take',colors:['white','blue','green']}});
  assert.equal(acted,200);
  assert.equal(result.presentation.kind,'take');
  assert.deepEqual(result.presentation.chips.map(c=>c.color),['white','blue','green']);
  assert.equal(result.game.bank.white,bank.white-1);
  assert.equal(result.game.bank.blue,bank.blue-1);
  assert.equal(result.game.bank.green,bank.green-1);
  const [s5,second]=await request(path,other.token);
  assert.equal(s5,200);
  assert.deepEqual(second.presentation,result.presentation);
  assert.deepEqual(second.game.bank,result.game.bank);
  assert.equal((await request(path+'/action',other.token,{version:result.version,action:{type:'reserveBlind',tier:1}}))[0],409);
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
});
