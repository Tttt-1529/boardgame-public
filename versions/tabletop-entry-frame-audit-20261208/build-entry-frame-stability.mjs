import assert from 'node:assert/strict';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve,sep} from 'node:path';
import {execFileSync} from 'node:child_process';

const [baseline,candidate,dependencies]=process.argv.slice(2);
assert(baseline&&candidate&&dependencies,'node build-entry-frame-stability.mjs <发布基线> <隔离副本> <依赖目录>');
const from=resolve(baseline,'web'),to=resolve(candidate,'web');
assert(from!==to&&!to.startsWith(from+sep)&&!from.startsWith(to+sep));
const routes=[
 'index.html','tabletop-v391/tabletop-v391/index.html','power-grid-studio/v40/index.html',
 'social-rooms-v25/index.html','sports/index.html','magical-athlete/index.html','sports/original.html',
 'card-chaos/index.html','richman/index.html',
];
const symbols=['avalon','cheese-thief','werewolf','werewords'];
const assets=[
 'asset-entry.mjs','asset-entry.css','room-entry-theme.mjs','room-entry-theme.css','room-waiting.css','room-stage.mjs',
 ...symbols.map(kind=>'social-art/'+kind+'-wordmarks-v1/stage-wordmarks.mjs'),
];
const cssLink='<link rel="stylesheet" href="/room-entry-theme.css?v=57">';
const stylesLoaded="const styled=new Promise(resolve=>{css.onload=css.onerror=resolve});document.head.append(css);await styled;await import(";
const titleReady=' onload="this.decode().catch(()=>{}).finally(()=>{this.dataset.titleReady=\'1\'})" onerror="this.dataset.titleReady=\'1\'"';
for (const path of routes) {
 let html=await readFile(join(from,path),'utf8');
 assert(html.includes('data-room-waiting-style'),path);
 if(!html.includes(cssLink))html=html.replace(/<head(?:\s[^>]*)?>/i,head=>head+cssLink);
 html=html.replace('document.head.append(css);await import(',stylesLoaded);
 if (path==='sports/index.html'||path==='magical-athlete/index.html') {
  assert(html.includes('race-wordmark.webp'),path);
  if(!html.includes('data-title-ready')&&!html.includes('dataset.titleReady'))
   html=html.replace(/(<img\b[^>]*class="athlete-title-art"[^>]*)(>)/,(_,img,end)=>img+titleReady+end);
 }
 await mkdir(dirname(join(to,path)),{recursive:true});
 await writeFile(join(to,path),html);
}
for (const path of assets) {
 await mkdir(dirname(join(to,path)),{recursive:true});
 await copyFile(join(import.meta.dirname,'public',path),join(to,path));
}
execFileSync(process.execPath,[join(import.meta.dirname,'build-social-words.mjs'),resolve(baseline),resolve(candidate),resolve(dependencies),'--frontend-only'],{stdio:'inherit'});
console.log(JSON.stringify({entryPages:routes,webAssets:[...assets,'social-rooms-v44/social.js','social-rooms-v44/social.css']}));