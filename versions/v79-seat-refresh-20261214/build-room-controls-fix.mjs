import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const output=process.argv[2];
assert(output,'Usage: node build-room-controls-fix.mjs <isolated web overlay>');
const source=import.meta.dirname;
const files=[
 'room-header.mjs','room-audience-ui.mjs','room-stage.css','room-hub-client.mjs',
];
const web=join(output,'web');
await mkdir(web,{recursive:true});
for(const name of files){
 const text=await readFile(join(source,'public',name),'utf8');
 await writeFile(join(web,name),text.replaceAll('\r\n','\n'));
}
await writeFile(join(output,'files.json'),JSON.stringify(files.map(name=>'web/'+name),null,2)+'\n');
