
export function installLobbyDesign(){
 let frame=0;

 function update(){
  frame=0;
  const lobby=document.querySelector('.modern-game-lobby');
  if(!lobby)return;
  if(!document.querySelector('.lobby-story-canvas')){
   const backdrop=document.createElement('div');
   backdrop.className='lobby-story-canvas';
   backdrop.setAttribute('aria-hidden','true');
   document.body.prepend(backdrop);
  }

  const library=lobby.querySelector('.library-section');
  const intro=lobby.querySelector('.lobby-headline>div');
  if(!library||!intro||intro.querySelector('.lobby-lead-link'))return;

  library.id='game-library';
  const link=document.createElement('a');
  link.className='lobby-lead-link';
  link.href='#game-library';
  link.textContent='浏览游戏';
  intro.append(link);
 }

 function schedule(){
  if(!frame)frame=requestAnimationFrame(update);
 }

 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 update();
}
