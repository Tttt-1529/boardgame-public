import { applyAction } from './game.mjs';
import { WORK_STEPS, STEP_NAMES } from './catalog.mjs';
import { normalizeObservation } from './ai-actions.mjs';
import { decisionObservation, decisionKey } from './ai-observation.mjs';
import { SEARCH_SCHEMA } from './ai-search.mjs';

const ownsTurn=(g,id,round)=>g.phase==='work'&&g.round===round&&g.order[g.workPlayer]===id;
const totals=()=>({nodes:0,rollouts:0,computeMs:0,searches:0,reused:0,budgetExhaustions:0});

// Plan only this player's deterministic work actions. Never execute dinner or
// another player's turn in this cursor; opponent responses remain in rollouts.
// The real game stays unchanged until the entire plan passes server validation.
export function computeWorkPlan(task,options,decide){
 const {id,level,observation,version}=task,key=decisionKey(observation),old=task.record??{};
 const valid=old.key===key&&old.workPlan?.schema===SEARCH_SCHEMA&&old.workPlan?.level===level;
 const plan=valid?old.workPlan:{schema:SEARCH_SCHEMA,level,round:observation.round,startStep:observation.workStep,
  state:normalizeObservation(observation),actions:[],stepActions:0,stats:totals(),percent:0,child:null,memory:null,startedAt:Date.now()};
 plan.startedAt??=Date.now();
 const {maxMs=180,maxNodes=Math.max(180,Math.round(maxMs*6))}=options;
 const start=Date.now(),startNodes=plan.stats.nodes+(plan.child?.progress?.nodes??0);
 const turnBudget={expert:4000,master:6000,professional:8000}[level]??8000;
 // The extra-round trial reserves time for legal final tactical actions rather
 // than starting an expensive new search at the service's final deadline.
 // Acceptance remains 8s for professional; no change to the live default.
 const bounded=!!options.searchOptions?.latencyBounded;
 const searchBudget=bounded||options.searchOptions?.economy&&options.searchOptions?.jointTraining&&options.searchOptions?.conversion?Math.max(0,turnBudget-2000):turnBudget;
 let first=true;
 while(ownsTurn(plan.state,id,plan.round)){
  const usedNodes=plan.stats.nodes+(plan.child?.progress?.nodes??0)-startNodes;
  if(!first&&(Date.now()-start>=maxMs||usedNodes>=maxNodes))break;
  first=false;
  const step=plan.state.workStep,obs=decisionObservation(plan.state,id);
  const child=decide({...task,wholeTurn:false,observation:obs,record:plan.child,memory:plan.memory,
   // An older single-action checkpoint is safe only for the unchanged first step.
   legacySearch:plan.actions.length===0?task.legacySearch:null},
   {...options,maxMs:Math.max(0,maxMs-(Date.now()-start)),maxNodes:Math.max(0,maxNodes-usedNodes),remainingTurnMs:bounded?Math.max(0,searchBudget-(Date.now()-plan.startedAt)):undefined,forceBasic:Date.now()-plan.startedAt>searchBudget});
  plan.child=child;
  if(!child.action)break;
  plan.state=applyAction(plan.state,id,child.action);plan.state.log=[];
  plan.actions.push(child.action);plan.memory=child.memory??plan.memory;
  for(const name of ['nodes','rollouts','computeMs','budgetExhaustions'])plan.stats[name]=(plan.stats[name]??0)+(child.progress?.[name]??0);
  if((child.progress?.nodes??0)>0)plan.stats.searches++;
  if(child.reason==='reused')plan.stats.reused++;
  plan.stepActions=plan.state.workStep===step?plan.stepActions+1:0;plan.child=null;
 }
 const done=!ownsTurn(plan.state,id,plan.round),current=plan.child?.progress??{};
 // Progress measures completed work stages, not predicted wall-clock time. Within
 // a stage, each additional decision advances monotonically without claiming 100%.
 const part=1-Math.pow(.5,plan.stepActions)+(current.percent??0)/100*Math.pow(.5,plan.stepActions+1);
 const percent=done?100:Math.min(99,Math.floor(100*(plan.state.workStep-plan.startStep+part)/(WORK_STEPS.length-plan.startStep)));
 plan.percent=Math.max(plan.percent,percent);
 const progress={playerId:id,level,scope:'work-turn',round:plan.round,percent:plan.percent,
  stage:done?'完成营业规划':STEP_NAMES[WORK_STEPS[plan.state.workStep]],plannedActions:plan.actions.length,
  ...plan.stats,nodes:plan.stats.nodes+(current.nodes??0),rollouts:plan.stats.rollouts+(current.rollouts??0),computeMs:plan.stats.computeMs+(current.computeMs??0)};
 return {key,sourceKey:key,sourceVersion:version,speculative:false,done,progress,reason:'work-plan',
  ...(done?{actions:plan.actions,memory:plan.memory}:{workPlan:plan})};
}
