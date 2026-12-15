import fs from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const source=import.meta.dirname;
const [baseline,target,baseRef='e271b72b652a9c19c33c16ed355a1962a55125d5']=process.argv.slice(2);
assert(baseline&&target,'用法 node build-room-return.mjs <线上基线> <独立输出> [源基线提交]');
assert(resolve(baseline)!==resolve(target)&&!resolve(target).startsWith(resolve(baseline)+ '/'));
const read=(directory,file)=>fs.readFile(join(directory,file),'utf8');
const results=new Map();
const replace=(text,before,after)=>{
 assert.equal(text.split(before).length,2,'找不到唯一构建标记 '+before);
 return text.replace(before,after);
};
const git=(...args)=>execFileSync('git',args,{cwd:source,windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','pipe']});
const lf=text=>text.replaceAll('\r\n','\n');
async function layer(file,sourceFile,adapt=x=>x){
 let fresh=adapt(lf(await read(source,sourceFile)));
 let base=adapt(lf(git('show',baseRef+':'+sourceFile)));
 const live=lf(await read(baseline,file));
 if(file==='runtime/room-hub.mjs'&&live.includes('audience.resetTableChat')&&!base.includes('audience.resetTableChat')){
  const preserveChat=text=>text.replace('   if(presence)await track(registered', "   if(request.method==='POST'&&['start','rematch','again'].includes(info.op))audience.resetTableChat(registered.number);\n   if(presence)await track(registered");
  base=preserveChat(base);
  if(!fresh.includes('audience.resetTableChat'))fresh=preserveChat(fresh);
 }
 if(live===base){results.set(file,fresh);return;}
 const scratch=await fs.mkdtemp(join(resolve(target),'merge-'));
 const paths=['live','base','new'].map(x=>join(scratch,x));
 await Promise.all([live,base,fresh].map((text,i)=>fs.writeFile(paths[i],text)));
 try{results.set(file,git('merge-file','--stdout',...paths));}
 catch(error){throw Error('需人工合并 '+file+'，详情位于 '+scratch,{cause:error.message.split('\n')[0]});}
}
await fs.mkdir(target,{recursive:true});
const runtime=text=>text.replaceAll('../public/','./');
for(const name of ['room-lifetime','room-hub','room-close','player-account'])await layer('runtime/'+name+'.mjs','server/'+name+'.mjs',runtime);
for(const name of ['room-hub-client','player-session'])await layer('web/'+name+'.mjs','public/'+name+'.mjs');
for(const name of ['game','board-scene'])await layer('web/magical-athlete/presentation-v79/'+name+'.mjs','public/magical-athlete/presentation-v49/'+name+'.mjs');
let server=await read(baseline,'runtime/server.mjs');
server=replace(server,'retainRoom:accounts.retained,','');
server=replace(server,"'cookie','x-board-active-room'","'cookie','x-board-active-room','x-board-room-page'");
server=replace(server,'return { file: actual, type:',`const athleteAsset=/^\\/(?:magical-athlete\\/(?:presentation-v79|classic-v37\\/portraits|wordmark-v3)|sports\\/vendor)\\/[a-z0-9_./-]+\\.(?:m?js|css|png|webp|svg|jpg|glb|gltf|bin|ogg|wav|mp3|woff2)$/i.test(pathname);
    return { file: actual, cache: athleteAsset ? "public, max-age=86400" : "no-store", type:`);
server=replace(server,'{ ...security, "Content-Type": result.type }','{ ...security, "Content-Type": result.type, "Cache-Control": result.cache }');
results.set('runtime/server.mjs',server);
let richman=await read(baseline,'runtime/richman.mjs');
richman=replace(richman,'return humans.length < 2 && humans.every((seat) => seat.away);','return (humans.length < 2 || !room.game || room.game.phase === "finished" || room.status === "finished") && humans.every((seat) => seat.away);');
results.set('runtime/richman.mjs',richman);
const sports=await read(baseline,'web/sports/index.html');
results.set('web/sports/index.html',replace(sports,'presentation-v79/game.mjs?v=79','presentation-v79/game.mjs?v=80'));
for(const [name,content] of results){
 const file=join(target,name);
 await fs.mkdir(dirname(file),{recursive:true});
 await fs.writeFile(file,content);
}
await fs.writeFile(join(target,'files.json'),JSON.stringify([...results.keys()],null,2));
