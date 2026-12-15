
const root='/holdem-art/wordmarks-v1/';
const targets={
 entry:'body[data-entry-active="holdem"] .game-entry-title h1',
 waiting:'.waiting-room[data-waiting-game="holdem"] .waiting-hero h1',
};

export function installHoldemWordmarks(){
 const style=document.createElement('link');
 style.rel='stylesheet';
 style.href=root+'wordmarks.css';
 document.head.append(style);

 const ready=new Set();
 let scheduled=0;

 function decorate(){
  scheduled=0;
  for(const [stage,selector] of Object.entries(targets)){
   const title=document.querySelector(selector);
   if(title&&ready.has(stage))title.dataset.holdemWordmark=stage;
  }
  const title=document.querySelector('.room-hub-toolbar .room-header-name');
  if(title?.textContent.trim()!=='德州扑克')return;
  const table=document.querySelector('.th-table.presence-table');
  const inGame=table?.getClientRects().length&&!document.querySelector(targets.waiting);
  if(inGame&&ready.has('table'))title.dataset.holdemWordmark='table';
  else delete title.dataset.holdemWordmark;
 }

 function schedule(){
  if(!scheduled)scheduled=requestAnimationFrame(decorate);
 }

 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
 for(const stage of ['entry','waiting','table']){
  const art=new Image();
  art.src=root+stage+'.webp';
  art.decode().then(()=>{
   ready.add(stage);
   schedule();
  }).catch(()=>{});
 }
}
