import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,join,relative,resolve,sep,isAbsolute} from 'node:path';

const [input,output]=process.argv.slice(2);
assert(input&&output,'Usage: node build-room-seat-refresh.mjs <unchanged v78 build> <isolated overlay>');
const rel=relative(resolve(input),resolve(output));
assert(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep),'The output must be outside the original build');
const root=import.meta.dirname;
const hashes=JSON.parse(await fs.readFile(join(root,'room-seat-refresh-v78-hashes.json'),'utf8'));
const original={};
for(const [file,sha] of Object.entries(hashes)){
 const bytes=await fs.readFile(join(input,file));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,file+' differs from v78');
 original[file]=bytes.toString('utf8').replaceAll('\r\n','\n');
}
const tracked={
 'runtime/room-audience.mjs':'server/room-audience.mjs',
 'web/room-audience-ui.mjs':'public/room-audience-ui.mjs',
 'web/room-audience.css':'public/room-audience.css',
 'web/room-session.mjs':'public/room-session.mjs',
 'web/richman/client.mjs':'public/richman/client.mjs',
 'web/table-room-client.mjs':'public/table-room-client.mjs',
 'web/sports/rally-v33/friend-room.mjs':'public/sports/rally-v33/friend-room.mjs',
};
const result={};
for(const [file,source] of Object.entries(tracked)){
 let body=(await fs.readFile(join(root,source),'utf8')).replaceAll('\r\n','\n');
 if(file.startsWith('runtime/'))body=body.replace("'../social/engine.mjs'","'./social/engine.mjs'");
 result[file]=body;
}
const event=JSON.stringify('board-room-seat-refresh');
function patch(file,edits){
 let body=original[file];assert(body,file);
 for(const [from,to] of edits){
  assert.equal(body.split(from).length,2,file+' '+from);
  body=body.replace(from,()=>to);
 }
 result[file]=body;
}
for(const [id,poll,timer,delay] of [['food-chain','K','ne',2500],['power-grid','ae','oe',2200],
 ['island-trade','R','z',2200],['holdem','_','H',400]]){
 patch('web/platform-v77/'+id+'.js',[[`let ${timer}=setInterval(${poll},${delay});return()=>{`,`let ${timer}=setInterval(${poll},${delay});window.addEventListener(${event},${poll});return()=>{window.removeEventListener(${event},${poll});`]]);
}
for(const id of ['splendor','exploding-kittens']){
 patch('web/platform-v77/'+id+'.js',[
  ['let V=m.current,X=!1,re=setInterval(()=>{let pe=s.current;', 'let V=m.current,X=!1,refreshLobby=()=>{let pe=s.current;'],
  ['},1800);return()=>{X=!0,clearInterval(re)}},[i?.code,I])',`};let re=setInterval(refreshLobby,1800);window.addEventListener(${event},refreshLobby);return()=>{X=!0,window.removeEventListener(${event},refreshLobby),clearInterval(re)}},[i?.code,I])`],
 ]);
}
for(const [id,timer,key] of [['guild-workshop','f','k'],['valley-rail','f','k'],['sichuan-mahjong','p','k']]){
 patch('web/platform-v77/'+id+'.js',[
  [`let ${key}=new URLSearchParams(location.search).get("room")??"";return{target:${key},endpoint:t,`,`window.addEventListener(${event},h);let ${key}=new URLSearchParams(location.search).get("room")??"";return{target:${key},endpoint:t,`],
  [`dispose(){s=!0,clearTimeout(${timer})}`,`dispose(){s=!0,window.removeEventListener(${event},h),clearTimeout(${timer})}`],
 ]);
}
patch('web/social-rooms-v44/social.js',[
 ['let y=!0,w=!1,M;async function q(){if(!(kt.current||w)){w=!0;', 'let y=!0,w=0,M;async function q(force=false){if(!(kt.current||w&&!force)){w++;'],
 ['finally{w=!1}}}async function Ta()', 'finally{w--}}}async function Ta()'],
 ['return Ta(),()=>{y=!1,clearTimeout(M)}},[r])',`const refreshLobby=()=>q(true);return window.addEventListener(${event},refreshLobby),Ta(),()=>{y=!1,window.removeEventListener(${event},refreshLobby),clearTimeout(M)}},[r])`],
]);
const athlete='web/magical-athlete/presentation-v79/game.mjs';
const ath=original[athlete].split('\n').find(line=>line.includes('polling=false')&&!line.includes('finally'));
assert(ath);
patch(athlete,[
 [ath,ath.replace('polling=false','polling=0')],
 [`async function refresh(){
 if(!token||polling)return;
 polling=true;`,`async function refresh(force=false){
 if(!token||polling&&!force)return;
 polling++;`],
 [` }finally{polling=false;}
}
function resetDraftPresentation(){`,` }finally{polling--;}
}
window.addEventListener(${event},()=>refresh(true));
function resetDraftPresentation(){`],
]);
for(const [file,version] of [['web/sports/index.html','83'],['web/magical-athlete/index.html','79']]){
 patch(file,[[`/magical-athlete/presentation-v79/game.mjs?v=${version}"`,'/magical-athlete/presentation-v79/game.mjs?v=seat-refresh-v79"']]);
}
for(const [file,text] of Object.entries(result)){
 const path=join(output,file);
 await fs.mkdir(dirname(path),{recursive:true});
 await fs.writeFile(path,text);
}
await fs.writeFile(join(output,'files.json'),JSON.stringify(Object.keys(result).sort(),null,2)+'\n');
