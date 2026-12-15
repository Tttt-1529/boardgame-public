import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
// Bounded LEGAL macro-action coverage for offline development. This enumerator
// is not an optimal-action oracle and is not enabled in the live policy.
import {CARDS,promotions} from './catalog.mjs';
import {applyAction,validateOrg,wages} from './game.mjs';
import {candidateActions} from './ai-basic.mjs';
import {tacticalCandidates} from './ai-actions.mjs';
import {economicView,companyWithOrg} from './ai-economy.mjs';

const player=(g,id)=>g.players.find(p=>p.id===id);
const signature=(g,id)=>{const p=player(g,id);return JSON.stringify([g.stock,p.employees,p.usage,p.trained,p.hiredRound,p.milestones]);};
function legalBranches(row,id,actions){planningCheckpoint();const out=[];for(const a of actions)try{
 const p=player(row.state,id),branch=a.type==='recruit'?['recruit',a.kind]:a.type==='train'?['train',p.employees.find(e=>e.id===a.employee).kind,a.path,a.trainers.map(t=>p.employees.find(e=>e.id===t).kind)]:null;
 out.push({state:applyAction(row.state,id,a),actions:[...row.actions,a],branches:branch?[...(row.branches??[]),branch]:row.branches??[]});
 }catch(error){rethrowPlanningBudget(error);/* Authoritative rejection is not a played action. */}return out;}
function distinct(rows,id){planningCheckpoint();return [...new Map(rows.map(row=>[signature(row.state,id),row])).values()];}

// A raw first-N slice lets equivalent employees/recruiters exhaust the beam
// before a different source role is considered. Spend the SAME width first on
// different source roles and semantic routes, then on resource/identity variants.
// Exact states are still retained: teacher history and remaining usage are not
// treated as interchangeable, nor is this coverage an optimality certificate.
function diversePrefix(rows,width){planningCheckpoint();
 const groups=new Map();for(const row of rows){const last=row.branches.at(-1),source=JSON.stringify(last?.slice(0,2)??[]),route=JSON.stringify(row.branches);
  if(!groups.has(source))groups.set(source,new Map());const routes=groups.get(source);if(!routes.has(route))routes.set(route,[]);routes.get(route).push(row);
 }
 const lanes=[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([,routes])=>{const families=[...routes].sort(([a,ra],[b,rb])=>ra[0].branches.length-rb[0].branches.length||a.localeCompare(b)).map(([,r])=>r),lane=[];
  while(families.some(r=>r.length))for(const family of families)if(family.length)lane.push(family.shift());return lane;
 }),out=[];
 while(out.length<width&&lanes.some(l=>l.length))for(const lane of lanes){if(lane.length)out.push(lane.shift());if(out.length===width)break;}
 return out;
}

export function trainingContinuations(g,id,{org=null,maxHires=2,maxPromotions=2,width=24}={}){planningCheckpoint();
 if(!Number.isSafeInteger(width)||width<1||width>128||![maxHires,maxPromotions].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=4))throw Error('Invalid bounded training-plan budget');
 const own=player(g,id);if(!own)throw Error('Unknown training-plan actor');
 let start=economicView(g,id),truncated=false;
 if(org!==null){
  if(g.phase!=='restructure'||!validateOrg(g,own,org).valid)throw Error('Invalid projected organization');
  // Reveal resets usage. Public order is retained as a hypothesis; this does
  // not predict simultaneous opponent arrangements or an alternate order.
  const arranged=companyWithOrg(g,player(start,id),org);arranged.hiredRound=0;
  start.players=start.players.map(p=>p.id===id?arranged:p);start.phase='work';start.workStep=0;start.workPlayer=start.order.indexOf(id);
 }else if(g.phase!=='work'||g.order[g.workPlayer]!==id||g.workStep>1)throw Error('Training plan needs own recruit/train phase');
 const trim=rows=>{const unique=distinct(rows,id);if(unique.length>width)truncated=true;return diversePrefix(unique,width);};
 let frontier=[{state:start,actions:[]}],recruited=[...frontier];
 if(start.workStep===0)for(let depth=0;depth<maxHires;depth++){
  frontier=trim(frontier.flatMap(row=>legalBranches(row,id,candidateActions(row.state,id).filter(a=>a.type==='recruit'&&promotions[a.kind].length))));
  recruited.push(...frontier);if(!frontier.length)break;
 }
 // Keep the no-hire option, every retained legal prefix and every stop option.
 // A virtual entry cannot be silently parked: authoritative next rejects it.
 frontier=distinct(recruited.flatMap(row=>row.state.workStep===1?[row]:legalBranches(row,id,[{type:'next'}])),id);
 const stops=[];
 for(let depth=0;depth<=maxPromotions;depth++){
  for(const row of frontier)stops.push(...legalBranches(row,id,[{type:'next'}]));
  if(depth===maxPromotions)break;
  frontier=trim(frontier.flatMap(row=>legalBranches(row,id,tacticalCandidates(row.state,id,{wide:false,revenue:false}).filter(a=>a.type==='train'))));
  if(!frontier.length)break;
 }
 const plans=distinct(stops,id).map(({branches,...row})=>{const p=player(row.state,id);return {...row,payrollBeforeDinner:wages(row.state,p),recruits:row.actions.filter(a=>a.type==='recruit').length,promotions:row.actions.filter(a=>a.type==='train').reduce((n,a)=>n+a.path.length,0)};});
 return {plans,truncated,budget:{width,maxHires,maxPromotions},heuristic:true,optimalityCertified:false,orderAssumption:'retain-public-order',settlementEvaluated:false};
}
