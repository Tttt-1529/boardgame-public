import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
// Experimental public-information economic policy. Nothing here is enabled
// without the explicit offline `economy` option and the unchanged strength gate.
// Projections are heuristics, never settlements or terminal training labels.
import {CARDS,PRODUCTS,promotions,emptyInventory} from './catalog.mjs';
import {applyAction,validateOrg,wages,price} from './game.mjs';
import {marketing} from './rules/marketing.mjs';
import {removeEmployee} from './rules/employees.mjs';
import {forecast,forecastOutcome,productionStocks} from './ai-sales.mjs';
import {organizationCandidates,tacticalCandidates} from './ai-actions.mjs';
import {distance} from './ai-market.mjs';
import {campaignShape,campaignHouses} from './board.mjs';

const has=(p,k)=>p.milestones[k]!==undefined;
const beforeDinner=g=>['restructure','order','work','dinner'].includes(g.phase);
const worldsCache=new WeakMap(),cycleCache=new WeakMap(),orgCache=new WeakMap(),bonusCache=new WeakMap();
const opponentTemplates=new Map();
// Explicit public fields: do not even touch hidden reserve/submission getters.
export function economicView(g,id){planningCheckpoint();
 return {version:g.version??1,round:g.round,phase:g.phase,seed:g.seed,ceoSlots:g.ceoSlots,nextCeoSlots:g.nextCeoSlots,
  bank:g.bank,breaks:g.breaks,stock:{...g.stock},closed:{...g.closed},nextId:g.nextId??1,
  board:structuredClone(g.board),marketingSupply:structuredClone(g.marketingSupply),campaigns:structuredClone(g.campaigns),
  order:[...g.order],workStep:g.workStep,workPlayer:g.workPlayer,ready:[...(g.ready??[])],submissions:{},log:[],
  players:g.players.map(p=>({id:p.id,name:p.name,ai:p.ai,cash:p.cash,lastIncome:p.lastIncome,lastSalary:p.lastSalary,
   employees:p.employees.map(e=>({id:e.id,kind:e.kind,status:e.status,virtual:!!e.virtual})),restaurants:structuredClone(p.restaurants),
   inventory:{...p.inventory},milestones:{...p.milestones},usage:{...(p.usage??{})},trained:p.id===id?structuredClone(p.trained??{}):{},salaryCredit:p.salaryCredit??0,hiredRound:p.hiredRound??0}))};
}
export function companyWithOrg(g,p,org){planningCheckpoint();
 const ids=new Set(org.map(x=>x.id)),copy={...p,milestones:{...p.milestones},employees:p.employees.map(e=>({...e,status:e.status==='busy'?'busy':ids.has(e.id)?'work':'beach'}))};
 // Reveal resets last round's used cooks/teachers. Keeping their old usage
 // would falsely value a perfectly legal new-round producer as unable to work.
 if(g.phase==='restructure'){copy.usage={};copy.trained={};copy.salaryCredit=0;}
 // Apply only the automatic reveal milestones; no fictitious stock rewards.
 for(const e of copy.employees.filter(e=>e.status==='work')){
  const key={pricing_manager:'lower',discount_manager:'lower',errand_boy:'errand',cart_operator:'cart',waitress:'waitress'}[e.kind];
  if(key&&!has(copy,key)&&!g.closed[key])copy.milestones[key]=g.round;
 }
 return copy;
}
const replace=(g,p)=>({...g,players:g.players.map(o=>o.id===p.id?p:o)});
const credit=p=>p.employees.filter(e=>e.status==='work'&&CARDS[e.kind].salaryCredit).reduce((n,e)=>n+Math.max(0,CARDS[e.kind].recruit-(p.usage[e.id]??0))*5,0);
function paidWages(g,p){planningCheckpoint();return wages(g,beforeDinner(g)?{...p,salaryCredit:credit(p)}:p);}

// Secret simultaneous arrangements are unknown, not empty. Two independent
// plausible response templates use public staff, legal slots and payable menus.
// Never consult the room, private orgs, reserves, future hires or hidden plans.
export function publicOpponentWorlds(g,id,{memoizeTemplates=true}={}){planningCheckpoint();
 let cache=worldsCache.get(g);if(!cache){cache=new Map();worldsCache.set(g,cache);}if(memoizeTemplates&&cache.has(id))return cache.get(id);
 const base=economicView(g,id);
 if(g.phase!=='restructure'){const rows=[{state:base,weight:1}];cache.set(id,rows);return rows;}
 // Reuse ONLY organization templates. Cash/payroll/stock remain in fresh worlds
 // and must never be borrowed from a previous hypothetical funding situation.
 // Exact inputs to organization/market/menu ranking are included; funding,
 // private history and future IDs are not consulted by those ranking functions.
 const signature=JSON.stringify([id,base.round,base.ceoSlots,base.board,base.closed,base.campaigns,base.order,base.players.map(p=>[p.id,p.employees,p.inventory,p.restaurants,p.milestones,p.usage,p.lastIncome])]);
 let templates=memoizeTemplates?opponentTemplates.get(signature):null;
 if(!templates){templates=new Map();for(const p of base.players.filter(p=>p.id!==id)){
  const opts=organizationCandidates(base,p),rows=opts.map(a=>{
   const own=companyWithOrg(base,p,a.org),solo={...base,players:base.players.map(o=>o.id===p.id?own:o.id===id?o:{...o,employees:o.employees.map(e=>({...e,status:e.status==='busy'?'busy':'beach'}))})};
   return {a,income:forecast(solo)[p.id]};
  }).sort((a,b)=>b.income-a.income);
  templates.set(p.id,[rows[0]?.a.org??[],opts[0]?.org??[]]);
 }if(memoizeTemplates){if(opponentTemplates.size>=128)opponentTemplates.clear();opponentTemplates.set(signature,templates);}}
 const result=[0,1].map(index=>({weight:index===0?.75:.25,state:{...base,players:base.players.map(p=>p.id===id?p:companyWithOrg(base,p,templates.get(p.id)[index]))}}));
 if(memoizeTemplates)cache.set(id,result);return result;
}
export function competitiveIncome(g,id){planningCheckpoint();
 const money=Object.fromEntries(g.players.map(p=>[p.id,0]));
 for(const {state,weight} of publicOpponentWorlds(g,id)){const income=forecast(state);for(const p of state.players)money[p.id]+=income[p.id]*weight;}
 return money;
}

function nextRound(state,outcome,{trackBank=false}={}){planningCheckpoint();
 const next=economicView(state,'');
 if(trackBank&&outcome)next.bank-=Object.values(outcome.money).reduce((n,x)=>n+x,0);
 if(outcome){const served=new Set(outcome.served.map(row=>row.houseId));for(const h of next.board.houses)if(served.has(h.id))h.demand=[];
  for(const p of next.players){p.cash+=outcome.money[p.id];p.lastIncome=outcome.money[p.id];if(p.cash>=100&&!has(p,'cash100')&&!next.closed.cash100)p.milestones.cash100=next.round;}}
 // An unpaid current salary cannot be financed with next round's forecast.
 // Retrenchment is a bounded public hypothesis, not a known opponent decision.
 if(beforeDinner(state)||state.phase==='payday')for(const p of next.players){
  if(state.phase==='payday'&&state.ready?.includes(p.id))continue;
  if(beforeDinner(state))p.salaryCredit=credit(p);
  const cfo=p.employees.find(e=>e.kind==='cfo');if(cfo&&has(p,'cash100'))removeEmployee(next,p,cfo);
  while(wages(next,p)>p.cash){
   const paid=p.employees.filter(e=>CARDS[e.kind].salary>0&&!(CARDS[e.kind].group==='marketing'&&has(p,'billboard')));
   const free=paid.filter(e=>e.status!=='busy').sort((a,b)=>Number(a.status==='work')-Number(b.status==='work')||a.id.localeCompare(b.id));
   const e=free[0]??(!has(p,'billboard')?paid[0]:null);if(!e)break;removeEmployee(next,p,e);
  }
  const amount=Math.min(p.cash,wages(next,p));p.cash-=amount;
  if(trackBank){next.bank+=amount;p.lastSalary=amount;if(amount>=20&&!has(p,'salary20')&&!next.closed.salary20)p.milestones.salary20=next.round;}
 }
 if(state.phase!=='cleanup')marketing(next);
 for(const p of next.players){
  const stock=outcome?.stocks[p.id]??p.inventory,inventory=emptyInventory();let room=has(p,'freezer')&&p.milestones.freezer<next.round?10:0;
  const futureDemand=k=>next.board.houses.reduce((n,h)=>n+h.demand.filter(x=>x===k).length,0);
  for(const k of [...PRODUCTS].sort((a,b)=>futureDemand(b)-futureDemand(a))){inventory[k]=Math.min(room,stock[k]);room-=inventory[k];}
  p.inventory=inventory;p.usage={};p.trained={};p.salaryCredit=0;p.restaurants=p.restaurants.map(r=>({...r,open:true}));if(trackBank)p.hiredRound=0;
  for(const e of p.employees)if(e.status!=='busy')e.status='beach';
  for(const [key,round] of Object.entries(p.milestones))if(round===next.round)next.closed[key]=true;
 }
 next.round++;next.ceoSlots=next.nextCeoSlots??next.ceoSlots;next.phase='restructure';next.ready=[];return next;
}
// Follow the forecast's PUBLIC payouts in authoritative house/tips/CFO order.
// A first bank break reveals unknown reserves: stop rather than fabricate them.
// Checking only the final sum would miss a break followed by negative-price
// refunds. This exact boundary check is used only by the opt-in continuation.
export function economicHorizon(g,outcome){planningCheckpoint();
 let bank=g.bank;const base=Object.fromEntries(g.players.map(p=>[p.id,0])),payments=[];
 for(const sale of outcome.served){const p=g.players.find(p=>p.id===sale.playerId),h=g.board.houses.find(h=>h.id===sale.houseId);
  const value=h.demand.reduce((n,k)=>n+price(p)*(h.garden?2:1)+(has(p,['burger','pizza'].includes(k)?k+'_marketed':'drink_marketed')?5:0),0);base[p.id]+=value;payments.push(value);
 }
 for(const id of g.order){const p=g.players.find(p=>p.id===id),tips=p.employees.filter(e=>e.status==='work'&&e.kind==='waitress').length*(has(p,'waitress')?5:3);base[id]+=tips;payments.push(tips);}
 for(const id of g.order)payments.push(outcome.money[id]-base[id]);
 for(const amount of payments){bank-=amount;if(bank<0)return {known:g.breaks>=1,terminal:g.breaks>=1,reserveUnknown:g.breaks===0,bank};}
 return {known:true,terminal:false,reserveUnknown:false,bank};
}
function futureIncome(g,id,width=12){planningCheckpoint();
 const p=g.players.find(p=>p.id===id),worlds=publicOpponentWorlds(g,id);let best={income:-Infinity,org:[],money:{}};
 // Public legal organizations only, bounded independently of the lookahead.
 for(const a of organizationCandidates(g,p).slice(0,width)){
  const own=companyWithOrg(g,p,a.org),money=Object.fromEntries(g.players.map(o=>[o.id,0]));
  for(const {state,weight} of worlds){const values=forecast(replace(state,own));for(const o of g.players)money[o.id]+=values[o.id]*weight;}
  if(money[id]>best.income)best={income:money[id],org:a.org,money};
 }
 return best;
}
function actionAds(g,id){planningCheckpoint();
 const p=g.players.find(p=>p.id===id);
 if(!p.employees.some(e=>e.status==='work'&&CARDS[e.kind].marketing)||p.employees.some(e=>e.virtual))return [];
 const state={...g,phase:'work',workStep:2,workPlayer:g.order.indexOf(id)},potential={...p,usage:{},inventory:emptyInventory(),employees:p.employees.map(e=>({...e,status:e.status==='busy'?'busy':'work'}))};
 // Only a coverage prescreen, not a claim all these employees fit simultaneously.
 const stocks=productionStocks(replace(g,potential),potential,{width:4});
 const supply=Object.fromEntries(PRODUCTS.map(k=>[k,Math.max(0,...stocks.map(s=>s[k]))]));
 const rows=tacticalCandidates(state,id,{wide:false,economy:true}).filter(a=>a.type==='campaign').map(a=>{
  const tile=g.marketingSupply.find(m=>m.id===a.tileId),houses=campaignHouses(g.board,campaignShape(tile,a));
  const coverage=houses.reduce((n,h)=>n+(h.demand.length<(h.garden?5:3)?1:.2)/(1+distance(g,p,h.cells)),0);
  return {a,score:coverage*Math.min(5,supply[a.product])+(tile.kind==='billboard'&&!has(p,'billboard')&&!g.closed.billboard?2:0)};
 }).sort((a,b)=>b.score-a.score);
 const chosen=[],products=new Set();for(const row of rows){if(products.has(row.a.product))continue;chosen.push(row.a);products.add(row.a.product);if(chosen.length>=3)break;}
 if(rows[0]&&!chosen.some(a=>JSON.stringify(a)===JSON.stringify(rows[0].a)))chosen.unshift(rows[0].a);
 return chosen.slice(0,3);
}

// One next marketing wave, actual demand clearing and real salary discounts.
// Bounded to one new campaign/three ad alternatives; future play is uncertain.
export function economicCycle(g,id,{advertise=true,competitive=false,futureWidth=12,futurePlanner=null,horizonAware=false}={}){planningCheckpoint();
 if(!Number.isSafeInteger(futureWidth)||futureWidth<1||futureWidth>12)throw Error('Invalid future organization width');
 if(futurePlanner!==null&&typeof futurePlanner!=='function')throw Error('Invalid economic continuation planner');
 const aware=!!futurePlanner||horizonAware;
 let cache=cycleCache.get(g);if(!cache){cache=new Map();cycleCache.set(g,cache);}const key=id+':'+Number(advertise)+':'+Number(competitive)+':'+futureWidth+':'+Number(aware);
 if(!cache.has(key))cache.set(key,new Map());const plans=cache.get(key);if(plans.has(futurePlanner))return plans.get(futurePlanner);
 const templates=publicOpponentWorlds(g,id),canAd=advertise&&(g.phase==='restructure'||g.phase==='order'||g.phase==='work'&&g.workStep<=2);
 let score=0,current=0,upcoming=0,shortfall=0,payroll=0,later=0;const continuations=[],choices=[];
 for(const {state,weight} of templates){
  const options=[null,...(canAd?actionAds(state,id):[])];let best=null;
  for(const action of options){
   let scene=state;
   if(action){try{scene=applyAction({...state,phase:'work',workStep:2,workPlayer:state.order.indexOf(id)},id,action);}catch(error){rethrowPlanningBudget(error);continue;}}
   const p=scene.players.find(p=>p.id===id),outcome=beforeDinner(g)?forecastOutcome(scene):null,income=outcome?.money[id]??0;
   // A completed actor is not charged twice during payday or cleanup.
   const total=outcome?Object.values(outcome.money).reduce((n,x)=>n+x,0):0,horizon=aware&&outcome?economicHorizon(scene,outcome):null;
   const ending=horizon?horizon.terminal:g.breaks>=1&&beforeDinner(g)&&total>g.bank;
   const salary=ending&&aware||['marketing','cleanup'].includes(g.phase)||g.phase==='payday'&&g.ready?.includes(id)?0:paidWages(scene,p),gap=Math.max(0,salary-p.cash-income);
   const stop=ending||aware&&(gap>0||horizon?.reserveUnknown);
   const futureState=stop?null:nextRound(scene,outcome,{trackBank:aware});
   const futurePlan=stop?{income:0,money:{},score:0,current:0,upcoming:0}:futurePlanner?futurePlanner(futureState,id,{competitive,futureWidth,source:scene}):futureIncome(futureState,id,futureWidth),future=futurePlanner?futurePlan.current:futurePlan.income;
   const rivalNow=outcome?Math.max(0,...scene.players.filter(o=>o.id!==id).map(o=>outcome.money[o.id]-(ending&&aware?0:paidWages(scene,o)))):0;
   const rivalFuture=stop||futurePlanner?0:Math.max(0,...futureState.players.filter(o=>o.id!==id).map(o=>(futurePlan.money[o.id]??0)-wages(futureState,o)));
   const nextSalary=stop?0:wages(futureState,futureState.players.find(p=>p.id===id)),continuation=futurePlanner?futurePlan.score:future-nextSalary;
   const value=income-salary+.7*continuation-gap*10-(competitive?.9*(rivalNow+.7*rivalFuture):0);
   if(!best||value>best.score)best={score:value,current:income,upcoming:future,shortfall:gap,payroll:salary,ad:action,later:futurePlan.upcoming??0,continuation:futurePlan.actions??[],futureAdvertising:futurePlan.advertising??[],trainingRaceRisk:futurePlan.trainingRaceRisk??false,reserveUnknown:!!horizon?.reserveUnknown};
  }
  for(const field of ['score','current','upcoming','shortfall','payroll']){
   if(field==='score')score+=best[field]*weight;else if(field==='current')current+=best[field]*weight;else if(field==='upcoming')upcoming+=best[field]*weight;else if(field==='shortfall')shortfall+=best[field]*weight;else payroll+=best[field]*weight;
  }
  if(futurePlanner){later+=best.later*weight;continuations.push({weight,currentAd:best.ad,actions:best.continuation,futureAdvertising:best.futureAdvertising,trainingRaceRisk:best.trainingRaceRisk,reserveUnknown:best.reserveUnknown});}
  if(aware)choices.push({weight,ad:best.ad,reserveUnknown:best.reserveUnknown});
 }
 const result={score,current,upcoming,shortfall,payroll,heuristic:true,...(aware?{choices}: {}),...(futurePlanner?{later,continuations}: {})};plans.set(futurePlanner,result);return result;
}

export function economicOrganizationScore(g,p,org){planningCheckpoint();
 if(!validateOrg(g,p,org).valid)return -10000;
 let cache=orgCache.get(g);if(!cache){cache=new Map();orgCache.set(g,cache);}const key=p.id+':'+org.map(x=>x.id).sort().join(',');if(cache.has(key))return cache.get(key);
 const own=companyWithOrg(g,p,org),scene=replace(g,own),cycle=economicCycle(scene,p.id);
 const trainers=own.employees.filter(e=>e.status==='work'&&CARDS[e.kind].train),targets=own.employees.filter(e=>e.status==='beach'&&promotions[e.kind].length);
 const development=targets.length?Math.min(12,trainers.reduce((n,e)=>n+CARDS[e.kind].train*2,0))*Math.max(0,1-(g.round-1)/10):0;
 const score=cycle.score*2+development;cache.set(key,score);return score;
}
export function economicOrganizations(g,p,seeds){planningCheckpoint();
 const available=p.employees.filter(e=>e.status!=='busy'&&!e.virtual),byId=new Map(available.map(e=>[e.id,e]));
 const manager=available.filter(e=>CARDS[e.kind].slots).sort((a,b)=>CARDS[b.kind].slots-CARDS[a.kind].slots)[0];
 const layout=ids=>{
  const managers=ids.length>g.ceoSlots&&manager?[manager]:[],org=managers.map(e=>({id:e.id,parent:'ceo'})),slots=Array(g.ceoSlots-managers.length).fill('ceo');
  for(const e of managers)slots.push(...Array(CARDS[e.kind].slots).fill(e.id));
  ids.slice(0,slots.length).forEach((id,i)=>org.push({id,parent:slots[i]}));return {type:'restructure',org};
 };
 const out=[...seeds];
 const producers=available.filter(e=>CARDS[e.kind].produce||CARDS[e.kind].drinks).slice(0,6),marketers=available.filter(e=>CARDS[e.kind].marketing).slice(0,2),prices=available.filter(e=>CARDS[e.kind].price<0).slice(0,1);
 for(const m of marketers)for(const e of producers){out.push(layout([m.id,e.id,...prices.map(e=>e.id)]));for(const complement of producers.filter(x=>x.id!==e.id).slice(0,2))out.push(layout([m.id,e.id,complement.id,...prices.map(e=>e.id)]));}
 const valid=rows=>rows.filter(a=>a.org.every(x=>byId.has(x.id))&&validateOrg(g,p,a.org).valid);
 const distinct=rows=>[...new Map(valid(rows).map(a=>[a.org.map(x=>x.id).sort().join(','),a])).values()];
 const base=distinct(seeds),complements=distinct(out.slice(seeds.length));
 // The economic roots remain bounded. Preserve both productive base seeds and
 // marketing complements, rather than filling the pool with duplicate layouts.
 return distinct([...base.slice(0,12),...complements.slice(0,12),...base.slice(12)]).slice(0,24);
}
export function economicActionBonus(g,p,a){planningCheckpoint();
 if(!['train','recruit','campaign','pay'].includes(a.type))return 0;
 let cache=bonusCache.get(g);if(!cache){cache=new Map();bonusCache.set(g,cache);}const key=p.id+':'+JSON.stringify(a);if(cache.has(key))return cache.get(key);
 const base=economicCycle(g,p.id,{advertise:false});let next;
 try{next=applyAction(economicView(g,p.id),p.id,a);}catch(error){rethrowPlanningBudget(error);return -10000;}
 const after=economicCycle(next,p.id,{advertise:a.type==='recruit'||a.type==='train'}),own=next.players.find(o=>o.id===p.id);
 let bonus=(after.score-base.score+(a.type==='pay'?own.cash-p.cash:0))*2;
 if(a.type==='train'){
  const from=p.employees.find(e=>e.id===a.employee),to=CARDS[a.path.at(-1)];
  // First-training discount is already included in actual wages above.
  const added=Math.max(0,paidWages(next,own)-paidWages(g,p));
  if(after.shortfall>0&&added>0)bonus-=100+after.shortfall*8;
  if(to.drinks&&(from.kind==='errand_boy'||to.drinks>CARDS[from.kind].drinks)){
   if(!g.board.drinks.length&&a.path.at(-1)!=='errand_boy')bonus-=70;
  }
  if(after.upcoming<=base.upcoming&&after.current<=base.current&&added>0)bonus-=added*8;
 }
 cache.set(key,bonus);return bonus;
}
