const root='/social-art/avalon-wordmarks-v1/';
const targets={
 entry:'body[data-entry-active="avalon"] .game-entry-title h1',
 waiting:'.waiting-room[data-waiting-game="avalon"] .waiting-hero h1',
};
const match='.social-avalon .social-seats';
const table='.room-hub-toolbar .room-header-name,.social-avalon .social-hero h1';

export function installAvalonWordmarks(){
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
   if(title&&decoded.has(stage))title.dataset.avalonWordmark=stage;
  }
  const playing=document.querySelector(match);
  for(const title of document.querySelectorAll(table)){
   if(title.textContent.trim()!=='阿瓦隆')continue;
   if(playing&&decoded.has('table'))title.dataset.avalonWordmark='table';
   else delete title.dataset.avalonWordmark;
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