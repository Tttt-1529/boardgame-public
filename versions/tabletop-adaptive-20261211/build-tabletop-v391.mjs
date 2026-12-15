import {build} from 'vite';
import react from '@vitejs/plugin-react';
import {build as bundle} from 'esbuild';
import {resolve,join,dirname} from 'node:path';
import {mkdir,copyFile,readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source=import.meta.dirname,out=resolve(source,'../web/tabletop-v391');
await build({configFile:false,root:source,publicDir:false,base:'/tabletop-v391/',plugins:[react()],resolve:{alias:{'@':source,'next/navigation':join(source,'private-client/navigation.tsx')}},build:{outDir:out,emptyOutDir:true,rollupOptions:{input:join(source,'tabletop-v391/index.html')}}});
async function copyDir(from,to){await mkdir(to,{recursive:true});for(const e of await readdir(from,{withFileTypes:true})){if(!e.isFile())throw Error('Unexpected static subdirectory');await copyFile(join(from,e.name),join(to,e.name));}}
await copyDir(join(source,'public/exploding-kittens'),join(out,'static/exploding-kittens'));
for(const f of ['tabletop-presence-timing.mjs','tabletop-tempo.mjs','table-room-client.mjs','table-room.css','table-entry.mjs'])await copyFile(join(source,'public',f),join(out,'static',f));
await bundle({entryPoints:[join(source,'private-server/holdem-action-worker-v391.mjs')],outfile:resolve(source,'../runtime/holdem-action-worker-v391.mjs'),bundle:true,platform:'node',format:'esm',target:'node24',plugins:[{name:'reuse-home-current-rooms',setup(b){b.onResolve({filter:/^\.\/tabletop-rooms\.mjs$/},()=>({path:'./tabletop-rooms.mjs',external:true}));}}]});
await writeFile(join(out,'release.json'),JSON.stringify({edition:'home-complete-v3.9.1',presentation:'presence-v3.9',scope:['holdem','exploding-kittens','sichuan-mahjong'],builtAt:new Date().toISOString(),homeAIPolicyChanged:false,originalAIWorkerChanged:false,otherGameBuildsChanged:false},null,2));
console.log('Complete three-game namespace and synchronized Holdem action executor built.');

