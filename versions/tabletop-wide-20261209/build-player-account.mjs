import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const source=import.meta.dirname;
const [baseArg,outputArg]=process.argv.slice(2);
if(!baseArg||!outputArg)throw Error('node build-player-account.mjs <原站发布目录> <独立输出目录>');
const live=path.resolve(baseArg),output=path.resolve(outputArg);
if(output===live||output.startsWith(live+path.sep))throw Error('输出目录须与原站目录分开');

function replace(s,from,to){
 assert.equal(s.split(from).length,2,'找不到唯一的原站构建标记 '+from);
 return s.replace(from,to);
}

let host=await fs.readFile(path.join(live,'runtime/server.mjs'),'utf8');
host=replace(host,"import{createRoomHub}from'./room-hub.mjs';","import {createRoomHub,identifyRoomPath} from './room-hub.mjs';\nimport {createPlayerAccounts} from './player-account.mjs';");
host=replace(host,'  const roomHub=await createRoomHub(dataDir,{','  const accounts=createPlayerAccounts(dataDir,{locked});\n  const roomHub=await createRoomHub(dataDir,{retainRoom:accounts.retained,');
host=replace(host,"for(const name of ['content-type','authorization','origin'])","for(const name of ['content-type','authorization','origin','cookie','x-board-active-room'])");
host=replace(host,'return roomHub.handle(request,dispatchRoomRequest);','return accounts.handle(request,roomHub,dispatchRoomRequest,identifyRoomPath(url));');
host=replace(host,'accessMode:"open", loginRequired:false','accessMode:"open", loginRequired:true, playerLogin:"username"');
const pageGuard=[
 '    if (filename.endsWith(".html") && pathname!=="/player-login.html") {',
 "      const redirect=accounts.protectPage(new Request(url,{headers:{cookie:req.headers.cookie??''}}),url);",
 '      if(redirect)return redirect;',
 '    }',
 '    const actual = realpathSync(filename), actualRoot = realpathSync(webDir);',
].join('\n');
host=replace(host,'    const actual = realpathSync(filename), actualRoot = realpathSync(webDir);',pageGuard);
host=replace(host,'await roomHub.close();clearInterval(clockTimer);','await roomHub.close();accounts.close();clearInterval(clockTimer);');
const hub=(await fs.readFile(path.join(source,'server/room-hub.mjs'),'utf8')).replaceAll('../public/','./');
const files={
 'runtime/server.mjs':host,
 'runtime/room-hub.mjs':hub,
 'runtime/player-account.mjs':await fs.readFile(path.join(source,'server/player-account.mjs')),
};
for(const name of ['room-hub-client.mjs','player-session.mjs','player-login.html','player-login.mjs','player-login.css'])files['web/'+name]=await fs.readFile(path.join(source,'public',name));
for(const [relative,value] of Object.entries(files)){
 const target=path.join(output,relative);
 await fs.mkdir(path.dirname(target),{recursive:true});
 await fs.writeFile(target,value);
}
await fs.writeFile(path.join(output,'files.json'),JSON.stringify(Object.keys(files),null,2));
console.log('已生成账号功能资源');
