import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';

const [baseArg,candidateArg]=process.argv.slice(2);
assert(baseArg&&candidateArg,'需要已验收基线与独立候选目录');
const from=resolve(baseArg,'web'),to=resolve(candidateArg,'web'),source=join(import.meta.dirname,'public');
assert(from!==to);
const boot='<script>if(window===window.top&&/^\\/(splendor|exploding-kittens|food-chain|power-grid)\\/?$/.test(location.pathname)){document.documentElement.setAttribute("data-asset-entry","");setTimeout(()=>{if(!document.querySelector(".asset-entry"))document.documentElement.removeAttribute("data-asset-entry")},4500)}</script>';
const common=[
 '<link rel="stylesheet" href="/room-waiting.css?v=55" data-room-waiting-style>',
 '<link rel="stylesheet" href="/room-stage.css">',
 '<link rel="stylesheet" href="/crafted-wordmarks.css">',
];
const prepared=[
 boot,'<link rel="stylesheet" href="/asset-entry.css">',
 '<script type="module" src="/asset-entry.mjs"></script>',
];
const titleArt='/magical-athlete/wordmark-v3/race-wordmark.webp';
const tableTitleArt='/magical-athlete/wordmark-v3/table-wordmark.webp';
const lobbyTitleArt='/magical-athlete/wordmark-v3/lobby-wordmark.webp';
const equipment=['white','blue','green','red','black','gold'].map(color=>'splendor/gems-v2/'+color+'.webp');
const gridFuels=['coal','oil','garbage','uranium'].map(fuel=>'power-grid-studio/resources-v1/'+fuel+'.webp');
const roots=[
 'index.html','tabletop-v391/tabletop-v391/index.html','power-grid-studio/v40/index.html',
 'social-rooms-v25/index.html','sports/index.html','sports/original.html','magical-athlete/index.html',
 'splendor/table.html','tabletop-v391/static/exploding-kittens/table.html','exploding-kittens/table.html',
 'card-chaos/index.html','richman/index.html',
];
for(const root of roots){
 let input=await fs.readFile(join(from,root),'utf8');
 if(root==='sports/index.html'||root==='magical-athlete/index.html'){
  const title=/<h2 id="draft-load-title">.*?<\/h2>/s;
  assert(title.test(input),root+'缺少加载标题');
  const gameTitle=/<header class="bar">([^\n]*?)<h1>.*?<\/h1>/;
  assert(gameTitle.test(input),root+'缺少游戏标题');
  input=input.replace(gameTitle,(_,prefix)=>'<header class="bar">'+prefix+'<h1><img class="athlete-wordmark-inline" src="'+tableTitleArt+'" alt="胡闹运动会" width="1236" height="285"></h1>');
  input=input.replace(title,'<h2 id="draft-load-title"><img class="athlete-title-art" src="'+titleArt+'" alt="胡闹运动会" width="1236" height="285" fetchpriority="high"></h2>');
 }
 const mods=/^(?:index\.html|tabletop-v391\/tabletop-v391\/index\.html|power-grid-studio\/v40\/index\.html)$/.test(root)?prepared:[];
 const trays=root==='splendor/table.html'?['<link rel="stylesheet" href="/splendor/gem-tray.css">']:[];
 assert(/<head(?:\s[^>]*)?>/i.test(input),root);
 const includes=[...mods,...common,...trays].join('');
 const path=join(to,root);
 await fs.mkdir(dirname(path),{recursive:true});
 await fs.writeFile(path,input.replace(/<head(?:\s[^>]*)?>/i,head=>head+includes));
}
const modules=[
 'wordmarks/loading-v1/splendor.webp','wordmarks/loading-v1/power-grid.webp',...gridFuels,
 ...['stage-wordmarks.mjs','wordmarks.css','entry.webp','waiting.webp','table.webp'].map(file=>'power-grid-studio/stage-wordmarks-v1/'+file),
 'asset-entry.mjs','asset-entry.css','crafted-wordmarks.css','room-entry-theme.mjs','room-waiting.mjs','room-header.mjs','room-stage.mjs','room-stage.css','tabletop-responsive.css',
 'room-hub-client.mjs','room-audience-ui.mjs','room-audience.css','table-chat-theme.mjs','table-chat.css',
 ...['stage-wordmarks.mjs','wordmarks.css','entry.webp','waiting.webp','table.webp'].map(file=>'splendor/stage-wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','loading.webp','entry.webp','waiting.webp','table.webp'].map(file=>'social-art/werewords-wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','loading.webp','entry.webp','waiting.webp','table.webp'].map(file=>'social-art/avalon-wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','loading.webp','entry.webp','waiting.webp','table.webp'].map(file=>'social-art/cheese-thief-wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','loading.webp','entry.webp','waiting.webp','table.webp'].map(file=>'social-art/werewolf-wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','loading.webp','entry.webp','waiting.webp','table.webp'].map(file=>'food-chain-art/wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','loading.webp','entry.webp','waiting.webp','table.webp'].map(file=>'exploding-kittens/wordmarks-v1/'+file),
 ...['stage-wordmarks.mjs','wordmarks.css','entry.webp','waiting.webp','table.webp'].map(file=>'holdem-art/wordmarks-v1/'+file),
 ...['platform.css','lobby.mjs','tabletop-hero.webp','tabletop-hero-mobile.webp','lobby-story-canvas.webp','lobby-story-canvas-mobile.webp'].map(file=>'site-design-v1/'+file),
 'splendor/table-atelier-v39.mjs','splendor/tokens.mjs','splendor/gem-tray.css',
 'splendor/art-atelier-v39.mjs','splendor/noble-art-atelier-v39.mjs',
 ...[titleArt,lobbyTitleArt,tableTitleArt].map(path=>path.slice(1)),...equipment,
];
for(const file of modules){
 const path=join(to,file);
 await fs.mkdir(dirname(path),{recursive:true});
 await fs.copyFile(join(source,file),path);
}
for(const directory of ['exploding-kittens','tabletop-v391/static/exploding-kittens']){
 await fs.mkdir(join(to,directory),{recursive:true});
 for(const file of ['tableplay.css','table-extras.mjs'])await fs.copyFile(join(source,'exploding-kittens',file),join(to,directory,file));
}
async function artwork(folder){
 const files=await fs.readdir(join(from,folder),{recursive:true});
 return files.filter(path=>path.endsWith('.webp')).sort().map(file=>'/'+join(folder,file).replaceAll('\\','/'));
}
const splendorArt=[...equipment.map(path=>'/'+path),...await artwork('splendor/illustrations')];
const powerArt=[...gridFuels.map(path=>'/'+path),...await artwork('power-grid-studio/plants'),...await artwork('power-grid-studio/club-crests')];
assert(splendorArt.length>=100&&powerArt.length>40);
await fs.writeFile(join(to,'table-art-manifest.mjs'),`export const splendorArt=${JSON.stringify(splendorArt)};\nexport const powerArt=${JSON.stringify(powerArt)};\n`);
console.log(JSON.stringify({roots:roots.length,splendor:splendorArt.length,powerGrid:powerArt.length}));
