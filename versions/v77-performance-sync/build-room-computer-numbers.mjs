import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';

const [base,output]=process.argv.slice(2);
assert(base&&output,'Usage: node build-room-computer-numbers.mjs <deployed edition> <isolated output>');
const regular=String.raw`room.seats.filter((s) => s.ai).length + 1`;
const indexed=String.raw`(room.seats.filter((p) => p.ai).length + 1)`;
const patches={
 'runtime/server.mjs':[[regular,'nextComputerNumber(room.seats)',3],[indexed,'nextComputerNumber(room.seats)']],
 'runtime/tabletop-rooms.mjs':[[regular,'nextComputerNumber(room.seats)'],[indexed,'nextComputerNumber(room.seats)']],
 'runtime/quick-rooms.mjs':[['(room.seats.filter((s) => !s.tokenHash).length + 1)','nextComputerNumber(room.seats)']],
 'runtime/island-rooms.mjs':[[indexed,'nextComputerNumber(room.seats)']],
 'runtime/richman.mjs':[['(r.seats.filter((p) => p.ai).length + 1)','nextComputerNumber(r.seats)']],
 'runtime/social/server.mjs':[['(r.seats.filter((s2) => s2.ai).length + 1)','nextComputerNumber(r.seats)']],
 'runtime/sports-rooms.mjs':[
  ["let number=1;\n    while(room.seats.some(seat=>seat.name==='电脑 '+number))number++;","const number=nextComputerNumber(room.seats);"],
 ],
 'runtime/magical-athlete-rooms.mjs':[
  ["let n=1;while(r.seats.some(x=>x.name==='电脑 '+n))n++;","const n=nextComputerNumber(r.seats);"],
 ],
};
const modulePath='runtime/computer-numbers.mjs';
for(const [path,changes] of Object.entries(patches)){
 // The deployed edition combines distinct builds. Preserve all other code in each bundle.
 let code=await readFile(join(base,path),'utf8');
 for(const [previous,newCode,expected=1] of changes){
  const needle=code.includes('\r\n')?previous.replaceAll('\n','\r\n'):previous;
  assert.equal(code.split(needle).length-1,expected,path+' '+previous);
  code=code.replaceAll(needle,newCode);
 }
 const dependency=path==='runtime/social/server.mjs'?'../computer-numbers.mjs':'./computer-numbers.mjs';
 const file=join(output,path);
 await mkdir(dirname(file),{recursive:true});
 await writeFile(file,`import {nextComputerNumber} from '${dependency}';\n`+code);
}
const shared=await readFile(join(import.meta.dirname,'server/computer-numbers.mjs'),'utf8');
await writeFile(join(output,modulePath),shared);
await writeFile(join(output,'files.json'),JSON.stringify([modulePath,...Object.keys(patches)],null,2)+'\n');
