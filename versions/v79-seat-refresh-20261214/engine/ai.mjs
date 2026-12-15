import { LEVELS } from './catalog.mjs';
import { applyAction, actorIds, viewFor } from './game.mjs';
import { chooseAction as basicAction } from './ai-basic.mjs';
import { beginSearch, advanceSearch, searchAction, observationKey, continuationMemory, reusableAction, SEARCH_SCHEMA } from './ai-search.mjs';
export { autoOrg, promotionPaths, candidateActions } from './ai-basic.mjs';
export { SearchAgent } from './ai-search.mjs';
export function chooseAction(observation,id,level='normal',options={}){
 if(!LEVELS[level]?.available)throw new Error('未知 AI 难度');
 return ['easy','normal'].includes(level)?basicAction(observation,id,level):searchAction(observation,id,level,options).action;
}
export function stepBots(g,maxActions=24,{search=null,memory=null,sliceMs=100}={}){
 let state=g,count=0,progress=null,lastStats=null;
 while(count<maxActions&&state.phase!=='finished'){
  const ids=actorIds(state),id=ids.find(id=>state.players.find(p=>p.id===id).ai);if(!id){search=null;break;}
  const p=state.players.find(p=>p.id===id),observation=viewFor(state,id);let action;
  if(['expert','master','professional'].includes(p.ai)){
   const reused=reusableAction(observation,id,p.ai,memory);
   if(reused){action=reused;search=null;lastStats={playerId:id,level:p.ai,nodes:0,computeMs:0,reason:'reused'};}else{
   if(!search||search.id!==id||search.level!==p.ai||search.key!==observationKey(observation,id))search=beginSearch(observation,id,p.ai);
   const step=advanceSearch(observation,search,{maxMs:sliceMs,maxNodes:Math.max(180,Math.round(sliceMs*6))});search=step.job;progress=step.progress;
   if(!step.action)break;action=step.action;lastStats={...progress,reason:search.reason};const nextMemory=continuationMemory(search);if(memory?.schema===SEARCH_SCHEMA&&memory?.id===id&&memory?.round===state.round&&memory?.level===p.ai)nextMemory.entries={...memory.entries,...nextMemory.entries};memory={...nextMemory,entries:Object.fromEntries(Object.entries(nextMemory.entries).slice(-48))};search=null;progress=null;
   }
  }else action=basicAction(observation,id,p.ai);
  // Search never edits reality. This is the single authoritative commit point.
  state=applyAction(state,id,action);count++;
  if(['expert','master','professional'].includes(p.ai))break;
 }
 return{state,count,pending:actorIds(state).some(id=>state.players.find(p=>p.id===id).ai),search,progress,lastStats,memory};
}
