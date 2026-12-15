import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {dirname,join,relative,resolve,isAbsolute} from 'node:path';
const [baseline,output]=process.argv.slice(2),src=import.meta.dirname;
assert(baseline&&output);
const relativeOutput=relative(resolve(baseline),resolve(output));
assert(isAbsolute(relativeOutput)||relativeOutput==='..'||relativeOutput.startsWith('../')||relativeOutput.startsWith('..\\'),'输出目录必须与原站分开');
const files={
 'web/room-hub-client.mjs':'public/room-hub-client.mjs',
 'web/magical-athlete/presentation-v79/board-scene.mjs':'public/magical-athlete/presentation-v49/board-scene.mjs',
 'web/magical-athlete/presentation-v79/game.mjs':'public/magical-athlete/presentation-v49/game.mjs',
 'web/sports/index.html':null,
};
for(const [dest,source] of Object.entries(files)){
 let content;
 if(source)content=await fs.readFile(join(src,source),'utf8');
 else{
  content=await fs.readFile(join(baseline,dest),'utf8');
  assert.equal(content.split('presentation-v79/game.mjs?v=81').length,2);
  content=content.replace('presentation-v79/game.mjs?v=81','presentation-v79/game.mjs?v=82');
 }
 const path=join(output,dest);await fs.mkdir(dirname(path),{recursive:true});await fs.writeFile(path,content);
}
await fs.writeFile(join(output,'files.json'),JSON.stringify(Object.keys(files),null,2));
