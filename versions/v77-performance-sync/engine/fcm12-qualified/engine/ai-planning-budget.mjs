// Synchronous task-local cooperative guard. No timers, global RNG changes or
// serialized closures. Each call restores its scope even when a branch aborts.
let active=null;
export class PlanningBudgetExceeded extends Error{constructor(){super('Planning computation budget exhausted');this.name='PlanningBudgetExceeded';}}
export const isPlanningBudgetExceeded=e=>e instanceof PlanningBudgetExceeded;
export function rethrowPlanningBudget(e){if(isPlanningBudgetExceeded(e))throw e;}
export function planningCheckpoint(){for(let scope=active;scope;scope=scope.parent)if(scope.clock()>=scope.deadline)throw new PlanningBudgetExceeded();}
export function withPlanningBudget(scope,compute){const parent=active,previous=scope.parent;scope.parent=parent;active=scope;try{return compute();}finally{active=parent;scope.parent=previous;}}
export function setPlanningRoot(state,id){if(active)active.root={state,id};}
export function noteCompletedCandidate(state,id,action,score){if(!active?.root||active.root.state!==state||active.root.id!==id||!Number.isFinite(score))return;if(!active.best||score>active.best.score)active.best={action,score};}
