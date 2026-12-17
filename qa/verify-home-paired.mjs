import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

const [port='3080',mode='both']=process.argv.slice(2);
assert(/^\d{4,5}$/.test(port)&&['loom','kite','both'].includes(mode),'请使用只含合成数据的独立环回候选');
const base='http://127.0.0.1:'+port;
const runSpecs=[
 ...mode!=='kite'?[['loomshift-weavers','loom.svg']]:[],
 ...mode!=='loom'?[['kitecrest-banners','sky.svg']]:[],
];
const names=['同一个前缀的长昵称'.padEnd(23,'文')+'甲','同一个前缀的长昵称'.padEnd(23,'文')+'乙'];
function call(path,{body,...headers}={}){
 return fetch(base+path,{headers:{...(body?{'Content-Type':'application/json'}:{}),...headers},
 ...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000),redirect:'manual'});
}
async function read(path,props,status=200){
 const res=await call(path,props);
 assert.equal(res.status,status,path+' returned '+res.status);
 return res.json();
}
async function joinAccount(name){
 const res=await call('/api/player/login',{body:{name}});
 assert(res.ok);
 return {cookie:res.headers.get('set-cookie').split(';')[0],...(await res.json())};
}
let players=await Promise.all(names.map(joinAccount));
const nums=new Set(), old=[];
for(const [id,api] of [['splendor','/api/table-rooms/splendor'],['mistbanks','/api/mistbanks/rooms'],['lantern-relay','/api/lantern-relay/rooms']]){
 const v=await read(api,{cookie:players[0].cookie,body:{name:names[0],requestId:randomUUID()}},201);
 const {number,code}=v.roomHub;nums.add(number);
 const alias=await read('/api/room-hub/resolve?code='+number);
 assert.equal(alias.game,id);assert.equal(alias.code,code);old.push([id,number,code]);
}
const summary=[];
for(const [id,asset] of runSpecs){
 const {pilot:actionOf}=await import('../addons/'+id+'/tests/pilot.mjs');
 const endpoint='/api/'+id+'/rooms';
 await read(endpoint,{body:{}},401);
 assert.equal((await call('/'+id+'?room=ABCDEF')).status,303);
 const a=await read(endpoint,{cookie:players[0].cookie,body:{name:'ignored'}},201);
 const {number,code,path}=a.roomHub;assert(!nums.has(number));nums.add(number);
 assert.equal(path,'/'+id+'?room='+code);
 const get=await read('/api/room-hub/resolve?code='+number);
 assert.deepEqual(get,a.roomHub);
 for(const f of [path,'/'+id+'/cover.svg','/'+id+'/'+asset,'/'+id+'/engine.mjs','/'+id+'/app.mjs']){
  const response=await call(f,{cookie:players[0].cookie});assert(response.ok,f);
  if(f===path)assert((await response.text()).includes('data-home-addon="'+id+'"'));
 }
 const centre=endpoint+'/'+code;
 const b=await read(centre+'/join',{cookie:players[1].cookie,body:{name:'ignored'}});
 assert.deepEqual(b.players.map(x=>x.name),names);assert.equal(b.seat,1);
 const tok=[a.token,b.token],headers=i=>({cookie:players[i].cookie,authorization:'Bearer '+tok[i]});
 await read(centre,{cookie:players[1].cookie,authorization:'Bearer '+tok[0]},403);
 const view=i=>read(centre,headers(i));
 const doAct=(i,verb,v,d={},status=200)=>read(centre+'/'+verb,{...headers(i),body:{rev:v.rev,match:v.match,...d}},status);
 let v=await doAct(0,'start',await doAct(1,'ready',b,{ready:true}));
 const types={};
 for(let n=0;n<160&&v.game.phase==='playing';n++){
  const i=v.game.active, own=await view(i), peer=await view(1-i);
  assert.equal(own.rev,peer.rev);assert.equal(own.seat,i);
  if(id==='kitecrest-banners')for(const [seat,snapshot] of [[i,own],[1-i,peer]]){
   assert(Array.isArray(snapshot.game.players[seat].hand)&&!Object.hasOwn(snapshot.game.players[1-seat],'hand'));
   assert(!Object.hasOwn(snapshot.game,'deck')&&Number.isInteger(snapshot.game.deckCount));
  }
  const action=actionOf(own.game);
  assert(action);v=await doAct(i,'act',own,{action});
  types[action.kind]=(types[action.kind]??0)+1;
 }
 assert.equal(v.game.phase,'finished');
 const result=v.game.finish??v.game.result;
 assert.deepEqual((await view(1)).game.finish??(await view(1)).game.result,result);
 await doAct(0,'again',v,{ready:true});
 await doAct(0,'again',await view(0),{ready:false});
 await doAct(0,'again',v,{ready:true},409);
 assert.equal((await view(0)).players[0].again,false);
 const same=await view(0);
 await Promise.all([0,1].map(i=>doAct(i,'again',same,{ready:true})));
 assert.equal((await view(0)).match,2);
 players=await Promise.all(names.map(joinAccount));
 for(let i=0;i<2;i++){
  const seat=players[i].seats.find(s=>s.number===number);
  assert(seat&&seat.path===path&&seat.token===tok[i]);
  assert.equal((await view(i)).seat,i);
 }
 for(const [game,number,code] of old){const oldRoom=await read('/api/room-hub/resolve?code='+number);assert.equal(oldRoom.game,game);assert.equal(oldRoom.code,code);}
 summary.push({id,types,result,validatedOriginalAccount:true,hiddenCardsChecked:id==='kitecrest-banners',parallelRematch:true,staleConfirmationRejected:true});
}
console.log(JSON.stringify({mode,distinctStandardNumbers:nums.size,oldRoomsStillResolve:old.length,...{summary}},null,2));
