import {gameAtPath} from './lobby-catalog.mjs';

const wordmark=stage=>`<img class="athlete-wordmark-inline" src="/magical-athlete/wordmark-v3/${stage}-wordmark.webp" alt="胡闹运动会" width="1236" height="285">`;
export const athleteWordmarks={lobby:wordmark('lobby'),table:wordmark('table')};

const withRoom = '.pg-setup > .pg-panel:has(.room-join)';
const scenes = {
 'magical-athlete': ['#setup', 'main', '#f9c574', '#182821', '62%', 'play'],
 'exploding-kittens': [withRoom, '.pg-setup', '#f4b17e', '#291a1b', '66%', 'play'],
 'card-chaos': ['.welcome:has(#setup)', '#app', '#e4b3ff', '#21182e', '64%', 'play'],
 werewolf: ['.social-entry', '.social-table', '#bad1fa', '#111b35', '64%', 'night'],
 avalon: ['.social-entry', '.social-table', '#edc074', '#231e32', '64%', 'relic'],
 'cheese-thief': ['.social-entry', '.social-table', '#f7c363', '#211c14', '65%', 'night'],
 werewords: ['.social-entry', '.social-table', '#d5da87', '#192619', '65%', 'night'],
 'food-chain': ['.control-panel:has(.join-row)', '.workspace', '#ffc49b', '#2d1a1d', '62%', 'city'],
 'power-grid': [withRoom, '.pg-setup', '#f7c473', '#151f2d', '65%', 'city'],
 richman: ['.landing:has(#create-form)', '#app', '#f6d988', '#142d29', '65%', 'city'],
 splendor: [withRoom, '.pg-setup', '#a7e5ce', '#152624', '66%', 'relic'],
 'island-trade': ['.it-lobby:has(.room-join)', '.it-page', '#a3e7e4', '#102d36', '65%', 'relic'],
 'guild-workshop': ['.quick-entry', '.eu-page', '#f3c29a', '#2a2019', '67%', 'relic'],
 'valley-rail': ['.quick-entry', '.eu-page', '#d0e9a3', '#203126', '64%', 'city'],
 holdem: ['.th-room-lobby:has(.room-join)', '.th-page', '#ebc28a', '#191b1c', '66%', 'relic'],
 'sichuan-mahjong': ['.quick-entry', '.mj-page', '#b9e5b1', '#1b2d25', '65%', 'relic'],
};

export function gameAtmosphere(id){
 const artId=id==='sports'?'magical-athlete':id;
 const scene=scenes[artId];
 if(!scene)return null;
 const [,,accent,ink,focus]=scene;
 return {accent,ink,focus,art:'/entry-art/v54/'+artId+'.webp'};
}

export function installRoomEntranceTheme(){
 const game=gameAtPath(location.pathname.replace(/^\/magical-athlete(?=\/|$)/,'/sports'));
 const scene=game&&scenes[game.id];
 if(!scene||document.documentElement.dataset.entranceTheme===game.id)return;
 document.documentElement.dataset.entranceTheme=game.id;
 const [selector,shellSelector,accent,ink,focus,style]=scene;
 const atmosphere=gameAtmosphere(game.id);

 const styleURL='/room-entry-theme.css?v=57';
 if(!document.querySelector('link[href="'+styleURL+'"]')){
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href=styleURL;
  document.head.append(sheet);
 }
 const landscape=document.createElement('div');
 landscape.className='game-entry-scene';
 landscape.setAttribute('aria-hidden','true');
 const art=document.createElement('img');
 art.className='game-entry-landscape';
 art.alt='';
 art.decoding='async';
 art.fetchPriority='high';
 landscape.append(art);
 for(let i=0;i<3;i++)landscape.append(document.createElement('i'));
 for(const [key,value] of Object.entries({'entry-accent':accent,'entry-ink':ink,'entry-focus':focus}))document.body.style.setProperty('--'+key,value);

 document.addEventListener('toggle',event=>{
  const target=event.target;
  if(target instanceof HTMLDetailsElement&&target.open&&target.classList.contains('room-join'))target.querySelector('input')?.focus();
 },true);

 const targetRoom=new URLSearchParams(location.search).get('room');
 let restoring=false, restoreTimer=0;
 if(targetRoom){
  try{
   const seats=Object.values(JSON.parse(localStorage.getItem('board-room-hub-sessions-v1')||'{}'));
   restoring=seats.some(seat=>seat.game===game.id&&seat.token&&(seat.number===targetRoom||seat.code===targetRoom));
  }catch{}
 }
 const status=document.createElement('p');
 status.className='game-entry-resuming';status.textContent='正在进入房间';status.setAttribute('role','status');
 function finishRestore(){
  restoring=false;
  clearTimeout(restoreTimer);
  status.remove();
  delete document.body.dataset.entryResuming;
 }
 let active=null,shell=null,path=[];
 function decorate(){
  const panel=document.querySelector(selector);
  const entry=panel&&!panel.closest('[hidden]')?panel:null;
  const existingTitle=entry?.querySelector(':scope > .game-entry-title');
  if(!entry&&active&&restoring)finishRestore();
  if(entry===active&&(!entry||existingTitle))return;
  if(active!==entry){
   active?.removeAttribute('data-entry-panel');
   for(const owned of active?.querySelectorAll(':scope > :is(.game-entry-title,.room-closed-notice)')??[])owned.remove();
   shell?.removeAttribute('data-entry-layout');
   for(const element of path)element.removeAttribute('data-entry-path');
   path=[];
   active=entry;
  }
  if(!entry){landscape.remove();delete document.body.dataset.entryActive;delete document.body.dataset.entryStyle;return;}
  document.body.dataset.entryActive=game.id;
  document.body.dataset.entryStyle=style;
  if(restoring&&!status.isConnected){
   document.body.dataset.entryResuming='';
   document.body.append(status);
   restoreTimer=setTimeout(finishRestore,8000);
  }
  if(!art.hasAttribute('src'))art.src=atmosphere.art;
  if(!landscape.isConnected)document.body.prepend(landscape);
  shell=entry.closest(shellSelector);
  if(shell)shell.dataset.entryLayout='';
  entry.dataset.entryPanel='';
  for(let element=entry.parentElement;element&&element!==document.body;element=element.parentElement){
   if(!path.includes(element)){element.dataset.entryPath='';path.push(element);}
  }
  if(existingTitle)return;
  const title=document.createElement('header');
  title.className='game-entry-title';
  const name=document.createElement('h1');
  if(game.id==='magical-athlete')name.innerHTML=athleteWordmarks.lobby;
  else name.textContent=game.name;
  const playerCount=document.createElement('p');
  playerCount.textContent=game.players;
  title.append(name,playerCount);
  entry.prepend(title);
  if(new URLSearchParams(location.search).has('closed')&&!entry.querySelector('.room-closed-notice')){
   const notice=document.createElement('p');
   notice.className='room-closed-notice';
   notice.setAttribute('role','status');
   notice.textContent='房间已解散';
   title.after(notice);
  }
 }
 decorate();
 const watcher=new MutationObserver(decorate);
 watcher.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
}
