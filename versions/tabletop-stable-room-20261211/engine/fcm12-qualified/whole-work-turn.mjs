// R&D adapter around the immutable qualified9 planner. The original cursor owns
// ONE clock, native applyAction and own-turn scope, including model scoring time.
import {scorePublicFirstWorkPair} from './public-pair-score.mjs';import {assertPairModel} from './pair-credit-model.mjs';
import {computeWorkPlan} from './engine/ai-work-plan.mjs';import {computeAITask} from './engine/ai-parallel.mjs';import {decisionKey} from './engine/ai-observation.mjs';
export function computePairWorkTurn(task,options={},model=null,influence=0){
 if(!task.wholeTurn||task.speculative||task.observation.phase!=='work')throw Error('Complete actual own native work turn required');
 if(!Number.isFinite(influence)||influence<0||influence>1)throw Error('Registered bounded influence required');
 // Null/zero influence owns exactly the original cursor, timing and model-free path.
 if(model===null||influence===0)return computeAITask(task,options);
 assertPairModel(model);
 const old=task.record,key=decisionKey(task.observation),matches=old?.key===key;
 const hook=matches&&old.pairHook?structuredClone(old.pairHook):{attemptedSteps:[],changed:false,changes:[],clockStartedAt:Date.now(),skippedForBudget:0};
 const decide=(child,childOptions)=>{
  const result=computeAITask(hook.changed?{...child,record:null,memory:null,legacySearch:null}:child,childOptions);
  if(!result.done||!result.action||!model||influence===0)return result;
  const step=child.observation.workStep;if(![0,1].includes(step)||child.observation.round<2||hook.attemptedSteps.includes(step))return result;
  hook.attemptedSteps.push(step);
  if(childOptions.forceBasic||childOptions.remainingTurnMs<=0||Date.now()-hook.clockStartedAt>=6000){hook.skippedForBudget++;return result;}
  const score=scorePublicFirstWorkPair({observation:child.observation,id:child.id,baselineAction:result.action,model});
  if(!score.eligible||score.baselineMinusAlternativeCreditPrediction*influence>=0)return result;
  hook.changed=true;hook.changes.push({step,baselineAction:result.action,action:score.alternative});
  // No cached continuation survives replacing an action. The authoritative
  // original cursor applies the alternative before planning the next action.
  return {...result,action:score.alternative,memory:null,reason:'native-pair-public-first-stage-action'};
 };
 const result=computeWorkPlan(task,{...options,searchOptions:{...options.searchOptions,latencyBounded:true}},decide);
 if(hook.changed){result.memory=null;if(result.workPlan)result.workPlan.memory=null;}
 return {...result,pairHook:hook,nativeWholeTurnPlannerIntegrated:true,professionalQualified:false};
}
