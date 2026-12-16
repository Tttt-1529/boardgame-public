import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const source=fileURLToPath(new URL('../',import.meta.url));
const [outputArg,dependenciesArg]=process.argv.slice(2);
if(!outputArg||!dependenciesArg)throw Error('node scripts/build-social-preview.mjs <独立输出目录> <node_modules>');
const output=path.resolve(outputArg),dependencies=path.resolve(dependenciesArg);
if(output===path.resolve(source)||output===dependencies)throw Error('输出必须使用独立目录。');
const build = createRequire(path.join(dependencies,'esbuild/package.json'))('./lib/main.js').build;

const frontend=output;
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
