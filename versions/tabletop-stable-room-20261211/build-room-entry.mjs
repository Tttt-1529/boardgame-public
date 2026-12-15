import fs from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import assert from 'node:assert/strict';
const [baseline,out]=process.argv.slice(2);
assert(baseline&&out&&resolve(baseline)!==resolve(out));
const source=import.meta.dirname;
const files={
 'runtime/room-audience.mjs':'server/room-audience.mjs',
 'runtime/player-account.mjs':'server/player-account.mjs',
 'runtime/room-membership.mjs':'server/room-membership.mjs',
 'runtime/room-hub.mjs':'server/room-hub.mjs',
 'web/room-audience-ui.mjs':'public/room-audience-ui.mjs',
 'web/room-audience.css':'public/room-audience.css',
 'web/room-hub-client.mjs':'public/room-hub-client.mjs',
 'web/room-watch.mjs':'public/room-watch.mjs',
};
for(const [file,original] of Object.entries(files)){
 let data=await fs.readFile(join(source,original),'utf8');
 if(file==='runtime/room-audience.mjs')data=data.replace("'../social/engine.mjs'","'./social/engine.mjs'");
 if(file==='runtime/room-hub.mjs')data=data.replaceAll('../public/','./');
 if(file==='web/room-watch.mjs'){
  const existing=await fs.readFile(join(baseline,file),'utf8');
  const roster=existing.match(/\.\/magical-athlete\/presentation-v\d+\/roster\.mjs/)?.[0];
  assert(roster,'原站缺少观战角色资源入口');
  data=data.replace('./magical-athlete/presentation-v49/roster.mjs',roster);
 }
 await fs.mkdir(dirname(join(out,file)),{recursive:true});
 await fs.writeFile(join(out,file),data);
}
await fs.writeFile(join(out,'files.json'),JSON.stringify(Object.keys(files),null,2));
