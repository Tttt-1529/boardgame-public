import {candidateActions,autoOrg} from './ai-basic.mjs';
import {normalizeObservation,isLegal} from './ai-actions.mjs';
import {kitchenActions} from './ai-kitchen.mjs';
import {WORK_STEPS} from './catalog.mjs';
import {actionScore} from './ai-value.mjs';
import {withPlanningBudget,isPlanningBudgetExceeded,planningCheckpoint} from './ai-planning-budget.mjs';
// Legal deterministic fallback, without recursively re-entering the expensive
// joint/extra-round evaluator. Fixed cooks remain mandatory, as on the server.
export function boundedFallback(observation,id){
 const g=normalizeObservation(observation),p=g.players.find(p=>p.id===id);
 const kitchen=kitchenActions(g,id),step=g.phase==='work'?WORK_STEPS[g.workStep]:null;
 let pool;
 if(kitchen)pool=kitchen;
 else if(g.phase==='work'&&step!=='recruit')pool=[{type:'next'}];
 else if(g.phase==='restructure')pool=[{type:'restructure',org:autoOrg(g,p)},{type:'restructure',org:[]}];
 else pool=candidateActions(g,id);
 let best=pool.find(a=>isLegal(g,id,a));if(!best)throw Error('No legal budget fallback');
 if(g.phase==='work'&&(step==='recruit'||kitchen?.length>1)){
  const scope={clock:()=>performance.now(),deadline:performance.now()+25};let score=-Infinity;
  try{withPlanningBudget(scope,()=>{for(const a of pool){planningCheckpoint();if(!isLegal(g,id,a))continue;const next=actionScore(g,p,a);if(next>score){score=next;best=a;}}});}catch(e){if(!isPlanningBudgetExceeded(e))throw e;}
 }
 return best;
}
