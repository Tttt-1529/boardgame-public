
const root='/exploding-kittens/wordmarks-v1/';
const tableFrame='iframe[src*="/exploding-kittens/table.html"]';
const selectors={
 entry:'body[data-entry-active="exploding-kittens"] .game-entry-title h1',
 waiting:'.waiting-room[data-waiting-game="exploding-kittens"] .waiting-hero h1',
};

export function installKittensWordmarks(){
 const style=document.createElement('link');
 style.rel='stylesheet';
 style.href=root+'wordmarks.css';
 document.head.append(style);

 const ready=new Set();
 let scheduled=0;

 function decorate(){
  scheduled=0;
  for(const [stage,selector] of Object.entries(selectors)){
   const title=document.querySelector(selector);
   if(title&&ready.has(stage))title.dataset.kittensWordmark=stage;
  }
  const title=document.querySelector('.room-hub-toolbar .room-header-name');
  if(title?.textContent.trim()!=='拆弹猫')return;
  const table=document.querySelector(tableFrame);
  if(table?.getClientRects().length&&!document.querySelector(selectors.waiting)&&ready.has('table')){
   title.dataset.kittensWordmark='table';
  }else delete title.dataset.kittensWordmark;
 }

 function schedule(){
  if(!scheduled)scheduled=requestAnimationFrame(decorate);
 }

 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','src']});
 for(const stage of ['entry','waiting','table']){
  const art=new Image();
  art.src=root+stage+'.webp';
  art.decode().then(()=>{
   ready.add(stage);
   schedule();
  }).catch(()=>{});
 }
}
