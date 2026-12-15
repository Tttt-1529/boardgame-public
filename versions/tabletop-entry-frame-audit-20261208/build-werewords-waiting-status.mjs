import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const [input,output]=process.argv.slice(2);
assert(input&&output&&resolve(input)!==resolve(output),'需要正式基线文件和独立输出文件');
const source=await readFile(input,'utf8');
const pattern=/function \w+\((\w+),(\w+)\)\{let (\w+)=\w+\(\1\),(\w+)=\2\.seats,\w+=\2\.host===\2\.myId,(\w+)=\2\.preset\?\.count\|\|\3\.min,/g;
const found=[...source.matchAll(pattern)];
assert.equal(found.length,1,'未能唯一定位等待房间人数显示');
const [full,game,room,catalog,,min]=found[0];
const from=min+'='+room+'.preset?.count||'+catalog+'.min,';
const to=min+'='+room+'.preset?.count||(('+game+'==="werewords"?'+room+'.catalog?.variantMinimums?.['+room+'.preset?.variant]:void 0)??'+catalog+'.min),';
const patched=full.replace(from,to);
assert.notEqual(patched,full);
await writeFile(output,source.replace(full,patched));