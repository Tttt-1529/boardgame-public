import { CARDS, PRODUCTS, promotions } from './catalog.mjs';
import { applyAction, validateOrg } from './game.mjs';
import { entrances, tile, adjacent, road, roadNeighbors, roadTurnAllowed, key, same, crossing } from './board.mjs';
export function defaultKeep(g,p){const available=p.milestones.freezer!==undefined&&p.milestones.freezer<g.round;return Object.fromEntries(PRODUCTS.map(k=>[k,available?p.inventory[k]:0]));}
// Printed development houses are numbered 21–28. Continue after the latest
// built house, wrapping only if an earlier number is still available.
export function nextDevelopmentHouseId(houses){
 const used=new Set(houses.map(h=>h.id)),latest=Math.max(20,...[...used].filter(id=>id>=21&&id<=28));
 for(let n=1;n<=8;n++){const id=21+(latest-20+n-1)%8;if(!used.has(id))return id;}
 return null;
}
export function campaignDuration(card,chosen,employeeId,selectedEmployeeId,permanent){
 if(permanent)return 1;
 const maximum=card?.duration??1;
 return employeeId===selectedEmployeeId&&Number.isInteger(chosen)?Math.max(1,Math.min(maximum,chosen)):maximum;
}
export function campaignPermanence(g,p,medium){
 if(p.milestones.billboard!==undefined)return 'owned';
 if(medium?.kind==='billboard'&&!g.closed.billboard)return 'on-placement';
 return 'finite';
}
// UI training suggestions follow the same capacity, milestone, stock and x1 rules
// as trainEmployee. One trainer may contribute several points, but a one-point
// trainer can never be counted twice for the same action.
export function availableTrainers(p,employee){
 const previous=p.trained?.[employee?.id]??[],canCombine=p.milestones.salary20!==undefined;
 return p.employees.filter(e=>e.status==='work'&&(CARDS[e.kind]?.train??0)>(p.usage[e.id]??0)&&(canCombine||!previous.length||previous.every(id=>id===e.id)))
  .map(e=>({...e,remaining:CARDS[e.kind].train-(p.usage[e.id]??0)}));
}
export function trainingAssignmentValid(p,employee,path,ids){
 if(!employee||!Array.isArray(path)||!path.length||!Array.isArray(ids)||ids.length!==path.length)return false;
 const teachers=availableTrainers(p,employee),counts=new Map();
 for(const id of ids){const t=teachers.find(e=>e.id===id);if(!t)return false;counts.set(id,(counts.get(id)??0)+1);if(counts.get(id)>t.remaining)return false;}
 return p.milestones.salary20!==undefined||new Set([...(p.trained?.[employee.id]??[]),...ids]).size===1;
}
export function suggestedTrainingAssignment(p,employee,steps){
 const teachers=availableTrainers(p,employee);if(!Number.isInteger(steps)||steps<1||steps>8)return null;
 const priority=steps===1?['trainer','coach','guru']:steps===2?['coach','guru','trainer']:['guru','coach','trainer'];
 const rank=e=>{const index=priority.indexOf(e.kind);return index<0?priority.length:index;};
 const suitable=teachers.filter(e=>e.remaining>=steps).sort((a,b)=>rank(a)-rank(b)||a.remaining-b.remaining||a.id.localeCompare(b.id));
 if(p.milestones.salary20===undefined){
  const teacher=suitable[0];
  return teacher?Array(steps).fill(teacher.id):null;
 }
 if(suitable.length&&steps<=3)return Array(steps).fill(suitable[0].id);
 if(steps===4){const guru=teachers.find(e=>e.kind==='guru'&&e.remaining>=3),trainer=teachers.find(e=>e.kind==='trainer'&&e.remaining>=1);
  if(guru&&trainer)return [guru.id,guru.id,guru.id,trainer.id];
 }
 const ordered=[...teachers].sort((a,b)=>b.remaining-a.remaining||rank(a)-rank(b)||a.id.localeCompare(b.id));
 const ids=[];for(const e of ordered){const contribution=Math.min(e.remaining,steps-ids.length);for(let i=0;i<contribution;i++)ids.push(e.id);if(ids.length===steps)break;}
 return ids.length===steps?ids:null;
}
export function trainingOptions(g,p,employee){
 if(!employee||employee.status!=='beach')return [];
 const teachers=availableTrainers(p,employee),max=p.milestones.salary20!==undefined?teachers.reduce((n,e)=>n+e.remaining,0):Math.max(0,...teachers.map(e=>e.remaining));
 const options=[];
 function visit(kind,path){if(path.length>=Math.min(8,max))return;
  for(const next of promotions[kind]??[]){const candidate=[...path,next];
   if((g.stock[next]??0)>0&&(!CARDS[next].unique||!p.employees.some(e=>e.id!==employee.id&&e.kind===next))&&(next!=='cfo'||p.milestones.cash100===undefined)){
    const trainers=suggestedTrainingAssignment(p,employee,candidate.length);if(trainers)options.push({path:candidate,trainers});
   }
   visit(next,candidate);
  }
 }
 visit(employee.kind,[]);return options.sort((a,b)=>a.path.length-b.path.length||a.path.join('|').localeCompare(b.path.join('|')));
}
// The panel stays usable while any trainer can train another beach employee.
// A selected employee may have no compatible trainer after their first promotion.
export function trainingPanelState(g,p,selectedEmployeeId){
 const trainers=availableTrainers(p),trainees=p.employees.filter(e=>e.status==='beach');
 const plansByEmployee=new Map(trainees.map(e=>[e.id,trainingOptions(g,p,e)]));
 const trainable=trainees.filter(e=>plansByEmployee.get(e.id).length);
 const employee=trainable.find(e=>e.id===selectedEmployeeId)??trainable[0]??trainees.find(e=>e.id===selectedEmployeeId)??trainees[0];
 const workingTrainers=p.employees.some(e=>e.status==='work'&&CARDS[e.kind]?.train);
 const status=!trainers.length?(workingTrainers?'exhausted':'no-trainers'):!trainees.length?'no-trainees':!trainable.length?'no-paths':'ready';
 return {trainers,trainees,trainable,employee,plans:plansByEmployee.get(employee?.id)??[],remaining:trainers.reduce((n,e)=>n+e.remaining,0),status};
}
export function slottedOrg(org){const taken=new Map();return org.map(a=>{const used=taken.get(a.parent)??new Set();let slot=Number.isInteger(a.slot)&&a.slot>=0&&!used.has(a.slot)?a.slot:0;while(used.has(slot))slot++;used.add(slot);taken.set(a.parent,used);return {...a,slot};});}
export function assignEmployee(g,p,org,id,parent,slot=0){
 const e=p.employees.find(e=>e.id===id);if(!e||e.status==='busy'||e.virtual)throw Error('该员工不可安排（busy 或虚拟中间牌）');
 let next=slottedOrg(org);if(parent==='beach')return next.filter(a=>a.id!==id&&a.parent!==id);
 if(CARDS[e.kind].slots&&parent!=='ceo')throw Error('经理只能直接向 CEO 汇报');
 const cap=parent==='ceo'?g.ceoSlots:CARDS[p.employees.find(e=>e.id===parent)?.kind]?.slots??0;
 if(!Number.isInteger(slot)||slot<0||slot>=cap)throw Error('槽位不可用');
 const displaced=next.find(a=>a.parent===parent&&a.slot===slot&&a.id!==id);
 next=next.filter(a=>a.id!==id&&a.id!==displaced?.id&&a.parent!==displaced?.id);next.push({id,parent,slot});
 const result=validateOrg(g,p,next);if(!result.valid)throw Error(result.reason);return next;
}
function vacancy(g,p,org,manager=false){
 const parents=manager?['ceo']:[...org.filter(a=>a.parent==='ceo'&&CARDS[p.employees.find(e=>e.id===a.id)?.kind]?.slots).map(a=>a.id),'ceo'];
 for(const parent of parents){const capacity=parent==='ceo'?g.ceoSlots:CARDS[p.employees.find(e=>e.id===parent).kind].slots;
  for(let slot=0;slot<capacity;slot++)if(!org.some(a=>a.parent===parent&&a.slot===slot))return {parent,slot};
 }
 return null;
}
function relocateReports(g,p,org,ids){
 let next=org;const reassigned=[],overflow=[];
 for(const id of ids){if(next.some(a=>a.id===id))continue;const target=vacancy(g,p,next);if(!target){overflow.push(id);continue;}next=assignEmployee(g,p,next,id,target.parent,target.slot);reassigned.push(id);}
 return {org:next,reassigned,overflow};
}
// UI drafts only: preserve existing placements and relocate only the removed branch.
export function moveStaff(g,p,org,id,parent,slot=0){
 const before=slottedOrg(org),removed=parent==='beach'?id:before.find(a=>a.parent===parent&&a.slot===slot&&a.id!==id)?.id;
 const reports=before.filter(a=>a.parent===removed).sort((a,b)=>a.slot-b.slot).map(a=>a.id);
 return relocateReports(g,p,assignEmployee(g,p,before,id,parent,slot),reports);
}
export function quickStaff(g,p,org,id){
 const e=p.employees.find(e=>e.id===id);if(!e||e.status==='busy'||e.virtual)throw Error('该员工不可安排（busy 或虚拟中间牌）');
 const before=slottedOrg(org);if(before.some(a=>a.id===id))return moveStaff(g,p,before,id,'beach');
 const manager=!!CARDS[e.kind].slots,target=vacancy(g,p,before,manager);
 if(target)return moveStaff(g,p,before,id,target.parent,target.slot);
 // A new manager can take a regular employee's CEO slot and retain that employee below it.
 if(manager){const direct=before.find(a=>a.parent==='ceo'&&!CARDS[p.employees.find(e=>e.id===a.id).kind].slots);
  if(direct)return relocateReports(g,p,assignEmployee(g,p,before,id,'ceo',direct.slot),[direct.id]);
 }
 throw Error(manager?'CEO 没有可用空位，请先移下一位经理':'没有可用空位，请先安排经理或移下一位员工');
}
// Find a shortest connected extension; validate with the authoritative production action.
export function extendBuyerRoute(g,p,action,cell){
 const e=p.employees.find(e=>e.id===action.employee),c=CARDS[e?.kind],r=p.restaurants.find(r=>r.id===action.restaurant&&r.open);
 if(!c?.drinks||!r)throw Error('请先选择采购员和出发餐厅');
 const flight=!!c.flight,target=flight?tile(cell):cell,old=action.route??[],range=c.range+(p.milestones.cart!==undefined?1:0);
 if(!flight&&!road(g.board,target))throw Error('请点击道路格');
 if(old.length&&same(old.at(-1),target))return old;
 if(flight&&old.some(v=>same(v,target)))throw Error('飞艇不能重复经过同一板块，可先撤销一步');
 const starts=old.length?[old]:flight?[...new Map(entrances(p,r).map(v=>[key(tile(v)),[tile(v)]])).values()]:entrances(p,r).flatMap(s=>adjacent(s).filter(v=>road(g.board,v)).map(v=>[v]));
 const cost=path=>flight?path.length-1:Math.min(...entrances(p,r).filter(s=>adjacent(s).some(v=>same(v,path[0]))).map(s=>crossing(s,path[0])))+path.slice(1).reduce((n,v,i)=>n+crossing(path[i],v),0);
 const queue=starts.map(path=>({path,cost:cost(path)})),seen=new Map();let expansions=0;
 while(queue.length&&expansions++<12000){const item=queue.shift(),path=item.path,at=path.at(-1),prev=path.at(-2);if(item.cost>range)continue;
  if(same(at,target)){applyAction(g,p.id,{...action,route:path});return path;}
  const signature=flight?path.map(key).sort().join(';')+'|'+key(at):key(at)+'|'+(prev?key(prev):'start');if((seen.get(signature)??Infinity)<=item.cost)continue;seen.set(signature,item.cost);
  const choices=flight?adjacent(at).filter(([x,y])=>x>=0&&y>=0&&x<g.board.width/5&&y<g.board.height/5):roadNeighbors(g.board,at);
  for(const v of choices){if(flight&&path.some(z=>same(z,v)))continue;if(!flight&&(prev&&same(prev,v)||!roadTurnAllowed(g.board,prev,at,v)))continue;queue.push({path:[...path,v],cost:item.cost+(flight?1:crossing(at,v))});}
 }
 throw Error('无法在剩余射程内连接到这里；请检查道路和桥梁方向，或撤销路线重选');
}
// Number the actual board-tile crossings, not the individual road cells.
// The restaurant entrance is tile 0; a road immediately over its border is tile 1.
export function buyerRouteProgress(p,action){
 const route=action.route??[],c=CARDS[p.employees.find(e=>e.id===action.employee)?.kind];
 if(!route.length||!c?.drinks)return {steps:[],origin:null};
 if(c.flight)return {steps:route.map((_,i)=>i),origin:null};
 const r=p.restaurants.find(r=>r.id===action.restaurant&&r.open);
 if(!r||!Array.isArray(route[0]))return {steps:[],origin:null};
 const starts=entrances(p,r).filter(s=>adjacent(s).some(v=>same(v,route[0])));
 if(!starts.length)return {steps:[],origin:null};
 const origin=starts.sort((a,b)=>crossing(a,route[0])-crossing(b,route[0]))[0];
 const steps=[crossing(origin,route[0])];
 for(let i=1;i<route.length;i++)steps.push(steps.at(-1)+crossing(route[i-1],route[i]));
 return {steps,origin};
}
export function buyerPreview(g,p,action){let error='',after;try{after=applyAction(g,p.id,action);}catch(e){error=e.message;}
 const c=CARDS[p.employees.find(e=>e.id===action.employee)?.kind];return {kind:'route',route:action.route,flight:!!c?.flight,...buyerRouteProgress(p,action),limit:c?.range+(p.milestones.cart!==undefined?1:0),valid:!error,error,label:c?.flight?'飞艇采购路线':'道路采购路线',gain:after?Object.fromEntries(PRODUCTS.map(k=>[k,after.players.find(o=>o.id===p.id).inventory[k]-p.inventory[k]])):null};}
