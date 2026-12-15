import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {dirname,join,resolve} from 'node:path';
const [live,target]=process.argv.slice(2);
assert(live&&target&&resolve(live)!==resolve(target));
const source=import.meta.dirname;
const game='web/magical-athlete/presentation-v79/game.mjs';
const oldEntry=await fs.readFile(join(live,'web/sports/index.html'),'utf8');
assert.equal(oldEntry.split('presentation-v79/game.mjs?v=80').length,2);
const entries={
 'web/sports/index.html':oldEntry.replace('presentation-v79/game.mjs?v=80','presentation-v79/game.mjs?v=81'),
 'web/room-entry-code.mjs':await fs.readFile(join(source,'public/room-entry-code.mjs')),
 [game]:await fs.readFile(join(source,'public/magical-athlete/presentation-v49/game.mjs')),
};
for(const [file,content] of Object.entries(entries)){
 const path=join(target,file);await fs.mkdir(dirname(path),{recursive:true});await fs.writeFile(path,content);
}
await fs.writeFile(join(target,'files.json'),JSON.stringify(Object.keys(entries),null,2));
