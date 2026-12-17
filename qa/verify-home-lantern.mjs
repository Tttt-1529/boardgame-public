import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';

const [port='3080',dir]=process.argv.slice(2);
assert(/^\d{4,5}$/.test(port)&&dir,'用法：node qa/verify-home-lantern.mjs 3080 <全新 QA 构建目录>');
const host='http://127.0.0.1:'+port, api='/api/lantern-relay/rooms';
const {choices}=await import(pathToFileURL(join(resolve(dir),'web/lantern-relay/engine.mjs')));
const names=['灯信协议同长名前缀'.padEnd(22,'灯')+'甲','灯信协议同长名前缀'.padEnd(22,'灯')+'乙'];
function call(path,{body,...headers}={}){
 return fetch(host+path,{headers:{...(body?{'Content-Type':'application/json'}:{}),...headers},
 ...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(18000),redirect:'manual'});
}
async function json(path,req,status=200){
 const res=await call(path,req);
 assert.equal(res.status,status,path+' returned '+res.status);
 return res.json();
}
async function login(name){
 const response=await call('/api/player/login',{body:{name}});assert(response.ok);
 return {cookie:response.headers.get('set-cookie').split(';')[0],...(await response.json())};
}
const first=await login(names[0]),second=await login(names[1]);
const a=await json(api,{cookie:first.cookie,body:{name:'ignored'}},201),code=a.code,number=a.roomHub.number;
const b=await json(api+'/'+code+'/join',{cookie:second.cookie,body:{name:'ignored'}});
assert.deepEqual(b.players.map(x=>x.name),names);
assert(Number(number)>=100000&&String(number).length<=9);
assert.equal(a.roomHub.path,'/lantern-relay?room='+code);
assert.deepEqual(await json('/api/room-hub/resolve?code='+number),a.roomHub);
const sockets=[first,second].map((x,i)=>({cookie:x.cookie,authorization:'Bearer '+[a.token,b.token][i]}));
const room=api+'/'+code;
const act=(side,verb,view,extras={},status=200)=>json(room+'/'+verb,{...sockets[side],body:{rev:view.rev,match:view.match,...extras}},status);
const read=side=>json(room,sockets[side]);
await json(room,{},401);
await act(1,'ready',b,{ready:true});
let g=await act(0,'start',await read(0));
let hints=0;
for(let n=0;n<95&&g.game.phase!=='finished';n++){
 const i=g.game.active, v=await read(i), options=choices(v.game,i);
 assert.equal(Object.hasOwn(v.game,'deck'),false);
 assert(v.game.hands[i].every(x=>!('s' in x)&&!('n' in x)));
 assert(v.game.hands[1-i].every(x=>Number.isInteger(x.s)&&Number.isInteger(x.n)));
 const action=n===0?options.find(x=>x.kind==='hint')??options[0]:options.find(x=>x.kind==='signal')??options[0];
 assert(action);if(action.kind==='hint')hints++;
 g=await act(i,'act',v,{action});
}
assert.equal(g.game.phase,'finished');
assert(hints>0);
const start=g;
await act(0,'again',start,{ready:true});
await act(0,'again',await read(0),{ready:false});
await act(0,'again',start,{ready:true},409);
assert.equal((await read(0)).players[0].again,false);
const before=await read(1);
const responses=await Promise.all([act(0,'again',before,{ready:true}),act(1,'again',before,{ready:true})]);
assert.equal((await read(1)).match,2);
assert.equal(responses.some(x=>x.game.first===1&&x.match===2),true);
const relogin=await login(names[0]);
const saved=relogin.seats.find(item=>item.number===number);
assert(saved&&saved.seatName===names[0]&&saved.path===a.roomHub.path&&saved.token===a.token);
assert.equal((await json(room,{cookie:relogin.cookie,authorization:'Bearer '+saved.token})).seat,0);
console.log(JSON.stringify({title:'灯信归港',v79Port:Number(port),hostLength:names[0].length,guestLength:names[1].length,numericResolver:true,privateCards:true,firstHint:true,finishedTurn:start.game.turn,finish:start.game.finish,staleConfirmationStayedCancelled:true,sameVersionRestartBoth:true,originalAccountSeat:true}));
