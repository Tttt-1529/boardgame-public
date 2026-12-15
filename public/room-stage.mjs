import {installRoomEntranceTheme} from './room-entry-theme.mjs';

const decorativeLabels=new Set([
 '历史记录','房间历史','对局记录','比赛记录','查看历史','查看历史记录',
 '历史对局','复盘','查看复盘','反馈','提交反馈','反馈建议','问题反馈','意见反馈','复制本局反馈摘要',
]);

export function installRoomStage(){
 if(document.documentElement.dataset.roomStage)return;
 document.documentElement.dataset.roomStage='true';
 if(window.top===window)installRoomEntranceTheme();
 if(/^\/(?:power-grid\/?|power-grid-studio\/v40\/index\.html)$/.test(location.pathname)){
  import('./power-grid-studio/stage-wordmarks-v1/stage-wordmarks.mjs').then(({installPowerGridWordmarks})=>installPowerGridWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/splendor(?:\/?|\/table\.html)$/.test(location.pathname)){
  import('./splendor/stage-wordmarks-v1/stage-wordmarks.mjs').then(({installSplendorWordmarks})=>installSplendorWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/werewords\/?$/.test(location.pathname)){
  import('./social-art/werewords-wordmarks-v1/stage-wordmarks.mjs').then(({installWerewordsWordmarks})=>installWerewordsWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/avalon\/?$/.test(location.pathname)){
  import('./social-art/avalon-wordmarks-v1/stage-wordmarks.mjs').then(({installAvalonWordmarks})=>installAvalonWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/cheese-thief\/?$/.test(location.pathname)){
  import('./social-art/cheese-thief-wordmarks-v1/stage-wordmarks.mjs').then(({installCheeseThiefWordmarks})=>installCheeseThiefWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/werewolf\/?$/.test(location.pathname)){
  import('./social-art/werewolf-wordmarks-v1/stage-wordmarks.mjs').then(({installWerewolfWordmarks})=>installWerewolfWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/food-chain\/?$/.test(location.pathname)){
  import('./food-chain-art/wordmarks-v1/stage-wordmarks.mjs').then(({installFoodChainWordmarks})=>installFoodChainWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/exploding-kittens\/?$/.test(location.pathname)){
  import('./exploding-kittens/wordmarks-v1/stage-wordmarks.mjs').then(({installKittensWordmarks})=>installKittensWordmarks()).catch(()=>{});
 }
 if(window.top===window&&/^\/holdem\/?$/.test(location.pathname)){
  import('./holdem-art/wordmarks-v1/stage-wordmarks.mjs').then(({installHoldemWordmarks})=>installHoldemWordmarks()).catch(()=>{});
 }
 if(window.top===window&&location.pathname==='/'){
  import('./site-design-v1/lobby.mjs').then(({installLobbyDesign})=>installLobbyDesign()).catch(()=>{});
 }
 const inspect=element=>{
  if(!element)return;
  const controls=element.matches?.('summary,button,a')?[element]:[];
  controls.push(...element.querySelectorAll?.('summary,button,a')??[]);
  for(const control of controls){
   const label=(control.getAttribute('aria-label')??control.textContent).trim().replace(/\s+/g,'');
   if(!decorativeLabels.has(label))continue;
   const block=control.matches('summary')?control.closest('details'):control;
   block?.setAttribute('data-room-omit','');
  }
 };
 inspect(document.body);
 new MutationObserver(changes=>{
  for(const change of changes){
   if(change.type==='characterData')inspect(change.target.parentElement);
   else for(const node of change.addedNodes){
    if(node.nodeType===1)inspect(node);
    if(node.nodeType===3)inspect(node.parentElement);
   }
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true});
}
