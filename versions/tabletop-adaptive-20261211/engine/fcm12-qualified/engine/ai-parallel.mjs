import { actorIds } from './game.mjs';
import { normalizeObservation } from './ai-actions.mjs';
import { chooseAction as basicAction } from './ai-basic.mjs';
import { kitchenActions } from './ai-kitchen.mjs';
import { beginSearch, advanceSearch, observationKey, continuationMemory, reusableAction, rankedActions, SEARCH_SCHEMA } from './ai-search.mjs';
import { decisionKey } from './ai-observation.mjs';
import { computeWorkPlan } from './ai-work-plan.mjs';
import {FCM_POLICY_PROFILE} from './learning/policy-profiles.mjs';
import {withPlanningBudget,isPlanningBudgetExceeded} from './ai-planning-budget.mjs';
import {boundedFallback} from './ai-bounded-fallback.mjs';
export { decisionObservation, decisionKey } from './ai-observation.mjs';

const high=level=>['expert','master','professional'].includes(level);
export function planningTargets(g){
 if(!g||g.phase==='finished')return [];
 const actors=actorIds(g),current=actors.filter(id=>g.players.find(p=>p.id===id)?.ai);
 // Only restructuring benefits from independent simultaneous decisions.
 // In work, actorIds selects the actual acting player; never forecast later turns.
 const ids=g.phase==='restructure'?current:current.slice(0,1);
 return ids.map(id=>({id,speculative:false}));
}
// Workers receive only the target player's filtered view, never the room record.
export function computeAITask(task,options={}){
 if(task.wholeTurn&&!task.speculative&&task.observation.phase==='work')return computeWorkPlan(task,options,computeSingleTask);
 return computeSingleTask(task,options);
}
function computeSingleTask(task,options={}){
 if(!options.searchOptions?.latencyBounded)return computeUnboundedTask(task,options);
 const started=performance.now(),fallback=()=>boundedFallback(task.observation,task.id),limit=Math.max(0,Math.min(750,options.remainingTurnMs??750));
 const scope={clock:options.budgetClock??(()=>performance.now()),deadline:0,best:null};scope.deadline=scope.clock()+limit;
 const done=(action,reason)=>({key:decisionKey(task.observation),sourceKey:decisionKey(task.observation),sourceVersion:task.version,speculative:false,done:true,action,reason,progress:{playerId:task.id,level:task.level,percent:100,nodes:0,rollouts:0,computeMs:performance.now()-started,budgetExhaustions:1}});
 if(options.forceBasic||limit<=0)return done(fallback(),'turn-budget-bounded');
 try{return withPlanningBudget(scope,()=>computeUnboundedTask(task,options));}catch(e){if(!isPlanningBudgetExceeded(e))throw e;return done(scope.best?.action??fallback(),'decision-budget-bounded');}
}
function computeUnboundedTask(task,{maxMs=180,maxNodes=Math.max(180,Math.round(maxMs*6)),clock,forceBasic=false,searchOptions={}}={}){
 const {id,level,speculative,observation,version}=task,sourceKey=decisionKey(observation);
 // Discard persisted anticipation from older deployments, including its memory.
 if(speculative)return {sourceKey,sourceVersion:version,speculative:true,unavailable:true,done:true};
 const old=task.record?.speculative?{}:task.record??{},obs=observation;
 const key=decisionKey(obs),matches=old.key===key,kitchen=kitchenActions(obs,id);
 if(matches&&old.done&&old.action&&!kitchen)return {...old,sourceKey,sourceVersion:version,speculative:false};
 const record={key,sourceKey,sourceVersion:version,speculative,done:false,memory:old.memory??task.memory??null};
 const valueModel=Object.hasOwn(searchOptions,'valueModel')?searchOptions.valueModel:level==='professional'?true:null;
 const development=searchOptions.development??(level==='professional'?FCM_POLICY_PROFILE?.search?.development??false:false);
 const economy=searchOptions.economy??(level==='professional'?FCM_POLICY_PROFILE?.search?.economy??false:false);
 const jointTraining=searchOptions.jointTraining??(level==='professional'?FCM_POLICY_PROFILE?.search?.jointTraining??false:false);
 const conversion=searchOptions.conversion??(level==='professional'?FCM_POLICY_PROFILE?.search?.conversion??false:false);
 if(forceBasic||!high(level))return {...record,done:true,action:forceBasic?rankedActions(normalizeObservation(obs),id,{wide:false,limit:6,valueModel,development,economy,jointTraining,conversion,conversionBudget:0})[0].a:basicAction(normalizeObservation(obs),id,level),progress:{playerId:id,level,percent:100,nodes:0,rollouts:0,computeMs:0},reason:forceBasic?'turn-budget':'basic'};
 const reused=reusableAction(obs,id,level,record.memory,{economy});
 if(reused)return {...record,done:true,action:reused,progress:{playerId:id,level,percent:100,nodes:0,rollouts:0,computeMs:0},reason:'reused'};
 let search=matches&&!kitchen?old.search:null;
 if(!search&&!kitchen&&task.legacySearch?.id===id&&task.legacySearch.key===observationKey(obs,id))search=task.legacySearch;
 // Only trusted callers supply offline experiment overrides. Room APIs do not
 // accept these options; normal server budgets and production gates stay intact.
 search??=beginSearch(obs,id,level,searchOptions);
 const result=advanceSearch(obs,search,{maxMs,maxNodes,clock});
 if(!result.action)return {...record,search:result.job,progress:result.progress};
 const memory=continuationMemory(result.job),previous=record.memory;
 if(previous?.schema===SEARCH_SCHEMA&&previous.id===id&&previous.level===level&&previous.round===obs.round)memory.entries={...previous.entries,...memory.entries};
 memory.entries=Object.fromEntries(Object.entries(memory.entries).slice(-48));
 return {...record,done:true,action:result.action,progress:result.progress,reason:result.job.reason,memory};
}
