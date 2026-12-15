const folder='/power-grid-studio/stage-wordmarks-v1/';
const entryTitle='body[data-entry-active=power-grid] .game-entry-title h1';
const waitingTitle='.waiting-room[data-waiting-game="power-grid"] .waiting-hero h1';
const toolbarTitle='.room-hub-toolbar .room-header-name';
const gameTitle='.pg-studio > .pg-header h1';

export function installPowerGridWordmarks(){
 const css=document.createElement('link');
 css.rel='stylesheet';
 css.href=folder+'wordmarks.css';
 document.head.append(css);

 const ready=new Set();
 let queued=false;
 function sync(){
  queued=false;
  const entry=document.querySelector(entryTitle);
  if(entry&&ready.has('entry'))entry.dataset.gridWordmark='entry';
  const waiting=document.querySelector(waitingTitle);
  if(waiting&&ready.has('waiting'))waiting.dataset.gridWordmark='waiting';
  const playing=document.querySelector('.pg-studio .pg-workspace');
  for(const heading of document.querySelectorAll(toolbarTitle+','+gameTitle)){
   if(heading.textContent.trim()!=='电力公司')continue;
   if(playing&&ready.has('table'))heading.dataset.gridWordmark='table';
   else delete heading.dataset.gridWordmark;
  }
 }
 function schedule(){
  if(queued)return;
  queued=true;
  requestAnimationFrame(sync);
 }
 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true});
 for(const kind of ['entry','waiting','table']){
  const image=new Image();
  image.src=folder+kind+'.webp';
  image.decode().then(()=>{ready.add(kind);schedule();}).catch(()=>{});
 }
 schedule();
}