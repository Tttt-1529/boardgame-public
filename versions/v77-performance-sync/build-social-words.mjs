import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';

const source = import.meta.dirname;
const [liveArg,outputArg,dependenciesArg,mode] = process.argv.slice(2);
if (!liveArg || !outputArg) throw Error('node build-social-words.mjs <原站目录> <发布输出目录> [node_modules]');
const live = path.resolve(liveArg);
const output = path.resolve(outputArg);
if (output === live || output.startsWith(live+path.sep)) throw Error('请指定独立输出目录');
const dependencies = path.resolve(dependenciesArg ?? path.join(source,'node_modules'));
const build = createRequire(path.join(dependencies,'esbuild/package.json'))('./lib/main.js').build;

const frontend = path.join(output,'web/social-rooms-v44');
const runtime = path.join(output,'runtime/social');
const contents = [
  'import React from "react";',
  'import {createRoot} from "react-dom/client";',
  'import {PlayerProfile} from "./app/player-profile";',
  'import GamesNav from "./app/games-nav";',
  'import "./public/room-hub-client.mjs";',
  'import "./app/game-layout.css";',
  'import "./app/lobby.css";',
  'import "./app/globals.css";',
  'import "./app/fcm.css";',
  'import SocialTable from "./app/social/page";',
  'import {SocialEntry} from "./app/social/entry-assets";',
  'document.documentElement.dataset.gameLayout="clean";',
  'createRoot(document.getElementById("root")).render(<PlayerProfile><GamesNav/><SocialEntry><SocialTable/></SocialEntry></PlayerProfile>);',
].join('\n');
await fs.mkdir(frontend,{recursive:true});
await build({
  absWorkingDir:source, stdin:{sourcefile:'platform-social.tsx',resolveDir:source,loader:'tsx',contents},
  outfile:path.join(frontend,'social.js'),nodePaths:[dependencies],
  bundle:true,format:'esm',jsx:'automatic',minify:true,conditions:['style'],
  plugins:[{name:'room-hub-module',setup(api){api.onResolve({filter:/room-hub-client\.mjs$/},()=>({path:'/room-hub-client.mjs',external:true}));}}],
  external:['/assets/*','/lobby-art/*','/social-art/*','/power-grid-art/*','/holdem-art/*'],
  loader:{'.svg':'file','.png':'file','.webp':'file','.woff2':'file'},
  alias:{'@':source,'next/navigation':path.join(source,'private-client/navigation.tsx')},
  define:{'process.env.NODE_ENV':'"production"'},
});
if(mode==='--frontend-only') process.exit(0);
await fs.mkdir(runtime,{recursive:true});
await build({
  absWorkingDir:source, entryPoints:['social/server-v2.mjs'], bundle:true, format:'esm', platform:'node',
  outfile:path.join(runtime,'server.mjs'), external:['./engine.mjs','./engine-v20.mjs'],
});
for (const name of ['engine.mjs','words-config.mjs','werewords-v6.mjs','werewords-v28.mjs','werewords-night.mjs','base-engine.mjs','cheese-night.mjs','role-deal.mjs','test-roles.mjs','engine-v9.mjs','werewolf-v6.mjs']) {
  await fs.copyFile(path.join(source,'social',name),path.join(runtime,name));
}
const page = (await fs.readFile(path.join(live,'web/social-rooms-v25/index.html'),'utf8')).replaceAll(/\/(?:platform-v\d+|social-rooms-v\d+)\//g,'/social-rooms-v44/');
if (!page.includes('/social-rooms-v44/')) throw Error('找不到语音牌桌入口');
await fs.mkdir(path.join(output,'web/social-rooms-v25'),{recursive:true});
await fs.writeFile(path.join(output,'web/social-rooms-v25/index.html'),page);
const art = path.join(output,'web/social-load/v40');
await fs.mkdir(art,{recursive:true});
for (const kind of ['werewolf','avalon','cheese-thief','werewords']) {
  await fs.copyFile(path.join(source,'public/social-load/v40',kind+'.webp'),path.join(art,kind+'.webp'));
}
await fs.cp(path.join(source,'public/social-art/visions-v1'),path.join(output,'web/social-art/visions-v1'),{recursive:true});
const athleteCSS='/magical-athlete/title-v40.css';
for(const route of ['magical-athlete','sports']){
  const entry=path.join('web',route,'index.html');
  let athlete=await fs.readFile(path.join(live,entry),'utf8');
  if(!athlete.includes(athleteCSS)){
    const name='胡闹运动会';
    const wordmark='<span class="athlete-wordmark" role="img" aria-label="'+name+'">'+[...name].map(char=>'<span aria-hidden="true">'+char+'</span>').join('')+'</span>';
    if(!athlete.includes('<h2 id="draft-load-title">'+name+'</h2>'))throw Error('找不到运动会加载标题');
    athlete=athlete.replace('</head>','<link rel="stylesheet" href="'+athleteCSS+'"></head>')
      .replace('<h2 id="draft-load-title">'+name+'</h2>','<h2 id="draft-load-title">'+wordmark+'</h2>')
      .replace('<h1>'+name+' </h1>','<h1>'+wordmark+'</h1>');
  }
  await fs.mkdir(path.dirname(path.join(output,entry)),{recursive:true});
  await fs.writeFile(path.join(output,entry),athlete);
}
await fs.copyFile(path.join(source,'public/magical-athlete/title-v40.css'),path.join(output,'web',athleteCSS.slice(1)));
console.log('social-rooms-v44 staged');
