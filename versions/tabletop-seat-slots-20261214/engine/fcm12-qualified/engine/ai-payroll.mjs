import {CARDS,emptyInventory} from './catalog.mjs';
import {wages} from './game.mjs';
import {marketing} from './rules/marketing.mjs';
import {organizationCandidates} from './ai-actions.mjs';
import {revenueOrganizations} from './ai-schedules.mjs';
import {forecast} from './ai-sales.mjs';
const scenes=new WeakMap(),values=new WeakMap();
export const cashFlowTrouble=(g,p)=>g.round>=8&&wages(g,p)>(p.lastIncome??0);
// One public, deterministic next-marketing scenario. This is an estimate, not
// access to future opponents' arrangements or actions. The employee's indirect
// benefit through manager slots is included by rebuilding a legal organization.
export function payrollIncome(g,p){
 let future=scenes.get(g);if(!future){future=structuredClone(g);future.log=[];marketing(future);future.phase='restructure';future.round=g.round+1;future.players.forEach(o=>{o.usage={};o.inventory=emptyInventory();});scenes.set(g,future);}
 let cache=values.get(g);if(!cache){cache=new Map();values.set(g,cache);}const key=p.id+':'+p.employees.map(e=>e.id).sort().join(',');if(cache.has(key))return cache.get(key);
 const own={...p,usage:{},inventory:emptyInventory()},state={...future,players:future.players.map(o=>o.id===p.id?own:o)},seeds=organizationCandidates(state,own);
 const candidates=[...seeds,...revenueOrganizations(state,own,seeds,{budget:40,width:4})];let best=0;
 for(const a of candidates){const ids=new Set(a.org.map(x=>x.id)),staff=own.employees.map(e=>({...e,status:e.status==='busy'?'busy':ids.has(e.id)?'work':'beach'}));
  const income=forecast({...state,players:state.players.map(o=>o.id===p.id?{...own,employees:staff}:o)})[p.id];best=Math.max(best,income);
 }cache.set(key,best);return best;
}
export function retrenchmentGroups(g,p){
 if(!cashFlowTrouble(g,p))return [];
 const paid=p.employees.filter(e=>e.status!=='busy'&&CARDS[e.kind].salary>0);
 return [paid.filter(e=>e.status==='beach').map(e=>e.id),paid.filter(e=>CARDS[e.kind].train||CARDS[e.kind].recruit).map(e=>e.id),paid.map(e=>e.id)].filter(ids=>ids.length);
}
