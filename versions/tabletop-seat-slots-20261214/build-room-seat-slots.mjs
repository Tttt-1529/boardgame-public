import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';

const out=process.argv[2];
assert(out,'Usage: node build-room-seat-slots.mjs <isolated output>');
const root=import.meta.dirname;
const files={
 'runtime/room-audience.mjs':'server/room-audience.mjs',
 'runtime/room-membership.mjs':'server/room-membership.mjs',
 'runtime/room-hub.mjs':'server/room-hub.mjs',
 'web/room-audience-ui.mjs':'public/room-audience-ui.mjs',
 'web/room-header.mjs':'public/room-header.mjs',
 'web/room-hub-client.mjs':'public/room-hub-client.mjs',
 'web/room-stage.css':'public/room-stage.css',
};
for(const [path,source] of Object.entries(files)){
 let text=(await readFile(join(root,source),'utf8')).replaceAll('\r\n','\n');
 if(path==='runtime/room-audience.mjs')text=text.replace("'../social/engine.mjs'","'./social/engine.mjs'");
 if(path==='runtime/room-hub.mjs')text=text.replaceAll('../public/','./');
 const file=join(out,path);
 await mkdir(dirname(file),{recursive:true});
 await writeFile(file,text);
}
await writeFile(join(out,'files.json'),JSON.stringify(Object.keys(files),null,2)+'\n');

/* The deployed platform is a composite build. Apply the two waiting-room JSX
   edits to its pinned bundles without rebuilding unrelated game code. */
const platform=process.argv[3];
if(platform){
 const bundles={
  'web/platform-v77/food-chain.js': [
   [/(?:\(0,S.jsx\)\("p",\{className:"muted",children:Ax\[n\]\.description\}\),R\.seats\.some\(_=>_\.aiVersion==="fcm-neural12-trial"\)&&\(0,S.jsx\)\("p",\{className:"notice",children:"(?:\\u[0-9A-F]{4}|[0-9])+?"\}\),)/g,''],
   [/\\u6DFB\\u52A0\\u7535\\u8111\\u5BF9\\u624B/g,'\\u7535\\u8111\\u96BE\\u5EA6'],
  ],
  'web/platform-v77/power-grid.js': [
   [/\\u6BCF\\u6B21\\u52A0\\u4EF7\\u601D\\u8003\\u65F6\\u9650/g,'\\u52A0\\u4EF7\\u4E0E\\u9000\\u51FA\\u65F6\\u9650'],
   [/\(0,S.jsx\)\("p",\{className:"muted",children:"\\u52A0\\u4EF7\\u3001\\u9000\\u51FA\\u9650\\u65F6[^"]+"\}\),/g,''],
   [/\(0,S.jsx\)\("p",\{className:"muted",children:h==="china"\?"[^"]+":h==="north-america"\?"[^"]+":"\\u5FB7\\u56FD\\u7ECF\\u5178\\u73A9\\u6CD5\\u3002"\}\),/g,''],
   [/,Vn=\(0,S.jsxs\)\("div",\{className:"pg-notice",children:\[.*?\]\}\)(?=,\$r=)/g,''],
   [/,Vn(?=,\(0,S.jsx\)\("p"|,\$r\]\}|\]\}\),\$r)/g,'',3],
  ],
 };
 for(const [file,edits] of Object.entries(bundles)){
  let script=await readFile(join(platform,file),'utf8');
  for(const [pattern,replacement,count=1] of edits){
   assert.equal([...script.matchAll(pattern)].length,count,file+' '+pattern);
   script=script.replace(pattern,()=>replacement);
  }
  await mkdir(dirname(join(out,file)),{recursive:true});
  await writeFile(join(out,file),script);
 }
 await writeFile(join(out,'files.json'),JSON.stringify([...Object.keys(files),...Object.keys(bundles)],null,2)+'\n');
}
