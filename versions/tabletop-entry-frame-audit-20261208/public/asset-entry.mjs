import {gameAtmosphere} from './room-entry-theme.mjs';
import {splendorArt,powerArt} from './table-art-manifest.mjs';

const themes={
 splendor:{name:'璀璨宝石',images:splendorArt},
 'exploding-kittens':{name:'拆弹猫',images:['/tabletop-v391/static/exploding-kittens/deck-back.svg'],
  modules:['/tabletop-v391/static/exploding-kittens/illustrations.mjs']},
 'food-chain':{name:'快餐连锁大亨',images:['/lobby-art/game-covers-v1.webp']},
 'power-grid':{name:'电力公司',images:powerArt},
};

function element(tag,text='',className=''){
 const node=document.createElement(tag);node.textContent=text;node.className=className;return node;
}
const prepared=new Map();
export function preparedGameArt(path){
 try{return window.top.boardPreparedGameArt?.(path)??path;}
 catch{return path;}
}
window.boardPreparedGameArt=path=>prepared.get(path)?.url??path;

async function prepareImage(path,signal,priority='auto'){
 if(prepared.has(path))return prepared.get(path);
 const response=await fetch(path,{signal,priority});
 if(!response.ok)throw Error('素材请求失败');
 const url=URL.createObjectURL(await response.blob()),image=new Image();
 try{
  image.src=url;
  await image.decode();
  const entry={url,image};prepared.set(path,entry);return entry;
 }catch(error){URL.revokeObjectURL(url);throw error;}
}

export function installAssetEntry(){
 if(window.top!==window)return;
 const root=document.documentElement,kind=location.pathname.replace(/^\/|\/$/g,''),theme=themes[kind];
 if(!theme||!root.hasAttribute('data-asset-entry'))return;
 const atmosphere=gameAtmosphere(kind);
 const screen=element('main','','asset-entry'),artwork=element('img','','asset-entry-art'),box=element('section');
 artwork.alt='';screen.dataset.gameTheme=kind;
 screen.style.setProperty('--entry-color',atmosphere.accent);
 screen.style.setProperty('--entry-dark',atmosphere.ink);
 screen.style.setProperty('--entry-focus',atmosphere.focus);
 const h1=element('h1'),titleArt=element('img','','loading-wordmark-art');
 const titleSource={
  splendor:'/wordmarks/loading-v1/splendor.webp',
  'power-grid':'/wordmarks/loading-v1/power-grid.webp',
  'food-chain':'/food-chain-art/wordmarks-v1/loading.webp',
  'exploding-kittens':'/exploding-kittens/wordmarks-v1/loading.webp',
 }[kind];
 titleArt.alt=theme.name;
 const line=element('div','','asset-progress'),label=element('span','加载素材'),number=element('output','0%');
 const bar=element('progress');bar.setAttribute('aria-label','素材加载进度');
 const status=element('div','','asset-entry-status');
 line.append(label,number,bar);box.append(h1,line,status);screen.append(artwork,box);
 document.body.prepend(screen);
 function release(){screen.remove();root.removeAttribute('data-asset-entry');}
 async function load(){
  const signal=AbortSignal.timeout(14000);
  const opening=[atmosphere.art,titleSource],modules=theme.modules??[];
  const paths=theme.images;
  const total=opening.length+paths.length+modules.length;
  bar.max=total;bar.value=0;number.value='0%';status.replaceChildren();
  let done=0,failures=0,next=0;
  function progress(){bar.value=++done;number.value=Math.floor(done/total*100)+'%';}
  const splash=Promise.allSettled(opening.map(async path=>{
   try{return await prepareImage(path,signal,'high');}finally{progress();}
  })).then(([canvas,title])=>{
   failures+=Number(canvas.status==='rejected')+Number(title.status==='rejected');
   if(canvas.status==='fulfilled')artwork.src=canvas.value.url;
   if(title.status==='fulfilled'){
    titleArt.src=title.value.url;
    h1.replaceChildren(titleArt);
   }else h1.textContent=theme.name;
  });
  const tasks=[
   ...paths.map(path=>()=>prepareImage(path,signal)),
   ...modules.map(path=>()=>import(path)),
  ];
  await Promise.all([splash,...Array.from({length:Math.min(8,tasks.length)},async()=>{
   while(next<tasks.length){
    const task=tasks[next++];
    try{await task();}catch{failures++;}finally{progress();}
   }
  })]);
  if(!failures){requestAnimationFrame(()=>requestAnimationFrame(release));return;}
  bar.value=total-failures;number.value=Math.floor(bar.value/total*100)+'%';
  const retry=element('button','重试'),continueButton=element('button','继续进入');
  retry.type=continueButton.type='button';
  retry.onclick=()=>void load();continueButton.onclick=release;
  status.append(element('p','部分素材加载失败'),retry,continueButton);
 }
 void load();
}

installAssetEntry();
