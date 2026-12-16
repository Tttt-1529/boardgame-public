import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createPlayerAccounts} from '../server/player-account.mjs';
import {installPlayer,legacySeats} from '../public/player-session.mjs';

const token='a'.repeat(64);
const backendSeat={number:'123456',game:'exploding-kittens',code:'EK123456',path:'/exploding-kittens?room=EK123456',seatName:'Tttt',phase:'playing'};
const identify=url=>url.pathname.startsWith('/api/test')?{game:'exploding-kittens',code:'EK123456',op:url.pathname.endsWith('/action')?'action':null}:null;
function locks(){
 const pending=new Map();
 return function locked(key,job){
  const completed=(pending.get(key)??Promise.resolve()).catch(()=>{}).then(job);
  pending.set(key,completed);
  return completed.finally(()=>{if(pending.get(key)===completed)pending.delete(key);});
 };
}
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),'board-player-test-'));
 let clock=1000,calls=0;
 const accounts=createPlayerAccounts(dir,{locked:locks(),now:()=>clock});
 t.after(()=>accounts.close());
 const hub={
  async accountSeat(code,credential){
   return [backendSeat.number,backendSeat.code].includes(code)&&credential===token?backendSeat:null;
  },
  async handle(){calls++;return Response.json({ok:true});},
 };
 async function request(path,{body,cookie,bearer}={}){
  const url=new URL(path,'https://board.example'),headers=new Headers();
  if(body)headers.set('content-type','application/json');
  if(cookie)headers.set('cookie',cookie);
  if(bearer)headers.set('authorization','Bearer '+bearer);
  return accounts.handle(new Request(url,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),hub,null,identify(url));
 }
 async function login(name,legacySeats){
  const res=await request('/api/player/login',{body:{name,legacySeats}});
  assert.equal(res.status,200);
  return {cookie:res.headers.get('set-cookie').split(';')[0],data:await res.json()};
 }
 return {accounts,hub,request,login,calls:()=>calls,setClock:value=>{clock=value;}};
}

test('Legacy seats require matching names and original credentials; second device inherits the same room',async t=>{
 const {request,login,calls}=await fixture(t);
 const wrong=await login('另一个玩家',[{code:backendSeat.code,token}]);
 assert.deepEqual(wrong.data.seats,[]);
 assert.equal((await request('/api/test/action',{cookie:wrong.cookie,bearer:token,body:{}})).status,403);
 const desktop=await login('Tttt',[{code:backendSeat.code,token}]);
 assert.equal(desktop.data.seats[0].token,token);
 assert.equal(calls(),0);
 const phone=await login('ｔｔｔｔ');
 assert.equal(phone.data.name,'Tttt');
 assert.equal(phone.data.seats[0].path,backendSeat.path);
 assert.notEqual(phone.cookie,desktop.cookie);
 const old=await request('/api/test/action',{cookie:desktop.cookie,bearer:token,body:{}});
 assert.equal(old.status,401);assert.equal((await old.json()).code,'PLAYER_REPLACED');
 assert.equal(calls(),0);
 assert.equal((await request('/api/test/action',{cookie:phone.cookie,bearer:token,body:{}})).status,200);
 assert.equal(calls(),1);
});

test('Logging back in cannot revive a dissolved room',async t=>{
 const {hub,login}=await fixture(t);
 const first=await login('Tttt',[{code:backendSeat.code,token}]);
 assert.equal(first.data.seats.length,1);
 hub.accountSeat=async()=>null;
 assert.deepEqual((await login('Tttt')).data.seats,[]);
});

test('One unavailable old room does not block sign-in or discard the browser credential',async t=>{
 const {login,hub}=await fixture(t);
 const oldSeat={code:'OLD12345',token:'b'.repeat(64)};
 const realSeat={code:backendSeat.code,token};
 const seatAt=hub.accountSeat.bind(hub);
 let unavailable=true;
 hub.accountSeat=async (code,credential)=>{
  if(code===oldSeat.code&&credential===oldSeat.token){
   if(unavailable)throw Object.assign(Error('room lookup failed'),{code:'EIO'});
   return null;
  }
  return seatAt(code,credential);
 };
 const {data}=await login('Tttt',[realSeat,oldSeat]);
 assert.equal(data.seats[0].token,token);
 assert.deepEqual(data.pendingLegacy,[oldSeat]);
 const keys=new Map();
 const storage={getItem:key=>keys.get(key),setItem:(key,value)=>keys.set(key,value),removeItem:key=>keys.delete(key)};
 installPlayer(data,storage);
 installPlayer({name:data.name,seats:data.seats},storage);
 assert.deepEqual(legacySeats(storage).map(x=>x.token),[oldSeat.token,token]);
 unavailable=false;
 const retried=await login('Tttt',legacySeats(storage));
 assert.deepEqual(retried.data.pendingLegacy,[]);
 installPlayer(retried.data,storage);
 assert.deepEqual(legacySeats(storage).map(x=>x.token),[token]);
});

test('A bound room with a temporary read error remains recoverable; another room stays available',async t=>{
 const {login,request,hub}=await fixture(t);
 const anotherToken='b'.repeat(64),other={...backendSeat,number:'654321',game:'splendor',code:'SP654321',path:'/splendor?room=SP654321'};
 const old=hub.accountSeat.bind(hub);
 let fault=false;
 hub.accountSeat=async(code,credential)=>{
  if([other.code,other.number].includes(code)&&credential===anotherToken){
   if(fault)throw Object.assign(Error('test storage unavailable'),{code:'EIO'});
   return other;
  }
  return old(code,credential);
 };
 const first=await login('Tttt',[{code:backendSeat.code,token},{code:other.code,token:anotherToken}]);
 const records=new Map(),storage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
 installPlayer(first.data,storage);
 fault=true;
 const {refreshPlayerSeats,unreadPlayerRooms,playerDestination}=await import('../public/player-session.mjs');
 const refresh=()=>refreshPlayerSeats(path=>request(path,{cookie:first.cookie}),storage);
 const partial=await refresh();
 assert.equal(partial.state,'partial');
 assert.deepEqual(partial.data.seats.map(x=>x.code),[backendSeat.code]);
 assert.deepEqual(partial.data.unavailableRooms,[{game:other.game,code:other.code,number:other.number}]);
 assert.deepEqual(unreadPlayerRooms(storage),partial.data.unavailableRooms);
 assert.equal(playerDestination('/',partial.data.seats,partial.data.unavailableRooms),'/');
 assert.equal(playerDestination('/?room=654321',partial.data.seats,partial.data.unavailableRooms),'/?room=654321');
 assert.equal(legacySeats(storage).filter(x=>x.token===anotherToken).length,1);
 const failedPoll=await refreshPlayerSeats(()=>Response.json({error:'暂时不可用'},{status:503}),storage);
 assert.equal(failedPoll.state,'unavailable');
 assert.deepEqual(unreadPlayerRooms(storage),partial.data.unavailableRooms);
 fault=false;
 const ready=await refresh();
 assert.equal(ready.state,'ready');
 assert.deepEqual(ready.data.seats.map(x=>x.code).sort(),[backendSeat.code,other.code].sort());
 assert.deepEqual(unreadPlayerRooms(storage),[]);
 assert.equal(legacySeats(storage).filter(x=>x.token===anotherToken).length,1);
});

test('A successful switch to another local test profile clears the previous profile’s pending cache',async t=>{
 const {accounts}=await fixture(t);
 assert(accounts);
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 installPlayer({name:'本机甲',seats:[],pendingLegacy:[{code:backendSeat.code,token}]},storage);
 assert.equal(legacySeats(storage).length,1);
 installPlayer({name:'本机乙',seats:[]},storage);
 assert.deepEqual(legacySeats(storage),[]);
});
