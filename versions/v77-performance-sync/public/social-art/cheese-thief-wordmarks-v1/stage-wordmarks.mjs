const root='/social-art/cheese-thief-wordmarks-v1/';
const targets={
 entry:'body[data-entry-active="cheese-thief"] .game-entry-title h1',
 waiting:'.waiting-room[data-waiting-game="cheese-thief"] .waiting-hero h1',
};
const match='.social-cheese-thief .social-seats';
const table='.room-hub-toolbar .room-header-name,.social-cheese-thief .social-hero h1';

export function installCheeseThiefWordmarks(){
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';
 sheet.href=root+'wordmarks.css';
 document.head.append(sheet);
 const decoded=new Set();
 let scheduled=0;

 function decorate(){
  scheduled=0;
  for(const [stage,selector] of Object.entries(targets)){
   const title=document.querySelector(selector);
   if(title&&decoded.has(stage))title.dataset.cheeseThiefWordmark=stage;
  }
  const playing=document.querySelector(match);
  for(const title of document.querySelectorAll(table)){
   if(title.textContent.trim()!=='奶酪大盗')continue;
   if(playing&&decoded.has('table'))title.dataset.cheeseThiefWordmark='table';
   else delete title.dataset.cheeseThiefWordmark;
  }
 }

 function schedule(){
  if(!scheduled)scheduled=requestAnimationFrame(decorate);
 }

 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true});
 for(const stage of ['entry','waiting','table']){
  const glyphs=new Image();
  glyphs.src=root+stage+'.webp';
  glyphs.decode().then(()=>{decoded.add(stage);schedule();}).catch(()=>{});
 }
}