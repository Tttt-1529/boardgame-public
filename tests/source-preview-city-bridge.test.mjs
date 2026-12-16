import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {startSourcePreview} from '../scripts/preview-source.mjs';

const galleries = ['asset-preview', 'fx-preview', 'arcade-preview', 'spirit-stage'];
const galleryBase = '/richman/next/';
const staleHint = /返回游戏使用\s*2D|仍可使用原角色|游戏中用轻量模式/i;

test('3D galleries load their page, module and styles without reopening the legacy board', async t => {
 const {server,url} = await startSourcePreview({port:0,richman3d:true});
 t.after(()=>server.close());
 const request = async (route, mime) => {
  const response = await fetch(url + route);
  assert.equal(response.status, 200, route);
  assert.match(response.headers.get('content-type') ?? '', mime, route);
  const text = await response.text();
  assert.ok(text.trim(), route);
  assert.doesNotMatch(text, staleHint, route);
  return text;
 };
 const landing = await request('/richman/index.html', /^text\/html/);
 assert.ok(landing.includes('./next/asset-preview.html'));
 for (const name of galleries) {
  const page = await request(galleryBase + name + '.html', /^text\/html/);
  assert.ok(page.includes('src="./' + name + '.mjs"'), name);
  await request(galleryBase + name + '.mjs', /^text\/javascript/);
  for (const [,style] of page.matchAll(/href="\.\/([a-z-]+\.css)"/g)) {
   await request(galleryBase + style, /^text\/css/);
  }
 }
 await request(galleryBase + 'asset-preview.html?pack=angel', /^text\/html/);
 for (const route of ['/richman/legacy.html', galleryBase+'unlisted.html']) {
  assert.equal((await fetch(url+route)).status, 404, route);
 }
});

test('15-game host stays opt-in; no 3D routes or local companion unless requested',async t=>{
 const {server,url}=await startSourcePreview({port:0});
 t.after(()=>server.close());
 assert.doesNotMatch(await (await fetch(url)).text(),/4250|richman/);
 assert.equal((await fetch(url+'/richman/index.html')).status,404);
 for(const name of galleries)assert.equal((await fetch(url+galleryBase+name+'.html')).status,404,name);
 assert.equal((await fetch(url+'/api/richman',{method:'POST',body:'{}'})).status,404);
});
test('integrated numeric invitations reach original 3D room; identities and repeat actions remain scoped',async t=>{
 const {server,url}=await startSourcePreview({port:0,richman3d:true,localCompanion:true});
 t.after(()=>server.close());
 const html=await (await fetch(url)).text();
 assert.match(html,/href="\/richman\/index.html"/);
 assert.match(html,/rel="noopener noreferrer" target="_blank" href="http:\/\/127\.0\.0\.1:4250\/"/);
 for(const route of ['/richman/index.html','/richman/next/loader.mjs','/sports/vendor/three.module.min.js','/magical-athlete/presentation-v49/GLTFLoader.js'])assert.equal((await fetch(url+route)).status,200,route);
 assert.equal((await fetch(url+'/richman/legacy.html')).status,404);
 async function call(suffix,body,token,status=200){
  const response=await fetch(url+'/api/richman'+suffix,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
  const result=await response.json();
  assert.equal(response.status,status,suffix+': '+result.error);
  assert(!JSON.stringify(result).includes('tokenHash'));
  return result;
 }
 await call('',{name:'旧版入口'},null,400);
 const a=await call('',{name:'房主',engine:'city-2',mapId:'angel',mode:'free',avatar:0},null,201);
 const route='/'+a.code, number=a.roomHub.number;
 assert.match(number,/^\d{6,9}$/);assert.equal(a.engine,'city-2');
 for(const n of [number,a.code]){
  const invite=await fetch(url+'/?room='+n,{redirect:'manual'});
  assert.equal(invite.status,302);assert.equal(invite.headers.get('location'),'/richman/index.html?room='+a.code);
 }
 await call(route,null,null,403);
 const b=await call(route+'/join',{name:'客人',avatar:1});
 const op=(name,token,version,body={})=>call(route+'/'+name,{version,requestId:randomUUID(),...body},token);
 const ready=await op('ready',b.token,b.version,{ready:true});
 const started=await op('start',a.token,ready.version);
 assert.equal(started.game.players.length,2);
 const asGuest=await call(route,null,b.token);
 assert.equal(asGuest.roomHub.number,number);assert.equal(asGuest.myId,b.myId);
 assert(!asGuest.game.players.find(p=>p.id===a.myId).hand);
 assert(!started.game.players.find(p=>p.id===b.myId).hand);
 const token=started.game.actor===a.myId?a.token:b.token;
 const roll={version:started.version,requestId:randomUUID(),action:{type:'roll'}};
 const v=await call(route+'/action',roll,token),v2=await call(route+'/action',roll,token);
 assert.equal(v2.version,v.version);assert(v.game.motion);
});
