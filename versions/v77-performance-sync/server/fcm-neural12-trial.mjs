import {computeAITask as legacyTask} from '../engine/ai-parallel.mjs';
import {computeAITask as qualifiedBaseTask} from '../engine/fcm12-qualified/engine/ai-parallel.mjs';
import {computeQualifiedOfflineWorkTurn} from '../engine/fcm12-qualified/runtime-entry.mjs';
import {policy} from '../engine/fcm12-qualified/public-work-alternatives.mjs';
export const trialRevision='fcm-neural12-trial';
export function roomPlannerRevision(room,id){return room?.fcmAITrial===12&&room.game?.players.find(p=>p.id===id)?.ai==='professional'&&room.seats?.find(p=>p.id===id)?.aiVersion===trialRevision?trialRevision:'legacy';}
// Version routing belongs to the server. The planner still receives only its
// filtered actor observation and the exact independently accepted fixed model.
export function computeRoomAITask(task,options={}){
 if(task.plannerRevision!==trialRevision)return legacyTask(task,options);
 if(task.level!=='professional'||task.speculative)throw Error('Invalid neural12 trial task');
 const view=task.observation;
 const reserveVisible=view.breaks>0||view.players.find(p=>p.id===task.id)?.milestones?.cash20!==undefined;
 if(['token','tokenHash','receipts','aiJobs','futureDeck','futureState'].some(k=>Object.hasOwn(view,k))||(!reserveVisible&&view.players.some(p=>p.id!==task.id&&p.reserve!==undefined&&p.reserve!==null)))throw Error('Filtered actor information required');
 const settings={...options,maxMs:options.maxMs??180,searchOptions:{...policy,valueModel:null}};
 let result;
 if(task.observation.phase==='work'){
  if(!task.wholeTurn)throw Error('Complete own neural12 work turn required');
  result=computeQualifiedOfflineWorkTurn(task,settings);
 }else result=qualifiedBaseTask(task,settings);
 return {...result,plannerRevision:trialRevision,progress:{...result.progress,plannerGeneration:12,trial:true}};
}
