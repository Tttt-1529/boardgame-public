import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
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

test('Known account seats retain the room for seven days from last activity',async t=>{
 const {accounts,login,setClock}=await fixture(t);
 await login('Tttt',[{code:backendSeat.code,token}]);
 const seats=[{tokenHash:createHash('sha256').update(token).digest('hex')}];
 assert(accounts.retained(backendSeat.number,seats));
 assert(!accounts.retained('999999',seats));
 assert(!accounts.retained(backendSeat.number,[{...seats[0],away:true}]));
 setClock(1000+7*86400000);
 assert(!accounts.retained(backendSeat.number,seats));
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
