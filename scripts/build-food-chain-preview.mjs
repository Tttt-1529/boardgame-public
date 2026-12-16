import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const source=fileURLToPath(new URL('../',import.meta.url));
const [outputArg,dependencyArg,game='food-chain']=process.argv.slice(2);
if(!['food-chain','power-grid','island-trade','guild-workshop','valley-rail','sichuan-mahjong','holdem'].includes(game))throw Error('预览构建只支持 food-chain、power-grid、island-trade、guild-workshop 、valley-rail 、sichuan-mahjong 或 holdem。');
if(!outputArg||!dependencyArg)throw Error('用法：node scripts/build-food-chain-preview.mjs <独立输出目录> <node_modules> [food-chain|power-grid|island-trade|guild-workshop|valley-rail|sichuan-mahjong|holdem]');
const output=path.resolve(outputArg),dependencies=path.resolve(dependencyArg);
if(output===path.resolve(source)||output===dependencies)throw Error('输出必须位于独立目录。');
const {build}=createRequire(path.join(dependencies,'esbuild/package.json'))('./lib/main.js');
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
 ...(['guild-workshop','valley-rail'].includes(game)?['import "./app/table-polish.css";']:[]),
 'import Page from "./app/'+game+'/page";',
 'document.documentElement.dataset.gameLayout="clean";',
 'createRoot(document.getElementById("root")).render(<PlayerProfile><GamesNav/><Page/></PlayerProfile>);',
].join('\n');
await fs.mkdir(output,{recursive:true});
await build({
 absWorkingDir:source,stdin:{sourcefile:'platform-'+game+'.tsx',resolveDir:source,loader:'tsx',contents},outfile:path.join(output,game+'.js'),
 nodePaths:[dependencies],bundle:true,format:'esm',jsx:'automatic',minify:true,conditions:['style'],
 plugins:[{name:'room-hub-module',setup(api){api.onResolve({filter:/room-hub-client\.mjs$/},()=>({path:'/room-hub-client.mjs',external:true}));}}],
 external:['/assets/*','/lobby-art/*','/social-art/*','/power-grid-art/*','/holdem-art/*'],
 loader:{'.svg':'file','.png':'file','.webp':'file','.woff2':'file'},
 alias:{'@':source,'next/navigation':path.join(source,'private-client/navigation.tsx')},define:{'process.env.NODE_ENV':'"production"'},
});
