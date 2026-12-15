import fs from 'node:fs/promises';
import {basename,dirname,join,relative,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';

const [baselineArg,outputArg,dependencyArg]=process.argv.slice(2);
if(!baselineArg||!outputArg)throw Error('用法 node build-room-platform.mjs <原站发布目录> <独立预览目录> [依赖目录]');
const source=import.meta.dirname,base=resolve(baselineArg),out=resolve(outputArg);
const within=(child,parent)=>{const path=relative(parent,child);return !path||(!path.startsWith('..'+sep)&&path!=='..'&&!/^[A-Za-z]:/.test(path));};
if(within(out,base)||within(base,out)||within(out,source))throw Error('预览目录须与原站和源码目录分开');

const web=join(out,'web'),runtime=join(out,'runtime');
const dependencies=resolve(dependencyArg??join(source,'node_modules'));
const {build}=createRequire(join(dirname(dependencies),'package.json'))('esbuild');
const copy=async(src,dst)=>{await fs.mkdir(dirname(dst),{recursive:true});await fs.copyFile(src,dst);};
function replaceOnce(text,from,to){
  if(text.indexOf(from)<0||text.indexOf(from)!==text.lastIndexOf(from))throw Error('无法识别原站构建标记：'+from);
  return text.replace(from,to);
}

await fs.cp(join(base,'web'),web,{recursive:true});
await fs.cp(join(base,'runtime'),runtime,{recursive:true,filter:p=>basename(p)!=='node.exe'});
await fs.cp(join(source,'public'),web,{recursive:true});
const athleteArt='magical-athlete/presentation-v49';
const athleteReleaseArt='magical-athlete/presentation-v78';
await fs.cp(join(source,'public',athleteArt),join(web,athleteReleaseArt),{recursive:true});
await build({
  absWorkingDir:source,entryPoints:['public/'+athleteArt+'/rig-v63/actor-rig.mjs'],
  outfile:join(web,athleteReleaseArt,'rig-v63.bundle.mjs'),bundle:true,format:'esm',minify:true,
  plugins:[{name:'shared-three',setup(api){
    api.onResolve({filter:/three[.]module[.]min[.]js$/},()=>({path:'/sports/vendor/three.module.min.js',external:true}));
  }}],
});
for(const entry of ['magical-athlete/index.html','sports/index.html']){
  const path=join(web,entry),html=await fs.readFile(path,'utf8');
  await fs.writeFile(path,html.replaceAll('presentation-v49','presentation-v78'));
}

for(const name of ['room-membership.mjs','room-close.mjs','room-lifetime.mjs','fcm-presentation.mjs']){
  await copy(join(source,'server',name),join(runtime,name));
}
const hub=await fs.readFile(join(source,'server/room-hub.mjs'),'utf8');
await fs.writeFile(join(runtime,'room-hub.mjs'),hub.replaceAll('../public/','./'));
for(const name of ['room-hub-catalog.mjs','room-entry-code.mjs']){
  await copy(join(source,'public',name),join(runtime,name));
}
const hostPath=join(runtime,'server.mjs');
let host=await fs.readFile(hostPath,'utf8');
if(!host.includes('lifetime:options.roomLifetime??{}')){
  host=replaceOnce(host,'magical:magical.store},locked});','magical:magical.store},locked,lifetime:options.roomLifetime??{}});');
  host=replaceOnce(host,'closing = true;clearInterval(clockTimer);','closing = true;await roomHub.close();clearInterval(clockTimer);');
  host=replaceOnce(host,'    const redirects = {','    if (/^\\/replay\\/?$/.test(url.pathname)) return new Response(null,{status:302,headers:{Location:"/"}});\n    const redirects = {');
}
if(!host.includes('from "./quick-rooms.mjs"')){
  host='import {handleQuickRoom,quickRoomKinds} from "./quick-rooms.mjs";\nimport {handleIslandRequest as roomIsland} from "./island-rooms.mjs";\n'+host;
  host=replaceOnce(host,'if(kind === "richman") return richman.handle(request);',
    'if (quickRoomKinds.has(kind)) return locked(code ?? "create:"+kind, () => withRoomMembership(request,store,kind,(db,req)=>handleQuickRoom(req,db)));\n      if (kind === "richman") return richman.handle(request);');
  host=replaceOnce(host,'else if (kind === "island-trade") response = await handleIslandRequest(request, store);',
    'else if (kind === "island-trade") response = await roomIsland(request, store);');
}
await fs.writeFile(hostPath,host);
const voicePath=join(runtime,'social/server.mjs');
let voice=await fs.readFile(voicePath,'utf8');
if(!voice.includes('async remove(code, expected)')){
  voice=replaceOnce(voice,'  } }, close: () => db.close() };',`  }, async remove(code, expected) {
    const row = get.get(code);
    if (!row || JSON.parse(row.body).version !== expected) return false;
    db.prepare("DELETE FROM social_rooms WHERE code=?").run(code);
    voices.delete(code);
    voiceState.clear(code);
    return true;
  } }, close: () => db.close() };`);
}
if(!voice.includes('s2.tokenHash && s2.offline && !s2.away')){
  voice=replaceOnce(voice,'if (!r.preset.testMode || !r.game || r.game.phase === "finished") return changed;',
    'if ((!r.preset.testMode && !r.seats.some(s => s.tokenHash && s.offline && !s.away)) || !r.game || r.game.phase === "finished") return changed;');
  voice=replaceOnce(voice,'r.seats.filter((s2) => s2.ai && !s2.tokenHash)',
    'r.seats.filter((s2) => (r.preset.testMode && s2.ai && !s2.tokenHash) || (s2.tokenHash && s2.offline && !s2.away))');
  voice=replaceOnce(voice,'if (!action || !force && action.type === "end-speech") continue;',
    'if (!action || !force && !s.offline && action.type === "end-speech") continue;');
  voice=replaceOnce(voice,'if (action.type === "end-speech") {','if (action.type === "end-speech" && !s.offline) {');
}
await fs.writeFile(voicePath,voice);
for(const name of ['race-timing.mjs','rules.mjs','roster.mjs']){
  await copy(join(source,'public/magical-athlete/presentation-v49',name),join(runtime,'magical-athlete',name));
}
const athlete=await fs.readFile(join(source,'server/magical-athlete-rooms.mjs'),'utf8');
await fs.writeFile(join(runtime,'magical-athlete-rooms.mjs'),athlete.replaceAll('../public/magical-athlete/presentation-v49/','./magical-athlete/'));
const sports=await fs.readFile(join(source,'server/sports-rooms.mjs'),'utf8');
await fs.writeFile(join(runtime,'sports-rooms.mjs'),sports.replace('../public/sports/rally-v33/board-rules.mjs','./sports-rules.mjs'));
await build({absWorkingDir:source,entryPoints:['server/richman/server.mjs'],outfile:join(runtime,'richman.mjs'),bundle:true,platform:'node',format:'esm'});
await build({absWorkingDir:source,entryPoints:['server/quick-rooms.mjs'],outfile:join(runtime,'quick-rooms.mjs'),bundle:true,platform:'node',format:'esm'});
await build({absWorkingDir:source,entryPoints:['server/island-rooms.mjs'],outfile:join(runtime,'island-rooms.mjs'),bundle:true,platform:'node',format:'esm'});
for(const name of ['table-room-client.mjs','room-entry-code.mjs','room-readiness.mjs','room-replay.mjs','exploding-kittens/table-extras.mjs']){
  await copy(join(source,'public',name),join(web,'tabletop-v391/static',name));
}

const pages={
  home:'app/page','food-chain':'app/food-chain/page','island-trade':'app/island-trade/page',
  social:'app/social/page','power-grid':'app/power-grid/page',holdem:'app/holdem/page',
  'exploding-kittens':'tabletop-v391/kittens-entry',splendor:'app/splendor/page',
  'sichuan-mahjong':'app/sichuan-mahjong/page','guild-workshop':'app/guild-workshop/page','valley-rail':'app/valley-rail/page',
};
const platformArt='platform-v77';
for(const [id,entry] of Object.entries(pages)){
  const contents=[
    'import React from "react";',
    'import {createRoot} from "react-dom/client";',
    'import {PlayerProfile} from "./app/player-profile";',
    'import GamesNav from "./app/games-nav";',
    'import "./public/room-hub-client.mjs";',
    'import "./app/game-layout.css";',
    'import "./app/lobby.css";',
    'import "./app/globals.css";',
    'import "./app/fcm.css";',
    'import Page from "./'+entry+'";',
    'document.documentElement.dataset.gameLayout="clean";',
    'createRoot(document.getElementById("root")).render(<PlayerProfile><GamesNav/><Page/></PlayerProfile>);',
  ].join('\n');
  await build({
    absWorkingDir:source,stdin:{sourcefile:'platform-'+id+'.tsx',resolveDir:source,loader:'tsx',contents},
    outfile:join(web,platformArt,id+'.js'),nodePaths:[dependencies],
    bundle:true,format:'esm',jsx:'automatic',minify:true,conditions:['style'],
    plugins:[{name:'room-hub-module',setup(api){api.onResolve({filter:/room-hub-client\.mjs$/},()=>({path:'/room-hub-client.mjs',external:true}));}}],
    external:['/assets/*','/lobby-art/*','/social-art/*','/power-grid-art/*','/holdem-art/*'],
    loader:{'.svg':'file','.png':'file','.webp':'file','.woff2':'file'},
    alias:{'@':source,'next/navigation':join(source,'private-client/navigation.tsx')},
    define:{'process.env.NODE_ENV':'"production"'},
  });
}
const globalCSS=(await fs.readFile(join(base,'web/index.html'),'utf8')).match(/<link rel="stylesheet"(?: crossorigin)? href="(\/assets\/index-[^"]+\.css)">/)?.[1];
if(!globalCSS)throw Error('原站页面缺少已编译的全局样式');
const routes=JSON.stringify(Object.keys(pages));
const html='<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>桌游大全</title><link rel="stylesheet" href="'+globalCSS+'"><link rel="stylesheet" href="/site-interface-v28.css?v=56" data-site-interface>'+
  '<link rel="stylesheet" href="/assets/fcm-diner-look-v2.css"></head><body><div id="root"></div><script type="module">'+
  'const id=location.pathname.replace(/^\\/|\\/$/g,"")||"home";const page=["werewolf","avalon","cheese-thief","werewords"].includes(id)?"social":id;'+
  'if(!'+routes+'.includes(page))throw Error("页面入口未生成");const css=document.createElement("link");css.rel="stylesheet";css.href="/'+platformArt+'/"+page+".css";'+
  'document.head.append(css);await import("/'+platformArt+'/"+page+".js");</script></body></html>';
for(const file of ['index.html','social-rooms-v25/index.html','power-grid-studio/v40/index.html','tabletop-v391/tabletop-v391/index.html']){
  await fs.writeFile(join(web,file),html);
}
console.log(out);
