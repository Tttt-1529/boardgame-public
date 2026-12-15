const root='/social-art/werewords-wordmarks-v1/';
const targets={
 entry:'body[data-entry-active="werewords"] .game-entry-title h1',
 waiting:'.waiting-room[data-waiting-game="werewords"] .waiting-hero h1',
};
const match='.social-werewords .social-seats';
const table='.room-hub-toolbar .room-header-name,.social-werewords .social-hero h1';

export function installWerewordsWordmarks(){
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
   if(title&&decoded.has(stage))title.dataset.werewordsWordmark=stage;
  }
  const playing=document.querySelector(match);
  for(const title of document.querySelectorAll(table)){
   if(title.textContent.trim()!=='狼人真言')continue;
   if(playing&&decoded.has('table'))title.dataset.werewordsWordmark='table';
   else delete title.dataset.werewordsWordmark;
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