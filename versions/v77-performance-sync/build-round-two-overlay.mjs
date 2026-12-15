import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { join, dirname, resolve, relative, isAbsolute, sep } from 'node:path';
import { createRequire } from 'node:module';
import { BLIND_RESERVE_SYNC_MS } from './public/splendor/motion-contract.mjs';

const [input, output, dependencies] = process.argv.slice(2);
if (!input || !output) throw new Error('node build-round-two-overlay.mjs <v49 基线目录> <新输出目录> [node_modules 路径]');
const source=import.meta.dirname, baseline=resolve(input), target=resolve(output);
function within(parent,child) {
  const path=relative(parent,child);
  return !path || (!isAbsolute(path) && path!=='..' && !path.startsWith('..'+sep));
}
assert(!within(baseline,target)&&!within(target,baseline)&&!within(target,source),
  '输出目录须与基线和源码隔离');
const { build }=createRequire(join(dirname(resolve(dependencies??join(source,'node_modules'))),'package.json'))('esbuild');
const read=path=>readFile(path,'utf8');
function replaceOnce(text,from,to) {
  assert.equal(text.split(from).length,2,'v49 构建标记不唯一');
  return text.replace(from,to);
}
async function emit(path,bytes) {
  const file=join(target,path);
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,bytes);
}

const pgPath='web/platform-v77/power-grid.js';
const pg=await read(join(baseline,pgPath));
const fitted=pg.match(/(\w+)\((\w+)\(([\w.]+)\.split\(","\),([\w.]+)\.map\),(\w+)\),\[/g);
assert(fitted?.length===1,'找不到 v49 地图布局入口');
const hook=fitted[0], original=hook.match(/^\w+/)[0];
await emit('web/platform-v77/power-grid-map-layout.mjs',await read(join(source,'app/power-grid/map-layout.mjs')));
await emit(pgPath,'import {fitNetwork as fitPublishedGridNetwork} from "./power-grid-map-layout.mjs";\n'
  +replaceOnce(pg,hook,hook.replace(original,'fitPublishedGridNetwork')));

const css=await build({
  entryPoints:[join(source,'app/sichuan-mahjong/home-adapt.css')],
  minify:true,bundle:true,write:false,outfile:'mahjong-layout.css',
});
const mjPath='web/platform-v77/sichuan-mahjong.css';
await emit(mjPath,await read(join(baseline,mjPath))+'\n'+css.outputFiles[0].text);

for (const path of [
  'splendor/app-atelier-v39.mjs','splendor/motion-atelier-v39.mjs',
  'splendor/table-atelier-v39.mjs','splendor/gem-tray.css','splendor/motion-contract.mjs','table-room-client.mjs',
]) {
  const destination=join(target,'web',path);
  await mkdir(dirname(destination),{recursive:true});
  await copyFile(join(source,'public',path),destination);
}
const runtimePath='runtime/tabletop-rooms.mjs';
const marker='  if (room.kind === "splendor") room.presentation = createMotion(oldGame, room.game, id, action, now, room.code + ":" + (room.version + 1));';
const revised=marker.replace(' id, action, now,',' id, action, now + (action.type === "reserveBlind" ? '+BLIND_RESERVE_SYNC_MS+' : 0),');
await emit(runtimePath,replaceOnce(await read(join(baseline,runtimePath)),marker,revised));
