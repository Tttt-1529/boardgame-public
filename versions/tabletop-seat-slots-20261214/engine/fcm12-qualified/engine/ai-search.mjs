import {planningCheckpoint,rethrowPlanningBudget,noteCompletedCandidate,setPlanningRoot,withPlanningBudget,isPlanningBudgetExceeded} from './ai-planning-budget.mjs';
import {boundedFallback} from './ai-bounded-fallback.mjs';
import { LEVELS, WORK_STEPS, CARDS } from './catalog.mjs';
import { applyAction, actorIds, viewFor } from './game.mjs';
import { tacticalCandidates, normalizeObservation, organizationCandidates, isLegal } from './ai-actions.mjs';
import { actionScore, evaluate } from './ai-value.mjs';
import { strategyFor, strategyBias, STRATEGY_NAMES, STRATEGIES } from './ai-strategy.mjs';
import { marketContext, marketActionScore } from './ai-market.mjs';
import { kitchenActions } from './ai-kitchen.mjs';
import {learnedValue,valueModel as resolveValueModel} from './learning/value.mjs';
import {FCM_POLICY_PROFILE} from './learning/policy-profiles.mjs';
import {developmentActionBonus} from './ai-development.mjs';
export const SEARCH_SCHEMA=24;

export const SEARCH_PROFILES={
 expert:{nodes:600,rollouts:12,width:5,horizon:36,rounds:1,thinkMs:700,risk:0,explore:.9},
 master:{nodes:1800,rollouts:24,width:7,horizon:60,rounds:2,thinkMs:1500,risk:.15,explore:1.1},
 professional:{nodes:3500,rollouts:40,width:9,horizon:80,rounds:2,thinkMs:2400,risk:.25,explore:1.25},
};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
const random=seed=>{let x=seed||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};};
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const policyCache=new Map();
const networkKeys=new WeakMap();let networkSequence=0;
const networkKey=model=>{if(!model)return 'baseline';if(!networkKeys.has(model.network))networkKeys.set(model.network,++networkSequence);return model.id+':'+networkKeys.get(model.network);};
export function observationKey(observation,id){planningCheckpoint();const g=normalizeObservation(observation);delete g.log;delete g.version;delete g.pendingPlayers;delete g.submitted;return hash(JSON.stringify([id,g])).toString(16);}

function rootPrior(g,p,a,style,{development=false,economy=false,jointTraining=false,conversion=false,continuation=false}={}){planningCheckpoint();
 return actionScore(g,p,a,style,{economy,jointTraining,conversion,continuation})+strategyBias(g,p,a,style)*(economy?(jointTraining?(conversion?0:.1):.35):1)+(economy&&a.type==='restructure'?0:marketActionScore(g,p,a,marketContext(g,p.id))*(economy?.25:1))+(development&&!jointTraining?developmentActionBonus(g,p,a):0);
}
export function rankedActions(g,id,{wide=true,limit=16,style=strategyFor(g,id),valueModel=null,development=false,economy=false,jointTraining=false,conversion=false,conversionBudget=3}={}){planningCheckpoint();
 const p=g.players.find(p=>p.id===id),candidates=[];
 for(const a of tacticalCandidates(g,id,{wide,economy})){planningCheckpoint();const prior=rootPrior(g,p,a,style,{development,economy,jointTraining,conversion});if(isLegal(g,id,a))noteCompletedCandidate(g,id,a,prior);candidates.push({a,prior});}candidates.sort((a,b)=>b.prior-a.prior);
 // Expensive extra-round lookahead is a bounded ROOT refinement, never a
 // nested planner at every rollout action/leaf. Preserve teacher/advertising
 // alternatives rather than spending all three refinements on duplicate orgs.
 if(economy&&jointTraining&&conversion&&conversionBudget>0){
  const selected=[],add=row=>{if(row&&selected.length<Math.min(3,conversionBudget)&&!selected.includes(row)&&isLegal(g,id,row.a))selected.push(row);};
  add(candidates[0]);
  if(g.phase==='work'&&g.workStep===0){
   if(!p.employees.some(e=>CARDS[e.kind].marketing))add(candidates.find(r=>r.a.type==='recruit'&&r.a.kind==='marketing_trainee'));
   if(!p.employees.some(e=>CARDS[e.kind].train))add(candidates.find(r=>r.a.type==='recruit'&&r.a.kind==='trainer'));
  }
  else if(g.phase==='restructure'){
   add(candidates.find(r=>r.a.org?.some(x=>p.employees.some(e=>e.id===x.id&&CARDS[e.kind].train))));add(candidates.find(r=>r.a.org?.some(x=>p.employees.some(e=>e.id===x.id&&CARDS[e.kind].marketing))));
  }
  for(const row of candidates)add(row);
  const refined=selected.map(row=>({row,prior:rootPrior(g,p,row.a,style,{development,economy,jointTraining,conversion,continuation:true})}));
  // Organization scores are absolute, unlike recruit/train increments. Give
  // unrefined orgs the same common third-round offset, not a free advantage
  // merely because their rival's later income was never evaluated.
  if(g.phase==='restructure'&&refined.length){const common=refined[0].prior-refined[0].row.prior;for(const row of candidates)row.prior+=common;}
  for(const {row,prior} of refined)row.prior=prior;candidates.sort((a,b)=>b.prior-a.prior);
 }
 const learned=resolveValueModel('fcm',valueModel),poolLimit=learned?Math.min(32,Math.max(12,limit*2)):limit;
 const out=[];for(const row of candidates){if(isLegal(g,id,row.a))out.push(row);if(out.length>=poolLimit)break;}
 if(learned){const before=learnedValue('fcm',g,id,learned);for(const row of out)row.prior+=(learnedValue('fcm',applyAction(g,id,row.a),id,learned)-before)*18;out.sort((a,b)=>b.prior-a.prior);out.splice(limit);}
 // Passing may be tactically best even when many legal investments exist.
 if(g.phase==='work'&&!kitchenActions(g,id)&&!out.some(x=>x.a.type==='next')&&isLegal(g,id,{type:'next'}))out.push({a:{type:'next'},prior:0});
 if(!out.length)throw new Error(`搜索未找到合法行动：${g.phase}/${WORK_STEPS[g.workStep]??''}`);
 return out;
}

// Missing information is sampled, never looked up in authoritative room state.
export function sampleWorld(observation,id,seed){planningCheckpoint();
 const g=normalizeObservation(observation),rnd=random(seed);
 for(const p of g.players){
  if(p.reserve===undefined)p.reserve=[100,200,300][Math.floor(rnd()*3)];
  if(g.phase==='restructure'&&g.submitted?.includes(p.id)&&p.id!==id){const opts=organizationCandidates(g,p);g.submissions[p.id]=opts[Math.floor(rnd()*Math.min(opts.length,4))]?.org??[];}
 }
 return g;
}

function policyAction(g,id,style,seed,valueModel=null,{development=false,economy=false,jointTraining=false,conversion=false}={}){planningCheckpoint();
 const cacheKey=observationKey(g,id)+style+networkKey(resolveValueModel('fcm',valueModel))+':dev'+Number(development)+':eco'+Number(economy)+':joint'+Number(jointTraining)+':convert'+Number(conversion);
 let rows=policyCache.get(cacheKey);
 if(!rows){rows=rankedActions(g,id,{wide:false,limit:3,style,valueModel,development,economy,jointTraining,conversion,conversionBudget:0});if(policyCache.size>2500)policyCache.clear();policyCache.set(cacheKey,rows);}
 // Multiple opponent policies and a small distribution of plausible alternatives.
 const r=random(seed)();return rows[r<.85?0:Math.min(rows.length-1,r<.96?1:2)].a;
}

// Model a known high-tier opponent with its public, adaptive policy, not a
// uniformly chosen weak generic opening. Alternative policies cover uncertainty
// about humans and different openings; no private plan or reserve is consulted.
export function responseStyle(g,id,seed,mode='league'){planningCheckpoint();
 if(mode==='legacy')return ['balanced','price','growth','expansion'][(seed+g.players.findIndex(p=>p.id===id))%4];
 const p=g.players.find(p=>p.id===id),rnd=random(hash(id+':'+seed));
 if(['expert','master','professional'].includes(p?.ai)&&rnd()<.75)return strategyFor(g,id);
 return strategyFor(g,id,{opening:STRATEGIES[Math.floor(rnd()*STRATEGIES.length)]});
}
export function searchRoots(g,id,{width,style,valueModel=null,diverse=true,development=false,economy=false,jointTraining=false,conversion=false,conversionBudget=3}){planningCheckpoint();
 const primary=rankedActions(g,id,{limit:width,style,valueModel,development,economy,jointTraining,conversion,conversionBudget});
 if(economy&&jointTraining&&conversion)return primary; // No fixed-opening bias to diversify in this experimental mode.
 if(!diverse||width<4||g.phase!=='work'||!['recruit','train'].includes(WORK_STEPS[g.workStep]))return primary;
 const selected=[],keys=new Set(),add=row=>{const key=JSON.stringify(row.a);if(!keys.has(key)&&selected.length<width){selected.push(row);keys.add(key);}};
 add(primary[0]);
 // Preserve one candidate from each coherent opening before filling the rest.
 // Keep the primary prior so root comparisons use one consistent value scale.
 const p=g.players.find(p=>p.id===id),biasScale=economy?(jointTraining?.1:.35):1,pool=tacticalCandidates(g,id,{wide:false,economy}).map(a=>({a,base:rootPrior(g,p,a,style,{development,economy,jointTraining,conversion})-strategyBias(g,p,a,style)*biasScale})).filter(row=>isLegal(g,id,row.a));
 const model=resolveValueModel('fcm',valueModel),before=model?learnedValue('fcm',g,id,model):0;
 for(const alternative of STRATEGIES){const row=[...pool].sort((a,b)=>(b.base+strategyBias(g,p,b.a,alternative)*biasScale)-(a.base+strategyBias(g,p,a.a,alternative)*biasScale))[0];if(!row)continue;
  const prior=row.base+strategyBias(g,p,row.a,style)*biasScale+(model?(learnedValue('fcm',applyAction(g,id,row.a),id,model)-before)*18:0);
  add({a:row.a,prior});
 }
 for(const row of primary)add(row);return selected;
}

export function beginSearch(observation,id,level='expert',overrides={}){planningCheckpoint();
 const started=Date.now(),{valueModel=level==='professional'?true:null,opening,...budgetOverrides}=overrides,profile={...SEARCH_PROFILES[level],...(level==='professional'?FCM_POLICY_PROFILE?.search??{}:{}),...budgetOverrides};if(!SEARCH_PROFILES[level])throw new Error('未知高阶 AI 档位');
 const key=observationKey(observation,id),seed=hash(key+level),g=sampleWorld(observation,id,seed);
 setPlanningRoot(g,id);
 const style=strategyFor(g,id,{opening}),ranked=searchRoots(g,id,{width:profile.width,style,valueModel,development:profile.development,economy:profile.economy,jointTraining:profile.jointTraining,conversion:profile.conversion,conversionBudget:profile.conversionBudget,diverse:level==='professional'&&profile.diverse!==false});
 const important=g.phase==='restructure'||(g.phase==='work'&&['recruit','train','campaign','develop','restaurant'].includes(WORK_STEPS[g.workStep]));
 const direct=!important||ranked.length===1;
 const job={schema:SEARCH_SCHEMA,style,opening,continuations:{},key,id,level,seed,profile,valueModel,round:g.round,arms:ranked.map(({a,prior})=>({a,prior,visits:0,sum:0,worst:null,samples:[]})),nodes:0,rollouts:0,elapsedMs:Date.now()-started,active:null,done:direct,reason:direct?'direct':null,baseValue:evaluate(g,id,style,valueModel,profile)};
 return job;
}
function selectArm(job){planningCheckpoint();
 const unseen=job.arms.findIndex(a=>a.visits===0);if(unseen>=0)return unseen;
 let best=0,value=-Infinity;
 for(let i=0;i<job.arms.length;i++){const a=job.arms[i],mean=a.sum/a.visits,ucb=mean+job.profile.explore*Math.sqrt(Math.log(job.rollouts+1)/a.visits);if(ucb>value){value=ucb;best=i;}}
 return best;
}
function finishRollout(job){planningCheckpoint();
 const cursor=job.active,arm=job.arms[cursor.arm];
 const reward=clamp((evaluate(cursor.state,job.id,job.style,job.valueModel,job.profile)-job.baseValue)/60,-200,200);
 for(const node of cursor.path??[]){if(Object.keys(job.continuations??{}).length>=24&&!job.continuations[node.key])continue;const rows=(job.continuations??={})[node.key]??=[];let row=rows.find(r=>JSON.stringify(r.a)===JSON.stringify(node.a));if(!row){if(rows.length>=5)continue;row={a:node.a,visits:0,sum:0,worst:null};rows.push(row);}row.visits++;row.sum+=reward;row.worst=row.worst===null?reward:Math.min(row.worst,reward);}
 (arm.samples??=[]).push(reward);arm.visits++;arm.sum+=reward;arm.worst=arm.worst===null?reward:Math.min(arm.worst,reward);job.rollouts++;job.active=null;
}
export function bestAction(job){planningCheckpoint();
 const visited=job.arms.filter(a=>a.visits);if(!visited.length)return job.arms[0].a;
 const scale=Math.max(1,...job.arms.map(a=>Math.abs(a.prior)));
 // Offline trials can reduce the opening prior when feasible dinner forecasts
 // provide stronger evidence. The frozen/live default remains exactly 1.5.
 const priorWeight=Number.isFinite(job.profile.priorWeight)?clamp(job.profile.priorWeight,0,3):1.5;
 const value=a=>{const mean=a.sum/a.visits,tail=[...(a.samples??[a.worst])].sort((a,b)=>a-b).slice(0,Math.max(1,Math.ceil(a.visits*.25))),downside=tail.reduce((n,v)=>n+v,0)/tail.length;return mean-job.profile.risk*(mean-downside)+a.prior/scale*priorWeight;};
 return [...visited].sort((a,b)=>value(b)-value(a)||b.prior-a.prior)[0].a;
}
export function searchProgress(job){planningCheckpoint();return{playerId:job.id,level:job.level,strategy:STRATEGY_NAMES[job.style]??'综合评估',nodes:job.nodes,nodeBudget:job.profile.nodes,rollouts:job.rollouts,computeMs:job.elapsedMs,percent:job.done?100:Math.min(99,Math.floor(Math.max(job.nodes/job.profile.nodes,job.rollouts/job.profile.rollouts,job.elapsedMs/job.profile.thinkMs)*100))};}

// Serializable cooperative checkpoint: one request does bounded work and saves it.
export function advanceSearch(observation,job,{maxMs=90,maxNodes=180,signal,clock=Date.now}={}){planningCheckpoint();
 if(signal?.aborted)throw new Error('搜索已取消');
 if(job.schema!==SEARCH_SCHEMA||job.key!==observationKey(observation,job.id))job=beginSearch(observation,job.id,job.level,{...job.profile,opening:job.opening,...(Object.hasOwn(job,'valueModel')?{valueModel:job.valueModel}:{})});
 if(job.done)return{job,action:bestAction(job),progress:searchProgress(job)};
 const started=clock(),wallStarted=Date.now(),startNodes=job.nodes;
 while(Date.now()-wallStarted<maxMs&&job.nodes-startNodes<maxNodes){
  if(signal?.aborted)throw new Error('搜索已取消');
  if(!job.active){const arm=selectArm(job),seed=(job.seed+Math.imul(job.rollouts+1,2654435761))>>>0;let g=sampleWorld(observation,job.id,seed);
   try{g=applyAction(g,job.id,job.arms[arm].a);}catch(error){rethrowPlanningBudget(error);(job.arms[arm].samples??=[]).push(-100);job.arms[arm].visits++;job.arms[arm].sum-=100;job.arms[arm].worst=-100;job.rollouts++;continue;}
   g.log=[];job.nodes++;job.active={arm,state:g,steps:1,seed,path:[],ownTurn:g.phase==='work'&&g.order[g.workPlayer]===job.id};
  }
  const cursor=job.active,g=cursor.state;
  if(g.phase==='finished'||g.round>=job.round+job.profile.rounds||cursor.steps>=job.profile.horizon){finishRollout(job);}
  else{
   const id=actorIds(g)[0];
   if(!id){finishRollout(job);continue;}
   const style=id===job.id?strategyFor(g,id,{opening:job.opening}):responseStyle(g,id,cursor.seed,job.profile.opponentMode);
   try{const a=policyAction(g,id,style,cursor.seed+cursor.steps*17,id===job.id?job.valueModel:null,id===job.id?job.profile:{});
    if(cursor.ownTurn&&id===job.id&&g.phase==='work'&&g.round===job.round)(cursor.path??=[]).push({key:observationKey(viewFor(g,id),id),a});else cursor.ownTurn=false;
    cursor.state=applyAction(g,id,a);cursor.state.log=[];cursor.steps++;job.nodes++;}
   catch(error){rethrowPlanningBudget(error);finishRollout(job);}
  }
  const visited=job.arms.filter(a=>a.visits>=2),stable=visited.length===job.arms.length&&job.rollouts>=job.arms.length*3&&job.rollouts>=24&&(()=>{const values=visited.map(a=>a.sum/a.visits).sort((a,b)=>b-a);return values[0]-values[1]>2;})();
  if(stable||job.nodes>=job.profile.nodes||job.rollouts>=job.profile.rollouts||job.elapsedMs+clock()-started>=job.profile.thinkMs){if(job.active)finishRollout(job);job.done=true;job.reason=stable?'stable':job.nodes>=job.profile.nodes?'nodes':job.rollouts>=job.profile.rollouts?'rollouts':'time';break;}
 }
 job.elapsedMs+=clock()-started;
 return{job,action:job.done?bestAction(job):null,progress:searchProgress(job)};
}

export function searchAction(observation,id,level,options={}){planningCheckpoint();
 if(options.latencyBounded){
  const started=performance.now(),scope={clock:()=>performance.now(),deadline:performance.now()+750,best:null};
  try{return withPlanningBudget(scope,()=>runSearch(observation,id,level,options));}
  catch(e){if(!isPlanningBudgetExceeded(e))throw e;const action=scope.best?.action??boundedFallback(observation,id);return{action,stats:{playerId:id,level,percent:100,nodes:0,rollouts:0,computeMs:performance.now()-started,reason:'decision-budget-bounded',budgetExhaustions:1}};}
 }
 return runSearch(observation,id,level,options);
}
function runSearch(observation,id,level,options){
 let job=beginSearch(observation,id,level,options);
 while(!job.done)job=advanceSearch(observation,job,{maxMs:100,maxNodes:250}).job;
 return{action:bestAction(job),stats:{...searchProgress(job),reason:job.reason}};
}

export class SearchAgent{
 constructor({level='expert',maxNodes,deadlineMs,seed=1,...options}={}){this.level=level;this.options={...options,...(maxNodes?{nodes:maxNodes}:{}),...(deadlineMs?{thinkMs:deadlineMs}:{})};this.seed=seed;}
 async act(observation,id,{signal,onProgress}={}){
  if(signal?.aborted)throw new Error('搜索已取消');let job=beginSearch(observation,id,this.level,this.options);job.seed^=this.seed;
  while(!job.done){const step=advanceSearch(observation,job,{signal,maxMs:20,maxNodes:60});job=step.job;onProgress?.(step.progress);await new Promise(resolve=>setTimeout(resolve,0));}
  this.lastStats={...searchProgress(job),reason:job.reason};return bestAction(job);
 }
}

export function continuationMemory(job){planningCheckpoint();return {schema:SEARCH_SCHEMA,id:job.id,level:job.level,round:job.round,entries:job.continuations??{}};}
export function reusableAction(observation,id,level,memory,{economy=level==='professional'&&FCM_POLICY_PROFILE?.search?.economy}={}){planningCheckpoint();
 if(!memory||memory.schema!==SEARCH_SCHEMA||memory.id!==id||memory.level!==level||memory.round!==observation.round||observation.phase!=='work')return null;
 // Production already uses a fast direct decision. A sampled continuation can
 // prefer passing simply because that branch reached dinner sooner. Re-evaluate
 // current inventory and the complete menu instead of inheriting that pass.
 if(WORK_STEPS[observation.workStep]==='produce')return null;
 // Economic trials always re-score investment and advertising. A continuation
 // rewarded at a truncated leaf must not bypass the same solvency evaluator.
 if(economy&&['recruit','train','campaign'].includes(WORK_STEPS[observation.workStep]))return null;
 const g=normalizeObservation(observation);
 const rows=memory.entries?.[observationKey(g,id)]?.filter(r=>r.visits>=2&&isLegal(g,id,r.a));
 if(!rows?.length)return null;
 return [...rows].sort((a,b)=>(b.sum/b.visits)-(a.sum/a.visits))[0].a;
}
