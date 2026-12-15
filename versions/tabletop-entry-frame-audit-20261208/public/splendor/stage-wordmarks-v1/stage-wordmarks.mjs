const folder='/splendor/stage-wordmarks-v1/';
const entry='body[data-entry-active="splendor"] .game-entry-title h1';
const waiting='.waiting-room[data-waiting-game="splendor"] .waiting-hero h1';
const toolbar='.room-hub-toolbar .room-header-name';
const standaloneTitle='body > .topbar .brand small';

export function installSplendorWordmarks(){
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';
 sheet.href=folder+'wordmarks.css';
 document.head.append(sheet);

 const standalone=location.pathname==='/splendor/table.html';
 const ready=new Set();
 let frame=0;

 function apply(selector,stage){
  if(!ready.has(stage))return;
  for(const node of document.querySelectorAll(selector))node.dataset.splendorWordmark=stage;
 }

 function paint(){
  frame=0;
  apply(entry,'entry');
  apply(waiting,'waiting');
  if(standalone)apply(standaloneTitle,'table');
  if(standalone||document.querySelector('.table-game-shell.splendor iframe.table-game-frame')){
   apply(toolbar,'table');
  }else{
   for(const name of document.querySelectorAll(toolbar+'[data-splendor-wordmark]'))delete name.dataset.splendorWordmark;
  }
 }

 function schedule(){
  if(!frame)frame=requestAnimationFrame(paint);
 }

 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true});
 for(const stage of ['entry','waiting','table']){
  const image=new Image();
  image.src=folder+stage+'.webp';
  image.decode().then(()=>{ready.add(stage);schedule();}).catch(()=>{});
 }
}