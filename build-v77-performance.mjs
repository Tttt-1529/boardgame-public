import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {join,dirname,relative,resolve,isAbsolute} from 'node:path';
const [base,out]=process.argv.slice(2);
assert(base&&out,'用法 node build-v77-performance.mjs <v77运行时> <独立输出目录>');
const rel=relative(resolve(base),resolve(out));
assert(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+(process.platform==='win32'?'\\':'/')));
const v77Hashes={
 'runtime/server.mjs':'472d0eb2b8bd69a25448354887c8085e7831c66cb9dddd166559306adff763fa',
 'runtime/room-hub.mjs':'36bf5880adb6a8cbcbde68144586bfd53b90c66f2eeb7bf1360fb9adee47f6ac',
 'web/richman/client.mjs':'fba2e05bf47b18802e0d8f5030975ac22452e41d6721177220e0167a1dad8368',
 'web/tabletop-v391/static/exploding-kittens/table-extras.mjs':'cc40bc20fb904a52870f65f9dcb15470f70f9a6803a449f7fe78b4fd0232a749',
 'web/card-chaos/app.js':'c101bf68dfc4b0e7f8563c703319f3f26d270b835fd4a7fd69714b686c393f2e',
};
const input={};
for(const [file,hash] of Object.entries(v77Hashes)){
 const bytes=await fs.readFile(join(base,file));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'v77 基线指纹不匹配 '+file);
 input[file]=bytes.toString('utf8');
}
const files={};
function once(text,old,value){assert.equal(text.split(old).length,2,old);return text.replace(old,value);}
let server=input['runtime/server.mjs'];
for(const suffix of ['', '2']){
 const start=server.indexOf('function restaurantPlacementError'+suffix+'(');
 const end=server.indexOf(suffix?'function campaignShape2(':'function marketingSupply(',start);
 assert(start>=0&&end>start);
 const block=server.slice(start,end);
 let updated=once(block,'initial = false, ignore) {','initial = false, ignore, taken) {');
 updated=once(updated,`!emptyArea${suffix}(g, cells, ignore)`,`(taken ? cells.some((c3) => taken.has(key${suffix}(c3))) : !emptyArea${suffix}(g, cells, ignore))`);
 updated=once(updated,`const out = [];\n  for (let y`,`const taken = occupied${suffix}(g), out = [];\n  for (let y`);
 updated=once(updated,`if (validRestaurant${suffix}(g, p, { x, y, door }, initial))`,`if (!restaurantPlacementError${suffix}(g, p, { x, y, door }, initial, void 0, taken))`);
 server=server.slice(0,start)+updated+server.slice(end);
}
files['runtime/server.mjs']=server;
const cardChaos='web/card-chaos/app.js';
files[cardChaos]=await fs.readFile(join(import.meta.dirname,'public/card-chaos/app.js'),'utf8');
const rich='web/richman/client.mjs';
files[rich]=once(input[rich],
 "for(const node of document.querySelectorAll('[data-clock]'))node.textContent=g?.deadline>n?Math.ceil((g.deadline-n)/1000)+'s':'';",
 "const clockText=g?.deadline>n?Math.ceil((g.deadline-n)/1000)+'s':'';for(const node of document.querySelectorAll('[data-clock]'))if(node.textContent!==clockText)node.textContent=clockText;");
const cat='web/tabletop-v391/static/exploding-kittens/table-extras.mjs';
let extras=input[cat];
extras=once(extras,"body.text??''});}","body.text??''});if(!raf)raf=requestAnimationFrame(frame);}");
extras=once(extras,'events=current;raf=requestAnimationFrame(frame);','events=current;if(events.length)raf=requestAnimationFrame(frame);');
files[cat]=extras;
files['runtime/room-hub.mjs']=(await fs.readFile(join(import.meta.dirname,'server/room-hub.mjs'),'utf8')).replaceAll('../public/','./');
for(const [file,value] of Object.entries(files)){
 const target=join(out,file);await fs.mkdir(dirname(target),{recursive:true});await fs.writeFile(target,value);
}
await fs.writeFile(join(out,'files.json'),JSON.stringify(Object.keys(files),null,2)+'\n');
