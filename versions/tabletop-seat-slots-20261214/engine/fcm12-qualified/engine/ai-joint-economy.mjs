import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
// Experimental bounded macro scoring; explicitly opt-in, never expert labels.
import {CARDS,PRODUCTS} from './catalog.mjs';
import {applyAction} from './game.mjs';
import {economicCycle,economicView,companyWithOrg,publicOpponentWorlds,economicOrganizations} from './ai-economy.mjs';
import {trainingContinuations} from './ai-training-plans.mjs';
import {trainingTrajectoryValue} from './ai-development.mjs';
import {organizationCandidates} from './ai-actions.mjs';
import {forecast} from './ai-sales.mjs';

const cache=new WeakMap();
const own=(g,id)=>g.players.find(p=>p.id===id);
const replace=(g,p)=>({...g,players:g.players.map(o=>o.id===p.id?p:o)});
const conversionCache=new Map();
// A cheap PUBLIC prescreen, not future income or simultaneous use of all staff.
// Preserve different promotion destinations before expensive full-menu scoring.
function planPotential(row,id,{conversion=false}={}){planningCheckpoint();const p=own(row.state,id),demand=Object.fromEntries(PRODUCTS.map(k=>[k,row.state.board.houses.reduce((n,h)=>n+h.demand.filter(x=>x===k).length,0)]));
 // Conversion must not lose an immediately payable cook to a generic career
 // bonus even in its cheap prescreen. Old experimental joint scoring is kept.
 return (conversion?0:trainingTrajectoryValue(row.state,p)*.2)+p.employees.reduce((n,e)=>{const c=CARDS[e.kind];return n+(c.product?Math.min(c.produce,demand[c.product])*2:0)+(c.slots?Math.min(c.slots,p.employees.length)*.25:0);},0)-row.payrollBeforeDinner*2;
}
// One EXTRA bounded future work phase. The child cycle is horizon-aware but
// has no futurePlanner, so recursion stops and no option value loops forever.
// This is a forecast, not a committed action, terminal reward or expert label.
export function firstTrainingRaceRisk(g,id){planningCheckpoint();
 if(g.closed.train||own(g,id).milestones.train!==undefined||!['restructure','order','work'].includes(g.phase))return false;
 const publicState=economicView(g,id);
 for(const p of publicState.players.filter(p=>p.id!==id)){
  const index=g.order.indexOf(p.id);if(g.phase==='work'&&index<g.workPlayer)continue;
  if(!p.employees.some(e=>e.status==='work'&&CARDS[e.kind].train>(p.usage[e.id]??0)))continue;
  const state={...publicState,phase:'work',workStep:0,workPlayer:index};
  // History of other actors is deliberately unknown. This is a publicly
  // feasible adverse scenario, not a claim their private intention is known.
  if(trainingContinuations(state,p.id,{width:4,maxHires:1,maxPromotions:1}).plans.some(row=>row.actions.some(a=>a.type==='train')))return true;
 }
 return false;
}
export function futureConversionPlan(g,id,{competitive=true,futureWidth=4,source=null}={}){planningCheckpoint();
 const trainingRaceRisk=source?firstTrainingRaceRisk(source,id):false;
 if(trainingRaceRisk)g={...g,closed:{...g.closed,train:true}};
 const key=JSON.stringify([id,competitive,futureWidth,trainingRaceRisk,economicView(g,id)]);if(conversionCache.has(key))return conversionCache.get(key);
 const p=own(g,id),worlds=publicOpponentWorlds(g,id),options=economicOrganizations(g,p,organizationCandidates(g,p));
 const ranked=options.map(a=>{const company=companyWithOrg(g,p,a.org),income=worlds.reduce((n,w)=>n+forecast(replace(w.state,company))[id]*w.weight,0);return {a,income,teacher:company.employees.some(e=>e.status==='work'&&CARDS[e.kind].train),marketer:company.employees.some(e=>e.status==='work'&&CARDS[e.kind].marketing)};}).sort((a,b)=>b.income-a.income||a.a.org.length-b.a.org.length);
 const orgs=[],seen=new Set(),addOrg=row=>{if(!row)return;const key=row.a.org.map(x=>x.id).sort().join(',');if(!seen.has(key)){orgs.push(row);seen.add(key);}};
 addOrg(ranked[0]);addOrg(ranked.find(r=>r.teacher));addOrg(ranked.find(r=>r.marketer));
 const rows=[];for(const row of orgs){const enumeration=trainingContinuations(g,id,{org:row.a.org,width:6,maxHires:1,maxPromotions:1});
  for(const plan of enumeration.plans)rows.push({...plan,org:row.a.org,income:row.income,marketer:row.marketer,potential:planPotential(plan,id,{conversion:true})});
 }
 const selected=[],keys=new Set(),add=row=>{if(!row||selected.length>=3)return;const key=JSON.stringify([row.org,row.actions]);if(!keys.has(key)){selected.push(row);keys.add(key);}};
 const stops=rows.filter(r=>!r.actions.some(a=>a.type==='train'||a.type==='recruit')).sort((a,b)=>b.income-a.income);
 add(stops[0]);add(stops.find(r=>r.marketer));
 const rankedPlans=[...rows].sort((a,b)=>b.potential-a.potential||a.actions.length-b.actions.length);add(rankedPlans.find(r=>r.actions.some(a=>a.type==='train')));
 for(const row of rankedPlans)add(row);
 let best=null;
 for(const row of selected){const cycle={score:0,current:0,upcoming:0,shortfall:0,payroll:0},advertising=[];
  for(const world of worlds){const state={...row.state,players:row.state.players.map(p=>p.id===id?p:world.state.players.find(o=>o.id===p.id))},value=economicCycle(state,id,{competitive,futureWidth:Math.min(4,futureWidth),horizonAware:true});
   for(const field of Object.keys(cycle))cycle[field]+=value[field]*world.weight;
   advertising.push(...value.choices.map(c=>({...c,weight:c.weight*world.weight})));
  }
  if(!best||cycle.score>best.score)best={...cycle,actions:[{type:'restructure',org:row.org},...row.actions],advertising};
 }
 const result={...(best??{score:0,current:0,upcoming:0,shortfall:0,actions:[]}),trainingRaceRisk,enumerated:rows.length,evaluated:selected.length,truncated:true,heuristic:true,optimalityCertified:false,settlementLabels:false};
 if(conversionCache.size>=64)conversionCache.clear();conversionCache.set(key,result);return result;
}
export function jointEconomicPlan(g,id,{org=null,first=null,conversion=false,continuation=true}={}){planningCheckpoint();
 let memo=cache.get(g);if(!memo){memo=new Map();cache.set(g,memo);}const key=id+':'+JSON.stringify([org,first,conversion,continuation]);if(memo.has(key))return memo.get(key);
 let state=economicView(g,id),scene=g;
 if(org){scene=replace(g,companyWithOrg(g,own(state,id),org));}
 else if(first){try{state=applyAction(state,id,first);}catch(error){rethrowPlanningBudget(error);return {score:-10000,legal:false,heuristic:true};}}
 let enumeration;
 if(org)enumeration=trainingContinuations(g,id,{org,width:8,maxHires:2,maxPromotions:2});
 else if(state.phase==='work'&&state.order[state.workPlayer]===id&&state.workStep<=1)enumeration=trainingContinuations(state,id,{width:8,maxHires:2,maxPromotions:2});
 else enumeration={plans:[{state,actions:[],payrollBeforeDinner:0}],truncated:false};
 // Always retain stopping, then distinct end-role families. No memoized planned
 // action is committed: after every real action the observation is re-scored.
 const ranked=enumeration.plans.map(row=>({...row,potential:planPotential(row,id,{conversion})})).sort((a,b)=>b.potential-a.potential),selected=[];
 const stop=enumeration.plans.find(row=>!row.actions.some(a=>a.type==='recruit'||a.type==='train'));if(stop)selected.push(stop);
 // Hiring without immediate training is a real continuation, not equivalent to
 // stopping. Keep distinct training end-role families as before, and distinguish
 // hire-only bundles so free recruits do not disappear behind the empty plan.
 const roleSignature=row=>{const trained=row.actions.filter(a=>a.type==='train').map(a=>a.path.at(-1)).sort();return trained.length?'train:'+trained.join(','):'hire:'+row.actions.filter(a=>a.type==='recruit').map(a=>a.kind).sort().join(',');};
 const destinations=new Set(selected.map(roleSignature));for(const row of ranked){const signature=roleSignature(row);if(destinations.has(signature))continue;destinations.add(signature);selected.push(row);if(selected.length>=3)break;}
 const worlds=org?publicOpponentWorlds(scene,id):[{state:scene,weight:1}];let best=null;
 for(const row of selected){let score=0,shortfall=0,current=0,upcoming=0,later=0;const continuations=[];
  for(const world of worlds){const planState=org?{...row.state,players:row.state.players.map(p=>p.id===id?p:world.state.players.find(o=>o.id===p.id))}:row.state;
   const cycle=economicCycle(planState,id,{competitive:true,futureWidth:4,...(conversion?{horizonAware:true,...(continuation?{futurePlanner:futureConversionPlan}: {})}: {})}),p=own(planState,id);
   // Real same-round salary must be fundable before crediting a career option.
   const career=!conversion&&cycle.shortfall===0&&!(g.breaks>0&&g.bank<=30)?trainingTrajectoryValue(planState,p)*.15:0;
   score+=(cycle.score+career)*world.weight;shortfall+=cycle.shortfall*world.weight;current+=cycle.current*world.weight;upcoming+=cycle.upcoming*world.weight;
   if(conversion){later+=(cycle.later??0)*world.weight;continuations.push(...(cycle.continuations??[]).map(c=>({...c,weight:c.weight*world.weight})));}
  }
  if(!best||score>best.score)best={score,shortfall,current,upcoming,actions:row.actions,legal:true,...(conversion?{later,continuations}: {})};
 }
 const result={...(best??{score:-10000,legal:false}),heuristic:true,optimalityCertified:false,enumerated:enumeration.plans.length,evaluated:selected.length,truncated:enumeration.truncated||selected.length<enumeration.plans.length,settlementLabels:false};memo.set(key,result);return result;
}
export function jointEconomicActionScore(g,p,a,{conversion=false,continuation=true}={}){planningCheckpoint();
 if(a.type==='restructure')return jointEconomicPlan(g,p.id,{org:a.org,conversion,continuation}).score*2;
 if(g.phase!=='work'||g.workStep>1||!['recruit','train','next'].includes(a.type))return null;
 const before=jointEconomicPlan(g,p.id,{conversion,continuation}),after=jointEconomicPlan(g,p.id,{first:a,conversion,continuation});
 return after.legal?(after.score-before.score)*2:-10000;
}
