
const root='/food-chain-art/wordmarks-v1/';
const roomTitle='快餐连锁';
const targets={
 entry:'body[data-entry-active="food-chain"] .game-entry-title h1',
 waiting:'.waiting-room[data-waiting-game="food-chain"] .waiting-hero h1',
};

export function installFoodChainWordmarks(){
 const style=document.createElement('link');
 style.rel='stylesheet';
 style.href=root+'wordmarks.css';
 document.head.append(style);

 const ready=new Set();
 let scheduled=0;

 function decorate(){
  scheduled=0;
  for(const [stage,selector] of Object.entries(targets)){
   const heading=document.querySelector(selector);
   if(heading&&ready.has(stage))heading.dataset.foodChainWordmark=stage;
  }

  const heading=document.querySelector('.room-hub-toolbar .room-header-name');
  if(heading?.textContent.trim()!==roomTitle)return;
  const map=document.querySelector('.fcm-living-map');
  const inGame=map?.getClientRects().length&&!document.querySelector(targets.waiting);
  if(inGame&&ready.has('table'))heading.dataset.foodChainWordmark='table';
  else delete heading.dataset.foodChainWordmark;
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
