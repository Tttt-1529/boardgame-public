
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';

const [baseArg,outArg]=process.argv.slice(2);
assert(baseArg&&outArg,'用法 node build-splendor-table-polish.mjs <原 web 目录> <独立输出 web 目录>');
const base=resolve(baseArg),out=resolve(outArg),pub=join(import.meta.dirname,'public');
assert(base!==out,'使用独立构建目录');
const files=[
 'splendor/motion-balances.mjs','splendor/bank.mjs','splendor/guild.mjs','splendor/tokens.mjs',
 'splendor/motion-atelier-v39.mjs','splendor/gem-tray.css','splendor/app-atelier-v39.mjs','splendor/table-atelier-v39.mjs',
 'table-room.css','table-room-client.mjs',
];
async function write(path,bytes){
 await mkdir(dirname(join(out,path)),{recursive:true});
 await writeFile(join(out,path),bytes);
}
for(const path of files)await write(path,await readFile(join(pub,path)));
const embedded='tabletop-v391/static/';
const client='table-room-client.mjs';
const source=await readFile(join(pub,client),'utf8');
const previous=await readFile(join(base,embedded,client),'utf8');
// The embedded Kittens build keeps its existing polling cadence.
const poll= /^ pollSoon\(\)\{[\s\S]*?(?=^ async poll\(\))/m;
assert(poll.test(source)&&poll.test(previous),'牌桌客户端的轮询方法已变动');
await write(embedded+client,source.replace(poll,()=>previous.match(poll)[0]));
await write(embedded+'table-room.css',await readFile(join(pub,'table-room.css')));
