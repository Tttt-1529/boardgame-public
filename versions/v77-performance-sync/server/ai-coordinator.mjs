import { actorIds, applyAction, viewFor } from '../engine/game.mjs';
import { observationKey, SEARCH_SCHEMA } from '../engine/ai-search.mjs';
import { kitchenActions } from '../engine/ai-kitchen.mjs';
import { planningTargets, decisionObservation, decisionKey, computeAITask } from '../engine/ai-parallel.mjs';
import {replayFrame} from './replay.mjs';
import {roomPlannerRevision,computeRoomAITask} from './fcm-neural12-trial.mjs';

export function aiTaskViews(room){
 return planningTargets(room.game).map(({id,speculative})=>{
  const record=room.aiJobs?.[id],fresh=record?.sourceVersion===room.version;
  return {playerId:id,speculative,ready:false,...(fresh&&!record?.speculative?record?.progress??{}:{percent:0})};
 });
}
export async function beginAITask(store,code,id){
 const room=await store.read(code),target=planningTargets(room?.game).find(t=>!id||t.id===id);if(!target)return null;
 id=target.id;const record=room.aiJobs?.[id]?.speculative?null:room.aiJobs?.[id];
 const token=crypto.randomUUID();if(!await store.claimAI(code,id,room.version,token,Date.now()+30000))return null;
 const player=room.game.players.find(p=>p.id===id),plannerRevision=roomPlannerRevision(room,id);
 const compatibleRecord=plannerRevision==='fcm-neural12-trial'&&record?.plannerRevision!==plannerRevision?null:record;
 const observation=decisionObservation(room.game,id),legacy=room.aiSearch;
 const legacySearch=legacy?.id===id&&legacy.level===player.ai&&legacy.schema===SEARCH_SCHEMA&&legacy.key===observationKey(viewFor(room.game,id),id)
  ?{...legacy,key:observationKey(observation,id)}:null;
 return {code,id,token,level:player.ai,wholeTurn:room.game.phase==='work',speculative:target.speculative,version:room.version,observation,record:compatibleRecord,plannerRevision,
  memory:plannerRevision==='fcm-neural12-trial'?compatibleRecord?.memory??null:room.aiMemory?.id===id?room.aiMemory:null,legacySearch:plannerRevision==='fcm-neural12-trial'?null:legacySearch};
}
export async function finishAITask(store,task,record){
 const {code,id,token}=task;
 // Independent results merge into the latest state; a game version race retries
 // only after validating the entire observation, never merely action legality.
 for(let tries=0;tries<4;tries++){
  const room=await store.read(code);if(room?.aiJobs?.[id]?.lease!==token)return {committed:false};
  if(roomPlannerRevision(room,id)!==(record.plannerRevision??'legacy')){await store.writeAI(code,id,token,{sourceVersion:-1,done:false});return {committed:false};}
  // Old clients/workers may still return forecasts after a rolling deployment.
  if(task.speculative||record.speculative||!planningTargets(room.game).some(t=>t.id===id)){
   await store.writeAI(code,id,token,{sourceVersion:-1,done:false});return {committed:false};
  }
  const current=actorIds(room.game).includes(id),same=record.key===decisionKey(decisionObservation(room.game,id));
  // Even an old worker's exact-state cached pass must obey the current AI policy.
  if(current&&same&&record.action?.type==='next'&&kitchenActions(room.game,id)){
   await store.writeAI(code,id,token,{sourceVersion:-1,done:false,memory:record.memory});return {committed:false};
  }
  if((record.actions||record.action)&&current&&same){
   let game=room.game;const replayPending=[];
   if(record.actions){
    // Validate the complete sequence on a private copy, then commit atomically.
    // Never cross into another player or automatic dinner/marketing resolution.
    try{
     if(!record.done||!record.actions.length||game.phase!=='work')throw new Error('Incomplete work plan');
     for(const action of record.actions){
      if(game.phase!=='work'||game.order[game.workPlayer]!==id||game.round!==room.game.round)throw new Error('Plan crossed player boundary');
      if(action.type==='next'&&kitchenActions(game,id))throw new Error('Plan skipped kitchen production');
      const before=game;game=applyAction(game,id,action);replayPending.push(replayFrame(room,before,game,id,action));
     }
     if(game.phase==='work'&&game.order[game.workPlayer]===id)throw new Error('Incomplete work plan');
    }catch{
     await store.writeAI(code,id,token,{sourceVersion:-1,done:false});return {committed:false};
    }
   }else{const before=game;game=applyAction(game,id,record.action);replayPending.push(replayFrame(room,before,game,id,record.action));}
   const next={...room,game,replayPending,version:room.version+1,aiSearch:null,aiThinking:null};
   next.aiPending=actorIds(next.game).some(id=>next.game.players.find(p=>p.id===id)?.ai);
   next.lastAIStats={...record.progress,reason:record.reason??'direct'};
   if(await store.commitAI(next,room.version,id,token,record))return {committed:true};
  }else{
   await store.writeAI(code,id,token,record);return {committed:false};
  }
 }
 await store.writeAI(code,id,token,record);return {committed:false};
}
export async function runAITick(store,code,id,options){
 const task=await beginAITask(store,code,id);if(!task)return;
 try{return await finishAITask(store,task,computeRoomAITask(task,options));}
 catch(error){await store.writeAI(code,task.id,task.token,{sourceVersion:-1,error:true});throw error;}
}
